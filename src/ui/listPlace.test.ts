import { describe, expect, it } from 'vitest';
import { listPlace } from '@/ui/listPlace';

describe('where a floating list goes', () => {
  it('opens below, whole, when it fits', () => {
    expect(listPlace({ top: 100, bottom: 150 }, 200, 800, 384)).toEqual({ top: 154, maxHeight: 384 });
  });

  it('still opens below a field low on the page, only shorter', () => {
    expect(listPlace({ top: 560, bottom: 612 }, 460, 797, 384)).toEqual({ top: 616, maxHeight: 173 });
  });

  it('opens above only when there is hardly any room below', () => {
    expect(listPlace({ top: 700, bottom: 750 }, 460, 797, 384)).toEqual({ top: 312, maxHeight: 384 });
    expect(listPlace({ top: 700, bottom: 750 }, 100, 797, 384)).toEqual({ top: 596, maxHeight: 384 });
  });
});
