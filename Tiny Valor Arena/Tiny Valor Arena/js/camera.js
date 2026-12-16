// Kamera: mengikuti target dengan halus dan tidak keluar dari batas dunia.
// (x, y) = pojok kiri atas area yang terlihat, dalam koordinat dunia.
class Camera {
  constructor(width, height) {
    this.x = 0;
    this.y = 0;
    this.w = width;
    this.h = height;
    this.bounds = null;      // {x, y, w, h} atau null jika bebas
  }

  // Langsung pindah ke target (dipakai saat scene baru dimulai)
  snapTo(target) {
    this.x = target.x - this.w / 2;
    this.y = target.y - this.h / 2;
    this.clamp();
  }

  // Bergerak mendekati target. Semakin besar smooth, semakin cepat menyusul.
  follow(target, dt, smooth = 8) {
    const k = 1 - Math.exp(-smooth * dt);
    this.x += (target.x - this.w / 2 - this.x) * k;
    this.y += (target.y - this.h / 2 - this.y) * k;
    this.clamp();
  }

  clamp() {
    if (!this.bounds) return;
    const b = this.bounds;
    // jika dunia lebih kecil dari layar, tengahkan
    this.x = b.w <= this.w ? b.x + (b.w - this.w) / 2 : Math.max(b.x, Math.min(this.x, b.x + b.w - this.w));
    this.y = b.h <= this.h ? b.y + (b.h - this.h) / 2 : Math.max(b.y, Math.min(this.y, b.y + b.h - this.h));
  }

  // Geser kanvas supaya menggambar dengan koordinat dunia. Panggil end(ctx) setelah selesai.
  begin(ctx) {
    ctx.save();
    ctx.translate(-Math.round(this.x), -Math.round(this.y));
  }

  end(ctx) {
    ctx.restore();
  }
}
