const gameStage = document.getElementById("gameStage");
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("scoreText");
const hordeText = document.getElementById("hordeText");
const coinText = document.getElementById("coinText");
const buffText = document.getElementById("buffText");
const pauseBtn = document.getElementById("pauseBtn");
const pauseOverlay = document.getElementById("pauseOverlay");
const resumeBtn = document.getElementById("resumeBtn");
const pauseMenuBtn = document.getElementById("pauseMenuBtn");
const startScreen = document.getElementById("startScreen");
const playBtn = document.getElementById("playBtn");
const bestScoreText = document.getElementById("bestScoreText");
const bestHordeText = document.getElementById("bestHordeText");
const bestCoinText = document.getElementById("bestCoinText");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayDesc = document.getElementById("overlayDesc");
const startBtn = document.getElementById("startBtn");
const loadingAnim = document.getElementById("loadingAnim");
const loadingBarFill = document.getElementById("loadingBarFill");
const loadingPercent = document.getElementById("loadingPercent");

// 1. KONFIGURASI GAME (RESOLUSI TETAP 16:9 - 1600x900)
const CONFIG = {
  STAGE_W: 1600,
  STAGE_H: 900,
  // Karakter 4:5
  CHAR_W: 192,
  CHAR_H: 240,
  // Heart / Kurungan 1:1
  HEART_SIZE: 144,
  // Float Heart (Balon) 4:5
  FLOAT_HEART_W: 152,
  FLOAT_HEART_H: 190,
  // Mystery Box 1:1
  BOX_SIZE: 120,
  // Coin 1:1
  COIN_SIZE: 54,
  // Bird (4:3) & BirdSave (1:1)
  BIRD_W: 160,
  BIRD_H: 120,
  BIRD_SAVE_SIZE: 132,
  // Bomb 1:1
  BOMB_SIZE: 96,
  // Horse 1:1
  HORSE_SIZE: 176,
  // Danger 1:1
  DANGER_SIZE: 120,
  // Fire 1:1
  FIRE_SIZE: 180,
  // Explosion 1:1
  EXPLOSION_SIZE: 210,
  // Tile 1:1
  TILE_SIZE: 192,

  // Offset agar kaki karakter, kurungan, box, bomb, & kuda pas menempel di permukaan tile
  CHAR_GROUND_OFFSET: 28,
  HEART_GROUND_OFFSET: 22,
  BOX_GROUND_OFFSET: 16,
  BOMB_GROUND_OFFSET: 12,
  HORSE_GROUND_OFFSET: 18,

  GROUND_Y: 0, // Diatur otomatis saat resize
  LEADER_X: 0, // Diatur otomatis saat resize
  FOLLOWER_SPACING: 52,

 // Fisika & Variable Jump + Stagger (lompat 1 per 1)
  BASE_SPEED: 11.5,
  MAX_SPEED: 26,
  SPEED_SCORE_FACTOR: 0.0022,
  BIRD_DURATION_FRAMES: 480, // ~8 detik (60 FPS)
  BIRD_SLOW_FACTOR: 0.55,
  BIRD_SLOW_MIN_SPEED: 10.0,
  BOX_SCORE_STEP: 1200,
  BOMB_START_SCORE: 300,
  COIN_START_SCORE: 250,
  FLOAT_HEART_START_SCORE: 1000,
  HORSE_DANGER_FRAMES: 96,
  HORSE_SPAWN_COOLDOWN: 660,
  GRAVITY: 1.55,           // Gravitasi normal lebih cepat turun untuk tap pendek
  HOLD_GRAVITY_MULT: 0.20, // Saat ditahan, gravitasi lebih ringan (melayang)
  HOLD_BOOST: 0,           // Tanpa dorongan ekstra agar puncak lompat tetap di dalam layar
  JUMP_FORCE: -17,         // Loncatan awal pas untuk tap pendek
  MAX_HOLD_FRAMES: 16,     // Durasi maksimal tahan tombol untuk lompatan paling jauh
  TAKEOFF_FRAMES: 2,       // Durasi singkat jump-1 di tanah
  JUMP_STAGGER_FRAMES: 3,  // Jeda antar karakter saat melompat 1 per 1
  SCORE_RATE: 0.28,
};

function getCharGroundY() {
  return CONFIG.GROUND_Y - CONFIG.CHAR_H + CONFIG.CHAR_GROUND_OFFSET;
}

function getHeartGroundY() {
  return CONFIG.GROUND_Y - CONFIG.HEART_SIZE + CONFIG.HEART_GROUND_OFFSET;
}

function getBombGroundY() {
  return CONFIG.GROUND_Y - CONFIG.BOMB_SIZE + CONFIG.BOMB_GROUND_OFFSET;
}

function getBoxGroundY() {
  return CONFIG.GROUND_Y - CONFIG.BOX_SIZE + CONFIG.BOX_GROUND_OFFSET;
}

function getHorseGroundY() {
  return CONFIG.GROUND_Y - CONFIG.HORSE_SIZE + CONFIG.HORSE_GROUND_OFFSET;
}

function getFloatHeartBaseY() {
  return Math.max(40, CONFIG.GROUND_Y - CONFIG.FLOAT_HEART_H - 230);
}

function resizeCanvas() {
  if (canvas.width !== CONFIG.STAGE_W || canvas.height !== CONFIG.STAGE_H) {
    canvas.width = CONFIG.STAGE_W;
    canvas.height = CONFIG.STAGE_H;
  }

  CONFIG.GROUND_Y = CONFIG.STAGE_H - CONFIG.TILE_SIZE;
  CONFIG.LEADER_X = 520;

  const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
  const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const scale = Math.min(vw / CONFIG.STAGE_W, vh / CONFIG.STAGE_H);
  gameStage.style.transform = `translate(-50%, -50%) scale(${scale})`;

  for (let i = 0; i < tiles.length; i++) {
    tiles[i].y = CONFIG.GROUND_Y;
  }
  for (let i = 0; i < hearts.length; i++) {
    hearts[i].y = getHeartGroundY();
  }
  for (let i = 0; i < floatHearts.length; i++) {
    floatHearts[i].baseY = getFloatHeartBaseY();
    floatHearts[i].y = floatHearts[i].baseY;
  }
  for (let i = 0; i < boxes.length; i++) {
    boxes[i].y = getBoxGroundY();
  }
  for (let i = 0; i < bombs.length; i++) {
    bombs[i].y = getBombGroundY();
  }
  for (let i = 0; i < horses.length; i++) {
    horses[i].y = getHorseGroundY();
  }
  for (let i = 0; i < horde.length; i++) {
    if (gameState === "ready") {
      horde[i].x = CONFIG.LEADER_X;
    }
    if (horde[i].onGround) {
      horde[i].y = getCharGroundY();
    }
  }
  if (gameState === "ready" && tiles.length === 0) {
    fillIdleTilesToScreen();
  }
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("orientationchange", resizeCanvas);
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", resizeCanvas);
}

// 2. PRELOADER ASET GAMBAR
const assets = {
  run: [],
  jump: [],
  attack: [],
  heart: [],
  floatHeart: [],
  box: [],
  coin: null,
  bird: [],
  birdSave: [],
  bomb: [],
  horse: [],
  danger: [],
  fire: [],
  explosion: [],
  bg: [],
  tile: [],
};

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      console.warn("Gagal memuat gambar:", src);
      resolve(null);
    };
    img.src = src;
  });
}

