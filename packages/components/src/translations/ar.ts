/**
 * Arabic translation of the built-in strings (`ar`, right to left), TDD §17.
 *
 * Machine-drafted: it has not been reviewed by a native speaker yet. Report wording problems,
 * or override single keys by registering your own object (`{ ...ar, close: '…' }`).
 *
 * ```ts
 * import { registerTranslation } from '@heliumui/core/localize';
 * import ar from '@heliumui/ui/translations/ar.js';
 *
 * registerTranslation(ar);
 * ```
 *
 * @module
 */
import type { Translation } from '@heliumui/core/localize';

// Counts are phrased as "label: n" so one form reads correctly for every Arabic plural category.
const ar: Translation = {
  $code: 'ar',
  $dir: 'rtl',
  characterCount: (count, max) => `الأحرف: ${count} من ${max}`,
  close: 'إغلاق',
  clearEntry: 'مسح الإدخال',
  chooseDate: 'اختيار التاريخ',
  invalidDate: 'أدخل تاريخًا صالحًا.',
  dateUnavailable: 'هذا التاريخ غير متاح.',
  dropFiles: 'أفلت الملفات هنا أو تصفّح',
  fileTooLarge: (max) => `أكبر من ${max}`,
  fileTypeNotAllowed: 'نوع الملف غير مسموح به',
  decrement: 'إنقاص',
  increment: 'زيادة',
  invalidNumber: 'أدخل رقمًا.',
  goToPage: (page) => `الصفحة ${page}`,
  itemRange: (start, end, total) => `${start}–${end} من ${total}`,
  loading: 'جارٍ التحميل',
  nextMonth: 'الشهر التالي',
  noResults: 'لا توجد نتائج',
  nextPage: 'الصفحة التالية',
  opensInNewTab: 'يفتح في علامة تبويب جديدة',
  presets: 'إعدادات مسبقة',
  pagination: 'ترقيم الصفحات',
  previousMonth: 'الشهر السابق',
  previousPage: 'الصفحة السابقة',
  remove: 'إزالة',
  retry: 'إعادة المحاولة',
  rowsPerPage: 'عدد الصفوف في الصفحة',
  selectAllRows: 'تحديد كل الصفوف',
  selectRow: (name) => `تحديد ${name}`,
  selectedCount: (count) => `العناصر المحددة: ${count}`,
  sortedAscending: (column) => `مرتب حسب ${column}، تصاعديًا`,
  sortedDescending: (column) => `مرتب حسب ${column}، تنازليًا`,
  sortCleared: 'غير مرتب',
  filterColumn: (column) => `تصفية ${column}`,
  filterFrom: 'من',
  filterTo: 'إلى',
  filterAll: 'الكل',
  rowCount: (count) => `عدد الصفوف: ${count}`,
  columnResized: (column, width) => `${column}، ${width} بكسل`,
  columnOptions: (column) => `خيارات العمود ${column}`,
  moveColumnLeft: 'نقل إلى اليسار',
  moveColumnRight: 'نقل إلى اليمين',
  pinColumnLeft: 'تثبيت على اليسار',
  pinColumnRight: 'تثبيت على اليمين',
  unpinColumn: 'إلغاء التثبيت',
  widenColumn: 'أعرض',
  narrowColumn: 'أضيق',
  columnMoved: (column, position) => `${column}، العمود ${position}`,
  selectAtLeastOne: 'حدد خيارًا واحدًا على الأقل.',
  selectOne: 'حدد خيارًا.',
  uploaded: 'تم الرفع',
  uploadFailed: 'فشل الرفع',
};

export default ar;
