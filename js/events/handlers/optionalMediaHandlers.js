function unavailableHandler(kind) {
  return {
    async start() {
      throw new Error(`${kind} no está implementado en Fase 2.`);
    },
    async finish() {},
    async cancel() {}
  };
}

export const optionalMediaHandlers = {
  video: unavailableHandler("Vídeo"),
  audio: unavailableHandler("Audio"),
  ascii: unavailableHandler("ASCII"),
  glitch: unavailableHandler("Glitch"),
  alarm: unavailableHandler("Alarma"),
  fake_countdown: unavailableHandler("Cuenta regresiva ficticia"),
  time_penalty: unavailableHandler("Penalización")
};
