/* scenery.js — latar laut beresolusi tinggi, dipakai menu DAN game.
 * Scenery.draw(ctx, lebar, tinggi, yDek, waktu, jarak)
 * Langit berganti: siang → senja → malam → senja → siang (mengikuti jarak).
 * Lapisan (belakang → depan): langit, matahari/bulan, awan jauh, pulau, kapal, awan dekat,
 * laut + pantulan cahaya, pagar kapal + tali + lampu, dek kayu, bayangan & vinyet.
 */
(function () {
  const TAU = Math.PI * 2;
  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // Palet: [langit atas, langit bawah, laut atas, laut bawah]
  const PAL = [
    ['#3fa9ff', '#bfeaff', '#1d86d8', '#0b4c94'], // siang
    ['#ff7a58', '#ffd08f', '#b04868', '#4f2662'], // senja
    ['#081533', '#2a3a7c', '#0f3068', '#071634'], // malam
    ['#ff7a58', '#ffd08f', '#b04868', '#4f2662']  // senja (pagi)
  ];

  // Menerima '#rrggbb', 'rgb(r,g,b)', atau array [r,g,b]
  const toRGB = x => {
    if (Array.isArray(x)) return x;
    if (x.charAt(0) === '#') return [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16));
    return x.match(/[\d.]+/g).slice(0, 3).map(Number);
  };
  const mixRGB = (a, b, f) => {
    const A = toRGB(a);
    const B = toRGB(b);
    return A.map((v, i) => Math.round(v + (B[i] - v) * f));
  };
  const rgb = a => 'rgb(' + a.join(',') + ')';
  const mix = (a, b, f) => rgb(mixRGB(a, b, f));

  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }

  /* ---------- awan berlapis (bawah gelap, atas terang) ---------- */
  const PUFFS = [[0, 0, 14], [17, -7, 18], [36, -1, 14], [-13, 3, 10], [50, 4, 10], [22, 3, 15]];

  function cloud(c, x, y, s, body, shade, light, alpha) {
    c.save();
    c.globalAlpha = alpha;
    const pass = (dx, dy, k, col) => {
      c.fillStyle = col;
      c.beginPath();
      for (const p of PUFFS) {
        const r = p[2] * s * k;
        c.moveTo(x + (p[0] + dx) * s + r, y + (p[1] + dy) * s);
        c.arc(x + (p[0] + dx) * s, y + (p[1] + dy) * s, r, 0, TAU);
      }
      c.fill();
    };
    pass(0, 4, 1.0, shade);      // dasar (bayangan)
    pass(0, 0, 1.0, body);       // badan
    pass(-1.5, -3.5, 0.72, light); // sorotan di atas
    c.restore();
  }

  /* ---------- pulau + pohon kelapa ---------- */
  function palm(c, x, y, h, lean, sway, col) {
    c.strokeStyle = '#4a2f18';
    c.lineWidth = 3.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + lean * 0.5, y - h * 0.55, x + lean, y - h);
    c.stroke();
    c.fillStyle = col;
    for (let i = 0; i < 6; i++) {
      const a = -2.9 + i * 0.58 + sway * 0.05;
      const tx = x + lean + Math.cos(a) * 22;
      const ty = y - h + Math.sin(a) * 14 + 7;
      c.beginPath();
      c.moveTo(x + lean, y - h);
      c.quadraticCurveTo(x + lean + Math.cos(a) * 12, y - h + Math.sin(a) * 12 - 9, tx, ty);
      c.quadraticCurveTo(x + lean + Math.cos(a) * 12, y - h + Math.sin(a) * 12 - 1, x + lean, y - h);
      c.fill();
    }
    c.fillStyle = '#6b4423';
    c.beginPath();
    c.arc(x + lean - 2, y - h + 3, 2.2, 0, TAU);
    c.arc(x + lean + 2, y - h + 4, 2.2, 0, TAU);
    c.fill();
  }

  function island(c, x, hz, t, hazeCol, dayK) {
    c.save();
    c.translate(x, hz);
    // bukit di belakang (berkabut)
    c.fillStyle = mix('#3b7a66', hazeCol, 0.55);
    c.beginPath();
    c.moveTo(-95, 2);
    c.quadraticCurveTo(-60, -34, -18, -16);
    c.quadraticCurveTo(10, -44, 52, -14);
    c.quadraticCurveTo(80, -22, 100, 2);
    c.closePath();
    c.fill();
    // pulau utama
    c.fillStyle = lin(c, 0, -26, 0, 4, [[0, mix('#3fae6a', hazeCol, 0.12)], [1, mix('#1f6b45', hazeCol, 0.1)]]);
    c.beginPath();
    c.moveTo(-74, 3);
    c.quadraticCurveTo(-40, -30, 0, -22);
    c.quadraticCurveTo(40, -30, 76, 3);
    c.closePath();
    c.fill();
    // pantai & buih
    c.fillStyle = '#ecd7a0';
    c.fillRect(-76, 1, 154, 4);
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.fillRect(-80 + Math.sin(t * 1.5) * 3, 5, 160, 1.6);
    palm(c, -18, -12, 40, 8, Math.sin(t * 1.3), '#2f9d57');
    palm(c, 22, -10, 30, -7, Math.sin(t * 1.1 + 1), '#36ad63');
    c.restore();
  }

  /* ---------- Thousand Sunny (digambar kode, tanpa file gambar) ----------
   * Titik (0,0) = tengah garis air. Haluan (kepala singa) menghadap kanan.
   * Bagian diam digambar sekali ke kanvas cadangan; bendera digambar tiap frame.
   */
  const SUN = { cv: null, OX: 58, OY: 100, W: 134, H: 108, R: 2 };

  function paintSunny(g) {
    const O = '#2a1608';
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.lineWidth = 1.2;
    g.strokeStyle = O;

    // tiang
    g.fillStyle = '#5a3a1c';
    g.fillRect(-23.3, -88, 2.6, 64);
    g.fillRect(10.7, -98, 2.8, 74);

    // layar belakang bergaris merah
    g.fillStyle = '#b3262b';
    g.beginPath();
    g.moveTo(-53, -61); g.lineTo(-37, -67); g.lineTo(-37, -36); g.lineTo(-53, -32);
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(250,225,190,0.75)';
    g.lineWidth = 1.4;
    for (let i = 1; i <= 3; i++) {
      const u = i / 4;
      g.beginPath();
      g.moveTo(-53 + 16 * u, -61 - 6 * u);
      g.lineTo(-53 + 16 * u, -32 - 4 * u);
      g.stroke();
    }
    g.strokeStyle = O;
    g.lineWidth = 1.2;

    // layar belakang putih
    g.fillStyle = lin(g, -40, 0, -10, 0, [[0, '#d9d3c0'], [0.6, '#fbf7ea'], [1, '#e8e2cf']]);
    g.beginPath();
    g.moveTo(-40, -77); g.lineTo(-13, -73);
    g.quadraticCurveTo(-7, -58, -13, -42);
    g.lineTo(-40, -45);
    g.quadraticCurveTo(-45, -61, -40, -77);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#6b4423';
    g.fillRect(-42, -79, 32, 2.6);
    g.strokeRect(-42, -79, 32, 2.6);

    // layar utama besar
    g.fillStyle = lin(g, -2, 0, 40, 0, [[0, '#d9d3c0'], [0.55, '#fbf7ea'], [1, '#e2dbc4']]);
    g.beginPath();
    g.moveTo(-2, -83); g.lineTo(39, -79);
    g.quadraticCurveTo(47, -57, 37, -34);
    g.lineTo(-2, -38);
    g.quadraticCurveTo(-8, -60, -2, -83);
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(120,100,70,0.28)';
    g.lineWidth = 0.8;
    for (let i = 1; i <= 4; i++) {
      g.beginPath();
      g.moveTo(-2 + i * 8, -81);
      g.lineTo(-1 + i * 7.6, -36);
      g.stroke();
    }
    g.strokeStyle = O;
    g.lineWidth = 1.2;
    g.fillStyle = '#6b4423';
    g.fillRect(-4, -85, 46, 2.8);
    g.strokeRect(-4, -85, 46, 2.8);

    // lambang bajak laut di layar: tulang silang, tengkorak, topi jerami
    g.lineCap = 'round';
    g.strokeStyle = O; g.lineWidth = 4.4;
    g.beginPath(); g.moveTo(9, -65); g.lineTo(27, -49); g.moveTo(27, -65); g.lineTo(9, -49); g.stroke();
    g.strokeStyle = '#f1ebd9'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(9, -65); g.lineTo(27, -49); g.moveTo(27, -65); g.lineTo(9, -49); g.stroke();
    g.strokeStyle = O; g.lineWidth = 1.2;
    g.fillStyle = '#f8f3e4';
    g.beginPath(); g.arc(18, -57, 6.3, 0, TAU); g.fill(); g.stroke();
    g.fillRect(14.6, -52.6, 6.8, 4.6); g.strokeRect(14.6, -52.6, 6.8, 4.6);
    g.fillStyle = O;
    g.beginPath(); g.arc(15.6, -57.6, 1.8, 0, TAU); g.arc(20.4, -57.6, 1.8, 0, TAU); g.fill();
    g.fillRect(17.6, -54.6, 0.9, 1.4);
    g.fillRect(16.6, -52, 0.7, 3.6); g.fillRect(18.4, -52, 0.7, 3.6);
    g.fillStyle = '#f2c445';
    g.beginPath(); g.moveTo(13.4, -63.8); g.quadraticCurveTo(18, -73, 22.6, -63.8); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(18, -63.6, 9, 2.5, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#c0282a';
    g.fillRect(14.4, -66.2, 7.2, 1.8);

    // sarang gagak (kubah garis merah-kuning)
    g.fillStyle = '#6b4423';
    g.fillRect(6.5, -91, 11, 2.6); g.strokeRect(6.5, -91, 11, 2.6);
    g.fillStyle = '#f0cf5a';
    g.beginPath(); g.arc(12, -91, 5.8, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = '#c0392b';
    [[0.5, 1.2], [1.85, 2.55]].forEach(function (a) {
      g.beginPath(); g.moveTo(12, -91); g.arc(12, -91, 5.8, Math.PI + a[0], Math.PI + a[1]); g.closePath(); g.fill();
    });
    g.beginPath(); g.arc(12, -91, 5.8, Math.PI, 0); g.stroke();

    // kabin buritan + kubah
    g.fillStyle = '#e4cf9c';
    g.fillRect(-48, -33, 22, 10); g.strokeRect(-48, -33, 22, 10);
    g.fillStyle = '#7a3b1a';
    for (let i = 0; i < 4; i++) g.fillRect(-45.5 + i * 5.2, -30.5, 3, 4.5);
    g.fillStyle = '#f0cf5a';
    g.beginPath(); g.arc(-37, -33, 9.5, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = '#c0392b';
    [[0.4, 1.0], [1.55, 2.15], [2.65, 2.95]].forEach(function (a) {
      g.beginPath(); g.moveTo(-37, -33); g.arc(-37, -33, 9.5, Math.PI + a[0], Math.PI + a[1]); g.closePath(); g.fill();
    });
    g.beginPath(); g.arc(-37, -33, 9.5, Math.PI, 0); g.stroke();
    g.fillStyle = '#ffd84a';                                   // lampu
    g.beginPath(); g.arc(-50, -35, 2.4, 0, TAU); g.fill(); g.stroke();

    // kabin tengah + rumput
    g.fillStyle = '#d9b46a';
    g.fillRect(-20, -32, 34, 9); g.strokeRect(-20, -32, 34, 9);
    g.fillStyle = '#a63a2a';
    g.fillRect(-20, -34.2, 34, 2.4); g.strokeRect(-20, -34.2, 34, 2.4);
    g.fillStyle = '#7a3b1a';
    for (let i = 0; i < 6; i++) g.fillRect(-17.5 + i * 5.4, -29.6, 3, 4.6);
    g.fillStyle = '#5f9a3c';
    g.fillRect(15, -27, 16, 3.4);

    // roda dayung di buritan
    g.fillStyle = '#8a5a2b';
    g.beginPath(); g.arc(-53, -9, 5.5, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#3e2610';
    g.beginPath(); g.arc(-53, -9, 1.8, 0, TAU); g.fill();

    // badan kapal
    g.fillStyle = lin(g, 0, -26, 0, 5, [[0, '#b97a36'], [1, '#5a3818']]);
    g.beginPath();
    g.moveTo(-55, -22); g.lineTo(34, -24);
    g.quadraticCurveTo(52, -26, 57, -12);
    g.quadraticCurveTo(54, 0, 38, 5);
    g.lineTo(-36, 5);
    g.quadraticCurveTo(-48, 4, -51, -6);
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#f3e8c8'; g.lineWidth = 2.4;             // tepi putih atas
    g.beginPath(); g.moveTo(-54, -22.4); g.lineTo(34, -24.4); g.quadraticCurveTo(51, -26, 56, -12.5); g.stroke();
    g.strokeStyle = O; g.lineWidth = 1.2;

    // panel merah besar
    g.fillStyle = lin(g, 0, -22, 0, 2, [[0, '#d63c36'], [1, '#8e1c1c']]);
    g.beginPath();
    g.moveTo(-31, -20); g.lineTo(34, -22);
    g.quadraticCurveTo(50, -22, 53, -12);
    g.quadraticCurveTo(48, -1, 34, 2);
    g.lineTo(-25, 2);
    g.quadraticCurveTo(-35, -6, -31, -20);
    g.closePath(); g.fill();
    g.strokeStyle = '#5a1010'; g.stroke(); g.strokeStyle = O;

    // jendela bulat
    g.fillStyle = '#f1e6c8';
    [[8, -14], [20, -14], [32, -12]].forEach(function (p) {
      g.beginPath(); g.arc(p[0], p[1], 1.8, 0, TAU); g.fill(); g.lineWidth = 0.8; g.stroke();
    });
    g.lineWidth = 1.2;

    // lingkaran bernomor "1"
    g.fillStyle = '#2a2a2e';
    g.beginPath(); g.arc(-12, -8, 7, 0, TAU); g.fill();
    g.fillStyle = '#b32a2a';
    g.beginPath(); g.arc(-12, -8, 4.8, 0, TAU); g.fill();
    g.fillStyle = '#f3e8c8';
    g.fillRect(-12.6, -11.6, 1.6, 7.2);

    // kepala singa matahari di haluan
    const cx = 58, cy = -16;
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12 - 0.4;
      g.fillStyle = i % 2 ? '#f0862a' : '#ffae2c';
      g.beginPath();
      g.moveTo(cx + Math.cos(a - 0.24) * 8, cy + Math.sin(a - 0.24) * 8);
      g.lineTo(cx + Math.cos(a) * 15.5, cy + Math.sin(a) * 15.5);
      g.lineTo(cx + Math.cos(a + 0.24) * 8, cy + Math.sin(a + 0.24) * 8);
      g.closePath(); g.fill(); g.stroke();
    }
    g.fillStyle = '#ffd23f';
    g.beginPath(); g.arc(cx, cy, 8.4, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#f5a33a';
    g.beginPath(); g.arc(cx + 3.6, cy + 3, 2.6, 0, TAU); g.fill();     // pipi
    g.fillStyle = O;
    g.beginPath(); g.arc(cx - 0.5, cy - 2.4, 1.5, 0, TAU); g.arc(cx + 4.4, cy - 2.6, 1.5, 0, TAU); g.fill();
    g.lineWidth = 1;
    g.beginPath(); g.arc(cx + 2, cy + 1.2, 3.4, 0.25, Math.PI - 0.35); g.stroke();   // senyum
    g.lineWidth = 1.2;
  }

  function flag(g, x, y, t, ph) {
    const w = Math.sin(t * 5 + ph) * 1.4;
    g.fillStyle = '#14141a';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 7, y - 2 + w, x + 15, y + w * 0.6);
    g.lineTo(x + 15, y + 9 + w * 0.6);
    g.quadraticCurveTo(x + 7, y + 8 + w, x, y + 9);
    g.closePath(); g.fill();
    g.fillStyle = '#f4efe0';
    g.beginPath(); g.arc(x + 7.5, y + 4.6 + w * 0.3, 1.9, 0, TAU); g.fill();
  }

  function sunny(c, x, hz, t, dayK) {
    if (!SUN.cv) {                                            // gambar bagian diam sekali saja
      SUN.cv = document.createElement('canvas');
      SUN.cv.width = SUN.W * SUN.R;
      SUN.cv.height = SUN.H * SUN.R;
      const g = SUN.cv.getContext('2d');
      g.scale(SUN.R, SUN.R);
      g.translate(SUN.OX, SUN.OY);
      paintSunny(g);
      // siluet gelap (dibuat sekali) untuk meredupkan kapal saat senja/malam tanpa ctx.filter
      SUN.dark = document.createElement('canvas');
      SUN.dark.width = SUN.cv.width;
      SUN.dark.height = SUN.cv.height;
      const d = SUN.dark.getContext('2d');
      d.drawImage(SUN.cv, 0, 0);
      d.globalCompositeOperation = 'source-in';
      d.fillStyle = '#0a1233';
      d.fillRect(0, 0, SUN.dark.width, SUN.dark.height);
    }
    const bob = Math.sin(t * 1.4 + x * 0.01) * 1.8;
    c.save();
    c.translate(x, hz - 3 + bob);                             // dasar sedikit di bawah horizon (ditutup laut)
    c.rotate(Math.sin(t * 1.2 + x * 0.01) * 0.016);
    c.drawImage(SUN.cv, -SUN.OX, -SUN.OY, SUN.W, SUN.H);
    if (dayK < 0.98) {                                        // redup saat senja & malam
      c.globalAlpha = (1 - dayK) * 0.6;
      c.drawImage(SUN.dark, -SUN.OX, -SUN.OY, SUN.W, SUN.H);
      c.globalAlpha = 1;
    }
    flag(c, -21.5, -88, t, 0);
    flag(c, 13, -98, t, 1.3);
    c.restore();
  }

  /* ---------- kapal lama (cadangan, tidak dipakai) ---------- */
  function shipOld(c, x, hz, t) {
    const bob = Math.sin(t * 1.4 + x * 0.01) * 1.6;
    c.save();
    c.translate(x, hz + 2 + bob);
    c.rotate(Math.sin(t * 1.2 + x * 0.01) * 0.02);

    // badan kapal
    c.fillStyle = lin(c, 0, -10, 0, 8, [[0, '#5a3818'], [1, '#2e1c0a']]);
    c.strokeStyle = '#1e1208';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-46, -9);
    c.lineTo(46, -9);
    c.lineTo(34, 8);
    c.lineTo(-34, 8);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#d9b25a';
    c.fillRect(-44, -8, 88, 2);
    for (let i = -3; i <= 3; i++) {                  // lubang meriam
      c.fillStyle = '#12100c';
      c.beginPath();
      c.arc(i * 11, -1.5, 1.8, 0, TAU);
      c.fill();
    }

    // tiang & layar
    c.fillStyle = '#4a2f18';
    c.fillRect(-1.6, -74, 3.2, 66);
    const flap = Math.sin(t * 2) * 2;
    c.fillStyle = lin(c, -26, 0, 26, 0, [[0, '#e6e2d6'], [0.5, '#ffffff'], [1, '#d6d2c4']]);
    c.beginPath();
    c.moveTo(1, -68);
    c.quadraticCurveTo(30 + flap, -48, 1, -24);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-1, -62);
    c.quadraticCurveTo(-26 - flap, -44, -1, -21);
    c.closePath();
    c.fill();

    // bendera + tengkorak
    c.fillStyle = '#14141a';
    c.beginPath();
    c.moveTo(2, -80);
    c.lineTo(17 + flap * 0.6, -78);
    c.lineTo(17, -70);
    c.lineTo(2, -69);
    c.closePath();
    c.fill();
    c.fillStyle = '#f4efe0';
    c.beginPath();
    c.arc(9, -74.5, 2.3, 0, TAU);
    c.fill();
    c.restore();
  }

  function ship(c, x, hz, t, dayK) { sunny(c, x, hz, t, dayK); }

  /* ---------- lampu di pagar ---------- */
  function lantern(c, x, y, night, t) {
    if (night > 0.05) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x, y + 4, 1, x, y + 4, 30);
      g.addColorStop(0, `rgba(255,190,90,${0.7 * night})`);
      g.addColorStop(1, 'rgba(255,170,60,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y + 4, 30, 0, TAU);
      c.fill();
      c.restore();
    }
    c.strokeStyle = '#2a1a10';
    c.lineWidth = 1.4;
    c.fillStyle = '#3a2614';
    c.fillRect(x - 3, y - 2, 6, 2);
    c.fillStyle = night > 0.05 ? '#ffd27a' : '#e8c070';
    c.fillRect(x - 3, y, 6, 8);
    c.strokeRect(x - 3, y, 6, 8);
    c.fillStyle = '#3a2614';
    c.fillRect(x - 4, y + 8, 8, 2);
    if (night > 0.05) {
      c.fillStyle = `rgba(255,240,180,${0.7 + Math.sin(t * 9 + x) * 0.2})`;
      c.fillRect(x - 1.5, y + 2, 3, 4);
    }
  }

  /* ---------- gambar seluruh latar ---------- */
  function draw(c, W, H, G, t, dist) {
    const hz = G - 85;
    const phase = mod(dist / 5000, 4);
    const i = Math.floor(phase);
    const f = phase - i;
    const A = PAL[i];
    const B = PAL[(i + 1) % 4];
    const night = Math.max(0, 1 - Math.abs(phase - 2) / 1.1);
    const sun = Math.max(0, 1 - Math.min(phase, 4 - phase) / 1.4);
    const dayK = clamp(1 - night * 1.2, 0, 1);
    const skyLow = mix(A[1], B[1], f);
    const M = 12;   // lebihkan tepi supaya goyangan layar tidak memperlihatkan celah

    // ---- langit ----
    c.fillStyle = lin(c, 0, 0, 0, hz, [[0, mix(A[0], B[0], f)], [1, skyLow]]);
    c.fillRect(-M, -M, W + 2 * M, hz + M + 1);

    // matahari / bulan + cahaya
    const sx = W * 0.78;
    if (sun > 0) {
      const sy = hz - 40 - sun * 30;
      c.save();
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(sx, sy, 4, sx, sy, 130);
      g.addColorStop(0, `rgba(255,224,150,${0.75 * sun})`);
      g.addColorStop(0.35, `rgba(255,170,100,${0.25 * sun})`);
      g.addColorStop(1, 'rgba(255,150,80,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(sx, sy, 130, 0, TAU);
      c.fill();
      c.restore();
      c.fillStyle = `rgba(255,244,196,${sun})`;
      c.beginPath();
      c.arc(sx, sy, 24, 0, TAU);
      c.fill();
      c.fillStyle = `rgba(255,255,255,${0.5 * sun})`;
      c.beginPath();
      c.arc(sx - 6, sy - 6, 9, 0, TAU);
      c.fill();
    }
    if (night > 0) {
      for (let k = 0; k < 60; k++) {
        const tw = 0.5 + 0.5 * Math.sin(t * (1 + hash(k) * 3) + k);
        c.fillStyle = `rgba(255,255,255,${night * (0.35 + 0.65 * tw)})`;
        const r = hash(k + 99) > 0.85 ? 2 : 1.2;
        c.fillRect(mod(k * 83.7, W), (k * 37.3) % (hz - 40), r, r);
      }
      c.save();
      const mg = c.createRadialGradient(sx, 52, 6, sx, 52, 70);
      mg.addColorStop(0, `rgba(190,210,255,${0.35 * night})`);
      mg.addColorStop(1, 'rgba(190,210,255,0)');
      c.fillStyle = mg;
      c.beginPath();
      c.arc(sx, 52, 70, 0, TAU);
      c.fill();
      c.restore();
      c.fillStyle = `rgba(244,246,255,${night})`;
      c.beginPath();
      c.arc(sx, 52, 17, 0, TAU);
      c.fill();
      c.fillStyle = `rgba(200,208,232,${0.7 * night})`;
      for (const p of [[-5, -3, 3.2], [4, 4, 2.4], [5, -6, 1.8]]) {
        c.beginPath();
        c.arc(sx + p[0], 52 + p[1], p[2], 0, TAU);
        c.fill();
      }
    }

    // ---- warna awan mengikuti waktu ----
    const cBody = mix(mix('#ffffff', skyLow, 0.12), '#27345f', night * 0.8);
    const cShade = mix(mix('#d3e4f4', skyLow, 0.35), '#18204a', night * 0.85);
    const cLight = mix('#ffffff', '#8fa0d0', night * 0.7);

    // awan jauh (kecil, pudar)
    for (let k = 0; k < 5; k++) {
      const cx = mod(k * 190 - dist * 0.012 - t * 2, W + 160) - 70;
      cloud(c, cx, 70 + (k % 3) * 22, 0.55, cBody, cShade, cLight, 0.55);
    }

    // lapisan kabut horizon
    c.fillStyle = lin(c, 0, hz - 46, 0, hz + 2, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(' + mixRGB('#ffffff', skyLow, 0.45).join(',') + ',0.55)']]);
    c.fillRect(-M, hz - 46, W + 2 * M, 48);

    // pulau & kapal
    island(c, mod(260 - dist * 0.05, W + 700) - 200, hz, t, skyLow, dayK);
    island(c, mod(900 - dist * 0.035, W + 900) - 350, hz + 1, t + 2, skyLow, dayK);
    ship(c, mod(700 - dist * 0.03 + t * 8, W + 500) - 150, hz, t, dayK);

    // awan dekat (besar, lebih jelas)
    for (let k = 0; k < 4; k++) {
      const cx = mod(k * 260 - dist * 0.05 - t * 7, W + 220) - 100;
      const cy = 28 + (k % 3) * 30;
      cloud(c, cx, cy, 0.95 + (k % 2) * 0.45, cBody, cShade, cLight, 0.92);
    }

    // ---- laut ----
    c.fillStyle = lin(c, 0, hz, 0, G, [[0, mix(A[2], B[2], f)], [1, mix(A[3], B[3], f)]]);
    c.fillRect(-M, hz, W + 2 * M, G - hz + 6);

    // pantulan matahari/bulan di laut
    const rx = sx;
    const refl = Math.max(sun, night * 0.7);
    if (refl > 0.02) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 16; j++) {
        const y = hz + 3 + j * 4.6;
        const w = 8 + j * 3.2 * (0.6 + 0.4 * hash(j + Math.floor(t * 3)));
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 3.2 + j * 1.7));
        c.fillStyle = night > sun
          ? `rgba(200,215,255,${0.28 * refl * tw})`
          : `rgba(255,214,140,${0.45 * refl * tw})`;
        c.beginPath();
        c.ellipse(rx + Math.sin(t * 1.6 + j) * 4, y, w, 1.5, 0, 0, TAU);
        c.fill();
      }
      c.restore();
    }

    // ombak berlapis
    for (let k = 0; k < 4; k++) {
      const by = hz + 10 + k * k * 3.2 + k * 11;
      const amp = 1.4 + k * 0.8;
      const sp = 1 + k * 0.35;
      const path = dy => {
        c.beginPath();
        for (let x = -M; x <= W + M; x += 8) {
          const y = by + dy + Math.sin(x * (0.026 - k * 0.003) + t * sp - dist * 0.008 * (k + 1)) * amp;
          if (x === -M) c.moveTo(x, y); else c.lineTo(x, y);
        }
      };
      path(1.8);
      c.strokeStyle = `rgba(0,10,40,${0.12 + 0.03 * k})`;
      c.lineWidth = 1.6 + k * 0.5;
      c.stroke();
      path(0);
      c.strokeStyle = `rgba(255,255,255,${0.16 + 0.07 * k})`;
      c.lineWidth = 1.2 + k * 0.5;
      c.stroke();
    }
    // percikan kecil di permukaan laut
    for (let k = 0; k < 14; k++) {
      const tw = Math.max(0, Math.sin(t * 2 + k * 2.3));
      if (tw < 0.5) continue;
      c.fillStyle = `rgba(255,255,255,${0.5 * tw * (0.3 + dayK * 0.7)})`;
      c.fillRect(mod(k * 61 - dist * 0.3, W), hz + 10 + hash(k) * (G - hz - 24), 2, 1);
    }

    // ---- pagar kapal, tali, & lampu ----
    const gap = 90;
    const first = Math.floor(dist / gap);
    const off = -mod(dist, gap);
    const railTop = G - 40;

    // tali melengkung di antara tiang
    c.strokeStyle = 'rgba(30,18,8,.6)';
    c.lineWidth = 2.4;
    for (let x = off - gap, n = first - 1; x < W + gap; x += gap, n++) {
      for (const hy of [railTop + 9, railTop + 21]) {
        c.beginPath();
        c.moveTo(x + 3, hy);
        c.quadraticCurveTo(x + gap / 2, hy + 7, x + gap + 3, hy);
        c.stroke();
      }
    }
    c.strokeStyle = '#d8bf86';
    c.lineWidth = 1.2;
    for (let x = off - gap; x < W + gap; x += gap) {
      for (const hy of [railTop + 9, railTop + 21]) {
        c.beginPath();
        c.moveTo(x + 3, hy);
        c.quadraticCurveTo(x + gap / 2, hy + 7, x + gap + 3, hy);
        c.stroke();
      }
    }

    // tiang
    for (let x = off - gap, n = first - 1; x < W + gap; x += gap, n++) {
      c.fillStyle = '#2e1b0c';
      c.fillRect(x - 1, railTop - 3, 10, G - railTop + 5);
      c.fillStyle = lin(c, x, 0, x + 8, 0, [[0, '#8a5a2b'], [0.5, '#6f4520'], [1, '#4a2d12']]);
      c.fillRect(x, railTop - 2, 8, G - railTop + 2);
      c.fillStyle = 'rgba(255,230,170,.25)';
      c.fillRect(x + 1, railTop - 2, 2, G - railTop + 2);
      c.fillStyle = '#9a6a35';                       // tutup tiang
      c.fillRect(x - 1.5, railTop - 5, 11, 4);
      if (mod(n, 3) === 0) lantern(c, x + 4, railTop - 20, night, t);
    }

    // balok atas pagar
    c.fillStyle = lin(c, 0, railTop + 2, 0, railTop + 8, [[0, '#a8743a'], [1, '#5c3a1a']]);
    c.fillRect(-M, railTop + 1, W + 2 * M, 6);
    c.fillStyle = 'rgba(255,225,160,.35)';
    c.fillRect(-M, railTop + 1, W + 2 * M, 1.4);
    c.fillStyle = 'rgba(0,0,0,.4)';
    c.fillRect(-M, railTop + 7, W + 2 * M, 1.2);

    // ---- dek kayu ----
    c.fillStyle = lin(c, 0, G, 0, H, [[0, '#b27a40'], [0.5, '#8a5a2b'], [1, '#5f3b1a']]);
    c.fillRect(-M, G, W + 2 * M, H - G + M);

    const rows = [G + 3, G + 21, G + 40];
    const plank = 96;
    rows.forEach((ry, r) => {
      const ry2 = r < 2 ? rows[r + 1] : H + 6;
      // celah antar papan
      c.fillStyle = 'rgba(40,22,8,.7)';
      c.fillRect(-M, ry, W + 2 * M, 1.6);
      c.fillStyle = 'rgba(255,220,160,.18)';
      c.fillRect(-M, ry + 1.6, W + 2 * M, 1);
      // sambungan papan (bergeser tiap baris) + paku + serat
      const o2 = -mod(dist + r * 37, plank);
      const f2 = Math.floor((dist + r * 37) / plank);
      for (let x = o2 - plank, n = f2 - 1; x < W + plank; x += plank, n++) {
        c.fillStyle = 'rgba(40,22,8,.65)';
        c.fillRect(x, ry, 1.6, ry2 - ry);
        c.fillStyle = 'rgba(30,16,6,.8)';
        c.fillRect(x + 4, ry + 4, 1.6, 1.6);
        c.fillRect(x + 4, ry2 - 6, 1.6, 1.6);
        const seed = n * 7 + r * 131;
        c.strokeStyle = 'rgba(60,32,10,.35)';
        c.lineWidth = 1;
        for (let g = 0; g < 3; g++) {
          const gy = ry + 5 + hash(seed + g) * Math.max(4, ry2 - ry - 10);
          const gx = x + 10 + hash(seed + g + 20) * 40;
          c.beginPath();
          c.moveTo(gx, gy);
          c.lineTo(gx + 14 + hash(seed + g + 40) * 24, gy + (hash(seed + g + 60) - 0.5) * 1.5);
          c.stroke();
        }
      }
    });

    // tepi atas dek (sorotan) + bayangan di bawah pagar
    c.fillStyle = '#d19a5a';
    c.fillRect(-M, G, W + 2 * M, 2);
    c.fillStyle = lin(c, 0, G, 0, G + 14, [[0, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]);
    c.fillRect(-M, G + 2, W + 2 * M, 14);

    // ---- cahaya & suasana ----
    if (night > 0) {
      c.fillStyle = `rgba(0,6,34,${night * 0.34})`;
      c.fillRect(-M, -M, W + 2 * M, H + 2 * M);
    }
    if (dayK > 0.2) {                                   // sinar matahari lembut
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const x0 = ((k * 0.37 + 0.12) * W + Math.sin(t * 0.3 + k) * 16);
        c.fillStyle = `rgba(255,236,190,${0.045 * dayK})`;
        c.beginPath();
        c.moveTo(x0, 0);
        c.lineTo(x0 + 54, 0);
        c.lineTo(x0 - 70, G);
        c.lineTo(x0 - 150, G);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
    const vg = c.createRadialGradient(W / 2, H * 0.55, H * 0.45, W / 2, H * 0.55, W * 0.72);   // vinyet
    vg.addColorStop(0, 'rgba(0,0,20,0)');
    vg.addColorStop(1, 'rgba(0,0,24,.30)');
    c.fillStyle = vg;
    c.fillRect(-M, -M, W + 2 * M, H + 2 * M);
  }

  window.Scenery = { draw };
})();