// Daging yang jatuh dari musuh: memulihkan nyawa saat disentuh, tertarik ke pemain jika dekat.
class MeatPickup {
  constructor(world, x, y) {
    this.world = world;
    this.x = x;
    this.y = y;
    this.life = 12;
    this.age = 0;
    this.dead = false;
  }

  get sortY() { return this.y; }

  update(dt) {
    this.age += dt;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
    const p = this.world.player;
    const dx = p.x - this.x, dy = p.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 90 && p.state !== 'dead') {        // tertarik ke pemain
      this.x += (dx / dist) * 180 * dt;
      this.y += (dy / dist) * 180 * dt;
    }
    if (dist < 28 && p.state !== 'dead') {
      p.heal(2);
      Sound.play('pickup', 0.5);
      this.dead = true;
    }
  }

  draw(ctx) {
    // berkedip saat hampir hilang
    if (this.life < 3 && Math.floor(this.age * 8) % 2 === 0) return;
    const bob = Math.sin(this.age * 5) * 3;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(Assets.get('meat'), Math.round(this.x - 24), Math.round(this.y - 40 + bob), 48, 48);
  }
}
