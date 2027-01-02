/**
 * Compliance documents generated from the Custom Elements Manifest (TDD §28, PRD NFR-SEC-8,
 * FR-THEME-9): the per-component table of the accessibility conformance report (ACR) draft and
 * the Figma parity checklist. Pure functions over the manifest plus the evidence that
 * `write-compliance.ts` reads from the component sources, so they are unit-tested.
 *
 * The ACR table only says which automated checks exist for a component and what a person still
 * has to verify. It never records a conformance level as met: that needs the manual passes and
 * the external audit.
 *
 * @module
 */
import { elementsOf, type AttributeDoc, type ManifestLike } from '../blocks/lib/manifest.ts';

/** What the component sources show for one element (read by `write-compliance.ts`). */
export interface Evidence {
  /** A browser test file in the component's directory. */
  tests: boolean;
  /** A test in the directory references the exported keyboard map. */
  keyboardTests: boolean;
  /** A story in the directory renders the tag (axe runs on every story). */
  stories: boolean;
  /** The element imports styles at all (text-only elements such as `ui-format-date` do not). */
  styled: boolean;
  /** The element's styles have a `forced-colors` block. */
  forcedColors: boolean;
  /** The element's styles draw a `:focus-visible` ring. */
  focusVisible: boolean;
}

/** Component-specific items a person must verify, on top of the checks every component needs. */
export const MANUAL_NOTES: Record<string, string> = {
  'ui-combobox':
    'Active option announced and scrolled into view (axe `scrollable-region-focusable` is turned off on its open list, TDD §20).',
  'ui-multi-select':
    'Active option and selected count announced (same `scrollable-region-focusable` exception as the combobox).',
  'ui-data-grid':
    'Grid navigation, sort and selection announcements in each screen reader; confirm the column menu (Move left/right, Wider/Narrower) as the single-pointer alternative to dragging (2.5.7); fixed-width cells truncate text under increased text spacing (1.4.12, pre-audit PA-04).',
  'ui-dialog':
    'Focus moves in and returns on close; the rest of the page is inert (2.4.3, 2.4.11).',
  'ui-drawer': 'Same as the dialog: focus in, focus return, inert page.',
  'ui-toast':
    '2.2.1 Timing adjustable: the toast pauses while hovered or focused and stays while it has actions; confirm `duration` guidance with the auditor.',
  'ui-toast-region': 'Toasts announced once, politely; Alt+T reaches them (4.1.3).',
  'ui-tooltip': '1.4.13 Content on hover or focus: dismissible with Escape, hoverable, persistent.',
  'ui-popover': '1.4.13 and focus return to the trigger on Escape.',
  'ui-file-upload':
    '2.5.7 Dragging movements: the browse button is the alternative to dropping files. Long file names are truncated with no visible full name (pre-audit PA-05).',
  'ui-date-picker': 'Calendar grid navigation and the typed-date format are announced.',
  'ui-date-range-picker': 'Start and end of the range announced in the calendar grid.',
  'ui-calendar': 'Day, today and selected state announced; disabled dates explained.',
  'ui-relative-time': 'The full date is available to assistive technology (not only "2 days ago").',
  'ui-progress': 'Value changes are not over-announced; the label names the task.',
  'ui-spinner':
    'Busy state announced once by the surrounding region; keeps turning slowly under reduced motion (pre-audit PA-06).',
  'ui-virtual-list': 'Position in the list ("item 40 of 1,000") announced although rows recycle.',
  'ui-table':
    'Sort state and row selection announced; a focused row control stays clear of the sticky header (2.4.11, fixed in the pre-audit).',
  'ui-textarea':
    'The character count is part of the description and is not announced while typing (4.1.3, pre-audit PA-07).',
  'ui-tabs': 'Tab count and selected state announced; panel reachable with Tab.',
  'ui-menu': 'Submenus announced as such; focus returns to the trigger.',
  'ui-split-button': 'Both buttons named; the menu returns focus to the menu button.',
  'ui-select': 'Selected value announced on the collapsed control.',
  'ui-app-shell': 'Landmarks and the skip link in each screen reader; 1.4.10 reflow of the shell.',
  'ui-side-nav': 'Current page and group expanded state announced; collapsed rail names.',
};

