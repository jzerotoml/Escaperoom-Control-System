import { createInitialState, advanceState, isNewerState, createSessionId } from "../core/gameState.js";
import { loadState, saveState } from "../core/storage.js";
import { normalizeDurationMinutes, formatTime, remainingAt, TIMER_STATUS } from "../core/timer.js";
import { StateChannel } from "../core/communication.js";
import { applyTheme, loadJson, validateEventCatalog } from "../core/config.js";
import { EventManager } from "../events/eventManager.js";
import { messageHandler } from "../events/handlers/messageHandler.js";
import { optionalMediaHandlers } from "../events/handlers/optionalMediaHandlers.js";
import { clearResources, createObjectUrl, deleteResource, getResource, listResources, putResource, revokeObjectUrl } from "../core/mediaStorage.js";
import { AudioManager } from "../media/audioManager.js";
import { LibraryController } from "../media/libraryController.js";
import { loadFragmentState, saveFragmentState } from "../media/fragmentState.js";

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
  sessionId: document.querySelector("#sessionId"),
  eventMode: document.querySelector("#eventMode"),
  eventCatalog: document.querySelector("#eventCatalog"),
  eventStatus: document.querySelector("#eventStatus"),
  startEvent: document.querySelector("#startEventButton"),
  finishEvent: document.querySelector("#finishEventButton"),
  cancelEvent: document.querySelector("#cancelEventButton"),
  fragmentCount: document.querySelector("#fragmentCount"),
  fragmentTotal: document.querySelector("#fragmentTotal"),
  fragmentSegments: document.querySelector("#fragmentSegments"),
  fragmentPlus: document.querySelector("#fragmentPlus"),
  fragmentMinus: document.querySelector("#fragmentMinus"),
  ambientSlot: document.querySelector("#ambientSlot"),
  ambientPlay: document.querySelector("#ambientPlay"),
  ambientPause: document.querySelector("#ambientPause"),
  ambientStop: document.querySelector("#ambientStop"),
  ambientMute: document.querySelector("#ambientMute"),
  ambientLoop: document.querySelector("#ambientLoop"),
  volumeAmbient: document.querySelector("#volumeAmbient"),
  volumeVoice: document.querySelector("#volumeVoice"),
  volumeSfx: document.querySelector("#volumeSfx"),
  volumeVideo: document.querySelector("#volumeVideo"),
  enableAudio: document.querySelector("#enableAudioButton"),
  enableVideo: document.querySelector("#enableVideoButton"),
  audioStatus: document.querySelector("#audioStatus"),
  effectDuration: document.querySelector("#effectDuration"),
  fakeTime: document.querySelector("#fakeTime"),
  fakeDuration: document.querySelector("#fakeDuration")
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
    const fragmentState = loadFragmentState();
    saveFragmentState({ ...fragmentState, current: 0 });
    channel.post({ type: "FRAGMENT_STATE", state: saveFragmentState({ ...fragmentState, current: 0 }) });
    state.updatedAt = Date.now();
    saveState(state);
    channel.post({ type: "STATE", state });
    channel.post({ type: "EMERGENCY_RESTORE" });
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
    window.dispatchEvent(new CustomEvent("nemesis-media-message", { detail: message }));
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

const EVENT_MODE_KEY = "escape-room.event-mode.v1";
let eventCatalog = [];
let eventMode = localStorage.getItem(EVENT_MODE_KEY) || "classic";

const eventManager = new EventManager({
  onChange(change) {
    if (change.status === "active") {
      elements.eventStatus.textContent = `Activa: ${change.execution.event.name}`;
      elements.eventStatus.className = "event-status is-active";
      elements.finishEvent.disabled = false;
      elements.cancelEvent.disabled = false;
    } else if (change.status === "error") {
      elements.eventStatus.textContent = change.message;
      elements.eventStatus.className = "event-status is-error";
      updateEventButtons();
    } else {
      elements.eventStatus.textContent =
        change.reason === "timeout" ? "Intervención finalizada por límite de tiempo" : "Sin intervención activa";
      elements.eventStatus.className = "event-status";
      elements.finishEvent.disabled = true;
      elements.cancelEvent.disabled = true;
      updateEventButtons();
    }
  }
});

