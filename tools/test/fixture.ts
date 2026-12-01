/**
 * `fixture()`: renders a Lit template into a fresh host and waits for the first update
 * (TDD §21). Hosts are removed after each test by `setup.ts`.
 *
 * @module
 */
import { render, type TemplateResult } from 'lit';

const hosts = new Set<HTMLElement>();

/**
 * Renders `template` into a new `<div>` appended to `document.body` and returns its first
 * element once `updateComplete` (if it has one) resolves.
 *
 * ```ts
 * const el = await fixture<UiButton>(html`<ui-button>Save</ui-button>`);
 * ```
 *
 * @param template - A Lit template whose first element is the element under test.
 * @returns The first element the template rendered.
 * @throws {Error} If the template renders no element.
 */
export async function fixture<T extends HTMLElement = HTMLElement>(
  template: TemplateResult,
): Promise<T> {
  const host = document.createElement('div');
  host.dataset.fixture = '';
  document.body.append(host);
  hosts.add(host);
  render(template, host);
  const el = host.firstElementChild as (T & { updateComplete?: Promise<unknown> }) | null;
  if (!el) throw new Error('fixture(): the template rendered no element.');
  await el.updateComplete;
  return el;
}

/** Removes every host created by {@link fixture}. `setup.ts` calls it after each test. */
export function cleanupFixtures(): void {
  for (const host of hosts) {
    render(null, host);
    host.remove();
  }
  hosts.clear();
}
