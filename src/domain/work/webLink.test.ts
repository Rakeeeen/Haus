import { describe, expect, it } from 'vitest';
import { webLink } from '@/domain/work/webLink';

describe('webLink', () => {
  it('takes an address as typed, and completes one without its start', () => {
    expect(webLink(' https://figma.com/design/x?node-id=1 ')).toBe('https://figma.com/design/x?node-id=1');
    expect(webLink('figma.com/design')).toBe('https://figma.com/design');
    expect(webLink('a@b.co')).toBe('mailto:a@b.co');
  });

  it('refuses words and anything that would run', () => {
    for (const bad of ['', 'كلام', 'two words.com', 'javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'https://']) {
      expect(webLink(bad), bad).toBeNull();
    }
  });
});
