/**
 * Data grid model (TDD §19): framework-free state, row pipeline and server row source. Internal
 * to `@heliumui/ui` until `<ui-data-grid>` (P2-02) re-exports the public types.
 *
 * CSV export is not re-exported here: import `./csv.js` with a dynamic `import()` so it loads only
 * when `exportCsv()` is called.
 *
 * @module
 */
export {
  DEFAULT_COLUMN_WIDTH,
  columnWidth,
  columnWindow,
  layoutColumns,
  moveColumn,
  moveColumnTo,
  type ColumnWindow,
} from './columns.js';
export { compileFilter, filterRows } from './filter.js';
export {
  GridModel,
  autoKey,
  createGridModel,
  createGridState,
  type GridListener,
  type GridModelOptions,
  type GridStateUpdate,
  type SelectAllState,
} from './grid-model.js';
export {
  clampRange,
  createRowPipeline,
  inHouseEngine,
  memo,
  pageRange,
  type GridEngine,
  type PageSlice,
  type RowPipeline,
  type RowWindow,
} from './pipeline.js';
export { NO_SELECTION, isKeySelected, selectKey, selectedCount } from './selection.js';
export { ServerRowSource, type ServerRowSourceOptions, type ServerStatus } from './server.js';
export { nextSortModel, sortRows } from './sort.js';
export type * from './types.js';
export { compareValues, getCellValue, getCollator, isEmpty, toTime } from './values.js';
