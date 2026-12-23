/**
 * What the competitor comparison measures (TDD §25 "Competitor comparison", R-13, R-14), as
 * data. Add a component by adding an entry: for each library, the modules that define the
 * elements (component JS only, never a theme stylesheet), the element measured, and the markup
 * of one instance. `{i}` in `text`, `attrs` and `html` is replaced by the instance number. A
 * library without an equivalent component leaves its entry out and shows "–".
 *
 * Same work for every library: each variant renders the same content (labels, options, tabs,
 * items) with the library's own equivalent elements. Where a library's component needs more
 * of its own markup to do the same job (Material Web's headline slots), that markup is part of
 * the work; where it lacks a part (Material Web tabs have no panels), plain elements stand in
 * and the case's `note` says so.
 */
export type LibraryId = 'heliumui' | 'webawesome' | 'shoelace' | 'material';

export interface Library {
  id: LibraryId;
  name: string;
  /** npm package, for the version column (heliumui: the workspace build). */
  package: string;
}

export const LIBRARIES: Library[] = [
  { id: 'heliumui', name: 'heliumui', package: '@heliumui/ui' },
  { id: 'webawesome', name: 'Web Awesome', package: '@awesome.me/webawesome' },
  { id: 'shoelace', name: 'Shoelace', package: '@shoelace-style/shoelace' },
  { id: 'material', name: 'Material Web', package: '@material/web' },
];

export interface Variant {
  /** Modules that define the elements (bare specifiers), bundled together. */
  import: string | string[];
  /** The element measured: the page waits for it, and checks it rendered a shadow root. */
  tag: string;
  /** Text content of each instance (a label or a slotted label). Ignored with `html`. */
  text?: string;
  /** Attributes of each instance. Ignored with `html`. */
  attrs?: Record<string, string>;
  /**
   * Markup of one instance, for components with children (options, tabs, items). Every custom
   * element in it must be defined by `import`; the page waits for all of them.
   */
  html?: string;
  /**
   * Properties set on each `tag` element before it is connected, for data that only a property
   * takes (`options`, `rows`). JSON data, set inside the timed region; instances share it.
   */
  props?: Record<string, unknown>;
}

export interface ComponentCase {
  component: string;
  /** Instances rendered per sample (default 1,000). */
  count?: number;
  /** What differs between the libraries, or why one is missing, for the report. */
  note?: string;
  variants: Partial<Record<LibraryId, Variant>>;
}

const WA = '@awesome.me/webawesome/dist/components';
const SL = '@shoelace-style/shoelace/dist/components';

/** Rows of `option` markup: the same eight countries for every library's select. */
const COUNTRIES = [
  'Austria',
  'Belgium',
  'Denmark',
  'Finland',
  'France',
  'Germany',
  'Ireland',
  'Spain',
];
const options = (row: (value: string, label: string) => string) =>
  COUNTRIES.map((label) => row(label.toLowerCase(), label)).join('');

const TABS = [
  ['general', 'General', 'Workspace name, time zone and language.'],
  ['billing', 'Billing', 'Plan, payment method and invoices.'],
  ['team', 'Team', 'Members, roles and invitations.'],
] as const;

const MENU_ITEMS = ['Rename', 'Duplicate', 'Archive', 'Delete'];

