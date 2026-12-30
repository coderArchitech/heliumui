// Codegen pipeline (TDD §14): analyzer + heliumui-tags plugin + completeness check + generators,
// run on the fixtures in test/fixtures. Runs in the Vitest `node` project.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';

import {
  checkCompleteness,
  componentsOf,
  heliumuiTagsPlugin,
  inheritThroughLocalClasses,
  packageJsonFields,
  run,
  siblingImports,
  lazyImports,
  sizeAllModule,
  sizeLimitEntries,
  splitRuntime,
  stableTypeText,
  typeParserPlugin,
} from '../src/index.ts';
import type {
  CodegenConfig,
  ElementDoc,
  GeneratedFile,
  Manifest,
  RunResult,
} from '../src/index.ts';

// Each run builds a TypeScript program; give slow CI machines room.
vi.setConfig({ testTimeout: 30_000 });

const fixture = (name: string) => resolve(import.meta.dirname, 'fixtures', name);

/** Same as the fixtures' (and packages/components') custom-elements-manifest.config.mjs. */
const config = (): CodegenConfig => ({
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts', 'src/**/*.stories.ts', 'src/**/*.styles.ts'],
  litelement: true,
  plugins: [typeParserPlugin(), heliumuiTagsPlugin()],
  codegen: {
    sizeLimit: {
      extra: [
        { name: 'tokens: light theme', path: 'packages/tokens/dist/light.css', limit: '6 kB' },
      ],
    },
  },
});

/** Runs without writing anything; generated paths are reported relative to the package. */
async function generate(name: string): Promise<RunResult & { file: (p: string) => string }> {
  const packageDir = fixture(name);
  const result = await run({
    packageDir,
    workspaceRoot: packageDir,
    config: config(),
    mode: 'none',
  });
  const byPath = new Map(result.files.map((f: GeneratedFile) => [f.path, f.content]));
  return {
    ...result,
    file: (p: string) => {
      const content = byPath.get(resolve(packageDir, p));
      if (content === undefined) throw new Error(`not generated: ${p}`);
      return content;
    },
  };
}

const element = (manifest: Manifest, tag: string) =>
  manifest.modules
    .flatMap((m) => m.declarations ?? [])
    .find((d) => (d as ElementDoc).tagName === tag) as ElementDoc;

describe('analyzer and heliumui-tags plugin', () => {
  test('documents both fixture elements with module paths relative to the package', async () => {
    const { manifest, problems } = await generate('basic');
    expect(problems).toEqual([]);
    expect(manifest.modules.map((m) => m.path)).toEqual([
      'src/fixture-badge/define.ts',
      'src/fixture-badge/fixture-badge.ts',
      'src/fixture-input/define.ts',
      'src/fixture-input/fixture-input.ts',
      'src/index.ts',
    ]);
    expect(
      componentsOf(manifest).map((c) => [c.tag, c.dir, c.classModule, c.defineModule]),
    ).toEqual([
      [
        'ui-fixture-badge',
        'fixture-badge',
        'src/fixture-badge/fixture-badge.ts',
        'src/fixture-badge/define.ts',
      ],
      [
        'ui-fixture-input',
        'fixture-input',
        'src/fixture-input/fixture-input.ts',
        'src/fixture-input/define.ts',
      ],
    ]);
  });

  test('reads @status, @since, @size, @ssr, @model, @reserve and the exported keyboard map', async () => {
    const { manifest } = await generate('basic');
    const input = element(manifest, 'ui-fixture-input');
    expect(input).toMatchObject({
      status: 'beta',
      since: '1.0.0',
      size: 'medium',
      ssr: 'shell',
      model: { property: 'value', event: 'input' },
      reserve: 'display: block; min-block-size: var(--ui-control-height-md)',
      keyboardMap: {
        name: 'fixtureInputKeyboard',
        module: 'src/fixture-input/fixture-input.ts',
        entries: [
          { keys: ['Escape'], action: 'Clear the value' },
          { keys: ['Enter', ' '], action: 'Commit the value' },
        ],
      },
    });
    expect(element(manifest, 'ui-fixture-badge')).toMatchObject({
      status: 'stable',
      since: '1.1.0',
      size: 'simple',
      ssr: 'full',
    });
  });

  test('expands type aliases (type-parser) and keeps private members out of the public API', async () => {
    const { manifest } = await generate('basic');
    const input = element(manifest, 'ui-fixture-input');
    const size = input.attributes?.find((a) => a.name === 'size') as {
      parsedType?: { text: string };
    };
    expect(size.parsedType?.text).toBe("'sm' | 'md' | 'lg'");
    expect(input.members?.find((m) => m.name === '#secret')).toMatchObject({ privacy: 'private' });
  });

  test('registers define() calls from @heliumui/core/define as custom-element-definition exports', async () => {
    const { manifest } = await generate('basic');
    const define = manifest.modules.find((m) => m.path === 'src/fixture-input/define.ts');
    expect(define?.exports).toContainEqual({
      kind: 'custom-element-definition',
      name: 'ui-fixture-input',
      declaration: { name: 'UiFixtureInput', module: 'src/fixture-input/fixture-input.ts' },
    });
  });
});

