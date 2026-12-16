// Tabrakan sederhana. Karakter = lingkaran (x, y, r). Benda mati = persegi {x, y, w, h}
// (x,y = pojok kiri atas) atau lingkaran {x, y, r}. Fungsi mendorong lingkaran keluar dari benda.
const Physics = {
  pushOutOfRect(c, rect) {
    // titik terdekat pada persegi ke pusat lingkaran
    const nx = Math.max(rect.x, Math.min(c.x, rect.x + rect.w));
    const ny = Math.max(rect.y, Math.min(c.y, rect.y + rect.h));
    const dx = c.x - nx;
    const dy = c.y - ny;
    const dist = Math.hypot(dx, dy);
    if (dist >= c.r) return;                 // tidak bersentuhan
    if (dist === 0) {                        // pusat di dalam persegi: dorong keluar lewat sisi terdekat
      const left = c.x - rect.x, right = rect.x + rect.w - c.x;
      const top = c.y - rect.y, bottom = rect.y + rect.h - c.y;
      const m = Math.min(left, right, top, bottom);
      if (m === left) c.x = rect.x - c.r;
      else if (m === right) c.x = rect.x + rect.w + c.r;
      else if (m === top) c.y = rect.y - c.r;
      else c.y = rect.y + rect.h + c.r;
      return;
    }
    const push = c.r - dist;
    c.x += (dx / dist) * push;
    c.y += (dy / dist) * push;
  },

  pushOutOfCircle(c, k) {
    const dx = c.x - k.x;
    const dy = c.y - k.y;
    const dist = Math.hypot(dx, dy);
    const minDist = c.r + k.r;
    if (dist >= minDist || dist === 0) return;
    const push = minDist - dist;
    c.x += (dx / dist) * push;
    c.y += (dy / dist) * push;
  },

  // Dorong lingkaran keluar dari semua benda padat, dan tahan di dalam batas dunia
  resolve(c, solids, bounds) {
    for (const s of solids) {
      if (s.w !== undefined) this.pushOutOfRect(c, s);
      else this.pushOutOfCircle(c, s);
    }
    if (bounds) {
      c.x = Math.max(bounds.x + c.r, Math.min(c.x, bounds.x + bounds.w - c.r));
      c.y = Math.max(bounds.y + c.r, Math.min(c.y, bounds.y + bounds.h - c.r));
    }
  }
};
