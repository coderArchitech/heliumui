import { describe, expect, test } from 'vitest';

import { manifest } from '../blocks/lib/fixtures.ts';
import { checkDocs, REQUIRED_SECTIONS, sectionsOf } from './mdx-check.ts';

const BLOCKS: Record<string, string> = {
  Playground: '<Canvas of={Stories.Default} />',
  'Framework usage': '<FrameworkTabs tag="ui-x" />',
  API: '<ApiTables tag="ui-x" />',
  Accessibility: '<KeyboardTable tag="ui-x" />',
};

const page = (sections: readonly string[] = REQUIRED_SECTIONS, extra = '') =>
  [
    '<Meta of={Stories} />',
    '# X <StatusBadge tag="ui-x" /> <SizeBadge tag="ui-x" /> <SsrBadge tag="ui-x" />',
    ...sections.map((s) => `## ${s}\n\n${BLOCKS[s] ?? 'Text.'}\n`),
    extra,
  ].join('\n');

const pages = (entries: Record<string, string>) => new Map(Object.entries(entries));

describe('MDX completeness check', () => {
  test('a complete page per component directory passes', () => {
    expect(
      checkDocs(
        manifest,
        pages({ 'input.mdx': page(), 'tabs.mdx': page(), 'introduction.mdx': '# Hi' }),
      ),
    ).toEqual([]);
  });

  test('reports a missing page with the tags it should cover', () => {
    const problems = checkDocs(manifest, pages({ 'input.mdx': page() }));
    expect(problems).toEqual([
      { file: 'tabs.mdx', message: expect.stringContaining('ui-tabs, ui-tab') },
    ]);
  });

  test('reports missing, out-of-order sections and missing blocks', () => {
    const sections = REQUIRED_SECTIONS.filter((s) => s !== 'Changelog');
    const swapped = [sections[1]!, sections[0]!, ...sections.slice(2)];
    const mdx = page(swapped)
      .replace('<ApiTables tag="ui-x" />', '')
      .replace('<SizeBadge tag="ui-x" />', '')
      .replace('<SsrBadge tag="ui-x" />', '');
    const messages = checkDocs(manifest, pages({ 'input.mdx': mdx, 'tabs.mdx': page() })).map(
      (p) => p.message,
    );
    expect(messages).toEqual([
      'missing <SizeBadge />.',
      'missing <SsrBadge />.',
      'section "## Playground" is out of order.',
      'section "## API" must use <ApiTables />.',
      'missing section "## Changelog".',
    ]);
  });

  test('requires <KeyboardTable> only when the component exports a keyboard map', () => {
    const noKeys = page().replace('<KeyboardTable tag="ui-x" />', '');
    expect(
      checkDocs(manifest, pages({ 'input.mdx': noKeys, 'tabs.mdx': noKeys })).map((p) => p.file),
    ).toEqual(['input.mdx']);
  });

  test('allows TODO only on experimental components', () => {
    const todo = page(REQUIRED_SECTIONS, 'TODO: write this.');
    const problems = checkDocs(manifest, pages({ 'input.mdx': todo, 'tabs.mdx': todo }));
    expect(problems.map((p) => p.file)).toEqual(['input.mdx']);
  });

  test('reports component pages for components that do not exist', () => {
    const problems = checkDocs(
      manifest,
      pages({ 'input.mdx': page(), 'tabs.mdx': page(), 'gone.mdx': page() }),
    );
    expect(problems).toEqual([
      { file: 'gone.mdx', message: expect.stringContaining('not in the manifest') },
    ]);
  });

  test('sectionsOf ignores headings inside code fences and accepts curly apostrophes', () => {
    expect(sectionsOf('## A\n```md\n## Not\n```\n## Do and don’t\n').map((s) => s.heading)).toEqual(
      ['A', 'Do and don’t'],
    );
    expect(
      checkDocs(
        manifest,
        pages({ 'input.mdx': page().replace("Do and don't", 'Do and don’t'), 'tabs.mdx': page() }),
      ),
    ).toEqual([]);
  });
});