describe('JSDoc completeness check', () => {
  test('fails an element that breaks every rule, and generates nothing', async () => {
    const { problems, files } = await generate('incomplete');
    expect(files).toEqual([]);
    expect(problems.map((p) => p.message)).toEqual([
      'class has no JSDoc description.',
      `@tag "ui-broken" does not match define('ui-broken-other', UiBroken).`,
      '@status "alpha" must be one of experimental, beta, stable.',
      '@since "next" is not a version.',
      '@size "huge" must be one of simple, medium, complex, grid.',
      '@ssr "sometimes" must be one of full, shell, client.',
      'public field "undocumented" has no JSDoc description.',
      'public method "focusFirst" has no JSDoc description.',
      'attribute "undocumented" has no description.',
      'event "opened" must be "input", "change" or start with "ui-".',
      'slot "footer" has no description.',
      'CSS part "control" has no description.',
      'CSS property "--broken-gap" must start with "--ui-".',
      'CSS state "open" has no description.',
      'form controls (FormAssociated) need @model <property> <event>.',
      'keyboard map "brokenKeyboard" has an entry without literal keys and action.',
      '@reserve must use logical properties (TDD §9).',
    ]);
    expect(new Set(problems.map((p) => p.module))).toEqual(new Set(['src/broken/broken.ts']));
  });

  test.each([
    ['description', (el: ElementDoc) => delete el.description, 'class has no JSDoc description.'],
    ['@tag', (el: ElementDoc) => delete el.tagName, 'missing @tag.'],
    [
      '@status',
      (el: ElementDoc) => delete el.status,
      'missing @status (experimental | beta | stable).',
    ],
    ['@since', (el: ElementDoc) => delete el.since, 'missing @since <version>.'],
    [
      '@size',
      (el: ElementDoc) => delete el.size,
      'missing @size (simple | medium | complex | grid).',
    ],
    ['@ssr', (el: ElementDoc) => delete el.ssr, 'missing @ssr (full | shell | client).'],
    [
      '@model',
      (el: ElementDoc) => delete el.model,
      'form controls (FormAssociated) need @model <property> <event>.',
    ],
    [
      '@model property',
      (el: ElementDoc) => (el.model = { property: 'nope', event: 'input' }),
      '@model property "nope" is not a field of UiFixtureInput.',
    ],
    [
      '@model event',
      (el: ElementDoc) => (el.model = { property: 'value', event: 'ui-nope' }),
      '@model event "ui-nope" is not documented with @event/@fires.',
    ],
    [
      'an event description',
      (el: ElementDoc) => delete el.events![0]!.description,
      'event "input" has no description.',
    ],
    [
      'a slot description',
      (el: ElementDoc) => delete el.slots![0]!.description,
      'slot "label" has no description.',
    ],
    [
      'a part description',
      (el: ElementDoc) => delete el.cssParts![0]!.description,
      'CSS part "control" has no description.',
    ],
    [
      'a CSS property description',
      (el: ElementDoc) => delete el.cssProperties![0]!.description,
      'CSS property "--ui-fixture-input-radius" has no description.',
    ],
    [
      'a CSS state description',
      (el: ElementDoc) => delete el.cssStates![0]!.description,
      'CSS state "user-invalid" has no description.',
    ],
    [
      'a property description',
      (el: ElementDoc) => delete el.members!.find((m) => m.name === 'label')!.description,
      'public field "label" has no JSDoc description.',
    ],
  ])('reports a missing %s', async (_what, mutate, message) => {
    const { manifest } = await generate('basic');
    mutate(element(manifest, 'ui-fixture-input'));
    expect(checkCompleteness(manifest).map((p) => p.message)).toEqual([message]);
  });
});

