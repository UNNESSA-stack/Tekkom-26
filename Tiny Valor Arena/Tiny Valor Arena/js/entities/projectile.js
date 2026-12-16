// Anak panah musuh: terbang lurus, melukai pemain jika kena, hilang saat menabrak benda atau habis waktu.
class Arrow {
  constructor(world, x, y, dirX, dirY, damage) {
    this.world = world;
    this.x = x;
    this.y = y;
    this.dirX = dirX;
    this.dirY = dirY;
    this.speed = 300;
    this.damage = damage;
    this.r = 8;
    this.life = 3;
    this.dead = false;
  }

  get sortY() { return this.y; }

  update(dt) {
    this.x += this.dirX * this.speed * dt;
    this.y += this.dirY * this.speed * dt;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;

    const p = this.world.player;
    if (!this.dead && Math.hypot(p.x - this.x, p.y - this.y) < this.r + p.r) {
      if (p.hurt(this.damage, this.x - this.dirX * 20, this.y - this.dirY * 20)) this.dead = true;
    }
    // menabrak benda padat atau keluar arena
    const b = this.world.bounds;
    if (this.x < b.x || this.x > b.x + b.w || this.y < b.y || this.y > b.y + b.h) this.dead = true;
    for (const s of this.world.solids) {
      const hit = s.w !== undefined
        ? (this.x > s.x && this.x < s.x + s.w && this.y > s.y && this.y < s.y + s.h)
        : Math.hypot(this.x - s.x, this.y - s.y) < s.r;
      if (hit) { this.dead = true; break; }
    }
  }

  draw(ctx) {
    const skin = typeof ENEMY_SKINS !== 'undefined' ? ENEMY_SKINS.archer : null;
    if (skin && skin.art && skin.projectile === 'orb') { this.drawOrb(ctx); return; }
    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y - 18));
    ctx.rotate(Math.atan2(this.dirY, this.dirX));
    const img = Assets.get('arrow');
    ctx.drawImage(img, -32, -32, 64, 64);
    ctx.restore();
  }

  // Bola sihir ungu (untuk pemanah berupa penyihir): inti terang, cahaya, dan ekor memudar
  drawOrb(ctx) {
    const cy = this.y - 18;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 4; i >= 1; i--) {                      // ekor di belakang arah terbang
      const tx = this.x - this.dirX * i * 9;
      const ty = cy - this.dirY * i * 9;
      ctx.fillStyle = 'rgba(170, 90, 255, ' + (0.16 * (5 - i)) + ')';
      ctx.beginPath();
      ctx.arc(tx, ty, 9 - i, 0, Math.PI * 2);
      ctx.fill();
    }
    const g = ctx.createRadialGradient(this.x, cy, 1, this.x, cy, 17);
    g.addColorStop(0, 'rgba(255, 240, 255, 1)');
    g.addColorStop(0.35, 'rgba(190, 110, 255, 0.85)');
    g.addColorStop(1, 'rgba(120, 40, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(this.x, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
