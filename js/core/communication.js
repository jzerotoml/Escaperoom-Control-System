export const CHANNEL_NAME = "escape-room-control-v1";

export class StateChannel {
  constructor({ onMessage } = {}) {
    this.onMessage = onMessage || (() => {});
    this.channel = "BroadcastChannel" in window
      ? new BroadcastChannel(CHANNEL_NAME)
      : null;
    if (this.channel) this.channel.addEventListener("message", event => this.onMessage(event.data));
  }

  post(message) {
    if (this.channel) this.channel.postMessage(message);
  }

  close() {
    if (this.channel) this.channel.close();
  }
}
