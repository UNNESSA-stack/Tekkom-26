// ===== Robot Run =====
// Game lari ala Dino Run, dengan tema robot, rintangan bug & drone, koin, nyawa, dan rekor.

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const coinsEl = document.getElementById("coins");
const livesEl = document.getElementById("lives");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const btn = document.getElementById("btn");
const muteBtn = document.getElementById("muteBtn");

// ----- Pengaturan (ubah angka di sini untuk mengatur tingkat kesulitan) -----
const GROUND = 250;        // posisi tanah (y)
const GRAVITY = 0.8;       // gaya tarik ke bawah
const JUMP_POWER = -14;    // kekuatan lompat (makin negatif = makin tinggi)
const START_SPEED = 2;     // kecepatan awal
const MAX_SPEED = 15;      // kecepatan maksimal
const START_LIVES = 3;     // jumlah nyawa
const DRONE_FROM = 100;    // drone muncul setelah jarak (meter) ini
const MAX_LIVES = 5;       // nyawa maksimal (dari power-up hati)
const SHIELD_TIME = 15000;  // lama perisai baterai (ms)
const MAGNET_TIME = 15000;  // lama magnet (ms)
const DAY_LENGTH = 300;    // siang/malam bergantian tiap sekian meter

// Pesan lucu yang muncul acak saat Game Over
const FUNNY_MESSAGES = [
  "PRENKKK",
];

// Kalimat gelembung ucapan robot
const HIT_LINES = ["Aduh!", "Sakit woi!", "Mau bobo aja", "Bug-nya nggak sopan", "Kok aku sih?"];
const COIN_LINES = ["Gajian!", "Cuan!", "Lumayan buat jajan", "Tabungan nambah"];
const MILESTONE_LINES = ["Capek tapi lanjut", "Belum nyerah!", "Masih kuat nih", "Jauh juga ya", "Napas dulu dong"];
const SMASH_LINES = ["Minggir!", "Hiyaaa!", "Rasakan!"];

// ----- Suara (dibuat dengan Web Audio API, tanpa file audio) -----
let audioCtx = null;
let muted = false;

