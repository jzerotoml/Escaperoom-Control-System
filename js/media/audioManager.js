export class AudioManager {
  constructor() {
    this.ambient = new Audio();
    this.ambient.loop = false;
    this.ambient.preload = "metadata";
    this.elements = new Map();
    this.volume = { ambient: 0.7, voice: 0.8, sfx: 0.8, video: 0.8 };
    this.ambientBaseline = 0.7;
  }

  enable(element) {
    if (!element) return;
    element.muted = false;
  }

  setVolume(channel, value) {
    const volume = Math.max(0, Math.min(1, Number(value)));
    if (!Number.isFinite(volume)) return;
    this.volume[channel] = volume;
    if (channel === "ambient") {
      this.ambientBaseline = volume;
      this.ambient.volume = volume;
    }
  }

  duckAmbient(enabled) {
    this.ambient.volume = enabled
      ? Math.max(0, this.ambientBaseline * 0.35)
      : this.ambientBaseline;
  }

  setAmbientUrl(url) {
    this.ambient.pause();
    this.ambient.src = url || "";
    this.ambient.volume = this.ambientBaseline;
  }

  playAmbient() {
    this.ambient.volume = this.ambientBaseline;
    return this.ambient.play();
  }

  pauseAmbient() {
    this.ambient.pause();
  }

  stopAmbient() {
    this.ambient.pause();
    this.ambient.currentTime = 0;
  }

  setAmbientLoop(loop) {
    this.ambient.loop = Boolean(loop);
  }

  muteAmbient(muted) {
    this.ambient.muted = Boolean(muted);
  }

  async playOnce(channel, url, onEnded) {
    if (!url) throw new Error("El recurso no está disponible.");
    const audio = new Audio(url);
    audio.volume = this.volume[channel] ?? 0.8;
    this.elements.set(audio, channel);
    audio.addEventListener("ended", () => {
      this.elements.delete(audio);
      if (typeof onEnded === "function") onEnded();
    }, { once: true });
    audio.addEventListener("error", () => this.elements.delete(audio), { once: true });
    return audio.play();
  }

  stopAll() {
    this.stopAmbient();
    for (const audio of this.elements.keys()) {
      audio.pause();
      audio.currentTime = 0;
    }
    this.elements.clear();
    this.duckAmbient(false);
  }

  muteAll(muted) {
    this.ambient.muted = Boolean(muted);
    for (const audio of this.elements.keys()) audio.muted = Boolean(muted);
  }
}
