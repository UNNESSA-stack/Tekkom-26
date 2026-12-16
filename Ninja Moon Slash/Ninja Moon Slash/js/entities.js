'use strict';

/**
 * ============================================================================
 * ENTITIES MODULE — FASE 3: TACTICAL ENEMIES & MULTI-PHASE BOSS KUROGANE
 * VerletScarf (7-Node), ParticleSystem, Projectile, Living Player Rig +
 * 4 Tsukikage Jutsu, 3 Tactical Enemy Archetypes (Ronin, Shielded Ashigaru,
 * Tengu Archer), and 3-Phase Boss Kurogane
 * ============================================================================
 */

const ENT_CONST = Object.freeze({
  GRAVITY: 1480,
  MAX_FALL_SPEED: 780,
  LOGICAL_HEIGHT: 540,
  LEVEL_WIDTH: 5200,
  BOSS_TRIGGER_X: 4300,
  BOSS_ARENA_LEFT: 4160,
  BOSS_ARENA_RIGHT: 5200,
  FONT: "'Press Start 2P', 'Courier New', monospace"
});

function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * ----------------------------------------------------------------------------
 * 7-NODE VERLET PHYSICS SCARF (Secondary Motion Independen)
 * ----------------------------------------------------------------------------
 */
class VerletScarf {
  constructor(nodeCount = 7) {
    this.nodeCount = nodeCount;
    this.segLength = 5.2;
    this.nodes = [];
    this.time = 0;
    this.reset(100, 400, 1);
  }

  reset(anchorX, anchorY, facing = 1) {
    this.nodes = [];
    for (let i = 0; i < this.nodeCount; i++) {
      const nx = anchorX - facing * i * this.segLength;
      const ny = anchorY + i * 1.1;
      this.nodes.push({
        x: nx,
        y: ny,
        oldX: nx,
        oldY: ny
      });
    }
  }

  update(dt, anchorX, anchorY, playerVx, playerVy, facing, isDashing = false, isPlunging = false) {
    this.time += dt;
    if (this.nodes.length === 0) {
      this.reset(anchorX, anchorY, facing);
    }

    this.nodes[0].x = anchorX;
    this.nodes[0].y = anchorY;
    this.nodes[0].oldX = anchorX;
    this.nodes[0].oldY = anchorY;

    const damping = isDashing ? 0.84 : 0.90;
    const windBase = isDashing ? -facing * 420 : -facing * 125;
    const flutterAmp = isDashing ? 210 : isPlunging ? 180 : 95;

    for (let i = 1; i < this.nodeCount; i++) {
      const n = this.nodes[i];
      const vx = (n.x - n.oldX) * damping;
      const vy = (n.y - n.oldY) * damping;

      n.oldX = n.x;
      n.oldY = n.y;

      const wave = Math.sin(this.time * 12.5 + i * 0.92) * flutterAmp;
      const ax = windBase - playerVx * 0.25 + (isPlunging ? wave * 0.65 : 0);
      const ay = 135 - playerVy * 0.12 + (isPlunging ? -320 : wave);

      n.x += vx + ax * dt * dt;
      n.y += vy + ay * dt * dt;
    }

    for (let iter = 0; iter < 5; iter++) {
      this.nodes[0].x = anchorX;
      this.nodes[0].y = anchorY;

      for (let i = 0; i < this.nodeCount - 1; i++) {
        const p1 = this.nodes[i];
        const p2 = this.nodes[i + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const diff = (dist - this.segLength) / dist;

        if (i === 0) {
          p2.x -= dx * diff;
          p2.y -= dy * diff;
        } else {
          const half = diff * 0.5;
          p1.x += dx * half;
          p1.y += dy * half;
          p2.x -= dx * half;
          p2.y -= dy * half;
        }
      }
    }
  }

  render(ctx, camX, camY, isUltimateReady = false, isDashing = false) {
    if (this.nodes.length < 2) return;

    ctx.save();
    for (let i = 0; i < this.nodes.length - 1; i++) {
      const n1 = this.nodes[i];
      const n2 = this.nodes[i + 1];
      const t = i / (this.nodes.length - 1);

      const x1 = Math.round(n1.x - camX);
      const y1 = Math.round(n1.y - camY);
      const x2 = Math.round(n2.x - camX);
      const y2 = Math.round(n2.y - camY);

      const thickness = Math.max(2, Math.round(5 - t * 2.5));

      ctx.strokeStyle = '#090a0f';
      ctx.lineWidth = thickness + 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (isDashing) {
        ctx.strokeStyle = i % 2 === 0 ? '#38bdf8' : '#f43f5e';
      } else if (isUltimateReady && i >= 4) {
        ctx.strokeStyle = '#f97316';
      } else {
        ctx.strokeStyle = t < 0.55 ? '#e11d48' : '#fb7185';
      }

      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    const tail = this.nodes[this.nodes.length - 1];
    ctx.fillStyle = isDashing ? '#7dd3fc' : isUltimateReady ? '#fde047' : '#fda4af';
    ctx.fillRect(Math.round(tail.x - camX) - 1, Math.round(tail.y - camY) - 1, 2, 2);
    ctx.restore();
  }
}

/**
 * ----------------------------------------------------------------------------
 * PARTICLE SYSTEM (Sparks, Sakura Petals, Smoke Rings, Afterimages,
 * Procedural Katana Slash Arcs, Domain Lightning Slashes & Popups)
 * ----------------------------------------------------------------------------
 */
class ParticleSystem {
  constructor() {
    this.particles = [];
    this.afterimages = [];
    this.slashArcs = [];
    this.lightningSlashes = [];
    this.popups = [];
    this.leaves = [];
    for (let i = 0; i < 36; i++) {
      this.leaves.push({
        x: Math.random() * 1400,
        y: Math.random() * ENT_CONST.LOGICAL_HEIGHT,
        vx: -25 - Math.random() * 45,
        vy: 18 + Math.random() * 32,
        phase: Math.random() * Math.PI * 2,
        size: Math.random() < 0.6 ? 4 : 3
      });
    }
  }

  clear() {
    this.particles = [];
    this.afterimages = [];
    this.slashArcs = [];
    this.lightningSlashes = [];
    this.popups = [];
  }

  spawnBurst(x, y, count, colors, minSpd, maxSpd, minLife, maxLife, gravity = 320, size = 4) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = minSpd + Math.random() * (maxSpd - minSpd);
      const life = minLife + Math.random() * (maxLife - minLife);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life,
        maxLife: life,
        color: colors[Math.floor(Math.random() * colors.length)],
        gravity,
        size
      });
    }
  }

  spawnSmokeRing(x, y, accentColor = '#f8fafc') {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      this.particles.push({
        x: x + Math.cos(ang) * 14,
        y: y + Math.sin(ang) * 5,
        vx: Math.cos(ang) * 115,
        vy: Math.sin(ang) * 36 - 14,
        life: 0.28,
        maxLife: 0.28,
        color: i % 2 === 0 ? accentColor : '#94a3b8',
        gravity: -25,
        size: 4
      });
    }
  }

  spawnAfterimage(
    sprite,
    x,
    y,
    width,
    height,
    tint = 'rgba(56, 189, 248, 0.55)',
    rotation = 0,
    scaleX = 1,
    scaleY = 1
  ) {
    this.afterimages.push({
      sprite,
      x,
      y,
      width,
      height,
      tint,
      rotation,
      scaleX,
      scaleY,
      life: 0.20,
      maxLife: 0.20
    });
  }

  spawnSlashArc({
    x,
    y,
    facing = 1,
    radiusX = 48,
    radiusY = 26,
    startAngle = -0.85,
    endAngle = 0.85,
    primaryColor = '#e11d48',
    coreColor = '#ffffff',
    lineWidth = 7,
    life = 0.16,
    rotation = 0
  }) {
    this.slashArcs.push({
      x,
      y,
      facing,
      radiusX,
      radiusY,
      startAngle,
      endAngle,
      primaryColor,
      coreColor,
      lineWidth,
      life,
      maxLife: life,
      rotation
    });
  }

  spawnScreenLightningSlash(x1, y1, x2, y2, color = '#f43f5e') {
    this.lightningSlashes.push({
      x1,
      y1,
      x2,
      y2,
      color,
      life: 0.34,
      maxLife: 0.34
    });
  }

  spawnPopup(x, y, text, color = '#fde047') {
    this.popups.push({
      x,
      y,
      vy: -52,
      text,
      color,
      life: 0.78,
      maxLife: 0.78
    });
  }

  update(dt, logicalWidth) {
    for (let i = 0; i < this.leaves.length; i++) {
      const lf = this.leaves[i];
      lf.phase += dt * 3.2;
      lf.x += (lf.vx + Math.sin(lf.phase) * 18) * dt;
      lf.y += lf.vy * dt;
      if (lf.x < -12) lf.x = logicalWidth + 12;
      if (lf.y > ENT_CONST.LOGICAL_HEIGHT + 12) {
        lf.y = -10;
        lf.x = Math.random() * logicalWidth;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].life -= dt;
      if (this.slashArcs[i].life <= 0) this.slashArcs.splice(i, 1);
    }

    for (let i = this.lightningSlashes.length - 1; i >= 0; i--) {
      this.lightningSlashes[i].life -= dt;
      if (this.lightningSlashes[i].life <= 0) this.lightningSlashes.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  renderAmbientLeaves(ctx) {
    for (let i = 0; i < this.leaves.length; i++) {
      const lf = this.leaves[i];
      const px = Math.round(lf.x);
      const py = Math.round(lf.y);
      ctx.fillStyle = i % 2 === 0 ? '#e11d48' : '#be123c';
      ctx.fillRect(px, py, lf.size, 2);
      ctx.fillRect(px + 1, py + 1, 2, 2);
    }
  }

  renderWorld(ctx, camX, camY) {
    for (let i = 0; i < this.afterimages.length; i++) {
      const a = this.afterimages[i];
      const alpha = (a.life / a.maxLife) * 0.48;
      const dx = Math.round(a.x - camX);
      const dy = Math.round(a.y - camY);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (a.rotation !== 0 || a.scaleX !== 1 || a.scaleY !== 1) {
        const cx = dx + a.width * 0.5;
        const cy = dy + a.height * 0.5;
        ctx.translate(cx, cy);
        ctx.rotate(a.rotation);
        ctx.scale(a.scaleX, a.scaleY);
        if (a.sprite) {
          ctx.drawImage(a.sprite, -a.width * 0.5, -a.height * 0.5, a.width, a.height);
        } else {
          ctx.fillStyle = a.tint;
          ctx.fillRect(-a.width * 0.5, -a.height * 0.5, a.width, a.height);
        }
      } else {
        if (a.sprite) {
          ctx.drawImage(a.sprite, dx, dy, a.width, a.height);
        } else {
          ctx.fillStyle = a.tint;
          ctx.fillRect(dx, dy, a.width, a.height);
        }
      }
      ctx.restore();
    }

    for (let i = 0; i < this.slashArcs.length; i++) {
      const arc = this.slashArcs[i];
      const progress = 1 - arc.life / arc.maxLife;
      const alpha = Math.max(0, 1 - progress * progress);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(arc.x - camX), Math.round(arc.y - camY));
      ctx.rotate(arc.rotation);
      if (arc.facing < 0) {
        ctx.scale(-1, 1);
      }

      ctx.strokeStyle = arc.primaryColor;
      ctx.lineWidth = Math.max(2, arc.lineWidth * (1 - progress * 0.35));
      ctx.beginPath();
      ctx.ellipse(0, 0, arc.radiusX, arc.radiusY, 0, arc.startAngle, arc.endAngle);
      ctx.stroke();

      ctx.strokeStyle = arc.coreColor;
      ctx.lineWidth = Math.max(1.5, arc.lineWidth * 0.42 * (1 - progress * 0.4));
      ctx.beginPath();
      ctx.ellipse(2, 0, arc.radiusX * 0.94, arc.radiusY * 0.94, 0, arc.startAngle + 0.08, arc.endAngle - 0.08);
      ctx.stroke();

      ctx.restore();
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - camX), Math.round(p.y - camY), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    ctx.font = `10px ${ENT_CONST.FONT}`;
    ctx.textAlign = 'center';
    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      const px = Math.round(pop.x - camX);
      const py = Math.round(pop.y - camY);
      ctx.fillStyle = '#090a0f';
      ctx.fillText(pop.text, px + 2, py + 2);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, px, py);
    }
    ctx.textAlign = 'left';
  }

  renderScreenEffects(ctx) {
    for (let i = 0; i < this.lightningSlashes.length; i++) {
      const s = this.lightningSlashes[i];
      const ratio = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, ratio);

      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(2, 12 * ratio);
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, 4 * ratio);
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();

      ctx.restore();
    }
  }
}

/**
 * ----------------------------------------------------------------------------
 * PROJECTILE — Renders from ./assets/projectiles.png (1x3 Horizontal) +
 * Crescent Fang Piercing Wave + Eclipse Chain Kunai + Ground Shockwave
 * ----------------------------------------------------------------------------
 */
