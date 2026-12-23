import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, it } from 'node:test';

import { flatten, satisfies, shippedProblems, workspaceProblems } from '../src/licenses.ts';
import { run } from '../src/run.ts';
import { checkTelemetry, networkCalls } from '../src/telemetry.ts';
import { checkWorkflow, checkWorkflows } from '../src/workflows.ts';

const REPO = resolve(import.meta.dirname, '../../..');
const SHA = 'a'.repeat(40);

const wf = (body: string, head = 'on: push\npermissions:\n  contents: read\n') =>
  `name: T\n${head}jobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n${body}`;

describe('workflow checks', () => {
  it('pass on every workflow and action in this repository', () => {
    assert.deepEqual(checkWorkflows(REPO), []);
  });

  it('accept a SHA-pinned action with a version comment and local actions', () => {
    const text = wf(
      `      - uses: actions/checkout@${SHA} # v7.0.1\n      - uses: ./.github/actions/setup\n`,
    );
    assert.deepEqual(checkWorkflow('t.yml', text), []);
  });

  for (const [what, step, message] of [
    ['a tag', '      - uses: actions/checkout@v7\n', /not pinned to a full commit SHA/],
    ['a short SHA', '      - uses: actions/checkout@abc1234 # v7\n', /not pinned/],
    ['a branch', '      - uses: some/action@main\n', /not pinned/],
    ['no version comment', `      - uses: actions/checkout@${SHA}\n`, /version comment/],
    ['a sub-path action by tag', '      - uses: github/codeql-action/init@v4\n', /not pinned/],
    ['a docker tag', '      - uses: docker://alpine:3\n', /sha256 digest/],
    [
      'an injectable PR title',
      '      - run: echo "${{ github.event.pull_request.title }}"\n',
      /script injection/,
    ],
    [
      'github.head_ref in a script',
      '      - run: git push origin ${{ github.head_ref }}\n',
      /script injection/,
    ],
    ['a token', `      - run: echo ghp_${'x'.repeat(36)}\n`, /credential/],
  ] as const) {
    it(`reject ${what}`, () => {
      const findings = checkWorkflow('t.yml', wf(step));
      assert.ok(
        findings.some((f) => message.test(f.message)),
        JSON.stringify(findings),
      );
    });
  }

  it('allow untrusted fields through env:', () => {
    const text = wf(
      '      - env:\n          TITLE: ${{ github.event.pull_request.title }}\n        run: echo "$TITLE"\n',
    );
    assert.deepEqual(checkWorkflow('t.yml', text), []);
  });

  it('reject pull_request_target, missing or writable top-level permissions', () => {
    const step = '      - run: true\n';
    assert.match(
      checkWorkflow('t.yml', wf(step, 'on:\n  pull_request_target:\npermissions: {}\n'))[0]!
        .message,
      /pull_request_target/,
    );
    assert.match(
      checkWorkflow('t.yml', wf(step, 'on: push\n'))[0]!.message,
      /no top-level permissions/,
    );
    assert.match(
      checkWorkflow('t.yml', wf(step, 'on: push\npermissions:\n  contents: write\n'))[0]!.message,
      /grant write/,
    );
    assert.match(
      checkWorkflow('t.yml', wf(step, 'on: push\npermissions: write-all\n'))[0]!.message,
      /grant write/,
    );
  });

  it('reject container images without a digest', () => {
    const text = `name: T\non: push\npermissions: {}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    container:\n      image: node:24\n    steps:\n      - run: true\n`;
    assert.match(checkWorkflow('t.yml', text)[0]!.message, /container node:24 is not pinned/);
  });

  it('check composite actions too', () => {
    const text = `name: S\nruns:\n  using: composite\n  steps:\n    - uses: pnpm/action-setup@v6\n`;
    assert.match(checkWorkflow('action.yml', text)[0]!.message, /not pinned/);
  });

  it('report invalid YAML', () => {
    assert.match(checkWorkflow('t.yml', 'on: [push\n')[0]!.message, /invalid YAML/);
  });
});

