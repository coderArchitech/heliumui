#!/usr/bin/env node
/**
 * CI helpers (TDD §21, §23, §26). `node tools/ci/src/cli.ts help` lists the commands.
 * Each command loads its module lazily, so commands that use only Node built-ins (apply-visual)
 * run in a privileged job without `pnpm install`.
 */
import { resolve } from 'node:path';

import { run } from './run.ts';

process.exitCode = await run(process.argv.slice(2), {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
  env: process.env,
  root: resolve(import.meta.dirname, '../../..'),
});