class Projectile {
  constructor({
    x,
    y,
    vx,
    vy,
    w,
    h,
    owner,
    damage,
    type,
    life = 2.0,
    piercing = false,
    ownerRef = null,
    chainGroupId = 0
  }) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.w = w;
    this.h = h;
    this.owner = owner;
    this.damage = damage;
    this.type = type;
    this.life = life;
    this.maxLife = life;
    this.active = true;
    this.piercing = piercing;
    this.ownerRef = ownerRef;
    this.chainGroupId = chainGroupId;
    this.hitTargets = new Set();
    this.wavePhase = 0;
    this.trailHistory = [];
  }

  update(dt, level, particles = null) {
    this.life -= dt;
    this.wavePhase += dt * 20;
    if (this.life <= 0) {
      this.active = false;
      return;
    }

    if (this.type === 'fireDragon' || this.type === 'crescentFang') {
      this.trailHistory.unshift({
        x: this.x,
        y: this.y + (this.type === 'fireDragon' ? Math.sin(this.wavePhase) * 6 : 0)
      });
      if (this.trailHistory.length > 7) {
        this.trailHistory.pop();
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.x < -280 || this.x > ENT_CONST.LEVEL_WIDTH + 280 || this.y < -220) {
      this.active = false;
      return;
    }

    if (this.type === 'crescentFang' && particles) {
      if (Math.random() < 0.85) {
        particles.spawnBurst(
          this.x + this.w * 0.5,
          this.y + Math.random() * this.h,
          2,
          ['#fbbf24', '#f43f5e', '#ffffff'],
          35,
          130,
          0.14,
          0.30,
          0,
          3
        );
      }
    }

    if (this.type === 'eclipseKunai' && particles) {
      if (Math.random() < 0.65) {
        particles.spawnBurst(
          this.x + this.w * 0.5,
          this.y + this.h * 0.5,
          1,
          ['#38bdf8', '#bae6fd', '#ffffff'],
          20,
          80,
          0.10,
          0.22,
          0,
          2
        );
      }
    }

    if (this.type === 'shockwave' && particles) {
      if (Math.random() < 0.75) {
        particles.spawnBurst(
          this.x + this.w * 0.5,
          this.y + this.h - 4,
          2,
          ['#f43f5e', '#fbbf24', '#ffffff'],
          35,
          120,
          0.14,
          0.28,
          -140,
          3
        );
      }
    }

    if (this.type === 'fireDragon' && particles) {
      const tailX = this.vx > 0 ? this.x + 18 : this.x + this.w - 18;
      const midY = this.y + this.h * 0.5 + Math.sin(this.wavePhase) * 9;
      particles.spawnBurst(
        tailX,
        midY,
        4,
        ['#dc2626', '#f97316', '#facc15', '#ffffff'],
        45,
        175,
        0.20,
        0.44,
        -90,
        5
      );
    }

    if (this.type === 'kunai' || this.type === 'eclipseKunai') {
      for (let i = 0; i < level.platforms.length; i++) {
        const plat = level.platforms[i];
        if (plat.type === 'cliff' && aabbOverlap(this, plat)) {
          this.active = false;
          return;
        }
      }
    }
  }

  render(ctx, camX, camY, assets) {
    const px = Math.round(this.x - camX);
    const py = Math.round(this.y - camY);
    const dirSet = this.vx >= 0 ? assets.projectiles.right : assets.projectiles.left;

    if (this.type === 'crescentFang') {
      const dir = this.vx >= 0 ? 1 : -1;
      const cx = px + Math.round(this.w * 0.5);
      const cy = py + Math.round(this.h * 0.5);

      ctx.save();

      for (let t = this.trailHistory.length - 1; t >= 0; t--) {
        const pt = this.trailHistory[t];
        const ratio = 1 - t / this.trailHistory.length;
        const tx = Math.round(pt.x - camX + this.w * 0.5);
        const ty = Math.round(pt.y - camY + this.h * 0.5);
        ctx.save();
        ctx.globalAlpha = ratio * 0.28;
        ctx.translate(tx, ty);
        if (dir < 0) ctx.scale(-1, 1);
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 8 * ratio;
        ctx.beginPath();
        ctx.ellipse(0, 0, this.w * 0.45, this.h * 0.48, 0, -1.15, 1.15);
        ctx.stroke();
        ctx.restore();
      }

      ctx.translate(cx, cy);
      if (dir < 0) ctx.scale(-1, 1);

      ctx.strokeStyle = '#be123c';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.ellipse(-4, 0, this.w * 0.46, this.h * 0.49, 0, -1.2, 1.2);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, this.w * 0.46, this.h * 0.49, 0, -1.16, 1.16);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(3, 0, this.w * 0.45, this.h * 0.48, 0, -1.1, 1.1);
      ctx.stroke();

      ctx.restore();
      return;
    }

    if (this.type === 'eclipseKunai') {
      const sprite = dirSet[0];
      if (this.ownerRef) {
        const handX = Math.round(this.ownerRef.x + this.ownerRef.w * 0.5 - camX);
        const handY = Math.round(this.ownerRef.y + this.ownerRef.h * 0.45 - camY);
        const tipX = px + Math.round(this.w * 0.5);
        const tipY = py + Math.round(this.h * 0.5);

        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(handX, handY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(handX, handY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (sprite) {
        const angle = Math.atan2(this.vy, Math.abs(this.vx)) * (this.vx >= 0 ? 1 : -1);
        ctx.save();
        ctx.translate(px + Math.round(this.w * 0.5), py + Math.round(this.h * 0.5));
        ctx.rotate(angle);
        ctx.drawImage(sprite, -Math.round(this.w * 0.5), -Math.round(this.h * 0.5), this.w, this.h);
        ctx.restore();
      }
      return;
    }

    if (this.type === 'shockwave') {
      const alpha = Math.max(0.2, Math.min(1, this.life / this.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      const dir = this.vx >= 0 ? 1 : -1;

      ctx.fillStyle = '#be123c';
      ctx.fillRect(px, py + 6, this.w, this.h - 6);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(px + (dir > 0 ? 6 : 2), py + 2, this.w - 8, this.h - 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(px + (dir > 0 ? 12 : 4), py + 8, this.w - 16, this.h - 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + (dir > 0 ? this.w - 8 : 2), py, 6, this.h);
      ctx.restore();
      return;
    }

    if (this.type === 'kunai') {
      const sprite = dirSet[0];
      if (!sprite) return;
      ctx.fillStyle = 'rgba(225, 29, 72, 0.42)';
      ctx.fillRect(this.vx > 0 ? px - 12 : px + this.w, py + 4, 12, 3);
      ctx.drawImage(sprite, px, py, this.w, this.h);
    } else if (this.type === 'bossWave') {
      const sprite = dirSet[1];
      if (!sprite) return;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.30)';
      ctx.fillRect(this.vx > 0 ? px - 14 : px + this.w, py + 6, 14, this.h - 12);

      const stepAngle = (Math.floor(this.wavePhase * 0.9) % 4) * (Math.PI * 0.5);
      ctx.save();
      ctx.translate(px + Math.round(this.w * 0.5), py + Math.round(this.h * 0.5));
      ctx.rotate(this.vx >= 0 ? stepAngle : -stepAngle);
      ctx.drawImage(sprite, -Math.round(this.w * 0.5), -Math.round(this.h * 0.5), this.w, this.h);
      ctx.restore();
    } else if (this.type === 'fireDragon') {
      const sprite = dirSet[2];
      if (!sprite) return;
      const bobY = Math.round(Math.sin(this.wavePhase) * 6);

      ctx.save();

      for (let t = this.trailHistory.length - 1; t >= 0; t--) {
        const pt = this.trailHistory[t];
        const ratio = 1 - t / this.trailHistory.length;
        const tx = Math.round(pt.x - camX);
        const ty = Math.round(pt.y - camY);
        ctx.globalAlpha = ratio * 0.34;
        ctx.fillStyle = t % 2 === 0 ? '#f97316' : '#e11d48';
        ctx.fillRect(
          tx + 8,
          ty + Math.round((1 - ratio) * 14),
          this.w - 16,
          Math.max(14, Math.round(this.h * ratio))
        );
      }
      ctx.globalAlpha = 1;

      ctx.drawImage(sprite, px, py + bobY, this.w, this.h);

      ctx.restore();
    }
  }
}

/**
 * ----------------------------------------------------------------------------
 * PLAYER — LIVING SHINOBI + 4 JUTSU TSUKIKAGE
 * ----------------------------------------------------------------------------
 */
class Player {
  constructor(x, y) {
    this.spawnX = x;
    this.spawnY = y;
    this.w = 28;
    this.h = 44;
    this.scarf = new VerletScarf(7);
    this.reset();
  }

  reset() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.safeX = this.spawnX;
    this.safeY = this.spawnY;

    this.maxHp = 100;
    this.hp = 100;
    this.hpTrail = 100;
    this.hpTrailDelay = 0;

    this.maxChakra = 100;
    this.chakra = 100;

    this.onGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.doubleJumpReady = true;
    this.wallDir = 0;
    this.wallJumpLock = 0;

    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.afterimageTimer = 0;
    this.mirageWindowTimer = 0;
    this.mirageFlashTimer = 0;

    this.slashTimer = 0;
    this.slashDuration = 0.18;
    this.slashCooldown = 0;
    this.comboStep = 0;
    this.comboWindowTimer = 0;
    this.attackId = 0;
    this.slashHitbox = null;

    this.slashHoldTimer = 0;
    this.iaidoCharging = false;
    this.iaidoReady = false;
    this.iaidoChimePlayed = false;
    this.iaidoTickTimer = 0;
    this.pendingCrescentRelease = false;

    this.chainGroupCounter = 0;
    this.grappleTarget = null;
    this.grappleTimer = 0;
    this.grappleVisualTimer = 0;
    this.grappleVisualX = 0;
    this.grappleVisualY = 0;

    this.pendingCrimsonDomain = false;

    this.isPlunging = false;
    this.plungeWindupTimer = 0;
    this.plungeSpinTimer = 0;

    this.somersaultTimer = 0;
    this.somersaultDuration = 0.26;

    this.scaleX = 1;
    this.scaleY = 1;
    this.scaleVelX = 0;
    this.scaleVelY = 0;
    this.bodyTilt = 0;
    this.bodyShearX = 0;
    this.spinAngle = 0;

    this.skidTimer = 0;
    this.stepDustTimer = 0;
    this.idleChakraTimer = 0;
    this.maxFallVy = 0;
    this.eyeTrail = [];

    this.invulnTimer = 0;
    this.animTimer = 0;

    this.scarf.reset(this.x + this.w * 0.5, this.y + 14, this.facing);
  }

  get isInvulnerable() {
    return this.invulnTimer > 0 || this.dashTimer > 0 || this.grappleTimer > 0;
  }

  onKeyDown(code, keybinds) {
    if (code === keybinds.jump) {
      this.jumpBufferTimer = 0.11;
    }
  }

  onKeyUp(code, keybinds) {
    if (code === keybinds.jump && this.vy < -190 && !this.isPlunging) {
      this.vy *= 0.52;
    }
    if (code === keybinds.slash) {
      if (this.iaidoReady && this.chakra >= 15) {
        this.pendingCrescentRelease = true;
      }
      this.slashHoldTimer = 0;
      this.iaidoCharging = false;
      this.iaidoReady = false;
      this.iaidoChimePlayed = false;
    }
  }

  _applyImpulseSquash(sx, sy) {
    this.scaleX = sx;
    this.scaleY = sy;
    this.scaleVelX = 0;
    this.scaleVelY = 0;
  }

  _releaseCrescentFang(projectiles, particles, sound) {
    this.pendingCrescentRelease = false;
    if (this.chakra < 15) return;

    this.chakra -= 15;
    this.slashTimer = 0.22;
    this.slashDuration = 0.22;
    this.slashCooldown = 0.26;
    this.comboStep = 1;
    this.attackId += 1;
    this.vx = this.facing * 235;
    if (!this.onGround) {
      this.vy = -45;
    }
    this._applyImpulseSquash(1.30, 0.78);

    sound.playCrescentFang();
    sound.speakVoiceLine('Crescent Fang!', { pitch: 0.90, rate: 1.16 });

    const cx = this.x + this.w * 0.5;
    const cy = this.y + this.h * 0.5;

    particles.spawnSlashArc({
      x: cx + this.facing * 26,
      y: cy,
      facing: this.facing,
      radiusX: 60,
      radiusY: 42,
      startAngle: -1.15,
      endAngle: 1.15,
      primaryColor: '#fbbf24',
      coreColor: '#ffffff',
      lineWidth: 9,
      life: 0.20
    });

    particles.spawnBurst(
      cx + this.facing * 32,
      cy,
      18,
      ['#fbbf24', '#e11d48', '#ffffff'],
      80,
      250,
      0.18,
      0.38,
      40,
      4
    );

    particles.spawnPopup(cx, this.y - 18, 'CRESCENT FANG!', '#fbbf24');

    const fangW = 64;
    const fangH = 88;
    projectiles.push(
      new Projectile({
        x: this.facing > 0 ? this.x + this.w - 4 : this.x - fangW + 4,
        y: cy - fangH * 0.5,
        vx: this.facing * 690,
        vy: 0,
        w: fangW,
        h: fangH,
        owner: 'player',
        damage: 62,
        type: 'crescentFang',
        life: 1.55,
        piercing: true
      })
    );
  }

  triggerBloodMirage(targetEntity, particles, sound, camera) {
    if (this.mirageWindowTimer <= 0 || this.chakra < 20) return false;

    this.mirageWindowTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0.15;
    this.chakra -= 20;
    this.invulnTimer = 0.60;
    this.mirageFlashTimer = 0.28;
    this.isPlunging = false;

    const originX = this.x + this.w * 0.5;
    const originY = this.y + this.h * 0.5;

    particles.spawnBurst(
      originX,
      originY,
      24,
      ['#e11d48', '#fb7185', '#fda4af', '#ffffff'],
      65,
      230,
      0.28,
      0.62,
      90,
      4
    );
    particles.spawnSmokeRing(originX, originY, '#fb7185');

    const targetCenterX = targetEntity.x + targetEntity.w * 0.5;
    const targetFacing = targetEntity.facing || (targetCenterX >= originX ? -1 : 1);
    let destX = targetCenterX - targetFacing * (targetEntity.w * 0.5 + this.w + 14);

    const minBound = 12;
    const maxBound = ENT_CONST.LEVEL_WIDTH - this.w - 12;
    destX = Math.max(minBound, Math.min(maxBound, destX));

    this.x = destX;
    this.y = Math.min(this.y, targetEntity.y + targetEntity.h - this.h);
    this.vx = 0;
    this.vy = -60;
    this.facing = targetCenterX >= this.x + this.w * 0.5 ? 1 : -1;
    this._applyImpulseSquash(1.28, 0.80);

    const newCx = this.x + this.w * 0.5;
    const newCy = this.y + this.h * 0.5;

    particles.spawnBurst(
      newCx,
      newCy,
      16,
      ['#fb7185', '#fbbf24', '#ffffff'],
      70,
      210,
      0.22,
      0.45,
      60,
      4
    );

    this.slashTimer = 0.22;
    this.slashDuration = 0.22;
    this.comboStep = 3;
    this.attackId += 1;
    this.slashHitbox = {
      x: this.facing > 0 ? this.x + this.w * 0.2 : this.x + this.w * 0.8 - 104,
      y: this.y + this.h * 0.5 - 38,
      w: 104,
      h: 76,
      damage: 55,
      knockback: 280,
      attackId: this.attackId
    };

    particles.spawnSlashArc({
      x: newCx + this.facing * 22,
      y: newCy,
      facing: this.facing,
      radiusX: 58,
      radiusY: 36,
      startAngle: -1.1,
      endAngle: 1.1,
      primaryColor: '#e11d48',
      coreColor: '#fde047',
      lineWidth: 9,
      life: 0.22
    });

    particles.spawnPopup(newCx, this.y - 22, 'BLOOD MIRAGE!', '#fb7185');
    sound.playBloodMirage();
    sound.speakVoiceLine('Blood Mirage!', { pitch: 0.95, rate: 1.16 });
    if (camera) {
      camera.triggerHitStop(0.045);
      camera.triggerShake(this.facing, 0, 7.5);
    }

    return true;
  }

  startEclipseGrapple(target, sound, particles) {
    if (!target || !target.alive) return;
    this.grappleTarget = target;
    this.grappleTimer = 0.24;
    this.grappleVisualTimer = 0.30;
    this.grappleVisualX = target.x + target.w * 0.5;
    this.grappleVisualY = target.y + target.h * 0.5;
    this.isPlunging = false;
    this.dashTimer = 0;
    this.doubleJumpReady = true;
    this.facing = target.x + target.w * 0.5 >= this.x + this.w * 0.5 ? 1 : -1;
    this._applyImpulseSquash(1.32, 0.76);

    sound.playEclipseChain(true);
    particles.spawnPopup(this.x + this.w * 0.5, this.y - 18, 'ECLIPSE GRAPPLE!', '#38bdf8');
  }

  update(dt, keysDown, justPressed, keybinds, level, particles, sound, projectiles, assets) {
    this.animTimer += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.slashCooldown > 0) this.slashCooldown = Math.max(0, this.slashCooldown - dt);
    if (this.wallJumpLock > 0) this.wallJumpLock = Math.max(0, this.wallJumpLock - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    if (this.skidTimer > 0) this.skidTimer = Math.max(0, this.skidTimer - dt);
    if (this.somersaultTimer > 0) this.somersaultTimer = Math.max(0, this.somersaultTimer - dt);
    if (this.mirageWindowTimer > 0) this.mirageWindowTimer = Math.max(0, this.mirageWindowTimer - dt);
    if (this.mirageFlashTimer > 0) this.mirageFlashTimer = Math.max(0, this.mirageFlashTimer - dt);
    if (this.grappleVisualTimer > 0) this.grappleVisualTimer = Math.max(0, this.grappleVisualTimer - dt);

    if (this.comboWindowTimer > 0) {
      this.comboWindowTimer = Math.max(0, this.comboWindowTimer - dt);
      if (this.comboWindowTimer === 0 && this.slashTimer === 0) {
        this.comboStep = 0;
      }
    }

    this.chakra = Math.min(this.maxChakra, this.chakra + 6.0 * dt);

    if (this.hpTrail > this.hp) {
      if (this.hpTrailDelay > 0) {
        this.hpTrailDelay = Math.max(0, this.hpTrailDelay - dt);
      } else {
        this.hpTrail = Math.max(this.hp, this.hpTrail - 46 * dt);
      }
    } else {
      this.hpTrail = this.hp;
    }

    const leftHeld = keysDown.has(keybinds.left);
    const rightHeld = keysDown.has(keybinds.right);
    const upHeld = keysDown.has('ArrowUp') || keysDown.has('KeyW');
    const downHeld = keysDown.has('ArrowDown') || keysDown.has('KeyS');
    const slashHeld = keysDown.has(keybinds.slash);
    const dashPressed = justPressed.has(keybinds.dash);
    const slashPressed = justPressed.has(keybinds.slash);
    const kunaiPressed = justPressed.has(keybinds.kunai);
    const ultimatePressed = justPressed.has(keybinds.ultimate);

    if (this.pendingCrescentRelease) {
      this._releaseCrescentFang(projectiles, particles, sound);
    } else if (slashHeld && !this.isPlunging && this.dashTimer === 0 && this.grappleTimer === 0) {
      this.slashHoldTimer += dt;
      if (this.slashHoldTimer >= 0.14 && this.chakra >= 15) {
        this.iaidoCharging = true;
        this.iaidoReady = this.slashHoldTimer >= 0.35;

        if (this.iaidoReady && !this.iaidoChimePlayed) {
          this.iaidoChimePlayed = true;
          sound.playChargeTick(1.0);
          particles.spawnSmokeRing(this.x + this.w * 0.5, this.y + this.h * 0.6, '#fbbf24');
        }

        this.iaidoTickTimer -= dt;
        if (this.iaidoTickTimer <= 0) {
          this.iaidoTickTimer = 0.08;
          if (!this.iaidoReady) {
            sound.playChargeTick(Math.min(1, this.slashHoldTimer / 0.35));
          }
          const ang = Math.random() * Math.PI * 2;
          const dist = 28 + Math.random() * 14;
          const swordX = this.x + this.w * 0.5 - this.facing * 6;
          const swordY = this.y + this.h * 0.6;
          particles.particles.push({
            x: swordX + Math.cos(ang) * dist,
            y: swordY + Math.sin(ang) * dist,
            vx: -Math.cos(ang) * 120,
            vy: -Math.sin(ang) * 120,
            life: 0.20,
            maxLife: 0.20,
            color: this.iaidoReady ? '#fbbf24' : '#f43f5e',
            gravity: 0,
            size: 3
          });
        }
      }
    } else if (!slashHeld && this.iaidoCharging) {
      if (this.iaidoReady && this.chakra >= 15) {
        this._releaseCrescentFang(projectiles, particles, sound);
      }
      this.slashHoldTimer = 0;
      this.iaidoCharging = false;
      this.iaidoReady = false;
      this.iaidoChimePlayed = false;
    }

    if (dashPressed && this.dashCooldown === 0 && this.dashTimer === 0 && this.grappleTimer === 0) {
      if (leftHeld) this.facing = -1;
      if (rightHeld) this.facing = 1;
      this.isPlunging = false;
      this.plungeWindupTimer = 0;
      this.somersaultTimer = 0;
      this.iaidoCharging = false;
      this.iaidoReady = false;
      this.slashHoldTimer = 0;

      this.dashTimer = 0.16;
      this.dashCooldown = 0.44;
      this.mirageWindowTimer = 0.16;
      this.afterimageTimer = 0;
      this.vy = 0;
      this.vx = this.facing * 710;
      this._applyImpulseSquash(1.34, 0.74);
      sound.playDash();
      particles.spawnSmokeRing(this.x + this.w * 0.5, this.y + this.h * 0.7, '#38bdf8');
    }

    if (this.grappleTimer > 0) {
      this.grappleTimer = Math.max(0, this.grappleTimer - dt);
      const target = this.grappleTarget;
      if (!target || !target.alive) {
        this.grappleTimer = 0;
        this.grappleTarget = null;
      } else {
        const tx = target.x + target.w * 0.5 - this.facing * (target.w * 0.5 + 16);
        const ty = target.y + target.h * 0.5 - this.h * 0.5;
        const dx = tx - this.x;
        const dy = ty - this.y;
        const dist = Math.hypot(dx, dy);

        this.grappleVisualX = target.x + target.w * 0.5;
        this.grappleVisualY = target.y + target.h * 0.5;
        this.grappleVisualTimer = 0.12;

        if (dist < 26 || this.grappleTimer === 0) {
          this.grappleTimer = 0;
          this.grappleTarget = null;
          this.vx = this.facing * 120;
          this.vy = -290;
          this.doubleJumpReady = true;
          this.slashTimer = 0.20;
          this.slashDuration = 0.20;
          this.comboStep = 2;
          this.attackId += 1;
          this._applyImpulseSquash(0.88, 1.20);
          sound.playSlash();

          const cx = this.x + this.w * 0.5;
          const cy = this.y + this.h * 0.5;
          particles.spawnSlashArc({
            x: cx + this.facing * 20,
            y: cy,
            facing: this.facing,
            radiusX: 52,
            radiusY: 36,
            startAngle: -1.2,
            endAngle: 0.9,
            primaryColor: '#38bdf8',
            coreColor: '#ffffff',
            lineWidth: 8,
            life: 0.18
          });
        } else {
          const spd = 880;
          this.vx = (dx / dist) * spd;
          this.vy = (dy / dist) * spd;

          if (Math.random() < 0.75) {
            const spr = this.facing > 0 ? assets.ninja.right[2] : assets.ninja.left[2];
            const dims = this._getRenderDims(spr);
            particles.spawnAfterimage(
              spr,
              this.x + this.w * 0.5 - dims.drawW * 0.5,
              this.y + this.h - dims.drawH,
              dims.drawW,
              dims.drawH,
              'rgba(56, 189, 248, 0.65)',
              this.facing * 0.25,
              1.15,
              0.88
            );
          }
        }
      }
    } else if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vy = 0;
      this.vx = this.facing * 710;
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.025;
        const frameIdx = this._getCurrentFrameIndex();
        const spr = this.facing > 0 ? assets.ninja.right[frameIdx] : assets.ninja.left[frameIdx];
        const dims = this._getRenderDims(spr);
        const ratio = this.dashTimer / 0.16;
        particles.spawnAfterimage(
          spr,
          this.x + this.w * 0.5 - dims.drawW * 0.5,
          this.y + this.h - dims.drawH,
          dims.drawW,
          dims.drawH,
          ratio > 0.5 ? 'rgba(56, 189, 248, 0.62)' : 'rgba(225, 29, 72, 0.62)',
          this.facing * 0.18,
          1.18,
          0.86
        );
      }
    } else if (this.isPlunging) {
      this.vx = 0;
      if (this.plungeWindupTimer > 0) {
        this.plungeWindupTimer = Math.max(0, this.plungeWindupTimer - dt);
        this.vy = -55;
      } else {
        this.plungeSpinTimer += dt;
        this.vy = 940;
        if (Math.random() < 0.85) {
          particles.spawnBurst(
            this.x + this.w * 0.5 + (Math.random() * 16 - 8),
            this.y + this.h * 0.5,
            2,
            ['#e11d48', '#f97316', '#fde047'],
            25,
            95,
            0.14,
            0.26,
            -180,
            4
          );
        }
      }
    } else {
      if (this.wallJumpLock === 0) {
        const dir = (rightHeld ? 1 : 0) - (leftHeld ? 1 : 0);
        const speedMult = this.iaidoCharging ? 0.45 : 1.0;
        const maxSpd = 280 * speedMult;
        const accel = this.onGround ? 3000 : 2150;
        const decel = this.onGround ? 3100 : 1400;

        if (dir !== 0) {
          if (
            this.onGround &&
            Math.abs(this.vx) > 155 &&
            Math.sign(this.vx) !== dir &&
            this.skidTimer === 0
          ) {
            this.skidTimer = 0.14;
            this._applyImpulseSquash(1.16, 0.86);
            sound.playSkid();
            particles.spawnBurst(
              this.x + this.w * 0.5,
              this.y + this.h,
              7,
              ['#f8fafc', '#fbbf24', '#94a3b8'],
              45,
              130,
              0.14,
              0.26,
              120,
              3
            );
          }

          if (this.slashTimer === 0 && !this.iaidoCharging) this.facing = dir;
          const activeAccel = this.skidTimer > 0 ? accel * 1.45 : accel;
          this.vx = Math.max(-maxSpd, Math.min(maxSpd, this.vx + dir * activeAccel * dt));
        } else {
          if (Math.abs(this.vx) <= decel * dt) {
            this.vx = 0;
          } else {
            this.vx -= Math.sign(this.vx) * decel * dt;
          }
        }
      }

      if (this.onGround && Math.abs(this.vx) > 120 && this.skidTimer === 0 && this.slashTimer === 0) {
        this.stepDustTimer -= dt;
        if (this.stepDustTimer <= 0) {
          this.stepDustTimer = 0.21;
          sound.playFootstep();
          particles.spawnBurst(
            this.x + this.w * 0.5 - this.facing * 8,
            this.y + this.h - 1,
            3,
            ['#cbd5e1', '#64748b'],
            20,
            65,
            0.12,
            0.22,
            60,
            3
          );
        }
      } else {
        this.stepDustTimer = 0.05;
      }

      if (this.onGround && Math.abs(this.vx) < 12 && this.slashTimer === 0) {
        this.idleChakraTimer -= dt;
        if (this.idleChakraTimer <= 0) {
          this.idleChakraTimer = 0.28;
          const auraColor = this.chakra >= this.maxChakra ? '#f97316' : '#38bdf8';
          particles.spawnBurst(
            this.x + 4 + Math.random() * (this.w - 8),
            this.y + this.h - 4,
            1,
            [auraColor, '#f43f5e'],
            8,
            24,
            0.35,
            0.55,
            -65,
            2
          );
        }
      }

      if (this.onGround) {
        this.coyoteTimer = 0.10;
        this.doubleJumpReady = true;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (this.jumpBufferTimer > 0) {
        if (this.coyoteTimer > 0) {
          this.vy = -535;
          this.onGround = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this._applyImpulseSquash(0.78, 1.26);
          sound.playJump(false);
          particles.spawnBurst(
            this.x + this.w * 0.5,
            this.y + this.h,
            7,
            ['#cbd5e1', '#94a3b8'],
            30,
            95,
            0.15,
            0.26,
            140,
            3
          );
        } else if (this.wallDir !== 0 && !this.onGround) {
          this.vx = -this.wallDir * 350;
          this.vy = -515;
          this.facing = -this.wallDir;
          this.wallJumpLock = 0.14;
          this.doubleJumpReady = true;
          this.jumpBufferTimer = 0;
          this._applyImpulseSquash(0.80, 1.24);
          sound.playWallJump();
          particles.spawnBurst(
            this.wallDir > 0 ? this.x + this.w : this.x,
            this.y + this.h * 0.5,
            9,
            ['#e2e8f0', '#38bdf8', '#fbbf24'],
            55,
            150,
            0.15,
            0.28,
            150,
            3
          );
        } else if (this.doubleJumpReady) {
          this.vy = -490;
          this.doubleJumpReady = false;
          this.jumpBufferTimer = 0;
          this.somersaultTimer = this.somersaultDuration;
          this._applyImpulseSquash(0.84, 1.20);
          sound.playJump(true);
          particles.spawnSmokeRing(this.x + this.w * 0.5, this.y + this.h, '#38bdf8');
          particles.spawnSlashArc({
            x: this.x + this.w * 0.5,
            y: this.y + this.h * 0.5,
            facing: this.facing,
            radiusX: 28,
            radiusY: 28,
            startAngle: 0,
            endAngle: Math.PI * 1.65,
            primaryColor: '#38bdf8',
            coreColor: '#ffffff',
            lineWidth: 5,
            life: 0.24
          });
        }
      }

      let grav = ENT_CONST.GRAVITY;
      if (!this.onGround && this.slashTimer > 0 && this.vy > -35) {
        grav *= 0.18;
        this.vy = Math.min(this.vy, 24);
      }
      this.vy = Math.min(ENT_CONST.MAX_FALL_SPEED, this.vy + grav * dt);

      if (!this.onGround && this.wallDir !== 0 && this.vy > 95) {
        this.vy = 95;
        if (Math.random() < 0.45) {
          particles.spawnBurst(
            this.wallDir > 0 ? this.x + this.w : this.x,
            this.y + this.h * 0.65,
            2,
            ['#fbbf24', '#cbd5e1', '#f43f5e'],
            20,
            65,
            0.12,
            0.24,
            40,
            3
          );
        }
      }
    }

    if (!this.onGround && this.vy > this.maxFallVy) {
      this.maxFallVy = this.vy;
    }

    const wasOnGround = this.onGround;
    const wasPlunging = this.isPlunging;
    this._moveAndCollide(dt, level, sound, particles, projectiles, wasOnGround, wasPlunging);

    if (ultimatePressed && this.chakra >= this.maxChakra) {
      this.chakra = 0;
      this.isPlunging = false;
      this.iaidoCharging = false;
      this.iaidoReady = false;
      this.slashHoldTimer = 0;
      this.invulnTimer = Math.max(this.invulnTimer, 1.5);
      this.slashTimer = 0.35;
      this.slashDuration = 0.35;
      this.comboStep = 3;
      this.vx = 0;
      if (!this.onGround) {
        this.vy = -40;
      }
      this._applyImpulseSquash(1.32, 0.76);
      this.pendingCrimsonDomain = true;

      sound.playCrimsonDomain();
      sound.speakVoiceLine('Tsukikage... Crimson Domain!', { pitch: 0.78, rate: 0.98 });

      particles.spawnPopup(
        this.x + this.w * 0.5,
        this.y - 26,
        'TSUKIKAGE: CRIMSON DOMAIN!',
        '#f43f5e'
      );

      particles.spawnBurst(
        this.x + this.w * 0.5,
        this.y + this.h * 0.5,
        42,
        ['#e11d48', '#fb7185', '#fbbf24', '#ffffff'],
        100,
        360,
        0.30,
        0.65,
        -50,
        5
      );
    }

    if (
      slashPressed &&
      !this.onGround &&
      downHeld &&
      !this.isPlunging &&
      this.dashTimer === 0 &&
      this.grappleTimer === 0
    ) {
      this.isPlunging = true;
      this.plungeWindupTimer = 0.06;
      this.plungeSpinTimer = 0;
      this.slashTimer = 0;
      this.somersaultTimer = 0;
      this.iaidoCharging = false;
      this.iaidoReady = false;
      this.slashHoldTimer = 0;
      this.attackId += 1;
      this._applyImpulseSquash(0.76, 1.28);
      sound.playSlash();
      particles.spawnBurst(
        this.x + this.w * 0.5,
        this.y + this.h * 0.5,
        12,
        ['#f43f5e', '#fbbf24', '#ffffff'],
        60,
        170,
        0.14,
        0.26,
        0,
        4
      );
    } else if (
      slashPressed &&
      !this.isPlunging &&
      this.slashTimer === 0 &&
      this.slashCooldown === 0 &&
      this.grappleTimer === 0
    ) {
      this.comboStep = this.comboWindowTimer > 0 && this.comboStep < 3 ? this.comboStep + 1 : 1;
      this.comboWindowTimer = 0.65;
      this.attackId += 1;
      sound.playSlash();

      const cx = this.x + this.w * 0.5;
      const cy = this.y + this.h * 0.5;

      if (this.comboStep === 1) {
        this.slashDuration = 0.17;
        this.slashTimer = 0.17;
        this.slashCooldown = 0.19;
        this.vx = this.onGround ? this.facing * Math.max(Math.abs(this.vx), 185) : this.vx + this.facing * 85;
        this._applyImpulseSquash(1.20, 0.86);

        particles.spawnSlashArc({
          x: cx + this.facing * 20,
          y: cy,
          facing: this.facing,
          radiusX: 52,
          radiusY: 22,
          startAngle: -0.78,
          endAngle: 0.78,
          primaryColor: '#e11d48',
          coreColor: '#ffffff',
          lineWidth: 7,
          life: 0.15
        });
      } else if (this.comboStep === 2) {
        this.slashDuration = 0.19;
        this.slashTimer = 0.19;
        this.slashCooldown = 0.21;
        this.vy = this.onGround ? -160 : -130;
        this.vx = this.facing * 125;
        this._applyImpulseSquash(0.86, 1.22);

        particles.spawnSlashArc({
          x: cx + this.facing * 18,
          y: cy - 4,
          facing: this.facing,
          radiusX: 48,
          radiusY: 36,
          startAngle: -1.35,
          endAngle: 0.45,
          primaryColor: '#fbbf24',
          coreColor: '#f43f5e',
          lineWidth: 8,
          life: 0.17,
          rotation: -this.facing * 0.2
        });
      } else {
        this.slashDuration = 0.24;
        this.slashTimer = 0.24;
        this.slashCooldown = 0.30;
        this.vx = this.facing * 235;
        this.vy = this.onGround ? -95 : -75;
        this._applyImpulseSquash(1.26, 0.84);

        particles.spawnSlashArc({
          x: cx + this.facing * 10,
          y: cy,
          facing: this.facing,
          radiusX: 64,
          radiusY: 34,
          startAngle: -Math.PI * 0.85,
          endAngle: Math.PI * 0.85,
          primaryColor: '#e11d48',
          coreColor: '#fde047',
          lineWidth: 9,
          life: 0.22
        });
      }

      particles.spawnBurst(
        cx + this.facing * 36,
        cy,
        this.comboStep === 3 ? 14 : 8,
        this.comboStep === 2 ? ['#fbbf24', '#f43f5e', '#ffffff'] : ['#f43f5e', '#ffffff', '#fbbf24'],
        60,
        180,
        0.14,
        0.28,
        120,
        3
      );
    }

    if (this.isPlunging && this.plungeWindupTimer === 0) {
      this.slashHitbox = {
        x: this.x - 14,
        y: this.y,
        w: this.w + 28,
        h: this.h + 12,
        damage: 42,
        knockback: 290,
        attackId: this.attackId
      };
    } else if (this.slashTimer > 0) {
      this.slashTimer = Math.max(0, this.slashTimer - dt);
      if (this.comboStep === 1) {
        const reach = 94;
        const hitH = 56;
        this.slashHitbox = {
          x: this.facing > 0 ? this.x + this.w * 0.35 : this.x + this.w * 0.65 - reach,
          y: this.y + this.h * 0.5 - hitH * 0.5,
          w: reach,
          h: hitH,
          damage: 28,
          knockback: 210,
          attackId: this.attackId
        };
      } else if (this.comboStep === 2) {
        const reach = 92;
        const hitH = 74;
        this.slashHitbox = {
          x: this.facing > 0 ? this.x + this.w * 0.3 : this.x + this.w * 0.7 - reach,
          y: this.y + this.h * 0.5 - hitH * 0.58,
          w: reach,
          h: hitH,
          damage: 34,
          knockback: 230,
          attackId: this.attackId
        };
      } else if (!this.slashHitbox || this.slashHitbox.damage !== 55) {
        const reach = 118;
        const hitH = 76;
        this.slashHitbox = {
          x: this.facing > 0 ? this.x - 16 : this.x + this.w + 16 - reach,
          y: this.y + this.h * 0.5 - hitH * 0.52,
          w: reach,
          h: hitH,
          damage: 48,
          knockback: 380,
          attackId: this.attackId
        };
      }
    } else {
      this.slashHitbox = null;
    }

    if (kunaiPressed) {
      if (upHeld && this.chakra >= 25) {
        this.chakra -= 25;
        this.chainGroupCounter += 1;
        this._applyImpulseSquash(0.90, 1.16);
        sound.playEclipseChain(false);
        sound.speakVoiceLine('Eclipse Chains!', { pitch: 0.92, rate: 1.16 });

        const cx = this.x + this.w * 0.5;
        const cy = this.y + this.h * 0.4;
        particles.spawnPopup(cx, this.y - 18, 'ECLIPSE CHAINS!', '#38bdf8');
        particles.spawnBurst(
          cx + this.facing * 12,
          cy,
          14,
          ['#38bdf8', '#bae6fd', '#ffffff'],
          50,
          170,
          0.16,
          0.32,
          0,
          3
        );

        const anglesDeg = [-26, -42, -58];
        const speed = 760;
        anglesDeg.forEach((deg) => {
          const rad = (deg * Math.PI) / 180;
          const vx = this.facing * Math.cos(rad) * speed;
          const vy = Math.sin(rad) * speed;
          projectiles.push(
            new Projectile({
              x: cx - 12,
              y: cy - 6,
              vx,
              vy,
              w: 26,
              h: 11,
              owner: 'player',
              damage: 22,
              type: 'eclipseKunai',
              life: 0.85,
              ownerRef: this,
              chainGroupId: this.chainGroupCounter
            })
          );
        });
      } else if (!upHeld && this.chakra >= 20) {
        this.chakra -= 20;
        this._applyImpulseSquash(1.12, 0.90);
        sound.playKunai();
        projectiles.push(
          new Projectile({
            x: this.facing > 0 ? this.x + this.w + 4 : this.x - 28,
            y: this.y + 15,
            vx: this.facing * 820,
            vy: 0,
            w: 28,
            h: 11,
            owner: 'player',
            damage: 24,
            type: 'kunai',
            life: 1.4
          })
        );
      }
    }

    this._updateProceduralKinematics(dt);
  }

  _updateProceduralKinematics(dt) {
    let targetSx = 1;
    let targetSy = 1;
    let targetTilt = 0;
    let targetShear = 0;
    let targetSpin = 0;

    if (this.grappleTimer > 0) {
      targetSx = 1.24;
      targetSy = 0.82;
      targetTilt = this.facing * 0.28;
    } else if (this.dashTimer > 0) {
      targetSx = 1.28;
      targetSy = 0.78;
      targetTilt = this.facing * 0.24;
      targetShear = -this.facing * 0.16;
    } else if (this.isPlunging) {
      if (this.plungeWindupTimer > 0) {
        targetSx = 0.76;
        targetSy = 1.26;
      } else {
        targetSx = 0.84;
        targetSy = 1.22;
        targetSpin = this.facing * this.plungeSpinTimer * 28;
      }
    } else if (this.slashTimer > 0) {
      const progress = 1 - this.slashTimer / Math.max(0.01, this.slashDuration);
      if (this.comboStep === 1) {
        targetSx = 1.14;
        targetSy = 0.89;
        targetTilt = this.facing * 0.22;
        targetShear = -this.facing * 0.12;
      } else if (this.comboStep === 2) {
        targetSx = 0.90;
        targetSy = 1.16;
        targetTilt = -this.facing * 0.18;
        targetShear = this.facing * 0.08;
      } else {
        targetSx = 1.18;
        targetSy = 0.88;
        targetSpin = this.facing * Math.PI * 2 * progress;
      }
    } else if (this.iaidoCharging) {
      const pulse = Math.sin(this.animTimer * 28) * 0.025;
      targetSx = 1.16 + pulse;
      targetSy = 0.84 - pulse;
      targetTilt = this.facing * 0.16;
      targetShear = -this.facing * 0.10;
    } else if (this.somersaultTimer > 0) {
      const progress = 1 - this.somersaultTimer / this.somersaultDuration;
      targetSx = 0.92;
      targetSy = 1.08;
      targetSpin = this.facing * Math.PI * 2 * progress;
    } else if (!this.onGround) {
      if (this.wallDir !== 0 && this.vy > 0) {
        targetSx = 0.92;
        targetSy = 1.06;
        targetTilt = -this.wallDir * 0.15;
      } else if (Math.abs(this.vy) < 95) {
        targetSx = 1.10;
        targetSy = 0.92;
        targetTilt = (this.vx / 280) * 0.08;
      } else if (this.vy < 0) {
        targetSx = 0.88;
        targetSy = 1.14;
        targetTilt = (this.vx / 280) * 0.12;
      } else {
        targetSx = 0.88;
        targetSy = 1.15;
        targetTilt = (this.vx / 280) * 0.14;
      }
    } else if (this.skidTimer > 0) {
      const desiredDir = -Math.sign(this.vx || this.facing);
      targetSx = 1.12;
      targetSy = 0.90;
      targetTilt = -desiredDir * 0.16;
      targetShear = desiredDir * 0.12;
    } else if (Math.abs(this.vx) > 20) {
      const speedRatio = Math.min(1, Math.abs(this.vx) / 280);
      targetSx = 1 + speedRatio * 0.06;
      targetSy = 1 - speedRatio * 0.04;
      targetTilt = this.facing * (0.18 * speedRatio);
      targetShear = -this.facing * (0.10 * speedRatio);
    } else {
      const breath = Math.sin(this.animTimer * Math.PI * 2 * 3.5);
      targetSy = 1 + breath * 0.03;
      targetSx = 1 - breath * 0.022;
      targetTilt = Math.sin(this.animTimer * 3.5) * 0.032;
    }

    const stiffness = 210;
    const damping = 16;
    this.scaleVelX += ((targetSx - this.scaleX) * stiffness - this.scaleVelX * damping) * dt;
    this.scaleVelY += ((targetSy - this.scaleY) * stiffness - this.scaleVelY * damping) * dt;
    this.scaleX += this.scaleVelX * dt;
    this.scaleY += this.scaleVelY * dt;

    this.bodyTilt += (targetTilt - this.bodyTilt) * Math.min(1, dt * 22);
    this.bodyShearX += (targetShear - this.bodyShearX) * Math.min(1, dt * 20);
    this.spinAngle = targetSpin;

    const neckX = this.x + this.w * 0.5 - this.facing * 3 + Math.sin(this.bodyTilt) * 14;
    const neckY = this.y + this.h - 32 * this.scaleY;
    this.scarf.update(
      dt,
      neckX,
      neckY,
      this.vx,
      this.vy,
      this.facing,
      this.dashTimer > 0 || this.grappleTimer > 0,
      this.isPlunging
    );

    const eyeX = this.x + this.w * 0.5 + this.facing * 7 + Math.sin(this.bodyTilt) * 20;
    const eyeY = this.y + this.h - 37 * this.scaleY;
    this.eyeTrail.unshift({
      x: eyeX,
      y: eyeY,
      life: 0.14,
      maxLife: 0.14,
      isCyan: this.dashTimer > 0 || this.somersaultTimer > 0 || this.grappleTimer > 0
    });
    if (this.eyeTrail.length > 7) {
      this.eyeTrail.pop();
    }
    for (let i = this.eyeTrail.length - 1; i >= 0; i--) {
      this.eyeTrail[i].life -= dt;
      if (this.eyeTrail[i].life <= 0) {
        this.eyeTrail.splice(i, 1);
      }
    }
  }

  _moveAndCollide(dt, level, sound, particles, projectiles, wasOnGround, wasPlunging) {
    this.x += this.vx * dt;
    this.wallDir = 0;

    const minX = level.bossLocked ? ENT_CONST.BOSS_ARENA_LEFT + 8 : 0;
    const maxX = ENT_CONST.LEVEL_WIDTH - this.w - 8;
    if (this.x < minX) {
      this.x = minX;
      this.vx = 0;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.vx = 0;
    }

    for (let i = 0; i < level.platforms.length; i++) {
      const p = level.platforms[i];
      if (p.type !== 'cliff') continue;
      if (aabbOverlap(this, p)) {
        if (this.vx > 0) {
          this.x = p.x - this.w;
          this.vx = 0;
          this.wallDir = 1;
        } else if (this.vx < 0) {
          this.x = p.x + p.w;
          this.vx = 0;
          this.wallDir = -1;
        }
      }
    }

    const prevBottom = this.y + this.h;
    this.y += this.vy * dt;
    this.onGround = false;

    for (let i = 0; i < level.platforms.length; i++) {
      const p = level.platforms[i];
      if (!aabbOverlap(this, p)) continue;

      if (p.type === 'cliff') {
        if (this.vy > 0) {
          this.y = p.y - this.h;
          this.vy = 0;
          this.onGround = true;
          this.safeX = Math.max(p.x + 8, Math.min(p.x + p.w - this.w - 8, this.x));
          this.safeY = p.y - this.h;
        } else if (this.vy < 0) {
          this.y = p.y + p.h;
          this.vy = 0;
        }
      } else if (p.type === 'bridge') {
        if (this.vy > 0 && prevBottom <= p.y + 10) {
          this.y = p.y - this.h;
          this.vy = 0;
          this.onGround = true;
          this.safeX = Math.max(p.x + 8, Math.min(p.x + p.w - this.w - 8, this.x));
          this.safeY = p.y - this.h;
        }
      }
    }

    if (!wasOnGround && this.onGround) {
      this.somersaultTimer = 0;
      if (wasPlunging) {
        this.isPlunging = false;
        this.plungeWindupTimer = 0;
        this.slashHitbox = null;
        this._applyImpulseSquash(1.44, 0.60);
        sound.playMeteorImpact();
        particles.spawnSmokeRing(this.x + this.w * 0.5, this.y + this.h, '#fbbf24');
        particles.spawnBurst(
          this.x + this.w * 0.5,
          this.y + this.h,
          22,
          ['#e11d48', '#fbbf24', '#ffffff'],
          90,
          280,
          0.20,
          0.42,
          240,
          4
        );
        particles.spawnPopup(this.x + this.w * 0.5, this.y - 16, 'METEOR PLUNGE!', '#fbbf24');

        const waveW = 34;
        const waveH = 26;
        const groundY = this.y + this.h - waveH;
        projectiles.push(
          new Projectile({
            x: this.x - waveW + 6,
            y: groundY,
            vx: -560,
            vy: 0,
            w: waveW,
            h: waveH,
            owner: 'player',
            damage: 44,
            type: 'shockwave',
            life: 0.36,
            piercing: true
          }),
          new Projectile({
            x: this.x + this.w - 6,
            y: groundY,
            vx: 560,
            vy: 0,
            w: waveW,
            h: waveH,
            owner: 'player',
            damage: 44,
            type: 'shockwave',
            life: 0.36,
            piercing: true
          })
        );
      } else if (this.maxFallVy > 160) {
        const impact = Math.min(1, this.maxFallVy / 720);
        this._applyImpulseSquash(1 + 0.32 * impact, 1 - 0.30 * impact);
        particles.spawnBurst(
          this.x + this.w * 0.5,
          this.y + this.h,
          Math.round(4 + impact * 6),
          ['#cbd5e1', '#94a3b8'],
          35,
          110,
          0.14,
          0.25,
          120,
          3
        );
      }
      this.maxFallVy = 0;
    }

    if (this.y > ENT_CONST.LOGICAL_HEIGHT + 45) {
      this.isPlunging = false;
      this.grappleTimer = 0;
      this.takeDamage(20, 0, sound, particles, true);
      if (this.hp > 0) {
        this.x = this.safeX;
        this.y = this.safeY - 12;
        this.vx = 0;
        this.vy = 0;
      }
    }
  }

  takeDamage(amount, knockbackX, sound, particles, bypassInvuln = false, attacker = null, camera = null) {
    if (!bypassInvuln && this.mirageWindowTimer > 0 && this.chakra >= 20 && attacker) {
      if (this.triggerBloodMirage(attacker, particles, sound, camera)) {
        return false;
      }
    }

    if (!bypassInvuln && this.isInvulnerable) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hpTrailDelay = 0.35;
    this.invulnTimer = 0.85;
    this.isPlunging = false;
    this.somersaultTimer = 0;
    this.iaidoCharging = false;
    this.iaidoReady = false;
    this.slashHoldTimer = 0;
    this.vx = knockbackX;
    this.vy = -240;
    this._applyImpulseSquash(1.28, 0.74);
    sound.playPlayerHurt();
    particles.spawnBurst(
      this.x + this.w * 0.5,
      this.y + this.h * 0.5,
      14,
      ['#f43f5e', '#ffffff', '#fbbf24'],
      70,
      210,
      0.2,
      0.4,
      380,
      4
    );
    return true;
  }

  _getCurrentFrameIndex() {
    if (this.slashTimer > 0) return 3;
    if (!this.onGround || this.grappleTimer > 0) return 2;
    if (Math.abs(this.vx) > 25 && this.skidTimer === 0) {
      return Math.floor(this.animTimer * 13) % 2 === 0 ? 1 : 0;
    }
    return 0;
  }

  _getRenderDims(sprite) {
    const targetH = 54;
    const scale = targetH / Math.max(1, sprite.height);
    const drawW = Math.round(sprite.width * scale);
    const drawH = Math.round(sprite.height * scale);
    return { drawW, drawH };
  }

  render(ctx, camX, camY, assets) {
    const ultReady = this.chakra >= this.maxChakra;
    const isDashing = this.dashTimer > 0;

    if (this.grappleVisualTimer > 0) {
      const handX = Math.round(this.x + this.w * 0.5 - camX);
      const handY = Math.round(this.y + this.h * 0.45 - camY);
      const tx = Math.round(this.grappleVisualX - camX);
      const ty = Math.round(this.grappleVisualY - camY);
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }

    this.scarf.render(ctx, camX, camY, ultReady, isDashing || this.grappleTimer > 0);

    if (this.invulnTimer > 0 && this.mirageFlashTimer === 0 && Math.floor(this.invulnTimer * 24) % 2 === 0) {
      return;
    }

    const frameIdx = this._getCurrentFrameIndex();
    const sprite = this.facing > 0 ? assets.ninja.right[frameIdx] : assets.ninja.left[frameIdx];
    if (!sprite) return;

    const { drawW, drawH } = this._getRenderDims(sprite);
    const footX = Math.round(this.x + this.w * 0.5 - camX);
    const footY = Math.round(this.y + this.h - camY);

    let localSpriteX;
    if (frameIdx === 3) {
      const bodyAnchor = 24;
      localSpriteX =
        this.facing > 0
          ? -Math.round(this.w * 0.5) - 6
          : Math.round(this.w * 0.5) - drawW + Math.round(bodyAnchor * 0.25);
    } else {
      localSpriteX = -Math.round(drawW * 0.5);
    }
    const localSpriteY = -drawH;

    if (this.eyeTrail.length > 1) {
      ctx.save();
      for (let i = 0; i < this.eyeTrail.length - 1; i++) {
        const pt = this.eyeTrail[i];
        const next = this.eyeTrail[i + 1];
        const alpha = (pt.life / pt.maxLife) * (isDashing ? 0.85 : 0.45);
        ctx.strokeStyle = pt.isCyan
          ? `rgba(56, 189, 248, ${alpha.toFixed(2)})`
          : `rgba(244, 63, 94, ${alpha.toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, 3 - i * 0.35);
        ctx.beginPath();
        ctx.moveTo(Math.round(pt.x - camX), Math.round(pt.y - camY));
        ctx.lineTo(Math.round(next.x - camX), Math.round(next.y - camY));
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();

    if (isDashing) {
      ctx.globalAlpha = 0.62;
    }

    if (this.spinAngle !== 0) {
      const centerX = footX;
      const centerY = footY - Math.round(drawH * 0.5);
      ctx.translate(centerX, centerY);
      ctx.rotate(this.spinAngle);
      ctx.scale(this.scaleX, this.scaleY);
      ctx.drawImage(sprite, localSpriteX, -Math.round(drawH * 0.5), drawW, drawH);
    } else {
      ctx.translate(footX, footY);
      ctx.rotate(this.bodyTilt);
      if (this.bodyShearX !== 0) {
        ctx.transform(1, 0, this.bodyShearX, 1, 0, 0);
      }
      ctx.scale(this.scaleX, this.scaleY);

      ctx.drawImage(sprite, localSpriteX, localSpriteY, drawW, drawH);

      if (this.iaidoCharging && this.iaidoReady) {
        const glintX = -this.facing * 10;
        const glintY = -Math.round(drawH * 0.62);
        const glintSize = 11 + Math.sin(this.animTimer * 28) * 3;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(glintX - glintSize, glintY);
        ctx.lineTo(glintX + glintSize, glintY);
        ctx.moveTo(glintX, glintY - glintSize);
        ctx.lineTo(glintX, glintY + glintSize);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

/**
 * ----------------------------------------------------------------------------
 * TACTICAL ENEMY ARCHETYPES (Uses ./assets/enemy.png 1x2 + ./assets/projectiles.png)
 * 1. 'ronin'    — Crimson Spearman (Fast Patrol & Spear Lunge)
 * 2. 'shielded' — Ironclad Ashigaru (Frontal O-Tate Shield Wall, weak to
 *                 Dash Backstab, Meteor Plunge, Eclipse Chains, Blood Mirage &
 *                 Piercing Tsukikage Jutsu)
 * 3. 'archer'   — Tengu Marksman (Diagonal Demon-Wind Shuriken Volley + Hop)
 * ----------------------------------------------------------------------------
 */
class Enemy {
  constructor({ x, y, patrolMinX, patrolMaxX, type = 'ronin' }) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.patrolMinX = patrolMinX;
    this.patrolMaxX = patrolMaxX;

    if (this.type === 'shielded') {
      this.w = 36;
      this.h = 48;
      this.maxHp = 95;
      this.scoreValue = 550;
    } else if (this.type === 'archer') {
      this.w = 32;
      this.h = 46;
      this.maxHp = 55;
      this.scoreValue = 450;
    } else {
      this.w = 34;
      this.h = 46;
      this.maxHp = 60;
      this.scoreValue = 350;
    }

    this.hp = this.maxHp;
    this.state = 'PATROL';
    this.stateTimer = 0;
    this.attackCooldown = 0;
    this.guardBrokenTimer = 0;
    this.facing = -1;
    this.vx = 0;
    this.vy = 0;
    this.hurtFlash = 0;
    this.lastHitAttackId = -1;
    this.animTimer = Math.random() * 4;

    this.arrows = [];
    this.aimDirX = -1;
    this.aimDirY = 0;

    this._lastPlayerRef = null;
    this._lastParticlesRef = null;
  }

  get alive() {
    return this.hp > 0;
  }

  get isShieldActive() {
    return (
      this.type === 'shielded' &&
      this.alive &&
      this.guardBrokenTimer <= 0 &&
      this.state !== 'STUNNED'
    );
  }

  update(dt, player, level, particles, sound, camera = null) {
    this.animTimer += dt;
    this._lastPlayerRef = player;
    this._lastParticlesRef = particles;

    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.guardBrokenTimer > 0) {
      this.guardBrokenTimer = Math.max(0, this.guardBrokenTimer - dt);
    }

    if (this.arrows.length > 0) {
      this._updateArcherProjectiles(dt, player, level, particles, sound, camera);
    }

    if (!this.alive) return;

    if (this.type === 'shielded') {
      this._updateShieldedAshigaru(dt, player, level, particles, sound, camera);
    } else if (this.type === 'archer') {
      this._updateTenguArcher(dt, player, level, particles, sound, camera);
    } else {
      this._updateCrimsonRonin(dt, player, level, particles, sound, camera);
    }
  }

  _applyPhysicsAndPlatforms(dt, level) {
    this.vy = Math.min(ENT_CONST.MAX_FALL_SPEED, this.vy + ENT_CONST.GRAVITY * dt);
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    for (let i = 0; i < level.platforms.length; i++) {
      const p = level.platforms[i];
      if (!aabbOverlap(this, p)) continue;
      if (this.vy >= 0 && this.y + this.h - this.vy * dt <= p.y + 12) {
        this.y = p.y - this.h;
        this.vy = 0;
      }
    }
  }

  _updateCrimsonRonin(dt, player, level, particles, sound, camera) {
    const dx = (player.x + player.w * 0.5) - (this.x + this.w * 0.5);
    const dy = (player.y + player.h * 0.5) - (this.y + this.h * 0.5);
    const dist = Math.hypot(dx, dy);

    this.stateTimer -= dt;

    switch (this.state) {
      case 'PATROL': {
        this.vx = this.facing * 76;
        if (this.x <= this.patrolMinX) {
          this.x = this.patrolMinX;
          this.facing = 1;
        } else if (this.x + this.w >= this.patrolMaxX) {
          this.x = this.patrolMaxX - this.w;
          this.facing = -1;
        }

        if (dist < 340 && Math.abs(dy) < 140) {
          this.facing = dx >= 0 ? 1 : -1;
          this.state = 'ALERT';
          this.stateTimer = 0.34;
          this.vx = 0;
        }
        break;
      }

      case 'ALERT': {
        this.vx = 0;
        this.facing = dx >= 0 ? 1 : -1;
        if (this.stateTimer <= 0) {
          this.state = 'LUNGE';
          this.stateTimer = 0.56;
          this.vx = this.facing * 365;
        }
        break;
      }

      case 'LUNGE': {
        this.vx = this.facing * 365;
        if (this.x < this.patrolMinX - 24 || this.x + this.w > this.patrolMaxX + 24) {
          this.vx = 0;
        }
        if (this.stateTimer <= 0) {
          this.state = 'PATROL';
          this.vx = 0;
        }
        break;
      }

      case 'HURT': {
        this.vx *= 0.86;
        if (this.stateTimer <= 0) {
          this.state = 'ALERT';
          this.stateTimer = 0.25;
        }
        break;
      }
    }

    this._applyPhysicsAndPlatforms(dt, level);

    const hitBox =
      this.state === 'LUNGE'
        ? {
            x: this.facing > 0 ? this.x + 4 : this.x - 22,
            y: this.y + 8,
            w: this.w + 18,
            h: this.h - 10
          }
        : { x: this.x + 4, y: this.y + 6, w: this.w - 8, h: this.h - 8 };

    if (
      player.mirageWindowTimer > 0 &&
      player.chakra >= 20 &&
      (this.state === 'LUNGE' || this.state === 'ALERT')
    ) {
      const dangerBox = {
        x: hitBox.x - 26,
        y: hitBox.y - 16,
        w: hitBox.w + 52,
        h: hitBox.h + 32
      };
      if (aabbOverlap(dangerBox, player)) {
        player.triggerBloodMirage(this, particles, sound, camera);
        return;
      }
    }

    if (aabbOverlap(hitBox, player)) {
      player.takeDamage(16, this.facing * 260, sound, particles, false, this, camera);
    }
  }

  _updateShieldedAshigaru(dt, player, level, particles, sound, camera) {
    const dx = (player.x + player.w * 0.5) - (this.x + this.w * 0.5);
    const dy = (player.y + player.h * 0.5) - (this.y + this.h * 0.5);
    const dist = Math.hypot(dx, dy);

    this.stateTimer -= dt;

    switch (this.state) {
      case 'PATROL': {
        this.vx = this.facing * 54;
        if (this.x <= this.patrolMinX) {
          this.x = this.patrolMinX;
          this.facing = 1;
        } else if (this.x + this.w >= this.patrolMaxX) {
          this.x = this.patrolMaxX - this.w;
          this.facing = -1;
        }

        if (dist < 380 && Math.abs(dy) < 150) {
          this.facing = dx >= 0 ? 1 : -1;
          this.state = 'ADVANCE';
        }
        break;
      }

      case 'ADVANCE': {
        if (Math.abs(dx) > 18 && this.attackCooldown <= 0.15) {
          this.facing = dx >= 0 ? 1 : -1;
        }

        const nextX = this.x + this.facing * 98 * dt;
        if (nextX >= this.patrolMinX && nextX + this.w <= this.patrolMaxX) {
          this.vx = this.facing * 98;
        } else {
          this.vx = 0;
        }

        if (dist > 440 || Math.abs(dy) > 170) {
          this.state = 'PATROL';
        } else if (Math.abs(dx) < 68 && Math.abs(dy) < 64 && this.attackCooldown <= 0) {
          this.state = 'ALERT';
          this.stateTimer = 0.36;
          this.vx = 0;
        }
        break;
      }

      case 'ALERT': {
        this.vx = 0;
        if (this.stateTimer <= 0) {
          this.state = 'SHIELD_BASH';
          this.stateTimer = 0.34;
          this.attackCooldown = 1.15;
          this.vx = this.facing * 310;
          sound.playDash();
          particles.spawnBurst(
            this.x + (this.facing > 0 ? this.w : 0),
            this.y + this.h * 0.5,
            8,
            ['#fbbf24', '#94a3b8', '#ffffff'],
            50,
            150,
            0.14,
            0.28,
            120,
            3
          );
        }
        break;
      }

      case 'SHIELD_BASH': {
        this.vx = this.facing * 310;
        if (this.x < this.patrolMinX || this.x + this.w > this.patrolMaxX) {
          this.vx = 0;
        }
        if (this.stateTimer <= 0) {
          this.vx = 0;
          this.state = 'ADVANCE';
        }
        break;
      }

      case 'STUNNED': {
        this.vx *= 0.85;
        if (this.stateTimer <= 0 && this.guardBrokenTimer <= 0) {
          this.state = 'ADVANCE';
        }
        break;
      }

      case 'HURT': {
        this.vx *= 0.84;
        if (this.stateTimer <= 0) {
          this.state = this.guardBrokenTimer > 0 ? 'STUNNED' : 'ADVANCE';
          this.stateTimer = this.guardBrokenTimer;
        }
        break;
      }
    }

    this._applyPhysicsAndPlatforms(dt, level);

    const bashBox =
      this.state === 'SHIELD_BASH'
        ? {
            x: this.facing > 0 ? this.x + 2 : this.x - 20,
            y: this.y + 4,
            w: this.w + 18,
            h: this.h - 6
          }
        : { x: this.x + 4, y: this.y + 6, w: this.w - 8, h: this.h - 8 };

    if (
      player.mirageWindowTimer > 0 &&
      player.chakra >= 20 &&
      (this.state === 'SHIELD_BASH' || this.state === 'ALERT')
    ) {
      const dangerBox = {
        x: bashBox.x - 28,
        y: bashBox.y - 16,
        w: bashBox.w + 56,
        h: bashBox.h + 32
      };
      if (aabbOverlap(dangerBox, player)) {
        player.triggerBloodMirage(this, particles, sound, camera);
        return;
      }
    }

    if (aabbOverlap(bashBox, player)) {
      const dmg = this.state === 'SHIELD_BASH' ? 20 : 14;
      const kb = this.state === 'SHIELD_BASH' ? 340 : 230;
      player.takeDamage(dmg, this.facing * kb, sound, particles, false, this, camera);
    }
  }

  _updateTenguArcher(dt, player, level, particles, sound, camera) {
    const cx = this.x + this.w * 0.5;
    const cy = this.y + this.h * 0.42;
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h * 0.5;
    const dx = px - cx;
    const dy = py - cy;
    const dist = Math.hypot(dx, dy);

    this.stateTimer -= dt;

    switch (this.state) {
      case 'PATROL': {
        this.vx = this.facing * 48;
        if (this.x <= this.patrolMinX) {
          this.x = this.patrolMinX;
          this.facing = 1;
        } else if (this.x + this.w >= this.patrolMaxX) {
          this.x = this.patrolMaxX - this.w;
          this.facing = -1;
        }

        if (dist < 470 && Math.abs(dy) < 280) {
          this.facing = dx >= 0 ? 1 : -1;
          if (dist < 115 && Math.abs(dy) < 65 && this.attackCooldown <= 0) {
            this._triggerTenguBackstep(dx, sound, particles);
          } else if (this.attackCooldown <= 0) {
            this._beginTenguAim(dx, dy);
          }
        }
        break;
      }

      case 'AIM': {
        this.vx = 0;
        this.facing = dx >= 0 ? 1 : -1;
        const rawAngle = Math.atan2(dy, Math.abs(dx));
        const clampedAngle = Math.max(-1.1, Math.min(1.1, rawAngle));
        this.aimDirX = this.facing * Math.cos(clampedAngle);
        this.aimDirY = Math.sin(clampedAngle);

        if (this.stateTimer <= 0) {
          this._fireDiagonalShuriken(cx, cy, sound, particles);
          this.state = 'PATROL';
          this.attackCooldown = 1.65;
        }
        break;
      }

      case 'BACKSTEP': {
        if (this.x <= this.patrolMinX || this.x + this.w >= this.patrolMaxX) {
          this.vx = 0;
        }
        if (this.stateTimer <= 0) {
          this.vx = 0;
          this._beginTenguAim(dx, dy);
        }
        break;
      }

      case 'HURT': {
        this.vx *= 0.85;
        if (this.stateTimer <= 0) {
          this.state = 'PATROL';
          this.attackCooldown = 0.65;
        }
        break;
      }
    }

    this._applyPhysicsAndPlatforms(dt, level);

    const bodyBox = { x: this.x + 5, y: this.y + 6, w: this.w - 10, h: this.h - 8 };
    if (aabbOverlap(bodyBox, player)) {
      player.takeDamage(12, this.facing * 220, sound, particles, false, this, camera);
    }
  }

  _beginTenguAim(dx, dy) {
    this.facing = dx >= 0 ? 1 : -1;
    const rawAngle = Math.atan2(dy, Math.abs(dx));
    const clampedAngle = Math.max(-1.1, Math.min(1.1, rawAngle));
    this.aimDirX = this.facing * Math.cos(clampedAngle);
    this.aimDirY = Math.sin(clampedAngle);
    this.state = 'AIM';
    this.stateTimer = 0.44;
    this.vx = 0;
  }

  _triggerTenguBackstep(dx, sound, particles) {
    const awayDir = dx >= 0 ? -1 : 1;
    const targetX = this.x + awayDir * 85;
    if (targetX >= this.patrolMinX && targetX + this.w <= this.patrolMaxX) {
      this.vx = awayDir * 280;
      this.vy = -240;
      this.facing = -awayDir;
      this.state = 'BACKSTEP';
      this.stateTimer = 0.30;
      sound.playJump(false);
      particles.spawnSmokeRing(this.x + this.w * 0.5, this.y + this.h, '#38bdf8');
    } else {
      this._beginTenguAim(dx, 0);
    }
  }

  _fireDiagonalShuriken(cx, cy, sound, particles) {
    const speed = 430;
    sound.playKunai();
    particles.spawnBurst(
      cx + this.aimDirX * 16,
      cy + this.aimDirY * 16,
      8,
      ['#38bdf8', '#fbbf24', '#ffffff'],
      40,
      130,
      0.12,
      0.24,
      0,
      3
    );

    this.arrows.push({
      x: cx - 11 + this.aimDirX * 14,
      y: cy - 11 + this.aimDirY * 14,
      vx: this.aimDirX * speed,
      vy: this.aimDirY * speed,
      w: 22,
      h: 22,
      damage: 15,
      life: 2.6,
      spin: 0
    });
  }

  _updateArcherProjectiles(dt, player, level, particles, sound, camera) {
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const sh = this.arrows[i];
      sh.life -= dt;
      sh.spin += dt * 18;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;

      if (sh.life <= 0 || sh.x < -120 || sh.x > ENT_CONST.LEVEL_WIDTH + 120 || sh.y > ENT_CONST.LOGICAL_HEIGHT + 40) {
        this.arrows.splice(i, 1);
        continue;
      }

      if (player.slashHitbox && aabbOverlap(player.slashHitbox, sh)) {
        this.arrows.splice(i, 1);
        player.chakra = Math.min(player.maxChakra, player.chakra + 6);
        sound.playHit();
        particles.spawnBurst(
          sh.x + sh.w * 0.5,
          sh.y + sh.h * 0.5,
          10,
          ['#38bdf8', '#fbbf24', '#ffffff'],
          60,
          180,
          0.14,
          0.28,
          120,
          3
        );
        particles.spawnPopup(sh.x + sh.w * 0.5, sh.y - 10, 'DEFLECT! +6 CK', '#38bdf8');
        continue;
      }

      if (player.mirageWindowTimer > 0 && player.chakra >= 20) {
        const parryBox = {
          x: sh.x - 22,
          y: sh.y - 22,
          w: sh.w + 44,
          h: sh.h + 44
        };
        if (aabbOverlap(parryBox, player)) {
          this.arrows.splice(i, 1);
          const counterTarget = this.alive
            ? this
            : {
                x: sh.x,
                y: sh.y,
                w: sh.w,
                h: sh.h,
                facing: Math.sign(sh.vx) || -1
              };
          player.triggerBloodMirage(counterTarget, particles, sound, camera);
          continue;
        }
      }

      if (aabbOverlap(sh, player)) {
        this.arrows.splice(i, 1);
        player.takeDamage(15, Math.sign(sh.vx) * 220, sound, particles, false, this, camera);
        continue;
      }

      let hitWall = false;
      for (let pIdx = 0; pIdx < level.platforms.length; pIdx++) {
        const plat = level.platforms[pIdx];
        if (plat.type === 'cliff' && aabbOverlap(sh, plat)) {
          hitWall = true;
          break;
        }
      }
      if (hitWall) {
        particles.spawnBurst(
          sh.x + sh.w * 0.5,
          sh.y + sh.h * 0.5,
          6,
          ['#cbd5e1', '#fbbf24'],
          30,
          90,
          0.1,
          0.2,
          160,
          2
        );
        this.arrows.splice(i, 1);
      }
    }
  }

  takeDamage(amount, knockbackX, sound, particles) {
    if (!this.alive) return;

    let finalDamage = amount;
    let finalKnockback = knockbackX;
    const cx = this.x + this.w * 0.5;
    const cy = this.y + this.h * 0.45;
    const player = this._lastPlayerRef;

    if (this.isShieldActive) {
      const playerBehind =
        player &&
        Math.sign((player.x + player.w * 0.5) - cx) !== 0 &&
        Math.sign((player.x + player.w * 0.5) - cx) !== this.facing;

      const isPlungeOrShockwave =
        (player && player.isPlunging) || amount === 42 || amount === 44;
      const isEclipseGrapple = player && player.grappleTimer > 0;
      const isPiercingJutsu = amount >= 60 || knockbackX === 0;
      const isComboFinisher = amount === 48;

      if (playerBehind) {
        finalDamage = Math.round(amount * 1.25);
        particles.spawnPopup(cx, this.y - 16, 'BACKSTAB!', '#fbbf24');
      } else if (isPlungeOrShockwave || isEclipseGrapple || isPiercingJutsu) {
        this.guardBrokenTimer = 1.6;
        this.state = 'STUNNED';
        this.stateTimer = 1.6;
        particles.spawnSmokeRing(cx, cy, '#fbbf24');
        particles.spawnPopup(cx, this.y - 18, 'GUARD BREAK!', '#fbbf24');
      } else if (isComboFinisher) {
        this.guardBrokenTimer = 1.2;
        this.state = 'STUNNED';
        this.stateTimer = 1.2;
        finalDamage = Math.round(amount * 0.55);
        particles.spawnPopup(cx, this.y - 18, 'GUARD CRACK!', '#fb923c');
      } else {
        this.vx = knockbackX * 0.22;
        sound.playHit();
        const shieldX = this.facing > 0 ? this.x + this.w : this.x;
        particles.spawnBurst(
          shieldX,
          cy,
          10,
          ['#fbbf24', '#ffffff', '#94a3b8'],
          50,
          160,
          0.12,
          0.25,
          200,
          3
        );
        particles.spawnPopup(cx, this.y - 16, 'SHIELD BLOCK!', '#94a3b8');
        return;
      }
    }

    this.hp = Math.max(0, this.hp - finalDamage);
    this.hurtFlash = 0.12;
    if (this.guardBrokenTimer <= 0) {
      this.state = 'HURT';
      this.stateTimer = 0.22;
    }
    this.vx = finalKnockback;
    this.vy = -145;

    sound.playHit();
    particles.spawnBurst(
      cx,
      cy,
      12,
      ['#f43f5e', '#ffffff', '#fbbf24'],
      70,
      220,
      0.16,
      0.35,
      320,
      4
    );
  }

  render(ctx, camX, camY, assets) {
    if (this.arrows.length > 0) {
      for (let i = 0; i < this.arrows.length; i++) {
        const sh = this.arrows[i];
        const sx = Math.round(sh.x - camX);
        const sy = Math.round(sh.y - camY);
        const spr = sh.vx >= 0 ? assets.projectiles.right[1] : assets.projectiles.left[1];
        if (spr) {
          ctx.save();
          ctx.translate(sx + Math.round(sh.w * 0.5), sy + Math.round(sh.h * 0.5));
          ctx.rotate(sh.spin);
          ctx.drawImage(spr, -Math.round(sh.w * 0.5), -Math.round(sh.h * 0.5), sh.w, sh.h);
          ctx.restore();
        }
      }
    }

    if (!this.alive) return;

    const isAttackPose =
      this.state === 'LUNGE' || this.state === 'SHIELD_BASH' || this.state === 'AIM';
    const frameIdx = isAttackPose ? 1 : 0;
    const sprite = this.facing > 0 ? assets.enemy.right[frameIdx] : assets.enemy.left[frameIdx];
    if (!sprite) return;

    const targetH = this.type === 'shielded' ? 60 : 56;
    const scale = targetH / Math.max(1, sprite.height);
    const drawW = Math.round(sprite.width * scale);
    const drawH = Math.round(sprite.height * scale);

    const drawX = Math.round(this.x + this.w * 0.5 - drawW * 0.5 - camX);
    const drawY = Math.round(this.y + this.h - drawH - camY);

    ctx.save();

    if (this.type === 'archer') {
      const headX = Math.round(this.x + this.w * 0.5 - camX);
      const headY = drawY + 4;
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(headX - 10, headY, 20, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(headX - 6, headY - 3, 12, 3);
    }

    ctx.drawImage(sprite, drawX, drawY, drawW, drawH);

    if (this.type === 'shielded') {
      const shieldW = 9;
      const shieldH = 38;
      const shieldX =
        this.facing > 0
          ? Math.round(this.x + this.w - 3 - camX)
          : Math.round(this.x - shieldW + 3 - camX);
      const shieldY = Math.round(this.y + this.h - shieldH - 2 - camY);

      if (this.guardBrokenTimer > 0) {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(shieldX, shieldY + 12, shieldW, shieldH - 12);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(shieldX - 1, shieldY - 1, shieldW + 2, shieldH + 2);
        ctx.fillStyle = '#334155';
        ctx.fillRect(shieldX, shieldY, shieldW, shieldH);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(shieldX + 1, shieldY + 2, shieldW - 2, 3);
        ctx.fillRect(shieldX + 1, shieldY + shieldH - 5, shieldW - 2, 3);
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(shieldX + 3, shieldY + 10, 3, 18);
      }
    }

    if (this.hurtFlash > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(drawX, drawY, drawW, drawH);
    }
    ctx.restore();

    if (this.state === 'ALERT') {
      const ix = Math.round(this.x + this.w * 0.5 - camX);
      const iy = Math.round(this.y - 18 - camY);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ix - 2, iy, 4, 8);
      ctx.fillRect(ix - 2, iy + 10, 4, 3);
    } else if (this.state === 'AIM' && this.type === 'archer') {
      const sx = Math.round(this.x + this.w * 0.5 - camX);
      const sy = Math.round(this.y + this.h * 0.42 - camY);
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + this.aimDirX * 140, sy + this.aimDirY * 140);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (this.state === 'STUNNED' || this.guardBrokenTimer > 0) {
      const sx = Math.round(this.x + this.w * 0.5 - camX);
      const sy = Math.round(this.y - 16 - camY);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(sx - 8 + Math.sin(this.animTimer * 14) * 4, sy, 3, 3);
      ctx.fillRect(sx + 5 - Math.sin(this.animTimer * 14) * 4, sy - 2, 3, 3);
    }

    if (this.hp < this.maxHp) {
      const bw = 34;
      const bx = Math.round(this.x + this.w * 0.5 - bw * 0.5 - camX);
      const by = Math.round(this.y - 8 - camY);
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = this.type === 'shielded' ? '#f59e0b' : this.type === 'archer' ? '#38bdf8' : '#e11d48';
      ctx.fillRect(bx, by, Math.round(bw * (this.hp / this.maxHp)), 3);
    }
  }
}

/**
 * ----------------------------------------------------------------------------
 * FINAL BOSS: "KUROGANE, THE BLOOD SHOGUN" — 3-PHASE MULTI-PATTERN BOSS
 * ----------------------------------------------------------------------------
 */
class Boss {
  constructor(x, y) {
    this.spawnX = x;
    this.spawnY = y;
    this.w = 56;
    this.h = 74;
    this.maxHp = 600;
    this.reset();
  }

  reset() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.hp = this.maxHp;
    this.hpTrail = this.maxHp;
    this.active = false;
    this.phase = 1;
    this.facing = -1;
    this.state = 'IDLE';
    this.stateTimer = 0.8;
    this.hurtFlash = 0;
    this.lastHitAttackId = -1;
    this.patternIdx = 0;
    this.auraTimer = 0;

    this.nextAttack = 'LUNGE_CHARGE';
    this.slamTargetX = this.spawnX;
    this.tripleDashRemaining = 0;
    this.secondWavePending = false;
    this.secondWaveTimer = 0;
  }

  get alive() {
    return this.hp > 0;
  }

  _checkPhaseTransition(particles, sound, camera) {
    const hpRatio = this.hp / this.maxHp;
    if (this.phase === 1 && hpRatio <= 0.65) {
      this.phase = 2;
      this.vx = 0;
      this.state = 'RECOVER';
      this.stateTimer = 0.45;
      sound.playBossRoar();
      camera.triggerShake(0, 1, 12);
      particles.spawnSmokeRing(this.x + this.w * 0.5, this.y + this.h, '#fbbf24');
      particles.spawnBurst(
        this.x + this.w * 0.5,
        this.y + this.h * 0.5,
        28,
        ['#fbbf24', '#e11d48', '#ffffff'],
        90,
        290,
        0.25,
        0.55,
        120,
        5
      );
      particles.spawnPopup(
        this.x + this.w * 0.5,
        this.y - 24,
        'PHASE II: ECLIPSE SKYBREAKER!',
        '#fbbf24'
      );
    } else if (this.phase === 2 && hpRatio <= 0.30) {
      this.phase = 3;
      this.vx = 0;
      this.state = 'RECOVER';
      this.stateTimer = 0.40;
      sound.playBossRoar();
      camera.triggerShake(0, 1, 14);
      particles.spawnSmokeRing(this.x + this.w * 0.5, this.y + this.h, '#f43f5e');
      particles.spawnBurst(
        this.x + this.w * 0.5,
        this.y + this.h * 0.5,
        36,
        ['#e11d48', '#fb7185', '#fbbf24', '#ffffff'],
        110,
        340,
        0.28,
        0.65,
        90,
        5
      );
      particles.spawnPopup(
        this.x + this.w * 0.5,
        this.y - 24,
        'PHASE III: BLOOD OVERDRIVE!',
        '#f43f5e'
      );
    }
  }

  update(dt, player, level, projectiles, particles, sound, camera) {
    if (!this.alive) return;

    if (!this.active && player.x >= ENT_CONST.BOSS_TRIGGER_X) {
      this.active = true;
      this.state = 'IDLE';
      this.stateTimer = 0.85;
      sound.playBossRoar();
      camera.triggerShake(0, 1, 10);
    }

    if (!this.active) return;

    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    if (this.hpTrail > this.hp) {
      this.hpTrail = Math.max(this.hp, this.hpTrail - 175 * dt);
    }

    this._checkPhaseTransition(particles, sound, camera);

    const speedMult = this.phase === 3 ? 1.32 : this.phase === 2 ? 1.15 : 1.0;

    this.auraTimer -= dt;
    if (this.auraTimer <= 0) {
      this.auraTimer = this.phase === 3 ? 0.035 : 0.05;
      const auraPalette =
        this.phase === 3
          ? ['#e11d48', '#fde047', '#ffffff']
          : this.phase === 2
          ? ['#fbbf24', '#e11d48', '#fb7185']
          : ['#e11d48', '#fb7185', '#fbbf24'];
      particles.spawnBurst(
        this.x + Math.random() * this.w,
        this.y + 10 + Math.random() * (this.h - 10),
        2,
        auraPalette,
        15,
        65,
        0.22,
        0.44,
        -105,
        4
      );
    }

    if (this.secondWavePending) {
      this.secondWaveTimer -= dt;
      if (this.secondWaveTimer <= 0) {
        this.secondWavePending = false;
        sound.playSlash();
        projectiles.push(
          new Projectile({
            x: this.facing > 0 ? this.x + this.w : this.x - 30,
            y: this.y + this.h - 86,
            vx: this.facing * (480 * speedMult),
            vy: 0,
            w: 30,
            h: 30,
            owner: 'enemy',
            damage: 20,
            type: 'bossWave',
            life: 2.5
          })
        );
      }
    }

    this.stateTimer -= dt;
    const dx = (player.x + player.w * 0.5) - (this.x + this.w * 0.5);

    switch (this.state) {
      case 'IDLE': {
        this.vx = 0;
        this.facing = dx >= 0 ? 1 : -1;
        if (this.stateTimer <= 0) {
          let seq;
          if (this.phase === 1) {
            seq = ['LUNGE_CHARGE', 'WAVE_SLASH', 'LUNGE_CHARGE'];
          } else if (this.phase === 2) {
            seq = ['LEAP_SLAM', 'WAVE_SLASH', 'LUNGE_CHARGE', 'LEAP_SLAM'];
          } else {
            seq = ['TRIPLE_LUNGE', 'AIR_FAN', 'LEAP_SLAM', 'WAVE_SLASH'];
          }
          this.nextAttack = seq[this.patternIdx % seq.length];
          this.patternIdx += 1;
          this.state = 'TELEGRAPH';
          this.stateTimer = this.phase === 3 ? 0.32 : this.phase === 2 ? 0.38 : 0.45;
        }
        break;
      }

      case 'TELEGRAPH': {
        this.vx = 0;
        this.facing = dx >= 0 ? 1 : -1;
        if (this.stateTimer <= 0) {
          if (this.nextAttack === 'LUNGE_CHARGE') {
            this.state = 'LUNGE_CHARGE';
            this.stateTimer = 0.46 / speedMult;
            this.vx = this.facing * (650 * speedMult);
            sound.playDash();
          } else if (this.nextAttack === 'TRIPLE_LUNGE') {
            this.tripleDashRemaining = 2;
            this.state = 'LUNGE_CHARGE';
            this.stateTimer = 0.36;
            this.vx = this.facing * 760;
            sound.playDash();
          } else if (this.nextAttack === 'WAVE_SLASH') {
            this.state = 'WAVE_SLASH';
            this.stateTimer = 0.36;
            sound.playSlash();
            projectiles.push(
              new Projectile({
                x: this.facing > 0 ? this.x + this.w : this.x - 30,
                y: this.y + this.h - 42,
                vx: this.facing * (450 * speedMult),
                vy: 0,
                w: 30,
                h: 30,
                owner: 'enemy',
                damage: 20,
                type: 'bossWave',
                life: 2.5
              })
            );
            if (this.phase >= 2) {
              this.secondWavePending = true;
              this.secondWaveTimer = 0.22;
            }
          } else if (this.nextAttack === 'LEAP_SLAM') {
            this.state = 'LEAP_ASCENT';
            this.stateTimer = 0.44;
            this.slamTargetX = Math.max(
              ENT_CONST.BOSS_ARENA_LEFT + 70,
              Math.min(ENT_CONST.BOSS_ARENA_RIGHT - 70, player.x + player.w * 0.5)
            );
            this.vy = -690;
            this.vx = (this.slamTargetX - (this.x + this.w * 0.5)) / 0.44;
            sound.playJump(true);
            particles.spawnSmokeRing(this.x + this.w * 0.5, this.y + this.h, '#fbbf24');
          } else if (this.nextAttack === 'AIR_FAN') {
            this.state = 'FAN_LEAP';
            this.stateTimer = 0.38;
            const centerArenaX = (ENT_CONST.BOSS_ARENA_LEFT + ENT_CONST.BOSS_ARENA_RIGHT) * 0.5;
            this.vy = -640;
            this.vx = (centerArenaX - (this.x + this.w * 0.5)) / 0.38;
            sound.playJump(true);
          }
        }
        break;
      }

      case 'LUNGE_CHARGE': {
        if (Math.random() < 0.72) {
          particles.spawnAfterimage(
            null,
            this.x - 10,
            this.y - 6,
            this.w + 20,
            this.h + 6,
            this.phase === 3 ? 'rgba(251, 191, 36, 0.55)' : 'rgba(225, 29, 72, 0.55)'
          );
        }
        if (this.stateTimer <= 0) {
          this.vx = 0;
          if (this.tripleDashRemaining > 0) {
            this.tripleDashRemaining -= 1;
            this.facing = (player.x + player.w * 0.5) >= (this.x + this.w * 0.5) ? 1 : -1;
            this.state = 'LUNGE_CHARGE';
            this.stateTimer = 0.34;
            this.vx = this.facing * 780;
            sound.playDash();
          } else {
            this.state = 'RECOVER';
            this.stateTimer = 0.50 / speedMult;
          }
        }
        break;
      }

      case 'WAVE_SLASH': {
        this.vx = 0;
        if (this.stateTimer <= 0) {
          this.state = 'RECOVER';
          this.stateTimer = 0.46 / speedMult;
        }
        break;
      }

      case 'LEAP_ASCENT': {
        if (this.stateTimer <= 0) {
          this.vx = 0;
          this.vy = 940;
          this.state = 'SLAM_DROP';
          sound.playSlash();
        }
        break;
      }

      case 'SLAM_DROP': {
        this.vx = 0;
        this.vy = 940;
        particles.spawnBurst(
          this.x + this.w * 0.5,
          this.y + this.h * 0.5,
          2,
          ['#e11d48', '#fbbf24'],
          20,
          80,
          0.12,
          0.24,
          -150,
          4
        );
        break;
      }

      case 'FAN_LEAP': {
        if (this.stateTimer <= 0) {
          this.vx = 0;
          this.vy = 0;
          this.facing = dx >= 0 ? 1 : -1;
          sound.playSlash();

          const originX = this.x + this.w * 0.5 - 15;
          const originY = this.y + this.h * 0.5;
          const fanAngles = [38, 90, 142];
          const shurikenSpd = 460;

          fanAngles.forEach((deg) => {
            const rad = (deg * Math.PI) / 180;
            projectiles.push(
              new Projectile({
                x: originX,
                y: originY,
                vx: Math.cos(rad) * shurikenSpd,
                vy: Math.sin(rad) * shurikenSpd,
                w: 30,
                h: 30,
                owner: 'enemy',
                damage: 20,
                type: 'bossWave',
                life: 2.2
              })
            );
          });

          this.state = 'RECOVER';
          this.stateTimer = 0.48;
        }
        break;
      }

      case 'RECOVER': {
        this.vx = 0;
        if (this.stateTimer <= 0) {
          this.state = 'IDLE';
          this.stateTimer = 0.38 / speedMult;
        }
        break;
      }
    }

    if (this.state !== 'FAN_LEAP') {
      this.vy = Math.min(ENT_CONST.MAX_FALL_SPEED, this.vy + ENT_CONST.GRAVITY * dt);
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = Math.max(
      ENT_CONST.BOSS_ARENA_LEFT + 20,
      Math.min(ENT_CONST.BOSS_ARENA_RIGHT - this.w - 20, this.x)
    );

    for (let i = 0; i < level.platforms.length; i++) {
      const p = level.platforms[i];
      if (p.type !== 'cliff') continue;
      if (aabbOverlap(this, p) && this.vy >= 0) {
        this.y = p.y - this.h;
        this.vy = 0;

        if (this.state === 'SLAM_DROP') {
          this.state = 'RECOVER';
          this.stateTimer = 0.55 / speedMult;
          sound.playMeteorImpact();
          camera.triggerShake(0, 1, 12);
          particles.spawnSmokeRing(this.x + this.w * 0.5, this.y + this.h, '#fbbf24');
          particles.spawnBurst(
            this.x + this.w * 0.5,
            this.y + this.h,
            24,
            ['#e11d48', '#fbbf24', '#ffffff'],
            90,
            280,
            0.22,
            0.46,
            220,
            4
          );

          const waveY = this.y + this.h - 32;
          projectiles.push(
            new Projectile({
              x: this.x - 24,
              y: waveY,
              vx: -460 * speedMult,
              vy: 0,
              w: 30,
              h: 30,
              owner: 'enemy',
              damage: 20,
              type: 'bossWave',
              life: 2.2
            }),
            new Projectile({
              x: this.x + this.w - 6,
              y: waveY,
              vx: 460 * speedMult,
              vy: 0,
              w: 30,
              h: 30,
              owner: 'enemy',
              damage: 20,
              type: 'bossWave',
              life: 2.2
            })
          );
        }
      }
    }

    const attackBox =
      this.state === 'LUNGE_CHARGE' || this.state === 'SLAM_DROP'
        ? {
            x: this.facing > 0 ? this.x - 6 : this.x - 28,
            y: this.y + 8,
            w: this.w + 34,
            h: this.h - 10
          }
        : { x: this.x + 6, y: this.y + 8, w: this.w - 12, h: this.h - 10 };

    if (
      player.mirageWindowTimer > 0 &&
      player.chakra >= 20 &&
      (this.state === 'LUNGE_CHARGE' || this.state === 'SLAM_DROP')
    ) {
      const dangerBox = {
        x: attackBox.x - 32,
        y: attackBox.y - 16,
        w: attackBox.w + 64,
        h: attackBox.h + 32
      };
      if (aabbOverlap(dangerBox, player)) {
        player.triggerBloodMirage(this, particles, sound, camera);
        return;
      }
    }

    if (aabbOverlap(attackBox, player)) {
      player.takeDamage(22, this.facing * 320, sound, particles, false, this, camera);
    }
  }

  takeDamage(amount, sound, particles) {
    if (!this.active) return;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtFlash = 0.10;
    sound.playHit();
    particles.spawnBurst(
      this.x + this.w * 0.5,
      this.y + this.h * 0.45,
      14,
      ['#fbbf24', '#f43f5e', '#ffffff'],
      80,
      240,
      0.18,
      0.38,
      320,
      4
    );
  }

  render(ctx, camX, camY, assets) {
    if (!this.alive) return;
    const isAttackPose =
      this.state === 'LUNGE_CHARGE' ||
      this.state === 'WAVE_SLASH' ||
      this.state === 'SLAM_DROP' ||
      this.state === 'FAN_LEAP';
    const frameIdx = isAttackPose ? 1 : 0;
    const sprite = this.facing > 0 ? assets.enemy.right[frameIdx] : assets.enemy.left[frameIdx];
    if (!sprite) return;

    const targetH = Math.round(56 * 1.6);
    const scale = targetH / Math.max(1, sprite.height);
    const drawW = Math.round(sprite.width * scale);
    const drawH = Math.round(sprite.height * scale);

    const drawX = Math.round(this.x + this.w * 0.5 - drawW * 0.5 - camX);
    const drawY = Math.round(this.y + this.h - drawH - camY);

    ctx.save();

    const auraGrad = ctx.createRadialGradient(
      drawX + drawW * 0.5,
      drawY + drawH * 0.55,
      8,
      drawX + drawW * 0.5,
      drawY + drawH * 0.55,
      drawW * (this.phase === 3 ? 0.85 : 0.72)
    );
    if (this.phase === 3) {
      auraGrad.addColorStop(0, 'rgba(251, 191, 36, 0.65)');
      auraGrad.addColorStop(0.5, 'rgba(225, 29, 72, 0.55)');
      auraGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
    } else {
      auraGrad.addColorStop(0, 'rgba(225, 29, 72, 0.55)');
      auraGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
    }
    ctx.fillStyle = auraGrad;
    ctx.fillRect(drawX - 22, drawY - 14, drawW + 44, drawH + 28);

    ctx.drawImage(sprite, drawX, drawY, drawW, drawH);

    if (this.hurtFlash > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(drawX + 6, drawY + 4, drawW - 12, drawH - 6);
    }

    if (this.state === 'TELEGRAPH') {
      const gx = drawX + (this.facing > 0 ? drawW - 14 : 14);
      const gy = drawY + 28;
      ctx.fillStyle = this.phase >= 2 ? '#fbbf24' : '#ffffff';
      ctx.fillRect(gx - 16, gy - 1, 32, 3);
      ctx.fillRect(gx - 1, gy - 16, 3, 32);
    }

    if (this.state === 'LEAP_ASCENT') {
      const tx = Math.round(this.slamTargetX - camX);
      const ty = Math.round(468 - camY);
      ctx.fillStyle = 'rgba(225, 29, 72, 0.65)';
      ctx.fillRect(tx - 28, ty - 4, 56, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(tx - 10, ty - 6, 20, 6);
    }

    ctx.restore();
  }
}