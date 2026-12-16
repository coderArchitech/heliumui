import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import type { Exec, ExecResult } from '../src/exec.ts';
import {
  changesetCheck,
  commandCheck,
  elementStatuses,
  formatReadiness,
  notStable,
  parseTasks,
  readiness,
  statusCheck,
  taskCheck,
} from '../src/readiness.ts';
import { run } from '../src/run.ts';

const TASKS = `# Tasks

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| S-01 | Write PRD | wiki | – | DONE | |
| P0-02 | Sign-off | §29 | – | TODO | |
| P1-32 | Pilot app | §28 | Waves 1–4 | TODO | Gate B |
| R-09 | Audit | §28 | Phase 2 | TODO | |
| R-12 | RC | §24 | R-01 | TODO | |
`;

const manifest = (statuses: Record<string, string | undefined>) => ({
  modules: [
    {
      declarations: Object.entries(statuses).map(([tagName, status]) => ({ tagName, status })),
    },
    { declarations: [{ name: 'helper' }] },
  ],
});

/** Answers git and pnpm like a clean repository unless told otherwise. */
function fake(answers: Record<string, ExecResult> = {}) {
  const calls: string[] = [];
  const exec: Exec = (command, args) => {
    const key = [command, ...args].join(' ');
    calls.push(key);
    const hit = Object.entries(answers).find(([prefix]) => key.startsWith(prefix));
    return hit ? hit[1] : { status: 0, stdout: '', stderr: '' };
  };
  return { exec, calls };
}

function repo(tasks: string, statuses: Record<string, string | undefined>): string {
  const root = mkdtempSync(join(tmpdir(), 'readiness-'));
  mkdirSync(join(root, 'wiki'));
  writeFileSync(join(root, 'wiki/Task.md'), tasks);
  mkdirSync(join(root, 'packages/components'), { recursive: true });
  writeFileSync(
    join(root, 'packages/components/custom-elements.json'),
    JSON.stringify(manifest(statuses)),
  );
  return root;
}

describe('parseTasks', () => {
  it('reads the ID and status of every task row and skips other tables', () => {
    const rows = parseTasks(
      `| Status | Meaning |\n| --- | --- |\n| \`TODO\` | Not started |\n${TASKS}`,
    );
    assert.deepEqual(
      rows.map((r) => `${r.id}:${r.status}`),
      ['S-01:DONE', 'P0-02:TODO', 'P1-32:TODO', 'R-09:TODO', 'R-12:TODO'],
    );
  });
});

describe('taskCheck', () => {
  it('passes when only the allowed tasks are open', () => {
    const check = taskCheck(parseTasks(TASKS));
    assert.equal(check.ok, true);
    assert.match(check.detail.join('\n'), /still open \(allowed\): P0-02 TODO/);
  });

  it('fails on any other task that is not DONE', () => {
    const check = taskCheck(parseTasks(`${TASKS}| R-11 | Docs | §22 | – | IN-PROGRESS | |\n`));
    assert.equal(check.ok, false);
    assert.deepEqual(check.detail.slice(0, 1), ['R-11 is IN-PROGRESS']);
  });

  it('fails when there are no rows', () => {
    assert.equal(taskCheck([]).ok, false);
  });
});

describe('element statuses', () => {
  const elements = elementStatuses(
    manifest({ 'ui-tag': 'experimental', 'ui-button': 'beta', 'ui-link': 'stable' }),
  );

  it('lists tagged declarations only, sorted', () => {
    assert.deepEqual(
      elements.map((e) => e.tag),
      ['ui-button', 'ui-link', 'ui-tag'],
    );
  });

  it('groups the elements that are not stable yet', () => {
    assert.deepEqual(
      [...notStable(elements)],
      [
        ['beta', ['ui-button']],
        ['experimental', ['ui-tag']],
      ],
    );
  });

  it('fails when an element has no @status', () => {
    const check = statusCheck(elementStatuses(manifest({ 'ui-a': 'beta', 'ui-b': undefined })));
    assert.equal(check.ok, false);
    assert.deepEqual(check.detail, ['ui-b has no @status']);
    assert.equal(statusCheck([]).ok, false);
  });
});

