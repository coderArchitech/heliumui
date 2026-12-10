import { html } from 'lit';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { fixture } from 'test-utils/fixture';
import {
  LocalizeController,
  createPseudoTranslation,
  en,
  getTranslation,
  pseudoLocalize,
  registerTranslation,
  type Translation,
} from './localize.js';
import { UiElement } from './ui-element.js';

class TestLocalized extends UiElement {
  readonly localize = new LocalizeController(this);
  renders = 0;
  override render() {
    this.renders++;
    return html`<span>${this.localize.term('close')}</span>`;
  }
}
customElements.define('test-localized', TestLocalized);

const de: Translation = {
  ...en,
  $code: 'de',
  close: 'Schließen',
  selectedCount: (n) => `${n} ausgewählt`,
};
const deCH: Translation = { ...de, $code: 'de-CH', close: 'Zumachen' };
const ar: Translation = { ...en, $code: 'ar', $dir: 'rtl', close: 'إغلاق' };
registerTranslation(de, deCH, ar);

const text = (el: TestLocalized) => el.shadowRoot!.querySelector('span')!.textContent;
const root = document.documentElement;
const original = { lang: root.lang, dir: root.dir };

afterEach(() => {
  root.lang = original.lang;
  root.dir = original.dir;
});

describe('translation registry', () => {
  test('falls back from region to language to English', () => {
    expect(getTranslation('de-CH').close).toBe('Zumachen');
    expect(getTranslation('de-AT').close).toBe('Schließen');
    expect(getTranslation('DE').close).toBe('Schließen');
    expect(getTranslation('fr-FR')).toBe(en);
  });
});

