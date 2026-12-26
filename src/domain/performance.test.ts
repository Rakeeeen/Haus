import { describe, expect, it } from 'vitest';
import { hardwareOf, isSlow, lightReason, worthTiming, type DeviceFacts } from '@/domain/performance';

const now = new Date('2026-12-25T12:00:00Z');
const intel = (name: string) => `ANGLE (Intel, Intel(R) ${name} Direct3D11 vs_5_0 ps_5_0, D3D11)`;
const facts = (graphics: string | null, cores: number | null = 8, memoryGb: number | null = 8): DeviceFacts => ({ graphics, cores, memoryGb });
const mac = facts('ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)');
const unknown = facts(intel('Iris(R) Xe Graphics'));
const slowAt = (hardware: DeviceFacts, daysAgo: number) => ({ hardware: hardwareOf(hardware), at: now.getTime() - daysAgo * 86_400_000 });

describe('lightReason', () => {
  it('does what was chosen, whatever the device', () => {
    expect(lightReason('full', facts('none'), null, now)).toBeNull();
    expect(lightReason('light', mac, null, now)).toBe('chosen');
  });

  it('goes light on an old Intel chip, however many cores sit beside it', () => {
    expect(lightReason('auto', facts(intel('HD Graphics 4000')), null, now)).toBe('old-graphics');
    expect(lightReason('auto', facts(intel('HD Graphics')), null, now)).toBe('old-graphics');
  });

  it('leaves newer Intel chips to be measured', () => {
    for (const name of ['HD Graphics 630', 'HD Graphics P530', 'UHD Graphics', 'UHD Graphics 620']) {
      expect(lightReason('auto', facts(intel(name)), null, now)).toBeNull();
    }
  });

  it('goes light with no graphics card, or with little to run on', () => {
    expect(lightReason('auto', facts('none'), null, now)).toBe('no-graphics');
    expect(lightReason('auto', facts('Google SwiftShader'), null, now)).toBe('no-graphics');
    expect(lightReason('auto', facts(null, 2, null), null, now)).toBe('weak');
    expect(lightReason('auto', facts(null, 4, 4), null, now)).toBe('weak');
    expect(lightReason('auto', facts(null, 4, null), null, now)).toBeNull();
  });

  it('never judges an Apple device', () => {
    expect(lightReason('auto', { ...mac, cores: 2 }, null, now)).toBeNull();
    expect(worthTiming('auto', mac, null, now)).toBe(false);
  });

  it('remembers a slow device for a month, and only while its hardware is the same', () => {
    expect(lightReason('auto', unknown, slowAt(unknown, 1), now)).toBe('slow');
    expect(lightReason('auto', unknown, slowAt(unknown, 31), now)).toBeNull();
    expect(lightReason('auto', { ...unknown, memoryGb: 16 }, slowAt(unknown, 1), now)).toBeNull();
  });
});

describe('worthTiming', () => {
  it('times only a device running in full by its own judgement', () => {
    expect(worthTiming('auto', unknown, null, now)).toBe(true);
    expect(worthTiming('full', unknown, null, now)).toBe(false);
    expect(worthTiming('auto', unknown, slowAt(unknown, 1), now)).toBe(false);
  });
});

describe('isSlow', () => {
  it('needs a fifth of the frames to be late', () => {
    expect(isSlow(Array(100).fill(16))).toBe(false);
    expect(isSlow([...Array(70).fill(16), ...Array(30).fill(50)])).toBe(true);
  });

  it('says nothing from too few frames', () => {
    expect(isSlow(Array(10).fill(200))).toBe(false);
  });
});
