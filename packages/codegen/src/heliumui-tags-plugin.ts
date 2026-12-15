/**
 * `heliumui-tags`: the in-house Custom Elements Manifest analyzer plugin (TDD §14, the
 * `acme-tags` plugin in the TDD). It adds what the stock analyzer and the Lit plugin do not read:
 *
 * | Source | Manifest field on the element declaration |
 * | --- | --- |
 * | `@status experimental\|beta\|stable` | `status` |
 * | `@since <version>` | `since` |
 * | `@priority P0\|P1\|P2` | `priority` (missing means P0; only P0 counts toward "all P0 components together") |
 * | `@size simple\|medium\|complex\|grid` | `size` (size-limit tier, TDD §25) |
 * | `@ssr full\|shell\|client` | `ssr` (server-rendering support level on the docs page, TDD §18) |
 * | `@model <prop> <event>` | `model: { property, event }` |
 * | `@reserve <declarations>` | `reserve` (the `:not(:defined)` rule in `styles/global.css`, TDD §9) |
 * | `export const xKeyboard = [...] satisfies KeyboardMap` | `keyboardMap: { name, module, entries }` (TDD §12) |
 * | `@keyboard <exportName>` | picks the keyboard map when a module exports several, or one from another module |
 * | `define('ui-x', UiX)` from `@heliumui/core/define` | a `custom-element-definition` export (the analyzer only knows `customElements.define`) |
 * | `extends FormAssociated(...)` | the mixin's public members and attributes, marked `inheritedFrom` (`form-associated-api.ts`) |
 *
 * The plugin records values as written. `completeness.ts` validates them.
 *
 * @module
 */
import type * as TS from 'typescript';
import type { JavaScriptModule } from 'custom-elements-manifest/schema.js';

import { resolveModuleOrPackageSpecifier } from '@custom-elements-manifest/analyzer/src/utils/index.js';

import { addFormAssociatedApi, usesFormAssociated } from './form-associated-api.ts';
import type { ElementDoc, KeyboardEntryDoc, KeyboardMapDoc, Manifest } from './types.ts';

type Ts = typeof TS;

export interface HeliumTagsOptions {
  /** Module specifiers whose `define` export registers an element. */
  defineModules?: string[];
}

interface AnalyzeParams {
  ts: Ts;
  node: TS.Node;
  moduleDoc: JavaScriptModule;
  context: { imports?: { name: string; importPath: string }[] };
}

interface PendingMap {
  name: string;
  entries: KeyboardEntryDoc[];
}

const DEFAULT_DEFINE_MODULES = ['@heliumui/core/define', '@heliumui/core'];

/** JSDoc tag name → text, for one node. Later duplicates win, as in the analyzer. */
function jsDocTags(ts: Ts, node: TS.Node): Map<string, string> {
  const tags = new Map<string, string>();
  for (const tag of ts.getJSDocTags(node)) {
    const text = ts.getTextOfJSDocComment(tag.comment) ?? '';
    tags.set(tag.tagName.text, text.trim());
  }
  return tags;
}

function stringValue(ts: Ts, node: TS.Node | undefined): string | undefined {
  if (!node) return undefined;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  return undefined;
}

/** `[...] as const satisfies KeyboardMap` → the array literal, or undefined. */
function keyboardMapLiteral(ts: Ts, init: TS.Expression): TS.ArrayLiteralExpression | undefined {
  if (!ts.isSatisfiesExpression(init)) return undefined;
  if (init.type.getText().replace(/\s/g, '') !== 'KeyboardMap') return undefined;
  let expr: TS.Expression = init.expression;
  while (ts.isAsExpression(expr) || ts.isParenthesizedExpression(expr)) expr = expr.expression;
  return ts.isArrayLiteralExpression(expr) ? expr : undefined;
}

