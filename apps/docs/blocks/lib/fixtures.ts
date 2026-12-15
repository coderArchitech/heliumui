// Shared test fixture: a manifest shaped like codegen's output for two components.
import type { ManifestLike } from './manifest.ts';

export const manifest: ManifestLike = {
  modules: [
    { path: 'src/index.ts', declarations: [] },
    {
      path: 'src/input/input.ts',
      declarations: [
        {
          kind: 'class',
          name: 'UiInput',
          tagName: 'ui-input',
          customElement: true,
          status: 'stable',
          size: 'medium',
          ssr: 'full',
          model: { property: 'value', event: 'input' },
          keyboardMap: {
            name: 'inputKeyboard',
            module: 'src/input/input.ts',
            entries: [{ keys: ['Escape'], action: 'Clear' }],
          },
          members: [
            {
              kind: 'field',
              name: 'label',
              attribute: 'label',
              type: { text: 'string' },
              default: "''",
            },
            {
              kind: 'field',
              name: 'required',
              attribute: 'required',
              type: { text: 'boolean' },
              default: 'false',
            },
            {
              kind: 'field',
              name: 'maxLength',
              attribute: 'max-length',
              type: { text: 'number' },
              default: '-1',
            },
            {
              kind: 'field',
              name: 'value',
              attribute: 'value',
              type: { text: 'string' },
              default: "''",
            },
            {
              kind: 'field',
              name: 'size',
              attribute: 'size',
              type: { text: "'sm' | 'md'" },
              default: "'md'",
            },
            { kind: 'field', name: '_internal', privacy: 'private' },
            { kind: 'method', name: 'focus' },
          ],
          attributes: [
            { name: 'label', fieldName: 'label', default: "''" },
            { name: 'required', fieldName: 'required', default: 'false' },
            { name: 'max-length', fieldName: 'maxLength', default: '-1' },
            { name: 'value', fieldName: 'value', default: "''" },
            { name: 'size', fieldName: 'size', default: "'md'" },
          ],
        } as never,
      ],
    },
    {
      path: 'src/tabs/tabs.ts',
      declarations: [
        {
          kind: 'class',
          name: 'UiTabs',
          tagName: 'ui-tabs',
          customElement: true,
          status: 'experimental',
          size: 'medium',
          ssr: 'full',
        } as never,
        {
          kind: 'class',
          name: 'UiTab',
          tagName: 'ui-tab',
          customElement: true,
          status: 'experimental',
          size: 'medium',
          ssr: 'full',
        } as never,
        { kind: 'function', name: 'helper' },
      ],
    },
  ],
};
