import { describe, expect, it } from 'vitest';
import {
  advanceSpread,
  SPREAD_CLOSE_MS,
  SPREAD_OPEN_MS,
  type SpreadTransitionState,
} from './spreadTransition';

function state(): SpreadTransitionState {
  return {
    spread: 0,
    spreadT: 0,
    spreadFrom: 0,
    spreadGoal: 0,
    spreadStartedAt: 0,
  };
}

describe('spread transition timing', () => {
  it('opens in 1.5 seconds', () => {
    const s = state();
    s.spreadT = 1;
    advanceSpread(s, 10_000);
    expect(s.spread).toBe(0);
    advanceSpread(s, 10_000 + SPREAD_OPEN_MS / 2);
    expect(s.spread).toBeCloseTo(0.5);
    advanceSpread(s, 10_000 + SPREAD_OPEN_MS);
    expect(s.spread).toBe(1);
  });

  it('closes in 2.2 seconds', () => {
    const s = state();
    s.spread = 1;
    s.spreadFrom = 1;
    s.spreadGoal = 1;
    s.spreadT = 0;
    advanceSpread(s, 20_000);
    advanceSpread(s, 20_000 + SPREAD_CLOSE_MS / 2);
    expect(s.spread).toBeCloseTo(0.5);
    advanceSpread(s, 20_000 + SPREAD_CLOSE_MS);
    expect(s.spread).toBe(0);
  });

  it('reverses smoothly from the current position', () => {
    const s = state();
    s.spreadT = 1;
    advanceSpread(s, 0);
    advanceSpread(s, 750);
    expect(s.spread).toBeCloseTo(0.5);

    s.spreadT = 0;
    advanceSpread(s, 800);
    advanceSpread(s, 800 + SPREAD_CLOSE_MS / 2);
    expect(s.spread).toBeCloseTo(0.25);
    advanceSpread(s, 800 + SPREAD_CLOSE_MS);
    expect(s.spread).toBe(0);
  });
});
