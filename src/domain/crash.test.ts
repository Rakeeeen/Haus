import { describe, expect, it } from 'vitest';
import { isOldBuild, crashOf, isNoise, pageOf } from '@/domain/crash';

describe('what is told when something breaks (SPEC 15.10)', () => {
  it('takes out names, addresses and ids', () => {
    const error = new Error('No task aB3dE6gH9jK2mN5pQ8rS for someone@example.com at https://x.test/a.js?token=abc');
    error.stack = 'Error: x\n    at run (https://haus.rakeeeen.com/assets/index-AbC123.js:1:2)';
    const crash = crashOf(error, '#/work/notes/aB3dE6gH9jK2mN5pQ8rS')!;
    expect(crash.message).not.toMatch(/example\.com|token|aB3dE6/);
    expect(crash.stack).toContain('at run (index-AbC123.js:1:2)');
    expect(crash.page).toBe('work/notes/:id');
  });

  it('keeps quiet about what is nobody’s fault', () => {
    for (const message of ['TypeError: Failed to fetch', 'TypeError: Load failed', 'ResizeObserver loop limit exceeded', 'AbortError: aborted']) {
      expect(isNoise(message)).toBe(true);
    }
    expect(crashOf(new TypeError('Failed to fetch'), '#/')).toBeNull();
    expect(crashOf(undefined, '#/')).toBeNull();
  });

  it('keeps the error’s code and what was being done', () => {
    const refused = Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });
    expect(crashOf(refused, '#/finance', 'Money write')!.message).toBe('Money write — Error: Missing or insufficient permissions. [permission-denied]');
    expect(pageOf('#/')).toBe('home');
    expect(pageOf('#/s/Ab12')).toBe('s/:id');
  });
});

describe('a page from before the last publish', () => {
  it('is told apart from something that broke', () => {
    expect(isOldBuild(new TypeError('Failed to fetch dynamically imported module: https://x/assets/a.js'))).toBe(true);
    expect(isOldBuild(new TypeError('Cannot read properties of undefined'))).toBe(false);
  });
});
