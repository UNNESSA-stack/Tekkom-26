/* ==========================================================
   main.js — layar & menu, peraturan, layar penuh, kontrol sentuh,
   input, koin, level, dan loop utama
   ========================================================== */

// ---------- Elemen HTML yang dipakai ----------
const $ = (id) => document.getElementById(id);
const el = {
  menuBg: $('menu-bg'),
  selectGrid: $('select-grid'), characterGrid: $('character-grid'), howtoList: $('howto-list'),
  soundBtn: $('sound-btn'), softBtn: $('soft-btn'), fullscreenBtn: $('fullscreen-btn'), resetBtn: $('reset-btn'),
  hint: $('hint'), score: $('score'), coins: $('coins'), coinLabel: $('coin-label'), lives: $('lives'),
  fullBtn: $('full-btn'), touch: $('touch-controls'),
  gameOver: $('game-over'), finalScore: $('final-score'), newBest: $('new-best'),
  rules: $('rules'), rulesTitle: $('rules-title'), rulesPreview: $('rules-preview'),
  rulesGoal: $('rules-goal'), rulesList: $('rules-list'),
  rulesOk: $('rules-ok'), rulesBack: $('rules-back'),
};
const RESTART_DELAY_MS = 350;     // jeda setelah game over sebelum bisa restart
const COUNTDOWN_SECONDS = 2.4;    // hitung mundur 3-2-1 sebelum game mulai

// ---------- Layar ----------
const screens = {};
document.querySelectorAll('.screen').forEach(s => { screens[s.id.replace('screen-', '')] = s; });
let currentScreen = 'title';

/** Tampilkan satu layar: 'title' | 'select' | 'characters' | 'settings' | 'howto' | 'play' */
function showScreen(name) {
  currentScreen = name;
  document.body.dataset.screen = name;
  for (const key in screens) screens[key].hidden = key !== name;
  if (name === 'select') renderSelect();
  if (name === 'characters') renderCharacters();
  if (name === 'settings') renderSettings();
  if (name === 'howto') renderHowTo();
  window.scrollTo(0, 0);
}

// Semua tombol dengan data-go="..." berpindah layar
document.querySelectorAll('[data-go]').forEach(btn => {
  btn.onclick = () => showScreen(btn.dataset.go);
});

// ---------- Latar animasi menu ----------
const menuDims = { w: 800, h: 600, dpr: 1 };
function resizeMenuBg() {
  menuDims.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  menuDims.w = window.innerWidth;
  menuDims.h = window.innerHeight;
  el.menuBg.width = Math.round(menuDims.w * menuDims.dpr);
  el.menuBg.height = Math.round(menuDims.h * menuDims.dpr);
}
window.addEventListener('resize', resizeMenuBg);

// ---------- Gambar pratinjau game (dipakai di kartu pilih game dan jendela peraturan) ----------
/** Gambar satu adegan contoh dari game ke canvasEl, tanpa mengganggu game lain */
function renderPreview(game, canvasEl) {
  const saved = { score: state.score, invincible: state.invincible };
  state.score = game.previewScore || 0;
  state.invincible = 0;
  withContext(canvasEl.getContext('2d'), () => {
    game.init();
    const coins = game.preview ? game.preview() : [];
    game.draw();
    for (const coin of coins) drawCoin(coin);
  });
  state.score = saved.score;
  state.invincible = saved.invincible;
}

// ---------- Layar: pilih game ----------
function renderSelect() {
  el.selectGrid.innerHTML = '';
  for (const game of GAMES) {
    const card = document.createElement('button');
    card.className = 'card';
    card.style.background = `linear-gradient(145deg, ${game.theme[0]}, ${game.theme[1]})`;

    const preview = document.createElement('canvas');
    preview.className = 'preview';
    preview.width = 640; preview.height = 360;
    renderPreview(game, preview);
    card.appendChild(preview);

    const text = document.createElement('div');
    text.className = 'card-text';
    text.innerHTML =
      `<b>${game.name}</b>` +
      `<span class="desc">${game.description}</span>` +
      `<span class="chips"><span class="chip">Karakter: ${CHARACTERS[characterFor(game)].name}</span>` +
      `<span class="chip">Terbaik: ${best[game.id] || 0} m</span></span>`;
    card.appendChild(text);

    card.onclick = () => openRules(game);          // peraturan ditampilkan dulu sebelum main
    el.selectGrid.appendChild(card);
  }
}

