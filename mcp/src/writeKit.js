// What the writing tools are built from. Nothing is written here: each tool asks the Worker, which does only what is named there.
export const object = (properties, required) => ({ type: 'object', properties, required, additionalProperties: false });
export const text = (description) => ({ type: 'string', description });
export const number = (description) => ({ type: 'number', description });
export const flag = (description) => ({ type: 'boolean', description });
export const names = (description) => ({ type: 'array', items: { type: 'string' }, description });
export const oneOf = (values, description) => ({ type: 'string', enum: values, ...(description ? { description } : {}) });
export const DAY = text('YYYY-MM-DD');
export const PRIORITY = oneOf(['low', 'medium', 'high']);
export const PROJECT_STATUS = oneOf(['active', 'planning', 'maintenance', 'paused', 'done']);
export const ID = (from) => text(`From ${from}`);