export const COMPONENTS: ComponentCase[] = [
  {
    component: 'button',
    variants: {
      heliumui: { import: '@heliumui/ui/button', tag: 'ui-button', text: 'Button {i}' },
      webawesome: {
        import: '@awesome.me/webawesome/dist/components/button/button.js',
        tag: 'wa-button',
        text: 'Button {i}',
      },
      shoelace: {
        import: '@shoelace-style/shoelace/dist/components/button/button.js',
        tag: 'sl-button',
        text: 'Button {i}',
      },
      material: {
        import: '@material/web/button/filled-button.js',
        tag: 'md-filled-button',
        text: 'Button {i}',
      },
    },
  },
  {
    component: 'input',
    variants: {
      heliumui: {
        import: '@heliumui/ui/input',
        tag: 'ui-input',
        attrs: { label: 'Field {i}', name: 'f{i}' },
      },
      webawesome: {
        import: '@awesome.me/webawesome/dist/components/input/input.js',
        tag: 'wa-input',
        attrs: { label: 'Field {i}', name: 'f{i}' },
      },
      shoelace: {
        import: '@shoelace-style/shoelace/dist/components/input/input.js',
        tag: 'sl-input',
        attrs: { label: 'Field {i}', name: 'f{i}' },
      },
      material: {
        import: '@material/web/textfield/outlined-text-field.js',
        tag: 'md-outlined-text-field',
        attrs: { label: 'Field {i}', name: 'f{i}' },
      },
    },
  },
  {
    component: 'checkbox',
    variants: {
      heliumui: {
        import: '@heliumui/ui/checkbox',
        tag: 'ui-checkbox',
        attrs: { label: 'Option {i}', name: 'c{i}' },
      },
      webawesome: {
        import: '@awesome.me/webawesome/dist/components/checkbox/checkbox.js',
        tag: 'wa-checkbox',
        text: 'Option {i}',
        attrs: { name: 'c{i}' },
      },
      shoelace: {
        import: '@shoelace-style/shoelace/dist/components/checkbox/checkbox.js',
        tag: 'sl-checkbox',
        text: 'Option {i}',
        attrs: { name: 'c{i}' },
      },
      material: {
        // md-checkbox has no label of its own; the name comes from aria-label.
        import: '@material/web/checkbox/checkbox.js',
        tag: 'md-checkbox',
        attrs: { 'aria-label': 'Option {i}', name: 'c{i}' },
      },
    },
  },
  {
    component: 'select',
    count: 100,
    variants: {
      heliumui: {
        import: '@heliumui/ui/select',
        tag: 'ui-select',
        html: `<ui-select label="Country {i}" name="s{i}">${options((v, l) => `<ui-option value="${v}">${l}</ui-option>`)}</ui-select>`,
      },
      webawesome: {
        import: [`${WA}/select/select.js`, `${WA}/option/option.js`],
        tag: 'wa-select',
        html: `<wa-select label="Country {i}" name="s{i}">${options((v, l) => `<wa-option value="${v}">${l}</wa-option>`)}</wa-select>`,
      },
      shoelace: {
        import: [`${SL}/select/select.js`, `${SL}/option/option.js`],
        tag: 'sl-select',
        html: `<sl-select label="Country {i}" name="s{i}">${options((v, l) => `<sl-option value="${v}">${l}</sl-option>`)}</sl-select>`,
      },
      material: {
        import: [
          '@material/web/select/outlined-select.js',
          '@material/web/select/select-option.js',
        ],
        tag: 'md-outlined-select',
        html: `<md-outlined-select label="Country {i}" name="s{i}">${options((v, l) => `<md-select-option value="${v}"><div slot="headline">${l}</div></md-select-option>`)}</md-outlined-select>`,
      },
    },
  },
  {
    component: 'dialog',
    count: 100,
    note: 'Closed dialogs with a title, a field and two footer buttons (the field and buttons are each library’s own).',
    variants: {
      heliumui: {
        import: ['@heliumui/ui/dialog', '@heliumui/ui/input', '@heliumui/ui/button'],
        tag: 'ui-dialog',
        html: '<ui-dialog label="Edit profile {i}"><ui-input label="Name"></ui-input><ui-button slot="footer">Cancel</ui-button><ui-button slot="footer" variant="primary">Save</ui-button></ui-dialog>',
      },
      webawesome: {
        import: [`${WA}/dialog/dialog.js`, `${WA}/input/input.js`, `${WA}/button/button.js`],
        tag: 'wa-dialog',
        html: '<wa-dialog label="Edit profile {i}"><wa-input label="Name"></wa-input><wa-button slot="footer">Cancel</wa-button><wa-button slot="footer" variant="brand">Save</wa-button></wa-dialog>',
      },
      shoelace: {
        import: [`${SL}/dialog/dialog.js`, `${SL}/input/input.js`, `${SL}/button/button.js`],
        tag: 'sl-dialog',
        html: '<sl-dialog label="Edit profile {i}"><sl-input label="Name"></sl-input><sl-button slot="footer">Cancel</sl-button><sl-button slot="footer" variant="primary">Save</sl-button></sl-dialog>',
      },
      material: {
        import: [
          '@material/web/dialog/dialog.js',
          '@material/web/textfield/outlined-text-field.js',
          '@material/web/button/text-button.js',
          '@material/web/button/filled-button.js',
        ],
        tag: 'md-dialog',
        html: '<md-dialog><div slot="headline">Edit profile {i}</div><div slot="content"><md-outlined-text-field label="Name"></md-outlined-text-field></div><div slot="actions"><md-text-button>Cancel</md-text-button><md-filled-button>Save</md-filled-button></div></md-dialog>',
      },
    },
  },
  {
    component: 'tabs',
    count: 100,
    note: 'Three tabs with three panels. Material Web tabs have no panel element: plain `<div role="tabpanel">` elements stand in.',
    variants: {
      heliumui: {
        import: '@heliumui/ui/tabs',
        tag: 'ui-tabs',
        html: `<ui-tabs label="Settings {i}">${TABS.map(([v, l]) => `<ui-tab value="${v}">${l}</ui-tab>`).join('')}${TABS.map(([v, , t]) => `<ui-tab-panel value="${v}">${t}</ui-tab-panel>`).join('')}</ui-tabs>`,
      },
      webawesome: {
        import: [
          `${WA}/tab-group/tab-group.js`,
          `${WA}/tab/tab.js`,
          `${WA}/tab-panel/tab-panel.js`,
        ],
        tag: 'wa-tab-group',
        html: `<wa-tab-group>${TABS.map(([v, l]) => `<wa-tab panel="${v}">${l}</wa-tab>`).join('')}${TABS.map(([v, , t]) => `<wa-tab-panel name="${v}">${t}</wa-tab-panel>`).join('')}</wa-tab-group>`,
      },
      shoelace: {
        import: [
          `${SL}/tab-group/tab-group.js`,
          `${SL}/tab/tab.js`,
          `${SL}/tab-panel/tab-panel.js`,
        ],
        tag: 'sl-tab-group',
        html: `<sl-tab-group>${TABS.map(([v, l]) => `<sl-tab slot="nav" panel="${v}">${l}</sl-tab>`).join('')}${TABS.map(([v, , t]) => `<sl-tab-panel name="${v}">${t}</sl-tab-panel>`).join('')}</sl-tab-group>`,
      },
      material: {
        import: ['@material/web/tabs/tabs.js', '@material/web/tabs/primary-tab.js'],
        tag: 'md-tabs',
        html: `<div><md-tabs aria-label="Settings {i}">${TABS.map(([, l]) => `<md-primary-tab>${l}</md-primary-tab>`).join('')}</md-tabs>${TABS.map(([, , t], n) => `<div role="tabpanel"${n ? ' hidden' : ''}>${t}</div>`).join('')}</div>`,
      },
    },
  },
  {
    component: 'menu',
    count: 100,
    note: 'A closed menu of four items with its trigger button. Web Awesome 3 calls it a dropdown; Shoelace wraps an `sl-menu` in an `sl-dropdown`; Material Web anchors an `md-menu` to a button by id.',
    variants: {
      heliumui: {
        import: ['@heliumui/ui/menu', '@heliumui/ui/button'],
        tag: 'ui-menu',
        html: `<ui-menu label="Actions {i}"><ui-button slot="trigger">Actions</ui-button>${MENU_ITEMS.map((l) => `<ui-menu-item value="${l.toLowerCase()}">${l}</ui-menu-item>`).join('')}</ui-menu>`,
      },
      webawesome: {
        import: [
          `${WA}/dropdown/dropdown.js`,
          `${WA}/dropdown-item/dropdown-item.js`,
          `${WA}/button/button.js`,
        ],
        tag: 'wa-dropdown',
        html: `<wa-dropdown><wa-button slot="trigger" with-caret>Actions</wa-button>${MENU_ITEMS.map((l) => `<wa-dropdown-item value="${l.toLowerCase()}">${l}</wa-dropdown-item>`).join('')}</wa-dropdown>`,
      },
      shoelace: {
        import: [
          `${SL}/dropdown/dropdown.js`,
          `${SL}/menu/menu.js`,
          `${SL}/menu-item/menu-item.js`,
          `${SL}/button/button.js`,
        ],
        tag: 'sl-dropdown',
        html: `<sl-dropdown><sl-button slot="trigger" caret>Actions</sl-button><sl-menu>${MENU_ITEMS.map((l) => `<sl-menu-item value="${l.toLowerCase()}">${l}</sl-menu-item>`).join('')}</sl-menu></sl-dropdown>`,
      },
      material: {
        import: [
          '@material/web/menu/menu.js',
          '@material/web/menu/menu-item.js',
          '@material/web/button/filled-button.js',
        ],
        tag: 'md-menu',
        html: `<span style="position: relative"><md-filled-button id="menu-{i}">Actions</md-filled-button><md-menu anchor="menu-{i}">${MENU_ITEMS.map((l) => `<md-menu-item><div slot="headline">${l}</div></md-menu-item>`).join('')}</md-menu></span>`,
      },
    },
  },
  {
    component: 'tooltip',
    count: 100,
    note: 'A hidden tooltip on a button. Material Web 2 has no tooltip.',
    variants: {
      heliumui: {
        import: ['@heliumui/ui/tooltip', '@heliumui/ui/button'],
        tag: 'ui-tooltip',
        html: '<ui-tooltip content="Saves a draft you can finish later"><ui-button slot="trigger">Save draft {i}</ui-button></ui-tooltip>',
      },
      webawesome: {
        import: [`${WA}/tooltip/tooltip.js`, `${WA}/button/button.js`],
        tag: 'wa-tooltip',
        html: '<wa-button id="tip-{i}">Save draft {i}</wa-button><wa-tooltip for="tip-{i}">Saves a draft you can finish later</wa-tooltip>',
      },
      shoelace: {
        import: [`${SL}/tooltip/tooltip.js`, `${SL}/button/button.js`],
        tag: 'sl-tooltip',
        html: '<sl-tooltip content="Saves a draft you can finish later"><sl-button>Save draft {i}</sl-button></sl-tooltip>',
      },
    },
  },
  {
    component: 'combobox',
    count: 100,
    note: 'A filterable text field with 50 options. None of the pinned packages has a combobox component (their selects do not filter as you type), so only heliumui is measured.',
    variants: {
      heliumui: {
        import: '@heliumui/ui/combobox',
        tag: 'ui-combobox',
        attrs: { label: 'Assignee {i}', name: 'a{i}' },
        props: {
          options: Array.from({ length: 50 }, (_, n) => ({ value: `u${n}`, label: `User ${n}` })),
        },
      },
    },
  },
  {
    component: 'date-picker',
    count: 100,
    note: 'None of the pinned packages has a date picker component (`@awesome.me/webawesome` 3.15.0, `@shoelace-style/shoelace` 2.20.1, `@material/web` 2.5.0), so only heliumui is measured.',
    variants: {
      heliumui: {
        import: '@heliumui/ui/date-picker',
        tag: 'ui-date-picker',
        attrs: { label: 'Start date {i}', name: 'd{i}', value: '2026-12-15' },
      },
    },
  },
  {
    component: 'data-grid',
    // Ten grids, not one: a single grid renders in ~15 ms, short enough that runner noise moved
    // it past the 5% gate between identical builds (PR #22).
    count: 10,
    note: 'Ten grids of 1,000 rows × 8 columns, each 600 px tall. None of the pinned packages has a data grid component, so only heliumui is measured.',
    variants: {
      heliumui: {
        import: '@heliumui/ui/data-grid',
        tag: 'ui-data-grid',
        attrs: { label: 'Orders', style: 'block-size: 600px' },
        props: {
          columns: Array.from({ length: 8 }, (_, c) => ({
            id: `c${c}`,
            header: `Column ${c}`,
            width: 120,
          })),
          // Rows with an `id`, which the grid uses as the row key by default.
          rows: Array.from({ length: 1000 }, (_, r) =>
            Object.fromEntries([
              ['id', String(r)],
              ...Array.from({ length: 8 }, (_, c) => [`c${c}`, `${r}:${c}`]),
            ]),
          ),
        },
      },
    },
  },
  {
    component: 'b2b-page',
    count: 1,
    note: 'A settings page: three tabs, a form of 12 text fields, 4 selects of 8 options, 6 checkboxes and 2 switches, Save and Cancel buttons, and a closed confirmation dialog. Every library uses its own elements; Material Web’s tab panels are plain elements.',
    variants: {
      heliumui: {
        import: [
          '@heliumui/ui/tabs',
          '@heliumui/ui/input',
          '@heliumui/ui/select',
          '@heliumui/ui/checkbox',
          '@heliumui/ui/switch',
          '@heliumui/ui/button',
          '@heliumui/ui/dialog',
        ],
        tag: 'ui-tabs',
        html: b2bPage({
          tabs: (tabs, panels) => `<ui-tabs label="Settings">${tabs}${panels}</ui-tabs>`,
          tab: (v, l) => `<ui-tab value="${v}">${l}</ui-tab>`,
          panel: (v, content) => `<ui-tab-panel value="${v}">${content}</ui-tab-panel>`,
          input: (n) => `<ui-input label="Field ${n}" name="f${n}"></ui-input>`,
          select: (n) =>
            `<ui-select label="Region ${n}" name="s${n}">${options((v, l) => `<ui-option value="${v}">${l}</ui-option>`)}</ui-select>`,
          checkbox: (n) => `<ui-checkbox label="Option ${n}" name="c${n}"></ui-checkbox>`,
          switch: (n) => `<ui-switch label="Setting ${n}" name="w${n}"></ui-switch>`,
          button: (l, primary) =>
            `<ui-button${primary ? ' variant="primary"' : ''}>${l}</ui-button>`,
          dialog: (body, footer) =>
            `<ui-dialog label="Discard changes?">${body}${footer.replaceAll('<ui-button', '<ui-button slot="footer"')}</ui-dialog>`,
        }),
      },
      webawesome: {
        import: [
          `${WA}/tab-group/tab-group.js`,
          `${WA}/tab/tab.js`,
          `${WA}/tab-panel/tab-panel.js`,
          `${WA}/input/input.js`,
          `${WA}/select/select.js`,
          `${WA}/option/option.js`,
          `${WA}/checkbox/checkbox.js`,
          `${WA}/switch/switch.js`,
          `${WA}/button/button.js`,
          `${WA}/dialog/dialog.js`,
        ],
        tag: 'wa-tab-group',
        html: b2bPage({
          tabs: (tabs, panels) => `<wa-tab-group>${tabs}${panels}</wa-tab-group>`,
          tab: (v, l) => `<wa-tab panel="${v}">${l}</wa-tab>`,
          panel: (v, content) => `<wa-tab-panel name="${v}">${content}</wa-tab-panel>`,
          input: (n) => `<wa-input label="Field ${n}" name="f${n}"></wa-input>`,
          select: (n) =>
            `<wa-select label="Region ${n}" name="s${n}">${options((v, l) => `<wa-option value="${v}">${l}</wa-option>`)}</wa-select>`,
          checkbox: (n) => `<wa-checkbox name="c${n}">Option ${n}</wa-checkbox>`,
          switch: (n) => `<wa-switch name="w${n}">Setting ${n}</wa-switch>`,
          button: (l, primary) => `<wa-button${primary ? ' variant="brand"' : ''}>${l}</wa-button>`,
          dialog: (body, footer) =>
            `<wa-dialog label="Discard changes?">${body}${footer.replaceAll('<wa-button', '<wa-button slot="footer"')}</wa-dialog>`,
        }),
      },
      shoelace: {
        import: [
          `${SL}/tab-group/tab-group.js`,
          `${SL}/tab/tab.js`,
          `${SL}/tab-panel/tab-panel.js`,
          `${SL}/input/input.js`,
          `${SL}/select/select.js`,
          `${SL}/option/option.js`,
          `${SL}/checkbox/checkbox.js`,
          `${SL}/switch/switch.js`,
          `${SL}/button/button.js`,
          `${SL}/dialog/dialog.js`,
        ],
        tag: 'sl-tab-group',
        html: b2bPage({
          tabs: (tabs, panels) => `<sl-tab-group>${tabs}${panels}</sl-tab-group>`,
          tab: (v, l) => `<sl-tab slot="nav" panel="${v}">${l}</sl-tab>`,
          panel: (v, content) => `<sl-tab-panel name="${v}">${content}</sl-tab-panel>`,
          input: (n) => `<sl-input label="Field ${n}" name="f${n}"></sl-input>`,
          select: (n) =>
            `<sl-select label="Region ${n}" name="s${n}">${options((v, l) => `<sl-option value="${v}">${l}</sl-option>`)}</sl-select>`,
          checkbox: (n) => `<sl-checkbox name="c${n}">Option ${n}</sl-checkbox>`,
          switch: (n) => `<sl-switch name="w${n}">Setting ${n}</sl-switch>`,
          button: (l, primary) =>
            `<sl-button${primary ? ' variant="primary"' : ''}>${l}</sl-button>`,
          dialog: (body, footer) =>
            `<sl-dialog label="Discard changes?">${body}${footer.replaceAll('<sl-button', '<sl-button slot="footer"')}</sl-dialog>`,
        }),
      },
      material: {
        import: [
          '@material/web/tabs/tabs.js',
          '@material/web/tabs/primary-tab.js',
          '@material/web/textfield/outlined-text-field.js',
          '@material/web/select/outlined-select.js',
          '@material/web/select/select-option.js',
          '@material/web/checkbox/checkbox.js',
          '@material/web/switch/switch.js',
          '@material/web/button/filled-button.js',
          '@material/web/button/outlined-button.js',
          '@material/web/dialog/dialog.js',
        ],
        tag: 'md-tabs',
        html: b2bPage({
          tabs: (tabs, panels) => `<md-tabs aria-label="Settings">${tabs}</md-tabs>${panels}`,
          tab: (_v, l) => `<md-primary-tab>${l}</md-primary-tab>`,
          panel: (v, content) =>
            `<div role="tabpanel"${v === TABS[0][0] ? '' : ' hidden'}>${content}</div>`,
          input: (n) =>
            `<md-outlined-text-field label="Field ${n}" name="f${n}"></md-outlined-text-field>`,
          select: (n) =>
            `<md-outlined-select label="Region ${n}" name="s${n}">${options((v, l) => `<md-select-option value="${v}"><div slot="headline">${l}</div></md-select-option>`)}</md-outlined-select>`,
          checkbox: (n) => `<label><md-checkbox name="c${n}"></md-checkbox>Option ${n}</label>`,
          switch: (n) => `<label><md-switch name="w${n}"></md-switch>Setting ${n}</label>`,
          button: (l, primary) =>
            primary
              ? `<md-filled-button>${l}</md-filled-button>`
              : `<md-outlined-button>${l}</md-outlined-button>`,
          dialog: (body, footer) =>
            `<md-dialog><div slot="headline">Discard changes?</div><div slot="content">${body}</div><div slot="actions">${footer}</div></md-dialog>`,
        }),
      },
    },
  },
];

