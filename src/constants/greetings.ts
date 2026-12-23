/**
 * The lines at the top of Home: short, with a name (`{name}`), and each a whole sentence a person would actually say — a
 * plain greeting or a plain remark, never a clever fragment (Hamed: "a human must be able to read it"). Each is a pair
 * (English, Egyptian) saying the same thing. None asks a question (Haus doesn't answer back), and the Arabic ones are worded
 * to fit anyone, so a guest is never addressed as the wrong gender.
 */
import type { Period } from '@/domain/greeting';

export type Line = readonly [en: string, ar: string];

export const GREETINGS: Record<Period | 'winter' | 'anytime', readonly Line[]> = {
  /** After midnight, until Fajr. */
  lateNight: [
    ['Night owl hours, {name}', 'سهرانين زي البوم يا {name}'],
    ['Still up, {name}', 'لسه صاحيين يا {name}'],
    ['The whole world is asleep, {name}', 'الدنيا كلها نايمة يا {name}'],
    ['A quiet night, {name}', 'الليلة هادية يا {name}'],
    ['The night is still long, {name}', 'الليل لسه طويل يا {name}'],
  ],
  /** Fajr to sunrise. */
  dawn: [
    ['Up early, {name}', 'صحينا بدري يا {name}'],
    ['Good early morning, {name}', 'صباح الخير بدري يا {name}'],
    ['A new day, {name}', 'يوم جديد يا {name}'],
    ['A blessed dawn, {name}', 'فجر مبارك يا {name}'],
    ['A good start, {name}', 'بداية حلوة ليومك يا {name}'],
  ],
  /** Sunrise to Dhuhr. */
  morning: [
    ['Good morning, {name}', 'صباح الخير يا {name}'],
    ['Morning, {name}', 'صباح الفل يا {name}'],
    ['A lovely morning, {name}', 'صباح جميل يا {name}'],
    ['Coffee first, {name}', 'القهوة الأول يا {name}'],
    ['Have a good day, {name}', 'يومك حلو يا {name}'],
    ['Let’s begin, {name}', 'يلا نبدأ يومنا يا {name}'],
  ],
  /** Dhuhr and the hour and a half after it. */
  noon: [
    ['Good afternoon, {name}', 'نهارك سعيد يا {name}'],
    ['Half the day is done, {name}', 'نص اليوم عدّى يا {name}'],
    ['Lunch is near, {name}', 'الغدا قرّب يا {name}'],
    ['The day is going well, {name}', 'اليوم ماشي حلو يا {name}'],
  ],
  /** Until an hour before Maghrib. */
  afternoon: [
    ['Good afternoon, {name}', 'مساء الخير يا {name}'],
    ['Afternoon, {name}', 'مساء الفل يا {name}'],
    ['Time for tea, {name}', 'ده وقت الشاي يا {name}'],
    ['Not long to go, {name}', 'فاضل شوية ونخلص يا {name}'],
    ['A nice afternoon, {name}', 'العصرية دي حلوة يا {name}'],
  ],
  /** The hour before Maghrib. */
  golden: [
    ['Sunset is near, {name}', 'المغرب قرّب يا {name}'],
    ['The day is nearly done, {name}', 'اليوم قرّب يخلص يا {name}'],
    ['A beautiful sunset, {name}', 'منظر الغروب حلو يا {name}'],
    ['The end of the day, {name}', 'آخر النهار يا {name}'],
  ],
  /** Maghrib until half an hour before Isha. */
  evening: [
    ['Good evening, {name}', 'مساء الخير يا {name}'],
    ['Evening, {name}', 'مساء الورد يا {name}'],
    ['Welcome home, {name}', 'حمدالله على السلامة يا {name}'],
    ['Good to have you back, {name}', 'أهلا برجوعك يا {name}'],
    ['The house lit up, {name}', 'البيت نوّر يا {name}'],
  ],
  /** Around Isha, until midnight. */
  night: [
    ['A good evening to you, {name}', 'مساء الهنا يا {name}'],
    ['Enjoy your evening, {name}', 'سهرة حلوة يا {name}'],
    ['A happy night, {name}', 'ليلة سعيدة يا {name}'],
    ['It was a long day, {name}', 'اليوم كان طويل يا {name}'],
    ['Time to rest, {name}', 'ده وقت الراحة يا {name}'],
  ],
  /** Friday's daytime, instead of the morning, noon and afternoon lines. */
  friday: [
    ['A blessed Friday, {name}', 'جمعة مباركة يا {name}'],
    ['Happy Friday, {name}', 'جمعة سعيدة يا {name}'],
    ['It’s the day off, {name}', 'النهاردة إجازة يا {name}'],
    ['Take it slow today, {name}', 'النهاردة على مهلنا يا {name}'],
  ],
  /** Added from December to February, outside the sunny hours. */
  winter: [
    ['It’s cold today, {name}', 'الجو برد النهاردة يا {name}'],
    ['Soup weather, {name}', 'ده جو شوربة سخنة يا {name}'],
    ['Warm in here, {name}', 'الدفا هنا حلو يا {name}'],
  ],
  /** In every part of the day. */
  anytime: [
    ['The house is glad, {name}', 'البيت منوّر يا {name}'],
    ['Make yourself at home, {name}', 'البيت بيتك يا {name}'],
    ['Welcome, {name}', 'أهلا وسهلا يا {name}'],
  ],
};
