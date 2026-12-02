import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  classifyInputType,
  diffManifests,
  maxBump,
  normaliseType,
  unionMembers,
} from '../src/diff.ts';
import { button, manifest } from './helpers.ts';

type El = Record<string, unknown>;
const members = (el: El) => el.members as El[];
const withMember = (name: string, patch: El | null) => {
  const el = button();
  el.members = members(el).flatMap((m) =>
    m.name === name ? (patch ? [{ ...m, ...patch }] : []) : [m],
  );
  return el;
};
const diff = (before: El[], after: El[]) => diffManifests(manifest(...before), manifest(...after));
const summary = (before: El[], after: El[]) =>
  diff(before, after).changes.map((c) => `${c.bump} ${c.kind} ${c.name}: ${c.message}`);

describe('diffManifests', () => {
  it('reports nothing for identical manifests', () => {
    assert.deepEqual(diff([button()], [button()]), { changes: [], bump: 'none' });
  });

  it('removed tag is major, new tag is minor', () => {
    assert.deepEqual(summary([button()], [button({ tagName: 'ui-link' })]), [
      'major tag ui-button: component removed',
      'minor tag ui-link: component added',
    ]);
    assert.equal(diff([button()], [button(), button({ tagName: 'ui-link' })]).bump, 'minor');
  });

  it('ignores non-element declarations and declarations without a tag', () => {
    const extra = {
      modules: [
        {
          declarations: [
            { kind: 'function', name: 'f' },
            { kind: 'class', name: 'Y', customElement: true },
          ],
        },
      ],
    };
    assert.equal(diffManifests(extra, manifest(button())).bump, 'minor');
    assert.equal(diffManifests({}, {}).bump, 'none');
  });

  it('property removed is major, added is minor', () => {
    assert.deepEqual(summary([button()], [withMember('disabled', null)]), [
      'major property disabled: removed',
    ]);
    const added = button();
    members(added).push({ kind: 'field', name: 'size', type: { text: "'s' | 'm'" } });
    assert.deepEqual(summary([button()], [added]), ['minor property size: added']);
  });

  it('a rename is a removal plus an addition, so major', () => {
    const renamed = withMember('variant', { name: 'appearance' });
    assert.equal(diff([button()], [renamed]).bump, 'major');
  });

  it('narrowed or changed type is major, widened is minor, reordering and quotes are no change', () => {
    assert.deepEqual(
      summary([button()], [withMember('variant', { type: { text: "'primary'" } })]),
      ["major property variant: type changed from `'primary' | 'secondary'` to `'primary'`"],
    );
    assert.deepEqual(
      summary(
        [button()],
        [withMember('variant', { type: { text: "'primary' | 'secondary' | 'danger'" } })],
      ),
      [
        "minor property variant: type widened from `'primary' | 'secondary'` to `'primary' | 'secondary' | 'danger'`",
      ],
    );
    assert.deepEqual(
      summary([button()], [withMember('variant', { type: { text: '"secondary"|"primary"' } })]),
      [],
    );
    assert.deepEqual(summary([button()], [withMember('disabled', { type: { text: 'string' } })]), [
      'major property disabled: type changed from `boolean` to `string`',
    ]);
  });

  it('changed default is major', () => {
    assert.deepEqual(summary([button()], [withMember('variant', { default: "'primary'" })]), [
      "major property variant: default changed from `'secondary'` to `'primary'`",
    ]);
  });

  it('read-only, attribute and reflection changes', () => {
    assert.deepEqual(summary([button()], [withMember('disabled', { readonly: true })]), [
      'major property disabled: became read-only',
    ]);
    assert.deepEqual(summary([withMember('disabled', { readonly: true })], [button()]), [
      'minor property disabled: became writable',
    ]);
    assert.deepEqual(summary([button()], [withMember('variant', { reflects: false })]), [
      'major property variant: no longer reflects to its attribute',
    ]);
    assert.deepEqual(summary([button()], [withMember('disabled', { attribute: 'is-disabled' })]), [
      'major property disabled: attribute changed from `disabled` to `is-disabled`',
    ]);
  });

  it('private, protected, #private and static members are not API', () => {
    const el = button();
    members(el).push(
      { kind: 'field', name: 'cache', privacy: 'protected' },
      { kind: 'field', name: '#secret' },
      { kind: 'method', name: 'define', static: true },
    );
    assert.deepEqual(summary([button()], [el]), []);
    assert.deepEqual(summary([el], [button()]), []);
  });

  it('method signature change is major', () => {
    const changed = withMember('focus', {
      parameters: [{ name: 'options', type: { text: 'FocusOptions' } }],
    });
    assert.deepEqual(summary([button()], [changed]), [
      'major method focus: signature changed from `(options?: FocusOptions) => void` to `(options: FocusOptions) => void`',
    ]);
  });

  it('attributes: removed, type, default and property mapping', () => {
    const el = button({
      attributes: [
        {
          name: 'variant',
          type: { text: "'primary' | 'secondary'" },
          default: "'primary'",
          fieldName: 'variant',
        },
        { name: 'kind', type: { text: 'string' } },
      ],
    });
    assert.deepEqual(summary([button()], [el]), [
      'major attribute disabled: removed',
      "major attribute variant: default changed from `'secondary'` to `'primary'`",
      'minor attribute kind: added',
    ]);
  });

  it('events: removal and any detail type change are major', () => {
    assert.deepEqual(
      summary(
        [button()],
        [
          button({
            events: [{ name: 'ui-press', type: { text: 'CustomEvent<{ source: number }>' } }],
          }),
        ],
      ),
      [
        'major event ui-press: type changed from `CustomEvent<{ source: string }>` to `CustomEvent<{ source: number }>`',
      ],
    );
    assert.deepEqual(summary([button()], [button({ events: [] })]), [
      'major event ui-press: removed',
    ]);
  });

  it('slots (default slot named), parts, states and CSS properties', () => {
    const el = button({
      slots: [{ name: 'start' }, { name: 'end' }],
      cssParts: [],
      cssStates: [{ name: 'pressed' }, { name: 'busy' }],
      cssProperties: [{ name: '--ui-button-radius', syntax: '<length>', default: '0' }],
    });
    assert.deepEqual(summary([button()], [el]), [
      'major css-property --ui-button-radius: default changed from `var(--ui-radius-md)` to `0`',
      'major part base: removed',
      'major slot (default): removed',
      'minor css-state busy: added',
      'minor slot end: added',
    ]);
  });

  it('CSS property syntax narrowed is major', () => {
    const before = button({ cssProperties: [{ name: '--x', syntax: '<length> | <percentage>' }] });
    const after = button({ cssProperties: [{ name: '--x', syntax: '<length>' }] });
    assert.equal(
      diff([before], [after]).changes[0]?.message,
      'syntax changed from `<length> | <percentage>` to `<length>`',
    );
  });

  it('docs, status and deprecation', () => {
    assert.deepEqual(
      summary([button()], [button({ description: 'A better button.', status: 'beta' })]),
      [
        'patch tag ui-button: description changed',
        'patch tag ui-button: status changed from stable to beta',
      ],
    );
    assert.deepEqual(
      summary([button()], [withMember('variant', { deprecated: 'Use appearance.' })]),
      ['minor property variant: deprecated'],
    );
    assert.deepEqual(
      summary([button({ deprecated: true })], [button({ deprecated: 'Use ui-link.' })]),
      ['patch tag ui-button: deprecation note changed'],
    );
    assert.deepEqual(
      summary([button()], [withMember('disabled', { description: 'Disables it.' })]),
      ['patch property disabled: description changed'],
    );
    assert.equal(diff([button()], [button({ description: 'x' })]).bump, 'patch');
  });

  it('@model: added is minor, changed or removed is major', () => {
    const model = { property: 'value', event: 'input' };
    assert.equal(diff([button()], [button({ model })]).bump, 'minor');
    assert.equal(
      diff([button({ model })], [button({ model: { property: 'value', event: 'change' } })]).bump,
      'major',
    );
    assert.equal(diff([button({ model })], [button()]).bump, 'major');
  });

  it('sorts changes by bump, then tag, kind and name', () => {
    const result = diff(
      [button(), button({ tagName: 'ui-a' })],
      [button({ tagName: 'ui-z', description: 'x' }), button({ description: 'y' })],
    );
    assert.deepEqual(
      result.changes.map((c) => `${c.bump}:${c.tag}`),
      ['major:ui-a', 'minor:ui-z', 'patch:ui-button'],
    );
    assert.equal(result.bump, 'major');
  });
});

describe('type helpers', () => {
  it('normaliseType collapses whitespace and unifies quotes', () => {
    assert.equal(normaliseType('  "a" |\n  "b" '), "'a' | 'b'");
  });

  it('unionMembers splits only top-level unions', () => {
    assert.deepEqual(unionMembers("'a' | Array<'b' | 'c'> | { x: 1 | 2 }"), [
      "'a'",
      "Array<'b' | 'c'>",
      '{ x: 1 | 2 }',
    ]);
    assert.deepEqual(unionMembers("'a|b' | 'c'"), ["'a|b'", "'c'"]);
    assert.equal(unionMembers(''), null);
  });

  it('classifyInputType', () => {
    assert.equal(classifyInputType('string', 'string'), undefined);
    assert.equal(classifyInputType(undefined, 'string')?.bump, 'minor');
    assert.equal(classifyInputType('string', undefined)?.bump, 'major');
    assert.equal(classifyInputType('string', 'string | undefined')?.bump, 'minor');
    assert.equal(classifyInputType('string | undefined', 'string')?.bump, 'major');
  });

  it('maxBump', () => {
    assert.equal(maxBump(), 'none');
    assert.equal(maxBump('patch', 'major', 'minor'), 'major');
  });
});
