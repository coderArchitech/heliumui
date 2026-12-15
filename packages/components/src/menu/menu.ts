import { html, isServer, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { OverlayController, type OverlayOptions } from '@heliumui/core/overlay';
import { RovingTabindexController } from '@heliumui/core/roving-tabindex';
import { TypeaheadController } from '@heliumui/core/typeahead';

import { ariaTarget } from '../popover/aria-target.js';
import { UiMenuGroup } from './menu-group.js';
import { UiMenuItem } from './menu-item.js';
import styles from './menu.styles.js';

// The class entry (`@heliumui/ui/menu/class`) exports all three classes.
export { UiMenuGroup, UiMenuItem };
export type { MenuItemType } from './menu-item.js';
export type { OverlayCloseDetail } from '@heliumui/core/overlay';

/** Where the menu opens relative to its trigger. */
export type MenuPlacement = 'block-end' | 'block-start';

/** `detail` of the `ui-select` event. */
export interface MenuSelectDetail {
  /** The activated item. */
  item: UiMenuItem;
  /** The item's `value`. */
  value: string;
  /** The item's new `checked` state, for checkbox and radio items; `undefined` for others. */
  checked?: boolean;
}

/**
 * Keyboard support ([APG menu button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)
 * with a vertical menu). ArrowRight and ArrowLeft swap in right-to-left text. Disabled items
 * are skipped.
 */
export const menuKeyboard = [
  {
    keys: ['Enter', ' ', 'ArrowDown'],
    action: 'On the trigger: open the menu and focus the first item',
  },
  { keys: ['ArrowUp'], action: 'On the trigger: open the menu and focus the last item' },
  { keys: ['ArrowDown'], action: 'Focus the next item (wraps to the first)' },
  { keys: ['ArrowUp'], action: 'Focus the previous item (wraps to the last)' },
  { keys: ['Home'], action: 'Focus the first item' },
  { keys: ['End'], action: 'Focus the last item' },
  {
    keys: ['a'],
    action: 'Type characters to focus the next item whose text starts with them',
  },
  {
    keys: ['Enter'],
    action:
      'Activate the focused item, close the menu and return focus to the trigger; on an item with a submenu, open it',
  },
  {
    keys: [' '],
    action: 'Activate the focused item; a checkbox or radio item toggles and the menu stays open',
  },
  {
    keys: ['ArrowRight'],
    action: 'On an item with a submenu: open it and focus its first item (ArrowLeft in RTL)',
  },
  {
    keys: ['ArrowLeft'],
    action: 'In a submenu: close it and return focus to its item (ArrowRight in RTL)',
  },
  {
    keys: ['Escape'],
    action:
      'Close the submenu and return focus to its item; in the menu, close it and return focus to the trigger',
  },
  { keys: ['Tab'], action: 'Close the menu and move focus on from the trigger' },
] as const satisfies KeyboardMap;

/** Items that keys, typeahead and the pointer pass over. */
const skip = (item: UiMenuItem) => item.disabled || item.hidden;

/** The innermost item an event came from, if any. */
const itemOf = (event: Event) =>
  event.composedPath().find((node): node is UiMenuItem => node instanceof UiMenuItem);

/** One menu level: the menu itself, or an item with a submenu. */
interface Level {
  roving: RovingTabindexController<UiMenuItem>;
  typeahead: TypeaheadController<UiMenuItem>;
}

/**
 * Behaviour shared by `ui-menu` and `ui-split-button` (TDD §11, APG menu button): the
 * `role="menu"` popover of slotted `ui-menu-item` elements with groups, checkable items and
 * submenus, roving focus and typeahead per level, `ui-select`, and opening from a trigger.
 * Subclasses render the trigger inside a `.anchor` wrapper and the panel with `renderPanel()`,
 * and say which element is the trigger (`trigger`). Not an element of its own.
 */
export abstract class MenuBase extends UiElement {
  static override properties: PropertyDeclarations = {
    open: { type: Boolean, reflect: true, useDefault: true },
    placement: { reflect: true, useDefault: true },
  };

  /**
   * Whether the menu is open. Setting it from code opens or closes it without moving focus or
   * firing `ui-open`/`ui-close`.
   */
  open = false;

  /** Preferred side of the trigger: `block-end` (below) or `block-start` (above). It flips when there is no room. */
  placement: MenuPlacement = 'block-end';

  readonly #internals = this.attachInternals();
  readonly #options: OverlayOptions = {
    panel: () => this.#panel,
    anchor: () => this.renderRoot.querySelector('.anchor'),
    internals: this.#internals,
  };
  readonly #overlay = new OverlayController(this, this.#options);
  /** Roving focus and typeahead per level, created when a level is first used. */
  readonly #levels = new WeakMap<HTMLElement, Level>();
  /** The menu was open when the pointer went down on the trigger (light dismiss closes it first). */
  #wasOpen = false;

  /** The element that opens and closes the menu: activating it toggles the menu, and focus returns to it. */
  protected abstract get trigger(): HTMLElement | undefined;

  constructor() {
    super();
    this.#level(this);
  }

  /** The items of the menu's first level, in order, grouped ones included. */
  get items(): UiMenuItem[] {
    return this.#itemsOf(this);
  }

  get #panel(): HTMLElement | null {
    return this.renderRoot.querySelector('[part="panel"]');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeydown);
    this.addEventListener('pointerdown', this.#onPointerDown);
    this.addEventListener('pointerover', this.#onPointerOver);
    this.addEventListener('click', this.#onClick);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKeydown);
    this.removeEventListener('pointerdown', this.#onPointerDown);
    this.removeEventListener('pointerover', this.#onPointerOver);
    this.removeEventListener('click', this.#onClick);
  }

  /** Opens the menu. Fires no event and does not move focus. */
  show(): void {
    this.#overlay.show();
  }

  /** Closes the menu (and its submenus). Fires no event. */
  hide(): void {
    this.#overlay.hide();
  }

  /** The items of one level: the menu's default slot, or an item's `submenu` slot. */
  #itemsOf(owner: HTMLElement): UiMenuItem[] {
    if (isServer) return []; // No light DOM on the server (TDD §18): the client fills it in after hydration.
    const slot = owner === this ? '' : 'submenu';
    return [...owner.children]
      .filter((child) => child.slot === slot)
      .flatMap((child) => (child instanceof UiMenuGroup ? [...child.children] : [child]))
      .filter((child): child is UiMenuItem => child instanceof UiMenuItem);
  }

  /** The level an item belongs to: the item whose submenu it is in, or the menu. */
  #ownerOf(item: UiMenuItem): HTMLElement {
    const parent = item.parentElement;
    const owner = (parent instanceof UiMenuGroup ? parent : item).parentElement;
    return owner instanceof UiMenuItem ? owner : this;
  }

  #level(owner: HTMLElement): Level {
    let level = this.#levels.get(owner);
    if (!level) {
      const items = () => this.#itemsOf(owner);
      const host = owner as UiElement;
      const roving = new RovingTabindexController<UiMenuItem>(host, {
        items,
        orientation: 'vertical',
        skip,
      });
      level = {
        roving,
        typeahead: new TypeaheadController<UiMenuItem>(host, {
          items,
          current: () => roving.active,
          text: (item) => item.text,
          skip,
          listen: false,
          onMatch: (item) => roving.setActive(item, true),
        }),
      };
      this.#levels.set(owner, level);
      roving.sync();
    }
    return level;
  }

  /** Focuses the first or last enabled item of a level. */
  #focus(owner: HTMLElement, to: 'first' | 'last') {
    const items = this.#itemsOf(owner).filter((item) => !skip(item));
    const item = to === 'first' ? items[0] : items.at(-1);
    if (item) this.#level(owner).roving.setActive(item, true);
  }

  /** Opens the menu (a user action) and focuses its first or last item. */
  #openMenu(to: 'first' | 'last') {
    if (!this.open) {
      this.trigger?.focus(); // Safari does not focus a clicked button: focus returns here
      this.#overlay.requestShow();
    }
    this.#focus(this, to);
  }

  /** Opens an item's submenu, closing the other submenus of its level, and optionally focuses into it. */
  #openSubmenu(item: UiMenuItem, focus: boolean) {
    for (const sibling of this.#itemsOf(this.#ownerOf(item))) {
      if (sibling !== item) sibling.open = false;
    }
    item.open = true;
    if (focus) {
      // The panel opens in the item's update; focus once it is in the top layer.
      void item.updateComplete.then(() => this.#focus(item, 'first'));
    }
  }

  /**
   * The user activated `item`. Opens its submenu, or toggles a checkable item and fires a
   * cancelable `ui-select`; unless cancelled (or `keepOpen`), the menu closes.
   */
  #activate(item: UiMenuItem, keepOpen = false) {
    if (skip(item)) return;
    if (item.hasSubmenu) {
      this.#openSubmenu(item, true);
      return;
    }
    let checked: boolean | undefined;
    if (item.type === 'checkbox') checked = item.checked = !item.checked;
    else if (item.type === 'radio') {
      checked = item.checked = true;
      for (const sibling of item.parentElement!.children) {
        if (sibling !== item && sibling instanceof UiMenuItem && sibling.type === 'radio') {
          sibling.checked = false;
        }
      }
    } else keepOpen = false;
    const event = this.emit<MenuSelectDetail>(
      'ui-select',
      { item, value: item.value, checked },
      { cancelable: true },
    );
    if (!event.defaultPrevented && !keepOpen) this.#overlay.requestClose('select');
  }

  #fromTrigger(event: Event): boolean {
    const trigger = this.trigger;
    return !!trigger && event.composedPath().includes(trigger);
  }

  #onPointerDown = (event: PointerEvent) => {
    if (this.#fromTrigger(event)) this.#wasOpen = this.open;
  };

  #onClick = (event: MouseEvent) => {
    const item = itemOf(event);
    if (item) {
      if (this.open) this.#activate(item);
      return;
    }
    if (!this.#fromTrigger(event)) return;
    // A pointer press on the trigger while open has already light-dismissed the menu.
    if (event.detail > 0 && this.#wasOpen) {
      this.#wasOpen = false;
      return;
    }
    if (this.open) this.#overlay.requestClose('trigger');
    else this.#openMenu('first');
  };

  /** Hovering an item with a mouse focuses it and opens its submenu (closing its siblings'). */
  #onPointerOver = (event: PointerEvent) => {
    const item = itemOf(event);
    if (!item || event.pointerType === 'touch' || !this.open || skip(item)) return;
    const owner = this.#ownerOf(item);
    if (!item.matches(':focus')) this.#level(owner).roving.setActive(item, true);
    if (item.hasSubmenu) this.#openSubmenu(item, false);
    else for (const sibling of this.#itemsOf(owner)) sibling.open = false;
  };

  #onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return; // a roving controller moved focus
    const { key } = event;
    const item = itemOf(event);
    if (!item) {
      if ((key === 'ArrowDown' || key === 'ArrowUp') && this.#fromTrigger(event)) {
        event.preventDefault(); // no page scroll
        this.#openMenu(key === 'ArrowDown' ? 'first' : 'last');
      }
      return;
    }
    if (!this.open) return;
    const owner = this.#ownerOf(item);
    if (this.#level(owner).typeahead.handleKeydown(event)) return;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      this.#activate(item, key === ' ');
    } else if (key === forward && item.hasSubmenu) {
      event.preventDefault();
      this.#openSubmenu(item, true);
    } else if (key === back && owner !== this) {
      event.preventDefault();
      (owner as UiMenuItem).open = false; // its controller returns focus to the item
    } else if (key === 'Tab') {
      // Focus returns to the trigger first, so Tab moves on from there.
      this.#overlay.requestClose('tab');
    }
  };

  protected override willUpdate(): void {
    this.#options.placement = this.placement;
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('open') && !this.open) {
      for (const item of this.items) item.open = false;
    }
  }

  /** The `role="menu"` panel with the default slot, named `name`. */
  protected renderPanel(name: string) {
    return html`<div part="panel" role="menu" popover="auto" aria-label=${name}>
      <slot @slotchange=${() => this.requestUpdate()}></slot>
    </div>`;
  }
}