/** Columns of the per-component ACR table. */
export const ACR_COLUMNS = [
  'Component',
  'Status',
  'Stories with axe (1.1.1, 1.3.1, 1.4.3, 4.1.2, …)',
  'Browser tests',
  'Keyboard map tested (2.1.1)',
  'Focus ring (2.4.7)',
  'Forced colours (1.4.11)',
  'Form control (3.3.1, 3.3.2)',
  'Still to verify by a person',
] as const;

const yes = (value: boolean) => (value ? 'Yes' : 'No');
const cell = (text: string) =>
  text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, ' ');

/** One table row per element, sorted by tag. */
export function acrRows(manifest: ManifestLike, evidenceOf: (tag: string) => Evidence): string[][] {
  return elementsOf(manifest)
    .sort((a, b) => a.tag.localeCompare(b.tag))
    .map(({ tag, element }) => {
      const e = evidenceOf(tag);
      const { mixins } = element as { mixins?: { name: string }[] };
      // Form-associated directly, or through a base class (combobox, radio group, date field):
      // a value model plus a `name` attribute.
      const formControl =
        Boolean(mixins?.some((m) => m.name === 'FormAssociated')) ||
        Boolean(element.model && element.attributes?.some((a) => a.name === 'name'));
      const keyboard = element.keyboardMap
        ? e.keyboardTests
          ? `Yes (\`${element.keyboardMap.name}\`)`
          : `Map \`${element.keyboardMap.name}\`, no test found`
        : 'No keyboard map (not interactive, or native behaviour only)';
      const manual = ['Screen-reader pass', 'zoom and reflow'];
      if (MANUAL_NOTES[tag]) manual.push(MANUAL_NOTES[tag]);
      return [
        `\`${tag}\``,
        element.status ?? '',
        yes(e.stories),
        yes(e.tests),
        keyboard,
        !e.styled ? 'No styles (text only)' : e.focusVisible ? 'Yes' : 'None in its styles',
        !e.styled ? '—' : e.forcedColors ? 'Yes' : 'None in its styles',
        formControl ? 'Yes: native validation, `label` and error text' : '—',
        manual.join('; '),
      ].map(cell);
    });
}

const table = (head: readonly string[], rows: string[][]) =>
  [
    `| ${head.join(' | ')} |`,
    `| ${head.map(() => '---').join(' | ')} |`,
    ...rows.map((r) => `| ${r.join(' | ')} |`),
  ].join('\n');

/** The generated per-component part of the ACR draft (Markdown, unformatted). */
export function renderAcrComponents(
  manifest: ManifestLike,
  evidenceOf: (tag: string) => Evidence,
): string {
  const rows = acrRows(manifest, evidenceOf);
  return `<!-- Generated by apps/docs/scripts/write-compliance.ts from custom-elements.json and the component sources. Do not edit; run \`pnpm --filter docs compliance\`. -->

# ACR draft: evidence per component

**Draft. No row is a conformance claim.** Each row lists the automated checks that exist for the component in this repository and what a person still has to verify. The conformance levels are in [acr-draft.md](./acr-draft.md); they stay "Not yet verified" until the manual passes and the external audit are done.

"Stories with axe" means the component's stories run axe-core as errors in the Storybook test project (CI runs it in the light, dark and high-contrast themes). "Browser tests" are Vitest browser tests (CI runs them in Chromium, Firefox and WebKit). "Keyboard map tested" means a test imports the exported keyboard map. "Focus ring" and "Forced colours" are read from the styles the element imports: "None in its styles" is expected for elements that are not focusable or only lay out their children (for example \`ui-stack\`), and a person checks the rest.

${rows.length} elements.

${table(ACR_COLUMNS, rows)}
`;
}

