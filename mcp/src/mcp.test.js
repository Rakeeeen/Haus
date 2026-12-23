import { describe, expect, it, vi } from 'vitest';
import { handleMessage } from './protocol.js';
import { cached } from './source.js';
import { createTools } from './tools.js';

const NOW = new Date(2026, 10, 29, 7, 0);
const at = (hour) => new Date(2026, 10, 29, hour).toISOString();
const records = {
  dashboard: [
    { id: 'calendar_blocks', value: { blocks: [{ id: '1', title: 'Exit Project', start: at(6), end: at(10) }, { id: '2', title: 'Rakeeen', start: at(14), end: at(18) }], fetchedAt: at(6) } },
    { id: 'block_links', value: { tasks: { a: { id: '2', day: '2026-11-29', title: 'Rakeeen' }, b: { id: '1', day: '2026-11-29', title: 'Exit Project' } } } },
    { id: 'finance_banks', value: { cib: 100 } },
  ],
  work_projects: [{ id: 'exit', name: 'Exit', status: 'active' }, { id: 'me', name: 'Rakeeen', status: 'active' }],
  work_tasks: [
    { id: 'a', no: 1, title: 'Later', projectIds: ['me'], date: '2026-11-29', status: 'todo' },
    { id: 'b', no: 2, title: 'Sooner', projectId: 'exit', date: '2026-11-29', status: 'doing' },
    { id: 'c', no: 3, title: 'Late one', date: '2026-11-20', status: 'todo' },
    { id: 'd', no: 4, title: 'For a guest', assigneeUids: ['g1'], date: '2026-11-29', status: 'todo' },
  ],
  work_projects_private: [{ id: 'exit', client: 'Acme' }],
  guest_profiles: [{ id: 'g1', name: 'Mona' }],
  work_notes: [],
  'work_tasks/a/comments': [{ author: 'Mona', text: 'hi', at: '2026-11-28' }],
};
const source = { list: vi.fn(async (name) => records[name] ?? []), latest: vi.fn(async () => []) };
const server = { tools: createTools(source, () => NOW), info: { name: 'haus', version: '1' }, instructions: 'x' };
const call = async (name, args) => {
  const answer = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, server);
  return answer.result.isError ? { error: answer.result.content[0].text } : JSON.parse(answer.result.content[0].text);
};

describe('the protocol', () => {
  it('answers the opening, lists tools as read-only, and ignores notifications', async () => {
    const opened = await handleMessage({ jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, server);
    expect(opened.result).toMatchObject({ protocolVersion: '2025-06-18', capabilities: { tools: {} } });
    const listed = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, server);
    expect(listed.result.tools.every((t) => t.annotations.readOnlyHint && t.inputSchema.type === 'object')).toBe(true);
    expect(await handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }, server)).toBeNull();
    expect((await handleMessage({ jsonrpc: '2.0', id: 2, method: 'nope' }, server)).error.code).toBe(-32601);
  });
});

describe('the tools', () => {
  it('puts a day\'s own tasks in block order', async () => {
    const day = await call('haus_schedule', { day: 'today' });
    expect(day.blocks.map((b) => [b.name, b.now])).toEqual([['Exit Project', true], ['Rakeeen', false]]);
    expect(day.tasksInOrder.map((t) => t.title)).toEqual(['Sooner', 'Later']);
  });

  it('gives today with what is overdue', async () => {
    const today = await call('haus_today', {});
    expect(today.overdue.map((t) => t.title)).toEqual(['Late one']);
    expect(today).toHaveProperty('water');
  });

  it('filters tasks, names people, and opens one with its comments', async () => {
    expect((await call('haus_tasks', { project: 'exit' })).tasks.map((t) => t.title)).toEqual(['Sooner']);
    expect((await call('haus_tasks', { search: 'guest' })).tasks[0].for).toEqual(['Mona']);
    expect((await call('haus_task', { no: 1 })).comments).toEqual([{ author: 'Mona', at: '2026-11-28', text: 'hi' }]);
  });

  it('shows each project with its client, and the money', async () => {
    expect((await call('haus_projects', {}))[0]).toMatchObject({ client: 'Acme', openTasks: 1 });
    expect((await call('haus_finance', {})).banks).toEqual({ cib: 100 });
  });

  it('never opens the sign-in records, or a path dressed as an id', async () => {
    for (const collection of ['guest_codes', 'biometric_credentials', 'device_auth_codes', 'guest_approvals']) {
      expect((await call('haus_records', { collection })).error).toBeTruthy();
    }
    expect((await call('haus_records', { collection: 'guest_data', key: '../guest_codes' })).error).toBeTruthy();
    expect(source.list).not.toHaveBeenCalledWith('guest_codes');
  });
});

describe('cached', () => {
  it('reads once a minute, and forgets a failed read', async () => {
    let clock = 0;
    const read = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(1);
    const kept = cached(read, () => clock);
    await expect(kept('a')).rejects.toThrow('x');
    await kept('a');
    await kept('a');
    expect(read).toHaveBeenCalledTimes(2);
    clock = 61_000;
    await kept('a');
    expect(read).toHaveBeenCalledTimes(3);
  });
});
