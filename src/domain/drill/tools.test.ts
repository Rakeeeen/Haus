import { describe, expect, it } from 'vitest';
import { testLibrary } from '@/domain/drill/testLibrary';
import { answerReview, interleave, learnTool, newToolsLeft, reviewQuestion, reviewTool, todaysTool } from '@/domain/drill/tools';
import { EMPTY_DRILL } from '@/domain/drill/types';

const LIB = interleave(testLibrary(['problem', 'traps', 'ideas'], 2));

describe('the library order', () => {
  it('takes one tool from each group in turn', () => {
    expect(LIB.map((t) => t.id)).toEqual(['problem-0', 'traps-0', 'ideas-0', 'problem-1', 'traps-1', 'ideas-1']);
  });
});

describe("today's tool", () => {
  it('is the next one not learned, and stays the same after it is learned today', () => {
    expect(todaysTool(EMPTY_DRILL, LIB, '2026-12-07')).toEqual({ tool: LIB[0], fresh: true });
    const s = learnTool(EMPTY_DRILL, LIB[0].id, '2026-12-07');
    expect(todaysTool(s, LIB, '2026-12-07')?.tool.id).toBe('problem-0');
    expect(todaysTool(s, LIB, '2026-12-08')?.tool.id).toBe('traps-0');
    expect(newToolsLeft(s, LIB)).toBe(5);
  });

  it('comes round to the longest unseen once the library is spent, and is marked as seen again', () => {
    let s = EMPTY_DRILL;
    LIB.forEach((t, i) => { s = learnTool(s, t.id, `2026-12-0${i + 1}`); });
    expect(newToolsLeft(s, LIB)).toBe(0);
    const again = todaysTool(s, LIB, '2026-12-20');
    expect(again).toEqual({ tool: LIB[0], fresh: false });
    s = learnTool(s, LIB[0].id, '2026-12-20');
    expect(s.tools[LIB[0].id].revisited).toBe('2026-12-20');
    expect(todaysTool(s, LIB, '2026-12-20')?.tool.id).toBe(LIB[0].id);
    expect(todaysTool(s, LIB, '2026-12-21')?.tool.id).toBe(LIB[1].id);
  });
});

describe('reviews', () => {
  const learned = learnTool(EMPTY_DRILL, 'problem-0', '2026-12-07');

  it('come due the day after learning, never on the day itself', () => {
    expect(learned.tools['problem-0'].due).toBe('2026-12-08');
    expect(reviewTool(learned, LIB, '2026-12-07')).toBeNull();
    expect(reviewTool(learned, LIB, '2026-12-08')?.id).toBe('problem-0');
    expect(reviewTool(learned, LIB, '2026-12-08', 'problem-0')).toBeNull();
  });

  it('move a gap further when right and start over when wrong', () => {
    const right = answerReview(learned, 'problem-0', true, '2026-12-08');
    expect(right.tools['problem-0']).toMatchObject({ step: 1, due: '2026-12-11', right: 1, wrong: 0 });
    const wrong = answerReview(right, 'problem-0', false, '2026-12-11');
    expect(wrong.tools['problem-0']).toMatchObject({ step: 0, due: '2026-12-12', right: 1, wrong: 1 });
  });

  it('offer four different tools, the right one among them, the same on every device', () => {
    const q = reviewQuestion(LIB[0], learned, LIB, '2026-12-08');
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options.map((t) => t.id)).size).toBe(4);
    expect(q.options.map((t) => t.id)).toContain('problem-0');
    expect(reviewQuestion(LIB[0], learned, LIB, '2026-12-08')).toEqual(q);
    expect(q.situation.text).toBe('r0');
    const after = answerReview(learned, 'problem-0', true, '2026-12-08');
    expect(reviewQuestion(LIB[0], after, LIB, '2026-12-11').situation.text).toBe('r1');
  });
});
