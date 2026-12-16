/* =========================================================================
 * COSMIC DASH — obstacles.js
 * Rintangan, coin, power-up, dan spawner berbasis pola.
 * Jarak antar rintangan ditulis dalam DETIK lalu dikalikan kecepatan,
 * sehingga waktu reaksi pemain selalu adil di kecepatan berapa pun.
 * ========================================================================= */
'use strict';

/* solid = tetap mengenai LUNA saat Phase Shift */
CD.OBSTACLE_TYPES = {
  asteroid: { solid: true, color: '#c9a2ff' },
  gloop: { solid: false, color: '#7dff6b' },
  hopper: { solid: false, color: '#ff7ad9' },
  ray: { solid: false, color: '#52e5ff' },
  laserHigh: { solid: false, color: '#ff3b6b' },
  laserLow: { solid: false, color: '#ff3b6b' },
  mine: { solid: false, color: '#ff9a3d' },
  debris: { solid: true, color: '#8fa6ff' },
  meteor: { solid: true, color: '#ff7a3d' },
};

/*
 * Pola: [jeda detik dari awal pola, tipe]
 * Aksi: asteroid/gloop/hopper/laserLow/mineLow/meteor = LOMPAT
 *       laserHigh/ray/mineHigh/debris = SLIDE
 */
CD.PATTERNS = [
  { level: 1, items: [[0, 'asteroid']] },
  { level: 1, items: [[0, 'gloop']] },
  { level: 1, items: [[0, 'debris']] },
  { level: 1, items: [[0, 'ray']] },
  { level: 1, items: [[0, 'laserHigh']] },
  { level: 1, items: [[0, 'mineLow']] },
  { level: 2, items: [[0, 'laserLow']] },
  { level: 2, items: [[0, 'mineHigh']] },
  { level: 2, items: [[0, 'hopper']] },
  { level: 2, items: [[0, 'asteroid'], [0.85, 'debris']] },
  { level: 2, items: [[0, 'gloop'], [0.9, 'gloop']] },
  { level: 3, items: [[0, 'meteorShower']] },
  { level: 3, items: [[0, 'ray'], [0.8, 'asteroid']] },
  { level: 3, items: [[0, 'laserHigh'], [0.75, 'mineLow'], [1.55, 'ray']] },
  { level: 4, items: [[0, 'gloop'], [0.82, 'laserHigh'], [1.62, 'asteroid']] },
  { level: 4, items: [[0, 'mineHigh'], [0.7, 'mineHigh'], [1.45, 'laserLow']] },
  { level: 5, items: [[0, 'hopper'], [0.9, 'debris'], [1.7, 'asteroid'], [2.5, 'ray']] },
  { level: 5, items: [[0, 'laserLow'], [0.8, 'laserHigh'], [1.6, 'laserLow']] },
  { level: 6, items: [[0, 'meteorShower'], [2.6, 'debris'], [3.4, 'gloop']] },
];