// ---------- Layar: pilih karakter ----------
function renderCharacters() {
  el.characterGrid.innerHTML = '';

  const auto = document.createElement('button');
  auto.className = 'char-card char-auto' + (settings.character === 'auto' ? ' selected' : '');
  auto.innerHTML = '<b>Otomatis</b><span>Tiap game memakai tokoh bawaannya</span>';
  auto.onclick = () => { settings.character = 'auto'; save('settings', settings); renderCharacters(); sfx('coin'); };
  el.characterGrid.appendChild(auto);

  for (const id of CHARACTER_IDS) {
    const card = document.createElement('button');
    card.className = 'char-card' + (settings.character === id ? ' selected' : '');
    const portrait = document.createElement('canvas');
    portrait.width = 160; portrait.height = 160;
    drawPortrait(portrait, id);
    card.appendChild(portrait);
    const label = document.createElement('div');
    label.innerHTML = `<b>${CHARACTERS[id].name}</b><br><span>${CHARACTERS[id].desc}</span>`;
    card.appendChild(label);
    card.onclick = () => { settings.character = id; save('settings', settings); renderCharacters(); sfx('coin'); };
    el.characterGrid.appendChild(card);
  }
}

// ---------- Layar: cara main ----------
function renderHowTo() {
  el.howtoList.innerHTML = '';
  for (const game of GAMES) {
    const row = document.createElement('div');
    row.className = 'row how';
    row.innerHTML = `<div><b>${game.name}</b><span>${game.goal}</span></div><span>${game.controls}</span>`;
    el.howtoList.appendChild(row);
  }
}

// ---------- Layar: pengaturan ----------
function touchEnabled() {
  const isTouchDevice = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
  return settings.touch === 'on' || (settings.touch === 'auto' && isTouchDevice);
}
function applyTouchMode() { document.body.classList.toggle('touch', touchEnabled()); }
function applySoftColors() { document.body.classList.toggle('soft', settings.soft); }   // warna lebih lembut di semua gambar

function renderSettings() {
  el.soundBtn.textContent = settings.sound ? 'Nyala' : 'Mati';
  el.soundBtn.classList.toggle('on', settings.sound);
  el.softBtn.textContent = settings.soft ? 'Nyala' : 'Mati';
  el.softBtn.classList.toggle('on', settings.soft);
  el.fullscreenBtn.textContent = settings.fullscreen ? 'Nyala' : 'Mati';
  el.fullscreenBtn.classList.toggle('on', settings.fullscreen);
  document.querySelectorAll('[data-diff]').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.diff) === settings.difficulty);
  });
  document.querySelectorAll('[data-touch]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.touch === settings.touch);
  });
}

el.soundBtn.onclick = () => { settings.sound = !settings.sound; save('settings', settings); renderSettings(); sfx('coin'); };
el.softBtn.onclick = () => { settings.soft = !settings.soft; save('settings', settings); applySoftColors(); renderSettings(); };
el.fullscreenBtn.onclick = () => { settings.fullscreen = !settings.fullscreen; save('settings', settings); renderSettings(); };
document.querySelectorAll('[data-diff]').forEach(btn => {
  btn.onclick = () => { settings.difficulty = Number(btn.dataset.diff); save('settings', settings); renderSettings(); };
});
document.querySelectorAll('[data-touch]').forEach(btn => {
  btn.onclick = () => { settings.touch = btn.dataset.touch; save('settings', settings); applyTouchMode(); renderSettings(); };
});
el.resetBtn.onclick = () => {
  if (!confirm('Hapus semua skor tertinggi?')) return;
  for (const key in best) delete best[key];
  save('best', best);
};

