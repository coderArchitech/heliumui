/**
 * Chinese (Simplified) translation of the built-in strings (`zh`, left to right; zh-TW and zh-HK fall back to it), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...zh, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import zh from '@heliumui/ui/translations/zh.js';
 *
 * registerTranslation(zh);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

const zh: Translation = {
  $code: 'zh',
  $dir: 'ltr',
  characterCount: (count, max) => `${count}/${max} 个字符`,
  close: '关闭',
  clearEntry: '清除输入',
  chooseDate: '选择日期',
  invalidDate: '请输入有效日期。',
  dateUnavailable: '此日期不可用。',
  dropFiles: '将文件拖放到此处或浏览',
  fileTooLarge: (max) => `超过 ${max}`,
  fileTypeNotAllowed: '不允许的文件类型',
  decrement: '减少',
  increment: '增加',
  invalidNumber: '请输入数字。',
  goToPage: (page) => `第 ${page} 页`,
  itemRange: (start, end, total) => `第 ${start}–${end} 项，共 ${total} 项`,
  loading: '正在加载',
  nextMonth: '下个月',
  noResults: '无结果',
  nextPage: '下一页',
  opensInNewTab: '在新标签页中打开',
  presets: '预设',
  pagination: '分页',
  previousMonth: '上个月',
  previousPage: '上一页',
  remove: '移除',
  retry: '重试',
  rowsPerPage: '每页行数',
  selectAllRows: '选择所有行',
  selectRow: (name) => `选择 ${name}`,
  selectedCount: (count) => `已选择 ${count} 项`,
  sortedAscending: (column) => `按 ${column} 升序排序`,
  sortedDescending: (column) => `按 ${column} 降序排序`,
  sortCleared: '未排序',
  filterColumn: (column) => `筛选 ${column}`,
  filterFrom: '从',
  filterTo: '至',
  filterAll: '全部',
  rowCount: (count) => `${count} 行`,
  columnResized: (column, width) => `${column}，${width} 像素`,
  columnOptions: (column) => `${column} 列选项`,
  moveColumnLeft: '左移',
  moveColumnRight: '右移',
  pinColumnLeft: '固定到左侧',
  pinColumnRight: '固定到右侧',
  unpinColumn: '取消固定',
  widenColumn: '加宽',
  narrowColumn: '缩窄',
  columnMoved: (column, position) => `${column}，第 ${position} 列`,
  selectAtLeastOne: '请至少选择一项。',
  selectOne: '请选择一项。',
  uploaded: '已上传',
  uploadFailed: '上传失败',
};

export default zh;
