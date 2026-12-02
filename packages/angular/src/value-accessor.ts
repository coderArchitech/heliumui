import { Directive, ElementRef, inject } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';

/** A form-associated `ui-*` element as the value accessors see it. */
type ModelElement = HTMLElement & { disabled: boolean } & Record<string, unknown>;

/**
 * Shared `ControlValueAccessor` behaviour for the generated families (TDD §15): writes the
 * `@model` property, reports it on the `@model` event and marks the control touched on
 * `focusout`. Hand-written: forms bindings are the one allowed exception to generated adapter
 * code (PRD FR-FW-2). Each generated subclass names the property, the empty value and the event
 * (in its `host` listeners).
 */
@Directive()
export abstract class UiValueAccessor<T> implements ControlValueAccessor {
  /** The element property bound to the form control (`@model <property>`). */
  protected abstract readonly property: string;
  /** Written when the form control's value is `null` or `undefined`. */
  protected abstract readonly empty: T;

  protected readonly el = inject<ElementRef<ModelElement>>(ElementRef).nativeElement;
  private onChange: (value: T) => void = () => {};
  /** Called on `focusout`; marks the control touched. */
  onTouched: () => void = () => {};

  writeValue(value: T | null | undefined): void {
    this.el[this.property] = value ?? this.empty;
  }

  registerOnChange(fn: (value: T) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.el.disabled = disabled;
  }

  /** Reports the element's value on its `@model` event; ignores events bubbling from children. */
  handleEvent(event: Event): void {
    if (event.target === this.el) this.onChange(this.el[this.property] as T);
  }
}