// ---------- Peraturan (muncul sebelum main) ----------
let pendingGame = null;

function openRules(game) {
  pendingGame = game;
  el.rulesTitle.textContent = game.name;
  renderPreview(game, el.rulesPreview);
  el.rulesGoal.textContent = game.goal;

  el.rulesList.innerHTML = '';
  for (const line of game.rules) {                    // peraturan singkat saja (2-3 baris)
    const li = document.createElement('li');
    li.textContent = line;
    el.rulesList.appendChild(li);
  }
  el.rules.hidden = false;
}
function closeRules() { el.rules.hidden = true; pendingGame = null; }

el.rulesBack.onclick = closeRules;
el.rulesOk.onclick = () => { const game = pendingGame; closeRules(); startGame(game); };

// ---------- Layar penuh ----------
function isFull() { return screens.play.classList.contains('is-full'); }

function setFullClass(on) {
  screens.play.classList.toggle('is-full', on);
  el.fullBtn.textContent = on ? '⛶ Keluar layar penuh' : '⛶ Layar penuh';
}

function enterFullscreen() {
  const target = screens.play;
  const request = target.requestFullscreen || target.webkitRequestFullscreen;
  if (!request) { setFullClass(true); return; }          // HP yang tidak mendukung (mis. iPhone): layar penuh "pura-pura"
  try {
    const result = request.call(target);
    if (result && result.then) {
      result.then(() => {                                // di HP, coba kunci ke mode landscape
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      }).catch(() => setFullClass(true));
    }
  } catch (e) { setFullClass(true); }
}

function exitFullscreen() {
  if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { /* abaikan */ } }
  if (screen.orientation && screen.orientation.unlock) { try { screen.orientation.unlock(); } catch (e) { /* abaikan */ } }
  setFullClass(false);
}

function toggleFullscreen() { if (isFull()) exitFullscreen(); else enterFullscreen(); }
document.addEventListener('fullscreenchange', () => setFullClass(!!document.fullscreenElement));
el.fullBtn.onclick = toggleFullscreen;

// ---------- Kontrol di layar sentuh ----------
/** Bangun tombol/joystick sesuai game.touch: daftar tombol [{label, action, hold, side}] atau 'stick' */
function buildTouchControls(game) {
  el.touch.innerHTML = '';
  if (!game.touch) return;
  if (game.touch === 'stick') { el.touch.appendChild(makeStick()); return; }

  const sides = { left: document.createElement('div'), right: document.createElement('div') };
  sides.left.className = 'tc-side';
  sides.right.className = 'tc-side';
  for (const spec of game.touch) {
    const btn = document.createElement('button');
    btn.className = 'tc-btn';
    btn.textContent = spec.label;
    btn.oncontextmenu = (e) => e.preventDefault();
    btn.onpointerdown = (e) => {
      e.preventDefault();
      btn.classList.add('active');
      if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
      if (spec.key) state.keys[spec.key] = true;       // tombol arah yang ditahan (mis. geser kiri/kanan)
      if (spec.action) handleInput(spec.action);
    };
    const release = () => {
      btn.classList.remove('active');
      if (spec.key) state.keys[spec.key] = false;
      if (spec.hold && state.game && state.game.onRelease) state.game.onRelease(spec.action);
    };
    btn.onpointerup = release;
    btn.onpointercancel = release;
    sides[spec.side || 'right'].appendChild(btn);
  }
  el.touch.appendChild(sides.left);
  el.touch.appendChild(sides.right);
}

