import { describe, expect, it } from 'vitest';
import { dialAngle } from '@/ui/dialAngle';

describe('dialAngle', () => {
  const session = 25 * 60;
  it('goes round once over the whole session', () => {
    expect(dialAngle(0, session)).toBe(0);
    expect(dialAngle(session / 4, session)).toBe(90);
    expect(dialAngle(session, session)).toBe(360);
  });
  it('counts seconds in overtime, from 12, without going back', () => {
    expect(dialAngle(session + 15, session)).toBe(450);
    expect(dialAngle(session + 60, session)).toBe(720);
  });
  it('counts seconds when the session length is unknown', () => {
    expect(dialAngle(15, 0)).toBe(90);
  });
});
