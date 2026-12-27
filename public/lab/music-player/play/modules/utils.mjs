/** @param {string} sel @param {ParentNode} [root] */
export const $ = (sel, root = document) => root.querySelector(sel);

/** @param {string} sel @param {ParentNode} [root] */
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** @param {number} sec */
export function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const s = Math.floor(sec % 60);
  const m = Math.floor(sec / 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Unified X for mouse / touch / pen (PointerEvent or TouchEvent fallback).
 * @param {PointerEvent | MouseEvent | TouchEvent} e
 */
export function pointerClientX(e) {
  if ("clientX" in e && typeof e.clientX === "number" && Number.isFinite(e.clientX)) {
    return e.clientX;
  }
  const touch =
    "changedTouches" in e
      ? e.changedTouches[0]
      : "touches" in e
        ? e.touches[0]
        : null;
  return touch?.clientX ?? 0;
}

/**
 * Primary pointer only (ignore right-click / extra fingers starting scrub).
 * @param {PointerEvent} e
 */
export function isPrimaryPointer(e) {
  if (e.pointerType === "mouse") return e.button === 0;
  return e.isPrimary !== false;
}

/**
 * @param {HTMLElement} toast
 * @param {string} message
 * @param {number} [ms]
 */
export function showToast(toast, message, ms = 1800) {
  toast.textContent = message;
  toast.classList.add("is-on");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("is-on"), ms);
}