// freq = nada awal (Hz), duration = lama (detik), slideTo = nada akhir (opsional), delay = jeda mulai
function beep(freq, duration, type, volume, slideTo, delay) {
  if (muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime + (delay || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    gain.gain.setValueAtTime(volume || 0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + duration);
  } catch (e) {}
}

const sfx = {
  jump: () => beep(300, 0.18, "square", 0.06, 700),
  coin: () => {
    beep(880, 0.08, "square", 0.05);
    beep(1320, 0.12, "square", 0.05, null, 0.07);
  },
  hit: () => beep(220, 0.3, "sawtooth", 0.09, 50),
  power: () => {
    beep(500, 0.08, "square", 0.06);
    beep(750, 0.08, "square", 0.06, null, 0.08);
    beep(1000, 0.08, "square", 0.06, null, 0.16);
    beep(1500, 0.16, "square", 0.06, null, 0.24);
  },
  smash: () => beep(160, 0.15, "sawtooth", 0.08, 700),
  milestone: () => {
    beep(660, 0.08, "triangle", 0.08);
    beep(880, 0.08, "triangle", 0.08, null, 0.09);
    beep(1100, 0.14, "triangle", 0.08, null, 0.18);
  },
  over: () => {
    beep(400, 0.2, "triangle", 0.1, 300);
    beep(300, 0.2, "triangle", 0.1, 200, 0.2);
    beep(200, 0.5, "triangle", 0.1, 80, 0.4);
  },
};

function toggleMute() {
  muted = !muted;
  muteBtn.textContent = muted ? "Suara: OFF" : "Suara: ON";
  muteBtn.blur();
}
muteBtn.addEventListener("click", toggleMute);

// ----- Variabel game -----
let state = "ready";       // "ready" | "play" | "over"
let player, obstacles, coinList, powerups, clouds;
let speed, distance, coinCount, lives, hurtUntil, shieldUntil, magnetUntil, night;
let nextObstacle, nextCoin, nextPower, lastTime, frame, milestone;
let crashStart = 0;        // waktu robot mulai jatuh (animasi Game Over)
let smoke = [];            // partikel asap
let bubble = { text: "", until: 0 };   // gelembung ucapan robot
let overlayReady = true;   // layar Game Over/Mulai sudah boleh dipakai
let pendingText = "";      // teks Game Over yang menunggu animasi selesai

let best = 0;
try {
  best = Number(localStorage.getItem("robotrun_best")) || 0;
} catch (e) {}
bestEl.textContent = best;

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

// Posisi bintang untuk tampilan malam (dibuat sekali saja)
const stars = [];
for (let i = 0; i < 25; i++) stars.push({ x: rand(0, 800), y: rand(10, 160) });

// Campur dua warna [r,g,b]; t = 0 (warna a) sampai 1 (warna b)
function mixColor(a, b, t) {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return "rgb(" + c.join(",") + ")";
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Munculkan gelembung ucapan. force = true untuk menimpa gelembung yang sedang tampil
function say(text, ms, force) {
  const now = performance.now();
  if (!force && now < bubble.until) return;
  bubble = { text: text, until: now + (ms || 1400) };
}

// Komentar Game Over yang menyesuaikan skor
function scoreComment(score) {
  if (score < 50) return "Baru start udah tumbang";
  if (score < 150) return "Pemanasan dulu ya?";
  if (score < 300) return "Lumayan, tapi bisa lebih jauh";
  if (score < 500) return "Mulai jago nih";
  return "Kok jago, curiga pakai cheat";
}

function showLives() {
  livesEl.textContent = lives > 0 ? "♥".repeat(lives) : "-";
}

// ----- Mulai / reset -----
function resetGame() {
  player = { x: 60, w: 40, feet: GROUND, vy: 0, ducking: false };
  obstacles = [];
  coinList = [];
  powerups = [];
  clouds = [
    { x: 120, y: 50 },
    { x: 420, y: 80 },
    { x: 700, y: 40 },
  ];
  speed = START_SPEED;
  distance = 0;
  coinCount = 0;
  lives = START_LIVES;
  hurtUntil = 0;
  shieldUntil = 0;
  magnetUntil = 0;
  night = 0;
  nextObstacle = 500;
  nextCoin = 300;
  nextPower = 1500;
  frame = 0;
  milestone = 0;
  smoke = [];
  bubble = { text: "", until: 0 };

  scoreEl.textContent = 0;
  coinsEl.textContent = 0;
  showLives();
}

function startGame() {
  resetGame();
  state = "play";
  overlay.classList.add("hidden");
  lastTime = performance.now();
  say("Ayo lari!", 1200, true);
  requestAnimationFrame(loop);
}

function gameOver() {
  state = "over";
  sfx.over();
  const finalScore = Math.floor(distance);
  const newRecord = finalScore > best && finalScore > 0;
  if (finalScore > best) {
    best = finalScore;
    bestEl.textContent = best;
    try {
      localStorage.setItem("robotrun_best", best);
    } catch (e) {}
  }

  // Teks Game Over disiapkan sekarang, tapi baru ditampilkan setelah robot jatuh
  pendingText =
    scoreComment(finalScore) + "\n" +
    pick(FUNNY_MESSAGES) + "\n" +
    "Skor: " + finalScore + " m  |  Koin: " + coinCount + "  |  " +
    (newRecord ? "Rekor baru: " + best + " m!" : "Rekor: " + best + " m");

  // Mulai animasi robot jatuh dan berasap
  overlayReady = false;
  crashStart = performance.now();
  smoke = [];
  player.ducking = false;
  say("X_X", 1500, true);
  requestAnimationFrame(crashLoop);
}

function showGameOver() {
  overlayTitle.textContent = "Game Over";
  overlayText.textContent = pendingText;
  btn.textContent = "Retry";
  overlay.classList.remove("hidden");
  overlayReady = true;
  btn.focus();
}

// Animasi singkat: robot jatuh dan keluar asap, lalu layar Game Over muncul
function crashLoop() {
  if (state !== "over") return;
  const now = performance.now();

  // kalau robot sedang melompat saat tertabrak, biarkan jatuh ke tanah
  if (player.feet < GROUND) {
    player.vy += GRAVITY;
    player.feet = Math.min(player.feet + player.vy, GROUND);
  }

  // asap keluar dari robot
  if (now - crashStart > 250 && Math.random() < 0.5) {
    smoke.push({ x: player.x + 20 + rand(-10, 10), y: GROUND - 30, r: rand(6, 10), life: 1 });
  }
  smoke.forEach((s) => {
    s.y -= 1;
    s.x += rand(-0.3, 0.6);
    s.r += 0.25;
    s.life -= 0.015;
  });
  smoke = smoke.filter((s) => s.life > 0);

  draw();
  if (now - crashStart >= 1300) showGameOver();
  else requestAnimationFrame(crashLoop);
}

// ----- Input -----
function playerHeight() {
  return player.ducking ? 26 : 48;
}

function onGround() {
  return player.feet >= GROUND;
}

function jump() {
  if (state === "play" && onGround()) {
    player.vy = JUMP_POWER;
    sfx.jump();
  }
}

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp") {
    e.preventDefault();
    if (state === "play") jump();
    else if (overlayReady && document.activeElement !== btn) startGame();
  }
  if (e.code === "KeyM") toggleMute();
  if (e.code === "ArrowDown") {
    e.preventDefault();
    player && (player.ducking = true);
  }
});

