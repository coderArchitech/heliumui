// The column menu of ui-data-grid (TDD §19 feature "Column reorder and pinning UI", also the
// single-pointer alternative to dragging for column resize, WCAG 2.5.7). Loaded when the grid is
// `reorderable` or `resizable`. It renders a header's menu button and the menu panel, moves
// focus inside the menu and places the panel where CSS anchor positioning is missing; the grid
// owns which column the menu is for, the actions and their events.
import { html, nothing, type TemplateResult } from 'lit';
import type { LocalizeController } from '@heliumui/core/localize';

/** What a menu item does. */
export type MenuAction =
  'left' | 'right' | 'pin-left' | 'pin-right' | 'unpin' | 'wider' | 'narrower';

/** Id of the menu panel, the `popovertarget` of every menu button. */
const ID = 'column-menu';

/** A header's menu button: opens the menu for its column. Not a tab stop (Alt+ArrowDown opens it). */
export function menuButton(label: string, expanded: boolean, open: () => void): TemplateResult {
  return html`<button
    type="button"
    class="cm"
    tabindex="-1"
    popovertarget=${ID}
    aria-haspopup="menu"
    aria-expanded=${String(expanded)}
    aria-label=${label}
    @click=${open}
  >
    <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="5" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="12" cy="19" r="2" />
    </svg>
  </button>`;
}

/** What the menu offers for one column. */
export interface MenuOptions {
  /** Accessible name of the menu ("Name column options"). */
  label: string;
  localize: LocalizeController;
  reorderable: boolean;
  resizable: boolean;
  /** The column's pinning, in visual terms (`left` or `right`), or `undefined`. */
  pinned: 'left' | 'right' | undefined;
  /** The column can move one place left or right within its pinning group. */
  canLeft: boolean;
  canRight: boolean;
  act(action: MenuAction): void;
  toggle(event: ToggleEvent): void;
}

/** The menu panel: a `popover="auto"` with `role="menu"`, empty until a column is chosen. */
export function menuPanel(o: MenuOptions | undefined): TemplateResult {
  const t = o?.localize;
  const items: [MenuAction, string][] = [];
  if (o?.reorderable && t) {
    if (o.canLeft) items.push(['left', t.term('moveColumnLeft')]);
    if (o.canRight) items.push(['right', t.term('moveColumnRight')]);
    if (o.pinned !== 'left') items.push(['pin-left', t.term('pinColumnLeft')]);
    if (o.pinned !== 'right') items.push(['pin-right', t.term('pinColumnRight')]);
    if (o.pinned) items.push(['unpin', t.term('unpinColumn')]);
  }
  if (o?.resizable && t) {
    items.push(['wider', t.term('widenColumn')], ['narrower', t.term('narrowColumn')]);
  }
  return html`<div
    id=${ID}
    class="menu"
    popover="auto"
    role="menu"
    aria-label=${o?.label ?? nothing}
    @keydown=${menuKeydown}
    @toggle=${(e: ToggleEvent) => o?.toggle(e)}
    @focusout=${(e: FocusEvent) => {
      const menu = e.currentTarget as HTMLElement;
      if (!menu.contains(e.relatedTarget as Node | null)) menu.hidePopover();
    }}
  >
    ${items.map(
      ([action, text]) =>
        html`<button type="button" role="menuitem" tabindex="-1" @click=${() => o!.act(action)}>
          ${text}
        </button>`,
    )}
  </div>`;
}

/** Arrow keys, Home and End move between the items (wrapping); Escape is the popover's own. */
function menuKeydown(event: KeyboardEvent): void {
  const menu = event.currentTarget as HTMLElement;
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const i = items.indexOf(event.target as HTMLElement);
  const n = items.length;
  const next = { ArrowDown: i + 1, ArrowUp: i - 1 + n, Home: 0, End: n - 1 }[event.key];
  if (next === undefined || !n) return;
  event.preventDefault();
  // Arrow keys must not reach the grid's navigation.
  event.stopPropagation();
  items[next % n]!.focus();
}

/**
 * Places the open panel against `anchor` in engines without CSS anchor positioning (the core
 * fallback positioner, imported only there). Returns the cleanup.
 */
export async function placeMenu(
  anchor: HTMLElement,
  panel: HTMLElement,
): Promise<(() => void) | undefined> {
  if (CSS.supports('anchor-name: --a')) return undefined;
  const { autoPosition } = await import('@heliumui/core/position-fallback');
  return autoPosition(anchor, panel, { placement: 'block-end' });
}
