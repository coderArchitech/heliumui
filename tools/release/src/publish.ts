/**
 * `npm publish <tarball>` for each packed package (TDD §24 steps 2–4): dependencies first, skip
 * versions already on the registry (a re-run after a partial failure is safe), and report each
 * new version to `changesets/action` so it creates the Git tag and GitHub release.
 *
 * changesets/action v2 reads `{"type":"git-tag","tag":…,"packageName":…}` lines from the file
 * in `CHANGESETS_OUTPUT` (the format `changeset publish` writes); `New tag:` lines are printed
 * too, for people reading the log.
 */
import { appendFileSync } from 'node:fs';

import type { Exec } from './exec.ts';
import { isPublished } from './registry.ts';

export type PublishMode = 'publish' | 'stage' | 'dry-run';

export interface PublishTarget {
  name: string;
  version: string;
  tarball: string;
}

export interface PublishOptions {
  targets: PublishTarget[];
  tag: string;
  mode: PublishMode;
  exec: Exec;
  log: (line: string) => void;
  /** NDJSON file changesets/action reads (`CHANGESETS_OUTPUT`). */
  output?: string;
  /**
   * Ask npm for a provenance statement. Trusted publishing (OIDC) adds one anyway; asking makes
   * a publish without it fail instead of silently going out unsigned.
   */
  provenance?: boolean;
}

export type PublishStatus = 'published' | 'staged' | 'skipped' | 'dry-run' | 'failed';

export interface PublishResult {
  name: string;
  version: string;
  status: PublishStatus;
  error?: string;
}

export function publishArgs(
  target: PublishTarget,
  options: Pick<PublishOptions, 'tag' | 'mode' | 'provenance'>,
): string[] {
  const args = options.mode === 'stage' ? ['stage', 'publish'] : ['publish'];
  args.push(target.tarball, '--access', 'public', '--tag', options.tag, '--ignore-scripts');
  if (options.mode === 'dry-run') args.push('--dry-run');
  else if (options.provenance) args.push('--provenance');
  return args;
}

export function publishAll(options: PublishOptions): PublishResult[] {
  const { targets, mode, exec, log } = options;
  const results: PublishResult[] = [];
  let failed = false;
  for (const target of targets) {
    const id = `${target.name}@${target.version}`;
    if (failed) {
      // Never publish a package after one it may depend on failed.
      results.push({ ...pick(target), status: 'failed', error: 'not attempted' });
      continue;
    }
    let exists: boolean | undefined;
    try {
      exists = isPublished(target.name, target.version, exec);
    } catch (error) {
      if (mode !== 'dry-run') {
        failed = true;
        results.push({ ...pick(target), status: 'failed', error: (error as Error).message });
        log(`FAIL ${id}: ${(error as Error).message}`);
        continue;
      }
      log(`note ${id}: registry lookup failed, dry run continues`);
    }
    if (exists) {
      results.push({ ...pick(target), status: 'skipped' });
      log(`skip ${id}: already on the registry`);
      continue;
    }
    const run = exec('npm', publishArgs(target, options));
    if (run.status !== 0) {
      failed = true;
      const error = (run.stderr.trim() || run.stdout.trim()).split('\n').slice(-3).join(' ');
      results.push({ ...pick(target), status: 'failed', error });
      log(`FAIL ${id}: ${error}`);
      continue;
    }
    if (mode === 'dry-run') {
      results.push({ ...pick(target), status: 'dry-run' });
      log(`dry-run ${id} --tag ${options.tag}`);
      continue;
    }
    results.push({ ...pick(target), status: mode === 'stage' ? 'staged' : 'published' });
    log(`New tag: ${id}`);
    if (options.output) {
      appendFileSync(
        options.output,
        `${JSON.stringify({ type: 'git-tag', tag: id, packageName: target.name })}\n`,
      );
    }
  }
  return results;
}

function pick(target: PublishTarget) {
  return { name: target.name, version: target.version };
}

export function formatPublishSummary(results: PublishResult[], tag: string): string {
  const lines = [
    `## npm publish (dist-tag \`${tag}\`)`,
    '',
    '| Package | Version | Result |',
    '| --- | --- | --- |',
  ];
  for (const r of results) {
    lines.push(
      `| \`${r.name}\` | ${r.version} | ${r.status}${r.error ? `: ${r.error.replace(/[\\|]/g, '\\$&')}` : ''} |`,
    );
  }
  return `${lines.join('\n')}\n`;
}