/**
 * A list of commands that opens from a trigger button: plain items, checkbox and radio items,
 * groups and submenus, in the top layer next to the trigger. Activating an item fires
 * `ui-select` and closes the menu.
 *
 * Put the trigger, usually a button, in the `trigger` slot and `ui-menu-item` elements in the
 * default slot, directly or inside `ui-menu-group` elements. An item with items in its
 * `submenu` slot opens a submenu.
 *
 * @tag ui-menu
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr shell
 * @reserve display: inline-block
 * @slot - The `ui-menu-item` and `ui-menu-group` elements (a `ui-divider` separates items).
 * @slot trigger - The button that opens and closes the menu.
 * @csspart panel - The menu (role `menu`), a popover in the top layer.
 * @cssprop --ui-menu-panel-max-height - Maximum block size of the menu and its submenus before they scroll. Defaults to `20rem`.
 * @cssprop --ui-menu-min-width - Minimum inline size of the menu. Defaults to `10rem`.
 * @cssstate open - The menu is open.
 * @fires {CustomEvent<MenuSelectDetail>} ui-select - The user activated an item (not one that opens a submenu). A checkbox or radio item has already changed `checked`. Cancelable: `preventDefault()` keeps the menu open.
 * @fires {CustomEvent<void>} ui-open - The user opened the menu from the trigger. Not fired when `open` is set from code.
 * @fires {CustomEvent<OverlayCloseDetail>} ui-close - The menu closed after a user action. `detail.source` is `select` (an item was activated), `trigger` (the trigger was activated again), `tab` (Tab moved focus out) or `light-dismiss` (Escape or a click outside). Cancelable, except for `light-dismiss`. Not fired when `open` is set from code.
 */
