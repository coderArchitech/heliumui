/** Command dispatch for `tools/ci`. */
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

export interface RunIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  env: NodeJS.ProcessEnv;
  root: string;
}

const HELP = `Usage: node tools/ci/src/cli.ts <command> [options]

Commands:
  apply-visual --from <dir> [--to <dir>]
      Copy regenerated screenshot baselines from an artifact into the checkout, after checking
      that every file is a PNG at a __visual__ baseline path (visual-update.yml).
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
