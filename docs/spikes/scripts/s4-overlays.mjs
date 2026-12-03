// Spike S4 (TDD §11): CSS anchor positioning inside Shadow DOM, nested `popover="auto"`
// panels across shadow roots, and toast-over-modal ordering, with `OverlayController`.
// Run: node docs/spikes/scripts/s4-overlays.mjs (after building @heliumui/ui).
import { launch, open, report } from './harness.mjs';

const browser = await launch();
const page = await open(
  browser,
  `<script>window.ready = false;</script>
<style>
  body { margin: 0; block-size: 2000px; }
  .t { position: absolute; }
  .outer-anchor { anchor-name: --outer; }
</style>
<x-pop id="p1" class="t" style="inset: 40px auto auto 40px"><button slot="trigger">One</button>Panel one</x-pop>
<x-pop id="p2" class="t" style="inset: 40px auto auto 300px"><button slot="trigger">Two</button>Panel two</x-pop>
<x-pop id="low" class="t" style="inset: auto auto 10px 40px; position: fixed"><button slot="trigger">Low</button>Low panel</x-pop>
<x-slotted id="ps" class="t" style="inset: 120px auto auto 40px"><button slot="trigger">Slotted</button>Slotted anchor</x-slotted>
<button id="outer" class="t outer-anchor" style="inset: 120px auto auto 300px">Outer</button>
<x-outer-ref id="po" class="t" style="inset: 400px auto auto 40px"></x-outer-ref>
<x-pop id="parent" class="t" style="inset: 200px auto auto 40px"><button slot="trigger">Parent</button>
  <x-pop id="child"><button slot="trigger">Child</button>Child panel</x-pop>
</x-pop>
<x-menu id="menu" class="t" style="inset: 200px auto auto 400px"></x-menu>
<x-pop id="sib-a" class="t" style="inset: 300px auto auto 40px"><button slot="trigger" id="sib-a-btn">A</button><button id="inside-a">in A</button></x-pop>
<x-pop id="sib-b" class="t" style="inset: 300px auto auto 400px"><button slot="trigger">B</button>B panel</x-pop>
<x-toasts id="toasts"></x-toasts>
<x-dialog id="dialog"></x-dialog>
<script type="module">
  import { html, css } from 'lit';
  import { UiElement } from '@heliumui/core';
  import { OverlayController, supportsAnchorPositioning } from '@heliumui/core/overlay';
  const r = (window.results = {});
  const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  const panelCss = css\`
    .anchor { anchor-name: --ui-anchor; display: inline-block; }
    [popover] {
      position-anchor: --ui-anchor;
      position-area: block-end span-inline-end;
      position-try-fallbacks: flip-block, flip-inline;
      margin: 4px; inset: auto; padding: 4px; border: 1px solid;
    }\`;
  // No class fields: native fields would shadow Lit's accessors.
  class Pop extends UiElement {
    static properties = { open: { type: Boolean, reflect: true } };
    static styles = panelCss;
    constructor() {
      super();
      this.open = false;
      this.overlay = new OverlayController(this, {
        panel: () => this.renderRoot.querySelector('[popover]'),
        anchor: () => this.renderRoot.querySelector('.anchor'),
      });
    }
    get panel() { return this.renderRoot.querySelector('[popover]'); }
    get anchorEl() { return this.renderRoot.querySelector('.anchor'); }
    render() {
      return html\`<span class="anchor"><slot name="trigger"></slot></span><div popover="auto" part="panel"><slot></slot></div>\`;
    }
  }
  customElements.define('x-pop', Pop);
  // Anchor on the slotted trigger itself (::slotted), no wrapper.
  class Slotted extends Pop {
    static styles = [panelCss, css\`::slotted([slot='trigger']) { anchor-name: --ui-anchor; }\`];
    get anchorEl() { return this.querySelector('[slot=trigger]'); }
    render() { return html\`<slot name="trigger"></slot><div popover="auto" part="panel"><slot></slot></div>\`; }
  }
  customElements.define('x-slotted', Slotted);
  // A panel in a shadow root referencing an anchor-name set in the document.
  class OuterRef extends Pop {
    static styles = css\`[popover] { position-anchor: --outer; position-area: block-end; inset: auto; margin: 0; }\`;
    get anchorEl() { return document.getElementById('outer'); }
    render() { return html\`<div popover="manual" part="panel">outer ref</div>\`; }
  }
  customElements.define('x-outer-ref', OuterRef);
  // Submenu rendered inside the parent menu's panel, same shadow root (TDD §11).
  class Menu extends UiElement {
    static styles = panelCss;
    render() {
      return html\`<span class="anchor"><button>Menu</button></span>
        <div popover="auto" id="m1">Item <div popover="auto" id="m2">Sub item</div></div>\`;
    }
  }
  customElements.define('x-menu', Menu);
  class Toasts extends UiElement {
    static styles = css\`[popover] { inset: auto 0 0 auto; margin: 0; inline-size: 200px; block-size: 80px; border: 0; background: Mark; }\`;
    render() { return html\`<div popover="manual" part="region"><button id="toast-btn">Undo</button></div>\`; }
    get region() { return this.renderRoot.querySelector('[popover]'); }
    get button() { return this.renderRoot.querySelector('button'); }
  }
  customElements.define('x-toasts', Toasts);
  class Dialog extends Pop {
    static styles = css\`dialog { inset: 0; margin: 0; inline-size: 100vw; block-size: 100vh; max-inline-size: none; max-block-size: none; }\`;
    render() { return html\`<dialog part="panel"><button>OK</button><slot></slot></dialog>\`; }
    get panel() { return this.renderRoot.querySelector('dialog'); }
    constructor() { super(); this.overlay = new OverlayController(this, { panel: () => this.panel }); }
  }
  customElements.define('x-dialog', Dialog);

  const $ = (id) => document.getElementById(id);
  const rect = (el) => el.getBoundingClientRect();
  const isOpen = (el) => el.matches(':popover-open');
  try {
    await Promise.all([...document.querySelectorAll('*')].map((e) => e.updateComplete));
    r.supportsAnchorPositioning = supportsAnchorPositioning();

    // 1. Two instances reuse --ui-anchor; each panel sits under its own anchor.
    for (const id of ['p1', 'p2', 'ps']) {
      const p = $(id);
      p.overlay.show(); await p.updateComplete; await frame();
      const a = rect(p.anchorEl), b = rect(p.panel);
      r[id] = { dy: Math.round(b.top - a.bottom), dx: Math.round(b.left - a.left), open: isOpen(p.panel) };
      p.overlay.hide(); await p.updateComplete;
    }
    // Flip: an anchor at the bottom of the viewport puts the panel above it.
    const low = $('low');
    low.overlay.show(); await frame();
    r.flip = Math.round(rect(low.anchorEl).top - rect(low.panel).bottom);
    low.overlay.hide();
    // Outer-scope anchor name referenced from a shadow root.
    const po = $('po');
    po.panel.showPopover(); await frame();
    r.outerRef = Math.round(rect(po.panel).top - rect($('outer')).bottom);
    r.outerRefNoName = Math.round(rect(po.panel).top);
    po.panel.hidePopover();

    // 2. Nested auto popovers across shadow roots: child x-pop slotted into parent's panel.
    const parent = $('parent'), child = $('child');
    parent.overlay.show(); await frame();
    child.overlay.show(); await frame();
    r.nestedBothOpen = isOpen(parent.panel) && isOpen(child.panel);
    child.overlay.hide(); parent.overlay.hide(); await frame();
    // Same shadow root, DOM-nested submenu.
    const m1 = $('menu').renderRoot.getElementById('m1'), m2 = $('menu').renderRoot.getElementById('m2');
    m1.showPopover(); m2.showPopover();
    r.submenuBothOpen = isOpen(m1) && isOpen(m2);
    m2.hidePopover(); m1.hidePopover();
    // Unrelated siblings: opening B closes A ...
    const A = $('sib-a'), B = $('sib-b');
    A.panel.showPopover(); B.panel.showPopover();
    r.siblingsCloseEachOther = !isOpen(A.panel) && isOpen(B.panel);
    B.panel.hidePopover();
    // ... unless B is opened with a source inside A's panel (invoker relationship).
    A.panel.showPopover();
    try { B.panel.showPopover({ source: $('inside-a') }); r.sourceKeepsParent = isOpen(A.panel) && isOpen(B.panel); }
    catch (e) { r.sourceKeepsParent = 'error: ' + e.message; }
    B.panel.hidePopover(); A.panel.hidePopover();
    window.ready = true;
  } catch (e) { r.error = e.message + e.stack; window.ready = true; }
</script>`,
);
const r = await page.evaluate(() => window.results);

