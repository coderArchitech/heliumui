/**
 * Competitor comparison (TDD §25, R-13, R-14): bundles each component of `src/components.ts`
 * from heliumui, Web Awesome, Shoelace and Material Web with esbuild (minified ESM, theme CSS
 * left out), reports min/gzip/brotli sizes and the median time to create, render and lay out
 * the case's instances (1,000 by default; 100 composites; one grid or page) in Chromium, and
 * compares heliumui with the base branch when `BENCH_BASE_DIR` holds a built checkout of it.
 *
 * Writes `dist/compare.md` (also `$GITHUB_STEP_SUMMARY`, and `COMPARE_REPORT` when set) and
 * `dist/compare.json`. Exits 1 when a heliumui number got worse than on the base (brotli size
 * more than 1% larger, or render more than 5% slower: the median of the paired PR/base ratios
 * is above 1.05 and their 95% confidence interval lies wholly above 1, so noise alone does not
 * fail the job), unless
 * `PERF_REGRESSION_ACCEPTED=true` (the `perf-regression-accepted` PR label). Competitor
 * numbers are report-only.
 *
 * Env: `PW_CHROMIUM_PATH` (Chromium/Chrome binary; default Playwright's), `COMPARE_RUNS`
 * (renders per library and component, default 15), `COMPARE_GATE_RUNS` (renders of the heliumui
 * PR and base builds, default `COMPARE_RUNS`), `COMPARE_ONLY` (comma-separated component
 * names), `BENCH_BASE_DIR`.
 *
 * @module
 */
import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { chromium } from 'playwright';

import { type Impl, heliumuiFrom, impls, median, pairedRatioInterval } from '../../src/impl.ts';
import {
  COMPONENTS,
  type ComponentCase,
  LIBRARIES,
  type LibraryId,
  type Variant,
} from '../src/components.ts';

const COMPARE_DIR = resolve(import.meta.dirname, '..');
const DIST = join(COMPARE_DIR, 'dist');
const INSTANCES = 1000;
const countOf = (c: ComponentCase) => c.count ?? INSTANCES;
const SIZE_TOLERANCE_PCT = 1;
const RENDER_TOLERANCE_PCT = 5;
export const MARKER = '<!-- heliumui-compare -->';

const env = process.env;
const runs = Number(env.COMPARE_RUNS ?? 15);
/**
 * Runs for the heliumui PR/base pairs, which gate the PR (competitor numbers are report-only):
 * extra runs narrow the gate's confidence interval (its width shrinks with the square root of
 * the runs) at a fraction of the cost of measuring every library that often.
 */
const gateRuns = Math.max(runs, Number(env.COMPARE_GATE_RUNS ?? runs));
const only = env.COMPARE_ONLY?.split(',').map((s) => s.trim());

interface Target {
  component: string;
  count: number;
  library: LibraryId;
  /** heliumui only: which checkout. */
  impl?: Impl['id'];
  variant: Variant;
  file: string;
  size?: { min: number; gzip: number; brotli: number };
  times: number[];
}

const pkgVersion = (dir: string) =>
  (JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { version: string }).version;

function versionOf(library: LibraryId, impl?: Impl): string {
  if (library === 'heliumui')
    return `${pkgVersion(join(impl!.root, 'packages/components'))} (${impl!.id})`;
  const pkg = LIBRARIES.find((l) => l.id === library)!.package;
  return pkgVersion(join(COMPARE_DIR, '..', 'node_modules', pkg));
}

async function bundle(target: Target, impl?: Impl): Promise<void> {
  const result = await build({
    stdin: {
      contents: [target.variant.import]
        .flat()
        .map((specifier) => `import ${JSON.stringify(specifier)};\n`)
        .join(''),
      resolveDir: join(COMPARE_DIR, '..'),
      sourcefile: `${target.component}-${target.library}.entry.js`,
    },
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    conditions: ['production'],
    write: false,
    // A component that imports a stylesheet would have it dropped here; none of the measured
    // entries do, and theme CSS is excluded for every library by design.
    loader: { '.css': 'empty' },
    plugins: impl ? [heliumuiFrom(impl.root)] : [],
    logLevel: 'error',
  });
  const code = Buffer.from(result.outputFiles[0]!.contents);
  writeFileSync(target.file, code);
  target.size = {
    min: code.length,
    gzip: gzipSync(code, { level: 9 }).length,
    brotli: brotliCompressSync(code, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length,
  };
}

/** What the page needs to build one sample (`Variant` plus the count). */
type RenderArgs = [
  tag: string,
  text: string | undefined,
  attrs: Record<string, string>,
  html: string | undefined,
  props: Record<string, unknown> | undefined,
  count: number,
];

/** Runs in the page: creates, renders and lays out `count` instances; returns ms. */
async function renderInPage([tag, text, attrs, html, props, count]: RenderArgs) {
  const fill = (s: string, i: number) => s.replaceAll('{i}', String(i));
  const host = document.getElementById('host')!;
  const init = props ? (el: Element) => Object.assign(el, props) : null;
  const template = document.createElement('template');
  await new Promise(requestAnimationFrame);
  const start = performance.now();
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    if (html) {
      // Static markup from compare/src/components.ts, never user input, in a page that only
      // this harness loads; the TDD §26 markup-sink rule is for shipped code.
      // eslint-disable-next-line no-restricted-syntax
      template.innerHTML = fill(html, i);
      const content = document.importNode(template.content, true);
      if (init) content.querySelectorAll(tag).forEach(init);
      fragment.append(content);
    } else {
      const el = document.createElement(tag);
      for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, fill(value, i));
      if (text) el.textContent = fill(text, i);
      init?.(el);
      fragment.append(el);
    }
  }
  host.append(fragment);
  // Every library here is Lit-based: wait for each element's first update, children included.
  await Promise.all(
    [...host.querySelectorAll('*')].map(
      (el) => (el as Element & { updateComplete?: Promise<unknown> }).updateComplete,
    ),
  );
  void document.body.offsetHeight; // style and layout
  await new Promise(requestAnimationFrame);
  const ms = performance.now() - start;
  const measured = host.querySelectorAll(tag);
  const rendered = measured.length === count && !!measured[0]?.shadowRoot?.childElementCount;
  return { ms, rendered };
}

