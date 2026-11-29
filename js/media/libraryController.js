import { createObjectUrl, deleteResource, getResource, listResources, putResource, revokeObjectUrl } from "../core/mediaStorage.js";

export class LibraryController {
  constructor({ category, container, channel, onStatus, onPlay, accepts }) {
    this.category = category;
    this.container = container;
    this.channel = channel;
    this.onStatus = onStatus || (() => {});
    this.onPlay = onPlay || (() => {});
    this.accepts = accepts;
    this.slots = this.loadSlots();
    this.objectUrls = new Map();
  }

  loadSlots() {
    try {
      const parsed = JSON.parse(localStorage.getItem(`nemesis.library.${this.category}`) || "[]");
      return Array.isArray(parsed) ? parsed.filter(slot => slot && typeof slot.id === "string") : [];
    } catch {
      return [];
    }
  }

  saveSlots() {
    localStorage.setItem(`nemesis.library.${this.category}`, JSON.stringify(this.slots));
  }

  async render() {
    this.container.replaceChildren();
    for (const slot of this.slots) {
      const record = await getResource(slot.id).catch(() => null);
      this.addSlotElement(slot, record);
    }
  }

  addSlot(slot = { id: this.makeSlotId(), name: "" }) {
    if (!this.slots.some(item => item.id === slot.id)) this.slots.push(slot);
    this.saveSlots();
    this.render();
  }

  makeSlotId() {
    return `${this.category}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  addSlotElement(slot, record) {
    const element = document.createElement("div");
    element.className = "media-slot";
    element.dataset.slotId = slot.id;

    const name = document.createElement("input");
    name.className = "media-slot__name";
    name.type = "text";
    name.value = slot.name || "";
    name.placeholder = "Nombre descriptivo";
    name.addEventListener("change", () => {
      slot.name = name.value.trim();
      this.saveSlots();
    });

    const meta = document.createElement("span");
    meta.className = "media-slot__meta";
    meta.textContent = record
      ? `${record.fileName} · ${this.formatSize(record.size)}`
      : "Sin archivo";

    const file = document.createElement("input");
    file.type = "file";
    file.accept = this.accepts;
    file.className = "media-slot__file";
    file.setAttribute("aria-label", `Archivo para ${slot.name || "este espacio"}`);

    const load = document.createElement("button");
    load.type = "button";
    load.className = "button media-slot__load";
    load.textContent = record ? "Reemplazar" : "Cargar";
    load.addEventListener("click", () => file.click());

    file.addEventListener("change", async () => {
      const selected = file.files?.[0];
      if (!selected) return;
      try {
        await putResource(slot.id, this.category, slot.name || selected.name, selected);
        slot.name = slot.name || selected.name;
        name.value = slot.name;
        this.saveSlots();
        this.onStatus("Archivo cargado.");
        await this.render();
      } catch (error) {
        this.onStatus(error.message || "No se pudo almacenar el archivo.");
      }
    });

    const play = document.createElement("button");
    play.type = "button";
    play.className = "button";
    play.textContent = "Reproducir";
    play.disabled = !record;
    play.addEventListener("click", () => this.onPlay(slot, record));

    const removeFile = document.createElement("button");
    removeFile.type = "button";
    removeFile.className = "button";
    removeFile.textContent = "Eliminar recurso";
    removeFile.disabled = !record;
    removeFile.addEventListener("click", async () => {
      await this.removeResource(slot);
      await this.render();
    });

    const removeSlot = document.createElement("button");
    removeSlot.type = "button";
    removeSlot.className = "button button--danger";
    removeSlot.textContent = "Eliminar espacio";
    removeSlot.addEventListener("click", async () => {
      await this.removeResource(slot);
      this.slots = this.slots.filter(item => item.id !== slot.id);
      this.saveSlots();
      await this.render();
    });

    element.append(name, meta, file, load, play, removeFile, removeSlot);
    this.container.append(element);
  }

  async removeResource(slot) {
    try {
      await deleteResource(slot.id);
      this.onStatus("Recurso eliminado.");
    } catch (error) {
      this.onStatus(error.message || "No se pudo eliminar el recurso.");
    }
  }

  formatSize(size) {
    if (!size) return "0 KB";
    if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  async getAvailable() {
    const records = [];
    for (const slot of this.slots) {
      const record = await getResource(slot.id).catch(() => null);
      if (record) records.push({ slot, record });
    }
    return records;
  }
}
