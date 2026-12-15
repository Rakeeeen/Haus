/** Words used in many places: menus, pickers, dialogs, the Mac app's own settings. */
export const SHARED = {
  // pickers and lists
  Week: 'أسبوع', Month: 'شهر', Year: 'سنة',
  'Type to find…': 'اكتب وانت بتدوّر…', 'Find in the list': 'دوّر في القايمة', 'Nothing matches.': 'مفيش حاجة كده.',
  All: 'الكل', '{n} chosen': '{n} متختارين', Clear: 'امسح', None: 'من غير',
  Search: 'دوّر', 'Clear search': 'امسح البحث',
  'Previous month': 'الشهر اللي فات', 'Next month': 'الشهر الجاي', Today: 'النهاردة', Tomorrow: 'بكرة', 'No date': 'من غير تاريخ',
  Sa: 'سب', Su: 'حد', Mo: 'إتن', Tu: 'تلا', We: 'أرب', Th: 'خمي', Fr: 'جمع',
  Hour: 'الساعة', Minute: 'الدقيقة', 'AM or PM': 'صبح ولا بليل',
  // dialogs and buttons
  Close: 'اقفل', Cancel: 'إلغاء', Confirm: 'تأكيد', Delete: 'امسح', Release: 'سيب', Breadcrumb: 'مكانك',
  'View {n}': 'وش {n}', '{value} of {of}': '{value} من {of}',
  // theme
  Light: 'فاتح', Dark: 'غامق', System: 'زي الجهاز', 'Theme: {name} — switch to {next}': 'الشكل: {name} — اقلب على {next}',
  // task menu
  'Open|verb': 'افتح', Reopen: 'افتحها تاني', 'Mark done': 'خلّصتها', High: 'عالية', Medium: 'متوسطة', Low: 'واطية',
  'Next week': 'الأسبوع الجاي', Status: 'الحالة', Priority: 'الأولوية', Date: 'التاريخ', Duplicate: 'اعمل نسخة', 'Copy title': 'انسخ العنوان',
  '{title} (copy)': '{title} (نسخة)',
  // the Mac app
  On: 'شغال', Off: 'مقفول', Window: 'الشباك', 'Menu bar': 'الشريط اللي فوق', 'Clock only': 'الساعة بس', Settings: 'الإعدادات',
  'Open at login': 'افتح مع تشغيل الجهاز', 'At login, show': 'لما يفتح، وريني', 'Menu bar during focus': 'الشريط وقت التركيز',
  'Something glitched. Reloading…': 'حصلت حاجة غلط. بنحمّل تاني…', 'Reload now': 'حمّل دلوقتي', 'Hold ⌘Q to quit': 'دوس على ⌘Q شوية عشان تقفل',
  // undo
  Undid: 'اترجعت', Redid: 'اتعملت تاني', "Couldn't undo": 'معرفتش أرجعها', "Couldn't redo": 'معرفتش أعيدها', 'Brought back': 'رجعت',
  Undo: 'تراجع', 'Nothing to undo yet': 'مفيش حاجة ترجع فيها', Redo: 'إعادة', 'Nothing to redo': 'مفيش حاجة تتعاد',
} as const;
