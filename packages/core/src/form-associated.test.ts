import { html } from 'lit';
import { query } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { fixture } from 'test-utils/fixture';
import { FormAssociated, focusFirstInvalid } from './form-associated.js';
import { UiElement } from './ui-element.js';

/** A minimal text input built on the mixin, like `ui-input` (TDD §8). */
class TestInput extends FormAssociated(UiElement) {
  static override shadowRootOptions = { ...UiElement.shadowRootOptions, delegatesFocus: true };

  @query('input') protected override validationTarget!: HTMLInputElement;

  get errorShown() {
    return this.showError;
  }
  get innerDisabled() {
    return this.validationTarget.disabled;
  }

  #onInput(event: Event) {
    this.setUserValue((event.target as HTMLInputElement).value);
  }

  override render() {
    return html`<input
        aria-label="Field"
        .value=${live(this.value)}
        ?required=${this.required}
        ?disabled=${this.isDisabled}
        ?readonly=${this.readonly}
        @input=${this.#onInput}
        @blur=${this.markTouched}
      /><span part="error">${this.showError ? this.validationMessage : ''}</span>`;
  }
}
customElements.define('test-form-input', TestInput);

/** No inner control: validity comes only from setCustomValidity(). */
class TestBare extends FormAssociated(UiElement) {
  override render() {
    return html`<slot></slot>`;
  }
}
customElements.define('test-form-bare', TestBare);

async function inForm(template: ReturnType<typeof html>) {
  const form = await fixture<HTMLFormElement>(html`<form>${template}</form>`);
  const el = form.querySelector<TestInput>('test-form-input')!;
  await el.updateComplete;
  return { form, el, field: page.getByRole('textbox', { name: 'Field' }) };
}

