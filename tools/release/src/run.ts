/**
 * `tools/release` commands (TDD §23, §24). Everything that touches npm goes through `io.exec`,
 * so tests run every command against a fake npm and never reach a registry.
 *
 *   publish         SRI, pack + check, SBOMs, then npm publish (or --dry-run / --stage)
 *   status          is there a version on disk that is not on the registry yet? (needed=true|false)
 *   snapshot        set 0.0.0-pr-<n>-<sha7>, SRI, pack + check; no publish
 *   publish-packed  publish tarballs packed by `snapshot` in another job, after checking them
 *   readiness       read-only check of the release-candidate entry criteria (`pnpm release:readiness`)
 */
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { distTag, isSemver, snapshotVersion } from './channel.ts';
import type { Exec } from './exec.ts';
import { formatPackResults, packAll, type PackResult } from './pack.ts';
import {
  formatPublishSummary,
  publishAll,
  type PublishMode,
  type PublishTarget,
} from './publish.ts';
import { isPublished } from './registry.ts';
import { formatReadiness, readiness } from './readiness.ts';
import { packageSbom, sbomFileName, type SbomOptions } from './sbom.ts';
import { syncSri } from './sri.ts';
import { readTarball, tarballManifest } from './tarball.ts';
import {
  fixedVersion,
  publicPackages,
  publishOrder,
  SCOPE,
  setVersions,
  type WorkspacePackage,
} from './workspace.ts';

export interface RunIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  env: NodeJS.ProcessEnv;
  root: string;
  exec: Exec;
  sbom?: SbomOptions;
}

const HELP = `Usage: node tools/release/src/cli.ts <command> [options]

Commands:
  publish          Recompute cdn/sri.json, pack and check every public package, write SBOMs,
                   then npm publish each version that is not on the registry yet.
                   --dry-run        npm publish --dry-run (no registry writes; works anywhere)
                   --stage          npm stage publish (a maintainer approves on npmjs.com)
                   --tag <tag>      dist-tag (default: from the version and GITHUB_REF_NAME)
                   --out <dir>      keep the tarballs here (default: a temp directory)
                   --sbom-dir <dir> write <name>-<version>.cdx.json here (default: sbom)
                   --no-provenance  do not pass --provenance (trusted publishing adds it anyway)
  status           Print needed=true when a package version is not on the registry yet.
  snapshot         --pr <n> --sha <sha> [--out <dir>]: version 0.0.0-pr-<n>-<sha7>, pack, check.
                   --version-only  only set the version (run it before the build)
  publish-packed   --dir <dir> (--version <v> | --pr <n> --sha <sha>) [--tag <tag>] [--dry-run]
                   [--stage]: publish the tarballs in <dir> after checking their names and
                   version (with --pr/--sha: the snapshot version, worked out here).
  readiness        [--since <ref>] [--full]: read-only check of the release-candidate entry
                   criteria (Task.md, @status, changesets since <ref>, default origin/main);
                   --full also runs pnpm codegen:check and pnpm size. Exit 1 when one fails.

A real publish (no --dry-run) only runs in GitHub Actions (GITHUB_ACTIONS=true).
`;