CD.World = class World {
  constructor(game) {
    this.game = game;
    this.reset();
  }

  reset() {
    this.obstacles = [];
    this.coins = [];
    this.powerups = [];
    this.nextPattern = 520; // jarak (px) sampai pola berikutnya
    this.nextPowerup = 9;
    this.lastPattern = -1;
    this.t = 0;
  }

  /* ---------- Pembuatan objek ---------- */
  make(type, x) {
    const G = CD.VIEW.GROUND;
    const o = { type, x, y: G, t: CD.U.rand(6), rot: 0, dead: false, passed: false, minGap: 999 };
    if (type === 'mineLow' || type === 'mineHigh') {
      o.type = 'mine';
      o.r = 19;
      o.baseY = type === 'mineLow' ? G - 24 : G - 64;
      o.y = o.baseY;
      o.high = type === 'mineHigh';
    } else if (type === 'asteroid') {
      o.r = CD.U.rand(22, 30);
      o.y = G - o.r + 3;
      o.key = CD.U.pick(['asteroid_a', 'asteroid_b']);
    } else if (type === 'gloop') {
      o.extra = 40; // berjalan mendekat
    } else if (type === 'hopper') {
      o.baseY = G;
    } else if (type === 'ray') {
      o.baseY = G - 62;
      o.y = o.baseY;
      o.extra = 55;
    } else if (type === 'debris') {
      o.y = G - 66;
    }
    return o;
  }

  spawnPattern() {
    const game = this.game;
    const level = game.level;
    const pool = CD.PATTERNS.map((p, i) => ({ p, i })).filter(({ p, i }) => p.level <= level && i !== this.lastPattern);
    /* Level tinggi lebih sering memilih pola rumit */
    let choice = CD.U.pick(pool);
    if (level > 3 && Math.random() < 0.45) {
      const hard = pool.filter(({ p }) => p.items.length > 1);
      if (hard.length) choice = CD.U.pick(hard);
    }
    this.lastPattern = choice.i;

    const speed = game.speed * game.player.data.pace;
    const startX = CD.VIEW.W + 80;
    let length = 0;

    for (const [delay, type] of choice.p.items) {
      const x = startX + delay * speed;
      length = Math.max(length, x - startX);
      if (type === 'meteorShower') {
        length = Math.max(length, this.spawnMeteors(x, speed));
        continue;
      }
      const o = this.make(type, x);
      this.decorate(o);
      /* Makhluk yang bergerak mendekat diletakkan lebih jauh agar tiba tepat waktu */
      if (o.extra) o.x = game.player.x + ((x - game.player.x) * (speed + o.extra)) / speed;
      this.obstacles.push(o);
    }

    /* Jeda antar pola: mengecil seiring level tetapi tidak di bawah batas adil */
    const reaction = Math.max(0.72, 1.18 - level * 0.055);
    const gap = speed * (reaction + CD.U.rand(0, 0.55));
    this.nextPattern = length + gap;

    /* Coin di celah antar pola */
    if (Math.random() < 0.65) this.spawnCoins(startX + length + gap * 0.3, speed, gap * 0.45);
  }

  /* Meteor jatuh di depan pemain lalu menjadi bongkahan yang harus dilompati */
  spawnMeteors(x, speed) {
    const count = this.game.level >= 5 ? 3 : 2;
    const spacing = speed * 0.82;
    for (let i = 0; i < count; i++) {
      const o = this.make('meteor', x + i * spacing);
      o.landX = this.game.player.x + CD.U.rand(300, 360); // posisi layar saat menghantam
      o.falling = true;
      o.y = -60;
      this.obstacles.push(o);
    }
    CD.Audio.sfx('warning');
    this.game.notify('METEOR SHOWER', 'warn');
    return spacing * (count - 1);
  }

  /* Coin mengikuti lintasan lompat/slide di atas rintangan */
  decorate(o) {
    if (Math.random() > 0.5) return;
    const G = CD.VIEW.GROUND;
    const jumpOver = o.type === 'asteroid' || o.type === 'gloop' || o.type === 'laserLow' || (o.type === 'mine' && !o.high);
    if (jumpOver) {
      for (let i = -2; i <= 2; i++) this.coins.push({ x: o.x + i * 36, y: G - 125 + i * i * 9, t: i * 0.4 });
    } else if (o.type === 'debris' || o.type === 'laserHigh' || o.type === 'ray') {
      for (let i = -1; i <= 1; i++) this.coins.push({ x: o.x + i * 36, y: G - 18, t: i * 0.4 });
    }
  }

  spawnCoins(x, speed, room) {
    const G = CD.VIEW.GROUND;
    const shape = CD.U.pick(['line', 'arc', 'wave']);
    const n = CD.U.clamp(Math.floor(room / 36), 3, 8);
    for (let i = 0; i < n; i++) {
      let y = G - 28;
      if (shape === 'arc') y = G - 36 - Math.sin((i / (n - 1)) * Math.PI) * 105;
      if (shape === 'wave') y = G - 62 - Math.sin(i * 0.9) * 34;
      this.coins.push({ x: x + i * 36, y, t: i * 0.3 });
    }
  }

  spawnPowerup() {
    const p = this.game.player;
    const weights = { magnet: 3, shield: 2.4, boost: 1.4, jump: 2, star: 1.2 };
    if (p.hp < p.maxHp) weights.shield += 1.5; // strategis saat sekarat
    let total = 0;
    for (const k in weights) total += weights[k];
    let roll = Math.random() * total;
    let type = 'magnet';
    for (const k in weights) {
      roll -= weights[k];
      if (roll <= 0) {
        type = k;
        break;
      }
    }
    const high = Math.random() < 0.5;
    this.powerups.push({ type, x: CD.VIEW.W + 40, y: CD.VIEW.GROUND - (high ? 130 : 46), t: 0 });
  }

  /* Hancurkan rintangan di depan pemain (dash selesai, shield pecah, boost) */
  clearAhead(maxX, color) {
    for (const o of this.obstacles) {
      if (!o.dead && o.x < maxX && o.x > this.game.player.x - 40) this.destroy(o, color);
    }
  }

  destroy(o, color) {
    if (o.dead) return;
    o.dead = true;
    const c = this.center(o);
    CD.Effects.explode(c.x, c.y, color || CD.OBSTACLE_TYPES[o.type].color, 0.9);
    CD.Audio.sfx('hit');
  }

  center(o) {
    const G = CD.VIEW.GROUND;
    switch (o.type) {
      case 'gloop': return { x: o.x, y: G - 20 };
      case 'hopper': return { x: o.x, y: o.y - 22 };
      case 'laserHigh': return { x: o.x, y: G - 110 };
      case 'laserLow': return { x: o.x, y: G - 26 };
      default: return { x: o.x, y: o.y };
    }
  }

  /* Hitbox sedikit lebih kecil dari gambar agar terasa adil */
  hits(o, box) {
    const G = CD.VIEW.GROUND;
    const U = CD.U;
    switch (o.type) {
      case 'asteroid': return U.circleRect(o.x, o.y, o.r * 0.82, box);
      case 'mine': return U.circleRect(o.x, o.y, o.r * 0.82, box);
      case 'gloop': return U.rectRect(box, { x: o.x - 20, y: G - 34, w: 40, h: 34 });
      case 'hopper': return U.rectRect(box, { x: o.x - 16, y: o.y - 38, w: 32, h: 36 });
      case 'ray': return U.rectRect(box, { x: o.x - 28, y: o.y - 14, w: 54, h: 24 });
      case 'debris': return U.rectRect(box, { x: o.x - 40, y: o.y - 20, w: 80, h: 42 });
      case 'laserHigh': return U.rectRect(box, { x: o.x - 5, y: 0, w: 10, h: G - 46 });
      case 'laserLow': return U.rectRect(box, { x: o.x - 5, y: G - 50, w: 10, h: 50 });
      case 'meteor': return U.circleRect(o.x, o.y, o.falling ? 18 : 20, box);
      default: return false;
    }
  }

  /* ---------- Update ---------- */
  update(dt, dx, spawning) {
    const game = this.game;
    const player = game.player;
    const G = CD.VIEW.GROUND;
    this.t += dt;

    if (spawning) {
      if (player.effects.boost > 0) {
        /* Speed Boost = jalur warp: hanya coin */
        this.nextPattern -= dx;
        if (this.nextPattern <= 0) {
          this.spawnCoins(CD.VIEW.W + 40, game.speed, 260);
          this.nextPattern = 330;
        }
      } else {
        this.nextPattern -= dx;
        if (this.nextPattern <= 0) this.spawnPattern();
      }
      this.nextPowerup -= dt;
      if (this.nextPowerup <= 0) {
        this.spawnPowerup();
        this.nextPowerup = CD.U.rand(11, 17);
      }
    }

    for (const o of this.obstacles) {
      o.t += dt;
      const move = dx + (o.extra || 0) * dt;
      if (o.type === 'meteor' && o.falling) {
        o.x -= move;
        /* Tinggi dihitung dari sisa jarak ke titik jatuh */
        const remain = o.x - o.landX;
        if (remain <= 0) {
          o.falling = false;
          o.y = G - 18;
          CD.Effects.shake(5);
          CD.Effects.burst(o.x, G - 6, { count: 16, colors: ['#ff7a3d', '#ffd45e'], angle: -Math.PI / 2, spread: 2.6, speed: 300, gravity: 800, size: 5 });
          CD.Audio.sfx('hit');
        } else {
          const k = CD.U.clamp(1 - remain / 520, 0, 1);
          o.y = -60 + (G + 42) * k * k;
        }
      } else {
        o.x -= move;
      }
      if (o.type === 'asteroid') o.rot -= (move / o.r) * 0.6;
      if (o.type === 'mine') o.y = o.baseY + Math.sin(o.t * 3.2) * 4;
      if (o.type === 'ray') o.y = o.baseY + Math.sin(o.t * 5) * 3;
      if (o.type === 'hopper') {
        const k = Math.max(0, Math.sin(o.t * 4.2));
        o.y = G - k * 26;
      }
    }

    const pull = player.magnetRadius;
    const px = player.x;
    const py = player.y - (player.sliding ? 20 : 40);
    const move = (item) => {
      item.t += dt;
      item.x -= dx;
      if (pull) {
        const ddx = px - item.x;
        const ddy = py - item.y;
        const d = Math.hypot(ddx, ddy);
        if (d < pull || item.pulled) {
          item.pulled = true;
          const v = Math.min(d, (700 + game.speed) * dt);
          item.x += (ddx / (d || 1)) * v;
          item.y += (ddy / (d || 1)) * v;
        }
      }
    };
    this.coins.forEach(move);
    for (const p of this.powerups) {
      p.t += dt;
      p.x -= dx * 0.9;
    }

    this.obstacles = this.obstacles.filter((o) => !o.dead && o.x > -90);
    this.coins = this.coins.filter((c) => !c.dead && c.x > -30);
    this.powerups = this.powerups.filter((p) => !p.dead && p.x > -40);
  }

  /* ---------- Gambar ---------- */
  draw(ctx) {
    for (const o of this.obstacles) {
      if (o.x > CD.VIEW.W + 120 && o.type !== 'meteor') continue;
      this.drawObstacle(ctx, o);
    }
    for (const c of this.coins) {
      const squeeze = Math.abs(Math.cos(c.t * 4));
      CD.glow(ctx, c.x, c.y, 18, '#ffc83d', 0.4);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(0.25 + squeeze * 0.75, 1);
      CD.Assets.draw(ctx, 'coin', 0, 0, 24);
      ctx.restore();
    }
    for (const p of this.powerups) {
      const info = CD.POWERUPS[p.type];
      const y = p.y + Math.sin(p.t * 4) * 5;
      CD.glow(ctx, p.x, y, 42, info.color, 0.75);
      ctx.save();
      ctx.strokeStyle = info.color;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -p.t * 30;
      ctx.beginPath();
      ctx.arc(p.x, y, 23, 0, CD.U.TAU);
      ctx.stroke();
      ctx.restore();
      CD.Assets.draw(ctx, info.icon, p.x, y, 36);
    }
  }

  drawObstacle(ctx, o) {
    const G = CD.VIEW.GROUND;
    switch (o.type) {
      case 'asteroid':
        CD.glow(ctx, o.x, o.y, o.r * 1.6, '#8b5cff', 0.35);
        CD.Assets.draw(ctx, o.key, o.x, o.y, o.r * 2.25, o.rot);
        break;
      case 'mine': {
        const pulse = (Math.sin(o.t * 8) + 1) / 2;
        CD.glow(ctx, o.x, o.y, 28 + pulse * 12, '#ff5c2e', 0.5 + pulse * 0.4);
        CD.Assets.draw(ctx, 'mine', o.x, o.y, 48, o.t * 0.8);
        break;
      }
      case 'debris':
        CD.Assets.draw(ctx, 'debris', o.x, o.y, 92, Math.sin(o.t * 1.4) * 0.09);
        CD.glow(ctx, o.x - 42, o.y + 8, 14, '#ffb02e', Math.random() * 0.9);
        break;
      case 'gloop': CD.drawEnemy(ctx, 'gloop', o.x, G, o.t); break;
      case 'hopper': CD.drawEnemy(ctx, 'hopper', o.x, o.y, o.t); break;
      case 'ray': CD.drawEnemy(ctx, 'ray', o.x, o.y, o.t); break;
      case 'laserHigh': this.drawLaser(ctx, o, 0, G - 46); break;
      case 'laserLow': this.drawLaser(ctx, o, G - 50, G - 4); break;
      case 'meteor': this.drawMeteor(ctx, o); break;
    }
  }

  drawLaser(ctx, o, top, bottom) {
    const flicker = 0.8 + Math.random() * 0.2;
    for (const [w, color, a] of [[18, '#ff2457', 0.25], [8, '#ff3b6b', 0.85], [2.5, '#ffffff', 1]]) {
      ctx.globalAlpha = a * flicker;
      ctx.fillStyle = color;
      ctx.fillRect(o.x - w / 2, top, w, bottom - top);
    }
    ctx.globalAlpha = 1;
    CD.glow(ctx, o.x, bottom, 22, '#ff3b6b', flicker);
    if (top === 0) {
      CD.Assets.draw(ctx, 'emitter', o.x, bottom - 2, 38, Math.PI);
    } else {
      CD.Assets.draw(ctx, 'emitter', o.x, bottom - 6, 38);
      CD.Assets.draw(ctx, 'emitter', o.x, top + 2, 28, Math.PI);
    }
  }

  drawMeteor(ctx, o) {
    const G = CD.VIEW.GROUND;
    if (o.falling) {
      /* Penanda lokasi jatuh */
      const markX = o.landX;
      const blink = Math.floor(this.t * 8) % 2;
      ctx.save();
      ctx.strokeStyle = blink ? '#ffd45e' : '#ff5c2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(markX, G, 26, 8, 0, 0, CD.U.TAU);
      ctx.stroke();
      ctx.restore();
      for (let i = 1; i <= 5; i++) CD.glow(ctx, o.x + i * 11, o.y - i * 16, 24 - i * 3, '#ff7a3d', 0.8 - i * 0.12);
    } else {
      CD.glow(ctx, o.x, o.y, 34, '#ff5c2e', 0.55 + Math.sin(o.t * 10) * 0.2);
    }
    CD.Assets.draw(ctx, 'meteor', o.x, o.y, 46, o.falling ? o.t * 6 : 0);
  }
};

