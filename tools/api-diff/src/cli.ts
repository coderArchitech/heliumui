#!/usr/bin/env node
/**
 * Compares custom-elements.json with the last published manifest (TDD §24).
 * Run `node tools/api-diff/src/cli.ts --help` for the options.
 */
import { resolve } from 'node:path';

import { run } from './run.ts';

process.exitCode = await run(process.argv.slice(2), {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
  env: process.env,
  root: resolve(import.meta.dirname, '../../..'),
});