/** String literal members of a union type, for example `'sm' | 'md'` → `['sm', 'md']`. */
export function literalsOf(type: string | undefined): string[] | undefined {
  if (!type) return undefined;
  const parts = type.split('|').map((p) => p.trim());
  const literals = parts.filter((p) => /^'[^']*'$/.test(p)).map((p) => p.slice(1, -1));
  const rest = parts.filter((p) => !/^'[^']*'$/.test(p) && p !== 'undefined');
  return literals.length > 0 && rest.length === 0 ? literals : undefined;
}

const typeOf = (a: AttributeDoc & { parsedType?: { text: string } }) =>
  a.parsedType?.text ?? a.type?.text;

const unquote = (value: string | undefined) => value?.replace(/^'(.*)'$/, '$1');

/** Text-like attributes a designer sets in Figma as text properties. */
const TEXT_ATTRIBUTES = /^(label|description|hint|placeholder|content|heading|title)$/;

/** Attributes with no design of their own: form, link and native type plumbing. */
const NON_VISUAL =
  /^(type|target|name|value|href|rel|download|autocomplete|inputmode|enterkeyhint|accept|form|pattern|lang)$/;

/** The Figma component properties and states one element needs, from the manifest. */
export function parityOf(manifest: ManifestLike, tag: string) {
  const info = elementsOf(manifest).find((e) => e.tag === tag);
  if (!info) throw new Error(`parity: no element ${tag}`);
  const { element } = info;
  const variants: string[] = [];
  const booleans: string[] = [];
  const texts: string[] = [];
  for (const a of element.attributes ?? []) {
    if (NON_VISUAL.test(a.name)) continue;
    const type = typeOf(a);
    const literals = literalsOf(type);
    if (literals) {
      const fallback = unquote(a.default);
      variants.push(
        `\`${a.name}\`: ${literals.map((l) => (l === fallback ? `**\`${l}\`**` : `\`${l}\``)).join(', ')}`,
      );
    } else if (type === 'boolean') booleans.push(`\`${a.name}\``);
    else if (TEXT_ATTRIBUTES.test(a.name) && /string/.test(type ?? '')) texts.push(`\`${a.name}\``);
  }
  return {
    tag,
    status: element.status ?? '',
    variants,
    booleans,
    texts,
    slots: (element.slots ?? []).map((s) => (s.name ? `\`${s.name}\`` : 'default')),
    parts: (element.cssParts ?? []).map((p) => `\`${p.name}\``),
    states: (element.cssStates ?? []).map((s) => `\`${s.name}\``),
  };
}

const list = (items: string[]) => (items.length ? items.join('; ') : '—');

/** The generated Figma parity checklist (Markdown, unformatted). */
export function renderParity(manifest: ManifestLike): string {
  const tags = elementsOf(manifest)
    .map((e) => e.tag)
    .sort();
  const sections = tags.map((tag) => {
    const p = parityOf(manifest, tag);
    return `## \`${tag}\`

| Figma | From the code |
| --- | --- |
| Variant properties (default in bold) | ${list(p.variants)} |
| Boolean properties | ${list(p.booleans)} |
| Text properties | ${list(p.texts)} |
| Slots (nested instances or swap areas) | ${list(p.slots)} |
| Parts (layers to name the same) | ${list(p.parts)} |
| States besides hover, focus-visible and disabled | ${list(p.states)} |

- [ ] Figma component set exists and uses this name
- [ ] Properties above match (names and values)
- [ ] Every fill, stroke, radius, spacing and text style is bound to a heliumui variable or style
- [ ] Light, dark and high-contrast modes and the three densities checked
- [ ] RTL checked where the component has direction
- [ ] Design sign-off
`;
  });
  return `<!-- Generated by apps/docs/scripts/write-compliance.ts from custom-elements.json. Do not edit; run \`pnpm --filter docs compliance\`. -->

# Figma parity checklist

One section per element (${tags.length}). Each lists the Figma component properties the code has, from the Custom Elements Manifest (form, link and native-type attributes such as \`name\`, \`href\` and \`type\` are left out), and the checks for the kit's review: copy a section into the review, because this file is regenerated. How the kit and the variables are kept in sync is in [README.md](./README.md).

${sections.join('\n')}`;
}
