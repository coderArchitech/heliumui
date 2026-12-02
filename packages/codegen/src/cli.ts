#!/usr/bin/env node
/**
 * Usage (from a package directory): node <codegen>/src/cli.ts [--check] [--package <dir>]
 *
 * Writes custom-elements.json and every generated file. With `--check`, writes nothing and exits
 * 1 if a committed generated file is missing or differs from what codegen would produce (CI
 * staleness check, TDD §14). Exits 1 on any JSDoc completeness problem in both modes.
 */
import { relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

import { formatProblems, run } from './run.ts';

const { values } = parseArgs({
  options: { check: { type: 'boolean', default: false }, package: { type: 'string' } },
});
const packageDir = resolve(values.package ?? process.cwd());
const result = await run({ packageDir, mode: values.check ? 'check' : 'write' });
const rel = (p: string) => relative(result.workspaceRoot, p).split(sep).join('/');

if (result.problems.length > 0) {
  console.error(formatProblems(result.problems, rel(packageDir)));
  console.error(
    `\ncodegen: ${result.problems.length} JSDoc completeness problem(s). See TDD §14 "JSDoc contract".`,
  );
  process.exitCode = 1;
} else if (values.check) {
  if (result.stale.length > 0) {
    for (const file of result.stale) console.error(`✖ stale: ${file}`);
    console.error(
      `\ncodegen: ${result.stale.length} generated file(s) out of date. Run \`pnpm codegen\` and commit the result.`,
    );
    process.exitCode = 1;
  } else {
    console.log(
      `codegen: ${result.files.filter((f) => f.committed).length} generated file(s) up to date.`,
    );
  }
} else {
  const elements = result.manifest.modules
    .flatMap((m) => m.declarations ?? [])
    .filter((d) => 'customElement' in d && d.customElement).length;
  console.log(`codegen: ${elements} element(s); wrote ${result.files.length} file(s):`);
  for (const file of result.files) console.log(`  ${rel(file.path)}`);
}
