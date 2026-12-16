/* =========================================================================
 * COSMIC DASH — game.js
 * Inti permainan: state machine, game loop (delta time), progres kesulitan,
 * collision, skor & combo, serta transisi runner <-> boss battle.
 *
 * state: 'menu' -> 'playing' <-> 'paused' -> 'dying' -> 'over'
 * ========================================================================= */
'use strict';

CD.CONFIG = {
  PIXELS_PER_METER: 20,
  BOSS_EVERY: 1000, // meter
  BASE_SPEED: 360, // px/detik
  MAX_SPEED: 760,
  STEP: 1 / 120, // langkah fisika maksimum
};

CD.Game = class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ui = null; // diisi oleh main.js
    this.state = 'menu';
    this.world = new CD.World(this);
    this.player = null;
    this.boss = null;
    this.menuTime = 0;
    this.lastFrame = 0;
    this.saveTimer = 0;
    this.scale = 1;
    this.resetStats();
  }

  resetStats() {
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.bossesDefeated = 0;
    this.nextBossAt = CD.CONFIG.BOSS_EVERY;
    this.bossPending = 0;
    this.nextMilestone = 1000;
    this.plasma = [];
    this.dyingTime = 0;
    this.victoryTimer = 0;
    this.newRecord = false;
    this.stats = { skillsUsed: 0 };
  }

  /* ---------- Kesulitan dinamis ---------- */
  get speed() {
    const C = CD.CONFIG;
    const ramp = 340 * (1 - Math.exp(-this.distance / 2600));
    return Math.min(C.MAX_SPEED, C.BASE_SPEED + ramp + Math.min(this.bossesDefeated, 6) * 14);
  }

  get level() {
    return Math.min(20, 1 + Math.floor(this.distance / 400) + this.bossesDefeated);
  }

  get multiplier() {
    return 1 + Math.min(4, Math.floor(this.combo / 10));
  }

  /* ---------- Alur permainan ---------- */
  startRun() {
    const save = CD.Save.data;
    this.resetStats();
    this.boss = null;
    CD.Effects.reset();
    CD.Background.reset();
    this.world.reset();
    this.player = new CD.Player(CD.Debug.char || save.selected, save.upgrades, save.trail);
    this.startHighScore = save.highScore;

    if (CD.Debug.start) {
      this.distance = CD.Debug.start;
      const passed = Math.floor(this.distance / CD.CONFIG.BOSS_EVERY);
      this.bossesDefeated = passed;
      this.nextBossAt = (passed + 1) * CD.CONFIG.BOSS_EVERY;
    }
    if (save.items.headstart > 0 && !CD.Debug.active) {
      save.items.headstart--;
      this.player.addPowerup('shield');
      CD.Save.persist();
    }
    this.state = 'playing';
    CD.Audio.duck(false);
    CD.Audio.playMusic('game');
    this.ui.onRunStart();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.player.releaseJump();
    this.player.releaseSlide();
    CD.Audio.duck(true);
    CD.Save.persist();
    this.ui.show('pause');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.lastFrame = 0;
    CD.Audio.duck(false);
    this.ui.show(null);
  }

  quitToMenu() {
    if (this.player) this.commitRecords();
    this.state = 'menu';
    this.boss = null;
    this.player = null;
    this.world.reset();
    CD.Effects.reset();
    CD.Background.reset();
    CD.Audio.duck(false);
    CD.Audio.playMusic('menu');
    this.ui.onMenu();
  }

  gameOver() {
    this.state = 'over';
    this.commitRecords();
    CD.Audio.playMusic('gameover');
    this.ui.showResults({
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      coins: this.runCoins,
      bosses: this.bossKills(),
      combo: this.bestCombo,
      highScore: CD.Save.data.highScore,
      newRecord: this.newRecord,
      testMode: CD.Debug.active,
    });
  }

  /* Boss yang benar-benar dikalahkan pada run ini */
  bossKills() {
    return this.bossesDefeated - (CD.Debug.start ? Math.floor(CD.Debug.start / CD.CONFIG.BOSS_EVERY) : 0);
  }

  commitRecords() {
    if (CD.Debug.active) return;
    const save = CD.Save.data;
    const score = Math.floor(this.score);
    if (score > save.highScore) {
      save.highScore = score;
      if (score > this.startHighScore) this.newRecord = true;
    }
    save.bestDistance = Math.max(save.bestDistance, Math.floor(this.distance));
    CD.Save.persist();
  }

  /* ---------- Input dari main.js / UI ---------- */
  input(action, pressed) {
    if (this.state !== 'playing' || !this.player) return;
    const p = this.player;
    if (action === 'jump') pressed ? p.pressJump() : p.releaseJump();
    else if (action === 'slide') pressed ? p.pressSlide() : p.releaseSlide();
    else if (action === 'skill' && pressed) p.useSkill(this);
  }

  /* ---------- Event gameplay ---------- */
  notify(text, kind, sub) {
    this.ui.banner(text, kind, sub);
  }

  addScore(points) {
    this.score += points * this.multiplier;
  }

  addCombo() {
    this.combo++;
    this.comboTimer = 4.5;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if (this.combo % 10 === 0) {
      const p = this.player;
      CD.Audio.sfx('combo');
      CD.Effects.text(p.x + 90, p.y - 120, `COMBO ${this.combo}!  ×${this.multiplier}`, '#ff8fe0', 28, 1.3);
      CD.Effects.ring(p.x, p.y - 40, '#ff4fc3', 150, 0.55, 8);
      CD.Effects.burst(p.x, p.y - 40, { count: 26, colors: ['#ff4fc3', '#37e8ff', '#ffe45e'], speed: 380, size: 6 });
      this.ui.pulseCombo();
    }
  }

  collectCoin(coin) {
    const save = CD.Save.data;
    const lucky = Math.random() < 0.12 * (save.upgrades.fortune || 0);
    const value = lucky ? 2 : 1;
    this.addCoins(value);
    this.addScore(10);
    this.addCombo();
    CD.Audio.sfx('coin');
    CD.Effects.burst(coin.x, coin.y, { count: 6, colors: ['#ffd45e', '#fff7cf'], speed: 170, size: 4, life: 0.35 });
    CD.Effects.ring(coin.x, coin.y, '#ffd45e', 22, 0.25, 3);
    CD.Effects.text(coin.x, coin.y - 12, '+' + value, '#ffe27a', lucky ? 20 : 14, 0.55);
  }

  addCoins(value) {
    this.runCoins += value;
    if (!CD.Debug.active) CD.Save.data.coins += value;
    this.ui.bumpCoins();
  }

  collectPowerup(item) {
    const info = CD.POWERUPS[item.type];
    this.player.addPowerup(item.type);
    CD.Audio.sfx('powerup');
    CD.Effects.flash(info.color, 0.2);
    CD.Effects.ring(item.x, item.y, info.color, 120, 0.5, 8);
    CD.Effects.burst(item.x, item.y, { count: 22, colors: [info.color, '#ffffff'], speed: 330, size: 6 });
    CD.Effects.text(item.x + 20, item.y - 30, info.name, info.color, 22, 1.1);
    this.addScore(50);
    if (item.type === 'boost') this.world.clearAhead(CD.VIEW.W + 20, info.color);
  }

  hitPlayer() {
    if (CD.Debug.god) return 'ignored';
    const result = this.player.takeHit(this);
    if (result === 'damaged') {
      this.combo = 0;
      this.ui.hurt();
    }
    return result;
  }

  reflect(x, y, color, damage, delay) {
    if (this.boss) this.boss.addShot(x, y, color, damage * this.player.bossPower, delay);
  }

  /* Skill REX */
  firePlasma(x, y) {
    this.plasma.push({ x, y, t: 0, hitBoss: false });
  }

  updatePlasma(dt) {
    this.plasma = this.plasma.filter((b) => {
      b.t += dt;
      b.x += 1050 * dt;
      CD.Effects.burst(b.x - 20, b.y, { count: 1, colors: ['#52f3ff', '#ff5c7a'], speed: 140, size: 9, life: 0.28 });
      for (const o of this.world.obstacles) {
        /* Gelombang plasma setinggi layar: semua rintangan di jalurnya hancur */
        if (!o.dead && o.x < b.x + 20 && o.x > this.player.x - 20 && o.x < CD.VIEW.W) {
          this.world.destroy(o, '#52f3ff');
          this.addScore(25);
        }
      }
      const boss = this.boss;
      if (boss) {
        boss.hazards = boss.hazards.filter((h) => {
          const blocked = h.kind !== 'beam' && Math.abs(h.x - b.x) < 44;
          if (blocked) CD.Effects.explode(h.x, h.y || CD.VIEW.GROUND - 20, '#52f3ff', 0.6);
          return !blocked;
        });
        if (!b.hitBoss && b.x > boss.x - 80) {
          b.hitBoss = true;
          boss.damage(20 * this.player.bossPower, boss.x - 60, b.y);
          return false;
        }
      }
      return b.x < CD.VIEW.W + 60;
    });
  }

  /* ---------- Boss ---------- */
  startBoss() {
    const index = this.bossesDefeated % CD.BOSSES.length;
    const tier = Math.floor(this.bossesDefeated / CD.BOSSES.length);
    this.boss = new CD.BossFight(this, index, tier);
    this.world.obstacles.length = 0;
    CD.Background.setArena(true);
    CD.Audio.playMusic('boss');
    this.ui.showBoss(this.boss);
  }

  finishBoss() {
    const boss = this.boss;
    const coins = boss.data.reward + boss.tier * 60;
    const points = 1000 * (this.bossesDefeated + 1);
    const p = this.player;
    this.boss = null;
    this.plasma.length = 0;
    p.orbit.length = 0;
    this.bossesDefeated++;
    this.nextBossAt = Math.max(this.nextBossAt + CD.CONFIG.BOSS_EVERY, Math.floor(this.distance) + CD.CONFIG.BOSS_EVERY / 2);
    this.addCoins(coins);
    this.score += points;
    const healed = p.hp < p.maxHp;
    if (healed) p.hp++;
    p.addPowerup(healed ? 'magnet' : 'shield');
    p.invuln = 2;
    p.skillCooldown = 0;
    if (!CD.Debug.active) CD.Save.data.bossesTotal++;
    this.commitRecords();

    this.world.reset();
    this.world.nextPattern = this.speed * 3;
    CD.Background.nextBiome();
    CD.Background.setArena(false);
    CD.Audio.playMusic('victory');
    this.victoryTimer = 7.5;
    this.ui.hideBoss();
    this.ui.victory(boss.data.name, coins, points, healed ? '+1 Nyawa & Coin Magnet' : 'Energy Shield & Skill siap');
    for (let i = 0; i < 40; i++) {
      CD.Effects.add({
        x: CD.U.rand(CD.VIEW.W), y: CD.U.rand(-80, 60), vx: CD.U.rand(-60, 60), vy: CD.U.rand(40, 160),
        life: 2.2, size: CD.U.rand(5, 9), color: CD.U.pick(['#ff4fc3', '#37e8ff', '#ffe45e', '#4dffb0']),
        gravity: 120, drag: 0.5, type: 'shard', rot: CD.U.rand(6), vr: CD.U.rand(-8, 8),
      });
    }
  }

  /* ---------- Update ---------- */
  update(dt) {
    if (this.state === 'paused') return;

    if (this.state === 'menu') {
      this.menuTime += dt;
      CD.Background.update(dt, 70);
      CD.Effects.update(dt);
      return;
    }
    if (this.state === 'over') {
      CD.Background.update(dt, 30);
      CD.Effects.update(dt);
      return;
    }
    if (this.state === 'dying') {
      this.dyingTime += dt;
      const slow = dt * 0.3;
      CD.Effects.update(dt * 0.6);
      CD.Background.update(slow, 120);
      if (this.dyingTime > 1.3) this.gameOver();
      return;
    }

    const p = this.player;
    const speed = this.speed * p.speedFactor;
    const dx = speed * dt;

    if (this.victoryTimer > 0) {
      this.victoryTimer -= dt;
      if (this.victoryTimer <= 0 && !this.boss) CD.Audio.playMusic('game');
    }

    p.update(dt, this);
    CD.Background.update(dt, this.boss ? this.speed * 0.8 : speed);

    if (this.boss) {
      this.world.update(dt, dx, false);
      this.boss.update(dt);
      if (this.boss.state === 'done') this.finishBoss();
    } else {
      const meters = dx / CD.CONFIG.PIXELS_PER_METER;
      this.distance += meters;
      this.addScore(meters * (p.effects.boost > 0 ? 2 : 1));
      this.world.update(dt, dx, !this.bossPending);

      /* Menjelang boss: hentikan spawn, tunggu lintasan bersih */
      if (!this.bossPending && this.distance >= this.nextBossAt) {
        this.bossPending = 0.001;
        this.notify('PERINGATAN', 'warn', 'Sinyal raksasa terdeteksi');
        CD.Audio.sfx('warning');
      }
      if (this.bossPending) {
        this.bossPending += dt;
        const clear = !this.world.obstacles.some((o) => o.x > p.x - 40);
        if (this.bossPending > 1.2 && (clear || this.bossPending > 6)) {
          this.bossPending = 0;
          this.startBoss();
        }
      }
    }

    this.updatePlasma(dt);
    this.checkCollisions();
    CD.Effects.update(dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.score >= this.nextMilestone) {
      this.notify(`${this.nextMilestone.toLocaleString('id-ID')} POIN`, 'milestone');
      CD.Audio.sfx('combo');
      for (let i = 0; i < 3; i++) {
        CD.Effects.explode(CD.U.rand(250, CD.VIEW.W - 150), CD.U.rand(90, 220), CD.U.pick(['#37e8ff', '#ff4fc3', '#ffe45e']), 0.9);
      }
      this.nextMilestone = this.score >= 10000 ? (Math.floor(this.score / 5000) + 1) * 5000 : this.nextMilestone + (this.nextMilestone >= 5000 ? 2500 : 2000);
    }

    this.saveTimer += dt;
    if (this.saveTimer > 1.5) {
      this.saveTimer = 0;
      this.commitRecords();
    }

    if (p.dead) {
      this.state = 'dying';
      this.dyingTime = 0;
      this.commitRecords();
      CD.Audio.playMusic(null);
      CD.Audio.sfx('gameover');
      CD.Effects.explode(p.x, p.y - 40, p.data.color, 1.8);
      CD.Effects.shake(18);
    }
  }

  checkCollisions() {
    const p = this.player;
    const box = p.hitbox();
    const world = this.world;

    for (const o of world.obstacles) {
      if (o.dead) continue;
      if (world.hits(o, box)) {
        if (p.unstoppable) {
          world.destroy(o, p.data.color);
          this.addScore(20);
          CD.Effects.shake(5);
          continue;
        }
        if (p.phasing && !CD.OBSTACLE_TYPES[o.type].solid) {
          if (!o.phased) {
            o.phased = true;
            this.addScore(30);
            this.addCombo();
            CD.Effects.text(o.x, p.y - 96, 'PHASED', '#d9c8ff', 18);
          }
          continue;
        }
        const result = this.hitPlayer();
        if (result !== 'ignored') {
          o.touched = true;
          world.destroy(o);
        }
      } else if (!o.passed && o.x < p.x - 40) {
        o.passed = true;
        if (!o.phased) {
          this.addCombo();
          this.addScore(15);
        }
      }
    }

    /* Area ambil coin dibuat sedikit lebih besar dari hitbox */
    const grab = { x: box.x - 10, y: box.y - 8, w: box.w + 20, h: box.h + 16 };
    for (const c of world.coins) {
      if (!c.dead && CD.U.circleRect(c.x, c.y, 12, grab)) {
        c.dead = true;
        this.collectCoin(c);
      }
    }
    for (const item of world.powerups) {
      if (!item.dead && CD.U.circleRect(item.x, item.y + Math.sin(item.t * 4) * 5, 22, grab)) {
        item.dead = true;
        this.collectPowerup(item);
      }
    }
  }

  /* ---------- Render ---------- */
  resize() {
    const V = CD.VIEW;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    V.W = Math.round(CD.U.clamp((V.H * vw) / vh, V.MIN_W, V.MAX_W));
    const fit = Math.min(vw / V.W, vh / V.H);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.floor(V.W * fit);
    const cssH = Math.floor(V.H * fit);
    this.canvas.style.width = cssW + 'px';
    this.canvas.style.height = cssH + 'px';
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.scale = this.canvas.width / V.W;
    if (this.state === 'menu') CD.Effects.reset();
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.save();
    CD.Effects.applyShake(ctx);
    CD.Background.draw(ctx);

    if (this.state === 'menu') {
      this.drawShowcase(ctx);
    } else if (this.player) {
      if (this.boss) this.boss.draw(ctx);
      this.world.draw(ctx);
      if (this.state !== 'dying' && this.state !== 'over') this.player.draw(ctx);
      if (this.boss) this.boss.drawAttacks(ctx);
      for (const b of this.plasma) {
        CD.glow(ctx, b.x, b.y, 80, '#52f3ff', 0.9);
        CD.glow(ctx, b.x + 6, b.y, 34, '#ffffff', 1);
        ctx.strokeStyle = '#bffbff';
        ctx.lineWidth = 4;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(b.x - i * 24, b.y, 36 + i * 14, -0.9, 0.9);
          ctx.stroke();
        }
      }
    }
    CD.Effects.draw(ctx);
    ctx.restore();
    CD.Effects.drawOverlay(ctx);
  }

  /* Karakter terpilih berlari di latar main menu */
  drawShowcase(ctx) {
    if (!this.ui || this.ui.current !== 'menu') return;
    const x = CD.VIEW.W * 0.74;
    const id = CD.Save.data.selected;
    CD.glow(ctx, x, CD.VIEW.GROUND - 80, 150, CD.getCharacter(id).color, 0.22);
    CD.drawCharacter(ctx, id, x, CD.VIEW.GROUND, { state: 'run', t: this.menuTime }, 2.2);
  }

  /* ---------- Loop utama ---------- */
  frame(now) {
    if (!this.lastFrame) this.lastFrame = now;
    let dt = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    while (dt > 0.0001) {
      const step = Math.min(dt, CD.CONFIG.STEP);
      this.update(step);
      dt -= step;
    }
    this.render();
    if (this.player && (this.state === 'playing' || this.state === 'dying')) this.ui.updateHUD(this);
    this.ui.animate(now / 1000);
    requestAnimationFrame((t) => this.frame(t));
  }
};
