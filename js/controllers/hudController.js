import { loadState } from "../core/storage.js";
import { advanceState, isNewerState, createInitialState } from "../core/gameState.js";
import { formatTime, remainingAt, TIMER_STATUS } from "../core/timer.js";
import { StateChannel } from "../core/communication.js";
import { applyTheme, loadJson } from "../core/config.js";
import { OverlayController } from "../events/overlayController.js";
import { getResource, createObjectUrl, revokeObjectUrl } from "../core/mediaStorage.js";
import { loadFragmentState, saveFragmentState } from "../media/fragmentState.js";

const timeDisplay = document.querySelector("#timeDisplay");
const stateDisplay = document.querySelector("#stateDisplay");
const progressBar = document.querySelector("#progressBar");
const progressText = document.querySelector("#progressText");
const fullscreenButton = document.querySelector("#fullscreenButton");
const fragmentCount = document.querySelector("#fragmentHudCount");
const fragmentSegments = document.querySelector("#fragmentHudSegments");
const hudVideo = document.querySelector("#hudVideo");
let state = loadState() || createInitialState();
let hasAdmin = false;
const overlay = new OverlayController();
let hudVideoUrl = null;
let fakeCountdown = null;
let realTimeLabel = null;

function renderFragments() {
  const fragments = loadFragmentState();
  fragmentCount.textContent = `${fragments.current} / ${fragments.total}`;
  fragmentSegments.style.setProperty("--fragment-count", String(fragments.total));
  fragmentSegments.replaceChildren();
  for (let index = 0; index < fragments.total; index += 1) {
    const segment = document.createElement("span");
    segment.className = index < fragments.current ? "is-filled" : "";
    fragmentSegments.append(segment);
  }
}

renderFragments();

async function startHudVideo(resourceId, volume = 0.8) {
  try {
    const record = await getResource(resourceId);
    if (!record) throw new Error("El vídeo no existe.");
    if (hudVideoUrl) revokeObjectUrl(hudVideoUrl);
    hudVideoUrl = createObjectUrl(record);
    const eventOverlay = document.querySelector("#eventOverlay");
    document.querySelector("#eventOverlayStatus").textContent = "INTERVENCIÓN EN CURSO";
    document.querySelector("#eventOverlayTitle").textContent = record.name || "Vídeo";
    document.querySelector("#eventOverlayMessage").textContent = "";
    eventOverlay.hidden = false;
    eventOverlay.classList.add("is-video");
    hudVideo.src = hudVideoUrl;
    hudVideo.volume = Math.max(0, Math.min(1, Number(volume)));
    hudVideo.onended = () => {
      stopHudVideo();
      channel.post({ type: "MEDIA_VIDEO_ENDED" });
    };
    hudVideo.onerror = () => stopHudVideo();
    await hudVideo.play();
  } catch {
    stopHudVideo();
  }
}

function stopHudVideo() {
  hudVideo.pause();
  hudVideo.removeAttribute("src");
  hudVideo.load();
  if (hudVideoUrl) revokeObjectUrl(hudVideoUrl);
  hudVideoUrl = null;
  const eventOverlay = document.querySelector("#eventOverlay");
  eventOverlay.hidden = true;
  eventOverlay.classList.remove("is-video");
  document.querySelector("#eventOverlayTitle").textContent = "";
  document.querySelector("#eventOverlayMessage").textContent = "";
  document.querySelector("#eventOverlayStatus").textContent = "";
}

loadJson("./config/theme.json")
  .then(applyTheme)
  .catch(() => {});

