// Type tests for the generated Vue wrappers and template types (TDD §21 "Type tests"), checked
// by `pnpm typecheck`. Template type-checking itself is exercised by the Vue playground.
import { expectTypeOf } from 'expect-type';
import type { GlobalComponents } from 'vue';
import type { UiInput as UiInputElement } from '@heliumui/ui/input';

import { isCustomElement } from '../src/index.js';
import type { UiCheckbox, UiInput } from '../src/index.js';

type InputProps = InstanceType<typeof UiInput>['$props'];
type CheckboxProps = InstanceType<typeof UiCheckbox>['$props'];

// `v-model` binds the @model property's type.
expectTypeOf<InputProps['modelValue']>().toEqualTypeOf<string | undefined>();
expectTypeOf<CheckboxProps['modelValue']>().toEqualTypeOf<boolean | undefined>();
expectTypeOf<InputProps['onUpdate:modelValue']>().toEqualTypeOf<
  ((value: string) => any) | undefined // eslint-disable-line @typescript-eslint/no-explicit-any
>();

// Wrappers and raw tags are registered for templates.
expectTypeOf<GlobalComponents['UiInput']>().toEqualTypeOf<typeof UiInput>();
type RawInput = InstanceType<GlobalComponents['ui-input']>;
expectTypeOf<RawInput['$props']['type']>().toEqualTypeOf<UiInputElement['type'] | undefined>();
expectTypeOf<RawInput>().toExtend<UiInputElement>();

expectTypeOf(isCustomElement).toEqualTypeOf<(tag: string) => boolean>();
