/**
 * MDX completeness check (TDD §22, PRD "Every component docs page has" and the Definition of
 * Done): every component has a docs page with every required section, in order, using the doc
 * blocks, and nothing on it is left empty. Pure, so it is unit-tested; `check-mdx.ts` runs it.
 *
 * Since R-11 a page must also:
 * - show the status, size and SSR badges for one of its own elements, whose manifest entry has
 *   `@status`, `@size` and `@ssr` (a badge would otherwise read "unknown");
 * - show `<FrameworkTabs>` (HTML, React, Angular and Vue code) for one of its elements, and
 *   `<ApiTables>` for every element in the component's directory;
 * - publish a key map in "Accessibility" (NFR-A11Y-1): `<KeyboardTable>` when the component
 *   exports a keyboard map, else `<KeyboardTable>` or a `**Keyboard:**` point that says how the
 *   native controls (or nothing) take keys; plus at least two more points (ARIA behaviour and
 *   the consumer's responsibilities, NFR-A11Y-10);
 * - fill "Overview", "Variants" (with a story), "Do and don't" (a **Do** and a **Don't**),
 *   "Related components" (another `ui-*` element or a link) and "Changelog".
 *
 * A page with a TODO is a draft. Only an `experimental` component may have one (the
 * `new:component` scaffold writes TODOs); its content checks wait until the TODOs are gone, the
 * structural ones do not. A `beta` or `stable` component's page is never a draft.
 *
 * @module
 */
import { elementsOf, type ElementInfo, type ManifestLike } from '../blocks/lib/manifest.ts';

/** Required `##` sections of a component page, in order (docs page template, TDD §22). */
export const REQUIRED_SECTIONS = [
  'Overview',
  'Playground',
  'Variants',
  'Framework usage',
  'API',
  'Accessibility',
  "Do and don't",
  'Related components',
  'Changelog',
] as const;

/** Blocks a section must use, so tables and code come from the manifest, not by hand. */
const SECTION_BLOCKS: Partial<Record<(typeof REQUIRED_SECTIONS)[number], string[]>> = {
  Playground: ['<Canvas'],
  Variants: ['<Canvas'],
  'Framework usage': ['<FrameworkTabs'],
  API: ['<ApiTables'],
};

