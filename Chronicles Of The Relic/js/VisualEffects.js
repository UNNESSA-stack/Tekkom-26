/**
 * VisualEffects.js
 * Mengelola seluruh efek visual Gothic Fantasy:
 * Red Laser Glow, Eye Glow, Energy Charging Particles, Fire Particles, Smoke,
 * Camera Shake, Impact Effects, Atmospheric Dust, Dynamic Lighting, & Danger Vignette.
 */
class VisualEffects {
  constructor() {
    this.particles = [];
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.dangerPulse = 0;
    this.inDangerZone = false;
  }

  reset() {
    this.particles = [];
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.dangerPulse = 0;
    this.inDangerZone = false;
  }

  triggerShake(intensity, duration) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  setDangerState(isDanger) {
    this.inDangerZone = isDanger;
  }

  spawnDust(x, y, burst = false) {
    const count = burst ? 8 : 1;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y,
        vx: burst ? (Math.random() - 0.5) * 150 : -85 - Math.random() * 70,
        vy: -16 - Math.random() * 50,
        r: (burst ? 4 : 2.5) + Math.random() * 3.5,
        life: 0.45,
        maxLife: 0.45,
        color: 'rgba(180, 175, 190, 0.55)'
      });
    }
  }

  spawnAtmosphericDust(w, groundY) {
    if (Math.random() > 0.25) return;
    this.particles.push({
      x: w + 10,
      y: Math.random() * groundY,
      vx: -45 - Math.random() * 45,
      vy: (Math.random() - 0.5) * 18,
      r: 1.5 + Math.random() * 2,
      life: 2.2,
      maxLife: 2.2,
      color: 'rgba(165, 215, 240, 0.3)'
    });
  }

  spawnEnergyCharge(x, y) {
    const ang = Math.random() * Math.PI * 2;
    const dist = 28 + Math.random() * 26;
    this.particles.push({
      x: x + Math.cos(ang) * dist,
      y: y + Math.sin(ang) * dist,
      vx: -Math.cos(ang) * 75,
      vy: -Math.sin(ang) * 75,
      r: 2.5 + Math.random() * 3,
      life: 0.35,
      maxLife: 0.35,
      color: Math.random() > 0.4 ? '#ff3b5c' : '#ffd1dc'
    });
  }

  spawnFire(x, y) {
    this.particles.push({
      x, y,
      vx: -50 + (Math.random() - 0.5) * 70,
      vy: -35 - Math.random() * 65,
      r: 4 + Math.random() * 6,
      life: 0.42,
      maxLife: 0.42,
      color: Math.random() > 0.45 ? '#ff5722' : '#ff2a4b'
    });
  }

  spawnSmoke(x, y) {
    this.particles.push({
      x, y,
      vx: -70 - Math.random() * 40,
      vy: -20 - Math.random() * 30,
      r: 7 + Math.random() * 8,
      life: 0.7,
      maxLife: 0.7,
      color: 'rgba(42, 38, 48, 0.48)'
    });
  }

  spawnImpact(x, y, colorA = '#ff3b5c', colorB = '#fde047') {
    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14;
      const spd = 130 + Math.random() * 150;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 3 + Math.random() * 4,
        life: 0.38,
        maxLife: 0.38,
        color: i % 2 === 0 ? colorA : colorB
      });
    }
  }

  update(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      if (this.shakeTimer <= 0) this.shakeIntensity = 0;
    }

    if (this.inDangerZone) {
      this.dangerPulse += dt * 7;
    } else {
      this.dangerPulse = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  applyShake(ctx) {
    if (this.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(sx, sy);
    }
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawDangerVignette(ctx, w, h) {
    if (!this.inDangerZone) return;
    const alpha = 0.16 + Math.sin(this.dangerPulse) * 0.1;
    const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
    grad.addColorStop(0, 'rgba(220, 20, 60, 0)');
    grad.addColorStop(1, `rgba(220, 20, 60, ${Math.max(0.08, alpha)})`);
    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}
