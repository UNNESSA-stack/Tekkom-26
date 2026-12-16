/* =========================================================================
 * COSMIC DASH — effects.js
 * Fondasi bersama (namespace CD, utilitas, loader aset) + seluruh efek visual:
 * partikel, teks melayang, screen shake, dan background parallax.
 * File ini harus dimuat PERTAMA.
 * ========================================================================= */
'use strict';

window.CD = window.CD || {};

/* ---------- Konfigurasi layar logis ---------- */
CD.VIEW = { W: 960, H: 540, GROUND: 452, MIN_W: 900, MAX_W: 1200 };

/* ---------- Utilitas ---------- */
CD.U = {
  TAU: Math.PI * 2,
  clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp: (a, b, t) => a + (b - a) * t,
  rand: (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
  randInt: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
  pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
  ease: (t) => 1 - Math.pow(1 - t, 3),
  /* Tabrakan lingkaran vs persegi {x,y,w,h} */
  circleRect(cx, cy, r, rect) {
    const nx = CD.U.clamp(cx, rect.x, rect.x + rect.w);
    const ny = CD.U.clamp(cy, rect.y, rect.y + rect.h);
    return (cx - nx) ** 2 + (cy - ny) ** 2 <= r * r;
  },
  rectRect(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  },
  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },
  canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  },
};

/* ---------- Manifest aset gambar ----------
 * Ganti path di sini (atau timpa file-nya) untuk mengganti gambar.
 * Nilai null pada karakter/boss/enemy = digambar prosedural oleh kode.
 * Isi dengan path sprite sheet (lihat README) untuk memakai gambar sendiri.
 */
CD.ASSET_MANIFEST = {
  coin: 'assets/images/items/coin.svg',
  core: 'assets/images/items/energy-core.svg',
  pu_magnet: 'assets/images/items/powerup-magnet.svg',
  pu_shield: 'assets/images/items/powerup-shield.svg',
  pu_boost: 'assets/images/items/powerup-boost.svg',
  pu_jump: 'assets/images/items/powerup-doublejump.svg',
  pu_star: 'assets/images/items/powerup-invincible.svg',
  asteroid_a: 'assets/images/obstacles/asteroid-a.svg',
  asteroid_b: 'assets/images/obstacles/asteroid-b.svg',
  mine: 'assets/images/obstacles/space-mine.svg',
  debris: 'assets/images/obstacles/floating-debris.svg',
  meteor: 'assets/images/obstacles/meteor.svg',
  emitter: 'assets/images/obstacles/laser-emitter.svg',
  planet_ringed: 'assets/images/backgrounds/planet-ringed.svg',
  planet_moon: 'assets/images/backgrounds/planet-moon.svg',
  planet_gas: 'assets/images/backgrounds/planet-gas.svg',

  char_nova: null, // 'assets/images/characters/nova-sheet.png'
  char_astra: null, // 'assets/images/characters/astra-sheet.png'
  char_zen: null, // 'assets/images/characters/zen-sheet.png'
  char_rex: null, // 'assets/images/characters/rex-sheet.png'
  char_luna: null, // 'assets/images/characters/luna-sheet.png'
  enemy_gloop: null, // 'assets/images/enemies/gloop-sheet.png'
  enemy_hopper: null, // 'assets/images/enemies/hopper-sheet.png'
  enemy_ray: null, // 'assets/images/enemies/ray-sheet.png'
  boss_titan: null, // 'assets/images/bosses/void-titan-sheet.png'
  boss_beast: null, // 'assets/images/bosses/nebula-beast-sheet.png'
  boss_overlord: null, // 'assets/images/bosses/galactic-overlord-sheet.png'
};

CD.Assets = {
  images: {},
  load() {
    const jobs = Object.entries(CD.ASSET_MANIFEST)
      .filter(([, src]) => src)
      .map(
        ([key, src]) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.images[key] = img;
              resolve();
            };
            img.onerror = () => {
              console.warn('[COSMIC DASH] Gambar tidak ditemukan:', src);
              resolve();
            };
            img.src = src;
          })
      );
    return Promise.all(jobs);
  },
  get(key) {
    return this.images[key] || null;
  },
  /* Gambar aset berpusat di (x,y). Jika aset hilang, tampil bentuk cadangan. */
  draw(ctx, key, x, y, size, rot = 0) {
    const img = this.images[key];
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (img) {
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
    } else {
      ctx.fillStyle = '#ff4fd8';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.4, 0, CD.U.TAU);
      ctx.fill();
    }
    ctx.restore();
  },
};

