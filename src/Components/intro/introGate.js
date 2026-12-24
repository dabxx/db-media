// Shared switch: is the intro currently hiding the page?
let covered = false;
const listeners = new Set();
let loading = null;
let finishLoading = null;

export const introGate = {
  isCovered: () => covered,
  set(next) {
    if (next === covered) return;
    covered = next;
    listeners.forEach((listener) => listener(covered));
  },
  // The intro is seen first, so other heavy scenes wait for it to finish building.
  startLoading() {
    if (loading) return;
    loading = new Promise((resolve) => { finishLoading = resolve; });
  },
  finishLoading() {
    finishLoading?.();
    loading = null;
    finishLoading = null;
  },
  whenLoaded: () => loading ?? Promise.resolve(),
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
