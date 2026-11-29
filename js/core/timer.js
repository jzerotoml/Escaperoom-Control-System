export const TIMER_STATUS = Object.freeze({
  IDLE: "idle",
  RUNNING: "running",
  PAUSED: "paused",
  FINISHED: "finished"
});

export function normalizeDurationMinutes(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) throw new RangeError("La duración debe ser un número.");
  const seconds = Math.round(number * 60);
  if (seconds < 1 || seconds > 24 * 60 * 60) {
    throw new RangeError("La duración debe estar entre 1 minuto y 24 horas.");
  }
  return seconds * 1000;
}

export function remainingAt(state, now = Date.now()) {
  if (state.status === TIMER_STATUS.RUNNING && Number.isFinite(state.endAt)) {
    return Math.max(0, state.endAt - now);
  }
  if (typeof state.remainingMs === "number") return Math.max(0, state.remainingMs);
  return Math.max(0, state.initialDurationMs || 0);
}

export function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return [hours, minutes, seconds].map(value => String(value).padStart(2, "0")).join(":");
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