document.addEventListener("keyup", (e) => {
  if (e.code === "ArrowDown" && player) player.ducking = false;
});

canvas.addEventListener("pointerdown", jump);
btn.addEventListener("click", startGame);

// ----- Membuat rintangan & koin -----
function spawnObstacle() {
  const useDrone = distance > DRONE_FROM && Math.random() < 0.35;
  if (useDrone) {
    // Drone terbang setinggi kepala: harus merunduk
    obstacles.push({ type: "drone", x: canvas.width + 20, y: GROUND - 62, w: 44, h: 24 });
  } else {
    const h = rand(30, 52);
    obstacles.push({ type: "bug", x: canvas.width + 20, y: GROUND - h, w: rand(28, 40), h: h });
  }
}

function spawnCoin() {
  coinList.push({ x: canvas.width + 20, y: GROUND - rand(40, 130), r: 10 });
}

function spawnPower() {
  // Hati hanya muncul kalau nyawa belum penuh
  const types = lives < MAX_LIVES ? ["battery", "magnet", "heart"] : ["battery", "magnet"];
  const type = types[Math.floor(Math.random() * types.length)];
  powerups.push({ type: type, x: canvas.width + 20, y: GROUND - rand(50, 100), w: 26, h: 26 });
}

function collectPower(type, now) {
  sfx.power();
  if (type === "battery") {
    shieldUntil = now + SHIELD_TIME;
    say("Mode kebal ON!", 1500, true);
  } else if (type === "magnet") {
    magnetUntil = now + MAGNET_TIME;
    say("Koin, sini semua!", 1500, true);
  } else if (type === "heart" && lives < MAX_LIVES) {
    lives++;
    showLives();
    say("Nyawa nambah!", 1500, true);
  }
}

// ----- Tabrakan -----
function hit(a, b) {
  const m = 6; // margin supaya tabrakan terasa adil
  return (
    a.x + m < b.x + b.w &&
    a.x + a.w - m > b.x &&
    a.y + m < b.y + b.h &&
    a.y + a.h - m > b.y
  );
}

