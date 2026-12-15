/**
 * JSDoc completeness check (TDD §14 "JSDoc contract", PRD "Component API standard"). Codegen
 * fails when any problem is found, so an element cannot ship with an incomplete manifest, and
 * therefore incomplete adapters, types, IDE data or docs.
 *
 * @module
 */
import { PRIORITIES, SIZE_TIERS, SSR_LEVELS, STATUSES } from './types.ts';
import type { ElementDoc, Manifest } from './types.ts';

export interface Problem {
  /** Source module, relative to the package. */
  module: string;
  /** Element tag, or the class name when there is no tag. */
  element: string;
  message: string;
}

export interface CompletenessOptions {
  /** Required tag prefix. Default `ui-`. */
  tagPrefix?: string;
}

/** Native events that form controls fire as is (PRD "Events"). Everything else is `ui-` prefixed. */
const NATIVE_EVENTS = new Set(['input', 'change']);
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
/** Physical box properties; `styles/global.css` uses logical properties only (TDD §9). */
const PHYSICAL =
  /(^|;)\s*(width|height|min-width|min-height|max-width|max-height|(margin|padding|border)-(left|right|top|bottom)|left|right|top|bottom)\s*:/i;

const blank = (s: string | undefined) => !s || s.trim() === '';

function isPublic(member: { privacy?: string; static?: boolean; name: string }): boolean {
  return (
    (member.privacy === undefined || member.privacy === 'public') &&
    !member.static &&
    !member.name.startsWith('#') &&
    !member.name.startsWith('_')
  );
}

/** Every custom element declaration with the module it lives in. */
export function elementsOf(manifest: Manifest): { module: string; element: ElementDoc }[] {
  const out: { module: string; element: ElementDoc }[] = [];
  for (const mod of manifest.modules) {
    for (const decl of mod.declarations ?? []) {
      const element = decl as ElementDoc;
      if (decl.kind === 'class' && element.customElement) out.push({ module: mod.path, element });
    }
  }
  return out;
}

