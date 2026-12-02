import { afterEach, describe, expect, test, vi } from 'vitest';
import { define, defineWithPrefix, VERSION_REGISTRY } from './define.js';
import { UiElement } from './ui-element.js';

let count = 0;
/** A unique tag base per call, because a tag can be defined only once per page. */
const unique = (base: string) => `${base}-${++count}`;

/** A component class stamped with `version`, like a `UiElement` subclass from one build. */
function versioned(version: string | undefined) {
  return class extends HTMLElement {
    static readonly version = version;
  };
}

const registry = () =>
  (globalThis as typeof globalThis & { [VERSION_REGISTRY]?: Set<string> })[VERSION_REGISTRY];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('define()', () => {
  test('registers the class under the tag', () => {
    const tag = unique('test-define');
    const Ctor = versioned('1.0.0');
    define(tag, Ctor);
    expect(customElements.get(tag)).toBe(Ctor);
    expect(document.createElement(tag)).toBeInstanceOf(Ctor);
  });

  test('records the class version in the global version registry', () => {
    define(unique('test-define'), versioned('9.8.7'));
    expect(VERSION_REGISTRY).toBe(Symbol.for('heliumui.ui.versions'));
    expect(registry()).toBeInstanceOf(Set);
    expect(registry()!.has('9.8.7')).toBe(true);
  });

  test('records the version of UiElement subclasses', () => {
    class Element extends UiElement {}
    define(unique('test-define'), Element);
    expect(registry()!.has(UiElement.version)).toBe(true);
  });

  test('skips the registry for a class without a version', () => {
    const before = [...(registry() ?? [])];
    define(unique('test-define'), versioned(undefined));
    expect([...(registry() ?? [])]).toEqual(before);
  });

  test('ignores a second definition of the same class without warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const tag = unique('test-define');
    const Ctor = versioned('1.0.0');
    define(tag, Ctor);
    expect(() => define(tag, Ctor)).not.toThrow();
    expect(warn).not.toHaveBeenCalled();
  });

  test('keeps the first class and warns once when another class claims the tag', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const tag = unique('test-define');
    const First = versioned('1.0.0');
    define(tag, First);

    expect(() => define(tag, versioned('2.0.0'))).not.toThrow();
    define(tag, versioned('3.0.0'));

    expect(customElements.get(tag)).toBe(First);
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      `<${tag}> is already defined by @heliumui/ui 1.0.0; ignoring 2.0.0. ` +
        'Two copies of the library are loaded. Use a custom prefix or a scoped registry.',
    );
  });

  test('records both versions when two copies define the same tag', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const tag = unique('test-define');
    define(tag, versioned('4.0.0'));
    define(tag, versioned('5.0.0'));
    expect(registry()!.has('4.0.0')).toBe(true);
    expect(registry()!.has('5.0.0')).toBe(true);
  });

  test('says "unknown version" when a class has no version', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const tag = unique('test-define');
    define(tag, versioned(undefined));
    define(tag, versioned(undefined));
    expect(warn.mock.calls[0]![0]).toContain(
      'already defined by @heliumui/ui (unknown version); ignoring (unknown version).',
    );
  });
});

describe('defineWithPrefix()', () => {
  test('registers each class under <prefix>-<name> as a subclass', () => {
    const name = unique('button');
    const other = unique('icon-button');
    const Button = versioned('1.0.0');
    const IconButton = versioned('1.0.0');

    defineWithPrefix('acme', { [name]: Button, [other]: IconButton });

    const Defined = customElements.get(`acme-${name}`)!;
    expect(Defined).not.toBe(Button);
    expect(Defined.prototype).toBeInstanceOf(Button);
    expect(document.createElement(`acme-${name}`)).toBeInstanceOf(Button);
    expect(document.createElement(`acme-${other}`)).toBeInstanceOf(IconButton);
  });

  test('leaves the class free to be defined under its default tag too', () => {
    const name = unique('input');
    const Input = versioned('1.0.0');
    defineWithPrefix('acme', { [name]: Input });
    define(`ui-${name}`, Input);
    expect(customElements.get(`ui-${name}`)).toBe(Input);
  });

  test('keeps the version on the subclass', () => {
    const name = unique('select');
    defineWithPrefix('acme', { [name]: versioned('6.0.0') });
    const Defined = customElements.get(`acme-${name}`) as unknown as { version: string };
    expect(Defined.version).toBe('6.0.0');
  });

  test('is a no-op when called again with the same prefix and class', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const name = unique('menu');
    const Menu = versioned('1.0.0');
    defineWithPrefix('acme', { [name]: Menu });
    const first = customElements.get(`acme-${name}`);
    defineWithPrefix('acme', { [name]: Menu });
    expect(customElements.get(`acme-${name}`)).toBe(first);
    expect(warn).not.toHaveBeenCalled();
  });

  test('is a no-op when the tag is already defined with that exact class', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const name = unique('tab');
    const Tab = versioned('1.0.0');
    define(`acme-${name}`, Tab);
    defineWithPrefix('acme', { [name]: Tab });
    expect(customElements.get(`acme-${name}`)).toBe(Tab);
    expect(warn).not.toHaveBeenCalled();
  });

  test('warns when the prefixed tag belongs to an unrelated class', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const name = unique('card');
    define(`acme-${name}`, versioned('1.0.0'));
    defineWithPrefix('acme', { [name]: versioned('2.0.0') });
    expect(warn).toHaveBeenCalledOnce();
  });

  test.each(['', 'Acme', '1acme', 'acme-', '-acme', 'ac--me', 'ac me', 'acme_ui'])(
    'rejects the invalid prefix %j',
    (prefix) => {
      expect(() => defineWithPrefix(prefix, {})).toThrow(TypeError);
    },
  );

  test.each(['acme', 'my-app', 'x2'])('accepts the prefix %j', (prefix) => {
    expect(() => defineWithPrefix(prefix, {})).not.toThrow();
  });
});
