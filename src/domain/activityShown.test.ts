import { describe, expect, it } from 'vitest';
import { commentedText, createdText, deletedText, enteredText, statusChangeText } from '@/domain/activity';
import { reword } from '@/domain/activityShown';
import { focusText, openedText, pressedText, waterText } from '@/domain/presence';

describe('rewording the log', () => {
  it('knows every sentence the app stores', () => {
    const still = { running: false, mode: 'focus' as const }, on = { running: true, mode: 'focus' as const };
    const rest = { running: false, mode: 'break' as const }, resting = { running: true, mode: 'break' as const };
    const stored = [
      enteredText(true), enteredText(false), createdText('A'), deletedText('A'), commentedText('A'), statusChangeText('A', 'todo', 'done'),
      openedText('Water'), pressedText('Save', 'Tasks'), waterText(1, 2), waterText(2, 1), waterText(2, 0),
      focusText(still, on), focusText(on, still), focusText(rest, resting), focusText(resting, rest), focusText(on, rest), focusText(rest, still),
    ];
    // Titles and labels are the person's own words, so only the English around them must be gone.
    for (const sentence of stored) expect(reword(sentence!), sentence!).not.toMatch(/\b(Opened|Added|Deleted|Commented|Moved|Pressed|Drank|Took|Water|Started|Stopped|Finished|Left|Entered)\b/);
  });

  it('leaves what it does not know as it is', () => {
    expect(reword('Something new')).toBe('Something new');
  });
});
