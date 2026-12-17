#!/usr/bin/env node
/**
 * Release tooling (TDD §23, §24). Run `node tools/release/src/cli.ts help` for the commands.
 */
import { resolve } from 'node:path';

import { exec } from './exec.ts';
import { run } from './run.ts';

process.exitCode = await run(process.argv.slice(2), {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
  env: process.env,
  root: resolve(import.meta.dirname, '../../..'),
  exec,
});
