import { nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { LocalizeController } from '@heliumui/core/localize';

/** What the number is: `Intl.NumberFormat`'s `style`. */
export type FormatNumberType = 'decimal' | 'currency' | 'percent' | 'unit';

/**
 * A number in the reader's language, formatted with `Intl.NumberFormat` (no locale data
 * shipped): grouping, decimals, currencies, percentages, units and compact notation. The
 * language is the nearest `lang` attribute; options are attributes.
 *
 * @tag ui-format-number
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: inline
 */
export class UiFormatNumber extends UiElement {
  static override styles = [UiElement.baseStyles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    value: { type: Number, reflect: true },
    type: { reflect: true, useDefault: true },
    currency: { reflect: true },
    currencyDisplay: { attribute: 'currency-display', reflect: true },
    unit: { reflect: true },
    unitDisplay: { attribute: 'unit-display', reflect: true },
    notation: { reflect: true },
    signDisplay: { attribute: 'sign-display', reflect: true },
    noGrouping: { type: Boolean, attribute: 'no-grouping', reflect: true, useDefault: true },
    minimumIntegerDigits: { type: Number, attribute: 'minimum-integer-digits', reflect: true },
    minimumFractionDigits: { type: Number, attribute: 'minimum-fraction-digits', reflect: true },
    maximumFractionDigits: { type: Number, attribute: 'maximum-fraction-digits', reflect: true },
  };

  /** The number. Nothing is shown when it is missing or not a number. */
  value?: number;

  /** `decimal` (default), `currency` (needs `currency`), `percent` (0.25 → 25%) or `unit` (needs `unit`). */
  type: FormatNumberType = 'decimal';

  /** ISO 4217 currency code for `type="currency"`, for example `EUR`. */
  currency?: string;

  /** How the currency is shown: `symbol` (default), `narrowSymbol`, `code` or `name`. */
  currencyDisplay?: Intl.NumberFormatOptions['currencyDisplay'];

  /** Unit for `type="unit"`, for example `kilobyte` or `kilometer-per-hour`. */
  unit?: string;

  /** How the unit is shown: `short` (default), `narrow` or `long`. */
  unitDisplay?: Intl.NumberFormatOptions['unitDisplay'];

  /** `standard` (default), `scientific`, `engineering` or `compact` (1.2K). */
  notation?: Intl.NumberFormatOptions['notation'];

  /** When to show the sign: `auto` (default), `always`, `exceptZero`, `negative` or `never`. */
  signDisplay?: Intl.NumberFormatOptions['signDisplay'];

  /** Turns off grouping separators (1234567 rather than 1,234,567). */
  noGrouping = false;

  /** Pads the integer part with zeros to at least this many digits. */
  minimumIntegerDigits?: number;

  /** At least this many fraction digits. */
  minimumFractionDigits?: number;

  /** At most this many fraction digits. */
  maximumFractionDigits?: number;

  readonly #localize = new LocalizeController(this);

  /** The `Intl.NumberFormat` options from the attributes. */
  get formatOptions(): Intl.NumberFormatOptions {
    const options: Record<string, unknown> = { style: this.type || 'decimal' };
    for (const key of [
      'currency',
      'currencyDisplay',
      'unit',
      'unitDisplay',
      'notation',
      'signDisplay',
      'minimumIntegerDigits',
      'minimumFractionDigits',
      'maximumFractionDigits',
    ] as const) {
      if (this[key] != null) options[key] = this[key];
    }
    if (this.noGrouping) options['useGrouping'] = false;
    return options;
  }

  override render() {
    const { value } = this;
    if (value == null || isNaN(value)) return nothing;
    try {
      return this.#localize.number(value, this.formatOptions);
    } catch (error) {
      // Invalid options (a missing or unknown currency or unit, digits out of range).
      this.warn(String(error));
      return nothing;
    }
  }
}