async function loadAllAssets() {
  const tasks = [];

  for (let i = 1; i <= 8; i++) {
    tasks.push(loadImage(`assets/Characters/run-${i}.png`).then((img) => (assets.run[i - 1] = img)));
  }
  for (let i = 1; i <= 2; i++) {
    tasks.push(loadImage(`assets/Characters/jump-${i}.png`).then((img) => (assets.jump[i - 1] = img)));
  }
  for (let i = 1; i <= 6; i++) {
    tasks.push(loadImage(`assets/Characters/attack-${i}.png`).then((img) => (assets.attack[i - 1] = img)));
  }
  for (let i = 1; i <= 3; i++) {
    tasks.push(loadImage(`assets/Characters/heart-${i}.png`).then((img) => (assets.heart[i - 1] = img)));
  }
  for (let i = 1; i <= 7; i++) {
    tasks.push(loadImage(`assets/Characters/floatHeart-${i}.png`).then((img) => (assets.floatHeart[i - 1] = img)));
  }
  for (let i = 1; i <= 3; i++) {
    tasks.push(loadImage(`assets/objects/box-${i}.png`).then((img) => (assets.box[i - 1] = img)));
  }
  tasks.push(loadImage("assets/objects/coin.png").then((img) => (assets.coin = img)));
  for (let i = 1; i <= 7; i++) {
    tasks.push(loadImage(`assets/birds/bird-${i}.png`).then((img) => (assets.bird[i - 1] = img)));
  }
  for (let i = 1; i <= 8; i++) {
    tasks.push(loadImage(`assets/birds/birdSave-${i}.png`).then((img) => (assets.birdSave[i - 1] = img)));
  }
  for (let i = 1; i <= 4; i++) {
    tasks.push(loadImage(`assets/enemys/bomb-${i}.png`).then((img) => (assets.bomb[i - 1] = img)));
  }
  for (let i = 1; i <= 8; i++) {
    tasks.push(loadImage(`assets/enemys/horse-${i}.png`).then((img) => (assets.horse[i - 1] = img)));
  }
  for (let i = 1; i <= 3; i++) {
    tasks.push(loadImage(`assets/objects/danger-${i}.png`).then((img) => (assets.danger[i - 1] = img)));
  }
  for (let i = 1; i <= 3; i++) {
    tasks.push(loadImage(`assets/objects/fire-${i}.png`).then((img) => (assets.fire[i - 1] = img)));
  }
  for (let i = 1; i <= 5; i++) {
    tasks.push(loadImage(`assets/objects/explosion-${i}.png`).then((img) => (assets.explosion[i - 1] = img)));
  }
  for (let i = 1; i <= 5; i++) {
    tasks.push(loadImage(`assets/maps/bg-${i}.png`).then((img) => (assets.bg[i - 1] = img)));
  }
  for (let i = 1; i <= 3; i++) {
    tasks.push(loadImage(`assets/maps/tile-${i}.png`).then((img) => (assets.tile[i - 1] = img)));
  }

  let loadedCount = 0;
  const totalCount = tasks.length;
  const trackedTasks = tasks.map((task) =>
    task.then((res) => {
      loadedCount++;
      const pct = Math.round((loadedCount / totalCount) * 100);
      loadingBarFill.style.width = `${pct}%`;
      loadingPercent.textContent = `${pct}%`;
      return res;
    })
  );

  await Promise.all(trackedTasks);
}

// 2b. AUDIO MANAGER (BGM HTMLAudio + SFX Web Audio agar nol-delay di Android)
const audios = {};
let pendingHomeBgm = false;
let homeAudioUnlocked = false;

const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
const sfxBuffers = {};
const sfxVolumes = {
  bomb: 0.25,
  slash: 0.50,
  coin: 0.15,
  pause: 0.55,
  dangerHorse: 0.55,
  fire: 0.55,
};

function ensureAudioContext() {
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function loadSfxBuffer(name, src) {
  const ctxAudio = ensureAudioContext();
  if (!ctxAudio) return;
  fetch(src)
    .then((res) => res.arrayBuffer())
    .then((buf) => ctxAudio.decodeAudioData(buf))
    .then((decoded) => {
      sfxBuffers[name] = decoded;
    })
    .catch(() => {});
}

function createAudio(src, { loop = false, volume = 0.6, preload = "auto" } = {}) {
  const audio = new Audio(src);
  audio.preload = preload;
  audio.loop = loop;
  audio.volume = volume;
  if (loop) {
    audio.addEventListener("ended", () => {
      if (audio.loop) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    });
  }
  return audio;
}

function initAudio() {
  // Prioritaskan preload home.mp3 terlebih dahulu agar cepat siap di menu awal
  audios.home = createAudio("assets/audios/home.mp3", { loop: true, volume: 0.45, preload: "auto" });
  audios.main = createAudio("assets/audios/main.mp3", { loop: true, volume: 0.55, preload: "metadata" });
  audios.walkHorse = createAudio("assets/audios/walkHorse.mp3", { loop: true, volume: 0.45, preload: "metadata" });
  audios.bomb = createAudio("assets/audios/bomb.mp3", { volume: sfxVolumes.bomb, preload: "metadata" });
  audios.slash = createAudio("assets/audios/slash.mp3", { volume: sfxVolumes.slash, preload: "metadata" });
  audios.coin = createAudio("assets/audios/coin.mp3", { volume: sfxVolumes.coin, preload: "metadata" });
  audios.pause = createAudio("assets/audios/pause.mp3", { volume: sfxVolumes.pause, preload: "metadata" });
  audios.dangerHorse = createAudio("assets/audios/dangerHorse.mp3", { volume: sfxVolumes.dangerHorse, preload: "metadata" });
  audios.fire = createAudio("assets/audios/fire.mp3", { volume: sfxVolumes.fire, preload: "metadata" });

  loadSfxBuffer("bomb", "assets/audios/bomb.mp3");
  loadSfxBuffer("slash", "assets/audios/slash.mp3");
  loadSfxBuffer("coin", "assets/audios/coin.mp3");
  loadSfxBuffer("pause", "assets/audios/pause.mp3");
  loadSfxBuffer("dangerHorse", "assets/audios/dangerHorse.mp3");
  loadSfxBuffer("fire", "assets/audios/fire.mp3");
}

function preloadGameplayBgms() {
  if (audios.main && audios.main.preload !== "auto") {
    audios.main.preload = "auto";
    audios.main.load();
  }
  if (audios.walkHorse && audios.walkHorse.preload !== "auto") {
    audios.walkHorse.preload = "auto";
    audios.walkHorse.load();
  }
}

function playBgm(name, restart = true) {
  const target = audios[name];
  const otherName = name === "home" ? "main" : "home";
  const other = audios[otherName];

  if (other && !other.paused) {
    other.pause();
    other.currentTime = 0;
  }
  if (!target) return;

  if (restart) {
    target.currentTime = 0;
  }
  target
    .play()
    .then(() => {
      if (name === "home") {
        pendingHomeBgm = false;
        homeAudioUnlocked = true;
      }
    })
    .catch(() => {
      if (name === "home") pendingHomeBgm = true;
    });
}

function stopWalkHorseAudio() {
  if (audios.walkHorse && !audios.walkHorse.paused) {
    audios.walkHorse.pause();
    audios.walkHorse.currentTime = 0;
  }
}

function updateWalkHorseAudio() {
  const walkHorse = audios.walkHorse;
  if (!walkHorse) return;

  const shouldPlay = gameState === "playing" && horses.length > 0;
  if (shouldPlay) {
    if (walkHorse.paused) {
      walkHorse.play().catch(() => {});
    }
  } else if (!walkHorse.paused) {
    walkHorse.pause();
  }
}

function stopGameplayAudio() {
  if (audios.main && !audios.main.paused) {
    audios.main.pause();
    audios.main.currentTime = 0;
  }
  stopWalkHorseAudio();
}

function playSfx(name) {
  const ctxAudio = ensureAudioContext();
  const buffer = sfxBuffers[name];
  if (ctxAudio && buffer) {
    const source = ctxAudio.createBufferSource();
    source.buffer = buffer;
    const gain = ctxAudio.createGain();
    gain.gain.value = sfxVolumes[name] ?? 0.5;
    source.connect(gain);
    gain.connect(ctxAudio.destination);
    source.start(0);
    return;
  }

  const base = audios[name];
  if (!base) return;
  const sfx = base.cloneNode();
  sfx.volume = base.volume;
  sfx.play().catch(() => {});
}

function unlockHomeBgmOnGesture(e) {
  ensureAudioContext();

  // Jika user tap saat masih loading, buka kunci elemen audio home diam-diam
  if (!homeAudioUnlocked && audios.home && gameState === "loading") {
    audios.home.muted = true;
    audios.home
      .play()
      .then(() => {
        audios.home.pause();
        audios.home.currentTime = 0;
        audios.home.muted = false;
        homeAudioUnlocked = true;
      })
      .catch(() => {
        audios.home.muted = false;
      });
    return;
  }

  if (!pendingHomeBgm || gameState !== "ready") return;
  if (e.type === "keydown" && (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW")) {
    return;
  }
  if (e.target && e.target.id === "playBtn") {
    return;
  }
  playBgm("home", false);
}

window.addEventListener("pointerdown", unlockHomeBgmOnGesture);
window.addEventListener("touchend", unlockHomeBgmOnGesture);
window.addEventListener("click", unlockHomeBgmOnGesture);
window.addEventListener("keydown", unlockHomeBgmOnGesture);

// 3. LOGIKA PROGRESI MAP BERDASARKAN SKOR (PER KELIPATAN 500)
function getStageConfig(score) {
  if (score < 500) return { bg: 1, tile: 1 };
  if (score < 1000) return { bg: 2, tile: 1 };
  if (score < 1500) return { bg: 3, tile: 2 };
  if (score < 2000) return { bg: 4, tile: 3 };
  if (score < 2500) return { bg: 5, tile: 3 };

  // Mulai 2500 ke atas: kelipatan 500 looping dari bg-3 -> bg-4 -> bg-5
  const loopIndex = Math.floor((score - 2500) / 500) % 3;
  if (loopIndex === 0) return { bg: 3, tile: 2 };
  if (loopIndex === 1) return { bg: 4, tile: 3 };
  return { bg: 5, tile: 3 };
}

// 4. STATE GAME & ENTITAS
let gameState = "loading"; // 'loading' | 'ready' | 'playing' | 'paused' | 'gameover'
let score = 0;
let coinCount = 0;
let gameSpeed = CONFIG.BASE_SPEED;
let nextCharId = 1;
let isJumpHeld = false;
let activeJumpCommand = null;

let horde = [];
let tiles = [];
let hearts = [];
let floatHearts = [];
let boxes = [];
let coins = [];
let bombs = [];
let horses = [];
let dangers = [];
let fires = [];
let explosions = [];
let activeBird = null;

// State Background Parallax & Crossfade
let bgScrollX = 0;
let currentBgIndex = 1;
let prevBgIndex = 1;
let bgFadeAlpha = 1;

// Generator Lantai, Lubang, Heart, Box, Coin, & Bomb
let nextTileX = 0;
let solidRemaining = 10;
let gapRemaining = 0;
let tilesSinceLastHeart = 0;
let tilesSinceLastFloatHeart = 0;
let tilesSinceLastBomb = 0;
let bombRunRemaining = 0;
let solidTilesSinceGap = 0;
let totalTilesSpawned = 0;
let nextBoxScore = CONFIG.BOX_SCORE_STEP;
let pendingBoxSpawns = 0;
let coinCooldownTiles = 0;
let noBombTilesRemaining = 0;
let horseSpawnTimer = 360;

const RECORDS_STORAGE_KEY = "knightRunnerRecords";
let records = {
  bestScore: 0,
  bestHorde: 0,
  bestCoins: 0,
};
let runMaxHorde = 1;

function loadRecords() {
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      records.bestScore = Number(parsed.bestScore) || 0;
      records.bestHorde = Number(parsed.bestHorde) || 0;
      records.bestCoins = Number(parsed.bestCoins) || 0;
    }
  } catch (e) {
    // Abaikan jika localStorage tidak tersedia
  }
  updateRecordsDisplay();
}

