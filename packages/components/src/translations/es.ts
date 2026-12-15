/**
 * Spanish translation of the built-in strings (`es`, left to right), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...es, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import es from '@heliumui/ui/translations/es.js';
 *
 * registerTranslation(es);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

const es: Translation = {
  $code: 'es',
  $dir: 'ltr',
  characterCount: (count, max) => `${count} de ${max} caracteres`,
  close: 'Cerrar',
  clearEntry: 'Borrar entrada',
  chooseDate: 'Elegir fecha',
  invalidDate: 'Introduce una fecha válida.',
  dateUnavailable: 'Esta fecha no está disponible.',
  dropFiles: 'Suelta archivos aquí o examina',
  fileTooLarge: (max) => `Más de ${max}`,
  fileTypeNotAllowed: 'Tipo de archivo no permitido',
  decrement: 'Reducir',
  increment: 'Aumentar',
  invalidNumber: 'Introduce un número.',
  goToPage: (page) => `Página ${page}`,
  itemRange: (start, end, total) => `${start}–${end} de ${total}`,
  loading: 'Cargando',
  nextMonth: 'Mes siguiente',
  noResults: 'Sin resultados',
  nextPage: 'Página siguiente',
  opensInNewTab: 'se abre en una pestaña nueva',
  presets: 'Predefinidos',
  pagination: 'Paginación',
  previousMonth: 'Mes anterior',
  previousPage: 'Página anterior',
  remove: 'Quitar',
  retry: 'Reintentar',
  rowsPerPage: 'Filas por página',
  selectAllRows: 'Seleccionar todas las filas',
  selectRow: (name) => `Seleccionar ${name}`,
  selectedCount: (count) =>
    count === 1 ? '1 elemento seleccionado' : `${count} elementos seleccionados`,
  sortedAscending: (column) => `Ordenado por ${column}, ascendente`,
  sortedDescending: (column) => `Ordenado por ${column}, descendente`,
  sortCleared: 'Sin ordenar',
  filterColumn: (column) => `Filtrar ${column}`,
  filterFrom: 'Desde',
  filterTo: 'Hasta',
  filterAll: 'Todos',
  rowCount: (count) => (count === 1 ? '1 fila' : `${count} filas`),
  columnResized: (column, width) => `${column}, ${width} píxeles`,
  columnOptions: (column) => `Opciones de la columna ${column}`,
  moveColumnLeft: 'Mover a la izquierda',
  moveColumnRight: 'Mover a la derecha',
  pinColumnLeft: 'Fijar a la izquierda',
  pinColumnRight: 'Fijar a la derecha',
  unpinColumn: 'Desfijar',
  widenColumn: 'Más ancha',
  narrowColumn: 'Más estrecha',
  columnMoved: (column, position) => `${column}, columna ${position}`,
  selectAtLeastOne: 'Selecciona al menos una opción.',
  selectOne: 'Selecciona una opción.',
  uploaded: 'Subido',
  uploadFailed: 'Error al subir',
};

export default es;
