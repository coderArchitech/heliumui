// Shared harness for the Phase 0 browser spikes (S3, S4, S7, S8): serves the built packages
// to a Playwright Chromium page through an import map, so spike pages import `lit`,
// `@heliumui/core/*` and `@heliumui/ui/*` exactly as an app would, without a bundler.
// Needs `pnpm turbo run build --filter=@heliumui/ui...` first.
// Env: PW_CHROMIUM_PATH (Chromium binary; default Playwright's own).
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';

export const ROOT = resolve(import.meta.dirname, '../../..');
const ORIGIN = 'http://spike.test';
const TYPES = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.json': 'application/json',
};

function importMap() {
  const lit = realpathSync(join(ROOT, 'packages/core/node_modules/lit'));
  const store = dirname(lit);
  const url = (path) => `/@fs${path}`;
  const imports = {
    lit: url(`${lit}/index.js`),
    'lit/': url(`${lit}/`),
    'lit-html': url(`${store}/lit-html/lit-html.js`),
    'lit-html/': url(`${store}/lit-html/`),
    'lit-element/': url(`${store}/lit-element/`),
    '@lit/reactive-element': url(`${store}/@lit/reactive-element/reactive-element.js`),
    '@lit/reactive-element/': url(`${store}/@lit/reactive-element/`),
    '#env': url(join(ROOT, 'packages/core/dist/env.prod.js')),
  };
  for (const [name, dir] of [
    ['@heliumui/core', 'packages/core'],
    ['@heliumui/ui', 'packages/components'],
  ]) {
    const pkg = JSON.parse(readFileSync(join(ROOT, dir, 'package.json'), 'utf8'));
    for (const [key, target] of Object.entries(pkg.exports)) {
      const file = typeof target === 'string' ? target : target.default;
      if (!file?.endsWith('.js')) continue;
      imports[key === '.' ? name : `${name}/${key.slice(2)}`] = url(join(ROOT, dir, file));
    }
  }
  return { imports };
}

/** Launches Chromium. */
export async function launch(args = []) {
  const executablePath = process.env.PW_CHROMIUM_PATH;
  return chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    args: ['--no-sandbox', ...args],
  });
}

/**
 * Opens `body` (HTML; module scripts may import packages by name) in a fresh page and waits for
 * `window.ready` when the page sets it. Returns the page.
 */
export async function open(browser, body, { head = '', theme = 'light', context = {} } = {}) {
  const ctx = await browser.newContext(context);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.errors = errors;
  await page.route(`${ORIGIN}/**`, async (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname);
    if (path === '/') {
      return route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><head><meta charset="utf-8">
<script type="importmap">${JSON.stringify(importMap())}</script>
<link rel="stylesheet" href="/@fs${ROOT}/packages/tokens/dist/${theme}.css">${head}</head>
<body>${body}</body></html>`,
      });
    }
    const file = path.startsWith('/@fs/') ? path.slice(4) : join(ROOT, path);
    try {
      return route.fulfill({
        contentType: TYPES[extname(file)] ?? 'application/octet-stream',
        body: readFileSync(file),
      });
    } catch {
      return route.fulfill({ status: 404, body: 'not found' });
    }
  });
  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(
    () => window.ready !== false && (window.ready ?? true) === true,
    null,
    {
      timeout: 10_000,
    },
  );
  return page;
}

/** Prints a result table and returns whether every row passed. */
export function report(title, rows) {
  console.log(`\n## ${title}\n`);
  console.log('| Check | Result | Detail |\n| --- | --- | --- |');
  for (const r of rows)
    console.log(`| ${r.check} | ${r.ok ? 'pass' : 'FAIL'} | ${r.detail ?? ''} |`);
  return rows.every((r) => r.ok);
}
