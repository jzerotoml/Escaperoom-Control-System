import { loadState } from "../core/storage.js";
import { advanceState, isNewerState, createInitialState } from "../core/gameState.js";
import { formatTime, remainingAt, TIMER_STATUS } from "../core/timer.js";
import { StateChannel } from "../core/communication.js";

const timeDisplay = document.querySelector("#timeDisplay");
const stateDisplay = document.querySelector("#stateDisplay");
const progressBar = document.querySelector("#progressBar");
const progressText = document.querySelector("#progressText");
const stateHeader = document.querySelector("#stateHeader");
const connectionIndicator = document.querySelector("#connectionIndicator");
const fullscreenButton = document.querySelector("#fullscreenButton");
let state = loadState() || createInitialState();
let hasAdmin = false;

function render(now = Date.now()) {
  const displayed = advanceState({ ...state, remainingMs: remainingAt(state, now) }, now);
  state = isNewerState(displayed, state) ? state : state;

  const remainingMs = remainingAt(displayed, now);
  const total = Math.max(1, displayed.initialDurationMs);
  const percent = Math.max(0, Math.min(100, remainingMs / total * 100));
  timeDisplay.textContent = formatTime(remainingMs);
  progressBar.style.width = `${percent}%`;
  progressBar.setAttribute("aria-valuenow", String(Math.round(percent)));
  progressText.textContent = `${Math.round(percent)}%`;

  document.body.classList.toggle("is-critical", remainingMs > 0 && remainingMs <= 60_000);
  document.body.classList.toggle("is-finished", displayed.status === TIMER_STATUS.FINISHED);

  if (displayed.status === TIMER_STATUS.RUNNING) {
    stateDisplay.textContent = "Partida en curso";
    stateHeader.textContent = "ACTIVO";
  } else if (displayed.status === TIMER_STATUS.PAUSED) {
    stateDisplay.textContent = "Tiempo en pausa";
    stateHeader.textContent = "PAUSA";
  } else if (displayed.status === TIMER_STATUS.FINISHED) {
    stateDisplay.textContent = "TIEMPO AGOTADO";
    stateHeader.textContent = "FINALIZADO";
  } else {
    stateDisplay.textContent = hasAdmin ? "Listo para iniciar" : "Esperando al Game Master";
    stateHeader.textContent = hasAdmin ? "LISTO" : "ESPERA";
  }

  connectionIndicator.classList.toggle("is-connected", hasAdmin);
}

const channel = new StateChannel({
  onMessage(message) {
    if (!message || typeof message !== "object") return;
    if (message.type === "STATE") {
      if (isNewerState(message.state, state) || state.status === TIMER_STATUS.FINISHED) {
        state = message.state;
      }
      hasAdmin = true;
      render();
    } else if (message.type === "STATE_REQUEST") {
      if (loadState()) channel.post({ type: "STATE", state: loadState() });
    } else if (message.type === "ADMIN_PRESENT") {
      hasAdmin = true;
      render();
    }
  }
});

channel.post({ type: "STATE_REQUEST" });
channel.post({ type: "HUD_PRESENT" });
setInterval(() => render(), 250);
render();

fullscreenButton.addEventListener("click", () => {
  if (document.fullscreenElement) return;
  document.documentElement.requestFullscreen?.().catch(() => {});
});
