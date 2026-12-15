/**
 * A CycloneDX 1.6 SBOM per published package (TDD §24 step 5), built from the resolved
 * production dependency tree (`pnpm list --prod --json --depth Infinity`) and the licence in
 * each dependency's package.json.
 *
 * The TDD names `cdxgen`. It is a large tool with many transitive dependencies of its own and
 * would have to be fetched at release time; the release only needs the npm dependency graph,
 * which pnpm already resolves, so this small generator replaces it (docs/contributing/releasing.md).
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Exec } from './exec.ts';

export interface PnpmListNode {
  from?: string;
  version: string;
  path?: string;
  resolved?: string;
  dependencies?: Record<string, PnpmListNode>;
}

export interface SbomSubject {
  name: string;
  version: string;
  license?: string;
}

export interface SbomOptions {
  /** ISO timestamp (fixed in tests). */
  timestamp?: string;
  serialNumber?: string;
  /** Version used for `link:` (workspace) dependencies: the fixed group's version. */
  workspaceVersion?: string;
  /** Licence of an installed dependency; defaults to reading `<path>/package.json`. */
  readLicense?: (node: PnpmListNode) => string | undefined;
}

interface Component {
  type: 'library';
  'bom-ref': string;
  name: string;
  group?: string;
  version: string;
  purl: string;
  licenses?: ({ license: { id: string } } | { expression: string })[];
  externalReferences?: { type: 'distribution'; url: string }[];
}

export interface CycloneDx {
  bomFormat: 'CycloneDX';
  specVersion: '1.6';
  serialNumber: string;
  version: 1;
  metadata: {
    timestamp: string;
    tools: { components: { type: 'application'; name: string }[] };
    component: Component;
  };
  components: Component[];
  dependencies: { ref: string; dependsOn: string[] }[];
}

export function purl(name: string, version: string): string {
  const encoded = name.startsWith('@') ? `%40${name.slice(1)}` : name;
  return `pkg:npm/${encoded}@${encodeURIComponent(version)}`;
}

function component(name: string, version: string, license?: string, url?: string): Component {
  const ref = purl(name, version);
  const scoped = /^(@[^/]+)\/(.+)$/.exec(name);
  const c: Component = {
    type: 'library',
    'bom-ref': ref,
    name: scoped ? scoped[2]! : name,
    version,
    purl: ref,
  };
  if (scoped) c.group = scoped[1]!;
  if (license) {
    c.licenses = /\s(OR|AND|WITH)\s|[()]/.test(license)
      ? [{ expression: license }]
      : [{ license: { id: license } }];
  }
  if (url) c.externalReferences = [{ type: 'distribution', url }];
  // Keep a stable key order for readable diffs.
  return c;
}

function defaultLicense(node: PnpmListNode): string | undefined {
  if (!node.path) return undefined;
  try {
    const pkg = JSON.parse(readFileSync(join(node.path, 'package.json'), 'utf8')) as {
      license?: string | { type?: string };
    };
    return typeof pkg.license === 'string' ? pkg.license : pkg.license?.type;
  } catch {
    return undefined;
  }
}

export function buildSbom(
  subject: SbomSubject,
  tree: Record<string, PnpmListNode>,
  options: SbomOptions = {},
): CycloneDx {
  const readLicense = options.readLicense ?? defaultLicense;
  const versionOf = (node: PnpmListNode) =>
    node.version.startsWith('link:') ? (options.workspaceVersion ?? subject.version) : node.version;
  const components = new Map<string, Component>();
  const edges = new Map<string, Set<string>>();
  const root = purl(subject.name, subject.version);
  edges.set(root, new Set());

  const visit = (parent: string, deps: Record<string, PnpmListNode> | undefined) => {
    for (const [name, node] of Object.entries(deps ?? {})) {
      const version = versionOf(node);
      const ref = purl(name, version);
      edges.get(parent)!.add(ref);
      const known = components.has(ref);
      if (!known) {
        components.set(ref, component(name, version, readLicense(node), node.resolved));
        edges.set(ref, new Set());
      }
      // pnpm marks repeats as `deduped` without children; the first visit has them.
      if (node.dependencies) visit(ref, node.dependencies);
    }
  };
  visit(root, tree);

  const sortedRefs = [...components.keys()].sort();
  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.6',
    serialNumber: options.serialNumber ?? `urn:uuid:${randomUUID()}`,
    version: 1,
    metadata: {
      timestamp: options.timestamp ?? new Date().toISOString(),
      tools: { components: [{ type: 'application', name: 'heliumui-release' }] },
      component: component(subject.name, subject.version, subject.license),
    },
    components: sortedRefs.map((ref) => components.get(ref)!),
    dependencies: [root, ...sortedRefs].map((ref) => ({
      ref,
      dependsOn: [...(edges.get(ref) ?? [])].sort(),
    })),
  };
}

/** Runs `pnpm list` in the package directory and builds its SBOM. */
export function packageSbom(
  dir: string,
  subject: SbomSubject,
  exec: Exec,
  options: SbomOptions = {},
): CycloneDx {
  const run = exec('pnpm', ['list', '--prod', '--json', '--depth', 'Infinity'], { cwd: dir });
  if (run.status !== 0) throw new Error(`pnpm list failed in ${dir}: ${run.stderr.trim()}`);
  const [listed] = JSON.parse(run.stdout) as { dependencies?: Record<string, PnpmListNode> }[];
  return buildSbom(subject, listed?.dependencies ?? {}, options);
}

/** `@heliumui/ui` + `1.2.0` → `heliumui-ui-1.2.0.cdx.json` */
export function sbomFileName(name: string, version: string): string {
  return `${name.replace(/^@/, '').replace(/\//g, '-')}-${version}.cdx.json`;
}
