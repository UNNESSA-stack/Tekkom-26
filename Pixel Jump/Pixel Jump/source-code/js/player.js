// player.js
class Player {
  constructor(x, y) {
    this.x = x; this.y = y; this.w = 28; this.h = 32;
    this.vx = 0; this.vy = 0; this.onGround = false; this.facing = 1;
    this.state = 'idle'; this.frame = 0; this.frameTime = 0;
    this.speed = 200; this.jumpPower = 430; this.gravity = 1300; this.maxFall = 700;
    this.invincible = 0; this.alive = true;
    this.lives = 3; this.maxLives = 3;
  }
  update(dt, input, level, onCollide) {
    const left = input.left, right = input.right;
    if (left && !right) { this.vx = -this.speed; this.facing = -1; }
    else if (right && !left) { this.vx = this.speed; this.facing = 1; }
    else this.vx = 0;
    if (input.jumpPressed && this.onGround) {
      this.vy = -this.jumpPower; this.onGround = false; AudioEngine.play('jump');
    }
    this.vy += this.gravity * dt;
    if (this.vy > this.maxFall) this.vy = this.maxFall;
    this.x += this.vx * dt; this.resolve(level, 'x');
    this.y += this.vy * dt; this.onGround = false; this.resolve(level, 'y');
    if (!this.onGround) this.state = 'jump';
    else if (Math.abs(this.vx) > 1) this.state = 'run';
    else this.state = 'idle';
    this.frameTime += dt;
    const fps = this.state === 'run' ? 0.12 : 0.35;
    if (this.frameTime >= fps) { this.frameTime = 0; this.frame++; }
    if (this.invincible > 0) this.invincible -= dt;
    for (const c of level.coins) if (!c.taken && this.intersects(c)) {
      c.taken = true; AudioEngine.play('coin'); onCollide('coin');
    }
    for (const p of level.powerups) if (!p.taken && this.intersects(p)) {
      p.taken = true; onCollide(p.kind);
    }
    for (const h of level.hazards) if (this.intersects(h) && this.invincible <= 0) {
      onCollide('hazard'); break;
    }
  }
  resolve(level, axis) {
    for (const s of level.solids) {
      if (!this.intersects(s)) continue;
      if (axis === 'x') {
        if (this.vx > 0) this.x = s.x - this.w;
        else if (this.vx < 0) this.x = s.x + s.w;
        this.vx = 0;
      } else {
        if (this.vy > 0) { this.y = s.y - this.h; this.vy = 0; this.onGround = true; }
        else if (this.vy < 0) { this.y = s.y + s.h; this.vy = 0; }
      }
    }
  }
  intersects(s) {
    return this.x < s.x + s.w && this.x + this.w > s.x &&
           this.y < s.y + s.h && this.y + this.h > s.y;
  }
  hit() {
    if (this.invincible > 0) return false;
    this.invincible = 1.5; AudioEngine.play('hit'); return true;
  }
  draw(ctx, camX, camY) {
    if (this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0) return;
    let img;
    if (this.state === 'jump') img = frameImg(ASSET_DEFS.player.jump, 0);
    else if (this.state === 'run') img = frameImg(ASSET_DEFS.player.run, this.frame);
    else img = frameImg(ASSET_DEFS.player.idle, this.frame);
    if (!img) return;
    ctx.save();
    ctx.translate(this.x - camX + this.w/2, this.y - camY);
    ctx.scale(this.facing, 1);
    ctx.drawImage(img, -16, 0, 32, 32);
    ctx.restore();
  }
}