// ----- Update -----
function update(dt) {
  frame += dt;
  speed = Math.min(START_SPEED + distance / 150, MAX_SPEED);
  distance += (speed * dt) / 20;
  scoreEl.textContent = Math.floor(distance);

  // Siang dan malam bergantian (berubah pelan-pelan)
  const targetNight = Math.floor(distance / DAY_LENGTH) % 2 === 1 ? 1 : 0;
  night += (targetNight - night) * 0.02 * dt;

  // Bunyi tiap kelipatan 100 meter
  if (Math.floor(distance / 100) > milestone) {
    milestone++;
    sfx.milestone();
    say(pick(MILESTONE_LINES), 1800, true);
  }

  // Fisika pemain
  player.vy += GRAVITY * dt;
  player.feet += player.vy * dt;
  if (player.feet > GROUND) {
    player.feet = GROUND;
    player.vy = 0;
  }
  const pBox = {
    x: player.x,
    y: player.feet - playerHeight(),
    w: player.w,
    h: playerHeight(),
  };

  // Munculkan rintangan & koin
  nextObstacle -= speed * dt;
  if (nextObstacle <= 0) {
    spawnObstacle();
    nextObstacle = rand(380, 620) + speed * 12;
  }
  nextCoin -= speed * dt;
  if (nextCoin <= 0) {
    spawnCoin();
    nextCoin = rand(220, 480);
  }
  nextPower -= speed * dt;
  if (nextPower <= 0) {
    spawnPower();
    nextPower = rand(2200, 3600);
  }

  // Gerakkan rintangan
  const now = performance.now();
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.x -= speed * dt;
    if (o.x + o.w < 0) {
      obstacles.splice(i, 1);
    } else if (hit(pBox, o)) {
      if (now < shieldUntil) {
        // Perisai aktif: rintangan hancur, tidak kehilangan nyawa
        obstacles.splice(i, 1);
        sfx.smash();
        say(pick(SMASH_LINES), 900);
      } else if (now > hurtUntil) {
        obstacles.splice(i, 1);
        lives--;
        showLives();
        hurtUntil = now + 1500; // kebal sebentar
        sfx.hit();
        say(pick(HIT_LINES), 1300, true);
        if (lives <= 0) {
          gameOver();
          return;
        }
      }
    }
  }

  // Gerakkan koin
  for (let i = coinList.length - 1; i >= 0; i--) {
    const c = coinList[i];
    c.x -= speed * dt;
    // Magnet: koin di dekat robot tertarik otomatis
    if (now < magnetUntil) {
      const dx = player.x + player.w / 2 - c.x;
      const dy = pBox.y + pBox.h / 2 - c.y;
      const d = Math.hypot(dx, dy);
      if (d < 260 && d > 1) {
        const pull = speed + 6;
        c.x += (dx / d) * pull * dt;
        c.y += (dy / d) * pull * dt;
      }
    }
    const cBox = { x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 };
    if (c.x + c.r < 0) {
      coinList.splice(i, 1);
    } else if (hit(pBox, cBox)) {
      coinList.splice(i, 1);
      coinCount++;
      coinsEl.textContent = coinCount;
      sfx.coin();
      if (Math.random() < 0.25) say(pick(COIN_LINES), 1000);
    }
  }

  // Gerakkan power-up
  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    p.x -= speed * dt;
    if (p.x + p.w < 0) {
      powerups.splice(i, 1);
    } else if (hit(pBox, p)) {
      powerups.splice(i, 1);
      collectPower(p.type, now);
    }
  }

  // Awan
  clouds.forEach((c) => {
    c.x -= speed * dt * 0.2;
    if (c.x < -60) {
      c.x = canvas.width + 40;
      c.y = rand(30, 100);
    }
  });
}

// ----- Gambar -----
// Robot saat Game Over: mata X, antena patah, lalu rebah ke belakang
function drawCrashedPlayer(now) {
  const p = Math.min((now - crashStart) / 450, 1);
  ctx.save();
  ctx.translate(player.x + player.w / 2, player.feet - 20 * p);
  ctx.rotate((-p * Math.PI) / 2);
  // badan
  ctx.fillStyle = "#ff8fc7";
  ctx.fillRect(-20, -48, 40, 38);
  // visor dengan mata X
  ctx.fillStyle = "#3b1c5a";
  ctx.fillRect(2, -44, 14, 10);
  ctx.strokeStyle = "#ffd6f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, -42);
  ctx.lineTo(14, -36);
  ctx.moveTo(14, -42);
  ctx.lineTo(4, -36);
  ctx.stroke();
  // antena miring
  ctx.fillStyle = "#9333ea";
  ctx.fillRect(-8, -56, 3, 8);
  ctx.fillStyle = "#ffe066";
  ctx.fillRect(-10, -60, 7, 5);
  // kaki
  ctx.fillStyle = "#9333ea";
  ctx.fillRect(-14, -10, 10, 10);
  ctx.fillRect(4, -10, 10, 10);
  ctx.restore();
}

