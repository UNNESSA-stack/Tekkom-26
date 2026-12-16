/* ============================================================
   JAMUR (power-up ala Super Mario) — file tambahan untuk game.js
   Muat SETELAH game.js:  <script src="game.js"></script>
                          <script src="jamur.js"></script>
   Semua angka di bawah ini bisa kamu atur sesukamu.
   ============================================================ */
const JAMUR = {
  chance: 0.125,      // peluang jamur muncul di tiap jeda antar rintangan (0 sampai 1, 0 = mati total)
  startScore: 40,    // jamur mulai muncul setelah skor ini
  floatChance: 0.4,  // peluang jamur melayang di udara (harus melompat untuk mengambilnya)

  // bobot kemunculan tiap jenis. Isi 0 supaya jenis itu tidak pernah muncul
  weights: { grow: 0, shrink: 0, speed: 0, death: 2 },

  grow:   { scale: 7.5,  time: 12 },  // jamur BESAR : ukuran x kali lipat, durasi dalam detik (0 = sampai mati)
  shrink: { scale: 0.125, time: 12 },  // jamur KECIL : ukuran x kali lipat
  speed:  { mult: 7,   time: 7, fasterScore: true }, // jamur NGEBUT : kecepatan x kali lipat; skor ikut naik lebih cepat

  deathDisguised: true, // true = jamur maut menyamar mirip jamur besar (beda tipis di warna topi dan mata)
};

