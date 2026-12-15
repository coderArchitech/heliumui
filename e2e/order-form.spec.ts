// The order form scenario through each adapter: ui-combobox, ui-number-input, ui-file-upload,
// ui-multi-select and ui-segmented-control as React controlled components, with Angular Reactive
// Forms (UiTextValueAccessor, UiNumberValueAccessor, UiFileValueAccessor, UiMultiValueAccessor,
// UiSelectValueAccessor), Vue
// v-model (an array for the multi-select) and plain listeners in HTML. Files come from the real file chooser and from a drop. Filtering and picking by
// keyboard and pointer, typing and stepping a number in the locale format, value binding both
// ways, events only on user input, focus staying in the text field, required and range
// validation, FormData on submit and reset.
import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';

const open = async (page: Page) => {
  await page.goto('/scenarios/order-form');
  await expect(page.getByTestId('framework')).toBeVisible();
  const country = page.getByRole('combobox', { name: 'Country' });
  await expect(country).toBeVisible();
  return { country, out: (id: string) => page.getByTestId(id) };
};

test.describe('ui-combobox in a form', () => {
  test('filters as the user types and picks the first match with Enter', async ({ page }) => {
    const { country, out } = await open(page);
    await country.fill('ger');
    await expect(page.getByRole('option')).toHaveText(['Germany']);
    await expect(country).toHaveAttribute('aria-expanded', 'true');
    await expect(out('country-value')).toBeEmpty(); // typing alone changes nothing
    await country.press('Enter');
    await expect(country).toHaveValue('Germany');
    await expect(country).toHaveAttribute('aria-expanded', 'false');
    await expect(country).toBeFocused();
    await expect(out('country-value')).toHaveText('de');
    await expect(out('event-log')).toHaveText('input:country change:country');
  });

  test('opens with ArrowDown and moves the active option', async ({ page }) => {
    const { country, out } = await open(page);
    await country.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(country).toHaveAttribute('aria-activedescendant', 'o1');
    await page.keyboard.press('Enter');
    await expect(out('country-value')).toHaveText('de');
    await expect(country).toBeFocused();
  });

  test('picks an option with the pointer', async ({ page }) => {
    const { country, out } = await open(page);
    await country.click();
    await page.getByRole('option', { name: 'France' }).click();
    await expect(country).toHaveValue('France');
    await expect(out('country-value')).toHaveText('fr');
    await expect(out('event-log')).toHaveText('input:country change:country');
  });

  test('takes a value set from code without firing events', async ({ page }) => {
    const { country, out } = await open(page);
    await page.getByRole('button', { name: 'Fill from code' }).click();
    await expect(country).toHaveValue('Greece');
    await expect(out('country-value')).toHaveText('gr');
    await expect(out('event-log')).toBeEmpty();
  });

  test('is required after a submit attempt and submits the value', async ({ page }) => {
    const { country, out } = await open(page);
    await expect(country).toHaveAttribute('aria-invalid', 'false');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(country).toHaveAttribute('aria-invalid', 'true');
    await expect(out('form-result')).toBeEmpty();
    await country.fill('aus');
    await country.press('Enter');
    await expect(country).toHaveAttribute('aria-invalid', 'false');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(out('form-result')).toHaveText('country=at&quantity=');
  });

  test('reset clears the control and the framework state', async ({ page }) => {
    const { country, out } = await open(page);
    await country.fill('fra');
    await country.press('Enter');
    await expect(out('country-value')).toHaveText('fr');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(country).toHaveValue('');
    await expect(out('country-value')).toBeEmpty();
  });
});

