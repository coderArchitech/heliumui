// The overlays scenario through each framework: ui-popover with `open` bound to framework state
// (React `open` + `onUiOpen`/`onUiClose`, Angular `[open]` + `(uiOpen)`/`(uiClose)`, Vue
// `:open` + `@ui-open`/`@ui-close`, plain listeners in HTML). Events only on user actions, the
// state follows every close, opening from code fires nothing, focus returns to the trigger.
import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';

async function open(page: Page) {
  await page.goto('/scenarios/overlays');
  await expect(page.getByTestId('framework')).toBeVisible();
  const trigger = page.getByRole('button', { name: 'Filters' });
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  return {
    trigger,
    dialog: page.getByRole('dialog', { name: 'Filters' }),
    out: (id: 'popover-open' | 'event-log') => page.getByTestId(id),
  };
}

test.describe('ui-popover', () => {
  test('opens from the trigger and updates framework state', async ({ page }) => {
    const { trigger, dialog, out } = await open(page);
    await expect(dialog).toBeHidden();
    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(out('popover-open')).toHaveText('true');
    await expect(out('event-log')).toHaveText('ui-open');
  });

  test('Escape closes it, returns focus and updates the state', async ({ page }) => {
    const { trigger, dialog, out } = await open(page);
    await trigger.click();
    await expect(dialog).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(out('popover-open')).toHaveText('false');
    await expect(out('event-log')).toHaveText('ui-open ui-close:escape');
  });

  test('a click outside closes it as a light dismiss', async ({ page }) => {
    const { trigger, dialog, out } = await open(page);
    await trigger.click();
    await expect(dialog).toBeVisible();
    await page.getByRole('heading', { name: 'Overlays' }).click();
    await expect(dialog).toBeHidden();
    await expect(out('popover-open')).toHaveText('false');
    await expect(out('event-log')).toHaveText('ui-open ui-close:light-dismiss');
  });

  test('opens and closes from framework state without events', async ({ page }) => {
    const { trigger, dialog, out } = await open(page);
    await page.getByRole('button', { name: 'Open from code' }).click();
    await expect(dialog).toBeVisible();
    await expect(out('popover-open')).toHaveText('true');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(dialog).toBeHidden();
    await expect(out('popover-open')).toHaveText('false');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(out('event-log')).toBeEmpty();
  });
});

test.describe('ui-tooltip', () => {
  test('describes its trigger without naming it', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const exportButton = page.getByRole('button', { name: 'Export' });
    await expect(exportButton).toHaveAccessibleName('Export');
    await expect(exportButton).toHaveAccessibleDescription('Download the table as CSV');
  });

  test('shows on hover and hides when the pointer leaves', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const tooltip = page.getByRole('tooltip');
    await page.getByRole('button', { name: 'Export' }).hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toHaveText('Download the table as CSV');
    await page.getByRole('heading', { name: 'Overlays' }).hover();
    await expect(tooltip).toBeHidden();
    await expect(page.getByTestId('event-log')).toHaveText('tooltip-open tooltip-close:pointer');
  });

  test('shows on keyboard focus and hides on Escape, keeping focus', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const exportButton = page.getByRole('button', { name: 'Export' });
    await page.getByRole('button', { name: 'Open from code' }).focus();
    await page.keyboard.press('Tab');
    await expect(exportButton).toBeFocused();
    await expect(page.getByRole('tooltip')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toBeHidden();
    await expect(exportButton).toBeFocused();
    await expect(page.getByTestId('event-log')).toHaveText('tooltip-open tooltip-close:escape');
  });
});
