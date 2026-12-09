export const SPREAD_OPEN_MS = 1500;
export const SPREAD_CLOSE_MS = 2200;

export interface SpreadTransitionState {
  spread: number;
  spreadT: number;
  spreadFrom: number;
  spreadGoal: number;
  spreadStartedAt: number;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Advance the tree gather animation from wall-clock time, independent of frame rate. */
export function advanceSpread(state: SpreadTransitionState, nowMs: number): void {
  if (Math.abs(state.spreadGoal - state.spreadT) > 1e-6) {
    state.spreadFrom = state.spread;
    state.spreadGoal = state.spreadT;
    state.spreadStartedAt = nowMs;
  }
  if (state.spread === state.spreadGoal) return;

  const duration = state.spreadGoal > state.spreadFrom ? SPREAD_OPEN_MS : SPREAD_CLOSE_MS;
  const progress = clamp01((nowMs - state.spreadStartedAt) / duration);
  const eased = progress * progress * (3 - 2 * progress);
  state.spread = state.spreadFrom + (state.spreadGoal - state.spreadFrom) * eased;
  if (progress === 1) state.spread = state.spreadGoal;
}
