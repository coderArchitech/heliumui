// Translation packs (TDD §17): every shipped pack, registered and picked by the nearest `lang`.
// Each card shows visible built-in strings (the pagination range and the textarea's character
// count) and the play function checks that they come from the pack, not from English. The
// locale toolbar switches `<html lang>` for every other story; the packs are registered in
// `.storybook/preview.ts` too.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { registerTranslation, type Translation } from '@heliumui/core/localize';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';

import '../styles/layout.css';
import '../card/define.js';
import '../grid/define.js';
import '../pagination/define.js';
import '../stack/define.js';
import '../textarea/define.js';
import ar from './ar.js';
import de from './de.js';
import es from './es.js';
import fr from './fr.js';
import he from './he.js';
import it from './it.js';
import ja from './ja.js';
import nl from './nl.js';
import pt from './pt.js';
import zh from './zh.js';

const packs: Translation[] = [de, fr, es, it, nl, pt, ja, zh, ar, he];
registerTranslation(...packs);

const meta: Meta = {
  title: 'Foundations/Translations',
  tags: ['!autodocs'],
};
export default meta;

type Story = StoryObj;

/** The language's own name, from `Intl.DisplayNames` (no strings of ours). */
const nameOf = (code: string) => new Intl.DisplayNames([code], { type: 'language' }).of(code);

/**
 * Every pack in its own subtree (`lang` and `dir` on the card). The pagination's range and
 * button names and the textarea's character count are built-in strings.
 */
export const AllPacks: Story = {
  render: () => html`
    <ui-grid columns="2" gap="md">
      ${packs.map(
        (t) => html`
          <ui-card lang=${t.$code} dir=${t.$dir} data-testid=${t.$code}>
            <h3 slot="header" style="margin: 0; font: var(--ui-font-heading-sm)">
              ${nameOf(t.$code)}
            </h3>
            <ui-stack gap="md">
              <ui-textarea
                label=${nameOf(t.$code) ?? t.$code}
                maxlength="200"
                value="Lorem ipsum"
                rows="2"
              ></ui-textarea>
              <ui-pagination total="248" page="3"></ui-pagination>
            </ui-stack>
          </ui-card>
        `,
      )}
    </ui-grid>
  `,
  play: async ({ canvasElement }) => {
    for (const t of packs) {
      const card = canvasElement.querySelector(`[data-testid="${t.$code}"]`)!;
      const textarea = card.querySelector('ui-textarea')!;
      const pagination = card.querySelector('ui-pagination')!;
      await waitFor(() =>
        expect(textarea.shadowRoot!.querySelector('[part~="count"]')?.textContent?.trim()).toBe(
          t.characterCount(11, 200),
        ),
      );
      const nav = pagination.shadowRoot!.querySelector('nav')!;
      await expect(nav).toHaveAttribute('aria-label', t.pagination);
      await expect(
        pagination.shadowRoot!.querySelector(`[aria-label="${t.nextPage}"]`),
      ).not.toBeNull();
    }
  },
};
