var isMoving = false;     // true = game sedang berjalan (bukan menu / jeda / game over)
let gameState = 'menu';   // 'menu' | 'playing' | 'paused' | 'countdown' | 'over'

/////////////// PENGATURAN & PENYIMPANAN ////////
// Disimpan di localStorage supaya tetap ada saat game dibuka lagi.
const SETTINGS_KEY = 'dinoRun.settings';
const BEST_KEY = 'dinoRun.best';
const TOTAL_COIN_KEY = 'dinoRun.coins';

const settings = { music: true, musicVol: 0.4, sfx: true, sfxVol: 0.8 };

function storeGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
function storeSet(key, val) { try { localStorage.setItem(key, String(val)); } catch (e) {} }

(function loadSettings() {
    try {
        const saved = JSON.parse(storeGet(SETTINGS_KEY) || '{}');
        if (typeof saved.music === 'boolean') settings.music = saved.music;
        if (typeof saved.sfx === 'boolean') settings.sfx = saved.sfx;
        if (typeof saved.musicVol === 'number') settings.musicVol = Math.min(1, Math.max(0, saved.musicVol));
        if (typeof saved.sfxVol === 'number') settings.sfxVol = Math.min(1, Math.max(0, saved.sfxVol));
    } catch (e) {}
})();
function saveSettings() { storeSet(SETTINGS_KEY, JSON.stringify(settings)); }

const BEST_LV_KEY = 'dinoRun.bestLevels';
let bestByLevel = [0, 0, 0, 0, 0];
(function loadBest() {
    try {
        const saved = JSON.parse(storeGet(BEST_LV_KEY) || 'null');
        if (Array.isArray(saved)) bestByLevel = bestByLevel.map((_, i) => parseInt(saved[i]) || 0);
        else bestByLevel[0] = parseInt(storeGet(BEST_KEY)) || 0;   // rekor lama dipindah ke Level 1
    } catch (e) {}
})();
let bestScore = bestByLevel[0];   // rekor level yang sedang dipilih
let totalCoins = parseInt(storeGet(TOTAL_COIN_KEY)) || 0;
let runCoins = 0;         // koin yang dikumpulkan pada permainan ini

// BACKGROUND MUSIC
const bgm = new Audio("audio/bgm.mp3");

bgm.loop = true;
bgm.volume = settings.musicVol;
bgm.preload = "auto";

// Volume musik saat tertabrak (game over) dikurangi 50%
const BGM_HIT_FACTOR = 0.5;
function applyBGMVolume() {
    bgm.volume = settings.musicVol * (gameState === 'over' ? BGM_HIT_FACTOR : 1);
}

// Memulai musik (dipanggil dari klik/tombol pemain, jadi tidak diblokir browser)
function playBGM() {
    if (!settings.music) return;
    applyBGMVolume();
    if (!bgm.paused) return;

    bgm.play()
        .then(() => {
            console.log("Backsound berhasil diputar!");
        })
        .catch((error) => {
            console.error("Backsound gagal diputar:", error);
        });
}

function stopBGM(reset) {
    bgm.pause();
    if (reset) bgm.currentTime = 0;
}

// AUDIO EFEK GAME
// Memakai Web Audio API: semua efek di-decode sekali di memori, jadi diputar tanpa
// jeda (latensi ~0) dan boleh tumpang-tindih (mis. ambil banyak koin berurutan).
// Jika Web Audio / fetch tidak tersedia (mis. dibuka lewat file://), otomatis
// memakai cadangan <audio> dengan beberapa salinan.
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let actx = null;
let sfxMaster = null;
try {
    if (AudioCtx) {
        actx = new AudioCtx({ latencyHint: 'interactive' });
        sfxMaster = actx.createGain();
        sfxMaster.connect(actx.destination);
    }
} catch (e) { actx = null; }

const allSfx = [];
function createSfx(src, poolSize) {
    const sfx = { src, buffer: null, pool: [], poolIdx: 0, nodes: new Set() };
    for (let i = 0; i < (poolSize || 3); i++) {
        const a = new Audio(src);
        a.preload = 'auto';
        sfx.pool.push(a);
    }
    if (actx && window.fetch) {
        fetch(src)
            .then(r => r.arrayBuffer())
            .then(buf => new Promise((ok, no) => actx.decodeAudioData(buf, ok, no)))
            .then(decoded => { sfx.buffer = decoded; })
            .catch(() => {});      // gagal -> tetap pakai cadangan <audio>
    }
    allSfx.push(sfx);
    return sfx;
}

const audio_coin      = createSfx("audio/coin.wav", 4);
const audio_jump      = createSfx("audio/jump.wav", 2);
const audio_lose      = createSfx("audio/lose.wav", 1);
const audio_explosion = createSfx("audio/explosion.wav", 1);
const audio_hurt      = createSfx("audio/hurt.wav", 2);
const audio_pogo      = createSfx("audio/pogo.wav", 2);         // ambil item pogo (boing!)
const audio_pogo_land = createSfx("audio/pogo_land.wav", 2);    // mendarat setelah lompatan pogo
const LOSE_SFX_DELAY = 0.15;   // detik; 0 = lose berbunyi bersamaan dengan explosion