describe('changesetCheck', () => {
  it('passes when changeset status exits 0', () => {
    const { exec, calls } = fake();
    assert.equal(changesetCheck('/r', exec, 'origin/main').ok, true);
    assert.ok(calls.includes('pnpm -s changeset status --since=origin/main'));
  });

  it('fails when changeset status reports packages without a changeset', () => {
    const { exec } = fake({
      'pnpm -s changeset': {
        status: 1,
        stdout: '',
        stderr:
          '🦋 changeset v3.0.3\n🦋  error Some packages have been changed but no changesets were found.',
      },
    });
    const check = changesetCheck('/r', exec, 'origin/main');
    assert.equal(check.ok, false);
    assert.match(check.detail[0]!, /no changesets were found/);
  });

  it('is not checked when the base ref does not exist', () => {
    const { exec, calls } = fake({ 'git rev-parse': { status: 1, stdout: '', stderr: '' } });
    const check = changesetCheck('/r', exec, 'origin/main');
    assert.equal(check.ok, null);
    assert.ok(!calls.some((c) => c.startsWith('pnpm')));
  });
});

describe('commandCheck', () => {
  it('only names the command without --full', () => {
    const { exec, calls } = fake();
    const check = commandCheck('/r', exec, 'Size', ['size'], false);
    assert.equal(check.ok, null);
    assert.deepEqual(calls, []);
  });

  it('runs it with --full and fails on a non-zero exit', () => {
    const { exec } = fake({
      'pnpm size': { status: 1, stdout: 'ui-button 1.6 kB > 1.5 kB', stderr: '' },
    });
    const check = commandCheck('/r', exec, 'Size', ['size'], true);
    assert.equal(check.ok, false);
    assert.match(check.detail.join('\n'), /1\.6 kB/);
  });
});

describe('readiness command', () => {
  const capture = () => {
    const out = { stdout: '', stderr: '' };
    return {
      out,
      io: (root: string, exec: Exec) => ({
        stdout: (t: string) => (out.stdout += t),
        stderr: (t: string) => (out.stderr += t),
        env: {},
        root,
        exec,
      }),
    };
  };

  it('exits 0 and lists the elements that are not stable', async () => {
    const root = repo(TASKS, { 'ui-button': 'beta', 'ui-tag': 'experimental' });
    const { out, io } = capture();
    assert.equal(await run(['readiness'], io(root, fake().exec)), 0);
    assert.match(out.stdout, /PASS {2}Every task/);
    assert.match(out.stdout, /TODO {2}Size budgets pass/);
    assert.match(out.stdout, /beta \(1\): ui-button/);
    assert.match(out.stdout, /experimental \(1\): ui-tag/);
    assert.match(out.stdout, /pre mode: not entered/);
  });

  it('exits 1 when a verifiable criterion fails', async () => {
    const root = repo(`${TASKS}| R-11 | Docs | §22 | – | TODO | |\n`, { 'ui-button': 'beta' });
    const { out, io } = capture();
    assert.equal(await run(['readiness', '--since', 'main'], io(root, fake().exec)), 1);
    assert.match(out.stdout, /FAIL {2}Every task/);
    assert.match(out.stdout, /No changeset missing since main/);
  });

  it('runs codegen:check and size with --full', async () => {
    const root = repo(TASKS, { 'ui-button': 'stable' });
    const { exec, calls } = fake();
    const report = readiness({ root, exec, full: true });
    assert.ok(calls.includes('pnpm codegen:check') && calls.includes('pnpm size'));
    assert.ok(report.checks.every((c) => c.ok === true));
    assert.match(formatReadiness(report), /Elements: 1 \(1 stable\)/);
  });

  it('reports Changesets pre mode', () => {
    const root = repo(TASKS, { 'ui-button': 'beta' });
    mkdirSync(join(root, '.changeset'));
    writeFileSync(join(root, '.changeset/pre.json'), '{"mode":"pre","tag":"rc"}');
    assert.equal(readiness({ root, exec: fake().exec }).preMode, 'pre (tag rc)');
  });
});
