/**
 * French translation of the built-in strings (`fr`, left to right), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...fr, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import fr from '@heliumui/ui/translations/fr.js';
 *
 * registerTranslation(fr);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

const fr: Translation = {
  $code: 'fr',
  $dir: 'ltr',
  characterCount: (count, max) => `${count} sur ${max} caractères`,
  close: 'Fermer',
  clearEntry: 'Effacer la saisie',
  chooseDate: 'Choisir une date',
  invalidDate: 'Saisissez une date valide.',
  dateUnavailable: "Cette date n'est pas disponible.",
  dropFiles: 'Déposez des fichiers ici ou parcourez',
  fileTooLarge: (max) => `Dépasse ${max}`,
  fileTypeNotAllowed: 'Type de fichier non autorisé',
  decrement: 'Diminuer',
  increment: 'Augmenter',
  invalidNumber: 'Saisissez un nombre.',
  goToPage: (page) => `Page ${page}`,
  itemRange: (start, end, total) => `${start}–${end} sur ${total}`,
  loading: 'Chargement',
  nextMonth: 'Mois suivant',
  noResults: 'Aucun résultat',
  nextPage: 'Page suivante',
  opensInNewTab: "s'ouvre dans un nouvel onglet",
  presets: 'Préréglages',
  pagination: 'Pagination',
  previousMonth: 'Mois précédent',
  previousPage: 'Page précédente',
  remove: 'Supprimer',
  retry: 'Réessayer',
  rowsPerPage: 'Lignes par page',
  selectAllRows: 'Sélectionner toutes les lignes',
  selectRow: (name) => `Sélectionner ${name}`,
  // French uses the singular for 0 and 1.
  selectedCount: (count) =>
    count <= 1 ? `${count} élément sélectionné` : `${count} éléments sélectionnés`,
  sortedAscending: (column) => `Trié par ${column}, croissant`,
  sortedDescending: (column) => `Trié par ${column}, décroissant`,
  sortCleared: 'Non trié',
  filterColumn: (column) => `Filtrer ${column}`,
  filterFrom: 'De',
  filterTo: 'À',
  filterAll: 'Tous',
  rowCount: (count) => (count <= 1 ? `${count} ligne` : `${count} lignes`),
  columnResized: (column, width) => `${column}, ${width} pixels`,
  columnOptions: (column) => `Options de la colonne ${column}`,
  moveColumnLeft: 'Déplacer à gauche',
  moveColumnRight: 'Déplacer à droite',
  pinColumnLeft: 'Épingler à gauche',
  pinColumnRight: 'Épingler à droite',
  unpinColumn: 'Désépingler',
  widenColumn: 'Plus large',
  narrowColumn: 'Plus étroite',
  columnMoved: (column, position) => `${column}, colonne ${position}`,
  selectAtLeastOne: 'Sélectionnez au moins une option.',
  selectOne: 'Sélectionnez une option.',
  uploaded: 'Importé',
  uploadFailed: "Échec de l'import",
};

export default fr;
