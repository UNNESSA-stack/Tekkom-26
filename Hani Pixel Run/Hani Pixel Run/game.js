'use strict';

/* =====================================================================
   ===================================================================== */

const TILE = 16, VIEW_H = 240, MIN_W = 256, MAX_W = 560;
let VIEW_W = MIN_W; // lebar menyesuaikan bentuk layar (otomatis)

// UKURAN KARAKTER PEMAIN 
const PLAYER_W = 16, PLAYER_H = 21;

// ANIMASI NAPAS 
// BREATH_SPEED 
const BREATH_PX = 2, BREATH_SPEED = 0.08;

// Skor (per level) yang membuat tema berganti jadi MALAM
const NIGHT_SCORE = 7000;
// Nilai skor tiap koin 
const COIN_SCORE = 100;

const IMAGE_OVERRIDE = { player: 'assets/fixhani.png', enemy: null };

// ANIMASI KARAKTER 
const PLAYER_FRAMES = {
  run: ['assets/hanirun1.png', 'assets/hanirun2.png'],   
  jump: null,   
};

/* ---------- KARAKTER PEMAIN (12 x 16 px) ---------- */
const PLAYER_PALETTE = {
  h: '#e8742c', // rambuts
  s: '#f8c898', // kulit
  k: '#201020', // mata
  t: '#1ab8a8', // baju
  d: '#0e7a70', // celana
  b: '#7a4a1e', // sepatu
};
const PLAYER_HEAD = [
  '....hhhh....',
  '...hhhhhh...',
  '...ssssss...',
  '...skssks...',
  '...ssssss...',
  '....ssss....',
  '..tttttttt..',
  '.sttttttttts',
  '.sttttttttts',
  '..tttttttt..',
  '..dddddddd..',
];
const PLAYER_ART = {
  idle: PLAYER_HEAD.concat([
    '..dd....dd..',
    '..dd....dd..',
    '..dd....dd..',
    '.bbbb..bbbb.',
    '.bbbb..bbbb.',
  ]),
  run: PLAYER_HEAD.concat([
    '...dd..dd...',
    '..dd....dd..',
    '.dd......dd.',
    'bbbb....bbbb',
    'bbbb....bbbb',
  ]),
  jump: PLAYER_HEAD.concat([
    '.dd......dd.',
    'dd........dd',
    'bbb......bbb',
    '............',
    '............',
  ]),
};

/* ---------- MUSUH (16 x 16 px) ---------- */
const ENEMY_PALETTE = { p: '#a040c0', d: '#501870', w: '#ffffff', k: '#201020' };
const ENEMY_BODY = [
  '................',
  '.....pppppp.....',
  '....pppppppp....',
  '...pppppppppp...',
  '..ppwwwppwwwpp..',
  '..ppwwkppkwwpp..',
  '..pppppppppppp..',
  '..pppppppppppp..',
  '.pppppppppppppp.',
  '.pppppppppppppp.',
  '.pppppppppppppp.',
  '.pppppppppppppp.',
  '..pppppppppppp..',
  '..pppppppppppp..',
];
const ENEMY_ART = [
  ENEMY_BODY.concat(['..dddd....dddd..', '..dddd....dddd..']),
  ENEMY_BODY.concat(['...dddd..dddd...', '...dddd..dddd...']),
];

/* ===================== UTIL SPRITE ===================== */
function makeSprite(rows, pal) {
  const h = rows.length, w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = pal[row[x]];
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  });
  return c;
}
function loadImg(src) { if (!src) return null; const i = new Image(); i.src = src; return i; }
const imgReady = (i) => i && i.complete && i.naturalWidth > 0;

const playerSprites = {
  idle: makeSprite(PLAYER_ART.idle, PLAYER_PALETTE),
  run: makeSprite(PLAYER_ART.run, PLAYER_PALETTE),
  jump: makeSprite(PLAYER_ART.jump, PLAYER_PALETTE),
};
const enemySprites = ENEMY_ART.map((a) => makeSprite(a, ENEMY_PALETTE));
const playerImg = loadImg(IMAGE_OVERRIDE.player);
const enemyImg = loadImg(IMAGE_OVERRIDE.enemy);
const jumpImg = loadImg(PLAYER_FRAMES.jump);
const runImgs = (PLAYER_FRAMES.run || []).map(loadImg);

const QMARK = [
  '..####..',
  '.##..##.',
  '.....##.',
  '....##..',
  '...##...',
  '........',
  '...##...',
  '........',
];

/* ===================== CANVAS ===================== */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Isi seluruh layar: tinggi game tetap 240, lebarnya mengikuti bentuk layar
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  VIEW_W = Math.max(MIN_W, Math.min(MAX_W, Math.round(VIEW_H * w / h)));
  if (canvas.width !== VIEW_W || canvas.height !== VIEW_H) { canvas.width = VIEW_W; canvas.height = VIEW_H; }
  ctx.imageSmoothingEnabled = false;
  const s = Math.min(w / VIEW_W, h / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * s) + 'px';
  canvas.style.height = Math.floor(VIEW_H * s) + 'px';
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
document.addEventListener('fullscreenchange', resize);
resize();

function drawSprite(img, x, y, w, h, flip) {
  x = Math.round(x); y = Math.round(y);
  ctx.save();
  if (flip) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, w, h); }
  else ctx.drawImage(img, x, y, w, h);
  ctx.restore();
}
const rect = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
function hexRGB(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a, b, t) { // campur dua warna hex, t = 0..1
  const A = hexRGB(a), B = hexRGB(b);
  return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
}

/* ===================== SUARA ===================== */
let actx = null;
function initAudio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* abaikan */ } }
}
function beep(freq, dur, type = 'square', vol = 0.04, slide = 0) {
  if (!actx) return;
  const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(actx.destination);
  o.start(t); o.stop(t + dur);
}
const sfx = {
  jump: () => beep(300, 0.18, 'square', 0.04, 350),
  coin: () => { beep(988, 0.08); setTimeout(() => beep(1319, 0.25), 70); },
  stomp: () => beep(220, 0.12, 'square', 0.05, -120),
  bump: () => beep(110, 0.08, 'triangle', 0.08),
  die: () => beep(500, 0.7, 'sawtooth', 0.05, -450),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.2), i * 140)),
  night: () => [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.05), i * 200)),
};

