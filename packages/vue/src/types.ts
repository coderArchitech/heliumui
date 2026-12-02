import type { EmitFn, HTMLAttributes, PublicProps } from 'vue';

/**
 * Template types for a raw `ui-*` tag, registered in `GlobalComponents` (the pattern in Vue's
 * "Web Components and TypeScript" guide). Types only: the tags are custom elements, not Vue
 * components, so apps must still mark them with `isCustomElement`.
 *
 * @typeParam E The element class.
 * @typeParam Props Its properties that templates may set.
 * @typeParam Events Event name → event type, for `@event` listeners.
 */
export type UiElementType<
  E extends HTMLElement,
  Props extends keyof E,
  Events extends Record<string, Event>,
> = new () => E & {
  /** @deprecated For template type-checking only; not a real property. */
  $props: HTMLAttributes & Partial<Pick<E, Props>> & PublicProps;
  /** @deprecated For template type-checking only; not a real method. */
  $emit: EmitFn<{ [K in keyof Events]: (event: Events[K]) => void }>;
};
