/* characters.js — data & gambar 4 kru bajak laut (digambar dengan kode → bisa bergerak).
- Mau tambah/ubah karakter? Edit daftar CHARS di bawah + teks di js/lang/*.js.
- Titik (x, y) = tengah telapak kaki.
 */
(function () {
  const TAU = Math.PI * 2;

  /* ---- DAFTAR KARAKTER (id dipakai di js/lang untuk nama & deskripsi) ---- */
  const CHARS = [
    { id: 'luffy',   name: 'Luffy', title: 'Kapten Topi Jerami', about: 'Kapten kru Topi Jerami yang bercita-cita menjadi Raja Bajak Laut.', skillName: 'Lompat Super', desc: 'Melompat sangat tinggi, bahkan saat sudah di udara.', skill: 'leap', skin: '#f2c9a0', hair: '#2a1a12', shirt: '#d63a2f', pants: '#2f5d9e', hat: 'straw' },
    { id: 'chopper', name: 'Chopper', title: 'Dokter Kru', about: 'Dokter kru berwujud rusa kecil yang pemalu tetapi sangat pandai.', skillName: 'Perisai Dokter', desc: 'Kebal dari semua rintangan selama 3,5 detik.', skill: 'shield', skin: '#e8b07a', hair: '#6b3a1a', shirt: '#f1f1f1', pants: '#e8651a', hat: 'none' },
    { id: 'luffy5',  name: 'Luffy Gear 5', title: 'Pejuang Kebebasan', about: 'Luffy dalam wujud Gear 5 yang lincah, membuat dunia terasa seperti kartun.', skillName: 'Pukulan Kartun', desc: 'Menghancurkan rintangan di depanmu dengan pukulan karet.', skill: 'slash', skin: '#f2c9a0', hair: '#f4f4f8', shirt: '#f4f4f8', pants: '#f4f4f8', hat: 'none' }
  ];

  /* Kotak membulat */
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /* Gambar karakter vektor — o = { t, onGround, vy, duck, landT, hurt, idle } */
  function drawVector(c, x, y, o, d) {
    const ph = o.t * 15;
    const run = o.onGround && !o.duck && !o.idle;

    let sx = 1;
    let sy = 1;
    if (!o.onGround) {
      // Melar saat lompat
      const s = Math.min(Math.abs(o.vy) / 1800, 0.18);
      sy = 1 + s;
      sx = 1 - s;
    }
    if (o.landT > 0) {
      // Gepeng saat mendarat
      sy = 1 - 0.22 * o.landT;
      sx = 1 + 0.22 * o.landT;
    }
    if (o.duck) {
      sy = 0.7;
      sx = 1.15;
    }

    c.save();
    c.translate(x, y);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // Kaki
    for (let i = 0; i < 2; i++) {
      const a = run ? Math.sin(ph + i * Math.PI) * 0.85 : (o.idle ? 0 : (i ? 0.5 : -0.35));
      const hx = i ? 5 : -5;
      const hy = -20 * sy + 2;
      const ex = hx + Math.sin(a) * 16;
      const ey = Math.min(hy + Math.cos(a) * 17, 0);

      c.strokeStyle = d.pants;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(hx, hy);
      c.lineTo(ex, ey);
      c.stroke();

      c.fillStyle = '#3b2a1a';
      c.beginPath();
      c.ellipse(ex + 3, Math.min(ey + 1, 0), 7, 3.5, 0, 0, TAU);
      c.fill();
    }

    // Badan memantul & skala gerak
    const bodyBob = run ? -Math.abs(Math.sin(ph)) * 3 : (o.idle ? Math.sin(o.t * 3) * 0.8 : 0);
    c.translate(0, bodyBob);
    c.scale(sx, sy);

    // Sarung pedang di pinggang
    if (d.sword) {
      c.strokeStyle = '#2b2b2b';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-8, -24);
      c.lineTo(-24, -34);
      c.stroke();

      c.strokeStyle = '#d8b13a';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-8, -24);
      c.lineTo(-12, -26);
      c.stroke();
    }

    // Baju, celana, rompi, & ikat pinggang
    c.fillStyle = d.shirt;
    rr(c, -11, -46, 22, 28, 5);
    c.fill();

    c.fillStyle = d.pants;
    rr(c, -11, -26, 22, 10, 3);
    c.fill();

    if (d.hat === 'straw') {
      c.fillStyle = '#f1d27a';
      c.fillRect(-2, -44, 4, 18);
    }

    c.fillStyle = '#c9892b';
    c.fillRect(-11, -27, 22, 3);

    // Lengan
    let hand = { x: 0, y: 0 };
    for (let i = 0; i < 2; i++) {
      const a = !o.onGround
        ? (i ? 2.6 : -2.6)
        : run
          ? Math.sin(ph + i * Math.PI + Math.PI) * 0.9
          : 0.3;
      const shx = 0;
      const shy = -42;
      const ex = shx + Math.sin(a) * 15;
      const ey = shy + Math.cos(a) * 15;

      c.strokeStyle = d.skin;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(shx, shy);
      c.lineTo(ex, ey);
      c.stroke();

      c.fillStyle = d.skin;
      c.beginPath();
      c.arc(ex, ey, 3.5, 0, TAU);
      c.fill();

      if (i) hand = { x: ex, y: ey };
    }

    // Tongkat navigator
    if (d.staff) {
      c.strokeStyle = '#8a5a2b';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(hand.x - 3, hand.y + 16);
      c.lineTo(hand.x + 5, hand.y - 38);
      c.stroke();

      c.fillStyle = '#ffd23f';
      c.beginPath();
      c.arc(hand.x + 5, hand.y - 40, 4, 0, TAU);
      c.fill();
    }

    // Kepala & rambut
    c.fillStyle = d.skin;
    c.beginPath();
    c.arc(0, -57, 11, 0, TAU);
    c.fill();

    c.fillStyle = d.hair;
    if (d.hat === 'straw') {
      c.beginPath();
      c.arc(0, -58, 11.5, Math.PI, 0);
      c.fill();
    }
    if (d.hat === 'bandana') {
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(i * 5 - 4, -64);
        c.lineTo(i * 5, -76 + Math.abs(i));
        c.lineTo(i * 5 + 4, -64);
        c.fill();
      }
    }
    if (d.hat === 'none') {
      c.beginPath();
      c.arc(0, -58, 12, Math.PI, 0);
      c.fill();

      c.beginPath();
      c.moveTo(-10, -60);
      c.quadraticCurveTo(-18 + Math.sin(o.t * 8) * 2, -50, -12, -42);
      c.lineTo(-6, -50);
      c.fill();
    }
    if (d.hat === 'goggles') {
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.arc(-9 + i * 4.5, -66 + Math.abs(i - 2) * 1.5, 4.2, 0, TAU);
        c.fill();
      }
    }

    // Mata, mulut, hidung, & detail wajah
    const blink = (o.t % 3.2) < 0.12 || o.hurt;
    c.strokeStyle = '#222';
    c.fillStyle = '#222';
    c.lineWidth = 1.8;
    for (const ex of [3, 8.5]) {
      if (blink) {
        c.beginPath();
        c.moveTo(ex - 2, -57);
        c.lineTo(ex + 2, -57);
        c.stroke();
      } else {
        c.beginPath();
        c.arc(ex, -57, 1.7, 0, TAU);
        c.fill();
      }
    }

    c.strokeStyle = '#5a2a1a';
    c.lineWidth = 1.6;
    c.beginPath();
    if (o.hurt) {
      c.arc(6, -50, 2.2, 0, TAU);
    } else {
      c.arc(6, -53, 4, 0.2, Math.PI - 0.2);
    }
    c.stroke();

    if (d.nose) {
      c.fillStyle = d.skin;
      c.beginPath();
      c.moveTo(10, -58);
      c.lineTo(22, -55);
      c.lineTo(10, -53);
      c.fill();
    }
    if (d.id === 'luffy') {
      c.strokeStyle = '#8a4a3a';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(2, -54);
      c.lineTo(2, -50);
      c.stroke();
    }

    // Topi & aksesori kepala
    if (d.hat === 'straw') {
      c.fillStyle = '#f1d27a';
      c.strokeStyle = '#c9a23a';
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(0, -64, 20, 5, 0, 0, TAU);
      c.fill();
      c.stroke();

      c.beginPath();
      c.arc(0, -65, 11, Math.PI, 0);
      c.fill();
      c.stroke();

      c.fillStyle = '#d63a2f';
      c.fillRect(-11, -69, 22, 4);
    }
    if (d.hat === 'bandana') {
      c.fillStyle = '#1b1b1b';
      c.fillRect(-11.5, -66, 23, 4);

      c.beginPath();
      c.moveTo(-11, -65);
      c.lineTo(-21, -62 + Math.sin(o.t * 10) * 3);
      c.lineTo(-11, -62);
      c.fill();
    }
    if (d.hat === 'goggles') {
      c.strokeStyle = '#7a5a2a';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-11, -64);
      c.lineTo(11, -64);
      c.stroke();

      c.fillStyle = 'rgba(255,230,120,.9)';
      c.strokeStyle = '#7a5a2a';
      for (const gx of [-4, 5]) {
        c.beginPath();
        c.arc(gx, -65, 4, 0, TAU);
        c.fill();
        c.stroke();
      }
    }

    c.restore();
  }

  /* Pintu masuk gambar karakter: sprite sheet (kalau ada) → pixel otomatis → vektor biasa */
  function draw(c, x, y, o, d) {
    if (window.Sprites && Sprites.draw(c, x, y, o, d)) return;
    if (window.Pixel) {
      Pixel.draw(c, x, y, o, d, drawVector);
    } else {
      drawVector(c, x, y, o, d);
    }
  }

  window.Chars = {
    list: CHARS,
    byId: id => CHARS.find(h => h.id === id) || CHARS[0],
    draw,
    drawVector,
    rr
  };
})();