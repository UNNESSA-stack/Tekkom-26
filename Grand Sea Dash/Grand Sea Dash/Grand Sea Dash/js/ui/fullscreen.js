/* fullscreen.js — layar penuh asli (kalau didukung) + kunci landscape di HP.
 * Catatan: iPhone tidak mendukung Fullscreen API; di sana layar main tetap memenuhi
 * viewport lewat CSS (lihat css/game.css).
 */
window.Fullscreen = {
  /* Mengecek apakah mode layar penuh sedang aktif */
  active() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  },

  /* Mengaktifkan mode layar penuh dan mencoba mengunci orientasi landscape bila didukung */
  enter() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;

    if (req && !this.active()) {
      try {
        const p = req.call(el);
        if (p && p.catch) {
          p.catch(() => {});
        }
      } catch (e) {
        // Abaikan jika browser menolak permintaan layar penuh
      }
    }

    try {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (e) {
      // Abaikan jika orientasi tidak dapat dikunci
    }
  },

  /* Keluar dari mode layar penuh dan melepas kunci orientasi layar */
  exit() {
    const ex = document.exitFullscreen || document.webkitExitFullscreen;

    if (ex && this.active()) {
      try {
        const p = ex.call(document);
        if (p && p.catch) {
          p.catch(() => {});
        }
      } catch (e) {
        // Abaikan jika keluar dari layar penuh gagal
      }
    }

    try {
      if (screen.orientation && screen.orientation.unlock) {
        screen.orientation.unlock();
      }
    } catch (e) {
      // Abaikan jika pelepasan kunci orientasi tidak didukung
    }
  },

  /* Mengalihkan status layar penuh (masuk/keluar) */
  toggle() {
    if (this.active()) {
      this.exit();
    } else {
      this.enter();
    }
  }
};