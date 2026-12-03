// Spike S7 (TDD §12, §20): `aria-activedescendant` and ARIA element reflection across shadow
// boundaries, checked in Chromium's accessibility tree (CDP `Accessibility.getFullAXTree`).
// Run: node docs/spikes/scripts/s7-activedescendant.mjs. Screen readers are not covered here.
import { launch, open, report } from './harness.mjs';

const browser = await launch();
const page = await open(
  browser,
  `<script>window.ready = false;</script>
<span id="outer-label">Outer label</span>
<x-same></x-same>
<x-inner-to-outer><div role="option" id="light-1">Light one</div><div role="option" id="light-2">Light two</div></x-inner-to-outer>
<div role="combobox" aria-label="Outer to inner" aria-expanded="true" tabindex="0" id="outer-cb"></div>
<x-target></x-target>
<x-internals><div role="option">Internals one</div><div role="option">Internals two</div></x-internals>
<x-sibling-a></x-sibling-a><x-sibling-b></x-sibling-b>
<script type="module">
  const r = (window.results = {});
  const def = (tag, html, init) => customElements.define(tag, class extends HTMLElement {
    constructor() { super(); const root = this.attachShadow({ mode: 'open', ...(init?.shadow ?? {}) }); root.innerHTML = html; }
  });
  // A. Data-driven: input and options in one shadow root, ID reference (TDD §12 rule).
  def('x-same', '<input role="combobox" aria-label="Same root" aria-expanded="true" aria-controls="lb" aria-activedescendant="o2"><div role="listbox" id="lb"><div role="option" id="o1">Same one</div><div role="option" id="o2">Same two</div></div>');
  // B. Inner input pointing at light-DOM options (inner to outer) by element reflection.
  def('x-inner-to-outer', '<input role="combobox" aria-label="Inner to outer" aria-expanded="true"><div role="listbox"><slot></slot></div>');
  // F. Reference Target, if supported.
  def('x-target', '<div role="listbox"><div role="option" id="t1">Target one</div><div role="option" id="t2">Target two</div></div>', { shadow: { referenceTarget: 't2' } });
  // G. Sibling shadow roots (neither is an ancestor of the other).
  def('x-sibling-a', '<input role="combobox" aria-label="Sibling" aria-expanded="true">');
  def('x-sibling-b', '<div role="listbox"><div role="option" id="s1">Sibling option</div></div>');
  // D. ElementInternals on a combobox host pointing at its light-DOM options.
  customElements.define('x-internals', class extends HTMLElement {
    constructor() {
      super();
      this.internals = this.attachInternals();
      this.internals.role = 'combobox';
      this.internals.ariaLabel = 'Internals';
      this.internals.ariaExpanded = 'true';
      this.tabIndex = 0;
    }
  });
  const q = (sel, root = document) => root.querySelector(sel);
  const inner = q('x-inner-to-outer').shadowRoot.querySelector('input');
  inner.ariaActiveDescendantElement = q('#light-2');
  r.innerToOuterGetter = inner.ariaActiveDescendantElement?.id ?? null;
  inner.ariaLabelledByElements = [q('#outer-label')];
  r.labelledByGetter = inner.ariaLabelledByElements?.map((e) => e.id).join() ?? null;
  const outer = q('#outer-cb');
  outer.ariaActiveDescendantElement = q('x-same').shadowRoot.getElementById('o1');
  r.outerToInnerGetter = outer.ariaActiveDescendantElement?.id ?? null;
  const sib = q('x-sibling-a').shadowRoot.querySelector('input');
  sib.ariaActiveDescendantElement = q('x-sibling-b').shadowRoot.getElementById('s1');
  r.siblingGetter = sib.ariaActiveDescendantElement?.id ?? null;
  r.internalsHasProperty = 'ariaActiveDescendantElement' in ElementInternals.prototype;
  const xi = q('x-internals');
  if (r.internalsHasProperty) xi.internals.ariaActiveDescendantElement = xi.children[1];
  r.referenceTargetSupported = 'referenceTarget' in ShadowRoot.prototype;
  // Reference target: an outer element points at the host by ID; the browser forwards it.
  const t = document.createElement('div');
  t.setAttribute('role', 'combobox'); t.setAttribute('aria-label', 'Via reference target');
  t.setAttribute('aria-expanded', 'true'); t.tabIndex = 0;
  q('x-target').id = 'xt'; t.setAttribute('aria-activedescendant', 'xt');
  document.body.append(t);
  window.ready = true;
</script>`,
);
const r = await page.evaluate(() => window.results);
const cdp = await page.context().newCDPSession(page);
await cdp.send('Accessibility.enable');
const { nodes } = await cdp.send('Accessibility.getFullAXTree');
const byBackend = new Map(nodes.map((n) => [n.backendDOMNodeId, n]));
const named = (name) => nodes.find((n) => n.name?.value === name && n.role?.value === 'combobox');
const relation = (name, prop) => {
  const node = named(name);
  if (!node) return 'no node';
  const p = node.properties?.find((x) => x.name === prop);
  if (!p) return 'none';
  return p.value.relatedNodes
    .map((rn) => byBackend.get(rn.backendDOMNodeId)?.name?.value || `node ${rn.backendDOMNodeId}`)
    .join();
};
r.ax = {
  same: relation('Same root', 'activedescendant'),
  innerToOuter: relation('Outer label', 'activedescendant'), // renamed by labelledby
  innerLabelledBy: named('Outer label') ? 'Outer label' : 'not renamed',
  outerToInner: relation('Outer to inner', 'activedescendant'),
  sibling: relation('Sibling', 'activedescendant'),
  internals: relation('Internals', 'activedescendant'),
  referenceTarget: relation('Via reference target', 'activedescendant'),
};
const version = browser.version();
await browser.close();
console.log(`Chromium ${version}`, JSON.stringify(r, null, 1), page.errors);
const ok = report('S7 aria-activedescendant and element reflection (Chromium)', [
  {
    check: 'A. ID reference inside one shadow root (data-driven options)',
    ok: r.ax.same === 'Same two',
    detail: r.ax.same,
  },
  { check: 'B. Element reflection inner to outer: getter', ok: r.innerToOuterGetter === 'light-2' },
  {
    check: 'B. Element reflection inner to outer: AX activedescendant',
    ok: r.ax.innerToOuter === 'Light two',
    detail: r.ax.innerToOuter,
  },
  {
    check: 'B. ariaLabelledByElements inner to outer: AX name',
    ok: r.ax.innerLabelledBy === 'Outer label',
  },
  {
    check: 'C. Outer to inner is rejected (getter null, no AX relation)',
    ok: r.outerToInnerGetter === null && r.ax.outerToInner === 'none',
    detail: `getter ${r.outerToInnerGetter}, AX ${r.ax.outerToInner}`,
  },
  {
    check: 'G. Sibling shadow roots are rejected',
    ok: r.siblingGetter === null && r.ax.sibling === 'none',
    detail: `getter ${r.siblingGetter}, AX ${r.ax.sibling}`,
  },
  {
    check: 'D. ElementInternals.ariaActiveDescendantElement (host to light-DOM child)',
    ok: true,
    detail: `${r.internalsHasProperty ? 'supported' : 'not supported'}; AX ${r.ax.internals}`,
  },
  {
    check: 'F. Shadow DOM Reference Target',
    ok: true,
    detail: `${r.referenceTargetSupported ? 'supported' : 'not supported'}; AX ${r.ax.referenceTarget}`,
  },
]);
process.exitCode = ok ? 0 : 1;
