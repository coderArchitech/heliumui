import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { announce } from '@heliumui/core/announce';
import { FormAssociated, type FormValue } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { check, close } from '@heliumui/core/icons';
import { LocalizeController } from '@heliumui/core/localize';

import styles from './file-upload.styles.js';

/**
 * Uploads one file for `ui-file-upload`. Call `onProgress` with the uploaded fraction (0 to 1);
 * stop when `signal` aborts (the user removed the file). Resolve when done, reject on failure.
 */
export type FileUploader = (
  file: File,
  onProgress: (fraction: number) => void,
  signal: AbortSignal,
) => Promise<unknown>;

/** Where a listed file is: `ready` (no `upload`), `uploading`, `done`, `error` or `rejected`. */
export type FileStatus = 'ready' | 'uploading' | 'done' | 'error' | 'rejected';

/** Keyboard support: the drop zone is a native button; the list has native buttons. */
export const fileUploadKeyboard = [
  { keys: ['Enter', ' '], action: 'Drop zone: open the file picker' },
] as const satisfies KeyboardMap;

interface Item {
  id: number;
  file: File;
  status: FileStatus;
  /** Uploaded fraction, 0 to 1. */
  progress: number;
  /** Why the file was rejected. */
  reason?: string;
  controller?: AbortController;
}

const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'];

/** Does `accept` (`image/*,.pdf,application/json`) allow `file`? An empty list allows all. */
const accepts = (file: File, accept = '') =>
  !accept.trim() ||
  accept.split(',').some((entry) => {
    const t = entry.trim().toLowerCase();
    const type = file.type.toLowerCase();
    return t.startsWith('.')
      ? file.name.toLowerCase().endsWith(t)
      : t.endsWith('/*')
        ? type.startsWith(t.slice(0, -1))
        : type === t;
  });

let nextId = 0;

/**
 * A drop zone and file list for attaching files to a form: drag files onto it or press it to
 * choose them. Files that `accept` or `max-size` rule out are listed with the reason and not
 * submitted. With an `upload` callback, each accepted file uploads at once with progress, and
 * failed uploads can be retried. The files are submitted under `name`.
 *
 * @tag ui-file-upload
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @model files change
 * @keyboard fileUploadKeyboard
 * @reserve display: block; min-block-size: 6rem
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the drop zone, for example the allowed types. Use the `hint` attribute for plain text.
 * @csspart label - The `<label>`.
 * @csspart field - The drop zone around the button; it takes dropped files.
 * @csspart control - The native `<button>` that opens the file picker.
 * @csspart icon - The upload glyph in the button.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @csspart body - The list of files. Not rendered when there are none.
 * @cssprop --ui-file-upload-radius - Corner radius of the drop zone. Defaults to `--ui-radius-control`.
 * @cssprop --ui-file-upload-bg - Drop zone background. Defaults to `--ui-color-control-bg`.
 * @cssprop --ui-file-upload-border-color - Drop zone border colour. Defaults to `--ui-color-border-default`.
 * @cssstate dragging - Files are dragged over the drop zone.
 * @cssstate user-invalid - Required and empty, after the user left the drop zone or tried to submit.
 * @event input - Fires when the user adds or removes accepted files. Not fired for rejected files or from code.
 * @event change - Fires with `input`.
 */
