/**
 * Usage: node tools/check-deps/src/cli.ts [--root <dir>]
 * Exits 1 and lists every violation of the TDD §4 dependency rules.
 */
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { checkWorkspace } from './rules.ts';
import { loadWorkspace } from './workspace.ts';

const { values } = parseArgs({ options: { root: { type: 'string' } } });
const root = resolve(values.root ?? resolve(import.meta.dirname, '../../..'));

const packages = loadWorkspace(root);
const violations = checkWorkspace(packages);

if (violations.length === 0) {
  console.log(
    `check-deps: ${packages.length} workspace package(s), no dependency rule violations.`,
  );
} else {
  for (const v of violations) console.error(`✖ [${v.rule}] ${v.package}: ${v.message}`);
  console.error(
    `\ncheck-deps: ${violations.length} violation(s). Rules: TDD §4 "Package dependency rules".`,
  );
  process.exitCode = 1;
}
