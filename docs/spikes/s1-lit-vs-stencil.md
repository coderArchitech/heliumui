# Spike S1: authoring library, Lit vs Stencil

| | |
| --- | --- |
| Task | P0-05 (TDD §28; open decision in §29) |
| Date | 2026-12-03 |
| Outcome | **Keep Lit** (the TDD default). Recorded in [ADR-009](../adr/0009-lit-as-the-authoring-library.md). |

## Question

TDD §29 leaves the authoring library open: Lit 3 (default) or Stencil. The spike builds the same component in both and compares bundle size, render speed, developer experience and the framework adapter output.

## Setup

- **Lit:** `ui-button` as it is in this repository (`packages/components/src/button`), built by the normal Vite library build.
- **Stencil:** a port of `ui-button` with the same props (`variant`, `size`, `disabled`, `loading`, `type`, `name`, `value`, `href`, `target`), the same form behaviour (`formAssociated`, `@AttachInternals`, submit through a temporary native button, `formDisabledCallback`), the same slots and parts, and **the same CSS** (the compiled `UiButton.styles` text, so styles cost the same on both sides). Built in a temporary directory outside the repository with `@stencil/core` **4.45.5** (`dist-custom-elements`, `--prod`) and `@stencil/react-output-target` **1.8.1**. A second trivial component (`ui-dummy`) was added so Stencil splits its runtime into a shared chunk and the per-component cost can be read. Source in the [appendix](#appendix-stencil-port).
- **Select** (TDD §28 asks for Button and Select): not built. `ui-select` does not exist in Lit yet (P1-20), so there is nothing to compare it with; see [Limits](#limits).
- **Measurement:** esbuild 0.28 (minified ESM, `production` condition, Lit or the Stencil runtime bundled), gzip -9 and brotli 11, as in the R-13 comparison (`apps/benchmarks/compare`). Render: Playwright with Chromium 158.0.8127.36 in this container, a fresh page per sample, time to create 1,000 buttons, wait for them to render (`updateComplete` / `componentOnReady()`), lay out and reach the next frame; median of 21 samples, two rounds.

## Results

### Size

| Bundle (bytes) | Minified | gzip | brotli |
| --- | --- | --- | --- |
| Lit `ui-button`, everything included (Lit, core, CSS) | 22,363 | 8,465 | **7,562** |
| Stencil `ui-button`, everything included (runtime, CSS) | 18,855 | 8,118 | **7,275** |
| Lit `ui-button` alone (Lit and `@heliumui/core` external) | 4,702 | 1,716 | **1,430** |
| Stencil `ui-button` alone (shared runtime chunk external) | 5,266 | 2,130 | **1,806** |
| React adapter shared runtime: ours (`@lit/react` + generator) | | | 454 |
| React adapter shared runtime: `@stencil/react-output-target/runtime` (also `@lit/react` inside) | 2,176 | | 987 |

A single button is about 290 B smaller in Stencil, because Stencil's shared part (about 5.5 KB) is smaller than Lit plus the core modules the button pulls in (about 6.1 KB). Each component costs about 25% more in Stencil (1.8 vs 1.4 KB for the button), so from the second or third component on the Lit total is smaller; the "all P0 components" budget (45 KB) and the typical page (about 15 components) favour Lit. Only the Lit button meets the 1.5 KB "simple" budget.

### Render speed (1,000 buttons, Chromium, median of 21)

| Round | Lit | Stencil |
| --- | --- | --- |
| 1 | 58.2 ms | 66.0 ms |
| 2 | 63.0 ms | 75.5 ms |

Lit is 12–17% faster. A likely cause: Stencil schedules the first render through its own task queue, while Lit renders in a microtask after connection (not profiled further).

### Developer experience and fit with the existing pipeline

| Topic | Lit (current) | Stencil |
| --- | --- | --- |
| Build | Vite library build, one ES module per source file, `tsc` declarations, `development` export condition (TDD §5) | Its own compiler; output layout is Stencil's (`dist/components/*.js` plus hashed shared chunks). The unbundled per-file layout, `#env` dev/prod split and CDN build would need to be redone. Build of two components: 0.5 s (2.0 s with start-up) |
| Manifest and codegen | `@custom-elements-manifest/analyzer` reads the classes; every adapter, type and docs file is generated from `custom-elements.json` (ADR-005) | The CEM analyzer does not understand Stencil components; Stencil emits its own `docs-json`. `packages/codegen` would have to be rewritten against it or a converter maintained |
| Tests | Vitest 4 Browser Mode in three engines, Storybook stories as tests (TDD §21) | Stencil's own spec/e2e runners by default; Vitest needs a Stencil compiler plugin |
| Authoring | Plain classes with `static properties` (no decorators, see [reference-components.md](../contributing/reference-components.md)), tagged templates | Decorators required (`@Component`, `@Prop`, `@Element`, `@AttachInternals`), JSX. Its JSX types rejected `hidden` on `<slot>` (needed a spread workaround) |
| Adapters | In-house React, Angular and Vue generators, done and size-checked (P0-35..P0-37, spike S2) | Official React, Angular and Vue output targets. The React target requires `externalRuntime: false` (each component bundles the runtime it needs, deduplicated through shared chunks) |
| Ecosystem | Lit is an OpenJS Foundation project, the most used web-component library (PRD option A) | Maintained by Ionic; 5.0 in release candidates at the time of the spike |

### Adapter output

Stencil's React output target generates one `createComponent` call per component, the same shape as our generator, and sits on `@lit/react` too. Our generated wrappers are 19–24 B per component (React) with a 454 B shared runtime; Stencil's shared runtime is 987 B. Angular and Vue output targets exist but were not built here, because S2 already settled our generators.

## Limits

- Select was not built in either library (it does not exist yet). The decision does not hinge on it: the measured per-component and runtime differences come from the libraries, not from the component, and Select's hard parts (overlay, roving focus, form value) live in our core controllers either way.
- Only Chromium was available. Firefox and WebKit render timings were not measured.
- The Stencil numbers use `dist-custom-elements`; Stencil's lazy-loading `dist` output was not measured, because it does not fit the per-component imports the PRD requires (`FR-PKG-3`).

## Recommendation

Keep Lit, the TDD default. It is faster to render, cheaper per component, already carries the whole pipeline (Vite build, manifest, codegen, adapters, Vitest, Storybook) and the three reference components; Stencil would save about 0.3 KB on a one-component page and cost a rewrite of the build, codegen and test setup.

## Reproduce

```sh
mkdir stencil-spike && cd stencil-spike && npm init -y
npm install --ignore-scripts @stencil/core@4.45.5 @stencil/react-output-target@1.8.1
# add stencil.config.ts, tsconfig.json and src/components/ui-button/ from the appendix;
# copy the compiled ui-button CSS (UiButton.styles cssText) to ui-button.css
npx stencil build --prod
```

Size: esbuild with the options in `apps/benchmarks/compare/scripts/compare.ts`. Render: the `renderInPage` function of the same script, with `componentOnReady()` awaited for Stencil.

## Appendix: Stencil port

`stencil.config.ts`:

```ts
import { Config } from '@stencil/core';
import { reactOutputTarget } from '@stencil/react-output-target';
export const config: Config = {
  namespace: 'heliumspike',
  outputTargets: [
    { type: 'dist-custom-elements', customElementsExportBehavior: 'single-export-module', externalRuntime: false },
    reactOutputTarget({ outDir: 'react/src' }),
    { type: 'docs-json', file: 'docs.json' },
  ],
};
```

`src/components/ui-button/ui-button.tsx`:

```tsx
import { AttachInternals, Component, Element, Host, Prop, h } from '@stencil/core';

/**
 * Stencil port of ui-button for spike S1 (same props, styles and form behaviour).
 * @slot - Label. @slot prefix - Before the label. @slot suffix - After the label.
 * @part control - The native button or link.
 */
@Component({ tag: 'ui-button', styleUrl: 'ui-button.css', shadow: { delegatesFocus: true }, formAssociated: true })
export class UiButton {
  @Element() host!: HTMLElement;
  @AttachInternals() internals!: ElementInternals;
  /** Visual weight. */
  @Prop({ reflect: true }) variant: 'primary' | 'secondary' | 'tertiary' | 'danger' = 'secondary';
  /** Control size. */
  @Prop({ reflect: true }) size: 'sm' | 'md' | 'lg' = 'md';
  /** Disables the button. */
  @Prop({ reflect: true }) disabled = false;
  /** Shows a spinner and blocks activation. */
  @Prop({ reflect: true }) loading = false;
  /** What the button does in a form. */
  @Prop({ reflect: true }) type: 'button' | 'submit' | 'reset' = 'button';
  /** Submitted name. */
  @Prop({ reflect: true }) name?: string;
  /** Submitted value. */
  @Prop({ reflect: true }) value?: string;
  /** Renders a link. */
  @Prop({ reflect: true }) href?: string;
  /** Link target. */
  @Prop({ reflect: true }) target?: string;

  private formDisabled = false;

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  componentWillLoad() {
    this.host.addEventListener('click', this.onClick);
  }

  private onClick = (event: MouseEvent) => {
    if (this.disabled || this.formDisabled || this.loading) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const form = this.internals.form;
    if (!form || this.href) return;
    if (this.type === 'reset') form.reset();
    else if (this.type === 'submit') {
      if (!form.noValidate && !form.checkValidity()) return;
      const proxy = Object.assign(document.createElement('button'), {
        type: 'submit', hidden: true, formNoValidate: true, name: this.name ?? '', value: this.value ?? '',
      });
      form.append(proxy);
      try { form.requestSubmit(proxy); } finally { proxy.remove(); }
    }
  };

  private hasSlot(name: string) {
    return !!this.host.querySelector(`:scope > [slot="${name}"]`);
  }

  private slot(name: string) {
    return this.hasSlot(name) ? <span part={name}><slot name={name} /></span> : <slot name={name} {...{ hidden: true }} />;
  }

  render() {
    const busy = this.loading ? 'true' : undefined;
    const content = [
      this.slot('prefix'),
      <span part="label"><slot /></span>,
      this.slot('suffix'),
      this.loading ? (
        <span class="spinner"><span data-spinner><svg aria-hidden="true" focusable="false" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.22-8.56" /></svg></span></span>
      ) : null,
    ];
    const disabled = this.disabled || this.formDisabled;
    return (
      <Host>
        {this.href && !disabled ? (
          <a part="control" href={this.href} target={this.target} rel={this.target === '_blank' ? 'noopener noreferrer' : undefined} aria-disabled={busy} aria-busy={busy}>{content}</a>
        ) : (
          <button part="control" type="button" disabled={disabled} aria-disabled={busy} aria-busy={busy}>{content}</button>
        )}
      </Host>
    );
  }
}
```
