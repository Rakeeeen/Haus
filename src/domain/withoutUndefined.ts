/**
 * The same value with every `undefined` left out, at any depth (objects lose the key; lists keep their place with `null`, as JSON
 * does). Firestore refuses a document with an `undefined` anywhere in it, and a field left empty (a debt's notes) is easily one.
 */
export function withoutUndefined<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => (item === undefined ? null : withoutUndefined(item))) as unknown as T;
  if (typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype) {
    const clean: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) if (item !== undefined) clean[key] = withoutUndefined(item);
    return clean as T;
  }
  return value;
}
