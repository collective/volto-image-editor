/**
 * Undo and redo. Consecutive changes with the same `key` (a drag, a slider,
 * typing in one field) make a single step.
 */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  /** The key of the last change, while it may still grow. */
  key: string | null;
}

export const HISTORY_LIMIT = 100;

export function initHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], key: null };
}

export function pushHistory<T>(
  history: History<T>,
  next: T,
  key: string | null = null,
): History<T> {
  if (next === history.present) return history;
  if (key && key === history.key)
    return { ...history, present: next, future: [] };
  const past = [...history.past, history.present].slice(-HISTORY_LIMIT);
  return { past, present: next, future: [], key };
}

/** Ends the current step, so the next change starts a new one. */
export const sealHistory = <T>(history: History<T>): History<T> =>
  history.key ? { ...history, key: null } : history;

export function undo<T>(history: History<T>): History<T> {
  if (!history.past.length) return history;
  const past = history.past.slice(0, -1);
  return {
    past,
    present: history.past[history.past.length - 1],
    future: [history.present, ...history.future],
    key: null,
  };
}

export function redo<T>(history: History<T>): History<T> {
  if (!history.future.length) return history;
  const [present, ...future] = history.future;
  return {
    past: [...history.past, history.present],
    present,
    future,
    key: null,
  };
}
