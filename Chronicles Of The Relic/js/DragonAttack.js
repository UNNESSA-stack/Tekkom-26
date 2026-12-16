/**
 * DragonAttack.js
 * Seluruh serangan Naga (Charge Bawah/Atas & Fire Breath) dirancang agar 100% dapat dihindari dengan JUMP atau SLIDE.
 */
class DragonAttack {
  constructor(audio, vfx) {
    this.audio = audio;
    this.vfx = vfx;

    this.type = 'charge'; // 'charge' | 'fire_breath'
    this.pattern = 'low'; // 'low' (JUMP) | 'high' (SLIDE)
    this.projectiles = [];
    this.chargeHitDone = false;
  }

  reset() {
    this.projectiles = [];
    this.chargeHitDone = false;
  }

  chooseAttackType() {
    return Math.random() < 0.5 ? 'charge' : 'fire_breath';
  }

  prepareWarning(type, dragonPos, player, laser, ui, duration) {
    this.type = type;
    this.chargeHitDone = false;
    this.pattern = Math.random() < 0.52 ? 'low' : 'high';

    const eyeOriginX = dragonPos.x + dragonPos.w * 0.84;
    const eyeOriginY = dragonPos.y + dragonPos.h * 0.38;
    const refBottomY = player.y + player.height;
    const targetY = this.pattern === 'low' ? refBottomY - 26 : refBottomY - 70;

    this.audio.playDragonRoar();
    this.audio.playLaserTargeting();

    laser.startLaneTarget(eyeOriginX, eyeOriginY, targetY, 44, duration);
    if (type === 'charge') {
      ui.showDragonWarning(
        this.pattern === 'low'
          ? '⚡ DRAGON CHARGE BAWAH! LOMPAT (Space / ↑)!'
          : '⚡ DRAGON CHARGE ATAS! SLIDE (↓ / S)!'
      );
    } else {
      ui.showDragonWarning(
        this.pattern === 'low'
          ? '🔥 FIRE BREATH BAWAH! LOMPAT (Space / ↑)!'
          : '🔥 FIRE BREATH ATAS! SLIDE (↓ / S)!'
      );
    }
  }

  launchAttack(dragonPos, difficulty, laser) {
    laser.active = false;
    this.vfx.setDangerState(false);

    if (this.type === 'charge') {
      this.audio.playDragonRoar();
      this.vfx.triggerShake(10, 0.28);
    } else {
      this.audio.playFireBreath();
      this.vfx.triggerShake(9, 0.35);
      const mouthX = dragonPos.x + dragonPos.w * 0.88;
      const fireY = laser.currentY;
      for (let i = 0; i < 6; i++) {
        this.projectiles.push({
          x: mouthX - i * 28,
          y: fireY,
          vx: 540 + difficulty * 25,
          vy: 0,
          r: 18,
          life: 2.3,
          hit: false
        });
      }
    }
  }

  updateActive(dt, viewWidth, player, dragonPos, state) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      this.vfx.spawnFire(p.x, p.y);

      const box = { x: p.x - p.r * 0.6, y: p.y - p.r * 0.6, w: p.r * 1.2, h: p.r * 1.2 };
      if (!p.hit && PlatformCollision.rectsOverlap(player.getHitbox(), box)) {
        p.hit = true;
        if (player.takeDamage()) {
          this.vfx.spawnImpact(p.x, p.y);
          this.vfx.triggerShake(13, 0.32);
        }
      }
      if (p.life <= 0 || p.x > viewWidth + 120) {
        this.projectiles.splice(i, 1);
      }
    }

    if (state === 'ATTACK' && this.type === 'charge' && !this.chargeHitDone) {
      const chargeBox = {
        x: dragonPos.x + dragonPos.w * 0.25,
        y: dragonPos.y + dragonPos.h * 0.34,
        w: dragonPos.w * 0.6,
        h: dragonPos.h * 0.36
      };
      if (PlatformCollision.rectsOverlap(player.getHitbox(), chargeBox)) {
        this.chargeHitDone = true;
        if (player.takeDamage()) {
          this.vfx.spawnImpact(player.x + player.width * 0.5, player.y + player.height * 0.5);
          this.vfx.triggerShake(15, 0.35);
        }
      }
    }
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.projectiles) {
      const grad = ctx.createRadialGradient(p.x, p.y, 3, p.x, p.y, p.r * 1.45);
      grad.addColorStop(0, '#fff5d6');
      grad.addColorStop(0.4, '#ff6a00');
      grad.addColorStop(1, 'rgba(220, 20, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