(() => {
  const NAMES = { grow: "kamu jadi besar", shrink: "kamu jadi kecil", speed: "kecepatan cahaya" };
  const COLORS = { grow: "#ff6a5a", shrink: "#b79cff", speed: "#ffd23f" };
  const LOOK = {
    grow:   { cap: "#e0202a", dot: "#ffffff", eye: OUT },
    shrink: { cap: "#6a3fd0", dot: "#d8c8ff", eye: OUT },
    speed:  { cap: "#ffb020", dot: "#ffffff", eye: OUT },
    death:  { cap: "#3b1a55", dot: "#ff3d71", eye: "#ff3d71" },
  };
  const fx = { grow: 0, shrink: 0, speed: 0 }; // sisa frame tiap efek (Infinity = permanen)
  let mushrooms = [], spawned = false, popup = null, ac2 = null;

  const frames = (sec) => (sec > 0 ? sec * 60 : Infinity);

  // suara kecil untuk pengambilan jamur (mengikuti pengaturan volume di lobby)
  function beep(seq) {
    if (!Snd.isOn()) return;
    try {
      ac2 = ac2 || new (window.AudioContext || window.webkitAudioContext)();
      if (ac2.state === "suspended") ac2.resume();
      const t = ac2.currentTime;
      seq.forEach((m, i) => {
        const o = ac2.createOscillator(), g = ac2.createGain(), at = t + i * 0.07;
        o.type = "square"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
        g.gain.setValueAtTime(0.12 * Snd.getVolume(), at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.12);
        o.connect(g); g.connect(ac2.destination); o.start(at); o.stop(at + 0.14);
      });
    } catch (e) {}
  }

  // ubah ukuran karakter; kaki tetap di posisi yang sama
  function setSize(s) {
    const bottom = dino.y + dino.h;
    dino.w = dino.h = 40 * s;
    dino.scale = s;
    dino.y = bottom - dino.h;
  }

  function pickType() {
    const w = JAMUR.weights, keys = Object.keys(w), total = keys.reduce((a, k) => a + w[k], 0);
    if (total <= 0) return null;
    let r = Math.random() * total;
    for (const k of keys) { if ((r -= w[k]) < 0) return k; }
    return keys[0];
  }

  function add(type, x, float) {
    mushrooms.push({ type, x, y: GROUND - 26 - (float ? 55 : 0), w: 26, h: 26, float });
  }

  function take(m) {
    if (m.type === "death") { die("Jamur itu beracun. Jangan makan sembarangan."); return; }
    if (m.type === "grow") { fx.shrink = 0; fx.grow = frames(JAMUR.grow.time); setSize(JAMUR.grow.scale); beep([60, 64, 67, 72]); }
    if (m.type === "shrink") { fx.grow = 0; fx.shrink = frames(JAMUR.shrink.time); setSize(JAMUR.shrink.scale); beep([72, 67, 64, 60]); }
    if (m.type === "speed") { fx.speed = frames(JAMUR.speed.time); beep([64, 67, 71, 76, 79]); }
    popup = { text: NAMES[m.type] + "!", color: COLORS[m.type], until: frame + 70 };
  }

  function end(k) {
    fx[k] = 0;
    if (k !== "speed") setSize(1);
    beep([67, 60]);
  }

  // ---------- kaitkan ke game.js ----------
  const _spawn = spawn;
  spawn = function () { spawned = true; _spawn(); };

  const _updateObstacles = updateObstacles;
  updateObstacles = function () {
    // celah di bawah kaktus tinggi menyesuaikan ukuran karakter, supaya karakter besar tetap bisa lewat
    obstacles.forEach((o) => { if (o.type === "tall") o.h = 340 - Math.max(55, dino.h + 15); });
    spawned = false;
    _updateObstacles();
    if (gameOver) return;

    // jamur muncul di tengah-tengah jarak ke rintangan berikutnya
    if (spawned && score >= JAMUR.startScore && Math.random() < JAMUR.chance) {
      const type = pickType();
      if (type) add(type, W + 10 + (spawnTimer * speed) / 2, Math.random() < JAMUR.floatChance);
    }

    mushrooms.forEach((m) => { m.x -= speed; });
    for (const m of mushrooms) { if (!gameOver && hit(dino, m)) { m.gone = true; take(m); } }
    mushrooms = mushrooms.filter((m) => !m.gone && m.x + m.w > -10);

    ["grow", "shrink", "speed"].forEach((k) => { if (fx[k] > 0 && fx[k] !== Infinity && --fx[k] <= 0) end(k); });
  };

  const _updateScore = updateScore;
  updateScore = function () {
    _updateScore();
    if (fx.speed > 0) {
      speed *= JAMUR.speed.mult;
      if (JAMUR.speed.fasterScore) score += 0.1 * (JAMUR.speed.mult - 1);
    }
  };

  const _resetGame = resetGame;
  resetGame = function () {
    fx.grow = fx.shrink = fx.speed = 0;
    mushrooms = [];
    popup = null;
    dino.scale = 1; dino.w = 40; dino.h = 40;
    _resetGame();
  };

  // ---------- gambar ----------
  drawDino = function () {
    const s = dino.scale || 1, cx = dino.x + dino.w / 2, cy = dino.y + dino.h / 2;
    ctx.save();
    if (dino.rot) { ctx.translate(cx, cy); ctx.rotate(dino.rot); ctx.translate(-cx, -cy); }
    ctx.translate(dino.x, dino.y + dino.h);
    ctx.scale(s, s);
    drawDinoAt(0, -40, dino.onGround && !gameOver && started, gameOver || dino.falling);
    ctx.restore();
  };

  function drawMushroom(m) {
    const k = m.type === "death" && JAMUR.deathDisguised ? Object.assign({}, LOOK.grow, { cap: "#b81822", eye: "#8a0010" }) : LOOK[m.type];
    const x = Math.round(m.x), y = Math.round(m.y + (m.float ? Math.sin(frame / 12 + m.x) * 4 : 0));
    drawParts([
      [x + 7, y + 11, 12, 13, "#f5e6c8"],
      [x + 3, y, 20, 5, k.cap],
      [x + 1, y + 5, 24, 7, k.cap],
    ]);
    ctx.fillStyle = k.dot;
    ctx.fillRect(x + 5, y + 4, 5, 5);
    ctx.fillRect(x + 16, y + 2, 6, 6);
    ctx.fillStyle = k.eye;
    ctx.fillRect(x + 10, y + 15, 2, 5);
    ctx.fillRect(x + 15, y + 15, 2, 5);
  }

  const _drawObstacles = drawObstacles;
  drawObstacles = function (P) {
    _drawObstacles(P);
    mushrooms.forEach(drawMushroom);
    if (fx.speed > 0) { // garis kecepatan
      ctx.fillStyle = "#fff";
      ctx.globalAlpha = 0.25;
      for (let i = 0; i < 10; i++) ctx.fillRect(W - ((frame * 40 + i * 211) % (W + 300)), 80 + ((i * 97) % 480), 120 + (i % 3) * 60, 2);
      ctx.globalAlpha = 1;
    }
  };

  const _drawHud = drawHud;
  drawHud = function (P) {
    _drawHud(P);
    let y = 80;
    Object.keys(fx).forEach((k) => {
      if (fx[k] <= 0) return;
      label(NAMES[k] + (fx[k] === Infinity ? "" : " " + Math.ceil(fx[k] / 60) + "s"), 30, y, 12, COLORS[k], "left", P.hudSh);
      y += 26;
    });
    if (popup && frame < popup.until) {
      ctx.globalAlpha = Math.min(1, (popup.until - frame) / 25);
      label(popup.text, W / 2, 200, 30, popup.color, "center", P.hudSh);
      ctx.globalAlpha = 1;
    }
  };

  // untuk mencoba: buka konsol browser (F12) lalu ketik  jamur.spawn("grow")
  window.jamur = {
    spawn: (type) => { if (LOOK[type]) add(type, dino.x + 220, false); },
    types: Object.keys(LOOK),
  };
})();