/** Joystick: menggeser kenop mengisi state.keys (dibaca game yang bergerak bebas) */
function makeStick() {
  const base = document.createElement('div');
  base.className = 'stick';
  const knob = document.createElement('div');
  knob.className = 'stick-knob';
  base.appendChild(knob);

  const setDirection = (dx, dy) => {
    const k = state.keys;
    k.left = dx < -0.3; k.right = dx > 0.3; k.up = dy < -0.3; k.down = dy > 0.3;
    knob.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
  };
  const follow = (e) => {
    const r = base.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    setDirection(dx, dy);
  };
  base.onpointerdown = (e) => { e.preventDefault(); if (base.setPointerCapture) base.setPointerCapture(e.pointerId); follow(e); };
  base.onpointermove = (e) => { if (e.buttons || e.pressure > 0) follow(e); };
  base.onpointerup = () => setDirection(0, 0);
  base.onpointercancel = () => setDirection(0, 0);
  return base;
}

// ---------- Alur permainan ----------
/** Kembalikan game dan skor ke kondisi awal */
function resetGame() {
  state.game.init();
  state.score = 0;
  state.coins = 0;
  state.coinList = [];
  state.coinTimer = 1;
  state.lives = MAX_LIVES;
  state.invincible = 0;
  state.level = 1;
  state.levelBanner = 0;
  particles.length = 0;                          // hapus sisa efek ledakan
  shakeTime = 0;
  el.gameOver.hidden = true;
}

/** Mulai game (dipanggil setelah pemain menekan "OK, Main!"): layar penuh + hitung mundur 3-2-1 */
function startGame(game) {
  state.game = game;
  resetGame();
  state.phase = 'countdown';
  state.countdown = COUNTDOWN_SECONDS;
  state.goBanner = 0;
  el.hint.textContent = game.controls;
  el.coinLabel.textContent = game.coinLabel || 'Coin';
  buildTouchControls(game);
  showScreen('play');
  if (settings.fullscreen) enterFullscreen(); else setFullClass(false);
}

function leaveGame() {
  state.game = null;
  el.touch.innerHTML = '';
  exitFullscreen();
  showScreen('select');
}

/** Dipanggil oleh game saat nyawa habis */
function endGame() {
  if (state.phase !== 'playing') return;
  state.phase = 'over';
  state.overAt = performance.now();
  sfx('over');

  const finalScore = Math.floor(state.score);
  const isNewBest = finalScore > (best[state.game.id] || 0);
  if (isNewBest) { best[state.game.id] = finalScore; save('best', best); }

  el.finalScore.textContent = finalScore;
  el.newBest.hidden = !isNewBest;
  el.gameOver.hidden = false;
}

/**
 * Dipanggil game saat pemain terkena rintangan.
 * Nyawa berkurang 1 lalu karakter berkedip & kebal sebentar; kalau nyawa habis, game over.
 * Mengembalikan true kalau nyawa benar-benar berkurang (false = sedang kebal).
 */
function hurt() {
  if (state.phase !== 'playing' || state.invincible > 0) return false;
  state.lives--;
  if (state.lives <= 0) { endGame(); return true; }
  state.invincible = INVINCIBLE_SECONDS;
  sfx('hit');
  return true;
}

// ---------- Level ----------
/** Jarak (meter) per level untuk game yang sedang dimainkan */
function levelStep() { return (state.game && state.game.levelStep) || LEVEL_STEP_DEFAULT; }

/** Naik level kalau skor sudah mencapai target level berikutnya */
function updateLevel() {
  const level = 1 + Math.floor(state.score / levelStep());
  if (level <= state.level) return;
  state.level = level;
  state.levelBanner = 1.8;
  sfx('level');
  const game = state.game;
  if (game.speed) game.speed *= LEVEL_SPEED_BONUS;       // tiap level sedikit lebih cepat
  if (game.onLevelUp) game.onLevelUp(level);
}

function retry() {
  resetGame();
  state.phase = 'playing';
}

$('back-btn').onclick = leaveGame;
$('menu-btn').onclick = leaveGame;
$('retry-btn').onclick = retry;

