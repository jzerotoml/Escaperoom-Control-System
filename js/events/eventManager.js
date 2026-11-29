export class EventManager {
  constructor({ onChange } = {}) {
    this.handlers = new Map();
    this.active = null;
    this.onChange = onChange || (() => {});
  }

  register(type, handler) {
    if (!handler || typeof handler.start !== "function" || typeof handler.cancel !== "function") {
      throw new TypeError("El manejador debe implementar start() y cancel().");
    }
    this.handlers.set(type, handler);
  }

  async start(event, context = {}) {
    if (!event || event.enabled !== true) {
      return this.fail("El evento está deshabilitado.");
    }
    if (this.active) {
      return this.fail("Ya hay una intervención activa.");
    }
    const handler = this.handlers.get(event.type);
    if (!handler) {
      return this.fail(`Tipo de evento no disponible: ${event.type}`);
    }

    const execution = {
      id: `${event.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      event,
      timeoutId: null,
      handler
    };

    this.active = execution;
    try {
      await handler.start(event, { ...context, executionId: execution.id });
      execution.timeoutId = window.setTimeout(
        () => this.finish(execution.id, "timeout"),
        Math.max(1000, event.durationMs)
      );
      this.onChange({ status: "active", execution });
      return execution;
    } catch (error) {
      this.active = null;
      this.onChange({ status: "error", message: error.message || "El evento no pudo iniciarse." });
      return null;
    }
  }

  async finish(executionId = this.active?.id, reason = "finished") {
    const execution = this.getExecution(executionId);
    if (!execution) return false;
    if (execution.timeoutId) window.clearTimeout(execution.timeoutId);
    this.active = null;
    try {
      if (typeof execution.handler.finish === "function") {
        await execution.handler.finish(execution.event, { executionId: execution.id, reason });
      } else {
        await execution.handler.cancel(execution.event, { executionId: execution.id, reason });
      }
    } catch (error) {
      this.onChange({ status: "error", message: error.message || "Error al finalizar el evento." });
      return false;
    }
    this.onChange({ status: "idle", reason, execution });
    return true;
  }

  async cancel(reason = "cancelled") {
    if (!this.active) return false;
    const execution = this.active;
    if (execution.timeoutId) window.clearTimeout(execution.timeoutId);
    this.active = null;
    try {
      await execution.handler.cancel(execution.event, { executionId: execution.id, reason });
    } catch (error) {
      this.onChange({ status: "error", message: error.message || "Error al cancelar el evento." });
      return false;
    }
    this.onChange({ status: "idle", reason, execution });
    return true;
  }

  getExecution(executionId) {
    if (!this.active || (executionId && this.active.id !== executionId)) return null;
    return this.active;
  }

  fail(message) {
    this.onChange({ status: "error", message });
    return null;
  }
}
