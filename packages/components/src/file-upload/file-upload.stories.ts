// Storybook stories for ui-file-upload (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
//
// A real file picker cannot be driven from a play function, so the plays put files on the hidden
// native input (as the picker does) or drop them on the drop zone with a `DataTransfer`.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { FileUploader, UiFileUpload } from './file-upload.js';

const { args, argTypes, template } = getStorybookHelpers('ui-file-upload');

const meta: Meta = {
  title: 'Forms/File upload',
  component: 'ui-file-upload',
  args: { ...args, label: 'Attachments' },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const stack = (content: unknown) =>
  html`<div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 28rem">
    ${content}
  </div>`;

const host = (root: HTMLElement, index = 0) =>
  root.querySelectorAll<UiFileUpload>('ui-file-upload')[index]!;
const file = (name: string, size: number, type: string) =>
  new File([new Uint8Array(size)], name, { type });
const transfer = (files: File[]) => {
  const dt = new DataTransfer();
  for (const f of files) dt.items.add(f);
  return dt;
};
/** Does what the file picker does when the user chooses `files`. */
const pick = async (el: UiFileUpload, ...files: File[]) => {
  const input = el.shadowRoot!.querySelector('input')!;
  input.files = transfer(files).files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await el.updateComplete;
};
const status = (el: UiFileUpload) =>
  [...el.shadowRoot!.querySelectorAll('li')].map((li) => li.dataset.status);

/** An upload that stays at `fraction`, finishes or fails, for the visual states. */
const stuck =
  (outcome: 'progress' | 'done' | 'error', fraction = 0.6): FileUploader =>
  (_file, progress) => {
    progress(fraction);
    if (outcome === 'done') return Promise.resolve();
    if (outcome === 'error') return Promise.reject(new Error('Network error'));
    return new Promise(() => {});
  };

/** Playground: change the controls. */
export const Default: Story = {};

/** `accept`, `max-size` and the hint tell users what fits; other files are listed as rejected. */
export const TypesAndSize: Story = {
  render: () =>
    stack(html`
      <ui-file-upload
        label="Invoices"
        accept=".pdf,image/*"
        max-size="2000000"
        multiple
        hint="PDF or images, up to 2 MB each."
      ></ui-file-upload>
    `),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await pick(
      el,
      file('march.pdf', 120_000, 'application/pdf'),
      file('scan.png', 3_400_000, 'image/png'),
      file('notes.txt', 900, 'text/plain'),
    );
    await expect(el.files.map((f) => f.name)).toEqual(['march.pdf']);
    await expect(status(el)).toEqual(['ready', 'rejected', 'rejected']);
  },
};

/** With `upload`, each file uploads at once: progress, done, and failed with a retry button. */
export const Uploading: Story = {
  render: () =>
    stack(html`
      <ui-file-upload label="In progress" .upload=${stuck('progress')}></ui-file-upload>
      <ui-file-upload label="Uploaded" .upload=${stuck('done')}></ui-file-upload>
      <ui-file-upload label="Failed" .upload=${stuck('error')}></ui-file-upload>
    `),
  play: async ({ canvasElement }) => {
    const [progress, done, failed] = [0, 1, 2].map((i) => host(canvasElement, i));
    await pick(progress!, file('contract.pdf', 840_000, 'application/pdf'));
    await pick(done!, file('logo.svg', 4_200, 'image/svg+xml'));
    await pick(failed!, file('dataset.csv', 12_500_000, 'text/csv'));
    await expect(status(progress!)).toEqual(['uploading']);
    await waitFor(() => expect(status(done!)).toEqual(['done']));
    await waitFor(() => expect(status(failed!)).toEqual(['error']));
    await expect(failed!.shadowRoot!.querySelector('progress')).toBeNull();
  },
};

/** Drop files on the zone; it highlights while files are dragged over it. */
export const DragAndDrop: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) =>
    stack(
      html`<ui-file-upload
        label="Photos"
        accept="image/*"
        multiple
        @change=${onChange as () => void}
      ></ui-file-upload>`,
    ),
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    const zone = el.shadowRoot!.querySelector('[part="field"]')!;
    const dataTransfer = transfer([
      file('team.jpg', 640_000, 'image/jpeg'),
      file('office.jpg', 820_000, 'image/jpeg'),
    ]);
    zone.dispatchEvent(
      new DragEvent('dragenter', { dataTransfer, bubbles: true, cancelable: true }),
    );
    await expect(el.matches(':state(dragging)')).toBe(true);
    zone.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
    await el.updateComplete;
    await expect(el.matches(':state(dragging)')).toBe(false);
    await expect(el.files).toHaveLength(2);
    await expect(args.onChange).toHaveBeenCalledOnce();
    el.files = []; // from code: no event
    await expect(args.onChange).toHaveBeenCalledOnce();
  },
};