/* ===================== LEVEL ===================== */
let COLS = 320;
const ROWS = 15;
let level = [];
let enemies = [];

function buildLevel1() {
  COLS = 320;
  level = Array.from({ length: ROWS }, () => Array(COLS).fill(' '));
  enemies = [];
  const set = (c, r, ch) => { if (r >= 0 && r < ROWS && c >= 0 && c < COLS) level[r][c] = ch; };
  const ground = (c0, c1) => { for (let c = c0; c <= c1; c++) { set(c, 13, '#'); set(c, 14, '#'); } };
  const plat = (c, r, len, ch = 'B') => { for (let i = 0; i < len; i++) set(c + i, r, ch); };
  const pipe = (c, h) => { for (let i = 0; i < h; i++) { set(c, 12 - i, 'T'); set(c + 1, 12 - i, 'T'); } };
  const stairs = (c, n, up) => { for (let i = 0; i < n; i++) for (let h = 0; h <= i; h++) set(up ? c + i : c + n - 1 - i, 12 - h, '#'); };
  // koin hanya diletakkan di sel kosong
  const coin = (c, r) => { if (level[r] && level[r][c] === ' ') level[r][c] = 'c'; };
  const coins = (c, r, n) => { for (let i = 0; i < n; i++) coin(c + i, r); };
  const arc = (c, r, n) => { for (let i = 0; i < n; i++) coin(c + i, r - Math.round(Math.sin((i / (n - 1)) * Math.PI) * 2)); };

  // ===== TANAH (8 jurang selebar 3 blok) =====
  ground(0, 30); ground(34, 60); ground(64, 95); ground(99, 139);
  ground(143, 170); ground(174, 200); ground(204, 230); ground(234, 250); ground(254, COLS - 1);

  // ===== BAGIAN 1 (kolom 0-139) =====
  plat(12, 9, 1, '?'); plat(14, 9, 1, 'B'); plat(15, 9, 1, '?'); plat(16, 9, 1, 'B'); plat(17, 9, 1, '?');
  plat(22, 10, 4, 'B');
  plat(38, 10, 3, 'B'); plat(42, 9, 1, '?');
  plat(54, 10, 5, 'B'); plat(56, 6, 1, '?');
  plat(70, 10, 2, 'B'); plat(73, 9, 1, '?'); plat(76, 10, 2, 'B');
  plat(84, 9, 1, '?'); plat(86, 9, 1, 'B'); plat(87, 9, 1, '?');
  plat(104, 10, 4, 'B'); plat(110, 9, 1, '?'); plat(112, 9, 1, '?');
  pipe(26, 2); pipe(46, 2); pipe(50, 3); pipe(90, 2);

  // ===== BAGIAN 2 (kolom 140-319) =====
  plat(146, 9, 1, '?'); plat(148, 9, 3, 'B'); plat(151, 9, 1, '?');
  pipe(156, 2);
  plat(160, 10, 4, 'B'); plat(166, 7, 1, '?');
  stairs(178, 4, true); stairs(182, 4, false);          // piramida
  plat(190, 9, 1, '?'); plat(192, 9, 1, 'B'); plat(193, 9, 1, '?'); plat(194, 9, 1, 'B'); plat(195, 9, 1, '?');
  plat(206, 10, 3, 'B'); plat(210, 7, 3, 'B'); plat(214, 10, 3, 'B');
  pipe(220, 3); pipe(224, 2);
  plat(236, 9, 1, '?'); plat(238, 9, 2, 'B'); plat(240, 9, 1, '?');
  plat(244, 10, 3, 'B');
  pipe(260, 2); pipe(266, 3);
  plat(270, 10, 4, 'B'); plat(275, 7, 2, 'B'); plat(278, 9, 1, '?'); plat(280, 9, 1, '?');
  plat(284, 10, 3, 'B');

  // tangga & bendera finish
  stairs(292, 4, true);
  for (let r = 3; r <= 12; r++) set(304, r, 'F');

  // checkpoint (nomor kolom) - 
  [67, 101, 153, 205, 258].forEach((c) => { for (let r = 10; r <= 12; r++) set(c, r, 'K'); });

  // ===== KOIN =====
  // bagian 1
  coins(8, 12, 4); coins(14, 8, 4); coins(22, 8, 4); coins(26, 9, 2);
  coins(31, 10, 3); coins(36, 12, 3); coins(38, 8, 3); coins(46, 9, 2);
  coins(54, 8, 5); coins(61, 9, 3); coins(70, 8, 2); coins(76, 8, 2);
  coins(80, 12, 3); coins(84, 7, 4); coins(96, 10, 3); coins(104, 8, 4);
  coins(116, 12, 3); coins(124, 12, 4); coins(130, 10, 4);
  // bagian 2
  arc(139, 11, 5); arc(170, 11, 5); arc(200, 11, 5); arc(230, 11, 5); arc(250, 11, 5);
  coins(146, 8, 6); coins(160, 8, 4); coins(166, 5, 1); coins(180, 7, 4);
  coins(190, 7, 6); coins(206, 8, 3); coins(210, 5, 3); coins(214, 8, 3);
  coins(220, 8, 2); coins(236, 7, 5); coins(244, 8, 3); coins(262, 12, 3);
  coins(266, 8, 2); coins(270, 8, 4); coins(275, 5, 2); coins(284, 8, 3);
  coins(296, 11, 4); coins(298, 12, 4);

  // ===== MUSUH =====
  [20, 36, 44, 52, 66, 75, 80, 88, 103, 108, 114, 124, 132,
   147, 152, 158, 163, 176, 187, 192, 197, 208, 213, 218, 227, 238, 245,
   264, 272, 278, 286, 298].forEach((c) => {
    enemies.push({ x: c * TILE + 1, y: 12 * TILE + 2, w: 14, h: 14, vx: -0.5, vy: 0, alive: true, squash: 0, anim: 0 });
  });
}

