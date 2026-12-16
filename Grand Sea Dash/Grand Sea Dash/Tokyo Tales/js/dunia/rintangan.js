/* dunia/rintangan.js — lentera, semak, bendera ikan, dan bambu versi halus */
/* ---------- Rintangan & gunung versi halus (ukuran dan tabrakan tetap sama) ---------- */
(function () {
  const shade = (x, w, stops) => {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  };
  const oval = (x, y, rx, ry, color) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  };

  const dino = GAMES.find(g => g.id === 'dino');
  if (dino) {
    dino.drawLantern = function (o, gy) {
      for (let i = 0; i < o.trunks; i++) {
        const x = o.x + i * (TRUNK_WIDTH + TRUNK_GAP), w = TRUNK_WIDTH, h = i ? o.h - 8 : o.h;
        const stone = shade(x, w, ['#d5dae3', '#9aa3b5', '#656d82']);
        rrect(x + 1, gy - 6, w - 2, 6, 2, stone);
        rrect(x + 6, gy - h + 15, w - 12, h - 20, 2, stone);
        rrect(x + 3, gy - h + 5, w - 6, 11, 2, '#5b6276');
        rrect(x + 6, gy - h + 7, w - 12, 7, 2, '#ffe08a');
        triangle(x - 2, gy - h + 6, x + w / 2, gy - h - 4, x + w + 2, gy - h + 6, '#454b66');
        circle(x + w / 2, gy - h - 3, 2.5, '#454b66');
      }
    };
    dino.drawBush = function (o, gy) {
      const { x, w, h } = o;
      oval(x + w * 0.28, gy - h * 0.42, w * 0.28, h * 0.42, '#2f7d57');
      oval(x + w * 0.72, gy - h * 0.42, w * 0.28, h * 0.42, '#3c9468');
      oval(x + w * 0.5, gy - h * 0.58, w * 0.34, h * 0.42, '#52b27c');
      rrect(x + 2, gy - h * 0.4, w - 4, h * 0.4, 4, '#3c9468');
      for (const [fx, fy] of [[0.25, 0.55], [0.55, 0.75], [0.76, 0.45]]) {
        circle(x + w * fx, gy - h * fy, 3, '#ffb7c5'); circle(x + w * fx, gy - h * fy, 1.2, '#fff6c2');
      }
    };
    dino.drawKoinobori = function (o) {
      const x = o.x, y = DINO.GROUND_Y - o.alt - o.h, wave = Math.sin(state.time * 10) * 2;
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(x + 24, y + 9);
      ctx.lineTo(x + 38, y + wave); ctx.lineTo(x + 33, y + 9); ctx.lineTo(x + 38, y + 18 - wave); ctx.fill();
      oval(x + 15, y + 9, 15, 8, '#e63946');
      oval(x + 8, y + 9, 7, 7, '#ffffff');
      circle(x + 7, y + 8, 3, '#1b1528'); circle(x + 6, y + 7, 1, '#ffffff');
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.2;
      for (const sx of [17, 23]) { ctx.beginPath(); ctx.arc(x + sx, y + 9, 5, -1.1, 1.1); ctx.stroke(); }
    };
  }

  const flappy = GAMES.find(g => g.id === 'flappy');
  if (flappy) {
    flappy.drawBambooSegment = function (x, y, w, h, [body, dark, light], isTop) {
      if (h <= 0) return;
      const fill = shade(x, w, [dark, light, body, dark]);
      rrect(x + 3, y, w - 6, h, 0, fill);
      for (let ry = y + 22; ry < y + h - 14; ry += 36) {
        rrect(x + 2, ry, w - 4, 5, 2.5, dark);
        rrect(x + 5, ry + 5, w - 10, 1.5, 0.75, light);
      }
      const capY = isTop ? y + h - 18 : y;
      rrect(x - 2, capY, w + 4, 18, 6, shade(x - 2, w + 4, [dark, light, body, dark]));
      ctx.strokeStyle = dark; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x - 2, capY, w + 4, 18, 6); ctx.stroke();
    };
  }
})();