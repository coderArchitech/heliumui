// `pnpm new:component <name>` (TDD §27, task P0-20): a plop generator for a ui-* component
// skeleton. It writes the class, styles, define.ts, browser test, story and MDX docs page, then
// runs `pnpm codegen`, which derives the exports entry (`./<name>`, `./<name>/class`) and the
// size-limit entry (from `@size`) from the manifest. Those files are generated, so the
// generator never edits them by hand. See docs/contributing/new-component.md.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const SIZE_TIERS = ['simple', 'medium', 'complex', 'grid'];
const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** `ui-date-picker`, `DatePicker` or `date picker` → `date-picker`. */
export function toKebab(input) {
  return String(input)
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase()
    .replace(/^ui-/, '');
}

/** The next minor release of `@heliumui/ui`, for `@since` (`0.0.0` → `0.1.0`, `1.4.2` → `1.5.0`). */
export function nextMinor(version) {
  const [major, minor] = String(version).split('.').map(Number);
  return `${major}.${(minor ?? 0) + 1}.0`;
}

export default function newComponent(plop) {
  const dest = () => plop.getDestBasePath();
  const componentsDir = () => join(dest(), 'packages/components');
  const since = () => {
    try {
      const pkg = JSON.parse(readFileSync(join(componentsDir(), 'package.json'), 'utf8'));
      return nextMinor(pkg.version);
    } catch {
      return '0.1.0';
    }
  };

  plop.setHelper('words', (name) => String(name).replaceAll('-', ' '));
  plop.setHelper('title', (name) =>
    String(name)
      .split('-')
      .map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w))
      .join(' '),
  );

  plop.setActionType('codegen', (answers) => {
    if (
      process.env.NEW_COMPONENT_SKIP_CODEGEN ||
      !existsSync(join(componentsDir(), 'custom-elements-manifest.config.mjs'))
    ) {
      return 'skipped; run `pnpm codegen` to add the exports and size-limit entries';
    }
    const result = spawnSync('pnpm', ['codegen'], {
      cwd: dest(),
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    if (result.status !== 0) {
      throw new Error(
        `pnpm codegen failed for ui-${answers.name}; fix the JSDoc it reports and run it again`,
      );
    }
    return 'exports entry and size-limit entry generated from the manifest';
  });

  plop.setGenerator('component', {
    description:
      'ui-* component skeleton: class, styles, define, test, story, MDX page, exports and size tier',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'Component name in kebab-case, without the ui- prefix (e.g. date-picker):',
        filter: toKebab,
        validate: (value) => {
          const name = toKebab(value);
          if (!NAME.test(name))
            return 'Use lowercase letters, digits and single hyphens, starting with a letter.';
          if (existsSync(join(componentsDir(), 'src', name)))
            return `packages/components/src/${name} already exists.`;
          return true;
        },
      },
      {
        type: 'input',
        name: 'summary',
        message: 'One sentence on what it does (class description and docs overview):',
        default: (answers) => `Displays ${String(answers.name).replaceAll('-', ' ')} content.`,
        filter: (value) => {
          const text = String(value).trim();
          return /[.!?]$/.test(text) ? text : `${text}.`;
        },
        validate: (value) =>
          String(value).trim() ? true : 'A description is required (codegen checks it).',
      },
      {
        type: 'list',
        name: 'size',
        message: 'Size tier (@size; picks the size-limit budget, TDD §25):',
        choices: [
          { name: 'simple: 1.5 kB (button, badge, switch)', value: 'simple' },
          { name: 'medium: 4 kB (select, tabs, dialog)', value: 'medium' },
          { name: 'complex: 8 kB (date picker, combobox)', value: 'complex' },
          { name: 'grid: 20 kB (data grid core only)', value: 'grid' },
        ],
        default: 'simple',
      },
    ],
    actions: () => {
      const data = { since: since() };
      const src = 'packages/components/src/{{name}}';
      const file = (path, template) => ({
        type: 'add',
        path,
        templateFile: `templates/${template}.hbs`,
        data,
        abortOnFail: true,
      });
      return [
        file(`${src}/{{name}}.ts`, 'component.ts'),
        file(`${src}/{{name}}.styles.ts`, 'component.styles.ts'),
        file(`${src}/define.ts`, 'define.ts'),
        file(`${src}/{{name}}.test.ts`, 'component.test.ts'),
        file(`${src}/{{name}}.stories.ts`, 'component.stories.ts'),
        file('apps/docs/docs/{{name}}.mdx', 'component.mdx'),
        { type: 'codegen' },
      ];
    },
  });
}
