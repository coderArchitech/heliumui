// The settings form scenario through each adapter: ui-textarea (React controlled, Angular
// Reactive Forms through UiTextValueAccessor, Vue v-model), ui-checkbox-group (Angular
// UiMultiValueAccessor), ui-switch (Angular ngModel), ui-radio-group (Angular
// UiSelectValueAccessor, Vue v-model, React controlled), ui-select with option groups (Angular
// UiSelectValueAccessor, Vue v-model, React controlled), plain listeners in HTML. Value binding
// both ways, events only on user input, validation, FormData on submit and form reset.
import { expect, test } from './fixtures.ts';

test.describe('ui-textarea in a form', () => {
  test('updates framework state as the user types', async ({ settings }) => {
    await settings.bio.fill('Hello there');
    await expect(settings.out('bio-value')).toHaveText('Hello there');
    await expect(settings.out('event-log')).toContainText('input:bio');
    await settings.bio.blur();
    await expect(settings.out('event-log')).toContainText('change:bio');
  });

  test('takes a value set from code without firing events', async ({ settings }) => {
    await settings.fill.click();
    await expect(settings.bio).toHaveValue('Hello from code');
    await expect(settings.out('bio-value')).toHaveText('Hello from code');
    await expect(settings.out('event-log')).toBeEmpty();
  });

  test('is required and checks minlength, after a submit attempt', async ({ settings }) => {
    await expect(settings.bio).toHaveAttribute('aria-invalid', 'false');
    await settings.submit.click();
    await expect(settings.bio).toHaveAttribute('aria-invalid', 'true');
    await settings.bio.fill('Too short');
    await expect(settings.bio).toHaveAttribute('aria-invalid', 'true');
    await settings.bio.fill('Long enough');
    await expect(settings.bio).toBeFocused(); // cleared while typing, not on blur
    await expect(settings.bio).toHaveAttribute('aria-invalid', 'false');
  });
});

test.describe('ui-checkbox-group in a form', () => {
  test('updates framework state when the user toggles a checkbox', async ({ settings }) => {
    await settings.topic('News').click();
    await expect(settings.out('topics-value')).toHaveText('news');
    await settings.topic('Offers').press('Space');
    await expect(settings.out('topics-value')).toHaveText('news,offers');
    await settings.topic('News').click();
    await expect(settings.out('topics-value')).toHaveText('offers');
    await expect(settings.out('event-log')).toHaveText('change:topics change:topics change:topics');
  });

  test('takes values set from code without firing events', async ({ settings }) => {
    await settings.fill.click();
    await expect(settings.topic('News')).not.toBeChecked();
    await expect(settings.topic('Events')).toBeChecked();
    await expect(settings.topic('Offers')).toBeChecked();
    await expect(settings.out('topics-value')).toHaveText('events,offers');
    await expect(settings.out('event-log')).toBeEmpty();
  });

  test('is required: invalid until a checkbox is checked', async ({ settings }) => {
    await expect(settings.topics).not.toHaveAttribute('data-user-invalid');
    await settings.submit.click();
    await expect(settings.topics).toHaveAttribute('data-user-invalid', '');
    await settings.topic('Events').check();
    await expect(settings.topics).not.toHaveAttribute('data-user-invalid');
  });
});

test.describe('ui-switch in a form', () => {
  test('updates framework state when the user toggles it', async ({ settings }) => {
    await settings.alerts.click();
    await expect(settings.alerts).not.toBeChecked();
    await expect(settings.out('alerts-value')).toHaveText('false');
    await expect(settings.out('event-log')).toHaveText('change:alerts');
    await settings.alerts.press('Enter');
    await expect(settings.alerts).toBeChecked();
    await expect(settings.out('alerts-value')).toHaveText('true');
  });

  test('takes checked set from code without firing events', async ({ settings }) => {
    await settings.fill.click();
    await expect(settings.alerts).not.toBeChecked();
    await expect(settings.out('alerts-value')).toHaveText('false');
    await expect(settings.out('event-log')).toBeEmpty();
  });
});

