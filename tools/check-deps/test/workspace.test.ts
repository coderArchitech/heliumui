import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';

import { checkWorkspace } from '../src/rules.ts';
import { extractImports, loadWorkspace, readWorkspaceGlobs } from '../src/workspace.ts';

describe('extractImports', () => {
  it('finds static, type-only, re-export, side-effect, dynamic and require imports', () => {
    const code = `
      import { LitElement, html } from 'lit';
      import type { PropertyValues } from 'lit';
      import {
        focusRing,
        visuallyHidden as vh,
      } from '@heliumui/core/styles';
      import * as ns from './ns.js';
      import def, { named } from "./def.js";
      export * from './reexport.js';
      export { a } from './a.js';
      import './side-effect.js';
      const lazy = await import('./lazy.js');
      const cjs = require('node:fs');
      export const notAnImport = 'string-literal';
    `;
    assert.deepEqual(extractImports(code).sort(), [
      './a.js',
      './def.js',
      './lazy.js',
      './ns.js',
      './reexport.js',
      './side-effect.js',
      '@heliumui/core/styles',
      'lit',
      'node:fs',
    ]);
  });

  it('ignores commented-out imports', () => {
    const code = `
      // import x from 'line-comment';
      /* import y from 'block-comment'; */
      /**
       * import z from 'jsdoc';
       */
      import real from 'real'; // trailing comment
    `;
    assert.deepEqual(extractImports(code), ['real']);
  });
});

describe('loadWorkspace', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-deps-'));
  after(() => rmSync(root, { recursive: true, force: true }));

  const write = (rel: string, content: string) => {
    const file = join(root, rel);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  };
  const json = (value: unknown) => JSON.stringify(value);

  write(
    'pnpm-workspace.yaml',
    'packages:\n  - packages/*\n  - "apps/*"\n  - tools/*\n\ncatalog:\n  lit: ^3.3.3\n',
  );
  write(
    'packages/core/package.json',
    json({ name: '@heliumui/core', dependencies: { lit: '^3' } }),
  );
  write('packages/core/src/index.ts', "import { LitElement } from 'lit';\nimport './local.js';\n");
  write('packages/core/src/index.test.ts', "import { it } from 'vitest';\n");
  write('packages/core/dist/index.js', "import 'should-be-skipped';\n");
  write('packages/core/node_modules/x/index.js', "import 'should-be-skipped';\n");
  write('packages/core/vite.config.ts', "import { defineConfig } from 'vite';\n");
  write('apps/docs/package.json', json({ name: 'docs', private: true }));
  write('tools/README.md', 'not a package');
  write('tools/empty/.gitkeep', '');

  it('reads the workspace globs', () => {
    assert.deepEqual(readWorkspaceGlobs(root), ['packages/*', 'apps/*', 'tools/*']);
  });

  it('loads packages, classifies source vs dev files and skips build output', () => {
    const packages = loadWorkspace(root);
    assert.deepEqual(
      packages.map((p) => [p.name, p.dir]),
      [
        ['docs', 'apps/docs'],
        ['@heliumui/core', 'packages/core'],
      ],
    );
    const core = packages.find((p) => p.name === '@heliumui/core')!;
    assert.deepEqual(core.imports.map((i) => [i.file, i.specifier, i.kind]).sort(), [
      ['packages/core/src/index.test.ts', 'vitest', 'dev'],
      ['packages/core/src/index.ts', './local.js', 'source'],
      ['packages/core/src/index.ts', 'lit', 'source'],
      ['packages/core/vite.config.ts', 'vite', 'dev'],
    ]);
    assert.deepEqual(checkWorkspace(packages), []);
  });

  it('flags a shipped core import of a third-party package end to end', () => {
    write('packages/core/src/bad.ts', "import debounce from 'lodash-es/debounce';\n");
    const violations = checkWorkspace(loadWorkspace(root));
    assert.equal(violations.length, 1);
    assert.equal(violations[0]!.rule, 'core-only-lit');
    rmSync(join(root, 'packages/core/src/bad.ts'));
  });
});