/** Custom elements the instance markup uses, so the page waits until all are defined. */
const tagsOf = (variant: Variant) => [
  ...new Set([
    variant.tag,
    ...[...(variant.html ?? '').matchAll(/<([a-z]+-[a-z0-9-]+)/g)].map((m) => m[1]!),
  ]),
];

const cases: ComponentCase[] = COMPONENTS.filter((c) => !only || only.includes(c.component));
const implList = impls();
rmSync(DIST, { recursive: true, force: true });

const targets: Target[] = [];
for (const c of cases) {
  mkdirSync(join(DIST, c.component), { recursive: true });
  for (const lib of LIBRARIES) {
    const variant = c.variants[lib.id];
    if (!variant) continue;
    for (const impl of lib.id === 'heliumui' ? implList : [undefined]) {
      const key = impl ? `${lib.id}-${impl.id}` : lib.id;
      const target: Target = {
        component: c.component,
        count: countOf(c),
        library: lib.id,
        impl: impl?.id,
        variant,
        file: join(DIST, c.component, `${key}.js`),
        times: [],
      };
      try {
        await bundle(target, impl);
        targets.push(target);
      } catch (error) {
        // e.g. the component does not exist on the base branch yet
        if (impl?.id === 'main')
          console.warn(`skip ${c.component} on main: ${(error as Error).message}`);
        else throw error;
      }
    }
  }
}

const executablePath = env.PW_CHROMIUM_PATH;
const browser = await chromium.launch(
  executablePath ? { executablePath, args: ['--no-sandbox'] } : undefined,
);
const browserVersion = browser.version();
try {
  // Interleave: every run measures each target once. The PR and base builds of a component
  // form one unit and are measured back to back, taking turns going first, so each run gives
  // a PR/base pair measured at the same machine speed (the gate compares these pairs). The
  // units go in a rotating order, so drift in the machine's speed spreads over all libraries
  // instead of favouring one.
  const units: Target[][] = [];
  for (const target of targets) {
    const unit = units.find(
      (u) => u[0]!.component === target.component && u[0]!.library === target.library,
    );
    if (unit) unit.push(target);
    else units.push([target]);
  }
  for (let run = 0; run < gateRuns; run++) {
    for (let k = 0; k < units.length; k++) {
      const unit = units[(k + run) % units.length]!;
      if (run >= runs && unit[0]!.library !== 'heliumui') continue;
      for (const target of run % 2 ? [...unit].reverse() : unit) {
        const page = await browser.newPage();
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.setContent(
          '<!doctype html><html lang="en"><body><div id="host"></div></body></html>',
        );
        await page.addScriptTag({ path: target.file, type: 'module' });
        await page.waitForFunction(
          (tags) => tags.every((tag) => !!customElements.get(tag)),
          tagsOf(target.variant),
          { timeout: 10_000 },
        );
        const { ms, rendered } = await page.evaluate(renderInPage, [
          target.variant.tag,
          target.variant.text,
          target.variant.attrs ?? {},
          target.variant.html,
          target.variant.props,
          target.count,
        ] satisfies RenderArgs);
        await page.close();
        if (errors.length || !rendered) {
          throw new Error(`${target.variant.tag}: ${errors.join('; ') || 'rendered nothing'}`);
        }
        target.times.push(ms);
      }
    }
  }
} finally {
  await browser.close();
}

// ---------------------------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------------------------
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;
const pct = (now: number, base: number) => ((now - base) / base) * 100;
const signed = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;
const find = (component: string, library: LibraryId, impl?: Impl['id']) =>
  targets.find((t) => t.component === component && t.library === library && t.impl === impl);

