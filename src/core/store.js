/**
 * store.js — progress persistence (localStorage, safely wrapped).
 * Shape: { lessons: { [id]: { step, done, score, total, at } }, theme }
 */
const KEY = "simulab.v1";

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { lessons: {} }; }
  catch (_) { return { lessons: {} }; }
}
let state = read();
const listeners = new Set();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* private mode */ }
  listeners.forEach((fn) => fn(state));
}

export const store = {
  get: () => state,
  lesson: (id) => state.lessons[id] || {},
  /** Remember the furthest step reached. */
  visit(id, step) {
    const l = (state.lessons[id] ||= {});
    l.step = Math.max(l.step || 0, step);
    l.last = step;
    save();
  },
  complete(id, score, total) {
    const l = (state.lessons[id] ||= {});
    l.done = true;
    l.score = Math.max(l.score || 0, score);
    l.total = total;
    l.at = Date.now();
    save();
  },
  setTheme(t) { state.theme = t; save(); },
  reset() { state = { lessons: {}, theme: state.theme }; save(); },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};
