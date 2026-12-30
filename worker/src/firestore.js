// Firestore over its REST interface, as the service account: just the few things the Worker does.

/** A Firestore REST value as a plain one. */
function decode(value) {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(decode);
  if ('mapValue' in value) return decodeFields(value.mapValue.fields);
  return null;
}
export const decodeFields = (fields = {}) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));

/** A plain value as Firestore REST wants it. */
function encode(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  return { mapValue: { fields: encodeFields(value) } };
}
export const encodeFields = (object) => Object.fromEntries(Object.entries(object).map(([k, v]) => [k, encode(v)]));

// audit-disable-line fn-size — a REST client: one method per operation
export function firestore(projectId, token, fetchImpl = fetch) {
  const root = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  const call = async (path, init = {}) => {
    const response = await fetchImpl(`${root}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    if (response.status === 404) return null;
    const body = await response.json();
    if (!response.ok) throw new Error(body.error?.message || `Firestore ${response.status}`);
    return body;
  };
  return {
    /** One document's fields, or null. */
    async get(path) {
      const doc = await call(`/${path}`);
      return doc ? decodeFields(doc.fields) : null;
    },
    /** Every document of a collection, as `{ id, ...fields }`. */
    async list(collection) {
      const found = [];
      let pageToken = '';
      do {
        const page = await call(`/${collection}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ''}`);
        for (const doc of page?.documents ?? []) found.push({ id: doc.name.split('/').pop(), ...decodeFields(doc.fields) });
        pageToken = page?.nextPageToken ?? '';
      } while (pageToken);
      return found;
    },
    /** A document's fields with when it was last written (both null if there is none). */
    async getAt(path) {
      const doc = await call(`/${path}`);
      return { fields: doc ? decodeFields(doc.fields) : null, updateTime: doc?.updateTime ?? null };
    },
    /** Writes a whole document only if it is still as it was read; false if something wrote it meanwhile. */
    async setIf(path, object, updateTime) {
      const condition = updateTime ? `currentDocument.updateTime=${encodeURIComponent(updateTime)}` : 'currentDocument.exists=false';
      const response = await fetchImpl(`${root}/${path}?${condition}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: encodeFields(object) }) });
      if (response.ok) return true;
      const body = await response.json().catch(() => ({}));
      if (['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED'].includes(body.error?.status)) return false;
      throw new Error(body.error?.message || `Firestore ${response.status}`);
    },
    /** Several documents in one ask, in the order asked, each as `getAt` gives it. */
    async getMany(paths) {
      const name = `projects/${projectId}/databases/(default)/documents/`;
      const answers = await call(':batchGet', { method: 'POST', body: JSON.stringify({ documents: paths.map((path) => name + path) }) });
      const found = new Map((answers ?? []).filter((a) => a.found).map((a) => [a.found.name, a.found]));
      return paths.map((path) => {
        const doc = found.get(name + path);
        return { fields: doc ? decodeFields(doc.fields) : null, updateTime: doc?.updateTime ?? null };
      });
    },
    /** Writes several documents at once, only if each is still as it was read; false (and nothing written) if one isn't. */
    async commit(writes) {
      const name = `projects/${projectId}/databases/(default)/documents/`;
      const response = await fetchImpl(`${root}:commit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes: writes.map((w) => ({
          update: { name: name + w.path, fields: encodeFields(w.fields) },
          currentDocument: w.updateTime ? { updateTime: w.updateTime } : { exists: false },
        })) }),
      });
      if (response.ok) return true;
      const body = await response.json().catch(() => ({}));
      if (['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED'].includes(body.error?.status)) return false;
      throw new Error(body.error?.message || `Firestore ${response.status}`);
    },
    /** Writes only these fields of a document that exists; false if it does not. */
    async merge(path, fields) {
      const mask = Object.keys(fields).map((key) => `updateMask.fieldPaths=${encodeURIComponent(key)}`).join('&');
      const response = await fetchImpl(`${root}/${path}?${mask}&currentDocument.exists=true`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: encodeFields(fields) }) });
      if (response.ok) return true;
      const body = await response.json().catch(() => ({}));
      if (body.error?.status === 'NOT_FOUND') return false;
      throw new Error(body.error?.message || `Firestore ${response.status}`);
    },
    remove: (path) => call(`/${path}`, { method: 'DELETE' }),
    /**
     * Writes one key inside a map of a document (`keys` leads to it) and nothing else, so two writes of different keys at once
     * both stand. `undefined` takes the key out. `alongside` are whole top fields written with it.
     */
    async setKey(path, keys, value, alongside = {}) {
      const quoted = keys.map((key) => (/^[A-Za-z_]\w*$/.test(key) ? key : `\`${key.replace(/[`\\]/g, '\\$&')}\``)).join('.');
      const nested = value === undefined ? {} : keys.slice(1).reduceRight((inner, key) => ({ [key]: inner }), value);
      const fields = { ...alongside, ...(value === undefined ? {} : { [keys[0]]: nested }) };
      const mask = [quoted, ...Object.keys(alongside)].map((field) => `updateMask.fieldPaths=${encodeURIComponent(field)}`).join('&');
      await call(`/${path}?${mask}`, { method: 'PATCH', body: JSON.stringify({ fields: encodeFields(fields) }) });
    },
    /** Writes a whole document. */
    set: (path, object) => call(`/${path}`, { method: 'PATCH', body: JSON.stringify({ fields: encodeFields(object) }) }),
  };
}