// Browser memblokir suara sebelum ada interaksi; aktifkan di interaksi pertama.
function unlockAudio() {
    if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
}
['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    window.addEventListener(ev, unlockAudio, { passive: true }));

// Memutar efek suara dari awal (mengikuti pengaturan Efek Suara).
// delay = jeda dalam detik (dijadwalkan presisi di jam audio, bukan setTimeout).
function playSfx(sfx, delay) {
    if (!settings.sfx || settings.sfxVol <= 0) return;
    delay = delay || 0;

    if (actx && sfx.buffer) {
        unlockAudio();
        sfxMaster.gain.value = settings.sfxVol;
        const node = actx.createBufferSource();
        node.buffer = sfx.buffer;
        node.connect(sfxMaster);
        node.onended = () => sfx.nodes.delete(node);
        sfx.nodes.add(node);
        node.start(actx.currentTime + delay);
        return;
    }

    // Cadangan: <audio> bergiliran dari kolam
    const a = sfx.pool[sfx.poolIdx];
    sfx.poolIdx = (sfx.poolIdx + 1) % sfx.pool.length;
    a.volume = settings.sfxVol;
    const go = () => {
        try { a.currentTime = 0; } catch (e) {}
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
    };
    if (delay > 0) setTimeout(go, delay * 1000); else go();
}

function stopSfx(sfx) {
    sfx.nodes.forEach(n => { try { n.stop(); } catch (e) {} });
    sfx.nodes.clear();
    sfx.pool.forEach(a => a.pause());
}


const area = document.getElementById('area');
const dino = document.getElementById('dino');
const shadowEl = document.getElementById('shadow');
const scoreEl = document.getElementById('score');
const coinEl = document.getElementById('coin');

/////////////// KONFIGURASI ///////////////////
// Semua angka "rasa" game ada di sini, silakan diubah sesuai selera.
const CONFIG = {
    // --- Kecepatan dunia (piksel per detik) ---
    baseSpeed: 300,
    maxSpeed: 650,
    accel: 0.012,             // penambahan kecepatan per piksel jarak tempuh

    // --- Tanah ---
    groundY: 55,              // tinggi tanah dari dasar layar (px)

    // --- Fisika lompat (px & detik) ---
    gravity: 2000,            // gravitasi saat naik
    fallGravityMul: 1.25,     // saat turun gravitasi lebih berat -> lompatan terasa "snappy"
    jumpVelocity: 900,        // kecepatan awal lompat penuh  (tinggi puncak ~ 200px)
    minJumpVelocity: 520,     // kecepatan maksimum jika tombol dilepas cepat (lompat pendek)
    jumpBuffer: 0.12,         // tombol ditekan sedikit sebelum mendarat tetap dihitung (detik)

    // --- Animasi lari ---
    runFpsDivisor: 26,        // fps lari = kecepatan / angka ini  (makin kecil = kaki makin cepat)
    runFpsMin: 8,
    runFpsMax: 22,

    // --- Rintangan ---
    boxChanceCoins: 0.4,      // kemungkinan satu box dikelilingi koin

    // --- Jalan mengambang (platform yang bisa dipijak) ---
    platformChance: 0.35,     // kemungkinan rintangan berikutnya berupa jalan mengambang
    platformStartDist: 350,   // jarak (m) paling awal platform boleh muncul, supaya awal game tetap mudah
    platformStartJitter: 250, // tambahan acak 0..nilai ini (m) -> tiap permainan platform pertama muncul di jarak berbeda
    platformCooldownMin: 1,   // setelah satu jalan mengambang: minimal sekian rintangan biasa dulu
    platformCooldownMax: 3,   // ...maksimal sekian rintangan biasa (diacak tiap kali)
    platformGapJitter: 0.8,   // jarak ekstra acak sebelum jalan mengambang: 0..nilai ini (detik x kecepatan)
    coyoteTime: 0.08,         // detik: masih boleh lompat sesaat setelah kaki lepas dari tepi platform

    // --- Item buff POGO ---
    pogoChance: 0.55,         // kemungkinan sebuah jalan mengambang didahului item pogo

    // --- Item pogo "solo": muncul sendiri di tanah, TANPA harus ada jalan mengambang di atasnya ---
    pogoSoloStartDist: 250,   // jarak (m) paling awal pogo solo boleh muncul
    pogoCooldownMin: 3,       // setelah ada pogo (solo / jalan tinggi): minimal sekian rintangan dulu...
    pogoCooldownMax: 6        // ...maksimal sekian rintangan (diacak) sebelum pogo solo berikutnya
};

// Item buff pogo: diambil -> karakter otomatis melompat MELENGKUNG (parabola tinggi) lalu
// mendarat di jalan mengambang (platform) di atas. Selama melayang karakter kebal.
const POGO = {
    w: 48, h: 104,            // ukuran item di layar (px)
    hoverY: 58,               // tinggi tengah item dari tanah (px)
    hit: { w: 22, h: 46 },    // setengah lebar / tinggi area ambil
    flight: 1.45,             // lama melayang yang diincar saat item dipasang (detik) -> lompatan lebih jauh
    flightMin: 0.85,          // batas waktu melayang (detik)
    flightMax: 2.1,
    clearance: 70,            // puncak lengkungan di atas titik tertinggi (start / platform tujuan), px
    landPx: 130,              // titik mendarat dari ujung kiri platform (px)
    platSecondsMin: 1.8,      // platform tinggi: panjang diacak antara sekian ... sekian detik lari di atasnya
    platSecondsMax: 6.5,      // (makin cepat game, makin panjang dalam px)
    platMinTiles: 3, platMaxTiles: 16,
    grace: 0.4,               // detik kebal tambahan setelah mendarat
    trailEvery: 0.03,         // jeda antar bintang jejak (detik)

    // Pogo solo (tanpa platform tujuan): karakter melambung tinggi lalu turun lagi di depan
    soloFlight: 1.3,          // lama melayang (detik)
    soloHeight: 250,          // tinggi puncak lambungan dari titik awal (px), dibatasi tinggi layar
    soloTopMargin: 185,       // ruang yang disisakan di atas lambungan (tinggi karakter + HUD), px
    pickupDx: 63              // selisih x item saat tersentuh terhadap kaki karakter (px) -> untuk menata koin & rintangan
};

// ============ KESULITAN PER LEVEL ============
// Level makin tinggi = makin cepat, jarak antar rintangan makin rapat, kotak ganda / tiga makin sering,
// dan jalan mengambang makin sering muncul. Semua angka masih dalam batas wajar untuk dilompati
// (lompat penuh ~200px tinggi, ~0.85 detik di udara).
//   baseSpeed / maxSpeed / accel : kecepatan awal, batas kecepatan, dan penambahan per piksel jarak
//   gapMin / gapRand : jarak antar rintangan = kecepatan x (gapMin + acak 0..gapRand) detik
//   coinGap          : jarak minimal (detik x kecepatan) bila dua rintangan berturut-turut sama-sama berkoin
//   pairChance / tripleChance : peluang rintangan berupa 2 / 3 kotak berimpit (selebar itu harus dilompati sekali)
//   clusterStart     : jarak (m) paling awal kotak ganda / tiga boleh muncul
//   platformChance   : peluang rintangan berikutnya berupa jalan mengambang
//   platCooldownMax  : maksimal rintangan biasa di antara dua jalan mengambang
//   platPairChance   : peluang box di atas jalan mengambang berupa 2 kotak
//   pogoSoloChance   : peluang munculnya pogo solo (melambung melewati rintangan)
const LEVEL_DIFF = [
    /* 1 City    */ { baseSpeed: 300, maxSpeed: 600, accel: 0.0120, gapMin: 1.30, gapRand: 0.90, coinGap: 1.90,
                      pairChance: 0.00, tripleChance: 0.00, clusterStart: 0,
                      platformChance: 0.30, platCooldownMax: 3, platPairChance: 0.00, pogoSoloChance: 0.10 },
    /* 2 Village */ { baseSpeed: 315, maxSpeed: 630, accel: 0.0125, gapMin: 1.25, gapRand: 0.85, coinGap: 1.85,
                      pairChance: 0.12, tripleChance: 0.00, clusterStart: 500,
                      platformChance: 0.32, platCooldownMax: 3, platPairChance: 0.00, pogoSoloChance: 0.11 },
    /* 3 Desert  */ { baseSpeed: 330, maxSpeed: 660, accel: 0.0130, gapMin: 1.20, gapRand: 0.80, coinGap: 1.80,
                      pairChance: 0.20, tripleChance: 0.04, clusterStart: 600,
                      platformChance: 0.35, platCooldownMax: 2, platPairChance: 0.15, pogoSoloChance: 0.12 },
    /* 4 Beach   */ { baseSpeed: 345, maxSpeed: 690, accel: 0.0135, gapMin: 1.12, gapRand: 0.75, coinGap: 1.75,
                      pairChance: 0.26, tripleChance: 0.09, clusterStart: 600,
                      platformChance: 0.38, platCooldownMax: 2, platPairChance: 0.25, pogoSoloChance: 0.13 },
    /* 5 Jungle  */ { baseSpeed: 360, maxSpeed: 720, accel: 0.0140, gapMin: 1.05, gapRand: 0.70, coinGap: 1.70,
                      pairChance: 0.30, tripleChance: 0.14, clusterStart: 600,
                      platformChance: 0.42, platCooldownMax: 2, platPairChance: 0.35, pogoSoloChance: 0.14 }
];
function diff() { return LEVEL_DIFF[currentLevel] || LEVEL_DIFF[0]; }

// ============ RINTANGAN MENGAMBANG (dilewati dengan SLIDE) ============
// Kotak yang melayang di atas tanah dengan celah di bawahnya. Berdiri = tertabrak, meluncur (Bawah / S) = lolos.
//   base       : tinggi dasar kotak dari tanah (px). Hitbox meluncur ~62px, kepala saat berdiri ~106px -> 72px pas di antaranya
//   chance     : peluang rintangan biasa berikutnya berupa rintangan mengambang
//   maxW       : lebar maksimal (jumlah kotak berderet). Makin lebar makin mustahil dilompati -> harus slide
//   tallChance : peluang bertumpuk 2 tingkat (tidak bisa dilompati sama sekali, hanya bisa di-slide)
//   comboChance: peluang langsung disusul kotak di tanah (slide lalu lompat)
//   startDist  : jarak (m) paling awal rintangan ini boleh muncul
const OVERHEAD = { base: 72 };
const OVERHEAD_DIFF = [
    /* 1 City    */ { chance: 0.16, maxW: 1, tallChance: 0.00, comboChance: 0.00, startDist: 80 },
    /* 2 Village */ { chance: 0.20, maxW: 2, tallChance: 0.00, comboChance: 0.00, startDist: 60 },
    /* 3 Desert  */ { chance: 0.24, maxW: 2, tallChance: 0.35, comboChance: 0.10, startDist: 50 },
    /* 4 Beach   */ { chance: 0.28, maxW: 3, tallChance: 0.55, comboChance: 0.20, startDist: 40 },
    /* 5 Jungle  */ { chance: 0.32, maxW: 3, tallChance: 0.75, comboChance: 0.30, startDist: 30 }
];
function odiff() { return OVERHEAD_DIFF[currentLevel] || OVERHEAD_DIFF[0]; }

// Kotak berimpit baru dimunculkan kalau kecepatan cukup tinggi, supaya jendela lompatnya masih
// longgar (~0.2 detik): 2 kotak butuh >= 350 px/dtk, 3 kotak butuh >= 430 px/dtk.
const CLUSTER = { pairMinSpeed: 350, tripleMinSpeed: 430 };

// Berapa kotak berimpit untuk rintangan berikutnya (1, 2, atau 3)
function pickClusterCount() {
    const d = diff();
    if (distance < d.clusterStart) return 1;
    const r = Math.random();
    if (r < d.tripleChance) return speed >= CLUSTER.tripleMinSpeed ? 3 : (speed >= CLUSTER.pairMinSpeed ? 2 : 1);
    if (r < d.tripleChance + d.pairChance) return speed >= CLUSTER.pairMinSpeed ? 2 : 1;
    return 1;
}

// Ukuran & hitbox (px). Hitbox dibuat sedikit lebih kecil dari gambar supaya adil.
const DINO = { x: 50, size: 150, hitX: 42, hitW: 66, hitBottom: 6, hitH: 100 };
const DINO_SLIDE = { hitX: 30, hitW: 90, hitH: 56 };   // hitbox saat meluncur (lebih pendek & lebih lebar)
const BOX  = { size: 60, inset: 6, hitH: 52 };
const COIN = { size: 32, scale: 1, hit: 28 };   // 32px = 1 frame spritesheet koin (12 frame, berputar di tempat)
const GROUND_COIN_H = 45;   // tinggi tengah koin yang diambil sambil berlari

// Satu sumber kebenaran untuk tinggi tanah (dipakai juga oleh CSS)
document.documentElement.style.setProperty('--ground', CONFIG.groundY + 'px');

/////////////// BACKGROUND & SKOR /////////
const board = document.getElementById('board');

// 1. Buat elemen canvas di dalam #board untuk menangani efek mirror
const bgCanvas = document.createElement('canvas');
const bgCtx = bgCanvas.getContext('2d');
bgCanvas.style.position = 'absolute';
bgCanvas.style.top = '0';
bgCanvas.style.left = '0';
bgCanvas.style.width = '100%';
bgCanvas.style.height = '100%';
bgCanvas.style.zIndex = '0'; // Pastikan berada di lapisan paling belakang
bgCanvas.style.pointerEvents = 'none';

// Pastikan #board bisa menampung posisi absolute
if (getComputedStyle(board).position === 'static') {
    board.style.position = 'relative';
}
board.prepend(bgCanvas);

// Sesuaikan ukuran resolusi canvas dengan ukuran #board
function resizeBgCanvas() {
    bgCanvas.width = board.clientWidth || window.innerWidth;
    bgCanvas.height = board.clientHeight || window.innerHeight;
}
window.addEventListener('resize', resizeBgCanvas);
resizeBgCanvas();

// 2. Preload semua gambar background ke dalam objek Image
// Daftar level: tiap level punya peta (background) sendiri
const LEVELS = [
    { name: 'City',    bg: 'images/background/city.jpg' },
    { name: 'Village', bg: 'images/background/village.jpg' },
    { name: 'Desert',  bg: 'images/background/desert.jpg' },
    { name: 'Beach',   bg: 'images/background/beach.jpg' },
    { name: 'Jungle',  bg: 'images/background/jungle.jpg' }
];
let currentLevel = 0;   // indeks level yang sedang dimainkan (0 = Level 1)

const bgImages = LEVELS.map(lv => {
    const img = new Image();
    img.src = lv.bg;
    return img;
});
const backgroundCount = bgImages.length;

let speed = CONFIG.baseSpeed;
let distance = 0;
let bgX = 0;
let lastScoreShown = -1;

// 3. Fungsi menggambar background bersambung & mirror
function drawMirroredBackground(img, alpha, keepCanvas) {
    if (alpha === undefined) alpha = 1;
    // Tunggu sampai gambar selesai dimuat
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const canvasW = bgCanvas.width;
    const canvasH = bgCanvas.height;

    // Skala tinggi gambar agar pas dengan tinggi layar/board
    const scale = canvasH / img.naturalHeight;
    const tileW = img.naturalWidth * scale;

    // Satu siklus penuh terdiri dari 2 gambar (Normal + Mirror)
    const cycleW = tileW * 2;

    // Hitung offset posisi agar terus looping mulus
    let offsetX = bgX % cycleW;
    if (offsetX > 0) offsetX -= cycleW;

    if (!keepCanvas) bgCtx.clearRect(0, 0, canvasW, canvasH);
    bgCtx.globalAlpha = alpha;

    let drawX = offsetX;
    let isMirrored = false;

    // Gambar berulang hingga menutupi seluruh lebar layar
    while (drawX < canvasW) {
        bgCtx.save();
        if (isMirrored) {
            // Balik gambar secara horizontal (Mirror)
            bgCtx.translate(drawX + tileW, 0);
            bgCtx.scale(-1, 1);
            // Gunakan sedikit overlap (-1px dan +2px) untuk mencegah garis tipis di sambungan
            bgCtx.drawImage(img, -1, 0, tileW + 2, canvasH);
        } else {
            // Gambar normal
            bgCtx.drawImage(img, drawX - 1, 0, tileW + 2, canvasH);
        }
        bgCtx.restore();

        drawX += tileW;
        isMirrored = !isMirrored; // Selang-seling: Normal -> Mirror -> Normal -> dst.
    }
    bgCtx.globalAlpha = 1;
}

// Background mengikuti level yang dipilih
function drawBackgroundSmooth() {
    drawMirroredBackground(bgImages[currentLevel], 1, false);
}

/////////////////// PEMAIN (DINO) /////////////

// Karakter pelari: 18 frame dari sprite sheet (images/runner/*.png).
// Semua frame berukuran sel yang sama (310x240 px sumber), kaki rata di dasar sel dan badan
// di tengah, jadi cukup ditumpuk lalu ditampilkan satu per satu (tanpa kedip).
//   run   (8 frame) : lari, diputar terus saat di tanah
//   hurt  (3 frame) : terkena rintangan
//   slide (4 frame) : meluncur (tombol Bawah / S)
//   death (3 frame) : jatuh & tergeletak setelah hurt
//   idle            : berdiri siap di menu / hitung mundur (memakai run_1 + animasi napas lewat CSS)
const SPRITE_CELL = { w: 310, h: 240 };
const SPRITE_SCALE = 0.555;    // px layar per px sumber (tinggi badan saat lari ~120px)
const FRAME_NAMES = [
    'run_1', 'run_2', 'run_3', 'run_4', 'run_5', 'run_6', 'run_7', 'run_8',
    'hurt_1', 'hurt_2', 'hurt_3',
    'slide_1', 'slide_2', 'slide_3', 'slide_4',
    'death_1', 'death_2', 'death_3'
];
const IDX = {};
FRAME_NAMES.forEach((n, i) => { IDX[n] = i; });
const RUN_FRAMES = FRAME_NAMES.slice(0, 8).map((n, i) => i);
const FRAME_IDLE = IDX.run_1;
const FRAME_AIR_UP = IDX.run_4;     // pose kaki terbuka saat naik
const FRAME_AIR_DOWN = IDX.run_6;   // pose langkah panjang saat turun

// Susun elemen: #dino > .sprite > <img> x 18
const spriteEl = document.createElement('div');
spriteEl.className = 'sprite';
dino.appendChild(spriteEl);

const frameEls = FRAME_NAMES.map(name => {
    const img = new Image();
    img.src = 'images/runner/' + name + '.png';
    img.alt = '';
    img.draggable = false;
    img.style.width = (SPRITE_CELL.w * SPRITE_SCALE) + 'px';
    img.style.height = (SPRITE_CELL.h * SPRITE_SCALE) + 'px';
    img.style.left = ((DINO.size - SPRITE_CELL.w * SPRITE_SCALE) / 2) + 'px';   // badan tepat di tengah kotak dino
    img.style.bottom = '0px';
    spriteEl.appendChild(img);
    if (img.decode) img.decode().catch(() => {});   // decode lebih awal
    return img;
});

// Tongkat pogo yang dipijak karakter selama melayang (di belakang karakter, pegas menjulur di bawah kaki)
const pogoRide = new Image();
pogoRide.src = 'images/item/pogo.png';
pogoRide.className = 'pogo-ride';
pogoRide.alt = '';
pogoRide.draggable = false;
dino.insertBefore(pogoRide, spriteEl);

let shownFrame = -1;
function showFrame(i) {
    if (i === shownFrame) return;
    if (shownFrame >= 0) frameEls[shownFrame].style.visibility = 'hidden';
    frameEls[i].style.visibility = 'visible';
    shownFrame = i;
}
showFrame(FRAME_IDLE);

const player = {
    y: 0,              // tinggi kaki dari tanah (px, positif = ke atas)
    vy: 0,             // kecepatan vertikal (px/detik, positif = naik)
    onGround: true,
    jumpHeld: false,   // tombol lompat sedang ditahan?
    buffer: 0,         // sisa waktu input lompat yang "disimpan" (detik)
    phase: 0,          // fase animasi lari (naik terus, dibulatkan jadi nomor frame)
    squashT: 0,        // sisa waktu efek squash / stretch
    squashKind: 'land',
    sliding: false,    // sedang meluncur?
    slideT: 0,         // sisa waktu meluncur (detik)
    slideQueued: false, // tombol bawah ditekan di udara -> meluncur begitu mendarat
    invincible: 0,     // sisa waktu kebal setelah dihidupkan kembali / terkena rintangan (detik)
    hurtT: 0,          // sisa waktu animasi hurt singkat saat darah berkurang (detik)
    coyote: 0,         // sisa waktu "toleransi lompat" setelah jatuh dari tepi platform (detik)
    pogo: false,       // sedang melayang dengan buff pogo?
    pogoT: 0,          // waktu berjalan lompatan pogo (detik)
    pogoDur: 1,        // total lama lompatan pogo (detik)
    pogoY0: 0,         // tinggi awal lompatan pogo
    pogoH: 0,          // tinggi permukaan tujuan (platform)
    pogoA: 0,          // tinggi lengkungan di atas garis lurus start -> tujuan
    pogoFall: false,   // baru selesai melayang -> suara & efek khusus saat mendarat
    pogoGrace: 0,      // sisa waktu kebal setelah mendarat (detik)
    pogoTrail: 0,      // pengatur jeda bintang jejak
    px: 0,             // geseran horizontal karakter (px, <= 0 = terdorong ke kiri oleh platform)
    pushed: false      // sedang terdorong platform?
};

///////////////// DARAH (HP) //////////////////
const MAX_HP = 3;
const HIT_INVINCIBLE = 1.5;   // detik kebal setelah terkena rintangan (darah masih tersisa)
const HURT_ANIM_TIME = 0.35;  // detik pose hurt setelah terkena
const REVIVE_HP = 1;          // darah setelah hidupkan kembali
let hp = MAX_HP;

const heartsEl = document.getElementById('hearts');
for (let i = 0; i < MAX_HP; i++) {
    const h = document.createElement('i');
    h.className = 'heart';
    heartsEl.appendChild(h);
}
function updateHearts() {
    [...heartsEl.children].forEach((h, i) => h.classList.toggle('lost', i >= hp));
}
updateHearts();

const STRETCH_TIME = 0.14;
const SQUASH_TIME = 0.12;

// Mulai melompat
function doJump() {
    player.onGround = false;
    player.coyote = 0;
    player.sliding = false;
    player.slideQueued = false;
    // Kalau tombol sudah dilepas sebelum lompatan sempat dimulai -> lompat pendek
    player.vy = player.jumpHeld ? CONFIG.jumpVelocity : CONFIG.minJumpVelocity;
    player.buffer = 0;
    player.squashT = STRETCH_TIME;
    player.squashKind = 'stretch';
    playSfx(audio_jump);
}

// ---- Meluncur (slide) ----
const SLIDE_TIME = 0.6;      // lama meluncur (detik)
const SLIDE_DIVE_V = 700;    // kecepatan jatuh paksa kalau ditekan di udara (px/detik)

// Lama meluncur menyesuaikan kecepatan supaya selalu cukup lama
function slideDuration() {
    return Math.max(0.5, Math.min(1.1, 420 / speed));
}

function startSlide() {
    player.sliding = true;
    player.slideDur = slideDuration();
    player.slideT = player.slideDur;
    player.slideQueued = false;
    player.squashT = 0;
}

// Tombol bawah / S: di tanah = meluncur, di udara = jatuh lebih cepat lalu meluncur saat mendarat
function pressSlide() {
    if (!isMoving || player.pogo) return;   // saat melayang dengan pogo, lintasan sudah diatur otomatis
    if (player.onGround) {
        if (!player.sliding) startSlide();
    } else {
        player.vy = Math.min(player.vy, -SLIDE_DIVE_V);
        player.slideQueued = true;
    }
}

// Tombol lompat ditekan (spasi / panah atas / klik / sentuh)
function pressJump() {
    if (!isMoving) return;
    player.jumpHeld = true;
    player.buffer = CONFIG.jumpBuffer;   // dieksekusi di update(); kalau masih di udara, ditunda sampai mendarat
}

// Tombol lompat dilepas -> lompat dipotong (semakin cepat dilepas semakin pendek)
function releaseJump() {
    player.jumpHeld = false;
    if (!player.onGround && !player.pogo && player.vy > CONFIG.minJumpVelocity) {
        player.vy = CONFIG.minJumpVelocity;
    }
}

// Waktu & tinggi lompatan ideal (dipakai untuk menata koin di jalur lompat)
function idealJumpHeight(t) {
    const g = CONFIG.gravity, v0 = CONFIG.jumpVelocity;
    const tUp = v0 / g;
    if (t <= tUp) return v0 * t - 0.5 * g * t * t;
    const apex = v0 * v0 / (2 * g);
    const dt = t - tUp;
    return Math.max(0, apex - 0.5 * g * CONFIG.fallGravityMul * dt * dt);
}
function idealJumpTimes() {
    const tUp = CONFIG.jumpVelocity / CONFIG.gravity;
    const apex = CONFIG.jumpVelocity * CONFIG.jumpVelocity / (2 * CONFIG.gravity);
    const tDown = Math.sqrt(2 * apex / (CONFIG.gravity * CONFIG.fallGravityMul));
    return { tUp, tDown, total: tUp + tDown };
}

/////////////////// EFFECT ////////////////////

/////////////////// END EFFECT ////////////////

/////////////////// JALAN MENGAMBANG //////////
// Aset: images/platform/platform.webp (600x224). Beberapa potongan disambung jadi satu jalan panjang.
// Platform bersifat "one-way": bisa dipijak dari ATAS, tapi pemain tidak tertahan saat
// melompat dari bawah / berlari di bawahnya.
const PLATFORM = {
    tileW: 300, tileH: 112,   // ukuran tampil satu potongan (px)
    surfaceFromTop: 22,       // jarak permukaan injakan dari sisi atas gambar (px)
    overlap: 20,              // tumpang tindih antar potongan supaya menyambung mulus
    edge: 14,                 // bagian tepi yang tidak dihitung sebagai pijakan (px)
    heights: [115, 135, 155], // tinggi permukaan dari tanah (lompat penuh sekitar 200px)
    pogoMin: 170, pogoMax: 260 // jalan tinggi khusus pogo (di atas jangkauan lompat biasa)
};
// Tabrakan samping dengan jalan mengambang: berlari menabrak sisi depan platform -> karakter
// terdorong ke kiri mengikuti platform. Sampai batas kiri layar -> darah berkurang drastis.
// Cara lolos: lompat ke atas platform sebelum terdorong terlalu jauh.
const PUSH = {
    damage: 2,        // darah yang hilang saat terdorong sampai batas kiri
    limit: 10,        // batas kiri: sisi kanan hitbox karakter <= nilai ini (px dari tepi kiri layar)
    topTol: 8,        // kaki yang sudah di atas (permukaan - nilai ini) dianggap berada di atas platform
    mantle: 14,       // kaki hanya sedikit di bawah permukaan -> otomatis naik ke atas platform
    slabH: 90,        // tebal badan platform di bawah permukaan (px)
    recover: 700      // kecepatan karakter kembali ke posisi normal setelah bebas (px/detik)
};
const platforms = [];
let pogoCooldown = 0;         // sisa rintangan yang harus lewat dulu sebelum pogo solo boleh muncul lagi
function resetPogoCooldown() {
    pogoCooldown = CONFIG.pogoCooldownMin +
        Math.floor(Math.random() * (CONFIG.pogoCooldownMax - CONFIG.pogoCooldownMin + 1));
}
let platformCooldown = 0;     // sisa rintangan biasa yang harus lewat dulu sebelum jalan mengambang boleh muncul lagi
let platformStartAt = CONFIG.platformStartDist + Math.random() * CONFIG.platformStartJitter;

// Muat gambar lebih awal supaya tidak "pop-in"
const platformPreload = new Image();
platformPreload.src = 'images/platform/platform.webp';

function placePlatform(p) {
    const base = p.h - (PLATFORM.tileH - PLATFORM.surfaceFromTop);   // tinggi dasar gambar dari tanah
    p.el.style.transform = "translate3d(" + p.x + "px," + (-base) + "px,0)";
}

// Satu jalan mengambang = n potongan gambar. h = tinggi permukaan dari tanah.
function createPlatform(x, h, n) {
    const w = n * PLATFORM.tileW - (n - 1) * PLATFORM.overlap;
    const el = document.createElement("div");
    el.className = "platform";
    el.style.width = w + "px";
    for (let i = 0; i < n; i++) {
        const img = new Image();
        img.src = 'images/platform/platform.webp';
        img.className = "pl-tile";
        img.alt = "";
        img.draggable = false;
        img.style.left = (i * (PLATFORM.tileW - PLATFORM.overlap)) + "px";
        if (i % 2) img.style.transform = "scaleX(-1)";    // selang-seling mirror supaya graffiti tidak monoton
        el.appendChild(img);
    }
    area.appendChild(el);
    const p = { el, x, w, h };
    platforms.push(p);
    placePlatform(p);
    return p;
}

// Tinggi jalan mengambang untuk pogo: jauh di atas jalan biasa, disesuaikan tinggi layar
function pogoPlatformHeight() {
    const boardH = area.clientHeight || window.innerHeight;
    return Math.max(PLATFORM.pogoMin, Math.min(PLATFORM.pogoMax, boardH - CONFIG.groundY - 290));
}

// Apakah kaki pemain berada di atas platform p (secara horizontal)?
function platformUnderFoot(p) {
    const l = DINO.x + player.px + DINO.hitX + 10;
    const r = DINO.x + player.px + DINO.hitX + DINO.hitW - 10;
    return p.x + PLATFORM.edge < r && p.x + p.w - PLATFORM.edge > l;
}

// Permukaan tertinggi di bawah kaki yang tingginya <= y (0 = tanah)
function floorBelow(y) {
    let f = 0;
    for (const p of platforms) {
        if (p.h <= y + 1 && p.h > f && platformUnderFoot(p)) f = p.h;
    }
    return f;
}

// Waktu (detik) saat lompatan ideal turun kembali melewati tinggi h
function idealLandTime(h) {
    const { tUp, total } = idealJumpTimes();
    for (let t = tUp; t < total; t += 0.004) if (idealJumpHeight(t) <= h) return t;
    return total;
}

// Satu "set piece": jalan mengambang + koin + (kadang) obstacle di atasnya
function createPlatformSet(x) {
    // Set dengan item pogo memakai jalan mengambang TINGGI (di atas jangkauan lompat biasa),
    // jadi hanya bisa dicapai lewat lompatan pogo. Jalan ini PANJANG (beberapa detik berlari di atasnya).
    const hasPogo = Math.random() < CONFIG.pogoChance;
    const dv = diff();
    if (hasPogo) resetPogoCooldown();
    const tileStep = PLATFORM.tileW - PLATFORM.overlap;
    const runSec = POGO.platSecondsMin + Math.random() * (POGO.platSecondsMax - POGO.platSecondsMin);
    const n = hasPogo
        ? Math.max(POGO.platMinTiles, Math.min(POGO.platMaxTiles, Math.ceil((speed * runSec + 260) / tileStep)))
        : (speed < 450 ? (Math.random() < 0.5 ? 2 : 3) : 3);
    const h = hasPogo ? pogoPlatformHeight()
                      : PLATFORM.heights[Math.floor(Math.random() * PLATFORM.heights.length)];
    const p = createPlatform(x, h, n);
    p.high = hasPogo;       // jalan tinggi khusus pogo: tidak menabrak pemain di bawahnya
    const w = p.w;
    const kind = Math.random();            // < 0.3 hanya koin, < 0.65 box, sisanya box + koin melompat
    const midH = DINO.hitBottom + DINO.hitH / 2;

    if (!hasPogo) {
        // Koin pemandu: busur lompatan dari tanah menuju ujung platform
        const landX = x + 70;
        const tL = idealLandTime(h);
        [0.50, 0.38, 0.26, 0.14, 0.04].forEach(d => {
            const t = tL - d;
            if (t > 0.05) createCoin(landX + (t - tL) * speed, idealJumpHeight(t) + midH);
        });
    }

    if (hasPogo) {
        // Jalan panjang: ruang aman setelah mendarat, lalu box berselang-seling dengan jalur koin
        const boxXs = [];
        let bxp = x + POGO.landPx + speed * 1.2;
        while (bxp < x + w - 160) {
            boxXs.push(bxp);
            createBox(bxp, Math.random() < 0.4, h, true);
            bxp += speed * (dv.gapMin + 0.2 + Math.random() * dv.gapRand * 0.8) + BOX.size;
        }
        for (let cx = x + 110; cx < x + w - 60; cx += 46) {
            if (boxXs.some(b => cx > b - 110 && cx < b + BOX.size + 50)) continue;   // jangan menimpa box & koin lompatnya
            createCoin(cx, h + GROUND_COIN_H);
        }
    } else if (kind < 0.3) {
        // Jalur koin lurus di sepanjang jalan (hadiah untuk yang berani naik)
        for (let cx = x + 110; cx < x + w - 60; cx += 46) createCoin(cx, h + GROUND_COIN_H);
    } else {
        // Obstacle di atas jalan: ruang pendaratan di depan, ruang aman di belakang
        // Level tinggi: kadang 2 kotak berimpit di atas jalan (hanya bila kecepatan cukup)
        const cnt = (speed >= CLUSTER.pairMinSpeed && Math.random() < dv.platPairChance) ? 2 : 1;
        const bx = x + w * 0.66 - BOX.size * cnt / 2;
        for (let cx = x + 110; cx < bx - 90; cx += 46) createCoin(cx, h + GROUND_COIN_H);
        createBox(bx, kind >= 0.65, h, true, cnt);
    }

    // Item buff pogo di tanah sebelum jalan ini: diambil -> melompat melengkung & mendarat di jalan ini.
    // Dipasang ~POGO.flight detik "sebelum" titik mendarat, tapi tidak terlalu dekat dengan box sebelumnya.
    if (hasPogo) {
        const landOff = Math.min(w - PLATFORM.edge - 30, Math.max(PLATFORM.edge + 30, POGO.landPx));
        const px = Math.max(x + landOff - speed * POGO.flight, lastBoxX + BOX.size + speed * 0.55 + 40);
        createPogo(px, POGO.hoverY);

        // Koin menghiasi lengkungan pogo (petunjuk arah lompatan)
        const T = Math.max(POGO.flightMin, Math.min(POGO.flightMax, (x + landOff - px) / speed));
        const A = h / 2 + Math.max(25, Math.min(POGO.clearance, (area.clientHeight || window.innerHeight) - CONFIG.groundY - 125 - h));
        [0.18, 0.34, 0.5, 0.66, 0.82].forEach(f => {
            const y = h * f + 4 * A * f * (1 - f);
            createCoin(px + speed * T * f, y + midH);
        });
    }

    // Setelah jalan ini: jarak ke rintangan berikutnya dihitung dari ujung platform
    lastBoxX = x;
    nextHasCoins = Math.random() < CONFIG.boxChanceCoins;
    nextGap = computeGap(true, nextHasCoins, w);
}

/////////////////// END JALAN MENGAMBANG //////

/////////////////// COIN //////////////////////
const coins = [];

// Membuat koin. cx = posisi tengah koin (x layar), cy = tinggi tengah koin dari tanah
function createCoin(cx, cy) {
    const el = document.createElement("div");
    el.className = "coin_sprite";
    area.appendChild(el);
    const coin = { el, cx, cy };
    coins.push(coin);
    placeCoin(coin);
}

function placeCoin(c) {
    const half = COIN.size / 2;
    c.el.style.transform =
        "translate3d(" + (c.cx - half) + "px," + (-(c.cy - half)) + "px,0) scale(" + COIN.scale + ")";
}

///////////////// END COIN ////////////////////

///////////////// ITEM BUFF: POGO /////////////
const pogos = [];    // item pogo yang belum diambil
const trails = [];   // bintang jejak di sepanjang lengkungan

const toastEl = document.createElement('div');
toastEl.className = 'buff-toast';
board.appendChild(toastEl);
let toastTimer = 0;
// Efek benturan: layar bergetar + kilatan merah
function hitFx() {
    board.classList.remove('shake');
    void board.offsetWidth;
    board.classList.add('shake');
}
// Angka kecil "+1" melayang naik di posisi koin
function coinPop(x, y) {
    const el = document.createElement('div');
    el.className = 'coin-pop';
    el.textContent = '+1';
    el.style.transform = 'translate3d(' + x + 'px,' + (-y) + 'px,0)';
    area.appendChild(el);
    setTimeout(() => el.remove(), 600);
}
const COINS_PER_HEART = 30;   // tiap sekian koin dalam satu permainan -> +1 darah
const MILESTONE_STEP = 10000; // notifikasi jarak tiap sekian meter
let nextMilestone = MILESTONE_STEP;   // penanda jarak berikutnya (m)

function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove('show');
    void toastEl.offsetWidth;          // ulangi animasi
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1200);
}

