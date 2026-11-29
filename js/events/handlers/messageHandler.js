export const messageHandler = {
  async start(event, context) {
    context.channel?.post({
      type: "EVENT_START",
      executionId: context.executionId,
      event
    });
  },
  async finish(event, context) {
    context.channel?.post({
      type: "EVENT_FINISH",
      executionId: context.executionId,
      reason: context.reason
    });
  },
  async cancel(event, context) {
    context.channel?.post({
      type: "EVENT_CANCEL",
      executionId: context.executionId,
      reason: context.reason
    });
  }
};