/** Content a section must have beyond its blocks, as a pattern and what it means. */
const SECTION_CONTENT: Partial<Record<(typeof REQUIRED_SECTIONS)[number], [RegExp, string][]>> = {
  Overview: [[/\S/, 'text']],
  "Do and don't": [
    [/\*\*Do\*\*/, 'a **Do** item'],
    [/\*\*Don['’]t\*\*/, "a **Don't** item"],
  ],
  'Related components': [[/`ui-[a-z-]+`|\]\(/, 'a related `ui-*` element or a link']],
  Changelog: [[/\S/, 'text']],
};

/** A `- **Keyboard:** …` point in "Accessibility". */
const KEYBOARD_POINT = /^\s*[-*]\s+\*\*Keyboard:?\*\*/m;

/** Points in "Accessibility" besides the key map: ARIA behaviour and consumer duties. */
const MIN_A11Y_POINTS = 2;

/** `tag` attribute values of every `<Block tag="…">` on the page. */
function blockTags(mdx: string, block: string): string[] {
  return [...mdx.matchAll(new RegExp(`<${block}\\b[^>]*\\btag="([^"]+)"`, 'g'))].map((m) => m[1]!);
}

export interface MdxProblem {
  file: string;
  message: string;
}

const normalise = (heading: string) =>
  heading.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();

/** `##` headings and the text under each, ignoring fenced code blocks. */
export function sectionsOf(mdx: string): { heading: string; body: string }[] {
  const out: { heading: string; body: string }[] = [];
  let fenced = false;
  for (const line of mdx.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const h2 = !fenced && /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (h2) out.push({ heading: h2[1]!, body: '' });
    else if (out.length > 0) out[out.length - 1]!.body += `${line}\n`;
  }
  return out;
}

/** Problems in one component page. `elements` are the elements documented on it. */
export function checkPage(file: string, mdx: string, elements: ElementInfo[]): MdxProblem[] {
  const problems: MdxProblem[] = [];
  const report = (message: string) => problems.push({ file, message });

  if (!/<Meta\s+of=\{/.test(mdx)) report('missing <Meta of={Stories} />.');
  const own = new Set(elements.map((e) => e.tag));
  for (const block of ['StatusBadge', 'SizeBadge', 'SsrBadge']) {
    if (!mdx.includes(`<${block}`)) report(`missing <${block} />.`);
    for (const tag of blockTags(mdx, block)) {
      if (!own.has(tag)) report(`<${block} tag="${tag}"> is not an element of this page.`);
    }
  }
  for (const { tag, element } of elements) {
    const missing = (['status', 'size', 'ssr'] as const).filter((key) => !element[key]);
    if (missing.length > 0) {
      report(`${tag} has no ${missing.map((k) => `@${k}`).join(', ')} in its JSDoc (badges).`);
    }
  }
  for (const tag of blockTags(mdx, 'FrameworkTabs')) {
    if (!own.has(tag)) report(`<FrameworkTabs tag="${tag}"> is not an element of this page.`);
  }
  const documented = new Set(blockTags(mdx, 'ApiTables'));
  for (const tag of own) {
    if (!documented.has(tag)) report(`missing <ApiTables tag="${tag}" />.`);
  }

  const experimental = elements.every((e) => e.element.status === 'experimental');
  const draft = /\bTODO\b/.test(mdx);
  if (draft && !experimental) {
    report('has TODO placeholders; only experimental components may ship an unfinished page.');
  }

  const sections = sectionsOf(mdx);
  const found = sections.map((s) => normalise(s.heading));
  let last = -1;
  for (const required of REQUIRED_SECTIONS) {
    const at = found.indexOf(normalise(required));
    if (at === -1) {
      report(`missing section "## ${required}".`);
      continue;
    }
    if (at < last) report(`section "## ${required}" is out of order.`);
    last = Math.max(last, at);
    const body = sections[at]!.body;
    for (const block of SECTION_BLOCKS[required] ?? []) {
      if (!body.includes(block)) report(`section "## ${required}" must use ${block} />.`);
    }
    if (required === 'Accessibility') {
      const table = body.includes('<KeyboardTable');
      if (elements.some((e) => e.element.keyboardMap) && !table) {
        report(
          'section "## Accessibility" must use <KeyboardTable /> (the component exports a keyboard map).',
        );
      } else if (!table && !KEYBOARD_POINT.test(body)) {
        report(
          'section "## Accessibility" must publish a key map: <KeyboardTable /> or a "**Keyboard:**" point (NFR-A11Y-1).',
        );
      }
    }
    if (draft) continue; // placeholders: the content checks wait for the TODOs to go
    for (const [pattern, what] of SECTION_CONTENT[required] ?? []) {
      if (!pattern.test(body)) report(`section "## ${required}" needs ${what}.`);
    }
    if (required === 'Accessibility') {
      const points = body
        .split('\n')
        .filter(
          (line) =>
            /^\s*[-*]\s+\S/.test(line) &&
            !KEYBOARD_POINT.test(line) &&
            !line.includes('<KeyboardTable'),
        );
      if (points.length < MIN_A11Y_POINTS) {
        report(
          `section "## Accessibility" needs at least ${MIN_A11Y_POINTS} points besides the key map (roles and ARIA, the consumer's responsibilities).`,
        );
      }
    }
  }
  return problems;
}

/**
 * Checks every component directory in the manifest against `pages` (file name → MDX text,
 * for the top-level `docs/*.mdx`). Pages with `<Meta of=` that match no component are reported.
 */
export function checkDocs(manifest: ManifestLike, pages: Map<string, string>): MdxProblem[] {
  const byDir = new Map<string, ElementInfo[]>();
  for (const info of elementsOf(manifest)) {
    byDir.set(info.dir, [...(byDir.get(info.dir) ?? []), info]);
  }
  const problems: MdxProblem[] = [];
  for (const [dir, elements] of [...byDir].sort(([a], [b]) => a.localeCompare(b))) {
    const file = `${dir}.mdx`;
    const mdx = pages.get(file);
    if (mdx === undefined) {
      const tags = elements.map((e) => e.tag).join(', ');
      problems.push({
        file,
        message: `missing docs page for ${tags} (run pnpm new:component or copy the template).`,
      });
    } else {
      problems.push(...checkPage(file, mdx, elements));
    }
  }
  for (const [file, mdx] of pages) {
    if (byDir.has(file.replace(/\.mdx$/, ''))) continue;
    if (/<Meta\s+of=\{/.test(mdx)) {
      problems.push({
        file,
        message: 'component page for a component that is not in the manifest.',
      });
    }
  }
  return problems;
}
