import http from 'http';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { allowed, createHandler } from './http.js';
import { createTools } from './tools.js';

const KEY = 'k'.repeat(40);
const source = {
  list: vi.fn(async (name) => (name === 'dashboard' ? [{ id: 'sms_key', value: 'secret' }, { id: 'finance_banks', value: { cib: 1 } }] : [])),
  latest: vi.fn(async () => []),
};
const server = { tools: createTools(source), info: { name: 'haus', version: '1' }, instructions: 'x' };
let web;
let url;
beforeAll(async () => {
  web = http.createServer(createHandler(server, () => KEY));
  await new Promise((done) => web.listen(0, '127.0.0.1', done));
  url = `http://127.0.0.1:${web.address().port}/mcp`;
});
afterAll(() => web.close());

const post = (message, key = KEY) => fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
  body: typeof message === 'string' ? message : JSON.stringify(message),
});
const records = (args) => post({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'haus_records', arguments: args } }).then((r) => r.json());

describe('the online MCP server', () => {
  it('lets nobody in without the key, and reads nothing for them', async () => {
    for (const key of [null, 'wrong', `${KEY}x`]) {
      expect((await post({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'haus_finance' } }, key)).status).toBe(401);
    }
    expect(source.list).not.toHaveBeenCalled();
    expect(allowed('Bearer short', 'short')).toBe(false);
    expect(allowed('Bearer ', undefined)).toBe(false);
  });

  it('answers a message, and a notification with nothing', async () => {
    const listed = await post({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    expect((await listed.json()).result.tools).toHaveLength(9);
    expect((await post({ jsonrpc: '2.0', method: 'notifications/initialized' })).status).toBe(202);
    expect((await post('not json')).status).toBe(400);
    expect((await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } })).status).toBe(405);
  });

  it('never shows a stored key', async () => {
    expect((await records({ collection: 'dashboard' })).result.content[0].text).toBe('["finance_banks"]');
    expect((await records({ collection: 'dashboard', key: 'sms_key' })).result.isError).toBe(true);
  });
});
