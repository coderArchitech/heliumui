/**
 * Japanese translation of the built-in strings (`ja`, left to right), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...ja, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import ja from '@heliumui/ui/translations/ja.js';
 *
 * registerTranslation(ja);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

const ja: Translation = {
  $code: 'ja',
  $dir: 'ltr',
  characterCount: (count, max) => `${count} / ${max} 文字`,
  close: '閉じる',
  clearEntry: '入力をクリア',
  chooseDate: '日付を選択',
  invalidDate: '有効な日付を入力してください。',
  dateUnavailable: 'この日付は選択できません。',
  dropFiles: 'ここにファイルをドロップするか、参照してください',
  fileTooLarge: (max) => `${max} を超えています`,
  fileTypeNotAllowed: 'このファイル形式は使用できません',
  decrement: '減らす',
  increment: '増やす',
  invalidNumber: '数値を入力してください。',
  goToPage: (page) => `${page} ページ`,
  itemRange: (start, end, total) => `${total} 件中 ${start}–${end} 件`,
  loading: '読み込み中',
  nextMonth: '翌月',
  noResults: '結果がありません',
  nextPage: '次のページ',
  opensInNewTab: '新しいタブで開きます',
  presets: 'プリセット',
  pagination: 'ページ送り',
  previousMonth: '前月',
  previousPage: '前のページ',
  remove: '削除',
  retry: '再試行',
  rowsPerPage: '1 ページあたりの行数',
  selectAllRows: 'すべての行を選択',
  selectRow: (name) => `${name} を選択`,
  selectedCount: (count) => `${count} 件選択済み`,
  sortedAscending: (column) => `${column} で昇順に並べ替え済み`,
  sortedDescending: (column) => `${column} で降順に並べ替え済み`,
  sortCleared: '並べ替えなし',
  filterColumn: (column) => `${column} を絞り込む`,
  filterFrom: '開始',
  filterTo: '終了',
  filterAll: 'すべて',
  rowCount: (count) => `${count} 行`,
  columnResized: (column, width) => `${column}、${width} ピクセル`,
  columnOptions: (column) => `${column} 列のオプション`,
  moveColumnLeft: '左へ移動',
  moveColumnRight: '右へ移動',
  pinColumnLeft: '左に固定',
  pinColumnRight: '右に固定',
  unpinColumn: '固定を解除',
  widenColumn: '幅を広げる',
  narrowColumn: '幅を狭める',
  columnMoved: (column, position) => `${column}、${position} 列目`,
  selectAtLeastOne: '1 つ以上選択してください。',
  selectOne: 'いずれかを選択してください。',
  uploaded: 'アップロード完了',
  uploadFailed: 'アップロードに失敗しました',
};

export default ja;
