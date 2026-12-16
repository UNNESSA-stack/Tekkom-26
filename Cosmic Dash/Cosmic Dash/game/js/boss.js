/* =========================================================================
 * COSMIC DASH — boss.js
 * Tiga boss dengan desain & pola serangan berbeda, energy core, dan
 * proyektil balasan pemain.
 *
 * Jalur serangan:  'low'  = di lantai, hindari dengan LOMPAT
 *                  'high' = setinggi kepala, hindari dengan SLIDE
 * ========================================================================= */
'use strict';

CD.BOSSES = [
  { id: 'titan', name: 'VOID TITAN', title: 'Penelan Orbit', hp: 110, color: '#b44dff', reward: 100 },
  { id: 'beast', name: 'NEBULA BEAST', title: 'Pemburu Kabut Bintang', hp: 135, color: '#ff4fa3', reward: 150 },
  { id: 'overlord', name: 'GALACTIC OVERLORD', title: 'Kaisar Tiga Fase', hp: 190, color: '#ffb02e', reward: 250 },
];

CD.BossFight = class BossFight {
  constructor(game, index, tier) {
    this.game = game;
    this.data = CD.BOSSES[index];
    this.tier = tier; // naik setiap satu putaran tiga boss selesai
    this.maxHp = Math.round(this.data.hp * (1 + tier * 0.45));
    this.hp = this.maxHp;
    this.phase = 1;
    this.state = 'intro';
    this.time = 0;
    this.t = 0;
    this.x = CD.VIEW.W + 240;
    this.y = 240;
    this.hurt = 0;
    this.attackPose = 0;
    this.hazards = [];
    this.cores = [];
    this.shots = [];
    this.queue = []; // aksi terjadwal: {at, run}
    this.cooldown = 1;
    this.coreTimer = 1.4;
    this.lastAttack = -1;
    CD.Audio.sfx('bossAppear');
    CD.Effects.shake(10);
  }

  get homeX() {
    return CD.VIEW.W - 175;
  }

  /* Serangan makin cepat seiring tier & fase */
  get pace() {
    return 1 + Math.min(this.tier, 4) * 0.09 + (this.phase - 1) * 0.08;
  }

  /* ---------- Primitif serangan ---------- */
  after(delay, run) {
    this.queue.push({ at: this.time + delay, run });
  }

  orb(lane, speed = 430, style = 'orb') {
    const G = CD.VIEW.GROUND;
    this.attackPose = 0.35;
    this.hazards.push({
      kind: style, lane, x: this.x - 90, vx: speed * this.pace,
      y: lane === 'low' ? G - 22 : G - 66, fromY: this.y + 20, startX: this.x - 90,
      r: style === 'spine' ? 14 : 19, t: 0,
    });
    CD.Audio.sfx('bossAttack');
  }

  wave() {
    this.attackPose = 0.5;
    this.hazards.push({ kind: 'wave', lane: 'low', x: this.x - 80, vx: 400 * this.pace, t: 0 });
    CD.Effects.shake(9);
    CD.Audio.sfx('bossAttack');
  }

  beam(lane, warn = 1) {
    this.hazards.push({ kind: 'beam', lane, warn: Math.max(0.8, warn / this.pace), active: 0.38, t: 0, fired: false });
    CD.Audio.sfx('warning');
  }

  lunge(lane) {
    this.attackPose = 0.7;
    const G = CD.VIEW.GROUND;
    this.hazards.push({ kind: 'lunge', lane, x: this.x - 60, y: lane === 'low' ? G - 24 : G - 68, fromY: this.y, startX: this.x - 60, vx: 640 * this.pace, r: 22, t: 0, warn: 0.55 });
    CD.Audio.sfx('warning');
  }

  /* ---------- Pola serangan tiap boss ----------
   * Setiap pola mengembalikan durasi (detik) sebelum pola berikutnya. */
  attacks() {
    const lane = () => CD.U.pick(['low', 'high']);
    const other = (l) => (l === 'low' ? 'high' : 'low');

    const TITAN = [
      () => { // dua bola energi raksasa
        const a = lane();
        this.orb(a, 390);
        this.after(0.95, () => this.orb(other(a), 390));
        return 2.7;
      },
      () => { // hantaman tanah
        this.wave();
        if (this.tier > 0 || this.hp < this.maxHp * 0.5) {
          this.after(0.95, () => this.wave());
          return 3;
        }
        return 2.3;
      },
      () => { // sinar penyapu
        const a = lane();
        this.beam(a, 1.1);
        return 2.1;
      },
    ];

    const BEAST = [
      () => { // rentetan duri
        const count = 4 + Math.min(this.tier, 2);
        let l = lane();
        for (let i = 0; i < count; i++) {
          if (i && i % 2 === 0) l = other(l);
          const now = l;
          this.after(i * 0.2 + Math.floor(i / 2) * 0.55, () => this.orb(now, 540, 'spine'));
        }
        return 1.9 + count * 0.38;
      },
      () => { // terkaman
        const a = lane();
        this.lunge(a);
        this.after(1.0, () => this.lunge(other(a)));
        return 2.9;
      },
      () => { // zig-zag cepat
        const a = lane();
        [a, other(a), a].forEach((l, i) => this.after(i * 0.78, () => this.orb(l, 520, 'spine')));
        return 3;
      },
    ];

    const OVERLORD = [
      () => { // salvo mahkota
        const a = lane();
        this.orb(a, 450);
        this.after(0.2, () => this.orb(a, 450));
        this.after(1.05, () => this.orb(other(a), 450));
        return 2.8;
      },
      () => { // dekret sinar
        const a = lane();
        this.beam(a, 1.05);
        this.after(1.45, () => this.beam(other(a), 1.05));
        return 3.5;
      },
      () => { // gelombang + drone
        this.wave();
        this.after(0.95, () => this.orb('high', 400, 'drone'));
        this.after(1.85, () => this.orb('low', 400, 'drone'));
        return 3.8;
      },
      () => { // penghakiman (fase 3)
        this.orb('low', 560, 'spine');
        this.after(0.8, () => this.orb('high', 560, 'spine'));
        this.after(1.7, () => this.beam('low', 1));
        this.after(3.2, () => this.lunge('high'));
        return 5;
      },
    ];

    if (this.data.id === 'titan') return TITAN;
    if (this.data.id === 'beast') return BEAST;
    return OVERLORD.slice(0, this.phase === 1 ? 2 : this.phase === 2 ? 3 : 4);
  }

  /* ---------- Damage ---------- */
  damage(amount, x, y) {
    if (this.state !== 'fight') return;
    const dealt = Math.min(this.hp, amount);
    this.hp -= dealt;
    this.hurt = 0.18;
    CD.Effects.burst(x, y, { count: 12, colors: [this.data.color, '#ffffff'], speed: 280, size: 6, life: 0.45 });
    CD.Effects.text(x + CD.U.rand(-20, 20), y - 20, '-' + Math.round(amount), '#fff3a8', 22);
    CD.Effects.shake(4);
    CD.Audio.sfx('hit');
    this.game.addScore(Math.round(dealt) * 5);

    if (this.hp <= 0) {
      this.state = 'defeat';
      this.time = 0;
      this.hazards.length = 0;
      this.cores.length = 0;
      this.queue.length = 0;
      CD.Audio.playMusic(null);
      CD.Audio.sfx('bossDefeat');
      return;
    }
    if (this.data.id === 'overlord') {
      const phase = this.hp > this.maxHp * 0.66 ? 1 : this.hp > this.maxHp * 0.33 ? 2 : 3;
      if (phase > this.phase) {
        this.phase = phase;
        this.queue.length = 0;
        this.cooldown = 1.6;
        CD.Effects.flash('#ffb02e', 0.45);
        CD.Effects.shake(16);
        CD.Effects.ring(this.x, this.y, '#ffb02e', 420, 0.7, 12);
        CD.Audio.sfx('bossAppear');
        this.game.notify('FASE ' + phase, 'warn');
      }
    }
  }

  /* Proyektil pemain yang melesat ke boss */
  addShot(x, y, color, dmg, delay = 0) {
    this.shots.push({ x, y, color, dmg, delay, vx: 200, vy: CD.U.rand(-260, -60) });
  }

  /* ---------- Update ---------- */
  update(dt) {
    this.time += dt;
    this.t += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    this.attackPose = Math.max(0, this.attackPose - dt);
    const float = this.data.id === 'beast' ? Math.sin(this.t * 3.4) * 26 : Math.sin(this.t * 1.7) * 14;
    this.y = 240 + float;

    if (this.state === 'intro') {
      const k = CD.U.clamp(this.time / 2.4, 0, 1);
      this.x = CD.VIEW.W + 240 - (CD.VIEW.W + 240 - this.homeX) * CD.U.ease(k);
      if (Math.random() < dt * 30) {
        CD.Effects.burst(this.x + CD.U.rand(-100, 100), this.y + CD.U.rand(-100, 100), { count: 2, colors: [this.data.color], speed: 90, size: 7 });
      }
      if (this.time >= 2.6) {
        this.state = 'fight';
        this.time = 0;
      }
      return;
    }

    if (this.state === 'defeat') {
      this.x = this.homeX + CD.U.rand(-6, 6);
      this.y += this.time * 14;
      if (this.time < 2.2 && Math.random() < dt * 11) {
        CD.Effects.explode(this.x + CD.U.rand(-90, 90), this.y + CD.U.rand(-90, 90), this.data.color, CD.U.rand(0.7, 1.3));
        CD.Effects.shake(9);
      }
      if (this.time >= 2.2 && !this.finalBlast) {
        this.finalBlast = true;
        CD.Effects.explode(this.x, this.y, this.data.color, 2.6);
        CD.Effects.explode(this.x, this.y, '#ffffff', 1.8);
        CD.Effects.flash('#ffffff', 0.85);
        CD.Effects.shake(22);
      }
      if (this.time >= 2.8) this.state = 'done';
      return;
    }

    this.x += (this.homeX - this.x) * Math.min(1, dt * 4);

    /* Jadwal serangan */
    this.queue = this.queue.filter((q) => {
      if (this.time < q.at) return true;
      q.run();
      return false;
    });
    this.cooldown -= dt;
    if (this.cooldown <= 0 && !this.queue.length) {
      const list = this.attacks();
      let i = CD.U.randInt(0, list.length - 1);
      if (i === this.lastAttack) i = (i + 1) % list.length;
      if (this.data.id === 'overlord' && this.phase === 3 && this.lastAttack !== 3 && Math.random() < 0.4) i = 3;
      this.lastAttack = i;
      this.cooldown = list[i]() + Math.max(0.15, 0.7 - this.tier * 0.12);
    }

    /* Energy core: ambil untuk menembak boss */
    this.coreTimer -= dt;
    if (this.coreTimer <= 0) {
      this.coreTimer = CD.U.rand(1.5, 2.1);
      const high = Math.random() < 0.5;
      this.cores.push({ x: this.x - 100, y: CD.VIEW.GROUND - (high ? 128 : 30), t: 0 });
    }

    this.updateCores(dt);
    this.updateHazards(dt);
    this.updateShots(dt);
  }

  updateCores(dt) {
    const player = this.game.player;
    const px = player.x;
    const py = player.y - (player.sliding ? 20 : 40);
    this.cores = this.cores.filter((c) => {
      c.t += dt;
      c.x -= 300 * dt;
      const d = Math.hypot(px - c.x, py - c.y);
      if (player.magnetRadius && d < player.magnetRadius) {
        const v = Math.min(d, 900 * dt);
        c.x += ((px - c.x) / (d || 1)) * v;
        c.y += ((py - c.y) / (d || 1)) * v;
      }
      const box = player.hitbox();
      if (CD.U.circleRect(c.x, c.y, 20, box)) {
        CD.Audio.sfx('powerup');
        CD.Effects.ring(c.x, c.y, '#7df9ff', 46);
        this.addShot(c.x, c.y, '#7df9ff', 12 * player.bossPower);
        this.game.addCombo();
        return false;
      }
      return c.x > -30;
    });
  }

  hazardHits(h, box) {
    const G = CD.VIEW.GROUND;
    if (h.kind === 'beam') {
      if (h.t < h.warn) return false;
      const top = h.lane === 'low' ? G - 34 : G - 112;
      const height = h.lane === 'low' ? 34 : 66;
      return CD.U.rectRect(box, { x: 0, y: top, w: CD.VIEW.W, h: height });
    }
    if (h.kind === 'wave') return CD.U.rectRect(box, { x: h.x - 14, y: G - 38, w: 28, h: 38 });
    if (h.kind === 'lunge' && h.t < h.warn) return false;
    return CD.U.circleRect(h.x, h.y, h.r * 0.8, box);
  }

  updateHazards(dt) {
    const game = this.game;
    const player = game.player;
    const box = player.hitbox();

    this.hazards = this.hazards.filter((h) => {
      h.t += dt;
      if (h.kind === 'beam') {
        if (h.t >= h.warn && !h.fired) {
          h.fired = true;
          CD.Audio.sfx('bossAttack');
          CD.Effects.shake(6);
        }
        if (this.hazardHits(h, box) && !h.done) this.resolveHit(h);
        return h.t < h.warn + h.active;
      }
      if (h.kind === 'lunge' && h.t < h.warn) {
        h.x = this.x - 70;
        h.startX = h.x;
        return true;
      }
      h.x -= h.vx * dt;
      if (h.fromY !== undefined) {
        /* Turun dari tubuh boss menuju jalur target */
        const k = CD.U.clamp((h.startX - h.x) / (h.startX - (player.baseX + 260)), 0, 1);
        const laneY = h.lane === 'low' ? CD.VIEW.GROUND - (h.kind === 'lunge' ? 24 : 22) : CD.VIEW.GROUND - (h.kind === 'lunge' ? 68 : 66);
        h.y = CD.U.lerp(h.fromY, laneY, CD.U.ease(k));
      }

      /* ZEN: tangkap proyektil ke orbit */
      if (player.skillActive('magnet') && h.kind !== 'wave' && h.kind !== 'lunge' && player.orbit.length < 6 &&
          Math.hypot(h.x - player.x, h.y - (player.y - 40)) < 105) {
        player.orbit.push({ x: h.x, y: h.y, color: '#4dffb0' });
        CD.Effects.ring(h.x, h.y, '#4dffb0', 34);
        return false;
      }
      if (!h.done && this.hazardHits(h, box)) {
        this.resolveHit(h);
        if (h.consumed) return false;
      }
      return h.x > -60;
    });
  }

  resolveHit(h) {
    const game = this.game;
    const player = game.player;
    const isBeam = h.kind === 'beam';
    const hx = isBeam ? player.x : h.x;
    const hy = isBeam ? player.y - 40 : h.y || CD.VIEW.GROUND - 20;

    if (player.phasing) { // LUNA menembus & memantulkan gema
      h.done = true;
      game.reflect(hx, hy, '#c4adff', 5);
      CD.Effects.text(player.x, player.y - 96, 'PHASED', '#d9c8ff', 18);
      return;
    }
    if (player.unstoppable) {
      h.done = true;
      h.consumed = !isBeam;
      if (!isBeam) CD.Effects.explode(hx, hy, player.data.color, 0.6);
      return;
    }
    const reflecting = player.skillShield;
    const result = game.hitPlayer();
    if (result === 'ignored') return;
    h.done = true;
    h.consumed = !isBeam;
    if (result === 'blocked' && reflecting) { // ASTRA memantulkan serangan
      game.reflect(hx, hy, '#c9b6ff', 18);
      CD.Effects.text(player.x, player.y - 100, 'REFLECT!', '#ffd45e', 24);
    }
  }

  updateShots(dt) {
    this.shots = this.shots.filter((s) => {
      if (this.state !== 'fight') return false;
      if (s.delay > 0) {
        s.delay -= dt;
        return true;
      }
      const dx = this.x - s.x;
      const dy = this.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      const steer = Math.min(1, dt * 6);
      s.vx += ((dx / d) * 1100 - s.vx) * steer;
      s.vy += ((dy / d) * 1100 - s.vy) * steer;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      CD.Effects.add({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.2, size: 6, color: s.color, gravity: 0, drag: 0, type: 'glow', rot: 0, vr: 0 });
      if (d < 70) {
        this.damage(s.dmg, s.x, s.y);
        return false;
      }
      return true;
    });
  }

  /* ---------- Gambar ---------- */
  draw(ctx) {
    const intro = this.state === 'intro' ? CD.U.clamp(this.time / 2.4, 0, 1) : 1;
    const fade = this.state === 'defeat' ? CD.U.clamp(1 - (this.time - 1.6) / 0.7, 0, 1) : 1;

    if (this.state === 'intro') this.drawPortal(ctx, intro);
    if (fade > 0) {
      ctx.save();
      ctx.globalAlpha = fade;
      CD.glow(ctx, this.x, this.y, 210, this.data.color, 0.32 + this.attackPose * 0.5);
      ctx.translate(this.x, this.y);
      const scale = 0.55 + 0.45 * CD.U.ease(intro);
      ctx.scale(scale, scale);
      CD.drawBoss(ctx, this.data.id, this.t, { attack: this.attackPose, phase: this.phase });
      if (this.hurt > 0) CD.glow(ctx, 0, 0, 150, '#ffffff', this.hurt * 3.5);
      ctx.restore();
    }
  }

  drawPortal(ctx, k) {
    ctx.save();
    ctx.translate(this.homeX, 240);
    ctx.strokeStyle = this.data.color;
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = (1 - k) * (1 - i * 0.15);
      ctx.lineWidth = 6 - i;
      ctx.beginPath();
      ctx.ellipse(0, 0, (60 + i * 30) * (0.4 + k), (150 + i * 24) * (0.4 + k), this.t * (i % 2 ? 1 : -1), 0, 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* Serangan digambar di depan pemain agar jelas terbaca */
  drawAttacks(ctx) {
    const G = CD.VIEW.GROUND;
    const W = CD.VIEW.W;
    const color = this.data.color;

    for (const h of this.hazards) {
      if (h.kind === 'beam') {
        const top = h.lane === 'low' ? G - 34 : G - 112;
        const height = h.lane === 'low' ? 34 : 66;
        if (h.t < h.warn) {
          const k = h.t / h.warn;
          ctx.save();
          ctx.globalAlpha = 0.14 + k * 0.2 + (Math.floor(h.t * (8 + k * 10)) % 2) * 0.1;
          ctx.fillStyle = '#ff2457';
          ctx.fillRect(0, top, W, height);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#ffd45e';
          ctx.setLineDash([14, 10]);
          ctx.lineWidth = 2;
          ctx.strokeRect(-4, top, W + 8, height);
          ctx.font = '700 18px Tektur, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fff3a8';
          ctx.fillText(h.lane === 'low' ? '▲  LOMPAT  ▲' : '▼  SLIDE  ▼', 360, top + height / 2 + 6);
          ctx.restore();
        } else {
          const cy = top + height / 2;
          const wob = Math.sin(h.t * 60) * 3;
          for (const [f, c, a] of [[1.25, color, 0.4], [0.85, color, 0.95], [0.3, '#ffffff', 1]]) {
            ctx.globalAlpha = a;
            ctx.fillStyle = c;
            ctx.fillRect(0, cy - (height * f) / 2 + wob * (1 - f), this.x - 60, height * f);
          }
          ctx.globalAlpha = 1;
          CD.glow(ctx, this.x - 60, cy, 70, color, 1);
        }
      } else if (h.kind === 'wave') {
        CD.glow(ctx, h.x, G - 12, 40, color, 0.9);
        ctx.fillStyle = color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(h.x - 28, G);
        ctx.quadraticCurveTo(h.x - 14, G - 20, h.x - 10, G - 44 - Math.sin(h.t * 30) * 4);
        ctx.quadraticCurveTo(h.x + 2, G - 16, h.x + 34, G);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        this.drawProjectile(ctx, h);
      }
    }

    for (const c of this.cores) {
      const pulse = 1 + Math.sin(c.t * 9) * 0.08;
      CD.glow(ctx, c.x, c.y, 36, '#52f3ff', 0.85);
      CD.Assets.draw(ctx, 'core', c.x, c.y, 36 * pulse, c.t * 2);
    }
    for (const s of this.shots) {
      if (s.delay <= 0) CD.glow(ctx, s.x, s.y, 22, '#ffffff', 1);
    }
  }

  drawProjectile(ctx, h) {
    const color = this.data.color;
    const charging = h.kind === 'lunge' && h.t < h.warn;
    ctx.save();
    ctx.translate(h.x, h.y);
    if (charging) {
      CD.glow(ctx, 0, 0, 20 + h.t * 60, color, 0.9);
      ctx.fillStyle = '#fff3a8';
      ctx.font = '700 26px Tektur, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(h.lane === 'low' ? '▲' : '▼', -40, 8);
    } else if (h.kind === 'spine') {
      CD.glow(ctx, 6, 0, 28, color, 0.85);
      ctx.fillStyle = '#fff0fa';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(2, -10);
      ctx.lineTo(30, 0);
      ctx.lineTo(2, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (h.kind === 'lunge') {
      for (let i = 3; i >= 1; i--) CD.glow(ctx, i * 24, 0, 30 - i * 4, color, 0.7 - i * 0.14);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); // rahang hantu
      ctx.moveTo(-30, -4);
      ctx.quadraticCurveTo(-8, -30, 22, -18);
      ctx.lineTo(10, -4);
      ctx.lineTo(28, 2);
      ctx.lineTo(10, 8);
      ctx.lineTo(20, 20);
      ctx.quadraticCurveTo(-14, 28, -30, 6);
      ctx.lineTo(-14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff3a8';
      ctx.fillRect(-8, -13, 8, 5);
    } else if (h.kind === 'drone') {
      CD.glow(ctx, 0, 0, 34, '#ff3b6b', 0.7);
      ctx.rotate(Math.sin(h.t * 10) * 0.2);
      ctx.fillStyle = '#2a1b5e';
      ctx.strokeStyle = '#ffb02e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-21, 0);
      ctx.lineTo(0, -16);
      ctx.lineTo(21, 0);
      ctx.lineTo(0, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff3b6b';
      ctx.beginPath();
      ctx.arc(-4, 0, 6, 0, CD.U.TAU);
      ctx.fill();
    } else {
      CD.glow(ctx, 0, 0, 38, color, 1);
      ctx.fillStyle = '#170632';
      ctx.beginPath();
      ctx.arc(0, 0, h.r * 0.75, 0, CD.U.TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const a = h.t * 12 + (i * CD.U.TAU) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, h.r, a, a + 1.1);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
};

/* ---------- Desain boss (pusat tubuh di 0,0, lebar ±280 px) ---------- */
(function () {
  const INK = '#0b0826';
  const TAU = Math.PI * 2;

  function part(ctx, fill, build, line = 4) {
    ctx.beginPath();
    build(ctx);
    ctx.fillStyle = fill;
    ctx.fill();
    if (line) {
      ctx.lineWidth = line;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }
  const poly = (ctx, fill, pts, line) =>
    part(ctx, fill, (c) => {
      pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.closePath();
    }, line);
  const oval = (ctx, fill, x, y, rx, ry, rot = 0, line = 4) =>
    part(ctx, fill, (c) => c.ellipse(x, y, rx, ry, rot, 0, TAU), line);

  const DESIGNS = {
    /* Raksasa batu dengan lubang void di dada & dua tinju melayang */
    titan(ctx, t, s) {
      const fist = Math.sin(t * 2) * 12;
      const punch = s.attack * 90;
      poly(ctx, '#2b1757', [[40, -90], [105, -130], [100, -60], [125, -20], [80, 10]]);
      poly(ctx, '#3a1f73', [[-80, -62], [-45, -112], [30, -104], [95, -66], [78, 30], [42, 112], [-20, 128], [-56, 78], [-98, 10]]);
      poly(ctx, '#4f2c99', [[-80, -62], [-45, -112], [-10, -70], [-50, -20], [-98, 10]], 0);
      poly(ctx, '#24124a', [[78, 30], [42, 112], [-20, 128], [10, 60]], 0);
      /* celah lava void */
      ctx.strokeStyle = '#d27bff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      [[-70, -40], [-38, -20], [-44, 12]].forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      ctx.moveTo(40, 40);
      ctx.lineTo(24, 74);
      ctx.lineTo(36, 96);
      ctx.moveTo(50, -50);
      ctx.lineTo(76, -30);
      ctx.stroke();
      /* inti void */
      CD.glow(ctx, -6, 14, 80 + s.attack * 60, '#c44dff', 0.8);
      oval(ctx, '#08021a', -6, 14, 32, 32);
      ctx.strokeStyle = '#f0c4ff';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(-6, 14, 9 + i * 8, t * (3 - i) + i, t * (3 - i) + i + 3.2);
        ctx.stroke();
      }
      /* kepala kecil tenggelam di bahu */
      poly(ctx, '#5a35ad', [[-70, -92], [-48, -132], [-4, -128], [8, -92], [-22, -68], [-56, -72]]);
      poly(ctx, '#2b1757', [[-48, -132], [-66, -168], [-28, -130]]);
      poly(ctx, '#2b1757', [[-14, -128], [6, -158], [4, -112]]);
      CD.glow(ctx, -42, -100, 24, '#ff4fd8', 0.9);
      poly(ctx, '#ffd9fb', [[-60, -105], [-38, -98], [-56, -94]], 0);
      poly(ctx, '#ffd9fb', [[-28, -97], [-8, -106], [-12, -94]], 0);
      poly(ctx, '#12062e', [[-54, -86], [-44, -80], [-34, -86], [-24, -80], [-12, -86], [-20, -74], [-48, -74]], 2);
      /* tinju */
      const hand = (x, y, k) => {
        CD.glow(ctx, x + 20, y - 26, 34, '#c44dff', 0.7);
        poly(ctx, '#4f2c99', [[x - 34 * k, y - 18 * k], [x - 8 * k, y - 36 * k], [x + 30 * k, y - 24 * k], [x + 36 * k, y + 14 * k], [x + 8 * k, y + 34 * k], [x - 30 * k, y + 20 * k]]);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          ctx.moveTo(x - 32 * k, y - 8 * k + i * 11 * k);
          ctx.lineTo(x - 8 * k, y - 6 * k + i * 11 * k);
        }
        ctx.stroke();
      };
      hand(110, 52 - fist, 0.9);
      hand(-112 - punch * 0.4, 66 + fist, 1.15);
    },

    /* Predator serpentin bersurai nebula dengan enam mata */
    beast(ctx, t, s) {
      for (let i = 0; i < 8; i++) {
        const a = -1.9 + i * 0.5;
        const len = 120 + Math.sin(t * 5 + i) * 22;
        const sway = Math.sin(t * 4 + i * 1.3) * 28;
        part(ctx, i % 2 ? '#7c3bff' : '#ff4fa3', (c) => {
          c.moveTo(10, -20);
          c.quadraticCurveTo(Math.cos(a) * len * 0.8, Math.sin(a) * len * 0.8 - sway, Math.cos(a) * len + 25, Math.sin(a) * len + sway);
          c.quadraticCurveTo(Math.cos(a + 0.4) * len * 0.5, Math.sin(a + 0.4) * len * 0.5, 20, 30);
          c.closePath();
        }, 3);
      }
      /* ekor ruas */
      for (let i = 6; i >= 0; i--) {
        const x = 40 + i * 20;
        const y = 50 + Math.sin(t * 5 - i * 0.7) * (6 + i * 3);
        oval(ctx, i % 2 ? '#4a1b7a' : '#6a27a0', x, y, 30 - i * 3, 24 - i * 2.4);
      }
      oval(ctx, '#5b2391', 12, 20, 66, 58, -0.2);
      /* kepala */
      const jaw = 10 + s.attack * 48 + Math.sin(t * 7) * 4;
      part(ctx, '#2a0c4d', (c) => {
        c.moveTo(-20, 14);
        c.quadraticCurveTo(-80, 30 + jaw, -124, 24 + jaw);
        c.quadraticCurveTo(-70, 72 + jaw * 0.6, 4, 46);
        c.closePath();
      });
      CD.glow(ctx, -60, 28, 40 + s.attack * 70, '#ff4fa3', 0.8);
      for (let i = 0; i < 5; i++) {
        const x = -116 + i * 19;
        poly(ctx, '#fff0fa', [[x, 25 + jaw - i * 2.4], [x + 7, 6 + jaw * 0.7], [x + 13, 27 + jaw - i * 3]], 2);
      }
      part(ctx, '#8a32c4', (c) => {
        c.moveTo(-138, -4);
        c.quadraticCurveTo(-110, -52, -40, -66);
        c.quadraticCurveTo(24, -66, 34, -8);
        c.quadraticCurveTo(10, 30, -30, 16);
        c.quadraticCurveTo(-80, 20, -138, -4);
      });
      for (let i = 0; i < 5; i++) {
        const x = -124 + i * 20;
        poly(ctx, '#fff0fa', [[x, 3 + i * 1.8], [x + 6, 22 + i * 1.5], [x + 12, 7 + i * 1.8]], 2);
      }
      poly(ctx, '#ffd1ec', [[-44, -62], [-8, -122], [-10, -62]]);
      poly(ctx, '#ffd1ec', [[-8, -60], [44, -104], [20, -44]]);
      for (const [x, y, r] of [[-88, -26, 10], [-62, -38, 13], [-34, -42, 9], [-72, -10, 6], [-48, -16, 7], [-14, -26, 6]]) {
        CD.glow(ctx, x, y, r * 2.2, '#52f3ff', 0.6);
        oval(ctx, '#d8ffff', x, y, r, r * 0.8, 0.3, 2.5);
        oval(ctx, '#2a0c4d', x - 2, y, r * 0.22, r * 0.62, 0.3, 0);
      }
    },

    /* Kaisar di singgasana terbang, bermahkota pecahan yang mengorbit */
    overlord(ctx, t, s) {
      const rage = s.phase;
      const aura = ['#ffb02e', '#ff7a2e', '#ff2e5c'][rage - 1];
      const flap = Math.sin(t * 2.5) * 10;
      /* jubah */
      part(ctx, '#3d0f52', (c) => {
        c.moveTo(-30, -52);
        c.bezierCurveTo(80, -90, 140, 10 + flap, 140, 112 - flap);
        c.lineTo(104, 80);
        c.lineTo(86, 126 + flap);
        c.lineTo(52, 84);
        c.lineTo(22, 120 - flap);
        c.lineTo(-40, 60);
        c.closePath();
      });
      /* singgasana-kapal */
      CD.glow(ctx, 0, 116, 90, aura, 0.7 + s.attack);
      part(ctx, '#2b2368', (c) => {
        c.moveTo(-118, 48);
        c.quadraticCurveTo(0, 22, 118, 48);
        c.quadraticCurveTo(70, 108, 0, 114);
        c.quadraticCurveTo(-70, 108, -118, 48);
      });
      poly(ctx, '#ffb02e', [[-118, 48], [-150, 28], [-94, 58]]);
      poly(ctx, '#ffb02e', [[118, 48], [150, 28], [94, 58]]);
      for (let i = -3; i <= 3; i++) {
        oval(ctx, Math.floor(t * 6 + i) % 3 === 0 ? '#fff3a8' : aura, i * 28, 66 + (9 - i * i) * 1.6, 6, 6, 0, 2);
      }
      /* torso */
      poly(ctx, '#5a2d8f', [[-52, -40], [-8, -58], [46, -40], [30, 48], [-34, 48]]);
      poly(ctx, '#ffb02e', [[-34, -38], [-4, -2], [26, -40], [14, 28], [-4, 40], [-22, 28]]);
      CD.glow(ctx, -4, 6, 34 + rage * 8, aura, 0.9);
      poly(ctx, '#fff3a8', [[-4, -8], [8, 8], [-4, 24], [-16, 8]], 2);
      oval(ctx, '#7a42b8', -54, -34, 22, 17, -0.5);
      oval(ctx, '#7a42b8', 48, -34, 22, 17, 0.5);
      /* kepala panjang dengan empat mata */
      part(ctx, '#7fe0c8', (c) => {
        c.moveTo(-34, -92);
        c.bezierCurveTo(-40, -150, 34, -154, 30, -94);
        c.quadraticCurveTo(22, -60, -4, -48);
        c.quadraticCurveTo(-28, -62, -34, -92);
      });
      for (const [x, y, w] of [[-18, -94, 10], [14, -94, 10], [-12, -112, 6], [8, -112, 6]]) {
        oval(ctx, rage === 3 ? '#ff2e5c' : '#1b0b3d', x, y, w, w * 0.45, x < 0 ? 0.35 : -0.35, 2);
        oval(ctx, '#fff3a8', x - 2, y, 2, 2, 0, 0);
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, -72);
      ctx.quadraticCurveTo(-4, -68 - s.attack * 14, 10, -73);
      ctx.stroke();
      /* mahkota pecahan */
      for (let i = 0; i < 7; i++) {
        const a = t * 0.8 * rage + (i * TAU) / 7;
        const x = Math.cos(a) * 58 - 2;
        const y = -142 + Math.sin(a) * 14;
        poly(ctx, i % 2 ? '#ffb02e' : '#fff3a8', [[x, y - 18], [x + 8, y], [x, y + 8], [x - 8, y]], 2.5);
      }
      /* lengan & tongkat */
      const lift = s.attack * 60;
      ctx.lineCap = 'round';
      for (const [w, c] of [[18, INK], [11, '#7fe0c8']]) {
        ctx.lineWidth = w;
        ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.moveTo(-54, -30);
        ctx.lineTo(-88, 4);
        ctx.lineTo(-104, -14 - lift * 0.5);
        ctx.stroke();
      }
      poly(ctx, '#ffb02e', [[-112, 46], [-106, -86 - lift], [-98, -86 - lift], [-100, 46]], 3);
      CD.glow(ctx, -102, -104 - lift, 44, aura, 1);
      poly(ctx, '#fff3a8', [[-102, -128 - lift], [-88, -102 - lift], [-102, -82 - lift], [-116, -102 - lift]], 3);
    },
  };

  CD.drawBoss = function (ctx, id, t, state = { attack: 0, phase: 1 }) {
    const sheet = CD.Assets.get('boss_' + id);
    if (sheet) {
      const col = Math.floor(t * 8) % 8;
      ctx.drawImage(sheet, col * 360, 0, 360, 360, -180, -180, 360, 360);
      return;
    }
    DESIGNS[id](ctx, t, state);
  };
})();