/* ===================== LEVEL 2, 3, ... (dibuat otomatis, makin sulit) ===================== */
function levelTools() {
  const set = (c, r, ch) => { if (r >= 0 && r < ROWS && c >= 0 && c < COLS) level[r][c] = ch; };
  const ground = (c0, c1) => { for (let c = c0; c <= c1; c++) { set(c, 13, '#'); set(c, 14, '#'); } };
  const plat = (c, r, len, ch = 'B') => { for (let i = 0; i < len; i++) set(c + i, r, ch); };
  const pipe = (c, h) => { for (let i = 0; i < h; i++) { set(c, 12 - i, 'T'); set(c + 1, 12 - i, 'T'); } };
  const stairs = (c, n, up) => { for (let i = 0; i < n; i++) for (let h = 0; h <= i; h++) set(up ? c + i : c + n - 1 - i, 12 - h, '#'); };
  const coin = (c, r) => { if (level[r] && level[r][c] === ' ') level[r][c] = 'c'; };
  const coins = (c, r, n) => { for (let i = 0; i < n; i++) coin(c + i, r); };
  const arc = (c, r, n) => { for (let i = 0; i < n; i++) coin(c + i, r - Math.round(Math.sin((i / (n - 1)) * Math.PI) * 2)); };
  return { set, ground, plat, pipe, stairs, coin, coins, arc };
}

// Potongan-potongan level (w = lebar).
const CHUNKS = {
  blocks: { w: 26, build: (c0, T) => {
    T.plat(c0 + 4, 9, 1, '?'); T.plat(c0 + 6, 9, 1, 'B'); T.plat(c0 + 7, 9, 1, '?'); T.plat(c0 + 8, 9, 1, 'B'); T.plat(c0 + 9, 9, 1, '?');
    T.plat(c0 + 14, 10, 4, 'B');
    T.coins(c0 + 6, 8, 4); T.coins(c0 + 14, 8, 4); T.coins(c0 + 20, 12, 4);
  } },
  pipes: { w: 24, build: (c0, T) => {
    T.pipe(c0 + 5, 2); T.pipe(c0 + 11, 3); T.pipe(c0 + 17, 2);
    T.coins(c0 + 5, 9, 2); T.coins(c0 + 11, 8, 2); T.coins(c0 + 17, 9, 2);
    T.coins(c0 + 8, 12, 2); T.coins(c0 + 14, 12, 2); T.coins(c0 + 21, 12, 3);
  } },
  pyramid: { w: 24, build: (c0, T) => {
    T.stairs(c0 + 6, 4, true); T.stairs(c0 + 10, 4, false);
    T.coins(c0 + 8, 7, 4); T.coins(c0 + 3, 12, 3); T.coins(c0 + 16, 12, 4);
  } },
  zigzag: { w: 26, build: (c0, T) => {
    T.plat(c0 + 3, 10, 3, 'B'); T.plat(c0 + 7, 7, 3, 'B'); T.plat(c0 + 11, 10, 3, 'B');
    T.plat(c0 + 17, 9, 1, '?'); T.plat(c0 + 19, 9, 2, 'B'); T.plat(c0 + 21, 9, 1, '?');
    T.coins(c0 + 3, 8, 3); T.coins(c0 + 7, 5, 3); T.coins(c0 + 11, 8, 3); T.coins(c0 + 17, 7, 5);
  } },
  hills: { w: 26, build: (c0, T) => {
    T.stairs(c0 + 4, 2, true); T.stairs(c0 + 6, 2, false);
    T.plat(c0 + 12, 10, 5, 'B'); T.plat(c0 + 14, 6, 1, '?');
    T.coins(c0 + 12, 8, 5); T.coins(c0 + 20, 12, 4); T.coins(c0 + 3, 10, 3);
  } },
  flat: { w: 22, build: (c0, T) => {
    T.coins(c0 + 3, 12, 5); T.coins(c0 + 10, 10, 4); T.arc(c0 + 15, 11, 6);
  } },
};

let levelPlan = []; // urutan potongan level terakhir (untuk debug)
function buildLevelGen(L) {
  let seed = 4242 + L * 7919;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const diff = Math.min(L - 1, 6);                       // makin tinggi level, makin sulit
  const names = Object.keys(CHUNKS);

  // 1) susun urutan potongan level
  const plan = [];
  let x = 34, last = '';
  const target = Math.min(300 + (L - 2) * 24, 420);      // panjang level (dalam blok)
  while (x < target) {
    let type;
    do { type = names[Math.floor(rnd() * names.length)]; } while (type === last);
    last = type;
    const w = CHUNKS[type].w, gap = rnd() < 0.8 ? 3 : 0; // 80% dipisah jurang 3 blok
    plan.push({ type, c0: x, w, gap });
    x += w + gap;
  }
  COLS = x + 34;
  levelPlan = plan;
  level = Array.from({ length: ROWS }, () => Array(COLS).fill(' '));
  enemies = [];
  const T = levelTools();

  // 2) tanah + isi potongan
  T.ground(0, 30);
  plan.forEach((ch) => T.ground(ch.c0, ch.c0 + ch.w - 1));
  T.ground(x, COLS - 1);
  plan.forEach((ch) => CHUNKS[ch.type].build(ch.c0, T));

  // 3) koin tambahan (di atas jurang & area awal)
  T.arc(29, 11, 7);
  plan.forEach((ch) => { if (ch.gap) T.arc(ch.c0 + ch.w - 2, 11, 7); });
  T.coins(8, 12, 4); T.coins(18, 10, 3);

  // 4) checkpoint tiap 3 potongan
  plan.forEach((ch, i) => { if (i % 3 === 2) for (let r = 10; r <= 12; r++) T.set(ch.c0 + 1, r, 'K'); });

  // 5) tangga & bendera finish
  T.stairs(x + 6, 4, true);
  for (let r = 3; r <= 12; r++) T.set(x + 20, r, 'F');
  T.coins(x + 2, 12, 3); T.coins(x + 11, 12, 4); T.arc(x + 12, 11, 6);

  // 6) musuh (makin banyak & makin cepat di level tinggi)
  const sp = Math.min(0.9, 0.5 + 0.08 * diff);
  const addEnemy = (c) => enemies.push({ x: c * TILE + 1, y: 12 * TILE + 2, w: 14, h: 14, vx: -sp, vy: 0, alive: true, squash: 0, anim: 0 });
  const used = [22]; addEnemy(22);
  plan.forEach((ch) => {
    const base = 2 + (diff >= 3 ? 1 : 0) + (diff >= 5 ? 1 : 0);
    const n = ri(base, base + 1);                        // jumlah musuh per potongan
    let placed = 0, tries = 0;
    while (placed < n && tries++ < 60) {
      const c = ch.c0 + 3 + Math.floor(rnd() * (ch.w - 6));
      if (level[13][c] !== '#' || (level[12][c] !== ' ' && level[12][c] !== 'c')) continue;
      if (used.some((u) => Math.abs(u - c) < 4)) continue;
      used.push(c); addEnemy(c); placed++;
    }
  });
}

