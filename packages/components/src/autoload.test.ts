// CDN autoloader logic (TDD §5): loads a module the first time an undefined tag appears.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { autoload } from './autoload.js';

const tags = { 'ui-al-one': 'one', 'ui-al-two': 'two', 'ui-al-three': 'two' };
const hosts: Element[] = [];
let stop: (() => void) | undefined;

/** Lets MutationObserver callbacks and promise rejections run. */
const settle = () => new Promise((r) => setTimeout(r, 0));

function add(markup: string): HTMLElement {
  const host = document.createElement('div');
  host.append(document.createRange().createContextualFragment(markup));
  document.body.append(host);
  hosts.push(host);
  return host;
}

afterEach(() => {
  stop?.();
  stop = undefined;
  for (const host of hosts.splice(0)) host.remove();
});

describe('autoload()', () => {
  test('loads modules for undefined tags already in the document, once per module', () => {
    add(
      '<ui-al-one></ui-al-one><ui-al-one></ui-al-one><ui-al-two></ui-al-two><ui-al-three></ui-al-three>',
    );
    const load = vi.fn(() => Promise.resolve());
    stop = autoload({ tags, load });
    expect(load.mock.calls).toEqual([['one'], ['two']]);
  });

  test('loads modules for tags added later, including nested ones', async () => {
    const load = vi.fn(() => Promise.resolve());
    stop = autoload({ tags, load });
    expect(load).not.toHaveBeenCalled();
    add('<section><p><ui-al-two></ui-al-two></p></section>');
    await settle();
    expect(load.mock.calls).toEqual([['two']]);
    const host = add('');
    host.append(document.createElement('ui-al-one'));
    await settle();
    expect(load.mock.calls).toEqual([['two'], ['one']]);
  });

  test('ignores unknown tags, defined tags and template content', async () => {
    customElements.define('ui-al-defined', class extends HTMLElement {});
    const load = vi.fn(() => Promise.resolve());
    stop = autoload({ tags: { ...tags, 'ui-al-defined': 'defined' }, load });
    add('<ui-unknown></ui-unknown><x-al-one></x-al-one><ui-al-defined></ui-al-defined>');
    add('<template><ui-al-one></ui-al-one></template>');
    await settle();
    expect(load).not.toHaveBeenCalled();
  });

  test('retries a module whose import failed on the next sighting', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    stop = autoload({ tags, load });
    add('<ui-al-one></ui-al-one>');
    await settle();
    await settle();
    add('<ui-al-one></ui-al-one>');
    await settle();
    expect(load.mock.calls).toEqual([['one'], ['one']]);
  });

  test('stops watching when the returned function is called', async () => {
    const load = vi.fn(() => Promise.resolve());
    autoload({ tags, load })();
    add('<ui-al-one></ui-al-one>');
    await settle();
    expect(load).not.toHaveBeenCalled();
  });
});
