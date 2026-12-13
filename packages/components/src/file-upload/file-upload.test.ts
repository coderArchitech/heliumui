// Browser tests for ui-file-upload (TDD §10, §12, §20, §21): the drop zone button and the
// picker, drag and drop, type and size checks, uploads with progress, retry and remove, events,
// forms, validation, announcements, focus and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '../button/define.js';
import './define.js';
import { UiFileUpload, fileUploadKeyboard, type FileUploader } from './file-upload.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const picker = (el: UiFileUpload) => el.shadowRoot!.querySelector('input')!;
const rows = (el: UiFileUpload) => [...el.shadowRoot!.querySelectorAll('li')];
/** The drop zone: named by the label and its visible text (WCAG 2.5.3 label in name). */
const zone = (label = 'Attachments') =>
  page.getByRole('button', { name: `${label} Drop files here or browse` });

const file = (name: string, size = 10, type = '') =>
  new File([new Uint8Array(size)], name, { type });
const pdf = (name = 'report.pdf', size = 10) => file(name, size, 'application/pdf');
const png = (name = 'photo.png', size = 10) => file(name, size, 'image/png');

const transfer = (files: File[]) => {
  const dt = new DataTransfer();
  for (const f of files) dt.items.add(f);
  return dt;
};

/** What the file picker does when the user chooses `files`. */
async function pick(el: UiFileUpload, ...files: File[]) {
  const input = picker(el);
  input.files = transfer(files).files;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await el.updateComplete;
}

/** Drags `files` over the drop zone and drops them. */
async function drop(el: UiFileUpload, ...files: File[]) {
  const field = part(el, 'field')!;
  const dataTransfer = transfer(files);
  for (const type of ['dragenter', 'dragover', 'drop']) {
    field.dispatchEvent(new DragEvent(type, { dataTransfer, bubbles: true, cancelable: true }));
  }
  await el.updateComplete;
}

/** Records `input` and `change` on the document. */
function record() {
  const events: string[] = [];
  const on = (e: Event) =>
    events.push(`${e.type}:${(e.target as UiFileUpload).files.map((f) => f.name).join(',')}`);
  document.addEventListener('input', on);
  document.addEventListener('change', on);
  return {
    events,
    stop: () => {
      document.removeEventListener('input', on);
      document.removeEventListener('change', on);
    },
  };
}

/** A controllable upload: each call is kept with its progress callback and settle functions. */
function uploader() {
  const calls: {
    file: File;
    progress: (n: number) => void;
    signal: AbortSignal;
    resolve: () => void;
    reject: (e: unknown) => void;
  }[] = [];
  const upload: FileUploader = (f, progress, signal) =>
    new Promise((resolve, reject) => {
      calls.push({ file: f, progress, signal, resolve: () => resolve(undefined), reject });
    });
  return { upload: vi.fn(upload), calls };
}

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}
/** Waits until the element `locator` finds has focus (inside shadow roots too). */
const focused = (locator: ReturnType<typeof page.getByRole>) =>
  expect.poll(() => active()).toBe(locator.element());

const announced = (politeness = 'polite') =>
  document.querySelector(`[data-ui-announcer="${politeness}"]`)?.textContent ?? '';

afterEach(() => vi.restoreAllMocks());