// Membuat item pogo. cx = posisi tengah (x layar), cy = tinggi tengah dari tanah
// solo = true -> pogo tanpa jalan mengambang di atas: karakter melambung tinggi lalu turun lagi
function createPogo(cx, cy, solo) {
    const el = document.createElement('div');
    el.className = 'pogo_item';
    el.appendChild(document.createElement('i'));
    area.appendChild(el);
    const g = { el, cx, cy, solo: !!solo };
    pogos.push(g);
    placePogo(g);
    return g;
}

function placePogo(g) {
    g.el.style.transform = "translate3d(" + (g.cx - POGO.w / 2) + "px," + (-(g.cy - POGO.h / 2)) + "px,0)";
}

// Titik pada lengkungan: y0 -> h dengan puncak melengkung (parabola)
function pogoHeightAt(s) {
    const p = player;
    return p.pogoY0 + (p.pogoH - p.pogoY0) * s + 4 * p.pogoA * s * (1 - s);
}
function pogoVelAt(s) {
    const p = player;
    return ((p.pogoH - p.pogoY0) + 4 * p.pogoA * (1 - 2 * s)) / p.pogoDur;
}

// Item diambil: cari platform tujuan di depan, hitung waktu melayang supaya kaki tepat di atasnya
function startPogo(solo) {
    const footX = DINO.x + player.px + DINO.hitX + DINO.hitW / 2;
    const y0 = player.y;
    let T = POGO.flight;
    let h = floorBelow(y0);        // tanpa platform tujuan -> melambung tinggi lalu turun ke permukaan di bawahnya
    let found = false;

    // Pogo solo tidak mencari platform. Pogo biasa mencari jalan mengambang di depan sebagai tujuan.
    const ahead = solo ? [] : platforms.slice().sort((a, b) => a.x - b.x);
    for (const p of ahead) {
        const lo = PLATFORM.edge + 30, hi = p.w - PLATFORM.edge - 30;
        if (hi <= lo) continue;
        const offNow = footX - p.x;                                   // posisi kaki pada platform sekarang
        const want = Math.min(hi, Math.max(lo, POGO.landPx));       // titik mendarat yang diincar
        let t = (want - offNow) / speed;
        if (t > POGO.flightMax) continue;
        t = Math.max(t, POGO.flightMin);
        const off = offNow + speed * t;                               // posisi kaki pada platform saat mendarat
        if (off < lo || off > hi) continue;
        T = t; h = p.h; found = true;
        break;
    }
    const freeBounce = !found;     // tidak ada platform tujuan -> lambungan tinggi
    if (freeBounce) T = POGO.soloFlight;

    player.pogo = true;
    player.pogoT = 0;
    player.pogoDur = T;
    player.pogoY0 = y0;
    player.pogoH = h;
    // Puncak lengkungan dibatasi supaya karakter tidak keluar dari atas layar
    // (lambungan tinggi pogo solo diberi ruang ekstra di atas supaya kepala tidak menyentuh tepi layar / HUD)
    const room = (area.clientHeight || window.innerHeight) - CONFIG.groundY - (freeBounce ? POGO.soloTopMargin : 125) - Math.max(y0, h);
    const clear = Math.max(25, Math.min(freeBounce ? POGO.soloHeight : POGO.clearance, room));
    player.pogoA = Math.abs(h - y0) / 2 + clear;
    player.pogoTrail = 0;
    player.onGround = false;
    player.vy = pogoVelAt(0);
    player.coyote = 0;
    player.buffer = 0;
    player.sliding = false;
    player.slideQueued = false;
    player.squashT = STRETCH_TIME;
    player.squashKind = 'stretch';
    playSfx(audio_pogo);
    showToast('POGO!');
}

