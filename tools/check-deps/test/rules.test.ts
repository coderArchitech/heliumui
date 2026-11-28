import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { checkWorkspace, findCycles, packageRoot } from '../src/rules.ts';
import type { ImportRef, WorkspacePackage } from '../src/rules.ts';

function pkg(
  name: string,
  dir: string,
  fields: Partial<Omit<WorkspacePackage, 'name' | 'dir' | 'imports'>> & {
    imports?: Array<Partial<ImportRef> & { specifier: string }>;
  } = {},
): WorkspacePackage {
  return {
    name,
    dir,
    dependencies: fields.dependencies ?? {},
    devDependencies: fields.devDependencies ?? {},
    peerDependencies: fields.peerDependencies ?? {},
    optionalDependencies: fields.optionalDependencies ?? {},
    imports: (fields.imports ?? []).map((i) => ({
      file: i.file ?? `${dir}/src/index.ts`,
      kind: i.kind ?? 'source',
      specifier: i.specifier,
    })),
  };
}

const ws = (...packages: WorkspacePackage[]) => checkWorkspace(packages);
const rules = (...packages: WorkspacePackage[]) => ws(...packages).map((v) => v.rule);

const core = (extra: Parameters<typeof pkg>[2] = {}) =>
  pkg('@heliumui/core', 'packages/core', {
    dependencies: { lit: 'catalog:' },
    imports: [{ specifier: 'lit' }, { specifier: 'lit/decorators.js' }],
    ...extra,
  });

const ui = (extra: Parameters<typeof pkg>[2] = {}) =>
  pkg('@heliumui/ui', 'packages/ui', {
    dependencies: { lit: 'catalog:', '@heliumui/core': 'workspace:*' },
    peerDependencies: { '@heliumui/tokens': 'workspace:*', '@heliumui/icons': 'workspace:*' },
    imports: [{ specifier: 'lit' }, { specifier: '@heliumui/core/styles' }],
    ...extra,
  });

describe('packageRoot', () => {
  it('handles scoped, unscoped and deep specifiers', () => {
    assert.equal(packageRoot('lit'), 'lit');
    assert.equal(packageRoot('lit/directives/class-map.js'), 'lit');
    assert.equal(packageRoot('@heliumui/core'), '@heliumui/core');
    assert.equal(packageRoot('@heliumui/core/styles'), '@heliumui/core');
  });
});

