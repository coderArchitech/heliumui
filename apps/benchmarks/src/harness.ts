/**
 * Browser-side helpers for the benchmark pages. Each page records its result as a
 * `performance.measure()` entry, which Tachometer reads (`measurement.mode: "performance"`).
 *
 * @module
 */

/** Loads the components under test; the page calls it inside the timed region (define cost). */
export type Load = () => Promise<unknown>;

/** Resolves after the next frame has been produced (rAF, then a task after it). */
export const nextPaint = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

/** Waits for every Lit element in `elements` to finish its pending update. */
export async function settled(elements: Iterable<Element>): Promise<void> {
  await Promise.all(
    [...elements].map(
      (el) => (el as Element & { updateComplete?: Promise<unknown> }).updateComplete,
    ),
  );
}

/** Forces style and layout, so the timed region includes them. */
export function layout(): void {
  void document.body.offsetHeight;
}

/** Records `name` as the time since `start` (a `performance.now()` value). */
export function record(name: string, start: number): void {
  performance.measure(name, { start, end: performance.now() });
}

/** Records a value that is not a time span (e.g. the longest task) as a measure's duration. */
export function recordValue(name: string, value: number): void {
  performance.measure(name, { start: 0, duration: value });
}

/**
 * Starts watching long tasks. The returned function waits a moment for the observer to
 * deliver, then returns the longest task in ms (0 when there was none, or the browser has no
 * Long Tasks API).
 */
export function watchLongTasks(): () => Promise<number> {
  let longest = 0;
  let observer: PerformanceObserver | undefined;
  try {
    observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) longest = Math.max(longest, entry.duration);
    });
    observer.observe({ type: 'longtask', buffered: true });
  } catch {
    // No Long Tasks API (Firefox, WebKit): report 0.
  }
  return async () => {
    await nextPaint();
    await new Promise((resolve) => setTimeout(resolve, 50));
    observer?.disconnect();
    return longest;
  };
}
