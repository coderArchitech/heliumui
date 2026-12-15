// The overlays scenario through each framework: ui-popover with `open` bound to framework state
// (React `open` + `onUiOpen`/`onUiClose`, Angular `[open]` + `(uiOpen)`/`(uiClose)`, Vue
// `:open` + `@ui-open`/`@ui-close`, plain listeners in HTML). Events only on user actions, the
// state follows every close, opening from code fires nothing, focus returns to the trigger.
// ui-menu: opening, picking, a checkbox item bound to framework state, a submenu, focus return.
// ui-dialog: `open` bound to framework state, focus in and back, Escape and the close button
// update the state, closing from state fires nothing; confirm() resolves from its buttons.
// ui-drawer (non-modal): `open` bound to framework state, focus in and back, the page stays
// usable, Escape and the close button update the state, closing from state fires nothing.
// ui-toast: toast() with an action that updates framework state, announced politely; a toast
// shown from an open modal dialog sits above it and takes real clicks (spike S4).
// ui-alert with `hidden` bound to framework state: dismissing fires `ui-close` and hides it.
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
    out: (id: 'popover-open' | 'alert-shown' | 'event-log') => page.getByTestId(id),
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

test.describe('ui-menu', () => {
  test('picks an item, closes and returns focus to the trigger', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const trigger = page.getByRole('button', { name: 'Actions' });
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await trigger.click();
    const menu = page.getByRole('menu', { name: 'Actions' });
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.getByTestId('event-log')).toHaveText('menu-select:rename');
  });

  test('a checkbox item updates framework state, which checks it again', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const trigger = page.getByRole('button', { name: 'Actions' });
    await trigger.click();
    const grid = page.getByRole('menuitemcheckbox', { name: 'Show grid' });
    await expect(grid).toHaveAttribute('aria-checked', 'false');
    await grid.click();
    await expect(page.getByTestId('grid-shown')).toHaveText('true');
    await trigger.click();
    await expect(grid).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press(' ');
    await expect(grid).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByTestId('grid-shown')).toHaveText('false');
    await expect(page.getByRole('menu', { name: 'Actions' })).toBeVisible(); // Space keeps it open
    await expect(page.getByTestId('event-log')).toHaveText('menu-select:grid menu-select:grid');
  });

  test('opens a submenu with the keyboard and picks from it', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const trigger = page.getByRole('button', { name: 'Actions' });
    await trigger.focus();
    await page.keyboard.press('ArrowUp');
    const share = page.getByRole('menuitem', { name: 'Share' });
    await expect(share).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(share).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('menuitem', { name: 'Email' })).toBeFocused();
    await page.keyboard.press('c');
    await expect(page.getByRole('menuitem', { name: 'Copy link' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu', { name: 'Actions' })).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.getByTestId('event-log')).toHaveText('menu-select:link');
  });
});

test.describe('ui-dialog', () => {
  test('opens from framework state, focuses the field and Escape closes it', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const opener = page.getByRole('button', { name: 'Edit profile' });
    const dialog = page.getByRole('dialog', { name: 'Edit profile' });
    await opener.click();
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('dialog-open')).toHaveText('true');
    await expect(page.getByRole('textbox', { name: 'Display name' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(page.getByTestId('dialog-open')).toHaveText('false');
    await expect(page.getByTestId('event-log')).toHaveText('dialog-close:escape');
  });

  test('the close button fires ui-close; closing from state fires nothing', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const opener = page.getByRole('button', { name: 'Edit profile' });
    const dialog = page.getByRole('dialog', { name: 'Edit profile' });
    await opener.click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('dialog-open')).toHaveText('false');
    await expect(page.getByTestId('event-log')).toBeEmpty();
    await opener.click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('dialog-open')).toHaveText('false');
    await expect(page.getByTestId('event-log')).toHaveText('dialog-close:close-button');
  });

  test('confirm() resolves true from its confirm button and false from Cancel', async ({
    page,
  }) => {
    await page.goto('/scenarios/overlays');
    const trigger = page.getByRole('button', { name: 'Delete project' });
    const dialog = page.getByRole('alertdialog', { name: 'Delete project?' });
    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(page.getByText('You cannot undo this.')).toBeVisible();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('confirm-result')).toHaveText('true');
    await trigger.click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByTestId('confirm-result')).toHaveText('false');
    await expect(trigger).toBeFocused();
  });
});

