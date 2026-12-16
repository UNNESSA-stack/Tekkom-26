// enemy.js
class Enemy {
  constructor(x, y, range = 96) {
    this.startX = x; this.x = x; this.y = y; this.w = 28; this.h = 32;
    this.range = range; this.dir = 1; this.speed = 60;
    this.frame = 0; this.frameTime = 0; this.alive = true;
  }
  update(dt, level) {
    if (!this.alive) return;
    this.x += this.dir * this.speed * dt;
    if (this.x > this.startX + this.range) { this.x = this.startX + this.range; this.dir = -1; }
    if (this.x < this.startX - this.range) { this.x = this.startX - this.range; this.dir = 1; }
    const fx = this.dir > 0 ? this.x + this.w + 2 : this.x - 2;
    const fy = this.y + this.h + 4;
    const ground = level.solids.some(s => fx >= s.x && fx <= s.x + s.w && fy >= s.y && fy <= s.y + s.h);
    if (!ground) this.dir *= -1;
    this.frameTime += dt;
    if (this.frameTime >= 0.25) { this.frameTime = 0; this.frame++; }
  }
  intersects(r) {
    return this.x < r.x + r.w && this.x + this.w > r.x &&
           this.y < r.y + r.h && this.y + this.h > r.y;
  }
  draw(ctx, camX, camY) {
    if (!this.alive) return;
    const img = frameImg(ASSET_DEFS.enemy.walk, this.frame);
    if (!img) return;
    ctx.save();
    ctx.translate(this.x - camX + this.w/2, this.y - camY);
    ctx.scale(this.dir, 1);
    ctx.drawImage(img, -16, 0, 32, 32);
    ctx.restore();
  }
}
