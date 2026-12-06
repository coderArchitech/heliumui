// The FormAssociated members codegen adds to form controls (form-associated-api.ts) must match
// the public API of `FormAssociatedElement` in @heliumui/core. Runs in the Vitest `node` project.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  FORM_ASSOCIATED_MEMBERS,
  addFormAssociatedApi,
  usesFormAssociated,
} from '../src/form-associated-api.ts';
import type { ElementDoc } from '../src/types.ts';

/** Public instance members of the declared class, read from the source text. */
function publicMembersOfFormAssociatedElement(): string[] {
  const source = readFileSync(
    resolve(import.meta.dirname, '../../core/src/form-associated.ts'),
    'utf8',
  );
  const body = /export declare abstract class FormAssociatedElement \{([\s\S]*?)\n\}/.exec(
    source,
  )![1]!;
  const names = new Set<string>();
  for (const line of body.split('\n')) {
    const m = /^ {2}(?:readonly |get |set )?(\w+)[?]?[:(]/.exec(line);
    if (m) names.add(m[1]!);
  }
  // Lifecycle callbacks are called by the browser, not by apps.
  return [...names].filter((n) => !n.endsWith('Callback')).sort();
}

describe('FormAssociated API in the manifest', () => {
  test('lists exactly the public members of FormAssociatedElement', () => {
    expect([...FORM_ASSOCIATED_MEMBERS].sort()).toEqual(publicMembersOfFormAssociatedElement());
  });

  test('adds members and attributes the element does not declare itself', () => {
    const el = {
      kind: 'class',
      name: 'UiX',
      customElement: true,
      mixins: [{ name: 'FormAssociated', package: '@heliumui/core' }],
      members: [{ kind: 'field', name: 'value', description: 'Own description.' }],
      attributes: [{ name: 'value', fieldName: 'defaultValue', description: 'Own.' }],
    } as ElementDoc;
    expect(usesFormAssociated(el)).toBe(true);
    addFormAssociatedApi(el);
    const value = el.members!.filter((m) => m.name === 'value');
    expect(value).toHaveLength(1);
    expect(value[0]!.description).toBe('Own description.');
    expect(el.attributes!.filter((a) => a.name === 'value')).toHaveLength(1);
    const name = el.members!.find((m) => m.name === 'name')!;
    expect(name).toMatchObject({
      attribute: 'name',
      reflects: true,
      inheritedFrom: { name: 'FormAssociated' },
    });
    expect(el.attributes!.map((a) => a.name)).toEqual([
      'value',
      'name',
      'disabled',
      'required',
      'readonly',
    ]);
    expect(el.members!.find((m) => m.name === 'setCustomValidity')).toMatchObject({
      kind: 'method',
      parameters: [{ name: 'message' }],
    });
  });

  test('ignores elements without the mixin', () => {
    expect(usesFormAssociated({ kind: 'class', name: 'UiY' } as ElementDoc)).toBe(false);
  });
});