test.describe('ui-radio-group in a form', () => {
  test('updates framework state when the user picks an option', async ({ settings }) => {
    await settings.planOption('Pro').click();
    await expect(settings.planOption('Pro')).toBeChecked();
    await expect(settings.out('plan-value')).toHaveText('pro');
    await expect(settings.out('event-log')).toHaveText('change:plan');
    await settings.planOption('Pro').click(); // already checked: no event
    await expect(settings.out('event-log')).toHaveText('change:plan');
  });

  test('moves and checks with the arrow keys, one tab stop', async ({ settings }) => {
    await settings.planOption('Free').focus();
    await settings.page.keyboard.press('Space');
    await expect(settings.out('plan-value')).toHaveText('free');
    await settings.page.keyboard.press('ArrowDown');
    await expect(settings.planOption('Pro')).toBeFocused();
    await expect(settings.out('plan-value')).toHaveText('pro');
    await settings.page.keyboard.press('ArrowUp');
    await settings.page.keyboard.press('ArrowUp');
    await expect(settings.planOption('Team')).toBeChecked(); // wraps
    await expect(settings.out('plan-value')).toHaveText('team');
    await settings.page.keyboard.press('Tab');
    await expect(settings.country).toBeFocused(); // left the group in one step
    await expect(settings.out('event-log')).toHaveText(
      'change:plan change:plan change:plan change:plan',
    );
  });

  test('takes a value set from code without firing events', async ({ settings }) => {
    await settings.fill.click();
    await expect(settings.planOption('Pro')).toBeChecked();
    await expect(settings.planOption('Free')).not.toBeChecked();
    await expect(settings.out('plan-value')).toHaveText('pro');
    await expect(settings.out('event-log')).toBeEmpty();
  });

  test('is required: invalid until an option is picked', async ({ settings }) => {
    await expect(settings.plan).not.toHaveAttribute('aria-invalid');
    await settings.submit.click();
    await expect(settings.plan).toHaveAttribute('aria-invalid', 'true');
    await settings.planOption('Team').click();
    await expect(settings.plan).not.toHaveAttribute('aria-invalid');
  });
});

test.describe('ui-select in a form', () => {
  test('updates framework state when the user picks an option', async ({ settings }) => {
    await expect(settings.country).toHaveText('Choose a country');
    await settings.country.click();
    await expect(settings.country).toHaveAttribute('aria-expanded', 'true');
    await expect(settings.page.getByRole('group', { name: 'Asia' })).toBeVisible();
    await settings.countryOption('France').click();
    await expect(settings.country).toHaveAttribute('aria-expanded', 'false');
    await expect(settings.country).toBeFocused();
    await expect(settings.country).toHaveText('France');
    await expect(settings.out('country-value')).toHaveText('fr');
    await expect(settings.out('event-log')).toHaveText('change:country');
    await settings.country.click();
    await settings.countryOption('France').click(); // already selected: no event
    await expect(settings.out('event-log')).toHaveText('change:country');
  });

  test('opens, moves and picks with the keyboard; typing picks while closed', async ({
    settings,
  }) => {
    await settings.country.focus();
    await settings.page.keyboard.press('j');
    await expect(settings.out('country-value')).toHaveText('jp');
    await expect(settings.country).toHaveAttribute('aria-expanded', 'false');
    await settings.page.keyboard.press('ArrowDown');
    await expect(settings.countryOption('Japan')).toBeFocused();
    await settings.page.keyboard.press('ArrowDown'); // North Korea is disabled
    await expect(settings.countryOption('Japan')).toBeFocused();
    await settings.page.keyboard.press('Home');
    await expect(settings.countryOption('Germany')).toBeFocused();
    await settings.page.keyboard.press('Escape');
    await expect(settings.country).toBeFocused();
    await expect(settings.out('country-value')).toHaveText('jp');
    await settings.page.keyboard.press('Enter');
    await settings.page.keyboard.press('ArrowUp');
    await expect(settings.countryOption('France')).toBeFocused();
    await settings.page.keyboard.press('Enter');
    await expect(settings.country).toBeFocused();
    await expect(settings.out('country-value')).toHaveText('fr');
    await expect(settings.out('event-log')).toHaveText('change:country change:country');
  });

  test('takes a value set from code without firing events', async ({ settings }) => {
    await settings.fill.click();
    await expect(settings.country).toHaveText('France');
    await expect(settings.out('country-value')).toHaveText('fr');
    await expect(settings.out('event-log')).toBeEmpty();
  });

  test('is required: invalid until an option is picked', async ({ settings }) => {
    await expect(settings.country).toHaveAttribute('aria-invalid', 'false');
    await settings.submit.click();
    await expect(settings.country).toHaveAttribute('aria-invalid', 'true');
    await settings.country.click();
    await settings.countryOption('Germany').click();
    await expect(settings.country).toHaveAttribute('aria-invalid', 'false');
  });
});

