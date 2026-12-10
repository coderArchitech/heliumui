// The date form scenario through each adapter: ui-date-picker and ui-date-range-picker as React
// controlled components, with Angular Reactive Forms (UiSelectValueAccessor), Vue v-model and
// plain listeners in HTML. Typing in the locale's order and picking from the calendar, ranges
// and presets, value binding both ways, events only on user input, focus, required/min
// validation, FormData on submit and form reset.
import { expect, test } from './fixtures.ts';

test.describe('ui-date-picker in a form', () => {
  test('commits a typed date on Enter and updates framework state', async ({ dates }) => {
    await dates.start.fill('11/26/2026');
    await expect(dates.out('start-value')).toBeEmpty(); // a draft until committed
    await dates.start.press('Enter');
    await expect(dates.out('start-value')).toHaveText('2026-11-26');
    await expect(dates.start).toHaveValue('11/26/2026');
    await expect(dates.start).toBeFocused();
    await expect(dates.out('event-log')).toHaveText('input:start change:start');
  });

  test('commits a typed date on blur', async ({ dates }) => {
    await dates.start.fill('2/3/2026');
    await dates.start.blur();
    await expect(dates.out('start-value')).toHaveText('2026-02-03');
    await expect(dates.start).toHaveValue('02/03/2026');
  });

  test('picks a date from the calendar with the pointer', async ({ dates }) => {
    await dates.fill.click();
    await dates.toggle.click();
    await expect(dates.dialog).toBeVisible();
    await expect(dates.toggle).toHaveAttribute('aria-expanded', 'true');
    await dates.day('Friday, November 27, 2026').click();
    await expect(dates.dialog).toBeHidden();
    await expect(dates.out('start-value')).toHaveText('2026-11-27');
    await expect(dates.start).toHaveValue('11/27/2026');
    await expect(dates.out('event-log')).toHaveText('input:start change:start');
  });

  test('opens with ArrowDown, moves by day and week, picks with Enter', async ({ dates }) => {
    await dates.fill.click();
    await dates.start.focus();
    await dates.page.keyboard.press('ArrowDown');
    const active = dates.day('Thursday, November 26, 2026');
    await expect(active).toBeFocused();
    await expect(active).toHaveAttribute('aria-selected', 'true');
    await dates.page.keyboard.press('ArrowRight');
    await dates.page.keyboard.press('ArrowDown');
    await expect(dates.day('Friday, December 4, 2026')).toBeFocused();
    await dates.page.keyboard.press('Enter');
    await expect(dates.dialog).toBeHidden();
    await expect(dates.start).toBeFocused(); // focus returns to the text input
    await expect(dates.out('start-value')).toHaveText('2026-12-04');
    await expect(dates.out('event-log')).toHaveText('input:start change:start');
  });

  test('closes on Escape without changing the value', async ({ dates }) => {
    await dates.fill.click();
    await dates.toggle.click();
    await dates.page.keyboard.press('ArrowLeft');
    await dates.page.keyboard.press('Escape');
    await expect(dates.dialog).toBeHidden();
    await expect(dates.toggle).toBeFocused();
    await expect(dates.out('start-value')).toHaveText('2026-11-26');
    await expect(dates.out('event-log')).toBeEmpty();
  });

  test('takes a value set from code without firing events', async ({ dates }) => {
    await dates.fill.click();
    await expect(dates.start).toHaveValue('11/26/2026');
    await expect(dates.out('start-value')).toHaveText('2026-11-26');
    await expect(dates.out('event-log')).toBeEmpty();
  });

  test('is required and checks min, after a submit attempt', async ({ dates }) => {
    await expect(dates.start).toHaveAttribute('aria-invalid', 'false');
    await dates.submit.click();
    await expect(dates.start).toHaveAttribute('aria-invalid', 'true');
    await expect(dates.out('form-result')).toBeEmpty();
    await dates.start.fill('12/31/2025'); // before min
    await dates.start.press('Enter');
    await expect(dates.start).toHaveAttribute('aria-invalid', 'true');
    await dates.start.fill('not a date');
    await dates.start.press('Enter');
    await expect(dates.start).toHaveAttribute('aria-invalid', 'true');
    await dates.start.fill('1/1/2026');
    await dates.start.press('Enter');
    await expect(dates.start).toHaveAttribute('aria-invalid', 'false');
  });
});

