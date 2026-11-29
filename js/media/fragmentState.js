export const FRAGMENT_KEY = "nemesis.fragments.v1";

export function loadFragmentState(defaultTotal = 7) {
  try {
    const state = JSON.parse(localStorage.getItem(FRAGMENT_KEY));
    if (state && Number.isInteger(state.current) && Number.isInteger(state.total) && state.total > 0) {
      return normalizeFragmentState(state);
    }
  } catch {}
  return { current: 0, total: defaultTotal };
}

export function normalizeFragmentState(state) {
  const total = Math.max(1, Math.floor(Number(state.total) || 1));
  const current = Math.min(total, Math.max(0, Math.floor(Number(state.current) || 0)));
  return { current, total };
}

export function saveFragmentState(state) {
  const normalized = normalizeFragmentState(state);
  localStorage.setItem(FRAGMENT_KEY, JSON.stringify(normalized));
  return normalized;
}