function drawPlayer() {
  if (state === "over") {
    drawCrashedPlayer(performance.now());
    return;
  }
  const h = playerHeight();
  const top = player.feet - h;
  const now = performance.now();

  // aura perisai (berkedip saat hampir habis)
  if (now < shieldUntil && (shieldUntil - now > 1500 || Math.floor(now / 120) % 2 === 0)) {
    ctx.strokeStyle = "#0d9488";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x + player.w / 2, top + h / 2, 38, 0, Math.PI * 2);
    ctx.stroke();
  }

  const blink = now < hurtUntil && Math.floor(now / 100) % 2 === 0;
  if (blink) return; // berkedip saat kebal setelah tertabrak

  // badan
  ctx.fillStyle = "#ff8fc7";
  ctx.fillRect(player.x, top, player.w, h - 10);
  // kepala/visor
  ctx.fillStyle = "#3b1c5a";
  ctx.fillRect(player.x + 22, top + 4, 14, 10);
  ctx.fillStyle = "#d0b8ff";
  ctx.fillRect(player.x + 28, top + 6, 6, 6);
  // antena
  if (!player.ducking) {
    ctx.fillStyle = "#9333ea";
    ctx.fillRect(player.x + 12, top - 8, 3, 8);
    ctx.fillStyle = "#ffe066";
    ctx.fillRect(player.x + 10, top - 12, 7, 5);
  }
  // kaki bergantian
  const step = onGround() && Math.floor(frame / 6) % 2 === 0;
  ctx.fillStyle = "#9333ea";
  ctx.fillRect(player.x + 6, player.feet - 10, 10, step ? 10 : 6);
  ctx.fillRect(player.x + 24, player.feet - 10, 10, step ? 6 : 10);
}

function drawObstacle(o) {
  if (o.type === "bug") {
    ctx.fillStyle = "#7e22ce";
    ctx.fillRect(o.x, o.y + 6, o.w, o.h - 6);
    ctx.fillStyle = "#c084fc";
    ctx.fillRect(o.x + 4, o.y, o.w - 8, 10);
    ctx.fillStyle = "#fff";
    ctx.fillRect(o.x + 6, o.y + 14, 6, 6);
    ctx.fillRect(o.x + o.w - 12, o.y + 14, 6, 6);
    // kaki
    ctx.fillStyle = "#d8b4fe";
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(o.x - 4, o.y + 14 + i * 10, 4, 3);
      ctx.fillRect(o.x + o.w, o.y + 14 + i * 10, 4, 3);
    }
  } else {
    // drone
    ctx.fillStyle = "#be185d";
    ctx.fillRect(o.x, o.y + 6, o.w, o.h - 6);
    ctx.fillStyle = "#ffe066";
    ctx.fillRect(o.x + o.w / 2 - 4, o.y + 12, 8, 8);
    ctx.fillStyle = "#c026d3";
    const wing = Math.floor(frame / 3) % 2 === 0 ? o.w : o.w - 16;
    ctx.fillRect(o.x + (o.w - wing) / 2, o.y, wing, 4);
  }
}

function drawPowerup(p) {
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  if (p.type === "battery") {
    ctx.fillStyle = "#14b8a6";
    ctx.fillRect(p.x, p.y + 4, 22, 18);
    ctx.fillRect(p.x + 22, p.y + 9, 4, 8);
    ctx.fillStyle = "#3b1c5a";
    ctx.font = "bold 16px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("+", p.x + 11, p.y + 19);
  } else if (p.type === "magnet") {
    ctx.strokeStyle = "#e11d74";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 9);
    ctx.lineTo(cx - 9, cy);
    ctx.arc(cx, cy, 9, Math.PI, 0, true);
    ctx.lineTo(cx + 9, cy - 9);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 12, cy - 12, 6, 4);
    ctx.fillRect(cx + 6, cy - 12, 6, 4);
  } else {
    ctx.fillStyle = "#ff3d7f";
    ctx.font = "bold 30px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("♥", cx, p.y + 26);
  }
}

