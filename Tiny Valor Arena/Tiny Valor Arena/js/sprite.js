// Sprite beranimasi dari sprite sheet satu baris (frame berjajar ke kanan).
// Contoh: new AnimatedSprite({ idle: {image, frames: 8, fps: 8}, run: {...} }, 192)
class AnimatedSprite {
  constructor(animations, frameSize) {
    this.animations = animations;   // { nama: {image, frames, fps, loop} }
    this.frameW = frameSize;
    this.frameH = frameSize;
    this.current = null;
    this.time = 0;
    this.finished = false;
  }

  play(name, restart = false) {
    if (this.current === name && !restart) return;
    this.current = name;
    this.time = 0;
    this.finished = false;
  }

  update(dt) {
    const a = this.animations[this.current];
    if (!a) return;
    this.time += dt;
    const total = a.frames / a.fps;
    if (a.loop === false && this.time >= total) {
      this.time = total - 0.0001;   // tahan di frame terakhir
      this.finished = true;
    }
  }

  frameIndex() {
    const a = this.animations[this.current];
    return Math.floor(this.time * a.fps) % a.frames;
  }

  // Gambar dengan pusat sprite di (x, y). flip = true untuk menghadap kiri.
  draw(ctx, x, y, flip = false, alpha = 1, scale = 1) {
    const a = this.animations[this.current];
    if (!a) return;
    const sx = this.frameIndex() * this.frameW;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(flip ? -scale : scale, scale);
    ctx.drawImage(a.image, sx, 0, this.frameW, this.frameH,
      -this.frameW / 2, -this.frameH / 2, this.frameW, this.frameH);
    ctx.restore();
  }
}
