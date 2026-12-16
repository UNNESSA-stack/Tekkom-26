// Perkakas gambar UI sederhana di atas canvas: teks berkontur, panel, tombol, dan hati.
const UI = {
  FONT: '"Pixelify Sans", "Trebuchet MS", Verdana, sans-serif',

  // Teks dengan kontur supaya terbaca di atas gambar apa pun
  text(ctx, str, x, y, size, color = '#fff', align = 'left', outline = '#000') {
    ctx.font = 'bold ' + size + 'px ' + this.FONT;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, size / 7);   // kontur tipis supaya huruf kecil tetap terbaca
    ctx.strokeStyle = outline;
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
    ctx.textAlign = 'left';
  },

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },

  // Panel bergaya kertas (kind = 'paper') atau kayu (kind = 'wood')
  panel(ctx, x, y, w, h, kind = 'paper') {
    const style = kind === 'wood'
      ? { fill: '#6b4426', border: '#2f1c0e', inner: '#8a5a34' }
      : { fill: '#f0dcb4', border: '#7a5230', inner: '#e3c995' };
    this.roundRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = style.fill;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = style.border;
    ctx.stroke();
    this.roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 8);
    ctx.lineWidth = 2;
    ctx.strokeStyle = style.inner;
    ctx.stroke();
  },

  // Apakah mouse sedang di dalam persegi ini?
  hover(x, y, w, h) {
    const m = Input.mouse;
    return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
  },

  // Tombol: digambar lalu mengembalikan true jika baru saja diklik
  button(ctx, label, x, y, w, h, color = 'blue', size = 28) {
    const over = this.hover(x, y, w, h);
    if (over) Input.cursor = 'pointer';
    const base = color === 'red' ? ['#d24b4b', '#ef6a6a', '#7a1f1f'] : ['#3b82b8', '#5aa2d8', '#1c4a72'];
    this.roundRect(ctx, x, y + 4, w, h, 12);
    ctx.fillStyle = base[2];
    ctx.fill();
    this.roundRect(ctx, x, y + (over ? 2 : 0), w, h, 12);
    ctx.fillStyle = over ? base[1] : base[0];
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f4ecd0';
    ctx.stroke();
    this.text(ctx, label, x + w / 2, y + h / 2 + size * 0.34 + (over ? 2 : 0), size, '#fff', 'center', '#10263a');
    if (over && Input.clicked) {
      Input.consumeClick();
      Sound.play('ui', 0.5);
      return true;
    }
    return false;
  },

  // Satu hati. fraction 0..1 = seberapa penuh.
  heart(ctx, cx, cy, size, fraction) {
    const path = () => {
      const s = size;
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.42);
      ctx.bezierCurveTo(cx - s * 0.85, cy - s * 0.05, cx - s * 0.52, cy - s * 0.7, cx, cy - s * 0.25);
      ctx.bezierCurveTo(cx + s * 0.52, cy - s * 0.7, cx + s * 0.85, cy - s * 0.05, cx, cy + s * 0.42);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = '#3a1218';
    ctx.fill();
    if (fraction > 0) {
      ctx.save();
      path();
      ctx.clip();
      ctx.fillStyle = '#e2323a';
      ctx.fillRect(cx - size, cy - size, size * 2 * fraction, size * 2);   // isi dari kiri
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(cx - size, cy - size * 0.6, size * 2 * fraction, size * 0.22);
      ctx.restore();
    }
    path();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1a0609';
    ctx.stroke();
  },

  // Deretan hati. Satu hati = 4 poin nyawa.
  hearts(ctx, hp, maxHp, x, y, size = 17) {
    const count = Math.ceil(maxHp / 4);
    for (let i = 0; i < count; i++) {
      const fill = Math.max(0, Math.min(1, (hp - i * 4) / 4));
      this.heart(ctx, x + size + i * (size * 2 + 4), y + size, size, fill);
    }
  }
};
