#!/usr/bin/env node
/**
 * Usage (from a package directory): node <codegen>/src/cli.ts [--check] [--package <dir>]
 *   [--adapter <framework>]
 *
 * With `--adapter`, generates that framework adapter's sources from `@heliumui/ui`'s
 * `custom-elements.json` instead (run from the adapter package; TDD §15).
 *
 * Writes custom-elements.json and every generated file. With `--check`, writes nothing and exits
 * 1 if a committed generated file is missing or differs from what codegen would produce (CI
 * staleness check, TDD §14). Exits 1 on any JSDoc completeness problem in both modes.
 */
import { relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

import { ADAPTERS } from './adapters/index.ts';
import type { Framework } from './adapters/index.ts';
import { formatProblems, run, runAdapter } from './run.ts';

const { values } = parseArgs({
  options: {
    check: { type: 'boolean', default: false },
    package: { type: 'string' },
    adapter: { type: 'string' },
  },
});
const packageDir = resolve(values.package ?? process.cwd());
const mode = values.check ? 'check' : 'write';
if (values.adapter !== undefined && !(values.adapter in ADAPTERS)) {
  throw new Error(
    `codegen: unknown --adapter "${values.adapter}" (${Object.keys(ADAPTERS).join(', ')}).`,
  );
}
const result = values.adapter
  ? {
      problems: [],
      ...(await runAdapter({ packageDir, framework: values.adapter as Framework, mode })),
    }
  : await run({ packageDir, mode });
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
  const what = values.adapter ? `${values.adapter} adapter for ` : '';
  console.log(`codegen: ${what}${elements} element(s); wrote ${result.files.length} file(s):`);
  for (const file of result.files) console.log(`  ${rel(file.path)}`);
}
