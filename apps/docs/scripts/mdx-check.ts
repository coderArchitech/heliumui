/**
 * MDX completeness check (TDD §22): every component has a docs page with every required
 * section, in order, using the doc blocks. Pure, so it is unit-tested; `check-mdx.ts` runs it.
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
  'Framework usage': ['<FrameworkTabs'],
  API: ['<ApiTables'],
};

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
  for (const block of ['<StatusBadge', '<SizeBadge', '<SsrBadge']) {
    if (!mdx.includes(block)) report(`missing ${block} />.`);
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
    if (required === 'Accessibility' && elements.some((e) => e.element.keyboardMap)) {
      if (!body.includes('<KeyboardTable')) {
        report(
          'section "## Accessibility" must use <KeyboardTable /> (the component exports a keyboard map).',
        );
      }
    }
  }

  const experimental = elements.every((e) => e.element.status === 'experimental');
  if (!experimental && /\bTODO\b/.test(mdx)) {
    report('has TODO placeholders; only experimental components may ship an unfinished page.');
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