test.describe('ui-drawer', () => {
  test('opens from framework state as a non-modal drawer; Escape closes it', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const opener = page.getByRole('button', { name: 'Order details' });
    const drawer = page.getByRole('dialog', { name: 'Order details' });
    await expect(drawer).toBeHidden();
    await opener.click();
    await expect(drawer).toBeVisible();
    await expect(page.getByTestId('drawer-open')).toHaveText('true');
    await expect(page.getByRole('checkbox', { name: 'Gift wrap' })).toBeFocused();
    // Non-modal: the page behind stays usable.
    await page.getByRole('button', { name: 'Show alert' }).focus();
    await expect(page.getByRole('button', { name: 'Show alert' })).toBeFocused();
    await page.getByRole('checkbox', { name: 'Gift wrap' }).focus();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(page.getByTestId('drawer-open')).toHaveText('false');
    await expect(page.getByTestId('event-log')).toHaveText('drawer-close:escape');
  });

  test('the close button fires ui-close; closing from state fires nothing', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    const opener = page.getByRole('button', { name: 'Order details' });
    const drawer = page.getByRole('dialog', { name: 'Order details' });
    await opener.click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByTestId('drawer-open')).toHaveText('false');
    await expect(page.getByTestId('event-log')).toBeEmpty();
    await opener.click();
    await drawer.getByRole('button', { name: 'Close' }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByTestId('drawer-open')).toHaveText('false');
    await expect(page.getByTestId('event-log')).toHaveText('drawer-close:close-button');
  });
});

test.describe('ui-toast', () => {
  test('toast() shows an action toast that updates framework state', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    await expect(page.getByTestId('framework')).toBeVisible();
    await page.getByRole('button', { name: 'Archive project' }).click();
    const item = page.locator('ui-toast').filter({ hasText: 'Project archived' });
    await expect(item).toBeVisible();
    await expect(page.getByRole('region', { name: 'Notifications' })).toBeVisible();
    // The toast was announced through the polite live region.
    await expect(page.locator('[data-ui-announcer="polite"]')).toHaveText('Project archived');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(item).toHaveCount(0);
    await expect(page.getByTestId('toast-result')).toHaveText('undo');
  });

  test('a toast shown from an open dialog is above it and usable', async ({ page }) => {
    await page.goto('/scenarios/overlays');
    await page.getByRole('button', { name: 'Edit profile' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit profile' });
    await expect(dialog).toBeVisible();
    await page.getByRole('button', { name: 'Save draft' }).click();
    const item = page.locator('ui-toast').filter({ hasText: 'Draft saved' });
    await expect(item).toBeVisible();
    // A real click at the toast's position: it would hit the dialog's backdrop if the toast
    // were below the modal, or do nothing if it were inert.
    await item.getByRole('button', { name: 'Close' }).click();
    await expect(item).toHaveCount(0);
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('dialog-open')).toHaveText('true');
  });
});

test.describe('ui-alert', () => {
  test('dismissing hides it and updates framework state; showing again fires nothing', async ({
    page,
  }) => {
    const { out } = await open(page);
    const alert = page.getByRole('alert').filter({ hasText: 'Export failed' });
    await expect(alert).toBeVisible();
    await expect(page.getByText('The server did not answer.')).toBeVisible(); // slotted into the live region
    await expect(out('alert-shown')).toHaveText('true');
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(alert).toBeHidden();
    await expect(page.getByText('The server did not answer.')).toBeHidden();
    await expect(out('alert-shown')).toHaveText('false');
    await expect(out('event-log')).toHaveText('alert-close');
    await page.getByRole('button', { name: 'Show alert' }).click();
    await expect(alert).toBeVisible();
    await expect(out('alert-shown')).toHaveText('true');
    await expect(out('event-log')).toHaveText('alert-close');
  });
});