test.describe('ui-number-input in a form', () => {
  const quantityOf = (page: Page) => page.getByRole('spinbutton', { name: 'Quantity' });

  test('binds typed text, the step keys and the stepper buttons', async ({ page }) => {
    const { out } = await open(page);
    const quantity = quantityOf(page);
    await quantity.fill('12');
    await expect(out('quantity-value')).toHaveText('12');
    await expect(out('event-log')).toHaveText('input:quantity');
    await quantity.press('ArrowUp');
    await expect(out('quantity-value')).toHaveText('13');
    await quantity.press('PageDown');
    await expect(out('quantity-value')).toHaveText('3');
    await page.getByRole('button', { name: 'Increase' }).click();
    await expect(out('quantity-value')).toHaveText('4');
    await expect(quantity).toBeFocused();
    await quantity.press('End');
    await expect(quantity).toHaveValue('99');
    await expect(page.getByRole('button', { name: 'Increase' })).toBeDisabled();
    await expect(out('event-log')).toHaveText(
      'input:quantity input:quantity change:quantity input:quantity change:quantity' +
        ' input:quantity change:quantity input:quantity change:quantity',
    );
  });

  test('reads and shows the number in the locale format', async ({ page }) => {
    const { out } = await open(page);
    const quantity = quantityOf(page);
    await page.getByRole('button', { name: 'Fill from code' }).click();
    await quantity.fill('1,5');
    await expect(out('quantity-value')).toHaveText('15'); // `,` groups in en-US
    await quantity.press('Tab');
    await expect(quantity).toHaveValue('15');
    await quantity.fill('7.5');
    await quantity.press('Enter');
    await expect(out('quantity-value')).toHaveText('7.5');
    await expect(out('event-log')).toHaveText(
      'input:quantity change:quantity input:quantity change:quantity',
    );
  });

  test('takes a value set from code without firing events', async ({ page }) => {
    const { out } = await open(page);
    await page.getByRole('button', { name: 'Fill from code' }).click();
    await expect(quantityOf(page)).toHaveValue('5');
    await expect(quantityOf(page)).toHaveAttribute('aria-valuenow', '5');
    await expect(out('quantity-value')).toHaveText('5');
    await expect(out('event-log')).toBeEmpty();
  });

  test('blocks submit out of range and submits the number', async ({ page }) => {
    const { out } = await open(page);
    const quantity = quantityOf(page);
    await page.getByRole('button', { name: 'Fill from code' }).click();
    await quantity.fill('150');
    // Leave the field first: the error appearing on blur moves the Submit button down, so a
    // click straight from the field would end its press elsewhere (as for every field).
    await quantity.press('Tab');
    await expect(quantity).toHaveAttribute('aria-invalid', 'true');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(quantity).toBeFocused();
    await expect(out('form-result')).toBeEmpty();
    await quantity.fill('abc');
    await quantity.press('Tab');
    await expect(page.getByText('Enter a number.')).toBeVisible();
    await quantity.fill('1500');
    await quantity.press('ArrowDown'); // one step down, kept within the maximum
    await expect(quantity).toHaveValue('99');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(out('form-result')).toHaveText(
      'country=gr&quantity=99&attachments=order.pdf&tags=gift&tags=fragile&delivery=express',
    );
  });

  test('reset clears the field and the framework state', async ({ page }) => {
    const { out } = await open(page);
    await quantityOf(page).fill('7');
    await expect(out('quantity-value')).toHaveText('7');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(quantityOf(page)).toHaveValue('');
    await expect(out('quantity-value')).toBeEmpty();
  });
});

