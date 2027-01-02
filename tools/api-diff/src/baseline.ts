/**
 * Loads the baseline manifest: from a file, or from the tarball of the last published version
 * on the npm registry (TDD §24).
 *
 * @module
 */
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

import type { Manifest } from './diff.ts';

export interface Baseline {
  manifest: Manifest;
  /** Where it came from, for the report: a file path or `@heliumui/ui@1.2.3 (npm)`. */
  source: string;
}

export interface RegistryOptions {
  packageName: string;
  /** dist-tag to compare against. Default `latest`. */
  tag?: string;
  /** Default `https://registry.npmjs.org`. */
  registry?: string;
  /** Path of the manifest inside the package. Default from the `customElements` field, else `custom-elements.json`. */
  manifestPath?: string;
  /** Injected in tests. */
  fetch?: typeof globalThis.fetch;
}

/** Thrown when the registry cannot be reached or answers with an error other than 404. */
export class RegistryError extends Error {
  override name = 'RegistryError';
}

export async function readManifestFile(path: string): Promise<Baseline> {
  return { manifest: JSON.parse(await readFile(path, 'utf8')) as Manifest, source: path };
}

/**
 * Downloads the manifest of `packageName@tag`. Returns `null` when the package, the tag or the
 * manifest file does not exist (nothing published yet); throws {@link RegistryError} when the
 * registry cannot be reached.
 */
export async function fetchPublishedManifest(options: RegistryOptions): Promise<Baseline | null> {
  const fetchFn = options.fetch ?? globalThis.fetch;
  let registry = options.registry ?? 'https://registry.npmjs.org';
  while (registry.endsWith('/')) registry = registry.slice(0, -1);
  const tag = options.tag ?? 'latest';
  const encoded = options.packageName.replaceAll('/', '%2f');

  const get = async (url: string, accept: string) => {
    let res: Response;
    try {
      res = await fetchFn(url, { headers: { accept } });
    } catch (error) {
      throw new RegistryError(`cannot reach ${url}: ${(error as Error).message}`);
    }
    if (res.status === 404) return null;
    if (!res.ok) throw new RegistryError(`${url} answered ${res.status} ${res.statusText}`);
    return res;
  };

  const packument = await get(`${registry}/${encoded}`, 'application/json');
  if (!packument) return null;
  const doc = (await packument.json()) as {
    'dist-tags'?: Record<string, string>;
    versions?: Record<string, { customElements?: string; dist?: { tarball?: string } }>;
  };
  const version = doc['dist-tags']?.[tag];
  const meta = version ? doc.versions?.[version] : undefined;
  const tarballUrl = meta?.dist?.tarball;
  if (!version || !tarballUrl) return null;

  const tarball = await get(tarballUrl, 'application/octet-stream');
  if (!tarball) return null;
  const manifestPath = (
    options.manifestPath ??
    meta.customElements ??
    'custom-elements.json'
  ).replace(/^\.\//, '');
  const file = extractFile(
    gunzipSync(Buffer.from(await tarball.arrayBuffer())),
    `package/${manifestPath}`,
  );
  if (!file) return null;
  return {
    manifest: JSON.parse(file.toString('utf8')) as Manifest,
    source: `${options.packageName}@${version} (npm, ${tag})`,
  };
}

/**
 * Returns the contents of `path` from an uncompressed tar archive (ustar, with PAX `path`
 * records), or `null`. npm tarballs put every file under `package/`.
 */
export function extractFile(tar: Uint8Array, path: string): Buffer | null {
  const buf = Buffer.from(tar.buffer, tar.byteOffset, tar.byteLength);
  const text = (start: number, length: number) =>
    buf.toString('utf8', start, start + length).replace(/\0.*$/s, '');
  let offset = 0;
  let paxPath: string | undefined;
  while (offset + 512 <= buf.length) {
    const header = buf.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const name = text(offset, 100);
    const prefix = text(offset + 345, 155);
    const size = parseInt(text(offset + 124, 12).trim() || '0', 8);
    const type = String.fromCharCode(header[156] ?? 0);
    const dataStart = offset + 512;
    const data = buf.subarray(dataStart, dataStart + size);
    offset = dataStart + Math.ceil(size / 512) * 512;

    if (type === 'x') {
      // PAX records are `<length> <key>=<value>\n` lines.
      const record = data
        .toString('utf8')
        .split('\n')
        .map((line) => line.slice(line.indexOf(' ') + 1))
        .find((entry) => entry.startsWith('path='));
      paxPath = record?.slice('path='.length);
      continue;
    }
    const fullName = paxPath ?? (prefix ? `${prefix}/${name}` : name);
    paxPath = undefined;
    if ((type === '0' || type === '\0') && fullName === path) return Buffer.from(data);
  }
  return null;
}
