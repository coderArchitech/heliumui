/**
 * What the competitor comparison measures (TDD §25 "Competitor comparison", R-13), as data.
 * Add a component by adding an entry: for each library, the module that defines the element
 * (component JS only, never a theme stylesheet), the tag, and how one instance is set up.
 * `{i}` in `text` and `attrs` is replaced by the instance number. A library without an
 * equivalent component leaves its entry out and shows "–".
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
  /** Module that defines the element (bare specifier). */
  import: string;
  tag: string;
  /** Text content of each instance (a label or a slotted label). */
  text?: string;
  /** Attributes of each instance. */
  attrs?: Record<string, string>;
}

export interface ComponentCase {
  component: string;
  variants: Partial<Record<LibraryId, Variant>>;
}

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
];
