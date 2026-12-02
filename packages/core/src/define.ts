/**
 * Safe custom element registration (TDD §13): `define()` with a version guard,
 * `defineWithPrefix()` for consumer prefixes, and the global version registry.
 *
 * Nothing here runs at import time, and every function is a no-op where there is no
 * `customElements` registry (plain Node), so `define.ts` modules are safe to import during
 * SSR (FR-SSR-3).
 *
 * @module
 */
import { DEV } from '#env';

/** A custom element class, optionally stamped with the library version (`UiElement.version`). */
export type VersionedElementConstructor = CustomElementConstructor & {
  readonly version?: string;
};

/**
 * Key of the global version registry: `globalThis[VERSION_REGISTRY]` is a `Set<string>` of
 * every library version that registered an element on this page. Support teams can inspect it
 * from the console with `globalThis[Symbol.for('heliumui.ui.versions')]`.
 */
export const VERSION_REGISTRY: unique symbol = Symbol.for('heliumui.ui.versions');

type GlobalWithRegistry = typeof globalThis & { [VERSION_REGISTRY]?: Set<string> };

/** Tags already warned about, so a duplicate definition warns once per tag. */
const warned = new Set<string>();

/** Valid prefix: lowercase ASCII, starts with a letter, hyphen-separated words. */
const PREFIX_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

const describe = (version: string | undefined) => version ?? '(unknown version)';

/** Returns the global version registry, creating it on first use. */
function versionRegistry(): Set<string> {
  const g = globalThis as GlobalWithRegistry;
  return (g[VERSION_REGISTRY] ??= new Set());
}

/**
 * Registers `ctor` as `tag` in the global registry and records its version.
 *
 * Defining a tag that is already defined never throws: the call is ignored. In development
 * builds, a different class for the same tag logs one warning per tag, because it means two
 * copies of the library are loaded on the page.
 *
 * ```ts
 * // packages/components/src/button/define.ts
 * define('ui-button', UiButton);
 * ```
 *
 * @param tag - The custom element name, for example `ui-button`.
 * @param ctor - The element class.
 */
export function define(tag: string, ctor: VersionedElementConstructor): void {
  const registry = globalThis.customElements;
  if (!registry) return;
  if (ctor.version) versionRegistry().add(ctor.version);

  const existing = registry.get(tag) as VersionedElementConstructor | undefined;
  if (existing) {
    if (DEV && existing !== ctor && !warned.has(tag)) {
      warned.add(tag);
      console.warn(
        `<${tag}> is already defined by @heliumui/ui ${describe(existing.version)}; ` +
          `ignoring ${describe(ctor.version)}. Two copies of the library are loaded. ` +
          'Use a custom prefix or a scoped registry.',
      );
    }
    return;
  }
  registry.define(tag, ctor);
}

/**
 * Registers each class under `<prefix>-<name>`, for example `acme-button`, so two library
 * versions can share a page in browsers without scoped registries (TDD §13).
 *
 * Each class is registered as an empty subclass, because one constructor can be defined only
 * once per registry. Calling it again with the same prefix is a no-op.
 *
 * ```ts
 * import { UiButton } from '@heliumui/ui/button/class';
 * import { UiInput } from '@heliumui/ui/input/class';
 *
 * defineWithPrefix('acme', { button: UiButton, input: UiInput });
 * // <acme-button>, <acme-input>
 * ```
 *
 * @param prefix - Lowercase prefix without the trailing hyphen, for example `acme`.
 * @param components - Map of tag base name (`button`, `icon-button`) to component class.
 * @throws {TypeError} If `prefix` is not lowercase, hyphen-separated ASCII starting with a letter.
 */
export function defineWithPrefix(
  prefix: string,
  components: Readonly<Record<string, VersionedElementConstructor>>,
): void {
  if (!PREFIX_PATTERN.test(prefix)) {
    throw new TypeError(
      `Invalid custom element prefix "${prefix}": use lowercase letters, digits and single ` +
        'hyphens, starting with a letter (for example "acme").',
    );
  }
  const registry = globalThis.customElements;
  if (!registry) return;

  for (const [name, base] of Object.entries(components)) {
    const tag = `${prefix}-${name}`;
    const existing = registry.get(tag);
    if (existing && (existing === base || existing.prototype instanceof base)) continue;
    define(tag, class extends base {});
  }
}
