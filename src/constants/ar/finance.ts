/** Money: banks, buckets, moves, Payit, debts, gold and bank messages. */
export const MONEY = {
  // names that are stored in English and worded on screen
  "Tawarru'": 'الطوارئ', Future: 'المستقبل', Basmala: 'بسملة', Sadaqa: 'صدقة', CIB: 'CIB', 'Ahly Main': 'الأهلي الأساسي', 'Ahly Meeza': 'ميزة الأهلي', 'Banque Misr': 'بنك مصر',
  Payit: 'الاشتراكات', Thndr: 'ثاندر', Urgent: 'طوارئ',
  // undo
  'Money move': 'اتحرّكت فلوس', Split: 'قسّم', 'Split|undo': 'اتقسم الدخل', 'Debt change': 'اتعدّل دين', 'Payit change': 'اتعدّل اشتراك', 'Gold change': 'اتعدّل الدهب', 'Thndr change': 'اتعدّل ثاندر',
  'Dismissed a message': 'اتشالت رسالة', 'Removed a log': 'اتمسح سطر', Finances: 'الفلوس',
  // tabs
  Overview: 'نظرة عامة', SMS: 'الرسايل', Debts: 'الديون', Logs: 'السجل', PRIVATE: 'مخفي', VISIBLE: 'ظاهر',
  'Current: {n}': 'دلوقتي: {n}', profit: 'مكسب', loss: 'خسارة',
  // debts
  'Edit Debt': 'عدّل الدين', 'Log Debt': 'سجّل دين', 'Save Changes': 'احفظ التعديل', Type: 'النوع', 'Owed to Me': 'ليا', 'I Owe Them': 'عليا', Name: 'الاسم',
  'e.g. Aly, Hamed': 'مثلا: علي، حامد', 'Amount — EGP': 'المبلغ بالجنيه', 'Notes|field': 'ملاحظات', 'e.g. Dinner cash back': 'مثلا: فلوس العشا', Add: 'ضيف',
  'Owed to me': 'فلوسي برا', 'Nobody owes you.': 'محدش عليه ليك حاجة.', 'You owe nobody.': 'مفيش عليك حاجة لحد.',
  // fee
  Fee: 'الرسوم', 'No fee': 'من غير رسوم', 'Cash or card': 'كاش أو كارت',
  // gold
  'Edit Gold': 'عدّل الدهب', 'Add Gold Asset': 'ضيف دهب', 'Add Asset': 'ضيف', 'Weight in grams': 'الوزن بالجرام', Carat: 'العيار',
  'Purchase price / gram — EGP': 'سعر الشرا للجرام بالجنيه', 'Auto-saves spot price ({price} / g)': 'بيحفظ سعر النهاردة لوحده ({price} للجرام)',
  'Notes / label': 'ملاحظة أو اسم', Optional: 'لو حبيت', 'Portfolio value': 'قيمة الدهب', 'g total weight': 'جرام في المجموع', 'Prices offline': 'الأسعار مش متاحة',
  'Spot / gram': 'الجرام النهاردة', Updated: 'آخر تحديث', '— not fetched yet': '— لسه متجابش', Assets: 'القطع', 'No gold assets added yet.': 'لسه مضفتش دهب.', Paid: 'اتشرى بـ',
  // logs
  'This month': 'الشهر ده', 'This year': 'السنة دي', 'Transaction Logs': 'سجل الحركات', 'InstaPay fees:': 'رسوم إنستاباي:', Showing: 'بنعرض',
  'No transactions': 'مفيش حركات', Assign: 'توزيع', Deposit: 'إيداع', Withdraw: 'سحب', 'No bucket': 'من غير محفظة', '· fee {fee}': '· رسوم {fee}',
  // moves
  'Pick a bank': 'اختار البنك',
  Match: 'طابق', 'Add Deposit': 'ضيف إيداع', 'Match Balances': 'طابق الأرصدة', 'Match both': 'طابق الاتنين', 'Set {bucket} to {amount}': 'خلّي {bucket} = {amount}', 'Book {amount}': 'سجّل {amount}',
  'Enter the bucket balance': 'اكتب رصيد المحفظة', 'Already matches': 'مطابق خلاص', 'Confirm Deposit': 'أكّد الإيداع', 'Confirm Withdrawal': 'أكّد السحب',
  'Balance the bank shows': 'الرصيد اللي البنك بيقوله', Amount: 'المبلغ', 'Bank account': 'الحساب', "The bank's difference is booked untagged — sort it out later with Assign.": 'فرق البنك هيتسجل من غير محفظة — وزّعه بعدين من «توزيع».',
  'Bank balance': 'رصيد البنك', 'Bucket balance': 'رصيد المحفظة', 'Bucket, if you like': 'المحفظة، لو حابب',
  Bucket: 'المحفظة', 'Give it a name': 'اكتب لها اسم', Icon: 'الرسمة', 'Remove this bucket': 'امسح المحفظة دي', 'Its {amount} stay in the bank, in no bucket.': 'الـ{amount} اللي فيها مش هيضيعوا: هيفضلوا في البنك من غير محفظة.', 'Remove it': 'امسحها', 'It holds nothing.': 'مفيهاش فلوس.', 'Keep it': 'سيبها', 'Edit bucket': 'عدّل المحفظة', 'New bucket': 'محفظة جديدة', 'Add bucket': 'ضيف محفظة', 'e.g. Travel': 'مثلا: السفر', 'Picked from the name. Choose another if you like.': 'اتختارت من الاسم، وتقدر تختار غيرها.', 'Future stays: the gold and Thndr count into it.': 'المستقبل مبيتمسحش: الدهب وثاندر بيتحسبوا فيه.', 'Bucket change': 'اتعدّلت محفظة', 'Removed a bucket': 'اتمسحت محفظة', 'There is a bucket with this name': 'فيه محفظة بالاسم ده', 'Balance the bucket should hold': 'المفروض المحفظة فيها كام', 'Cash only: gold and Thndr are counted on top.': 'الكاش بس: الدهب وثاندر بيتحسبوا فوقه.',
  'Sets the bucket. No bank moves.': 'بيظبط المحفظة بس. البنك مبيتحركش.', "Taking from Tawarru' is logged as a debt you owe yourself.": 'اللي تاخده من الطوارئ بيتسجل دين عليك لنفسك.',
  'Enter an amount': 'اكتب مبلغ', 'More than the bank holds': 'أكتر من اللي في البنك', "The bank can't cover the fee": 'البنك مش هيكفي الرسوم',
  'More than the bucket holds': 'أكتر من اللي في المحفظة', "The bucket can't cover the fee": 'المحفظة مش هتكفي الرسوم',
  // overview
  'Total in banks': 'اللي في البنوك', 'Money in / out': 'فلوس داخلة / خارجة', 'Split income': 'قسّم الدخل', Banks: 'البنوك', 'Move money in {bank}': 'حرّك فلوس في {bank}',
  Buckets: 'المحافظ', Cash: 'كاش', Gold: 'دهب', 'Change Thndr': 'عدّل ثاندر', 'Free — in the banks, in no bucket': 'فاضي — في البنك ومش في محفظة',
  'The buckets hold more than the banks do': 'المحافظ فيها أكتر من البنوك', 'Sort out': 'ظبّطها', 'Up next': 'اللي جاي', 'No Payit yet.': 'لسه مفيش اشتراكات.', 'I owe': 'عليا', more: 'كمان',
  'Always visible here': 'ظاهرة دايما هنا', 'Privacy on': 'الأرقام مخفية', 'Privacy off': 'الأرقام ظاهرة',
  // bank messages
  'Already booked on {date}': 'متسجلة قبل كده يوم {date}', 'The bank says {amount} is left': 'البنك بيقول فاضل {amount}', Before: 'قبل', After: 'بعد', 'InstaPay fee': 'رسوم إنستاباي',
  "Haus can't read this one": 'مقدرناش نقرا الرسالة دي', Edit: 'عدّل',
  'Waiting for you · {n}': 'مستنياك · {n}', 'Bank messages': 'رسايل البنك', 'Nothing waiting.': 'مفيش حاجة مستنية.',
  'InstaPay received': 'تحويل إنستاباي جالك', Salary: 'المرتب', 'InstaPay sent': 'تحويل إنستاباي بعته', 'Card payment': 'دفع بالكارت',
  // split
  'Split Income': 'قسّم الدخل', 'Take From Buckets': 'خد من المحافظ', 'Assign Money': 'وزّع الفلوس',
  'The buckets hold {amount} more than the banks — pick the buckets that money came out of.': 'المحافظ فيها {amount} زيادة عن البنوك — اختار الفلوس دي طلعت من أنهي محفظة.',
  'You have {amount} free (in banks, in no bucket). Move some of it into buckets.': 'عندك {amount} فاضيين (في البنك ومش في محفظة). وزّع منهم على المحافظ.',
  'Over by': 'زيادة', 'Still to sort': 'لسه محتاج يتوزع', 'Stays free': 'هيفضل فاضي', 'Take out': 'خد', 'Amount received': 'المبلغ اللي جالك', 'Landed in': 'نزل في', 'Take from': 'خد من', 'Split across': 'وزّع على',
  'Also clear the Urgent debt (': 'وسدّد دين الطوارئ كمان (', of: 'من',
  'Enter the amount': 'اكتب المبلغ', 'Split is more than the income': 'التقسيم أكبر من الدخل', 'Enter amounts': 'اكتب المبالغ', 'More than your free money': 'أكتر من الفاضي معاك',
  'More than the shortfall': 'أكتر من العجز', 'More than the banks hold': 'أكتر من اللي في البنوك',
  // payit
  'Due today': 'ميعادها النهاردة', Monthly: 'شهري', Yearly: 'سنوي', 'Edit Payit': 'عدّل الاشتراك', 'Add Payit': 'ضيف اشتراك', 'e.g. Netflix, Spotify': 'مثلا: Netflix، Spotify',
  'Cost — EGP': 'السعر بالجنيه', 'Renewal day': 'يوم التجديد', 'Reminder time': 'ميعاد التذكير', 'Billing cycle': 'دورة الدفع', 'Renews in': 'بيتجدد في',
  'The month it bills — every cycle is counted from it.': 'الشهر اللي بيتخصم فيه — كل دورة بتتعد منه.', 'Payment account': 'حساب الدفع',
  '{n} due today': '{n} ميعادهم النهاردة', '{n} monthly of {all}': '{n} شهري من {all}', '{n} yearly of {all}': '{n} سنوي من {all}', 'Hamed\'s Share': 'نصيب حامد', 'Monthly salary': 'المرتب في الشهر', 'Salary becomes {amount}': 'المرتب يبقى {amount}', 'Change the salary': 'غيّر المرتب', 'Hamed\'s Share is what is left of it after Payit.': 'نصيب حامد هو اللي بيفضل منه بعد الاشتراكات.', '− Payit / mo': '− الاشتراكات في الشهر',
  'No Payit added yet.': 'لسه مضفتش اشتراكات.', 'Nothing renews today.': 'مفيش حاجة بتتجدد النهاردة.', 'No monthly Payit.': 'مفيش اشتراكات شهرية.', 'No yearly Payit.': 'مفيش اشتراكات سنوية.',
  'Day {n}': 'يوم {n}', '/mo': '/شهر', "Today's due": 'ميعادها النهاردة',
  'Enter a balance': 'اكتب رصيد', 'Withdraw {amount}': 'اسحب {amount}',
  // log modes
  reconcile: 'مطابقة', manual: 'يدوي', split: 'تقسيم', deposit: 'إيداع', withdraw: 'سحب', match: 'مطابقة',
  // thndr and forms
  'Thndr becomes {amount}': 'ثاندر هيبقى {amount}', 'Check the amount': 'راجع المبلغ', 'Now {amount} — part of the Future fund.': 'دلوقتي {amount} — جزء من محفظة المستقبل.', '(optional)': '(لو حبيت)',
} as const;
