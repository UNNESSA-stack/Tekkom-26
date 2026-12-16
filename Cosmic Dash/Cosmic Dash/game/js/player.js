/* =========================================================================
 * COSMIC DASH — player.js
 * Fisika pemain, hitbox, nyawa, power-up, dan mekanik 5 skill karakter.
 * ========================================================================= */
'use strict';

CD.PHYSICS = { GRAVITY: 2400, JUMP: 860, JUMP_CUT: 480, SLIDE_TIME: 0.55, COYOTE: 0.09, BUFFER: 0.13 };

CD.POWERUPS = {
  magnet: { name: 'COIN MAGNET', color: '#ff6bd6', icon: 'pu_magnet', duration: 8 },
  shield: { name: 'ENERGY SHIELD', color: '#52c8ff', icon: 'pu_shield', duration: 14 },
  boost: { name: 'SPEED BOOST', color: '#ffb02e', icon: 'pu_boost', duration: 4 },
  jump: { name: 'DOUBLE JUMP', color: '#4dffb0', icon: 'pu_jump', duration: 11 },
  star: { name: 'INVINCIBLE', color: '#ffe45e', icon: 'pu_star', duration: 6 },
};

CD.Player = class Player {
  constructor(charId, upgrades, trailId) {
    this.data = CD.getCharacter(charId);
    this.upgrades = upgrades;
    this.trail = CD.TRAILS.find((t) => t.id === trailId) || CD.TRAILS[0];
    this.baseX = 170;
    this.x = this.baseX;
    this.y = CD.VIEW.GROUND;
    this.vy = 0;
    this.onGround = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.slideHeld = false;
    this.jumpHeld = false;
    this.coyote = 0;
    this.buffer = 0;
    this.airJumps = 0;
    this.maxHp = this.data.hp + (upgrades.hull || 0);
    this.hp = this.maxHp;
    this.invuln = 0;
    this.hurtTimer = 0;
    this.t = 0;
    this.effects = { magnet: 0, shield: 0, boost: 0, jump: 0, star: 0 };
    this.skillCooldownMax = this.data.skill.cooldown * (1 - 0.1 * (upgrades.coolant || 0));
    this.skillCooldown = 2; // skill siap sesaat setelah start
    this.skillTime = 0; // sisa durasi skill aktif
    this.skillPose = 0;
    this.skillShield = false;
    this.orbit = []; // proyektil yang ditangkap ZEN
    this.ghosts = [];
    this.ghostTimer = 0;
    this.trailTimer = 0;
    this.dead = false;
  }

  /* ---------- Status ---------- */
  skillActive(id) {
    return this.skillTime > 0 && this.data.skill.id === id;
  }
  get dashing() {
    return this.skillActive('dash');
  }
  get phasing() {
    return this.skillActive('phase');
  }
  get magnetRadius() {
    if (this.skillActive('magnet')) return 420;
    return this.effects.magnet > 0 ? 210 : 0;
  }
  get shielded() {
    return this.skillShield || this.effects.shield > 0;
  }
  /* Kebal total & menghancurkan apa pun yang disentuh */
  get unstoppable() {
    return this.dashing || this.effects.star > 0 || this.effects.boost > 0;
  }
  get speedFactor() {
    let f = this.data.pace;
    if (this.dashing) f *= 2.2;
    else if (this.effects.boost > 0) f *= 1.6;
    return f;
  }
  get bossPower() {
    return this.data.power * (1 + 0.15 * (this.upgrades.cannon || 0));
  }

  hitbox() {
    if (this.sliding) return { x: this.x - 20, y: this.y - 36, w: 46, h: 34 };
    return { x: this.x - 14, y: this.y - 72, w: 28, h: 68 };
  }

  /* ---------- Input ---------- */
  pressJump() {
    this.jumpHeld = true;
    this.buffer = CD.PHYSICS.BUFFER;
  }
  releaseJump() {
    this.jumpHeld = false;
  }
  pressSlide() {
    this.slideHeld = true;
    if (this.onGround) this.startSlide();
  }
  releaseSlide() {
    this.slideHeld = false;
  }

  startSlide() {
    if (!this.sliding) {
      CD.Audio.sfx('slide');
      CD.Effects.burst(this.x - 10, this.y - 4, { count: 8, colors: ['#b9b4ff', '#ffffff'], angle: Math.PI, spread: 0.9, speed: 260, life: 0.35, size: 4 });
    }
    this.sliding = true;
    this.slideTimer = CD.PHYSICS.SLIDE_TIME;
  }

  doJump(strength) {
    this.vy = -strength;
    this.onGround = false;
    this.sliding = false;
    this.coyote = 0;
    this.buffer = 0;
    CD.Audio.sfx('jump');
    CD.Effects.burst(this.x, this.y, { count: 7, colors: [this.data.color], angle: Math.PI / 2, spread: 2.4, speed: 150, life: 0.3, size: 4 });
  }

  /* ---------- Skill ---------- */
  useSkill(game) {
    if (this.skillCooldown > 0 || this.dead) return false;
    const skill = this.data.skill;
    this.skillCooldown = this.skillCooldownMax;
    this.skillTime = skill.duration;
    this.skillPose = 0.5;
    CD.Audio.sfx('skill');
    CD.Effects.text(this.x + 40, this.y - 110, skill.name.toUpperCase() + '!', this.data.color, 22, 1.1);
    CD.Effects.ring(this.x, this.y - 38, this.data.color, 110, 0.45, 7);
    game.stats.skillsUsed++;

    if (skill.id === 'dash') {
      CD.Effects.shake(6);
      CD.Effects.flash(this.data.color, 0.25);
      this.dashHitBoss = 0;
    } else if (skill.id === 'shield') {
      this.skillShield = true;
    } else if (skill.id === 'blast') {
      game.firePlasma(this.x + 40, this.y - (this.sliding ? 24 : 43));
      CD.Effects.shake(9);
    }
    return true;
  }

  endSkill(game) {
    const id = this.data.skill.id;
    this.skillTime = 0;
    if (id === 'dash') {
      /* Masa aman setelah dash agar tidak langsung menabrak */
      this.invuln = Math.max(this.invuln, 0.8);
      if (!game.boss) game.world.clearAhead(this.x + 380, this.data.color);
    } else if (id === 'shield') {
      this.skillShield = false;
    } else if (id === 'phase') {
      this.invuln = Math.max(this.invuln, 0.6);
    } else if (id === 'magnet') {
      /* Lempar balik semua proyektil yang tertangkap */
      this.orbit.forEach((o, i) => game.reflect(o.x, o.y, o.color, 5, i * 0.08));
      this.orbit.length = 0;
    }
  }

  addPowerup(type) {
    const info = CD.POWERUPS[type];
    this.effects[type] = info.duration * (1 + 0.2 * (this.upgrades.amplifier || 0));
    if (type === 'jump') this.airJumps = 1;
  }

  /* ---------- Damage ---------- */
  /* return: 'blocked' | 'ignored' | 'damaged' */
  takeHit(game) {
    if (this.dead || this.invuln > 0) return 'ignored';
    if (this.shielded) {
      if (this.skillShield) {
        this.skillShield = false;
        this.skillTime = 0;
        if (!game.boss) game.world.clearAhead(this.x + 420, '#a57bff');
        CD.Effects.ring(this.x, this.y - 38, '#c9b6ff', 340, 0.5, 10);
      } else {
        this.effects.shield = 0;
      }
      this.invuln = 1;
      CD.Audio.sfx('shield');
      CD.Effects.shake(7);
      CD.Effects.burst(this.x, this.y - 38, { count: 20, colors: ['#52c8ff', '#ffffff'], type: 'shard', speed: 300, size: 7, gravity: 500 });
      return 'blocked';
    }
    this.hp--;
    this.invuln = 1.5;
    this.hurtTimer = 0.45;
    CD.Audio.sfx('damage');
    CD.Effects.shake(14);
    CD.Effects.flash('#ff2457', 0.4);
    CD.Effects.explode(this.x, this.y - 38, this.data.color, 0.8);
    if (this.hp <= 0) this.dead = true;
    return 'damaged';
  }

  /* ---------- Update ---------- */
  update(dt, game) {
    const P = CD.PHYSICS;
    this.t += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.skillPose = Math.max(0, this.skillPose - dt);
    this.buffer = Math.max(0, this.buffer - dt);
    this.coyote = this.onGround ? P.COYOTE : Math.max(0, this.coyote - dt);

    for (const key in this.effects) {
      if (this.effects[key] > 0) {
        this.effects[key] = Math.max(0, this.effects[key] - dt);
        if (key === 'boost' && this.effects[key] === 0) this.invuln = Math.max(this.invuln, 1);
      }
    }
    if (this.skillTime > 0) {
      this.skillTime -= dt;
      if (this.skillTime <= 0) this.endSkill(game);
    } else {
      /* Cooldown baru berjalan setelah skill selesai */
      this.skillCooldown = Math.max(0, this.skillCooldown - dt);
    }

    /* Lompat (dengan jump buffer, coyote time & double jump) */
    if (this.buffer > 0) {
      if (this.onGround || this.coyote > 0) {
        this.doJump(P.JUMP);
      } else if (this.effects.jump > 0 && this.airJumps > 0) {
        this.airJumps--;
        this.doJump(P.JUMP * 0.86);
        CD.Effects.ring(this.x, this.y, '#4dffb0', 56, 0.35, 5);
      }
    }
    if (!this.jumpHeld && this.vy < -P.JUMP_CUT && this.y < CD.VIEW.GROUND - 55) this.vy = -P.JUMP_CUT;

    if (!this.onGround) {
      const fastFall = this.slideHeld ? 2.8 : 1;
      this.vy += P.GRAVITY * fastFall * dt;
      this.y += this.vy * dt;
      if (this.y >= CD.VIEW.GROUND) {
        this.y = CD.VIEW.GROUND;
        this.vy = 0;
        this.onGround = true;
        this.airJumps = 1;
        CD.Audio.sfx('land');
        CD.Effects.burst(this.x, this.y - 2, { count: 9, colors: ['#8f86d9'], type: 'smoke', angle: -Math.PI / 2, spread: 3, speed: 120, life: 0.35, size: 4 });
        if (this.slideHeld) this.startSlide();
      }
    }

    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0 && !this.slideHeld) this.sliding = false;
    }

    /* Posisi horizontal: dash maju ke depan, di arena boss menerjang boss */
    let targetX = this.baseX;
    if (this.dashing) {
      targetX = game.boss ? this.baseX + (Math.sin(this.skillTime * Math.PI * 1.9) > 0 ? CD.VIEW.W - 470 : 0) : this.baseX + 90;
      if (game.boss && this.x > CD.VIEW.W - 420 && this.dashHitBoss <= 0) {
        game.boss.damage(9 * this.bossPower, this.x + 60, this.y - 40);
        this.dashHitBoss = 0.7;
      }
      this.dashHitBoss -= dt;
    }
    this.x += (targetX - this.x) * Math.min(1, dt * 9);

    this.updateTrails(dt, game);
  }

  updateTrails(dt, game) {
    const speed = game.speed * this.speedFactor;
    this.ghostTimer -= dt;
    /* Motion blur ringan berupa bayangan susulan */
    if (this.ghostTimer <= 0 && (this.unstoppable || this.phasing || speed > 540)) {
      this.ghostTimer = this.unstoppable ? 0.045 : 0.07;
      this.ghosts.push({ x: this.x, y: this.y, pose: this.pose(), life: 0.22 });
    }
    for (const g of this.ghosts) {
      g.life -= dt;
      g.x -= speed * dt * 0.55;
    }
    this.ghosts = this.ghosts.filter((g) => g.life > 0);

    this.trailTimer -= dt;
    if (this.trailTimer <= 0 && game.state === 'playing') {
      this.trailTimer = 0.035;
      const colors = this.trail.colors;
      if (colors.length) {
        CD.Effects.add({
          x: this.x - 16, y: this.y - CD.U.rand(10, 46), vx: -speed * 0.5, vy: CD.U.rand(-30, 30),
          life: 0.5, size: CD.U.rand(3, 7), color: CD.U.pick(colors), gravity: 0, drag: 1,
          type: this.trail.id === 'void' ? 'shard' : 'glow', rot: CD.U.rand(6), vr: CD.U.rand(-8, 8),
        });
      } else if (this.onGround) {
        CD.Effects.add({ x: this.x - 8, y: this.y - 3, vx: -speed * 0.3, vy: -CD.U.rand(10, 50), life: 0.28, size: 2.5, color: '#a9a2e8', gravity: 0, drag: 2, type: 'smoke', rot: 0, vr: 0 });
      }
    }
  }

  pose() {
    let state = 'run';
    if (this.hurtTimer > 0) state = 'hurt';
    else if (this.sliding) state = 'slide';
    else if (this.skillPose > 0) state = 'skill';
    else if (!this.onGround) state = 'jump';
    return { state, t: this.t, vy: this.vy };
  }

  /* ---------- Gambar ---------- */
  draw(ctx) {
    const id = this.data.id;
    const cy = this.y - (this.sliding ? 22 : 40);

    /* bayangan di lantai */
    const h = CD.U.clamp((CD.VIEW.GROUND - this.y) / 200, 0, 1);
    ctx.fillStyle = `rgba(5,2,20,${0.45 * (1 - h)})`;
    ctx.beginPath();
    ctx.ellipse(this.x, CD.VIEW.GROUND + 3, 26 * (1 - h * 0.5), 5, 0, 0, CD.U.TAU);
    ctx.fill();

    for (const g of this.ghosts) {
      ctx.globalAlpha = g.life * 1.3;
      CD.drawCharacter(ctx, id, g.x, g.y, g.pose);
    }
    ctx.globalAlpha = 1;

    if (this.dashing) this.drawDash(ctx, cy);
    if (this.effects.star > 0) this.drawStar(ctx, cy);
    if (this.effects.boost > 0) this.drawBoost(ctx, cy);

    const blink = this.invuln > 0 && !this.unstoppable && this.hurtTimer <= 0 && Math.floor(this.invuln * 14) % 2 === 0;
    ctx.save();
    if (this.phasing) ctx.globalAlpha = 0.38 + Math.sin(this.t * 22) * 0.12;
    else if (blink) ctx.globalAlpha = 0.35;
    CD.drawCharacter(ctx, id, this.x, this.y, this.pose());
    ctx.restore();

    if (this.phasing) this.drawPhase(ctx, cy);
    if (this.magnetRadius) this.drawMagnet(ctx, cy);
    if (this.skillShield) this.drawHexShield(ctx, cy);
    else if (this.effects.shield > 0) this.drawBubble(ctx, cy);
    if (this.effects.jump > 0) this.drawJumpBoots(ctx);
  }

  drawDash(ctx, cy) {
    const grad = ctx.createLinearGradient(this.x - 190, 0, this.x + 30, 0);
    grad.addColorStop(0, 'rgba(56,225,255,0)');
    grad.addColorStop(1, 'rgba(56,225,255,0.75)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(this.x + 50, cy);
    ctx.quadraticCurveTo(this.x, cy - 54, this.x - 190, cy - 6);
    ctx.quadraticCurveTo(this.x, cy + 50, this.x + 50, cy);
    ctx.fill();
    CD.glow(ctx, this.x + 30, cy, 60, '#38e1ff', 0.7);
  }

  drawStar(ctx, cy) {
    CD.glow(ctx, this.x, cy, 70, '#ffe45e', this.effects.star < 1.5 && Math.floor(this.t * 10) % 2 ? 0.2 : 0.65);
    ctx.fillStyle = '#fff6b0';
    for (let i = 0; i < 5; i++) {
      const a = this.t * 4 + (i * CD.U.TAU) / 5;
      const x = this.x + Math.cos(a) * 44;
      const y = cy + Math.sin(a) * 44;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const r = k % 2 ? 2 : 7;
        ctx.lineTo(x + Math.cos((k * Math.PI) / 4) * r, y + Math.sin((k * Math.PI) / 4) * r);
      }
      ctx.fill();
    }
  }

  drawBoost(ctx, cy) {
    for (let i = 0; i < 3; i++) {
      CD.glow(ctx, this.x - 28 - i * 18 + CD.U.rand(-4, 4), cy + 14 + CD.U.rand(-3, 3), 24 - i * 5, i ? '#ff5c2e' : '#ffd45e', 0.9);
    }
  }

  drawPhase(ctx, cy) {
    ctx.save();
    ctx.strokeStyle = '#b9a3ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const k = (this.t * 1.6 + i / 3) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.ellipse(this.x - k * 26, cy, 18 + k * 20, 38 + k * 16, 0, 0, CD.U.TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMagnet(ctx, cy) {
    const color = this.skillActive('magnet') ? '#4dffb0' : '#ff6bd6';
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 12]);
    for (let i = 0; i < 3; i++) {
      const k = 1 - ((this.t * 1.1 + i / 3) % 1);
      ctx.globalAlpha = (1 - k) * 0.7;
      ctx.lineDashOffset = this.t * 60;
      ctx.beginPath();
      ctx.arc(this.x, cy, 34 + k * (this.skillActive('magnet') ? 130 : 62), 0, CD.U.TAU);
      ctx.stroke();
    }
    ctx.restore();
    this.orbit.forEach((o, i) => {
      const a = this.t * 5 + (i * CD.U.TAU) / this.orbit.length;
      o.x = this.x + Math.cos(a) * 58;
      o.y = cy + Math.sin(a) * 40;
      CD.glow(ctx, o.x, o.y, 18, o.color, 1);
    });
  }

  drawHexShield(ctx, cy) {
    const R = 54 + Math.sin(this.t * 6) * 2;
    ctx.save();
    ctx.translate(this.x + 4, cy);
    CD.glow(ctx, 0, 0, R * 1.35, '#a57bff', 0.4);
    ctx.strokeStyle = '#e3d6ff';
    const hex = (x, y, r) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) ctx.lineTo(x + Math.cos((i * Math.PI) / 3) * r, y + Math.sin((i * Math.PI) / 3) * r);
      ctx.closePath();
      ctx.stroke();
    };
    ctx.lineWidth = 3;
    hex(0, 0, R);
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.45 + Math.sin(this.t * 9) * 0.2;
    for (let i = 0; i < 6; i++) hex(Math.cos((i * Math.PI) / 3 + 0.52) * 31, Math.sin((i * Math.PI) / 3 + 0.52) * 31, 17);
    ctx.restore();
  }

  drawBubble(ctx, cy) {
    ctx.save();
    const fading = this.effects.shield < 2 && Math.floor(this.t * 10) % 2;
    ctx.globalAlpha = fading ? 0.25 : 0.9;
    CD.glow(ctx, this.x, cy, 62, '#52c8ff', 0.4);
    ctx.strokeStyle = '#9fe4ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(this.x, cy, 48, 0, CD.U.TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(this.x, cy, 40, this.t * 3, this.t * 3 + 1.1);
    ctx.stroke();
    ctx.restore();
  }

  drawJumpBoots(ctx) {
    ctx.save();
    ctx.strokeStyle = '#4dffb0';
    ctx.lineWidth = 3;
    for (let i = 0; i < 2; i++) {
      const k = (this.t * 2.5 + i * 0.5) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.moveTo(this.x - 16, this.y + 2 + k * 14);
      ctx.lineTo(this.x, this.y - 6 + k * 14);
      ctx.lineTo(this.x + 16, this.y + 2 + k * 14);
      ctx.stroke();
    }
    ctx.restore();
  }
};
