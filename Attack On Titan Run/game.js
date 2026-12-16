/* ==========================================================
   Attack on Titan Run - Tahap 3: Pilih Karakter, Serangan, Spesial
   ----------------------------------------------------------
   Bagian file (urutan dibuat agar mudah dikembangkan nanti):
   1. KONFIGURASI    : semua angka yang bisa disetel
   2. STATE          : data game (pemain, kecepatan, jarak, nyawa)
   3. INPUT          : keyboard / mouse / sentuh
   4. LATAR BELAKANG : generator & parallax kota berdinding
   5. MUSUH TITAN    : tipe, spawn, tabrakan, pembersihan (Tahap 2)
   6. KARAKTER       : data, serangan, spesial, menu pilih karakter (Tahap 3)
   7. UPDATE         : logika per frame (pakai delta time)
   8. RENDER         : menggambar semuanya ke canvas
   9. GAME LOOP      : requestAnimationFrame
   ========================================================== */

(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;   // 960
  const H = canvas.height;  // 540

  /* ---------------------------------------------------------
     1. KONFIGURASI  (satuan: piksel dan detik)
     --------------------------------------------------------- */
  const CONFIG = {
    groundY: 450,          // posisi permukaan tanah (y)
    gravity: 2600,         // px / detik^2
    jumpVelocity: 900,     // kecepatan awal lompat (px / detik)
    baseSpeed: 360,        // kecepatan lari awal (px / detik)
    maxSpeed: 720,         // kecepatan lari maksimum
    speedGain: 6,          // pertambahan kecepatan per detik
    maxDt: 0.05,           // batas delta time (cegah lompatan saat tab ditinggal)
    playerX: 140,
    playerW: 38,
    playerH: 58,

    // --- Tahap 2: nyawa, tabrakan, spawn ---
    maxLives: 3,
    invulnTime: 1.6,       // detik kebal (berkedip) setelah tertabrak
    hitSlowdown: 90,       // kecepatan dunia berkurang sekian px/detik saat tertabrak
    firstSpawnDistance: 900, // Titan pertama muncul setelah jarak ini (px)
    spawnGapMin: 1.0,      // jeda antar Titan dalam DETIK lari (dikali kecepatan = px)
    spawnGapMax: 2.1,
  };

  /* ---------------------------------------------------------
     2. STATE
     --------------------------------------------------------- */
  const game = {
    state: 'select',       // 'select' | 'ready' | 'running' | 'gameover'
    character: null,       // id karakter terpilih: 'eren' | 'levi' | 'mikasa'
    speed: CONFIG.baseSpeed,
    distance: 0,           // total jarak lari (px), dipakai semua layer parallax
    time: 0,
    debug: false,
    fps: 0,
    // Tahap 2
    best: loadBest(),      // skor terbaik (disimpan di localStorage bila tersedia)
    hits: 0,               // berapa kali tertabrak (sesi ini)
    dodged: 0,             // Titan yang berhasil dilewati
    spawned: 0,            // total Titan yang pernah muncul
    flash: 0,              // efek kilat merah saat tertabrak (1 -> 0)
    shake: 0,              // sisa waktu guncangan layar (detik)
    gameOverTime: 0,       // lama sejak game over (cegah restart tak sengaja)
    // Tahap 3
    kills: 0,              // Titan yang dikalahkan
    bonus: 0,              // poin tambahan dari mengalahkan Titan
    attacks: 0,            // jumlah serangan dasar
    specials: 0,           // jumlah kemampuan spesial dipakai
    glow: 0,               // kilat putih-kuning saat transformasi (1 -> 0)
  };

  const player = {
    x: CONFIG.playerX,
    w: CONFIG.playerW,
    h: CONFIG.playerH,
    y: CONFIG.groundY - CONFIG.playerH,
    vy: 0,
    onGround: true,        // hasil deteksi menyentuh tanah
    runTime: 0,            // untuk animasi kaki
    jumps: 0,
    landings: 0,
    lives: CONFIG.maxLives,
    invuln: 0,             // sisa waktu kebal (detik)
    scale: 1,              // ukuran tubuh (>1 saat jadi Attack Titan)
    offsetX: 0,            // geser horizontal saat dash Mikasa
  };

  /* ---------------------------------------------------------
     3. INPUT
     --------------------------------------------------------- */
  let jumpQueued = false;
  let attackQueued = false;
  let specialQueued = false;

  function requestJump() {
    jumpQueued = true;
  }

  const KEY_ATTACK = ['KeyJ', 'KeyX', 'KeyZ'];
  const KEY_SPECIAL = ['KeyK', 'KeyC'];
  const KEY_PICK = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 };

  window.addEventListener('keydown', (e) => {
    // Layar pilih karakter: game TIDAK boleh dimulai. Hanya tombol 1-3 yang bereaksi
    // (Space/Enter pada tombol kartu yang sedang fokus tetap bekerja sebagai klik biasa).
    if (game.state === 'select') {
      if (!e.repeat && e.code in KEY_PICK) selectCharacter(CHAR_ORDER[KEY_PICK[e.code]]);
      return;
    }

    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (!e.repeat) requestJump();
    } else if (KEY_ATTACK.includes(e.code)) {
      if (!e.repeat) attackQueued = true;
    } else if (KEY_SPECIAL.includes(e.code)) {
      if (!e.repeat) specialQueued = true;
    } else if (e.code === 'KeyM' || e.code === 'Escape') {
      if (!e.repeat) goToMenu();
    } else if (e.code === 'KeyD' && !e.repeat) {
      game.debug = !game.debug;
    } else if (e.code === 'KeyT' && !e.repeat && game.debug && game.state === 'running') {
      // Hanya mode debug: munculkan Titan sekarang (bergantian per tipe)
      spawnTitan(TITAN_TYPES[debugTypeIndex++ % TITAN_TYPES.length], true);
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (game.state !== 'select') requestJump();
  });

  /* ---------------------------------------------------------
     4. LATAR BELAKANG (parallax)
     Setiap layer punya "faktor": makin kecil = makin jauh =
     makin lambat. Tanah memakai faktor 1 (kecepatan penuh).
     --------------------------------------------------------- */

  // Pseudo-random dengan seed agar kota selalu sama setiap dimuat
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(1234);
  const rr = (min, max) => min + rand() * (max - min);

  // Buat deretan rumah/bangunan yang bisa diulang tanpa sambungan
  function buildRow(minW, maxW, minH, maxH, gapMin, gapMax, minLength) {
    const items = [];
    let cursor = 0;
    while (cursor < minLength) {
      const w = rr(minW, maxW);
      items.push({
        x: cursor,
        w,
        h: rr(minH, maxH),
        roof: rand() < 0.75 ? 'gable' : 'flat',
        windows: Math.floor(rr(1, 4)),
      });
      cursor += w + rr(gapMin, gapMax);
    }
    return { items, period: cursor };
  }

  const farRow = buildRow(70, 130, 60, 120, 6, 30, 1700);   // siluet jauh
  const nearRow = buildRow(90, 160, 70, 120, 20, 70, 1700); // rumah dekat

  const clouds = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({ x: i * 190 + rr(0, 60), y: rr(30, 120), s: rr(0.7, 1.4) });
  }
  const CLOUD_PERIOD = 7 * 190;

  // Gambar layer yang berulang. offset = jarak * faktor.
  function forEachTile(offset, period, drawFn) {
    let x = -(offset % period);
    while (x < W) {
      drawFn(x);
      x += period;
    }
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, CONFIG.groundY);
    g.addColorStop(0, '#6f93b8');
    g.addColorStop(0.6, '#b9cddd');
    g.addColorStop(1, '#e8e2d0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, CONFIG.groundY);

    // Matahari pucat berkabut
    ctx.fillStyle = 'rgba(255, 244, 214, 0.55)';
    ctx.beginPath();
    ctx.arc(760, 110, 46, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawClouds() {
    forEachTile(game.distance * 0.03, CLOUD_PERIOD, (baseX) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      for (const c of clouds) {
        const x = baseX + c.x;
        const r = 18 * c.s;
        ctx.beginPath();
        ctx.arc(x, c.y, r, 0, Math.PI * 2);
        ctx.arc(x + r * 1.1, c.y + 4, r * 0.8, 0, Math.PI * 2);
        ctx.arc(x - r * 1.1, c.y + 6, r * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // Tembok raksasa (terinspirasi Wall Maria / Rose / Sina)
  function drawWall() {
    const top = 130;
    const bottom = CONFIG.groundY;
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, '#9d9686');
    g.addColorStop(1, '#c2baa6'); // makin pudar di dekat cakrawala (kabut)
    ctx.fillStyle = g;
    ctx.fillRect(0, top, W, bottom - top);

    // Tepi atas tembok
    ctx.fillStyle = '#7d7666';
    ctx.fillRect(0, top, W, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, top + 10, W, 4);

    // Garis batu horizontal + sambungan vertikal yang bergerak pelan
    const brickH = 26;
    const brickW = 70;
    const offset = game.distance * 0.08;
    ctx.strokeStyle = 'rgba(70, 62, 50, 0.28)';
    ctx.lineWidth = 2;
    let row = 0;
    for (let y = top + 14; y < bottom; y += brickH, row++) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();

      const stagger = (row % 2) * (brickW / 2);
      let x = -((offset + stagger) % brickW);
      while (x < W) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, Math.min(y + brickH, bottom));
        ctx.stroke();
        x += brickW;
      }
    }
  }

  function drawHouseRow(row, factor, baseColor, roofColor, windowColor, detail) {
    forEachTile(game.distance * factor, row.period, (baseX) => {
      for (const b of row.items) {
        const x = baseX + b.x;
        if (x > W || x + b.w < 0) continue;
        const y = CONFIG.groundY - b.h;

        ctx.fillStyle = baseColor;
        ctx.fillRect(x, y, b.w, b.h);

        // Atap
        ctx.fillStyle = roofColor;
        if (b.roof === 'gable') {
          ctx.beginPath();
          ctx.moveTo(x - 6, y);
          ctx.lineTo(x + b.w / 2, y - b.w * 0.32);
          ctx.lineTo(x + b.w + 6, y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(x - 3, y - 6, b.w + 6, 8);
        }

        // Jendela
        if (detail) {
          ctx.fillStyle = windowColor;
          const ww = 12, wh = 16;
          const gap = b.w / (b.windows + 1);
          for (let i = 1; i <= b.windows; i++) {
            ctx.fillRect(x + gap * i - ww / 2, y + 18, ww, wh);
          }
          // Pintu
          ctx.fillStyle = '#3a2a1c';
          ctx.fillRect(x + b.w / 2 - 8, CONFIG.groundY - 30, 16, 30);
        }
      }
    });
  }

  function drawGround() {
    const gy = CONFIG.groundY;

    // Lapisan tanah
    ctx.fillStyle = '#5b4636';
    ctx.fillRect(0, gy, W, H - gy);

    // Permukaan jalan batu
    ctx.fillStyle = '#7a6650';
    ctx.fillRect(0, gy, W, 14);
    ctx.fillStyle = '#9a8468';
    ctx.fillRect(0, gy, W, 3);

    // Batu-batu paving yang bergerak (faktor 1 = kecepatan penuh)
    const stoneW = 64;
    const rowH = 28;
    const offset = game.distance;
    ctx.strokeStyle = 'rgba(30, 20, 12, 0.5)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 4; r++) {
      const y = gy + 14 + r * rowH;
      if (y > H) break;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();

      const stagger = (r % 2) * (stoneW / 2);
      let x = -((offset + stagger) % stoneW);
      while (x < W) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
        x += stoneW;
      }
    }
  }

  /* ---------------------------------------------------------
     5. MUSUH TITAN  (Tahap 2)
     - TITAN_TYPES : variasi ukuran & kecepatan
     - spawn       : jarak kemunculan diacak (dalam satuan jarak tempuh)
     - tabrakan    : AABB; hitbox sedikit lebih kecil dari gambar
     - cleanup     : Titan yang keluar layar kiri dihapus dari array
     --------------------------------------------------------- */

  // speed       = kecepatan jalan Titan ke kiri, DITAMBAH scroll dunia
  // weight      = peluang relatif dipilih saat spawn
  // minDistance = baru muncul setelah jarak tempuh (px) ini
  // hp          = ketahanan (dikurangi oleh serangan karakter)
  // reward      = poin bonus saat dikalahkan; charge = isi meter spesial
  const TITAN_TYPES = [
    { name: 'Titan Kecil',    w: 42, h: 68,  speed: 40,  weight: 5, minDistance: 0,
      hp: 3, reward: 20, charge: 8,  skin: '#d6ad88', hair: '#4a3322' },
    { name: 'Titan Besar',    w: 62, h: 118, speed: 90,  weight: 3, minDistance: 3000,
      hp: 9, reward: 60, charge: 20, skin: '#c4936c', hair: '#2b1d14' },
    { name: 'Titan Abnormal', w: 48, h: 54,  speed: 240, weight: 2, minDistance: 9000,
      hp: 4, reward: 40, charge: 12, skin: '#dcb592', hair: '#7a5a2a' },
  ];

  // Hanya untuk tampilan (wujud Attack Titan milik Eren), tidak ikut spawn
  const ATTACK_TITAN = { name: 'Attack Titan', speed: 0, skin: '#a24f3d', hair: '#3a2418' };

  const titans = [];                         // semua Titan yang sedang aktif
  const spawn = { next: CONFIG.firstSpawnDistance };
  let debugTypeIndex = 0;

  // Skor = jarak tempuh (10 px = 1 poin) + bonus mengalahkan Titan
  const getDistanceM = () => Math.floor(game.distance / 10);   // jarak tempuh (meter)
  const getScore = () => getDistanceM() + game.bonus;
  const pad5 = (n) => String(n).padStart(5, '0');

  function loadBest() {
    try { return parseInt(localStorage.getItem('aotRunBest'), 10) || 0; }
    catch (e) { return 0; }
  }
  function saveBest(v) {
    try { localStorage.setItem('aotRunBest', String(v)); } catch (e) { /* abaikan */ }
  }

  function pickType() {
    const pool = TITAN_TYPES.filter((t) => game.distance >= t.minDistance);
    let total = 0;
    for (const t of pool) total += t.weight;
    let r = Math.random() * total;
    for (const t of pool) {
      r -= t.weight;
      if (r <= 0) return t;
    }
    return pool[0];
  }

  // manual = true: dipakai tombol debug, tidak mengubah jadwal spawn
  function spawnTitan(type, manual) {
    type = type || pickType();
    titans.push({
      type,
      x: W + 40,                              // muncul tepat di luar sisi kanan
      y: CONFIG.groundY - type.h,
      w: type.w,
      h: type.h,
      walk: Math.random() * 6,                // fase animasi kaki
      hp: type.hp,                            // sisa ketahanan
      flash: 0,                               // kilat putih saat terkena serangan
      dead: false,
      hit: false,                             // sudah menabrak? (cegah hit berulang)
      passed: false,                          // sudah terlewati pemain?
    });
    game.spawned++;
    if (!manual) {
      const gapSeconds = CONFIG.spawnGapMin + Math.random() * (CONFIG.spawnGapMax - CONFIG.spawnGapMin);
      spawn.next = game.distance + game.speed * gapSeconds;
    }
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  // Hitbox pemain; membesar mengikuti player.scale (tumpuan di kaki) saat jadi Titan
  function playerBox() {
    const sc = player.scale;
    const w = (player.w - 14) * sc;
    const h = (player.h - 6) * sc;
    return {
      x: player.x + player.w / 2 - w / 2,
      y: player.y + player.h - 2 - h,
      w,
      h,
    };
  }
  function titanBox(t) {
    return { x: t.x + t.w * 0.18, y: t.y + t.h * 0.06, w: t.w * 0.64, h: t.h * 0.94 };
  }

  // Satu tabrakan = tepat 1 nyawa. Penjaga di awal mencegah nyawa menjadi negatif
  // (mis. dua Titan menabrak pada frame yang sama saat nyawa tinggal satu).
  function hitPlayer() {
    if (game.state !== 'running' || player.lives <= 0) return;
    player.lives--;
    player.invuln = CONFIG.invulnTime;
    game.hits++;
    game.flash = 1;
    game.shake = 0.35;
    game.speed = Math.max(CONFIG.baseSpeed, game.speed - CONFIG.hitSlowdown);
    if (player.lives <= 0) endGame();
  }

  function endGame() {
    game.state = 'gameover';
    game.gameOverTime = 0;
    player.invuln = 0;
    cancelSpecial();
    const s = getScore();
    if (s > game.best) {
      game.best = s;
      saveBest(s);
    }
  }

  function resetGame() {
    game.speed = CONFIG.baseSpeed;
    game.distance = 0;
    game.hits = 0;
    game.dodged = 0;
    game.spawned = 0;
    game.flash = 0;
    game.glow = 0;
    game.shake = 0;
    game.gameOverTime = 0;
    game.kills = 0;
    game.bonus = 0;
    game.attacks = 0;
    game.specials = 0;
    titans.length = 0;
    spawn.next = CONFIG.firstSpawnDistance;
    player.y = CONFIG.groundY - player.h;
    player.vy = 0;
    player.onGround = true;
    player.lives = CONFIG.maxLives;
    player.invuln = 0;
    player.runTime = 0;
    player.jumps = 0;
    player.landings = 0;
    player.scale = 1;
    player.offsetX = 0;
    special.active = false;
    special.t = 0;
    special.tick = 0;
    special.meter = 0;
    combat.cooldown = 0;
    combat.cooldownMax = 1;
    combat.region = null;
    combat.regionT = 0;
    combat.swings.length = 0;
    combat.attackAnim = 0;
    combat.attackIndex = 0;
    fx.length = 0;
    particles.length = 0;
    jumpQueued = false;
    attackQueued = false;
    specialQueued = false;
  }

  function updateTitans(dt) {
    if (game.state !== 'running') return;

    if (game.distance >= spawn.next) spawnTitan();

    const box = playerBox();
    // Wujud Attack Titan (sudah cukup besar): Titan yang disentuh langsung hancur
    const crushing = special.active && hero.char.special.type === 'titan' && player.scale > 1.35;

    for (const t of titans) {
      if (t.dead) continue;
      t.x -= (game.speed + t.type.speed) * dt;
      t.walk += dt * (6 + t.type.speed / 40);
      if (t.flash > 0) t.flash = Math.max(0, t.flash - dt);

      if (!t.hit && !t.passed && t.x + t.w < player.x) {
        t.passed = true;
        game.dodged++;
      }
      if (!t.hit && overlaps(box, titanBox(t))) {
        if (crushing) {
          killTitan(t);
          continue;
        }
        t.hit = true;
        if (player.invuln <= 0) hitPlayer();
      }
    }

    // Hapus Titan yang sudah kalah / keluar layar kiri (hindari penumpukan memori)
    for (let i = titans.length - 1; i >= 0; i--) {
      if (titans[i].dead || titans[i].x + titans[i].w < -80) titans.splice(i, 1);
    }
  }

  function drawTitan(t) {
    const { x, y, w, h, type } = t;
    const cx = x + w / 2;
    const r = w * 0.34;                       // jari-jari kepala
    const headX = cx - w * 0.1;
    const headY = y + r + 2;
    const shoulderY = y + r * 2 + 2;
    const hipY = y + h * 0.66;
    const sw = Math.sin(t.walk);
    const skin = t.flash > 0 ? '#ffffff' : type.skin;   // kilat saat terkena serangan

    // Bayangan
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, CONFIG.groundY + 4, w * 0.6, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineCap = 'round';

    // Kaki
    ctx.strokeStyle = skin;
    ctx.lineWidth = w * 0.26;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.12, hipY);
    ctx.lineTo(cx - w * 0.12 + sw * w * 0.25, y + h - 3);
    ctx.moveTo(cx + w * 0.12, hipY);
    ctx.lineTo(cx + w * 0.12 - sw * w * 0.25, y + h - 3);
    ctx.stroke();

    // Badan
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.36, shoulderY);
    ctx.lineTo(cx + w * 0.3, shoulderY);
    ctx.lineTo(cx + w * 0.24, hipY + 4);
    ctx.lineTo(cx - w * 0.28, hipY + 4);
    ctx.closePath();
    ctx.fill();
    // Garis otot
    ctx.strokeStyle = 'rgba(120, 50, 30, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.04, shoulderY + h * 0.05);
    ctx.lineTo(cx - w * 0.04, hipY - h * 0.04);
    ctx.stroke();

    // Cawat
    ctx.fillStyle = '#5a4a3a';
    ctx.fillRect(cx - w * 0.3, hipY - 2, w * 0.58, h * 0.08);

    // Lengan terjulur ke kiri (ke arah pemain)
    ctx.strokeStyle = skin;
    ctx.lineWidth = w * 0.18;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.2, shoulderY + h * 0.05);
    ctx.lineTo(cx - w * 0.66, shoulderY + h * 0.14 + sw * 4);
    ctx.stroke();

    // Kepala
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(headX, headY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = type.hair;
    ctx.beginPath();
    ctx.arc(headX + r * 0.15, headY - r * 0.1, r, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();

    // Mata
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(headX - r * 0.4, headY - r * 0.05, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1210';
    ctx.beginPath();
    ctx.arc(headX - r * 0.46, headY - r * 0.05, r * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // Mulut menyeringai
    ctx.fillStyle = '#3a1410';
    ctx.fillRect(headX - r * 0.75, headY + r * 0.32, r * 1.1, r * 0.3);
    ctx.fillStyle = '#f4ecdd';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(headX - r * 0.72 + i * r * 0.27, headY + r * 0.32, r * 0.14, r * 0.14);
    }
  }

  // Titan menghadap ke kanan (dipakai wujud Attack Titan yang berlari ke kanan)
  function drawTitanFlipped(t) {
    const cx = t.x + t.w / 2;
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.translate(-cx, 0);
    drawTitan(t);
    ctx.restore();
  }

  function drawTitans() {
    for (const t of titans) {
      if (t.dead || t.x > W + 60) continue;    // sudah kalah / belum terlihat
      drawTitan(t);
      if (t.hp < t.type.hp) {                  // bar nyawa muncul setelah terkena serangan
        const bw = t.w * 0.8;
        const bx = t.x + t.w * 0.1;
        const by = t.y - 12;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
        ctx.fillStyle = '#d0392f';
        ctx.fillRect(bx, by, bw * Math.max(0, t.hp / t.type.hp), 5);
      }
    }
  }

  function drawHeart(cx, cy, s, filled) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.9);
    ctx.bezierCurveTo(cx - s * 1.4, cy - s * 0.1, cx - s * 0.7, cy - s * 1.1, cx, cy - s * 0.35);
    ctx.bezierCurveTo(cx + s * 0.7, cy - s * 1.1, cx + s * 1.4, cy - s * 0.1, cx, cy + s * 0.9);
    ctx.closePath();
    ctx.fillStyle = filled ? '#d0392f' : 'rgba(255, 255, 255, 0.12)';
    ctx.fill();
    ctx.strokeStyle = filled ? '#4a1410' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /* ---------------------------------------------------------
     6. KARAKTER & KEMAMPUAN  (Tahap 3)
     - CHARACTERS : data 3 karakter (statistik, serangan, spesial, warna)
     - hero       : statistik turunan karakter terpilih (dipakai game)
     - combat     : cooldown & jadwal ayunan serangan dasar
     - special    : meter + mode kemampuan spesial
     - menu       : kartu pemilihan karakter (DOM) + tombol kembali
     --------------------------------------------------------- */
  const CHAR_ORDER = ['eren', 'levi', 'mikasa'];

  // stats (skala 1-10) adalah SUMBER TUNGGAL statistik. Lihat deriveStats():
  //   speed    -> tinggi lompatan
  //   power    -> total damage per aksi serang + dorongan (knockback)
  //   atkSpeed -> jeda antar serangan (cooldown)
  const CHARACTERS = {
    eren: {
      id: 'eren',
      name: 'Eren Yeager',
      role: 'Prajurit Survey Corps',
      desc: 'Bertekad membara dan pantang menyerah. Kecepatan dan kekuatannya seimbang, dan di dalam dirinya tertidur kekuatan Titan.',
      color: '#4c9a5a',
      size: { w: 38, h: 58 },
      stats: { speed: 6, power: 6, atkSpeed: 6 },
      attack: {
        name: 'Tebasan Pedang', kind: 'slash', hits: 1, range: 150, color: '255, 255, 255',
        desc: 'Satu tebasan kuat ke depan.',
      },
      special: {
        name: 'Transformasi Attack Titan', type: 'titan', duration: 7, chargeRate: 4, scale: 3,
        desc: 'Berubah menjadi Attack Titan: kebal, menghancurkan Titan yang disentuh, dan serangan melahirkan pukulan raksasa.',
      },
      palette: { hair: '#3a2a1c', skin: '#e8c9a0', jacket: '#8a6a42', cape: '#2f6b3a', pants: '#3a2a1c', belt: '#2a2018', blade: '#cfd5da' },
    },
    levi: {
      id: 'levi',
      name: 'Levi Ackerman',
      role: 'Prajurit Terkuat Umat Manusia',
      desc: 'Dingin, presisi, dan sangat cepat. Serangannya paling rapat dan beruntun, meski setiap tebasan tidak terlalu berat.',
      color: '#8fa3b8',
      size: { w: 34, h: 52 },
      stats: { speed: 8, power: 5, atkSpeed: 10 },
      attack: {
        name: 'Tebasan Cepat', kind: 'quick', hits: 1, range: 130, color: '220, 235, 255',
        desc: 'Tebasan beruntun dengan jeda sangat singkat.',
      },
      special: {
        name: 'Serangan Berputar ODM', type: 'spin', duration: 1.4, chargeRate: 6,
        desc: 'Melesat dengan ODM lalu berputar, menebas semua Titan di sekitarnya. Kebal selama berputar.',
      },
      palette: { hair: '#17141a', skin: '#ecd2b4', jacket: '#6f6a60', cape: '#2f6b3a', pants: '#2e2a26', belt: '#1c1815', blade: '#e4eaee', cravat: '#f4f1ea' },
    },
    mikasa: {
      id: 'mikasa',
      name: 'Mikasa Ackerman',
      role: 'Prajurit Elit Survey Corps',
      desc: 'Tangguh dan setia. Kecepatan dan kekuatannya sama-sama tinggi dan seimbang, dengan teknik ODM yang sangat presisi.',
      color: '#c0392b',
      size: { w: 36, h: 56 },
      stats: { speed: 7, power: 7, atkSpeed: 7 },
      attack: {
        name: 'Tebasan Ganda', kind: 'double', hits: 2, range: 145, color: '255, 214, 214',
        desc: 'Dua tebasan berturut-turut dalam satu gerakan.',
      },
      special: {
        name: 'Serangan ODM Kecepatan Tinggi', type: 'dash', duration: 1.0, chargeRate: 5.5, reach: 420,
        desc: 'Melesat maju dengan ODM berkecepatan tinggi dan menebas semua Titan di jalurnya. Kebal selama melesat.',
      },
      palette: { hair: '#1a1618', skin: '#e8c9a0', jacket: '#8a6a42', cape: '#2f6b3a', pants: '#3a2a1c', belt: '#2a2018', blade: '#d6dce0', scarf: '#c0302a' },
    },
  };

  const STAT_LABELS = [
    ['speed', 'Kecepatan'],
    ['power', 'Kekuatan'],
    ['atkSpeed', 'Kecepatan Serangan'],
  ];

  const ATTACK_ANIM = 0.16;   // lama pose ayunan pedang (detik)
  const SPIN_RADIUS = 150;    // jangkauan serangan berputar Levi (px, kiri & kanan)
  const SPIN_TICK = 0.14;     // jeda antar damage saat berputar (detik)
  const DASH_TICK = 0.05;     // jeda antar damage saat dash Mikasa (detik)

  // Statistik yang benar-benar dipakai game, diturunkan dari stats + attack
  function deriveStats(ch) {
    const st = ch.stats;
    const a = ch.attack;
    return {
      jumpVelocity: CONFIG.jumpVelocity * (0.9 + 0.02 * st.speed),
      damage: 0.5 * st.power,                         // total damage per aksi serang
      hits: a.hits,
      hitDamage: (0.5 * st.power) / a.hits,           // damage per tebasan
      cooldown: (0.62 - 0.04 * st.atkSpeed) * (a.hits > 1 ? 1.25 : 1),
      knock: (8 * st.power) / a.hits,                 // Titan terdorong ke kanan (px)
      range: a.range,
    };
  }

  const hero = { char: null, stat: null };            // karakter terpilih + statistik turunan
  // cooldownMax: untuk indikator di HUD; region/regionT: area serang terakhir (tampil di mode debug)
  const combat = { cooldown: 0, cooldownMax: 1, swings: [], attackAnim: 0, attackIndex: 0, region: null, regionT: 0 };
  const special = { active: false, t: 0, tick: 0, meter: 0 };
  const fx = [];                                      // efek visual berdurasi (tebasan, petir, teks)
  const particles = [];                               // percikan & asap (dibatasi 160)

  /* ----- efek visual ----- */

  function addSlash(x, y, r, dir, style, color) {
    fx.push({ kind: 'slash', x, y, r, dir, style, color, t: 0, dur: 0.18 });
  }
  function addText(x, y, text, color) {
    fx.push({ kind: 'text', x, y, text, color, t: 0, dur: 0.9 });
  }
  function addBolt(x) {
    fx.push({ kind: 'bolt', x, t: 0, dur: 0.5 });
  }
  function addSparks(x, y, n, color) {
    for (let i = 0; i < n && particles.length < 160; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * 220;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0, max: 0.3 + Math.random() * 0.2, size: 2 + Math.random() * 2,
        color, grav: 600, puff: false,
      });
    }
  }
  function addPuff(x, y, size) {
    for (let i = 0; i < 10 && particles.length < 160; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * size * 0.4,
        y: y + (Math.random() - 0.5) * size * 0.6,
        vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 120,
        life: 0, max: 0.6 + Math.random() * 0.4, size: 8 + Math.random() * 10,
        color: '#f4ecdd', grav: -40, puff: true,
      });
    }
  }
  function updateFx(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      fx[i].t += dt;
      if (fx[i].t >= fx[i].dur) fx.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.max) { particles.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  /* ----- pertarungan ----- */

  function damageTitan(t, dmg, knock) {
    t.hp -= dmg;
    t.flash = 0.12;
    addSparks(t.x + t.w * 0.3, t.y + t.h * 0.45, 5, '#fff3c4');
    if (t.hp <= 0) {
      killTitan(t);
    } else {
      addText(t.x + t.w / 2, t.y - 4, '-' + (+dmg.toFixed(1)), '#ffffff');   // angka damage
      if (knock > 0) t.x += knock;                    // terdorong menjauh dari pemain
    }
  }

  function killTitan(t) {
    if (t.dead) return;
    t.hp = 0;
    t.dead = true;                                    // dibuang dari array di updateTitans
    game.kills++;
    game.bonus += t.type.reward;
    addPuff(t.x + t.w / 2, t.y + t.h / 2, t.h);
    addText(t.x + t.w / 2, t.y, '+' + t.type.reward, '#ffd166');
    if (!special.active) special.meter = Math.min(100, special.meter + t.type.charge);
  }

  function areaHit(region, dmg) {
    for (const t of titans) {
      if (!t.dead && overlaps(region, titanBox(t))) damageTitan(t, dmg, 0);
    }
  }

  // Serangan dasar: menjadwalkan 1 ayunan (Eren, Levi) atau 2 ayunan (Mikasa)
  function tryAttack() {
    if (game.state !== 'running' || !hero.char || combat.cooldown > 0) return;
    const titanForm = special.active && hero.char.special.type === 'titan';
    if (special.active && !titanForm) return;         // spin / dash sedang berjalan
    const st = hero.stat;
    if (titanForm) {
      combat.cooldown = combat.cooldownMax = 0.5;     // pukulan raksasa Attack Titan
      combat.swings.push({ delay: 0, damage: 12, knock: 0, range: 230, idx: 0, big: true });
    } else {
      combat.cooldown = combat.cooldownMax = st.cooldown;
      for (let i = 0; i < st.hits; i++) {
        combat.swings.push({
          delay: i * 0.11, damage: st.hitDamage, knock: st.knock,
          range: st.range, idx: i, big: false,
        });
      }
    }
    game.attacks++;
  }

  function resolveSwing(sw) {
    combat.attackAnim = ATTACK_ANIM;
    combat.attackIndex = sw.idx;
    const b = playerBox();
    const cx = b.x + b.w * 0.5;
    const region = { x: cx, y: b.y - 14, w: b.w * 0.5 + sw.range, h: b.h + 28 };
    combat.region = region;
    combat.regionT = 0.25;
    addSlash(cx + 6, b.y + b.h * 0.45, sw.big ? 130 : sw.range * 0.55,
      sw.idx % 2 ? -1 : 1, hero.char.attack.kind, hero.char.attack.color);
    for (const t of titans) {
      if (!t.dead && overlaps(region, titanBox(t))) damageTitan(t, sw.damage, sw.knock);
    }
  }

  function tryActivateSpecial() {
    if (game.state !== 'running' || !hero.char || special.active || special.meter < 100) return;
    const sp = hero.char.special;
    special.active = true;
    special.t = 0;
    special.tick = 0;
    special.meter = 0;
    game.specials++;
    player.invuln = Math.max(player.invuln, 0.3);
    const b = playerBox();
    if (sp.type === 'titan') {
      addBolt(b.x + b.w / 2);
      game.glow = 1;
      game.shake = 0.5;
    } else {
      if (sp.type === 'spin' && player.onGround) {    // lontaran ODM ke udara
        player.vy = -hero.stat.jumpVelocity * 0.55;
        player.onGround = false;
      }
      addSparks(b.x + b.w / 2, b.y + b.h / 2, 14, '#ffffff');
    }
  }

  function cancelSpecial() {
    special.active = false;
    special.t = 0;
    player.scale = 1;
    player.offsetX = 0;
  }

  function endSpecial() {
    cancelSpecial();
    player.invuln = Math.max(player.invuln, 0.8);     // jeda aman sesudah mode khusus
  }

  function updateCombat(dt) {
    if (combat.cooldown > 0) combat.cooldown = Math.max(0, combat.cooldown - dt);
    if (combat.attackAnim > 0) combat.attackAnim = Math.max(0, combat.attackAnim - dt);
    if (combat.regionT > 0) combat.regionT = Math.max(0, combat.regionT - dt);
    if (game.state !== 'running' || !hero.char) return;

    // Ayunan yang sudah waktunya (Mikasa: tebasan kedua tertunda 0.11 dtk)
    for (let i = combat.swings.length - 1; i >= 0; i--) {
      const sw = combat.swings[i];
      sw.delay -= dt;
      if (sw.delay > 0) continue;
      combat.swings.splice(i, 1);
      resolveSwing(sw);
    }

    const sp = hero.char.special;
    if (!special.active) {
      special.meter = Math.min(100, special.meter + sp.chargeRate * dt);
      return;
    }

    special.t += dt;
    player.invuln = Math.max(player.invuln, 0.25);    // kebal selama mode khusus
    const b = playerBox();

    if (sp.type === 'titan') {
      // Membesar 0.45 dtk di awal, mengecil 0.45 dtk di akhir
      const ramp = 0.45;
      let k = 1;
      if (special.t < ramp) k = special.t / ramp;
      else if (special.t > sp.duration - ramp) k = Math.max(0, (sp.duration - special.t) / ramp);
      player.scale = 1 + (sp.scale - 1) * k;
    } else if (sp.type === 'spin') {
      special.tick -= dt;
      if (special.tick <= 0) {
        special.tick += SPIN_TICK;
        const cx = b.x + b.w / 2;
        // Area selalu menjangkau sampai tanah, walau Levi sedang melayang
        const top = player.y - 70;
        areaHit({ x: cx - SPIN_RADIUS, y: top, w: SPIN_RADIUS * 2, h: CONFIG.groundY - top }, 3.5);
      }
    } else if (sp.type === 'dash') {
      const p = Math.min(1, special.t / sp.duration);
      player.offsetX = sp.reach * Math.sin(Math.PI * p);   // melesat maju lalu kembali
      special.tick -= dt;
      if (special.tick <= 0) {
        special.tick += DASH_TICK;
        // Jalur tebasan menjangkau sampai tanah, walau Mikasa sedang melompat
        const top = player.y - 30;
        areaHit({ x: player.x + player.offsetX - 20, y: top, w: player.w + 110, h: CONFIG.groundY - top }, 6);
      }
    }

    if (special.t >= sp.duration) endSpecial();
  }

  /* ----- menu pemilihan karakter ----- */

  const screenSelect = document.getElementById('screen-select');
  const screenGame = document.getElementById('screen-game');
  const cardList = document.getElementById('character-list');
  const btnMenu = document.getElementById('btn-menu');
  const btnAttack = document.getElementById('btn-attack');
  const btnSpecial = document.getElementById('btn-special');
  const portraits = [];                               // { cv, g, ch } untuk animasi di kartu

  function showScreen(name) {
    screenSelect.hidden = name !== 'select';
    screenGame.hidden = name !== 'game';
    if (name === 'select') {
      for (const el of cardList.querySelectorAll('.card')) {
        el.classList.toggle('is-current', el.dataset.char === game.character);
      }
    }
  }

  function applyCharacter(ch) {
    hero.char = ch;
    hero.stat = deriveStats(ch);
    player.w = ch.size.w;
    player.h = ch.size.h;
  }

  // Satu-satunya jalan menuju permainan: dipanggil oleh klik tombol "Pilih Karakter" atau tombol 1-3
  function selectCharacter(id) {
    const ch = CHARACTERS[id];
    if (!ch || game.state !== 'select') return;
    game.character = id;                              // tersimpan di state permainan
    applyCharacter(ch);
    resetGame();
    game.state = 'ready';                             // menunggu Space / ↑ untuk mulai berlari
    showScreen('game');
  }

  function goToMenu() {
    if (game.state === 'select') return;
    const sc = getScore();
    if (sc > game.best) {
      game.best = sc;
      saveBest(sc);
    }
    cancelSpecial();
    jumpQueued = false;
    attackQueued = false;
    specialQueued = false;
    game.state = 'select';
    showScreen('select');
  }

  function renderCards() {
    cardList.innerHTML = '';
    CHAR_ORDER.forEach((id, i) => {
      const ch = CHARACTERS[id];
      const card = document.createElement('article');
      card.className = 'card';
      card.dataset.char = id;
      card.style.setProperty('--accent', ch.color);
      const bars = STAT_LABELS.map(([key, label]) => {
        const v = ch.stats[key];
        return '<div class="stat"><span>' + label + '</span>' +
          '<span class="stat-bar"><i style="width:' + v * 10 + '%"></i></span>' +
          '<span class="stat-val">' + v + '</span></div>';
      }).join('');
      card.innerHTML =
        '<canvas class="portrait" width="240" height="220" aria-label="Ilustrasi ' + ch.name + '"></canvas>' +
        '<h3 class="card-name">' + ch.name + '</h3>' +
        '<p class="card-role">' + ch.role + '</p>' +
        '<p class="card-desc">' + ch.desc + '</p>' +
        '<div class="stats">' + bars + '</div>' +
        '<dl class="moves">' +
          '<dt>Serangan dasar</dt><dd><b>' + ch.attack.name + '</b><span>' + ch.attack.desc + '</span></dd>' +
          '<dt>Kemampuan spesial</dt><dd><b>' + ch.special.name + '</b><span>' + ch.special.desc + '</span></dd>' +
        '</dl>' +
        '<button type="button" class="btn-pick">Pilih Karakter <kbd>' + (i + 1) + '</kbd></button>';
      card.querySelector('.btn-pick').addEventListener('click', () => selectCharacter(id));
      cardList.appendChild(card);
      const cv = card.querySelector('canvas');
      portraits.push({ cv, g: cv.getContext('2d'), ch });
    });
  }

  // Sprite placeholder pada kartu: digambar dengan drawHero yang sama dengan di dalam game
  function drawPortraits(time) {
    for (const p of portraits) {
      const g = p.g;
      const w = p.cv.width;
      const h = p.cv.height;
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#6f93b8');
      sky.addColorStop(0.7, '#d8d6c6');
      sky.addColorStop(1, '#e8e2d0');
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#a79f8d';                        // tembok
      g.fillRect(0, h * 0.34, w, h * 0.46);
      g.strokeStyle = 'rgba(70, 62, 50, 0.3)';
      g.lineWidth = 2;
      for (let y = h * 0.34 + 18; y < h * 0.8; y += 22) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      g.fillStyle = '#7a6650';                        // tanah
      g.fillRect(0, h * 0.8, w, h * 0.2);
      g.fillStyle = '#9a8468';
      g.fillRect(0, h * 0.8, w, 3);

      const ch = p.ch;
      g.fillStyle = 'rgba(0, 0, 0, 0.3)';
      g.beginPath();
      g.ellipse(w * 0.45, h * 0.8 + 8, 52, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.save();
      g.translate(w * 0.45, h * 0.8 + 6);
      g.scale(2.7, 2.7);
      drawHero(g, ch, -ch.size.w / 2, -ch.size.h, ch.size.w, ch.size.h,
        { onGround: true, runTime: time * 9, time, swing: -1, swingDir: 1 });
      g.restore();
    }
  }

  // Tombol layar: sentuh/klik (tidak mengambil fokus keyboard agar Space tetap = lompat)
  btnMenu.addEventListener('mousedown', (e) => e.preventDefault());
  btnMenu.addEventListener('click', () => { btnMenu.blur(); goToMenu(); });
  btnAttack.addEventListener('pointerdown', (e) => { e.preventDefault(); attackQueued = true; });
  btnSpecial.addEventListener('pointerdown', (e) => { e.preventDefault(); specialQueued = true; });

  /* ----- gambar karakter (dipakai di game DAN di kartu) ----- */

  // o = { onGround, runTime, time, swing (-1 | 0..1), swingDir (1 | -1) }
  function drawHero(g, ch, x, y, w, h, o) {
    const P = ch.palette;
    const cx = x + w / 2;
    const flap = Math.sin(o.time * 14) * 4;
    const airLift = o.onGround ? 0 : -6;

    // Cape hijau (Survey Corps) berkibar ke belakang
    g.fillStyle = P.cape;
    g.beginPath();
    g.moveTo(x + 6, y + 18);
    g.lineTo(x - 22, y + 30 + flap + airLift);
    g.lineTo(x - 16, y + 46 + flap * 0.5);
    g.lineTo(x + 8, y + 42);
    g.closePath();
    g.fill();

    // Ekor syal merah Mikasa
    if (P.scarf) {
      g.fillStyle = P.scarf;
      g.beginPath();
      g.moveTo(cx - 3, y + 14);
      g.lineTo(x - 20, y + 16 + flap * 0.8 + airLift);
      g.lineTo(x - 15, y + 26 + flap * 0.4);
      g.lineTo(cx, y + 22);
      g.closePath();
      g.fill();
    }

    // Kaki (animasi lari / melipat saat di udara)
    g.strokeStyle = P.pants;
    g.lineWidth = 7;
    g.lineCap = 'round';
    const hipY = y + h - 20;
    if (o.onGround) {
      const s = Math.sin(o.runTime);
      g.beginPath();
      g.moveTo(cx - 4, hipY);
      g.lineTo(cx - 4 + s * 12, y + h - 2);
      g.moveTo(cx + 4, hipY);
      g.lineTo(cx + 4 - s * 12, y + h - 2);
      g.stroke();
    } else {
      g.beginPath();
      g.moveTo(cx - 4, hipY);
      g.lineTo(cx - 14, y + h - 8);
      g.moveTo(cx + 4, hipY);
      g.lineTo(cx + 12, y + h - 4);
      g.stroke();
    }

    // Perlengkapan 3D Maneuver Gear di pinggang
    g.fillStyle = '#4b5159';
    g.fillRect(x + 1, hipY - 4, 7, 11);
    g.fillRect(x + w - 8, hipY - 4, 7, 11);

    // Badan + sabuk
    g.fillStyle = P.jacket;
    g.fillRect(x + 4, y + 16, w - 8, h - 34);
    g.fillStyle = P.belt;
    g.fillRect(x + 4, y + h - 26, w - 8, 5);

    // Kerah khas: jabot putih Levi / syal merah Mikasa
    if (P.cravat) {
      g.fillStyle = P.cravat;
      g.beginPath();
      g.moveTo(cx - 3, y + 15);
      g.lineTo(cx + 8, y + 15);
      g.lineTo(cx + 3, y + 28);
      g.closePath();
      g.fill();
    }
    if (P.scarf) {
      g.fillStyle = P.scarf;
      g.fillRect(cx - 8, y + 14, 17, 6);
    }

    // Kepala + rambut + mata
    g.fillStyle = P.skin;
    g.beginPath();
    g.arc(cx + 2, y + 9, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = P.hair;
    g.beginPath();
    g.arc(cx + 2, y + 6, 10, Math.PI, Math.PI * 2);
    g.fill();
    if (ch.id === 'mikasa') {
      g.fillRect(cx - 8, y + 5, 5, 13);
      g.fillRect(cx + 4, y + 3, 4, 4);
    } else if (ch.id === 'levi') {
      g.fillRect(cx - 8, y + 4, 5, 6);
    }
    g.fillStyle = '#1b1210';
    g.fillRect(cx + 7, y + 8, 2.5, 3);

    // Sepasang bilah pedang (mengayun saat menyerang)
    g.strokeStyle = P.blade;
    g.lineWidth = 3;
    const sx = x + w - 4;
    const sy = y + 26;
    if (o.swing >= 0) {
      const p = o.swingDir > 0 ? o.swing : 1 - o.swing;
      const a = -1.15 + 2.1 * p;
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + Math.cos(a) * 32, sy + Math.sin(a) * 32);
      g.moveTo(sx - 3, sy + 4);
      g.lineTo(sx - 3 + Math.cos(a + 0.35) * 26, sy + 4 + Math.sin(a + 0.35) * 26);
      g.stroke();
    } else {
      const bob = o.onGround ? Math.sin(o.runTime) * 3 : -4;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + 18, sy - 6 + bob);
      g.stroke();
    }
  }

  function drawFx() {
    ctx.save();
    for (const f of fx) {
      const p = f.t / f.dur;
      if (f.kind === 'slash') {
        const grow = Math.min(1, p * 2);
        const a0 = f.dir > 0 ? -1.25 : 0.95;
        const a1 = f.dir > 0 ? 0.95 : -1.25;
        const ang = a0 + (a1 - a0) * grow;
        const widths = f.style === 'quick' ? [3, 2] : f.style === 'double' ? [5, 3] : [7, 3];
        ctx.lineCap = 'round';
        for (let k = 0; k < widths.length; k++) {
          ctx.strokeStyle = 'rgba(' + f.color + ', ' + ((1 - p) * (k === 0 ? 1 : 0.6)).toFixed(3) + ')';
          ctx.lineWidth = widths[k];
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r - k * 10, a0, ang, f.dir < 0);
          ctx.stroke();
        }
      } else if (f.kind === 'text') {
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = f.color;
        ctx.font = 'bold 20px "Trebuchet MS", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(f.text, f.x, f.y - 46 * p);
        ctx.globalAlpha = 1;
      } else if (f.kind === 'bolt') {
        ctx.strokeStyle = 'rgba(255, 238, 150, ' + (1 - p).toFixed(3) + ')';
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        for (let i = -1; i <= 1; i++) {
          let bx = f.x + i * 70;
          let by = 0;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          while (by < CONFIG.groundY) {
            by += 34;
            bx += (Math.random() - 0.5) * 44;
            ctx.lineTo(bx, by);
          }
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    for (const p of particles) {
      const k = 1 - p.life / p.max;
      if (p.puff) {
        ctx.fillStyle = 'rgba(244, 236, 221, ' + (0.55 * k).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.4 - k * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = k;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.restore();
  }

  // Efek visual Levi (pusaran tebasan + kabel ODM) dan Mikasa (garis kecepatan + kabel ODM)
  function drawSpinFx(cx, cy) {
    const a = special.t * 18;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(235, 235, 235, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 90, cy - 150);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.8 - i * 0.2).toFixed(2) + ')';
      ctx.lineWidth = 4 - i;
      ctx.beginPath();
      ctx.arc(cx, cy, 90 + i * 30, a + i * 2, a + i * 2 + 2.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDashFx(x, y, w) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(235, 235, 235, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w, y + 16);
    ctx.lineTo(x + w + 170, y - 110);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = 'rgba(255, 220, 220, ' + (0.6 - i * 0.08).toFixed(2) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 24 - i * 22, y + 8 + i * 9);
      ctx.lineTo(x - 110 - i * 22, y + 8 + i * 9);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------
     7. UPDATE  (dt = detik sejak frame sebelumnya)
     --------------------------------------------------------- */
  function update(dt) {
    game.time += dt;

    if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 2.5);
    if (game.glow > 0) game.glow = Math.max(0, game.glow - dt * 2);
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt);
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    updateFx(dt);

    // Lompatan: hanya boleh jika sedang menyentuh tanah
    if (jumpQueued) {
      jumpQueued = false;
      if (game.state === 'ready') {
        game.state = 'running';
      } else if (game.state === 'gameover' && game.gameOverTime > 0.6) {
        resetGame();
        game.state = 'running';
      }
      if (game.state === 'running' && player.onGround) {
        player.vy = -hero.stat.jumpVelocity;          // tinggi lompatan mengikuti statistik karakter
        player.onGround = false;
        player.jumps++;
      }
    }

    // Serangan dasar & kemampuan spesial
    if (attackQueued) {
      attackQueued = false;
      tryAttack();
    }
    if (specialQueued) {
      specialQueued = false;
      tryActivateSpecial();
    }

    // Dunia hanya bergerak saat game berjalan.
    // Kecepatan naik bertahap sampai maxSpeed; skor = jarak tempuh + bonus.
    if (game.state === 'running') {
      game.speed = Math.min(CONFIG.maxSpeed, game.speed + CONFIG.speedGain * dt);
      game.distance += game.speed * dt;
      player.runTime += dt * (game.speed / 36);
    } else if (game.state === 'gameover') {
      game.gameOverTime += dt;
    }

    // Gravitasi + integrasi gerak vertikal.
    // Rumus gerak percepatan konstan (y += v*dt + 0.5*g*dt^2) membuat tinggi
    // lompatan hampir identik di 30, 60, maupun 144 FPS.
    player.y += player.vy * dt + 0.5 * CONFIG.gravity * dt * dt;
    player.vy += CONFIG.gravity * dt;

    // Deteksi menyentuh tanah
    const floorY = CONFIG.groundY - player.h;
    if (player.y >= floorY) {
      player.y = floorY;
      player.vy = 0;
      if (!player.onGround) player.landings++;
      player.onGround = true;
    } else {
      player.onGround = false;
    }

    updateCombat(dt);
    updateTitans(dt);
  }

  /* ---------------------------------------------------------
     8. RENDER
     --------------------------------------------------------- */
  function drawPlayer() {
    const ch = hero.char;
    if (!ch) return;
    const sc = player.scale;
    const x = player.x + player.offsetX;
    const { y, w, h } = player;
    const cx = x + w / 2;
    const feetY = y + h;
    const sp = special.active ? ch.special.type : null;

    // Berkedip saat kebal setelah tertabrak (bukan saat mode spesial)
    if (player.invuln > 0 && !special.active && Math.floor(game.time * 14) % 2 === 0) return;

    // Wujud Attack Titan (menghadap ke kanan)
    if (sp === 'titan' && sc > 1.35) {
      const fw = w * sc;
      const fh = h * sc;
      drawTitanFlipped({ x: cx - fw / 2, y: feetY - fh, w: fw, h: fh, type: ATTACK_TITAN, walk: player.runTime, flash: 0 });
      return;
    }

    // Bayangan di tanah (mengecil saat melompat)
    const height = CONFIG.groundY - feetY;
    const shadowScale = Math.max(0.35, 1 - height / 260);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, CONFIG.groundY + 4, 22 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const o = {
      onGround: player.onGround,
      runTime: player.runTime,
      time: game.time,
      swing: combat.attackAnim > 0 ? 1 - combat.attackAnim / ATTACK_ANIM : -1,
      swingDir: combat.attackIndex % 2 ? -1 : 1,
    };

    // Jejak bayangan saat dash Mikasa
    if (sp === 'dash') {
      for (let k = 3; k >= 1; k--) {
        ctx.save();
        ctx.globalAlpha = 0.16 * (4 - k);
        ctx.translate(-k * 28, 0);
        drawHero(ctx, ch, x, y, w, h, o);
        ctx.restore();
      }
    }

    ctx.save();
    if (sc !== 1) {                                   // membesar dengan tumpuan di kaki
      ctx.translate(cx, feetY);
      ctx.scale(sc, sc);
      ctx.translate(-cx, -feetY);
    }
    if (sp === 'spin') {                              // berputar di tengah badan
      ctx.translate(cx, y + h * 0.5);
      ctx.rotate(special.t * 18);
      ctx.translate(-cx, -(y + h * 0.5));
    }
    drawHero(ctx, ch, x, y, w, h, o);
    ctx.restore();

    if (sp === 'spin') drawSpinFx(cx, y + h * 0.5);
    if (sp === 'dash') drawDashFx(x, y, w);
  }

  function drawHUD() {
    ctx.textBaseline = 'top';
    const ch = hero.char;

    // Skor (jarak tempuh + bonus) + skor terbaik + jumlah Titan dikalahkan
    ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
    ctx.fillRect(W - 230, 14, 216, 104);
    ctx.fillStyle = '#f1e6cf';
    ctx.font = 'bold 24px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('SKOR ' + pad5(getScore()), W - 24, 20);
    ctx.font = '14px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = '#c9b88f';
    ctx.fillText('TERBAIK ' + pad5(Math.max(game.best, getScore())), W - 24, 52);
    ctx.fillText('JARAK ' + getDistanceM() + ' m', W - 24, 72);
    ctx.fillText('TITAN DIKALAHKAN ' + game.kills, W - 24, 92);

    // Judul kecil
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = 'rgba(20, 14, 8, 0.75)';
    ctx.fillText('SURVEY CORPS - WALL MARIA', 20, 18);

    // Panel kiri: nyawa, kecepatan permainan, meter spesial
    ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
    ctx.fillRect(14, 40, 230, 108);
    for (let i = 0; i < CONFIG.maxLives; i++) {
      drawHeart(34 + i * 34, 58, 9, i < player.lives);
    }
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = '#f1e6cf';
    ctx.fillText('NYAWA ' + player.lives + '/' + CONFIG.maxLives, 134, 51);
    ctx.textAlign = 'left';
    ctx.font = '14px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = '#f1e6cf';
    ctx.fillText('Kecepatan x' + (game.speed / CONFIG.baseSpeed).toFixed(2), 24, 74);

    if (ch) {
      const sp = ch.special;
      const ready = special.meter >= 100 && !special.active;
      let status;
      let frac;
      let color;
      if (special.active) {
        status = 'AKTIF';
        frac = 1 - special.t / sp.duration;
        color = '#ffd166';
      } else if (ready) {
        status = 'SIAP! TEKAN K';
        frac = 1;
        color = Math.floor(game.time * 5) % 2 ? '#ffd166' : ch.color;
      } else {
        status = Math.floor(special.meter) + '%';
        frac = special.meter / 100;
        color = ch.color;
      }
      ctx.font = '12px "Trebuchet MS", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#c9b88f';
      ctx.fillText(ch.name.split(' ')[0].toUpperCase() + ' • SPESIAL', 24, 94);
      ctx.textAlign = 'right';
      ctx.fillStyle = ready ? '#ffd166' : '#f1e6cf';
      ctx.fillText(status, 234, 94);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(24, 110, 210, 12);
      ctx.fillStyle = color;
      ctx.fillRect(24, 110, 210 * Math.max(0, Math.min(1, frac)), 12);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(24.5, 110.5, 209, 11);

      // Indikator cooldown serangan dasar (penuh = siap menyerang)
      const cdFrac = combat.cooldown > 0 ? 1 - combat.cooldown / combat.cooldownMax : 1;
      ctx.font = '11px "Trebuchet MS", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#c9b88f';
      ctx.fillText('SERANG [J]', 24, 127);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(110, 130, 124, 8);
      ctx.fillStyle = cdFrac >= 1 ? ch.color : '#7d7060';
      ctx.fillRect(110, 130, 124 * cdFrac, 8);
    }

    if (game.state === 'ready' && ch) {
      ctx.fillStyle = 'rgba(20, 14, 8, 0.6)';
      ctx.fillRect(W / 2 - 260, 170, 520, 140);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c9a24b';
      ctx.font = 'bold 34px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('ATTACK ON TITAN RUN', W / 2, 182);
      ctx.fillStyle = '#f1e6cf';
      ctx.font = 'bold 22px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('Karakter: ' + ch.name, W / 2, 226);
      ctx.font = '20px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('Tekan SPACE atau ↑ untuk mulai', W / 2, 258);
      ctx.fillStyle = '#b3a78f';
      ctx.font = '14px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('J / X: ' + ch.attack.name + '   |   K / C: spesial   |   M: ganti karakter', W / 2, 288);
    }

    if (game.state === 'gameover') {
      ctx.fillStyle = 'rgba(20, 8, 6, 0.75)';
      ctx.fillRect(W / 2 - 260, 165, 520, 175);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d0392f';
      ctx.font = 'bold 40px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('TERMAKAN TITAN', W / 2, 177);
      ctx.fillStyle = '#f1e6cf';
      ctx.font = '22px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('Skor ' + pad5(getScore()) + '   |   Terbaik ' + pad5(game.best), W / 2, 228);
      ctx.font = '18px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#c9b88f';
      ctx.fillText('Titan dikalahkan: ' + game.kills, W / 2, 262);
      ctx.fillStyle = game.gameOverTime > 0.6 ? '#c9a24b' : '#7d7060';
      ctx.fillText('SPACE atau ↑: main lagi   |   M: ganti karakter', W / 2, 292);
    }

    if (game.debug) {
      ctx.textAlign = 'left';
      ctx.font = '14px Consolas, monospace';
      const lines = [
        'FPS      : ' + game.fps.toFixed(0),
        'char     : ' + (ch ? ch.id : '-'),
        'onGround : ' + player.onGround,
        'y        : ' + player.y.toFixed(1),
        'vy       : ' + player.vy.toFixed(1),
        'speed    : ' + game.speed.toFixed(0),
        'jumps    : ' + player.jumps,
        'landings : ' + player.landings,
        'lives    : ' + player.lives + '  invuln ' + player.invuln.toFixed(1),
        'titans   : ' + titans.length + ' aktif / ' + game.spawned + ' spawn',
        'dodged   : ' + game.dodged + '  hits ' + game.hits,
        'kills    : ' + game.kills + '  bonus ' + game.bonus,
        'special  : ' + (special.active ? 'AKTIF ' + special.t.toFixed(1) : Math.floor(special.meter) + '%'),
        'atk cd   : ' + combat.cooldown.toFixed(2) + '  atk ' + game.attacks,
        'next spawn @ ' + Math.floor(spawn.next) + ' (jarak ' + Math.floor(game.distance) + ')',
        '[T] spawn Titan',
      ];
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(14, 158, 250, lines.length * 18 + 12);
      ctx.fillStyle = player.onGround ? '#8fe388' : '#ffd37a';
      lines.forEach((l, i) => ctx.fillText(l, 22, 165 + i * 18));

      // Garis tanah
      ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, CONFIG.groundY + 0.5);
      ctx.lineTo(W, CONFIG.groundY + 0.5);
      ctx.stroke();
    }
  }

  function drawHitboxes() {
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#00ffcc';
    const p = playerBox();
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.strokeStyle = '#ff3355';
    for (const t of titans) {
      const b = titanBox(t);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }
    if (combat.regionT > 0 && combat.region) {        // jangkauan serangan terakhir
      const r = combat.region;
      ctx.strokeStyle = '#ffd166';
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    if (game.shake > 0) {
      const m = game.shake * 14;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    drawSky();
    drawClouds();
    drawWall();
    drawHouseRow(farRow, 0.2, '#8d8a85', '#7a5a52', 'rgba(0,0,0,0)', false);   // siluet jauh
    drawHouseRow(nearRow, 0.55, '#b59f80', '#9c4b38', '#3d4a5a', true);        // rumah dekat
    drawGround();
    drawTitans();
    drawPlayer();
    drawParticles();
    drawFx();
    if (game.debug) drawHitboxes();
    ctx.restore();

    // Kilat merah = indikator tabrakan
    if (game.flash > 0) {
      ctx.fillStyle = 'rgba(208, 57, 47, ' + (game.flash * 0.45).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    // Kilat kuning-putih = transformasi Attack Titan
    if (game.glow > 0) {
      ctx.fillStyle = 'rgba(255, 244, 200, ' + (game.glow * 0.55).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    drawHUD();
  }

  /* ---------------------------------------------------------
     9. GAME LOOP (requestAnimationFrame + delta time)
     --------------------------------------------------------- */
  // Akses dari konsol browser untuk pengujian: AOT_DEBUG.titans, AOT_DEBUG.hero, dst.
  window.AOT_DEBUG = {
    game, player, titans, spawn, CONFIG, TITAN_TYPES, spawnTitan,
    hero, combat, special, fx, particles, CHARACTERS, selectCharacter, goToMenu, getScore, getDistanceM,
    step: update,
  };

  renderCards();
  showScreen('select');                               // permainan selalu diawali layar pilih karakter

  let lastTime = performance.now();

  function frame(now) {
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt < 0) dt = 0;
    if (dt > CONFIG.maxDt) dt = CONFIG.maxDt;

    if (game.state === 'select') {
      drawPortraits(now / 1000);                      // hanya animasi kartu; game tidak berjalan
    } else {
      if (dt > 0) game.fps = game.fps * 0.9 + (1 / dt) * 0.1;
      update(dt);
      render();
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
