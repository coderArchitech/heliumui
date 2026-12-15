/**
 * Italian translation of the built-in strings (`it`, left to right), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...it, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import it from '@heliumui/ui/translations/it.js';
 *
 * registerTranslation(it);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

const it: Translation = {
  $code: 'it',
  $dir: 'ltr',
  characterCount: (count, max) => `${count} di ${max} caratteri`,
  close: 'Chiudi',
  clearEntry: 'Cancella testo',
  chooseDate: 'Scegli data',
  invalidDate: 'Inserisci una data valida.',
  dateUnavailable: 'Questa data non è disponibile.',
  dropFiles: 'Trascina qui i file o sfoglia',
  fileTooLarge: (max) => `Più grande di ${max}`,
  fileTypeNotAllowed: 'Tipo di file non consentito',
  decrement: 'Diminuisci',
  increment: 'Aumenta',
  invalidNumber: 'Inserisci un numero.',
  goToPage: (page) => `Pagina ${page}`,
  itemRange: (start, end, total) => `${start}–${end} di ${total}`,
  loading: 'Caricamento',
  nextMonth: 'Mese successivo',
  noResults: 'Nessun risultato',
  nextPage: 'Pagina successiva',
  opensInNewTab: 'si apre in una nuova scheda',
  presets: 'Preimpostazioni',
  pagination: 'Paginazione',
  previousMonth: 'Mese precedente',
  previousPage: 'Pagina precedente',
  remove: 'Rimuovi',
  retry: 'Riprova',
  rowsPerPage: 'Righe per pagina',
  selectAllRows: 'Seleziona tutte le righe',
  selectRow: (name) => `Seleziona ${name}`,
  selectedCount: (count) =>
    count === 1 ? '1 elemento selezionato' : `${count} elementi selezionati`,
  sortedAscending: (column) => `Ordinato per ${column}, crescente`,
  sortedDescending: (column) => `Ordinato per ${column}, decrescente`,
  sortCleared: 'Non ordinato',
  filterColumn: (column) => `Filtra ${column}`,
  filterFrom: 'Da',
  filterTo: 'A',
  filterAll: 'Tutti',
  rowCount: (count) => (count === 1 ? '1 riga' : `${count} righe`),
  columnResized: (column, width) => `${column}, ${width} pixel`,
  columnOptions: (column) => `Opzioni colonna ${column}`,
  moveColumnLeft: 'Sposta a sinistra',
  moveColumnRight: 'Sposta a destra',
  pinColumnLeft: 'Blocca a sinistra',
  pinColumnRight: 'Blocca a destra',
  unpinColumn: 'Sblocca',
  widenColumn: 'Più larga',
  narrowColumn: 'Più stretta',
  columnMoved: (column, position) => `${column}, colonna ${position}`,
  selectAtLeastOne: "Seleziona almeno un'opzione.",
  selectOne: "Seleziona un'opzione.",
  uploaded: 'Caricato',
  uploadFailed: 'Caricamento non riuscito',
};

export default it;