function saveRecords() {
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch (e) {
    // Abaikan jika localStorage diblokir
  }
}

function updateRecordsDisplay() {
  bestScoreText.textContent = records.bestScore;
  bestHordeText.textContent = records.bestHorde;
  bestCoinText.textContent = records.bestCoins;
}

function syncRunRecords() {
  if (horde.length > runMaxHorde) {
    runMaxHorde = horde.length;
  }
  const currentScore = Math.floor(score);
  if (currentScore > records.bestScore) records.bestScore = currentScore;
  if (runMaxHorde > records.bestHorde) records.bestHorde = runMaxHorde;
  if (coinCount > records.bestCoins) records.bestCoins = coinCount;
}

window.addEventListener("beforeunload", saveRecords);

function createCharacter(x, y, isNewFollower = false) {
  return {
    id: nextCharId++,
    x,
    y,
    w: CONFIG.CHAR_W,
    h: CONFIG.CHAR_H,
    vy: 0,
    onGround: true,

    // Antrean lompat 1 per 1
    jumpQueue: [],
    currentJumpCmd: null,
    jumpHoldElapsed: 0,
    jumpCutApplied: false,
    takeoffTimer: 0, // > 0 artinya pose jump-1 di tanah

    // Animasi attack
    isAttacking: false,
    attackFrame: 0,
    attackTimer: 0,

    // Animasi lari
    runFrame: isNewFollower ? Math.floor(Math.random() * 8) : 0,
    runTimer: 0,
  };
}

function fillIdleTilesToScreen() {
  tiles = [];
  nextTileX = 0;
  while (nextTileX < canvas.width + CONFIG.TILE_SIZE * 2) {
    tiles.push({
      x: nextTileX,
      y: CONFIG.GROUND_Y,
      size: CONFIG.TILE_SIZE,
      tileIndex: 1,
    });
    nextTileX += CONFIG.TILE_SIZE;
  }
}

function resetGame(isIdlePreview = false) {
  score = 0;
  coinCount = 0;
  runMaxHorde = 1;
  gameSpeed = CONFIG.BASE_SPEED;
  nextCharId = 1;
  isJumpHeld = false;
  activeJumpCommand = null;

  horde = [createCharacter(CONFIG.LEADER_X, getCharGroundY())];
  tiles = [];
  hearts = [];
  floatHearts = [];
  boxes = [];
  coins = [];
  bombs = [];
  horses = [];
  dangers = [];
  fires = [];
  explosions = [];
  activeBird = null;

  bgScrollX = 0;
  currentBgIndex = 1;
  prevBgIndex = 1;
  bgFadeAlpha = 1;

  nextTileX = 0;
  solidRemaining = 10;
  gapRemaining = 0;
  tilesSinceLastHeart = 0;
  tilesSinceLastFloatHeart = 0;
  tilesSinceLastBomb = 0;
  bombRunRemaining = 0;
  solidTilesSinceGap = 0;
  totalTilesSpawned = 0;
  nextBoxScore = CONFIG.BOX_SCORE_STEP;
  pendingBoxSpawns = 0;
  coinCooldownTiles = 0;
  noBombTilesRemaining = 0;
  horseSpawnTimer = 360;

  if (isIdlePreview) {
    fillIdleTilesToScreen();
  } else {
    fillTilesToScreen();
  }
  updateHUD();
}

// 5. GENERATOR TILE (LANTAI BERLUBANG), HEART, BOX, COIN, & BOMB
function spawnCoinPattern(pattern, tileX) {
  const s = CONFIG.COIN_SIZE;
  const lowY = CONFIG.GROUND_Y - s - 26;

  if (pattern === "straight_low") {
    for (let k = 0; k < 4; k++) {
      coins.push({ x: tileX + 24 + k * 76, y: lowY, size: s, spinAngle: k * 0.45 });
    }
  } else if (pattern === "straight_high") {
    const highY = Math.max(45, CONFIG.GROUND_Y - 320);
    for (let k = 0; k < 4; k++) {
      coins.push({ x: tileX + 24 + k * 76, y: highY, size: s, spinAngle: k * 0.45 });
    }
  } else if (pattern === "arc_bomb") {
    const cx = tileX + CONFIG.TILE_SIZE / 2;
    const count = 5;
    for (let k = 0; k < count; k++) {
      const t = k / (count - 1);
      const dx = (t - 0.5) * 300;
      const theta = (0.15 + t * 0.7) * Math.PI;
      coins.push({
        x: cx + dx - s / 2,
        y: Math.max(45, lowY - Math.sin(theta) * 215),
        size: s,
        spinAngle: k * 0.45,
      });
    }
  } else if (pattern === "roller_coaster") {
    const count = 7;
    const midY = Math.max(120, CONFIG.GROUND_Y - 215);
    const amp = 95;
    for (let k = 0; k < count; k++) {
      const phase = (k / (count - 1)) * Math.PI * 2;
      coins.push({
        x: tileX + 16 + k * 74,
        y: Math.max(45, midY - Math.sin(phase) * amp),
        size: s,
        spinAngle: k * 0.45,
      });
    }
  }
}