function buildLevel() { if (currentLevel === 1) buildLevel1(); else buildLevelGen(currentLevel); }

const SOLID = '#B?UT';
function solidAt(c, r) {
  if (c < 0 || c >= COLS) return true;
  if (r < 0 || r >= ROWS) return false;
  return SOLID.includes(level[r][c]);
}

/* ===================== FISIKA ===================== */
function collideX(b) {
  const top = Math.floor(b.y / TILE), bot = Math.floor((b.y + b.h - 0.01) / TILE);
  if (b.vx > 0) {
    const c = Math.floor((b.x + b.w - 0.01) / TILE);
    for (let r = top; r <= bot; r++) if (solidAt(c, r)) { b.x = c * TILE - b.w; b.vx = 0; return true; }
  } else if (b.vx < 0) {
    const c = Math.floor(b.x / TILE);
    for (let r = top; r <= bot; r++) if (solidAt(c, r)) { b.x = (c + 1) * TILE; b.vx = 0; return true; }
  }
  return false;
}
function collideY(b) {
  const res = { ground: false, head: null };
  const l = Math.floor(b.x / TILE), rt = Math.floor((b.x + b.w - 0.01) / TILE);
  if (b.vy > 0) {
    const r = Math.floor((b.y + b.h) / TILE);
    for (let c = l; c <= rt; c++) if (solidAt(c, r)) { b.y = r * TILE - b.h; b.vy = 0; res.ground = true; break; }
  } else if (b.vy < 0) {
    const r = Math.floor(b.y / TILE), cx = b.x + b.w / 2;
    let best = null, bd = 1e9;
    for (let c = l; c <= rt; c++) if (solidAt(c, r)) {
      const d = Math.abs(c * TILE + 8 - cx);
      if (d < bd) { bd = d; best = c; }
    }
    if (best !== null) { b.y = (r + 1) * TILE; b.vy = 0; res.head = { c: best, r }; }
  }
  return res;
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/* ===================== STATE ===================== */
const keys = { left: false, right: false, jump: false, run: false };
let jumpBuf = 0;
let state = 'title'; // title | play | dead | over | win
let score = 0, coinCount = 0, lives = 3;
let camX = 0, tick = 0;
let bumps = [], popups = [];
let checkX = null, invuln = 0; // posisi checkpoint & waktu kebal setelah respawn
let nightT = 0, nightShown = false, nightBanner = 0; // 0 = siang, 1 = malam
let currentLevel = 1, totalScore = 0, winT = 0, levelBanner = 0, fade = 0;
const MAX_LEVEL = 5; // jumlah level; setelah level terakhir game tamat
const p = { x: 32, y: 208 - PLAYER_H, w: PLAYER_W, h: PLAYER_H, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, anim: 0, deadT: 0 };

function resetPlayer() {
  Object.assign(p, { x: 32, y: 208 - PLAYER_H, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, anim: 0, deadT: 0 });
  camX = 0;
}
function startLevel() { buildLevel(); resetPlayer(); bumps = []; popups = []; checkX = null; invuln = 0; state = 'play'; }
function respawn() { // mulai lagi dari checkpoint terakhir (koin & skor tetap)
  resetPlayer(); p.x = checkX; popups = []; invuln = 120; state = 'play';
}
function activateCheckpoint(c) {
  if (checkX === c * TILE) return;
  checkX = c * TILE;
  for (let r = 0; r < ROWS; r++) if (level[r][c] === 'K' || level[r][c] === 'k') level[r][c] = 'k';
  for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) if (cc !== c && level[r][cc] === 'k') level[r][cc] = 'K';
  addPopup(c * TILE - 20, 7 * TILE, 'CHECKPOINT!'); sfx.coin();
}
function newGame() {
  score = 0; coinCount = 0; lives = 3; totalScore = 0; currentLevel = 1;
  nightT = 0; nightShown = false; nightBanner = 0; levelBanner = 150; fade = 45;
  startLevel();
}
function nextLevel() { // naik level: skor kembali 0, nyawa & koin tetap
  currentLevel++; score = 0; nightShown = false; nightBanner = 0; levelBanner = 150; fade = 45;
  startLevel();
}

function die() {
  if (state !== 'play') return;
  state = 'dead'; p.vy = -5; p.vx = 0; p.deadT = 0; lives--; sfx.die();
}
function addPopup(x, y, text) { popups.push({ x, y, text, t: 0 }); }

function bumpBlock(c, r) {
  bumps.push({ c, r, t: 0 });
  const t = level[r][c];
  if (t === '?') {
    level[r][c] = 'U'; coinCount++; score += 200;
    addPopup(c * TILE, r * TILE - 4, '+200'); sfx.coin();
  } else sfx.bump();
}

