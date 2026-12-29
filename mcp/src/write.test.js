import { describe, expect, it, vi } from 'vitest';
import { writeTools } from './write.js';

const answered = () => vi.fn(async () => ({ ok: true, json: async () => ({ done: true }) }));

describe('what Claude may write, as it is offered', () => {
  it('offers nothing without the Worker’s address and key, and nothing of money with them', () => {
    expect(writeTools({ url: '', key: '' })).toEqual([]);
    const names = writeTools({ url: 'https://w.test', key: 'k' }).map((t) => t.name);
    expect(names).toHaveLength(13);
    expect(names.join()).not.toMatch(/finance|money|share|delete/);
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
