// Spike S8 (TDD §21): are component screenshots byte-identical across repeated runs and fresh
// browser processes? Renders ui-button, ui-input and ui-checkbox in light, dark, RTL and forced
// colours and hashes the PNGs. Run: node docs/spikes/scripts/s8-screenshot-determinism.mjs
// Env: S8_LAUNCHES (fresh browser processes, default 3), S8_RUNS (screenshots per launch, 5).
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { launch, open, report } from './harness.mjs';

const launches = Number(process.env.S8_LAUNCHES ?? 3);
const runs = Number(process.env.S8_RUNS ?? 5);
const body = `<script>window.ready = false;</script>
<style>body { margin: 0; padding: 16px; background: var(--ui-color-surface-default, Canvas); }
#root { display: grid; gap: 12px; inline-size: 360px; }</style>
<div id="root" data-testid="story-root">
  <div><ui-button variant="primary">Save</ui-button> <ui-button>Cancel</ui-button> <ui-button disabled>Off</ui-button></div>
  <ui-input label="Email" hint="We never share it." value="ada@example.com"></ui-input>
  <ui-input label="Required" required></ui-input>
  <ui-checkbox label="Checked" checked></ui-checkbox>
  <ui-checkbox label="Indeterminate" indeterminate></ui-checkbox>
  <ui-checkbox label="Unchecked" hint="Help text"></ui-checkbox>
</div>
<script type="module">
  import '@heliumui/ui/button';
  import '@heliumui/ui/input';
  import '@heliumui/ui/checkbox';
  await Promise.all([...document.querySelectorAll('#root *')].map((e) => e.updateComplete));
  document.querySelector('ui-input[required]').reportValidity();
  await document.fonts.ready;
  window.ready = true;
</script>`;

const variants = [
  { name: 'light', theme: 'light' },
  { name: 'dark', theme: 'dark' },
  { name: 'rtl', theme: 'light', rtl: true },
  { name: 'forced-colors', theme: 'light', context: { forcedColors: 'active' } },
  { name: 'light @2x', theme: 'light', context: { deviceScaleFactor: 2 } },
];

/** Chromium flag sets compared: the defaults, and partial raster off (the fix this spike found). */
const configs = {
  default: [],
  'partial raster off': ['--disable-partial-raster'],
};

const results = [];
let version = '';
for (const [config, flags] of Object.entries(configs)) {
  const hashes = new Map(variants.map((v) => [v.name, new Set()]));
  const counts = new Map(variants.map((v) => [v.name, 0]));
  for (let l = 0; l < launches; l++) {
    const browser = await launch(flags);
    version = browser.version();
    for (const v of variants) {
      // A fresh page per variant and launch; several screenshots per page.
      const page = await open(browser, body, {
        theme: v.theme,
        context: { viewport: { width: 400, height: 420 }, ...v.context },
      });
      if (v.rtl) await page.evaluate(() => (document.documentElement.dir = 'rtl'));
      for (let i = 0; i < runs; i++) {
        const png = await page
          .getByTestId('story-root')
          .screenshot({ animations: 'disabled', caret: 'hide' });
        const hash = createHash('sha256').update(png).digest('hex').slice(0, 12);
        const dump = process.env.S8_DUMP; // a directory: writes each distinct PNG
        if (dump && !hashes.get(v.name).has(hash))
          writeFileSync(`${dump}/${config}-${v.name}-${l}-${i}.png`, png);
        hashes.get(v.name).add(hash);
        counts.set(v.name, counts.get(v.name) + 1);
      }
      if (page.errors.length) console.error(v.name, page.errors);
      await page.context().close();
    }
    await browser.close();
  }
  for (const v of variants) {
    results.push({
      check: `${config}: ${v.name}`,
      ok: config === 'default' || hashes.get(v.name).size === 1,
      detail: `${counts.get(v.name)} screenshots, ${hashes.get(v.name).size} distinct`,
    });
  }
}
console.log(`Chromium ${version}, ${launches} launches x ${runs} screenshots per variant`);
// The default flags are reported, not required: the spike shows they are not deterministic.
const ok = report('S8 screenshot determinism (Chromium)', results);
process.exitCode = ok ? 0 : 1;
