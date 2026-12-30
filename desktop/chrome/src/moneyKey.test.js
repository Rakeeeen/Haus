import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { keeper } from './moneyKey.js';

const file = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'haus-key-')), 'money-key.json');

/** The Swift program's answers, without an Enclave. */
function program(answers = {}) {
  const asked = [];
  return {
    asked,
    ask: async (args) => {
      asked.push(args[0]);
      const answer = answers[args[0]] ?? (args[0] === 'new' ? { blob: 'b1', publicKey: 'pk', signature: 'sig-new' } : { signature: 'sig' });
      if (answer instanceof Error) throw answer;
      return answer;
    },
  };
}

describe('the Mac’s money key (SPEC 3.7)', () => {
  it('makes a key once, signs with it, and never makes another over it', async () => {
    const at = file();
    const p = program();
    const keys = keeper(() => at, p.ask);
    expect(keys.current()).toBeNull();
    const made = await keys.make('c1', 'why');
    expect(made).toMatchObject({ publicKey: 'pk', signature: 'sig-new' });
    expect(keys.current()).toEqual({ id: made.id });
    expect(await keys.sign('c2', 'why')).toEqual({ id: made.id, signature: 'sig' });
    expect(await keys.make('c3', 'why')).toEqual({ id: made.id, publicKey: 'pk', signature: 'sig' });
    expect(p.asked).toEqual(['new', 'sign', 'sign']);
  });

  it('keeps the key when the finger says no, and replaces one the Enclave cannot use', async () => {
    const at = file();
    const first = await keeper(() => at, program().ask).make('c1', 'why');
    expect(await keeper(() => at, program({ sign: { cancelled: true } }).ask).make('c2', 'why')).toEqual({ cancelled: true });
    expect(keeper(() => at, program().ask).current()).toEqual({ id: first.id });
    const next = await keeper(() => at, program({ sign: new Error('unusable') }).ask).make('c3', 'why');
    expect(next.id).not.toBe(first.id);
  });
});