/* ---------- Glow sprite (jauh lebih ringan daripada shadowBlur) ---------- */
const glowCache = new Map();
CD.glow = function (ctx, x, y, radius, color, alpha = 1) {
  let sprite = glowCache.get(color);
  if (!sprite) {
    sprite = CD.U.canvas(64, 64);
    const g = sprite.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, color + '88');
    grad.addColorStop(1, color + '00');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glowCache.set(color, sprite);
  }
  const prevAlpha = ctx.globalAlpha;
  const prevOp = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = prevAlpha * alpha;
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = prevAlpha;
  ctx.globalCompositeOperation = prevOp;
};

/* ---------- Partikel, teks melayang, shake, flash ---------- */
CD.Effects = {
  particles: [],
  texts: [],
  rings: [],
  shakeMag: 0,
  flashAlpha: 0,
  flashColor: '#ffffff',
  shakeEnabled: true,
  MAX_PARTICLES: 520,

  reset() {
    this.particles.length = 0;
    this.texts.length = 0;
    this.rings.length = 0;
    this.shakeMag = 0;
    this.flashAlpha = 0;
  },

  add(p) {
    if (this.particles.length >= this.MAX_PARTICLES) this.particles.shift();
    p.max = p.life;
    this.particles.push(p);
  },

  /* Semburan partikel serbaguna */
  burst(x, y, opts = {}) {
    const {
      count = 12, colors = ['#7df9ff'], speed = 220, life = 0.6, size = 5,
      gravity = 0, type = 'glow', angle = 0, spread = Math.PI * 2, drag = 2,
    } = opts;
    for (let i = 0; i < count; i++) {
      const a = angle + CD.U.rand(-spread / 2, spread / 2);
      const s = CD.U.rand(speed * 0.35, speed);
      this.add({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: CD.U.rand(life * 0.6, life),
        size: CD.U.rand(size * 0.6, size * 1.3),
        color: CD.U.pick(colors),
        gravity, type, drag,
        rot: CD.U.rand(CD.U.TAU),
        vr: CD.U.rand(-9, 9),
      });
    }
  },

  explode(x, y, color = '#ff5fd2', scale = 1) {
    this.burst(x, y, { count: Math.round(18 * scale), colors: [color, '#ffffff', '#ffd36b'], speed: 330 * scale, size: 8 * scale, life: 0.65 });
    this.burst(x, y, { count: Math.round(10 * scale), colors: [color, '#3b2a78'], speed: 260 * scale, size: 7 * scale, life: 0.9, type: 'shard', gravity: 700, drag: 0.6 });
    this.ring(x, y, color, 70 * scale);
  },

  ring(x, y, color, maxR = 80, life = 0.4, width = 5) {
    this.rings.push({ x, y, color, maxR, life, max: life, width });
  },

  text(x, y, str, color = '#ffffff', size = 20, life = 0.9) {
    this.texts.push({ x, y, str, color, size, life, max: life });
  },

  shake(mag) {
    if (this.shakeEnabled) this.shakeMag = Math.max(this.shakeMag, mag);
  },

  flash(color = '#ffffff', alpha = 0.5) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  },

  update(dt) {
    const ps = this.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) {
        ps[i] = ps[ps.length - 1];
        ps.pop();
        continue;
      }
      const damp = Math.max(0, 1 - p.drag * dt);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    this.texts = this.texts.filter((t) => {
      t.life -= dt;
      t.y -= 38 * dt;
      return t.life > 0;
    });
    this.rings = this.rings.filter((r) => (r.life -= dt) > 0);
    this.shakeMag = Math.max(0, this.shakeMag - dt * 38);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
  },

  applyShake(ctx) {
    if (this.shakeMag > 0) {
      ctx.translate(CD.U.rand(-1, 1) * this.shakeMag, CD.U.rand(-1, 1) * this.shakeMag);
    }
  },

  draw(ctx) {
    for (const p of this.particles) {
      const k = p.life / p.max;
      if (p.type === 'glow') {
        CD.glow(ctx, p.x, p.y, p.size * (0.6 + k) * 1.4, p.color, k);
      } else if (p.type === 'shard') {
        ctx.save();
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-p.size, p.size * 0.5);
        ctx.lineTo(0, -p.size);
        ctx.lineTo(p.size * 0.8, p.size * 0.6);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.globalAlpha = k * 0.45;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.8 - k), 0, CD.U.TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.maxR * CD.U.ease(k), 0, CD.U.TAU);
      ctx.stroke();
      ctx.restore();
    }
  },

  drawOverlay(ctx) {
    for (const t of this.texts) {
      const k = t.life / t.max;
      const pop = 1 + Math.max(0, k - 0.8) * 2;
      ctx.save();
      ctx.globalAlpha = Math.min(1, k * 2.2);
      ctx.font = `700 ${Math.round(t.size * pop)}px Tektur, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0b0826';
      ctx.strokeText(t.str, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.str, t.x, t.y);
      ctx.restore();
    }
    if (this.flashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(-20, -20, CD.VIEW.W + 40, CD.VIEW.H + 40);
      ctx.restore();
    }
  },
};

/* ---------- Background parallax ---------- */
CD.Background = (function () {
  const BIOMES = [
    { name: 'Violet Reach', sky: ['#050720', '#15104a', '#4a1f7a'], neb: ['#6d32ff', '#17b6ff', '#ff3fa8'], far: '#241a66', near: '#150f45', edge: '#37e8ff', accent: '#ff4fc3' },
    { name: 'Cyan Drift', sky: ['#03101f', '#082b4d', '#12667a'], neb: ['#14d9c4', '#2f6bff', '#8a4bff'], far: '#0e3d63', near: '#082443', edge: '#5dffd6', accent: '#7aa2ff' },
    { name: 'Rose Nebula', sky: ['#12061f', '#3b0d4e', '#8a2368'], neb: ['#ff3f8e', '#8f3dff', '#ff9a4d'], far: '#4a155c', near: '#270b3d', edge: '#ff72cf', accent: '#52e5ff' },
    { name: 'Arena', sky: ['#0a0210', '#2b0527', '#6e0f3c'], neb: ['#ff2457', '#7a1bff', '#ff6a2b'], far: '#3a0830', near: '#1c041c', edge: '#ff3b6b', accent: '#ffb347' },
  ];
  const ARENA = 3;
  const TILE = 1440;
  const cache = new Map();
  let stars = [];
  let dust = [];
  let shooting = [];
  let planets = [];
  let current = 0;
  let previous = 0;
  let fade = 1;
  let scroll = 0;
  let time = 0;
  let runBiome = 0;

  /* Angka acak berbenih supaya layer yang sama selalu identik */
  function seeded(seed) {
    return () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  }

  function buildLayers(index) {
    const b = BIOMES[index];
    const rnd = seeded(97 + index * 131);
    const { H, GROUND, MAX_W } = CD.VIEW;

    /* Langit + nebula */
    const sky = CD.U.canvas(MAX_W, H);
    let g = sky.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, GROUND);
    b.sky.forEach((c, i) => grad.addColorStop(i / (b.sky.length - 1), c));
    g.fillStyle = grad;
    g.fillRect(0, 0, MAX_W, H);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const x = rnd() * MAX_W;
      const y = 40 + rnd() * 270 + Math.sin(x / 190) * 50;
      const r = 50 + rnd() * 150;
      const color = b.neb[i % 3];
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, color + '24');
      rg.addColorStop(1, color + '00');
      g.fillStyle = rg;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 380; i++) {
      g.globalAlpha = 0.15 + rnd() * 0.5;
      g.fillStyle = i % 7 === 0 ? b.edge : '#ffffff';
      g.fillRect(rnd() * MAX_W, rnd() * (GROUND - 60), 1.2, 1.2);
    }

    /* Kota stasiun / kristal jauh */
    const far = CD.U.canvas(TILE, H);
    g = far.getContext('2d');
    g.fillStyle = b.far;
    let x = 0;
    while (x < TILE - 90) {
      const w = 34 + rnd() * 56;
      const h = 60 + rnd() * 140;
      const top = GROUND - h;
      g.beginPath();
      const kind = Math.floor(rnd() * 3);
      if (kind === 0) {
        g.moveTo(x, GROUND);
        g.lineTo(x + w * 0.3, top);
        g.lineTo(x + w * 0.55, top + 22);
        g.lineTo(x + w, GROUND);
      } else if (kind === 1) {
        g.moveTo(x, GROUND);
        g.lineTo(x, top + w / 2);
        g.arc(x + w / 2, top + w / 2, w / 2, Math.PI, 0);
        g.lineTo(x + w, GROUND);
      } else {
        g.rect(x + w * 0.35, top, w * 0.3, h);
        g.ellipse(x + w / 2, top + 14, w * 0.7, 9, 0, 0, CD.U.TAU);
      }
      g.fill();
      g.save();
      g.fillStyle = b.edge;
      g.globalAlpha = 0.5;
      for (let i = 0; i < 4; i++) g.fillRect(x + w * 0.42 + rnd() * w * 0.12, top + 26 + rnd() * h * 0.6, 3, 3);
      g.restore();
      x += w + rnd() * 40;
    }
    const haze = g.createLinearGradient(0, GROUND - 120, 0, GROUND);
    haze.addColorStop(0, b.sky[2] + '00');
    haze.addColorStop(1, b.sky[2] + 'cc');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = haze;
    g.fillRect(0, GROUND - 120, TILE, 120);

    /* Punggung bukit dekat */
    const near = CD.U.canvas(TILE, H);
    g = near.getContext('2d');
    const points = [];
    for (let i = 0; i <= 24; i++) points.push([i * (TILE / 24), GROUND - 18 - rnd() * 66]);
    points[24][1] = points[0][1];
    g.beginPath();
    g.moveTo(0, GROUND);
    points.forEach((p) => g.lineTo(p[0], p[1]));
    g.lineTo(TILE, GROUND);
    g.fillStyle = b.near;
    g.fill();
    g.beginPath();
    points.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.strokeStyle = b.edge + '55';
    g.lineWidth = 1.5;
    g.stroke();

    /* Lintasan */
    const floor = CD.U.canvas(TILE, H - GROUND + 6);
    g = floor.getContext('2d');
    const fg = g.createLinearGradient(0, 0, 0, floor.height);
    fg.addColorStop(0, b.far);
    fg.addColorStop(1, '#05030f');
    g.fillStyle = fg;
    g.fillRect(0, 6, TILE, floor.height);
    g.fillStyle = b.edge;
    g.fillRect(0, 5, TILE, 2.5);
    g.globalAlpha = 0.25;
    g.fillRect(0, 1, TILE, 10);
    g.globalAlpha = 0.35;
    g.strokeStyle = b.edge;
    g.lineWidth = 1.5;
    for (let i = 0; i < TILE; i += 96) {
      g.beginPath();
      g.moveTo(i + 40, 8);
      g.lineTo(i, floor.height);
      g.stroke();
    }
    g.fillStyle = b.accent;
    g.globalAlpha = 0.7;
    for (let i = 0; i < TILE; i += 180) g.fillRect(i + rnd() * 60, 24 + rnd() * 40, 30 + rnd() * 40, 3);

    return { sky, far, near, floor };
  }

  function layers(index) {
    if (!cache.has(index)) cache.set(index, buildLayers(index));
    return cache.get(index);
  }

  function init() {
    const { MAX_W, H, GROUND } = CD.VIEW;
    stars = Array.from({ length: 90 }, () => ({
      x: CD.U.rand(MAX_W), y: CD.U.rand(GROUND - 90), z: CD.U.pick([0.04, 0.09, 0.16]),
      r: CD.U.rand(0.6, 2), p: CD.U.rand(CD.U.TAU),
    }));
    dust = Array.from({ length: 44 }, () => ({
      x: CD.U.rand(MAX_W), y: CD.U.rand(H), z: CD.U.rand(0.5, 1.3), p: CD.U.rand(CD.U.TAU),
    }));
    planets = [
      { key: 'planet_ringed', x: 680, y: 108, size: 190, z: 0.025, spin: 0.05 },
      { key: 'planet_moon', x: 230, y: 90, size: 72, z: 0.045, spin: 0.08 },
      { key: 'planet_gas', x: 1360, y: 190, size: 130, z: 0.06, spin: 0.03 },
    ];
  }

  function go(index) {
    if (index === current) return;
    previous = current;
    current = index;
    fade = 0;
  }

  function update(dt, speed) {
    time += dt;
    scroll += speed * dt;
    fade = Math.min(1, fade + dt * 0.9);
    const W = CD.VIEW.W;
    for (const p of planets) {
      p.x -= (speed * p.z + 2) * dt;
      if (p.x < -p.size) p.x = W + p.size + CD.U.rand(200, 600);
    }
    for (const d of dust) {
      d.x -= (speed * d.z * 0.9 + 14) * dt;
      d.y += Math.sin(time * 1.5 + d.p) * 6 * dt;
      if (d.x < -20) {
        d.x = W + CD.U.rand(40);
        d.y = CD.U.rand(CD.VIEW.H);
      }
    }
    if (Math.random() < dt * 0.55 && shooting.length < 3) {
      shooting.push({ x: CD.U.rand(W * 0.3, W * 1.2), y: CD.U.rand(0, 140), vx: -CD.U.rand(520, 800), vy: CD.U.rand(160, 300), life: 1.1 });
    }
    shooting = shooting.filter((s) => {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      return (s.life -= dt) > 0;
    });
  }

  function drawStrip(ctx, img, offset, y) {
    const x = -(offset % TILE);
    ctx.drawImage(img, x, y);
    if (x + TILE < CD.VIEW.W) ctx.drawImage(img, x + TILE, y);
  }

  function blend(ctx, name, drawFn) {
    if (fade < 1) drawFn(layers(previous)[name], 1);
    drawFn(layers(current)[name], fade);
    ctx.globalAlpha = 1;
  }

  function draw(ctx) {
    const { W, H, GROUND } = CD.VIEW;
    const biome = BIOMES[current];

    blend(ctx, 'sky', (img, a) => {
      ctx.globalAlpha = a;
      ctx.drawImage(img, 0, 0);
    });

    for (const s of stars) {
      const x = ((s.x - scroll * s.z) % W + W) % W;
      ctx.globalAlpha = 0.45 + Math.sin(time * 3 + s.p) * 0.4;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    for (const s of shooting) {
      const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.13, s.y - s.vy * 0.13);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.13, s.y - s.vy * 0.13);
      ctx.stroke();
    }

    for (const p of planets) {
      if (p.x > W + p.size) continue;
      CD.glow(ctx, p.x, p.y, p.size * 0.72, biome.neb[0], 0.22);
      ctx.globalAlpha = 0.9;
      const bob = Math.sin(time * 0.4 + p.size) * 4;
      CD.Assets.draw(ctx, p.key, p.x, p.y + bob, p.size, Math.sin(time * p.spin * 4) * 0.08);
      ctx.globalAlpha = 1;
    }

    blend(ctx, 'far', (img, a) => {
      ctx.globalAlpha = a * 0.92;
      drawStrip(ctx, img, scroll * 0.16, 0);
    });

    if (current === ARENA) drawArena(ctx);

    blend(ctx, 'near', (img, a) => {
      ctx.globalAlpha = a;
      drawStrip(ctx, img, scroll * 0.42, 0);
    });
    blend(ctx, 'floor', (img, a) => {
      ctx.globalAlpha = a;
      drawStrip(ctx, img, scroll, GROUND - 6);
    });

    for (const d of dust) {
      if (d.x > W) continue;
      ctx.globalAlpha = 0.35 * d.z;
      ctx.fillStyle = d.z > 1 ? biome.edge : '#b9b4ff';
      const len = 2 + Math.max(0, speed01() * 14 * d.z);
      ctx.fillRect(d.x, d.y < H ? d.y : H - 2, len, 1.6);
    }
    ctx.globalAlpha = 1;
  }

  let lastSpeed = 0;
  function speed01() {
    return CD.U.clamp((lastSpeed - 380) / 520, 0, 1);
  }

  /* Ornamen khusus arena boss: cincin badai & pilar energi */
  function drawArena(ctx) {
    const { W, GROUND } = CD.VIEW;
    ctx.save();
    ctx.globalAlpha = fade * 0.55;
    ctx.translate(W - 210, 220);
    ctx.strokeStyle = '#ff3b6b';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(time * (0.12 + i * 0.05) * (i % 2 ? -1 : 1));
      ctx.lineWidth = 3 - i * 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, 110 + i * 34, 0.3, 2.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 110 + i * 34, 3.4, 5.1);
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      const x = ((i * 330 - scroll * 0.3) % (W + 200) + W + 200) % (W + 200) - 100;
      const pulse = 0.3 + Math.sin(time * 4 + i * 2) * 0.15;
      CD.glow(ctx, x, GROUND - 120, 46, '#ff2d63', pulse * fade);
      ctx.globalAlpha = fade * 0.8;
      ctx.fillStyle = '#1c041c';
      ctx.fillRect(x - 8, GROUND - 150, 16, 150);
      ctx.fillStyle = '#ff3b6b';
      ctx.fillRect(x - 2, GROUND - 140, 4, 90);
      ctx.globalAlpha = 1;
    }
  }

  return {
    init,
    draw,
    update(dt, speed) {
      lastSpeed = speed;
      update(dt, speed);
    },
    reset() {
      runBiome = 0;
      go(0);
    },
    nextBiome() {
      runBiome = (runBiome + 1) % ARENA;
    },
    setArena(on) {
      go(on ? ARENA : runBiome);
    },
    prewarm() {
      for (let i = 0; i < BIOMES.length; i++) layers(i);
    },
    biomeName: () => BIOMES[runBiome].name,
  };
})();