export class UiFileUpload extends FormAssociated(UiElement) {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    hint: { reflect: true, useDefault: true },
    accept: { reflect: true },
    multiple: { type: Boolean, reflect: true, useDefault: true },
    maxSize: { type: Number, attribute: 'max-size', reflect: true },
    upload: { attribute: false },
  };

  /** Visible label. Every file upload needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the drop zone. The `hint` slot takes rich content. */
  hint = '';

  /**
   * Allowed types, as on `<input type="file">`: extensions (`.pdf`), MIME types
   * (`application/json`) and wildcards (`image/*`), comma-separated. Other files are rejected.
   */
  accept?: string;

  /** Takes several files. Without it, a new file replaces the current one. */
  multiple = false;

  /** Largest file size allowed, in bytes. Larger files are rejected. */
  maxSize?: number;

  /**
   * Uploads each accepted file as soon as it is added (TDD §20: uploading is the app's job).
   * Without it, files are only listed and submitted with the form.
   */
  upload?: FileUploader;

  /** The hidden native file input: the picker, and the `required` validity the element mirrors. */
  protected override validationTarget: HTMLInputElement | null = null;

  readonly #localize = new LocalizeController(this);
  readonly #slots = new HasSlotController(this, ['label', 'hint']);
  #items: Item[] = [];
  /** Nested `dragenter`/`dragleave` count over the drop zone. */
  #drag = 0;

  /**
   * The accepted files (not the rejected ones), in the order they were added. Setting it from
   * code replaces the list without checks, uploads or events (`[]` or `null` clears it);
   * setting the same files again changes nothing.
   */
  get files(): File[] {
    return this.#accepted.map((item) => item.file);
  }
  set files(files: readonly File[] | null) {
    const list = [...(files ?? [])];
    const current = this.files;
    if (list.length === current.length && list.every((f, i) => f === current[i])) return;
    for (const item of this.#items) item.controller?.abort();
    this.#items = list.map((file) => ({ id: nextId++, file, status: 'ready', progress: 0 }));
    this.updateFormValue();
    this.requestUpdate();
  }

  get #accepted() {
    return this.#items.filter((item) => item.status !== 'rejected');
  }

  get #locked() {
    return this.isDisabled || this.readonly;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    // Stop uploads: they fail and can be retried if the element comes back.
    for (const item of this.#items) item.controller?.abort();
  }

  /** @internal */
  override formResetCallback(): void {
    for (const item of this.#items) item.controller?.abort();
    this.#items = [];
    super.formResetCallback();
    this.updateFormValue();
    this.requestUpdate();
  }

  protected override formValue(): FormValue {
    if (!this.name) return null;
    const data = new FormData();
    for (const file of this.files) data.append(this.name, file);
    return data;
  }

  /** No restore state: files are never restored (browsers do not restore file inputs either). */
  protected override formState(): FormValue {
    return null;
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('input');
  }

  protected override updated(changed: PropertyValues): void {
    // The hidden input holds the accepted files, so its `required` check (and message) is the
    // browser's. It runs before `super.updated()`, which reads that input's validity.
    const input = this.validationTarget;
    if (input && typeof DataTransfer === 'function') {
      const transfer = new DataTransfer();
      for (const file of this.files) transfer.items.add(file);
      input.files = transfer.files;
    }
    if (changed.has('name')) this.updateFormValue();
    super.updated(changed);
  }

  /** Adds files from the picker or a drop, checks them, starts uploads and fires events. */
  #add(list: FileList | File[]) {
    let files = [...list];
    if (!files.length || this.#locked) return;
    const before = this.#accepted.length;
    if (!this.multiple) {
      files = files.slice(0, 1);
      for (const item of this.#items) item.controller?.abort();
      this.#items = [];
    }
    const max = this.maxSize;
    for (const file of files) {
      const reason = !accepts(file, this.accept)
        ? this.#localize.term('fileTypeNotAllowed')
        : max !== undefined && file.size > max
          ? this.#localize.term('fileTooLarge', this.#bytes(max))
          : undefined;
      const item: Item = {
        id: nextId++,
        file,
        status: reason ? 'rejected' : 'ready',
        progress: 0,
        reason,
      };
      this.#items.push(item);
      if (reason) announce(`${file.name}: ${reason}`);
      else this.#start(item);
    }
    this.requestUpdate();
    if (this.#accepted.length || before) this.#changed();
  }

  /** Pushes the form value and fires `input` and `change` from a user action. */
  #changed() {
    this.updateFormValue();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Uploads `item` with the `upload` callback, if there is one. */
  #start(item: Item) {
    const upload = this.upload;
    if (!upload) return;
    const controller = new AbortController();
    Object.assign(item, { status: 'uploading', progress: 0, controller });
    const { signal } = controller;
    const settle = (status: FileStatus) => {
      if (item.controller !== controller) return; // removed or retried meanwhile
      item.status = status;
      item.controller = undefined;
      this.requestUpdate();
      announce(
        `${item.file.name}: ${this.#localize.term(status === 'done' ? 'uploaded' : 'uploadFailed')}`,
        { politeness: status === 'done' ? 'polite' : 'assertive' },
      );
    };
    upload(
      item.file,
      (fraction) => {
        if (signal.aborted) return;
        item.progress = Math.min(1, Math.max(0, fraction));
        this.requestUpdate();
      },
      signal,
    ).then(
      () => settle(signal.aborted ? 'error' : 'done'),
      () => settle('error'),
    );
  }

  #remove(item: Item) {
    const index = this.#items.indexOf(item);
    item.controller?.abort();
    item.controller = undefined;
    this.#items.splice(index, 1);
    this.requestUpdate();
    if (item.status !== 'rejected') this.#changed();
    // Focus the next file's remove button, else the previous one's, else the drop zone.
    const next = this.#items[index] ?? this.#items[index - 1];
    void this.updateComplete.then(() =>
      (
        (next && this.renderRoot.querySelector<HTMLElement>(`#x${next.id}`)) ||
        this.renderRoot.querySelector<HTMLElement>('#control')
      )?.focus(),
    );
  }

  #retry(item: Item) {
    this.#start(item);
    this.requestUpdate();
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector<HTMLElement>(`#x${item.id}`)?.focus(),
    );
  }

  /** A byte count in the language's format with the largest fitting unit: "1.5 MB". */
  #bytes(n: number) {
    let unit = 0;
    while (n >= 1000 && unit < 3) {
      n /= 1000;
      unit++;
    }
    return this.#localize.number(n, {
      style: 'unit',
      unit: UNITS[unit],
      unitDisplay: 'short',
      maximumFractionDigits: unit ? 1 : 0,
    });
  }

  #onPick(event: Event) {
    const input = event.target as HTMLInputElement;
    this.#add(input.files ?? []);
  }

  #onDrag(event: DragEvent) {
    if (this.#locked) return;
    event.preventDefault(); // allows the drop
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    if (event.type === 'dragenter') this.#drag++;
    if (event.type === 'dragleave') this.#drag--;
    if (event.type === 'drop') {
      this.#drag = 0;
      this.#add(event.dataTransfer?.files ?? []);
    }
    this.internals.states[this.#drag > 0 ? 'add' : 'delete']('dragging');
  }

  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasLabel = !!this.label || this.#slots.has('label');
    const hasHint = !!this.hint || this.#slots.has('hint');
    const drag = (e: DragEvent) => this.#onDrag(e);
    return html`
      <label part="label" id="label" for="control" ?hidden=${!hasLabel}
        ><slot name="label">${this.label}</slot>${
          this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
        }</label
      >
      <div part="field" @dragenter=${drag} @dragover=${drag} @dragleave=${drag} @drop=${drag}>
        <button
          part="control"
          id="control"
          type="button"
          aria-labelledby="label drop"
          aria-describedby="hint error"
          aria-invalid=${error ? 'true' : 'false'}
          ?disabled=${this.isDisabled}
          @click=${() => !this.#locked && this.validationTarget?.click()}
          @blur=${this.markTouched}
        >
          <svg
            part="icon"
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
          </svg>
          <span id="drop">${this.#localize.term('dropFiles')}</span>
        </button>
      </div>
      <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
      <div part="error" id="error" aria-live="polite">${error}</div>
      <input
        type="file"
        hidden
        aria-hidden="true"
        tabindex="-1"
        accept=${this.accept ?? nothing}
        ?multiple=${this.multiple}
        ?required=${this.required}
        @input=${(e: Event) => e.stopPropagation()}
        @change=${this.#onPick}
      />
      ${
        this.#items.length
          ? html`<ul part="body" aria-labelledby="label">
              ${this.#items.map((item) => this.#renderItem(item))}
            </ul>`
          : nothing
      }
    `;
  }

  #renderItem(item: Item) {
    const { id, file, status } = item;
    const failed = status === 'error' || status === 'rejected';
    const term = (key: 'remove' | 'retry') => this.#localize.term(key);
    return html`<li data-status=${status}>
      <span class="name" id="n${id}">${file.name}</span>
      <span class="status"
        >${this.#bytes(file.size)}${
          status === 'done'
            ? html` · ${check()} ${this.#localize.term('uploaded')}`
            : failed
              ? html` · ${item.reason ?? this.#localize.term('uploadFailed')}`
              : nothing
        }</span
      >
      ${
        status === 'uploading'
          ? html`<progress
              aria-labelledby="n${id}"
              max="100"
              .value=${Math.round(item.progress * 100)}
            ></progress>`
          : nothing
      }
      <span class="actions">
        ${
          status === 'error'
            ? html`<button
                type="button"
                id="r${id}"
                aria-labelledby="r${id} n${id}"
                ?disabled=${this.#locked}
                @click=${() => this.#retry(item)}
              >
                ${term('retry')}
              </button>`
            : nothing
        }
        <button
          type="button"
          class="remove"
          id="x${id}"
          aria-labelledby="xl${id} n${id}"
          ?disabled=${this.#locked}
          @click=${() => this.#remove(item)}
        >
          <span id="xl${id}" hidden>${term('remove')}</span>${close()}
        </button>
      </span>
    </li>`;
  }
}