describe('ui-file-upload', () => {
  describe('rendering', () => {
    test('defines ui-file-upload with the documented defaults', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      expect(customElements.get('ui-file-upload')).toBe(UiFileUpload);
      expect([el.multiple, el.accept, el.maxSize, el.upload]).toEqual([
        false,
        undefined,
        undefined,
        undefined,
      ]);
      expect(el.files).toEqual([]);
      expect(el.getAttributeNames()).toEqual(['label']);
      expect(part(el, 'body')).toBeNull();
      expect(part(el, 'hint')!.hidden).toBe(true);
      expect(part(el, 'icon')).not.toBeNull();
      expect(picker(el).hidden).toBe(true);
    });

    test('the drop zone is a button named by the label and its text, described by the hint', async () => {
      await fixture(
        html`<ui-file-upload label="Attachments" hint="PDF, up to 2 MB."></ui-file-upload>`,
      );
      await expect.element(zone()).toHaveAccessibleDescription('PDF, up to 2 MB.');
      await expect.element(zone()).toHaveAttribute('aria-invalid', 'false');
    });

    test('takes its name from the label slot and shows the required marker', async () => {
      const el = await fixture<UiFileUpload>(html`
        <ui-file-upload required><span slot="label">Invoices</span></ui-file-upload>
      `);
      await expect.element(zone('Invoices')).toBeVisible();
      expect(part(el, 'label')!.querySelector('.required')).not.toBeNull();
    });

    test('passes accept and multiple to the native picker', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="A" accept=".pdf,image/*" multiple></ui-file-upload>`,
      );
      expect(picker(el).accept).toBe('.pdf,image/*');
      expect(picker(el).multiple).toBe(true);
    });

    test('warns in development when there is no label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-file-upload></ui-file-upload>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-file-upload> needs a label'));
    });
  });

  describe('choosing files', () => {
    test('every key in the keyboard map opens the picker', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      const open = vi.spyOn(picker(el), 'click').mockImplementation(() => {});
      await testKeyboardMap(el, fileUploadKeyboard, {
        setup: () => {
          open.mockClear();
          el.focus();
        },
        expect: {
          Enter: () => expect(open).toHaveBeenCalledOnce(),
          ' ': () => expect(open).toHaveBeenCalledOnce(),
        },
      });
    });

    test('a click on the drop zone opens the picker, but not when disabled', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      const open = vi.spyOn(picker(el), 'click').mockImplementation(() => {});
      await userEvent.click(zone());
      expect(open).toHaveBeenCalledOnce();
      el.disabled = true;
      await el.updateComplete;
      await expect.element(zone()).toBeDisabled();
    });

    test('lists picked files with their size and fires input and change once', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" lang="en" multiple></ui-file-upload>`,
      );
      const { events, stop } = record();
      await pick(el, pdf('a.pdf', 1500), png('b.png', 2_500_000));
      stop();
      expect(events).toEqual(['input:a.pdf,b.png', 'change:a.pdf,b.png']);
      expect(el.files.map((f) => f.name)).toEqual(['a.pdf', 'b.png']);
      expect(rows(el).map((r) => r.querySelector('.status')!.textContent!.trim())).toEqual([
        '1.5 kB',
        '2.5 MB',
      ]);
      await expect.element(page.getByRole('list', { name: 'Attachments' })).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Remove a.pdf' })).toBeVisible();
    });

    test('adds to the list with multiple, and replaces the file without it', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" multiple></ui-file-upload>`,
      );
      await pick(el, pdf('a.pdf'));
      await drop(el, pdf('b.pdf'));
      expect(el.files.map((f) => f.name)).toEqual(['a.pdf', 'b.pdf']);
      el.multiple = false;
      await el.updateComplete;
      await drop(el, pdf('c.pdf'), pdf('d.pdf'));
      expect(el.files.map((f) => f.name)).toEqual(['c.pdf']);
    });

    test('picking nothing changes nothing', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      const { events, stop } = record();
      await pick(el);
      stop();
      expect(events).toEqual([]);
    });

    test('the native input event of the picker does not leave the element', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      const spy = vi.fn();
      el.addEventListener('input', spy);
      picker(el).dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('drag and drop', () => {
    test('shows the dragging state while files are over the drop zone', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      const field = part(el, 'field')!;
      const enter = new DragEvent('dragenter', { bubbles: true, cancelable: true });
      field.dispatchEvent(enter);
      expect(enter.defaultPrevented).toBe(true);
      expect(el.matches(':state(dragging)')).toBe(true);
      field.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true }));
      field.dispatchEvent(new DragEvent('dragleave', { bubbles: true }));
      expect(el.matches(':state(dragging)')).toBe(true); // still over a child
      field.dispatchEvent(new DragEvent('dragleave', { bubbles: true }));
      expect(el.matches(':state(dragging)')).toBe(false);
    });

    test('a drop adds the files and fires the events', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      const { events, stop } = record();
      await drop(el, pdf('dropped.pdf'));
      stop();
      expect(el.files.map((f) => f.name)).toEqual(['dropped.pdf']);
      expect(events).toEqual(['input:dropped.pdf', 'change:dropped.pdf']);
      expect(el.matches(':state(dragging)')).toBe(false);
    });

    test('disabled and read-only drop zones take no drops', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" readonly></ui-file-upload>`,
      );
      await drop(el, pdf());
      expect(el.files).toEqual([]);
      el.readonly = false;
      el.disabled = true;
      await el.updateComplete;
      await drop(el, pdf());
      expect(el.files).toEqual([]);
      expect(el.matches(':state(dragging)')).toBe(false);
    });
  });

  describe('type and size checks', () => {
    test('rejects types accept does not list, by extension, MIME type or wildcard', async () => {
      const el = await fixture<UiFileUpload>(html`
        <ui-file-upload label="Attachments" accept=".PDF, image/*, application/json" multiple>
        </ui-file-upload>
      `);
      await pick(
        el,
        file('Scan.pdf'),
        png(),
        file('data.json', 5, 'application/json'),
        file('notes.txt', 5, 'text/plain'),
      );
      expect(el.files.map((f) => f.name)).toEqual(['Scan.pdf', 'photo.png', 'data.json']);
      const rejected = rows(el).find((r) => r.dataset.status === 'rejected')!;
      expect(rejected.textContent).toContain('notes.txt');
      expect(rejected.textContent).toContain('File type not allowed');
    });

    test('rejects files over max-size, lists them and announces why', async () => {
      const el = await fixture<UiFileUpload>(html`
        <ui-file-upload label="Attachments" max-size="2000000" lang="en" multiple></ui-file-upload>
      `);
      const { events, stop } = record();
      await pick(el, pdf('big.pdf', 2_000_001));
      stop();
      expect(el.files).toEqual([]);
      expect(events).toEqual([]); // nothing accepted, nothing changed
      expect(rows(el)[0]!.textContent).toContain('Larger than 2 MB');
      await expect.poll(() => announced()).toBe('big.pdf: Larger than 2 MB');
    });

    test('rejected files stay out of FormData and can be removed without events', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-file-upload label="Attachments" name="files" accept=".pdf"></ui-file-upload>
        </form>
      `);
      const el = form.querySelector('ui-file-upload')!;
      await pick(el, png());
      expect(new FormData(form).getAll('files')).toEqual([]);
      const { events, stop } = record();
      await userEvent.click(page.getByRole('button', { name: 'Remove photo.png' }));
      stop();
      expect(events).toEqual([]);
      expect(rows(el)).toHaveLength(0);
    });
  });

  describe('uploads', () => {
    test('uploads each accepted file with progress, then marks it uploaded', async () => {
      const { upload, calls } = uploader();
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" .upload=${upload}></ui-file-upload>`,
      );
      await pick(el, pdf());
      expect(upload).toHaveBeenCalledOnce();
      expect(calls[0]!.file.name).toBe('report.pdf');
      const bar = page.getByRole('progressbar', { name: 'report.pdf' });
      await expect.element(bar).toHaveAttribute('value', '0');
      calls[0]!.progress(0.4);
      await expect.element(bar).toHaveAttribute('value', '40');
      calls[0]!.progress(7); // clamped
      await expect.element(bar).toHaveAttribute('value', '100');
      calls[0]!.resolve();
      await expect.poll(() => rows(el)[0]!.dataset.status).toBe('done');
      expect(rows(el)[0]!.textContent).toContain('Uploaded');
      expect(el.shadowRoot!.querySelector('progress')).toBeNull();
      await expect.poll(() => announced()).toBe('report.pdf: Uploaded');
    });

    test('a failed upload can be retried', async () => {
      const { upload, calls } = uploader();
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" .upload=${upload}></ui-file-upload>`,
      );
      await pick(el, pdf());
      calls[0]!.reject(new Error('offline'));
      await expect.poll(() => rows(el)[0]!.dataset.status).toBe('error');
      expect(rows(el)[0]!.textContent).toContain('Upload failed');
      await expect.poll(() => announced('assertive')).toBe('report.pdf: Upload failed');
      expect(el.files).toHaveLength(1); // still attached
      await userEvent.click(page.getByRole('button', { name: 'Retry report.pdf' }));
      expect(upload).toHaveBeenCalledTimes(2);
      await expect.poll(() => rows(el)[0]!.dataset.status).toBe('uploading');
      await focused(page.getByRole('button', { name: 'Remove report.pdf' }));
      calls[1]!.resolve();
      await expect.poll(() => rows(el)[0]!.dataset.status).toBe('done');
    });

    test('removing a file aborts its upload and ignores the late result', async () => {
      const { upload, calls } = uploader();
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" .upload=${upload}></ui-file-upload>`,
      );
      await pick(el, pdf());
      await userEvent.click(page.getByRole('button', { name: 'Remove report.pdf' }));
      expect(calls[0]!.signal.aborted).toBe(true);
      calls[0]!.progress(0.5);
      calls[0]!.resolve();
      await el.updateComplete;
      expect(rows(el)).toHaveLength(0);
      expect(el.files).toEqual([]);
    });

    test('an upload that resolves after an abort counts as failed', async () => {
      const { upload, calls } = uploader();
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" .upload=${upload}></ui-file-upload>`,
      );
      await pick(el, pdf());
      el.remove(); // disconnecting aborts uploads
      expect(calls[0]!.signal.aborted).toBe(true);
      document.body.append(el);
      calls[0]!.resolve();
      await expect.poll(() => rows(el)[0]?.dataset.status).toBe('error');
      el.remove();
    });
  });

  describe('removing and focus', () => {
    test('focus() lands on the drop zone button', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      el.focus();
      expect(el.shadowRoot!.activeElement).toBe(part(el, 'control'));
    });

    test('removing moves focus to the next file, then the previous one, then the drop zone', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" multiple></ui-file-upload>`,
      );
      await pick(el, pdf('a.pdf'), pdf('b.pdf'), pdf('c.pdf'));
      const { events, stop } = record();
      await userEvent.click(page.getByRole('button', { name: 'Remove b.pdf' }));
      await focused(page.getByRole('button', { name: 'Remove c.pdf' }));
      await userEvent.keyboard('{Enter}');
      await focused(page.getByRole('button', { name: 'Remove a.pdf' }));
      await userEvent.keyboard(' ');
      await focused(zone());
      stop();
      expect(events).toEqual([
        'input:a.pdf,c.pdf',
        'change:a.pdf,c.pdf',
        'input:a.pdf',
        'change:a.pdf',
        'input:',
        'change:',
      ]);
    });

    test('Tab goes from the drop zone through the file buttons', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" multiple></ui-file-upload>`,
      );
      await pick(el, pdf('a.pdf'), pdf('b.pdf'));
      el.focus();
      await userEvent.tab();
      await focused(page.getByRole('button', { name: 'Remove a.pdf' }));
      await userEvent.tab();
      await focused(page.getByRole('button', { name: 'Remove b.pdf' }));
    });
  });

  describe('events from code', () => {
    test('setting files from code replaces the list and fires nothing', async () => {
      const { upload } = uploader();
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-file-upload label="Attachments" name="files" .upload=${upload}></ui-file-upload>
        </form>
      `);
      const el = form.querySelector('ui-file-upload')!;
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      const a = pdf('a.pdf');
      el.files = [a];
      await el.updateComplete;
      expect(el.files).toEqual([a]);
      expect(new FormData(form).getAll('files')).toEqual([a]);
      expect(upload).not.toHaveBeenCalled();
      const before = rows(el)[0];
      el.files = [a]; // the same files: nothing changes
      await el.updateComplete;
      expect(rows(el)[0]).toBe(before);
      el.files = null;
      await el.updateComplete;
      expect(el.files).toEqual([]);
      el.accept = '.png';
      el.maxSize = 1;
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('forms', () => {
    test('submits each accepted file under name', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form><ui-file-upload label="Attachments" name="docs" multiple></ui-file-upload></form>
      `);
      const el = form.querySelector('ui-file-upload')!;
      const [a, b] = [pdf('a.pdf'), pdf('b.pdf')];
      await pick(el, a, b);
      expect(new FormData(form).getAll('docs')).toEqual([a, b]);
    });

    test('a name set after the first render is used', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><ui-file-upload label="Attachments"></ui-file-upload></form>`,
      );
      const el = form.querySelector('ui-file-upload')!;
      const a = pdf();
      await pick(el, a);
      expect([...new FormData(form).keys()]).toEqual([]);
      el.name = 'docs';
      await el.updateComplete;
      expect(new FormData(form).getAll('docs')).toEqual([a]);
    });

    test('form.reset() clears the files, aborts uploads and hides errors', async () => {
      const { upload, calls } = uploader();
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-file-upload
            label="Attachments"
            name="docs"
            required
            .upload=${upload}
          ></ui-file-upload>
        </form>
      `);
      const el = form.querySelector('ui-file-upload')!;
      el.reportValidity();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      await pick(el, pdf());
      form.reset();
      await el.updateComplete;
      expect(calls[0]!.signal.aborted).toBe(true);
      expect(el.files).toEqual([]);
      expect(rows(el)).toHaveLength(0);
      expect(new FormData(form).getAll('docs')).toEqual([]);
      expect(el.matches(':state(user-invalid)')).toBe(false);
    });

    test('required: the browser message after leaving the drop zone, cleared by a file', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments" required></ui-file-upload>`,
      );
      expect(el.validity.valueMissing).toBe(true);
      expect(el.validationMessage).toBe(picker(el).validationMessage);
      expect(el.matches(':state(user-invalid)')).toBe(false);
      el.focus();
      await userEvent.tab();
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      await expect.element(zone()).toHaveAttribute('aria-invalid', 'true');
      expect(part(el, 'error')!.textContent).toBe(el.validationMessage);
      await pick(el, pdf());
      expect(el.validity.valid).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(false);
    });

    test('a submit attempt shows the error and focuses the drop zone', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-file-upload label="Attachments" name="docs" required></ui-file-upload>
          <ui-button type="submit">Send</ui-button>
        </form>
      `);
      const el = form.querySelector('ui-file-upload')!;
      await userEvent.click(page.getByRole('button', { name: 'Send' }));
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      await focused(zone());
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      el.setCustomValidity('Wait for the uploads to finish.');
      el.reportValidity();
      await el.updateComplete;
      expect(part(el, 'error')!.textContent).toBe('Wait for the uploads to finish.');
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset disabled>
            <ui-file-upload label="Attachments" name="docs"></ui-file-upload>
          </fieldset>
        </form>
      `);
      const el = form.querySelector('ui-file-upload')!;
      el.files = [pdf()];
      await el.updateComplete;
      await expect.element(zone()).toBeDisabled();
      await expect.element(page.getByRole('button', { name: 'Remove report.pdf' })).toBeDisabled();
      expect(new FormData(form).has('docs')).toBe(false);
    });

    test('files are not restored from saved form state', async () => {
      const el = await fixture<UiFileUpload>(
        html`<ui-file-upload label="Attachments"></ui-file-upload>`,
      );
      el.formStateRestoreCallback('x', 'restore');
      await el.updateComplete;
      expect(el.files).toEqual([]);
    });
  });

  describe('RTL', () => {
    test('puts the file buttons at the inline end under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div dir="rtl" style="inline-size: 20rem">
          <ui-file-upload label="المرفقات"></ui-file-upload>
        </div>
      `);
      const el = wrapper.querySelector('ui-file-upload')!;
      el.files = [pdf()];
      await el.updateComplete;
      const name = el.shadowRoot!.querySelector('.name')!.getBoundingClientRect();
      const remove = el.shadowRoot!.querySelector('.remove')!.getBoundingClientRect();
      expect(remove.right).toBeLessThanOrEqual(name.left);
    });
  });
});