// Light dismiss for the nested case, with real input.
await page.evaluate(async () => {
  const parent = document.getElementById('parent');
  const child = document.getElementById('child');
  parent.overlay.show();
  child.overlay.show();
  await new Promise(requestAnimationFrame);
});
const childPanel = await page.evaluateHandle(() => document.getElementById('child').panel);
const box = await childPanel.boundingBox();
await page.mouse.click(box.x + 2, box.y + 2);
r.clickInChildKeepsBoth = await page.evaluate(
  () =>
    document.getElementById('parent').panel.matches(':popover-open') &&
    document.getElementById('child').panel.matches(':popover-open'),
);
await page.keyboard.press('Escape');
r.escapeClosesChildFirst = await page.evaluate(
  () =>
    document.getElementById('parent').panel.matches(':popover-open') &&
    !document.getElementById('child').panel.matches(':popover-open'),
);
await page.mouse.click(700, 700);
r.outsideClickClosesAll = await page.evaluate(
  () =>
    !document.getElementById('parent').panel.matches(':popover-open') &&
    !document.getElementById('parent').open,
);

// 3. Toast over modal.
// Paint order, independent of hit testing (inert content is skipped by elementFromPoint):
// the toast region is painted in the system Mark colour (yellow); the dialog in Canvas.
const painted = async () => {
  const shot = await page.screenshot({
    clip: { x: toastBox.x + 60, y: toastBox.y + 20, width: 1, height: 1 },
  });
  return shot.toString('base64');
};
const order = async () =>
  page.evaluate(() => {
    const t = document.getElementById('toasts');
    const b = t.button.getBoundingClientRect();
    let el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    while (el?.shadowRoot) {
      const inner = el.shadowRoot.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
      if (!inner || inner === el) break;
      el = inner;
    }
    return el === t.button ? 'toast' : el?.localName;
  });