function drawStatus(now) {
  ctx.font = "bold 14px Trebuchet MS, sans-serif";
  ctx.textAlign = "left";
  let y = 22;
  if (now < shieldUntil) {
    ctx.fillStyle = "#0d9488";
    ctx.fillText("Perisai " + Math.ceil((shieldUntil - now) / 1000) + " dtk", 12, y);
    y += 20;
  }
  if (now < magnetUntil) {
    ctx.fillStyle = "#e11d74";
    ctx.fillText("Magnet " + Math.ceil((magnetUntil - now) / 1000) + " dtk", 12, y);
  }
}

function drawSmoke() {
  smoke.forEach((s) => {
    ctx.globalAlpha = Math.max(s.life, 0) * 0.6;
    ctx.fillStyle = mixColor([150, 130, 170], [190, 170, 210], night);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawBubble(now) {
  if (now >= bubble.until) return;
  ctx.font = "bold 14px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  const w = ctx.measureText(bubble.text).width + 20;
  const h = 26;
  const robotTop = player.feet - playerHeight();
  const cx = player.x + player.w / 2;
  const bx = Math.max(4, Math.min(canvas.width - w - 4, cx - w / 2));
  // saat robot rebah (Game Over), gelembung diletakkan tepat di atas tubuhnya
  const by = state === "over" ? Math.max(4, player.feet - 78) : Math.max(4, robotTop - 48 - h);

  // kotak gelembung
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(bx, by, w, h);
  ctx.strokeStyle = "#3b1c5a";
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, w, h);

  // ekor gelembung mengarah ke robot
  const tx = Math.max(bx + 12, Math.min(bx + w - 12, cx));
  ctx.beginPath();
  ctx.moveTo(tx - 6, by + h);
  ctx.lineTo(tx + 6, by + h);
  ctx.lineTo(tx, by + h + 8);
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.stroke();

  // teks
  ctx.fillStyle = "#3b1c5a";
  ctx.fillText(bubble.text, bx + w / 2, by + 18);
}

function draw() {
  // langit: siang (terang) berubah ke malam (gelap)
  ctx.fillStyle = mixColor([255, 228, 241], [38, 18, 74], night);
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // bintang (muncul saat malam)
  ctx.globalAlpha = night;
  ctx.fillStyle = "#ffffff";
  stars.forEach((s) => ctx.fillRect(s.x, s.y, 2, 2));

  // bulan (malam) dan matahari (siang)
  ctx.fillStyle = "#fdf4ff";
  ctx.beginPath();
  ctx.arc(700, 60, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1 - night;
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(700, 60, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // awan
  ctx.fillStyle = mixColor([255, 255, 255], [74, 44, 128], night);
  clouds.forEach((c) => {
    ctx.fillRect(c.x, c.y, 50, 12);
    ctx.fillRect(c.x + 10, c.y - 8, 30, 10);
  });

  // tanah
  ctx.fillStyle = mixColor([91, 33, 140], [244, 208, 255], night);
  ctx.fillRect(0, GROUND, canvas.width, 4);
  ctx.fillStyle = mixColor([201, 160, 232], [112, 72, 170], night);
  const offset = (distance * 20) % 60;
  for (let x = -offset; x < canvas.width; x += 60) {
    ctx.fillRect(x, GROUND + 14, 20, 3);
    ctx.fillRect(x + 30, GROUND + 28, 12, 3);
  }

  // koin
  coinList.forEach((c) => {
    ctx.fillStyle = "#ffd60a";
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#b8860b";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  powerups.forEach(drawPowerup);
  obstacles.forEach(drawObstacle);
  drawPlayer();
  drawSmoke();
  drawStatus(performance.now());
  drawBubble(performance.now());
}

// ----- Loop utama -----
function loop(time) {
  if (state !== "play") return;
  const dt = Math.min((time - lastTime) / 16.67, 3); // 1 = 60 FPS
  lastTime = time;
  update(dt);
  if (state === "play") {
    draw();
    requestAnimationFrame(loop);
  } else {
    draw();
  }
}

// Tampilan awal sebelum game dimulai
resetGame();
draw();