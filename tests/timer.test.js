import assert from "node:assert/strict";
import test from "node:test";
import {
  formatTime,
  normalizeDurationMinutes,
  remainingAt,
  TIMER_STATUS
} from "../js/core/timer.js";
import {
  advanceState,
  createInitialState,
  isNewerState
} from "../js/core/gameState.js";

test("normaliza duración válida y rechaza límites", () => {
  assert.equal(normalizeDurationMinutes("45"), 45 * 60 * 1000);
  assert.throws(() => normalizeDurationMinutes("0"), RangeError);
  assert.throws(() => normalizeDurationMinutes("1441"), RangeError);
  assert.throws(() => normalizeDurationMinutes("abc"), RangeError);
});

test("formatea MM:SS y horas", () => {
  assert.equal(formatTime(45 * 60 * 1000), "45:00");
  assert.equal(formatTime(61 * 1000), "01:01");
  assert.equal(formatTime(3661000), "01:01:01");
  assert.equal(formatTime(-100), "00:00");
});

test("calcula desde plazo absoluto y evita negativos", () => {
  const now = 10_000;
  const state = {
    status: TIMER_STATUS.RUNNING,
    initialDurationMs: 60_000,
    remainingMs: 60_000,
    endAt: now + 30_000
  };
  assert.equal(remainingAt(state, now + 10_000), 20_000);
  assert.equal(remainingAt(state, now + 40_000), 0);
});

test("pausar conserva tiempo y reanudar aplica nuevo plazo", () => {
  const started = createInitialState(60_000);
  const running = {
    ...started,
    status: TIMER_STATUS.RUNNING,
    endAt: 20_000,
    remainingMs: 60_000
  };
  const paused = { ...running, status: TIMER_STATUS.PAUSED, remainingMs: 10_000, endAt: null };
  assert.equal(remainingAt(paused, 100_000), 10_000);
  const resumed = { ...paused, status: TIMER_STATUS.RUNNING, endAt: 110_000 };
  assert.equal(remainingAt(resumed, 105_000), 5_000);
});

test("avanza a terminado al llegar a cero una sola vez", () => {
  const now = 10_000;
  const running = {
    ...createInitialState(1000),
    status: TIMER_STATUS.RUNNING,
    endAt: now
  };
  const finished = advanceState(running, now);
  assert.equal(finished.status, TIMER_STATUS.FINISHED);
  assert.equal(finished.remainingMs, 0);
  assert.equal(finished.endAt, null);
  assert.equal(finished.revision, running.revision + 1);
  assert.equal(advanceState(finished, now + 100).revision, finished.revision);
});

test("ignora revisiones antiguas", () => {
  const current = createInitialState();
  const old = { ...current, revision: -1 };
  const newer = { ...current, revision: 1 };
  assert.equal(isNewerState(old, current), false);
  assert.equal(isNewerState(newer, current), true);
});
