/** Command dispatch for `tools/ci`. */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

export interface RunIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  env: NodeJS.ProcessEnv;
  root: string;
  /** `pnpm licenses list --prod --json [filters]`; replaced in tests. */
  pnpmLicenses?: (filters: string[]) => string;
}

function defaultPnpmLicenses(root: string) {
  return (filters: string[]) =>
    execFileSync(
      'pnpm',
      ['licenses', 'list', '--prod', '--json', ...filters.flatMap((f) => ['--filter', f])],
      { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    );
}

function publicPackageNames(root: string): string[] {
  return readdirSync(join(root, 'packages'))
    .map((dir) => {
      try {
        return JSON.parse(readFileSync(join(root, 'packages', dir, 'package.json'), 'utf8')) as {
          name: string;
          private?: boolean;
        };
      } catch {
        return undefined;
      }
    })
    .filter((p) => p && !p.private && p.name.startsWith('@heliumui/'))
    .map((p) => p!.name)
    .sort();
}

const HELP = `Usage: node tools/ci/src/cli.ts <command> [options]

Commands:
  apply-visual --from <dir> [--to <dir>]
      Copy regenerated screenshot baselines from an artifact into the checkout, after checking
      that every file is a PNG at a __visual__ baseline path (visual-update.yml).
  push-visual --from <dir> --repo <owner/name> --parent <sha> --branch <name>
      Commit checked baselines on top of <parent> through the Git Data API and fast-forward
      <branch> to it; nothing from the PR is fetched. Needs GH_TOKEN (visual-update.yml).
  workflows
      Every workflow and composite action: actions pinned to full SHAs with a version comment,
      images pinned to digests, no pull_request_target, read-only top-level permissions, no
      untrusted event fields in run: scripts, no hard-coded credentials.
  licenses
      Shipped dependencies on the allowlist (MIT, ISC, BSD, Apache-2.0, 0BSD); no strong
      copyleft anywhere in the workspace's production dependencies.
  telemetry
      No network calls in packages/*/dist and cdn, except the allowlisted icon loader. Build first.
  bench-trend --out <history.json> [--history <previous.json>] [--tachometer <dir>]
              [--compare <compare.json>] [--sha <sha>] [--date <YYYY-MM-DD>]
      Append tonight's benchmark numbers to the history and print a Markdown trend table
      (also to $GITHUB_STEP_SUMMARY). nightly.yml.
`;

export async function run(argv: string[], io: RunIo): Promise<number> {
  const [command, ...rest] = argv;
  const { values } = parseArgs({
    args: rest,
    options: {
      from: { type: 'string' },
      to: { type: 'string' },
      history: { type: 'string' },
      tachometer: { type: 'string' },
      compare: { type: 'string' },
      out: { type: 'string' },
      sha: { type: 'string' },
      date: { type: 'string' },
      repo: { type: 'string' },
      parent: { type: 'string' },
      branch: { type: 'string' },
    },
    allowPositionals: true,
  });
  try {
    switch (command) {
      case 'apply-visual': {
        if (!values.from) throw new Error('apply-visual needs --from');
        const { applyBaselines } = await import('./visual.ts');
        const files = applyBaselines(resolve(values.from), resolve(io.root, values.to ?? '.'));
        io.stdout(`${files.length} baseline(s) updated\n${files.map((f) => `  ${f}\n`).join('')}`);
        return 0;
      }
      case 'push-visual': {
        const { from, repo, parent, branch } = values;
        if (!from || !repo || !parent || !branch) {
          throw new Error('push-visual needs --from, --repo, --parent and --branch');
        }
        const token = process.env.GH_TOKEN;
        if (!token) throw new Error('push-visual needs GH_TOKEN');
        const { githubApi, pushBaselines } = await import('./visual.ts');
        const sha = await pushBaselines({
          from: resolve(from),
          repo,
          parent,
          branch,
          api: githubApi(token),
        });
        io.stdout(sha ? `pushed ${sha} to ${branch}\n` : 'No baseline changes.\n');
        return 0;
      }
      case 'workflows': {
        const { checkWorkflows, formatFindings, workflowFiles } = await import('./workflows.ts');
        const findings = checkWorkflows(io.root);
        if (findings.length) {
          io.stderr(formatFindings(findings));
          return 1;
        }
        io.stdout(`workflows: ${workflowFiles(io.root).length} files, all checks pass\n`);
        return 0;
      }
      case 'licenses': {
        const { flatten, shippedProblems, workspaceProblems } = await import('./licenses.ts');
        const list = io.pnpmLicenses ?? defaultPnpmLicenses(io.root);
        const shipped = flatten(JSON.parse(list(publicPackageNames(io.root))));
        const workspace = flatten(JSON.parse(list([])));
        const problems = [...shippedProblems(shipped), ...workspaceProblems(workspace)];
        if (problems.length) {
          io.stderr(`${problems.join('\n')}\n`);
          return 1;
        }
        io.stdout(
          `licenses: ${shipped.length} shipped dependencies on the allowlist, ${workspace.length} workspace production dependencies without strong copyleft\n`,
        );
        return 0;
      }
      case 'telemetry': {
        const { checkTelemetry } = await import('./telemetry.ts');
        const report = checkTelemetry(io.root);
        if (!report.scanned) throw new Error('nothing to scan: run pnpm build first');
        for (const a of report.allowed) io.stdout(`allowed: ${a}\n`);
        if (report.problems.length) {
          io.stderr(
            `network calls in built output (TDD §26 no telemetry):\n  ${report.problems.join('\n  ')}\n`,
          );
          return 1;
        }
        io.stdout(
          `telemetry: ${report.scanned} built files, no network calls outside the allowlist\n`,
        );
        return 0;
      }
      case 'bench-trend': {
        if (!values.out) throw new Error('bench-trend needs --out');
        const { appendEntry, compareMetrics, tachometerMetrics, trendReport } =
          await import('./bench-trend.ts');
        const { appendFileSync, existsSync, writeFileSync } = await import('node:fs');
        const metrics = [
          ...(values.tachometer ? tachometerMetrics(resolve(values.tachometer)) : []),
          ...(values.compare ? compareMetrics(resolve(values.compare)) : []),
        ];
        if (!metrics.length) throw new Error('no benchmark results found');
        const history =
          values.history && existsSync(values.history)
            ? (JSON.parse(readFileSync(values.history, 'utf8')) as { entries: [] }).entries
            : [];
        const entries = appendEntry(history, {
          date: values.date ?? new Date().toISOString().slice(0, 10),
          sha: values.sha ?? io.env.GITHUB_SHA ?? 'local',
          metrics: Object.fromEntries(metrics.map((m) => [m.name, m.value])),
        });
        const units = Object.fromEntries(metrics.map((m) => [m.name, m.unit]));
        writeFileSync(values.out, `${JSON.stringify({ entries }, null, 2)}\n`);
        const report = trendReport(entries, units);
        io.stdout(report);
        if (io.env.GITHUB_STEP_SUMMARY) appendFileSync(io.env.GITHUB_STEP_SUMMARY, report);
        return 0;
      }
      case 'help':
      case undefined:
        io.stdout(HELP);
        return command ? 0 : 2;
      default:
        io.stderr(`Unknown command: ${command}\n\n${HELP}`);
        return 2;
    }
  } catch (error) {
    io.stderr(`ci: ${(error as Error).message}\n`);
    return 1;
  }
}
