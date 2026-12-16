// Lambang judul bergaya "Tiny Swords: Warfare": dua pedang bersilang di belakang medali,
// pita perkamen berjudul ARENA, dua gada emas bersilang di bawah, pohon di tepi layar.
// Seluruh lambang DIGAMBAR OLEH KODE (tanpa gambar tambahan) ke kanvas kecil sekali saja,
// lalu diperbesar 2x tanpa smoothing agar terlihat seperti pixel art.
// Mau ganti dengan gambar buatan sendiri? Lihat ASET_JUDUL.md (opsional).
const TitleArt = {
  W: 260, H: 168, S: 2,     // ukuran kanvas kecil dan skala tampil
  cache: null,
  OUT: '#2a1d1a',           // warna garis tepi

  build() {
    const c = document.createElement('canvas');
    c.width = this.W; c.height = this.H;
    const g = c.getContext('2d');
    const cx = 130, my = 68;                 // pusat medali
    this.mace(g, cx, 102, -36);
    this.mace(g, cx, 102, 36);
    this.sword(g, cx, my, -48);
    this.sword(g, cx, my, 48);
    this.medal(g, cx, my);
    this.scroll(g, 26, 84, 208, 38);
    // buat tepi tajam ala pixel art (dilewati diam-diam jika browser melarang membaca piksel)
    try {
      const d = g.getImageData(0, 0, this.W, this.H), p = d.data;
      for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 110 ? 255 : 0;
      g.putImageData(d, 0, 0);
    } catch (e) { /* biarkan apa adanya */ }
    this.cache = c;
  },

  outline(g, fill) { g.fillStyle = fill; g.fill(); g.lineWidth = 2; g.strokeStyle = this.OUT; g.lineJoin = 'round'; g.stroke(); },

  sword(g, x, y, deg) {
    g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180);
    // gagang dan pomel
    g.beginPath(); g.rect(-3, 26, 6, 15); this.outline(g, '#7a4a24');
    g.beginPath(); g.arc(0, 44, 4.5, 0, 7); this.outline(g, '#e7b73a');
    // bilah
    g.beginPath(); g.moveTo(-12, 24); g.lineTo(-12, -72); g.lineTo(0, -94); g.lineTo(12, -72); g.lineTo(12, 24); g.closePath();
    this.outline(g, '#b9cbdb');
    g.fillStyle = '#e8f1f8'; g.fillRect(-10.5, -70, 9, 92);    // sisi terang
    g.fillStyle = '#8097ab'; g.fillRect(3, -70, 7.5, 92);     // sisi gelap
    g.fillStyle = '#5d7388'; g.fillRect(-1, -76, 2, 98);      // alur tengah
    // penahan tangan emas
    g.beginPath(); g.rect(-21, 22, 42, 8); this.outline(g, '#e7b73a');
    g.fillStyle = '#fbe08a'; g.fillRect(-19, 24, 38, 2);
    g.restore();
  },

  mace(g, x, y, deg) {
    g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180);
    g.beginPath(); g.rect(-3.5, -40, 7, 80); this.outline(g, '#8a5a2b');
    // duri-duri
    for (let i = 0; i < 8; i++) {
      g.save(); g.translate(0, 58); g.rotate(i * Math.PI / 4);
      g.beginPath(); g.moveTo(-4.5, -9); g.lineTo(0, -19); g.lineTo(4.5, -9); g.closePath(); this.outline(g, '#f2c230');
      g.restore();
    }
    g.beginPath(); g.arc(0, 58, 11.5, 0, 7); this.outline(g, '#f2c230');
    g.fillStyle = '#c98f1a'; g.beginPath(); g.arc(2.5, 60.5, 7, 0, 7); g.fill();
    g.fillStyle = '#fff1a8'; g.fillRect(-6, 52, 4, 4);
    g.beginPath(); g.rect(-7, 36, 14, 6); this.outline(g, '#e7b73a');
    g.restore();
  },

  medal(g, x, y) {
    const ring = (r, col) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); };
    ring(35, this.OUT); ring(33, '#b4bdc8'); ring(27, '#7d8a99'); ring(24, this.OUT); ring(22, '#4a6a8a');
    // baut di cincin
    g.fillStyle = '#5a6675';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; g.fillRect(Math.round(x + Math.cos(a) * 30) - 1, Math.round(y + Math.sin(a) * 30) - 1, 3, 3); }
    // perisai
    g.beginPath(); g.moveTo(x - 13, y - 13); g.lineTo(x + 13, y - 13); g.lineTo(x + 13, y + 3); g.quadraticCurveTo(x + 11, y + 15, x, y + 21);
    g.quadraticCurveTo(x - 11, y + 15, x - 13, y + 3); g.closePath(); this.outline(g, '#f4f1e6');
    g.save(); g.clip();
    g.fillStyle = '#4f9ad0'; g.fillRect(x - 13, y - 13, 13, 17); g.fillRect(x, y + 4, 13, 20);
    g.restore();
    // plat nama "ARENA" di atas medali (teks digambar di draw())
    g.beginPath(); g.rect(x - 48, y - 41, 96, 18); this.outline(g, '#2f4b66');
    g.fillStyle = '#e7b73a'; g.fillRect(x - 46, y - 39, 92, 2);
    g.fillStyle = '#1d3350'; g.fillRect(x - 46, y - 36, 92, 11);
    g.fillStyle = '#e7b73a'; g.fillRect(x - 50, y - 36, 3, 11); g.fillRect(x + 47, y - 36, 3, 11);
  },

  scroll(g, x, y, w, h) {
    // lipatan belakang di kedua ujung
    for (const s of [0, 1]) {
      const ex = s ? x + w - 16 : x - 10;
      g.beginPath();
      g.moveTo(ex, y + 7); g.lineTo(ex + 26, y + 7); g.lineTo(ex + 26, y + h + 7); g.lineTo(ex, y + h + 7);
      g.lineTo(ex + (s ? 8 : 6), y + h * 0.5 + 7); g.closePath();
      this.outline(g, '#a98857');
    }
    // badan perkamen dengan ujung sobek
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y);
    for (let i = 0; i <= 5; i++) g.lineTo(x + w + (i % 2 ? -5 : 2), y + (h / 5) * i);
    g.lineTo(x + w, y + h);
    g.lineTo(x, y + h);
    for (let i = 5; i >= 0; i--) g.lineTo(x + (i % 2 ? 5 : -2), y + (h / 5) * i);
    g.closePath();
    this.outline(g, '#efdcae');
    // bayangan bawah dan bintik kertas
    g.fillStyle = '#d9c08a'; g.fillRect(x + 4, y + h - 5, w - 8, 3);
    g.fillStyle = '#fbefc8'; g.fillRect(x + 6, y + 3, w - 12, 2);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = i % 2 ? 'rgba(160,120,60,0.35)' : 'rgba(255,250,220,0.5)';
      g.fillRect(x + 6 + ((i * 37) % (w - 12)), y + 6 + ((i * 13) % (h - 12)), 2, 1);
    }
  },

  // Pohon bergoyang (Tree1.png = 8 frame 192x256) di kiri dan kanan layar
  trees(ctx, t) {
    const img = Assets.get('tree1');
    const spots = [[24, 200], [30, 440], [936, 200], [930, 440]];
    const frame = Math.floor(t * 8) % 8;
    for (const s of spots) ctx.drawImage(img, frame * 192, 0, 192, 256, s[0] - 125, s[1] - 300, 250, 333);
  },

  // Pemandangan kerajaan di kiri (biru) dan kanan (merah) seperti sampul Warfare. Hanya aset bawaan.
  scenery(ctx, t) {
    const put = (name, x, footY, sc) => {
      const img = Assets.get(name);
      if (!img) return;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath(); ctx.ellipse(x, footY - 4, img.width * sc * 0.42, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(img, Math.round(x - img.width * sc / 2), Math.round(footY - img.height * sc), img.width * sc, img.height * sc);
    };
    ctx.imageSmoothingEnabled = false;
    put('blueCastle', 140, 392, 0.8);   put('blueTower', 246, 300, 0.7);
    put('redCastle', 820, 392, 0.8);    put('redTower', 714, 300, 0.7);
  },

  sparkle(ctx, x, y, size, a) {
    if (a <= 0.02) return;
    ctx.fillStyle = 'rgba(255, 255, 255, ' + a + ')';
    ctx.fillRect(Math.round(x - size), Math.round(y - 1), size * 2, 3);
    ctx.fillRect(Math.round(x - 1), Math.round(y - size), 3, size * 2);
  },

  // cx = tengah layar, t = waktu berjalan (detik)
  draw(ctx, cx, t) {
    if (!this.cache) this.build();
    const S = this.S, bob = Math.round(Math.sin(t * 2) * 3);
    const ox = cx - this.W * S / 2, oy = 6 + bob;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.cache, ox, oy, this.W * S, this.H * S);

    // kilau di ujung pedang (ujung = 94 piksel dari pusat, miring 48 derajat)
    const k = Math.PI * 48 / 180;
    [-1, 1].forEach((dir, i) => {
      this.sparkle(ctx, ox + (130 + dir * 94 * Math.sin(k)) * S, oy + (68 - 94 * Math.cos(k)) * S + 6, 9, Math.max(0, Math.sin(t * 2.2 + i * 3)));
    });

    // teks: ARENA emas di plat medali, TINY VALOR besar merah di perkamen
    UI.text(ctx, 'ARENA', cx, oy + (68 - 30.5) * S + 7, 24, '#ffe9a0', 'center', '#0e1c30');
    const ty = oy + 103 * S + 18;
    UI.text(ctx, 'TINY VALOR', cx, ty + 5, 56, '#5a1414', 'center', '#5a1414');
    UI.text(ctx, 'TINY VALOR', cx, ty, 56, '#d24a3e', 'center', '#5a1414');
  }
};
