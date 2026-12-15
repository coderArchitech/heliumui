/**
 * Licence allowlist (TDD §26: MIT, ISC, BSD, Apache-2.0; task R-06), from
 * `pnpm licenses list --prod --json`.
 *
 * - **Shipped** dependencies (production dependencies of the public `@heliumui/*` packages)
 *   must be on the allowlist. An SPDX `OR` expression passes when one side is allowed, `AND`
 *   when every side is.
 * - **Workspace** production dependencies (apps, tools) may also use weak-copyleft or
 *   data licences that are fine for tooling, but never a strong copyleft licence that would
 *   bind the project (GPL, AGPL, SSPL) unless an `OR` offers an alternative.
 */

export const SHIPPED_ALLOWLIST = new Set([
  'MIT',
  'MIT-0',
  'ISC',
  '0BSD',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
]);

const STRONG_COPYLEFT = /^(?:A?GPL-[0-9.]+(?:-only|-or-later|\+)?|SSPL-1\.0|EUPL-[0-9.]+)$/;

export interface LicensedPackage {
  name: string;
  versions: string[];
  license: string;
}

/** `pnpm licenses list --json` output: licence → packages. */
export type PnpmLicenses = Record<string, { name: string; versions: string[]; license?: string }[]>;

export function flatten(listing: PnpmLicenses): LicensedPackage[] {
  return Object.entries(listing).flatMap(([license, pkgs]) =>
    pkgs.map((p) => ({ name: p.name, versions: p.versions, license: p.license ?? license })),
  );
}

/** Evaluates a simple SPDX expression (`A OR B`, `A AND B`, parentheses) against a predicate. */
export function satisfies(expression: string, ok: (id: string) => boolean): boolean {
  const tokens = expression.replace(/[()]/g, ' $& ').trim().split(/\s+/).filter(Boolean);
  let pos = 0;
  const parseOr = (): boolean => {
    let value = parseAnd();
    while (tokens[pos]?.toUpperCase() === 'OR') {
      pos++;
      const right = parseAnd();
      value = value || right;
    }
    return value;
  };
  const parseAnd = (): boolean => {
    let value = parseAtom();
    while (tokens[pos]?.toUpperCase() === 'AND') {
      pos++;
      const right = parseAtom();
      value = value && right;
    }
    return value;
  };
  const parseAtom = (): boolean => {
    const token = tokens[pos++];
    if (token === '(') {
      const value = parseOr();
      pos++; // ')'
      return value;
    }
    if (!token) return false;
    // `X WITH exception`: judge X.
    if (tokens[pos]?.toUpperCase() === 'WITH') pos += 2;
    return ok(token);
  };
  return parseOr();
}

export function shippedProblems(pkgs: LicensedPackage[]): string[] {
  return pkgs
    .filter((p) => !p.name.startsWith('@heliumui/'))
    .filter((p) => !satisfies(p.license, (id) => SHIPPED_ALLOWLIST.has(id)))
    .map((p) => `${p.name}@${p.versions.join(',')} is ${p.license}, not on the shipped allowlist`);
}

export function workspaceProblems(pkgs: LicensedPackage[]): string[] {
  return pkgs
    .filter((p) => !satisfies(p.license, (id) => !STRONG_COPYLEFT.test(id) && id !== 'Unknown'))
    .map((p) => `${p.name}@${p.versions.join(',')} is ${p.license} (strong copyleft or unknown)`);
}
