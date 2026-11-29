import { remainingAt, TIMER_STATUS } from "./timer.js";

export const STATE_VERSION = 1;
export const STORAGE_KEY = "escape-room.game-state.v1";

export function createInitialState(initialDurationMs = 45 * 60 * 1000) {
  return {
    version: STATE_VERSION,
    status: TIMER_STATUS.IDLE,
    initialDurationMs,
    remainingMs: initialDurationMs,
    endAt: null,
    revision: 0,
    sessionId: createSessionId(),
    updatedAt: Date.now()
  };
}

export function createSessionId(now = Date.now()) {
  return `session-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function isValidState(state) {
  if (!state || typeof state !== "object") return false;
  if (state.version !== STATE_VERSION) return false;
  if (!Object.values(TIMER_STATUS).includes(state.status)) return false;
  return Number.isFinite(state.initialDurationMs)
    && state.initialDurationMs >= 0
    && Number.isFinite(state.remainingMs)
    && state.remainingMs >= 0
    && Number.isInteger(state.revision)
    && typeof state.sessionId === "string";
}

export function isNewerState(candidate, current) {
  if (!isValidState(candidate)) return false;
  if (!current) return true;
  if (candidate.revision !== current.revision) return candidate.revision > current.revision;
  return candidate.updatedAt > (current.updatedAt || 0);
}

export function advanceState(state, now = Date.now()) {
  if (!isValidState(state)) throw new TypeError("Estado de partida inválido.");
  if (state.status !== TIMER_STATUS.RUNNING) return state;

  const remainingMs = remainingAt(state, now);
  if (remainingMs === 0) {
    return {
      ...state,
      status: TIMER_STATUS.FINISHED,
      remainingMs: 0,
      endAt: null,
      revision: state.revision + 1,
      updatedAt: now
    };
  }
  return { ...state, remainingMs };
}
