import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { replaceApp } from './replaceApp';

const made = [];
const app = (dir, words) => {
  fs.mkdirSync(path.join(dir, 'Haus.app', 'Contents'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'Haus.app', 'Contents', 'Info.plist'), words);
  return path.join(dir, 'Haus.app');
};
const temp = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'haus-test-')); made.push(dir); return dir; };
const read = (bundle) => fs.readFileSync(path.join(bundle, 'Contents', 'Info.plist'), 'utf8');

afterEach(() => made.splice(0).forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })));

describe('putting an update in place', () => {
  it('replaces the app and leaves nothing beside it', async () => {
    const installed = temp(), release = temp();
    const bundle = app(installed, 'old');
    app(release, 'new');
    execFileSync('/usr/bin/tar', ['-czf', path.join(release, 'a.tar.gz'), '-C', release, 'Haus.app']);
    await replaceApp(fs.readFileSync(path.join(release, 'a.tar.gz')), bundle);
    expect(read(bundle)).toBe('new');
    expect(fs.readdirSync(installed)).toEqual(['Haus.app']);
  });
  it('keeps the old one when the archive is no app', async () => {
    const installed = temp();
    const bundle = app(installed, 'old');
    await expect(replaceApp(Buffer.from('not an archive'), bundle)).rejects.toThrow();
    expect(read(bundle)).toBe('old');
    expect(fs.readdirSync(installed)).toEqual(['Haus.app']);
  });
});
