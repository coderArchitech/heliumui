/**
 * Translation registry, `LocalizeController`, cached `Intl` formatters and the pseudo-locale
 * (TDD §17).
 *
 * No locale data is bundled: formatting uses `Intl`, English strings are built in, and other
 * languages are registered with {@link registerTranslation}.
 *
 * @module
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit';

/**
 * Every built-in string the components use. Apps registering their own translation get a
 * type error for any missing key.
 */
export interface Translation {
  /** BCP 47 language tag, for example `de` or `pt-BR`. */
  $code: string;
  /** Writing direction of the language. */
  $dir: 'ltr' | 'rtl';
  /** Character counter of a text field with a maximum length (`ui-textarea`). */
  characterCount: (count: number, max: number) => string;
  close: string;
  clearEntry: string;
  /** Accessible name of the button that opens a date field's calendar, and of the calendar (`ui-date-picker`). */
  chooseDate: string;
  /** Error of a date field whose text is not a date (`ui-date-picker`, `ui-date-range-picker`). */
  invalidDate: string;
  /** Error of a date `isDateDisabled` rejects (`ui-date-picker`, `ui-date-range-picker`). */
  dateUnavailable: string;
  /** Text of a file upload's drop zone, a button that opens the file picker (`ui-file-upload`). */
  dropFiles: string;
  /** A file over `max-size` (`ui-file-upload`): "Larger than 2 MB". */
  fileTooLarge: (max: string) => string;
  /** A file whose type `accept` does not allow (`ui-file-upload`). */
  fileTypeNotAllowed: string;
  /** Accessible name of the button that lowers a number by one step (`ui-number-input`). */
  decrement: string;
  /** Accessible name of the button that raises a number by one step (`ui-number-input`). */
  increment: string;
  /** Error of a number field whose text is not a number (`ui-number-input`). */
  invalidNumber: string;
  /** Accessible name of a page button (`ui-pagination`): "Page 3". */
  goToPage: (page: string) => string;
  /** Items shown on this page, from a total (`ui-pagination`): "21–30 of 248". */
  itemRange: (start: string, end: string, total: string) => string;
  loading: string;
  nextMonth: string;
  /** Shown in an open list that has no matching options (`ui-combobox`, `ui-multi-select`). */
  noResults: string;
  nextPage: string;
  opensInNewTab: string;
  /** Accessible name of the preset ranges next to the calendar (`ui-date-range-picker`). */
  presets: string;
  /** Accessible name of the pagination landmark (`ui-pagination`). */
  pagination: string;
  previousMonth: string;
  previousPage: string;
  remove: string;
  /** Button that uploads a failed file again (`ui-file-upload`). */
  retry: string;
  rowsPerPage: string;
  /** Accessible name of the checkbox that selects every row (`ui-table`). */
  selectAllRows: string;
  /** Accessible name of a row's selection checkbox, from the row's first cell (`ui-table`). */
  selectRow: (name: string) => string;
  selectedCount: (count: number) => string;
  /** Announced when the user sorts a column ascending (`ui-data-grid`): "Sorted by Name, ascending". */
  sortedAscending: (column: string) => string;
  /** Announced when the user sorts a column descending (`ui-data-grid`). */
  sortedDescending: (column: string) => string;
  /** Announced when the user removes the sort (`ui-data-grid`). */
  sortCleared: string;
  /** Accessible name of a column's filter (`ui-data-grid`): "Filter Name". */
  filterColumn: (column: string) => string;
  /** Lower and upper bound inputs of a number or date filter (`ui-data-grid`). */
  filterFrom: string;
  filterTo: string;
  /** The set filter option that keeps every row (`ui-data-grid`). */
  filterAll: string;
  /** Announced when the user filters (`ui-data-grid`): "248 rows". */
  rowCount: (count: number) => string;
  /** Announced when the user resizes a column (`ui-data-grid`): "Name, 180 pixels". */
  columnResized: (column: string, width: number) => string;
  /** Accessible name of a column's menu button and menu (`ui-data-grid`): "Name column options". */
  columnOptions: (column: string) => string;
  /** Column menu items (`ui-data-grid`). Left and right are visual: they swap meaning in RTL. */
  moveColumnLeft: string;
  moveColumnRight: string;
  pinColumnLeft: string;
  pinColumnRight: string;
  unpinColumn: string;
  widenColumn: string;
  narrowColumn: string;
  /** Announced when the user moves or pins a column (`ui-data-grid`): "Name, column 3". */
  columnMoved: (column: string, position: number) => string;
  /** Error of a required group with nothing checked (`ui-checkbox-group`). */
  selectAtLeastOne: string;
  /** Status of a file whose upload finished (`ui-file-upload`). */
  uploaded: string;
  /** Status of a file whose upload failed (`ui-file-upload`). */
  uploadFailed: string;
  /** Error of a required single choice with nothing chosen (`ui-radio-group`). */
  selectOne: string;
}

