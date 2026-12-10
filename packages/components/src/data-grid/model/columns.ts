/**
 * Column state: display order, visibility, pinning and widths.
 *
 * @module
 */
import type { ColumnDef, ColumnLayout, GridState } from './types.js';

/** Default column width in pixels when neither state nor definition sets one. */
export const DEFAULT_COLUMN_WIDTH = 150;

/**
 * Splits the visible columns into pinned-start, unpinned and pinned-end groups. Within each
 * group columns follow `state.columnOrder`; ids not listed there follow in definition order.
 */
export function layoutColumns<Row>(
  columns: readonly ColumnDef<Row>[],
  state: Pick<GridState, 'columnOrder' | 'columnVisibility' | 'columnPinning'>,
): ColumnLayout<Row> {
  const byId = new Map(columns.map((c) => [c.id, c]));
  const ordered: ColumnDef<Row>[] = [];
  const seen = new Set<string>();
  for (const id of state.columnOrder) {
    const column = byId.get(id);
    if (column && !seen.has(id)) {
      ordered.push(column);
      seen.add(id);
    }
  }
  for (const column of columns) if (!seen.has(column.id)) ordered.push(column);

  const start: ColumnDef<Row>[] = [];
  const center: ColumnDef<Row>[] = [];
  const end: ColumnDef<Row>[] = [];
  for (const column of ordered) {
    if (state.columnVisibility[column.id] === false) continue;
    const pin = column.id in state.columnPinning ? state.columnPinning[column.id] : column.pinned;
    (pin === 'start' ? start : pin === 'end' ? end : center).push(column);
  }
  return { start, center, end, all: [...start, ...center, ...end] };
}

/** Width of a column: the user's width or the definition's, clamped to `minWidth`/`maxWidth`. */
export function columnWidth<Row>(
  column: ColumnDef<Row>,
  widths: GridState['columnWidths'],
): number {
  const width = widths[column.id] ?? column.width ?? DEFAULT_COLUMN_WIDTH;
  return Math.min(column.maxWidth ?? Infinity, Math.max(column.minWidth ?? 0, width));
}

/**
 * Moves column `id` to `toIndex` in the full display order (all columns, hidden ones included),
 * returning the new `columnOrder`.
 */
export function moveColumn<Row>(
  columns: readonly ColumnDef<Row>[],
  order: readonly string[],
  id: string,
  toIndex: number,
): readonly string[] {
  const full = layoutColumns(columns, {
    columnOrder: order,
    columnVisibility: {},
    columnPinning: Object.fromEntries(columns.map((c) => [c.id, false as const])),
  }).all.map((c) => c.id);
  const from = full.indexOf(id);
  if (from === -1) return order;
  full.splice(from, 1);
  full.splice(Math.max(0, Math.min(toIndex, full.length)), 0, id);
  return full;
}

/**
 * Moves column `id` to the place of column `target` in the full display order: before it when
 * `id` comes after it, after it when `id` comes before it (one step of a drag or a keyboard
 * move). Returns `order` unchanged when either id is unknown.
 */
export function moveColumnTo<Row>(
  columns: readonly ColumnDef<Row>[],
  order: readonly string[],
  id: string,
  target: string,
): readonly string[] {
  const full = layoutColumns(columns, {
    columnOrder: order,
    columnVisibility: {},
    columnPinning: Object.fromEntries(columns.map((c) => [c.id, false as const])),
  }).all.map((c) => c.id);
  const to = full.indexOf(target);
  return to === -1 || !full.includes(id) ? order : moveColumn(columns, order, id, to);
}

/** Columns to render for a horizontal scroll position (column virtualisation, TDD §19). */
export interface ColumnWindow {
  /** First rendered column (overscan included). */
  readonly start: number;
  /** One past the last rendered column. */
  readonly end: number;
  /** Total width of the columns before `start`, in px. */
  readonly before: number;
  /** Total width of the columns from `end` on, in px. */
  readonly after: number;
}

/**
 * The scrolling (unpinned) columns to render. With `threshold` columns or fewer every column is
 * rendered (TDD §19: column virtualisation turns on above 30 columns). Otherwise the columns that
 * overlap `[scroll, scroll + viewport)` plus `overscan` on each side. `viewport` 0 (not measured
 * yet) renders the first columns up to 1,000 px.
 */
export function columnWindow(
  widths: readonly number[],
  scroll: number,
  viewport: number,
  threshold = 30,
  overscan = 2,
): ColumnWindow {
  const count = widths.length;
  if (count <= threshold) return { start: 0, end: count, before: 0, after: 0 };
  const from = Math.max(0, scroll);
  const to = from + (viewport > 0 ? viewport : 1000);
  let start = 0;
  let x = 0;
  while (start < count - 1 && x + widths[start]! <= from) x += widths[start++]!;
  let end = start;
  let right = x;
  while (end < count && right < to) right += widths[end++]!;
  start = Math.max(0, start - overscan);
  end = Math.min(count, end + overscan);
  let before = 0;
  let after = 0;
  for (let i = 0; i < start; i++) before += widths[i]!;
  for (let i = end; i < count; i++) after += widths[i]!;
  return { start, end, before, after };
}
