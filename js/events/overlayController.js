export class OverlayController {
  constructor(root = document) {
    this.overlay = root.querySelector("#eventOverlay");
    this.title = root.querySelector("#eventOverlayTitle");
    this.message = root.querySelector("#eventOverlayMessage");
    this.status = root.querySelector("#eventOverlayStatus");
    this.activeExecutionId = null;
    this.watchdogId = null;
  }

  show(event, executionId) {
    if (!event || !this.overlay) return false;
    if (this.watchdogId) window.clearTimeout(this.watchdogId);
    this.activeExecutionId = executionId;

    this.title.textContent = event.name || "Intervención";
    this.message.textContent =
      typeof event.message === "string" && event.message.trim()
        ? event.message
        : event.fallbackText || "Acceso no autorizado.";
    this.status.textContent = "SEÑAL INTERCEPTADA";
    this.overlay.hidden = false;
    document.body.classList.toggle("is-overlay-active", true);
    document.body.classList.toggle("is-hud-hidden", event.hideHUD === true);

    this.watchdogId = window.setTimeout(
      () => this.restore("timeout"),
      Math.max(1000, Number(event.durationMs) || 8000)
    );
    return true;
  }

  restore(reason = "finished", executionId = null) {
    if (executionId && this.activeExecutionId !== executionId) return false;
    if (this.watchdogId) window.clearTimeout(this.watchdogId);
    this.watchdogId = null;
    this.activeExecutionId = null;
    if (this.overlay) this.overlay.hidden = true;
    document.body.classList.remove("is-overlay-active", "is-hud-hidden");
    this.status.textContent = "";
    return true;
  }
}
