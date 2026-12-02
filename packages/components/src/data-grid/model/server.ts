/**
 * Server-side row source (TDD §19, server mode). Replaces the client pipeline with
 * `dataSource.getRows()` calls for the needed range, debounced, with superseded requests
 * aborted through `AbortSignal` and their late results dropped.
 *
 * Timers are created only when a fetch is scheduled, never at import time (SSR-safe).
 *
 * @module
 */
import type { FilterModel, RowRange, ServerDataSource, SortModel } from './types.js';

/** Loading state of a server-mode grid. */
export interface ServerStatus {
  /** A request is waiting for its debounce or in flight. */
  readonly loading: boolean;
  /** Error from the latest request, or `null`. Cleared by the next successful response. */
  readonly error: unknown;
  /** Row count reported by the server for the current sort and filters. */
  readonly total: number;
  /** `false` until the first response for the current sort and filters arrives. */
  readonly totalKnown: boolean;
}

/** Tuning for {@link ServerRowSource}. */
export interface ServerRowSourceOptions {
  /** Debounce before a request is sent, in milliseconds. Default 100 (TDD §19). */
  debounce?: number;
  /** Rows requested before the viewport is known. Default 100. */
  initialBlock?: number;
  /** Called after any change to rows or status. */
  onChange?: () => void;
}

const isAbort = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  (error as { name?: unknown }).name === 'AbortError';

/**
 * Sparse row cache over a {@link ServerDataSource}.
 *
 * - {@link setQuery} with a new sort or filter model drops the cache and the known total.
 * - {@link setRange} requests the rows a view needs; already-loaded ranges send nothing.
 * - Requests are debounced. Sending one aborts the request in flight, and a response for an
 *   older query or range is ignored even if the data source does not honour the signal.
 */
export class ServerRowSource<Row> {
  #source: ServerDataSource<Row>;
  #debounce: number;
  #initialBlock: number;
  #onChange: () => void;

  #sort: SortModel = [];
  #filters: FilterModel = [];
  #range: RowRange | null = null;
  #rows: (Row | undefined)[] = [];
  #status: ServerStatus = { loading: false, error: null, total: 0, totalKnown: false };

  #timer: ReturnType<typeof setTimeout> | undefined;
  #controller: AbortController | undefined;
  #inflight: RowRange | undefined;
  #requestId = 0;
  #destroyed = false;

  constructor(source: ServerDataSource<Row>, options: ServerRowSourceOptions = {}) {
    this.#source = source;
    this.#debounce = options.debounce ?? 100;
    this.#initialBlock = options.initialBlock ?? 100;
    this.#onChange = options.onChange ?? (() => {});
  }

  /** Current status. A new object whenever it changes. */
  get status(): ServerStatus {
    return this.#status;
  }

  /** Loaded row at absolute `index`, or `undefined` while it loads. */
  getRow(index: number): Row | undefined {
    return this.#rows[index];
  }

  /** `true` when every row in `[start, end)` (clamped to the known total) is loaded. */
  isLoaded(range: RowRange): boolean {
    const end = this.#status.totalKnown ? Math.min(range.end, this.#status.total) : range.end;
    if (!this.#status.totalKnown && end > range.start) return false;
    for (let i = range.start; i < end; i++) if (this.#rows[i] === undefined) return false;
    return true;
  }

  /**
   * Sets the sort and filter models. A change in either (by identity) drops the loaded rows and
   * schedules a request for the current range.
   */
  setQuery(sort: SortModel, filters: FilterModel): void {
    if (sort === this.#sort && filters === this.#filters) return;
    this.#sort = sort;
    this.#filters = filters;
    this.#rows = [];
    this.#abort();
    this.#setStatus({ ...this.#status, totalKnown: false });
    this.#schedule();
  }

  /** Sets the absolute row range the view needs (`null`: the first `initialBlock` rows). */
  setRange(range: RowRange | null): void {
    this.#range = range;
    if (!this.isLoaded(this.#wanted())) this.#schedule();
  }

  /** Sends the current request again immediately, for example after an error. */
  retry(): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#fetch();
  }

  /** Aborts pending work and stops all further requests and notifications. */
  destroy(): void {
    this.#destroyed = true;
    clearTimeout(this.#timer);
    this.#abort();
  }

  #wanted(): RowRange {
    return this.#range ?? { start: 0, end: this.#initialBlock };
  }

  #schedule(): void {
    if (this.#destroyed) return;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      const wanted = this.#wanted();
      const inflight = this.#inflight;
      const covered = inflight && inflight.start <= wanted.start && inflight.end >= wanted.end;
      if (!covered && !this.isLoaded(wanted)) this.#fetch();
      else if (!this.#controller) this.#setStatus({ ...this.#status, loading: false });
    }, this.#debounce);
    if (!this.#status.loading) this.#setStatus({ ...this.#status, loading: true });
  }

  /** Aborts the request in flight. Bumping the id also drops its result if it still arrives. */
  #abort(): void {
    this.#requestId++;
    this.#controller?.abort();
    this.#controller = undefined;
    this.#inflight = undefined;
  }

  #settle(): void {
    this.#controller = undefined;
    this.#inflight = undefined;
  }

  #fetch(): void {
    if (this.#destroyed) return;
    this.#abort();
    const controller = new AbortController();
    this.#controller = controller;
    const id = ++this.#requestId;
    const { start, end } = this.#wanted();
    this.#inflight = { start, end };
    const sort = this.#sort;
    const filters = this.#filters;
    if (!this.#status.loading) this.#setStatus({ ...this.#status, loading: true });

    let pending: Promise<{ rows: Row[]; total: number }>;
    try {
      pending = this.#source.getRows({ start, end, sort, filters, signal: controller.signal });
    } catch (error) {
      pending = Promise.reject(error);
    }
    pending.then(
      ({ rows, total }) => {
        if (id !== this.#requestId || this.#destroyed) return;
        this.#settle();
        for (let i = 0; i < rows.length; i++) this.#rows[start + i] = rows[i];
        if (this.#rows.length > total) this.#rows.length = total;
        this.#setStatus({
          loading: this.#timer !== undefined,
          error: null,
          total,
          totalKnown: true,
        });
      },
      (error: unknown) => {
        if (id !== this.#requestId || this.#destroyed || isAbort(error)) return;
        this.#settle();
        this.#setStatus({ ...this.#status, loading: this.#timer !== undefined, error });
      },
    );
  }

  #setStatus(status: ServerStatus): void {
    this.#status = status;
    this.#onChange();
  }
}
