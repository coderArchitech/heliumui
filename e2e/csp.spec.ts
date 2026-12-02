// Plain HTML with the CDN autoloader under the strict CSP from TDD §26: tags load on demand,
// and nothing violates the policy (Trusted Types included).
import { expect, test } from './fixtures.ts';

test.describe('HTML page with the CDN autoloader and a strict CSP', () => {
  // eslint-disable-next-line no-empty-pattern -- Playwright needs the fixtures argument
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'html-cdn', 'only the plain HTML playground');
  });

  test('loads each used component once, on demand', async ({ page }) => {
    const loaded: string[] = [];
    page.on('request', (r) => {
      const match = /\/cdn\/ui\/cdn\/components\/([\w-]+)\.js$/.exec(r.url());
      if (match) loaded.push(match[1]!);
    });
    await page.goto('/scenarios/pilot-form');
    await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
    await expect.poll(() => loaded.sort()).toEqual(['button', 'checkbox', 'input']);
  });

  test('sends the policy and reports no violation', async ({ request, pilot }) => {
    const response = await request.get('/scenarios/pilot-form');
    expect(response.headers()['content-security-policy']).toContain(
      "require-trusted-types-for 'script'",
    );
    await pilot.email.fill('ada@example.com'); // also renders the clear button and its icon
    await pilot.terms.check();
    await pilot.terms.press('Tab');
    await pilot.page.keyboard.press('Enter');
    await expect(pilot.out('form-result')).not.toBeEmpty();
    const reports = (await (await request.get('/__reports')).json()) as unknown[];
    expect(reports).toEqual([]);
  });
});