// ---------- Input ----------
/** action: 'ACTION' | 'LEFT' | 'RIGHT' | 'DOWN' */
function handleInput(action) {
  const game = state.game;
  if (!game || state.phase === 'countdown') return;
  // Game 1 tombol: semua tombol dianggap sama (kecuali ↓ di game yang bisa menunduk)
  if (!game.usesLeftRight && !(game.usesDown && action === 'DOWN')) action = 'ACTION';

  if (state.phase === 'over') {
    if (performance.now() - state.overAt > RESTART_DELAY_MS) retry();
  } else {
    game.onInput(action);
  }
}

const KEY_TO_ACTION = {
  ' ': 'ACTION', 'arrowup': 'ACTION', 'w': 'ACTION',
  'arrowleft': 'LEFT', 'a': 'LEFT',
  'arrowright': 'RIGHT', 'd': 'RIGHT',
  'arrowdown': 'DOWN', 's': 'DOWN',
};

// Arah berenang untuk game yang bergerak bebas (ikan): dibaca game lewat state.keys
const KEY_TO_DIR = {
  'arrowup': 'up', 'w': 'up',
  'arrowdown': 'down', 's': 'down',
  'arrowleft': 'left', 'a': 'left',
  'arrowright': 'right', 'd': 'right',
};

document.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'escape' && !el.rules.hidden) { closeRules(); return; }
  if (!state.game) return;
  if (key === 'escape') { leaveGame(); return; }
  if (KEY_TO_DIR[key]) state.keys[KEY_TO_DIR[key]] = true;
  const action = KEY_TO_ACTION[key];
  if (action) {
    e.preventDefault();
    // Menahan tombol tidak mengulang input untuk ↓, dan tidak memicu "retry" saat game over
    if (!(e.repeat && (action === 'DOWN' || state.phase !== 'playing'))) handleInput(action);
  }
});

// Tombol dilepas: berhenti berenang / berhenti menunduk
document.addEventListener('keyup', (e) => {
  const dir = KEY_TO_DIR[e.key.toLowerCase()];
  if (dir) state.keys[dir] = false;
  const game = state.game;
  if (game && game.onRelease && KEY_TO_ACTION[e.key.toLowerCase()] === 'DOWN') game.onRelease('DOWN');
});

// Pointer: game kiri/kanan dibagi dua sisi layar. Game yang bisa menunduk (Jellyfish Run):
//   mouse  -> klik kiri = aksi (lompat), TAHAN klik kanan = nunduk
//   sentuh -> tap bagian atas = aksi, TAHAN bagian bawah = nunduk
// Game lain: 1 tombol.
let duckPointer = null;                                 // jari/tombol mouse yang sedang menahan "nunduk"
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const game = state.game;
  if (!game) return;
  const rect = canvas.getBoundingClientRect();
  if (game.usesMove) {
    const p = pointerToCanvas(e);
    game.onMove(p.x, p.y);
    handleInput('ACTION');
  } else if (game.usesLeftRight) {
    handleInput(e.clientX - rect.left < rect.width / 2 ? 'LEFT' : 'RIGHT');
  } else if (game.usesDown) {
    const wantsDuck = e.pointerType === 'mouse' ? e.button === 2 : e.clientY - rect.top > rect.height * 0.5;
    if (wantsDuck) { duckPointer = e.pointerId; handleInput('DOWN'); }
    else handleInput('ACTION');
  } else {
    handleInput('ACTION');
  }
});

function releaseDuck(e) {
  if (e.pointerId !== duckPointer) return;
  if (e.type === 'pointerup' && e.pointerType === 'mouse' && e.button !== 2) return;   // klik kiri dilepas: abaikan
  duckPointer = null;
  if (state.game && state.game.onRelease) state.game.onRelease('DOWN');
}
canvas.addEventListener('pointerup', releaseDuck);
canvas.addEventListener('pointercancel', releaseDuck);
canvas.addEventListener('pointerleave', releaseDuck);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());   // klik kanan tidak membuka menu

/** Posisi pointer dalam koordinat canvas (0..WIDTH, 0..HEIGHT) */
function pointerToCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * WIDTH / rect.width, y: (e.clientY - rect.top) * HEIGHT / rect.height };
}