/** One library's elements for the typical B2B page (`b2b-page`). */
interface PageKit {
  tabs: (tabs: string, panels: string) => string;
  tab: (value: string, label: string) => string;
  panel: (value: string, content: string) => string;
  input: (n: number) => string;
  select: (n: number) => string;
  checkbox: (n: number) => string;
  switch: (n: number) => string;
  button: (label: string, primary?: boolean) => string;
  dialog: (body: string, footer: string) => string;
}

/** The same settings page from any library's elements: the form is in the first tab. */
function b2bPage(kit: PageKit): string {
  const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  const form = [
    ...range(12).map(kit.input),
    ...range(4).map(kit.select),
    ...range(6).map(kit.checkbox),
    ...range(2).map(kit.switch),
    kit.button('Cancel'),
    kit.button('Save', true),
  ].join('');
  const panels = TABS.map(([value, , text], n) =>
    kit.panel(value, n === 0 ? `<form>${form}</form>` : text),
  ).join('');
  const tabs = TABS.map(([value, label]) => kit.tab(value, label)).join('');
  const dialog = kit.dialog(
    'Your changes will be lost.',
    kit.button('Keep editing') + kit.button('Discard', true),
  );
  return `<main>${kit.tabs(tabs, panels)}${dialog}</main>`;
}
