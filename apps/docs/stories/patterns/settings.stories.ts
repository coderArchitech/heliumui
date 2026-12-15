// Pattern recipe: a settings page (TDD §22, PRD "Patterns"). Tabs for the areas, each a form
// of labelled sections with the save action at the end; switches apply at once, so they sit
// outside the form's save.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';

import '../../../../packages/components/src/alert/define.js';
import '../../../../packages/components/src/divider/define.js';
import '../../../../packages/components/src/grid/define.js';
import '../../../../packages/components/src/input/define.js';
import '../../../../packages/components/src/radio-group/define.js';
import '../../../../packages/components/src/select/define.js';
import '../../../../packages/components/src/switch/define.js';
import '../../../../packages/components/src/tabs/define.js';
import '../../../../packages/components/src/textarea/define.js';
import type { UiTabs } from '../../../../packages/components/src/tabs/tabs.js';
import { h2, muted, pageHeader, panel, parameters, shell } from './shared.ts';

const meta: Meta = {
  title: 'Patterns/Settings',
  tags: ['!autodocs'],
  parameters,
};
export default meta;

type Story = StoryObj;

/** A titled block of fields: title and help on the start side, fields on the end side. */
const group = (title: string, help: string, fields: unknown) => html`
  <ui-grid columns="2" gap="lg" style="--ui-grid-min-column-width: 14rem">
    <ui-stack gap="sm">
      <h2 style=${h2}>${title}</h2>
      <p style=${muted}>${help}</p>
    </ui-stack>
    <ui-stack gap="md">${fields}</ui-stack>
  </ui-grid>
`;

const profile = html`
  <form
    aria-label="Profile"
    @submit=${(e: SubmitEvent) => {
      e.preventDefault();
      const form = e.target as HTMLFormElement;
      form.querySelector<HTMLElement>('[data-testid="saved"]')!.hidden = false;
    }}
  >
    <ui-stack gap="lg">
      ${group(
        'Profile',
        'Shown to your team and on invoices you send.',
        html`
          <ui-input label="Full name" name="name" value="Ada Lovelace" required></ui-input>
          <ui-input
            label="Email"
            name="email"
            type="email"
            value="ada@example.com"
            autocomplete="email"
            required
          ></ui-input>
          <ui-textarea
            label="Bio"
            name="bio"
            maxlength="200"
            rows="3"
            value="Analyst and writer."
          ></ui-textarea>
        `,
      )}
      <ui-divider></ui-divider>
      ${group(
        'Region',
        'Used for dates, numbers and currency.',
        html`
          <ui-select label="Language" name="language" value="en">
            <ui-option value="en">English</ui-option>
            <ui-option value="de">Deutsch</ui-option>
            <ui-option value="fr">Français</ui-option>
          </ui-select>
          <ui-radio-group label="First day of the week" name="week" value="monday">
            <ui-radio value="monday" label="Monday"></ui-radio>
            <ui-radio value="sunday" label="Sunday"></ui-radio>
          </ui-radio-group>
        `,
      )}
      <ui-alert data-testid="saved" variant="success" label="Saved" hidden>
        Your profile was updated.
      </ui-alert>
      <ui-stack direction="row" gap="sm" justify="end">
        <ui-button type="reset">Discard</ui-button>
        <ui-button type="submit" variant="primary">Save changes</ui-button>
      </ui-stack>
    </ui-stack>
  </form>
`;

const notifications = html`
  ${group(
    'Email notifications',
    'Changes apply immediately.',
    html`
      <ui-switch label="New orders" hint="One email per order." checked></ui-switch>
      <ui-switch label="Weekly summary" hint="Every Monday morning." checked></ui-switch>
      <ui-switch label="Product news"></ui-switch>
    `,
  )}
`;

const page = (tab: string) =>
  shell(
    'settings',
    html`<ui-stack gap="lg">
      ${pageHeader(
        [{ label: 'Home', href: '#dashboard' }, { label: 'Settings' }],
        'Settings',
        'Manage your profile, notifications and security.',
      )}
      <div style=${panel}>
        <ui-tabs label="Settings" value=${tab}>
          <ui-tab value="profile">Profile</ui-tab>
          <ui-tab value="notifications">Notifications</ui-tab>
          <ui-tab value="security">Security</ui-tab>
          <ui-tab-panel value="profile"
            ><div style="padding-block: var(--ui-space-inset-lg)">${profile}</div></ui-tab-panel
          >
          <ui-tab-panel value="notifications"
            ><div style="padding-block: var(--ui-space-inset-lg)">
              ${notifications}
            </div></ui-tab-panel
          >
          <ui-tab-panel value="security">
            <div style="padding-block: var(--ui-space-inset-lg)">
              ${group(
                'Password',
                'Use at least 12 characters.',
                html`<ui-input
                    label="Current password"
                    type="password"
                    autocomplete="current-password"
                  ></ui-input>
                  <ui-input
                    label="New password"
                    type="password"
                    autocomplete="new-password"
                    minlength="12"
                  ></ui-input>
                  <ui-stack direction="row" justify="end"
                    ><ui-button variant="primary">Update password</ui-button></ui-stack
                  >`,
              )}
            </div>
          </ui-tab-panel>
        </ui-tabs>
      </div>
    </ui-stack>`,
  );

/** The profile form. Saving shows a confirmation. */
export const Profile: Story = {
  render: () => page('profile'),
  play: async ({ canvasElement }) => {
    // Click the inner button, as a pointer does: user-event would otherwise focus the nearest
    // focusable ancestor of the host (the tab panel) and leave a focus ring on it.
    const submit = canvasElement.querySelector<HTMLElement>('ui-button[type="submit"]')!;
    await userEvent.click(submit.shadowRoot!.querySelector('button')!);
    await waitFor(() => expect(canvasElement.querySelector('[data-testid="saved"]')).toBeVisible());
  },
};

/** Notification switches: they apply at once, so there is no save button. */
export const Notifications: Story = {
  render: () => page('notifications'),
  play: async ({ canvasElement }) => {
    const tabs = canvasElement.querySelector<UiTabs>('ui-tabs')!;
    await expect(tabs.value).toBe('notifications');
  },
};