function fillTilesToScreen() {
  const stage = getStageConfig(Math.floor(score));
  const keepGroundSolid = dangers.length > 0 || horses.length > 0;

  while (nextTileX < canvas.width + CONFIG.TILE_SIZE * 3) {
    if (keepGroundSolid) {
      gapRemaining = 0;
    }

    if (gapRemaining > 0) {
      gapRemaining--;
      tilesSinceLastHeart++;
      tilesSinceLastFloatHeart++;
      tilesSinceLastBomb++;
      if (coinCooldownTiles > 0) coinCooldownTiles--;
      if (noBombTilesRemaining > 0) noBombTilesRemaining--;
      solidTilesSinceGap = 0;
      bombRunRemaining = 0;
    } else {
      tiles.push({
        x: nextTileX,
        y: CONFIG.GROUND_Y,
        size: CONFIG.TILE_SIZE,
        tileIndex: stage.tile,
      });

      totalTilesSpawned++;
      tilesSinceLastHeart++;
      tilesSinceLastFloatHeart++;
      tilesSinceLastBomb++;
      if (coinCooldownTiles > 0) coinCooldownTiles--;
      if (noBombTilesRemaining > 0) noBombTilesRemaining--;

      let spawnedHeartThisTile = false;
      let spawnedBoxThisTile = false;
      let spawnedBombThisTile = false;

      // Spawn heart di atas tile (sedikit turun agar tidak mengambang)
      if (bombRunRemaining === 0 && solidRemaining > 1 && tilesSinceLastHeart >= 5 && Math.random() < 0.35) {
        hearts.push({
          x: nextTileX + (CONFIG.TILE_SIZE - CONFIG.HEART_SIZE) / 2,
          y: getHeartGroundY(),
          size: CONFIG.HEART_SIZE,
          frame: 0,
          timer: 0,
          triggeredIds: new Set(),
        });
        tilesSinceLastHeart = 0;
        spawnedHeartThisTile = true;
      }

      // Spawn mystery box setiap kelipatan skor 1500
      if (
        !spawnedHeartThisTile &&
        bombRunRemaining === 0 &&
        pendingBoxSpawns > 0 &&
        solidRemaining > 1 &&
        solidTilesSinceGap >= 1
      ) {
        boxes.push({
          x: nextTileX + (CONFIG.TILE_SIZE - CONFIG.BOX_SIZE) / 2,
          y: getBoxGroundY(),
          size: CONFIG.BOX_SIZE,
          frame: 0,
          timer: 0,
        });
        pendingBoxSpawns--;
        spawnedBoxThisTile = true;
      }

      // Spawn bomb di atas tile (mulai skor 500, tunggal atau berjejer 2-3 tile)
      if (
        score >= CONFIG.BOMB_START_SCORE &&
        !spawnedHeartThisTile &&
        !spawnedBoxThisTile &&
        noBombTilesRemaining <= 0 &&
        totalTilesSpawned > 6 &&
        solidRemaining > 1 &&
        solidTilesSinceGap >= 1
      ) {
        if (bombRunRemaining > 0) {
          bombs.push({
            x: nextTileX + (CONFIG.TILE_SIZE - CONFIG.BOMB_SIZE) / 2,
            y: getBombGroundY(),
            size: CONFIG.BOMB_SIZE,
            frame: 0,
            timer: 0,
          });
          bombRunRemaining--;
          tilesSinceLastBomb = 0;
          spawnedBombThisTile = true;
        } else if (tilesSinceLastBomb >= 4 && Math.random() < 0.38) {
          bombs.push({
            x: nextTileX + (CONFIG.TILE_SIZE - CONFIG.BOMB_SIZE) / 2,
            y: getBombGroundY(),
            size: CONFIG.BOMB_SIZE,
            frame: 0,
            timer: 0,
          });
          tilesSinceLastBomb = 0;
          spawnedBombThisTile = true;

          // Peluang membuat bomb berjejer (sisakan minimal 1 tile aman sebelum jurang)
          const maxAdditional = Math.max(0, Math.min(solidRemaining - 2, gameSpeed >= 14.5 ? 2 : 1));
          if (maxAdditional >= 1 && Math.random() < 0.55) {
            bombRunRemaining = maxAdditional >= 2 && Math.random() < 0.4 ? 2 : 1;
          } else if (score >= CONFIG.COIN_START_SCORE && coinCooldownTiles <= 0 && Math.random() < 0.65) {
            // Bom tunggal -> bentuk koin setengah lingkaran di atas bom
            spawnCoinPattern("arc_bomb", nextTileX);
            coinCooldownTiles = 4;
          }
        }
      }

      // Spawn pola coin lainnya (mulai skor 500: lurus bawah, lurus atas, roller coaster)
      if (
        score >= CONFIG.COIN_START_SCORE &&
        !spawnedHeartThisTile &&
        !spawnedBoxThisTile &&
        !spawnedBombThisTile &&
        bombRunRemaining === 0 &&
        coinCooldownTiles <= 0 &&
        totalTilesSpawned > 3 &&
        Math.random() < 0.45
      ) {
        if (solidRemaining >= 2 && Math.random() < 0.38) {
          spawnCoinPattern("straight_low", nextTileX);
          noBombTilesRemaining = 2;
          coinCooldownTiles = 4;
        } else if (Math.random() < 0.5) {
          spawnCoinPattern("straight_high", nextTileX);
          coinCooldownTiles = 4;
        } else {
          spawnCoinPattern("roller_coaster", nextTileX);
          coinCooldownTiles = 5;
        }
      }

      // Spawn floatHeart di udara (mulai skor 1000)
      if (
        score >= CONFIG.FLOAT_HEART_START_SCORE &&
        tilesSinceLastFloatHeart >= 12 &&
        totalTilesSpawned > 8 &&
        Math.random() < 0.3
      ) {
        const baseY = getFloatHeartBaseY();
        floatHearts.push({
          x: nextTileX + (CONFIG.TILE_SIZE - CONFIG.FLOAT_HEART_W) / 2,
          baseY,
          y: baseY,
          w: CONFIG.FLOAT_HEART_W,
          h: CONFIG.FLOAT_HEART_H,
          frame: 0,
          timer: 0,
          bobTimer: Math.random() * Math.PI * 2,
          triggeredIds: new Set(),
        });
        tilesSinceLastFloatHeart = 0;
      }

      solidTilesSinceGap++;
      solidRemaining--;
      if (solidRemaining <= 0) {
        if (keepGroundSolid) {
          gapRemaining = 0;
          solidRemaining = 4;
        } else {
          gapRemaining = Math.random() < 0.5 ? 1 : 2;
          solidRemaining = 3 + Math.floor(Math.random() * 5);
        }
        bombRunRemaining = 0;
      }
    }

    nextTileX += CONFIG.TILE_SIZE;
  }
}

// 6. KONTROL LOMPAT 1 PER 1 (TEKAN LAMA / PENDEK)
function startCharacterJump(char, cmd) {
  if (!char.onGround || char.takeoffTimer > 0) return;
  char.takeoffTimer = CONFIG.TAKEOFF_FRAMES;
  char.currentJumpCmd = cmd;
  char.jumpHoldElapsed = 0;
  char.jumpCutApplied = false;
}

function handleJumpStart() {
  if (gameState !== "playing" || horde.length === 0) return;
  isJumpHeld = true;

  // Buat 1 perintah lompat yang merekam seberapa lama tombol ditahan
  const cmd = {
    holdFrames: 0,
    released: false,
  };
  activeJumpCommand = cmd;

  // Leader lompat langsung (delay 0), pasukan di belakang menyusul 1 per 1
  for (let i = 0; i < horde.length; i++) {
    const delay = i * CONFIG.JUMP_STAGGER_FRAMES;
    if (delay === 0) {
      startCharacterJump(horde[i], cmd);
    } else {
      horde[i].jumpQueue.push({ delay, cmd });
    }
  }
}

function handleJumpEnd() {
  isJumpHeld = false;
  if (activeJumpCommand) {
    activeJumpCommand.released = true;
    activeJumpCommand = null;
  }
}

window.addEventListener("keydown", (e) => {
  if (e.code === "Escape" || e.code === "KeyP") {
    if (!e.repeat && (gameState === "playing" || gameState === "paused")) {
      e.preventDefault();
      togglePause();
    }
    return;
  }

  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    e.preventDefault();
    if (e.repeat) return;

    if (gameState === "ready") {
      startGame();
    } else if (gameState === "gameover") {
      playSfx("pause");
      showStartScreen();
    } else if (gameState === "playing") {
      handleJumpStart();
    }
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    handleJumpEnd();
  }
});

window.addEventListener("pointerdown", (e) => {
  if (e.target && e.target.closest("button")) return;
  if (gameState === "playing") {
    e.preventDefault();
    handleJumpStart();
  }
});

window.addEventListener("pointerup", () => {
  if (isJumpHeld) handleJumpEnd();
});

window.addEventListener("pointercancel", () => {
  if (isJumpHeld) handleJumpEnd();
});

window.addEventListener("blur", () => {
  if (isJumpHeld) handleJumpEnd();
});

startBtn.addEventListener("click", () => {
  if (gameState === "gameover") {
    playSfx("pause");
    showStartScreen();
    return;
  }
  startGame();
});

playBtn.addEventListener("click", () => {
  startGame();
});

pauseBtn.addEventListener("pointerdown", (e) => {
  e.stopPropagation();
});

pauseBtn.addEventListener("click", () => {
  togglePause();
});

resumeBtn.addEventListener("click", () => {
  resumeGame();
});

pauseMenuBtn.addEventListener("click", () => {
  playSfx("pause");
  showStartScreen();
});

let gameOverAnimId = null;

function stopGameOverCountAnimation() {
  if (gameOverAnimId !== null) {
    cancelAnimationFrame(gameOverAnimId);
    gameOverAnimId = null;
  }
}

function showStartScreen() {
  stopGameOverCountAnimation();
  stopGameplayAudio();
  resetGame(true);
  gameState = "ready";
  updateRecordsDisplay();
  pauseBtn.classList.add("hidden");
  pauseBtn.textContent = "Pause";
  pauseOverlay.classList.add("hidden");
  loadingAnim.classList.add("hidden");
  overlay.classList.remove("loading-mode");
  overlay.classList.add("hidden");
  startScreen.classList.remove("hidden");
  playBgm("home", true);
  preloadGameplayBgms();
}

function startGame() {
  stopGameOverCountAnimation();
  resetGame(false);
  gameState = "playing";
  lastTime = 0;
  startScreen.classList.add("hidden");
  overlay.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  pauseBtn.textContent = "Pause";
  pauseBtn.classList.remove("hidden");
  playBgm("main", true);
}

