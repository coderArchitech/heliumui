/**
 * The public API that `FormAssociated` from `@heliumui/core` adds to a component (TDD §10),
 * as manifest members and attributes.
 *
 * The analyzer reads only `@heliumui/ui`'s own sources, so members a component inherits from
 * the core mixin are missing from its manifest entry, and with them the API tables, the JSX and
 * IDE types and the `@model` property of every form control. `heliumuiTagsPlugin` adds these
 * entries (marked `inheritedFrom`) to each element that uses the mixin and does not declare the
 * member itself. Keep the list in step with `FormAssociatedElement` in
 * `packages/core/src/form-associated.ts`; `test/form-associated-api.test.ts` checks it.
 *
 * @module
 */
import type { Attribute, ClassMember } from 'custom-elements-manifest/schema.js';

import type { ElementDoc } from './types.ts';

const inheritedFrom = { name: 'FormAssociated', package: '@heliumui/core/form-associated' };

interface Field {
  name: string;
  type: string;
  description: string;
  attribute?: string;
  reflects?: boolean;
  readonly?: boolean;
  default?: string;
}

const FIELDS: Field[] = [
  {
    name: 'name',
    type: 'string',
    description: 'Form field name. The value is submitted under it.',
    attribute: 'name',
    reflects: true,
    default: "''",
  },
  {
    name: 'value',
    type: 'string',
    description:
      'Current value, submitted under `name` (a checkbox submits it only when checked). Setting it from code fires no events.',
    default: "''",
  },
  {
    name: 'defaultValue',
    type: 'string',
    description: 'Initial value, from the `value` attribute. `form.reset()` restores it.',
    attribute: 'value',
    default: "''",
  },
  {
    name: 'disabled',
    type: 'boolean',
    description: 'Disables the control. A disabled ancestor `<fieldset>` disables it too.',
    attribute: 'disabled',
    reflects: true,
    default: 'false',
  },
  {
    name: 'required',
    type: 'boolean',
    description: 'The control must have a value to submit.',
    attribute: 'required',
    reflects: true,
    default: 'false',
  },
  {
    name: 'readonly',
    type: 'boolean',
    description: 'The value cannot be edited. Read-only controls are not validated.',
    attribute: 'readonly',
    reflects: true,
    default: 'false',
  },
  {
    name: 'form',
    type: 'HTMLFormElement | null',
    description: 'The associated `<form>`, or `null`.',
    readonly: true,
  },
  { name: 'validity', type: 'ValidityState', description: 'The validity state.', readonly: true },
  {
    name: 'validationMessage',
    type: 'string',
    description: "The browser's (or the custom) validation message. Empty when valid.",
    readonly: true,
  },
  {
    name: 'willValidate',
    type: 'boolean',
    description: 'Whether the control takes part in constraint validation.',
    readonly: true,
  },
];

const METHODS: { name: string; description: string; params?: string }[] = [
  { name: 'checkValidity', description: 'Returns `true` when valid; fires `invalid` otherwise.' },
  {
    name: 'reportValidity',
    description: 'Like `checkValidity()`, and shows the error inline (no native bubble).',
  },
  {
    name: 'setCustomValidity',
    description: 'Sets a custom validation error. An empty string clears it.',
    params: 'message',
  },
];

/** Names of the members {@link addFormAssociatedApi} adds, for the drift test. */
export const FORM_ASSOCIATED_MEMBERS: readonly string[] = [
  ...FIELDS.map((f) => f.name),
  ...METHODS.map((m) => m.name),
];

/** Does the element use the `FormAssociated` mixin from `@heliumui/core`? */
export function usesFormAssociated(el: ElementDoc): boolean {
  return el.mixins?.some((m) => m.name === 'FormAssociated') ?? false;
}

/**
 * Adds the mixin's public members and attributes to `el`, skipping any the element declares
 * itself (an override with its own description wins).
 */
export function addFormAssociatedApi(el: ElementDoc): void {
  const members: ClassMember[] = (el.members ??= []);
  const attributes: Attribute[] = (el.attributes ??= []);
  const hasMember = (name: string) => members.some((m) => m.name === name && !m.static);
  for (const f of FIELDS) {
    if (!hasMember(f.name)) {
      members.push({
        kind: 'field',
        name: f.name,
        type: { text: f.type },
        description: f.description,
        ...(f.default !== undefined && { default: f.default }),
        ...(f.attribute && { attribute: f.attribute }),
        ...(f.reflects && { reflects: true }),
        ...(f.readonly && { readonly: true }),
        inheritedFrom,
      });
    }
    if (f.attribute && !attributes.some((a) => a.name === f.attribute)) {
      attributes.push({
        name: f.attribute,
        type: { text: f.type },
        description: f.description,
        fieldName: f.name,
        ...(f.default !== undefined && { default: f.default }),
        inheritedFrom,
      });
    }
  }
  for (const m of METHODS) {
    if (hasMember(m.name)) continue;
    members.push({
      kind: 'method',
      name: m.name,
      description: m.description,
      ...(m.params && { parameters: [{ name: m.params, type: { text: 'string' } }] }),
      inheritedFrom,
    });
  }
}
