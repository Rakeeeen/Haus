const STORAGE_KEY = 'haus_lang';

/** English, or Egyptian Arabic (right to left). Numbers stay 0-9 in the text; on the Arabic page the font draws them ٠-٩. */
export type Lang = 'en' | 'ar';

/** Each language is named in itself, so it can be found from either side. */
export const LANGS: ReadonlyArray<{ value: Lang; label: string }> = [{ value: 'en', label: 'English' }, { value: 'ar', label: 'عربي' }];

/** English where there is nothing to remember it in (a test without a page). */
export const currentLang = (): Lang => (typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'en');

/** The locale for dates and numbers: what the screen asked for in English; Egyptian names with 0-9 in Arabic. */
export const locale = (english = 'en-GB'): string => (currentLang() === 'ar' ? 'ar-EG-u-nu-latn' : english);

/** For movement: which way "onwards" is on screen. Ask at the moment of the gesture. */
export const isRtl = (): boolean => typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
/** 1 left to right, -1 right to left: multiply a sideways distance by it. */
export const dirSign = (): 1 | -1 => (isRtl() ? -1 : 1);
/**
 * `dirSign` for a sideways swipe. Under a finger a swipe keeps the phone's own way in both languages (right: back, left: on,
 * or delete), as the iPhone Haus is used on does; a computer's trackpad follows the page. Ask at the moment of the gesture.
 */
export const swipeSign = (): 1 | -1 => (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 1 : dirSign());

/**
 * The margin on the side a line starts from, by its physical name: framer-motion adds no unit to `marginInlineStart` and
 * `marginInlineEnd`, so a number animated onto them is thrown away by the browser.
 */
export const startMargin = (): 'marginLeft' | 'marginRight' => (isRtl() ? 'marginRight' : 'marginLeft');
export const endMargin = (): 'marginLeft' | 'marginRight' => (isRtl() ? 'marginLeft' : 'marginRight');

/**
 * Sets the page's language and direction. Called once before the app renders, so nothing is drawn the wrong way round first.
 * Someone invited to a page arrives by its link (`#/s/…`, or the older `#/shared/…`): if they have chosen no language yet, theirs starts in Arabic.
 */
export function applyStoredLang(): void {
  if (localStorage.getItem(STORAGE_KEY) === null && /^#\/(shared|s)\//.test(window.location.hash)) localStorage.setItem(STORAGE_KEY, 'ar');
  const lang = currentLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

/** Changes the language and loads the page again: words, directions and measurements are all worked out afresh. */
export function setLang(lang: Lang): void {
  localStorage.setItem(STORAGE_KEY, lang);
  window.location.reload();
}
