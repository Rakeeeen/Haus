import { describe, expect, it, vi } from 'vitest';
import { writeTools } from './write.js';

const answered = () => vi.fn(async () => ({ ok: true, json: async () => ({ done: true }) }));

describe('what Claude may write, as it is offered', () => {
  it('offers nothing without the Worker’s address and key, and nothing of money with them', () => {
    expect(writeTools({ url: '', key: '' })).toEqual([]);
    const tools = writeTools({ url: 'https://w.test', key: 'k' });
    const names = tools.map((t) => t.name);
    expect(names).toHaveLength(33);
    expect(names.join()).not.toMatch(/finance|money|bank|gold|debt|subscription/);
    // Claude's app asks him before any that deletes, writes over or changes who sees something.
    expect(tools.filter((t) => /delete|share|remove|guest|pause/.test(t.name)).every((t) => t.destructive)).toBe(true);
  });
  it('sends food to its own door and the rest to /write', async () => {
    const fetchImpl = answered();
    const tools = writeTools({ url: 'https://w.test/', key: 'k', fetchImpl });
    const run = (name, args) => tools.find((t) => t.name === name).run(args);
    await run('haus_log_food', { name: 'x', meal: 'lunch' });
    await run('haus_add_task', { title: 'x' });
    expect(fetchImpl.mock.calls.map(([url, init]) => [url, JSON.parse(init.body).action])).toEqual([['https://w.test/food', 'log'], ['https://w.test/write', 'task_add']]);
  });
});
