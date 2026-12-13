// SSR smoke (TDD §15): Next.js and Nuxt render the scenario on the server and hydrate without
// errors (the console fixture fails on hydration mismatches).
import { expect, test } from './fixtures.ts';

test('server-renders the form and hydrates it', async ({ page, request }, testInfo) => {
  test.skip(!['next', 'nuxt'].includes(testInfo.project.name), 'client-rendered playground');
  const html = await (await request.get('/scenarios/pilot-form')).text();
  if (testInfo.project.name === 'nuxt') expect(html).toMatch(/<ui-input[^>]*label="Email"/);
  // @lit/react renders element properties on the client only (unless @lit-labs/ssr-react is
  // set up), so Next sends bare tags; global.css hides them until they upgrade.
  else expect(html).toContain('<ui-input></ui-input>');
  expect(html).toContain('<ui-checkbox');
  expect(html).toContain('<ui-button');
  await page.goto('/scenarios/pilot-form');
  await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');
  await expect(page.getByTestId('email-value')).toHaveText('ada@example.com');
});

test('server-renders the settings form and hydrates it', async ({ page, request }, testInfo) => {
  test.skip(!['next', 'nuxt'].includes(testInfo.project.name), 'client-rendered playground');
  const html = await (await request.get('/scenarios/settings-form')).text();
  expect(html).toContain('<ui-textarea');
  expect(html).toContain('<ui-checkbox-group');
  expect(html).toContain('<ui-switch');
  expect(html).toContain('<ui-radio-group');
  expect(html).toContain('<ui-select');
  expect(html).toContain('<ui-option');
  await page.goto('/scenarios/settings-form');
  await page.getByRole('checkbox', { name: 'Events' }).check();
  await expect(page.getByTestId('topics-value')).toHaveText('events');
  await page.getByRole('combobox', { name: 'Country' }).click();
  await page.getByRole('option', { name: 'Japan' }).click();
  await expect(page.getByTestId('country-value')).toHaveText('jp');
});

test('server-renders the date form and hydrates it', async ({ page, request }, testInfo) => {
  test.skip(!['next', 'nuxt'].includes(testInfo.project.name), 'client-rendered playground');
  const html = await (await request.get('/scenarios/date-form')).text();
  expect(html).toContain('<ui-date-picker');
  expect(html).toContain('<ui-date-range-picker');
  await page.goto('/scenarios/date-form');
  await page.getByRole('textbox', { name: 'Start date' }).fill('11/26/2026');
  await page.getByRole('textbox', { name: 'Start date' }).press('Enter');
  await expect(page.getByTestId('start-value')).toHaveText('2026-11-26');
});

test('server-renders the order form and hydrates it', async ({ page, request }, testInfo) => {
  test.skip(!['next', 'nuxt'].includes(testInfo.project.name), 'client-rendered playground');
  const html = await (await request.get('/scenarios/order-form')).text();
  expect(html).toContain('<ui-combobox');
  expect(html).toContain('<ui-number-input');
  expect(html).toContain('<ui-file-upload');
  expect(html).toContain('<ui-multi-select');
  await page.goto('/scenarios/order-form');
  await page.getByRole('combobox', { name: 'Country' }).fill('gre');
  await page.getByRole('combobox', { name: 'Country' }).press('Enter');
  await expect(page.getByTestId('country-value')).toHaveText('gr');
  await page.getByRole('spinbutton', { name: 'Quantity' }).press('ArrowUp');
  await expect(page.getByTestId('quantity-value')).toHaveText('1');
});

test('server-renders the overlays scenario and hydrates it', async ({
  page,
  request,
}, testInfo) => {
  test.skip(!['next', 'nuxt'].includes(testInfo.project.name), 'client-rendered playground');
  const html = await (await request.get('/scenarios/overlays')).text();
  expect(html).toContain('<ui-popover');
  expect(html).toContain('<ui-tooltip');
  expect(html).toContain('<ui-alert');
  expect(html).toContain('<ui-menu');
  expect(html).toContain('<ui-menu-item');
  expect(html).toContain('<ui-dialog');
  // toast() creates its region and toasts on the client; the server renders the trigger.
  expect(html).toContain('Archive project');
  expect(html).toContain('slot="trigger"');
  await page.goto('/scenarios/overlays');
  await page.getByRole('button', { name: 'Filters' }).click();
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  await expect(page.getByTestId('popover-open')).toHaveText('true');
});