await page.evaluate(() => document.getElementById('toasts').region.showPopover());
const toastBox = await page.evaluate(() => {
  const b = document.getElementById('toasts').button.getBoundingClientRect();
  return { x: b.x, y: b.y };
});
await page.evaluate(() => document.getElementById('dialog').overlay.show());
r.toastAfterModalOpen = await order();
const beforeReshow = await painted();
await page.evaluate(() => {
  const region = document.getElementById('toasts').region;
  region.hidePopover();
  region.showPopover();
});
r.toastAfterReshow = await order();
r.dialogStillOpen = await page.evaluate(() =>
  document.getElementById('dialog').panel.matches(':modal'),
);
r.toastClick = await page.evaluate(() => {
  const t = document.getElementById('toasts');
  window.toastClicks = 0;
  t.button.addEventListener('click', () => window.toastClicks++);
  const b = t.button.getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
});
await page.mouse.click(r.toastClick.x, r.toastClick.y);
r.toastClickable = await page.evaluate(() => window.toastClicks === 1);
r.toastFocusable = await page.evaluate(() => {
  const t = document.getElementById('toasts');
  t.button.focus();
  return t.shadowRoot.activeElement === t.button;
});
await page.evaluate(() => document.getElementById('toasts').region.hidePopover());
const canvasPixel = await painted();
await page.evaluate(() => document.getElementById('toasts').region.showPopover());
r.toastPaintedOnTop = (await painted()) !== canvasPixel;
r.toastPaintedBeforeReshow = beforeReshow !== canvasPixel;
// Fix candidate: while a modal is open, move the toast host into the dialog host's light DOM
// (slotted into the <dialog>), so it is a flat-tree descendant of the modal and not inert.
await page.evaluate(async () => {
  const t = document.getElementById('toasts');
  document.getElementById('dialog').append(t); // disconnect closes the popover
  await t.updateComplete;
  t.region.showPopover();
});
r.movedTopmost = await order();
await page.mouse.click(r.toastClick.x, r.toastClick.y);
r.movedClickable = await page.evaluate(() => window.toastClicks === 1);
r.movedFocusable = await page.evaluate(() => {
  const t = document.getElementById('toasts');
  t.button.focus();
  return t.shadowRoot.activeElement === t.button;
});
const version = browser.version();
await browser.close();
console.log(`Chromium ${version}`, JSON.stringify(r, null, 1), page.errors);
const near = (v, want, tol = 2) => typeof v === 'number' && Math.abs(v - want) <= tol;
const ok = report('S4 overlays', [
  { check: 'CSS anchor positioning supported (no fallback load)', ok: r.supportsAnchorPositioning },
  {
    check: 'anchor + panel in one shadow root, instance 1',
    ok: near(r.p1?.dy, 4) && near(r.p1?.dx, 4),
    detail: JSON.stringify(r.p1),
  },
  {
    check: 'second instance reuses --ui-anchor, positioned on its own anchor',
    ok: near(r.p2?.dy, 4) && near(r.p2?.dx, 4),
    detail: JSON.stringify(r.p2),
  },
  {
    check: '::slotted() trigger as the anchor (no wrapper)',
    ok: near(r.ps?.dy, 4),
    detail: JSON.stringify(r.ps),
  },
  {
    check: 'position-try-fallbacks flips above near the viewport bottom',
    ok: near(r.flip, 4),
    detail: `gap ${r.flip}px`,
  },
  {
    check: 'shadow-root panel referencing a document anchor-name',
    ok: true,
    detail: near(r.outerRef, 0) ? 'resolves' : `does not resolve (panel top ${r.outerRefNoName}px)`,
  },
  {
    check: 'nested auto popovers across shadow roots (child slotted in parent panel)',
    ok: r.nestedBothOpen === true,
  },
  { check: 'click inside the child keeps both open', ok: r.clickInChildKeepsBoth },
  { check: 'Escape closes the child only', ok: r.escapeClosesChildFirst },
  { check: 'outside click closes the stack and syncs open=false', ok: r.outsideClickClosesAll },
  { check: 'DOM-nested submenu in one shadow root', ok: r.submenuBothOpen },
  { check: 'unrelated auto popovers close each other', ok: r.siblingsCloseEachOther },
  {
    check: 'showPopover({ source }) inside the parent keeps it open',
    ok: r.sourceKeepsParent === true,
    detail: String(r.sourceKeepsParent),
  },
  {
    check: 'toast region opened before a modal is painted under it',
    ok: !r.toastPaintedBeforeReshow,
  },
  {
    check: 'hide + re-show paints the toast region above the modal',
    ok: r.toastPaintedOnTop && r.dialogStillOpen,
    detail: `hit test finds: ${r.toastAfterReshow}`,
  },
  {
    check: 'toast above a modal: pointer click reaches it',
    ok: true,
    detail: r.toastClickable ? 'clickable' : 'inert (no click)',
  },
  {
    check: 'toast above a modal: focusable',
    ok: true,
    detail: r.toastFocusable ? 'focusable' : 'inert (no focus)',
  },
  {
    check: 'toast host moved into the modal (slotted): topmost, clickable, focusable',
    ok: r.movedTopmost === 'toast' && r.movedClickable && r.movedFocusable,
    detail: `${r.movedTopmost}, click ${r.movedClickable}, focus ${r.movedFocusable}`,
  },
]);
process.exitCode = ok && !r.error ? 0 : 1;
