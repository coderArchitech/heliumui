/** Release channels and dist-tags (TDD §24 "Channels"). */

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

export function isSemver(version: string): boolean {
  return SEMVER.test(version);
}

/**
 * The npm dist-tag for a version published from a branch:
 * - a PR snapshot (`0.0.0-pr-12-abc1234`) goes to `pr-12`;
 * - any other prerelease goes to its first identifier (`2.0.0-next.3` to `next`), never `latest`;
 * - a stable version from `release/v1` goes to `v1-lts`;
 * - everything else to `latest`.
 */
export function distTag(version: string, branch = ''): string {
  const match = SEMVER.exec(version);
  if (!match) throw new Error(`not a semver version: ${version}`);
  const prerelease = match[4];
  if (prerelease) {
    const pr = /^pr-(\d+)-/.exec(prerelease);
    if (pr) return `pr-${pr[1]}`;
    const id = prerelease.split('.')[0]!;
    if (/^\d+$/.test(id)) throw new Error(`prerelease ${version} has no channel name`);
    if (id === 'latest') throw new Error(`prerelease ${version} would go to latest`);
    return id;
  }
  const lts = /^release\/v(\d+)$/.exec(branch);
  if (lts) return `v${lts[1]}-lts`;
  return 'latest';
}

/** `0.0.0-pr-<n>-<sha7>` (TDD §23 `snapshot.yml`). */
export function snapshotVersion(pr: number | string, sha: string): string {
  const n = Number(pr);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`not a pull request number: ${pr}`);
  if (!/^[0-9a-f]{7,40}$/i.test(sha)) throw new Error(`not a commit SHA: ${sha}`);
  return `0.0.0-pr-${n}-${sha.slice(0, 7).toLowerCase()}`;
}