// Tinggi puncak lambungan pogo solo (dibatasi tinggi layar supaya karakter tidak keluar dari atas)
function soloApex() {
    const room = (area.clientHeight || window.innerHeight) - CONFIG.groundY - POGO.soloTopMargin;
    return Math.max(25, Math.min(POGO.soloHeight, room));
}

// Satu "set piece" pogo solo, tanpa jalan mengambang: item pogo di tanah, koin di sepanjang
// lengkungan, dan (biasanya) kotak di bawah lengkungan yang dilewati dengan kebal.
// Pemain boleh melewatkan pogo-nya dan melompati kotak itu sendiri.
// Setelah set ini ada ruang aman yang cukup untuk mendarat, kebal sebentar, lalu bereaksi.
function createSoloPogoSet(x) {
    const midH = DINO.hitBottom + DINO.hitH / 2;
    const flightPx = speed * POGO.soloFlight;
    const startFoot = x - POGO.pickupDx;          // posisi kaki karakter saat item tersentuh
    const landFoot = startFoot + flightPx;        // posisi kaki karakter saat mendarat
    const A = soloApex();

    createPogo(x, POGO.hoverY, true);

    // Koin menghiasi lengkungan (petunjuk arah lambungan)
    [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].forEach(f => {
        createCoin(startFoot + flightPx * f, 4 * A * f * (1 - f) + midH);
    });

    // Kotak di bawah lengkungan (kadang tidak ada sama sekali = pogo bonus)
    const n = Math.random() < 0.25 ? 0 : pickClusterCount();
    let clusterX = x;
    if (n > 0) {
        clusterX = startFoot + speed * 1.0 - n * BOX.size / 2;
        createBox(clusterX, false, 0, true, n);
    }

    // Rintangan berikutnya: setelah mendarat + masa kebal + waktu bereaksi
    const nextBoxX = landFoot + speed * (POGO.grace + 0.6) + 60;
    lastBoxX = n > 0 ? clusterX : x;
    nextHasCoins = Math.random() < CONFIG.boxChanceCoins;
    nextGap = Math.max(nextBoxX - lastBoxX, computeGap(false, nextHasCoins, n * BOX.size));
}