export function checkCompleteness(
  manifest: Manifest,
  options: CompletenessOptions = {},
): Problem[] {
  const prefix = options.tagPrefix ?? 'ui-';
  const problems: Problem[] = [];
  const definitions = new Map<string, string>();
  for (const mod of manifest.modules) {
    for (const exp of mod.exports ?? []) {
      if (exp.kind === 'custom-element-definition') definitions.set(exp.declaration.name, exp.name);
    }
  }

  for (const { module, element: el } of elementsOf(manifest)) {
    const report = (message: string) =>
      problems.push({ module, element: el.tagName ?? el.name, message });

    if (blank(el.description)) report('class has no JSDoc description.');
    if (!el.tagName) {
      report('missing @tag.');
    } else {
      if (!new RegExp(`^${prefix}[a-z][a-z0-9]*(?:-[a-z0-9]+)*$`).test(el.tagName)) {
        report(`@tag "${el.tagName}" must be "${prefix}<name>" in kebab-case.`);
      }
      const defined = definitions.get(el.name);
      if (!defined) report(`no define('${el.tagName}', ${el.name}) call found in a define.ts.`);
      else if (defined !== el.tagName) {
        report(`@tag "${el.tagName}" does not match define('${defined}', ${el.name}).`);
      }
    }

    if (blank(el.status)) report(`missing @status (${STATUSES.join(' | ')}).`);
    else if (!(STATUSES as readonly string[]).includes(el.status!)) {
      report(`@status "${el.status}" must be one of ${STATUSES.join(', ')}.`);
    }
    if (blank(el.since)) report('missing @since <version>.');
    else if (!SEMVER.test(el.since!)) report(`@since "${el.since}" is not a version.`);
    if (el.priority !== undefined && !(PRIORITIES as readonly string[]).includes(el.priority)) {
      report(`@priority "${el.priority}" must be one of ${PRIORITIES.join(', ')}.`);
    }
    if (blank(el.size)) report(`missing @size (${SIZE_TIERS.join(' | ')}).`);
    else if (!(SIZE_TIERS as readonly string[]).includes(el.size!)) {
      report(`@size "${el.size}" must be one of ${SIZE_TIERS.join(', ')}.`);
    }
    if (blank(el.ssr)) report(`missing @ssr (${SSR_LEVELS.join(' | ')}).`);
    else if (!(SSR_LEVELS as readonly string[]).includes(el.ssr!)) {
      report(`@ssr "${el.ssr}" must be one of ${SSR_LEVELS.join(', ')}.`);
    }

    for (const member of el.members ?? []) {
      if (!isPublic(member) || 'inheritedFrom' in member) continue;
      if (blank(member.description)) {
        report(`public ${member.kind} "${member.name}" has no JSDoc description.`);
      }
    }
    for (const attr of el.attributes ?? []) {
      if (!attr.inheritedFrom && blank(attr.description)) {
        report(`attribute "${attr.name}" has no description.`);
      }
    }
    for (const event of el.events ?? []) {
      if (event.inheritedFrom) continue;
      if (blank(event.name)) report('an @event/@fires tag has no event name.');
      else if (!NATIVE_EVENTS.has(event.name) && !event.name.startsWith(prefix)) {
        report(`event "${event.name}" must be "input", "change" or start with "${prefix}".`);
      }
      if (blank(event.description)) report(`event "${event.name}" has no description.`);
    }
    for (const slot of el.slots ?? []) {
      if (blank(slot.description)) report(`slot "${slot.name || '(default)'}" has no description.`);
    }
    for (const part of el.cssParts ?? []) {
      if (blank(part.description)) report(`CSS part "${part.name}" has no description.`);
    }
    for (const prop of el.cssProperties ?? []) {
      if (!prop.name.startsWith(`--${prefix}`)) {
        report(`CSS property "${prop.name}" must start with "--${prefix}".`);
      }
      if (blank(prop.description)) report(`CSS property "${prop.name}" has no description.`);
    }
    for (const state of el.cssStates ?? []) {
      if (blank(state.description)) report(`CSS state "${state.name}" has no description.`);
    }

    const formControl = el.mixins?.some((m) => m.name === 'FormAssociated') ?? false;
    if (el.modelError !== undefined) {
      report(`@model "${el.modelError}" must be "@model <property> <event>".`);
    } else if (el.model) {
      const { property, event } = el.model;
      if (!el.members?.some((m) => m.kind === 'field' && m.name === property)) {
        report(`@model property "${property}" is not a field of ${el.name}.`);
      }
      if (!el.events?.some((e) => e.name === event)) {
        report(`@model event "${event}" is not documented with @event/@fires.`);
      }
    } else if (formControl) {
      report('form controls (FormAssociated) need @model <property> <event>.');
    }

    if (el.keyboardMap) {
      if (!el.keyboardMap.module) {
        report(`@keyboard "${el.keyboardMap.name}" does not name an exported keyboard map.`);
      }
      for (const entry of el.keyboardMap.entries) {
        if (entry.keys.length === 0 || blank(entry.action)) {
          report(
            `keyboard map "${el.keyboardMap.name}" has an entry without literal keys and action.`,
          );
        }
      }
    }

    if (el.reserve !== undefined) {
      if (/[{}<>]/.test(el.reserve)) report('@reserve may only contain CSS declarations.');
      if (PHYSICAL.test(el.reserve)) report('@reserve must use logical properties (TDD §9).');
    }
  }
  return problems;
}

/** Human-readable report; GitHub Actions annotations when running in CI. */
export function formatProblems(problems: Problem[], packageDir = ''): string {
  const ci = process.env.GITHUB_ACTIONS === 'true';
  return problems
    .map((p) => {
      const file = packageDir ? `${packageDir.replace(/\\/g, '/')}/${p.module}` : p.module;
      return ci
        ? `::error file=${file},title=JSDoc incomplete (${p.element})::${p.message}`
        : `✖ ${file} <${p.element}>: ${p.message}`;
    })
    .join('\n');
}