describe('LocalizeController', () => {
  test('uses English by default', async () => {
    root.lang = '';
    const el = await fixture<TestLocalized>(html`<test-localized></test-localized>`);
    expect(el.localize.lang).toBe('en');
    expect(text(el)).toBe('Close');
  });

  test('reads lang from the nearest ancestor, crossing shadow boundaries', async () => {
    const outer = await fixture<HTMLDivElement>(html`<div lang="de-CH"></div>`);
    const shadow = outer.attachShadow({ mode: 'open' });
    const inner = document.createElement('div');
    shadow.append(inner);
    const el = document.createElement('test-localized') as TestLocalized;
    inner.append(el);
    await el.updateComplete;
    expect(el.localize.lang).toBe('de-CH');
    expect(text(el)).toBe('Zumachen');
  });

  test('uses <html lang> when the element is not connected', () => {
    root.lang = 'de';
    const el = document.createElement('test-localized') as TestLocalized;
    expect(el.localize.lang).toBe('de');
  });

  test('calls function terms with their arguments', async () => {
    const el = await fixture<TestLocalized>(html`<test-localized lang="de"></test-localized>`);
    expect(el.localize.term('selectedCount', 3)).toBe('3 ausgewählt');
    el.lang = 'en';
    expect(el.localize.term('selectedCount', 1)).toBe('1 item selected');
    expect(el.localize.term('selectedCount', 2)).toBe('2 items selected');
  });

  test('re-renders when <html lang> changes', async () => {
    root.lang = 'en';
    const el = await fixture<TestLocalized>(html`<test-localized></test-localized>`);
    root.lang = 'de';
    await expect.poll(() => text(el)).toBe('Schließen');
  });

  test('re-renders connected elements when a translation is registered', async () => {
    const el = await fixture<TestLocalized>(html`<test-localized lang="nl"></test-localized>`);
    expect(text(el)).toBe('Close');
    registerTranslation({ ...en, $code: 'nl', close: 'Sluiten' });
    await el.updateComplete;
    expect(text(el)).toBe('Sluiten');
  });

  test('observes <html> only while a localised element is connected', async () => {
    const el = await fixture<TestLocalized>(html`<test-localized></test-localized>`);
    el.remove();
    const before = el.renders;
    root.lang = 'de';
    await new Promise((r) => setTimeout(r, 0));
    await el.updateComplete;
    expect(el.renders).toBe(before);
  });

  test('resolves direction through shadow roots', async () => {
    const outer = await fixture<HTMLDivElement>(html`<div dir="rtl"></div>`);
    const shadow = outer.attachShadow({ mode: 'open' });
    const el = document.createElement('test-localized') as TestLocalized;
    shadow.append(el);
    await el.updateComplete;
    expect(el.localize.dir).toBe('rtl');
    outer.dir = 'ltr';
    expect(el.localize.dir).toBe('ltr');
  });

  test('falls back to the nearest dir attribute without :dir() support', async () => {
    const host = await fixture<HTMLDivElement>(
      html`<div dir="rtl"><test-localized></test-localized></div>`,
    );
    const el = host.querySelector<TestLocalized>('test-localized')!;
    const matches = vi.spyOn(el, 'matches').mockImplementation(() => {
      throw new SyntaxError(':dir unsupported');
    });
    expect(el.localize.dir).toBe('rtl');
    host.removeAttribute('dir');
    expect(el.localize.dir).toBe('ltr');
    matches.mockRestore();
  });

  describe('formatting', () => {
    test('formats numbers for the language', async () => {
      const el = await fixture<TestLocalized>(html`<test-localized lang="de"></test-localized>`);
      expect(el.localize.number(1234.5)).toBe('1.234,5');
      expect(el.localize.number(0.5, { style: 'percent' })).toMatch(/^50\s%$/);
    });

    test('parses numbers typed in the format of the language', async () => {
      const de = await fixture<TestLocalized>(html`<test-localized lang="de"></test-localized>`);
      expect(de.localize.parseNumber('1.234,5')).toBe(1234.5);
      expect(de.localize.parseNumber('-0,25')).toBe(-0.25);
      expect(de.localize.parseNumber('1234.5')).toBe(12345); // `.` groups in German
      const en = await fixture<TestLocalized>(html`<test-localized lang="en"></test-localized>`);
      expect(en.localize.parseNumber(' 1,234.5 ')).toBe(1234.5);
      expect(en.localize.parseNumber('\u22127')).toBe(-7);
      expect(en.localize.parseNumber('.5')).toBe(0.5);
      expect(en.localize.parseNumber('3.')).toBe(3);
      const fr = await fixture<TestLocalized>(html`<test-localized lang="fr"></test-localized>`);
      expect(fr.localize.parseNumber(fr.localize.number(-1234567.89))).toBe(-1234567.89);
      expect(fr.localize.parseNumber('2.5')).toBe(2.5); // `.` is not a group separator in French
    });

    test('reads the digits of other numbering systems and Latin digits', async () => {
      const ar = await fixture<TestLocalized>(html`<test-localized lang="ar-EG"></test-localized>`);
      const text = ar.localize.number(-1234.5);
      expect(text).not.toMatch(/\d/);
      expect(ar.localize.parseNumber(text)).toBe(-1234.5);
      expect(ar.localize.parseNumber('42')).toBe(42);
    });

    test('skips currency and unit text from the format options', async () => {
      const el = await fixture<TestLocalized>(html`<test-localized lang="de"></test-localized>`);
      const eur = { style: 'currency', currency: 'EUR' } as const;
      expect(el.localize.parseNumber(el.localize.number(1234.5, eur), eur)).toBe(1234.5);
      expect(el.localize.parseNumber('12 €', eur)).toBe(12);
      const kg = { style: 'unit', unit: 'kilogram' } as const;
      expect(el.localize.parseNumber(el.localize.number(2.5, kg), kg)).toBe(2.5);
    });

    test('returns NaN for empty text and text that is not a number', async () => {
      const el = await fixture<TestLocalized>(html`<test-localized lang="en"></test-localized>`);
      for (const text of ['', ' ', '-', '.', 'abc', '12abc', '1.2.3', '1-2', '€5']) {
        expect(el.localize.parseNumber(text), text).toBeNaN();
      }
    });

    test('formats plain ISO dates as local dates, without a time-zone shift', async () => {
      const el = await fixture<TestLocalized>(html`<test-localized lang="en-US"></test-localized>`);
      const options = { year: 'numeric', month: 'long', day: 'numeric' } as const;
      expect(el.localize.date('2026-11-26', options)).toBe('November 26, 2026');
      expect(el.localize.date(new Date(2026, 0, 2), options)).toBe('January 2, 2026');
      expect(el.localize.date('2026-01-02T12:00:00', options)).toBe('January 2, 2026');
    });

    test('formats relative times', async () => {
      const el = await fixture<TestLocalized>(html`<test-localized lang="en"></test-localized>`);
      expect(el.localize.relativeTime(-1, 'day')).toBe('yesterday');
      expect(el.localize.relativeTime(3, 'day', { numeric: 'always' })).toBe('in 3 days');
    });

    test('caches formatters by locale and options', async () => {
      const el = await fixture<TestLocalized>(html`<test-localized lang="fr"></test-localized>`);
      const Original = Intl.NumberFormat;
      const spy = vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (
        ...args: ConstructorParameters<typeof Original>
      ) {
        return new Original(...args);
      } as unknown as typeof Original);
      el.localize.number(1, { minimumFractionDigits: 3 });
      el.localize.number(2, { minimumFractionDigits: 3 });
      expect(spy).toHaveBeenCalledTimes(1);
      el.localize.number(2, { minimumFractionDigits: 4 });
      expect(spy).toHaveBeenCalledTimes(2);
      spy.mockRestore();
    });
  });
});

describe('pseudo-locale', () => {
  test('accents, brackets and pads text by about 40%', () => {
    expect(pseudoLocalize('Close')).toBe('[Ĉĺöşé ··]');
    const long = 'Rows per page';
    const out = pseudoLocalize(long);
    expect(out.length).toBeGreaterThanOrEqual(Math.round(long.length * 1.4));
    expect(out).not.toMatch(/[a-zA-Z]{2}/);
  });

  test('builds a full translation from English', async () => {
    const pseudo = createPseudoTranslation();
    expect(pseudo.$code).toBe('en-XA');
    expect(pseudo.$dir).toBe('ltr');
    expect(pseudo.close).toBe('[Ĉĺöşé ··]');
    expect(pseudo.selectedCount(2)).toBe(pseudoLocalize('2 items selected'));
    registerTranslation(pseudo);
    const el = await fixture<TestLocalized>(html`<test-localized lang="en-XA"></test-localized>`);
    expect(text(el)).toBe('[Ĉĺöşé ··]');
  });

  test('can be built from another translation and code', () => {
    const pseudo = createPseudoTranslation(ar, 'ar-XB');
    expect(pseudo.$code).toBe('ar-XB');
    expect(pseudo.$dir).toBe('rtl');
  });
});
