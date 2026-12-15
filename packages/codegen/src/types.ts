/**
 * Manifest types: the Custom Elements Manifest schema plus the fields the `heliumui-tags`
 * plugin adds to custom element declarations (TDD §14).
 *
 * @module
 */
import type {
  CustomElementDeclaration,
  CustomElementExport,
  Declaration,
  Export,
  JavaScriptModule,
  Package,
} from 'custom-elements-manifest/schema.js';

export type { CustomElementDeclaration, CustomElementExport, JavaScriptModule, Package };

/** `@status`: shown as a docs badge; `experimental` components are hidden from the sidebar. */
export const STATUSES = ['experimental', 'beta', 'stable'] as const;
export type Status = (typeof STATUSES)[number];

/**
 * `@priority`: the PRD priority. Elements without the tag are P0. Only P0 elements count
 * toward the "all P0 components together" size budget (PRD NFR-PERF, TDD §25).
 */
export const PRIORITIES = ['P0', 'P1', 'P2'] as const;
export type Priority = (typeof PRIORITIES)[number];

/** `@size`: picks the component's size-limit budget (TDD §25). */
/** `@size` tiers, smallest first (PRD NFR-PERF; TDD §25). `grid` is only for the data grid core. */
export const SIZE_TIERS = ['simple', 'medium', 'complex', 'grid'] as const;
export type SizeTier = (typeof SIZE_TIERS)[number];

/**
 * `@ssr`: the server-rendering support level shown on the docs page (TDD §18). `full`: the
 * shadow root renders on the server and hydrates; `shell`: the server renders the trigger or
 * frame and the panel or content renders on the client (overlays); `client`: the component
 * measures the viewport, so the server renders an empty frame.
 */
export const SSR_LEVELS = ['full', 'shell', 'client'] as const;
export type SsrLevel = (typeof SSR_LEVELS)[number];

/** One row of an exported keyboard map, read statically from the source (TDD §12). */
export interface KeyboardEntryDoc {
  keys: string[];
  action: string;
}

/** A keyboard map exported next to the component (`export const tabsKeyboard = [...] satisfies KeyboardMap`). */
export interface KeyboardMapDoc {
  /** Export name, for example `tabsKeyboard`. */
  name: string;
  /** Module that exports it (source path, like every path in the manifest). */
  module: string;
  entries: KeyboardEntryDoc[];
}

/** `@model <prop> <event>`: the two-way binding pair for the Angular and Vue generators. */
export interface ModelDoc {
  property: string;
  event: string;
}

/** Fields added by `heliumuiTagsPlugin`. All are optional in the type; the completeness check enforces them. */
export interface HeliumElementFields {
  status?: string;
  since?: string;
  size?: string;
  /** `@ssr full|shell|client` (TDD §18). */
  ssr?: string;
  /** `@priority P0|P1|P2`; missing means P0. */
  priority?: string;
  model?: ModelDoc;
  /** `@reserve`: CSS declarations for the `:not(:defined)` rule in `styles/global.css`. */
  reserve?: string;
  keyboardMap?: KeyboardMapDoc;
  /** Raw `@model` text when it could not be parsed; reported by the completeness check. */
  modelError?: string;
}

export type ElementDoc = CustomElementDeclaration & HeliumElementFields;

export type Manifest = Package;
export type { Declaration, Export };

/** A custom element with the module it is declared in and the module that defines its tag. */
export interface ComponentInfo {
  tag: string;
  /** Class name, for example `UiButton`. */
  className: string;
  /** Component directory under `src/`, for example `button`. */
  dir: string;
  /** Source module declaring the class, for example `src/button/button.ts`. */
  classModule: string;
  /** Source module calling `define()`, for example `src/button/define.ts`. */
  defineModule: string;
  declaration: ElementDoc;
}
