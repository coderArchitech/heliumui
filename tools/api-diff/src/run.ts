/**
 * The `api-diff` command (TDD §24). See `docs/contributing/releasing.md` for usage.
 *
 * Exit codes: 0 report written (or no baseline yet), 1 the changesets request a smaller bump
 * than the diff needs (only with `--changesets`), 2 usage or registry error.
 *
 * @module
 */
import { appendFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import {
  RegistryError,
  fetchPublishedManifest,
  readManifestFile,
  type Baseline,
} from './baseline.ts';
import { requestedBump } from './changesets.ts';
import { BUMP_ORDER, diffManifests, type BumpOrNone } from './diff.ts';
import { formatReport, type Format } from './report.ts';

export const USAGE = `Usage: api-diff [options]

  --head <file>           Manifest to check (default: packages/components/custom-elements.json)
  --base <file>           Compare with this manifest instead of the published one
  --package <name>        Published package to compare with (default: @heliumui/ui)
  --tag <dist-tag>        dist-tag to compare with (default: latest)
  --registry <url>        npm registry (default: $npm_config_registry or https://registry.npmjs.org)
  --fallback-base <file>  Used when the package is not published yet or the registry is unreachable
  --changesets <dir>      Fail when the pending changesets request a smaller bump than needed
  --group <pattern>       Packages whose changesets count (default: @heliumui/*)
  --override              With --changesets: report a too-small bump but exit 0 (the PR has the
                          reviewed api-diff-override label; CI sets it from API_DIFF_OVERRIDE)
  --format <f>            text | markdown | json (default: text)
  --out <file>            Also write the report to this file
  --summary               Also append the Markdown report to $GITHUB_STEP_SUMMARY
`;

export interface RunIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  env: Record<string, string | undefined>;
  /** Repository root; the default `--head` is resolved against it. */
  root: string;
  fetch?: typeof globalThis.fetch;
}

export async function run(argv: string[], io: RunIo): Promise<number> {
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        head: { type: 'string' },
        base: { type: 'string' },
        package: { type: 'string', default: '@heliumui/ui' },
        tag: { type: 'string', default: 'latest' },
        registry: { type: 'string' },
        'fallback-base': { type: 'string' },
        changesets: { type: 'string' },
        group: { type: 'string', default: '@heliumui/*' },
        override: { type: 'boolean', default: false },
        format: { type: 'string', default: 'text' },
        out: { type: 'string' },
        summary: { type: 'boolean', default: false },
        help: { type: 'boolean', default: false },
      },
    }));
  } catch (error) {
    io.stderr(`api-diff: ${(error as Error).message}\n\n${USAGE}`);
    return 2;
  }
  if (values.help) {
    io.stdout(USAGE);
    return 0;
  }
  const format = values.format as Format;
  if (!['text', 'markdown', 'json'].includes(format)) {
    io.stderr(`api-diff: unknown --format ${values.format}\n`);
    return 2;
  }

  let baseline: Baseline | null;
  try {
    baseline = await loadBaseline(values, io);
  } catch (error) {
    io.stderr(`api-diff: ${(error as Error).message}\n`);
    return 2;
  }
  if (!baseline) {
    io.stdout(
      `api-diff: ${values.package}@${values.tag} is not published and no --fallback-base was given; nothing to compare.\n`,
    );
    return 0;
  }

  const headPath = values.head ?? join(io.root, 'packages/components/custom-elements.json');
  let head: Baseline;
  try {
    head = await readManifestFile(headPath);
  } catch (error) {
    io.stderr(`api-diff: cannot read --head ${headPath}: ${(error as Error).message}\n`);
    return 2;
  }

  const result = diffManifests(baseline.manifest, head.manifest);
  const requested: BumpOrNone | undefined = values.changesets
    ? await requestedBump(values.changesets, values.group)
    : undefined;
  const ctx = { baseSource: baseline.source, headSource: head.source, requested };

  const report = formatReport(result, ctx, format);
  io.stdout(report);
  if (values.out) await writeFile(values.out, report);
  if (values.summary && io.env.GITHUB_STEP_SUMMARY) {
    await appendFile(io.env.GITHUB_STEP_SUMMARY, formatReport(result, ctx, 'markdown'));
  }

  if (requested !== undefined && BUMP_ORDER.indexOf(requested) < BUMP_ORDER.indexOf(result.bump)) {
    if (values.override || io.env.API_DIFF_OVERRIDE === 'true') {
      const note =
        `api-diff: the API changes need a ${result.bump} bump and the changesets request ${requested}; ` +
        `allowed by the api-diff-override label.\n`;
      io.stdout(note);
      if (values.summary && io.env.GITHUB_STEP_SUMMARY) {
        await appendFile(io.env.GITHUB_STEP_SUMMARY, `\n> [!WARNING]\n> ${note}`);
      }
      return 0;
    }
    io.stderr(
      `api-diff: the API changes need a ${result.bump} bump, but the changesets request ${requested}. ` +
        `Add a changeset with a ${result.bump} bump, or ask a maintainer for the api-diff-override label.\n`,
    );
    return 1;
  }
  return 0;
}

async function loadBaseline(
  values: {
    base?: string;
    package: string;
    tag: string;
    registry?: string;
    'fallback-base'?: string;
  },
  io: RunIo,
): Promise<Baseline | null> {
  if (values.base) return readManifestFile(values.base);
  const fallback = values['fallback-base'];
  let published: Baseline | null;
  try {
    published = await fetchPublishedManifest({
      packageName: values.package,
      tag: values.tag,
      registry: values.registry ?? io.env.npm_config_registry,
      fetch: io.fetch,
    });
  } catch (error) {
    if (!(error instanceof RegistryError) || !fallback) throw error;
    io.stderr(`api-diff: ${error.message}; using --fallback-base ${fallback}\n`);
    return readManifestFile(fallback);
  }
  if (published) return published;
  return fallback ? readManifestFile(fallback) : null;
}
