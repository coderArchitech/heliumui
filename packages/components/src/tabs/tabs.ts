import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { ResizeController } from '@heliumui/core/resize';
import {
  RovingTabindexController,
  type RovingTabindexOptions,
} from '@heliumui/core/roving-tabindex';

import { UiTab } from './tab.js';
import { UiTabPanel } from './tab-panel.js';
import styles from './tabs.styles.js';

// The class entry (`@heliumui/ui/tabs/class`) exports all three classes.
export { UiTab, UiTabPanel };

/** `automatic`: arrow keys select the tab they focus. `manual`: Enter or Space selects it. */
export type TabsActivation = 'automatic' | 'manual';

/** Layout of the tab strip, which also decides the arrow keys. */
export type TabsOrientation = 'horizontal' | 'vertical';

/** `detail` of `ui-change`. */
export interface TabsChangeDetail {
  /** The `value` of the tab the user selected (its index as a string when it has none). */
  value: string;
}

/**
 * Keyboard support (APG tabs pattern): the tab list is one tab stop. ArrowLeft and ArrowRight
 * swap in right-to-left text. Disabled tabs are skipped.
 */
export const tabsKeyboard = [
  { keys: ['Tab'], action: 'Move focus to the selected tab, then to its panel' },
  {
    keys: ['ArrowRight'],
    action:
      'Focus the next tab (previous in RTL), wrapping; horizontal. Selects it with automatic activation',
  },
  {
    keys: ['ArrowLeft'],
    action:
      'Focus the previous tab (next in RTL), wrapping; horizontal. Selects it with automatic activation',
  },
  {
    keys: ['ArrowDown'],
    action: 'Focus the next tab, wrapping; vertical. Selects it with automatic activation',
  },
  {
    keys: ['ArrowUp'],
    action: 'Focus the previous tab, wrapping; vertical. Selects it with automatic activation',
  },
  { keys: ['Home'], action: 'Focus the first tab. Selects it with automatic activation' },
  { keys: ['End'], action: 'Focus the last tab. Selects it with automatic activation' },
  { keys: ['Enter', ' '], action: 'Select the focused tab (manual activation)' },
] as const satisfies KeyboardMap;

let ids = 0;

/** The key of the tab at `index`: its `value`, else its index. */
const keyOf = (tab: UiTab, index: number) => tab.value || String(index);

/**
 * Layers of related content in one place, one layer at a time: a strip of `ui-tab` elements
 * and the `ui-tab-panel` of the selected tab. Arrow keys move between the tabs; a strip that
 * does not fit scrolls, with scroll buttons for pointer users.
 *
 * @tag ui-tabs
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot - The `ui-tab-panel` elements, in the order of their tabs.
 * @slot tab - The `ui-tab` elements. A `ui-tab` puts itself in this slot when it has no `slot` attribute.
 * @slot label - A visible label for the tab list. Use the `label` attribute for one that is not shown.
 * @csspart label - The visible label. Not rendered without the `label` slot.
 * @csspart header - The tab strip: the tab list and its scroll buttons.
 * @csspart body - The box around the panels.
 * @cssprop --ui-tabs-border-color - Colour of the line under the tab strip. Defaults to `--ui-color-border-subtle`.
 * @cssstate overflow - The tabs do not fit in the strip, which scrolls and shows its scroll buttons.
 * @fires {CustomEvent<TabsChangeDetail>} ui-change - The user selected another tab (click; arrow keys, Home or End with automatic activation; Enter or Space with manual activation). Cancelable: `preventDefault()` keeps the current tab. Not fired when `value` is set from code.
 */
