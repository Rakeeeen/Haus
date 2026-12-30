// The shapes the tools' questions are asked in.

export const MAX_ROWS = 200;

export const object = (properties = {}, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
export const text = (description) => ({ type: 'string', description });
export const number = (description) => ({ type: 'integer', description });
export const safeId = (value) => {
  if (typeof value !== 'string' || !/^[\w.@+-]+$/.test(value) || value.startsWith('.')) throw new Error('That is not an id');
  return value;
};
export const matches = (value, wanted) => String(value ?? '').toLowerCase().includes(String(wanted).trim().toLowerCase());
export const cap = (wanted, usual) => Math.min(Math.max(Number(wanted) || usual, 1), MAX_ROWS);
