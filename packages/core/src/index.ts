/**
 * `@heliumui/core`: the shared runtime for `@heliumui/ui` (TDD §7).
 *
 * The root entry re-exports the base class, the form mixin, every controller and service,
 * and the shared types. Each module is also its own subpath (`@heliumui/core/overlay`,
 * `@heliumui/core/has-slot`, …) so components import only what they use. The package has
 * no side effects, so bundlers drop what is not imported either way.
 *
 * Two subpaths are deliberately not re-exported here: `@heliumui/core/position-fallback`,
 * which `OverlayController` imports dynamically only in engines without CSS anchor
 * positioning, and `@heliumui/core/icons`, whose short glyph names (`check`, `close`) would
 * crowd the root namespace.
 *
 * @module
 */
export { UiElement } from './ui-element.js';
export type { KeyboardMap, KeyboardMapEntry } from './keyboard.js';
export {
  FormAssociated,
  focusFirstInvalid,
  type FormAssociatedConstructor,
  type FormAssociatedElement,
  type FormValue,
  type ValidationTarget,
} from './form-associated.js';
export { HasSlotController, DEFAULT_SLOT } from './has-slot.js';
export { focusRing } from './styles.js';
export {
  OverlayController,
  supportsAnchorPositioning,
  type OverlayCloseDetail,
  type OverlayCloseSource,
  type OverlayHost,
  type OverlayOptions,
  type Placement,
} from './overlay.js';
export {
  PresenceController,
  animationsFinished,
  type PresenceOptions,
  type PresenceStatus,
} from './presence.js';
export {
  LocalizeController,
  registerTranslation,
  getTranslation,
  pseudoLocalize,
  createPseudoTranslation,
  en,
  type Translation,
  type TranslationArgs,
  type TranslationKey,
} from './localize.js';
export {
  addDays,
  addMonths,
  clampDate,
  compareDates,
  dateFieldOrder,
  dayOfWeek,
  daysInMonth,
  firstDayOfWeek,
  formatDate,
  parseDate,
  parseDateRange,
  parseISODate,
  plainDate,
  startOfWeek,
  toISODate,
  today,
  type DateField,
  type PlainDate,
  type Weekday,
} from './date.js';
export { announce, type AnnounceOptions, type Politeness } from './announce.js';
export { modalOpened, modalClosed, onModalChange, placeInModal, topModal } from './modal.js';
export { ResizeController, type ResizeCallback, type ResizeControllerOptions } from './resize.js';
export {
  RovingTabindexController,
  rovingTabindexKeyboard,
  type RovingOrientation,
  type RovingTabindexOptions,
} from './roving-tabindex.js';
export { TypeaheadController, type TypeaheadOptions } from './typeahead.js';
