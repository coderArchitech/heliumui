// ui-data-grid through each adapter (React `DataGrid` props + `onUi*`, Angular `[selected]` +
// `(uiSelectionChange)`, Vue `:selected.prop` + `@ui-selection-change`, plain listeners in HTML):
// selection bound both ways, sort, filter and row activation events from user actions only,
// nothing fired when the state is set from code, and the lazily loaded filter row.
import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';

async function open(page: Page) {
  await page.goto('/scenarios/data-grid');
  await expect(page.getByTestId('framework')).toBeVisible();
  const grid = page.getByRole('grid', { name: 'Orders' });
  await expect(grid.getByRole('gridcell', { name: 'Ada 1', exact: true })).toBeVisible();
  return {
    grid,
    row: (name: string) => page.getByRole('checkbox', { name: `Select ${name}` }),
    out: (id: 'selected-value' | 'sort-value' | 'event-log') => page.getByTestId(id),
  };
}

test.describe('ui-data-grid', () => {
  test('selecting a row updates framework state', async ({ page }) => {
    const { row, out } = await open(page);
    await row('Ada 1').check();
    await expect(out('selected-value')).toHaveText('o1');
    await row('Alan 3').check();
    await expect(out('selected-value')).toHaveText('o1,o3');
    await expect(out('event-log')).toHaveText('selection-change selection-change');
    await expect(page.getByRole('row', { name: /Alan 3/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('takes the selection set from code without firing events', async ({ page }) => {
    const { row, out } = await open(page);
    await row('Ada 1').check();
    await page.getByRole('button', { name: 'Select from code' }).click();
    await expect(out('selected-value')).toHaveText('o2');
    await expect(row('Grace 2')).toBeChecked();
    await expect(row('Ada 1')).not.toBeChecked();
    await expect(out('event-log')).toHaveText('selection-change');
  });

  test('"select all" selects every row', async ({ page }) => {
    const { out } = await open(page);
    await page.getByRole('checkbox', { name: 'Select all rows' }).check();
    await expect(out('selected-value')).toHaveText(
      Array.from({ length: 12 }, (_, i) => `o${i + 1}`).join(','),
    );
  });

  test('sorting from a header updates framework state and the order', async ({ page }) => {
    const { grid, out } = await open(page);
    const header = page.getByRole('button', { name: 'Total' });
    await header.click();
    await expect(out('sort-value')).toHaveText('total:asc');
    await expect(grid.getByRole('columnheader', { name: 'Total' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await header.click();
    await expect(out('sort-value')).toHaveText('total:desc');
    await expect(out('event-log')).toHaveText('sort-change:total sort-change:total');
  });

  test('Enter on a cell and a double click fire ui-row-activate', async ({ page }) => {
    const { grid, out } = await open(page);
    await grid.getByRole('gridcell', { name: 'Grace 2', exact: true }).dblclick();
    await expect(out('event-log')).toHaveText('row-activate:o2');
    await grid.getByRole('gridcell', { name: 'Alan 3', exact: true }).click();
    await page.keyboard.press('Enter');
    await expect(out('event-log')).toHaveText('row-activate:o2 row-activate:o3');
  });

  test('the filter row filters the rows and fires ui-filter-change', async ({ page }) => {
    const { grid, out } = await open(page);
    await page.getByRole('searchbox', { name: 'Filter Customer' }).fill('ken');
    await expect(grid.getByRole('gridcell', { name: 'Ken 6', exact: true })).toBeVisible();
    await expect(grid.getByRole('gridcell', { name: 'Ada 1', exact: true })).toBeHidden();
    await expect(out('event-log')).toContainText('filter-change:customer');
    await expect(grid).toHaveAttribute('aria-rowcount', '4');
  });
});
