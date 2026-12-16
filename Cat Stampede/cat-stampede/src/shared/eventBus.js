/**
 * Jembatan komunikasi ringan antar modul game dan halaman web (tanpa mencampur DOM ke game loop).
 */
const STORAGE_KEY_HIGHSCORE = 'cat_stampede_highscore_v1';

const listeners = new Map();

export const eventBus = {
  on(eventName, handler) {
    if (!listeners.has(eventName)) {
      listeners.set(eventName, new Set());
    }
    listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  },

  off(eventName, handler) {
    listeners.get(eventName)?.delete(handler);
  },

  emit(eventName, payload) {
    listeners.get(eventName)?.forEach((handler) => {
      try {
        handler(payload);
      } catch (err) {
        console.error(`[eventBus] Error on "${eventName}":`, err);
      }
    });
  },
};

export function loadHighScore() {
  try {
    return Number(window.localStorage.getItem(STORAGE_KEY_HIGHSCORE) || 0);
  } catch {
    return 0;
  }
}

export function saveHighScore(value) {
  try {
    window.localStorage.setItem(STORAGE_KEY_HIGHSCORE, String(value));
  } catch {
    // Abaikan jika penyimpanan diblokir
  }
}

window.CatSharedBus = { eventBus, loadHighScore, saveHighScore };
