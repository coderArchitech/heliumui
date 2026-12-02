import { describe, expect, test } from 'vitest';

import { manifest } from './fixtures.ts';
import { attributesFrom, frameworkCode, pascalName } from './framework-code.ts';
import { findElement } from './manifest.ts';

const input = findElement(manifest, 'ui-input')!;
const tabs = findElement(manifest, 'ui-tabs')!;
const args = {
  label: 'Work "email"',
  required: true,
  'max-length': 40,
  value: 'ada',
  size: 'md',
  'default-slot': '',
};

describe('frameworkCode', () => {
  test('pascalName drops the prefix', () => {
    expect(pascalName('ui-date-picker')).toBe('DatePicker');
  });

  test('keeps only args that differ from the default, by attribute or property name', () => {
    expect(attributesFrom(input.element, args)).toEqual([
      { attribute: 'label', property: 'label', value: 'Work "email"' },
      { attribute: 'required', property: 'required', value: true },
      { attribute: 'max-length', property: 'maxLength', value: 40 },
      { attribute: 'value', property: 'value', value: 'ada' },
    ]);
    expect(attributesFrom(input.element, { maxLength: 3 })).toEqual([
      { attribute: 'max-length', property: 'maxLength', value: 3 },
    ]);
  });

  test('HTML imports the entry point and escapes attribute values', () => {
    const { html } = frameworkCode({ tag: 'ui-input', dir: 'input', element: input.element, args });
    expect(html).toContain("import '@heliumui/ui/input';");
    expect(html).toContain(
      '<ui-input label="Work &quot;email&quot;" required max-length="40" value="ada"></ui-input>',
    );
  });

  test('React binds the @model pair with state', () => {
    const { react } = frameworkCode({
      tag: 'ui-input',
      dir: 'input',
      element: input.element,
      args,
    });
    expect(react).toContain("import { Input } from '@heliumui/react';");
    expect(react).toContain('const [value, setValue] = useState("ada");');
    expect(react).toContain('maxLength={40}');
    expect(react).toContain('onInput={(e) => setValue(e.currentTarget.value)}');
    expect(react).not.toContain('value="ada"');
  });

  test('Angular uses ngModel for the model and property binding for numbers', () => {
    const { angular } = frameworkCode({
      tag: 'ui-input',
      dir: 'input',
      element: input.element,
      args,
    });
    expect(angular).toContain(
      '<ui-input label="Work &quot;email&quot;" required [maxLength]="40" [(ngModel)]="value"></ui-input>',
    );
    expect(angular).toContain('FormsModule');
  });

  test('Vue uses the wrapper with v-model for form controls and the native tag otherwise', () => {
    const code = frameworkCode({ tag: 'ui-input', dir: 'input', element: input.element, args });
    expect(code.vue).toContain("import { UiInput } from '@heliumui/vue';");
    expect(code.vue).toContain(
      '<UiInput v-model="value" label="Work &quot;email&quot;" required :max-length="40" />',
    );
    const plain = frameworkCode({
      tag: 'ui-tabs',
      dir: 'tabs',
      element: tabs.element,
      content: 'Tabs',
    });
    expect(plain.vue).toContain("import '@heliumui/ui/tabs';");
    expect(plain.vue).toContain('<ui-tabs>Tabs</ui-tabs>');
    expect(plain.react).toContain('<Tabs>Tabs</Tabs>');
  });
});