function pauseGame() {
  if (gameState !== "playing") return;
  gameState = "paused";
  isJumpHeld = false;
  activeJumpCommand = null;
  if (audios.main && !audios.main.paused) {
    audios.main.pause();
  }
  updateWalkHorseAudio();
  playSfx("pause");
  pauseBtn.textContent = "Lanjut";
  pauseOverlay.classList.remove("hidden");
}

function resumeGame() {
  if (gameState !== "paused") return;
  gameState = "playing";
  lastTime = 0;
  playSfx("pause");
  playBgm("main", false);
  updateWalkHorseAudio();
  pauseBtn.textContent = "Pause";
  pauseOverlay.classList.add("hidden");
}

function togglePause() {
  if (gameState === "playing") {
    pauseGame();
  } else if (gameState === "paused") {
    resumeGame();
  }
}

function gameOver() {
  gameState = "gameover";
  isJumpHeld = false;
  activeJumpCommand = null;
  activeBird = null;
  stopWalkHorseAudio();
  pauseBtn.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  syncRunRecords();
  saveRecords();
  updateRecordsDisplay();
  updateHUD();

  const finalScore = Math.floor(score);
  const finalCoins = coinCount;

  overlayTitle.textContent = "Game Over";
  overlayDesc.innerHTML =
    'Skor: <strong id="goScore">0</strong> &nbsp;|&nbsp; Koin: <strong id="goCoins">0</strong>';
  loadingAnim.classList.add("hidden");
  overlay.classList.remove("loading-mode");
  startBtn.textContent = "Main Lagi";
  startBtn.classList.remove("hidden");
  overlay.classList.remove("hidden");

  stopGameOverCountAnimation();
  const goScoreEl = document.getElementById("goScore");
  const goCoinsEl = document.getElementById("goCoins");
  const duration = 900;
  const startTime = performance.now();

  function animateCount(now) {
    if (gameState !== "gameover") return;
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    goScoreEl.textContent = Math.floor(finalScore * eased);
    goCoinsEl.textContent = Math.floor(finalCoins * eased);

    if (progress < 1) {
      gameOverAnimId = requestAnimationFrame(animateCount);
    } else {
      goScoreEl.textContent = finalScore;
      goCoinsEl.textContent = finalCoins;
      gameOverAnimId = null;
    }
  }

  gameOverAnimId = requestAnimationFrame(animateCount);
}

// 7. UPDATE LOGIC (PER FRAME)
function hasGroundBelow(char) {
  const footLeft = char.x + char.w * 0.28;
  const footRight = char.x + char.w * 0.72;

  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (footRight > t.x && footLeft < t.x + t.size) {
      return true;
    }
  }
  return false;
}

function updateExplosions(dt, scrollWorld) {
  for (let i = explosions.length - 1; i >= 0; i--) {
    const ex = explosions[i];
    if (scrollWorld) {
      ex.x -= gameSpeed * dt;
    }
    ex.timer += dt;
    if (ex.timer >= 4) {
      ex.timer = 0;
      ex.frame++;
      if (ex.frame >= 5) {
        explosions.splice(i, 1);
      }
    }
  }
}

function updateFires(dt, scrollWorld) {
  for (let i = fires.length - 1; i >= 0; i--) {
    const f = fires[i];
    if (scrollWorld) {
      f.x -= gameSpeed * dt;
    }
    f.elapsed += dt;
    f.timer += dt;
    if (f.timer >= 4) {
      f.timer = 0;
      f.frame = (f.frame + 1) % 3;
    }

    const fadeStart = f.duration * 0.45;
    if (f.elapsed > fadeStart) {
      f.alpha = Math.max(0, 1 - (f.elapsed - fadeStart) / (f.duration - fadeStart));
    }

    if (f.elapsed >= f.duration) {
      fires.splice(i, 1);
    }
  }
}