export async function run(argv: string[], io: RunIo): Promise<number> {
  const [command, ...rest] = argv;
  const { values } = parseArgs({
    args: rest,
    options: {
      'dry-run': { type: 'boolean', default: false },
      stage: { type: 'boolean', default: false },
      tag: { type: 'string' },
      out: { type: 'string' },
      'sbom-dir': { type: 'string' },
      'no-provenance': { type: 'boolean', default: false },
      pr: { type: 'string' },
      'version-only': { type: 'boolean', default: false },
      sha: { type: 'string' },
      dir: { type: 'string' },
      version: { type: 'string' },
      since: { type: 'string' },
      full: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
    allowPositionals: false,
  });
  if (values.help || !command || command === 'help') {
    io.stdout(HELP);
    return command ? 0 : 2;
  }
  const mode: PublishMode = values['dry-run'] ? 'dry-run' : values.stage ? 'stage' : 'publish';
  try {
    switch (command) {
      case 'publish':
        return publishCommand(io, {
          mode,
          tag: values.tag,
          out: values.out,
          sbomDir: values['sbom-dir'] ?? 'sbom',
          provenance: !values['no-provenance'],
        });
      case 'status':
        return statusCommand(io);
      case 'snapshot':
        return snapshotCommand(io, {
          pr: values.pr,
          sha: values.sha,
          out: values.out,
          versionOnly: values['version-only'],
        });
      case 'publish-packed':
        return publishPackedCommand(io, {
          mode,
          dir: values.dir,
          version:
            values.version ??
            (values.pr && values.sha ? snapshotVersion(values.pr, values.sha) : undefined),
          tag: values.tag,
          provenance: !values['no-provenance'],
        });
      case 'readiness': {
        const report = readiness({
          root: io.root,
          exec: io.exec,
          since: values.since,
          full: values.full,
        });
        io.stdout(formatReadiness(report));
        return report.checks.some((c) => c.ok === false) ? 1 : 0;
      }
      default:
        io.stderr(`Unknown command: ${command}\n\n${HELP}`);
        return 2;
    }
  } catch (error) {
    io.stderr(`release: ${(error as Error).message}\n`);
    return 1;
  }
}

function assertCanPublish(io: RunIo, mode: PublishMode): void {
  if (mode !== 'dry-run' && io.env.GITHUB_ACTIONS !== 'true') {
    throw new Error('a real publish only runs in GitHub Actions; use --dry-run locally');
  }
}

function outDir(io: RunIo, out: string | undefined): string {
  const dir = out ? resolve(io.root, out) : mkdtempSync(join(tmpdir(), 'heliumui-release-'));
  mkdirSync(dir, { recursive: true });
  return dir;
}

function summary(io: RunIo, markdown: string): void {
  if (io.env.GITHUB_STEP_SUMMARY) appendFileSync(io.env.GITHUB_STEP_SUMMARY, markdown);
}

/** Recompute `cdn/sri.json` in every package that has a CDN build. */
function sri(io: RunIo, packages: WorkspacePackage[]): void {
  for (const pkg of packages) {
    const cdn = join(pkg.dir, 'cdn');
    if (!existsSync(cdn)) continue;
    const { changed, hashes } = syncSri(cdn);
    io.stdout(`SRI ${pkg.name}: ${Object.keys(hashes).length} scripts in cdn/sri.json\n`);
    if (changed.length) {
      io.stdout(
        `  updated ${changed.length} entries the build left stale: ${changed.slice(0, 5).join(', ')}\n`,
      );
    }
  }
}

function pack(io: RunIo, packages: WorkspacePackage[], out: string): PackResult[] {
  const results = packAll(packages, out, io.exec);
  io.stdout(formatPackResults(results));
  if (results.some((r) => r.problems.length)) throw new Error('pack check failed');
  return results;
}

function publishCommand(
  io: RunIo,
  options: { mode: PublishMode; tag?: string; out?: string; sbomDir: string; provenance: boolean },
): number {
  assertCanPublish(io, options.mode);
  const packages = publicPackages(io.root);
  if (!packages.length) throw new Error('no public @heliumui/* packages');
  const version = fixedVersion(packages);
  if (options.mode !== 'dry-run' && version === '0.0.0') {
    throw new Error('version 0.0.0 is the unreleased placeholder; merge a version PR first');
  }
  const tag = options.tag ?? distTag(version, io.env.GITHUB_REF_NAME ?? '');
  io.stdout(
    `Releasing ${packages.length} packages at ${version} under the "${tag}" dist-tag (${options.mode})\n`,
  );

  sri(io, packages);
  const packed = pack(io, packages, outDir(io, options.out));

  const sbomDir = resolve(io.root, options.sbomDir);
  mkdirSync(sbomDir, { recursive: true });
  for (const pkg of packages) {
    const sbom = packageSbom(
      pkg.dir,
      { name: pkg.name, version, license: pkg.manifest.license },
      io.exec,
      { workspaceVersion: version, ...io.sbom },
    );
    writeFileSync(
      join(sbomDir, sbomFileName(pkg.name, version)),
      `${JSON.stringify(sbom, null, 2)}\n`,
    );
  }
  io.stdout(`SBOMs (CycloneDX 1.6) in ${sbomDir}\n`);

  const results = publishAll({
    targets: packed.map((r) => ({ name: r.name, version: r.version, tarball: r.tarball })),
    tag,
    mode: options.mode,
    exec: io.exec,
    log: (line) => io.stdout(`${line}\n`),
    output: io.env.CHANGESETS_OUTPUT,
    provenance: options.provenance,
  });
  summary(io, formatPublishSummary(results, tag));
  return results.some((r) => r.status === 'failed') ? 1 : 0;
}

function statusCommand(io: RunIo): number {
  const packages = publicPackages(io.root);
  const version = packages.length ? fixedVersion(packages) : '';
  let needed = false;
  if (version && version !== '0.0.0') {
    needed = packages.some((pkg) => !isPublished(pkg.name, version, io.exec));
  }
  io.stdout(`version=${version}\nneeded=${needed}\n`);
  if (io.env.GITHUB_OUTPUT)
    appendFileSync(io.env.GITHUB_OUTPUT, `version=${version}\nneeded=${needed}\n`);
  return 0;
}

function snapshotCommand(
  io: RunIo,
  options: { pr?: string; sha?: string; out?: string; versionOnly?: boolean },
): number {
  if (!options.pr || !options.sha) throw new Error('snapshot needs --pr and --sha');
  const version = snapshotVersion(options.pr, options.sha);
  const packages = publicPackages(io.root);
  setVersions(packages, version);
  io.stdout(`Snapshot ${version} (dist-tag ${distTag(version)})\n`);
  // Set the version before the build too, so `UiElement.version` reports the snapshot.
  if (options.versionOnly) return 0;
  sri(io, packages);
  const out = outDir(io, options.out);
  const packed = pack(io, packages, out);
  writeFileSync(
    join(out, 'snapshot.json'),
    `${JSON.stringify({ pr: Number(options.pr), sha: options.sha, version, packages: packed.map((p) => p.name) }, null, 2)}\n`,
  );
  if (io.env.GITHUB_OUTPUT) {
    appendFileSync(io.env.GITHUB_OUTPUT, `version=${version}\ntag=${distTag(version)}\n`);
  }
  return 0;
}

/**
 * Publishes tarballs another job packed. The tarballs came from pull-request code, so this
 * checks what it can before handing them to npm: only `@heliumui/*` names, each once, all at the
 * expected snapshot version, a valid package.json. npm runs with `--ignore-scripts`.
 */
function publishPackedCommand(
  io: RunIo,
  options: { mode: PublishMode; dir?: string; version?: string; tag?: string; provenance: boolean },
): number {
  assertCanPublish(io, options.mode);
  if (!options.dir || !options.version)
    throw new Error('publish-packed needs --dir and --version (or --pr and --sha)');
  if (!isSemver(options.version)) throw new Error(`not a semver version: ${options.version}`);
  const tag = options.tag ?? distTag(options.version);
  if (tag === 'latest') throw new Error('publish-packed never publishes to latest');
  const dir = resolve(io.root, options.dir);
  const tarballs = readdirSync(dir).filter((f) => f.endsWith('.tgz'));
  if (!tarballs.length) throw new Error(`no tarballs in ${dir}`);
  const seen = new Set<string>();
  const targets: (PublishTarget & { manifest: ReturnType<typeof tarballManifest> })[] = [];
  for (const file of tarballs) {
    const manifest = tarballManifest(readTarball(join(dir, file)));
    if (
      !manifest.name?.startsWith(SCOPE) ||
      !/^@heliumui\/[a-z0-9][a-z0-9._-]*$/.test(manifest.name)
    ) {
      throw new Error(`${file}: ${manifest.name} is not an ${SCOPE}* package`);
    }
    if (seen.has(manifest.name)) throw new Error(`${file}: ${manifest.name} appears twice`);
    seen.add(manifest.name);
    if (manifest.version !== options.version) {
      throw new Error(`${file}: version ${manifest.version}, expected ${options.version}`);
    }
    if (manifest.private) throw new Error(`${file}: private package`);
    targets.push({
      name: manifest.name,
      version: manifest.version,
      tarball: join(dir, file),
      manifest,
    });
  }
  const results = publishAll({
    targets: publishOrder(targets),
    tag,
    mode: options.mode,
    exec: io.exec,
    log: (line) => io.stdout(`${line}\n`),
    provenance: options.provenance,
  });
  summary(io, formatPublishSummary(results, tag));
  if (io.env.GITHUB_OUTPUT) {
    appendFileSync(io.env.GITHUB_OUTPUT, `version=${options.version}\ntag=${tag}\n`);
  }
  return results.some((r) => r.status === 'failed') ? 1 : 0;
}
