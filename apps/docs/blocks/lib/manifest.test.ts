import { describe as suite, expect, test } from 'vitest';

import { manifest } from './fixtures.ts';
import { dirOf, elementsOf, findElement, isPublicMember } from './manifest.ts';

suite('manifest helpers', () => {
  test('dirOf takes the component directory', () => {
    expect(dirOf('src/date-picker/date-picker.ts')).toBe('date-picker');
    expect(dirOf('src/autoload.ts')).toBe('autoload');
  });

  test('elementsOf lists tagged custom elements with their directory', () => {
    expect(elementsOf(manifest).map((e) => [e.tag, e.dir])).toEqual([
      ['ui-input', 'input'],
      ['ui-tabs', 'tabs'],
      ['ui-tab', 'tabs'],
    ]);
    expect(findElement(manifest, 'ui-tab')?.element.name).toBe('UiTab');
    expect(findElement(manifest, 'ui-nope')).toBeUndefined();
  });

  test('isPublicMember hides private, static and underscored members', () => {
    const members = findElement(manifest, 'ui-input')!.element.members!;
    expect(members.filter(isPublicMember).map((m) => m.name)).not.toContain('_internal');
    expect(isPublicMember({ kind: 'field', name: 'x', static: true })).toBe(false);
    expect(isPublicMember({ kind: 'field', name: 'x', privacy: 'protected' })).toBe(false);
  });
});
