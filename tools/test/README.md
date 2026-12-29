# test-utils (`tools/test`)

Shared Vitest browser test helpers (TDD §21). Private workspace package named `test-utils`, not published. Packages and apps may list it in `devDependencies` and import it from tests and stories only; `check-deps` rejects it anywhere else.

| Import | What it is |
| --- | --- |
| `test-utils/fixture` | `fixture(template)`: renders a Lit template into a fresh host in `document.body` and resolves with the first element after `updateComplete` |
| `test-utils/keyboard` | `testKeyboardMap(el, map, options?)`: presses every key of an exported keyboard map with real key events and checks each had an effect (or runs `options.expect[key]`) |
| `test-utils/media` | `emulateMedia()`, `emulateForcedColors()`, `withForcedColors()`, `withForcedHighlight()` (also skips engines without `forced-color-adjust`, such as WebKit), `systemColor()`, `highlightPaint()`: forced colours and other media emulation through the `emulateMedia` browser command (`commands.ts`, registered in the root `vitest.config.ts`) |
| `test-utils/target-size` | `targetSizeFailures()`, `findTargets()`, `formatTargetSizeFailures()`: the WCAG 2.5.8 target-size check with the spacing exception (plain DOM; also used by Storybook's preview) |
| `test-utils/setup` | The browser project's setup file: removes every fixture host after each test |

```ts
// packages/components/src/button/button.test.ts (excerpt)
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { expect, test, vi } from 'vitest';

import './define.js';
import { UiButton, buttonKeyboard } from './button.js';

test('keyboard map', async () => {
  const el = await fixture<UiButton>(html`<ui-button>Save</ui-button>`);
  const onClick = vi.fn();
  el.addEventListener('click', onClick);
  await testKeyboardMap(el, buttonKeyboard, {
    expect: {
      Enter: () => expect(onClick).toHaveBeenCalledTimes(1),
      ' ': () => expect(onClick).toHaveBeenCalledTimes(2),
    },
  });
});
```

The helpers' own tests (`*.test.ts` here) run in the Vitest `browser` project: `pnpm vitest --project=browser --browser=chromium tools/test`. Details: [docs/contributing/testing.md](../../docs/contributing/testing.md#helpers-toolstest-package-test-utils).