/* ===================== UPDATE ===================== */
function updatePlay() {
  if (invuln > 0) invuln--;
  // input
  const maxV = keys.run ? 2.2 : 1.4;
  const acc = p.onGround ? 0.10 : 0.07;
  if (keys.left && !keys.right) { p.vx -= acc; p.facing = -1; }
  else if (keys.right && !keys.left) { p.vx += acc; p.facing = 1; }
  else if (p.vx > 0) p.vx = Math.max(0, p.vx - 0.08);
  else if (p.vx < 0) p.vx = Math.min(0, p.vx + 0.08);
  p.vx = Math.max(-maxV, Math.min(maxV, p.vx));

  // lompat (coyote time + jump buffer)
  if (p.onGround) p.coyote = 6; else if (p.coyote > 0) p.coyote--;
  if (jumpBuf > 0) jumpBuf--;
  if (jumpBuf > 0 && p.coyote > 0) { p.vy = -5.8; jumpBuf = 0; p.coyote = 0; sfx.jump(); }
  if (!keys.jump && p.vy < -2.2) p.vy = -2.2; // lompat pendek kalau tombol dilepas
  p.vy = Math.min(p.vy + 0.28, 6);

  // gerak
  p.x += p.vx; collideX(p);
  p.y += p.vy;
  const res = collideY(p);
  p.onGround = res.ground;
  if (res.head) bumpBlock(res.head.c, res.head.r);
  p.anim += Math.abs(p.vx) * 0.12 + 0.01;

  if (p.y > VIEW_H + 16) { die(); return; }

  // koin & bendera
  const c0 = Math.floor(p.x / TILE), c1 = Math.floor((p.x + p.w - 1) / TILE);
  const r0 = Math.floor(p.y / TILE), r1 = Math.floor((p.y + p.h - 1) / TILE);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const t = level[r] && level[r][c];
    if (t === 'c') { level[r][c] = ' '; coinCount++; score += COIN_SCORE; sfx.coin(); addPopup(c * TILE, r * TILE - 4, '+' + COIN_SCORE); }
    else if (t === 'K') activateCheckpoint(c);
    else if (t === 'F' && state === 'play') { state = 'win'; winT = 0; score += 1000; totalScore += score; sfx.win(); }
  }

  // musuh
  const margin = 48;
  for (const e of enemies) {
    if (e.squash > 0) { e.squash--; continue; }
    if (!e.alive) continue;
    if (e.x > camX + VIEW_W + margin || e.x < camX - 64) continue;
    e.anim++;
    e.vy = Math.min(e.vy + 0.28, 6);
    const dir = e.vx;
    e.x += e.vx;
    if (collideX(e)) e.vx = -dir;
    e.y += e.vy;
    const er = collideY(e);
    if (er.ground) {
      const ahead = e.vx > 0 ? e.x + e.w + 1 : e.x - 1;
      if (!solidAt(Math.floor(ahead / TILE), Math.floor((e.y + e.h + 1) / TILE))) e.vx = -e.vx;
    }
    if (e.y > VIEW_H + 40) { e.alive = false; continue; }

    if (state === 'play' && overlap(p, e)) {
      if (p.vy > 0.5 && (p.y + p.h) - e.y < 10) {
        e.alive = false; e.squash = 30;
        p.vy = keys.jump ? -5 : -3.2;
        score += 100; addPopup(e.x, e.y - 6, '+100'); sfx.stomp();
      } else if (invuln <= 0) die();
    }
  }

  camX = Math.max(0, Math.min(COLS * TILE - VIEW_W, Math.round(p.x + p.w / 2 - VIEW_W / 2)));
}

function updateDead() {
  p.deadT++;
  if (p.deadT > 20) { p.vy = Math.min(p.vy + 0.28, 6); p.y += p.vy; }
  if (p.deadT > 120) { if (lives > 0) { if (checkX !== null) respawn(); else startLevel(); } else state = 'over'; }
}

function update() {
  tick++;
  // ganti ke tema malam pelan-pelan saat skor mencapai NIGHT_SCORE
  const nTarget = score >= NIGHT_SCORE ? 1 : 0;
  nightT += Math.max(-1 / 120, Math.min(1 / 120, nTarget - nightT));
  if (score >= NIGHT_SCORE && !nightShown) { nightShown = true; nightBanner = 180; sfx.night(); }
  if (nightBanner > 0) nightBanner--;
  if (state === 'win') winT++;
  if (levelBanner > 0) levelBanner--;
  if (fade > 0) fade--;
  if (typeof updateMusic === 'function') updateMusic();
  if (state === 'play') updatePlay();
  else if (state === 'dead') updateDead();
  for (const b of bumps) b.t++;
  bumps = bumps.filter((b) => b.t < 8);
  for (const q of popups) { q.t++; q.y -= 0.6; }
  popups = popups.filter((q) => q.t < 40);
}

/* ===================== GAMBAR ===================== */
const STARS = Array.from({ length: 60 }, () => ({
  x: Math.random() * MAX_W, y: 8 + Math.random() * 150, s: Math.random() < 0.3 ? 2 : 1, ph: Math.floor(Math.random() * 90),
}));
function drawStars() {
  ctx.globalAlpha = nightT;
  for (const st of STARS) {
    const x = (((st.x - camX * 0.1) % MAX_W) + MAX_W) % MAX_W;
    if (x > VIEW_W) continue;
    if (Math.floor((tick + st.ph) / 30) % 3 === 0) rect(x, st.y, 1, 1, '#9aa4d8');
    else rect(x, st.y, st.s, st.s, '#ffffff');
  }
  ctx.globalAlpha = 1;
}
function drawMoon() {
  ctx.globalAlpha = nightT;
  const x = VIEW_W - 92, y = 46, c = '#f8f4c8', sh = '#d8d49a';
  rect(x + 6, y, 12, 2, c); rect(x + 3, y + 2, 18, 2, c); rect(x, y + 4, 24, 16, c);
  rect(x + 3, y + 20, 18, 2, c); rect(x + 6, y + 22, 12, 2, c);
  rect(x + 5, y + 7, 4, 4, sh); rect(x + 14, y + 12, 5, 5, sh); rect(x + 8, y + 16, 3, 3, sh);
  ctx.globalAlpha = 1;
}

function drawBackground() {
  const n = nightT;
  rect(0, 0, VIEW_W, VIEW_H, mix('#5c94fc', '#0e1744', n));
  if (n > 0) { drawStars(); drawMoon(); }
  // bukit (parallax)
  const hill = mix('#2c9c2c', '#17572f', n), eye = mix('#106010', '#0a2c18', n);
  const hx = -(camX * 0.5) % 320;
  for (let k = -1; k < 3; k++) {
    const bx = hx + k * 320 + 40;
    rect(bx, 192, 80, 16, hill); rect(bx + 8, 176, 64, 16, hill);
    rect(bx + 20, 160, 40, 16, hill); rect(bx + 30, 150, 20, 10, hill);
    rect(bx + 26, 170, 4, 6, eye); rect(bx + 50, 170, 4, 6, eye);
  }
  // awan (parallax)
  const cw = mix('#ffffff', '#6f7db4', n), cs = mix('#d8e8ff', '#4d5b8f', n);
  const cx = -(camX * 0.3) % 400;
  for (let k = -1; k < 3; k++) {
    for (const [ox, oy] of [[40, 30], [180, 56], [300, 24]]) {
      const x = cx + k * 400 + ox;
      rect(x + 8, oy, 32, 8, cw); rect(x, oy + 8, 48, 8, cw); rect(x + 4, oy + 16, 40, 4, cs);
    }
  }
}