eventManager.register("message", messageHandler);
Object.entries(optionalMediaHandlers).forEach(([type, handler]) => eventManager.register(type, handler));

function updateEventButtons() {
  const hasEvent = Boolean(eventCatalog.find(event => event.id === elements.eventCatalog.value));
  elements.startEvent.disabled =
    !canWrite ||
    eventMode !== "immersive" ||
    Boolean(eventManager.active) ||
    !hasEvent;
  elements.eventCatalog.disabled = Boolean(eventManager.active);
  elements.eventMode.disabled = Boolean(eventManager.active);
  elements.finishEvent.disabled = !eventManager.active;
  elements.cancelEvent.disabled = !eventManager.active;
}

async function loadPhaseTwoConfig() {
  try {
    const [game, theme, events] = await Promise.all([
      loadJson("./config/game.json"),
      loadJson("./config/theme.json"),
      loadJson("./config/events.json")
    ]);
    applyTheme(theme);

    const validated = validateEventCatalog(events);
    if (validated.error) {
      elements.eventStatus.textContent = validated.error;
      elements.eventStatus.className = "event-status is-error";
      eventCatalog = [];
    } else {
      eventCatalog = validated.events.filter(event => event.enabled);
    }

    elements.eventCatalog.replaceChildren();
    for (const event of eventCatalog) {
      const option = document.createElement("option");
      option.value = event.id;
      option.textContent = event.name;
      elements.eventCatalog.append(option);
    }

    if (!eventCatalog.length) {
      const option = document.createElement("option");
      option.textContent = "Sin eventos habilitados";
      option.value = "";
      elements.eventCatalog.append(option);
    }

    if (!["classic", "immersive"].includes(eventMode)) eventMode = game.mode || "classic";
    elements.eventMode.value = eventMode;
  } catch (error) {
    elements.eventStatus.textContent = "Configuración opcional no disponible.";
    elements.eventStatus.className = "event-status";
  }
  updateEventButtons();
}

elements.eventMode.addEventListener("change", () => {
  eventMode = elements.eventMode.value;
  localStorage.setItem(EVENT_MODE_KEY, eventMode);
  elements.eventStatus.textContent =
    eventMode === "classic"
      ? "Modo clásico: eventos opcionales desactivados"
      : "Modo inmersivo: catálogo disponible";
  elements.eventStatus.className = "event-status";
  updateEventButtons();
});

elements.eventCatalog.addEventListener("change", updateEventButtons);

elements.startEvent.addEventListener("click", async () => {
  if (eventMode !== "immersive") return;
  const event = eventCatalog.find(candidate => candidate.id === elements.eventCatalog.value);
  if (!event) return;
  await eventManager.start(event, { channel });
  updateEventButtons();
});

elements.finishEvent.addEventListener("click", async () => {
  await eventManager.finish(undefined, "finished");
});

elements.cancelEvent.addEventListener("click", async () => {
  await eventManager.cancel("cancelled");
});

