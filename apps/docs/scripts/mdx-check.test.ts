import { describe, expect, test } from 'vitest';

import { manifest } from '../blocks/lib/fixtures.ts';
import { checkDocs, REQUIRED_SECTIONS, sectionsOf } from './mdx-check.ts';

/** Body of each section in a complete page for the component with `tags` (first is the main one). */
const body = (section: string, tags: readonly string[]): string => {
  const [main] = tags;
  switch (section) {
    case 'Playground':
      return '<Canvas of={Stories.Default} />';
    case 'Variants':
      return '<Canvas of={Stories.Sizes} />';
    case 'Framework usage':
      return `<FrameworkTabs tag="${main}" />`;
    case 'API':
      return tags.map((tag) => `<ApiTables tag="${tag}" />`).join('\n\n');
    case 'Accessibility':
      return [
        '- **Role:** textbox.',
        '- **Labelling:** give it a `label`.',
        `- **Keyboard:** <KeyboardTable tag="${main}" />`,
      ].join('\n');
    case "Do and don't":
      return "- **Do** label it.\n- **Don't** hide it.";
    case 'Related components':
      return '- `ui-field`';
    default:
      return 'Text.';
  }
};

const TAGS: Record<string, readonly string[]> = {
  input: ['ui-input'],
  tabs: ['ui-tabs', 'ui-tab'],
};

const page = (sections: readonly string[] = REQUIRED_SECTIONS, extra = '', dir = 'input') => {
  const tags = TAGS[dir]!;
  return [
    '<Meta of={Stories} />',
    `# X <StatusBadge tag="${tags[0]}" /> <SizeBadge tag="${tags[0]}" /> <SsrBadge tag="${tags[0]}" />`,
    ...sections.map((s) => `## ${s}\n\n${body(s, tags)}\n`),
    extra,
  ].join('\n');
};
const tabsPage = (extra = '') => page(REQUIRED_SECTIONS, extra, 'tabs');

const pages = (entries: Record<string, string>) => new Map(Object.entries(entries));

describe('MDX completeness check', () => {
  test('a complete page per component directory passes', () => {
    expect(
      checkDocs(
        manifest,
        pages({ 'input.mdx': page(), 'tabs.mdx': tabsPage(), 'introduction.mdx': '# Hi' }),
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
      .replace('<ApiTables tag="ui-input" />', '')
      .replace('<SizeBadge tag="ui-input" />', '')
      .replace('<SsrBadge tag="ui-input" />', '');
    const messages = checkDocs(manifest, pages({ 'input.mdx': mdx, 'tabs.mdx': tabsPage() })).map(
      (p) => p.message,
    );
    expect(messages).toEqual([
      'missing <SizeBadge />.',
      'missing <SsrBadge />.',
      'missing <ApiTables tag="ui-input" />.',
      'section "## Playground" is out of order.',
      'section "## API" must use <ApiTables />.',
      'missing section "## Changelog".',
    ]);
  });

  test('needs <KeyboardTable> when the component exports a keyboard map, else a Keyboard point', () => {
    const table = (dir: 'input' | 'tabs') =>
      page(REQUIRED_SECTIONS, '', dir).replace(/- \*\*Keyboard:\*\* <KeyboardTable[^>]*>/, '');
    const prose = (dir: 'input' | 'tabs') =>
      page(REQUIRED_SECTIONS, '', dir).replace(
        /<KeyboardTable[^>]*>/,
        'Tab moves to the control (native).',
      );
    const check = (input: string, tabs: string) =>
      checkDocs(manifest, pages({ 'input.mdx': input, 'tabs.mdx': tabs })).map(
        (p) => `${p.file}: ${p.message}`,
      );
    expect(check(table('input'), table('tabs'))).toEqual([
      'input.mdx: section "## Accessibility" must use <KeyboardTable /> (the component exports a keyboard map).',
      'tabs.mdx: section "## Accessibility" must publish a key map: <KeyboardTable /> or a "**Keyboard:**" point (NFR-A11Y-1).',
    ]);
    expect(check(page(), prose('tabs'))).toEqual([]);
    expect(check(prose('input'), tabsPage())).toEqual([
      'input.mdx: section "## Accessibility" must use <KeyboardTable /> (the component exports a keyboard map).',
    ]);
  });

  test('needs badges, framework tabs and API tables for the page’s own elements', () => {
    const mdx = tabsPage()
      .replace('<StatusBadge tag="ui-tabs"', '<StatusBadge tag="ui-input"')
      .replace('<FrameworkTabs tag="ui-tabs"', '<FrameworkTabs tag="ui-input"')
      .replace('<ApiTables tag="ui-tab" />', '');
    expect(checkDocs(manifest, pages({ 'input.mdx': page(), 'tabs.mdx': mdx }))).toEqual([
      { file: 'tabs.mdx', message: '<StatusBadge tag="ui-input"> is not an element of this page.' },
      {
        file: 'tabs.mdx',
        message: '<FrameworkTabs tag="ui-input"> is not an element of this page.',
      },
      { file: 'tabs.mdx', message: 'missing <ApiTables tag="ui-tab" />.' },
    ]);
  });

  test('needs @status, @size and @ssr on every element, for the badges', () => {
    const bare = {
      modules: manifest.modules.map((m) => ({
        ...m,
        declarations: m.declarations?.map((d) =>
          (d as { tagName?: string }).tagName === 'ui-tab'
            ? { ...d, size: undefined, ssr: undefined }
            : d,
        ),
      })),
    };
    expect(checkDocs(bare, pages({ 'input.mdx': page(), 'tabs.mdx': tabsPage() }))).toEqual([
      { file: 'tabs.mdx', message: 'ui-tab has no @size, @ssr in its JSDoc (badges).' },
    ]);
  });

  test('reports empty or thin sections', () => {
    const mdx = page()
      .replace("- **Don't** hide it.", '')
      .replace('- `ui-field`', 'None.')
      .replace('- **Labelling:** give it a `label`.\n', '')
      .replace('<Canvas of={Stories.Sizes} />', 'Sizes.');
    expect(
      checkDocs(manifest, pages({ 'input.mdx': mdx, 'tabs.mdx': tabsPage() })).map(
        (p) => p.message,
      ),
    ).toEqual([
      'section "## Variants" must use <Canvas />.',
      'section "## Accessibility" needs at least 2 points besides the key map (roles and ARIA, the consumer\'s responsibilities).',
      'section "## Do and don\'t" needs a **Don\'t** item.',
      'section "## Related components" needs a related `ui-*` element or a link.',
    ]);
  });

  test('allows TODO only on experimental components, whose drafts skip the content checks', () => {
    const draft = (dir: 'input' | 'tabs') =>
      page(REQUIRED_SECTIONS, '', dir)
        .replace("- **Do** label it.\n- **Don't** hide it.", 'TODO')
        .replace('- `ui-field`', 'TODO');
    const problems = checkDocs(
      manifest,
      pages({ 'input.mdx': draft('input'), 'tabs.mdx': draft('tabs') }),
    );
    expect(problems.map((p) => `${p.file}: ${p.message}`)).toEqual([
      'input.mdx: has TODO placeholders; only experimental components may ship an unfinished page.',
    ]);
  });

  test('reports component pages for components that do not exist', () => {
    const problems = checkDocs(
      manifest,
      pages({ 'input.mdx': page(), 'tabs.mdx': tabsPage(), 'gone.mdx': page() }),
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
        pages({
          'input.mdx': page().replace("Do and don't", 'Do and don’t'),
          'tabs.mdx': tabsPage(),
        }),
      ),
    ).toEqual([]);
  });
});
