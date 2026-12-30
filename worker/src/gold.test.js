import { describe, expect, it } from 'vitest';
import { goldPrices } from './gold.js';

const answers = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 429, json: async () => body });

describe('the gold price', () => {
  it('is rounded per gram, with the key in the Worker alone', async () => {
    let sent;
    const answer = await goldPrices('k', async (_url, init) => { sent = init.headers['x-access-token']; return { ok: true, json: async () => ({ price_gram_24k: 4100.6, price_gram_21k: 3588.2 }) }; });
    expect(sent).toBe('k');
    expect(answer).toEqual({ status: 200, body: { price24: 4101, price21: 3588 } });
  });

  it('says why there is none', async () => {
    expect((await goldPrices('', answers({}))).status).toBe(503);
    expect((await goldPrices('k', answers({}, false))).status).toBe(502);
    expect((await goldPrices('k', answers({}))).status).toBe(502);
  });
});
