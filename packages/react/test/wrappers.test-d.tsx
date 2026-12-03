// Type tests for the generated wrappers (TDD §21 "Type tests"): checked by `pnpm typecheck`.
import { expectTypeOf } from 'expect-type';
import type { ComponentProps } from 'react';
import type { UiCheckbox } from '@heliumui/ui/checkbox';
import type { UiInput } from '@heliumui/ui/input';

import { Button, Checkbox, Input } from '../generated/index.js';

type InputProps = ComponentProps<typeof Input>;

// Element properties are typed from the class.
expectTypeOf<InputProps['type']>().toEqualTypeOf<UiInput['type'] | undefined>();
expectTypeOf<InputProps['value']>().toEqualTypeOf<string | undefined>();

// Events: `currentTarget` is the element, so a controlled input reads its value directly.
expectTypeOf<NonNullable<InputProps['onInput']>>()
  .parameter(0)
  .toHaveProperty('currentTarget')
  .toExtend<UiInput>();
expectTypeOf<NonNullable<ComponentProps<typeof Checkbox>['onChange']>>()
  .parameter(0)
  .toHaveProperty('currentTarget')
  .toExtend<UiCheckbox>();

export function Usage({ onEmail }: { onEmail: (v: string) => void }) {
  return (
    <form>
      <Input label="Email" type="email" required onInput={(e) => onEmail(e.currentTarget.value)} />
      <Checkbox label="Terms" checked onChange={(e) => onEmail(String(e.currentTarget.checked))} />
      <Button variant="primary" type="submit">
        Save
      </Button>
      {/* @ts-expect-error -- unknown props are rejected */}
      <Input label="x" notAProp />
      {/* @ts-expect-error -- `type` only takes the element's InputType values */}
      <Input label="x" type="number" />
    </form>
  );
}
