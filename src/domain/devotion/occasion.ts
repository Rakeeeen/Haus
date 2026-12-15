import { arabicCount, MINUTE } from '@/domain/arabicCount';
import { byLang } from '@/lib/i18n';
import { getDayMoments, type PrayerTimes } from '@/domain/devotion/prayer';

const PRAYER_AR = { DHUHR: 'الضهر', ASR: 'العصر', MAGHRIB: 'المغرب', ISHA: 'العشا' } as const;

/** Hijri calendar date as the prayer API reports it. */
export interface HijriDate { day: number; month: number }

const MIN = 60_000;

/**
 * Minutes to show for a countdown: rounded UP to the next 5 so the header doesn't re-fade
 * every minute, then exact for the final five.
 */
const minutesLeft = (ms: number) => {
  const minutes = Math.ceil(ms / MIN);
  return minutes <= 5 ? minutes : Math.ceil(minutes / 5) * 5;
};

/**
 * A time-specific line for the header, or null when nothing special is going on.
 * Everything is measured against today's REAL prayer times (and the hijri date), so
 * it moves with the seasons. Lines end with a trailing space — the greeting appends
 * the name straight after.
 *
 * Priority: Eid / Arafah → Ramadan (suhoor, iftar, taraweeh, last ten) → Friday
 * (before Jumu'ah, the last hour before Maghrib for dua) → a prayer ≤15 min away → sunrise adhkar →
 * white days → Duha.
 */
export function getOccasionLine(
  times: PrayerTimes | undefined,
  hijri: HijriDate | null,
  now: Date = new Date(),
): string | null {
  const { fajr, sunrise, dhuhr, asr, maghrib, isha } = getDayMoments(times, now);
  const t = now.getTime();
  const isFriday = now.getDay() === 5;
  const month = hijri?.month;
  const day = hijri?.day ?? 0;

  // Festivals — all day.
  if (month === 10 && day >= 1 && day <= 3) return byLang('EID MUBARAK ... GO EAT SOMETHING SWEET ', 'عيد مبارك ... روح كُل حاجة حلوة ');
  if (month === 12 && day === 9) return byLang('DAY OF ARAFAH ... FASTING AND DUA, THE BEST COMBO ', 'يوم عرفة ... صيام ودعاء، وأحلى مزيج ');
  if (month === 12 && day >= 10 && day <= 13) return byLang('EID AL-ADHA MUBARAK ... MAY THE DAY BE EASY ON YOU ', 'عيد أضحى مبارك ... ربنا يخلّي يومك خفيف ');

  // Ramadan.
  if (month === 9) {
    if (t >= fajr - 45 * MIN && t < fajr) return byLang('SUHOOR TIME ... EAT NOW, THANK YOURSELF AT NOON ', 'وقت السحور ... كُل دلوقتي وهتشكر نفسك الضهر ');
    if (t >= maghrib - 45 * MIN && t < maghrib) return byLang(`IFTAR IN ${minutesLeft(maghrib - t)} MIN ... THE DATES ARE STARING AT YOU `, `الفطار بعد ${arabicCount(minutesLeft(maghrib - t), MINUTE)} ... البلح عمّال يبصلك `);
    if (t >= maghrib && t < maghrib + 30 * MIN) return byLang('BISMILLAH ... GO ON, EAT ', 'بسم الله ... يلا كُل ');
    if (t >= isha && t < isha + 90 * MIN) return byLang('TARAWEEH TIME ... THE NIGHT IS BEAUTIFUL, STAND IN IT ', 'وقت التراويح ... الليلة حلوة، قوم صلّيها ');
    if (day >= 21 && t >= isha + 90 * MIN) return byLang('THE LAST TEN NIGHTS ... ANY OF THEM COULD BE THE ONE ', 'العشر الأواخر ... أي ليلة فيهم ممكن تكون هي ');
  }

  // Friday.
  if (isFriday) {
    if (t >= dhuhr - 60 * MIN && t < dhuhr) return byLang(`JUMU'AH IN ${minutesLeft(dhuhr - t)} MIN ... SHOWER, SCENT, ARRIVE EARLY `, `الجمعة بعد ${arabicCount(minutesLeft(dhuhr - t), MINUTE)} ... اغتسل واتعطّر وروح بدري `);
    if (t >= maghrib - 60 * MIN && t < maghrib) return byLang('THE HOUR OF DUA ... ASK FOR EVERYTHING BEFORE MAGHRIB ', 'ساعة الإجابة ... اطلب كل اللي نفسك فيه قبل المغرب ');
  }

  // A prayer is close.
  for (const [name, when] of [['DHUHR', dhuhr], ['ASR', asr], ['MAGHRIB', maghrib], ['ISHA', isha]] as const) {
    if (name === 'DHUHR' && isFriday) continue; // Jumu'ah line owns that window
    if (t >= when - 15 * MIN && t < when) return byLang(`${name} IN ${minutesLeft(when - t)} MIN ... FINISH THAT SENTENCE AND GO `, `${PRAYER_AR[name]} بعد ${arabicCount(minutesLeft(when - t), MINUTE)} ... خلّص الجملة دي وقوم `);
  }

  // Just after sunrise.
  if (t >= sunrise && t < sunrise + 20 * MIN) return byLang('SUNRISE ... MORNING ADHKAR FIRST, EMAILS LATER ', 'الشروق ... أذكار الصباح الأول، والإيميلات بعدين ');
  if (t >= sunrise + 20 * MIN && t < dhuhr - 60 * MIN) {
    if (day >= 13 && day <= 15 && month !== 9) return byLang('WHITE DAYS ... A FAST WOULD LOOK GOOD ON YOU ', 'الأيام البيض ... صيامها هيليق عليك ');
    if (t < sunrise + 100 * MIN) return byLang("DUHA IS OPEN ... TWO RAKAHS AND YOU'RE SET ", 'وقت الضحى ... ركعتين وتبقى تمام ');
  }
  return null;
}
