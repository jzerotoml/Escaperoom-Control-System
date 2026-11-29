import { createInitialState, advanceState, isNewerState, createSessionId } from "../core/gameState.js";
import { loadState, saveState } from "../core/storage.js";
import { normalizeDurationMinutes, formatTime, remainingAt, TIMER_STATUS } from "../core/timer.js";
import { StateChannel } from "../core/communication.js";

const elements = {
  time: document.querySelector("#timeDisplay"),
  state: document.querySelector("#stateDisplay"),
  warning: document.querySelector("#warningDisplay"),
  start: document.querySelector("#startButton"),
  pause: document.querySelector("#pauseButton"),
  resume: document.querySelector("#resumeButton"),
  reset: document.querySelector("#resetButton"),
  duration: document.querySelector("#durationInput"),
  openHud: document.querySelector("#openHudButton"),
  sessionState: document.querySelector("#sessionState"),
  revision: document.querySelector("#revision"),
  sessionId: document.querySelector("#sessionId")
};

let state = loadState() || createInitialState();
const instanceId = createSessionId();
const startedAt = Date.now();
let canWrite = true;

function publish(nextState) {
  state = advanceState(nextState);
  state.updatedAt = Date.now();
  state.revision = Math.max(state.revision + 1, nextState.revision + 1);
  saveState(state);
  channel.post({ type: "STATE", state });
  render();
}

function setRunningDeadline(durationOverrideMs = null) {
  const durationMs = durationOverrideMs ?? state.initialDurationMs;
  const remainingMs = durationOverrideMs === null ? remainingAt(state) : durationMs;
  const now = Date.now();
  state = {
    ...state,
    status: TIMER_STATUS.RUNNING,
    initialDurationMs: durationMs,
    remainingMs,
    endAt: now + remainingMs,
    revision: state.revision,
    updatedAt: now
  };
  publish(state);
}

function start() {
  if (!canWrite) return;
  if (state.status === TIMER_STATUS.RUNNING) return;
  if (state.status === TIMER_STATUS.PAUSED) {
    resume();
    return;
  }
  if (state.status === TIMER_STATUS.FINISHED) {
    reset(true);
  }
  try {
    const durationMs = normalizeDurationMinutes(elements.duration.value);
    setRunningDeadline(durationMs);
  } catch (error) {
    elements.warning.textContent = error.message;
  }
}

function pause() {
  if (!canWrite || state.status !== TIMER_STATUS.RUNNING) return;
  const now = Date.now();
  const remainingMs = remainingAt(state, now);
  publish({ ...state, status: TIMER_STATUS.PAUSED, remainingMs, endAt: null, updatedAt: now });
}

function resume() {
  if (!canWrite || state.status !== TIMER_STATUS.PAUSED) return;
  if (state.remainingMs <= 0) {
    publish({ ...state, status: TIMER_STATUS.FINISHED, remainingMs: 0, endAt: null });
    return;
  }
  setRunningDeadline(state.remainingMs);
}

function reset(force = false) {
  if (!canWrite) return;
  if (!force && state.status !== TIMER_STATUS.IDLE && state.status !== TIMER_STATUS.FINISHED) {
    if (!window.confirm("¿Reiniciar la partida durante el tiempo activo?")) return;
  }
  try {
    const durationMs = normalizeDurationMinutes(elements.duration.value);
    state = {
      ...createInitialState(durationMs),
      sessionId: createSessionId(),
      revision: state.revision + 1
    };
    state.updatedAt = Date.now();
    saveState(state);
    channel.post({ type: "STATE", state });
    elements.warning.textContent = "";
    render();
  } catch (error) {
    elements.warning.textContent = error.message;
  }
}

function adjust(seconds) {
  if (!canWrite) return;
  if (state.status === TIMER_STATUS.FINISHED) return;
  const now = Date.now();
  const current = remainingAt(state, now);
  const next = Math.max(0, current + seconds * 1000);
  if (next === 0) {
    publish({ ...state, status: TIMER_STATUS.FINISHED, remainingMs: 0, endAt: null, updatedAt: now });
    return;
  }
  if (state.status === TIMER_STATUS.RUNNING) {
    publish({ ...state, remainingMs: next, endAt: now + next, updatedAt: now });
  } else {
    publish({ ...state, remainingMs: next, endAt: null, updatedAt: now });
  }
}

function render() {
  const now = Date.now();
  const displayState = advanceState(state, now);
  if (displayState !== state && displayState.status === TIMER_STATUS.FINISHED) {
    state = displayState;
    saveState(state);
    channel.post({ type: "STATE", state });
  }

  const remainingMs = remainingAt(displayState, now);
  elements.time.textContent = formatTime(remainingMs);
  elements.sessionState.textContent = displayState.status;
  elements.revision.textContent = String(displayState.revision);
  elements.sessionId.textContent = displayState.sessionId;

  if (displayState.status === TIMER_STATUS.RUNNING) elements.state.textContent = "En marcha";
  else if (displayState.status === TIMER_STATUS.PAUSED) elements.state.textContent = "Pausada";
  else if (displayState.status === TIMER_STATUS.FINISHED) elements.state.textContent = "Tiempo agotado";
  else elements.state.textContent = "Inactiva";

  elements.pause.disabled = !canWrite || displayState.status !== TIMER_STATUS.RUNNING;
  elements.resume.disabled = !canWrite || displayState.status !== TIMER_STATUS.PAUSED;
  elements.start.disabled = !canWrite || displayState.status === TIMER_STATUS.RUNNING;
  elements.reset.disabled = !canWrite;
  document.querySelectorAll(".adjust").forEach(button => {
    button.disabled = !canWrite || displayState.status === TIMER_STATUS.FINISHED;
  });
}

const channel = new StateChannel({
  onMessage(message) {
    if (!message || typeof message !== "object") return;
    if (message.type === "STATE_REQUEST") {
      channel.post({ type: "STATE", state });
    } else if (message.type === "STATE" && isNewerState(message.state, state)) {
      state = message.state;
      saveState(state);
      render();
    } else if (message.type === "ADMIN_PRESENT" && message.instanceId !== instanceId) {
      if (message.startedAt > startedAt) {
        canWrite = false;
        elements.warning.textContent = "Hay otro Game Master activo. Esta pestaña quedó en modo lectura.";
      }
      render();
    }
  }
});

elements.start.addEventListener("click", start);
elements.pause.addEventListener("click", pause);
elements.resume.addEventListener("click", resume);
elements.reset.addEventListener("click", () => reset(false));
document.querySelectorAll(".adjust").forEach(button => {
  button.addEventListener("click", () => adjust(Number(button.dataset.seconds)));
});
elements.openHud.addEventListener("click", () => window.open("./index.html", "_blank", "noopener"));
elements.duration.addEventListener("change", () => {
  if (state.status === TIMER_STATUS.IDLE) {
    try {
      const durationMs = normalizeDurationMinutes(elements.duration.value);
      state = { ...state, initialDurationMs: durationMs, remainingMs: durationMs };
      saveState(state);
      render();
    } catch (error) {
      elements.warning.textContent = error.message;
    }
  }
});

channel.post({ type: "ADMIN_PRESENT", instanceId, startedAt });
setInterval(() => {
  const displayState = advanceState(state);
  if (displayState !== state) {
    state = displayState;
    saveState(state);
    channel.post({ type: "STATE", state });
  }
  render();
  channel.post({ type: "ADMIN_PRESENT", instanceId, startedAt });
}, 250);