test.describe('ui-file-upload in a form', () => {
  const zoneOf = (page: Page) =>
    page.getByRole('button', { name: 'Attachments Drop files here or browse' });
  const pdf = (name: string, size = 100) => ({
    name,
    mimeType: 'application/pdf',
    buffer: Buffer.alloc(size, 37),
  });

  /** Clicks the drop zone and chooses `files` in the real file chooser. */
  const choose = async (page: Page, ...files: ReturnType<typeof pdf>[]) => {
    const chooser = page.waitForEvent('filechooser');
    await zoneOf(page).click();
    await (await chooser).setFiles(files);
  };

  test('chooses files with the picker and binds them', async ({ page }) => {
    const { out } = await open(page);
    await choose(page, pdf('a.pdf'), {
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hi'),
    });
    await expect(out('attachments-value')).toHaveText('a.pdf,notes.txt');
    await expect(out('event-log')).toHaveText('input:attachments change:attachments');
    await expect(page.getByRole('list', { name: 'Attachments' }).getByRole('listitem')).toHaveCount(
      2,
    );
    await expect(page.getByRole('button', { name: 'Remove notes.txt' })).toBeVisible();
  });

  test('lists files that accept or max-size rule out, without binding them', async ({ page }) => {
    const { out } = await open(page);
    await choose(
      page,
      { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('png') },
      pdf('big.pdf', 1_000_001),
    );
    const list = page.getByRole('list', { name: 'Attachments' });
    await expect(list.getByRole('listitem').filter({ hasText: 'photo.png' })).toContainText(
      'File type not allowed',
    );
    await expect(list.getByRole('listitem').filter({ hasText: 'big.pdf' })).toContainText(
      'Larger than 1 MB',
    );
    await expect(out('attachments-value')).toBeEmpty();
    await expect(out('event-log')).toBeEmpty();
  });

  test('takes dropped files; Remove unbinds them and moves focus', async ({ page }) => {
    const { out } = await open(page);
    const dataTransfer = await page.evaluateHandle(() => {
      const dt = new DataTransfer();
      dt.items.add(new File(['%PDF'], 'dropped.pdf', { type: 'application/pdf' }));
      return dt;
    });
    const zone = page.locator('ui-file-upload [part="field"]');
    await zone.dispatchEvent('dragenter', { dataTransfer });
    await zone.dispatchEvent('drop', { dataTransfer });
    await expect(out('attachments-value')).toHaveText('dropped.pdf');
    await page.getByRole('button', { name: 'Remove dropped.pdf' }).click();
    await expect(out('attachments-value')).toBeEmpty();
    await expect(zoneOf(page)).toBeFocused();
    await expect(out('event-log')).toHaveText(
      'input:attachments change:attachments input:attachments change:attachments',
    );
  });

  test('takes files set from code without firing events', async ({ page }) => {
    const { out } = await open(page);
    await page.getByRole('button', { name: 'Fill from code' }).click();
    await expect(page.getByRole('button', { name: 'Remove order.pdf' })).toBeVisible();
    await expect(out('attachments-value')).toHaveText('order.pdf');
    await expect(out('event-log')).toBeEmpty();
  });

  test('submits the files under name and reset clears them', async ({ page }) => {
    const { country, out } = await open(page);
    await country.fill('aus');
    await country.press('Enter');
    await choose(page, pdf('a.pdf'), pdf('b.pdf'));
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(out('form-result')).toHaveText(
      'country=at&quantity=&attachments=a.pdf&attachments=b.pdf',
    );
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.getByRole('list', { name: 'Attachments' })).toHaveCount(0);
    await expect(out('attachments-value')).toBeEmpty();
  });
});

test.describe('ui-multi-select in a form', () => {
  const tagsOf = (page: Page) => page.getByRole('combobox', { name: 'Tags' });
  const chips = (page: Page) => page.locator('ui-multi-select .chip-text');

  test('picks several values with Enter; the list stays open and focus stays in the field', async ({
    page,
  }) => {
    const { out } = await open(page);
    const tags = tagsOf(page);
    await tags.fill('gi');
    await expect(out('tags-value')).toBeEmpty(); // typing alone changes nothing
    await tags.press('Enter');
    await expect(out('tags-value')).toHaveText('gift');
    await expect(tags).toHaveAttribute('aria-expanded', 'true');
    await expect(tags).toHaveValue('');
    await expect(tags).toBeFocused();
    await tags.fill('fra');
    await tags.press('Enter');
    await expect(out('tags-value')).toHaveText('gift,fragile');
    await expect(chips(page)).toHaveText(['Gift wrap', 'Fragile']);
    await expect(page.getByRole('listbox', { name: 'Tags' })).toHaveAttribute(
      'aria-multiselectable',
      'true',
    );
    await expect(out('event-log')).toHaveText('input:tags change:tags input:tags change:tags');
  });

  test('toggles options with the pointer and removes chips', async ({ page }) => {
    const { out } = await open(page);
    const tags = tagsOf(page);
    await tags.click();
    await page.getByRole('option', { name: 'Express' }).click();
    await page.getByRole('option', { name: 'Gift wrap' }).click();
    await expect(out('tags-value')).toHaveText('express,gift');
    await page.getByRole('option', { name: 'Express' }).click(); // deselects
    await expect(out('tags-value')).toHaveText('gift');
    await tags.press('Escape');
    await page.getByRole('button', { name: 'Remove Gift wrap' }).click();
    await expect(out('tags-value')).toBeEmpty();
    await expect(tags).toBeFocused();
    await expect(out('event-log')).toHaveText(
      'input:tags change:tags input:tags change:tags input:tags change:tags input:tags change:tags',
    );
  });

  test('Backspace in the empty field removes the last chip', async ({ page }) => {
    const { out } = await open(page);
    const tags = tagsOf(page);
    await tags.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter'); // Gift wrap
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter'); // Express
    await expect(out('tags-value')).toHaveText('gift,express');
    await page.keyboard.press('Backspace');
    await expect(out('tags-value')).toHaveText('gift');
    await expect(chips(page)).toHaveText(['Gift wrap']);
  });

  test('takes values set from code without firing events', async ({ page }) => {
    const { out } = await open(page);
    await page.getByRole('button', { name: 'Fill from code' }).click();
    await expect(chips(page)).toHaveText(['Gift wrap', 'Fragile']);
    await expect(page.getByRole('button', { name: 'Remove Fragile' })).toBeAttached();
    await expect(out('tags-value')).toHaveText('gift,fragile');
    await expect(out('event-log')).toBeEmpty();
  });

  test('submits one FormData entry per value; reset clears the chips and the framework state', async ({
    page,
  }) => {
    const { country, out } = await open(page);
    await country.fill('aus');
    await country.press('Enter');
    const tags = tagsOf(page);
    await tags.fill('exp');
    await tags.press('Enter');
    await tags.fill('fra');
    await tags.press('Enter');
    await tags.press('Escape');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(out('form-result')).toHaveText('country=at&quantity=&tags=express&tags=fragile');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(chips(page)).toHaveCount(0);
    await expect(out('tags-value')).toBeEmpty();
  });
});

