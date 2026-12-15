// Pattern recipe: a multi-step wizard (TDD §22, PRD "Patterns"). A linear `ui-stepper` above
// one form per step; "Continue" validates the step's form before moving on and marks the step
// complete, "Back" returns without validating, and the last step reviews the answers.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';

import '../../../../packages/components/src/description-list/define.js';
import '../../../../packages/components/src/input/define.js';
import '../../../../packages/components/src/radio-group/define.js';
import '../../../../packages/components/src/select/define.js';
import '../../../../packages/components/src/stepper/define.js';
import type { UiStepper } from '../../../../packages/components/src/stepper/stepper.js';
import { h2, muted, pageHeader, panel, parameters, shell } from './shared.ts';

const meta: Meta = {
  title: 'Patterns/Wizard',
  tags: ['!autodocs'],
  parameters,
};
export default meta;

type Story = StoryObj;

const STEPS = ['company', 'plan', 'review'] as const;

/** Shows the step's form and moves focus to its heading. */
const show = (root: HTMLElement, step: string, focus = true) => {
  const stepper = root.querySelector<UiStepper>('ui-stepper')!;
  stepper.value = step;
  for (const form of root.querySelectorAll<HTMLFormElement>('form[data-step]')) {
    form.hidden = form.dataset.step !== step;
  }
  if (focus) root.querySelector<HTMLElement>(`form[data-step="${step}"] h2`)?.focus();
};

const onSubmit = (e: SubmitEvent) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  const root = form.closest<HTMLElement>('[data-testid="wizard"]')!;
  const step = form.dataset.step!;
  const stepper = root.querySelector<UiStepper>('ui-stepper')!;
  stepper.steps.find((s) => s.value === step)!.status = 'complete';
  const next = STEPS[STEPS.indexOf(step as (typeof STEPS)[number]) + 1];
  if (next) show(root, next);
};

const back = (e: Event) => {
  const form = (e.target as HTMLElement).closest<HTMLFormElement>('form')!;
  const root = form.closest<HTMLElement>('[data-testid="wizard"]')!;
  show(root, STEPS[STEPS.indexOf(form.dataset.step as (typeof STEPS)[number]) - 1]!);
};

const actions = (first: boolean, last = false) => html`
  <ui-stack direction="row" justify="between">
    ${first ? html`<span></span>` : html`<ui-button @click=${back}>Back</ui-button>`}
    <ui-button type="submit" variant="primary">${last ? 'Create workspace' : 'Continue'}</ui-button>
  </ui-stack>
`;

const step = (id: string, title: string, help: string, body: unknown, current: string) => html`
  <form data-step=${id} aria-label=${title} ?hidden=${id !== current} @submit=${onSubmit}>
    <ui-stack gap="lg">
      <ui-stack gap="sm">
        <h2 tabindex="-1" style=${h2}>${title}</h2>
        <p style=${muted}>${help}</p>
      </ui-stack>
      ${body}
    </ui-stack>
  </form>
`;

const wizard = (current: (typeof STEPS)[number]) =>
  shell(
    'settings',
    html`<ui-stack gap="lg">
      ${pageHeader(
        [{ label: 'Home', href: '#dashboard' }, { label: 'New workspace' }],
        'Create a workspace',
        'Three short steps. You can change everything later.',
      )}
      <div data-testid="wizard" style=${panel}>
        <ui-stack gap="lg">
          <ui-stepper label="Create a workspace" value=${current} linear>
            <ui-step value="company" status=${current === 'company' ? 'incomplete' : 'complete'}
              >Company</ui-step
            >
            <ui-step value="plan" status=${current === 'review' ? 'complete' : 'incomplete'}
              >Plan</ui-step
            >
            <ui-step value="review">Review</ui-step>
          </ui-stepper>
          ${step(
            'company',
            'Company',
            'Shown on invoices and to people you invite.',
            html`<ui-stack gap="md">
              <ui-input
                label="Company name"
                name="company"
                required
                value=${current === 'company' ? '' : 'Acme Inc.'}
              ></ui-input>
              <ui-select label="Country" name="country" value="de">
                <ui-option value="de">Germany</ui-option>
                <ui-option value="fr">France</ui-option>
                <ui-option value="jp">Japan</ui-option>
              </ui-select>
              ${actions(true)}
            </ui-stack>`,
            current,
          )}
          ${step(
            'plan',
            'Plan',
            'Every plan starts with a 30-day trial.',
            html`<ui-stack gap="md">
              <ui-radio-group label="Plan" name="plan" value="team" required>
                <ui-radio value="starter" label="Starter: up to 3 people"></ui-radio>
                <ui-radio value="team" label="Team: up to 50 people"></ui-radio>
                <ui-radio value="enterprise" label="Enterprise: unlimited"></ui-radio>
              </ui-radio-group>
              ${actions(false)}
            </ui-stack>`,
            current,
          )}
          ${step(
            'review',
            'Review',
            'Check the details before you create the workspace.',
            html`<ui-stack gap="md">
              <ui-description-list>
                <dt>Company</dt>
                <dd>Acme Inc.</dd>
                <dt>Country</dt>
                <dd>Germany</dd>
                <dt>Plan</dt>
                <dd>Team, 30-day trial</dd>
              </ui-description-list>
              ${actions(false, true)}
            </ui-stack>`,
            current,
          )}
        </ui-stack>
      </div>
    </ui-stack>`,
  );

/** The first step. "Continue" checks the required company name first. */
export const FirstStep: Story = {
  render: () => wizard('company'),
  play: async ({ canvasElement }) => {
    const stepper = canvasElement.querySelector<UiStepper>('ui-stepper')!;
    const form = canvasElement.querySelector<HTMLFormElement>('form[data-step="company"]')!;
    await userEvent.click(form.querySelector<HTMLElement>('ui-button[type="submit"]')!);
    await expect(stepper.value).toBe('company');
    const name = form.querySelector<HTMLElement>('ui-input')!;
    await userEvent.type(name.shadowRoot!.querySelector('input')!, 'Acme Inc.');
    await userEvent.click(form.querySelector<HTMLElement>('ui-button[type="submit"]')!);
    await waitFor(() => expect(stepper.value).toBe('plan'));
    await expect(stepper.steps[0]!.status).toBe('complete');
  },
};

/** The last step reviews the answers. */
export const Review: Story = {
  render: () => wizard('review'),
};
