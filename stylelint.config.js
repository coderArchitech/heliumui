// Stylelint for component styles (TDD §9): logical properties only, no literal colours.
// Component styles live in `*.styles.ts` as Lit `css` template literals, parsed by postcss-lit.

/** CSS system colours, allowed for `forced-colors` blocks. */
const SYSTEM_COLORS = [
  'AccentColor',
  'AccentColorText',
  'ActiveText',
  'ButtonBorder',
  'ButtonFace',
  'ButtonText',
  'Canvas',
  'CanvasText',
  'Field',
  'FieldText',
  'GrayText',
  'Highlight',
  'HighlightText',
  'LinkText',
  'Mark',
  'MarkText',
  'SelectedItem',
  'SelectedItemText',
  'VisitedText',
];

const KEYWORDS = [
  'transparent',
  'currentcolor',
  'currentColor',
  'inherit',
  'initial',
  'unset',
  'revert',
  'revert-layer',
  'none',
];

/** @type {import('stylelint').Config} */
export default {
  plugins: ['stylelint-use-logical', 'stylelint-declaration-strict-value'],
  overrides: [
    {
      files: ['**/*.styles.ts'],
      customSyntax: 'postcss-lit',
    },
  ],
  rules: {
    // Logical properties only [FR-I18N-4]; physical ones are rejected (incl. width/height).
    'csstools/use-logical': 'always',

    // Colours come only from `var(--ui-*)` tokens or system colours.
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': [
      'rgb',
      'rgba',
      'hsl',
      'hsla',
      'hwb',
      'lab',
      'lch',
      'oklab',
      'oklch',
      'color',
    ],
    'scale-unlimited/declaration-strict-value': [
      ['/color$/', 'fill', 'stroke'],
      { ignoreValues: [...KEYWORDS, ...SYSTEM_COLORS] },
    ],

    // `!important` is allowed only in `:host([hidden])`; add a disable comment there.
    'declaration-no-important': true,
  },
};