function drawTile(t, c, r, x, y) {
  switch (t) {
    case '#': {
      rect(x, y, 16, 16, '#b5651d');
      if (!(level[r - 1] && solidAt(c, r - 1))) { rect(x, y, 16, 4, '#3cb043'); rect(x, y + 4, 16, 1, '#1e7a2a'); }
      rect(x + 3, y + 8, 4, 2, '#8a4a12'); rect(x + 10, y + 12, 4, 2, '#8a4a12');
      break;
    }
    case 'B': {
      rect(x, y, 16, 16, '#c8582a');
      rect(x, y + 7, 16, 1, '#5a2a10'); rect(x, y + 15, 16, 1, '#5a2a10'); rect(x, y, 16, 1, '#e8885a');
      rect(x + 7, y, 1, 7, '#5a2a10'); rect(x + 3, y + 8, 1, 7, '#5a2a10'); rect(x + 11, y + 8, 1, 7, '#5a2a10');
      break;
    }
    case '?': {
      const f = Math.floor(tick / 20) % 4 === 3 ? '#f8e060' : '#f8b800';
      rect(x, y, 16, 16, f); rect(x, y, 16, 1, '#fff0a0'); rect(x, y + 15, 16, 1, '#a06000');
      rect(x, y, 1, 16, '#fff0a0'); rect(x + 15, y, 1, 16, '#a06000');
      rect(x + 2, y + 2, 1, 1, '#a06000'); rect(x + 13, y + 2, 1, 1, '#a06000');
      rect(x + 2, y + 13, 1, 1, '#a06000'); rect(x + 13, y + 13, 1, 1, '#a06000');
      QMARK.forEach((row, yy) => { for (let xx = 0; xx < 8; xx++) if (row[xx] === '#') rect(x + 4 + xx, y + 4 + yy, 1, 1, '#7a3a00'); });
      break;
    }
    case 'U': {
      rect(x, y, 16, 16, '#8a6a4a'); rect(x, y, 16, 1, '#b8987a'); rect(x, y + 15, 16, 1, '#503820');
      rect(x + 2, y + 2, 1, 1, '#503820'); rect(x + 13, y + 2, 1, 1, '#503820');
      rect(x + 2, y + 13, 1, 1, '#503820'); rect(x + 13, y + 13, 1, 1, '#503820');
      break;
    }
    case 'T': {
      const right = level[r][c - 1] === 'T';
      const cap = !(level[r - 1] && level[r - 1][c] === 'T');
      rect(x, y, 16, 16, '#00a800');
      rect(x + (right ? 15 : 0), y, 1, 16, '#005800');
      if (!right) rect(x + 3, y, 2, 16, '#80e020'); else rect(x + 10, y, 2, 16, '#007800');
      if (cap) { rect(x, y, 16, 1, '#005800'); rect(x, y + 6, 16, 1, '#005800'); rect(x + (right ? 0 : 3), y + 1, 2, 5, '#80e020'); }
      break;
    }
    case 'c': {
      const w = [2, 4, 6, 4][Math.floor(tick / 8) % 4];
      rect(x + 8 - w / 2, y + 3, w, 10, '#f8d800');
      if (w > 2) rect(x + 8 - w / 2 + 1, y + 5, Math.max(1, w - 2), 6, '#f8a800');
      break;
    }
    case 'K': case 'k': {
      rect(x + 7, y, 2, 16, '#c8c8c8');
      if (!(level[r - 1] && (level[r - 1][c] === 'K' || level[r - 1][c] === 'k'))) {
        const col = t === 'k' ? '#40e060' : '#e83030';
        rect(x + 9, y + 1, 7, 6, col); rect(x + 9, y + 1, 7, 1, '#ffffff80');
        rect(x + 6, y - 1, 4, 2, '#f8d800');
      }
      break;
    }
    case 'F': {
      rect(x + 7, y, 2, 16, '#e8e8e8');
      if (!(level[r - 1] && level[r - 1][c] === 'F')) {
        rect(x + 5, y - 2, 6, 6, '#f8d800');
        for (let i = 0; i < 6; i++) rect(x + 7 - (12 - 2 * i), y + 4 + i * 2, 12 - 2 * i, 2, '#e83030');
      }
      break;
    }
  }
}

function drawWorld() {
  const c0 = Math.floor(camX / TILE), c1 = Math.min(COLS - 1, c0 + Math.ceil(VIEW_W / TILE) + 1);
  for (let r = 0; r < ROWS; r++) for (let c = c0; c <= c1; c++) {
    const t = level[r][c];
    if (t === ' ') continue;
    let x = c * TILE - camX, y = r * TILE;
    const b = bumps.find((bb) => bb.c === c && bb.r === r);
    if (b) y -= Math.round(Math.sin((b.t / 8) * Math.PI) * 5);
    drawTile(t, c, r, x, y);
  }
}

function drawEnemies() {
  for (const e of enemies) {
    if (!e.alive && e.squash <= 0) continue;
    const x = e.x - camX - 1, y = e.y - 2;
    if (x < -20 || x > VIEW_W + 20) continue;
    const img = imgReady(enemyImg) ? enemyImg : enemySprites[Math.floor(e.anim / 10) % 2];
    if (e.squash > 0) drawSprite(img, x, y + 10, 16, 6, false);
    else drawSprite(img, x, y, 16, 16, false);
  }
}

function drawPlayer() {
  if (invuln > 0 && Math.floor(tick / 4) % 2 === 0) return; // berkedip saat kebal
  if (playerImg && !playerImg.complete && tick < 180) return; // tunggu maksimal ±3 detik
  let img, bob = 0;
  const air = state === 'dead' || !p.onGround, moving = Math.abs(p.vx) > 0.2;
  if (imgReady(playerImg)) {
    img = playerImg;
    if (air) {
      if (imgReady(jumpImg)) img = jumpImg;
    } else if (moving) {
      const runs = runImgs.filter(imgReady);
      if (runs.length) img = runs[Math.floor(p.anim) % runs.length];
      else bob = Math.floor(p.anim * 2) % 2 ? -1 : 0; // belum ada gambar lari: goyang naik-turun
    }
  } else if (air) img = playerSprites.jump;
  else if (moving) img = Math.floor(p.anim) % 2 ? playerSprites.run : playerSprites.idle;
  else img = playerSprites.idle;
  let dy = p.y + bob, dh = p.h;
  if (!air && !moving) { // diam: badan naik-turun pelan seperti bernapas (kaki tetap di tanah)
    const br = Math.round((Math.sin(tick * BREATH_SPEED) + 1) / 2 * BREATH_PX);
    dy -= br; dh += br;
  }
  drawSprite(img, p.x - camX, dy, p.w, dh, p.facing < 0);
}