function keyboardEntries(ts: Ts, array: TS.ArrayLiteralExpression): KeyboardEntryDoc[] {
  const entries: KeyboardEntryDoc[] = [];
  for (const element of array.elements) {
    if (!ts.isObjectLiteralExpression(element)) continue;
    let keys: string[] = [];
    let action = '';
    for (const prop of element.properties) {
      if (!ts.isPropertyAssignment(prop)) continue;
      const name = prop.name.getText().replace(/['"]/g, '');
      if (name === 'keys' && ts.isArrayLiteralExpression(prop.initializer)) {
        keys = prop.initializer.elements
          .map((k) => stringValue(ts, k))
          .filter((k): k is string => k !== undefined);
      } else if (name === 'action') {
        action = stringValue(ts, prop.initializer) ?? '';
      }
    }
    entries.push({ keys, action });
  }
  return entries;
}

function hasExportModifier(ts: Ts, node: TS.VariableStatement): boolean {
  return node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false;
}

function findClass(moduleDoc: JavaScriptModule, name: string): ElementDoc | undefined {
  return moduleDoc.declarations?.find((d) => d.kind === 'class' && d.name === name) as
    ElementDoc | undefined;
}

export function heliumuiTagsPlugin(options: HeliumTagsOptions = {}) {
  const defineModules = new Set(options.defineModules ?? DEFAULT_DEFINE_MODULES);
  /** Keyboard maps per module, attached to that module's elements in the link phase. */
  const maps = new Map<JavaScriptModule, PendingMap[]>();
  /** Explicit `@keyboard` references that the module link phase could not resolve. */
  const allMaps: KeyboardMapDoc[] = [];
  const keyboardRefs = new Map<ElementDoc, string>();

  return {
    name: 'heliumui-tags',

    analyzePhase({ ts, node, moduleDoc, context }: AnalyzeParams) {
      if (ts.isClassDeclaration(node) && node.name) {
        const klass = findClass(moduleDoc, node.name.text);
        if (!klass) return;
        const tags = jsDocTags(ts, node);
        const status = tags.get('status');
        const since = tags.get('since');
        const size = tags.get('size');
        const ssr = tags.get('ssr');
        const priority = tags.get('priority');
        const reserve = tags.get('reserve');
        const model = tags.get('model');
        const keyboard = tags.get('keyboard');
        if (status !== undefined) klass.status = status;
        if (since !== undefined) klass.since = since;
        if (size !== undefined) klass.size = size;
        if (ssr !== undefined) klass.ssr = ssr;
        if (priority !== undefined) klass.priority = priority;
        if (reserve !== undefined) klass.reserve = reserve.replace(/\s+/g, ' ');
        if (model !== undefined) {
          const parts = model.split(/\s+/).filter(Boolean);
          if (parts.length === 2) klass.model = { property: parts[0]!, event: parts[1]! };
          else klass.modelError = model;
        }
        if (keyboard) keyboardRefs.set(klass, keyboard);
        return;
      }

      // export const tabsKeyboard = [...] as const satisfies KeyboardMap;
      if (ts.isVariableStatement(node) && hasExportModifier(ts, node)) {
        for (const decl of node.declarationList.declarations) {
          if (!ts.isIdentifier(decl.name) || !decl.initializer) continue;
          const array = keyboardMapLiteral(ts, decl.initializer);
          if (!array) continue;
          const list = maps.get(moduleDoc) ?? [];
          list.push({ name: decl.name.text, entries: keyboardEntries(ts, array) });
          maps.set(moduleDoc, list);
        }
        return;
      }

      // define('ui-button', UiButton) with `define` imported from @heliumui/core/define.
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        const fn = node.expression.text;
        const imported = context.imports?.find((i) => i.name === fn);
        if (!imported || !defineModules.has(imported.importPath) || fn !== 'define') return;
        const [tagArg, classArg] = node.arguments;
        const tag = stringValue(ts, tagArg);
        if (!tag || !classArg || !ts.isIdentifier(classArg)) return;
        const className = classArg.text;
        moduleDoc.exports = [
          ...(moduleDoc.exports ?? []),
          {
            kind: 'custom-element-definition',
            name: tag,
            declaration: {
              name: className,
              ...resolveModuleOrPackageSpecifier(moduleDoc, context, className),
            },
          },
        ];
      }
    },

    moduleLinkPhase({ moduleDoc }: { moduleDoc: JavaScriptModule }) {
      const list = maps.get(moduleDoc);
      if (!list) return;
      const docs = list.map((m) => ({ ...m, module: moduleDoc.path }));
      allMaps.push(...docs);
      const elements = (moduleDoc.declarations ?? []).filter(
        (d): d is ElementDoc => d.kind === 'class',
      );
      for (const klass of elements) {
        const ref = keyboardRefs.get(klass);
        const match = ref
          ? docs.find((d) => d.name === ref)
          : docs.length === 1
            ? docs[0]
            : undefined;
        if (match) klass.keyboardMap = match;
      }
    },

    packageLinkPhase({ customElementsManifest }: { customElementsManifest: Manifest }) {
      for (const mod of customElementsManifest.modules) {
        for (const decl of mod.declarations ?? []) {
          const klass = decl as ElementDoc;
          if (klass.kind === 'class' && usesFormAssociated(klass)) addFormAssociatedApi(klass);
          const ref = keyboardRefs.get(klass);
          if (!ref || klass.keyboardMap) continue;
          const match = allMaps.find((m) => m.name === ref);
          // Unresolved references stay visible to the completeness check.
          klass.keyboardMap = match ?? { name: ref, module: '', entries: [] };
        }
      }
    },
  };
}
