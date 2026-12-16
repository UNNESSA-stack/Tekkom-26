/* sprites.js — memutar animasi dari sprite sheet (PNG transparan) sesuai SPRITE_CONFIG.
 * - Frame dibangun sesuai resolusi kanvas yang sedang dipakai (otomatis, lewat skala transform),
 *   jadi karakter tajam dan gerakannya halus walau kanvas diperbesar.
 * - Ukuran kepala disamakan antar-frame (kolom "skala" di config) supaya tidak berdenyut.
 * Sprites.draw() mengembalikan false kalau sheet belum siap / gagal → game pakai pixel.js.
 */
window.Sprites = (function () {
  const sheets = {};   // id → { img, cfg, built: { [res]: {anims, foot} } }
  let started = false;

  /* Bangun semua frame untuk satu resolusi (res = piksel layar per 1 satuan game) */
  function build(img, cfg, res) {
    const idle = cfg.anims.idle && cfg.anims.idle.frames[0];
    if (!idle) return null;
    const k = ((cfg.height || 84) / idle[3]) * res;

    const anims = {};
    for (const name of Object.keys(cfg.anims)) {
      const an = cfg.anims[name];
      anims[name] = {
        fps: an.fps || 8,
        spin: !!an.spin,
        frames: an.frames.map(([sx, sy, sw, sh, ax, sc, ly]) => {
          const s = k * (sc || 1);
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(sw * s));
          c.height = Math.max(1, Math.round(sh * s));
          const cc = c.getContext('2d');
          cc.imageSmoothingEnabled = true;
          cc.imageSmoothingQuality = 'high';
          if (an.flip) {
            cc.translate(c.width, 0);
            cc.scale(-1, 1);
          }
          cc.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
          // ukuran & titik tengah badan dalam satuan game (bukan piksel layar)
          c.lw = c.width / res;
          c.lh = c.height / res;
          const a = ax === undefined ? sw / 2 : (an.flip ? sw - ax : ax);
          c.ax = (a * s) / res;
          c.ly = ((ly || 0) * s) / res;        // kaki terangkat dari tanah
          return c;
        })
      };
    }
    return { anims, foot: cfg.foot || 0 };
  }

  /* Muat semua sheet (aman dipanggil berkali-kali) */
  function load() {
    if (started || !window.SPRITE_CONFIG) return;
    started = true;

    Object.keys(SPRITE_CONFIG).forEach(id => {
      const cfg = SPRITE_CONFIG[id];
      if (!cfg || !cfg.src || !cfg.anims) return;

      const img = new Image();
      img.onload = () => {
        sheets[id] = { img, cfg, built: {} };
        console.log('Sprite siap:', id);
      };
      img.onerror = () => console.warn('Sprite sheet tidak ditemukan:', cfg.src, '→ pakai pixel otomatis');
      img.src = cfg.src;
    });
  }

  function getBuilt(sh, res) {
    if (!sh.built[res]) sh.built[res] = build(sh.img, sh.cfg, res);
    return sh.built[res];
  }

  function pickAnim(o, anims) {
    const want = o.hurt ? 'hurt'
      : o.skill && o.onGround ? 'skill'          // pose skill hanya di tanah; di udara tetap pose lompat
      : !o.onGround ? ((o.jumps || 0) >= 2 && anims.djump ? 'djump' : 'jump')
      : o.idle ? 'idle'
      : 'run';
    return anims[want] ? want : (anims.run ? 'run' : Object.keys(anims)[0]);
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* x, y = tengah telapak kaki */
  function draw(c, x, y, o, d) {
    try {
      return drawSprite(c, x, y, o, d);
    } catch (e) {
      return false; // jangan sampai error sprite mematikan game
    }
  }

  function drawSprite(c, x, y, o, d) {
    const sh = sheets[d.id];
    if (!sh) return false;

    // resolusi mengikuti skala kanvas saat ini (game 3x, pratinjau menu ~1.6x)
    const tf = c.getTransform ? c.getTransform() : null;
    const scale = tf ? Math.hypot(tf.a, tf.b) : 1;
    const res = clamp(Math.ceil(scale), 1, 4);
    const snap = v => Math.round(v * scale) / scale;   // bulatkan ke piksel layar (anti bergetar)

    const s = getBuilt(sh, res);
    if (!s) return false;

    const name = pickAnim(o, s.anims);
    const an = s.anims[name];
    const n = an.frames.length;
    const hasCfg = typeof CFG !== 'undefined';

    // --- pilih frame ---
    let f = 0;
    if (!o.still) {
      if (name === 'jump' || name === 'djump') {
        f = o.vy > 0 ? 0 : Math.min(1, n - 1);
      } else {
        // rf = penghitung frame lari dari game (mengikuti kecepatan lantai, tanpa meloncat)
        f = name === 'run' && o.rf !== undefined
          ? Math.floor(o.rf) % n
          : Math.floor(o.t * an.fps) % n;
      }
    }
    const img = an.frames[f];

    // --- gerak tambahan ---
    let bob = 0;
    let lean = 0;
    let sx = 1;
    let sy = 1;
    let spin = 0;

    if (!o.still) {
      if (name === 'run') {
        const ph = ((o.rf !== undefined ? o.rf : o.t * an.fps) / n) * Math.PI * 4;   // 2 pantulan per siklus
        bob = -Math.abs(Math.sin(ph)) * 3;
      } else if (name === 'jump' || name === 'djump') {
        const v0 = hasCfg && CFG.jumpV ? CFG.jumpV : 600;
        const k = Math.min(Math.abs(o.vy) / v0, 1) * 0.1;      // melar tipis saat cepat
        sy = 1 + k;
        sx = 1 - k;
        lean = o.vy > 0 ? -0.08 : 0.12;
        if (name === 'djump') {
          const v1 = v0 * 0.92;
          const t = clamp((v1 - o.vy) / (2 * v1), 0, 1);
          const e = t * t * (3 - 2 * t);                       // halus di awal & akhir
          spin = e * Math.PI * 2;
          const tuck = 1 - 0.1 * Math.sin(t * Math.PI);
          sx *= tuck;
          sy *= tuck;
          lean = 0;
        }
      }
      if (o.landT > 0 && o.onGround) {                         // gepeng saat mendarat
        sy *= 1 - 0.16 * o.landT;
        sx *= 1 + 0.16 * o.landT;
      }
    }

    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    if (spin) {
      c.translate(snap(x), snap(y + s.foot - img.lh / 2));
      c.rotate(spin);
      c.scale(sx, sy);
      c.drawImage(img, -img.lw / 2, -img.lh / 2, img.lw, img.lh);
    } else {
      c.translate(snap(x), snap(y + s.foot - img.ly));
      if (lean) c.rotate(lean);
      c.scale(sx, sy);
      c.drawImage(img, snap(-img.ax), snap(-img.lh + bob), img.lw, img.lh);
    }
    c.restore();
    return true;
  }

  load();
  return { load, draw };
})();