function createTrail(x, y) {
    const el = document.createElement('div');
    el.className = 'trail';
    el.appendChild(document.createElement('i'));
    area.appendChild(el);
    const t = { el, x, y, life: 0.5 };
    trails.push(t);
    placeTrail(t);
}
function placeTrail(t) {
    setPos(t.el, t.x - 7, t.y - 7);
}
function setPos(el, x, y) {
    el.style.transform = "translate3d(" + x + "px," + (-y) + "px,0)";
}

// Langkah fisika selama melayang dengan pogo (lintasan parabola yang sudah dihitung)
function updatePogo(dt) {
    player.pogoT += dt;
    const s = player.pogoT / player.pogoDur;
    if (s >= 1) {
        // Selesai: serahkan ke fisika biasa; kaki tepat di atas permukaan tujuan sehingga langsung mendarat
        player.y = player.pogoH;
        player.vy = pogoVelAt(1);
        player.pogo = false;
        player.pogoFall = true;
        player.pogoGrace = POGO.grace;
        return;
    }
    player.y = pogoHeightAt(s);
    player.vy = pogoVelAt(s);

    player.pogoTrail -= dt;
    if (player.pogoTrail <= 0) {
        player.pogoTrail = POGO.trailEvery;
        createTrail(DINO.x + player.px + DINO.hitX + DINO.hitW / 2, player.y + 10);
    }
}

///////////////// END POGO ////////////////////

///////////////// BOX /////////////////////////
const boxes = [];
let lastBoxX = 0;            // posisi x box terakhir yang dibuat
let firstBoxMade = false;
let nextHasCoins = false;    // apakah box berikutnya dikelilingi koin
let nextGap = 0;             // jarak ke box berikutnya (px)

// Jarak antar box selalu cukup untuk: mendarat -> bereaksi -> lompat lagi.
// Jarak dihitung dari kecepatan, jadi tetap adil saat game makin cepat.
// Makin tinggi level, makin rapat (lihat LEVEL_DIFF), tapi tetap cukup untuk mendarat & lompat lagi.
function computeGap(thisHasCoins, nextCoins, thisW) {
    const d = diff();
    let gap = speed * (d.gapMin + Math.random() * d.gapRand) + ((thisW || BOX.size) - BOX.size);
    // Dua kelompok koin bersebelahan butuh ruang lebih
    if (thisHasCoins && nextCoins) gap = Math.max(gap, speed * d.coinGap);
    return gap;
}

// Membuat box baru di posisi x
// base = tinggi alas box dari tanah (0 = di tanah, >0 = di atas jalan mengambang)
// onPlatform = true -> box bagian dari set jalan mengambang (jarak antar-rintangan diatur oleh set-nya)
// count = jumlah kotak berimpit (1-3) yang dilompati sekaligus
// Rintangan mengambang: kotak melayang (celah di bawahnya) -> lewati dengan meluncur.
// Lebar 1..maxW kotak, kadang bertumpuk 2 tingkat. Koin di celah bawah = hadiah untuk yang berani slide.
let overheadCooldown = 0;   // sisa rintangan biasa sebelum rintangan mengambang boleh muncul lagi
let comboNext = false;      // rintangan berikutnya dipaksa kotak di tanah (kombinasi slide -> lompat)
function createOverhead(x) {
    const od = odiff();
    const cnt = 1 + Math.floor(Math.random() * od.maxW);
    const rows = Math.random() < od.tallChance ? 2 : 1;
    const w = BOX.size * cnt;
    for (let r = 0; r < rows; r++) {
        for (let i = 0; i < cnt; i++) {
            const el = document.createElement("div");
            el.className = "box float";
            const inner = document.createElement("i");
            inner.style.animationDelay = (-(i * 0.25 + r * 0.4)) + "s";
            el.appendChild(inner);
            if (r === 0) {
                const sh = document.createElement("b");     // bayangan di tanah = petunjuk "ada celah, slide!"
                sh.className = "float-shadow";
                el.appendChild(sh);
            }
            area.appendChild(el);
            const bx = { el, x: x + i * BOX.size, w: BOX.size, y: OVERHEAD.base + r * BOX.size };
            boxes.push(bx);
            placeBox(bx);
        }
    }
    // Koin di celah bawah (diambil sambil meluncur)
    for (let cx = x + 6; cx <= x + w - 6; cx += 38) createCoin(cx, GROUND_COIN_H);

    lastBoxX = x;
    nextHasCoins = Math.random() < CONFIG.boxChanceCoins;
    nextGap = computeGap(false, nextHasCoins, w);
    // Kombinasi (level tinggi): langsung disusul kotak di tanah. Jarak cukup untuk keluar dari slide & lompat.
    if (Math.random() < od.comboChance) {
        comboNext = true;
        nextGap = Math.max(nextGap * 0.8, w + speed * 0.95);
    }
}

function createBox(x, withCoins, base, onPlatform, count) {
    base = base || 0;
    count = count || 1;
    const w = BOX.size * count;      // lebar seluruh kelompok
    let box = null;
    for (let i = 0; i < count; i++) {
        const el = document.createElement("div");
        el.className = "box";
        area.appendChild(el);
        const bx = { el, x: x + i * BOX.size, w: BOX.size, y: base };
        boxes.push(bx);
        placeBox(bx);
        if (!box) box = bx;
    }

    // Koin disusun mengikuti jalur lompat ideal sehingga mudah diambil saat melompati box
    if (withCoins) {
        const cx = x + w / 2;
        const midH = DINO.hitBottom + DINO.hitH / 2;
        const { tUp, total } = idealJumpTimes();
        const groundH = base + GROUND_COIN_H;

        // Koin di tanah sebelum lompat & setelah mendarat (dalam satuan "detik x speed")
        // (di atas platform, koin "sebelum" dilewati karena sudah ada jalur koin lurus)
        if (!onPlatform) [-0.85, -0.70, -0.55].forEach(k => createCoin(cx + k * speed, groundH));
        [0.2, 0.32, tUp, 0.58, 0.70].forEach(t =>
            createCoin(cx + (t - tUp) * speed, base + idealJumpHeight(t) + midH));
        // Di atas platform koin setelah mendarat tidak dibuat (bisa jatuh dari tepi)
        if (!onPlatform) [0.1, 0.25, 0.4].forEach(d =>
            createCoin(cx + (total + d - tUp) * speed, groundH));
    }

    if (onPlatform) return box;

    lastBoxX = x;
    // Tentukan box berikutnya
    nextHasCoins = Math.random() < CONFIG.boxChanceCoins;
    nextGap = computeGap(withCoins, nextHasCoins, w);
    return box;
}

function placeBox(b) {
    b.el.style.transform = "translate3d(" + b.x + "px," + (-(b.y || 0)) + "px,0)";
}

// Membuat box baru bila sudah waktunya (dipanggil tiap langkah update)
function spawnBoxes() {
    const boardW = area.clientWidth || window.innerWidth;
    const lookAhead = 100 + speed * 0.9;   // muncul cukup jauh di luar layar

    if (!firstBoxMade) {
        firstBoxMade = true;
        // Box pertama: tidak terlalu jauh supaya pemain tidak menunggu lama
        createBox(Math.min(boardW + lookAhead, 1000), false);
        return;
    }
    if (lastBoxX + nextGap <= boardW + lookAhead) {
        const x = lastBoxX + nextGap;
        const d = diff();
        if (pogoCooldown > 0) pogoCooldown--;
        const od = odiff();
        if (comboNext) {
            // Susulan dari rintangan mengambang: satu kotak di tanah
            comboNext = false;
            createBox(x, false, 0, false, 1);
            if (platformCooldown > 0) platformCooldown--;
            if (overheadCooldown > 0) overheadCooldown--;
        // Kadang rintangan berikutnya berupa jalan mengambang (tidak dua kali beruntun)
        } else if (platformCooldown <= 0 && distance > platformStartAt &&
            Math.random() < d.platformChance) {
            // Jarak ekstra acak di depan jalan mengambang supaya jaraknya tidak selalu sama
            createPlatformSet(x + speed * Math.random() * CONFIG.platformGapJitter);
            const cdMax = Math.max(CONFIG.platformCooldownMin, d.platCooldownMax);
            platformCooldown = CONFIG.platformCooldownMin +
                Math.floor(Math.random() * (cdMax - CONFIG.platformCooldownMin + 1));
        } else if (pogoCooldown <= 0 && distance > CONFIG.pogoSoloStartDist &&
                   Math.random() < d.pogoSoloChance) {
            // Pogo solo: tidak butuh jalan mengambang di atas
            createSoloPogoSet(x);
            resetPogoCooldown();
            if (platformCooldown > 0) platformCooldown--;
        } else if (overheadCooldown <= 0 && distance > od.startDist && Math.random() < od.chance) {
            // Rintangan mengambang: lewati dengan slide
            createOverhead(x);
            overheadCooldown = 1 + Math.floor(Math.random() * 2);
            if (platformCooldown > 0) platformCooldown--;
        } else {
            createBox(x, nextHasCoins, 0, false, pickClusterCount());
            if (platformCooldown > 0) platformCooldown--;
            if (overheadCooldown > 0) overheadCooldown--;
        }
    }
}

///////////////// END BOX /////////////////////

///////////////// TABRAKAN ////////////////////
function overlap(a, b) {
    return a.l < b.r && a.r > b.l && a.b < b.t && a.t > b.b;
}

function dinoRect(pad) {
    pad = pad || 0;
    const hx = player.sliding ? DINO_SLIDE.hitX : DINO.hitX;
    const hw = player.sliding ? DINO_SLIDE.hitW : DINO.hitW;
    const hh = player.sliding ? DINO_SLIDE.hitH : DINO.hitH;
    const l = DINO.x + player.px + hx;
    const b = player.y + DINO.hitBottom;
    return { l: l - pad, r: l + hw + pad, b: b - pad, t: b + hh + pad };
}