export class UiTabs extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    value: { reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
    activation: { reflect: true, useDefault: true },
    orientation: { reflect: true, useDefault: true },
  };

  /**
   * The selected tab's `value` (its index as a string when it has none). Empty or unknown
   * values select the first enabled tab and are replaced with its value. Setting it from code
   * fires no event.
   */
  value = '';

  /** Accessible name of the tab list, not shown. The `label` slot shows a visible one instead. */
  label = '';

  /** `automatic` selects a tab as soon as the arrow keys focus it; `manual` waits for Enter or Space. */
  activation: TabsActivation = 'automatic';

  /** A strip above the panels (`horizontal`) or beside them (`vertical`). */
  orientation: TabsOrientation = 'horizontal';

  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['label']);
  /** The roving controller reads `orientation` on every key press; `willUpdate` keeps it current. */
  readonly #rovingOptions: RovingTabindexOptions<UiTab> = {
    items: () => this.tabs,
    skip: (tab) => tab.disabled,
    onMove: (tab) => this.activation === 'automatic' && this.#select(tab),
  };
  readonly #roving = new RovingTabindexController<UiTab>(this, this.#rovingOptions);
  /** The selected tab, derived from `value` in `willUpdate`. */
  #selected: UiTab | undefined;
  /** The tab that was selected at the last sync, to move the tab stop only when it changes. */
  #synced: UiTab | undefined;

  /** The `ui-tab` children, in order. */
  get tabs(): UiTab[] {
    if (isServer) return []; // No light DOM on the server (TDD §18): the client fills it in after hydration.
    return [...this.children].filter((el): el is UiTab => el instanceof UiTab);
  }

  /** The `ui-tab-panel` children, in order. */
  get panels(): UiTabPanel[] {
    if (isServer) return [];
    return [...this.children].filter((el): el is UiTabPanel => el instanceof UiTabPanel);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeydown);
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKeydown);
  }

  /** Focuses the selected tab. */
  override focus(options?: FocusOptions): void {
    this.#selected?.focus(options);
  }

  /** The panel shown for `tab`: the panel with its `value`, else the one at its position. */
  #panelOf(tab: UiTab, index: number, panels = this.panels) {
    return (tab.value && panels.find((panel) => panel.value === tab.value)) || panels[index];
  }

  /** The tab an event came from, if it is one of this element's tabs. */
  #tabOf(event: Event) {
    const tabs = this.tabs;
    return event.composedPath().find((node): node is UiTab => tabs.includes(node as UiTab));
  }

  /** The user picked `tab`: fire `ui-change` and select it unless the event is cancelled. */
  #select(tab: UiTab) {
    if (tab.disabled || tab === this.#selected) return;
    const value = keyOf(tab, this.tabs.indexOf(tab));
    if (
      !this.emit<TabsChangeDetail>('ui-change', { value }, { cancelable: true }).defaultPrevented
    ) {
      this.value = value;
    }
  }

  #onClick = (event: MouseEvent) => {
    const tab = this.#tabOf(event);
    if (tab) this.#select(tab);
  };

  #onKeydown = (event: KeyboardEvent) => {
    const tab = (event.key === 'Enter' || event.key === ' ') && this.#tabOf(event);
    if (!tab) return;
    event.preventDefault(); // no page scroll on Space
    this.#select(tab);
  };

  async #onSlotChange() {
    // Tabs and panels that are not defined yet (the autoloader, lazy imports) count once they are.
    const pending = [...this.querySelectorAll(':scope > :not(:defined)')].map((el) =>
      customElements.whenDefined(el.localName),
    );
    this.requestUpdate();
    if (pending.length) {
      await Promise.all(pending);
      this.requestUpdate();
    }
  }

  /** Shows the scroll buttons while the tab list overflows (a `ResizeObserver` callback or a frame after an update). */
  #measure() {
    const list = this.renderRoot.querySelector('[role="tablist"]');
    const overflow =
      this.orientation === 'horizontal' && !!list && list.scrollWidth > list.clientWidth + 1;
    if (overflow) this.#internals.states.add('overflow');
    else this.#internals.states.delete('overflow');
  }

  /** Scrolls the tab list by most of its width, towards the inline start (`-1`) or end (`1`). */
  #scroll(direction: -1 | 1) {
    const list = this.renderRoot.querySelector('[role="tablist"]')!;
    const rtl = getComputedStyle(this).direction === 'rtl';
    list.scrollBy({ left: direction * (rtl ? -1 : 1) * list.clientWidth * 0.8 });
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    this.#rovingOptions.orientation = this.orientation;
    const tabs = this.tabs;
    const selected =
      tabs.find((tab, i) => !tab.disabled && keyOf(tab, i) === this.value) ??
      tabs.find((tab) => !tab.disabled);
    this.#selected = selected;
    if (selected) this.value = keyOf(selected, tabs.indexOf(selected));
  }

  protected override firstUpdated(): void {
    // Watches the tab list for overflow, from the first update (client only).
    new ResizeController(this, {
      target: () => this.renderRoot.querySelector('[role="tablist"]'),
      callback: () => this.#measure(),
    });
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const tabs = this.tabs;
    const panels = this.panels;
    const selected = this.#selected;
    const shown = selected && this.#panelOf(selected, tabs.indexOf(selected), panels);
    // IDs among light-DOM siblings, generated when missing (TDD §20): every reference stays in
    // the tree that holds the tabs and panels.
    tabs.forEach((tab, i) => {
      tab.id ||= `ui-tab-${++ids}`;
      tab.selected = tab === selected;
      tab.dataset.orientation = this.orientation;
      const panel = this.#panelOf(tab, i, panels);
      if (panel) {
        panel.id ||= `ui-tab-panel-${++ids}`;
        tab.setAttribute('aria-controls', panel.id);
        panel.setAttribute('aria-labelledby', tab.id);
      } else tab.removeAttribute('aria-controls');
    });
    for (const panel of panels) {
      panel.tabIndex = 0;
      panel._show(panel === shown);
    }
    if (selected !== this.#synced) this.#roving.setActive(selected);
    this.#synced = selected;
    // Added or removed tabs change the overflow without resizing the list.
    requestAnimationFrame(() => this.#measure());
  }

  override render() {
    const hasLabel = this.#slots.has('label');
    const vertical = this.orientation === 'vertical';
    // The scroll buttons are for pointers only: the arrow keys reach every tab and focusing a
    // tab scrolls it into view, so they are hidden from assistive technology and the tab order.
    // Chevrons drawn inline (the core glyphs would grow the base runtime), mirrored in RTL.
    const scroll = (direction: -1 | 1) =>
      html`<button
        class="scroll"
        type="button"
        tabindex="-1"
        aria-hidden="true"
        @click=${() => this.#scroll(direction)}
      >
        <svg
          width="1em"
          height="1em"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d=${direction < 0 ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
        </svg>
      </button>`;
    return html`
      <div part="label" id="label" ?hidden=${!hasLabel}><slot name="label"></slot></div>
      <div part="header">
        ${scroll(-1)}
        <div
          role="tablist"
          aria-label=${this.label || nothing}
          aria-labelledby=${hasLabel ? 'label' : nothing}
          aria-orientation=${vertical ? 'vertical' : nothing}
        >
          <slot name="tab" @slotchange=${this.#onSlotChange}></slot>
        </div>
        ${scroll(1)}
      </div>
      <div part="body"><slot @slotchange=${this.#onSlotChange}></slot></div>
    `;
  }
}
