/* effects.js — partikel (debu, percikan, bintang). */
window.Fx = (function () {
  let list = [];

  return {
    /* Menghapus semua partikel aktif */
    clear() {
      list = [];
    },

    /* Memunculkan ledakan partikel di titik (x, y) */
    burst(x, y, n, color, speed, life) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28;
        const v = speed * (0.4 + Math.random());

        list.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 20,
          life,
          max: life,
          r: 2 + Math.random() * 3,
          color
        });
      }
    },

    /* Memperbarui posisi, gravitasi, dan sisa umur partikel */
    update(dt, worldSpeed) {
      for (const f of list) {
        f.x += (f.vx - worldSpeed * 0.3) * dt;
        f.y += f.vy * dt;
        f.vy += 200 * dt;
        f.life -= dt;
      }

      list = list.filter(f => f.life > 0);
    },

    /* Menggambar semua partikel aktif ke kanvas */
    draw(c) {
      for (const f of list) {
        c.globalAlpha = Math.max(0, f.life / f.max);
        c.fillStyle = f.color;
        c.beginPath();
        c.arc(f.x, f.y, f.r, 0, 7);
        c.fill();
      }

      c.globalAlpha = 1;
    }
  };
})();