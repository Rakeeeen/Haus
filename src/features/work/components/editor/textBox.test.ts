// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { boxAround } from '@/features/work/components/editor/textBox';

describe('boxAround', () => {
  it('is the one box around every piece of the words', () => {
    const box = boxAround([{ left: 1112, top: 395, right: 1155, bottom: 420 }, { left: 1314, top: 395, right: 1328, bottom: 420 }])!;
    expect([box.left, box.top, box.right, box.bottom]).toEqual([1112, 395, 1328, 420]);
  });

  it('is nothing for nothing', () => {
    expect(boxAround([])).toBeNull();
  });
});