///////////////// TABRAKAN SAMPING PLATFORM ///
// Mengembalikan true bila karakter terdorong sampai batas kiri (darah berkurang drastis).
function platformCollide(dt) {
    if (player.pogo) { player.pushed = false; return false; }   // melayang dengan pogo: menembus
    const r = dinoRect();
    let hit = null;
    for (const p of platforms) {
        if (p.high) continue;                                           // jalan tinggi pogo: tidak solid dari samping
        const face = p.x + PLATFORM.edge;                               // sisi depan (kiri) badan platform
        if (r.b >= p.h - PUSH.topTol) continue;                         // kaki sudah di atas permukaan
        if (r.t <= p.h - PUSH.slabH) continue;                          // kepala masih di bawah dasar platform
        if (r.r < face - 0.5) continue;                                 // belum menyentuh sisi depan
        const ovL = r.r - face;                                         // dalamnya masuk dari depan
        const ovR = (p.x + p.w - PLATFORM.edge) - r.l;                  // dalamnya masuk dari belakang
        if (ovR <= 0 || ovL > ovR) continue;                            // di belakang / sudah lewat
        if (!hit || face < hit.x) hit = p;
    }

    if (hit) {
        // Kaki hanya sedikit di bawah permukaan: dibantu naik ke atas platform
        if (hit.h - player.y <= PUSH.mantle) {
            if (platformUnderFoot(hit)) {
                player.y = hit.h;
                player.vy = 0;
                player.onGround = true;
                player.pushed = false;
                return false;
            }
        }
        const target = (hit.x + PLATFORM.edge) - (DINO.x + DINO.hitX + DINO.hitW);   // px agar sisi kanan hitbox menempel sisi depan
        if (player.px > target) player.px = target;
        player.pushed = true;
        player.sliding = false;
        player.slideQueued = false;
        const rr = dinoRect();
        if (rr.r <= PUSH.limit) return true;                            // sampai batas kiri!
    } else {
        player.pushed = false;
        if (player.px < 0) player.px = Math.min(0, player.px + PUSH.recover * dt);
    }
    return false;
}

// Terdorong sampai batas kiri: darah berkurang drastis lalu karakter diselamatkan ke atas platform
function crushedByPlatform() {
    const p = platforms.slice().sort((a, b) => a.x - b.x).find(q =>
        q.x + PLATFORM.edge < DINO.x + DINO.hitX + DINO.hitW && q.x + q.w > DINO.x) || null;
    hp = Math.max(0, hp - PUSH.damage);
    updateHearts();
    hitFx();
    player.px = 0;
    player.pushed = false;
    if (hp <= 0) { gameOver(p || { el: document.createElement('i') }); return true; }
    player.y = p ? p.h : 0;
    player.vy = 0;
    player.onGround = true;
    player.invincible = HIT_INVINCIBLE;
    player.hurtT = HURT_ANIM_TIME;
    player.squashT = SQUASH_TIME;
    player.squashKind = 'land';
    playSfx(audio_hurt);
    showToast('TERJEPIT! -' + PUSH.damage);
    return false;
}

///////////////// UPDATE (langkah fisika tetap) ///////
const STEP = 1 / 120;   // langkah simulasi tetap -> perilaku sama di layar 60Hz maupun 144Hz

function update(dt) {
    // Kecepatan naik perlahan seiring jarak tempuh
    const dv = diff();
    speed = Math.min(dv.maxSpeed, dv.baseSpeed + distance * dv.accel);
    const dx = speed * dt;
    distance += dx;
    bgX -= dx;

    // ---- Jalan mengambang bergeser ke kiri ----
    for (let i = platforms.length - 1; i >= 0; i--) {
        const p = platforms[i];
        p.x -= dx;
        if (p.x + p.w < -60) { p.el.remove(); platforms.splice(i, 1); }
    }

    // ---- Pemain ----
    if (player.buffer > 0) player.buffer -= dt;
    if (player.squashT > 0) player.squashT -= dt;
    if (player.invincible > 0) player.invincible -= dt;
    if (player.hurtT > 0) player.hurtT -= dt;
    if (player.coyote > 0) player.coyote -= dt;
    if (player.pogoGrace > 0) player.pogoGrace -= dt;

    // Berdiri di atas jalan mengambang: kalau pijakan habis (lewat tepi) -> mulai jatuh
    if (player.onGround && player.y > 0 && floorBelow(player.y) < player.y - 0.5) {
        player.onGround = false;
        player.vy = 0;
        player.sliding = false;
        player.slideQueued = false;
        player.coyote = CONFIG.coyoteTime;
    }

    if (!player.onGround && player.coyote > 0 && player.buffer > 0) {
        doJump();      // toleransi: baru saja lepas dari tepi platform, lompat masih sah
    }

    if (player.onGround) {
        if (player.buffer > 0) {
            doJump();
        } else if (player.sliding) {
            player.slideT -= dt;
            if (player.slideT <= 0) player.sliding = false;
        } else {
            // Kecepatan langkah kaki mengikuti kecepatan lari
            const fps = Math.max(CONFIG.runFpsMin,
                        Math.min(CONFIG.runFpsMax, speed / CONFIG.runFpsDivisor));
            player.phase += dt * fps;
        }
    }

    if (player.pogo) updatePogo(dt);

    if (!player.onGround && !player.pogo) {
        const falling = player.vy <= 0;
        const prevY = player.y;
        const g = CONFIG.gravity * (player.vy < 0 ? CONFIG.fallGravityMul : 1);
        player.y += player.vy * dt - 0.5 * g * dt * dt;
        player.vy -= g * dt;

        // Mendarat di tanah, atau di atas jalan mengambang (hanya saat sedang turun dari atasnya)
        const floorY = falling ? floorBelow(prevY) : 0;
        if (player.y <= floorY) {
            // Mendarat
            player.y = floorY;
            player.vy = 0;
            player.coyote = 0;
            player.onGround = true;
            player.squashT = SQUASH_TIME;
            player.squashKind = 'land';
            if (player.pogoFall) {      // mendarat setelah lompatan pogo
                player.pogoFall = false;
                player.squashT = SQUASH_TIME * 1.6;
                playSfx(audio_pogo_land);
            }
            if (player.buffer > 0) doJump();    // input yang disimpan -> langsung lompat lagi
            else if (player.slideQueued) startSlide();   // tombol bawah ditekan di udara -> langsung meluncur
        }
    }

    // ---- Tabrakan samping dengan jalan mengambang ----
    if (platformCollide(dt) && crushedByPlatform()) return;

    // ---- Dunia: box ----
    spawnBoxes();
    lastBoxX -= dx;
    const dRect = dinoRect();

    for (let i = boxes.length - 1; i >= 0; i--) {
        const b = boxes[i];
        b.x -= dx;

        if (b.x < -b.w - 50) {          // sudah lewat layar
            b.el.remove();
            boxes.splice(i, 1);
            continue;
        }

        const bRect = { l: b.x + BOX.inset, r: b.x + BOX.size - BOX.inset, b: b.y, t: b.y + BOX.hitH };   // y > 0 di tanah = rintangan mengambang
        if (player.invincible <= 0 && !player.pogo && player.pogoGrace <= 0 && overlap(dRect, bRect)) {
            hp--;
            updateHearts();
            hitFx();
            if (hp <= 0) {          // darah terakhir hilang -> game over
                gameOver(b);
                return;
            }
            player.invincible = HIT_INVINCIBLE;
            player.hurtT = HURT_ANIM_TIME;
            playSfx(audio_hurt);
        }
    }

    // ---- Dunia: koin ----
    const cRect = dinoRect(6);
    for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.cx -= dx;

        if (c.cx < -60) {
            c.el.remove();
            coins.splice(i, 1);
            continue;
        }

        const h = COIN.hit / 2;
        if (overlap(cRect, { l: c.cx - h, r: c.cx + h, b: c.cy - h, t: c.cy + h })) {
            runCoins++;
            coinEl.innerHTML = runCoins;
            playSfx(audio_coin);
            coinPop(c.cx - 8, c.cy + 14);
            if (runCoins % COINS_PER_HEART === 0 && hp < MAX_HP) {
                hp++;
                updateHearts();
                showToast('+1 DARAH!');
            }
            c.el.remove();
            coins.splice(i, 1);
        }
    }

    // ---- Dunia: item pogo (diambil saat disentuh) ----
    const gRect = dinoRect(8);
    for (let i = pogos.length - 1; i >= 0; i--) {
        const g = pogos[i];
        g.cx -= dx;
        if (g.cx < -80) { g.el.remove(); pogos.splice(i, 1); continue; }
        if (!player.pogo && overlap(gRect, { l: g.cx - POGO.hit.w, r: g.cx + POGO.hit.w,
                                             b: g.cy - POGO.hit.h, t: g.cy + POGO.hit.h })) {
            g.el.remove();
            pogos.splice(i, 1);
            startPogo(g.solo);
        }
    }

    // ---- Jejak bintang ----
    for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i];
        t.x -= dx;
        t.life -= dt;
        if (t.life <= 0) { t.el.remove(); trails.splice(i, 1); }
    }

    // ---- Skor ----
    const score = Math.floor(distance);
    if (score !== lastScoreShown) {
        scoreEl.innerHTML = score;
        lastScoreShown = score;
        if (score >= nextMilestone) {
            showToast(nextMilestone + ' m!');
            nextMilestone += MILESTONE_STEP;
        }
    }
}

///////////////// ANIMASI HURT -> DEATH ///////
// Urutan setelah menabrak: hurt_1..3 (terkena) lalu death_1..3 (jatuh), berhenti di death_3.
const DEATH_SEQ = [
    { f: IDX.hurt_1,  t: 0.08 },
    { f: IDX.hurt_2,  t: 0.10 },
    { f: IDX.hurt_3,  t: 0.14 },
    { f: IDX.death_1, t: 0.12 },
    { f: IDX.death_2, t: 0.14 },
    { f: IDX.death_3, t: Infinity }
];
const DEATH_PANEL_DELAY = 750;   // ms: panel game over muncul setelah animasi hampir selesai
let deathFrame = IDX.hurt_1;
let revivedThisRun = false;   // hidupkan kembali hanya boleh sekali per permainan
let bankedCoins = 0;          // koin run ini yang sudah masuk ke total koin
const REVIVE_COST = 50;       // biaya hidupkan kembali (koin)
const INVINCIBLE_TIME = 2;    // detik kebal setelah dihidupkan kembali
let deathRaf = 0;
let deathTimer = 0;

function startDeathAnim() {
    stopDeathAnim();
    deathFrame = DEATH_SEQ[0].f;
    const t0 = performance.now();
    let last = t0;
    const tick = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        let el = (now - t0) / 1000, i = 0;
        while (i < DEATH_SEQ.length - 1 && el >= DEATH_SEQ[i].t) { el -= DEATH_SEQ[i].t; i++; }
        deathFrame = DEATH_SEQ[i].f;

        // Kalau menabrak saat di udara, karakter tetap jatuh ke tanah (atau ke jalan mengambang di bawahnya)
        const fl = floorBelow(player.y);
        if (player.y > fl) {
            player.vy -= CONFIG.gravity * CONFIG.fallGravityMul * dt;
            player.y = Math.max(fl, player.y + player.vy * dt);
            if (player.y === fl) player.vy = 0;
        }
        render();
        if (i < DEATH_SEQ.length - 1 || player.y > floorBelow(player.y)) deathRaf = requestAnimationFrame(tick);
    };
    deathRaf = requestAnimationFrame(tick);
}