test.describe('ui-segmented-control in a form', () => {
  const segment = (page: Page, name: string) => page.getByRole('radio', { name });

  test('checks a segment with the pointer and binds its value', async ({ page }) => {
    const { out } = await open(page);
    await expect(page.getByRole('radiogroup', { name: 'Delivery' })).toBeVisible();
    await expect(segment(page, 'Standard')).toHaveAttribute('aria-checked', 'false');
    await segment(page, 'Express').click();
    await expect(segment(page, 'Express')).toHaveAttribute('aria-checked', 'true');
    await expect(out('delivery-value')).toHaveText('express');
    await expect(out('event-log')).toHaveText('input:delivery change:delivery');
    await segment(page, 'Express').click(); // already checked: nothing
    await expect(out('event-log')).toHaveText('input:delivery change:delivery');
  });

  test('is one tab stop; the arrow keys move, check and wrap', async ({ page }) => {
    const { out } = await open(page);
    await segment(page, 'Standard').click();
    await expect(segment(page, 'Standard')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(segment(page, 'Express')).toBeFocused();
    await expect(out('delivery-value')).toHaveText('express');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(segment(page, 'Pickup')).toBeFocused();
    await expect(out('delivery-value')).toHaveText('pickup');
    await expect(segment(page, 'Standard')).toHaveAttribute('tabindex', '-1');
    await expect(segment(page, 'Pickup')).toHaveAttribute('tabindex', '0');
    await expect(out('event-log')).toHaveText(
      'input:delivery change:delivery input:delivery change:delivery' +
        ' input:delivery change:delivery input:delivery change:delivery',
    );
  });

  test('takes a value set from code without firing events', async ({ page }) => {
    const { out } = await open(page);
    await page.getByRole('button', { name: 'Fill from code' }).click();
    await expect(segment(page, 'Express')).toHaveAttribute('aria-checked', 'true');
    await expect(out('delivery-value')).toHaveText('express');
    await expect(out('event-log')).toBeEmpty();
  });

  test('submits the checked value; reset clears it and the framework state', async ({ page }) => {
    const { country, out } = await open(page);
    await country.fill('aus');
    await country.press('Enter');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(out('form-result')).toHaveText('country=at&quantity='); // nothing checked yet
    await segment(page, 'Pickup').click();
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(out('form-result')).toHaveText('country=at&quantity=&delivery=pickup');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(segment(page, 'Pickup')).toHaveAttribute('aria-checked', 'false');
    await expect(out('delivery-value')).toBeEmpty();
  });
});