/** Disabled and read-only: the zone takes no files and the list cannot change. */
export const DisabledAndReadonly: Story = {
  render: () =>
    stack(html`
      <ui-file-upload label="Disabled" disabled></ui-file-upload>
      <ui-file-upload
        label="Read-only"
        readonly
        .files=${[file('signed-contract.pdf', 1_250_000, 'application/pdf')]}
      ></ui-file-upload>
    `),
};

/** Required: the error shows after the user leaves the zone or tries to submit. */
export const Invalid: Story = {
  render: () => stack(html`<ui-file-upload label="Passport scan" required></ui-file-upload>`),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await expect(el.matches(':state(user-invalid)')).toBe(false);
    el.reportValidity();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    const zone = el.shadowRoot!.querySelector('[part="control"]')!;
    await expect(zone).toHaveAttribute('aria-invalid', 'true');
    await expect(el.shadowRoot!.querySelector('[part="error"]')!.textContent).not.toBe('');
  },
};

/** Long file names wrap, anywhere if they have no spaces, so the full name is always visible. */
export const LongNames: Story = {
  render: () =>
    stack(html`
      <ui-file-upload
        label="Attachments"
        multiple
        .files=${[
          file(
            'quarterly-financial-report-2026-q3-final-reviewed-by-legal-v7.pdf',
            2_400_000,
            'application/pdf',
          ),
          file('a.txt', 12, 'text/plain'),
        ]}
      ></ui-file-upload>
    `),
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector<UiFileUpload>('ui-file-upload')!;
    const name = el.shadowRoot!.querySelector<HTMLElement>('.name')!;
    await expect(name.textContent).toBe(
      'quarterly-financial-report-2026-q3-final-reviewed-by-legal-v7.pdf',
    );
    await expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth + 1); // not cut off
  },
};

/** Inside a form: submit validates, the files are in FormData, reset clears them. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 28rem"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: FormData) => void)(new FormData(e.target as HTMLFormElement));
      }}
    >
      <ui-file-upload name="receipts" label="Receipts" multiple required></ui-file-upload>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Submit claim</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(canvas.getByText('Submit claim'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(el).toHaveFocus();
    const taxi = file('taxi.pdf', 52_000, 'application/pdf');
    await pick(el, taxi);
    await userEvent.click(canvas.getByText('Submit claim'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect(data.getAll('receipts')).toEqual([taxi]);
    await userEvent.click(canvas.getByText('Reset'));
    await expect(el.files).toEqual([]);
  },
};

/** Compact density keeps the zone and the file buttons at least 24 px (WCAG 2.5.8). */
export const CompactTargetSize: Story = {
  globals: { density: 'compact' },
  render: () =>
    stack(html` <ui-file-upload label="Attachments" .upload=${stuck('error')}></ui-file-upload> `),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await pick(el, file('brief.pdf', 80_000, 'application/pdf'));
    await waitFor(() => expect(status(el)).toEqual(['error']));
    for (const target of el.shadowRoot!.querySelectorAll('button')) {
      const box = target.getBoundingClientRect();
      await expect(box.height).toBeGreaterThanOrEqual(24);
      await expect(box.width).toBeGreaterThanOrEqual(24);
    }
  },
};

/** Right to left: names at the right, the file buttons at the left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    stack(html`
      <ui-file-upload
        label="المرفقات"
        lang="ar"
        hint="ملفات PDF فقط"
        multiple
        .files=${[file('عقد.pdf', 320_000, 'application/pdf')]}
      ></ui-file-upload>
    `),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    const name = el.shadowRoot!.querySelector('.name')!.getBoundingClientRect();
    const remove = el.shadowRoot!.querySelector('.remove')!.getBoundingClientRect();
    await expect(remove.right).toBeLessThanOrEqual(name.left);
  },
};
