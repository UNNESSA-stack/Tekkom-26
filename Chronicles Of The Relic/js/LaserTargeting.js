/**
 * LaserTargeting.js (LaserTargetingSystem)
 * Indikator Laser Merah Naga sebelum serangan aktif (hanya jalur LOW untuk JUMP atau HIGH untuk SLIDE).
 */
class LaserTargeting {
  constructor(vfx) {
    this.vfx = vfx;
    this.active = false;
    this.originX = 0;
    this.originY = 0;
    this.targetY = 0;
    this.currentY = 0;
    this.bandHeight = 52;
    this.elapsed = 0;
    this.duration = 1.5;
  }

  reset() {
    this.active = false;
    this.vfx.setDangerState(false);
  }

  startLaneTarget(originX, originY, targetY, bandHeight, duration) {
    this.active = true;
    this.originX = originX;
    this.originY = originY;
    this.targetY = targetY;
    this.currentY = targetY;
    this.bandHeight = bandHeight;
    this.elapsed = 0;
    this.duration = duration;
  }

  update(dt, originX, originY, playerBox) {
    if (!this.active) {
      this.vfx.setDangerState(false);
      return;
    }
    this.originX = originX;
    this.originY = originY;
    this.elapsed += dt;

    if (Math.random() < 0.55) {
      this.vfx.spawnEnergyCharge(playerBox.x + playerBox.w * 0.5, this.currentY);
    }

    const half = this.bandHeight * 0.5;
    const inDanger = playerBox.y + playerBox.h > this.currentY - half && playerBox.y < this.currentY + half;
    this.vfx.setDangerState(inDanger);
  }

  draw(ctx, viewWidth) {
    if (!this.active) return;

    const progress = Math.min(1, this.elapsed / this.duration);
    const intensity = 0.4 + progress * 0.6;
    const pulse = 1 + Math.sin(this.elapsed * 26) * 0.18;

    ctx.save();
    ctx.fillStyle = `rgba(220, 20, 60, ${0.08 + progress * 0.12})`;
    ctx.fillRect(this.originX, this.currentY - this.bandHeight * 0.5, viewWidth - this.originX, this.bandHeight);

    ctx.strokeStyle = `rgba(255, 25, 65, ${0.42 * intensity})`;
    ctx.lineWidth = (12 + progress * 10) * pulse;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.originX, this.originY);
    ctx.lineTo(viewWidth, this.currentY);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 70, 100, ${0.8 * intensity})`;
    ctx.lineWidth = (4 + progress * 3) * pulse;
    ctx.beginPath();
    ctx.moveTo(this.originX, this.originY);
    ctx.lineTo(viewWidth, this.currentY);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 225, 235, ${0.95 * intensity})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(this.originX, this.originY);
    ctx.lineTo(viewWidth, this.currentY);
    ctx.stroke();
    ctx.restore();
  }
}
