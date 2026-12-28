// The few things Claude may change: his food and his fasting. This server writes nothing itself; it asks the Worker
// (worker/src/food.js), which can do only these. Offered only where the Worker's address and key are set.

const object = (properties, required) => ({ type: 'object', properties, required, additionalProperties: false });
const text = (description) => ({ type: 'string', description });
const number = (description) => ({ type: 'number', description });
const MEAL = { type: 'string', enum: ['breakfast', 'lunch', 'dinner', 'snacks', 'suhoor'], description: 'breakfast is also the meal that breaks a fast' };
const FOOD = { name: text('The food, in his words (Arabic)'), kcal100: number('Calories in 100 g'), perServing: number('Calories in one piece or serving') };

export function writeTools({ url = process.env.HAUS_WORKER_URL, key = process.env.HAUS_FOOD_KEY, fetchImpl = fetch } = {}) {
  if (!url || !key) return [];
  const ask = async (body) => {
    const response = await fetchImpl(`${url.replace(/\/$/, '')}/food`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const answer = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(answer.error || `Haus refused (${response.status})`);
    return answer;
  };
  const tool = (name, action, description, inputSchema) => ({ name, description, inputSchema, writes: true, run: (args = {}) => ask({ ...args, action }) });
  return [
    tool('haus_save_food', 'save', 'Saves a food among his foods, to be picked later. Nothing is logged as eaten. If he did not give the calories, look them up and tell him the figure and its source before saving.', object(FOOD, ['name'])),
    tool('haus_log_food', 'log', 'Writes something he ate on today’s log (the day turns at Fajr). A saved food needs only its name and amount. If the calories are unknown, look them up and confirm them with him first.', object({ ...FOOD, meal: MEAL, grams: number('Grams eaten'), servings: number('Pieces, if not weighed'), kcal: number('Total calories, if known outright') }, ['name', 'meal'])),
    tool('haus_undo_food', 'undo', 'Takes back the last food Claude wrote today.', object({}, [])),
    tool('haus_set_fasting', 'fast', 'Says whether he is fasting today or tomorrow. Ask which if he did not say.', object({ day: { type: 'string', enum: ['today', 'tomorrow'] }, on: { type: 'boolean' } }, ['day', 'on'])),
  ];
}
