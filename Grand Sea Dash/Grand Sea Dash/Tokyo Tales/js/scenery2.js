/* ==========================================================
   scenery.js — Kumpulan aset latar versi lama.
   Elemen dekorasi di bawah tidak menggambarkan latar permainan yang sedang aktif.
   ========================================================== */

/** Aset gunung dari versi latar lama. */
function drawMountFuji(x, base, s) {
  const grad = ctx.createLinearGradient(x - 130 * s, 0, x + 130 * s, 0);
  ['#8fb4e3', '#6a8fc7', '#4f6fa8'].forEach((c, i) => grad.addColorStop(i / 2, c));
  const w = 130 * s, h = 120 * s, top = base - h;
  const shape = () => {
    ctx.beginPath(); ctx.moveTo(x - w, base);
    ctx.quadraticCurveTo(x - w * 0.4, base - h * 0.35, x - w * 0.17, top);
    ctx.lineTo(x + w * 0.17, top);
    ctx.quadraticCurveTo(x + w * 0.4, base - h * 0.35, x + w, base);
    ctx.closePath();
  };
  ctx.save(); shape(); ctx.fillStyle = grad; ctx.fill(); ctx.clip();
  ctx.fillStyle = '#fbfdff'; ctx.beginPath(); ctx.moveTo(x - w, top);
  [[-0.34, 0.3], [-0.2, 0.22], [-0.08, 0.36], [0.05, 0.24], [0.18, 0.34], [0.34, 0.27]]
    .forEach(([dx, dy]) => ctx.lineTo(x + w * dx, top + h * dy));
  ctx.lineTo(x + w, top); ctx.closePath(); ctx.fill(); ctx.restore();
}

/** Aset gerbang dari versi latar lama. */
function drawTorii(x, base, s) {
  const h = 58 * s;
  for (const dx of [-16, 10]) {
    rrect(x + dx * s, base - h, 6 * s, h, 2 * s, '#d62828');
    rrect(x + (dx - 2) * s, base - 6 * s, 10 * s, 6 * s, 2 * s, '#2b2d42');
  }
  rrect(x - 22 * s, base - h + 14 * s, 44 * s, 5 * s, s, '#e63946');
  rrect(x - 27 * s, base - h, 54 * s, 6 * s, s, '#e63946');
  ctx.strokeStyle = '#1b1528'; ctx.lineWidth = 4 * s; ctx.beginPath();
  ctx.moveTo(x - 32 * s, base - h - 5 * s); ctx.quadraticCurveTo(x, base - h + s, x + 32 * s, base - h - 5 * s); ctx.stroke();
}

/** Aset bangunan dari versi latar lama. */
function drawPagoda(x, base, s) {
  rrect(x - 1.5 * s, base - 92 * s, 3 * s, 26 * s, s, '#ffd166');
  for (let i = 0; i < 3; i++) {
    const y = base - (24 + i * 20) * s, w = (48 - i * 8) * s;
    rrect(x - w * 0.35, y, w * 0.7, 18 * s, 0, '#f8edeb');
    rrect(x - 3 * s, y + 5 * s, 6 * s, 11 * s, 2 * s, '#d62828');
    ctx.fillStyle = '#3d405b'; ctx.beginPath(); ctx.moveTo(x - w * 0.62, y + 2 * s);
    ctx.quadraticCurveTo(x - w * 0.3, y, x - w * 0.22, y - 8 * s); ctx.lineTo(x + w * 0.22, y - 8 * s);
    ctx.quadraticCurveTo(x + w * 0.3, y, x + w * 0.62, y + 2 * s); ctx.fill();
  }
  rrect(x - 22 * s, base - 8 * s, 44 * s, 8 * s, 2 * s, '#8d99ae');
}

/** Aset pohon dari versi latar lama. */
function drawSakuraTree(x, base, s) {
  rrect(x - 4 * s, base - 34 * s, 8 * s, 34 * s, 3 * s, '#6f4a2f');
  for (const [dx, dy, r, c] of [[-15, -38, 13, '#ff8fab'], [15, -38, 13, '#ff8fab'], [0, -42, 17, '#ffa6bf'],
    [-9, -50, 13, '#ffb3c6'], [10, -50, 13, '#ffb3c6'], [0, -57, 11, '#ffc2d1']]) circle(x + dx * s, base + dy * s, r * s, c);
}

/** Aset lentera dari versi latar lama. */
function drawStoneLantern(x, base, s) {
  rrect(x - 6 * s, base - 4 * s, 12 * s, 4 * s, s, '#8d99ae');
  rrect(x - 3 * s, base - 18 * s, 6 * s, 15 * s, s, '#a7b1c2');
  rrect(x - 6 * s, base - 26 * s, 12 * s, 8 * s, 2 * s, '#ffd166');
  triangle(x - 10 * s, base - 25 * s, x, base - 34 * s, x + 10 * s, base - 25 * s, '#4a4e69');
}

/** Susunan bangunan dekoratif dari versi latar lama. */
function drawLandmarks(scroll, baseY, scale, alpha, spread = 1) {
  const span = 760 * spread + 160;
  ctx.globalAlpha = alpha;
  for (const [x0, draw] of [[90, drawTorii], [320, drawPagoda], [540, drawSakuraTree]]) {
    draw(wrapX(x0 * spread - scroll, span) - 80, baseY, scale);
  }
  ctx.globalAlpha = 1;
}

// ---------- Partikel dekoratif dari versi latar lama ----------
const SAKURA_PETALS = Array.from({ length: 38 }, () => ({
  x: Math.random(), y: Math.random(),
  size: pick([4, 6]),
  vy: 0.04 + Math.random() * 0.05,
  vx: -0.02 - Math.random() * 0.03,
  color: pick(['#ffb7c5', '#ff8fab', '#ffe5ec']),
}));

/** Fungsi gambar latar menu versi lama. */
function drawMenuBackground(c, w, h, dpr, time) {
  withContext(c.getContext('2d'), () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Langit pada latar menu versi lama
    const skyColors = ['#3d348b', '#7678ed', '#f7b267', '#f79d65', '#f4845f', '#f27059'];
    const bandH = Math.ceil(h / skyColors.length);
    for (let i = 0; i < skyColors.length; i++) {
      ctx.fillStyle = skyColors[i];
      ctx.fillRect(0, i * bandH, w, bandH);
    }

    // Matahari pada latar menu versi lama
    const k = h / 360, base = px(h * 0.86);
    circle(w * 0.5, base - 75 * k, 46 * k, '#fff3b0');

    // Bentuk gunung pada latar menu versi lama
    drawMountFuji(w * 0.5, base, 1.5 * k);

    // Bangunan dekoratif pada latar menu versi lama
    drawLandmarks(time * 8, base, 1.15 * k, 0.85, w / 640);

    // Jalan setapak dan rumput pada latar menu versi lama
    pxRect(0, base, w, h - base, '#52796f');
    pxRect(0, base, w, 6, '#354f52');
    for (let x = 16; x < w; x += 90) {
      drawStoneLantern(wrapX(x - time * 16, w + 60) - 30, base, 0.9 * k);
    }

    // Partikel dekoratif pada latar menu versi lama
    for (const p of SAKURA_PETALS) {
      const sx = px(wrapX(p.x + time * p.vx + Math.sin(time * 2 + p.y * 10) * 0.02, 1) * w);
      const sy = px(((p.y + time * p.vy) % 1) * h);
      pxRect(sx, sy, p.size, p.size, p.color);
    }
  });
}