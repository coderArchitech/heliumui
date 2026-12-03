/** What `proxyInputs()` reads from a Lit element class: its reactive property declarations. */
interface DeclaredProperties {
  elementProperties?: Map<PropertyKey, { type?: unknown }>;
}

/**
 * Coerces an attribute string the way Angular's `booleanAttribute` and `numberAttribute` do,
 * for properties the element declares as `Boolean` or `Number`: `<ui-input required>` passes
 * `''` (on), `required="false"` is off, `maxlength="20"` is 20 and an empty number is unset.
 */
function coerce(el: Element, name: string, value: unknown): unknown {
  const type = (el.constructor as DeclaredProperties).elementProperties?.get(name)?.type;
  if (type === Boolean)
    return typeof value === 'boolean' ? value : value != null && `${value}` !== 'false';
  if (type === Number && typeof value === 'string') return value === '' ? undefined : Number(value);
  return value;
}

/**
 * Forwards each input to the host element's property of the same name. Generated proxies call
 * it from a static block, so an unused proxy still tree-shakes. One shared accessor per input,
 * with the coercion read from the element's own declarations, is smaller than a generated setter
 * and `booleanAttribute` transform per input, which is what kept proxies within the 0.3 kB
 * budget (docs/contributing/adapters.md). Hand-written: generated code imports it.
 *
 * @param proxy The proxy class; its instances have `el`, the host element.
 * @param names Every input, as listed in the proxy's `inputs`.
 */
export function proxyInputs(
  proxy: abstract new (...args: never[]) => object,
  names: readonly string[],
): void {
  for (const name of names) {
    Object.defineProperty(proxy.prototype, name, {
      get(this: { el: Element & Record<string, unknown> }) {
        return this.el[name];
      },
      set(this: { el: Element & Record<string, unknown> }, value: unknown) {
        this.el[name] = coerce(this.el, name, value);
      },
    });
  }
}

/**
 * Input types of a generated proxy: the element's own types, plus the attribute strings that
 * boolean and number inputs accept (so `<ui-input required maxlength="20">` type-checks).
 */
export type ProxyInputs<
  E,
  Plain extends keyof E,
  Booleans extends keyof E = never,
  Numbers extends keyof E = never,
> = Partial<Pick<E, Plain>> & { [K in Booleans]?: E[K] | string | null } & {
  [K in Numbers]?: E[K] | string | null;
};
