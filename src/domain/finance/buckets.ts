import type { FinanceBuckets } from '@/domain/finance/types';
import { tr, trStored } from '@/lib/i18n';

/** The drawings a bucket can wear (scripts/illustrations/shapes.py): the four first buckets' own, then the ones for new buckets. */
export const BUCKET_ICONS = [
  'shield', 'bolt', 'crescent', 'sprout',
  'home', 'car', 'plane', 'gift', 'book', 'laptop', 'ring', 'health', 'jar', 'star', 'heart',
] as const;
export type BucketIcon = (typeof BUCKET_ICONS)[number];

/** A bucket as Hamed sees it. `id` is the key its balance is kept under in `finance_buckets`, and never changes. */
export interface BucketInfo {
  id: string;
  /** As typed. The first four keep their English name until renamed, so it reads in either language (`bucketName`). */
  name: string;
  icon: BucketIcon;
}

/**
 * Future: the Future fund counts gold and Thndr on top of it, so it can be renamed but not removed. Tawarru': taking from it is
 * logged as a debt to yourself, and a split can pay that debt off.
 */
export const FUTURE = 'mustaqbal';
export const TAWARRU = 'tawarr2';

/** The four buckets Haus started with, in their order: the list until Hamed changes it. */
export const DEFAULT_BUCKET_LIST: BucketInfo[] = [
  { id: FUTURE, name: 'Future', icon: 'shield' },
  { id: TAWARRU, name: "Tawarru'", icon: 'bolt' },
  { id: 'basmala', name: 'Basmala', icon: 'crescent' },
  { id: 'sadaqa', name: 'Sadaqa', icon: 'sprout' },
];

/** The name shown: one of the first four's English names is read in the language in use; anything typed stays as typed. */
export const bucketName = (bucket: Pick<BucketInfo, 'name'>): string => trStored(bucket.name);

/** The ids in the list's order. */
export const bucketIds = (list: readonly BucketInfo[]): string[] => list.map((bucket) => bucket.id);

/** Every bucket in the list with its balance (0 when it has none yet); a stored balance of a bucket not in the list is left out. */
export const balancesOf = (list: readonly BucketInfo[], buckets: FinanceBuckets): FinanceBuckets =>
  Object.fromEntries(list.map(({ id }) => [id, buckets[id] || 0]));

// Arabic written loosely: no short vowels or tatweel, and the letters people swap (أ إ آ → ا, ة → ه, ى → ي).
const loose = (text: string) =>
  text.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

const ICON_WORDS: ReadonlyArray<readonly [BucketIcon, readonly string[]]> = [
  ['home', ['بيت', 'شقه', 'سكن', 'ايجار', 'اثاث', 'عفش', 'home', 'house', 'flat', 'rent']],
  ['car', ['عربيه', 'سياره', 'بنزين', 'موتوسيكل', 'car', 'fuel', 'bike']],
  ['plane', ['سفر', 'رحله', 'طياره', 'حج', 'عمره', 'مصيف', 'اجازه', 'travel', 'trip', 'vacation', 'holiday', 'hajj', 'umrah']],
  ['gift', ['هديه', 'هدايا', 'عيديه', 'عيد', 'gift', 'present', 'eid']],
  ['book', ['تعليم', 'كورس', 'كتب', 'كتاب', 'دراسه', 'جامعه', 'مدرسه', 'كليه', 'دبلومه', 'course', 'study', 'book', 'school', 'education', 'university']],
  ['laptop', ['لابتوب', 'كمبيوتر', 'جهاز', 'اجهزه', 'موبايل', 'تليفون', 'ايفون', 'ماك', 'laptop', 'computer', 'phone', 'iphone', 'mac', 'tech']],
  ['ring', ['جواز', 'زواج', 'شبكه', 'فرح', 'خطوبه', 'wedding', 'marriage', 'ring', 'engagement']],
  ['health', ['صحه', 'علاج', 'دكتور', 'دوا', 'مستشفي', 'جيم', 'health', 'medical', 'doctor', 'gym']],
  ['heart', ['اهل', 'عيله', 'ماما', 'بابا', 'امي', 'ابويا', 'اخويا', 'اختي', 'family', 'mom', 'dad', 'love', 'parents']],
  ['bolt', ['طوارئ', 'طارئ', 'emergency', 'urgent']],
  ['shield', ['مستقبل', 'امان', 'تقاعد', 'future', 'safety', 'retirement']],
  ['sprout', ['صدقه', 'زكاه', 'خير', 'تبرع', 'charity', 'zakat', 'donation']],
  ['crescent', ['رمضان', 'بسمله', 'ramadan']],
  ['jar', ['ادخار', 'توفير', 'حصاله', 'تحويش', 'savings', 'saving', 'save']],
];

/** What a name with no word Haus knows gets: picked by the name itself, so the same name always gets the same one. */
const PLAIN_ICONS: readonly BucketIcon[] = ['jar', 'star', 'gift', 'heart'];

/**
 * The drawing a new bucket gets from its name: one whose word is in the name ("فلوس السفر" → the plane), else one picked by the
 * name, preferring a drawing no other bucket wears.
 */
export function iconForName(name: string, taken: readonly BucketIcon[] = []): BucketIcon {
  const text = loose(name);
  for (const [icon, words] of ICON_WORDS) if (words.some((word) => text.includes(word))) return icon;
  const hash = [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const free = PLAIN_ICONS.filter((icon) => !taken.includes(icon));
  const pool = free.length ? free : PLAIN_ICONS;
  return pool[hash % pool.length];
}

/** Why a name can't be used, or null. `exceptId` is the bucket being renamed (its own name is fine). */
export function bucketNameError(name: string, list: readonly BucketInfo[], exceptId?: string): string | null {
  const text = loose(name);
  if (!text) return tr('Give it a name');
  if (list.some((bucket) => bucket.id !== exceptId && loose(bucketName(bucket)) === text)) return tr('There is a bucket with this name');
  return null;
}

/** The list with this bucket added at the end, or put back in its place when it was there already. */
export const saveBucket = (list: readonly BucketInfo[], bucket: BucketInfo): BucketInfo[] =>
  list.some((b) => b.id === bucket.id) ? list.map((b) => (b.id === bucket.id ? bucket : b)) : [...list, bucket];

/** Only Future stays (the gold and Thndr count into it). */
export const canRemoveBucket = (id: string): boolean => id !== FUTURE;

/**
 * The list and the balances once a bucket is removed. Its money doesn't go anywhere: it is in the bank all along, so it simply
 * becomes free again.
 */
export function removeBucket(list: readonly BucketInfo[], buckets: FinanceBuckets, id: string): { list: BucketInfo[]; buckets: FinanceBuckets } {
  if (!canRemoveBucket(id)) return { list: [...list], buckets: { ...buckets } };
  const rest = { ...buckets };
  delete rest[id];
  return { list: list.filter((bucket) => bucket.id !== id), buckets: rest };
}
