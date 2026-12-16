/* props.js — rintangan & item bertema bajak laut (digambar dengan kode + animasi).
 * Nama fungsi sama seperti sebelumnya, jadi spawner.js tidak perlu diubah:
 *   barrel  → peti harta karun bercahaya  (tanah, tengah-bawah)
 *   cannon  → Den Den Mushi merayap pelan (tanah, tengah-bawah)
 *   gull    → bendera bajak laut berkibar (melayang, titik tengah)
 *   ball    → peluru meriam jatuh dari langit (titik tengah)
 *   warning → tanda bahaya di tanah tempat peluru akan jatuh
 *   explosion → ledakan saat peluru mendarat
 *   berry / meat / fruit / candle → item & lilin
 */
(function () {
  const TAU = Math.PI * 2;
  const OUT = '#2a1a10';

  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }

  function star(c, x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y - r);
    c.lineTo(x + r * 0.28, y - r * 0.28);
    c.lineTo(x + r, y);
    c.lineTo(x + r * 0.28, y + r * 0.28);
    c.lineTo(x, y + r);
    c.lineTo(x - r * 0.28, y + r * 0.28);
    c.lineTo(x - r, y);
    c.lineTo(x - r * 0.28, y - r * 0.28);
    c.closePath();
    c.fill();
  }

  /* ---------- Peti harta karun: emas berkilau + cahaya ---------- */
  function barrel(c, x, g, t) {
    t = t || 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    c.save();
    c.translate(x, g);

    // bayangan
    c.fillStyle = 'rgba(0,0,0,.28)';
    c.beginPath();
    c.ellipse(0, 1, 21, 4, 0, 0, TAU);
    c.fill();

    // cahaya dari dalam peti
    c.save();
    c.globalCompositeOperation = 'lighter';
    const gl = c.createRadialGradient(0, -22, 2, 0, -22, 42);
    gl.addColorStop(0, `rgba(255,214,90,${0.6 + 0.25 * pulse})`);
    gl.addColorStop(1, 'rgba(255,190,60,0)');
    c.fillStyle = gl;
    c.beginPath();
    c.arc(0, -22, 42, 0, TAU);
    c.fill();
    // sinar ke atas
    for (let i = -1; i <= 1; i++) {
      c.fillStyle = `rgba(255,230,140,${0.12 + 0.1 * pulse})`;
      c.beginPath();
      c.moveTo(i * 4 - 2, -24);
      c.lineTo(i * 18 - 4, -64);
      c.lineTo(i * 18 + 4, -64);
      c.lineTo(i * 4 + 2, -24);
      c.fill();
    }
    c.restore();

    c.lineWidth = 2;
    c.strokeStyle = OUT;

    // tutup peti (terbuka)
    c.fillStyle = lin(c, 0, -32, 0, -16, [[0, '#8a5a2b'], [1, '#5a3818']]);
    c.beginPath();
    c.moveTo(-16, -16);
    c.lineTo(-14, -31);
    c.quadraticCurveTo(0, -35, 14, -31);
    c.lineTo(16, -16);
    c.closePath();
    c.fill();
    c.stroke();

    // lambang tengkorak
    c.fillStyle = '#f2ecd8';
    c.beginPath();
    c.arc(0, -25, 3.5, 0, TAU);
    c.fill();
    c.strokeStyle = '#f2ecd8';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-7, -21); c.lineTo(7, -29);
    c.moveTo(7, -21); c.lineTo(-7, -29);
    c.stroke();

    // gundukan emas
    c.lineWidth = 2;
    c.strokeStyle = OUT;
    c.fillStyle = lin(c, 0, -28, 0, -14, [[0, '#fff0a0'], [0.5, '#ffcf3f'], [1, '#d99a14']]);
    c.beginPath();
    c.moveTo(-15, -14);
    c.quadraticCurveTo(-9, -29, 0, -22);
    c.quadraticCurveTo(9, -29, 15, -14);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#fff6c0';
    for (const p of [[-9, -20], [-2, -24], [6, -21], [11, -17]]) c.fillRect(p[0], p[1], 2.5, 2.5);

    // badan peti
    c.fillStyle = lin(c, 0, -15, 0, 0, [[0, '#a06a35'], [1, '#6a4020']]);
    c.fillRect(-17, -15, 34, 15);
    c.strokeRect(-17, -15, 34, 15);
    c.strokeStyle = 'rgba(42,26,16,.45)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-17, -8); c.lineTo(17, -8);
    c.moveTo(-6, -15); c.lineTo(-6, 0);
    c.moveTo(6, -15); c.lineTo(6, 0);
    c.stroke();

    // pita besi
    c.lineWidth = 2;
    c.strokeStyle = OUT;
    c.fillStyle = lin(c, 0, 0, 5, 0, [[0, '#e6e9ee'], [1, '#8f949e']]);
    c.fillRect(-17, -15, 5, 15);
    c.fillRect(12, -15, 5, 15);
    c.strokeRect(-17, -15, 5, 15);
    c.strokeRect(12, -15, 5, 15);

    // gembok
    c.fillStyle = '#ffd84a';
    c.fillRect(-3, -14, 6, 7);
    c.strokeRect(-3, -14, 6, 7);

    // kilau
    const k = (t * 1.6) % 3;
    if (k < 1) star(c, -9 + k * 4, -28 - k * 6, 3 + (1 - Math.abs(k - 0.5) * 2) * 3, '#fffbe0');
    star(c, 10, -27 - pulse * 3, 2 + pulse * 2, '#fff6c0');

    c.restore();
  }

  /* ---------- Den Den Mushi: merayap pelan ---------- */
  function cannon(c, x, g, t) {
    t = t || 0;
    const ph = t * 3;
    const w = Math.sin(ph);
    c.save();
    c.translate(x, g);

    // bayangan + jejak lendir
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.beginPath();
    c.ellipse(0, 1, 26, 4, 0, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(190,230,240,.28)';
    c.fillRect(18, -1, 56, 2);

    // antena bergoyang
    c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const ex = -27 + i * 5.5 + Math.sin(t * 5 + i) * 2.5;
      const ey = -35 + (i % 2) * 3 + Math.cos(t * 4 + i) * 1.5;
      c.strokeStyle = '#9fb8a8';
      c.beginPath();
      c.moveTo(-18 + w, -13);
      c.lineTo(ex, ey);
      c.stroke();
      c.fillStyle = '#e4f1e8';
      c.beginPath();
      c.arc(ex, ey, 2.2, 0, TAU);
      c.fill();
    }

    // badan (meregang saat merayap)
    c.lineWidth = 2;
    c.strokeStyle = OUT;
    c.fillStyle = lin(c, 0, -14, 0, 0, [[0, '#f4e2bb'], [1, '#d3b27a']]);
    c.beginPath();
    c.moveTo(-25 + w * 2, 0);
    c.quadraticCurveTo(-28 + w * 2, -15, -15 + w, -15);
    c.lineTo(10, -10 - w);
    c.lineTo(25 - w * 2, 0);
    c.closePath();
    c.fill();
    c.stroke();

    // riak di telapak
    c.strokeStyle = 'rgba(120,80,40,.35)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const rx = -16 + i * 9 + ((ph * 3) % 9);
      c.beginPath();
      c.arc(rx, 0, 3, Math.PI, TAU);
      c.stroke();
    }

    // mata
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(-17 + w, -9, 3.2, 0, TAU);
    c.fill();
    c.fillStyle = '#1b1b2a';
    c.beginPath();
    c.arc(-18 + w, -9, 1.7, 0, TAU);
    c.fill();

    // cangkang ungu
    c.lineWidth = 2;
    c.strokeStyle = OUT;
    const sy = Math.sin(ph) * 0.8;
    const sg = c.createRadialGradient(1, -20 + sy, 2, 5, -16 + sy, 16);
    sg.addColorStop(0, '#b79cf5');
    sg.addColorStop(1, '#5d3fa6');
    c.fillStyle = sg;
    c.beginPath();
    c.arc(5, -16 + sy, 14, 0, TAU);
    c.fill();
    c.stroke();
    c.strokeStyle = '#d8c8ff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(5, -16 + sy, 8.5, 0.4, 5.3);
    c.stroke();
    c.beginPath();
    c.arc(5, -16 + sy, 4, 3.6, 7.4);
    c.stroke();

    c.restore();
  }

  /* ---------- Bendera bajak laut berkibar ---------- */
  function gull(c, x, y, t) {
    t = t || 0;
    c.save();
    c.translate(x, y + Math.sin(t * 4) * 2);
    c.rotate(Math.sin(t * 3) * 0.05);

    // tiang patah
    c.strokeStyle = OUT;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-19, -17);
    c.lineTo(19, -22);
    c.stroke();
    c.strokeStyle = '#8a5a2b';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-19, -17);
    c.lineTo(19, -22);
    c.stroke();

    // kain (kolom bergelombang)
    const N = 9;
    const top = [];
    const bot = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const wv = Math.sin(t * 9 - u * 5) * 3 * u;
      top.push([-15 + u * 30 + wv * 0.4, -18.5 - u * 3.5 + wv * 0.5]);
      const rag = [0, 5, -2, 6, 1, 7, -1, 5, 2, 4][i];
      bot.push([-15 + u * 30 + wv * 0.6, 8 + rag + Math.sin(t * 8 - u * 5) * 3.5 * u]);
    }
    c.lineWidth = 2;
    c.strokeStyle = OUT;
    c.fillStyle = lin(c, 0, -20, 0, 14, [[0, '#2c2c38'], [1, '#121218']]);
    c.beginPath();
    c.moveTo(top[0][0], top[0][1]);
    top.forEach(p => c.lineTo(p[0], p[1]));
    for (let i = N; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]);
    c.closePath();
    c.fill();
    c.stroke();

    // lipatan kain
    c.fillStyle = 'rgba(255,255,255,.07)';
    for (let i = 1; i < N; i += 2) {
      c.beginPath();
      c.moveTo(top[i][0], top[i][1]);
      c.lineTo(top[i + 1][0], top[i + 1][1]);
      c.lineTo(bot[i + 1][0], bot[i + 1][1]);
      c.lineTo(bot[i][0], bot[i][1]);
      c.fill();
    }

    // tengkorak + tulang (ikut bergelombang sedikit)
    c.translate(Math.sin(t * 9 - 2.5) * 1, 0);
    c.strokeStyle = '#f2ecd8';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-9, 1); c.lineTo(9, 8);
    c.moveTo(9, 1); c.lineTo(-9, 8);
    c.stroke();
    c.fillStyle = '#f2ecd8';
    c.beginPath();
    c.arc(0, -4, 6.5, 0, TAU);
    c.fill();
    c.fillRect(-3.5, -1, 7, 5);
    c.fillStyle = '#121218';
    c.fillRect(-4, -5, 2.6, 3);
    c.fillRect(1.4, -5, 2.6, 3);

    // topi jerami
    c.fillStyle = '#f1d27a';
    c.strokeStyle = '#a9842a';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(0, -9.5, 10, 2.8, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, -10, 5.5, Math.PI, 0);
    c.fill();
    c.fillStyle = '#d63a2f';
    c.fillRect(-5.5, -11.5, 11, 2);

    c.restore();
  }

  /* ---------- Peluru meriam yang jatuh (api di belakang) ---------- */
  function ball(c, x, y, t) {
    t = t || 0;
    c.save();
    c.translate(x, y);

    // jejak api & asap di atas (peluru jatuh ke bawah)
    for (let i = 0; i < 5; i++) {
      const f = i / 5;
      const fl = Math.sin(t * 30 + i * 2) * 2;
      c.fillStyle = `rgba(${255},${Math.round(210 - f * 120)},40,${0.75 - f * 0.65})`;
      c.beginPath();
      c.ellipse(fl, -12 - i * 8, 9 - i * 1.2, 11 - i * 0.8, 0, 0, TAU);
      c.fill();
    }
    c.fillStyle = 'rgba(90,90,100,.35)';
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(Math.sin(t * 10 + i) * 4, -50 - i * 10, 6 + i * 2, 0, TAU);
      c.fill();
    }

    // peluru
    const bg = c.createRadialGradient(-4, -4, 1, 0, 0, 13);
    bg.addColorStop(0, '#6b7080');
    bg.addColorStop(0.5, '#24272f');
    bg.addColorStop(1, '#0c0d11');
    c.fillStyle = bg;
    c.strokeStyle = '#05060a';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, 12, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.beginPath();
    c.ellipse(-4, -5, 3.5, 2, -0.6, 0, TAU);
    c.fill();

    // sumbu menyala
    c.strokeStyle = '#8a6a3a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(2, -11);
    c.lineTo(4, -17);
    c.stroke();
    star(c, 4, -18, 3 + Math.sin(t * 40) * 1.2, '#ffe680');

    c.restore();
  }

  /* ---------- Tanda bahaya di tanah ---------- */
  function warning(c, x, g, t, p) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 16);
    c.save();
    c.translate(x, g);
    c.fillStyle = `rgba(255,50,30,${0.18 + 0.22 * pulse})`;
    c.beginPath();
    c.ellipse(0, 0, 34, 7, 0, 0, TAU);
    c.fill();
    c.strokeStyle = `rgba(255,90,60,${0.6 + 0.3 * pulse})`;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 0, 34, 7, 0, 0, TAU);
    c.stroke();
    // cincin mengecil mendekati waktu jatuh
    const r = 34 * (1 - Math.min(1, p || 0));
    c.beginPath();
    c.ellipse(0, 0, Math.max(3, r), Math.max(1, r * 0.2), 0, 0, TAU);
    c.stroke();
    // segitiga seru
    c.fillStyle = `rgba(255,220,60,${0.7 + 0.3 * pulse})`;
    c.beginPath();
    c.moveTo(0, -30);
    c.lineTo(-8, -14);
    c.lineTo(8, -14);
    c.closePath();
    c.fill();
    c.fillStyle = '#7a1008';
    c.fillRect(-1, -26, 2, 6);
    c.fillRect(-1, -18, 2, 2);
    c.restore();
  }

  /* ---------- Ledakan (p: 0 → 1) ---------- */
  function explosion(c, x, y, p) {
    p = Math.max(0, Math.min(1, p));
    const a = 1 - p;
    c.save();
    c.translate(x, y);

    // asap
    for (let i = 0; i < 5; i++) {
      c.fillStyle = `rgba(70,70,80,${0.5 * a})`;
      c.beginPath();
      c.arc((i - 2) * 11, -10 - p * (20 + i * 6), 10 + p * 14, 0, TAU);
      c.fill();
    }

    // bola api
    const r = 14 + 34 * Math.min(1, p * 2.2);
    const fg = c.createRadialGradient(0, -6, 2, 0, -6, r);
    fg.addColorStop(0, `rgba(255,250,210,${a})`);
    fg.addColorStop(0.35, `rgba(255,190,50,${a})`);
    fg.addColorStop(0.75, `rgba(230,70,20,${a * 0.8})`);
    fg.addColorStop(1, 'rgba(120,20,0,0)');
    c.fillStyle = fg;
    c.beginPath();
    c.arc(0, -6, r, 0, TAU);
    c.fill();

    // gelombang kejut
    c.strokeStyle = `rgba(255,236,190,${a * 0.9})`;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, 2, 12 + 62 * p, 3 + 9 * p, 0, 0, TAU);
    c.stroke();

    // percikan
    c.strokeStyle = `rgba(255,220,100,${a})`;
    c.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI + (i / 9) * Math.PI;
      const d1 = 14 + p * 40;
      const d2 = d1 + 8 + (1 - p) * 8;
      c.beginPath();
      c.moveTo(Math.cos(ang) * d1, Math.sin(ang) * d1 * 1.2 - 4);
      c.lineTo(Math.cos(ang) * d2, Math.sin(ang) * d2 * 1.2 - 4);
      c.stroke();
    }

    c.restore();
  }

  /* ---------- Kabut penutup rintangan jebakan (a: 1 = pekat, 0 = hilang) ---------- */
  const FOG = [[-0.40, 0.62, 0.30], [-0.18, 0.42, 0.40], [0.06, 0.52, 0.44], [0.30, 0.38, 0.38],
               [0.48, 0.64, 0.30], [-0.02, 0.16, 0.30], [0.22, 0.18, 0.30], [-0.32, 0.18, 0.24], [0.42, 0.20, 0.24]];

  function fog(c, x, g, w, h, t, a) {
    if (a <= 0.01) return;
    c.save();
    c.globalAlpha = Math.min(1, a);
    // kepulan awan (tiap kepulan bergoyang pelan)
    FOG.forEach((p, i) => {
      const px = x + p[0] * w + Math.sin(t * 1.4 + i * 1.7) * 2.2;
      const py = g - p[1] * h + Math.cos(t * 1.1 + i) * 1.6;
      const r = p[2] * h * (1 + 0.05 * Math.sin(t * 2 + i));
      const gr = c.createRadialGradient(px - r * 0.25, py - r * 0.35, r * 0.1, px, py, r);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(0.55, '#e4edf6');
      gr.addColorStop(1, '#b5c5d7');
      c.fillStyle = gr;
      c.beginPath();
      c.arc(px, py, r, 0, TAU);
      c.fill();
    });
    // kabut tipis menjalar di lantai
    c.fillStyle = 'rgba(240,246,252,.55)';
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      c.ellipse(x + (j - 1.5) * w * 0.3 + Math.sin(t * 0.8 + j) * 6, g - 3, w * 0.3, 4.5, 0, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  /* ---------- Koin emas berputar + kilau ---------- */
  function berry(c, x, y, t) {
    c.save();
    c.translate(x, y + Math.sin(t * 4 + x * 0.05) * 3);
    const sx = 0.4 + 0.6 * Math.abs(Math.cos(t * 4 + x * 0.1));
    c.scale(sx, 1);

    c.fillStyle = lin(c, -10, -10, 10, 10, [[0, '#fff0a0'], [0.5, '#ffc928'], [1, '#c98a0a']]);
    c.strokeStyle = '#8a5a08';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 10, 0, TAU);
    c.fill();
    c.stroke();

    c.strokeStyle = '#ffe680';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, 7, 0, TAU);
    c.stroke();

    c.fillStyle = '#9a6208';
    c.font = 'bold 10px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('B', 0, 1);
    c.restore();

    // kilau
    const k = (t * 1.3 + x * 0.01) % 2;
    if (k < 0.6) star(c, x + 6, y - 7, 2 + Math.sin(k / 0.6 * Math.PI) * 3, '#ffffff');
  }

  /* ---------- Daging bertulang (+1 nyawa) ---------- */
  function meat(c, x, y, t) {
    c.save();
    c.translate(x, y + Math.sin(t * 3 + x) * 3);

    c.strokeStyle = 'rgba(255,255,255,.55)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(-4 + i * 5, -9);
      c.quadraticCurveTo(-7 + i * 5 + Math.sin(t * 4 + i) * 3, -15, -4 + i * 5, -21 - Math.sin(t * 3 + i) * 2);
      c.stroke();
    }

    c.fillStyle = '#f2ecd8';
    c.strokeStyle = '#8f8670';
    c.lineWidth = 1.5;
    c.fillRect(-17, -2, 12, 4);
    for (const p of [[-18, -3], [-18, 3], [17, -3], [17, 3]]) {
      c.beginPath();
      c.arc(p[0], p[1], 3, 0, TAU);
      c.fill();
      c.stroke();
    }
    c.fillRect(8, -2, 9, 4);

    c.fillStyle = lin(c, 0, -8, 0, 8, [[0, '#d97a45'], [1, '#8f3a14']]);
    c.strokeStyle = '#5e220c';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(1, 0, 12, 8, 0, 0, TAU);
    c.fill();
    c.stroke();

    c.fillStyle = '#ee9a8a';
    c.beginPath();
    c.ellipse(-8, 0, 3, 5, 0, 0, TAU);
    c.fill();

    c.fillStyle = 'rgba(255,255,255,.4)';
    c.beginPath();
    c.ellipse(2, -4, 5, 2, -0.3, 0, TAU);
    c.fill();

    c.restore();
  }

  /* ---------- Buah misterius ---------- */
  function fruit(c, x, y, t) {
    c.save();
    c.translate(x, y + Math.sin(t * 3 + x) * 3);

    c.fillStyle = `rgba(190,120,255,${0.25 + Math.sin(t * 6) * 0.12})`;
    c.beginPath();
    c.arc(0, 0, 17, 0, TAU);
    c.fill();

    c.fillStyle = '#b46cf0';
    c.strokeStyle = '#6a2fb0';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 1, 10, 0, TAU);
    c.fill();
    c.stroke();

    c.strokeStyle = '#e3c2ff';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 1, 6, 0.3, 4.5);
    c.stroke();
    c.beginPath();
    c.arc(0, 1, 3, 3.5, 7.2);
    c.stroke();

    c.strokeStyle = '#3aa04a';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, -9);
    c.quadraticCurveTo(3, -15, 8, -14);
    c.stroke();

    c.restore();
  }

  /* ---------- Lilin meleleh (belum dipakai spawner) ---------- */
  function candle(c, x, g, t) {
    t = t || 0;
    c.save();
    c.translate(x, g);
    c.lineWidth = 2;
    c.strokeStyle = OUT;

    c.fillStyle = lin(c, -14, 0, 14, 0, [[0, '#d9cba6'], [0.5, '#f6ecd0'], [1, '#cdbd96']]);
    c.beginPath();
    c.moveTo(-14, 0);
    c.lineTo(-12, -28);
    c.lineTo(12, -28);
    c.lineTo(14, 0);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = '#e4d6b2';
    c.fillRect(-9, -28, 4, 11);
    c.fillRect(2, -28, 4, 16);

    for (const sx of [-6, 6]) {
      c.fillStyle = '#2a1a10';
      c.fillRect(sx - 1, -34, 2, 6);
      c.fillStyle = '#ff9d2e';
      c.beginPath();
      c.ellipse(sx, -38 + Math.sin(t * 12 + sx) * 1, 3, 5, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#ffe680';
      c.beginPath();
      c.ellipse(sx, -37, 1.4, 2.5, 0, 0, TAU);
      c.fill();
    }

    c.restore();
  }

  window.Props = { barrel, cannon, gull, ball, warning, explosion, fog, berry, meat, fruit, candle };
})();