describe('licences', () => {
  it('evaluate SPDX expressions', () => {
    const mit = (id: string) => id === 'MIT';
    assert.equal(satisfies('MIT', mit), true);
    assert.equal(satisfies('(MIT OR GPL-3.0)', mit), true);
    assert.equal(satisfies('MIT AND GPL-3.0', mit), false);
    assert.equal(satisfies('(GPL-2.0 OR (MIT AND MIT))', mit), true);
    assert.equal(satisfies('MIT WITH LLVM-exception', mit), true);
  });

  const listing = {
    MIT: [{ name: 'a', versions: ['1.0.0'] }],
    'BSD-3-Clause': [{ name: 'lit', versions: ['3.3.3'] }],
    'LGPL-3.0-or-later': [{ name: 'libvips', versions: ['8.0.0'] }],
    '(BSD-3-Clause OR GPL-2.0)': [{ name: 'node-forge', versions: ['1.0.0'] }],
    'GPL-3.0-only': [{ name: 'gpl-thing', versions: ['2.0.0'] }],
  };

  it('hold shipped dependencies to the allowlist', () => {
    const problems = shippedProblems(flatten(listing));
    assert.deepEqual(
      problems.map((p) => p.split('@')[0]),
      ['libvips', 'gpl-thing'],
    );
  });

  it('forbid strong copyleft without an alternative in the workspace', () => {
    assert.deepEqual(
      workspaceProblems(flatten(listing)).map((p) => p.split('@')[0]),
      ['gpl-thing'],
    );
  });

  it('run from the CLI with the shipped packages as filters', async () => {
    const root = mkdtempSync(join(tmpdir(), 'ci-lic-'));
    for (const [dir, manifest] of [
      ['core', { name: '@heliumui/core' }],
      ['codegen', { name: 'codegen', private: true }],
    ] as const) {
      mkdirSync(join(root, 'packages', dir), { recursive: true });
      writeFileSync(join(root, 'packages', dir, 'package.json'), JSON.stringify(manifest));
    }
    const seen: string[][] = [];
    let stderr = '';
    const code = await run(['licenses'], {
      stdout: () => {},
      stderr: (t) => (stderr += t),
      env: {},
      root,
      pnpmLicenses: (filters) => {
        seen.push(filters);
        return JSON.stringify(filters.length ? { MIT: listing.MIT } : listing);
      },
    });
    assert.deepEqual(seen, [['@heliumui/core'], []]);
    assert.equal(code, 1);
    assert.match(stderr, /gpl-thing/);
  });
});

describe('telemetry', () => {
  it('finds network calls but not methods, private fields or comments', () => {
    assert.deepEqual(networkCalls('fetch(u); x.fetch(); this.#fetch(); /* fetch(a) */'), [
      'fetch(',
    ]);
    assert.deepEqual(networkCalls('// fetch(a)\nnavigator.sendBeacon(u, d)'), ['sendBeacon']);
    assert.deepEqual(networkCalls('new XMLHttpRequest(); new WebSocket(u)'), [
      'XMLHttpRequest',
      'WebSocket',
    ]);
    assert.deepEqual(networkCalls('const u="https://a";fetch(u)'), ['fetch(']);
  });

  it('allows one call per allowlisted source (by source map) and nothing else', () => {
    const root = mkdtempSync(join(tmpdir(), 'ci-tel-'));
    const dist = join(root, 'packages/ui/dist');
    mkdirSync(dist, { recursive: true });
    writeFileSync(join(dist, 'icon.js'), 'export const f=(u)=>fetch(u);');
    writeFileSync(
      join(dist, 'icon.js.map'),
      JSON.stringify({ sources: ['../src/icon/registry.ts'] }),
    );
    writeFileSync(join(dist, 'two.js'), 'fetch(a);fetch(b)');
    writeFileSync(
      join(dist, 'two.js.map'),
      JSON.stringify({ sources: ['../src/icon/registry.ts'] }),
    );
    writeFileSync(join(dist, 'beacon.js'), 'navigator.sendBeacon("/t")');
    writeFileSync(join(dist, 'clean.js'), 'export {}');
    const report = checkTelemetry(root);
    assert.equal(report.scanned, 4);
    assert.deepEqual(report.allowed, ['packages/ui/dist/icon.js (fetch()']);
    assert.equal(report.problems.length, 2);
  });

  it('passes on this repository after a build', { skip: !hasBuild() }, () => {
    assert.deepEqual(checkTelemetry(REPO).problems, []);
  });
});

function hasBuild(): boolean {
  try {
    return checkTelemetry(REPO).scanned > 0;
  } catch {
    return false;
  }
}