const regressions: string[] = [];
const label = (c: ComponentCase) =>
  countOf(c) === INSTANCES ? c.component : `${c.component} (×${countOf(c).toLocaleString('en')})`;
const hasMain = implList.some((i) => i.id === 'main');
const accepted = env.PERF_REGRESSION_ACCEPTED === 'true';
const lines = [
  MARKER,
  '## Competitor comparison',
  '',
  `Bundle: esbuild, minified ESM, the component's own module and everything it imports (Lit included), theme CSS excluded. Render: median of ${runs} runs${gateRuns > runs ? ` (${gateRuns} for heliumui, whose PR and base builds are compared)` : ''} of creating, rendering and laying out the instances in Chromium (lower is better; ${INSTANCES.toLocaleString('en')} unless the table says otherwise).${
    hasMain
      ? ` heliumui is compared with the base branch: more than ${SIZE_TOLERANCE_PCT}% larger (brotli) or ${RENDER_TOLERANCE_PCT}% slower fails \`quality-gates\` unless the PR has the \`perf-regression-accepted\` label. Render change: each run measures the PR and base builds back to back; the figure is the median of their ratios, with its 95% confidence interval in brackets, and it is a regression when the median is over +${RENDER_TOLERANCE_PCT}% and the whole interval is above 0%. Competitor numbers are report-only.`
      : ' The base branch has no built heliumui, so there is no change to report yet.'
  }`,
  '',
  '| Component | Library | Version | Min | Gzip | Brotli | Render (median) | vs base |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
];
const json: unknown[] = [];
for (const c of cases) {
  for (const lib of LIBRARIES) {
    const target = find(c.component, lib.id, lib.id === 'heliumui' ? 'pr' : undefined);
    if (!target) {
      lines.push(`| ${label(c)} | ${lib.name} | – | – | – | – | – | |`);
      continue;
    }
    const impl = lib.id === 'heliumui' ? implList[0] : undefined;
    const time = median(target.times);
    let delta = '';
    const base = lib.id === 'heliumui' ? find(c.component, 'heliumui', 'main') : undefined;
    if (base?.size && target.size) {
      const sizeChange = pct(target.size.brotli, base.size.brotli);
      const ratio = pairedRatioInterval(target.times, base.times);
      const timeChange = (ratio.median - 1) * 100;
      const interval = `${signed((ratio.low - 1) * 100)} to ${signed((ratio.high - 1) * 100)}`;
      const bad = [
        sizeChange > SIZE_TOLERANCE_PCT && `size ${signed(sizeChange)}`,
        ratio.median > 1 + RENDER_TOLERANCE_PCT / 100 &&
          ratio.low > 1 &&
          `render ${signed(timeChange)} (95% CI ${interval})`,
      ].filter(Boolean) as string[];
      if (bad.length) regressions.push(`${c.component}: ${bad.join(', ')}`);
      delta = `brotli ${signed(sizeChange)}, render ${signed(timeChange)} (${interval})${bad.length ? ' **regression**' : ''}`;
    }
    const name = lib.id === 'heliumui' ? '**heliumui**' : lib.name;
    lines.push(
      `| ${label(c)} | ${name} | ${versionOf(lib.id, impl)} | ${kb(target.size!.min)} | ${kb(target.size!.gzip)} | ${kb(target.size!.brotli)} | ${time.toFixed(1)} ms | ${delta} |`,
    );
    json.push({
      component: c.component,
      instances: countOf(c),
      library: lib.id,
      version: versionOf(lib.id, impl),
      tag: target.variant.tag,
      size: target.size,
      renderMedianMs: time,
      renderTimesMs: target.times,
      baseline: base
        ? { size: base.size, renderMedianMs: median(base.times), renderTimesMs: base.times }
        : undefined,
    });
  }
}
lines.push('');
const notes = cases.filter((c) => c.note);
if (notes.length) {
  lines.push(...notes.map((c) => `- **${c.component}**: ${c.note}`), '');
}
if (regressions.length) {
  lines.push(
    accepted
      ? `heliumui regressions accepted with the \`perf-regression-accepted\` label: ${regressions.join('; ')}.`
      : `**heliumui got worse than the base:** ${regressions.join('; ')}. Reduce it in this PR, or add the \`perf-regression-accepted\` label with the reason in the description.`,
    '',
  );
}
const ua = `Chromium ${browserVersion}, ${new Date().toISOString().slice(0, 10)}`;
lines.push(`<sub>${ua}. Source: \`apps/benchmarks/compare\` (TDD §25).</sub>`, '');

const report = lines.join('\n');
writeFileSync(join(DIST, 'compare.md'), report);
writeFileSync(join(DIST, 'compare.json'), `${JSON.stringify(json, null, 2)}\n`);
if (env.COMPARE_REPORT) writeFileSync(env.COMPARE_REPORT, report);
if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${report}\n`);
console.log(report);
if (regressions.length && !accepted) process.exitCode = 1;
