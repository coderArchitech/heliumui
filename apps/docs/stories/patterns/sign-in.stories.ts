// Pattern recipe: a sign-in form (TDD §22, PRD "Patterns"). A centred card in a `<main>`, a
// native `<form>` with the form controls' built-in validation (a submit focuses the first
// invalid field), "Remember me", a link to reset the password, and an error alert for a
// failed attempt.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';

import '../../../../packages/components/src/alert/define.js';
import '../../../../packages/components/src/button/define.js';
import '../../../../packages/components/src/card/define.js';
import '../../../../packages/components/src/checkbox/define.js';
import '../../../../packages/components/src/divider/define.js';
import '../../../../packages/components/src/input/define.js';
import '../../../../packages/components/src/link/define.js';
import '../../../../packages/components/src/stack/define.js';
import type { UiInput } from '../../../../packages/components/src/input/input.js';
import { h1, muted, parameters } from './shared.ts';

const meta: Meta = {
  title: 'Patterns/Sign-in',
  tags: ['!autodocs'],
  parameters,
};
export default meta;

type Story = StoryObj;

const form = (failed = false) => html`
  <main
    style="display: grid; place-items: center; min-block-size: 100dvh; padding: var(--ui-space-inset-lg); background: var(--ui-color-surface-sunken)"
  >
    <ui-card style="inline-size: min(100%, 26rem)">
      <ui-stack slot="header" gap="sm">
        <h1 style=${h1}>Sign in</h1>
        <p style=${muted}>Welcome back to Acme Commerce.</p>
      </ui-stack>
      <form
        aria-label="Sign in"
        @submit=${(e: SubmitEvent) => {
          e.preventDefault();
          const alert = (e.target as HTMLFormElement).querySelector<HTMLElement>('ui-alert')!;
          alert.hidden = false;
        }}
      >
        <ui-stack gap="md">
          <ui-alert variant="danger" label="Sign-in failed" ?hidden=${!failed}>
            The email or password is not correct.
          </ui-alert>
          <ui-input
            label="Email"
            name="email"
            type="email"
            autocomplete="username"
            required
          ></ui-input>
          <ui-input
            label="Password"
            name="password"
            type="password"
            autocomplete="current-password"
            required
          ></ui-input>
          <ui-stack direction="row" wrap align="center" justify="between">
            <ui-checkbox label="Remember me" name="remember"></ui-checkbox>
            <ui-link href="#reset">Forgot password?</ui-link>
          </ui-stack>
          <ui-button type="submit" variant="primary" style="inline-size: 100%">Sign in</ui-button>
        </ui-stack>
      </form>
      <p slot="footer" style=${muted}>
        New to Acme? <ui-link href="#sign-up">Create an account</ui-link>
      </p>
    </ui-card>
  </main>
`;

/** Submitting the empty form shows the fields' errors and focuses the first one. */
export const Default: Story = {
  render: () => form(),
  play: async ({ canvasElement }) => {
    const [email] = canvasElement.querySelectorAll<UiInput>('ui-input');
    await userEvent.click(canvasElement.querySelector<HTMLElement>('ui-button[type="submit"]')!);
    await waitFor(() => expect(email!.matches(':focus-within')).toBe(true));
    await expect(email!.validity.valueMissing).toBe(true);
  },
};

/** After a failed attempt: the error alert above the fields. */
export const Failed: Story = {
  render: () => form(true),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('ui-alert')).toBeVisible();
  },
};
