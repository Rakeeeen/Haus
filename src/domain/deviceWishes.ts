/**
 * What Claude asked every device of his to set (SPEC 1.6): each with when it was asked, so a device does it once and what
 * he sets by hand afterwards stays.
 */
export const WISH_KEYS = ['theme', 'language', 'motion', 'sound', 'snow', 'focus', 'water', 'tasks', 'money', 'subscriptions'] as const;
export type WishKey = (typeof WISH_KEYS)[number];
export type Wishes = Partial<Record<WishKey, { to: string | boolean; at: string }>>;

/** The ones this device has not done yet: asked after what it last did for that setting (`done`, by setting). */
export const dueWishes = (wishes: Wishes, done: Partial<Record<WishKey, string>>): [WishKey, string | boolean][] =>
  WISH_KEYS.filter((key) => wishes[key] && wishes[key]!.at > (done[key] ?? '')).map((key) => [key, wishes[key]!.to]);
