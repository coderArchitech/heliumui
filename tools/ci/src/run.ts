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
  workflows
      Every workflow and composite action: actions pinned to full SHAs with a version comment,
      images pinned to digests, no pull_request_target, read-only top-level permissions, no
      untrusted event fields in run: scripts, no hard-coded credentials.
  licenses
      Shipped dependencies on the allowlist (MIT, ISC, BSD, Apache-2.0, 0BSD); no strong
      copyleft anywhere in the workspace's production dependencies.
  telemetry
      No network calls in packages/*/dist and cdn, except the allowlisted icon loader. Build first.
`;

export async function run(argv: string[], io: RunIo): Promise<number> {
  const [command, ...rest] = argv;
  const { values } = parseArgs({
    args: rest,
    options: {
      from: { type: 'string' },
      to: { type: 'string' },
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
