/**
 * The log's sentences are stored in English (by each guest's device, and the bot reads them), so in Arabic they are reworded
 * here as they are shown. A sentence that matches nothing is shown as it was written. Mirrors `domain/activity` and the step
 * sentences in `domain/presence`.
 */
import { PAGE_AR } from '@/domain/presence';
import { byLang } from '@/lib/i18n';

const STATUS_AR: Record<string, string> = { 'To do': 'لسه', Doing: 'شغال عليه', 'On hold': 'متأجل', Done: 'خلصت', Dropped: 'اتلغى' };
const status = (word: string) => STATUS_AR[word] ?? word;
const pageAr = (page: string) => PAGE_AR[page] ?? page;
const water = (glasses: string, of: string, percent: string) => `دلوقتي ${glasses} من ${of} (\u061C${percent}%)`;

const REWORDINGS: ReadonlyArray<[RegExp, (...parts: string[]) => string]> = [
  [/^Entered the code and came in$/, () => 'كتب الكود ودخل'],
  [/^Opened Haus$/, () => 'فتح هاوس'],
  [/^Added the task (.+)$/, (title) => `ضاف تاسك ${title}`],
  [/^Deleted the task (.+)$/, (title) => `مسح تاسك ${title}`],
  [/^Commented on (.+)$/, (title) => `علّق على ${title}`],
  [/^Moved (.+) from (.+) to (.+)$/, (title, from, to) => `نقل ${title} من «${status(from)}» لـ«${status(to)}»`],
  [/^Opened (.+)$/, (page) => `فتح ${pageAr(page)}`],
  [/^Pressed (“.*”) on (.+)$/, (label, page) => `داس ${label} في ${pageAr(page)}`],
  [/^Drank water — now (\d+) of (\d+) \((\d+)%\)$/, (n, of, percent) => `شرب مية، ${water(n, of, percent)}`],
  [/^Took a glass off — now (\d+) of (\d+) \((\d+)%\)$/, (n, of, percent) => `شال كوباية، ${water(n, of, percent)}`],
  [/^Water went back to zero$/, () => 'المية رجعت صفر'],
  [/^Started the break$/, () => 'بدأ الراحة'],
  [/^Started the focus timer$/, () => 'بدأ تايمر التركيز'],
  [/^Stopped the break$/, () => 'وقّف الراحة'],
  [/^Stopped the focus timer$/, () => 'وقّف تايمر التركيز'],
  [/^Finished a focus session$/, () => 'خلّص جلسة تركيز'],
  [/^Left the break$/, () => 'خرج من الراحة'],
];

/** A stored log sentence, as it reads in the language in use. */
export function activityShown(text: string): string {
  return byLang(text, reword(text));
}

export function reword(text: string): string {
  for (const [pattern, say] of REWORDINGS) {
    const found = pattern.exec(text);
    if (found) return say(...found.slice(1));
  }
  return text;
}
