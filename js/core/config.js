export function getThemeCssMap(theme) {
  if (!theme || typeof theme.colors !== "object") return null;
  const map = {
    "--color-bg": theme.colors.background,
    "--color-panel": theme.colors.panel,
    "--color-primary": theme.colors.primary,
    "--color-secondary": theme.colors.secondary,
    "--color-text": theme.colors.text,
    "--color-muted": theme.colors.muted,
    "--color-success": theme.colors.success,
    "--color-warning": theme.colors.warning
  };
  return Object.fromEntries(
    Object.entries(map).filter(([, value]) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value))
  );
}

export function applyTheme(theme) {
  const map = getThemeCssMap(theme);
  if (!map) return false;
  const root = document.documentElement;
  Object.entries(map).forEach(([name, value]) => root.style.setProperty(name, value));
  return true;
}

export async function loadJson(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`No se pudo cargar ${path}`);
  return response.json();
}

export function validateEvent(event) {
  if (!event || typeof event !== "object") return "El evento no es válido.";
  if (typeof event.id !== "string" || !event.id.trim()) return "El evento necesita un identificador.";
  if (typeof event.name !== "string" || !event.name.trim()) return "El evento necesita un nombre.";
  if (typeof event.type !== "string" || !event.type.trim()) return "El evento necesita un tipo.";
  if (!Number.isInteger(event.durationMs) || event.durationMs < 1000) {
    return "durationMs debe ser un entero de al menos 1000.";
  }
  if (typeof event.timePenalty !== "number" || !Number.isFinite(event.timePenalty) || event.timePenalty < 0) {
    return "timePenalty debe ser un número no negativo.";
  }
  if (typeof event.hideHUD !== "boolean" || typeof event.pauseTimer !== "boolean") {
    return "hideHUD y pauseTimer deben ser booleanos.";
  }
  if (event.pauseTimer) return "Los eventos no pueden pausar el reloj real en Fase 2.";
  if (event.timePenalty !== 0) return "Las penalizaciones reales no están habilitadas en Fase 2.";
  if (typeof event.enabled !== "boolean") return "enabled debe ser booleano.";
  if (event.type === "message") {
    if (typeof event.message !== "string" && typeof event.fallbackText !== "string") {
      return "Un evento de mensaje necesita message o fallbackText.";
    }
  }
  if (event.source !== undefined) {
    if (typeof event.source !== "string" || event.source.includes("://")) {
      return "source debe ser una ruta local relativa.";
    }
  }
  return null;
}

export function validateEventCatalog(events) {
  if (!Array.isArray(events)) return { events: [], error: "El catálogo no es una lista JSON." };
  const ids = new Set();
  const valid = [];
  for (const event of events) {
    const error = validateEvent(event);
    if (error) return { events: [], error: `Evento inválido: ${error}` };
    if (ids.has(event.id)) return { events: [], error: `Identificador duplicado: ${event.id}` };
    ids.add(event.id);
    valid.push(event);
  }
  return { events: valid, error: null };
}
