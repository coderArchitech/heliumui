// ESLint 9 flat config for the whole workspace (TDD §26, §27).
// Packages run `eslint .` from their own directory; this file is found by walking up.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import lit from 'eslint-plugin-lit';
import litA11y from 'eslint-plugin-lit-a11y';
import wc from 'eslint-plugin-wc';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';

/**
 * Files allowed to import Lit's unsafe directives (TDD §26): the icon parser and the
 * opt-in `unsafe-html` utility. Every addition needs a security review.
 */
const UNSAFE_DIRECTIVE_ALLOWLIST = [
  'packages/icons/src/**',
  'packages/components/src/utilities/unsafe-html/**',
];

const unsafeDirectiveImports = {
  paths: [
    { name: 'lit/directives/unsafe-html.js', message: 'unsafeHTML is banned (TDD §26).' },
    { name: 'lit/directives/unsafe-svg.js', message: 'unsafeSVG is banned (TDD §26).' },
    { name: 'lit-html/directives/unsafe-html.js', message: 'unsafeHTML is banned (TDD §26).' },
    { name: 'lit-html/directives/unsafe-svg.js', message: 'unsafeSVG is banned (TDD §26).' },
  ],
};

const markupSink = (prop) => ({
  selector: `AssignmentExpression > MemberExpression.left[property.name='${prop}']`,
  message: `Assigning ${prop} injects markup; render with Lit templates instead (TDD §26).`,
});

export default defineConfig(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/cdn/**',
      '**/coverage/**',
      '**/storybook-static/**',
      '**/generated/**',
      '**/.turbo/**',
      // Playground framework build output and caches
      '**/.next/**',
      '**/.nuxt/**',
      '**/.output/**',
      '**/.angular/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // Security (TDD §26): errors, never warnings.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-restricted-imports': ['error', unsafeDirectiveImports],
      'no-restricted-syntax': [
        'error',
        markupSink('innerHTML'),
        markupSink('outerHTML'),
        {
          selector: 'ImportSpecifier[imported.name=/^unsafe(HTML|SVG)$/]',
          message: 'unsafeHTML / unsafeSVG are banned (TDD §26).',
        },
      ],
      'no-restricted-properties': [
        'error',
        { property: 'insertAdjacentHTML', message: 'Injects markup (TDD §26).' },
        { property: 'setHTMLUnsafe', message: 'Injects markup (TDD §26).' },
        { object: 'document', property: 'write', message: 'Injects markup (TDD §26).' },
        { object: 'document', property: 'writeln', message: 'Injects markup (TDD §26).' },
        { object: 'Document', property: 'parseHTMLUnsafe', message: 'Injects markup (TDD §26).' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    // Component and template code.
    files: ['packages/**/*.ts', 'apps/**/*.ts'],
    extends: [
      lit.configs['flat/recommended'],
      wc.configs['flat/recommended'],
      litA11y.configs.recommended,
    ],
  },
  {
    files: UNSAFE_DIRECTIVE_ALLOWLIST,
    rules: {
      'no-restricted-imports': 'off',
      'no-restricted-syntax': ['error', markupSink('innerHTML'), markupSink('outerHTML')],
    },
  },
  prettier,
);
