// =====================================================================
//  SONIC RUN - Endless Runner
//  - Satu game loop requestAnimationFrame + delta time
//  - Kecepatan naik terus (tempo makin cepat) -> rintangan makin berat
//  - Lompat (Space / Panah Atas / W / klik) dan SLIDE (Panah Bawah / S / swipe bawah)
//  - Burung setinggi kepala -> harus slide; koin dipakai sebagai pengecoh
//  - Game menunggu pemain (Sonic idle) sampai menekan lompat/slide/klik
//  - Backspace = pause / lanjut
// =====================================================================

var isMoving = true;       // true selama Sonic masih hidup (false setelah game over)
// Status game: 'ready' (menunggu pemain) -> 'playing' <-> 'paused' -> 'dead'
let gameState = 'ready';
let isJumping = false;     // dipakai juga oleh sonic-animation.js
let isSliding = false;     // dipakai juga oleh sonic-animation.js
window.gameSpeedFactor = 1;

// ---------- Audio ----------
function makeAudio(src) { try { return new Audio(src); } catch (e) { return null; } }
function safePlay(a) {
    if (!a) return;
    try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
// Semua file suara ada di folder audio/ (lihat audio/README.txt).
// Jika file belum ada, game tetap berjalan tanpa suara.
const audio_coin = makeAudio("audio/coin.mp3");
const audio_jump = makeAudio("audio/jump.mp3");
const audio_slide = makeAudio("audio/slide.mp3");
const audio_lose = makeAudio("audio/gameover.mp3");
const audio_explosion = makeAudio("audio/explode.mp3");
const audio_bgm = makeAudio("audio/bgm.mp3");
if (audio_bgm) { audio_bgm.loop = true; audio_bgm.volume = 0.4; }
function bgmPlay()  { if (audio_bgm) { try { const p = audio_bgm.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } }
function bgmPause() { if (audio_bgm) { try { audio_bgm.pause(); } catch (e) {} } }
function bgmStop()  { if (audio_bgm) { try { audio_bgm.pause(); audio_bgm.currentTime = 0; } catch (e) {} } }

// ---------- Elemen ----------
const area = document.getElementById('area');
const dinoEl = document.getElementById('dino');
const board = document.getElementById('board');
const groundEl = document.getElementById('ground');
const scoreEl = document.getElementById('score');
const coinEl = document.getElementById('coin');
const speedEl = document.getElementById('speed');
const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');

// ---------- Pengaturan game ----------
const START_SPEED = 300;    // px/detik di awal
const MAX_SPEED   = 3000;   // batas kecepatan
const ACCEL       = 8;      // tambahan kecepatan (px/detik) tiap 1 detik
const GRAVITY     = 2400;
const JUMP_VEL    = 840;    // puncak lompat ~147px, di udara ~0.7 detik
const AIR_TIME    = (2 * JUMP_VEL) / GRAVITY;
const FAST_FALL   = 2.4;    // pengali gravitasi saat menekan bawah di udara
const JUMP_BUFFER = 0.12;
const SLIDE_MIN   = 0.45;   // detik: slide minimal
const SLIDE_MAX   = 0.90;   // detik: slide maksimal (tidak bisa ditahan selamanya)
const SLIDE_COOLDOWN = 0.10;
const METER_PX    = 10;
const BIRD_START_SCORE = 250;
const BG_STAGE_SCORE = 1500;

// Posisi & ukuran
const PLAYER_X = 48;
const FEET_Y   = 91;        // tinggi telapak kaki Sonic dari bawah layar
const BOX_Y    = 88;
const BOX_H    = 60;
const BOX_STEP = 62;        // jarak antar box dalam satu barisan
const BIRD_HEAD = 136;      // burung tepat setinggi kepala Sonic -> harus slide
const BIRD_HIGH = 230;      // burung tinggi -> jangan lompat terlalu tinggi

// ---------- State ----------
let speed = START_SPEED;
let elapsed = 0;
let distance = 0;
let lastScore = -1;
let jumpY = 0, vy = 0, jumpBuffer = 0;
let downHeld = false, slideQueued = false, slideLocked = false, slideTime = 0, slideCooldown = 0;
let spawnCountdown = 450;
let lastTime = 0;
let rafId = 0;
let deadAt = 0;
const obstacles = [];   // {el, x, b, hx0, hx1, hy0, hy1}
const coins = [];       // {el, x, b}

function difficulty() { return Math.min(1, Math.max(0, (speed - START_SPEED) / (MAX_SPEED - START_SPEED))); }

// =====================================================================
//  BACKGROUND (tanpa garis sambungan)
// =====================================================================
// Urutan latar (berulang/loop setelah yang terakhir kembali ke latar 1):
//   1 Green Hill  ->  2 Hutan pixel  ->  3 Air terjun pixel  ->  4 Green Hill siang  ->  kembali ke 1
const BG_FILES = ['images/bg_loop_0.jpg', 'images/bg_loop_1.jpg',
                  'images/bg_loop_2.jpg', 'images/bg_loop_3.jpg'];

const BG_ASPECT = [736 / 414, 736 / 414, 560 / 272, 736 / 414];
const BG_PIXELATED = [false, true, true, false];     // latar pixel-art dibuat tajam
const bgLayers = [document.getElementById('background-a'), document.getElementById('background-b')];
let activeBackgroundLayer = 0;
let lastBackgroundStage = -1;
let groundTileW = 1731;
const GROUND_H = 100;
const GROUND_ASPECT = 2172 / 251;


function sizeLayer(layer, stage) {
    const h = Math.round(board.clientHeight || window.innerHeight);
    const w = Math.round(h * BG_ASPECT[stage] * 2);
    layer._stage = stage;
    layer._tile = w;
    layer.style.backgroundSize = w + 'px ' + h + 'px';
    layer.style.imageRendering = BG_PIXELATED[stage] ? 'pixelated' : 'auto';
}

function layoutBackground() {
    bgLayers.forEach(l => { if (l._stage !== undefined) sizeLayer(l, l._stage); });
    groundTileW = Math.round(GROUND_H * GROUND_ASPECT * 2);
    groundEl.style.backgroundSize = groundTileW + 'px ' + GROUND_H + 'px';
}

function changeBackgroundSmoothly(stage) {
    if (stage === lastBackgroundStage) return;
    if (lastBackgroundStage === -1) {            // latar pertama: tampil langsung
        lastBackgroundStage = stage;
        const first = bgLayers[activeBackgroundLayer];
        first.style.transition = 'none';
        first.style.backgroundImage = "url('" + BG_FILES[stage] + "')";
        sizeLayer(first, stage);
        first.classList.add('active');
        void first.offsetWidth;
        first.style.transition = '';
        return;
    }
    lastBackgroundStage = stage;
    const next = bgLayers[1 - activeBackgroundLayer];
    const current = bgLayers[activeBackgroundLayer];
    next.style.backgroundImage = "url('" + BG_FILES[stage] + "')";
    sizeLayer(next, stage);
    next.style.backgroundPosition = current.style.backgroundPosition;
    next.classList.add('active');
    current.classList.remove('active');
    activeBackgroundLayer = 1 - activeBackgroundLayer;
}

function updateBackground() {
    // latar bergerak lebih lambat dari tanah (efek parallax)
    bgLayers.forEach(l => {
        const x = -Math.round((distance * 0.35) % (l._tile || 1000));
        l.style.backgroundPosition = x + 'px 0px';
    });
    groundEl.style.backgroundPosition = -Math.round(distance % groundTileW) + 'px 0px';
}

// =====================================================================
//  EFFECT
// =====================================================================
function show_explode() {
    const explode = document.createElement("div");
    explode.className = "explode";
    explode.style.left = (PLAYER_X - 10) + "px";
    explode.style.bottom = (FEET_Y - 20 + jumpY) + "px";
    explode.style.marginBottom = "0";
    area.appendChild(explode);
    explode.addEventListener('animationend', function () { explode.style.display = 'none'; });
}

// =====================================================================
//  OBJEK: box, burung, koin
// =====================================================================
function areaWidth() { return area.clientWidth || window.innerWidth; }

function addBox(x, level, hasAbove) {
    const b = BOX_Y + level * BOX_H;
    const el = document.createElement("div");
    el.className = "box";
    el.style.marginBottom = "0";
    el.style.bottom = b + "px";
    el.style.left = x + "px";
    area.appendChild(el);
    
    obstacles.push({ el, x, b, hx0: 6, hx1: 56, hy0: level > 0 ? 0 : 4, hy1: hasAbove ? 60 : 52 });
}

function addBird(x, b) {
    const el = document.createElement("div");
    el.className = "bird";
    el.style.bottom = b + "px";
    el.style.left = x + "px";
    area.appendChild(el);
    obstacles.push({ el, x, b, hx0: 12, hx1: 60, hy0: 10, hy1: 38 });
}

function addCoin(x, b) {
    const el = document.createElement("div");
    el.className = "coin_sprite";
    el.style.marginBottom = "0";
    el.style.bottom = b + "px";
    el.style.left = x + "px";
    area.appendChild(el);
    coins.push({ el, x, b });
}

// =====================================================================
//  POLA RINTANGAN (makin cepat -> makin berat)
//    single  : 1 box
//    double  : 2 box berderet
//    triple  : 3 box berderet
//    stack   : 2 box ditumpuk (tinggi)
//    pyramid : 3 box, tengahnya ditumpuk 1
// =====================================================================
const PATTERNS = { single: [1], double: [1, 1], triple: [1, 1, 1], stack: [2], pyramid: [1, 2, 1] };

function pickPattern(d) {
    const pool = [['single', 3.2 - 2.4 * d]];
    if (d > 0.12) pool.push(['double', 1.4]);
    if (d > 0.35) pool.push(['triple', 1.3 + d]);
    if (d > 0.45) pool.push(['stack', 1.2]);
    if (d > 0.70) pool.push(['pyramid', 1.2]);
    let total = 0; pool.forEach(p => total += p[1]);
    let r = Math.random() * total;
    for (const p of pool) { r -= p[1]; if (r <= 0) return p[0]; }
    return 'single';
}

// Busur koin di atas barisan box (hadiah untuk yang melompat)
function coinArc(items, center, width, maxLevel) {
    const halfSpan = Math.max(190, width / 2 + 120);
    const n = Math.floor((2 * halfSpan) / 50) + 1;
    const apex = 140 + maxLevel * BOX_H;
    for (let i = 0; i < n; i++) {
        const u = -1 + (2 * i) / (n - 1);
        items.push({ k: 'coin', x: center + u * halfSpan, b: Math.round(90 + (apex - 90) * (1 - u * u)) });
    }
}

// Jebakan: deretan koin di tanah yang berakhir tepat di depan rintangan,
// memancing pemain terlambat melompat.
function coinTrap(items, leftX) {
    for (let k = 0; k < 5; k++) items.push({ k: 'coin', x: leftX - 30 - 50 * k, b: 90 });
}

function spawnNext() {
    const score = Math.floor(distance / METER_PX);
    const d = difficulty();
    const items = [];

    if (score > BIRD_START_SCORE && Math.random() < 0.28 + 0.12 * d) {
        // ---- BURUNG ----
        if (Math.random() < 0.4 + 0.4 * d) {
            // Pengecoh: baris koin tinggi tepat di depan burung. Memancing pemain
            // melompat, lalu mendarat di jalur burung. Cara aman: slide.
            for (let i = 0; i < 4; i++) items.push({ k: 'coin', x: i * 46, b: 200 });
            const cx = 69;
            items.push({ k: 'bird', x: cx + 0.27 * speed + 10, b: BIRD_HEAD });
        } else {
            const high = d > 0.4 && Math.random() < 0.3;
            items.push({ k: 'bird', x: 0, b: high ? BIRD_HIGH : BIRD_HEAD });
            if (!high && Math.random() < 0.5) {
                // hadiah koin di bawah burung (diambil sambil slide)
                for (let i = 0; i < 3; i++) items.push({ k: 'coin', x: -10 + i * 40, b: 92 });
            }
        }
    } else {
        // ---- BOX ----
        const cols = PATTERNS[pickPattern(d)];
        const width = cols.length * BOX_STEP;
        const maxLevel = Math.max(...cols);
        cols.forEach((h, i) => {
            for (let lv = 0; lv < h; lv++) {
                items.push({ k: 'box', x: i * BOX_STEP, level: lv, above: lv < h - 1 });
            }
        });
        const r = Math.random();
        const trapChance = 0.12 + 0.38 * d;
        if (r < trapChance) coinTrap(items, 0);
        else if (r < trapChance + 0.30) coinArc(items, width / 2 - 30, width, maxLevel);
    }

    // geser semua objek agar yang paling kiri muncul tepat di luar layar kanan
    let minX = Infinity, maxX = -Infinity;
    items.forEach(it => { minX = Math.min(minX, it.x); maxX = Math.max(maxX, it.x + 72); });
    const baseX = areaWidth() + 40 - minX;
    items.forEach(it => {
        const x = it.x + baseX;
        if (it.k === 'box') addBox(x, it.level, it.above);
        else if (it.k === 'bird') addBird(x, it.b);
        else addCoin(x, it.b);
    });

    // jarak ke pola berikutnya: cukup untuk lompat + mendarat + bereaksi
    spawnCountdown = (maxX - minX) + speed * (AIR_TIME + 0.2) + 250 + Math.random() * 300;
}

// =====================================================================
//  PEMAIN: lompat & slide
// =====================================================================
function startJump() {
    if (isSliding) endSlide(true);
    isJumping = true;
    vy = JUMP_VEL;
    jumpBuffer = 0;
    slideQueued = false;
    safePlay(audio_jump);
}

function jump() {
    if (!isMoving) return;
    if (gameState === 'ready') startGame();
    if (gameState !== 'playing') return;      // sedang pause
    if (jumpY === 0 && !isJumping) startJump();
    else jumpBuffer = JUMP_BUFFER;
}

function startSlide() {
    isSliding = true;
    slideTime = 0;
    slideQueued = false;
    safePlay(audio_slide);
}

function endSlide(noCooldown) {
    isSliding = false;
    slideTime = 0;
    slideCooldown = noCooldown ? 0 : SLIDE_COOLDOWN;
}

function updatePlayer(dt) {
    if (slideCooldown > 0) slideCooldown -= dt;

    if (isJumping) {
        // tekan bawah di udara = jatuh lebih cepat, lalu langsung slide saat mendarat
        const g = GRAVITY * (downHeld ? FAST_FALL : 1);
        vy -= g * dt;
        jumpY += vy * dt;
        if (jumpY <= 0) {
            jumpY = 0; vy = 0; isJumping = false;
            if (jumpBuffer > 0) startJump();
        }
    } else if (isSliding) {
        slideTime += dt;
        if (slideTime >= SLIDE_MAX) { endSlide(); slideLocked = true; }   // harus lepas tombol dulu
        else if (slideTime >= SLIDE_MIN && !downHeld && !slideQueued) endSlide();
    } else if (slideCooldown <= 0 && ((downHeld && !slideLocked) || slideQueued)) {
        startSlide();
    }

    if (jumpBuffer > 0) jumpBuffer -= dt;
    dinoEl.style.transform = jumpY > 0 ? 'translateY(' + (-jumpY).toFixed(1) + 'px)' : 'none';
}

// =====================================================================
//  DUNIA
// =====================================================================
function overlap(a0, a1, b0, b1) { return a0 < b1 && a1 > b0; }

function updateWorld(dt) {
    // hitbox Sonic (dari kiri & dari bawah layar); saat slide jadi pendek (bola)
    let sx0, sx1, sy0, sy1;
    if (isSliding) {
        sx0 = PLAYER_X + 32; sx1 = PLAYER_X + 68;
        sy0 = FEET_Y + 2;    sy1 = FEET_Y + 46;
    } else {
        sx0 = PLAYER_X + 30; sx1 = PLAYER_X + 62;
        sy0 = FEET_Y + jumpY + 2; sy1 = FEET_Y + jumpY + 68;
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= speed * dt;
        if (o.x < -150) { o.el.remove(); obstacles.splice(i, 1); continue; }
        o.el.style.left = o.x.toFixed(1) + 'px';
        if (overlap(sx0, sx1, o.x + o.hx0, o.x + o.hx1) &&
            overlap(sy0, sy1, o.b + o.hy0, o.b + o.hy1)) {
            gameOver();
            return;
        }
    }

    for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.x -= speed * dt;
        if (c.x < -100) { c.el.remove(); coins.splice(i, 1); continue; }
        c.el.style.left = c.x.toFixed(1) + 'px';
        if (overlap(sx0 - 8, sx1 + 8, c.x, c.x + 32) &&
            overlap(sy0 - 8, sy1 + 8, c.b, c.b + 26)) {
            coinEl.textContent = parseInt(coinEl.textContent, 10) + 1;
            safePlay(audio_coin);
            c.el.remove();
            coins.splice(i, 1);
        }
    }
}

function frame(now) {
    if (!isMoving || gameState !== 'playing') return;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    elapsed += dt;
    speed = Math.min(MAX_SPEED, START_SPEED + ACCEL * elapsed);
    window.gameSpeedFactor = speed / START_SPEED;
    distance += speed * dt;

    updatePlayer(dt);
    updateWorld(dt);
    if (!isMoving) return;

    spawnCountdown -= speed * dt;
    if (spawnCountdown <= 0) spawnNext();

    updateBackground();

    const score = Math.floor(distance / METER_PX);
    if (score !== lastScore) {
        lastScore = score;
        scoreEl.textContent = score;
        changeBackgroundSmoothly(Math.floor(score / BG_STAGE_SCORE) % BG_FILES.length);
    }
    if (speedEl) speedEl.textContent = window.gameSpeedFactor.toFixed(1);

    rafId = requestAnimationFrame(frame);
}

// =====================================================================
//  MULAI & PAUSE
// =====================================================================
function startGame() {
    if (gameState !== 'ready') return;
    gameState = 'playing';
    if (startScreen) startScreen.style.display = 'none';
    lastTime = performance.now();
    bgmPlay();
    rafId = requestAnimationFrame(frame);
}

function pauseGame() {
    if (gameState !== 'playing') return;
    gameState = 'paused';
    cancelAnimationFrame(rafId);
    downHeld = false; slideQueued = false; slideLocked = false;
    bgmPause();
    if (pauseScreen) pauseScreen.style.display = 'block';
    document.querySelectorAll('.coin_sprite').forEach(e => e.style.animationPlayState = 'paused');
}

function resumeGame() {
    if (gameState !== 'paused') return;
    gameState = 'playing';
    if (pauseScreen) pauseScreen.style.display = 'none';
    document.querySelectorAll('.coin_sprite').forEach(e => e.style.animationPlayState = 'running');
    lastTime = performance.now();            // supaya waktu pause tidak dihitung
    bgmPlay();
    rafId = requestAnimationFrame(frame);
}

function togglePause() {
    if (gameState === 'playing') pauseGame();
    else if (gameState === 'paused') resumeGame();
}

// =====================================================================
//  GAME OVER
// =====================================================================
function gameOver() {
    if (!isMoving) return;
    isMoving = false;
    gameState = 'dead';
    cancelAnimationFrame(rafId);
    bgmStop();
    deadAt = performance.now();
    if (isSliding) endSlide(true);
    document.getElementById('final_score').textContent = Math.floor(distance / METER_PX);
    document.getElementById('game-over').style.display = 'block';
    dinoEl.classList.add('dead');
    show_explode();
    safePlay(audio_explosion);
    if (audio_explosion) audio_explosion.onended = function () { safePlay(audio_lose); };
    document.querySelectorAll('.coin_sprite, .bird').forEach(e => e.style.animationPlayState = 'paused');
}

function retryGame() {
    document.getElementById('game-over').style.display = 'none';
    location.reload();
}

// =====================================================================
//  INPUT
// =====================================================================
window.addEventListener('keydown', function (e) {
    // Backspace = pause / lanjut (preventDefault agar browser tidak "kembali" ke halaman sebelumnya)
    if (e.code === 'Backspace') {
        e.preventDefault();
        if (!e.repeat) togglePause();
        return;
    }
    const isJumpKey = e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW';
    const isSlideKey = e.code === 'ArrowDown' || e.code === 'KeyS';
    if (!isJumpKey && !isSlideKey) return;
    e.preventDefault();

    if (!isMoving) {                              // game over -> Space = main lagi
        if (isJumpKey && !e.repeat && performance.now() - deadAt > 600) retryGame();
        return;
    }
    if (gameState === 'paused') return;           // saat pause tombol gerak diabaikan
    if (gameState === 'ready') startGame();       // tombol apa pun (lompat/slide) memulai game

    if (isJumpKey) { if (!e.repeat) jump(); return; }
    downHeld = true;
    if (!e.repeat) slideQueued = true;
});

window.addEventListener('keyup', function (e) {
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { downHeld = false; slideLocked = false; }
});
window.addEventListener('blur', function () { downHeld = false; slideQueued = false; slideLocked = false; });
// Tab disembunyikan -> otomatis pause
document.addEventListener('visibilitychange', function () { if (document.hidden) pauseGame(); });

// Layar sentuh: tap = lompat (lewat <body onclick>), swipe ke bawah = slide
let touchStartY = null;
window.addEventListener('touchstart', function (e) { touchStartY = e.touches[0].clientY; }, { passive: true });
window.addEventListener('touchend', function (e) {
    if (touchStartY === null) return;
    const dy = e.changedTouches[0].clientY - touchStartY;
    touchStartY = null;
    if (dy > 40 && isMoving && gameState !== 'paused') {
        if (gameState === 'ready') startGame();
        slideQueued = true;
    }
}, { passive: true });

// =====================================================================
//  START
// =====================================================================
window.addEventListener('resize', layoutBackground);
layoutBackground();
changeBackgroundSmoothly(0);
updateBackground();
// Game belum berjalan: Sonic idle menunggu pemain menekan lompat / slide / klik layar.
// Loop game baru dimulai oleh startGame().