describe('FormAssociated', () => {
  test('is form-associated and exposes the form', async () => {
    const { form, el } = await inForm(html`<test-form-input></test-form-input>`);
    expect((TestInput as unknown as { formAssociated: boolean }).formAssociated).toBe(true);
    expect(el.form).toBe(form);
  });

  describe('value', () => {
    test('submits the value under name, including an empty value', async () => {
      const { form, el } = await inForm(html`<test-form-input name="q"></test-form-input>`);
      expect(new FormData(form).get('q')).toBe('');
      el.value = 'hello';
      await el.updateComplete;
      expect(new FormData(form).get('q')).toBe('hello');
    });

    test('takes the user edit into FormData', async () => {
      const { form, field } = await inForm(html`<test-form-input name="q"></test-form-input>`);
      await userEvent.type(field, 'abc');
      expect(new FormData(form).get('q')).toBe('abc');
    });

    test('reflects name, and leaves no attribute when it is empty', async () => {
      const { el } = await inForm(html`<test-form-input></test-form-input>`);
      expect(el.hasAttribute('name')).toBe(false);
      el.name = 'email';
      await el.updateComplete;
      expect(el.getAttribute('name')).toBe('email');
    });

    test('writes no attributes for its untouched defaults', async () => {
      const { el } = await inForm(html`<test-form-input></test-form-input>`);
      expect(el.getAttributeNames()).toEqual([]);
      el.disabled = true;
      await el.updateComplete;
      expect(el.hasAttribute('disabled')).toBe(true);
      el.removeAttribute('disabled');
      expect(el.disabled).toBe(false);
    });

    test('takes the initial value from the value attribute', async () => {
      const { el, form } = await inForm(
        html`<test-form-input name="q" value="x"></test-form-input>`,
      );
      expect(el.defaultValue).toBe('x');
      expect(el.value).toBe('x');
      expect(new FormData(form).get('q')).toBe('x');
    });

    test('keeps a value set from code when the value attribute changes later', async () => {
      const { el } = await inForm(html`<test-form-input value="a"></test-form-input>`);
      el.value = 'code';
      el.setAttribute('value', 'b');
      await el.updateComplete;
      expect(el.value).toBe('code');
    });

    test('follows the value attribute while the value is not dirty', async () => {
      const { el } = await inForm(html`<test-form-input value="a"></test-form-input>`);
      el.setAttribute('value', 'b');
      await el.updateComplete;
      expect(el.value).toBe('b');
    });

    test('fires no input or change event when value is set from code', async () => {
      const { el } = await inForm(html`<test-form-input></test-form-input>`);
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.value = 'code';
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('reset and restore', () => {
    test('form.reset() restores the default value and clears the touched state', async () => {
      const { form, el, field } = await inForm(
        html`<test-form-input name="q" value="start" required></test-form-input>`,
      );
      await userEvent.clear(field);
      await userEvent.tab();
      expect(el.errorShown).toBe(true);
      form.reset();
      await el.updateComplete;
      expect(el.value).toBe('start');
      expect(new FormData(form).get('q')).toBe('start');
      expect(el.errorShown).toBe(false);
      expect(el.hasAttribute('data-user-invalid')).toBe(false);
    });

    test('a reset value follows the value attribute again', async () => {
      const { form, el } = await inForm(html`<test-form-input value="a"></test-form-input>`);
      el.value = 'dirty';
      form.reset();
      el.setAttribute('value', 'b');
      await el.updateComplete;
      expect(el.value).toBe('b');
    });

    test('formStateRestoreCallback restores a string state and ignores others', async () => {
      const { el } = await inForm(html`<test-form-input></test-form-input>`);
      el.formStateRestoreCallback('restored', 'restore');
      expect(el.value).toBe('restored');
      el.formStateRestoreCallback(new FormData(), 'restore');
      expect(el.value).toBe('restored');
    });
  });

  describe('disabled', () => {
    test('a disabled control is left out of FormData', async () => {
      const { form, el } = await inForm(
        html`<test-form-input name="q" disabled></test-form-input>`,
      );
      el.value = 'x';
      await el.updateComplete;
      expect(new FormData(form).has('q')).toBe(false);
      expect(el.matches(':disabled')).toBe(true);
    });

    test('a disabled fieldset disables the control and drops it from FormData', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form>
          <fieldset><test-form-input name="q"></test-form-input></fieldset>
        </form>`,
      );
      const fieldset = form.querySelector('fieldset')!;
      const el = form.querySelector<TestInput>('test-form-input')!;
      await el.updateComplete;

      fieldset.disabled = true;
      await el.updateComplete;
      expect(new FormData(form).has('q')).toBe(false);
      expect(el.innerDisabled).toBe(true);
      expect(el.disabled).toBe(false); // the property keeps the author's value

      fieldset.disabled = false;
      await el.updateComplete;
      expect(new FormData(form).has('q')).toBe(true);
      expect(el.innerDisabled).toBe(false);
    });
  });

  describe('validation', () => {
    test('mirrors the inner control: required and empty is valueMissing', async () => {
      const { form, el } = await inForm(html`<test-form-input required></test-form-input>`);
      expect(el.validity.valueMissing).toBe(true);
      expect(el.validationMessage).not.toBe('');
      expect(el.willValidate).toBe(true);
      expect(form.checkValidity()).toBe(false);
      el.value = 'x';
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
      expect(el.checkValidity()).toBe(true);
    });

    test('mirrors every flag of the inner control, e.g. typeMismatch', async () => {
      const { el, field } = await inForm(html`<test-form-input></test-form-input>`);
      el.shadowRoot!.querySelector('input')!.type = 'email';
      await userEvent.fill(field, 'not-an-email');
      await el.updateComplete;
      expect(el.validity.typeMismatch).toBe(true);
      expect(el.validity.valueMissing).toBe(false);
      expect(el.validity.valid).toBe(false);
    });

    test('shows no error before interaction', async () => {
      const { el } = await inForm(html`<test-form-input required></test-form-input>`);
      expect(el.errorShown).toBe(false);
      expect(el.matches(':state(user-invalid)')).toBe(false);
      expect(el.hasAttribute('data-user-invalid')).toBe(false);
    });

    test('shows the error after blur', async () => {
      const { el, field } = await inForm(html`<test-form-input required></test-form-input>`);
      await userEvent.click(field);
      await userEvent.tab();
      await el.updateComplete;
      expect(el.errorShown).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(true);
      expect(el.hasAttribute('data-user-invalid')).toBe(true);
      expect(el.shadowRoot!.querySelector('[part="error"]')!.textContent).toBe(
        el.validationMessage,
      );
    });

    test('a submit attempt blocks submission, cancels the native bubble and shows the error', async () => {
      const { form, el } = await inForm(html`<test-form-input required></test-form-input>`);
      const submit = vi.fn((e: Event) => e.preventDefault());
      const invalid = vi.fn();
      form.addEventListener('submit', submit);
      el.addEventListener('invalid', invalid);
      form.requestSubmit();
      expect(submit).not.toHaveBeenCalled();
      expect(invalid).toHaveBeenCalledOnce();
      expect((invalid.mock.calls[0]![0] as Event).defaultPrevented).toBe(true);
      expect(el.errorShown).toBe(true);
    });

    test('reportValidity() returns false and shows the error inline', async () => {
      const { el } = await inForm(html`<test-form-input required></test-form-input>`);
      expect(el.reportValidity()).toBe(false);
      expect(el.matches(':state(user-invalid)')).toBe(true);
    });

    test('clears user-invalid once the value becomes valid', async () => {
      const { el, field } = await inForm(html`<test-form-input required></test-form-input>`);
      el.reportValidity();
      await userEvent.type(field, 'ok');
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(false);
    });

    test('removes the inline error in the same update that makes the value valid', async () => {
      const { el, field } = await inForm(html`<test-form-input required></test-form-input>`);
      const error = () => el.shadowRoot!.querySelector('[part="error"]')!.textContent;
      el.reportValidity();
      await el.updateComplete;
      expect(error()).toBe(el.validationMessage);
      await userEvent.type(field, 'ok'); // focus stays in the field: no blur
      await el.updateComplete;
      expect(error()).toBe('');
      expect(el.errorShown).toBe(false);
    });

    test('removes the inline error when a valid value is set from code', async () => {
      const { el } = await inForm(html`<test-form-input required></test-form-input>`);
      const error = () => el.shadowRoot!.querySelector('[part="error"]')!.textContent;
      el.reportValidity();
      await el.updateComplete;
      expect(error()).not.toBe('');
      el.value = 'set from code';
      await el.updateComplete;
      expect(error()).toBe('');
    });

    test('renders a changed custom message right away, and still only after interaction', async () => {
      const { el } = await inForm(html`<test-form-input></test-form-input>`);
      const error = () => el.shadowRoot!.querySelector('[part="error"]')!.textContent;
      el.setCustomValidity('Taken');
      await el.updateComplete;
      expect(error()).toBe(''); // not touched yet
      el.reportValidity();
      await el.updateComplete;
      expect(error()).toBe('Taken');
      el.setCustomValidity('Too short');
      await el.updateComplete;
      expect(error()).toBe('Too short');
      el.setCustomValidity('');
      await el.updateComplete;
      expect(error()).toBe('');
    });

    test('form.reset() removes a shown inline error', async () => {
      const { el, form } = await inForm(html`<test-form-input required></test-form-input>`);
      const error = () => el.shadowRoot!.querySelector('[part="error"]')!.textContent;
      el.reportValidity();
      await el.updateComplete;
      expect(error()).not.toBe('');
      form.reset();
      await el.updateComplete;
      expect(error()).toBe('');
    });

    test('setCustomValidity() sets a custom error until cleared', async () => {
      const { el } = await inForm(html`<test-form-input></test-form-input>`);
      el.setCustomValidity('Taken');
      expect(el.validity.customError).toBe(true);
      expect(el.validationMessage).toBe('Taken');
      el.setCustomValidity('');
      expect(el.validity.valid).toBe(true);
    });

    test('a read-only control is barred from validation', async () => {
      const { el, form } = await inForm(
        html`<test-form-input required readonly></test-form-input>`,
      );
      expect(el.willValidate).toBe(false);
      expect(form.checkValidity()).toBe(true);
    });

    test('works without an inner control: valid unless a custom error is set', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><test-form-bare name="b" value="v"></test-form-bare></form>`,
      );
      const el = form.querySelector<TestBare>('test-form-bare')!;
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
      expect(new FormData(form).get('b')).toBe('v');
      el.setCustomValidity('Nope');
      expect(form.checkValidity()).toBe(false);
    });

    test('stops handling invalid events once disconnected', async () => {
      const { el } = await inForm(html`<test-form-input required></test-form-input>`);
      el.remove();
      const event = new Event('invalid', { cancelable: true });
      el.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  });
});

describe('focusFirstInvalid()', () => {
  test('focuses the first invalid control in tree order and returns it', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <input aria-label="Valid" value="ok" required />
        <test-form-input required></test-form-input>
        <input aria-label="Later" required />
      </form>
    `);
    const el = form.querySelector<TestInput>('test-form-input')!;
    await el.updateComplete;
    expect(focusFirstInvalid(form)).toBe(el);
    // delegatesFocus moves focus to the inner input (toHaveFocus does not look into shadow roots)
    expect(document.activeElement).toBe(el);
    expect(el.shadowRoot!.activeElement).toBe(el.shadowRoot!.querySelector('input'));
  });

  test('finds native controls too', async () => {
    const form = await fixture<HTMLFormElement>(
      html`<form><input aria-label="Native" required /></form>`,
    );
    expect(focusFirstInvalid(form)).toBe(form.querySelector('input'));
    expect(document.activeElement).toBe(form.querySelector('input'));
  });

  test('returns null when every control is valid', async () => {
    const form = await fixture<HTMLFormElement>(
      html`<form>
        <input value="x" required />
        <fieldset></fieldset>
      </form>`,
    );
    expect(focusFirstInvalid(form)).toBeNull();
  });
});