function stopDeathAnim() {
    cancelAnimationFrame(deathRaf);
    clearTimeout(deathTimer);
    deathFrame = IDX.hurt_1;
}

///////////////// RENDER //////////////////////
function render() {
    // Pose / frame
    let frame;
    const idle = (gameState === 'menu' || gameState === 'countdown');
    if (gameState === 'over') {
        frame = deathFrame;
    } else if (idle) {
        frame = FRAME_IDLE;
    } else if (player.pushed && player.onGround) {
        frame = IDX.hurt_1;                // tertahan & terdorong platform
    } else if (player.hurtT > 0) {
        const p = 1 - player.hurtT / HURT_ANIM_TIME;
        frame = p < 0.3 ? IDX.hurt_1 : p < 0.65 ? IDX.hurt_2 : IDX.hurt_3;
    } else if (!player.onGround) {
        frame = player.vy > -60 ? FRAME_AIR_UP : FRAME_AIR_DOWN;
    } else if (player.sliding) {
        const p = 1 - player.slideT / (player.slideDur || SLIDE_TIME);     // 0 -> 1 selama meluncur
        frame = p < 0.18 ? IDX.slide_1 : p < 0.55 ? IDX.slide_2 : p < 0.82 ? IDX.slide_3 : IDX.slide_4;
    } else {
        frame = RUN_FRAMES[Math.floor(player.phase) % RUN_FRAMES.length];
    }
    showFrame(frame);
    dino.classList.toggle('idle', idle);
    // Berkedip selama kebal setelah dihidupkan kembali
    dino.style.opacity = (player.invincible > 0 && Math.floor(player.invincible * 10) % 2) ? 0.35 : 1;

    // Posisi vertikal
    dino.style.transform = "translate3d(" + player.px + "px," + (-player.y) + "px,0)";

    // Miring sedikit mengikuti arah lompat + squash/stretch
    let sx = 1, sy = 1, angle = 0;
    if (!player.onGround && gameState !== 'over') {
        angle = -(player.vy / CONFIG.jumpVelocity) * 8;
    }
    if (player.squashT > 0) {
        const dur = player.squashKind === 'stretch' ? STRETCH_TIME : SQUASH_TIME;
        const k = Math.max(0, player.squashT / dur);
        if (player.squashKind === 'stretch') { sy = 1 + 0.07 * k; sx = 1 - 0.05 * k; }
        else                                 { sy = 1 - 0.12 * k; sx = 1 + 0.10 * k; }
    }
    spriteEl.style.transform = "rotate(" + angle + "deg) scale(" + sx + "," + sy + ")";

    // Tongkat pogo di bawah kaki selama melayang (muncul/hilang halus di awal & akhir)
    if (player.pogo && gameState !== 'over') {
        const k = Math.min(1, player.pogoT / 0.08, (player.pogoDur - player.pogoT) / 0.1);
        pogoRide.style.opacity = Math.max(0, k);
        pogoRide.style.transform = "rotate(" + angle + "deg)";
        pogoRide.style.display = 'block';
    } else {
        pogoRide.style.display = 'none';
    }
    dino.classList.toggle('pogo', player.pogo && gameState !== 'over');

    // Bayangan mengecil saat dino di udara
    // (bayangan jatuh di permukaan terdekat di bawah kaki: tanah atau jalan mengambang)
    const fl = floorBelow(player.y);
    const s = Math.max(0.35, 1 - (player.y - fl) / 360);
    shadowEl.style.transform = "translate3d(" + player.px + "px," + (-fl) + "px,0) scale(" + s + ")";
    shadowEl.style.opacity = 0.45 * s;

    // Box & koin
    for (const p of platforms) placePlatform(p);
    for (const b of boxes) placeBox(b);
    for (const c of coins) placeCoin(c);
    for (const g of pogos) placePogo(g);
    for (const t of trails) placeTrail(t);

    // Background
    drawBackgroundSmooth();
}

///////////////// GAME LOOP ///////////////////
let lastTime = null;
let acc = 0;
let rafId = 0;

function gameLoop(time) {
    if (lastTime === null) lastTime = time;
    const frameDt = Math.min((time - lastTime) / 1000, 0.1);   // cegah lonjakan saat tab tidak aktif
    lastTime = time;

    if (isMoving) {
        acc += frameDt;
        while (acc >= STEP && isMoving) {
            update(STEP);
            acc -= STEP;
        }
    }

    render();
    if (isMoving) rafId = requestAnimationFrame(gameLoop);   // berhenti saat jeda / game over
}

function startLoop() {
    cancelAnimationFrame(rafId);
    lastTime = null;
    acc = 0;
    rafId = requestAnimationFrame(gameLoop);
}

///////////////// ALUR GAME ///////////////////
const $ = (id) => document.getElementById(id);
const menuScreen = $('menu-screen');
const settingsPanel = $('settings-panel');
const helpPanel = $('help-panel');
const pausePanel = $('pause-panel');
const overPanel = $('game-over');
const countdownEl = $('countdown');
const levelIntroScreen = $('level-intro-screen');
const levelSelectScreen = $('level-select-screen');
let levelFrom = 'menu';   // asal layar pilih level, untuk tombol Kembali

function setLevelHud() {
    $('hud_level').textContent = (currentLevel + 1) + ' - ' + LEVELS[currentLevel].name;
}
function openLevelIntro() { hide(menuScreen); hide(levelSelectScreen); show(levelIntroScreen); }
function openLevelSelect(from) {
    levelFrom = from;
    hide(menuScreen); hide(levelIntroScreen); show(levelSelectScreen);
}
function backToMenu() { hide(levelIntroScreen); hide(levelSelectScreen); show(menuScreen); }
function backFromSelect() {
    if (levelFrom === 'intro') { hide(levelSelectScreen); show(levelIntroScreen); }
    else backToMenu();
}

const show = (el) => el.classList.add('show');
const hide = (el) => el.classList.remove('show');
const isShown = (el) => el.classList.contains('show');

// Kembalikan semuanya ke kondisi awal permainan baru
function resetGame() {
    boxes.forEach(b => b.el.remove());
    boxes.length = 0;
    coins.forEach(c => c.el.remove());
    coins.length = 0;
    platforms.forEach(p => p.el.remove());
    platforms.length = 0;
    pogos.forEach(g => g.el.remove());
    pogos.length = 0;
    trails.forEach(t => t.el.remove());
    trails.length = 0;
    toastEl.classList.remove('show');
    platformCooldown = 0;
    pogoCooldown = 0;
    overheadCooldown = 0;
    comboNext = false;
    platformStartAt = CONFIG.platformStartDist + Math.random() * CONFIG.platformStartJitter;

    speed = diff().baseSpeed;
    distance = 0;
    bgX = 0;
    lastScoreShown = -1;
    nextMilestone = MILESTONE_STEP;
    lastBoxX = 0;
    firstBoxMade = false;
    nextHasCoins = false;
    nextGap = 0;
    runCoins = 0;

    Object.assign(player, {
        y: 0, vy: 0, onGround: true, jumpHeld: false,
        buffer: 0, phase: 0, squashT: 0, squashKind: 'land',
        sliding: false, slideT: 0, slideQueued: false, invincible: 0, hurtT: 0, coyote: 0,
        pogo: false, pogoT: 0, pogoFall: false, pogoGrace: 0, pogoTrail: 0, px: 0, pushed: false
    });
    hp = MAX_HP;
    updateHearts();
    revivedThisRun = false;
    bankedCoins = 0;
    dino.style.opacity = 1;

    stopDeathAnim();

    stopSfx(audio_explosion);
    stopSfx(audio_lose);

    scoreEl.innerHTML = 0;
    coinEl.innerHTML = 0;
    $('hud_best').innerHTML = bestScore;
    // Sembunyikan SEMUA frame dulu (frame death/hurt terakhir masih tampil), baru tampilkan idle
    frameEls.forEach(el => { el.style.visibility = 'hidden'; });
    shownFrame = -1;
    showFrame(FRAME_IDLE);
    render();
}

function blurFocus() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

// MULAI: langsung main dan musik langsung terputar
function startGame(levelIdx) {
    if (typeof levelIdx === 'number') currentLevel = levelIdx;
    bestScore = bestByLevel[currentLevel] || 0;
    setLevelHud();
    hide(menuScreen); hide(levelIntroScreen); hide(levelSelectScreen);
    hide(helpPanel); hide(settingsPanel); hide(pausePanel); hide(overPanel);
    document.body.classList.remove('in-menu');
    blurFocus();

    resetGame();
    gameState = 'playing';
    isMoving = true;
    stopBGM(true);
    playBGM();
    startLoop();
}

// Main lagi setelah game over (tanpa reload halaman)
function retryGame() {
    hide(overPanel);
    blurFocus();
    resetGame();
    gameState = 'playing';
    isMoving = true;
    stopBGM(true);       // musik diputar dari awal lagi
    playBGM();           // volume kembali normal
    startLoop();
}

function pauseGame() {
    if (gameState !== 'playing') return;
    gameState = 'paused';
    isMoving = false;
    player.jumpHeld = false;
    cancelAnimationFrame(rafId);
    bgm.pause();
    blurFocus();
    show(pausePanel);
}

// Lanjut dari jeda dengan hitung mundur 3-2-1 supaya pemain sempat bersiap
let countdownTimer = 0;
function resumeGame() {
    if (gameState !== 'paused') return;
    hide(pausePanel);
    hide(settingsPanel);
    blurFocus();
    gameState = 'countdown';
    player.jumpHeld = false;
    player.buffer = 0;
    player.sliding = false;
    player.slideQueued = false;
    render();     // pose idle selama hitung mundur

    let n = 3;
    const tick = () => {
        if (n === 0) {
            countdownEl.classList.remove('show', 'tick');
            gameState = 'playing';
            isMoving = true;
            playBGM();
            startLoop();
            return;
        }
        countdownEl.textContent = n;
        countdownEl.classList.remove('tick');
        void countdownEl.offsetWidth;            // restart animasi
        countdownEl.classList.add('show', 'tick');
        n--;
        countdownTimer = setTimeout(tick, 600);
    };
    tick();
}

function toMenu() {
    clearTimeout(countdownTimer);
    stopDeathAnim();
    cancelAnimationFrame(rafId);
    countdownEl.classList.remove('show', 'tick');
    isMoving = false;
    gameState = 'menu';
    stopBGM(true);
    hide(pausePanel); hide(overPanel); hide(settingsPanel); hide(helpPanel);
    hide(levelIntroScreen); hide(levelSelectScreen);
    document.body.classList.add('in-menu');
    updateMenuStats();
    show(menuScreen);
}

function updateMenuStats() {
    $('menu_best').textContent = Math.max(...bestByLevel);
    $('menu_coins').textContent = totalCoins;
}

/////////////// EVENT /////////////////////////
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const SLIDE_KEYS = ['ArrowDown', 'KeyS'];
let gameOverAt = 0;

