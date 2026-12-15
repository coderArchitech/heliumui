/**
 * Portuguese translation of the built-in strings (`pt`, left to right; Brazilian wording), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...pt, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import pt from '@heliumui/ui/translations/pt.js';
 *
 * registerTranslation(pt);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

const pt: Translation = {
  $code: 'pt',
  $dir: 'ltr',
  characterCount: (count, max) => `${count} de ${max} caracteres`,
  close: 'Fechar',
  clearEntry: 'Limpar entrada',
  chooseDate: 'Escolher data',
  invalidDate: 'Insira uma data válida.',
  dateUnavailable: 'Esta data não está disponível.',
  dropFiles: 'Arraste arquivos para cá ou procure',
  fileTooLarge: (max) => `Maior que ${max}`,
  fileTypeNotAllowed: 'Tipo de arquivo não permitido',
  decrement: 'Diminuir',
  increment: 'Aumentar',
  invalidNumber: 'Insira um número.',
  goToPage: (page) => `Página ${page}`,
  itemRange: (start, end, total) => `${start}–${end} de ${total}`,
  loading: 'Carregando',
  nextMonth: 'Próximo mês',
  noResults: 'Nenhum resultado',
  nextPage: 'Próxima página',
  opensInNewTab: 'abre em uma nova aba',
  presets: 'Predefinições',
  pagination: 'Paginação',
  previousMonth: 'Mês anterior',
  previousPage: 'Página anterior',
  remove: 'Remover',
  retry: 'Tentar novamente',
  rowsPerPage: 'Linhas por página',
  selectAllRows: 'Selecionar todas as linhas',
  selectRow: (name) => `Selecionar ${name}`,
  // Portuguese uses the singular for 0 and 1.
  selectedCount: (count) =>
    count <= 1 ? `${count} item selecionado` : `${count} itens selecionados`,
  sortedAscending: (column) => `Ordenado por ${column}, crescente`,
  sortedDescending: (column) => `Ordenado por ${column}, decrescente`,
  sortCleared: 'Sem ordenação',
  filterColumn: (column) => `Filtrar ${column}`,
  filterFrom: 'De',
  filterTo: 'Até',
  filterAll: 'Todos',
  rowCount: (count) => (count <= 1 ? `${count} linha` : `${count} linhas`),
  columnResized: (column, width) => `${column}, ${width} pixels`,
  columnOptions: (column) => `Opções da coluna ${column}`,
  moveColumnLeft: 'Mover para a esquerda',
  moveColumnRight: 'Mover para a direita',
  pinColumnLeft: 'Fixar à esquerda',
  pinColumnRight: 'Fixar à direita',
  unpinColumn: 'Desafixar',
  widenColumn: 'Mais larga',
  narrowColumn: 'Mais estreita',
  columnMoved: (column, position) => `${column}, coluna ${position}`,
  selectAtLeastOne: 'Selecione pelo menos uma opção.',
  selectOne: 'Selecione uma opção.',
  uploaded: 'Enviado',
  uploadFailed: 'Falha no envio',
};

export default pt;