// Game yang bergerak bebas (Krabby Patty Feast) mengikuti mouse (tanpa klik) atau jari yang menyentuh layar
canvas.addEventListener('pointermove', (e) => {
  const game = state.game;
  if (!game || !game.usesMove || !(e.pointerType === 'mouse' || e.buttons)) return;
  const p = pointerToCanvas(e);
  game.onMove(p.x, p.y);
});

// Pindah tab/jendela: lepaskan semua tombol arah supaya karakter tidak bergerak sendiri
window.addEventListener('blur', () => { for (const dir in state.keys) state.keys[dir] = false; });

// ---------- Koin ----------
const COIN_MARGIN = 12;   // jarak aman koin dari rintangan (piksel)

/** Apakah koin ini terlalu dekat dengan rintangan? */
function coinBlocked(coin) {
  const game = state.game;
  if (!game.obstacleBoxes) return false;
  const box = {
    x: coin.x - COIN_RADIUS - COIN_MARGIN, y: coin.y - COIN_RADIUS - COIN_MARGIN,
    w: (COIN_RADIUS + COIN_MARGIN) * 2,    h: (COIN_RADIUS + COIN_MARGIN) * 2,
  };
  return game.obstacleBoxes().some(b => overlap(box, b));
}

/** Munculkan satu baris 3-5 koin; koin yang kena rintangan dilewati */
function spawnCoinRow(game) {
  if (game.spawnCoinGroup) {                       // game menyusun sendiri polanya (mis. zig-zag)
    for (const coin of game.spawnCoinGroup()) {
      if (!coinBlocked(coin)) state.coinList.push(coin);
    }
    return;
  }
  const first = game.spawnCoin();
  const step = game.coinStep || { x: 28, y: 0 };   // jarak antar koin dalam baris
  const count = Math.floor(rand(3, 6));
  for (let i = 0; i < count; i++) {
    const coin = { x: first.x + step.x * i, y: first.y + step.y * i };
    if (!coinBlocked(coin)) state.coinList.push(coin);
  }
}

function updateCoins(dt) {
  const game = state.game;

  if (game.spawnCoin || game.spawnCoinGroup) {     // game boleh punya koin otomatis
    state.coinTimer -= dt;
    if (state.coinTimer <= 0) {
      spawnCoinRow(game);
      state.coinTimer = rand(...(game.coinEvery || [0.6, 1.4]));   // makin kecil = koin makin sering
    }
  }

  const playerBox = game.playerBox();
  for (const coin of state.coinList) game.moveCoin(coin, dt);

  state.coinList = state.coinList.filter((coin) => {
    const coinBox = { x: coin.x - COIN_RADIUS, y: coin.y - COIN_RADIUS, w: COIN_RADIUS * 2, h: COIN_RADIUS * 2 };
    const collected = overlap(coinBox, playerBox);
    if (collected) { state.coins++; sfx('coin'); }
    // Rintangan yang baru muncul di luar layar bisa menimpa koin: buang koinnya sebelum terlihat
    const hidden = (coin.x > WIDTH || coin.y < 0) && coinBlocked(coin);
    return !collected && !hidden && coin.x > -30 && coin.y < HEIGHT + 30;
  });
}

// ---------- Menggambar ----------
/** Level, batang kemajuan, dan target meter berikutnya (pojok kiri atas canvas) */
function drawLevelBar() {
  const step = levelStep(), level = state.level;
  const progress = clamp((state.score - (level - 1) * step) / step, 0, 1);
  drawText('Level ' + level, 16, 28, 20, 'left', '#fff');
  rrect(16, 36, 130, 9, 4.5, 'rgba(0,0,0,.35)');
  if (progress > 0.02) rrect(16, 36, 130 * progress, 9, 4.5, '#f3d76a');
  drawText('Target ' + level * step + ' m', 16, 64, 14, 'left', '#fff');
}