test.describe('ui-date-range-picker in a form', () => {
  test('commits a typed range on Enter and updates framework state', async ({ dates }) => {
    await dates.stay.fill('12/3/2026 - 11/26/2026');
    await expect(dates.out('stay-value')).toBeEmpty(); // a draft until committed
    await dates.stay.press('Enter');
    await expect(dates.out('stay-value')).toHaveText('2026-11-26/2026-12-03');
    await expect(dates.stay).toHaveValue('11/26/2026 – 12/03/2026');
    await expect(dates.out('event-log')).toHaveText('input:stay change:stay');
  });

  test('picks two days across the two months with the pointer', async ({ dates }) => {
    await dates.fill.click(); // December 1-5
    await dates.stayToggle.click();
    await expect(dates.stayDialog).toBeVisible();
    await expect(dates.stayDialog.getByRole('grid')).toHaveCount(2);
    await dates.stayDay('Monday, December 28, 2026').click();
    await expect(dates.stayDialog).toBeVisible(); // the first pick starts the range
    await expect(dates.out('event-log')).toBeEmpty();
    await dates.stayDay('Saturday, January 2, 2027').click();
    await expect(dates.stayDialog).toBeHidden();
    await expect(dates.out('stay-value')).toHaveText('2026-12-28/2027-01-02');
    await expect(dates.out('event-log')).toHaveText('input:stay change:stay');
  });

  test('picks with the keyboard; Escape clears a started range, then closes', async ({ dates }) => {
    await dates.fill.click();
    await dates.stay.focus();
    await dates.page.keyboard.press('ArrowDown');
    await expect(dates.stayDay('Tuesday, December 1, 2026')).toBeFocused();
    await dates.page.keyboard.press('Enter');
    await dates.page.keyboard.press('ArrowRight');
    await dates.page.keyboard.press('Escape');
    await expect(dates.stayDialog).toBeVisible();
    await expect(dates.stayDay('Wednesday, December 2, 2026')).toBeFocused();
    await dates.page.keyboard.press('Enter');
    await dates.page.keyboard.press('ArrowDown');
    await dates.page.keyboard.press('Enter');
    await expect(dates.stayDialog).toBeHidden();
    await expect(dates.stay).toBeFocused();
    await expect(dates.out('stay-value')).toHaveText('2026-12-02/2026-12-09');
    await dates.page.keyboard.press('ArrowDown');
    await dates.page.keyboard.press('Escape');
    await expect(dates.stayDialog).toBeHidden();
    await expect(dates.out('stay-value')).toHaveText('2026-12-02/2026-12-09');
    await expect(dates.out('event-log')).toHaveText('input:stay change:stay');
  });

  test('chooses a preset', async ({ dates }) => {
    await dates.stayToggle.click();
    const preset = dates.stayDialog.getByRole('button', { name: 'Christmas week' });
    await expect(dates.stayDialog.getByRole('group', { name: 'Presets' })).toBeVisible();
    await preset.click();
    await expect(dates.stayDialog).toBeHidden();
    await expect(dates.out('stay-value')).toHaveText('2026-12-21/2026-12-27');
    await expect(dates.out('event-log')).toHaveText('input:stay change:stay');
    await dates.submit.click();
    await expect(dates.out('form-result')).toBeEmpty(); // start date is required
    await dates.fill.click();
    await expect(dates.stay).toHaveValue('12/01/2026 – 12/05/2026');
    await expect(dates.out('event-log')).toHaveText('input:stay change:stay'); // none from code
  });
});

test.describe('date form', () => {
  test('submits the ISO date in FormData', async ({ dates }) => {
    await dates.start.fill('3/14/2026');
    await dates.start.press('Enter');
    await dates.submit.click();
    await expect(dates.out('form-result')).toHaveText('start=2026-03-14&stay-start=&stay-end=');
  });

  test('submits values set from code', async ({ dates }) => {
    await dates.fill.click();
    await dates.submit.click();
    await expect(dates.out('form-result')).toHaveText(
      'start=2026-11-26&stay-start=2026-12-01&stay-end=2026-12-05',
    );
  });

  test('resets the pickers and the framework state', async ({ dates }) => {
    await dates.submit.click(); // show the error first; reset clears it
    await dates.start.fill('5/1/2026');
    await dates.start.press('Enter');
    await dates.stay.fill('5/2/2026 - 5/4/2026');
    await dates.stay.press('Enter');
    await expect(dates.out('start-value')).toHaveText('2026-05-01');
    await expect(dates.out('stay-value')).toHaveText('2026-05-02/2026-05-04');
    await dates.reset.click();
    await expect(dates.start).toHaveValue('');
    await expect(dates.stay).toHaveValue('');
    await expect(dates.out('start-value')).toBeEmpty();
    await expect(dates.out('stay-value')).toBeEmpty();
    await expect(dates.start).toHaveAttribute('aria-invalid', 'false');
    await dates.start.fill('6/2/2026');
    await dates.start.press('Enter');
    await dates.submit.click();
    await expect(dates.out('form-result')).toHaveText('start=2026-06-02&stay-start=&stay-end=');
  });
});