function update(dt) {
  if (gameState !== "playing") {
    if (gameState === "ready" && horde.length > 0) {
      // Karakter berlari di tempat sambil background & tile bergulir pelan agar hidup
      const idleScrollSpeed = 5.5;
      bgScrollX += idleScrollSpeed * 0.35 * dt;
      for (let i = 0; i < tiles.length; i++) {
        tiles[i].x -= idleScrollSpeed * dt;
      }
      while (tiles.length > 0 && tiles[0].x + tiles[0].size <= 0) {
        const first = tiles.shift();
        const last = tiles[tiles.length - 1];
        first.x = last.x + last.size;
        tiles.push(first);
      }

      const leader = horde[0];
      leader.runTimer += dt;
      if (leader.runTimer >= 4.2) {
        leader.runTimer = 0;
        leader.runFrame = (leader.runFrame + 1) % 8;
      }
    } else if (gameState === "gameover") {
      updateExplosions(dt, false);
      updateFires(dt, false);
    }
    return;
  }

  // Catat durasi tahan tombol untuk perintah lompat aktif
  if (isJumpHeld && activeJumpCommand && !activeJumpCommand.released) {
    activeJumpCommand.holdFrames = Math.min(
      CONFIG.MAX_HOLD_FRAMES + CONFIG.TAKEOFF_FRAMES,
      activeJumpCommand.holdFrames + dt
    );
  }

  // 1. Update skor & kecepatan (birdSave memperlambat tempo dunia, skor tetap sesuai kecepatan normal)
  const normalSpeed = Math.min(
    CONFIG.MAX_SPEED,
    CONFIG.BASE_SPEED + score * CONFIG.SPEED_SCORE_FACTOR
  );
  const scoreTempoMult = normalSpeed / CONFIG.BASE_SPEED;
  score += CONFIG.SCORE_RATE * scoreTempoMult * dt;

  while (score >= nextBoxScore) {
    pendingBoxSpawns++;
    nextBoxScore += CONFIG.BOX_SCORE_STEP;
  }

  if (activeBird && activeBird.type === "birdSave") {
    gameSpeed = Math.max(CONFIG.BIRD_SLOW_MIN_SPEED, normalSpeed * CONFIG.BIRD_SLOW_FACTOR);
  } else {
    gameSpeed = normalSpeed;
  }
  const tempoMult = gameSpeed / CONFIG.BASE_SPEED;

  // 2. Cek perubahan Background (Stage)
  const stage = getStageConfig(Math.floor(score));
  if (stage.bg !== currentBgIndex) {
    prevBgIndex = currentBgIndex;
    currentBgIndex = stage.bg;
    bgFadeAlpha = 0;
  }
  if (bgFadeAlpha < 1) {
    bgFadeAlpha = Math.min(1, bgFadeAlpha + 0.02 * dt);
  }

  bgScrollX += gameSpeed * 0.35 * dt;

  // 3. Geser tile & buat tile baru
  for (let i = tiles.length - 1; i >= 0; i--) {
    tiles[i].x -= gameSpeed * dt;
    if (tiles[i].x + tiles[i].size < -CONFIG.TILE_SIZE) {
      tiles.splice(i, 1);
    }
  }
  nextTileX -= gameSpeed * dt;
  fillTilesToScreen();

  // 4. Geser & animasikan Heart
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i];
    h.x -= gameSpeed * dt;
    h.timer += dt;
    if (h.timer >= 10) {
      h.timer = 0;
      h.frame = (h.frame + 1) % 3;
    }
    if (h.x + h.size < -CONFIG.HEART_SIZE) {
      hearts.splice(i, 1);
    }
  }

  // 4a. Geser & animasikan FloatHeart (floatHeart-1 s/d floatHeart-7)
  for (let i = floatHearts.length - 1; i >= 0; i--) {
    const fh = floatHearts[i];
    fh.x -= gameSpeed * dt;
    fh.bobTimer += 0.08 * dt;
    fh.y = fh.baseY + Math.sin(fh.bobTimer) * 10;
    fh.timer += dt;
    if (fh.timer >= 6) {
      fh.timer = 0;
      fh.frame = (fh.frame + 1) % 7;
    }
    if (fh.x + fh.w < -CONFIG.FLOAT_HEART_W) {
      floatHearts.splice(i, 1);
    }
  }

  // 4b. Geser & animasikan Mystery Box (box-1 s/d box-3)
  for (let i = boxes.length - 1; i >= 0; i--) {
    const bx = boxes[i];
    bx.x -= gameSpeed * dt;
    bx.timer += dt;
    if (bx.timer >= 10) {
      bx.timer = 0;
      bx.frame = (bx.frame + 1) % 3;
    }
    if (bx.x + bx.size < -CONFIG.BOX_SIZE) {
      boxes.splice(i, 1);
    }
  }

  // 4c. Geser & putar Coin
  for (let i = coins.length - 1; i >= 0; i--) {
    const cn = coins[i];
    cn.x -= gameSpeed * dt;
    cn.spinAngle = (cn.spinAngle || 0) + 0.14 * dt;
    if (cn.x + cn.size < -CONFIG.COIN_SIZE) {
      coins.splice(i, 1);
    }
  }

  // 4d. Geser & animasikan Bomb idle (bomb-1 s/d bomb-4)
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i];
    b.x -= gameSpeed * dt;
    b.timer += dt;
    if (b.timer >= 7) {
      b.timer = 0;
      b.frame = (b.frame + 1) % 4;
    }
    if (b.x + b.size < -CONFIG.BOMB_SIZE) {
      bombs.splice(i, 1);
    }
  }

  // 4e. Geser & animasikan Explosion (explosion-1 s/d explosion-5)
  updateExplosions(dt, true);

  // 4f. Spawn & update Danger -> Horse (khusus BG-4 & BG-5)
  if (stage.bg === 4 || stage.bg === 5) {
    if (dangers.length === 0 && horses.length === 0) {
      horseSpawnTimer -= dt;
      if (horseSpawnTimer <= 0) {
        dangers.push({
          x: CONFIG.STAGE_W - CONFIG.DANGER_SIZE - 44,
          y: CONFIG.GROUND_Y - CONFIG.DANGER_SIZE - 40,
          size: CONFIG.DANGER_SIZE,
          frame: 0,
          animTimer: 0,
          timer: CONFIG.HORSE_DANGER_FRAMES,
        });
        playSfx("dangerHorse");
        gapRemaining = 0;
        if (solidRemaining < 4) solidRemaining = 4;
        horseSpawnTimer = CONFIG.HORSE_SPAWN_COOLDOWN + Math.random() * 300;
      }
    }
  }

  for (let i = dangers.length - 1; i >= 0; i--) {
    const d = dangers[i];
    d.timer -= dt;
    d.animTimer += dt;
    if (d.animTimer >= 6) {
      d.animTimer = 0;
      d.frame = (d.frame + 1) % 3;
    }
    if (d.timer <= 0) {
      dangers.splice(i, 1);
      horses.push({
        x: CONFIG.STAGE_W + 20,
        y: getHorseGroundY(),
        size: CONFIG.HORSE_SIZE,
        frame: 0,
        timer: 0,
        glowPhase: 0,
        speed: gameSpeed + 9,
      });
    }
  }

  for (let i = horses.length - 1; i >= 0; i--) {
    const hs = horses[i];
    hs.x -= hs.speed * dt;
    hs.glowPhase += 0.18 * dt;
    hs.timer += dt;
    if (hs.timer >= 3.5) {
      hs.timer = 0;
      hs.frame = (hs.frame + 1) % 8;
    }
    if (hs.x + hs.size < -40) {
      horses.splice(i, 1);
    }
  }
  updateWalkHorseAudio();

  // 4g. Geser & animasikan Fire (fire-1 s/d fire-3)
  updateFires(dt, true);

  // 5. Update setiap karakter dalam gerombolan
  const maxSpan = Math.max(CONFIG.LEADER_X - 40, 180);
  const dynamicSpacing =
    horde.length > 1
      ? Math.min(CONFIG.FOLLOWER_SPACING, maxSpan / (horde.length - 1))
      : CONFIG.FOLLOWER_SPACING;
  const charGroundY = getCharGroundY();

  for (let i = horde.length - 1; i >= 0; i--) {
    const char = horde[i];

    // Formasi posisi X
    const targetX = CONFIG.LEADER_X - i * dynamicSpacing;
    char.x += (targetX - char.x) * 0.1 * dt;

    // Proses antrean lompat 1 per 1 untuk pengikut
    for (let q = char.jumpQueue.length - 1; q >= 0; q--) {
      char.jumpQueue[q].delay -= dt;
      if (char.jumpQueue[q].delay <= 0) {
        const queued = char.jumpQueue.splice(q, 1)[0];
        startCharacterJump(char, queued.cmd);
      }
    }

    // Fase takeoff (jump-1 di tanah) -> meluncur ke udara (jump-2)
    let justTookOff = false;
    if (char.takeoffTimer > 0) {
      char.takeoffTimer -= dt;
      if (char.takeoffTimer <= 0) {
        char.vy = CONFIG.JUMP_FORCE;
        char.onGround = false;
        char.jumpHoldElapsed = 0;
        justTookOff = true;

        // Jika tombol sudah dilepas sebelum takeoff selesai -> langsung lompatan pendek
        if (char.currentJumpCmd && char.currentJumpCmd.released) {
          char.vy *= 0.65;
          char.jumpCutApplied = true;
        }
      }
    }

    if (char.onGround) {
      if (hasGroundBelow(char)) {
        char.y = charGroundY;
        char.vy = 0;
      } else {
        // Jatuh saat melewati lubang
        char.onGround = false;
      }
    }

    if (!char.onGround) {
      // Fisika gravitasi variabel (beda jauh antara tap pendek vs tahan lama)
      let gravity = CONFIG.GRAVITY;
      if (!justTookOff && char.vy < 0 && char.currentJumpCmd) {
        const cmd = char.currentJumpCmd;
        // Kurangi durasi takeoff agar hitungan hold murni saat di udara
        const effectiveHold = Math.max(0, cmd.holdFrames - CONFIG.TAKEOFF_FRAMES);
        const stillHolding = !cmd.released || char.jumpHoldElapsed < effectiveHold;

        if (stillHolding && char.jumpHoldElapsed < CONFIG.MAX_HOLD_FRAMES) {
          gravity = CONFIG.GRAVITY * CONFIG.HOLD_GRAVITY_MULT;
          char.vy += CONFIG.HOLD_BOOST * dt;
          char.jumpHoldElapsed += dt;
        } else if (!stillHolding && !char.jumpCutApplied) {
          // Potong kecepatan naik dengan tegas saat tombol dilepas cepat
          if (char.vy < -5) {
            char.vy *= 0.65;
          }
          char.jumpCutApplied = true;
        }
      }

      const prevY = char.y;
      char.vy += gravity * dt;
      char.y += char.vy * dt;

      // Pendaratan di atas tile (dengan offset kaki masuk sedikit ke tile)
      if (
        char.vy >= 0 &&
        prevY <= charGroundY + 28 &&
        char.y >= charGroundY &&
        hasGroundBelow(char)
      ) {
        char.y = charGroundY;
        char.vy = 0;
        char.onGround = true;
        char.currentJumpCmd = null;
        char.jumpHoldElapsed = 0;
      }
    }

    // Animasi Attack (attack-1 sampai attack-6)
    if (char.isAttacking) {
      char.attackTimer += dt;
      if (char.attackTimer >= 3.5) {
        char.attackTimer = 0;
        char.attackFrame++;
        if (char.attackFrame >= 6) {
          char.isAttacking = false;
          char.attackFrame = 0;
        }
      }
    }

    // Animasi Run (run-1 sampai run-8) menyesuaikan tempo kecepatan
    char.runTimer += dt * (0.7 + 0.3 * tempoMult);
    if (char.runTimer >= 4.2) {
      char.runTimer = 0;
      char.runFrame = (char.runFrame + 1) % 8;
    }

    // Cek jatuh ke jurang
    if (char.y > canvas.height + 80) {
      horde.splice(i, 1);
    }
  }

  // 5b. Deteksi tabrakan Karakter dengan Bomb (dilewati jika efek bird kebal bom aktif)
  const isBombImmune = activeBird && activeBird.type === "bird";
  if (!isBombImmune) {
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i];
      const bLeft = b.x + b.size * 0.14;
      const bRight = b.x + b.size * 0.86;
      const bTop = b.y + b.size * 0.56;
      const bBottom = b.y + b.size - 6;

      let hitIndex = -1;
      for (let j = 0; j < horde.length; j++) {
        const c = horde[j];
        const cLeft = c.x + c.w * 0.25;
        const cRight = c.x + c.w * 0.75;
        const cTop = c.y + c.h * 0.15;
        const cBottom = c.y + c.h - 20;

        if (cRight > bLeft && cLeft < bRight && cBottom > bTop && cTop < bBottom) {
          hitIndex = j;
          break;
        }
      }

      if (hitIndex !== -1) {
        bombs.splice(i, 1);
        horde.splice(hitIndex, 1);
        playSfx("bomb");
        explosions.push({
          x: b.x + (b.size - CONFIG.EXPLOSION_SIZE) / 2,
          y: b.y + b.size * 0.68 - CONFIG.EXPLOSION_SIZE / 2,
          size: CONFIG.EXPLOSION_SIZE,
          frame: 0,
          timer: 0,
        });
      }
    }
  }

  // 5b2. Deteksi tabrakan Karakter dengan Horse (dilewati jika efek bird kebal aktif)
  if (!isBombImmune) {
    for (let i = 0; i < horses.length; i++) {
      const hs = horses[i];
      const hLeft = hs.x + hs.size * 0.16;
      const hRight = hs.x + hs.size * 0.84;
      const hTop = hs.y + hs.size * 0.34;
      const hBottom = hs.y + hs.size - 12;

      for (let j = horde.length - 1; j >= 0; j--) {
        const c = horde[j];
        const cLeft = c.x + c.w * 0.25;
        const cRight = c.x + c.w * 0.75;
        const cTop = c.y + c.h * 0.15;
        const cBottom = c.y + c.h - 20;

        if (cRight > hLeft && cLeft < hRight && cBottom > hTop && cTop < hBottom) {
          horde.splice(j, 1);
          fires.push({
            x: c.x + (c.w - CONFIG.FIRE_SIZE) / 2,
            y: c.y + c.h - CONFIG.FIRE_SIZE - 10,
            size: CONFIG.FIRE_SIZE,
            frame: 0,
            timer: 0,
            elapsed: 0,
            duration: 28,
            alpha: 1,
          });
          playSfx("fire");
        }
      }
    }
  }

  // Jika semua karakter habis -> Game Over
  if (horde.length === 0) {
    updateHUD();
    gameOver();
    return;
  }

  // 5c. Update Active Bird mengikuti posisi & lompatan leader
  if (activeBird) {
    activeBird.timer -= dt;
    if (activeBird.timer <= 0) {
      activeBird = null;
    } else {
      const frameCount = activeBird.type === "birdSave" ? 8 : 7;
      activeBird.animTimer += dt;
      if (activeBird.animTimer >= 5) {
        activeBird.animTimer = 0;
        activeBird.frame = (activeBird.frame + 1) % frameCount;
      }

      activeBird.bobTimer += 0.1 * dt;
      const leader = horde[0];
      const targetX = leader.x + leader.w * 0.38;
      const targetY = leader.y - activeBird.h * 0.72 + Math.sin(activeBird.bobTimer) * 8;
      activeBird.x += (targetX - activeBird.x) * Math.min(1, 0.2 * dt);
      activeBird.y += (targetY - activeBird.y) * Math.min(1, 0.24 * dt);
    }
  }

  // Helper: tambah pengikut baru saat menyelamatkan heart / floatHeart
  const recruitFollower = () => {
    const lastChar = horde[horde.length - 1];
    const newFollower = createCharacter(
      lastChar.x - dynamicSpacing,
      Math.min(lastChar.y, charGroundY),
      true
    );
    newFollower.onGround = lastChar.onGround;
    newFollower.vy = lastChar.vy;
    newFollower.jumpQueue = lastChar.jumpQueue.map((q) => ({
      delay: q.delay + CONFIG.JUMP_STAGGER_FRAMES,
      cmd: q.cmd,
    }));
    horde.push(newFollower);
  };

  // Helper: picu animasi attack saat karakter sudah dekat (sebelum menyentuh)
  const triggerProximityAttack = (target, targetW, targetH) => {
    const triggerDist = 185 + gameSpeed * 4;
    const tCenterX = target.x + targetW * 0.5;
    const tCenterY = target.y + targetH * 0.5;

    for (let j = 0; j < horde.length; j++) {
      const c = horde[j];
      if (target.triggeredIds.has(c.id) || c.isAttacking) continue;

      const cCenterX = c.x + c.w * 0.5;
      const cCenterY = c.y + c.h * 0.5;
      const dx = tCenterX - cCenterX;
      const dy = Math.abs(tCenterY - cCenterY);

      if (dx > -20 && dx <= triggerDist && dy < 185) {
        target.triggeredIds.add(c.id);
        c.isAttacking = true;
        c.attackFrame = 0;
        c.attackTimer = 0;
      }
    }
  };

  // 6. Deteksi proximity attack & tabrakan Karakter dengan Heart
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i];
    triggerProximityAttack(h, h.size, h.size);

    let collector = null;
    for (let j = 0; j < horde.length; j++) {
      const c = horde[j];
      const padX = c.w * 0.2;
      const padY = c.h * 0.1;
      if (
        c.x + padX < h.x + h.size - 16 &&
        c.x + c.w - padX > h.x + 16 &&
        c.y + padY < h.y + h.size &&
        c.y + c.h > h.y + 10
      ) {
        collector = c;
        break;
      }
    }

    if (collector) {
      if (!collector.isAttacking && !h.triggeredIds.has(collector.id)) {
        collector.isAttacking = true;
        collector.attackFrame = 0;
        collector.attackTimer = 0;
      }
      hearts.splice(i, 1);
      playSfx("slash");
      recruitFollower();
    }
  }

  // 6b. Deteksi proximity attack & tabrakan Karakter dengan FloatHeart
  for (let i = floatHearts.length - 1; i >= 0; i--) {
    const fh = floatHearts[i];
    triggerProximityAttack(fh, fh.w, fh.h);

    let collector = null;
    for (let j = 0; j < horde.length; j++) {
      const c = horde[j];
      const padX = c.w * 0.2;
      const padY = c.h * 0.1;
      if (
        c.x + padX < fh.x + fh.w - 18 &&
        c.x + c.w - padX > fh.x + 18 &&
        c.y + padY < fh.y + fh.h - 10 &&
        c.y + c.h > fh.y + 16
      ) {
        collector = c;
        break;
      }
    }

    if (collector) {
      if (!collector.isAttacking && !fh.triggeredIds.has(collector.id)) {
        collector.isAttacking = true;
        collector.attackFrame = 0;
        collector.attackTimer = 0;
      }
      floatHearts.splice(i, 1);
      playSfx("slash");
      recruitFollower();
    }
  }

  // 6c. Deteksi tabrakan Karakter dengan Mystery Box (spawn random bird / birdSave)
  for (let i = boxes.length - 1; i >= 0; i--) {
    const bx = boxes[i];
    let hit = false;
    for (let j = 0; j < horde.length; j++) {
      const c = horde[j];
      if (
        c.x + c.w * 0.78 > bx.x + bx.size * 0.1 &&
        c.x + c.w * 0.22 < bx.x + bx.size * 0.9 &&
        c.y + c.h - 16 > bx.y + bx.size * 0.32 &&
        c.y + c.h * 0.15 < bx.y + bx.size
      ) {
        hit = true;
        break;
      }
    }

    if (hit) {
      boxes.splice(i, 1);
      const type = Math.random() < 0.5 ? "bird" : "birdSave";
      const isSave = type === "birdSave";
      const w = isSave ? CONFIG.BIRD_SAVE_SIZE : CONFIG.BIRD_W;
      const h = isSave ? CONFIG.BIRD_SAVE_SIZE : CONFIG.BIRD_H;
      activeBird = {
        type,
        w,
        h,
        x: bx.x,
        y: bx.y - h * 0.6,
        frame: 0,
        animTimer: 0,
        bobTimer: 0,
        timer: CONFIG.BIRD_DURATION_FRAMES,
      };
    }
  }

  // 6d. Deteksi tabrakan Karakter dengan Coin
  for (let i = coins.length - 1; i >= 0; i--) {
    const cn = coins[i];
    let collected = false;
    for (let j = 0; j < horde.length; j++) {
      const c = horde[j];
      if (
        c.x + c.w * 0.8 > cn.x &&
        c.x + c.w * 0.2 < cn.x + cn.size &&
        c.y + c.h * 0.95 > cn.y &&
        c.y + c.h * 0.1 < cn.y + cn.size
      ) {
        collected = true;
        break;
      }
    }

    if (collected) {
      coins.splice(i, 1);
      coinCount++;
      playSfx("coin");
    }
  }

  syncRunRecords();
  updateHUD();
}