describe('checkWorkspace', () => {
  it('passes for an empty workspace', () => {
    assert.deepEqual(ws(), []);
  });

  it('passes for a valid core, ui and adapter set', () => {
    const react = pkg('@heliumui/react', 'packages/react', {
      dependencies: { '@heliumui/ui': 'workspace:*' },
      peerDependencies: { react: '^19.0.0' },
      devDependencies: { react: '^19.0.0' },
    });
    const tokens = pkg('@heliumui/tokens', 'packages/tokens');
    const icons = pkg('@heliumui/icons', 'packages/icons');
    assert.deepEqual(ws(core(), ui(), react, tokens, icons), []);
  });

  describe('core depends only on lit', () => {
    it('rejects another runtime dependency', () => {
      assert.deepEqual(rules(core({ dependencies: { lit: '^3', 'lodash-es': '^4' } })), [
        'core-only-lit',
      ]);
    });

    it('rejects peer dependencies', () => {
      assert.deepEqual(rules(core({ peerDependencies: { '@heliumui/tokens': '*' } })), [
        'core-only-lit',
      ]);
    });

    it('rejects a shipped import of anything but lit, including node built-ins', () => {
      const v = ws(core({ imports: [{ specifier: 'lit' }, { specifier: 'node:fs' }] }));
      assert.equal(v.length, 1);
      assert.match(v[0]!.message, /node:fs/);
    });

    it('allows the package’s own #subpath imports', () => {
      const p = core({ imports: [{ specifier: 'lit' }, { specifier: '#env' }] });
      assert.deepEqual(ws(p), []);
    });

    it('allows dev-only imports in tests and configs', () => {
      const c = core({
        devDependencies: { vitest: 'catalog:' },
        imports: [
          { specifier: 'lit' },
          { specifier: 'vitest', file: 'packages/core/src/a.test.ts', kind: 'dev' },
          { specifier: 'vite', file: 'packages/core/vite.config.ts', kind: 'dev' },
        ],
      });
      assert.deepEqual(ws(c), []);
    });
  });

  describe('ui depends on lit and core; tokens and icons are peers', () => {
    it('rejects tokens as a regular dependency', () => {
      const u = ui({
        dependencies: { lit: '^3', '@heliumui/core': 'workspace:*', '@heliumui/tokens': '*' },
      });
      assert.deepEqual(rules(core(), u), ['ui-dependencies']);
    });

    it('requires lit and core', () => {
      const u = ui({ dependencies: { lit: '^3' } });
      const v = ws(core(), u);
      assert.equal(v.length, 1);
      assert.match(v[0]!.message, /@heliumui\/core/);
    });

    it('rejects a shipped import of a third-party package', () => {
      const u = ui({ imports: [{ specifier: '@floating-ui/dom' }] });
      assert.deepEqual(rules(core(), u), ['ui-dependencies']);
    });
  });

  describe('adapters', () => {
    it('require @heliumui/ui and the framework as a peer', () => {
      const vue = pkg('@heliumui/vue', 'packages/vue', { dependencies: { vue: '^3.5.0' } });
      const messages = ws(vue).map((v) => v.message);
      assert.equal(messages.length, 3);
      assert.ok(messages.some((m) => m.includes('"@heliumui/ui" in dependencies')));
      assert.ok(messages.some((m) => m.includes('"vue" must be a peer')));
      assert.ok(messages.some((m) => m.includes('"vue" in peerDependencies')));
    });

    it('checks @angular/core for the Angular adapter', () => {
      const ng = pkg('@heliumui/angular', 'packages/angular', {
        dependencies: { '@heliumui/ui': 'workspace:*' },
        peerDependencies: { '@angular/core': '^21.0.0' },
      });
      assert.deepEqual(ws(ng), []);
    });
  });

  describe('apps and tools', () => {
    const docs = pkg('docs', 'apps/docs');
    const tool = pkg('check-deps', 'tools/check-deps');

    it('rejects a package depending on an app', () => {
      const p = core({ devDependencies: { docs: 'workspace:*' } });
      assert.deepEqual(rules(p, docs), ['no-apps-or-tools']);
    });

    it('rejects an app depending on another app', () => {
      const pg = pkg('playground-react', 'apps/playground-react', {
        devDependencies: { docs: 'workspace:*' },
      });
      assert.deepEqual(rules(pg, docs), ['no-apps-or-tools']);
    });

    it('rejects a package or app depending on a tool', () => {
      const p = core({ devDependencies: { 'check-deps': 'workspace:*' } });
      const app = pkg('docs', 'apps/docs', { devDependencies: { 'check-deps': 'workspace:*' } });
      assert.deepEqual(rules(p, tool), ['no-apps-or-tools']);
      assert.deepEqual(rules(app, tool), ['no-apps-or-tools']);
    });

    it('allows a tool to depend on another tool', () => {
      const other = pkg('release', 'tools/release', {
        devDependencies: { 'check-deps': 'workspace:*' },
      });
      assert.deepEqual(ws(other, tool), []);
    });

    describe('test helpers (DEV_TOOLS)', () => {
      const helpers = pkg('test-utils', 'tools/test');
      const testImport = {
        specifier: 'test-utils/fixture',
        kind: 'dev' as const,
        file: 'packages/core/src/a.test.ts',
      };

      it('allows a package to use them as a devDependency from dev files', () => {
        const p = core({
          devDependencies: { 'test-utils': 'workspace:*' },
          imports: [{ specifier: 'lit' }, testImport],
        });
        assert.deepEqual(ws(p, helpers), []);
      });

      it('rejects them in dependencies', () => {
        const p = core({ dependencies: { lit: 'catalog:', 'test-utils': 'workspace:*' } });
        assert.deepEqual(rules(p, helpers), ['core-only-lit', 'no-apps-or-tools']);
      });

      it('rejects importing them from shipped code', () => {
        const u = ui({ imports: [{ specifier: 'lit' }, { specifier: 'test-utils/fixture' }] });
        assert.deepEqual(rules(core(), u, helpers), ['ui-dependencies', 'no-apps-or-tools']);
      });

      it('rejects relative imports of them', () => {
        const p = core({
          imports: [
            { specifier: 'lit' },
            { ...testImport, specifier: '../../../tools/test/fixture.ts' },
          ],
        });
        assert.deepEqual(rules(p, helpers), ['no-apps-or-tools']);
      });
    });

    it('rejects relative imports into apps/ or tools/', () => {
      const p = core({
        imports: [
          { specifier: 'lit' },
          {
            specifier: '../../../tools/check-deps/src/rules.ts',
            kind: 'dev',
            file: 'packages/core/test/x.test.ts',
          },
        ],
      });
      assert.deepEqual(rules(p), ['no-apps-or-tools']);
    });

    it('rejects bare imports of an app package even from dev files', () => {
      const p = core({
        imports: [
          { specifier: 'lit' },
          { specifier: 'docs/utils', kind: 'dev', file: 'packages/core/test/x.test.ts' },
        ],
      });
      assert.deepEqual(rules(p, docs), ['no-apps-or-tools']);
    });

    it('rejects relative imports into another package', () => {
      const u = ui({ imports: [{ specifier: 'lit' }, { specifier: '../../core/src/index.ts' }] });
      assert.deepEqual(rules(core(), u), ['no-relative-cross-package']);
    });

    it('allows relative imports inside the package', () => {
      const c = core({
        imports: [{ specifier: 'lit' }, { specifier: './a.js' }, { specifier: '../src/b.js' }],
      });
      assert.deepEqual(ws(c), []);
    });
  });

  describe('cycles', () => {
    it('reports a two-package cycle once', () => {
      const a = pkg('a', 'packages/a', { dependencies: { b: 'workspace:*' } });
      const b = pkg('b', 'packages/b', { devDependencies: { a: 'workspace:*' } });
      const v = ws(a, b);
      assert.deepEqual(
        v.map((x) => x.rule),
        ['no-cycles'],
      );
      assert.match(v[0]!.message, /a <-> b/);
    });

    it('finds longer cycles and ignores acyclic edges', () => {
      const a = pkg('a', 'packages/a', { dependencies: { b: '*' } });
      const b = pkg('b', 'packages/b', { dependencies: { c: '*' } });
      const c = pkg('c', 'packages/c', { peerDependencies: { a: '*' } });
      const d = pkg('d', 'packages/d', { dependencies: { a: '*' } });
      assert.deepEqual(findCycles([a, b, c, d]), [['a', 'b', 'c']]);
    });

    it('reports self-dependencies', () => {
      const a = pkg('a', 'packages/a', { devDependencies: { a: 'workspace:*' } });
      assert.deepEqual(rules(a), ['no-cycles']);
    });
  });
});