function initializeImmersiveFeatures() {
  const audioManager = new AudioManager();
  let ambientUrl = null;
  let activePlaybackUrls = new Set();
  let activeVideoResourceId = null;

  function setStatus(message) {
    elements.audioStatus.textContent = message;
  }

  function addMediaSlot(container, category, accepts, onPlay) {
    const library = new LibraryController({
      category,
      container,
      channel,
      onStatus: setStatus,
      onPlay
    , accepts});
    library.render();
    return library;
  }

  async function playStoredResource(resourceId, channelName, onEnded) {
    const record = await getResource(resourceId);
    if (!record) throw new Error("El recurso no existe.");
    const url = createObjectUrl(record);
    activePlaybackUrls.add(url);
    try {
      await audioManager.playOnce(channelName, url, () => {
        revokeObjectUrl(url);
        activePlaybackUrls.delete(url);
        if (typeof onEnded === "function") onEnded();
      });
      return url;
    } catch (error) {
      revokeObjectUrl(url);
      activePlaybackUrls.delete(url);
      throw error;
    }
  }

  const videoLibrary = addMediaSlot(
    document.querySelector("#videoLibrary"),
    "video",
    "video/*",
    async (slot, record) => {
      if (!record) return;
      activeVideoResourceId = record.id;
      audioManager.duckAmbient(true);
      channel.post({
        type: "MEDIA_VIDEO_START",
        resourceId: record.id,
        name: slot.name,
        volume: audioManager.volume.video
      });
    }
  );

  const voiceLibrary = addMediaSlot(
    document.querySelector("#voiceLibrary"),
    "voice",
    "audio/mpeg,audio/ogg,audio/*",
    async (slot, record) => {
      if (!record) return;
      audioManager.duckAmbient(true);
      try {
        await playStoredResource(record.id, "voice", () => audioManager.duckAmbient(false));
      } catch (error) {
        setStatus(error.message || "No se pudo reproducir la voz.");
      }
    }
  );

  const sfxLibrary = addMediaSlot(
    document.querySelector("#sfxLibrary"),
    "sfx",
    "audio/*",
    async (slot, record) => {
      if (!record) return;
      try {
        await playStoredResource(record.id, "sfx");
      } catch (error) {
        setStatus(error.message || "No se pudo reproducir el efecto.");
      }
    }
  );

  const victoryLibrary = addMediaSlot(
    document.querySelector("#victoryLibrary"),
    "victory",
    "video/*,audio/*",
    () => {}
  );
  const defeatLibrary = addMediaSlot(
    document.querySelector("#defeatLibrary"),
    "defeat",
    "video/*,audio/*",
    () => {}
  );
  victoryLibrary.addSlot({ id: "nemesis-victory-resource", name: "Victoria" });
  defeatLibrary.addSlot({ id: "nemesis-defeat-resource", name: "Derrota" });

  document.querySelector("#addVideoButton").addEventListener("click", () => videoLibrary.addSlot());
  document.querySelector("#addVoiceButton").addEventListener("click", () => voiceLibrary.addSlot());
  document.querySelector("#addSfxButton").addEventListener("click", () => sfxLibrary.addSlot());

  async function randomAvailable(library) {
    const available = await library.getAvailable();
    if (!available.length) {
      setStatus("No existen recursos disponibles.");
      return null;
    }
    return available[Math.floor(Math.random() * available.length)];
  }

  document.querySelector("#randomVideoButton").addEventListener("click", async () => {
    const selected = await randomAvailable(videoLibrary);
    if (!selected) return;
    activeVideoResourceId = selected.record.id;
    audioManager.duckAmbient(true);
    channel.post({
      type: "MEDIA_VIDEO_START",
      resourceId: selected.record.id,
      name: selected.slot.name,
      volume: audioManager.volume.video
    });
  });

  document.querySelector("#randomVoiceButton").addEventListener("click", async () => {
    const selected = await randomAvailable(voiceLibrary);
    if (!selected) return;
    audioManager.duckAmbient(true);
    try {
      await playStoredResource(selected.record.id, "voice", () => audioManager.duckAmbient(false));
    } catch (error) {
      setStatus(error.message || "No se pudo reproducir la voz.");
    }
  });

  document.querySelector("#randomSfxButton").addEventListener("click", async () => {
    const selected = await randomAvailable(sfxLibrary);
    if (!selected) return;
    try {
      await playStoredResource(selected.record.id, "sfx");
    } catch (error) {
      setStatus(error.message || "No se pudo reproducir el efecto.");
    }
  });

  document.querySelector("#randomSpecialButton").addEventListener("click", async () => {
    if (!eventCatalog.length) {
      document.querySelector("#randomStatus").textContent = "No existen eventos especiales disponibles.";
      return;
    }
    const event = eventCatalog[Math.floor(Math.random() * eventCatalog.length)];
    if (eventMode !== "immersive") {
      document.querySelector("#randomStatus").textContent = "Activa el modo inmersivo para usar eventos especiales.";
      return;
    }
    await eventManager.start(event, { channel });
  });

  const ambientId = "nemesis-ambient-resource";
  async function renderAmbient() {
    const record = await getResource(ambientId).catch(() => null);
    elements.ambientSlot.replaceChildren();

    const name = document.createElement("input");
    name.className = "media-slot__name";
    name.value = record?.name || "";
    name.placeholder = "Nombre de pista ambiental";

    const meta = document.createElement("span");
    meta.className = "media-slot__meta";
    meta.textContent = record ? `${record.fileName} · ${formatSize(record.size)}` : "Sin pista cargada";

    const file = document.createElement("input");
    file.type = "file";
    file.accept = "audio/*";
    file.className = "media-slot__file";

    const load = document.createElement("button");
    load.type = "button";
    load.className = "button";
    load.textContent = record ? "Reemplazar" : "Cargar";
    load.addEventListener("click", () => file.click());

    file.addEventListener("change", async () => {
      const selected = file.files?.[0];
      if (!selected) return;
      try {
        const record = await putResource(ambientId, "ambient", name.value || selected.name, selected);
        if (ambientUrl) revokeObjectUrl(ambientUrl);
        ambientUrl = createObjectUrl(record);
        audioManager.setAmbientUrl(ambientUrl);
        elements.ambientPlay.disabled = false;
        elements.ambientPause.disabled = false;
        elements.ambientStop.disabled = false;
        setStatus("Pista ambiental cargada.");
        await renderAmbient();
      } catch (error) {
        setStatus(error.message || "No se pudo cargar la pista ambiental.");
      }
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button";
    remove.textContent = "Eliminar";
    remove.disabled = !record;
    remove.addEventListener("click", async () => {
      try {
        audioManager.stopAmbient();
        await deleteResource(ambientId);
        if (ambientUrl) revokeObjectUrl(ambientUrl);
        ambientUrl = null;
        audioManager.setAmbientUrl("");
        elements.ambientPlay.disabled = true;
        elements.ambientPause.disabled = true;
        elements.ambientStop.disabled = true;
        setStatus("Pista ambiental eliminada.");
        await renderAmbient();
      } catch (error) {
        setStatus(error.message || "No se pudo eliminar la pista ambiental.");
      }
    });

    elements.ambientSlot.append(name, meta, file, load, remove);
  }

  function formatSize(size) {
    if (!size) return "0 KB";
    if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  renderAmbient();

  elements.ambientPlay.addEventListener("click", async () => {
    try {
      await audioManager.playAmbient();
    } catch (error) {
      setStatus("Habilita el audio manualmente antes de reproducir.");
    }
  });
  elements.ambientPause.addEventListener("click", () => audioManager.pauseAmbient());
  elements.ambientStop.addEventListener("click", () => audioManager.stopAmbient());
  elements.ambientMute.addEventListener("click", () => {
    const muted = !audioManager.ambient.muted;
    audioManager.muteAmbient(muted);
    elements.ambientMute.textContent = muted ? "Activar sonido" : "Silenciar";
  });
  elements.ambientLoop.addEventListener("change", () => {
    audioManager.setAmbientLoop(elements.ambientLoop.checked);
  });

  elements.enableAudio.addEventListener("click", async () => {
    if (ambientUrl) {
      try {
        await audioManager.playAmbient();
        audioManager.pauseAmbient();
      } catch {}
    }
    channel.post({ type: "MEDIA_UNLOCK_AUDIO" });
    setStatus("Audio habilitado mediante gesto manual.");
  });
  elements.enableVideo.addEventListener("click", () => {
    channel.post({ type: "MEDIA_UNLOCK_VIDEO" });
    setStatus("Vídeo habilitado en el HUD.");
  });

  const volumeBindings = [
    ["ambient", elements.volumeAmbient],
    ["voice", elements.volumeVoice],
    ["sfx", elements.volumeSfx],
    ["video", elements.volumeVideo]
  ];
  for (const [channelName, input] of volumeBindings) {
    const saved = Number(localStorage.getItem(`nemesis.volume.${channelName}`));
    if (Number.isFinite(saved) && saved >= 0 && saved <= 100) input.value = String(saved);
    audioManager.setVolume(channelName, Number(input.value) / 100);
    input.addEventListener("input", () => {
      audioManager.setVolume(channelName, Number(input.value) / 100);
      localStorage.setItem(`nemesis.volume.${channelName}`, input.value);
      if (channelName === "video") {
        channel.post({ type: "MEDIA_VOLUME", channel: "video", volume: Number(input.value) / 100 });
      }
    });
  }

  let fragmentState = loadFragmentState();
  elements.fragmentTotal.value = String(fragmentState.total);

  function renderFragments() {
    fragmentState = normalizeFragmentView(fragmentState);
    fragmentState = saveFragmentState(fragmentState);
    elements.fragmentCount.textContent = `${fragmentState.current} / ${fragmentState.total}`;
    elements.fragmentSegments.style.setProperty("--fragment-count", String(fragmentState.total));
    elements.fragmentSegments.replaceChildren();
    for (let index = 0; index < fragmentState.total; index += 1) {
      const segment = document.createElement("span");
      segment.className = index < fragmentState.current ? "is-filled" : "";
      elements.fragmentSegments.append(segment);
    }
    channel.post({ type: "FRAGMENT_STATE", state: fragmentState });
  }

  function normalizeFragmentView(state) {
    const total = Math.max(1, Math.floor(Number(state.total) || 1));
    const current = Math.min(total, Math.max(0, Math.floor(Number(state.current) || 0)));
    return { current, total };
  }

  elements.fragmentPlus.addEventListener("click", () => {
    if (fragmentState.current < fragmentState.total) fragmentState.current += 1;
    renderFragments();
  });
  elements.fragmentMinus.addEventListener("click", () => {
    if (fragmentState.current > 0) fragmentState.current -= 1;
    renderFragments();
  });
  elements.fragmentTotal.addEventListener("change", () => {
    fragmentState = normalizeFragmentView({
      current: fragmentState.current,
      total: Number(elements.fragmentTotal.value)
    });
    elements.fragmentTotal.value = String(fragmentState.total);
    renderFragments();
  });
  renderFragments();

  document.querySelectorAll(".effect-button").forEach(button => {
    button.addEventListener("click", () => {
      channel.post({
        type: "VISUAL_EFFECT_START",
        effect: button.dataset.effect,
        durationSeconds: Number(elements.effectDuration.value)
      });
    });
  });
  document.querySelector("#emergencyEffect").addEventListener("click", () => {
    channel.post({
      type: "VISUAL_EFFECT_START",
      effect: "emergency",
      durationSeconds: Number(elements.effectDuration.value)
    });
  });
  document.querySelector("#cancelEffectButton").addEventListener("click", () => {
    channel.post({ type: "VISUAL_EFFECT_CANCEL" });
  });

  document.querySelector("#startFakeButton").addEventListener("click", () => {
    channel.post({
      type: "FAKE_COUNTDOWN_START",
      time: elements.fakeTime.value,
      durationSeconds: Number(elements.fakeDuration.value)
    });
  });
  document.querySelector("#cancelFakeButton").addEventListener("click", () => {
    channel.post({ type: "FAKE_COUNTDOWN_CANCEL" });
  });

  document.querySelector("#cancelVideoButton").addEventListener("click", () => {
    activeVideoResourceId = null;
    audioManager.duckAmbient(false);
    channel.post({ type: "MEDIA_VIDEO_CANCEL" });
  });

  document.querySelector("#restoreHudButton").addEventListener("click", () => {
    channel.post({ type: "EMERGENCY_RESTORE" });
  });

  document.querySelector("#stopMediaButton").addEventListener("click", () => {
    stopAllImmersiveMedia();
  });

  document.querySelector("#muteAllButton").addEventListener("click", () => {
    audioManager.muteAll(true);
    channel.post({ type: "MEDIA_MUTE_ALL", muted: true });
  });

  document.querySelector("#clearMediaButton").addEventListener("click", async () => {
    if (!window.confirm("¿Eliminar todos los recursos multimedia almacenados?")) return;
    stopAllImmersiveMedia();
    try {
      await clearResources();
      localStorage.removeItem("nemesis.library.video");
      localStorage.removeItem("nemesis.library.voice");
      localStorage.removeItem("nemesis.library.sfx");
      localStorage.removeItem("nemesis.library.victory");
      localStorage.removeItem("nemesis.library.defeat");
      setStatus("Biblioteca multimedia eliminada.");
      await videoLibrary.render();
      await voiceLibrary.render();
      await sfxLibrary.render();
      await victoryLibrary.render();
      await defeatLibrary.render();
    } catch (error) {
      setStatus(error.message || "No se pudieron eliminar todos los recursos.");
    }
  });

  function stopAllImmersiveMedia() {
    activeVideoResourceId = null;
    audioManager.stopAll();
    for (const url of activePlaybackUrls) revokeObjectUrl(url);
    activePlaybackUrls.clear();
    channel.post({ type: "MEDIA_VIDEO_CANCEL" });
    channel.post({ type: "VISUAL_EFFECT_CANCEL" });
    channel.post({ type: "FAKE_COUNTDOWN_CANCEL" });
    channel.post({ type: "EMERGENCY_RESTORE" });
  }

  async function activateFinal(sequence) {
    if (!window.confirm(sequence === "victory" ? "¿Activar la secuencia de victoria?" : "¿Activar la secuencia de derrota?")) return;
    await eventManager.cancel("final_sequence");
    stopAllImmersiveMedia();
    const now = Date.now();
    if (sequence === "victory") {
      publish({
        ...state,
        status: TIMER_STATUS.PAUSED,
        remainingMs: remainingAt(state, now),
        endAt: null,
        updatedAt: now
      });
    } else {
      publish({
        ...state,
        status: TIMER_STATUS.FINISHED,
        remainingMs: 0,
        endAt: null,
        updatedAt: now
      });
    }
    const library = sequence === "victory" ? victoryLibrary : defeatLibrary;
    const available = await library.getAvailable();
    channel.post({
      type: "FINAL_SEQUENCE",
      sequence,
      resourceId: available[0]?.record.id || null
    });
  }

  document.querySelector("#victoryButton").addEventListener("click", () => activateFinal("victory"));
  document.querySelector("#defeatButton").addEventListener("click", () => activateFinal("defeat"));

  window.addEventListener("beforeunload", () => {
    for (const url of activePlaybackUrls) revokeObjectUrl(url);
    if (ambientUrl) revokeObjectUrl(ambientUrl);
  });

  const mediaMessageListener = event => {
    if (event.detail?.type === "MEDIA_VIDEO_ENDED") {
      activeVideoResourceId = null;
      audioManager.duckAmbient(false);
    }
  };
  window.addEventListener("nemesis-media-message", mediaMessageListener);
}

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
loadPhaseTwoConfig();
initializeImmersiveFeatures();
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
