// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useHomeWater } from '@/features/home/useHomeWater';

const world = vi.hoisted(() => ({ drink: vi.fn(), shown: 3, open: true, locked: false }));
vi.mock('@/data/useWaterTally', () => ({ useWaterTally: () => ({ phase: { open: world.open, dayKey: 'k' }, shown: world.shown, drink: world.drink }) }));
vi.mock('@/data/useFridayGate', () => ({ useFridayGate: () => ({ friday: world.locked, includedToday: !world.locked }) }));

const press = () => ({ stopPropagation: () => {} }) as React.MouseEvent;
const water = () => renderHook(() => useHomeWater('owner', undefined, new Date('2026-11-09T10:00:00'))).result.current;

beforeEach(() => { world.drink.mockClear(); Object.assign(world, { shown: 3, open: true, locked: false }); });

describe('water from Home', () => {
  it('SPEC 2.4: a Friday not counted takes no glass, and says why', () => {
    world.locked = true;
    const home = water();
    home.addCup(press());
    expect(world.drink).not.toHaveBeenCalled();
    expect(home.closedText).toBe('Include today from the Water page first');
  });
});
