import { describe, expect, test } from 'vitest';

import type { ManifestLike } from '../blocks/lib/manifest.ts';
import {
  ACR_COLUMNS,
  acrRows,
  literalsOf,
  parityOf,
  renderAcrComponents,
  renderParity,
  type Evidence,
} from './compliance.ts';

const manifest = {
  modules: [
    {
      path: 'src/button/button.ts',
      declarations: [
        {
          kind: 'class',
          name: 'UiButton',
          tagName: 'ui-button',
          customElement: true,
          status: 'beta',
          keyboardMap: { name: 'buttonKeyboard', module: 'src/button/button.ts', entries: [] },
          attributes: [
            {
              name: 'variant',
              type: { text: 'ButtonVariant' },
              parsedType: { text: "'primary' | 'secondary'" },
              default: "'secondary'",
            },
            { name: 'disabled', type: { text: 'boolean' } },
            { name: 'type', parsedType: { text: "'button' | 'submit'" } },
            { name: 'href', type: { text: 'string | undefined' } },
          ],
          slots: [{ name: '' }, { name: 'prefix' }],
          cssParts: [{ name: 'control' }],
        },
      ],
    },
    {
      path: 'src/input/input.ts',
      declarations: [
        {
          kind: 'class',
          name: 'UiInput',
          tagName: 'ui-input',
          customElement: true,
          status: 'beta',
          mixins: [{ name: 'FormAssociated' }],
          attributes: [
            { name: 'label', type: { text: 'string' } },
            { name: 'size', parsedType: { text: "'sm' | 'md' | undefined" } },
          ],
          cssStates: [{ name: 'user-invalid' }],
        },
      ],
    },
    {
      path: 'src/radio-group/radio-group.ts',
      declarations: [
        {
          kind: 'class',
          name: 'UiRadioGroup',
          tagName: 'ui-radio-group',
          customElement: true,
          model: { property: 'value', event: 'change' },
          attributes: [{ name: 'name', type: { text: 'string' } }],
        },
      ],
    },
  ],
} as unknown as ManifestLike;

const all: Evidence = {
  tests: true,
  keyboardTests: true,
  stories: true,
  styled: true,
  forcedColors: true,
  focusVisible: true,
};

describe('ACR evidence per component', () => {
  test('one row per element, sorted, with every column', () => {
    const rows = acrRows(manifest, () => all);
    expect(rows.map((r) => r[0])).toEqual(['`ui-button`', '`ui-input`', '`ui-radio-group`']);
    for (const row of rows) expect(row).toHaveLength(ACR_COLUMNS.length);
  });

  test('says what is missing instead of passing it', () => {
    const [button] = acrRows(manifest, () => ({
      ...all,
      keyboardTests: false,
      forcedColors: false,
    }));
    expect(button![4]).toBe('Map `buttonKeyboard`, no test found');
    expect(button![6]).toBe('None in its styles');
  });

  test('form controls: through the mixin, or a value model with a name', () => {
    const rows = acrRows(manifest, () => all);
    expect(rows.map((r) => r[7]!.startsWith('Yes'))).toEqual([false, true, true]);
  });

  test('every row keeps the manual checks, and the document makes no conformance claim', () => {
    for (const row of acrRows(manifest, () => all)) expect(row[8]).toMatch(/^Screen-reader pass/);
    const doc = renderAcrComponents(manifest, () => all);
    expect(doc).toContain('No row is a conformance claim');
    expect(doc).not.toMatch(/\bSupports\b/);
  });
});

describe('Figma parity', () => {
  test('literal unions become variant values; other types do not', () => {
    expect(literalsOf("'sm' | 'md' | undefined")).toEqual(['sm', 'md']);
    expect(literalsOf('string | undefined')).toBeUndefined();
    expect(literalsOf("'a' | number")).toBeUndefined();
    expect(literalsOf(undefined)).toBeUndefined();
  });

  test('variant, boolean and text properties, slots, parts and states from the manifest', () => {
    expect(parityOf(manifest, 'ui-button')).toEqual({
      tag: 'ui-button',
      status: 'beta',
      variants: ['`variant`: `primary`, **`secondary`**'],
      booleans: ['`disabled`'],
      texts: [],
      slots: ['default', '`prefix`'],
      parts: ['`control`'],
      states: [],
    });
    const input = parityOf(manifest, 'ui-input');
    expect(input.texts).toEqual(['`label`']);
    expect(input.states).toEqual(['`user-invalid`']);
  });

  test('the checklist has a section per element', () => {
    const doc = renderParity(manifest);
    expect(doc.match(/^## /gm)).toHaveLength(3);
    expect(doc).toContain('- [ ] Design sign-off');
    expect(() => parityOf(manifest, 'ui-missing')).toThrow();
  });
});