function updateHUD() {
  const s = Math.floor(score);
  scoreText.textContent = s;
  hordeText.textContent = horde.length;
  coinText.textContent = coinCount;

  if (activeBird) {
    const secs = Math.max(0.1, activeBird.timer / 60).toFixed(1);
    if (activeBird.type === "bird") {
      buffText.textContent = `Kebal Bom & Kuda: ${secs}s`;
      buffText.classList.remove("slow", "hidden");
    } else {
      buffText.textContent = `Slow Tempo: ${secs}s`;
      buffText.classList.add("slow");
      buffText.classList.remove("hidden");
    }
  } else {
    buffText.classList.add("hidden");
  }
}

// Pre-render cahaya kuda sekali agar ringan di Android
const horseGlowCanvas = document.createElement("canvas");
horseGlowCanvas.width = 256;
horseGlowCanvas.height = 256;
{
  const gctx = horseGlowCanvas.getContext("2d");
  const grad = gctx.createRadialGradient(128, 128, 16, 128, 128, 128);
  grad.addColorStop(0, "rgba(255, 235, 130, 0.9)");
  grad.addColorStop(0.38, "rgba(251, 146, 60, 0.55)");
  grad.addColorStop(0.7, "rgba(239, 68, 68, 0.25)");
  grad.addColorStop(1, "rgba(239, 68, 68, 0)");
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 256, 256);
}