export class UiMenu extends MenuBase {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
  };

  /** Accessible name of the menu. Defaults to the trigger's text. */
  label = '';

  #trigger: HTMLElement | undefined;
  /** Where the trigger's ARIA state goes (see `ariaTarget`). */
  #target: Element | undefined;

  protected override get trigger(): HTMLElement | undefined {
    return this.#trigger;
  }

  #onTriggerSlotChange = async (event: Event) => {
    const trigger = (event.target as HTMLSlotElement).assignedElements()[0] as
      HTMLElement | undefined;
    if (trigger === this.#trigger) return;
    this.#target?.removeAttribute('aria-expanded');
    this.#target = undefined;
    this.#trigger = trigger;
    this.requestUpdate(); // the menu is named after the trigger
    const target = trigger && (await ariaTarget(trigger));
    if (trigger !== this.#trigger) return; // replaced while waiting
    this.#target = target;
    this.#syncTrigger();
  };

  /** `aria-expanded` and `aria-haspopup` on the trigger (light DOM, so no ID reference). */
  #syncTrigger() {
    const target = this.#target;
    if (!target) return;
    target.setAttribute('aria-expanded', String(this.open));
    target.setAttribute('aria-haspopup', 'menu');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('open')) this.#syncTrigger();
  }

  override render() {
    const name = this.label || this.#trigger?.textContent?.trim() || '';
    return html`
      <span class="anchor"
        ><slot name="trigger" @slotchange=${this.#onTriggerSlotChange}></slot
      ></span>
      ${this.renderPanel(name)}
    `;
  }
}
