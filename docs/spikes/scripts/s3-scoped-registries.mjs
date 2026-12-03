// Spike S3 (TDD §13): heliumui components defined only in scoped custom element registries.
// Run: node docs/spikes/scripts/s3-scoped-registries.mjs (after building @heliumui/ui).
import { launch, open, report } from './harness.mjs';

const browser = await launch();
const page = await open(
  browser,
  `<script>window.ready = false;</script>
<div id="mfe-a"></div><div id="mfe-b"></div><div id="lit-host"></div>
<script type="module">
  import { html, render } from 'lit';
  import { UiButton } from '@heliumui/ui/button/class';
  import { UiInput } from '@heliumui/ui/input/class';
  import { UiCheckbox } from '@heliumui/ui/checkbox/class';
  import { UiElement } from '@heliumui/core';
  import { OverlayController } from '@heliumui/core/overlay';
  const r = (window.results = {});
  const settle = () => new Promise((res) => requestAnimationFrame(() => setTimeout(res)));
  try {
    r.supported = typeof CustomElementRegistry === 'function' &&
      (() => { try { new CustomElementRegistry(); return true; } catch { return false; } })();

    // Two micro-frontends, each with its own registry and its own "version" of ui-button.
    class ButtonA extends UiButton { static flavour = 'A'; }
    class ButtonB extends UiButton { static flavour = 'B'; }
    const regA = new CustomElementRegistry();
    regA.define('ui-button', ButtonA);
    regA.define('ui-input', class extends UiInput {});
    regA.define('ui-checkbox', class extends UiCheckbox {});
    // A popover component built on OverlayController, also only in the scoped registry.
    class Pop extends UiElement {
      static properties = { open: { type: Boolean, reflect: true } };
      // No class fields: native fields would shadow Lit's accessors (TS uses useDefineForClassFields: false).
      constructor() {
        super();
        this.open = false;
        this.overlay = new OverlayController(this, { panel: () => this.renderRoot.querySelector('[popover]') });
      }
      render() { return html\`<div popover="auto" part="panel">panel</div>\`; }
    }
    regA.define('ui-pop', Pop);
    const regB = new CustomElementRegistry();
    regB.define('ui-button', ButtonB);

    const rootA = document.getElementById('mfe-a').attachShadow({ mode: 'open', customElementRegistry: regA });
    const rootB = document.getElementById('mfe-b').attachShadow({ mode: 'open', customElementRegistry: regB });
    rootA.innerHTML = \`<form><ui-button variant="primary">Pay</ui-button>
      <ui-input label="Email" name="email" value="a@b.c" required></ui-input>
      <ui-checkbox label="Terms" name="terms" checked></ui-checkbox>
      <ui-button type="submit">Send</ui-button></form><ui-pop></ui-pop>\`;
    rootB.innerHTML = '<ui-button>Pay</ui-button>';
    await settle();
    const a = rootA.querySelector('ui-button'), b = rootB.querySelector('ui-button');
    r.globalDefined = !!customElements.get('ui-button');
    r.upgradedA = a instanceof ButtonA && !!a.shadowRoot?.querySelector('button');
    r.upgradedB = b instanceof ButtonB;
    r.rootRegistry = rootA.customElementRegistry === regA;
    r.elementRegistry = a.customElementRegistry === regA;
    // Our own shadow roots use the global registry; that is fine, they hold only native elements.
    r.innerRootRegistry = a.shadowRoot.customElementRegistry === customElements;

    // Forms: FormData, validity, reset, fieldset disabling across the scoped tree.
    const form = rootA.querySelector('form');
    const input = rootA.querySelector('ui-input');
    r.formData = [...new FormData(form)].map(([k, v]) => k + '=' + v).join('&');
    input.value = '';
    await input.updateComplete;
    r.invalidBlocks = form.checkValidity() === false && input.validity.valueMissing;
    form.reset();
    await input.updateComplete;
    r.resetRestores = input.value === 'a@b.c';

    // Popover API through OverlayController.
    const pop = rootA.querySelector('ui-pop');
    pop.open = true;
    await pop.updateComplete; await settle();
    r.popoverOpen = pop.renderRoot.querySelector('[popover]').matches(':popover-open');
    pop.open = false; await pop.updateComplete;

    // document.createElement uses the global registry: the element stays undefined.
    const viaDocument = document.createElement('ui-button');
    rootA.append(viaDocument);
    await settle();
    r.documentCreateElement = viaDocument instanceof ButtonA ? 'upgraded' : 'not upgraded';
    viaDocument.remove();
    const withOption = document.createElement('ui-button', { customElementRegistry: regA });
    rootA.append(withOption);
    await settle();
    r.createElementOption = withOption instanceof ButtonA ? 'upgraded' : 'not upgraded';
    withOption.remove();

    // Lit rendering *into* the scoped root (what a framework would do).
    const holder = document.createElement('div');
    rootA.append(holder);
    render(html\`<ui-button>From Lit</ui-button>\`, holder);
    await settle();
    r.litDefault = holder.querySelector('ui-button') instanceof ButtonA ? 'upgraded' : 'not upgraded';
    // Lit with creationScope: the shadow root's registry creates the elements.
    const holder2 = document.createElement('div');
    rootA.append(holder2);
    r.shadowRootImportNode = typeof rootA.importNode;
    try {
      render(html\`<ui-button>From Lit</ui-button>\`, holder2, {
        creationScope: { importNode: (node, deep) => document.importNode(node, { selfOnly: !deep, customElementRegistry: regA }) },
      });
      await settle();
      r.litCreationScope = holder2.querySelector('ui-button') instanceof ButtonA ? 'upgraded' : 'not upgraded';
    } catch (e) { r.litCreationScope = 'error: ' + e.message; }
    // initialize(): upgrade a subtree created by the global document into the registry.
    const late = document.createElement('div');
    late.innerHTML = '<ui-button>Late</ui-button>';
    rootA.append(late);
    try { regA.initialize?.(late); regA.upgrade(late); } catch (e) { r.initializeError = e.message; }
    await settle();
    r.initializeUpgrade = late.firstElementChild instanceof ButtonA ? 'upgraded' : 'not upgraded';
  } catch (e) {
    r.error = e.message + '\\n' + e.stack;
  }
  window.ready = true;
</script>`,
);
const r = await page.evaluate(() => window.results);
const version = browser.version();
await browser.close();
console.log(`Chromium ${version}`, JSON.stringify(r, null, 1), page.errors);
const ok = report('S3 scoped registries', [
  { check: 'CustomElementRegistry is constructible', ok: r.supported },
  { check: 'ui-button not in the global registry', ok: !r.globalDefined },
  {
    check: 'innerHTML in a scoped root upgrades from that registry',
    ok: r.upgradedA && r.rootRegistry && r.elementRegistry,
  },
  { check: 'two registries, two classes for the same tag', ok: r.upgradedA && r.upgradedB },
  {
    check: "component's own shadow root uses the global registry (holds native elements only)",
    ok: r.innerRootRegistry,
  },
  {
    check: 'form association: FormData',
    ok: r.formData === 'email=a@b.c&terms=on',
    detail: r.formData,
  },
  { check: 'form association: validation and reset', ok: r.invalidBlocks && r.resetRestores },
  { check: 'Popover API via OverlayController in a scoped element', ok: r.popoverOpen },
  {
    check: 'document.createElement + append into the scoped root',
    ok: true,
    detail: r.documentCreateElement,
  },
  {
    check: 'document.createElement(tag, { customElementRegistry })',
    ok: r.createElementOption === 'upgraded',
    detail: r.createElementOption,
  },
  { check: 'Lit render() into the scoped root, default', ok: true, detail: r.litDefault },
  {
    check: 'Lit render() with creationScope (importNode with the registry)',
    ok: r.litCreationScope === 'upgraded',
    detail: r.litCreationScope,
  },
  {
    check: 'registry.initialize()/upgrade() on a late subtree',
    ok: true,
    detail: r.initializeUpgrade + (r.initializeError ? ` (${r.initializeError})` : ''),
  },
]);
process.exitCode = ok && !r.error ? 0 : 1;