// 8. RENDERING (BACKGROUND MIRROR SEAMLESS)
function drawScrollingBg(bgIndex, alpha = 1) {
  const img = assets.bg[bgIndex - 1];
  ctx.save();
  ctx.globalAlpha = alpha;

  if (img && img.width > 0 && img.height > 0) {
    const drawH = canvas.height;
    const drawW = Math.max(canvas.width, (img.width / img.height) * drawH);

    // Hitung indeks tile background saat ini untuk efek mirror (Normal -> Flip -> Normal -> Flip)
    const startTile = Math.floor(bgScrollX / drawW);
    const offsetX = -(bgScrollX % drawW);

    for (let col = 0; offsetX + col * drawW < canvas.width; col++) {
      const tileIdx = startTile + col;
      const drawX = Math.floor(offsetX + col * drawW);
      const w = Math.ceil(drawW) + 1;

      if (tileIdx % 2 === 0) {
        ctx.drawImage(img, drawX, 0, w, drawH);
      } else {
        ctx.save();
        ctx.translate(drawX + w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, w, drawH);
        ctx.restore();
      }
    }
  } else {
    const colors = ["#1e3a8a", "#312e81", "#4c1d95", "#7f1d1d", "#14532d"];
    ctx.fillStyle = colors[(bgIndex - 1) % colors.length];
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Background (mirror seamless + crossfade antar stage)
  if (bgFadeAlpha < 1) {
    drawScrollingBg(prevBgIndex, 1);
    drawScrollingBg(currentBgIndex, bgFadeAlpha);
  } else {
    drawScrollingBg(currentBgIndex, 1);
  }

  // 2. Tile Lantai (192x192)
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    const img = assets.tile[t.tileIndex - 1];
    if (img) {
      ctx.drawImage(img, Math.floor(t.x), Math.floor(t.y), t.size + 1, t.size);
    } else {
      ctx.fillStyle = "#6b7280";
      ctx.fillRect(t.x, t.y, t.size, t.size);
    }
  }

  // 3. Heart / Kurungan (144x144)
  for (let i = 0; i < hearts.length; i++) {
    const h = hearts[i];
    const img = assets.heart[h.frame];
    if (img) {
      ctx.drawImage(img, Math.floor(h.x), Math.floor(h.y), h.size, h.size);
    } else {
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(h.x, h.y, h.size, h.size);
    }
  }

  // 3a. FloatHeart (152x190 di udara)
  for (let i = 0; i < floatHearts.length; i++) {
    const fh = floatHearts[i];
    const img = assets.floatHeart[fh.frame];
    if (img) {
      ctx.drawImage(img, Math.floor(fh.x), Math.floor(fh.y), fh.w, fh.h);
    } else {
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(fh.x, fh.y, fh.w, fh.h);
    }
  }

  // 3b. Mystery Box (120x120)
  for (let i = 0; i < boxes.length; i++) {
    const bx = boxes[i];
    const img = assets.box[bx.frame];
    if (img) {
      ctx.drawImage(img, Math.floor(bx.x), Math.floor(bx.y), bx.size, bx.size);
    } else {
      ctx.fillStyle = "#eab308";
      ctx.fillRect(bx.x, bx.y, bx.size, bx.size);
    }
  }

  // 3c. Coin (54x54 berputar)
  for (let i = 0; i < coins.length; i++) {
    const cn = coins[i];
    const cx = cn.x + cn.size / 2;
    const cy = cn.y + cn.size / 2;
    const scaleX = Math.cos(cn.spinAngle || 0);

    ctx.save();
    ctx.translate(cx, cy);
    if (Math.abs(scaleX) < 0.2) {
      ctx.fillStyle = "#d97706";
      ctx.fillRect(-3, -cn.size * 0.48, 6, cn.size * 0.96);
    }
    ctx.scale(scaleX, 1);

    if (assets.coin) {
      ctx.drawImage(assets.coin, -cn.size / 2, -cn.size / 2, cn.size, cn.size);
    } else {
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(0, 0, cn.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Bomb (96x96)
  for (let i = 0; i < bombs.length; i++) {
    const b = bombs[i];
    const img = assets.bomb[b.frame];
    if (img) {
      ctx.drawImage(img, Math.floor(b.x), Math.floor(b.y), b.size, b.size);
    } else {
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(b.x, b.y + b.size * 0.5, b.size, b.size * 0.5);
    }
  }

  // 4b. Horse (176x176 melintas cepat dengan cahaya api)
  for (let i = 0; i < horses.length; i++) {
    const hs = horses[i];
    const glowAlpha = 0.72 + Math.sin(hs.glowPhase || 0) * 0.2;
    const glowSize = hs.size * 1.65;
    const glowX = hs.x + hs.size * 0.5 - glowSize / 2;
    const glowY = hs.y + hs.size * 0.54 - glowSize / 2;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = glowAlpha;
    ctx.drawImage(horseGlowCanvas, glowX, glowY, glowSize, glowSize);

    // Pantulan cahaya hangat di permukaan tanah
    ctx.fillStyle = "rgba(251, 146, 60, 0.35)";
    ctx.beginPath();
    ctx.ellipse(
      hs.x + hs.size * 0.5,
      CONFIG.GROUND_Y + 6,
      hs.size * 0.48,
      14,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    const img = assets.horse[hs.frame];
    if (img) {
      ctx.drawImage(img, Math.floor(hs.x), Math.floor(hs.y), hs.size, hs.size);
    } else {
      ctx.fillStyle = "#f97316";
      ctx.fillRect(hs.x, hs.y, hs.size, hs.size);
    }
  }

  // 5. Gerombolan Karakter (192x240)
  const isBombImmune = activeBird && activeBird.type === "bird";
  for (let i = horde.length - 1; i >= 0; i--) {
    const c = horde[i];
    let sprite = null;

    if (c.isAttacking) {
      sprite = assets.attack[c.attackFrame];
    } else if (c.takeoffTimer > 0) {
      sprite = assets.jump[0];
    } else if (!c.onGround) {
      sprite = assets.jump[1];
    } else {
      sprite = assets.run[c.runFrame];
    }

    if (isBombImmune) {
      ctx.save();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c.x + c.w / 2, c.y + c.h * 0.55, c.w * 0.44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (sprite) {
      ctx.drawImage(sprite, Math.floor(c.x), Math.floor(c.y), c.w, c.h);
    } else {
      ctx.fillStyle = i === 0 ? "#10b981" : "#34d399";
      ctx.fillRect(c.x, c.y, c.w, c.h);
    }
  }

  // 5b. Active Bird di atas player
  if (activeBird) {
    const sprite =
      activeBird.type === "birdSave"
        ? assets.birdSave[activeBird.frame]
        : assets.bird[activeBird.frame];

    ctx.save();
    if (activeBird.timer <= 90 && Math.floor(activeBird.timer / 6) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    if (sprite) {
      ctx.drawImage(sprite, Math.floor(activeBird.x), Math.floor(activeBird.y), activeBird.w, activeBird.h);
    } else {
      ctx.fillStyle = activeBird.type === "birdSave" ? "#38bdf8" : "#facc15";
      ctx.fillRect(activeBird.x, activeBird.y, activeBird.w, activeBird.h);
    }
    ctx.restore();
  }

  // 6. Ledakan (explosion-1 s/d explosion-5)
  for (let i = 0; i < explosions.length; i++) {
    const ex = explosions[i];
    const img = assets.explosion[ex.frame];
    if (img) {
      ctx.drawImage(img, Math.floor(ex.x), Math.floor(ex.y), ex.size, ex.size);
    }
  }

  // 6b. Efek Api dari Horse (fire-1 s/d fire-3 dengan fade out)
  for (let i = 0; i < fires.length; i++) {
    const f = fires[i];
    const img = assets.fire[f.frame];
    if (img) {
      ctx.save();
      ctx.globalAlpha = f.alpha ?? 1;
      ctx.drawImage(img, Math.floor(f.x), Math.floor(f.y), f.size, f.size);
      ctx.restore();
    }
  }

  // 7. Peringatan Danger sebelum Horse muncul (danger-1 s/d danger-3)
  for (let i = 0; i < dangers.length; i++) {
    const d = dangers[i];
    const img = assets.danger[d.frame];
    if (img) {
      ctx.drawImage(img, Math.floor(d.x), Math.floor(d.y), d.size, d.size);
    }
  }
}

// 9. GAME LOOP UTAMA
let lastTime = 0;

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 16.667, 2);
  lastTime = timestamp;

  update(dt);
  draw();

  requestAnimationFrame(gameLoop);
}

// Inisialisasi
initAudio();
loadRecords();
resizeCanvas();
loadAllAssets().then(() => {
  showStartScreen();
  requestAnimationFrame(gameLoop);
});