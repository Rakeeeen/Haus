// What Claude may change: everything Hamed writes himself, except money. This server writes nothing itself; it asks the
// Worker (worker/src/food.js and claude.js), which can do only what is named there. Offered only where the Worker's
// address and key are set.

const object = (properties, required) => ({ type: 'object', properties, required, additionalProperties: false });
const text = (description) => ({ type: 'string', description });
const number = (description) => ({ type: 'number', description });
const DAY = text('YYYY-MM-DD');
const PRIORITY = { type: 'string', enum: ['low', 'medium', 'high'] };
const PROJECT_STATUS = { type: 'string', enum: ['active', 'planning', 'maintenance', 'paused', 'done'] };
const MEAL = { type: 'string', enum: ['breakfast', 'lunch', 'dinner', 'snacks', 'suhoor'], description: 'breakfast is also the meal that breaks a fast' };
const FOOD = { name: text('The food, in his words (Arabic)'), kcal100: number('Calories in 100 g'), perServing: number('Calories in one piece or serving') };

export function writeTools({ url = process.env.HAUS_WORKER_URL, key = process.env.HAUS_FOOD_KEY, fetchImpl = fetch } = {}) {
  if (!url || !key) return [];
  const ask = async (path, body) => {
    const response = await fetchImpl(`${url.replace(/\/$/, '')}/${path}`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const answer = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(answer.error || `Haus refused (${response.status})`);
    return answer;
  };
  const tool = (name, action, description, inputSchema, path = 'write') => ({ name, description, inputSchema, writes: true, run: (args = {}) => ask(path, { ...args, action }) });
  const food = (name, action, description, inputSchema) => tool(name, action, description, inputSchema, 'food');
  return [
    food('haus_save_food', 'save', 'Saves a food among his foods, to be picked later. Nothing is logged as eaten. If he did not give the calories, look them up and tell him the figure and its source before saving.', object(FOOD, ['name'])),
    food('haus_log_food', 'log', 'Writes something he ate on today’s log (the day turns at Fajr). A saved food needs only its name and amount. If the calories are unknown, look them up and confirm them with him first.', object({ ...FOOD, meal: MEAL, grams: number('Grams eaten'), servings: number('Pieces, if not weighed'), kcal: number('Total calories, if known outright') }, ['name', 'meal'])),
    food('haus_undo_food', 'undo', 'Takes back the last food Claude wrote today.', object({}, [])),
    food('haus_set_fasting', 'fast', 'Says whether he is fasting today or tomorrow. Ask which if he did not say.', object({ day: { type: 'string', enum: ['today', 'tomorrow'] }, on: { type: 'boolean' } }, ['day', 'on'])),
    tool('haus_add_task', 'task_add', 'Adds a task for him. With no date it is dated today.', object({ title: text('In his words (Arabic)'), date: DAY, endDate: DAY, priority: PRIORITY, project: text('A project’s name'), description: text('More about it') }, ['title'])),
    tool('haus_update_task', 'task_update', 'Changes a task: its status (done, dropped…), title, days, priority or description. A task is never deleted; "dropped" sets it aside.', object({ id: text('From haus_tasks'), status: { type: 'string', enum: ['todo', 'doing', 'hold', 'done', 'dropped'] }, title: text('New title'), date: DAY, endDate: DAY, priority: PRIORITY, description: text('Replaces what is there') }, ['id'])),
    tool('haus_add_project', 'project_add', 'Makes a project.', object({ name: text('Its name'), status: PROJECT_STATUS }, ['name'])),
    tool('haus_update_project', 'project_update', 'Changes a project’s status or days.', object({ name: text('Its name or id'), status: PROJECT_STATUS, date: DAY, endDate: DAY }, ['name'])),
    tool('haus_add_note', 'note_add', 'Writes a new quick note, or with page: true a page, in Markdown.', object({ title: text('Optional'), text: text('The note'), project: text('A project’s name'), page: { type: 'boolean' } }, ['text'])),
    tool('haus_append_note', 'note_append', 'Adds text at the end of a note or page. Nothing already there is changed.', object({ id: text('From haus_notes'), text: text('What to add') }, ['id', 'text'])),
    tool('haus_water', 'water', 'Counts glasses of water he drank (or, negative, takes them back). It stops at his goal.', object({ glasses: number('How many') }, ['glasses'])),
    tool('haus_log_weight', 'weight', 'Keeps his weight for a day (today unless said).', object({ kg: number('Kilograms'), date: DAY }, ['kg'])),
    tool('haus_log_waist', 'waist', 'Keeps his waist for a day (today unless said).', object({ cm: number('Centimetres'), date: DAY }, ['cm'])),
  ];
}
