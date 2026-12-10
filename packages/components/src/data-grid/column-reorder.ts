// Column reorder by pointer (TDD §19 feature "Column reorder and pinning UI", loaded when the
// grid is `reorderable`). The grid imports this module on demand. It follows one drag of a
// header within its pinning group and reports where it was dropped; the grid owns the column
// order, the event, the column menu and the keyboard (Alt+Shift+ArrowLeft/ArrowRight).

/** One drag of a header. */
export interface ColumnDrag {
  /** The header cells of the dragged column's pinning group, in display order. */
  cells: HTMLElement[];
  /** Index of the dragged header in `cells`. */
  from: number;
  /** Called with the index in `cells` the header was dropped on, when it differs from `from`. */
  drop(to: number): void;
}

/** Pointer travel, in px, before a press on a header becomes a drag (a shorter one is a click). */
const THRESHOLD = 5;

/**
 * Follows a press on a header. Once the pointer has moved {@link THRESHOLD} px the header
 * captures it and the press is a drag: the header under the pointer gets `data-drop` (`s` or
 * `e`, the edge the column goes to) and the dragged header `data-drag`. Releasing drops the
 * column there, and the click that the release would cause (a sort) is swallowed. The header
 * rectangles are read once, when the drag starts.
 */
export function dragColumn(event: PointerEvent, o: ColumnDrag): void {
  const cell = o.cells[o.from]!;
  // Until the header captures the pointer, moves over other cells reach it through the root.
  const root = cell.getRootNode() as ShadowRoot;
  const x = event.clientX;
  let centers: number[] | undefined;
  let to = o.from;
  const mark = (index: number, edge?: string) => {
    const target = o.cells[index];
    if (edge) target?.setAttribute('data-drop', edge);
    else target?.removeAttribute('data-drop');
  };
  const move = (e: PointerEvent) => {
    if (!centers) {
      if (Math.abs(e.clientX - x) < THRESHOLD) return;
      cell.setPointerCapture(e.pointerId);
      cell.setAttribute('data-drag', '');
      centers = o.cells.map((c) => {
        const r = c.getBoundingClientRect();
        return (r.left + r.right) / 2;
      });
    }
    let nearest = 0;
    centers.forEach((center, i) => {
      if (Math.abs(e.clientX - center) < Math.abs(e.clientX - centers![nearest]!)) nearest = i;
    });
    if (nearest === to) return;
    mark(to);
    to = nearest;
    if (to !== o.from) mark(to, to > o.from ? 'e' : 's');
  };
  const end = (e: PointerEvent) => {
    root.removeEventListener('pointermove', move as EventListener);
    root.removeEventListener('pointerup', end as EventListener);
    root.removeEventListener('pointercancel', end as EventListener);
    if (!centers) return;
    mark(to);
    cell.removeAttribute('data-drag');
    // The release would click the header's sort button: swallow that one click.
    const swallow = (c: Event) => c.stopPropagation();
    cell.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => cell.removeEventListener('click', swallow, { capture: true }));
    if (e.type === 'pointerup' && to !== o.from) o.drop(to);
  };
  root.addEventListener('pointermove', move as EventListener);
  root.addEventListener('pointerup', end as EventListener);
  root.addEventListener('pointercancel', end as EventListener);
}
