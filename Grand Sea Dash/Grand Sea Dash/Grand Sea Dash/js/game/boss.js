/* boss.js — bos raksasa + serangan pemain. Sprite dari 6 gambar pose (boss_*.png), animasi lewat kode.
 * API (dipakai game.js & skills.js):
 *   Boss.firstAt()                 jarak (px dunia) kemunculan bos pertama
 *   Boss.update(S, dt, call)       logika bos, peluru pemain, hadiah
 *   Boss.fire(S, heroId)           serangan biasa pemain (tombol F / Z / tombol Serang)
 *   Boss.skillHit(S, skillId)      skill karakter ikut melukai bos
 *   Boss.drawBoss / drawShots / drawHud / drawShock / drawOrb
 * Angka bisa diubah lewat CFG.boss = { every, hp, hpPerLevel, ... } (opsional, di config.js).
 * Bos menghadap KIRI (ke arah pemain). Bos muncul tiap `every` meter.
 */
window.Boss = (function () {
  'use strict';

  const TAU = Math.PI * 2;
  const W = CFG.W;
  const G = CFG.GROUND;
  const OUT = '#1a0f14';

  const B = Object.assign({
    first: 1000,          // bos PERTAMA muncul di meter ke-sekian (samakan dengan teks Cara Main)
    every: 1000,          // bos berikutnya muncul tiap sekian meter setelah bos sebelumnya kalah
    hp: 40,               // nyawa bos pertama
    hpPerLevel: 25,       // tambahan nyawa tiap bos berikutnya
    x: 500,               // posisi bos di layar
    scale: 1.0,           // Diperbesar agar detail HD terlihat jelas
    rewardBerry: 40,
    rewardPerLevel: 20,
    shockSpeed: -165,     // tambahan kecepatan gelombang (selain kecepatan dunia)
    thunderAhead: 170,    // petir jatuh sejauh ini di depan pemain
    thunderFall: 0.9      // lama petir jatuh (detik); samakan dengan FALL di game.js
  }, CFG.boss || {});

  // Serangan biasa tiap karakter
  const ATK = {
    luffy:   { kind: 'pistol',  cd: 0.5,  dmg: 2, speed: 900, col: '#f2c9a0' },
    chopper: { kind: 'horn',    cd: 0.24, dmg: 1, speed: 820, col: '#c98a4a' },
    luffy5:  { kind: 'cartoon', cd: 0.8,  dmg: 4, speed: 760, col: '#ffffff' }
  };
  // Skill yang ikut melukai bos
  const SKILLDMG = {
    leap:  { kind: 'pistol',  dmg: 6,  col: '#f2c9a0' },
    slash: { kind: 'cartoon', dmg: 10, col: '#ffffff' }
  };

  /* Sprite bos: 6 file terpisah (assets/sprites/boss_<pose>.png), masing-masing 864x1152
   * berisi SATU pose penuh (bukan grid frame). Animasi dibuat lewat kode:
   * napas, goyang jalan, condong saat menyerang, getar saat meraung, cross-fade antar pose.
   *   foot : baris-y (px di gambar asli) tempat telapak kaki, supaya selalu menapak tanah
   *   flip : cermin horizontal. Bos harus menghadap KIRI; idle, roar & defeat di gambar menghadap kanan/depan.
   */
  const POSES = {
    idle:    { file: 'boss_idle.png',    foot: 969, flip: true  },
    walk:    { file: 'boss_walk.png',    foot: 991, flip: false },
    swing:   { file: 'boss_swing.png',   foot: 936, flip: false },
    thunder: { file: 'boss_thunder.png', foot: 930, flip: false },
    roar:    { file: 'boss_roar.png',    foot: 985, flip: true  },
    defeat:  { file: 'boss_defeat.png',  foot: 903, flip: true  }
  };
  const REF_H = 831;               // tinggi isi pose idle (px asli) → jadi BOSS_H di layar
  const BOSS_H = 260;
  const SIZE = BOSS_H / 150;
  const SK = BOSS_H / REF_H;       // skala gambar asli → layar (sama untuk semua pose)

  const SHEET = { ready: false };
  const IMG = {};
  let loaded = 0;
  Object.keys(POSES).forEach(k => {
    const im = new Image();
    im.onload = () => {
      if (im.naturalWidth > 0 && ++loaded === Object.keys(POSES).length) SHEET.ready = true;
    };
    im.onerror = () => console.warn(POSES[k].file + ' tidak ditemukan');
    im.src = 'assets/sprites/' + POSES[k].file;
    IMG[k] = im;
  });

  const T = k => (window.I18n && I18n.t && I18n.t(k)) || k;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, f) => a + (b - a) * f;
  const ease = f => f * f * (3 - 2 * f);

  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }

  /* ================== LOGIKA ================== */
  const firstAt = () => B.first * 25;     // skor 1 m = 25 px dunia
  const cdOf = id => (ATK[id] || ATK.luffy).cd;
  const summon = S => { if (!S.boss) spawn(S); };   // untuk uji coba (tombol B)

  function spawn(S) {
    S.bossLvl = (S.bossLvl || 0) + 1;
    const max = B.hp + B.hpPerLevel * (S.bossLvl - 1);
    S.boss = { lvl: S.bossLvl, hp: max, max, x: W + 260, state: 'enter', t: 0, wait: 1.2, q: [], end: 0, flash: 0, step: 0, prev: '', p2: false, drawHp: max };
    S.bossBanner = { t: 3.4, max: 3.4 };
  }

  function pick(b) {
    const p2 = b.hp < b.max * 0.5;
    let kind = Math.random() < 0.5 ? 'swing' : 'thunder';
    if (kind === b.prev && Math.random() < 0.6) kind = kind === 'swing' ? 'thunder' : 'swing';
    b.prev = kind;
    b.state = kind;
    b.t = 0;
    b.p2 = p2;
    b.q = kind === 'swing'
      ? [{ at: 0.75, d: 'shock' }].concat(p2 ? [{ at: 1.65, d: 'shock' }] : [])
      : [{ at: 0.65, d: 'thunder' }, { at: 1.15, d: 'thunder' }].concat(p2 ? [{ at: 1.65, d: 'thunder' }] : []);
    b.end = b.q[b.q.length - 1].at + 0.6;
  }

  function act(S, b, what) {
    if (what === 'shock') {
      const x = b.x - (SHEET.ready ? 75 * SIZE : 60);
      S.obs.push({ type: 'shock', x, w: 34, h: 44, y: G - 44, vx: B.shockSpeed });
      Fx.burst(x, G - 6, 12, '#d9b8ff', 150, 0.5);
      S.shake = Math.max(S.shake, 5);
    } else {
      S.obs.push({ type: 'ball', thunder: true, x: CFG.px + B.thunderAhead + S.speed * B.thunderFall + 10, w: 20, h: 20, y: G - 60, vx: 0 });
      Fx.burst(b.x - 26 * (SHEET.ready ? SIZE : 1), G - 105 * (SHEET.ready ? SIZE : 1), 12, '#c9a6ff', 140, 0.5);
    }
  }

  function hit(S, dmg, x, y) {
    const b = S.boss;
    if (!b || b.state === 'dying') return;
    b.hp = Math.max(0, b.hp - dmg);
    b.flash = 0.12;
    Fx.burst(x, y, 8 + dmg * 2, '#ffe14d', 150 + dmg * 20, 0.45);
    Fx.burst(x, y, 5, '#ffffff', 100, 0.3);
    S.shake = Math.max(S.shake, Math.min(6, 1 + dmg));
    if (window.Sound) Sound.sfx(dmg >= 3 ? 'hit' : 'berry');
    if (b.hp <= 0) {
      b.state = 'dying';
      b.t = 0;
      b.boomT = 0;
      S.bossBanner = { t: 3, max: 3, win: true };
    }
  }

  function finish(S, call) {
    const lvl = S.boss.lvl;
    const n = B.rewardBerry + B.rewardPerLevel * (lvl - 1);
    S.berries += n;
    call('onBerries', S.berries);
    if (S.lives < CFG.maxLives) {
      S.lives++;
      call('onLives', S.lives);
    }
    S.skillCd = 0;
    if (window.Sound) Sound.sfx('life');
    Fx.burst(S.boss.x, G - 60, 30, '#ffd23f', 240, 0.9);
    S.boss = null;
    S.nextBossAt = S.dist + B.every * 25;
    S.nextAt = Math.max(S.nextAt, S.dist + 450);
  }

  function aim(S, x, y, speed) {
    const b = S.boss;
    if (b && b.state !== 'dying' && b.x < W + 40) {
      const k = SHEET.ready ? SIZE : 1;
      const tx = b.x - 20 * k;
      const ty = G - 88 * k;
      const dx = tx - x;
      const dy = ty - y;
      const d = Math.hypot(dx, dy) || 1;
      return { vx: (dx / d) * speed, vy: (dy / d) * speed };
    }
    return { vx: speed, vy: 0 };
  }

  function fire(S, id) {
    if ((S.atkCd || 0) > 0) return false;
    const a = ATK[id] || ATK.luffy;
    S.atkCd = a.cd;
    const x = CFG.px + 16;
    const y = G - S.p.y - 30;
    const v = aim(S, x, y, a.speed);
    (S.shots || (S.shots = [])).push({ kind: a.kind, x, y, vx: v.vx, vy: v.vy, dmg: a.dmg, t: 0, col: a.col, big: false });
    return true;
  }

  function skillHit(S, id) {
    const m = SKILLDMG[id];
    if (!m || !S.boss || S.boss.state === 'dying') return;
    const x = CFG.px + 16;
    const y = G - S.p.y - 30;
    const v = aim(S, x, y, 1100);
    (S.shots || (S.shots = [])).push({ kind: m.kind, x, y, vx: v.vx, vy: v.vy, dmg: m.dmg, t: 0, col: m.col, big: true });
  }

  function updateShots(S, dt) {
    if (!S.shots) return;
    const b = S.boss;
    for (const s of S.shots) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += (s.vy || 0) * dt;
      if (Math.random() < 0.5) Fx.burst(s.x - 6, s.y, 1, s.col, 40, 0.25);

      for (const o of S.obs) {
        if (o.type === 'shock' && !o.dead && Math.abs(o.x - s.x) < 24 && s.y > o.y - 14 && s.y < G + 6) {
          o.dead = true;
          s.dead = true;
          Fx.burst(o.x, G - 20, 12, '#d9b8ff', 150, 0.5);
          break;
        }
      }
      if (s.dead) continue;

      if (b && b.state !== 'dying' && b.x < W + 20) {
        const k = SHEET.ready ? SIZE : 1;
        const hx = b.x - (SHEET.ready ? 80 * SIZE : 40 * B.scale);
        if (s.x >= hx && s.x <= b.x + 60 * k && s.y > G - 135 * k && s.y < G + 8) {
          s.dead = true;
          hit(S, s.dmg, s.x, s.y);
        }
      }
      if (s.x > W + 60 || s.y < -80 || s.y > G + 40) s.dead = true;
    }
    S.shots = S.shots.filter(s => !s.dead);
  }

  function update(S, dt, call) {
    S.atkCd = Math.max(0, (S.atkCd || 0) - dt);
    if (S.bossBanner) {
      S.bossBanner.t -= dt;
      if (S.bossBanner.t <= 0) S.bossBanner = null;
    }
    updateShots(S, dt);

    if (!S.boss) {
      if (!S.over && S.dist >= (S.nextBossAt || Infinity)) spawn(S);
      return;
    }
    if (S.over) return;

    const b = S.boss;
    b.t += dt;
    b.flash = Math.max(0, b.flash - dt);
    b.step += dt * 8;
    b.age = (b.age || 0) + dt;
    if (b.roar > 0) b.roar -= dt;
    b.drawHp += (b.hp - b.drawHp) * Math.min(1, dt * 8);

    if (b.state === 'enter') {
      b.x -= 200 * dt;
      if (b.x <= B.x) {
        b.x = B.x;
        b.state = 'idle';
        b.t = 0;
        b.wait = 1.7;
        b.roar = 1.1;
      }
    } else if (b.state === 'idle') {
      b.wait -= dt;
      if (b.wait <= 0) pick(b);
    } else if (b.state === 'swing' || b.state === 'thunder') {
      for (const it of b.q) {
        if (!it.done && b.t >= it.at) {
          it.done = true;
          act(S, b, it.d);
        }
      }
      if (b.t >= b.end) {
        b.state = 'idle';
        b.t = 0;
        b.wait = b.p2 ? 0.9 : 1.4;
      }
    } else if (b.state === 'dying') {
      b.boomT -= dt;
      if (b.boomT <= 0) {
        b.boomT = 0.14;
        Fx.burst(b.x + (Math.random() - 0.5) * 70, G - 20 - Math.random() * 90, 10, Math.random() < 0.5 ? '#ffb22e' : '#d9b8ff', 190, 0.7);
      }
      if (b.t >= 1.9) finish(S, call);
    }
  }

  /* Bobot "sedang menyerang" 0..1 untuk pose swing/thunder, mengikuti jadwal b.q */
  function strikeW(b) {
    let w = 0;
    for (const it of b.q) {
      const d = b.t - it.at;
      let v = 0;
      if (d >= -0.22 && d < 0) v = (d + 0.22) / 0.22;
      else if (d >= 0 && d < 0.38) v = 1;
      else if (d >= 0.38 && d < 0.58) v = 1 - (d - 0.38) / 0.2;
      if (v > w) w = v;
    }
    return ease(clamp01(w));
  }

  /* Tentukan pose + gerak tambahan menurut keadaan bos */
  function poseState(b) {
    const a = b.age || 0;
    const breath = Math.sin(a * 3.2);
    const s = { base: 'idle', over: null, w: 0, ox: 0, oy: 0, rot: 0, sx: 1 - breath * 0.004, sy: 1 + breath * 0.012 };

    if (b.state === 'dying') {
      const t = b.t;
      s.over = 'defeat';
      s.w = clamp01(t / 0.12);
      s.oy = (1 - ease(clamp01(t / 0.25))) * -22;
      s.ox = t < 0.5 ? Math.sin(t * 70) * 3 * (1 - t / 0.5) : 0;
      s.sx = 1; s.sy = 1;
    } else if (b.state === 'enter') {
      s.base = 'walk';
      s.oy = -Math.abs(Math.sin(a * 9)) * 6;
      s.rot = Math.sin(a * 9) * 0.025;
      s.sx = 1; s.sy = 1;
    } else if (b.state === 'idle' && b.roar > 0) {
      s.base = 'roar';
      const k = clamp01(b.roar / 1.1);
      s.ox = Math.sin(a * 70) * 2 * k;
      s.sy = 1 + Math.sin(a * 25) * 0.02 * k;
      s.sx = 1;
    } else if (b.state === 'swing' || b.state === 'thunder') {
      s.over = b.state;
      s.w = strikeW(b);
      s.ox = -14 * s.w;
      s.rot = (b.state === 'swing' ? -0.03 : 0.02) * s.w;
    }
    return s;
  }

  const cache = {};
  function frameCanvas(name, res) {
    const key = res + ':' + name;
    if (!cache[key]) {
      const img = IMG[name];
      const w = Math.max(1, Math.round(img.naturalWidth * SK * res));
      const h = Math.max(1, Math.round(img.naturalHeight * SK * res));
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = true;       // gambar HD diperkecil → butuh smoothing agar tidak bergerigi
      g.imageSmoothingQuality = 'high';
      if (POSES[name].flip) {
        g.translate(w, 0);
        g.scale(-1, 1);
      }
      g.drawImage(img, 0, 0, w, h);
      cache[key] = cv;
    }
    return cache[key];
  }

  function drawSprite(c, b) {
    if (!SHEET.ready) return;
    const st = poseState(b);
    const tf = c.getTransform ? c.getTransform() : null;
    const sc = tf ? Math.hypot(tf.a, tf.b) : 1;
    const res = Math.max(1, Math.min(4, Math.ceil(sc)));
    const fade = b.state === 'dying' ? 1 - clamp01((b.t - 1.55) / 0.35) : 1;

    const put = (name, alpha) => {
      const img = IMG[name];
      const w = img.naturalWidth * SK;
      const h = img.naturalHeight * SK;
      c.globalAlpha = alpha;
      c.drawImage(frameCanvas(name, res), -w / 2, -POSES[name].foot * SK, w, h);
    };

    c.save();
    c.translate(b.x + st.ox, G + 3 + st.oy);
    c.rotate(st.rot);
    c.scale(st.sx, st.sy);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';

    if (st.w < 1) put(st.base, fade * (st.over ? 1 - st.w : 1));
    if (st.over && st.w > 0) put(st.over, fade * st.w);
    if (b.flash > 0) {
      c.globalCompositeOperation = 'lighter';
      put(st.over && st.w >= 0.5 ? st.over : st.base, fade * 0.5);
    }
    c.restore();
  }

  function drawBoss(c, S) {
    const b = S.boss;
    if (!b) return;
    c.save();
    c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.beginPath(); 
    c.ellipse(b.x - 4, G + 3, 52 * SIZE, 9, 0, 0, TAU); 
    c.fill();
    c.restore();
    drawSprite(c, b);
  }

  /* ================== GELOMBANG & PETIR ================== */
  function drawShock(c, o, t) {
    c.save();
    c.translate(o.x, G + 1);
    const p = 1 + Math.sin(t * 30) * 0.05;
    c.scale(p, p);
    c.fillStyle = 'rgba(160,110,255,.3)';
    c.beginPath(); c.ellipse(4, -22, 22, 28, 0, 0, TAU); c.fill();
    c.fillStyle = lin(c, -10, 0, 22, 0, [[0, '#ffffff'], [1, '#a46bff']]);
    c.strokeStyle = '#3a1a66'; c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(10, -22, 16, 24, 0, Math.PI / 2, Math.PI * 1.5, false);
    c.ellipse(17, -22, 10, 20, 0, Math.PI * 1.5, Math.PI / 2, true);
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.beginPath(); c.ellipse(14, -2, 18, 3.5, 0, 0, TAU); c.fill();
    c.restore();
  }

  function drawOrb(c, x, y, t) {
    c.save();
    c.translate(x, y);
    const g = c.createRadialGradient(0, 0, 1, 0, 0, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(190,140,255,.95)');
    g.addColorStop(1, 'rgba(120,70,220,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fill();
    c.strokeStyle = '#efe4ff'; c.lineWidth = 1.8; c.lineCap = 'round';
    const sd = Math.floor(t * 25);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + sd;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
      c.stroke();
    }
    c.restore();
  }

  /* ================== PELURU PEMAIN ================== */
  function drawShots(c, S) {
    if (!S.shots) return;
    const ay = G - S.p.y - 30;
    for (const s of S.shots) {
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const k = s.big ? 1.6 : 1;
      if (s.kind === 'pistol') {
        c.strokeStyle = OUT; c.lineWidth = 8 * k;
        c.beginPath(); c.moveTo(CFG.px + 12, ay); c.lineTo(s.x, s.y); c.stroke();
        c.strokeStyle = '#f2c9a0'; c.lineWidth = 5 * k;
        c.beginPath(); c.moveTo(CFG.px + 12, ay); c.lineTo(s.x, s.y); c.stroke();
        c.fillStyle = '#f2c9a0'; c.strokeStyle = OUT; c.lineWidth = 1.6;
        c.beginPath(); c.arc(s.x, s.y, 8 * k, 0, TAU); c.fill(); c.stroke();
        c.strokeStyle = 'rgba(120,60,30,.6)'; c.lineWidth = 1;
        for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(s.x + 3 * k, s.y + i * 3 * k); c.lineTo(s.x + 7 * k, s.y + i * 3 * k); c.stroke(); }
      } else if (s.kind === 'cartoon') {
        for (let i = 1; i <= 4; i++) {
          c.fillStyle = 'rgba(255,255,255,' + (0.55 - i * 0.1) + ')';
          c.beginPath(); c.arc(s.x - i * 14 * k, s.y + Math.sin(s.t * 20 + i) * 3, (13 - i * 1.6) * k, 0, TAU); c.fill();
        }
        c.fillStyle = '#ffffff'; c.strokeStyle = OUT; c.lineWidth = 2;
        c.beginPath(); c.arc(s.x, s.y, 14 * k, 0, TAU); c.fill(); c.stroke();
        for (let i = -1.5; i <= 1.5; i++) {
          c.beginPath(); c.arc(s.x + 11 * k, s.y + i * 6 * k, 5 * k, 0, TAU); c.fill(); c.stroke();
        }
        c.strokeStyle = '#ffd23f'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(s.x - 4 * k, s.y - 12 * k); c.lineTo(s.x + 6 * k, s.y - 20 * k); c.stroke();
      } else {
        c.translate(s.x, s.y);
        c.rotate(s.t * 22);
        c.strokeStyle = OUT; c.lineWidth = 6;
        c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(0, -8, 9, -2); c.moveTo(-8, 0); c.quadraticCurveTo(0, 8, 9, 2); c.stroke();
        c.strokeStyle = '#d99a52'; c.lineWidth = 3.4;
        c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(0, -8, 9, -2); c.moveTo(-8, 0); c.quadraticCurveTo(0, 8, 9, 2); c.stroke();
        c.fillStyle = '#ff9ecb';
        c.beginPath(); c.arc(-8, 0, 3, 0, TAU); c.fill();
      }
      c.restore();
    }
  }

  /* ================== HUD DI KANVAS ================== */
  function drawHud(c, S) {
    const b = S.boss;
    if (b && b.x < W - 4) {
      const w = 240;
      const x = W / 2 - w / 2;
      const y = 328;
      c.save();
      c.font = '800 13px "Baloo 2", "Trebuchet MS", sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 3;
      c.strokeStyle = '#2a1608';
      c.fillStyle = '#ffe9a8';
      const label = '☠ ' + T('boss.name') + '  Lv.' + b.lvl;
      c.strokeText(label, W / 2, y - 5);
      c.fillText(label, W / 2, y - 5);
      c.fillStyle = 'rgba(0,0,0,.6)';
      c.fillRect(x - 2, y - 2, w + 4, 14);
      c.fillStyle = '#5a1a1a';
      c.fillRect(x, y, w, 10);
      c.fillStyle = '#ffd23f';
      c.fillRect(x, y, w * clamp01(b.drawHp / b.max), 10);
      c.fillStyle = lin(c, 0, y, 0, y + 10, [[0, '#ff6a4a'], [1, '#c4251a']]);
      c.fillRect(x, y, w * clamp01(b.hp / b.max), 10);
      c.strokeStyle = '#2a1608';
      c.lineWidth = 2;
      c.strokeRect(x - 1, y - 1, w + 2, 12);
      c.restore();
    }

    if (S.bossBanner) drawBanner(c, S.bossBanner);
  }

  function stripes(c, y, h, off, c1, c2) {
    c.save();
    c.beginPath(); c.rect(0, y, W, h); c.clip();
    c.fillStyle = c1;
    c.fillRect(0, y, W, h);
    c.fillStyle = c2;
    const step = 28;
    for (let x = -step * 2 + (((off % step) + step) % step); x < W + step; x += step) {
      c.beginPath();
      c.moveTo(x, y + h); c.lineTo(x + h, y); c.lineTo(x + h + step / 2, y); c.lineTo(x + step / 2, y + h);
      c.closePath(); c.fill();
    }
    c.restore();
  }

  function warnTri(c, x, y, s, col) {
    c.save();
    c.translate(x, y);
    c.lineJoin = 'round';
    c.fillStyle = col; c.strokeStyle = '#2a1608'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.95, s * 0.7); c.lineTo(-s * 0.95, s * 0.7); c.closePath();
    c.stroke(); c.fill();
    c.fillStyle = '#2a1608';
    c.fillRect(-s * 0.1, -s * 0.38, s * 0.2, s * 0.58);
    c.beginPath(); c.arc(0, s * 0.42, s * 0.12, 0, TAU); c.fill();
    c.restore();
  }

  function drawBanner(c, n) {
    const el = n.max - n.t;
    const pin = clamp01(el / 0.4);
    const pout = clamp01(n.t / 0.45);
    const a = Math.min(ease(pin), ease(pout));
    if (a <= 0.01) return;
    const win = !!n.win;
    const hot = win ? '#ffd23f' : '#ff4a3a';
    const cy = 112;
    const hh = 78 * ease(pin);
    const label = (T(win ? 'boss.win' : 'boss.appear') || '').toUpperCase();

    c.save();
    c.globalAlpha = a * 0.34;
    c.fillStyle = win ? '#140e00' : '#1a0000';
    c.fillRect(0, 0, W, CFG.H);
    if (!win) {
      const pulse = 0.18 + 0.1 * Math.sin(el * 9);
      const vg = c.createRadialGradient(W / 2, CFG.H / 2, CFG.H * 0.35, W / 2, CFG.H / 2, W * 0.62);
      vg.addColorStop(0, 'rgba(255,40,30,0)');
      vg.addColorStop(1, 'rgba(255,40,30,' + pulse + ')');
      c.globalAlpha = a;
      c.fillStyle = vg;
      c.fillRect(0, 0, W, CFG.H);
    }

    c.globalAlpha = a;
    c.fillStyle = lin(c, 0, cy - hh / 2, 0, cy + hh / 2, [[0, 'rgba(24,4,4,.94)'], [0.5, 'rgba(48,8,8,.94)'], [1, 'rgba(24,4,4,.94)']]);
    if (win) c.fillStyle = lin(c, 0, cy - hh / 2, 0, cy + hh / 2, [[0, 'rgba(30,20,2,.94)'], [0.5, 'rgba(60,40,4,.94)'], [1, 'rgba(30,20,2,.94)']]);
    c.fillRect(0, cy - hh / 2, W, hh);
    const sc1 = win ? '#ffd23f' : '#ffcf3f';
    stripes(c, cy - hh / 2 - 10, 10, el * 45, '#1a0c06', sc1);
    stripes(c, cy + hh / 2, 10, -el * 45, '#1a0c06', sc1);

    const slide = (1 - ease(pin)) * 260 - (1 - ease(pout)) * 260;
    const shake = el < 0.9 ? Math.sin(el * 85) * 3 * (1 - el / 0.9) : 0;
    const tx = W / 2 + slide + shake;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.font = '54px "Pirata One", "Baloo 2", serif';
    const tw = c.measureText(label).width;
    if (!win) {
      warnTri(c, tx - tw / 2 - 34, cy - 6, 15, '#ffcf3f');
      warnTri(c, tx + tw / 2 + 34, cy - 6, 15, '#ffcf3f');
    }
    c.lineWidth = 9;
    c.strokeStyle = '#1a0606';
    c.strokeText(label, tx, cy + 12 + 3);
    c.fillStyle = '#5a1008';
    c.fillText(label, tx, cy + 12 + 3);
    c.strokeText(label, tx, cy + 12);
    c.fillStyle = lin(c, 0, cy - 28, 0, cy + 14, [[0, win ? '#fff2a8' : '#ff9a7a'], [0.5, hot], [1, win ? '#e09a00' : '#c4221a']]);
    c.fillText(label, tx, cy + 12);

    if (!win) {
      c.font = '800 14px "Baloo 2", "Trebuchet MS", sans-serif';
      if ('letterSpacing' in c) c.letterSpacing = '3px';
      c.fillStyle = '#ffe9a8';
      c.globalAlpha = a * clamp01((el - 0.25) / 0.3);
      c.fillText('— ' + (T('boss.name') || '').toUpperCase() + ' —', W / 2, cy + 31);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
    }

    c.globalAlpha = a * clamp01((el - 0.4) / 0.3);
    const msg = T(win ? 'boss.reward' : 'boss.hint');
    c.font = '800 15px "Baloo 2", "Trebuchet MS", sans-serif';
    const mw = Math.min(W - 40, c.measureText(msg).width + 34);
    const my = cy + hh / 2 + 22;
    c.fillStyle = '#f6e4b8';
    c.strokeStyle = '#3e2610';
    c.lineWidth = 3;
    c.beginPath();
    if (c.roundRect) c.roundRect(W / 2 - mw / 2, my, mw, 28, 8); else c.rect(W / 2 - mw / 2, my, mw, 28);
    c.fill(); c.stroke();
    c.fillStyle = '#3e2610';
    c.fillText(msg, W / 2, my + 19.5);
    c.restore();
  }

  return { firstAt, cdOf, summon, update, fire, skillHit, drawBoss, drawShots, drawHud, drawShock, drawOrb };
})();