function render(now = Date.now()) {
  const displayed = advanceState({ ...state, remainingMs: remainingAt(state, now) }, now);
  state = isNewerState(displayed, state) ? state : state;

  const remainingMs = remainingAt(displayed, now);
  const total = Math.max(1, displayed.initialDurationMs);
  const percent = Math.max(0, Math.min(100, ((total - remainingMs) / total) * 100));
  if (fakeCountdown) {
    const secondsLeft = Math.max(0, Math.ceil((fakeCountdown.endAt - now) / 1000));
    if (secondsLeft === 0) {
      fakeCountdown = null;
      timeDisplay.textContent = formatTime(remainingMs);
    } else {
      const elapsedRatio = 1 - secondsLeft / fakeCountdown.durationSeconds;
      const fakeRemaining = Math.max(0, fakeCountdown.startSeconds - Math.floor(fakeCountdown.startSeconds * elapsedRatio));
      timeDisplay.textContent = formatTime(fakeRemaining * 1000);
    }
  } else {
    timeDisplay.textContent = formatTime(remainingMs);
  }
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
    } else if (message.type === "EVENT_START") {
      overlay.show(message.event, message.executionId);
    } else if (message.type === "EVENT_FINISH" || message.type === "EVENT_CANCEL") {
      overlay.restore(message.reason, message.executionId);
    } else if (message.type === "FRAGMENT_STATE") {
      if (message.state) saveFragmentState(message.state);
      renderFragments();
    } else if (message.type === "FAKE_COUNTDOWN_START") {
      const [minutes, seconds] = String(message.time || "05:00").split(":").map(Number);
      fakeCountdown = {
        startSeconds: Math.max(0, (minutes * 60 || 0) + (seconds || 0)),
        durationSeconds: Math.max(1, Number(message.durationSeconds) || 10),
        endAt: Date.now() + Math.max(1, Number(message.durationSeconds) || 10) * 1000
      };
      render();
    } else if (message.type === "FAKE_COUNTDOWN_CANCEL" || message.type === "FAKE_COUNTDOWN_FINISH") {
      fakeCountdown = null;
      render();
    } else if (message.type === "VISUAL_EFFECT_START") {
      const durationMs = Math.max(1000, Number(message.durationSeconds) * 1000 || 10000);
      document.body.className = document.body.className
        .split(" ")
        .filter(name => !name.startsWith("is-effect-"))
        .join(" ");
      document.body.classList.add(`is-effect-${message.effect}`);
      window.clearTimeout(window.nemesisEffectTimeout);
      window.nemesisEffectTimeout = window.setTimeout(() => {
        document.body.classList.remove(`is-effect-${message.effect}`);
      }, durationMs);
    } else if (message.type === "VISUAL_EFFECT_CANCEL" || message.type === "EMERGENCY_RESTORE") {
      window.clearTimeout(window.nemesisEffectTimeout);
      document.querySelectorAll("body")[0].className = document.querySelectorAll("body")[0].className
        .split(" ")
        .filter(name => !name.startsWith("is-effect-"))
        .join(" ");
      document.body.classList.remove("is-final-victory", "is-final-defeat");
      stopHudVideo();
      overlay.restore("cancelled");
      fakeCountdown = null;
      render();
    } else if (message.type === "MEDIA_VIDEO_START") {
      startHudVideo(message.resourceId, message.volume);
    } else if (message.type === "MEDIA_VIDEO_CANCEL") {
      stopHudVideo();
    } else if (message.type === "MEDIA_UNLOCK_VIDEO") {
      if (hudVideo.src) hudVideo.play().catch(() => {});
    } else if (message.type === "MEDIA_VOLUME") {
      if (message.channel === "video") hudVideo.volume = Math.max(0, Math.min(1, Number(message.volume)));
    } else if (message.type === "MEDIA_MUTE_ALL") {
      hudVideo.muted = Boolean(message.muted);
    } else if (message.type === "FINAL_SEQUENCE") {
      stopHudVideo();
      fakeCountdown = null;
      overlay.restore("cancelled");
      document.body.classList.toggle("is-final-victory", message.sequence === "victory");
      document.body.classList.toggle("is-final-defeat", message.sequence === "defeat");
      document.querySelector("#eventOverlayTitle").textContent =
        message.sequence === "victory" ? "SISTEMA DESACTIVADO" : "SISTEMA EN FALLA";
      document.querySelector("#eventOverlayMessage").textContent =
        message.sequence === "victory" ? "CÓDIGO COMPLETADO" : "ACCESO DENEGADO";
      document.querySelector("#eventOverlayStatus").textContent =
        message.sequence === "victory" ? "VICTORIA" : "DERROTA";
      document.querySelector("#eventOverlay").hidden = false;
      if (message.resourceId) startHudVideo(message.resourceId, 0.8);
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
