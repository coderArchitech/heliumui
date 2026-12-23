/** Fixtures: a tiny workspace on disk, a tar writer and a fake npm/pnpm. */
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

import type { Exec, ExecResult } from '../src/exec.ts';

/** A gzipped ustar archive with every file under `package/`. */
export function makeTarball(files: Record<string, string>): Buffer {
  const blocks: Buffer[] = [];
  for (const [name, content] of Object.entries(files)) {
    const body = Buffer.from(content);
    const header = Buffer.alloc(512);
    header.write(`package/${name}`, 0, 100);
    header.write('0000644\0', 100);
    header.write('0000000\0', 108);
    header.write('0000000\0', 116);
    header.write(`${body.length.toString(8).padStart(11, '0')}\0`, 124);
    header.write('00000000000\0', 136);
    header.write('        ', 148);
    header.write('0', 156);
    header.write('ustar\0', 257);
    header.write('00', 263);
    let sum = 0;
    for (const byte of header) sum += byte;
    header.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148);
    blocks.push(header, body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(blocks));
}

export interface FixturePackage {
  dir: string;
  manifest: Record<string, unknown>;
  files?: Record<string, string>;
}

/** Writes `packages/<dir>/package.json` (+ files) under a new temp root. */
export function workspace(packages: FixturePackage[]): string {
  const root = mkdtempSync(join(tmpdir(), 'release-test-'));
  for (const pkg of packages) {
    const dir = join(root, 'packages', pkg.dir);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'package.json'), `${JSON.stringify(pkg.manifest, null, 2)}\n`);
    for (const [name, content] of Object.entries(pkg.files ?? {})) {
      mkdirSync(join(dir, name, '..'), { recursive: true });
      writeFileSync(join(dir, name), content);
    }
  }
  return root;
}

export const pkg = (
  dir: string,
  name: string,
  extra: Record<string, unknown> = {},
  files: Record<string, string> = { LICENSE: 'MIT', 'dist/index.js': 'export {};' },
): FixturePackage => ({
  dir,
  manifest: { name, version: '1.2.0', license: 'MIT', main: './dist/index.js', ...extra },
  files,
});

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (entry === 'package.json') continue;
    if (statSync(path).isDirectory()) out.push(...listFiles(path));
    else out.push(path);
  }
  return out;
}

export interface Call {
  command: string;
  args: string[];
  cwd?: string;
}

export interface FakeOptions {
  /** `name@version` already on the registry. */
  published?: Set<string>;
  /** Packages that do not exist on the registry at all (E404). */
  missing?: Set<string>;
  /** `npm view` fails with a network error. */
  registryDown?: boolean;
  /** `npm publish` fails for these names. */
  failPublish?: Set<string>;
  /** `pnpm list --prod --json` output per package directory basename. */
  lists?: Record<string, unknown>;
}

/**
 * A fake `pnpm pack` (tarball of the package dir with `workspace:*` turned into the version),
 * `pnpm list`, `npm view` and `npm publish`. Records every call.
 */
export function fakeExec(options: FakeOptions = {}): { exec: Exec; calls: Call[] } {
  const calls: Call[] = [];
  const ok = (stdout = ''): ExecResult => ({ status: 0, stdout, stderr: '' });
  const exec: Exec = (command, args, opts = {}) => {
    calls.push({ command, args, cwd: opts.cwd });
    const [sub] = args;
    if (command === 'pnpm' && sub === 'pack') {
      const dir = opts.cwd!;
      const out = args[args.indexOf('--pack-destination') + 1]!;
      const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
      for (const field of ['dependencies', 'peerDependencies', 'devDependencies']) {
        for (const [dep, range] of Object.entries(manifest[field] ?? {})) {
          if (String(range).startsWith('workspace:')) manifest[field][dep] = manifest.version;
        }
      }
      const files: Record<string, string> = { 'package.json': JSON.stringify(manifest) };
      for (const file of listFiles(dir)) files[relative(dir, file)] = readFileSync(file, 'utf8');
      const name = `${manifest.name.replace(/^@/, '').replace('/', '-')}-${manifest.version}.tgz`;
      writeFileSync(join(out, name), makeTarball(files));
      return ok(name);
    }
    if (command === 'pnpm' && sub === 'list') {
      const base = opts.cwd!.split(/[\\/]/).at(-1)!;
      return ok(JSON.stringify([options.lists?.[base] ?? { dependencies: {} }]));
    }
    if (command === 'npm' && sub === 'view') {
      const spec = args[1]!;
      const name = spec.slice(0, spec.lastIndexOf('@'));
      const version = spec.slice(spec.lastIndexOf('@') + 1);
      if (options.registryDown)
        return { status: 1, stdout: '', stderr: 'npm error code ECONNRESET' };
      if (options.missing?.has(name))
        return { status: 1, stdout: '', stderr: 'npm error code E404\nnpm error 404 Not Found' };
      return ok(options.published?.has(spec) ? JSON.stringify(version) : '');
    }
    if (command === 'npm' && (sub === 'publish' || sub === 'stage')) {
      const tarball = sub === 'stage' ? args[2]! : args[1]!;
      if (
        [...(options.failPublish ?? [])].some((n) =>
          tarball.includes(n.replace(/^@/, '').replace('/', '-')),
        )
      ) {
        return { status: 1, stdout: '', stderr: 'npm error code E403\nnpm error 403 Forbidden' };
      }
      return ok('+ published');
    }
    return { status: 127, stdout: '', stderr: `unexpected command: ${command} ${args.join(' ')}` };
  };
  return { exec, calls };
}
