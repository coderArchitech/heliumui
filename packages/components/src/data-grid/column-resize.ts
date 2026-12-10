// Column resize by pointer (TDD §19 feature "Column resize", loaded when the grid is
// `resizable`). The grid imports this module on demand, so grids that do not resize never load
// it. It follows one drag of a header's resize handle; the grid owns the widths, the event and
// the keyboard (Alt+ArrowLeft and Alt+ArrowRight on a header).

/** One drag of a resize handle. */
export interface ResizeDrag {
  /** The column's width when the drag starts, in px. */
  width: number;
  /** Narrowest and widest width allowed. */
  min: number;
  max: number;
  /** Right-to-left: moving the pointer left widens the column. */
  rtl: boolean;
  /** Called with the new width (clamped, whole px) while the pointer moves. */
  move(width: number): void;
  /** Called once when the drag ends. */
  end(): void;
}

/**
 * Starts a resize drag from a `pointerdown` on the handle. The handle captures the pointer, so
 * its listeners see every move until the button is released; they are removed when it is.
 */
export function dragResize(event: PointerEvent, o: ResizeDrag): void {
  const handle = event.currentTarget as HTMLElement;
  const x = event.clientX;
  // No text selection or native drag while resizing.
  event.preventDefault();
  handle.setPointerCapture(event.pointerId);
  const move = (e: PointerEvent) => {
    const width = o.width + (e.clientX - x) * (o.rtl ? -1 : 1);
    o.move(Math.round(Math.min(o.max, Math.max(o.min, width))));
  };
  const end = () => {
    handle.removeEventListener('pointermove', move);
    handle.removeEventListener('pointerup', end);
    handle.removeEventListener('pointercancel', end);
    o.end();
  };
  handle.addEventListener('pointermove', move);
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
}
