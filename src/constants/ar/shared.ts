/** Words used in many places: menus, pickers, dialogs, the Mac app's own settings. */
export const SHARED = {
  // pickers and lists
  Week: 'أسبوع', Month: 'شهر', Year: 'سنة',
  'Type to find…': 'اكتب اللي بتدوّر عليه…', 'Find in the list': 'دوّر في القايمة', 'Nothing matches.': 'ملقيناش حاجة.',
  All: 'الكل', '{n} chosen': '{n} متختارين', Clear: 'فضّي', None: 'ولا حاجة',
  Search: 'دوّر', 'Clear search': 'فضّي البحث',
  'Previous month': 'الشهر اللي فات', 'Next month': 'الشهر الجاي', Yesterday: 'امبارح', Today: 'النهاردة', Tomorrow: 'بكرة', 'Your growth': 'مشوارك', 'Aim for tomorrow': 'هدف بكرة', 'No date': 'من غير تاريخ',
  Sa: 'س', Su: 'ح', Mo: 'ن', Tu: 'ث', We: 'ر', Th: 'خ', Fr: 'ج',
  Hour: 'الساعة', Minute: 'الدقيقة', 'AM or PM': 'الصبح ولا بالليل',
  // dialogs and buttons
  Close: 'اقفل', Cancel: 'ألغي', Confirm: 'أكّد', Delete: 'امسح', Release: 'سيب', Breadcrumb: 'مكانك',
  'View {n}': 'شوف رقم {n}', '{value} of {of}': '{value} من {of}',
  // theme
  Light: 'فاتح', Dark: 'غامق', System: 'زي الجهاز', 'Theme: {name} — switch to {next}': 'الشكل: {name} — اقلب على {next}',
  // task menu
  'Open|verb': 'افتح', Reopen: 'افتحها تاني', 'Mark done': 'خلّصتها', High: 'عالية', Medium: 'متوسطة', Low: 'قليلة',
  'Next week': 'الأسبوع الجاي', Status: 'الحالة', Priority: 'الأولوية', Date: 'التاريخ', Duplicate: 'اعمل نسخة', 'Copy title': 'انسخ العنوان',
  '{title} (copy)': '{title} (نسخة)',
  // the Mac app
  On: 'شغال', Off: 'مقفول', Window: 'الشباك', 'Menu bar': 'الشريط اللي فوق', 'Clock only': 'الساعة بس', Settings: 'الإعدادات',
  'Open at login': 'يفتح مع تشغيل الجهاز', 'At login, show': 'لما يفتح، وريني', 'Menu bar during focus': 'الشريط وقت التركيز',
  'Something glitched. Reloading…': 'حصلت حاجة غلط. بنحمّل تاني…', 'Reload now': 'حمّل دلوقتي', 'Hold ⌘Q to quit': 'فضّل دايس على ⌘Q عشان تقفل',
  // undo
  Undid: 'اترجعت', Redid: 'اتعملت تاني', "Couldn't undo": 'مقدرناش نرجّعها', "Couldn't redo": 'مقدرناش نعيدها', 'Brought back': 'رجعت',
  Undo: 'رجّع', 'Nothing to undo yet': 'لسه مفيش حاجة ترجّعها', Redo: 'اعملها تاني', 'Nothing to redo': 'مفيش حاجة تتعاد',
} as const;
