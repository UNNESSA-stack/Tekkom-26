// Efek visual: getar layar, jeda singkat saat kena (hit-stop), angka damage, dan asap/ledakan.
const Effects = {
  shakeTime: 0,
  shakePower: 0,
  freeze: 0,        // sisa waktu jeda (detik): selama > 0, gameplay berhenti sebentar
  popups: [],       // angka melayang
  puffs: [],        // animasi sekali jalan dari sprite sheet persegi

  clear() {
    this.shakeTime = 0;
    this.freeze = 0;
    this.popups = [];
    this.puffs = [];
  },

  shake(power, duration) {
    if (power >= this.shakePower || this.shakeTime <= 0) {
      this.shakePower = power;
      this.shakeTime = duration;
    }
  },

  hitStop(seconds) {
    this.freeze = Math.max(this.freeze, seconds);
  },

  frozen() {
    return this.freeze > 0;
  },

  // Angka melayang naik lalu memudar
  popup(x, y, text, color = '#ffffff') {
    this.popups.push({ x, y, text, color, life: 0.8, age: 0 });
  },

  // Animasi sekali jalan dari sprite sheet persegi (frame berjajar). Misal 'dust' atau 'explosion'.
  puff(x, y, imageName, scale = 1, fps = 18) {
    const img = Assets.get(imageName);
    this.puffs.push({ x, y, img, size: img.height, frames: Math.floor(img.width / img.height), fps, scale, time: 0 });
  },

  update(dt) {
    if (this.freeze > 0) this.freeze -= dt;
    if (this.shakeTime > 0) this.shakeTime -= dt;
    for (const p of this.popups) p.age += dt;
    this.popups = this.popups.filter((p) => p.age < p.life);
    for (const f of this.puffs) f.time += dt;
    this.puffs = this.puffs.filter((f) => f.time * f.fps < f.frames);
  },

  // Geseran acak untuk kamera selama getar
  shakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const p = this.shakePower * Math.min(1, this.shakeTime * 6);
    return { x: (Math.random() * 2 - 1) * p, y: (Math.random() * 2 - 1) * p };
  },

  // Gambar di koordinat dunia (di dalam camera.begin/end)
  drawWorld(ctx) {
    for (const f of this.puffs) {
      const i = Math.floor(f.time * f.fps);
      const s = f.size * f.scale;
      ctx.drawImage(f.img, i * f.size, 0, f.size, f.size, Math.round(f.x - s / 2), Math.round(f.y - s / 2), s, s);
    }
    ctx.font = 'bold 22px ' + UI.FONT;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000';
    for (const p of this.popups) {
      const t = p.age / p.life;
      ctx.globalAlpha = 1 - t * t;
      const y = p.y - t * 36;
      ctx.strokeText(p.text, p.x, y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
};