/** Tulisan besar "LEVEL N!" sesaat setelah naik level */
function drawLevelBanner() {
  if (state.levelBanner <= 0) return;
  const t = state.levelBanner;
  ctx.globalAlpha = Math.min(1, t * 2);
  drawText('LEVEL ' + state.level + '!', WIDTH / 2, HEIGHT / 2 - 10, 56 + (1.8 - t) * 8, 'center', '#ffe135');
  drawText('Makin cepat!', WIDTH / 2, HEIGHT / 2 + 28, 22, 'center', '#fff');
  ctx.globalAlpha = 1;
}

/** Hitung mundur 3-2-1 dan tulisan GO! */
function drawCountdown() {
  if (state.phase === 'countdown') {
    ctx.fillStyle = 'rgba(6,35,70,.5)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const n = clamp(Math.ceil(state.countdown / (COUNTDOWN_SECONDS / 3)), 1, 3);
    drawText(state.game.name, WIDTH / 2, HEIGHT / 2 - 70, 30, 'center', '#ffe135');
    drawText(String(n), WIDTH / 2, HEIGHT / 2 + 36, 100, 'center', '#fff');
  } else if (state.goBanner > 0) {
    ctx.globalAlpha = Math.min(1, state.goBanner * 3);
    drawText('GO!', WIDTH / 2, HEIGHT / 2 + 20, 80, 'center', '#7dffb5');
    ctx.globalAlpha = 1;
  }
}

function render() {
  // Isi game + koin + ledakan (ikut bergetar saat ada ledakan)
  ctx.save();
  if (shakeTime > 0) {
    const power = 7 * shakeTime / 0.35;
    ctx.translate(rand(-power, power), rand(-power, power));
  }
  state.game.draw();
  for (const coin of state.coinList) drawCoin(coin);
  drawParticles();
  ctx.restore();

  // Header HTML: skor, nyawa, koin
  el.score.textContent = Math.floor(state.score);
  el.coins.textContent = state.coins;
  const lives = Math.max(0, state.lives);
  el.lives.textContent = '❤️'.repeat(lives) + '🖤'.repeat(MAX_LIVES - lives);

  // Di canvas: level & target (kiri), skor terbaik (kanan), banner naik level, hitung mundur
  drawLevelBar();
  drawText('Terbaik ' + (best[state.game.id] || 0) + ' m', WIDTH - 16, 30, 18, 'right', '#fff');
  drawLevelBanner();
  drawCountdown();
}

// ---------- Loop utama ----------
let lastTime = 0;

function loop(time) {
  const dt = Math.min(0.033, (time - lastTime) / 1000 || 0);   // detik sejak frame lalu
  lastTime = time;
  state.time += dt;

  if (state.game && currentScreen === 'play') {
    if (state.phase === 'countdown') {
      state.countdown -= dt;
      if (state.countdown <= 0) { state.phase = 'playing'; state.goBanner = 0.7; }
    } else if (state.phase === 'playing') {
      state.game.update(dt);
      if (state.phase === 'playing') { updateCoins(dt); updateLevel(); }   // game bisa saja baru berakhir
      state.invincible = Math.max(0, state.invincible - dt);               // waktu kebal berkurang
    }
    updateParticles(dt);
    state.levelBanner = Math.max(0, state.levelBanner - dt);
    state.goBanner = Math.max(0, state.goBanner - dt);
    render();
  } else {
    drawMenuBackground(el.menuBg, menuDims.w, menuDims.h, menuDims.dpr, state.time, currentScreen === 'title');
  }
  requestAnimationFrame(loop);
}

// ---------- Mulai ----------
resizeMenuBg();
applyTouchMode();
applySoftColors();
loadSprites(() => {                                  // foto tokoh selesai dimuat: gambar ulang pratinjau & potret
  if (currentScreen === 'select') renderSelect();
  else if (currentScreen === 'characters') renderCharacters();
});
showScreen('title');
requestAnimationFrame(loop);
