const KEY = "element-run-best-score";
const valid = value => Number.isSafeInteger(value) && value >= 0;
function loadBest(storage) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(KEY);
    const score = Number(raw);
    return valid(score) ? score : 0;
  } catch { return 0; }
}
function updateBest(best, score, storage) {
  const previous = valid(best) ? best : 0;
  const next = Math.max(previous, valid(score) ? score : 0, loadBest(storage));
  if (next > previous) {
    try { (storage ?? globalThis.localStorage).setItem(KEY, String(next)); } catch {}
  }
  return next;
}

export { loadBest, updateBest };
