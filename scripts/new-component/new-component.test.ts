// `pnpm new:component` (P0-20): renders the plop generator into a temporary workspace, then runs
// the real codegen pipeline on the result, so a template change that breaks the JSDoc contract,
// the exports map or the size tier fails here. Runs in the Vitest `node` project.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';

import { run, type CodegenConfig } from '../../packages/codegen/src/index.ts';
import { nextMinor, toKebab } from './plopfile.js';

vi.setConfig({ testTimeout: 60_000 });

const root = resolve(import.meta.dirname, '../..');
const plopBin = join(root, 'node_modules/plop/bin/plop.js');
const plopfile = join(root, 'scripts/new-component/plopfile.js');
let dest: string;

const plop = (...args: string[]) =>
  spawnSync(
    process.execPath,
    [plopBin, '--plopfile', plopfile, '--dest', dest, 'component', ...args],
    {
      encoding: 'utf8',
      env: { ...process.env, NEW_COMPONENT_SKIP_CODEGEN: '1', NO_COLOR: '1' },
    },
  );

const files = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => relative(dest, join(d.parentPath, d.name)).replaceAll('\\', '/'))
    .sort();

const read = (path: string) => readFileSync(join(dest, path), 'utf8');

beforeAll(() => {
  dest = mkdtempSync(join(tmpdir(), 'new-component-'));
  writeFileSync(join(dest, 'pnpm-workspace.yaml'), 'packages:\n  - packages/*\n');
  mkdirSync(join(dest, 'packages/components/src'), { recursive: true });
  writeFileSync(
    join(dest, 'packages/components/package.json'),
    `${JSON.stringify({ name: '@heliumui/ui', version: '1.4.2', type: 'module' }, null, 2)}\n`,
  );
  writeFileSync(
    join(dest, 'packages/components/tsconfig.json'),
    JSON.stringify({
      extends: join(root, 'tsconfig.base.json'),
      compilerOptions: { noEmit: true, types: [] },
      include: ['src'],
    }),
  );
});

afterAll(() => rmSync(dest, { recursive: true, force: true }));

describe('pnpm new:component', () => {
  test('writes the class, styles, define, test, story and MDX page', () => {
    const result = plop('ui-DatePicker', "Lets people pick a date's value", 'medium');
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout + result.stderr).toMatch(/codegen\S* skipped/);
    expect(files(dest)).toEqual([
      'apps/docs/docs/date-picker.mdx',
      'packages/components/package.json',
      'packages/components/src/date-picker/date-picker.stories.ts',
      'packages/components/src/date-picker/date-picker.styles.ts',
      'packages/components/src/date-picker/date-picker.test.ts',
      'packages/components/src/date-picker/date-picker.ts',
      'packages/components/src/date-picker/define.ts',
      'packages/components/tsconfig.json',
      'pnpm-workspace.yaml',
    ]);

    const cls = read('packages/components/src/date-picker/date-picker.ts');
    expect(cls).toContain(" * Lets people pick a date's value.\n");
    expect(cls).toContain('export class UiDatePicker extends UiElement {');
    expect(cls).toMatch(
      /@tag ui-date-picker\n \* @status experimental\n \* @since 1\.5\.0\n \* @size medium\n/,
    );
    expect(read('packages/components/src/date-picker/define.ts')).toContain(
      "define('ui-date-picker', UiDatePicker);",
    );
    const styles = read('packages/components/src/date-picker/date-picker.styles.ts');
    expect(styles).toContain('var(--ui-date-picker-color, var(--ui-color-text-default))');
    expect(styles).toContain('@media (forced-colors: active)');
    const story = read('packages/components/src/date-picker/date-picker.stories.ts');
    expect(story).toContain("title: 'Experimental/Date picker'");
    expect(story).toContain("getStorybookHelpers('ui-date-picker')");
    const mdx = read('apps/docs/docs/date-picker.mdx');
    for (const section of [
      'Overview',
      'Playground',
      'Variants',
      'Framework usage',
      'API',
      'Accessibility',
      'Do and don',
      'Related components',
      'Changelog',
    ]) {
      expect(mdx).toContain(`## ${section}`);
    }
  });

  test('the generated component passes codegen: manifest, exports entry and size tier', async () => {
    const { default: config } = (await import(
      join(root, 'packages/components/custom-elements-manifest.config.mjs')
    )) as { default: CodegenConfig };
    const result = await run({
      packageDir: join(dest, 'packages/components'),
      workspaceRoot: dest,
      config: { ...config, exclude: config.exclude?.filter((e) => !e.includes('data-grid')) },
      mode: 'none',
    });
    expect(result.problems).toEqual([]);

    const element = result.manifest.modules
      .flatMap((m) => m.declarations ?? [])
      .find((d) => 'tagName' in d && d.tagName === 'ui-date-picker') as Record<string, unknown>;
    expect(element).toMatchObject({ status: 'experimental', since: '1.5.0', size: 'medium' });

    const output = (path: string) => result.files.find((f) => f.path.endsWith(path))?.content ?? '';
    expect(JSON.parse(output('packages/components/package.json')).exports).toMatchObject({
      './date-picker': { default: './dist/date-picker/define.js' },
      './date-picker/class': { default: './dist/date-picker/date-picker.js' },
    });
    expect(JSON.parse(output('.size-limit.json'))).toContainEqual(
      expect.objectContaining({
        path: 'packages/components/dist/date-picker/define.js',
        limit: '4 kB',
      }),
    );
  });

  test('rejects an invalid or existing name', () => {
    expect(plop('9lives', 'x', 'simple').status).not.toBe(0);
    expect(plop('date-picker', 'Again.', 'simple').status).not.toBe(0);
  });
});

describe('helpers', () => {
  test('toKebab', () => {
    expect(toKebab('ui-date-picker')).toBe('date-picker');
    expect(toKebab('DatePicker')).toBe('date-picker');
    expect(toKebab(' color swatch ')).toBe('color-swatch');
  });

  test('nextMinor', () => {
    expect(nextMinor('0.0.0')).toBe('0.1.0');
    expect(nextMinor('1.4.2')).toBe('1.5.0');
  });
});
