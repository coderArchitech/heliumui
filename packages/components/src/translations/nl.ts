/**
 * Dutch translation of the built-in strings (`nl`, left to right), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...nl, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import nl from '@heliumui/ui/translations/nl.js';
 *
 * registerTranslation(nl);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

const nl: Translation = {
  $code: 'nl',
  $dir: 'ltr',
  characterCount: (count, max) => `${count} van ${max} tekens`,
  close: 'Sluiten',
  clearEntry: 'Invoer wissen',
  chooseDate: 'Datum kiezen',
  invalidDate: 'Voer een geldige datum in.',
  dateUnavailable: 'Deze datum is niet beschikbaar.',
  dropFiles: 'Sleep bestanden hierheen of blader',
  fileTooLarge: (max) => `Groter dan ${max}`,
  fileTypeNotAllowed: 'Bestandstype niet toegestaan',
  decrement: 'Verlagen',
  increment: 'Verhogen',
  invalidNumber: 'Voer een getal in.',
  goToPage: (page) => `Pagina ${page}`,
  itemRange: (start, end, total) => `${start}–${end} van ${total}`,
  loading: 'Laden',
  nextMonth: 'Volgende maand',
  noResults: 'Geen resultaten',
  nextPage: 'Volgende pagina',
  opensInNewTab: 'opent in een nieuw tabblad',
  presets: 'Voorinstellingen',
  pagination: 'Paginering',
  previousMonth: 'Vorige maand',
  previousPage: 'Vorige pagina',
  remove: 'Verwijderen',
  retry: 'Opnieuw proberen',
  rowsPerPage: 'Rijen per pagina',
  selectAllRows: 'Alle rijen selecteren',
  selectRow: (name) => `${name} selecteren`,
  selectedCount: (count) => (count === 1 ? '1 item geselecteerd' : `${count} items geselecteerd`),
  sortedAscending: (column) => `Gesorteerd op ${column}, oplopend`,
  sortedDescending: (column) => `Gesorteerd op ${column}, aflopend`,
  sortCleared: 'Niet gesorteerd',
  filterColumn: (column) => `${column} filteren`,
  filterFrom: 'Van',
  filterTo: 'Tot',
  filterAll: 'Alle',
  rowCount: (count) => (count === 1 ? '1 rij' : `${count} rijen`),
  columnResized: (column, width) => `${column}, ${width} pixels`,
  columnOptions: (column) => `Opties voor kolom ${column}`,
  moveColumnLeft: 'Naar links verplaatsen',
  moveColumnRight: 'Naar rechts verplaatsen',
  pinColumnLeft: 'Links vastzetten',
  pinColumnRight: 'Rechts vastzetten',
  unpinColumn: 'Losmaken',
  widenColumn: 'Breder',
  narrowColumn: 'Smaller',
  columnMoved: (column, position) => `${column}, kolom ${position}`,
  selectAtLeastOne: 'Selecteer ten minste één optie.',
  selectOne: 'Selecteer een optie.',
  uploaded: 'Geüpload',
  uploadFailed: 'Uploaden mislukt',
};

export default nl;
