/**
 * German translation of the built-in strings (`de`, left to right), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...de, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import de from '@heliumui/ui/translations/de.js';
 *
 * registerTranslation(de);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

const de: Translation = {
  $code: 'de',
  $dir: 'ltr',
  characterCount: (count, max) => `${count} von ${max} Zeichen`,
  close: 'Schließen',
  clearEntry: 'Eingabe löschen',
  chooseDate: 'Datum auswählen',
  invalidDate: 'Geben Sie ein gültiges Datum ein.',
  dateUnavailable: 'Dieses Datum ist nicht verfügbar.',
  dropFiles: 'Dateien hier ablegen oder durchsuchen',
  fileTooLarge: (max) => `Größer als ${max}`,
  fileTypeNotAllowed: 'Dateityp nicht erlaubt',
  decrement: 'Verringern',
  increment: 'Erhöhen',
  invalidNumber: 'Geben Sie eine Zahl ein.',
  goToPage: (page) => `Seite ${page}`,
  itemRange: (start, end, total) => `${start}–${end} von ${total}`,
  loading: 'Wird geladen',
  nextMonth: 'Nächster Monat',
  noResults: 'Keine Ergebnisse',
  nextPage: 'Nächste Seite',
  opensInNewTab: 'öffnet in einem neuen Tab',
  presets: 'Vorgaben',
  pagination: 'Seitennavigation',
  previousMonth: 'Vorheriger Monat',
  previousPage: 'Vorherige Seite',
  remove: 'Entfernen',
  retry: 'Erneut versuchen',
  rowsPerPage: 'Zeilen pro Seite',
  selectAllRows: 'Alle Zeilen auswählen',
  selectRow: (name) => `${name} auswählen`,
  selectedCount: (count) => (count === 1 ? '1 Element ausgewählt' : `${count} Elemente ausgewählt`),
  sortedAscending: (column) => `Sortiert nach ${column}, aufsteigend`,
  sortedDescending: (column) => `Sortiert nach ${column}, absteigend`,
  sortCleared: 'Nicht sortiert',
  filterColumn: (column) => `${column} filtern`,
  filterFrom: 'Von',
  filterTo: 'Bis',
  filterAll: 'Alle',
  rowCount: (count) => (count === 1 ? '1 Zeile' : `${count} Zeilen`),
  columnResized: (column, width) => `${column}, ${width} Pixel`,
  columnOptions: (column) => `Spaltenoptionen für ${column}`,
  moveColumnLeft: 'Nach links verschieben',
  moveColumnRight: 'Nach rechts verschieben',
  pinColumnLeft: 'Links anheften',
  pinColumnRight: 'Rechts anheften',
  unpinColumn: 'Lösen',
  widenColumn: 'Breiter',
  narrowColumn: 'Schmaler',
  columnMoved: (column, position) => `${column}, Spalte ${position}`,
  selectAtLeastOne: 'Wählen Sie mindestens eine Option aus.',
  selectOne: 'Wählen Sie eine Option aus.',
  uploaded: 'Hochgeladen',
  uploadFailed: 'Hochladen fehlgeschlagen',
};

export default de;