describe('generators', () => {
  test('package.json: exports map per TDD §5, plus customElements and web-types', async () => {
    const { file } = await generate('basic');
    const pkg = JSON.parse(file('package.json')) as Record<string, unknown>;
    expect(pkg.name).toBe('fixture-ui');
    expect(Object.keys(pkg.exports as object)).toEqual([
      '.',
      './fixture-badge',
      './fixture-badge/class',
      './fixture-input',
      './fixture-input/class',
      './styles/global.css',
      './styles/layout.css',
      './translations/*.js',
      './custom-elements.json',
      './jsx',
      './svelte',
      './vscode.html-data.json',
      './vscode.css-data.json',
      './web-types.json',
      './package.json',
    ]);
    expect((pkg.exports as Record<string, unknown>)['./fixture-input']).toEqual({
      types: './dist/fixture-input/define.d.ts',
      default: './dist/fixture-input/define.js',
    });
    expect((pkg.exports as Record<string, unknown>)['./fixture-input/class']).toEqual({
      types: './dist/fixture-input/fixture-input.d.ts',
      default: './dist/fixture-input/fixture-input.js',
    });
    expect(pkg.sideEffects).toEqual(['./dist/*/define.js', '**/*.css']);
    expect(pkg.customElements).toBe('custom-elements.json');
    expect(pkg['web-types']).toBe('./web-types.json');
  });

  test('styles/global.css hides undefined elements and applies @reserve', async () => {
    const { file, files } = await generate('basic');
    expect(files.find((f) => f.path.endsWith('global.css'))?.committed).toBe(false);
    const css = file('dist/styles/global.css');
    expect(css).toContain('Do not edit');
    expect(css).toContain(
      ':where(ui-fixture-badge, ui-fixture-input):not(:defined) {\n    visibility: hidden;',
    );
    expect(css).toContain(
      'ui-fixture-input:not(:defined) {\n    display: block;\n    min-block-size: var(--ui-control-height-md);\n  }',
    );
    expect(css).not.toContain('ui-fixture-badge:not(:defined)');
  });

  test('.size-limit.json: runtime, one entry per component with its @size tier, all, extras', async () => {
    const { file } = await generate('basic');
    const entries = JSON.parse(file('.size-limit.json')) as {
      name: string;
      path: string;
      limit: string;
      ignore?: string[];
    }[];
    expect(entries.map((e) => [e.name, e.path, e.limit])).toEqual([
      ['runtime (lit + base core used by components)', 'generated/size/runtime.js', '7 kB'],
      ['shared runtime (lit + all core used by components)', 'generated/size/shared.js', '13 kB'],
      ['ui-fixture-badge (incremental, simple)', 'dist/fixture-badge/define.js', '1.5 kB'],
      ['ui-fixture-input (incremental, medium)', 'dist/fixture-input/define.js', '4 kB'],
      ['all P0 components together', 'generated/size/all.js', '45 kB'],
      ['tokens: light theme', 'packages/tokens/dist/light.css', '6 kB'],
    ]);
    expect(entries[2]!.ignore).toEqual(expect.arrayContaining(['lit', '@heliumui/core']));
    // Exactly the runtime bindings the sources import; type-only imports (KeyboardMap) are left out.
    const runtime = file('generated/size/runtime.js').replace(/\s+/g, ' ');
    expect(runtime).toContain(
      "export { FormAssociated as m0_FormAssociated, UiElement as m0_UiElement } from '@heliumui/core';",
    );
    expect(runtime).toContain("export { define as m1_define } from '@heliumui/core/define';");
    expect(runtime).toContain("export { css as m2_css, html as m2_html } from 'lit';");
    expect(runtime).toContain("export { property as m3_property } from 'lit/decorators.js';");
    expect(runtime).not.toContain('KeyboardMap');
    // No controllers imported: the shared runtime is the base runtime.
    expect(file('generated/size/shared.js').replace(/\s+/g, ' ')).toContain(
      "export { define as m1_define } from '@heliumui/core/define';",
    );
    expect(file('generated/size/all.js')).toContain(
      ['import', "'../../dist/fixture-input/define.js';"].join(' '),
    );
  });

  test('runtime split (ADR-013): base runtime, one entry per shared controller, root imports checked', () => {
    const imports = new Map([
      ['lit', new Set(['html'])],
      ['@heliumui/core', new Set(['UiElement'])],
      ['@heliumui/core/form-associated', new Set(['FormAssociated'])],
      ['@heliumui/core/overlay', new Set(['OverlayController'])],
    ]);
    const split = splitRuntime(imports);
    expect([...split.base.keys()]).toEqual([
      'lit',
      '@heliumui/core',
      '@heliumui/core/form-associated',
    ]);
    expect([...split.controllers.keys()]).toEqual(['@heliumui/core/overlay']);
    const entries = sizeLimitEntries([], 'packages/components', { controller: '1.5 kB' }, split);
    expect(entries.map((e) => [e.name, e.path, e.limit])).toEqual([
      [
        'runtime (lit + base core used by components)',
        'packages/components/generated/size/runtime.js',
        '7 kB',
      ],
      [
        '@heliumui/core/overlay (shared controller, incremental)',
        'packages/components/generated/size/core-overlay.js',
        '1.5 kB',
      ],
      [
        'shared runtime (lit + all core used by components)',
        'packages/components/generated/size/shared.js',
        '13 kB',
      ],
      ['all P0 components together', 'packages/components/generated/size/all.js', '45 kB'],
    ]);
    expect(entries[1]!.ignore).toEqual(['lit', 'lit-html', 'lit-element', '@lit/reactive-element']);
    expect(() =>
      splitRuntime(new Map([['@heliumui/core', new Set(['UiElement', 'OverlayController'])]])),
    ).toThrow(/import OverlayController from its own module/);
  });

  test("a component's entry ignores modules it imports from another component directory", () => {
    const dir = mkdtempSync(join(tmpdir(), 'codegen-siblings-'));
    try {
      const write = (file: string, text: string) => {
        mkdirSync(join(dir, file, '..'), { recursive: true });
        writeFileSync(join(dir, file), text);
      };
      write('src/icon/icon.ts', "import { iconNode } from './registry.js';\n");
      write(
        'src/icon-button/icon-button.ts',
        "import { iconNode } from '../icon/registry.js';\n" +
          "import type { UiIcon } from '../icon/icon.js';\n" +
          "import styles from './icon-button.styles.js';\n",
      );
      write('src/icon-button/cdn.ts', "import '../icon/cdn.js';\n");
      const files = [
        'src/icon/icon.ts',
        'src/icon-button/icon-button.ts',
        'src/icon-button/cdn.ts',
      ];
      const siblings = siblingImports(dir, files);
      expect([...siblings]).toEqual([['icon-button', new Set(['../icon/registry.js'])]]);
      const component = (dirName: string) =>
        ({ tag: `ui-${dirName}`, dir: dirName, declaration: { size: 'simple' } }) as never;
      const entries = sizeLimitEntries(
        [component('icon'), component('icon-button')],
        'pkg',
        {},
        undefined,
        siblings,
      );
      const ignoreOf = (path: string) => entries.find((e) => e.path === path)!.ignore;
      expect(ignoreOf('pkg/dist/icon-button/define.js')).toContain('../icon/registry.js');
      expect(ignoreOf('pkg/dist/icon/define.js')).not.toContain('../icon/registry.js');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('modules loaded on demand get their own entry and leave the component and all entries', () => {
    const dir = mkdtempSync(join(tmpdir(), 'codegen-lazy-'));
    try {
      mkdirSync(join(dir, 'src/grid'), { recursive: true });
      writeFileSync(
        join(dir, 'src/grid/grid.ts'),
        "const f = () => import('./filtering.js');\nimport('./resize.js');\nimport('./model/csv.js');\nimport('lit');\n",
      );
      const lazy = lazyImports(dir, ['src/grid/grid.ts']);
      expect([...lazy]).toEqual([
        ['grid', new Set(['./filtering.js', './resize.js', './model/csv.js'])],
      ]);
      const entries = sizeLimitEntries(
        [{ tag: 'ui-grid', dir: 'grid', declaration: { size: 'grid' } } as never],
        'pkg',
        { lazy: '2 kB' },
        undefined,
        new Map(),
        lazy,
      );
      const byPath = (path: string) => entries.find((e) => e.path === path)!;
      expect(byPath('pkg/dist/grid/define.js').ignore).toEqual(
        expect.arrayContaining(['./filtering.js', './resize.js']),
      );
      expect(byPath('pkg/dist/grid/filtering.js')).toMatchObject({
        name: 'ui-grid filtering (loaded on demand)',
        limit: '2 kB',
      });
      expect(byPath('pkg/dist/grid/model/csv.js').name).toBe(
        'ui-grid model/csv (loaded on demand)',
      );
      expect(byPath('pkg/generated/size/all.js').ignore).toEqual([
        './filtering.js',
        './model/csv.js',
        './resize.js',
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('JSX types reference each class from dist and type the events', async () => {
    const { file } = await generate('basic');
    const jsx = file('generated/jsx.d.ts');
    expect(jsx.startsWith('// Generated by codegen')).toBe(true);
    expect(jsx).toContain("from '../dist/fixture-input/fixture-input.js'");
    expect(jsx).toMatch(/'ui-fixture-input': Partial</);
    expect(jsx).toContain(
      "'onui-clear'?: ((e: CustomEvent<{ value: string }>) => void) | undefined;",
    );
  });

  test('Svelte types augment SvelteHTMLElements', async () => {
    const { file } = await generate('basic');
    const svelte = file('generated/svelte.d.ts');
    expect(svelte).toContain("declare module 'svelte/elements'");
    expect(svelte).toContain("'ui-fixture-badge': HTMLAttributes<UiFixtureBadge> & {");
    expect(svelte).toContain("tone?: UiFixtureBadge['tone'] | null;");
    expect(svelte).toContain("'onui-clear'?: (");
  });

  test('VS Code custom data lists tags, attribute values, CSS properties and parts', async () => {
    const { file } = await generate('basic');
    const html = JSON.parse(file('vscode.html-data.json')) as {
      tags: { name: string; attributes: { name: string; values: { name: string }[] }[] }[];
    };
    expect(html.tags.map((t) => t.name)).toEqual(['ui-fixture-badge', 'ui-fixture-input']);
    const size = html.tags[1]!.attributes.find((a) => a.name === 'size')!;
    expect(size.values.map((v) => v.name)).toEqual(['sm', 'md', 'lg']);
    const css = JSON.parse(file('vscode.css-data.json')) as {
      properties: { name: string }[];
      pseudoElements: { name: string }[];
    };
    expect(css.properties.map((p) => p.name)).toEqual(['--ui-fixture-input-radius']);
    expect(css.pseudoElements.map((p) => p.name)).toEqual(['::part(control)']);
  });

  test('JetBrains web-types use the package name, version and entry point', async () => {
    const { file } = await generate('basic');
    const wt = JSON.parse(file('web-types.json')) as {
      name: string;
      version: string;
      contributions: {
        html: { elements: { name: string; source: { module: string; symbol: string } }[] };
      };
    };
    expect(wt.name).toBe('fixture-ui');
    expect(wt.version).toBe('1.2.3');
    expect(wt.contributions.html.elements.map((e) => [e.name, e.source])).toEqual([
      ['ui-fixture-badge', { symbol: 'UiFixtureBadge', module: 'fixture-ui/fixture-badge' }],
      ['ui-fixture-input', { symbol: 'UiFixtureInput', module: 'fixture-ui/fixture-input' }],
    ]);
  });

  test('is reproducible: two runs give byte-identical files', async () => {
    const a = await generate('basic');
    const b = await generate('basic');
    expect(b.files).toEqual(a.files);
  });
});

describe('with zero components', () => {
  test('succeeds and produces valid, empty outputs', async () => {
    const { problems, file, files } = await generate('empty');
    expect(problems).toEqual([]);
    for (const f of files.filter((x) => x.path.endsWith('.json')))
      expect(() => JSON.parse(f.content)).not.toThrow();
    const pkg = JSON.parse(file('package.json')) as { exports: Record<string, unknown> };
    expect(Object.keys(pkg.exports)).not.toContain('./fixture-badge');
    expect(Object.keys(pkg.exports)).toContain('./styles/global.css');
    expect(file('dist/styles/global.css')).toContain('@layer ui.base;');
    expect(file('generated/jsx.d.ts')).toContain('export type CustomElements = {};');
    expect(file('generated/svelte.d.ts')).toContain('export {};');
    expect(JSON.parse(file('vscode.html-data.json'))).toMatchObject({ tags: [] });
    expect(JSON.parse(file('web-types.json'))).toMatchObject({
      contributions: { html: { elements: [] } },
    });
    const sizes = JSON.parse(file('.size-limit.json')) as { name: string }[];
    expect(sizes.map((s) => s.name)).toEqual([
      'runtime (lit + base core used by components)',
      'shared runtime (lit + all core used by components)',
      'all P0 components together',
      'tokens: light theme',
    ]);
  });
});

describe('write and --check (staleness)', () => {
  let dir = '';
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = '';
  });

  /** A copy of the basic fixture outside the repo, as its own workspace root. */
  function copyFixture(): string {
    dir = mkdtempSync(join(tmpdir(), 'heliumui-codegen-'));
    cpSync(fixture('basic'), dir, { recursive: true });
    writeFileSync(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          experimentalDecorators: true,
          useDefineForClassFields: false,
          noEmit: true,
          types: [],
        },
        include: ['src'],
      }),
    );
    writeFileSync(join(dir, 'pnpm-workspace.yaml'), 'packages: []\n');
    return dir;
  }

  test('writes every file, then --check finds nothing stale', async () => {
    const packageDir = copyFixture();
    const written = await run({ packageDir, config: config(), mode: 'write' });
    expect(written.workspaceRoot).toBe(packageDir);
    expect(readFileSync(join(packageDir, 'custom-elements.json'), 'utf8')).toBe(
      written.files.find((f) => f.path.endsWith('custom-elements.json'))!.content,
    );
    const checked = await run({ packageDir, config: config(), mode: 'check' });
    expect(checked.stale).toEqual([]);
  });

  test('--check reports edited, missing and outdated files', async () => {
    const packageDir = copyFixture();
    await run({ packageDir, config: config(), mode: 'write' });
    writeFileSync(join(packageDir, 'generated/jsx.d.ts'), '// edited by hand\n');
    rmSync(join(packageDir, 'web-types.json'));
    // A source change the committed files do not reflect yet.
    const source = join(packageDir, 'src/fixture-badge/fixture-badge.ts');
    writeFileSync(
      source,
      readFileSync(source, 'utf8').replace('Colour role.', 'Colour role of the badge.'),
    );
    const checked = await run({ packageDir, config: config(), mode: 'check' });
    expect(checked.stale.sort()).toEqual(
      [
        'custom-elements.json',
        'generated/jsx.d.ts',
        'generated/svelte.d.ts',
        'vscode.html-data.json',
        'web-types.json',
      ].sort(),
    );
  });

  test('build output (dist/styles/global.css) is written but not checked', async () => {
    const packageDir = copyFixture();
    await run({ packageDir, config: config(), mode: 'write' });
    rmSync(join(packageDir, 'dist'), { recursive: true });
    expect((await run({ packageDir, config: config(), mode: 'check' })).stale).toEqual([]);
  });
});

describe('package.json exports for a directory with several elements', () => {
  test('`/class` points at the module named after the directory', () => {
    const info = (tag: string, className: string, module: string) => ({
      tag,
      className,
      dir: 'radio-group',
      classModule: module,
      defineModule: 'src/radio-group/define.ts',
      declaration: {} as ElementDoc,
    });
    const fields = packageJsonFields([
      info('ui-radio', 'UiRadio', 'src/radio-group/radio.ts'),
      info('ui-radio-group', 'UiRadioGroup', 'src/radio-group/radio-group.ts'),
    ]);
    expect((fields.exports as Record<string, unknown>)['./radio-group/class']).toEqual({
      types: './dist/radio-group/radio-group.d.ts',
      default: './dist/radio-group/radio-group.js',
    });
  });
});

describe('stableTypeText', () => {
  test('replaces symbol ids in type text with the well-known symbol name', () => {
    const text = (n: number) =>
      `{ close: {  }, __@toPrimitive@303: {  }, __@dispose@${n}: {  } } | undefined`;
    const manifest = (n: number) =>
      ({
        schemaVersion: '1.0.0',
        modules: [
          {
            kind: 'javascript-module',
            path: 'src/a.ts',
            declarations: [
              {
                kind: 'class',
                name: 'A',
                members: [
                  { kind: 'field', name: 't', type: { text: 'T', parsedType: { text: text(n) } } },
                ],
              },
            ],
          },
        ],
      }) as unknown as Manifest;
    const out = JSON.stringify(stableTypeText(manifest(1326)));
    expect(out).toContain('[Symbol.toPrimitive]: {  }, [Symbol.dispose]: {  }');
    expect(out).not.toMatch(/__@\w+@\d+/);
    // The same type with a different symbol id gives the same manifest.
    expect(out).toBe(JSON.stringify(stableTypeText(manifest(1331))));
  });
});

describe('inheritThroughLocalClasses', () => {
  test('copies what a local superclass inherited from its mixins, keeping inheritedFrom', () => {
    const manifest = {
      schemaVersion: '2.1.0',
      modules: [
        {
          kind: 'javascript-module',
          path: 'src/base.ts',
          declarations: [
            {
              kind: 'class',
              name: 'Base',
              members: [
                { kind: 'field', name: 'label' },
                { kind: 'field', name: 'value', inheritedFrom: { name: 'Mixin', package: 'x' } },
              ],
              attributes: [{ name: 'value', inheritedFrom: { name: 'Mixin', package: 'x' } }],
            },
          ],
        },
        {
          kind: 'javascript-module',
          path: 'src/leaf.ts',
          declarations: [
            {
              kind: 'class',
              name: 'Leaf',
              superclass: { name: 'Base', module: 'src/base.ts' },
              members: [
                {
                  kind: 'field',
                  name: 'label',
                  inheritedFrom: { name: 'Base', module: 'src/base.ts' },
                },
              ],
            },
          ],
        },
      ],
    } as unknown as Manifest;
    const leaf = inheritThroughLocalClasses(manifest).modules[1]!.declarations![0] as unknown as {
      members: { name: string; inheritedFrom?: { name: string } }[];
      attributes: { name: string; inheritedFrom?: { name: string } }[];
    };
    expect(leaf.members.map((m) => [m.name, m.inheritedFrom?.name])).toEqual([
      ['label', 'Base'],
      ['value', 'Mixin'],
    ]);
    expect(leaf.attributes.map((a) => [a.name, a.inheritedFrom?.name])).toEqual([
      ['value', 'Mixin'],
    ]);
  });
});

describe('sizeAllModule', () => {
  test('imports only directories with a P0 element (no @priority, or P0)', () => {
    const c = (dir: string, priority?: string) =>
      ({ tag: `ui-${dir}`, dir, declaration: { priority } }) as unknown as Parameters<
        typeof sizeAllModule
      >[0][number];
    const out = sizeAllModule([
      c('badge'),
      c('calendar', 'P1'),
      c('select', 'P0'),
      c('grid', 'P2'),
    ]);
    expect(out).toContain("'../../dist/badge/define.js'");
    expect(out).toContain("'../../dist/select/define.js'");
    expect(out).not.toContain('calendar');
    expect(out).not.toContain('grid');
  });
});
