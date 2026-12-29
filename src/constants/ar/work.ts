/** Tasks, projects, notes and the guests' log. */
export const WORK = {
  // statuses and priorities (kept in English in the data)
  'To do': 'لسه', Doing: 'شغال عليه', Dropped: 'اتلغى',
  'In progress': 'شغالين فيه', 'Being worked on now': 'الشغل عليه دلوقتي', Planning: 'تخطيط', 'Not started yet — still being planned': 'لسه مبدأش، بنخطط له',
  Maintenance: 'متابعة', 'Delivered, and still looked after: fixes and updates': 'اتسلّم ولسه بنتابعه: إصلاحات وتحديثات', 'On hold': 'متأجل', 'Stopped for now, waiting on something': 'واقف دلوقتي ومستني حاجة',
  'Finished and closed': 'خلص واتقفل', 'No client': 'من غير عميل',
  // filters and views
  Mine: 'بتوعي', Everyone: 'الكل', Board: 'بورد', Table: 'جدول', Calendar: 'كالندر', Timeline: 'خط زمني', Overdue: 'فات ميعادها',
  'Pick a date': 'اختار يوم', Open: 'مفتوح', Whose: 'بتاعة مين', Day: 'اليوم', Project: 'المشروع', 'No project': 'من غير مشروع', Person: 'الشخص', Show: 'اعرض', Recent: 'الأحدث', 'By project': 'بالمشروع',
  // pages
  'All tasks': 'كل التاسكات', Projects: 'المشاريع', Notes: 'النوتس', 'New task': 'تاسك جديد', 'Search tasks': 'دوّر في التاسكات',
  'No projects with that status.': 'مفيش مشاريع بالحالة دي.', open: 'مفتوح', 'Nothing yet — a guest\'s actions will show up here.': 'لسه مفيش حاجة، اللي الضيوف يعملوه هيظهر هنا.',
  // notes
  'Not found': 'مش موجود', 'There is no such note — it may have been deleted.': 'النوت دي مش موجودة، ممكن تكون اتمسحت.', Note: 'نوت', 'Saving…': 'بنحفظ…', Saved: 'اتحفظ', Title: 'العنوان',
  'Waiting for {author} to let you edit this note.': 'مستنيين {author} يسمحلك تعدّل النوت دي.', 'You can read this note. {author} wrote it, so changing it needs their permission.': 'تقدر تقرا النوت دي. {author} اللي كاتبها، فالتعديل محتاج إذن.',
  'Ask to edit': 'اطلب إذن التعديل', 'Sure? Delete': 'متأكد؟ امسح', 'Delete note': 'امسح النوت', Empty: 'فاضية', 'by {name}': 'كتبها {name}', 'view only': 'للقراءة بس', 'New note': 'نوت جديدة', 'Search notes': 'دوّر في النوتس',
  'No notes yet.': 'لسه مفيش نوتس.', 'Nothing found.': 'ملقيناش حاجة.', 'Requests to edit': 'طلبات تعديل', 'wants to edit': 'عايز يعدّل', Allow: 'اسمح', Decline: 'ارفض',
  Text: 'كلام', 'Plain paragraph': 'فقرة عادية', 'Big title': 'عنوان كبير', Section: 'عنوان قسم', 'Small section': 'عنوان صغير', 'Bulleted list': 'ليستة بنقط', 'A list with dots': 'ليستة بنقط جنبها',
  'Numbered list': 'ليستة بأرقام', 'A list with numbers': 'ليستة مترقمة', 'To-do list': 'ليستة تشييك', 'Things to tick': 'حاجات تعلّم عليها', Quote: 'اقتباس', 'Set a passage apart': 'ميّز حتة من الكلام', Code: 'كود', 'Monospace block': 'بلوك كود',
  'Toggle list': 'ليستة بتتقفل', 'A line that opens and closes': 'سطر بيتفتح ويتقفل', 'Toggle heading {n}': 'عنوان بيتقفل {n}', 'A title that opens and closes': 'عنوان بيتفتح ويتقفل',
  'Open or close': 'افتح أو اقفل', Callout: 'مربع مهم', 'A box with an icon': 'مربع بأيقونة للكلام المهم', Highlight: 'هايلايت', 'Text color': 'لون الكلام', 'No color': 'من غير لون',
  Purple: 'بنفسجي', Gray: 'رمادي', Brown: 'بني', Orange: 'برتقالي', Green: 'أخضر', Blue: 'أزرق', Pink: 'وردي', Red: 'أحمر',
  Share: 'مشاركة', 'Can read': 'يقرا', 'Can comment': 'يعلّق', 'Can edit': 'يعدّل', 'Read only': 'قراية بس', 'Google email': 'إيميل جوجل', Invite: 'اعزم',
  'They sign in with that Google e-mail and see this page and what is inside it, nothing else. Send them the link.': 'هيدخل بإيميل جوجل ده ويشوف الصفحة دي واللي جواها بس، ومش هيشوف أي حاجة تانية. ابعتله اللينك.',
  Comment: 'علّق', 'Add a comment': 'ضيف تعليق', 'Open the comment': 'افتح التعليق', 'Comments on words that have changed': 'تعليقات على كلام اتغيّر', 'What they may do': 'يقدر يعمل إيه', 'Link copied': 'اللينك اتنسخ', 'Copy the page link': 'انسخ لينك الصفحة', "Couldn't post the comment.": 'التعليق ما اتبعتش.',
  Divider: 'فاصل', 'A line across the page': 'خط بعرض الصفحة', 'Rows and columns': 'صفوف وعواميد', People: 'الأشخاص', Nature: 'الطبيعة', Food: 'الأكل', Activity: 'الرياضة واللعب', Travel: 'السفر والأماكن', Objects: 'الحاجات', Work: 'الشغل', Symbols: 'الرموز', Brands: 'البراندات',
  'Search icons': 'دوّر على أيقونة', 'Full width': 'بعرض الشاشة', 'Delete {title}': 'امسح {title}',
  Pages: 'الصفحات', Page: 'صفحة', 'New page': 'صفحة جديدة', Language: 'اللغة', Link: 'لينك', 'Paste or type a link': 'الصق أو اكتب اللينك', 'That isn’t a link.': 'ده مش لينك.', 'Remove link': 'شيل اللينك', Apply: 'تمام', 'Turn into': 'حوّل لـ', 'Drag to move, press for options': 'اسحب للتحريك، دوس للخيارات', 'Delete {n} blocks': 'امسح {n} بلوكات', '{n} blocks': '{n} بلوكات', '1 block': 'بلوك', 'No pages yet.': 'لسه مفيش صفحات.', 'Search pages': 'دوّر في الصفحات', 'There is no such page — it may have been deleted.': 'الصفحة دي مش موجودة، ممكن تكون اتمسحت.', 'Delete page': 'امسح الصفحة', 'Sure? Delete it and the pages inside': 'متأكد؟ امسحها هي واللي جوّاها', 'Pages inside': 'صفحات جوّاها', 'A page inside this one': 'صفحة جوه الصفحة دي', 'More': 'المزيد', 'Page icon': 'أيقونة الصفحة', 'Add icon': 'أضف أيقونة', Remove: 'شيل', '{n} inside': '{n} جوّاها', 'All projects': 'كل المشاريع', 'Open {title}': 'افتح {title}', 'Edited {when}': 'اتعدّلت {when}', 'Write, or type / for blocks…': 'اكتب، أو دوس / للبلوكات…', Bold: 'تقيل', Italic: 'مايل', Strikethrough: 'مشطوب',
  // projects
  'There is no such project — it may have been deleted.': 'المشروع ده مش موجود، ممكن يكون اتمسح.', Client: 'العميل', Lead: 'المسؤول', 'tasks done ·': 'تاسكات خلصت ·',
  'No notes on this project yet.': 'لسه مفيش نوتس على المشروع ده.', 'New project': 'مشروع جديد', 'No projects here.': 'مفيش مشاريع هنا.', 'Drop a project here': 'اسحب مشروع هنا', Progress: 'التقدم',
  'Give the project a name': 'سمّي المشروع', 'The end is before the start': 'النهاية قبل البداية', 'Picked up where you left off.': 'كمّلنا من مكان ما وقفت.', 'Start over': 'ابدأ من الأول',
  '+ New client…': '+ عميل جديد…', "The new client's name": 'اسم العميل الجديد', 'No lead': 'من غير مسؤول', End: 'النهاية', 'Guests on this project': 'الضيوف في المشروع ده',
  'Invite someone from the Guests list on Home first.': 'اعزم حد من ليستة الضيوف في الرئيسية الأول.', Nobody: 'محدش', 'Only their own tasks': 'التاسكات بتاعتهم بس', "Everyone's tasks": 'تاسكات الكل', Save: 'احفظ', 'Add project': 'ضيف مشروع', 'A quick note': 'نوتة على السريع', 'asks to see': 'طالب يشوف', 'Requests to see a page': 'طلبات مشاهدة صفحة', 'Ask for access': 'اطلب الوصول', 'Asked. The page opens here by itself once Hamed says yes.': 'الطلب وصل. أول ما حامد يوافق الصفحة هتفتح هنا لوحدها.', 'isn’t on this page’s list.': 'مش في قايمة الصفحة دي.', 'Its sprints and notes are deleted with it.': 'سبرنتاته ونوتسه هيتمسحوا معاه.',
  'Change status': 'غيّر الحالة',
  // tasks
  'Heading {n}': 'عنوان {n}', 'Block — {day}': 'البلوك — {day}',
  "Block — today's": 'البلوك — النهاردة', 'The calendar has no blocks that day yet.': 'الكالندر لسه مفيهوش بلوكات اليوم ده.', 'Blocks appear here once the bot has read your calendar.': 'البلوكات بتظهر هنا لما البوت يقرا الكالندر.', Block: 'البلوك', 'No block': 'من غير بلوك',
  '{n} tasks': '{n} تاسكات', 'Calendar last read': 'آخر قراية للكالندر', '. The calendar isn’t being read right now.': '. الكالندر مش بيتقري دلوقتي.', 'Mark as not done': 'رجّعها مفتوحة',
  'On the timer': 'على التايمر', 'Start focus': 'ابدأ تركيز', 'Use for the next session': 'خليها للجلسة الجاية', 'Move the timer here': 'انقل التايمر هنا',
  'Give the task a title': 'اكتب عنوان للتاسك', 'Task #{n}': 'تاسك #{n}', 'What needs doing?': 'إيه المطلوب؟', For: 'لمين', Description: 'التفاصيل', 'Details, links, notes…': 'تفاصيل، لينكات، ملاحظات…',
  Comments: 'التعليقات', 'No comments yet.': 'لسه مفيش تعليقات.', 'Add a comment…': 'اكتب تعليق…', Post: 'ابعت', 'Add task': 'ضيف تاسك', 'Nothing here.': 'مفيش حاجة هنا.', Task: 'التاسك',
  Deleted: 'اتمسح', 'New update': 'تحديث جديد', 'Haus has a new version': 'فيه نسخة جديدة من Haus', 'Haus for Mac {version}': 'تطبيق هاوس {version}', 'Updating Haus…': 'بنحدّث هاوس…', 'The update didn’t install. Try again.': 'التحديث متسطبش. جرّب تاني.', 'Refresh the page to get it': 'اعمل refresh للصفحة عشان تاخده', Update: 'حدّث', Loading: 'بنحمّل',
  // sprints
  Sprints: 'السبرنتات', Sprint: 'سبرنت', 'Sprint {n}': 'سبرنت {n}', 'New sprint': 'سبرنت جديد', 'Start sprint': 'ابدأ السبرنت', 'Close sprint': 'اقفل السبرنت',
  Goal: 'الهدف', 'What is this sprint for?': 'السبرنت ده عشان إيه؟', 'Name (optional)': 'الاسم (لو حابب)', Planned: 'متخطط', Running: 'شغال', 'Running now': 'الشغالين دلوقتي', 'No sprint': 'من غير سبرنت',
  'Add from the backlog ({n})': 'ضيف من الباك لوج ({n})', 'Add tasks': 'ضيف تاسكات', 'No tasks in this sprint yet.': 'السبرنت ده لسه مفيهوش تاسكات.', 'No sprints yet.': 'لسه مفيش سبرنتات.',
  'Unfinished tasks': 'اللي مخلصش', 'To the next sprint': 'للسبرنت الجاي', 'Back to the backlog': 'رجّعها للباك لوج', 'What did you learn?': 'اتعلمت إيه؟', 'Learned': 'اتعلمت',
  'Everything in it is finished.': 'كل اللي فيه خلص.', 'Last day': 'آخر يوم', 'Focus time': 'وقت التركيز', 'Finished sprints': 'سبرنتات خلصت', 'Sure? Delete sprint': 'متأكد؟ امسح السبرنت',
  'Delete sprint': 'امسح السبرنت', 'Delete this sprint? Its tasks stay, without a sprint.': 'تمسح السبرنت ده؟ التاسكات اللي فيه هتفضل موجودة من غير سبرنت.', 'Another sprint of this project is running': 'فيه سبرنت تاني شغال في المشروع ده',
  // undo captions
  'Deleted “{title}”': 'اتمسح «{title}»', 'Added “{title}”': 'اتضاف «{title}»', 'Moved “{title}” to {status}': '«{title}» بقى {status}', 'Edited “{title}”': 'اتعدّل «{title}»',
  // the block's little clock
  '0 min': '0 دقيقة', '{name} is no longer in the calendar': '{name} مبقاش في الكالندر',
  'Running now · {name}, {hours} · {left} left': 'شغال دلوقتي · {name}، {hours} · فاضل {left}', 'Its time has passed · {name}, {hours}': 'ميعاده فات · {name}، {hours}',
  'Done · {name}, {hours}': 'خلص · {name}، {hours}', 'Not yet · {name}, {hours}': 'لسه · {name}، {hours}',
  // who is here
  '· Water': '· المية', 'On {page}': 'في {page}', 'Seen {when}': 'آخر ظهور {when}', 'Not seen yet': 'لسه مظهرش', Now: 'دلوقتي',
} as const;
