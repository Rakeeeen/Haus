// The tools for what he eats and the day's figures.
import { DAY, flag, number, object, oneOf, text } from './writeKit.js';

const MEAL = oneOf(['breakfast', 'lunch', 'dinner', 'snacks', 'suhoor'], 'breakfast is also the meal that breaks a fast');
const FOOD = { name: text('The food, in his words (Arabic)'), kcal100: number('Calories in 100 g'), perServing: number('Calories in one piece or serving') };

export const foodTools = (food) => [
  food('haus_save_food', 'save', 'Saves a food among his foods, to be picked later. Nothing is logged as eaten. If he did not give the calories, look them up and tell him the figure and its source before saving.', object(FOOD, ['name'])),
  food('haus_log_food', 'log', 'Writes something he ate on today’s log (the day turns at Fajr). A saved food needs only its name and amount. If the calories are unknown, look them up and confirm them with him first.', object({ ...FOOD, meal: MEAL, grams: number('Grams eaten'), servings: number('Pieces, if not weighed'), kcal: number('Total calories, if known outright') }, ['name', 'meal'])),
  food('haus_undo_food', 'undo', 'Takes back the last food Claude wrote today.', object({}, [])),
  food('haus_set_fasting', 'fast', 'Says whether he is fasting today or tomorrow. Ask which if he did not say.', object({ day: oneOf(['today', 'tomorrow']), on: flag('Fasting or not') }, ['day', 'on'])),
];

export const dayTools = (tool) => [
  tool('haus_water', 'water', 'Counts glasses of water he drank (or, negative, takes them back). It stops at his goal.', object({ glasses: number('How many') }, ['glasses'])),
  tool('haus_log_weight', 'weight', 'Keeps his weight for a day (today unless said).', object({ kg: number('Kilograms'), date: DAY }, ['kg'])),
  tool('haus_log_waist', 'waist', 'Keeps his waist for a day (today unless said).', object({ cm: number('Centimetres'), date: DAY }, ['cm'])),
];

export const healthTools = (tool) => [
  tool('haus_set_goals', 'goals', 'Sets his daily goals.', object({ budget: number('Calories'), steps: number('Steps'), sleep: number('Sleep in minutes'), water: number('Glasses, 4 to 24') }, [])),
  tool('haus_remove_eaten', 'eaten_remove', 'Takes one thing off what he ate (today unless said). Only when he says it is wrong.', object({ name: text('As it is written'), date: DAY }, ['name']), { destructive: true }),
  tool('haus_remove_food', 'food_remove', 'Takes a food off his saved foods. Only when he asks.', object({ name: text('Its name') }, ['name']), { destructive: true }),
  tool('haus_remove_figure', 'figure_remove', 'Takes off the weight or waist of a date. Only when he asks.', object({ what: oneOf(['weight', 'waist']), date: DAY }, ['what', 'date']), { destructive: true }),
  tool('haus_log_inbody', 'inbody', 'Keeps an InBody result.', object({ date: DAY, kg: number('Weight'), bmi: number('BMI'), fatPercent: number('Body fat %'), muscleKg: number('Muscle'), visceral: number('Visceral fat level') }, ['date', 'kg'])),
];

export const deviceTools = (tool) => [
  tool('haus_set_device', 'device', 'Sets how Haus looks and tells on all his devices: theme, language, motion (full/light), sounds, snow, and which notices show (focus, water, tasks, money, subscriptions). Each device does it when open.', object({ theme: oneOf(['light', 'dark', 'system']), language: oneOf(['ar', 'en']), motion: oneOf(['full', 'light', 'auto']), sound: flag('Notice sounds'), snow: flag('The winter snow on Home'), focus: flag('Focus notices'), water: flag('Water notices'), tasks: flag('Task notices'), money: flag('Money notices'), subscriptions: flag('Subscription notices') }, [])),
];

export const guestTools = (tool) => [
  tool('haus_guest', 'guest', 'Invites a guest by e-mail, or switches one off (active: false, cut off at once) or back on. Only as he says.', object({ email: text('Their Google e-mail'), name: text('Their name'), active: flag('false to switch off') }, ['email']), { destructive: true }),
  tool('haus_pause_guests', 'pause', 'Stops Haus’s screens for every guest with a message, or brings them back.', object({ paused: flag('Paused or not'), message: text('What they are told') }, ['paused']), { destructive: true }),
];