function text(str, x, y, col = '#fff', align = 'left') {
  ctx.font = '8px "Press Start 2P", monospace';
  ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillStyle = '#000'; ctx.fillText(str, x + 1, y + 1);
  ctx.fillStyle = col; ctx.fillText(str, x, y);
}

function drawHUD() {
  const mid = Math.round(VIEW_W / 2) - 24, right = VIEW_W - 104;
  text('SCORE', 8, 6); text(String(score).padStart(6, '0'), 8, 16);
  text('COINS', mid, 6); text('x' + String(coinCount).padStart(2, '0'), mid + 8, 16, '#f8d800');
  text('LIVES', right, 6); text('x' + Math.max(0, lives), right + 8, 16);
  text('LEVEL ' + currentLevel, 8, 28, '#5cf8a8');
}

function overlay(lines) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 70, VIEW_W, 100);
  lines.forEach(([s, col, dy]) => text(s, VIEW_W / 2, 70 + dy, col, 'center'));
}

function draw() {
  drawBackground();
  drawWorld();
  drawEnemies();
  if (nightT > 0) { ctx.fillStyle = 'rgba(8,12,60,' + (0.26 * nightT).toFixed(3) + ')'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  drawPlayer();
  for (const q of popups) text(q.text, q.x - camX, q.y, '#fff');
  drawHUD();
  if (nightBanner > 0) {
    ctx.globalAlpha = Math.min(1, nightBanner / 30);
    text('MALAM TIBA!', VIEW_W / 2, 56, '#f8f4c8', 'center');
    ctx.globalAlpha = 1;
  }
  if (levelBanner > 0 && state === 'play') {
    ctx.globalAlpha = Math.min(1, levelBanner / 30);
    text('LEVEL ' + currentLevel, VIEW_W / 2, 90, '#ffffff', 'center');
    ctx.globalAlpha = 1;
  }
  if (fade > 0) { ctx.fillStyle = 'rgba(0,0,0,' + (fade / 45).toFixed(3) + ')'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }

  const blink = Math.floor(tick / 30) % 2 === 0;
  if (state === 'title') {
    overlay([
      ['PIXEL RUN', '#f8d800', 18],
      ['ARROWS/WASD: GERAK', '#fff', 46],
      ['SPACE: LOMPAT  SHIFT: LARI', '#fff', 60],
      [blink ? 'TEKAN ENTER / TAP' : '', '#5cf8a8', 80],
    ]);
  } else if (state === 'over') {
    overlay([['GAME OVER', '#e83030', 20], ['LEVEL ' + currentLevel + '  SKOR ' + score, '#fff', 46], [blink ? 'ENTER UNTUK ULANG' : '', '#5cf8a8', 74]]);
  } else if (state === 'win') {
    if (currentLevel >= MAX_LEVEL) {
      overlay([['GAME TAMAT!', '#f8d800', 18], ['TOTAL SKOR ' + totalScore, '#fff', 44], ['SELAMAT!', '#f8f4c8', 58], [blink ? 'ENTER UNTUK MAIN LAGI' : '', '#5cf8a8', 78]]);
    } else {
      overlay([['LEVEL ' + currentLevel + ' SELESAI!', '#f8d800', 18], ['SKOR ' + score, '#fff', 44], ['SKOR AKAN DIRESET', '#aab', 58], [blink && winT > 60 ? 'ENTER: LEVEL ' + (currentLevel + 1) : '', '#5cf8a8', 78]]);
    }
  }
}

/* ===================== INPUT ===================== */
function startPressed() {
  initAudio();
  if (state === 'title' || state === 'over') newGame();
  else if (state === 'win' && winT > 60) { if (currentLevel < MAX_LEVEL) nextLevel(); else newGame(); }
}
function setKey(code, down) {
  switch (code) {
    case 'ArrowLeft': case 'KeyA': keys.left = down; break;
    case 'ArrowRight': case 'KeyD': keys.right = down; break;
    case 'ArrowUp': case 'KeyW': case 'Space': case 'KeyZ':
      if (down && !keys.jump) jumpBuf = 6;
      keys.jump = down; break;
    case 'ShiftLeft': case 'ShiftRight': case 'KeyX': keys.run = down; break;
    default: return false;
  }
  return true;
}
window.addEventListener('keydown', (e) => {
  initAudio();
  if (e.code === 'Enter' || (e.code === 'Space' && state !== 'play' && state !== 'dead')) { startPressed(); e.preventDefault(); return; }
  if (setKey(e.code, true)) e.preventDefault();
});
window.addEventListener('keyup', (e) => { if (setKey(e.code, false)) e.preventDefault(); });
window.addEventListener('blur', () => { keys.left = keys.right = keys.jump = keys.run = false; });

// kontrol sentuh
const codeMap = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'Space', run: 'KeyX' };
document.querySelectorAll('[data-key]').forEach((el) => {
  const code = codeMap[el.dataset.key];
  const on = (e) => { e.preventDefault(); initAudio(); startPressed(); setKey(code, true); };
  const off = (e) => { e.preventDefault(); setKey(code, false); };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('pointerleave', off);
});
canvas.addEventListener('pointerdown', () => { initAudio(); startPressed(); });

/* ===================== FULLSCREEN ===================== */
function toggleFullscreen() {
  const d = document, el = d.documentElement;
  if (!(d.fullscreenElement || d.webkitFullscreenElement)) {
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    const lock = () => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* abaikan */ } };
    const r = req.call(el);
    if (r && r.then) r.then(lock).catch(() => {}); else lock();
  } else {
    (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  }
}
window.addEventListener('keydown', (e) => { if (e.code === 'KeyF') toggleFullscreen(); }); // tekan F

const fsBtn = document.createElement('button');
fsBtn.textContent = '\u26F6';
fsBtn.setAttribute('aria-label', 'Layar penuh');
fsBtn.style.cssText = 'position:fixed;top:8px;right:8px;width:40px;height:40px;font-size:20px;border-radius:8px;' +
  'border:2px solid #fff8;background:#00000060;color:#fff;z-index:10;touch-action:manipulation;';
fsBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
fsBtn.addEventListener('click', (e) => { e.preventDefault(); toggleFullscreen(); fsBtn.blur(); });
if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) fsBtn.style.display = 'none';
document.body.appendChild(fsBtn);

