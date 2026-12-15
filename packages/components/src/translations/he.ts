/**
 * Hebrew translation of the built-in strings (`he`, right to left), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...he, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import he from '@heliumui/ui/translations/he.js';
 *
 * registerTranslation(he);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

const he: Translation = {
  $code: 'he',
  $dir: 'rtl',
  characterCount: (count, max) => `${count} מתוך ${max} תווים`,
  close: 'סגירה',
  clearEntry: 'ניקוי הקלט',
  chooseDate: 'בחירת תאריך',
  invalidDate: 'יש להזין תאריך תקין.',
  dateUnavailable: 'התאריך הזה אינו זמין.',
  dropFiles: 'אפשר לשחרר כאן קבצים או לעיין',
  fileTooLarge: (max) => `גדול מ-${max}`,
  fileTypeNotAllowed: 'סוג הקובץ אינו מותר',
  decrement: 'הקטנה',
  increment: 'הגדלה',
  invalidNumber: 'יש להזין מספר.',
  goToPage: (page) => `עמוד ${page}`,
  itemRange: (start, end, total) => `${start}–${end} מתוך ${total}`,
  loading: 'בטעינה',
  nextMonth: 'החודש הבא',
  noResults: 'אין תוצאות',
  nextPage: 'העמוד הבא',
  opensInNewTab: 'נפתח בכרטיסייה חדשה',
  presets: 'הגדרות מוכנות',
  pagination: 'ניווט בין עמודים',
  previousMonth: 'החודש הקודם',
  previousPage: 'העמוד הקודם',
  remove: 'הסרה',
  retry: 'ניסיון חוזר',
  rowsPerPage: 'שורות בעמוד',
  selectAllRows: 'בחירת כל השורות',
  selectRow: (name) => `בחירת ${name}`,
  selectedCount: (count) => (count === 1 ? 'פריט אחד נבחר' : `${count} פריטים נבחרו`),
  sortedAscending: (column) => `ממוין לפי ${column}, בסדר עולה`,
  sortedDescending: (column) => `ממוין לפי ${column}, בסדר יורד`,
  sortCleared: 'לא ממוין',
  filterColumn: (column) => `סינון ${column}`,
  filterFrom: 'החל מ',
  filterTo: 'עד',
  filterAll: 'הכול',
  rowCount: (count) => (count === 1 ? 'שורה אחת' : `${count} שורות`),
  columnResized: (column, width) => `${column}, ${width} פיקסלים`,
  columnOptions: (column) => `אפשרויות העמודה ${column}`,
  moveColumnLeft: 'הזזה שמאלה',
  moveColumnRight: 'הזזה ימינה',
  pinColumnLeft: 'הצמדה לשמאל',
  pinColumnRight: 'הצמדה לימין',
  unpinColumn: 'ביטול הצמדה',
  widenColumn: 'הרחבה',
  narrowColumn: 'צמצום',
  columnMoved: (column, position) => `${column}, עמודה ${position}`,
  selectAtLeastOne: 'יש לבחור אפשרות אחת לפחות.',
  selectOne: 'יש לבחור אפשרות.',
  uploaded: 'הועלה',
  uploadFailed: 'ההעלאה נכשלה',
};

export default he;
