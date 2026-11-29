import { isValidState, STORAGE_KEY } from "./gameState.js";

export function saveState(state) {
  if (!isValidState(state)) throw new TypeError("No se puede guardar un estado inválido.");
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const state = JSON.parse(raw);
    return isValidState(state) ? state : null;
  } catch {
    return null;
  }
}