/** A translation key (not `$code` or `$dir`). */
export type TranslationKey = Exclude<keyof Translation, `$${string}`>;

/** Arguments a key's function takes (none for plain strings). */
export type TranslationArgs<K extends TranslationKey> = Translation[K] extends (
  ...args: infer A
) => string
  ? A
  : [];

/** The built-in English strings. Always registered; the last fallback. */
export const en: Translation = {
  $code: 'en',
  $dir: 'ltr',
  characterCount: (count, max) => `${count} of ${max} characters`,
  close: 'Close',
  clearEntry: 'Clear entry',
  chooseDate: 'Choose date',
  invalidDate: 'Enter a valid date.',
  dateUnavailable: 'This date is not available.',
  dropFiles: 'Drop files here or browse',
  fileTooLarge: (max) => `Larger than ${max}`,
  fileTypeNotAllowed: 'File type not allowed',
  decrement: 'Decrease',
  increment: 'Increase',
  invalidNumber: 'Enter a number.',
  goToPage: (page) => `Page ${page}`,
  itemRange: (start, end, total) => `${start}–${end} of ${total}`,
  loading: 'Loading',
  nextMonth: 'Next month',
  noResults: 'No results',
  nextPage: 'Next page',
  opensInNewTab: 'opens in a new tab',
  presets: 'Presets',
  pagination: 'Pagination',
  previousMonth: 'Previous month',
  previousPage: 'Previous page',
  remove: 'Remove',
  retry: 'Retry',
  rowsPerPage: 'Rows per page',
  selectAllRows: 'Select all rows',
  selectRow: (name) => `Select ${name}`,
  selectedCount: (count) => (count === 1 ? '1 item selected' : `${count} items selected`),
  sortedAscending: (column) => `Sorted by ${column}, ascending`,
  sortedDescending: (column) => `Sorted by ${column}, descending`,
  sortCleared: 'Not sorted',
  filterColumn: (column) => `Filter ${column}`,
  filterFrom: 'From',
  filterTo: 'To',
  filterAll: 'All',
  rowCount: (count) => (count === 1 ? '1 row' : `${count} rows`),
  columnResized: (column, width) => `${column}, ${width} pixels`,
  columnOptions: (column) => `${column} column options`,
  moveColumnLeft: 'Move left',
  moveColumnRight: 'Move right',
  pinColumnLeft: 'Pin to the left',
  pinColumnRight: 'Pin to the right',
  unpinColumn: 'Unpin',
  widenColumn: 'Wider',
  narrowColumn: 'Narrower',
  columnMoved: (column, position) => `${column}, column ${position}`,
  selectAtLeastOne: 'Select at least one option.',
  selectOne: 'Select an option.',
  uploaded: 'Uploaded',
  uploadFailed: 'Upload failed',
};

const translations = new Map<string, Translation>([['en', en]]);
const subscribers = new Set<ReactiveControllerHost>();
let observer: MutationObserver | undefined;

const notify = () => subscribers.forEach((host) => host.requestUpdate());

/**
 * Registers one or more translations and re-renders every connected component. Registering
 * a code again replaces the earlier translation.
 *
 * ```ts
 * import de from '@heliumui/ui/translations/de.js';
 * registerTranslation(de);
 * ```
 *
 * @param translation - Translations to add, keyed by `$code` (case-insensitive).
 */
export function registerTranslation(...translation: Translation[]): void {
  for (const t of translation) translations.set(t.$code.toLowerCase(), t);
  notify();
}

/**
 * Finds the translation for `lang`: exact tag (`de-CH`), then the language (`de`), then
 * English.
 *
 * @param lang - A BCP 47 language tag.
 */
export function getTranslation(lang: string): Translation {
  const code = lang.toLowerCase();
  return translations.get(code) ?? translations.get(code.split('-')[0]!) ?? en;
}

const formatters = new Map<string, unknown>();

/**
 * Returns a cached `Intl` formatter for the constructor, locale and options. Shared with
 * `@heliumui/core/date`, so a page creates each formatter once.
 *
 * @param Ctor - An `Intl` formatter constructor, for example `Intl.DateTimeFormat`.
 * @param locale - A BCP 47 language tag.
 * @param options - The constructor's options.
 */
