/** The money's lock (SPEC 3.7). */
export const MONEY_LOCK = {
  'Money is locked': 'الفلوس مقفولة',
  'Your fingerprint opens it, and Haus’s server checks it.': 'بتتفتح ببصمتك، وسيرفر هاوس هو اللي بيتأكد منها.',
  'Open with fingerprint': 'افتح بالبصمة',
  'This device has no key to your money yet.': 'الجهاز ده لسه ملوش مفتاح للفلوس.',
  'Register this device': 'سجّل الجهاز ده',
  'Now open Haus on {device} and say yes there (Settings → Security). This one can’t say yes to itself.': 'دلوقتي افتح هاوس على {device} ووافق من هناك (الإعدادات ← الأمان). الجهاز ده ماينفعش يوافق لنفسه.',
  'Waiting for a yes from {device}': 'مستني موافقة من {device}',
  'That didn’t work. Try again.': 'مانفعتش. جرّب تاني.',
  'Update the Haus app to open your money here.': 'حدّث تطبيق هاوس عشان تفتح الفلوس من هنا.',
  'open your money': 'يفتح فلوسك',
  'change your money lock': 'يغيّر قفل الفلوس',
  'Face ID opens it, and Haus’s server checks it.': 'بتتفتح بـ Face ID، وسيرفر هاوس هو اللي بيتأكد منها.',
  'Open with Face ID': 'افتح بـ Face ID',
  'Lock money behind Face ID': 'اقفل الفلوس بـ Face ID',
  'Money lock': 'قفل الفلوس',
  'Lock money behind your fingerprint': 'اقفل الفلوس ببصمتك',
  'Haus’s server asks for it before it gives the money to any device.': 'سيرفر هاوس بيطلبها قبل ما يدّي الفلوس لأي جهاز.',
  'Turn the money lock on?': 'تشغّل قفل الفلوس؟',
  'Money will open only on devices you register. This one is registered now; add each other one from its Money page. Lose them all, and the lock can only be undone from the Firebase console.': 'بعدها الفلوس مش هتفتح غير على أجهزة إنت مسجّلها. الجهاز ده هيتسجل دلوقتي، وكل جهاز تاني بتضيفه من صفحة الفلوس عليه. ولو ضاعوا كلهم، القفل مابيتشالش غير من لوحة Firebase.',
  'Turn it on': 'شغّله',
  'added {date}': 'اتضاف {date}',
  'Asks to open the money': 'عايز يفتح الفلوس',
  'A new device wants to open your money': 'جهاز جديد عايز يفتح فلوسك',
  'Say yes only if it is yours and you have just registered it.': 'اسمح بس لو ده جهازك ولسه مسجّله حالاً.',
} as const;

/** Where the prayer times are for (SPEC 2.1). */
export const PRAYER_PLACE = {
  'Prayer times': 'مواقيت الصلاة',
  'Where they are for': 'لأنهي مكان',
  'Where I am now': 'مكاني دلوقتي',
  'The day’s rhythm follows them: the water, the night, the focus.': 'إيقاع اليوم ماشي عليها: المية والليل والتركيز.',
  'The device didn’t say where it is. Pick a city.': 'الجهاز ماقالش هو فين. اختار مدينة.',
} as const;

/** The trash (SPEC 15.12). */
export const TRASH = {
  'Trash': 'السلة', 'What was deleted, to bring back.': 'اللي اتمسح، عشان ترجّعه.', 'The trash is empty': 'السلة فاضية',
  'What you delete stays here for {days} days.': 'اللي تمسحه بيفضل هنا {days} يوم.', 'Bring back': 'رجّعه',
  'Guest': 'ضيف', 'Request': 'طلب', 'Failure report': 'تقرير عطل', 'A page’s old text': 'كلام صفحة قبل ما يتغير',
  'Eaten': 'أكل', 'Saved food': 'أكل محفوظ', 'Measurement': 'قياس',
} as const;
