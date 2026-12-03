import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { RegistryError, extractFile, fetchPublishedManifest } from '../src/baseline.ts';
import { button, fakeFetch, manifest, tar, tgz } from './helpers.ts';

const REG = 'https://registry.example';
const PACKUMENT = `${REG}/@heliumui%2fui`;
const TARBALL = `${REG}/@heliumui/ui/-/ui-1.2.3.tgz`;
const published = manifest(button());

const packument = (extra: Record<string, unknown> = {}) =>
  Response.json({
    'dist-tags': { latest: '1.2.3', next: '2.0.0-next.0' },
    versions: { '1.2.3': { dist: { tarball: TARBALL }, ...extra } },
  });

describe('extractFile', () => {
  it('finds a file by path, including long PAX paths', () => {
    const long = `package/${'deep/'.repeat(30)}custom-elements.json`;
    const archive = tar([
      { name: 'package/package.json', content: '{}' },
      { name: 'package/custom-elements.json', content: 'manifest' },
      { name: long, content: 'long', pax: true },
    ]);
    assert.equal(extractFile(archive, 'package/custom-elements.json')?.toString(), 'manifest');
    assert.equal(extractFile(archive, long)?.toString(), 'long');
    assert.equal(extractFile(archive, 'package/missing.json'), null);
    assert.equal(extractFile(gunzipSync(tgz([])), 'x'), null);
  });
});

describe('fetchPublishedManifest', () => {
  const tarball = () =>
    new Response(
      tgz([{ name: 'package/custom-elements.json', content: JSON.stringify(published) }]),
    );

  it('downloads the manifest of the dist-tag from the tarball', async () => {
    const result = await fetchPublishedManifest({
      packageName: '@heliumui/ui',
      registry: `${REG}/`,
      fetch: fakeFetch({ [PACKUMENT]: packument(), [TARBALL]: tarball }),
    });
    assert.deepEqual(result, { manifest: published, source: '@heliumui/ui@1.2.3 (npm, latest)' });
  });

  it('follows the package.json customElements field', async () => {
    const result = await fetchPublishedManifest({
      packageName: '@heliumui/ui',
      registry: REG,
      fetch: fakeFetch({
        [PACKUMENT]: packument({ customElements: './dist/cem.json' }),
        [TARBALL]: () =>
          new Response(
            tgz([{ name: 'package/dist/cem.json', content: JSON.stringify(published) }]),
          ),
      }),
    });
    assert.deepEqual(result?.manifest, published);
  });

  it('returns null when nothing is published, the tag is missing or the manifest is absent', async () => {
    const opts = { packageName: '@heliumui/ui', registry: REG };
    assert.equal(await fetchPublishedManifest({ ...opts, fetch: fakeFetch({}) }), null);
    assert.equal(
      await fetchPublishedManifest({
        ...opts,
        tag: 'beta',
        fetch: fakeFetch({ [PACKUMENT]: packument() }),
      }),
      null,
    );
    assert.equal(
      await fetchPublishedManifest({
        ...opts,
        fetch: fakeFetch({
          [PACKUMENT]: packument(),
          [TARBALL]: () => new Response(tgz([{ name: 'package/x', content: '' }])),
        }),
      }),
      null,
    );
  });

  it('throws RegistryError when the registry fails', async () => {
    const opts = { packageName: '@heliumui/ui', registry: REG };
    await assert.rejects(
      fetchPublishedManifest({
        ...opts,
        fetch: fakeFetch({ [PACKUMENT]: new TypeError('fetch failed') }),
      }),
      RegistryError,
    );
    await assert.rejects(
      fetchPublishedManifest({
        ...opts,
        fetch: fakeFetch({ [PACKUMENT]: new Response('', { status: 503 }) }),
      }),
      /503/,
    );
  });
});