// Saran putar HP ke landscape
const hint = document.createElement('div');
hint.textContent = 'Putar HP ke mode landscape (miring) biar lebih luas';
hint.style.cssText = 'position:fixed;top:0;left:0;right:0;padding:8px;text-align:center;font:12px monospace;' +
  'color:#fff;background:#000a;z-index:9;display:none;pointer-events:none;';
document.body.appendChild(hint);
function updateHint() {
  const touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  hint.style.display = touch && window.innerHeight > window.innerWidth ? 'block' : 'none';
}
window.addEventListener('resize', updateHint);
updateHint();

for (const n of ['apple-mobile-web-app-capable', 'mobile-web-app-capable']) {
  const m = document.createElement('meta'); m.name = n; m.content = 'yes'; document.head.appendChild(m);
}

/* ===================== LOOP ===================== */
buildLevel(); // level untuk latar layar judul
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(100, now - last); last = now;
  const step = 1000 / 60;
  while (acc >= step) { update(); acc -= step; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ===================== BACKSOUND (siang & malam) ===================== */
const MUSIC_DAY = 'assets/ewfspeedup.mp3';          // lagu SIANG
const MUSIC_NIGHT = 'assets/dearmydarlingmalam.mp3';  // lagu MALAM
let volDay = 3.5;                       // penguat lagu SIANG (1 = 100% normal, 3.5 = 3.5x lebih keras)
let volNight = 3.0;                     // penguat lagu MALAM (1 = 100% normal, 3.0 = 3x lebih keras)
const FADE_SECONDS = 4;                 // lama pergantian lagu

const bgmDay = new Audio(MUSIC_DAY), bgmNight = new Audio(MUSIC_NIGHT);
bgmDay.loop = bgmNight.loop = true;
bgmDay.preload = 'auto'; bgmDay.load();           // lagu siang dimuat dulu
bgmNight.preload = 'none';                        // lagu malam menunggu giliran (tidak berebut koneksi)
let nightLoadStarted = false;
function loadNightMusic() {
  if (nightLoadStarted) return;
  nightLoadStarted = true; bgmNight.preload = 'auto'; bgmNight.load();
}
bgmDay.addEventListener('canplaythrough', loadNightMusic, { once: true });  // lagu siang siap -> mulai muat lagu malam
setTimeout(loadNightMusic, 8000);                                           // jaga-jaga kalau lagu siang lambat
let nightMusicOk = true, musicMix = 0, bgmStarted = false; // musicMix: 0 = lagu siang ... 1 = lagu malam
bgmNight.addEventListener('error', () => { nightMusicOk = false; });  // lagu malam tidak ada: tetap lagu siang
bgmDay.addEventListener('error', () => { bgmStarted = true; });       // lagu siang tidak ada: jangan dicoba terus

let gainDay = null, gainNight = null;
function setupBgmBoost() {
  if (gainDay) return;
  initAudio();
  if (!actx) return;
  if (actx.state === 'suspended') actx.resume();
  try {
    const srcDay = actx.createMediaElementSource(bgmDay);
    gainDay = actx.createGain();
    gainDay.gain.value = volDay;
    srcDay.connect(gainDay);
    gainDay.connect(actx.destination);

    const srcNight = actx.createMediaElementSource(bgmNight);
    gainNight = actx.createGain();
    gainNight.gain.value = volNight;
    srcNight.connect(gainNight);
    gainNight.connect(actx.destination);
  } catch (e) { /* gunakan volume standar jika gagal */ }
}

function startBgm() {
  if (bgmStarted) return;
  setupBgmBoost();
  bgmStarted = true;
  bgmDay.volume = gainDay ? 1 : Math.min(1, volDay);
  bgmDay.play().catch(() => { bgmStarted = false; });
}
window.addEventListener('keydown', startBgm);
window.addEventListener('pointerdown', startBgm);

// Dipanggil tiap frame: campur dua lagu pelan-pelan (crossfade) sesuai skor
function updateMusic() {
  if (!bgmStarted) return;
  if (actx && actx.state === 'suspended') actx.resume();
  if (score >= NIGHT_SCORE * 0.5) loadNightMusic();
  const nightReady = nightMusicOk && bgmNight.readyState >= 3;
  const target = score >= NIGHT_SCORE && (nightReady || musicMix > 0) ? 1 : 0;
  const step = 1 / (FADE_SECONDS * 60);
  musicMix += Math.max(-step, Math.min(step, target - musicMix));
  if (musicMix > 0 && bgmNight.paused) { bgmNight.currentTime = 0; bgmNight.play().catch(() => {}); } // lagu malam mulai dari awal
  if (musicMix < 1 && bgmDay.paused) { bgmDay.currentTime = 0; bgmDay.play().catch(() => {}); }
  const dLevel = volDay * Math.cos(musicMix * Math.PI / 2);
  const nLevel = volNight * Math.sin(musicMix * Math.PI / 2);
  if (gainDay && gainNight) {
    gainDay.gain.value = dLevel;
    gainNight.gain.value = nLevel;
    bgmDay.volume = 1;
    bgmNight.volume = 1;
  } else {
    bgmDay.volume = Math.min(1, dLevel);
    bgmNight.volume = Math.min(1, nLevel);
  }
  if (musicMix >= 1 && !bgmDay.paused) bgmDay.pause();
  if (musicMix <= 0 && !bgmNight.paused) bgmNight.pause();
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') { const m = !bgmDay.muted; bgmDay.muted = m; bgmNight.muted = m; }   // M = mute
  // volume lagu SIANG:  -  pelan,  =  keras
  if (e.code === 'Minus') { volDay = Math.max(0, +(volDay - 0.2).toFixed(2)); console.log('volume lagu siang:', volDay); }
  if (e.code === 'Equal') { volDay = Math.min(10, +(volDay + 0.2).toFixed(2)); console.log('volume lagu siang:', volDay); }
  // volume lagu MALAM:  [  pelan,  ]  keras
  if (e.code === 'BracketLeft') { volNight = Math.max(0, +(volNight - 0.2).toFixed(2)); console.log('volume lagu malam:', volNight); }
  if (e.code === 'BracketRight') { volNight = Math.min(10, +(volNight + 0.2).toFixed(2)); console.log('volume lagu malam:', volNight); }
});