/* ---------- Alien creatures (animasi prosedural) ---------- */
(function () {
  const INK = '#0b0826';
  const TAU = Math.PI * 2;
  function blob(ctx, fill, build) {
    ctx.beginPath();
    build(ctx);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  function dot(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  const ENEMIES = {
    /* Siput jeli bermata satu */
    gloop(ctx, t) {
      const s = Math.sin(t * 7) * 3;
      blob(ctx, '#7dff6b', (c) => {
        c.moveTo(-25 - s, 0);
        c.bezierCurveTo(-24, -26 + s, -14, -40 - s, 2, -37 - s);
        c.bezierCurveTo(22, -34, 22 + s, -12, 24 + s, 0);
        c.quadraticCurveTo(12, -6, 0, 0);
        c.quadraticCurveTo(-12, -6, -25 - s, 0);
      });
      blob(ctx, '#ffffff', (c) => c.arc(-6, -22 - s * 0.5, 10, 0, TAU));
      dot(ctx, -9, -22 - s * 0.5, 4.5, '#5a1b8c');
      blob(ctx, '#1d6b3a', (c) => c.ellipse(-10, -8, 8, 3.5, 0, 0, TAU));
      dot(ctx, 12, -24, 3, '#c8ffc0');
    },
    /* Serangga pegas berantena */
    hopper(ctx, t) {
      const k = Math.sin(t * 4.2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 8, -16);
        ctx.lineTo(side * 21, k > 0 ? -8 : -14);
        ctx.lineTo(side * 13, k > 0 ? 4 : 0);
        ctx.stroke();
      }
      blob(ctx, '#ff5fd2', (c) => c.ellipse(0, -22, 17, 16, 0, 0, TAU));
      blob(ctx, '#a82a95', (c) => {
        c.moveTo(2, -37);
        c.quadraticCurveTo(24, -30, 15, -12);
        c.quadraticCurveTo(10, -26, 2, -37);
      });
      for (const [x, lean] of [[-8, -8], [4, 6]]) {
        ctx.beginPath();
        ctx.moveTo(x, -36);
        ctx.quadraticCurveTo(x + lean, -46, x + lean + Math.sin(t * 9) * 3, -50);
        ctx.lineWidth = 3;
        ctx.stroke();
        dot(ctx, x + lean + Math.sin(t * 9) * 3, -50, 3.5, '#ffe45e');
      }
      dot(ctx, -9, -25, 5, '#fff');
      dot(ctx, 3, -26, 4, '#fff');
      dot(ctx, -10, -25, 2.4, INK);
      dot(ctx, 2, -26, 2, INK);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -15);
      ctx.lineTo(-7, -12);
      ctx.lineTo(-3, -15);
      ctx.lineTo(2, -12);
      ctx.stroke();
    },
    /* Pari angkasa yang mengepak */
    ray(ctx, t) {
      const f = Math.sin(t * 10) * 11;
      CD.glow(ctx, 0, 0, 36, '#2fb8ff', 0.45);
      blob(ctx, '#2f6bff', (c) => {
        c.moveTo(-30, 2);
        c.quadraticCurveTo(-8, -12, 4, -8);
        c.quadraticCurveTo(16, -22 - f, 30, -18 - f);
        c.quadraticCurveTo(22, -4, 22, 2);
        c.quadraticCurveTo(34, 6, 46, -2 + f * 0.4);
        c.quadraticCurveTo(30, 16, 12, 10);
        c.quadraticCurveTo(-12, 18, -30, 2);
      });
      blob(ctx, '#52e5ff', (c) => {
        c.moveTo(-6, 0);
        c.quadraticCurveTo(8, -4 + f, 20, 12 + f);
        c.quadraticCurveTo(4, 12, -6, 0);
      });
      dot(ctx, -17, -2, 4.5, '#ffe45e');
      dot(ctx, -18, -2, 2, INK);
    },
  };

  CD.drawEnemy = function (ctx, kind, x, y, t) {
    const sheet = CD.Assets.get('enemy_' + kind);
    ctx.save();
    ctx.translate(x, y);
    if (sheet) {
      const col = Math.floor(t * 10) % 8;
      ctx.drawImage(sheet, col * 128, 0, 128, 128, -64, -96, 128, 128);
    } else {
      ENEMIES[kind](ctx, t);
    }
    ctx.restore();
  };
})();
