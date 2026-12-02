/**
 * Autoloader logic (TDD §5, CDN only). Watches the document and imports a component's module
 * the first time one of its tags appears without a definition. `src/autoloader.ts` is the CDN
 * entry that wires this to `cdn/components/<name>.js`.
 *
 * The autoloader scans the document only, not other shadow roots. Apps that render our tags
 * inside their own shadow roots import components explicitly.
 *
 * @module
 */

export interface AutoloadOptions {
  /** Tag → module key, for example `{ 'ui-button': 'button' }`. Other tags are ignored. */
  readonly tags: Readonly<Record<string, string>>;
  /** Imports the module for a key. A rejected promise lets a later sighting retry. */
  readonly load: (key: string) => Promise<unknown>;
  /** Document to watch. Default `document`. */
  readonly root?: Document;
}

/**
 * Loads modules for undefined tags already in `root` and for every one added later.
 * Returns a function that stops watching.
 */
export function autoload({ tags, load, root = document }: AutoloadOptions): () => void {
  const requested = new Set<string>();

  const visit = (el: Element) => {
    const tag = el.localName;
    if (!Object.hasOwn(tags, tag)) return;
    const key = tags[tag]!;
    if (requested.has(key) || customElements.get(tag)) return;
    requested.add(key);
    load(key).catch(() => requested.delete(key));
  };

  const scan = (node: Element | Document) => {
    if (node instanceof Element && !node.matches(':defined')) visit(node);
    for (const el of node.querySelectorAll(':not(:defined)')) visit(el);
  };

  scan(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) if (node instanceof Element) scan(node);
    }
  });
  observer.observe(root.documentElement, { subtree: true, childList: true });
  return () => observer.disconnect();
}