export function cached<T>(
  Ctor: new (locale: string, options?: object) => T,
  locale: string,
  options?: object,
): T {
  const key = `${Ctor.name}|${locale}|${JSON.stringify(options ?? {})}`;
  let formatter = formatters.get(key) as T | undefined;
  if (!formatter) {
    formatter = new Ctor(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

/** Plain ISO dates (`2026-11-26`) are local dates, not UTC midnight, to avoid a day shift. */
function toDate(value: Date | string): Date {
  const plain = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return plain ? new Date(+plain[1]!, +plain[2]! - 1, +plain[3]!) : new Date(value);
}

/**
 * The first `name` attribute value that matches `pattern` on `node` or its ancestors, crossing
 * shadow boundaries to the host. Duck-typed, so it runs under the SSR DOM shim, which has no
 * `Element`, `ShadowRoot` or parents: there it reads the host only (TDD §18).
 */
function nearest(node: Node | null | undefined, name: string, pattern = /./): string | undefined {
  for (; node; node = node.nodeType === 11 ? (node as ShadowRoot).host : node.parentNode) {
    const value = (node as Partial<Element>).getAttribute?.(name);
    if (value && pattern.test(value)) return value;
  }
}

/**
 * Localises a component: language, direction, translated strings and cached `Intl`
 * formatters. The host re-renders when `<html lang>` or `<html dir>` changes, or when a
 * translation is registered.
 *
 * ```ts
 * readonly #localize = new LocalizeController(this);
 * render() {
 *   return html`<button aria-label=${this.#localize.term('close')}>${close()}</button>`;
 * }
 * ```
 */
export class LocalizeController implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;

  /** @param host - The component. */
  constructor(host: ReactiveControllerHost & HTMLElement) {
    this.#host = host;
    host.addController(this);
  }

  /**
   * The nearest `lang` attribute, crossing shadow boundaries, else `<html lang>`, else `en`.
   * On the server only the host's own `lang` is known.
   */
  get lang(): string {
    return nearest(this.#host, 'lang') || globalThis.document?.documentElement.lang || 'en';
  }

  /**
   * The host's direction. Uses `:dir()`, which inherits through shadow roots and resolves
   * `dir="auto"`. Engines without `:dir()` fall back to the nearest `dir` attribute.
   */
  get dir(): 'ltr' | 'rtl' {
    try {
      return this.#host.matches(':dir(rtl)') ? 'rtl' : 'ltr';
    } catch {
      return (nearest(this.#host, 'dir', /^(ltr|rtl)$/) ?? 'ltr') as 'ltr' | 'rtl';
    }
  }

  /**
   * A translated string: `de-CH`, then `de`, then English. Function entries are called
   * with `args`.
   *
   * @param key - The translation key.
   * @param args - Arguments for keys whose value is a function, for example a count.
   */
  term<K extends TranslationKey>(key: K, ...args: TranslationArgs<K>): string {
    const value = getTranslation(this.lang)[key] ?? en[key];
    return typeof value === 'function' ? (value as (...a: unknown[]) => string)(...args) : value;
  }

  /**
   * Formats a date. Plain ISO dates (`2026-11-26`) are read as local dates.
   *
   * @param value - A `Date` or an ISO 8601 string.
   * @param options - `Intl.DateTimeFormat` options.
   */
  date(value: Date | string, options?: Intl.DateTimeFormatOptions): string {
    return cached(Intl.DateTimeFormat, this.lang, options).format(toDate(value));
  }

  /**
   * Formats a number.
   *
   * @param value - The number.
   * @param options - `Intl.NumberFormat` options.
   */
  number(value: number, options?: Intl.NumberFormatOptions): string {
    return cached(Intl.NumberFormat, this.lang, options).format(value);
  }

  /**
   * Reads a number typed in the language's format: its digits, decimal separator and minus
   * sign; group separators, spaces and the characters of the currency, unit and literal text
   * that `options` adds are skipped. A `.` or `,` that is not a group separator is read as the decimal
   * separator. Percent values are not divided by 100.
   *
   * ```ts
   * localize.parseNumber('1.234,5'); // 1234.5 with lang="de"
   * ```
   *
   * @param text - The typed text.
   * @param options - The `Intl.NumberFormat` options the text was formatted with.
   * @returns The number, or `NaN` when the text is empty or not a number.
   */
  parseNumber(text: string, options?: Intl.NumberFormatOptions): number {
    let digits = '';
    let decimal: string | undefined;
    let skip = '';
    let number = '';
    for (const { type, value } of cached(Intl.NumberFormat, this.lang, {
      ...options,
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).formatToParts(-9876543210.5)) {
      // The integer starts with the digits 9 to 0 (a percent format appends more).
      if (type === 'integer') digits += value;
      else if (type === 'decimal') decimal = value;
      // Group separators, currency, unit, percent and literal text.
      else if (!/^(fraction|minusSign)$/.test(type)) skip += value;
    }
    // Spaces (no-break and narrow ones group digits in some languages) and bidi marks.
    for (const ch of text.replace(/[\s\u200e\u200f\u061c]/g, '')) {
      const digit = digits.indexOf(ch);
      if (digit >= 0) number += 9 - digit;
      else if (/\d/.test(ch)) number += ch;
      else if (ch === decimal || (/[.,]/.test(ch) && !skip.includes(ch))) number += '.';
      else if (/[-\u2212]/.test(ch)) number += '-';
      else if (!skip.includes(ch)) return NaN;
    }
    // `Number()` rejects a lone or repeated sign or separator (`-`, `.`, `1.2.3`, `1-2`).
    return number ? +number : NaN;
  }

  /**
   * Formats a relative time, for example "in 3 days".
   *
   * @param value - Amount; negative values are in the past.
   * @param unit - The unit.
   * @param options - `Intl.RelativeTimeFormat` options. Default `{ numeric: 'auto' }`.
   */
  relativeTime(
    value: number,
    unit: Intl.RelativeTimeFormatUnit,
    options: Intl.RelativeTimeFormatOptions = { numeric: 'auto' },
  ): string {
    return cached(Intl.RelativeTimeFormat, this.lang, options).format(value, unit);
  }

  hostConnected(): void {
    subscribers.add(this.#host);
    if (!observer) {
      // One observer per page, only while a localised component is connected.
      observer = new MutationObserver(notify);
      // `attributeFilter` implies `attributes: true`.
      observer.observe(document.documentElement, { attributeFilter: ['lang', 'dir'] });
    }
  }

  hostDisconnected(): void {
    subscribers.delete(this.#host);
    if (!subscribers.size) {
      observer?.disconnect();
      observer = undefined;
    }
  }
}

const ACCENTS: Record<string, string> = {
  a: 'á',
  b: 'ƀ',
  c: 'ĉ',
  d: 'ď',
  e: 'é',
  f: 'ƒ',
  g: 'ĝ',
  h: 'ĥ',
  i: 'í',
  j: 'ĵ',
  k: 'ķ',
  l: 'ĺ',
  n: 'ñ',
  o: 'ö',
  r: 'ŕ',
  s: 'ş',
  t: 'ţ',
  u: 'ü',
  w: 'ŵ',
  y: 'ý',
  z: 'ž',
  A: 'Á',
  C: 'Ĉ',
  D: 'Ď',
  E: 'É',
  G: 'Ĝ',
  H: 'Ĥ',
  I: 'Í',
  J: 'Ĵ',
  L: 'Ĺ',
  N: 'Ñ',
  O: 'Ö',
  R: 'Ŕ',
  S: 'Ş',
  T: 'Ţ',
  U: 'Ü',
  W: 'Ŵ',
  Y: 'Ý',
  Z: 'Ž',
};

/**
 * Pseudo-localises `text`: accents every letter, pads it by about 40% and brackets it
 * (`Close` → `[Ĉĺöşé ··]`), so clipped or hard-coded strings stand out (FR-I18N-5).
 *
 * @param text - The source string.
 */
export function pseudoLocalize(text: string): string {
  const accented = text.replace(/[a-zA-Z]/g, (ch) => ACCENTS[ch] ?? ch);
  const padding = '·'.repeat(Math.max(1, Math.ceil(text.length * 0.4)));
  return `[${accented} ${padding}]`;
}

/**
 * Builds a pseudo-locale translation from `base` (default English) by running every string
 * and every string function through {@link pseudoLocalize}. Storybook's locale toolbar
 * registers it and sets `lang="en-XA"`.
 *
 * ```ts
 * registerTranslation(createPseudoTranslation());
 * document.documentElement.lang = 'en-XA';
 * ```
 *
 * @param base - The translation to transform.
 * @param code - The language tag to register it under. Default `en-XA`.
 */
export function createPseudoTranslation(base: Translation = en, code = 'en-XA'): Translation {
  const out: Record<string, unknown> = { $code: code, $dir: base.$dir };
  for (const [key, value] of Object.entries(base)) {
    if (key.startsWith('$')) continue;
    out[key] =
      typeof value === 'function'
        ? (...args: unknown[]) => pseudoLocalize((value as (...a: unknown[]) => string)(...args))
        : pseudoLocalize(value as string);
  }
  return out as unknown as Translation;
}