window.addEventListener('keydown', function (e) {
    // --- Esc / P : tutup panel, jeda, atau lanjut ---
    if (e.code === 'Escape' || (e.code === 'KeyP' && !e.repeat)) {
        if (isShown(settingsPanel)) closeSettings();
        else if (isShown(helpPanel)) hide(helpPanel);
        else if (isShown(levelSelectScreen)) backFromSelect();
        else if (isShown(levelIntroScreen)) backToMenu();
        else if (gameState === 'playing') pauseGame();
        else if (gameState === 'paused') resumeGame();
        return;
    }

    // --- M : musik on/off ---
    if (e.code === 'KeyM' && !e.repeat) {
        settings.music = !settings.music;
        applyMusicSetting();
        saveSettings();
        syncSettingsUI();
        return;
    }

    if (JUMP_KEYS.includes(e.code)) {
        if (gameState === 'playing') {
            e.preventDefault();                    // cegah halaman ter-scroll / tombol terfokus ter-klik
            if (!e.repeat) pressJump();            // tahan tombol tidak memicu lompat berulang
        } else if (gameState === 'over') {
            e.preventDefault();
            if (!e.repeat) tryRetry();
        }
        return;
    }

    if (SLIDE_KEYS.includes(e.code)) {
        if (gameState === 'playing') {
            e.preventDefault();
            if (!e.repeat) pressSlide();
        }
        return;
    }

    if (e.code === 'Enter' && !e.repeat) {
        if (gameState === 'over') tryRetry();
        else if (gameState === 'menu' && document.activeElement === document.body &&
                 !isShown(settingsPanel) && !isShown(helpPanel) && isShown(menuScreen)) openLevelIntro();
    }
});

window.addEventListener('keyup', function (e) {
    if (JUMP_KEYS.includes(e.code)) releaseJump();
});

// Lompat dengan mouse / sentuhan layar (tahan = lebih tinggi). Klik pada tombol UI tidak melompat.
window.addEventListener('pointerdown', function (e) {
    if (e.target.closest && e.target.closest('button, .panel, .menu-screen, .overlay')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pressJump();
});
window.addEventListener('pointerup', releaseJump);
window.addEventListener('pointercancel', releaseJump);
window.addEventListener('blur', releaseJump);

// Tombol SLIDE di layar sentuh (HP / tablet). Tombol ini tidak memicu lompat.
(function () {
    const sb = document.getElementById('slide-btn');
    if (!sb) return;
    sb.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (gameState === 'playing') pressSlide();
    });
})();

// Otomatis jeda saat tab disembunyikan
document.addEventListener('visibilitychange', function () {
    if (document.hidden) pauseGame();
});

// Kompatibilitas: fungsi lama jump() tetap ada
function jump() { pressJump(); }

/////////////// TOMBOL MENU & PANEL ///////////
$('btn-start').addEventListener('click', openLevelIntro);                    // MULAI -> LEVEL
$('btn-level-intro').addEventListener('click', () => openLevelSelect('intro')); // LEVEL -> Level 1-5
levelSelectScreen.querySelectorAll('[data-level]').forEach(b =>
    b.addEventListener('click', () => startGame(parseInt(b.dataset.level, 10))));
$('level-back').addEventListener('click', backFromSelect);
document.querySelector('[data-back="menu"]').addEventListener('click', backToMenu);
$('btn-settings').addEventListener('click', () => openSettings());
$('btn-help').addEventListener('click', () => { show(helpPanel); $('help-close').focus(); });
$('help-close').addEventListener('click', () => hide(helpPanel));

$('pause-btn').addEventListener('click', pauseGame);
$('pause-resume').addEventListener('click', resumeGame);
$('pause-settings').addEventListener('click', () => openSettings());
$('pause-menu').addEventListener('click', toMenu);

$('retry-button').addEventListener('click', retryGame);
$('over-menu').addEventListener('click', toMenu);
$('revive-btn').addEventListener('click', reviveGame);

// Klik area gelap di luar panel = tutup (Pengaturan & Cara Main)
[settingsPanel, helpPanel].forEach(ov => ov.addEventListener('click', (e) => {
    if (e.target === ov) { ov === settingsPanel ? closeSettings() : hide(ov); }
}));

/////////////// PENGATURAN //////////////////////
const musicToggle = $('music-toggle');
const sfxToggle = $('sfx-toggle');
const musicVol = $('music-vol');
const sfxVol = $('sfx-vol');

function syncSettingsUI() {
    musicToggle.setAttribute('aria-checked', settings.music);
    sfxToggle.setAttribute('aria-checked', settings.sfx);
    musicVol.value = Math.round(settings.musicVol * 100);
    sfxVol.value = Math.round(settings.sfxVol * 100);
    $('music-vol-label').textContent = musicVol.value + '%';
    $('sfx-vol-label').textContent = sfxVol.value + '%';
    musicVol.disabled = !settings.music;
    sfxVol.disabled = !settings.sfx;
    musicVol.closest('.row').classList.toggle('disabled', !settings.music);
    sfxVol.closest('.row').classList.toggle('disabled', !settings.sfx);
}

// Terapkan pengaturan musik: mati = berhenti, hidup = putar bila sedang bermain
function applyMusicSetting() {
    applyBGMVolume();
    if (!settings.music) bgm.pause();
    else if (gameState === 'playing') playBGM();
}

function openSettings() {
    syncSettingsUI();
    show(settingsPanel);
    $('settings-close').focus();
}
function closeSettings() {
    hide(settingsPanel);
    blurFocus();
}

musicToggle.addEventListener('click', () => {
    settings.music = !settings.music;
    applyMusicSetting(); saveSettings(); syncSettingsUI();
});
sfxToggle.addEventListener('click', () => {
    settings.sfx = !settings.sfx;
    saveSettings(); syncSettingsUI();
    if (settings.sfx) playSfx(audio_coin);        // contoh suara
});
musicVol.addEventListener('input', () => {
    settings.musicVol = musicVol.value / 100;
    applyBGMVolume();
    $('music-vol-label').textContent = musicVol.value + '%';
});
musicVol.addEventListener('change', saveSettings);
sfxVol.addEventListener('input', () => {
    settings.sfxVol = sfxVol.value / 100;
    $('sfx-vol-label').textContent = sfxVol.value + '%';
});
sfxVol.addEventListener('change', () => { saveSettings(); playSfx(audio_coin); });   // contoh suara

$('settings-close').addEventListener('click', closeSettings);

// Layar penuh
const fsBtn = $('fullscreen-btn');
if (!document.documentElement.requestFullscreen) {
    fsBtn.style.display = 'none';                  // browser tidak mendukung
} else {
    fsBtn.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', () => {
        fsBtn.textContent = document.fullscreenElement ? 'Keluar Layar Penuh' : 'Layar Penuh';
    });
}

// Hapus rekor
$('reset-record-btn').addEventListener('click', () => {
    if (!confirm('Hapus rekor dan total koin?')) return;
    bestScore = 0; bestByLevel = [0, 0, 0, 0, 0]; totalCoins = 0;
    storeSet(BEST_KEY, 0); storeSet(BEST_LV_KEY, JSON.stringify(bestByLevel)); storeSet(TOTAL_COIN_KEY, 0);
    $('hud_best').innerHTML = 0;
    updateMenuStats();
});

///////////////// GAME OVER ///////////////////

function gameOver(box) {
    isMoving = false;
    gameState = 'over';
    applyBGMVolume();    // tertabrak: volume musik dikurangi 50%
    gameOverAt = performance.now() + DEATH_PANEL_DELAY;   // tombol ulang aktif setelah panel muncul
    player.jumpHeld = false;
    player.sliding = false;
    player.slideQueued = false;
    player.squashT = 0;
    player.invincible = 0;
    dino.style.opacity = 1;

    // Rekor & total koin
    const finalScore = Math.floor(distance);
    const isRecord = finalScore > bestScore;
    if (isRecord) { bestScore = finalScore; bestByLevel[currentLevel] = bestScore; storeSet(BEST_LV_KEY, JSON.stringify(bestByLevel)); }
    totalCoins += runCoins - bankedCoins;    // aman kalau game over terjadi lagi setelah hidupkan kembali
    bankedCoins = runCoins;
    storeSet(TOTAL_COIN_KEY, totalCoins);

    // Menampilkan game over
    $('final_score').innerHTML = finalScore;
    $('best_score').innerHTML = bestScore;
    $('final_coin').innerHTML = runCoins;
    $('new-record').style.display = isRecord ? 'block' : 'none';
    fitOverText();
    updateReviveUI();
    // Animasi hurt -> death dimulai dulu (startDeathAnim membersihkan timer lama),
    // lalu panel game over muncul setelah jeda singkat supaya animasinya sempat terlihat
    startDeathAnim();
    deathTimer = setTimeout(() => {
        if (gameState !== 'over') return;
        show(overPanel);
        $('retry-button').focus();
    }, DEATH_PANEL_DELAY);

    // Suara explosion langsung saat menabrak, suara lose menyusul sangat cepat (tumpang-tindih).
    playSfx(audio_explosion);
    playSfx(audio_lose, LOSE_SFX_DELAY);

    box.el.classList.add('freeze');
    render();    // gambar pose pertama animasi hurt
}

// Angka panjang dikecilkan supaya tetap muat di kotak skor / koin pada gambar
function fitOverText() {
    [['final_score', 6], ['final_coin', 4]].forEach(([id, maxChars]) => {
        const el = $(id);
        const len = String(el.textContent).length;
        el.style.fontSize = len > maxChars ? (maxChars / len * 100) + '%' : '';
    });
}

function updateReviveUI() {
    const enough = totalCoins >= REVIVE_COST;
    $('revive-btn').disabled = revivedThisRun || !enough;
    $('revive_cost').textContent = REVIVE_COST;
    $('revive_have').textContent = totalCoins;
    $('revive_note').textContent = revivedThisRun ? ' \u2022 sudah dipakai di permainan ini'
                                 : !enough ? ' \u2022 koin belum cukup' : '';
}

// Hidupkan kembali: bayar koin, lanjut dari tempat mati, kotak di dekat pemain dibersihkan
function reviveGame() {
    if (gameState !== 'over' || revivedThisRun || totalCoins < REVIVE_COST) return;
    totalCoins -= REVIVE_COST;
    storeSet(TOTAL_COIN_KEY, totalCoins);
    revivedThisRun = true;

    stopDeathAnim();
    hide(overPanel);
    blurFocus();
    stopSfx(audio_explosion);
    stopSfx(audio_lose);

    for (let i = boxes.length - 1; i >= 0; i--) {
        if (boxes[i].x + boxes[i].w < DINO.x + DINO.size + 260) { boxes[i].el.remove(); boxes.splice(i, 1); }
    }
    Object.assign(player, {
        y: 0, vy: 0, onGround: true, jumpHeld: false, buffer: 0, squashT: 0,
        sliding: false, slideT: 0, slideQueued: false, invincible: INVINCIBLE_TIME, hurtT: 0, coyote: 0,
        pogo: false, pogoT: 0, pogoFall: false, pogoGrace: 0, pogoTrail: 0, px: 0, pushed: false
    });
    // Kalau hidup kembali tepat di dalam platform -> berdiri di atasnya
    for (const q of platforms) {
        if (q.x + PLATFORM.edge < DINO.x + DINO.hitX + DINO.hitW && q.x + q.w - PLATFORM.edge > DINO.x + DINO.hitX) player.y = Math.max(player.y, q.h);
    }
    hp = REVIVE_HP;
    updateHearts();
    gameState = 'playing';
    isMoving = true;
    stopBGM(true);       // musik diputar dari awal lagi
    playBGM();           // volume kembali normal
    startLoop();
}

// Spasi / Enter untuk mencoba lagi (ditunda sebentar agar tidak kepencet tidak sengaja)
function tryRetry() {
    if (performance.now() - gameOverAt > 500) retryGame();
}

/////////////// END GAME OVER /////////////////

///////////////// MULAI ///////////////////////
document.body.classList.add('in-menu');
syncSettingsUI();
updateMenuStats();
$('hud_best').innerHTML = bestScore;
render();      // gambar frame pertama di belakang menu