test.describe('settings form', () => {
  test('submits every control in FormData', async ({ settings }) => {
    await settings.bio.fill('Hello there');
    await settings.topic('News').check();
    await settings.topic('Offers').check();
    await settings.planOption('Team').click();
    await settings.country.click();
    await settings.countryOption('Japan').click();
    await settings.submit.click();
    await expect(settings.out('form-result')).toHaveText(
      'bio=Hello+there&topics=news&topics=offers&alerts=on&plan=team&country=jp',
    );
    await settings.alerts.uncheck();
    await settings.submit.click();
    await expect(settings.out('form-result')).toHaveText(
      'bio=Hello+there&topics=news&topics=offers&plan=team&country=jp',
    );
  });

  test('submits values set from code', async ({ settings }) => {
    await settings.fill.click();
    await settings.submit.click();
    await expect(settings.out('form-result')).toHaveText(
      'bio=Hello+from+code&topics=events&topics=offers&plan=pro&country=fr',
    );
  });

  test('resets every control and the framework state', async ({ settings }) => {
    await settings.submit.click(); // show the errors first; reset clears them
    await settings.bio.fill('Hello there');
    await settings.topic('Events').check();
    await settings.alerts.uncheck();
    await settings.planOption('Pro').click();
    await settings.country.click();
    await settings.countryOption('Germany').click();
    await expect(settings.out('alerts-value')).toHaveText('false');
    await expect(settings.out('plan-value')).toHaveText('pro');
    await expect(settings.out('country-value')).toHaveText('de');
    await settings.reset.click();
    await expect(settings.bio).toHaveValue('');
    await expect(settings.topic('Events')).not.toBeChecked();
    await expect(settings.alerts).toBeChecked();
    await expect(settings.planOption('Pro')).not.toBeChecked();
    await expect(settings.country).toHaveText('Choose a country');
    await expect(settings.out('bio-value')).toBeEmpty();
    await expect(settings.out('topics-value')).toBeEmpty();
    await expect(settings.out('alerts-value')).toHaveText('true');
    await expect(settings.out('plan-value')).toBeEmpty();
    await expect(settings.out('country-value')).toBeEmpty();
    await expect(settings.bio).toHaveAttribute('aria-invalid', 'false');
    await expect(settings.topics).not.toHaveAttribute('data-user-invalid');
    await expect(settings.plan).not.toHaveAttribute('aria-invalid');
    await expect(settings.country).toHaveAttribute('aria-invalid', 'false');
    // The reset state is what the form submits.
    await settings.bio.fill('Hello again');
    await settings.topic('News').check();
    await settings.planOption('Free').click();
    await settings.country.click();
    await settings.countryOption('France').click();
    await settings.submit.click();
    await expect(settings.out('form-result')).toHaveText(
      'bio=Hello+again&topics=news&alerts=on&plan=free&country=fr',
    );
  });
});
