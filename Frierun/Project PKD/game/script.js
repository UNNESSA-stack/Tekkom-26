////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: script.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
/////////////////// KONFIGURASI ///////////////
///////////////////////////////////////////////
const GROUND = 55;                 // marginBottom dino saat di tanah (px)
const JUMP_HEIGHT = 200;           // tinggi lompatan pertama (px)
const GRAVITY_UP = 1500;           // gravitasi saat naik (px/s^2), makin kecil = makin lama melayang
const GRAVITY_DOWN = 2200;         // gravitasi saat turun, makin kecil = turun makin pelan
const FAST_FALL_GRAVITY = 7000;    // gravitasi saat tombol bawah ditekan di udara
const SHORT_HOP_CUT = 0.4;         // sisa kecepatan naik jika tombol dilepas lebih awal
const JUMP_BUFFER = 0.12;          // detik: tekan lompat sedikit sebelum mendarat tetap dihitung
const MAX_JUMPS = 2;               // 2 = double jump
const DOUBLE_JUMP_HEIGHT = 170;    // tinggi lompatan kedua (px)

let GAP_MUL = 1, JUMP_GAP_FACTOR = 1.35;   // diatur oleh tingkat kesulitan
let BASE_SPEED = 340;            // px / detik
let MAX_SPEED = 760;
let SPEED_GAIN = 0.035;          // tambahan kecepatan per poin skor
const SPEED_SMOOTHING = 3;
// ---- Background / biome (lihat bagian BACKGROUND di bawah) ----
const BIOME_SCORE_STEP = 3000;     // biome berganti setiap kelipatan skor ini (0-2999 Grassland, 3000-5999 Forest, dst.)
const BG_FADE_SECONDS = 4.5;       // lama crossfade antarbiome (detik, ikut pause karena dihitung dari delta time)
const BG_PREWARM_SCORE = 500;      // biome berikutnya disiapkan sekian skor sebelum batas, supaya crossfade tidak tersendat
const BG_BACK_FACTOR = 0.18;       // kecepatan lapisan belakang (langit, awan, gunung, pepohonan) relatif terhadap laju dunia
const BG_ZOOM = 1.2;               // perbesar latar (berpusat di jalan setapak) supaya langit kosong terpangkas & gunung/pohon lebih besar
const BG_GROUND_PX = 72;           // jarak jalan setapak (garis tanah gambar) dari dasar layar, px: tepat di bawah kaki karakter (GROUND 55 + tinggi kaki)
const BG_FRONT_FACTOR = 1.0;       // kecepatan pita tanah di depan (sama dengan rintangan supaya kaki/rintangan tidak "meluncur")

// Sistem nyawa
const MAX_HEARTS = 3;              // jumlah hati maksimal
let DAMAGE_BOX = 1;              // hati yang hilang jika kena barrel (selalu 1 hati)
let DAMAGE_BIRD = 1;             // hati yang hilang jika kena burung
let INVULN_TIME = 1.5;           // detik kebal setelah terkena rintangan (dino berkedip)

// Karakter: tiap animasi = 1 gambar strip horizontal (semua frame berukuran sama)
const PLAYER_CELL_W = 192;         // lebar 1 frame pada gambar asli
const PLAYER_CELL_H = 208;         // tinggi 1 frame pada gambar asli
// Folder karakter. Untuk GANTI karakter, cukup ubah folder ini
// (isi folder harus berisi idle.webp, run.webp, jump.webp, down.webp)
let PLAYER_FOLDER = Lobby.getCharFolder();   // dipilih pemain di Setting
const PLAYER_ANIM = {
    idle: { src: PLAYER_FOLDER + "idle.webp", frames: 6 },   // baris 1
    run:  { src: PLAYER_FOLDER + "run.webp",  frames: 8 },   // baris 2
    jump: { src: PLAYER_FOLDER + "jump.webp", frames: 5 },   // baris 5: 0=tolak 1=naik 2=puncak 3=turun 4=mendarat
    down: { src: PLAYER_FOLDER + "down.webp", frames: 8 }    // baris 6: sedih -> berlutut -> menangis -> terbaring
};
const DEATH_LAST_FRAME = 6;        // frame terakhir animasi jatuh (terbaring)
const DINO_SCALE = 0.9;            // ukuran karakter di layar (naikkan untuk lebih besar)
const DINO_PAD = 24;               // hitbox karakter dikecilkan sebesar ini (px) agar adil

// Burung (rintangan terbang)
let BIRD_START_SCORE = 300;      // burung mulai muncul setelah skor ini
let BIRD_CHANCE = 0.35;          // peluang rintangan berikutnya berupa burung
// Sprite burung baru (images/bird/*.webp): 3 animasi, tiap animasi = 1 strip horizontal, frame di-center pada badan burung.
//   flying = animasi terbang (default, loop) | hit = menabrak player | death = dihancurkan Zoltrak / shockwave
const BIRD_SC = 98 / 174;          // skala tampil sprite (sama dengan skala burung lama, jadi ukuran gameplay tetap)
const BIRD_ANIM = {
    flying: { src: "images/bird/bird_fly.webp",   w: 232, h: 256, n: 8,  dur: 0.64, loop: true },   // 12,5 fps
    hit:    { src: "images/bird/bird_hit.webp",   w: 348, h: 236, n: 3,  dur: 0.42 },               // ~7 fps (star -> pusing -> terpental), lalu memudar
    death:  { src: "images/bird/bird_death.webp", w: 348, h: 332, n: 11, dur: 1.0 }                 // 11 fps (tumbang -> memudar -> bulu & kilau)
};
const BIRD_W = 98;                 // ukuran 1 frame sprite
const BIRD_H = 97;
const BIRD_SPEED_MIN = 1.2;        // kecepatan burung relatif terhadap latar (1 = sama dengan latar)
const BIRD_SPEED_MAX = 1.35;
// Mode lari: posisi dasar burung dihitung dari PUNCAK KEPALA karakter yang berdiri.
// Nilai NEGATIF = burung ada di kepala karakter, jadi harus dilompati (tidak bisa lewat dari bawah).
const BIRD_OFFSET_LOW = -85;       // burung level 'tinggi' (setinggi kepala, agak ke bawah)
const BIRD_OFFSET_HIGH = -50;      // burung level 'atas' (setinggi kepala, agak ke atas)

// Rintangan darat (tong/box): ukuran SAMA semua. 1 = ukuran asli di style.css
const COIN_SCALE = 1.35;            // ukuran koin (CSS aslinya 15x20 px; naikkan agar lebih besar)
const BOX_SCALE = 1.6;             // ukuran tong (1 = ukuran asli di style.css, naikkan agar lebih besar)

// Mode terbang (tahan untuk naik, lepas untuk turun)
const FLY_THRUST = 2600;           // dorongan naik saat tombol ditahan (px/s^2)
const FLY_GRAVITY = 1500;          // gravitasi saat terbang (px/s^2); naik bersih = THRUST - GRAVITY
const FLY_MAX_RISE = 460;          // kecepatan naik maksimum (px/s)
const FLY_MAX_FALL = 560;          // kecepatan jatuh maksimum (px/s)
const FLY_TOP_MARGIN = 110;        // ruang kosong di atas karakter supaya tidak menutupi HUD (px)
let FLY_BIRD_START_SCORE = 60;   // burung mulai muncul setelah skor ini (mode terbang)
let FLY_BIRD_CHANCE = 0.7;       // peluang rintangan berikutnya berupa burung (mode terbang)
const FLY_BIRD_FLOCK_CHANCE = 0.3; // peluang burung muncul berpasangan (2 burung berurutan, ketinggian beda)
const FLY_BIRD_LOW_CHANCE = 0.7;   // peluang burung terbang setinggi badan karakter (harus terbang untuk menghindar)

// Burung terbang tinggi, di atas kepala dino saat berdiri, jadi:
//   - rintangan DARAT (box)  -> dilewati dengan melompat
//   - rintangan UDARA (burung) -> aman jika dino tetap di tanah, tapi menabrak
//                                 dino yang sedang melompat di waktu yang salah
// Format: [nama level, bobot peluang]
//   tinggi -> sedikit di atas kepala dino (mudah kena saat lompat)
//   atas   -> lebih tinggi lagi (hanya kena di puncak lompatan / double jump)
const BIRD_LEVELS = [
    ['tinggi', 6],
    ['atas', 3]
];

// Ubah ke true untuk melihat kotak hitbox (merah) milik dino dan rintangan.
// Berguna untuk mencari tahu kenapa dino mati. Set ke false jika sudah selesai.
const DEBUG_HITBOX = false;

const JUMP_VELOCITY = Math.sqrt(2 * GRAVITY_UP * JUMP_HEIGHT);
const DOUBLE_JUMP_VELOCITY = Math.sqrt(2 * GRAVITY_UP * DOUBLE_JUMP_HEIGHT);
const AIR_TIME = JUMP_VELOCITY / GRAVITY_UP + Math.sqrt((2 * JUMP_HEIGHT) / GRAVITY_DOWN);

const audio_coin = new Audio("audio/coin.wav");
const audio_jump = new Audio("audio/jump.wav");
const audio_lose = new Audio("audio/lose.wav");
const audio_explosion = new Audio("audio/wood_smash.mp3");   // file explosion.ogg tidak ada di paket; pakai SFX kayu
const audio_wood = new Audio("audio/wood_smash.mp3");   // SFX barrel tertabrak
const audio_bird = new Audio("audio/bird.mp3");         // SFX burung tertabrak
const audio_boom = new Audio("audio/wood_smash.mp3");   // SFX ledakan bola api bos (nada direndahkan agar terdengar berat)
audio_boom.playbackRate = 0.6;
audio_boom.preservesPitch = false; audio_boom.mozPreservesPitch = false; audio_boom.webkitPreservesPitch = false;

// Sprite sheet (semua gambar = strip horizontal; w,h = ukuran 1 frame di layar dalam px; n = jumlah frame)
const SPR = {
    // Tong (1 frame, diam). Ukuran tampil = ukuran sheet x 0.7222 (rasio asli dijaga, tidak di-stretch / di-flip)
    "roll": {"src": "images/obstacle/barrel_single.webp", "w": 88, "h": 101, "n": 1},
    "dbl": {"src": "images/obstacle/barrel_pair.webp", "w": 139, "h": 96, "n": 1},
    "tri": {"src": "images/obstacle/barrel_stack.webp", "w": 153, "h": 132, "n": 1},
    // Koin berputar 6 frame (sama persis dengan sprite sheet baru)
    "coin": {"src": "images/coin/coin_spin.webp", "w": 42, "h": 42, "n": 6},
    // Tong pecah: 1 frame kena hantam + 6 frame pecah & debu. pb = jarak kaki ke tepi bawah sel (fraksi tinggi)
    "fx_barrel": {"src": "images/effect/barrel_break.webp", "w": 153, "h": 133, "n": 7, "pb": 0.0314},
    // Ledakan kilau saat koin diambil (4 frame)
    "fx_coin": {"src": "images/effect/coin_burst.webp", "w": 96, "h": 96, "n": 4},
    // Ledakan bola api bos naga (5 frame), dipakai saat bola api mengenai player
    "fx_fireball": {"src": "images/boss/boss_explosion.webp", "w": 212, "h": 164, "n": 5}
};
(function injectSpriteStyle() {
    const style = document.createElement('style');
    style.textContent = Object.keys(SPR).map(function (k) {
        return `@keyframes spr-${k}{to{background-position:-${SPR[k].w * SPR[k].n}px 0}}`;
    }).join('');
    document.head.appendChild(style);
    Object.keys(SPR).forEach(function (k) { new Image().src = SPR[k].src; });   // preload
})();

// Efek sprite sekali putar (ledakan tabrakan, kilau koin) di tengah elemen "rect"
function spawnFx(key, rect, dur, scale, onGround) {
    const f = SPR[key], sc = scale || 1, w = f.w, h = f.h;     // ukuran elemen TETAP; pembesaran lewat transform supaya langkah animasi frame tetap pas
    const br = board.getBoundingClientRect();
    // onGround: kaki efek berdiri di dasar rintangan (debu & serpihan di tanah); jika tidak, efek di tengah elemen
    const fxBottom = onGround ? (br.bottom - rect.bottom - h * sc * (f.pb || 0)) : (br.bottom - (rect.top + rect.bottom) / 2 - h / 2);
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;pointer-events:none;z-index:20;' +
        `width:${w}px;height:${h}px;` +
        `left:${rect.left + rect.width / 2 - br.left - w / 2}px;` +
        `bottom:${fxBottom}px;` +
        `transform:scale(${sc});transform-origin:${onGround ? '50% 100%' : '50% 50%'};` +
        `background:url("${f.src}") 0 0/${w * f.n}px ${h}px no-repeat;` +
        `animation:spr-${key} ${dur}s steps(${f.n}) forwards;`;
    area.appendChild(el);
    el.addEventListener('animationend', function () { el.remove(); });
}
function hitAudio(o) {
    if (o && o.kind === 'fireball') return audio_boom;
    return (o && o.kind === 'bird') ? audio_bird : audio_wood;
}

const area = document.getElementById('area');
const board = document.getElementById('board');
const dino = document.getElementById('dino');
const scoreEl = document.getElementById('score');
const coinEl = document.getElementById('coin');

// 6 BIOME berurutan menurut skor. Tiap gambar sudah dibuat loop seamless (tepi kiri-kanan disambung dengan
// edge blending, TANPA mirror/flip) dan dipangkas di bawah supaya garis tanah ada di posisi yang sama
// di semua biome (g = posisi garis tanah sebagai pecahan tinggi gambar). w/h = ukuran gambar (px).
// Untuk menambah/mengganti biome: taruh gambar di images/background/ lalu ubah daftar ini (urutan = urutan muncul).
const BIOMES = [
    { name: 'Grassland',    src: 'images/background/biome-1-grassland.webp', w: 1752, h: 712, g: 0.8258 },
    { name: 'Forest',       src: 'images/background/biome-2-forest.webp',    w: 1752, h: 663, g: 0.8265 },
    { name: 'Flower Field', src: 'images/background/biome-3-flower.webp',    w: 1752, h: 724, g: 0.8260 },
    { name: 'Ruins',        src: 'images/background/biome-4-ruins.webp',     w: 1752, h: 703, g: 0.8265 },
    { name: 'Village',      src: 'images/background/biome-5-village.webp',   w: 1752, h: 684, g: 0.8260 },
    { name: 'Kingdom Gate', src: 'images/background/biome-6-gate.webp',      w: 1752, h: 719, g: 0.8261 }
];
const backgrounds = {};
BIOMES.forEach(function (b, i) { backgrounds[i] = "url('" + b.src + "')"; });
const BG_COUNT = BIOMES.length;

// Animasi burung (flying / hit / death): keyframes per animasi + preload sprite
const birdImgs = [];
(function injectBirdStyle() {
    const style = document.createElement('style');
    style.textContent = Object.keys(BIRD_ANIM).map(function (k) {
        const a = BIRD_ANIM[k];
        return `@keyframes bird-${k}{from{background-position:0 0}to{background-position:-${a.w * a.n * BIRD_SC}px 0}}`;
    }).join('') + '@keyframes bird-fadeout{0%,55%{opacity:1}100%{opacity:0}}';
    document.head.appendChild(style);
    Object.keys(BIRD_ANIM).forEach(function (k) {
        const im = new Image(); im.src = BIRD_ANIM[k].src;
        birdImgs.push(im);                        // simpan referensi agar tidak dibuang
        if (im.decode) im.decode().catch(function () {});
    });
})();

///////////////////////////////////////////////
/////////////////// STATE /////////////////////
///////////////////////////////////////////////
var isMoving = true;
let paused = false;               // true = game sedang di-pause (Esc)
let gameStarted = false;           // LOBBY: false selama lobby tampil, true setelah game dimulai
let flyMode = false;               // true = mode terbang, false = mode lari + lompat
let isJumping = false;
let jumpHeld = false;
let fastFall = false;
let jumpBufferTimer = 0;
let jumpCount = 0;
let currentJumpVelocity = JUMP_VELOCITY;
let dinoY = 0;
let dinoVY = 0;
let score = 0;
let coins = 0;
let bgX = 0;
let bgKey = -1;
let speed = BASE_SPEED;
let distanceToNext = 350;
let lastTime = 0;
let rafId = null;

const obstacles = [];              // { el, x, sx, sy, speedFactor, hitPad }
const coinList = [];               // { el, x }

let birdReady = true;              // burung selalu boleh muncul (ada sprite cadangan)
let groundFeet = 7;                // jarak kaki dino dari dasar area (px)
let dinoTopFromBottom = 160;       // jarak puncak kepala dino dari dasar area (px)

// Ukur dino saat berdiri di tanah, supaya tinggi burung pas dengan CSS Anda
function measureDino() {
    const a = board.getBoundingClientRect();   // 'bottom' elemen absolute dihitung dari #board
    const d = dino.getBoundingClientRect();
    groundFeet = Math.max(0, a.bottom - d.bottom);
    dinoTopFromBottom = Math.max(groundFeet + 40, a.bottom - d.top);
}

function birdBottom(levelName) {
    // Tinggi dihitung dari kepala dino yang sebenarnya, jadi burung selalu di udara
    if (levelName === 'atas') return dinoTopFromBottom + BIRD_OFFSET_HIGH;
    return dinoTopFromBottom + BIRD_OFFSET_LOW;   // 'tinggi'
}

// Gambar kotak hitbox (mode debug)
const debugEls = [];
function debugDraw(rects) {
    while (debugEls.length < rects.length) {
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;border:2px solid red;pointer-events:none;' +
                          'z-index:99999;box-sizing:border-box;';
        document.body.appendChild(d);
        debugEls.push(d);
    }
    debugEls.forEach(function (d, i) {
        const r = rects[i];
        if (!r) { d.style.display = 'none'; return; }
        d.style.display = 'block';
        d.style.left = r.left + 'px';
        d.style.top = r.top + 'px';
        d.style.width = (r.right - r.left) + 'px';
        d.style.height = (r.bottom - r.top) + 'px';
    });
}

// Helper
const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const spawnX = () => (area.clientWidth || window.innerWidth) + 80;

function pick(weights) {
    const total = weights.reduce((s, w) => s + w[1], 0);
    let r = Math.random() * total;
    for (const [value, weight] of weights) {
        if ((r -= weight) <= 0) return value;
    }
    return weights[0][0];
}

function getRect(el, pad) {
    const r = el.getBoundingClientRect();
    return {
        left: r.left + pad,
        right: r.right - pad,
        top: r.top + pad,
        bottom: r.bottom - pad
    };
}
function overlap(a, b) {
    return a.left < b.right && a.right > b.left &&
           a.top < b.bottom && a.bottom > b.top;
}

///////////////////////////////////////////////
/////////////// PRELOAD BACKGROUND ////////////
///////////////////////////////////////////////
// Penyebab framedrop saat ganti background: gambar besar baru di-decode
// pada saat pertama kali ditampilkan. Solusinya: decode semua gambar di awal.
const preloadedImages = [];
const bgSizes = {};                // ukuran asli tiap background (diisi saat preload)

// Progres loading asli (dibaca lobby.js untuk bar loading)
const loadState = { total: 0, done: 0 };
function getLoadProgress() {
    return loadState.total ? Math.min(1, loadState.done / loadState.total) : 0;
}

function preloadBackgrounds() {
    const tasks = Object.keys(backgrounds).map(function (key) {
        const value = backgrounds[key];
        const url = value.slice(5, -2);          // "url('xxx')" -> "xxx"
        const img = new Image();
        img.src = url;
        preloadedImages.push(img);               // simpan referensi agar tidak dibuang

        // Elemen 1px tersembunyi agar browser menyimpan gambar di cache render
        const keep = document.createElement('div');
        keep.style.cssText =
            'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.01;' +
            'pointer-events:none;z-index:-1;background-image:' + value + ';';
        document.body.appendChild(keep);

        loadState.total++;
        const decoded = img.decode
            ? img.decode().catch(function () {})
            : new Promise(function (resolve) { img.onload = img.onerror = resolve; });
        return decoded.then(function () {
            if (img.naturalWidth) bgSizes[key] = { w: img.naturalWidth, h: img.naturalHeight };
            loadState.done++;
        });
    });
    return Promise.all(tasks);
}

///////////////////////////////////////////////
/////////////////// KARAKTER (SPRITE) /////////
///////////////////////////////////////////////
let runClock = 0;
let airTime = 0;
let landingTimer = 0;
let hurtTimer = 0;
let playerDead = false;
let lastFrameKey = '';
let idleTimer = null;
let idleClock = 0;
let deathTimer = null;

function setStyle(prop, value) {
    dino.style.setProperty(prop, value, 'important');
}

// Tampilkan frame ke-col dari animasi anim (ganti gambar hanya jika animasinya berubah)
function showFrame(anim, col) {
    const key = anim.src + ':' + col;
    if (key === lastFrameKey) return;          // hindari menulis style yang sama

    const w = PLAYER_CELL_W * DINO_SCALE;
    const h = PLAYER_CELL_H * DINO_SCALE;

    if (lastFrameKey.indexOf(anim.src + ':') !== 0) {
        setStyle('background-image', 'url("' + anim.src + '")');
        setStyle('background-size', (w * anim.frames) + 'px ' + h + 'px');
    }
    lastFrameKey = key;
    setStyle('background-position', (-col * w) + 'px 0px');
}

// Ganti tampilan dino lama dengan karakter baru
function setupPlayer() {
    setStyle('width', (PLAYER_CELL_W * DINO_SCALE) + 'px');
    setStyle('height', (PLAYER_CELL_H * DINO_SCALE) + 'px');
    setStyle('background-repeat', 'no-repeat');
    setStyle('background-color', 'transparent');
    setStyle('animation', 'none');
    setStyle('border', 'none');

    // Animasi idle selama menunggu game dimulai
    showFrame(PLAYER_ANIM.idle, 0);
    idleTimer = setInterval(function () {
        idleClock++;
        showFrame(PLAYER_ANIM.idle, idleClock % PLAYER_ANIM.idle.frames);
    }, 160);
}

let playerReady = true;            // false jika gambar karakter gagal dimuat

const PLAYER_STYLE_PROPS = ['width', 'height', 'background-image', 'background-repeat',
                            'background-size', 'background-position', 'background-color',
                            'animation', 'border'];

// Jika gambar karakter tidak ketemu: kembalikan tampilan dino lama + tampilkan pesan
function revertPlayer(failed) {
    playerReady = false;
    if (idleTimer) { clearInterval(idleTimer); idleTimer = null; }
    PLAYER_STYLE_PROPS.forEach(function (p) { dino.style.removeProperty(p); });

    console.error('Gambar karakter tidak ditemukan:\n' + failed.join('\n'));
    const box = document.createElement('div');
    box.style.cssText =
        'position:fixed;left:10px;top:10px;z-index:99999;background:#b00020;color:#fff;' +
        'padding:8px 12px;border-radius:6px;font:13px/1.4 sans-serif;max-width:90vw;' +
        'word-break:break-all;pointer-events:none;';
    box.textContent = 'Gambar karakter tidak ditemukan:\n' + failed.join('\n');
    box.style.whiteSpace = 'pre-wrap';
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 12000);
}

function preloadPlayer() {
    const failed = [];
    const tasks = Object.keys(PLAYER_ANIM).map(function (name) {
        loadState.total++;
        return new Promise(function (resolve0) {
            const resolve = function () { loadState.done++; resolve0(); };
            const img = new Image();
            img.onload = function () {
                preloadedImages.push(img);
                (img.decode ? img.decode().catch(function () {}) : Promise.resolve()).then(resolve);
            };
            img.onerror = function () { failed.push(img.src); resolve(); };
            img.src = PLAYER_ANIM[name].src;
        });
    });
    return Promise.all(tasks).then(function () {
        if (failed.length) revertPlayer(failed);
    });
}

function updatePlayerAnim(dt) {
    if (!playerReady || playerDead) return;

    // STUN: pose pusing selama stun
    if (stunTimer > 0) {
        showFrame(PLAYER_ANIM.down, 0);
        return;
    }

    // Pose terluka sesaat setelah terkena rintangan
    if (hurtTimer > 0) {
        hurtTimer -= dt;
        showFrame(PLAYER_ANIM.down, 0);
        return;
    }

    // BATTLE MODE: animasi sendiri (idle / jalan di tempat / nunduk / terbang)
    if (typeof Battle !== 'undefined' && Battle.drivesPlayer()) { Battle.animate(dt); return; }

    // Lompat: frame mengikuti fisika (naik -> puncak -> turun)
    if (isJumping) {
        airTime += dt;
        let col;
        if (airTime < 0.06) col = 0;
        else if (dinoVY > 220) col = 1;
        else if (dinoVY > -220) col = 2;
        else col = 3;
        showFrame(PLAYER_ANIM.jump, col);
        return;
    }

    if (landingTimer > 0) {
        landingTimer -= dt;
        showFrame(PLAYER_ANIM.jump, 4);
        return;
    }

    // Lari: makin cepat game, makin cepat langkahnya
    const fps = 12 + ((speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * 6;
    runClock += dt * fps;
    showFrame(PLAYER_ANIM.run, Math.floor(runClock) % PLAYER_ANIM.run.frames);
}

// Animasi jatuh saat game over (berhenti di frame terbaring)
function playDeathAnim() {
    if (!playerReady) return;
    playerDead = true;
    let i = 0;
    showFrame(PLAYER_ANIM.down, 0);
    deathTimer = setInterval(function () {
        i++;
        if (i > DEATH_LAST_FRAME) {
            clearInterval(deathTimer);
            return;
        }
        showFrame(PLAYER_ANIM.down, i);
    }, 140);
}

///////////////////////////////////////////////
/////////////////// EFFECT ////////////////////
///////////////////////////////////////////////
function show_explode(o) {
    if (o && o.kind === 'fireball') { spawnFx('fx_fireball', o.rect(), 0.7, 1.5); return; }   // bola api bos
    const rect = o.el.getBoundingClientRect();
    if (o && o.kind === 'bird') { hitBird(o); return; }   // burung menabrak player: animasi 'hit'
    // tong ganda / tumpukan => ledakan lebih besar mengikuti lebar rintangan
    const sc = 1 + Math.max(0, o.gw / SPR.roll.w - 1) * 0.6;
    spawnFx('fx_barrel', rect, 0.8, sc, true);
}

///////////////////////////////////////////////
/////////////// HUD: NYAWA & KOIN /////////////
///////////////////////////////////////////////
// Hati pixel 9x9: o = garis tepi, r = isi, h = kilau (warna diatur di style.css: .heart .o/.r/.h)
const HEART_GRID = [
    '..oo.oo..',
    '.oRRoRRo.',
    'oRhRRRRRo',
    'oRhRRRRRo',
    'oRRRRRRRo',
    '.oRRRRRo.',
    '..oRRRo..',
    '...oRo...',
    '....o....'
];
function makeHeartSVG() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 9 9');
    svg.setAttribute('shape-rendering', 'crispEdges');
    HEART_GRID.forEach(function (row, y) {
        for (let x = 0; x < row.length; x++) {
            const c = row[x];
            if (c === '.') continue;
            const r = document.createElementNS(NS, 'rect');
            r.setAttribute('x', x); r.setAttribute('y', y);
            r.setAttribute('width', 1); r.setAttribute('height', 1);
            r.setAttribute('class', c === 'o' ? 'o' : (c === 'h' ? 'h' : 'r'));
            svg.appendChild(r);
        }
    });
    return svg;
}

let hearts = MAX_HEARTS;
let invulnTimer = 0;
let heartEls = [];
let hudCoinCount = null;

function createHUD() {
    // Wadah hati ada di index.html (#hearts). Jika tidak ada (HTML lama), buat wadah sendiri.
    let heartBox = document.getElementById('hearts');
    if (!heartBox) {
        heartBox = document.createElement('div');
        heartBox.style.cssText =
            'position:fixed;top:14px;right:16px;display:flex;gap:4px;z-index:20;pointer-events:none;';
        document.body.appendChild(heartBox);
    }

    for (let i = 0; i < MAX_HEARTS; i++) {
        const svg = makeHeartSVG();
        svg.setAttribute('width', '28');            // dioverride oleh .heart di style.css
        svg.setAttribute('height', '28');
        heartBox.appendChild(svg);
        heartEls.push(svg);
    }

    hudCoinCount = null;                             // #coin diperbarui langsung di collectCoin()
    renderHUD();
}

function renderHUD() {
    heartEls.forEach(function (svg, i) {
        const full = i < hearts;
        svg.setAttribute('class', 'heart ' + (full ? 'full' : 'empty'));
    });
    if (hudCoinCount) hudCoinCount.textContent = coins;
}

// Kilatan merah di tepi layar saat terkena rintangan
function flashDamage() {
    const el = document.getElementById('damage-flash');
    if (!el) return;
    el.classList.remove('on');
    void el.offsetWidth;                             // restart animasi
    el.classList.add('on');
}

function popHeart(i) {
    const svg = heartEls[i];
    if (!svg) return;
    svg.style.transform = 'scale(1.4)';
    setTimeout(function () { svg.style.transform = 'scale(1)'; }, 180);
}

function loseHearts(n) {
    const before = hearts;
    hearts = Math.max(0, hearts - n);
    renderHUD();
    for (let i = hearts; i < before; i++) popHeart(i);
}

function gainHeart() {
    if (hearts >= MAX_HEARTS) return;
    hearts++;
    renderHUD();
    popHeart(hearts - 1);
}

// Hadiah koin (mengalahkan Nameless Beast = 100, Naga = 1000). Koin ikut tersimpan seperti koin hasil lari.
function awardCoins(n, titleKey) {
    coins += n;
    coinEl.innerHTML = coins;
    renderHUD();
    if (typeof Sfx !== 'undefined') Sfx.play('reward');

    const old = document.getElementById('reward-pop');
    if (old) old.remove();
    const pop = document.createElement('div');
    pop.id = 'reward-pop';
    pop.innerHTML = '<div class="rw-title">' + I18n.t(titleKey) + '</div><div class="rw-coins"><i class="px-coin"></i> ' + I18n.t('reward.coins', { n: n }) + '</div>';
    board.appendChild(pop);
    setTimeout(function () { pop.remove(); }, 3600);

    // hujan kilau koin di sekitar karakter
    const dr = dino.getBoundingClientRect();
    const bursts = Math.min(14, 6 + Math.floor(n / 100));
    for (let i = 0; i < bursts; i++) {
        setTimeout(function () {
            if (!isMoving) return;
            const cx = dr.left + dr.width / 2 + (Math.random() - 0.5) * 320, cy = dr.top + (Math.random() - 0.7) * 220;
            spawnFx('fx_coin', { left: cx - 20, right: cx + 20, top: cy - 20, bottom: cy + 20, width: 40, height: 40 }, 0.45, 1.3);
        }, i * 80);
    }
}

function collectCoin() {
    coins++;
    coinEl.innerHTML = coins;
    // Koin hanya dipakai untuk belanja di Shop (tidak lagi memulihkan hati).
    renderHUD();
}

// Dipanggil saat dino menabrak rintangan
function hitObstacle(o, index) {
    loseHearts(o.damage);
    flashDamage();

    if (hearts <= 0) {
        gameOver(o);                     // nyawa habis
        return;
    }

    // Masih hidup: efek ledakan, rintangan hilang, dino kebal sementara
    show_explode(o);
    const sfx = hitAudio(o);
    sfx.currentTime = 0;
    sfx.play();
    if (o.kind !== 'bird') o.el.remove();   // burung dihapus sendiri setelah animasi 'hit' selesai
    obstacles.splice(index, 1);
    invulnTimer = INVULN_TIME;
    hurtTimer = 0.35;                    // pose terluka sesaat
}

function updateInvulnerability(dt) {
    if (invulnTimer <= 0) return;
    invulnTimer -= dt;
    // Dino berkedip selama kebal
    dino.style.opacity = (invulnTimer > 0 && Math.floor(invulnTimer * 10) % 2) ? '0.3' : '1';
}

///////////////////////////////////////////////
/////////////////// COIN //////////////////////
///////////////////////////////////////////////
function createCoin(x, bottom) {
    const el = document.createElement("div");
    el.className = "coin_sprite";
    el.style.cssText = `width:${SPR.coin.w}px;height:${SPR.coin.h}px;background:url("${SPR.coin.src}") 0 0/${SPR.coin.w * SPR.coin.n}px ${SPR.coin.h}px no-repeat;` +
        `animation:spr-coin 0.75s steps(${SPR.coin.n}) infinite;` +
        `animation-delay:${(-((x * 0.0017) % 0.75)).toFixed(2)}s;` +        // putaran tiap koin sedikit berbeda => deretan koin terlihat bergelombang
        'filter:drop-shadow(0 0 5px rgba(255,196,64,0.55));';              // kilau emas
    el.style.marginLeft = "0px";
    el.style.bottom = bottom + "px";
    el.style.transform = `translate3d(${x}px,0,0) scale(${COIN_SCALE})`;
    area.appendChild(el);
    coinList.push({ el, x, bottom });
}

// ----- Penempatan koin yang sadar rintangan -----
// Ukuran asli koin di CSS: 15x20 px + margin-bottom 80px, lalu diperbesar COIN_SCALE dari titik tengah.
const COIN_BASE_W = SPR.coin.w, COIN_BASE_H = SPR.coin.h, COIN_MARGIN_BOTTOM = 80;

function coinRect(x, bottom) {
    const w = COIN_BASE_W * COIN_SCALE, h = COIN_BASE_H * COIN_SCALE;
    const cx = x + COIN_BASE_W / 2, cy = bottom + COIN_MARGIN_BOTTOM + COIN_BASE_H / 2;
    return { l: cx - w / 2, r: cx + w / 2, b: cy - h / 2, t: cy + h / 2 };
}

// true jika koin di posisi ini tidak menyentuh rintangan mana pun (diberi jarak aman)
function coinFree(x, bottom, margin) {
    margin = (margin == null) ? 8 : margin;
    const c = coinRect(x, bottom);
    for (const o of obstacles) {
        if (c.r + margin > o.x && c.l - margin < o.x + o.gw &&
            c.t + margin > o.gb && c.b - margin < o.gb + o.gh) return false;
    }
    return true;
}

// Buat koin hanya jika tidak menabrak rintangan. Mengembalikan tepi kanan koin (0 jika tidak dibuat).
function placeCoin(x, bottom) {
    if (!coinFree(x, bottom)) return 0;
    createCoin(x, bottom);
    return coinRect(x, bottom).r;
}

// true jika ketinggian burung ini tidak memotong deretan koin yang sedang ada
// (burung lebih cepat dari koin, jadi akan menyalip dan menembus koin di ketinggian yang sama)
function birdBandClear(bottom) {
    const lo = bottom - 10, hi = bottom + BIRD_H * 1.25 + 10;
    for (const c of coinList) {
        if (c.x < -40) continue;                 // sudah lewat di kiri layar
        const r = coinRect(0, c.bottom);
        if (r.t > lo && r.b < hi) return false;
    }
    return true;
}

// Pola koin mode lari. Mengembalikan { shift, right }:
//   shift = berapa px box digeser ke kanan, right = tepi kanan koin paling kanan
function spawnCoinPattern(box, boxX) {
    const pattern = pick([['none', 45], ['arc', 30], ['row', 25]]);
    let shift = 0, right = 0;
    const put = function (x, b) { right = Math.max(right, placeCoin(x, b)); };

    if (pattern === 'arc') {
        // Lengkung koin MELEWATI ATAS box. Box digeser ke kanan supaya
        // koin di sisi kiri box tidak muncul tiba-tiba di tengah layar.
        shift = 190;
        box.x += shift;
        applyTransform(box);
        const cx = box.x + box.gw / 2;
        const boxTop = box.gb + box.gh;
        const peak = boxTop - 41;                  // titik tertinggi lengkung tepat di atas box
        for (let i = 0; i <= 10; i++) {
            const t = (i - 5) / 5;
            put(cx + (i - 5) * 44, 10 + peak * (1 - t * t));
        }
    } else if (pattern === 'row') {
        const h = pick([[10, 4], [70, 3], [120, 3]]);
        const count = randInt(3, 5);
        const startX = boxX + box.gw + 120;        // di belakang box, bukan di dalamnya
        for (let i = 0; i < count; i++) put(startX + i * 46, h);
    }
    return { shift: shift, right: right };
}

///////////////////////////////////////////////
/////////////////// OBSTACLE //////////////////
///////////////////////////////////////////////
function applyTransform(o) {
    o.el.style.transform =
        `translate3d(${o.x.toFixed(2)}px,0,0) scale(${o.sx},${o.sy})`;
}

// Rintangan darat: BARREL. 3 variasi: menggelinding (tunggal), dua berjejer, tumpukan segitiga.
const BARREL_TYPES = [
    ['roll', 40, 8, 0.5],      // [kunci sprite, bobot peluang, hitPad, durasi animasi (detik)]
    ['dbl', 35, 9, 0.9],
    ['tri', 25, 10, 0.9]
];
// Tumpukan 3 tong berbentuk segitiga: hitbox dibuat 2 bagian mengikuti siluet, jadi sudut kosong
// di kiri/kanan tong paling atas TIDAK membuat pemain mati. [kiri, kanan, atas, bawah] = fraksi ukuran sprite
const TRI_PARTS = [[0.27, 0.73, 0.00, 0.50], [0.08, 0.94, 0.45, 1.00]];

// Daftar kotak tabrakan sebuah rintangan (1 kotak, atau beberapa kotak jika punya 'parts')
function hitRects(o) {
    if (!o.parts) return [getRect(o.el, o.hitPad)];
    const r = o.el.getBoundingClientRect(), p = o.hitPad;
    return o.parts.map(function (q) {
        return { left: r.left + q[0] * r.width + p, right: r.left + q[1] * r.width - p,
                 top: r.top + q[2] * r.height + p, bottom: r.top + q[3] * r.height - p };
    });
}
function createBox(x, variant) {
    const t = BARREL_TYPES.find(function (b) { return b[0] === variant; }) ||
              pick(BARREL_TYPES.map(function (b) { return [b, b[1]]; }));
    const f = SPR[t[0]];
    const el = document.createElement("div");
    el.className = "box";
    el.style.cssText = `margin-left:0px;bottom:7px;transform-origin:bottom left;width:${f.w}px;height:${f.h}px;` +
        `background:url("${f.src}") 0 0/${f.w * f.n}px ${f.h}px no-repeat;`;   // diam: tampilkan frame pertama saja

    const o = {
        el, x,
        kind: 'barrel',
        sx: 1,
        sy: 1,
        speedFactor: 1,
        hitPad: t[2],
        parts: (t[0] === 'tri') ? TRI_PARTS : null,
        damage: DAMAGE_BOX
    };
    o.w = f.w;
    o.gw = f.w;                              // lebar visual (px)
    o.gb = 62;                               // tepi bawah dari dasar area (bottom 7px + margin CSS 55px)
    o.gh = f.h;                              // tinggi visual (px)
    applyTransform(o);
    area.appendChild(el);
    obstacles.push(o);
    return o;
}

///////////////////////////////////////////////
//////////// ANIMASI BURUNG (state) ///////////
///////////////////////////////////////////////
// State: 'flying' (default, loop) -> 'hit' (menabrak player) | 'death' (dihancurkan Zoltrak / shockwave).
// 'death' berprioritas tertinggi dan hanya dimainkan sekali. Burung yang sudah hit/death sudah dikeluarkan
// dari daftar `obstacles` (tidak ada hitbox lagi); elemennya hanya dimainkan sampai animasi selesai lalu dihapus.
const dyingBirds = [];             // { o, t, dur }

function setBirdAnim(o, state) {
    const a = BIRD_ANIM[state], w = a.w * BIRD_SC, h = a.h * BIRD_SC, st = o.spr.style;
    o.state = state;
    st.width = w + 'px'; st.height = h + 'px';
    st.marginLeft = (-w / 2) + 'px'; st.marginTop = (-h / 2) + 'px';      // titik tengah sprite = tengah kotak tabrakan
    st.backgroundImage = 'url("' + a.src + '")';
    st.backgroundSize = (w * a.n) + 'px ' + h + 'px';
    st.backgroundPosition = '0 0';
    if (a.loop) {
        st.animation = 'bird-' + state + ' ' + a.dur + 's steps(' + a.n + ') infinite';
        st.animationDelay = (-Math.random() * a.dur).toFixed(2) + 's';     // kepakan antarburung tidak seragam
    } else {
        st.animationDelay = '0s';
        st.animation = 'bird-' + state + ' ' + a.dur + 's steps(' + a.n + ') forwards' +
            (state === 'hit' ? ', bird-fadeout ' + a.dur + 's linear forwards' : '');
    }
}

function finishBird(o) {
    const i = dyingBirds.findIndex(function (d) { return d.o === o; });
    if (i >= 0) dyingBirds.splice(i, 1);
    o.el.remove();
}

function playBirdEnd(o, state) {
    if (o.state === 'death' || o.state === state) return false;   // death tidak boleh terganggu / diulang
    setBirdAnim(o, state);
    o.speedFactor = 1;                                            // tidak lagi terbang maju: ikut laju dunia
    o.spr.addEventListener('animationend', function (e) {
        if (e.animationName === 'bird-' + state) finishBird(o);
    });
    dyingBirds.push({ o: o, t: 0, dur: BIRD_ANIM[state].dur });
    return true;
}
function hitBird(o) { playBirdEnd(o, 'hit'); }      // menabrak player
function killBird(o) { return playBirdEnd(o, 'death'); }   // dihancurkan Zoltrak / shockwave

function updateDyingBirds(dt) {
    for (let i = dyingBirds.length - 1; i >= 0; i--) {
        const d = dyingBirds[i];
        d.t += dt;
        d.o.x -= speed * d.o.speedFactor * dt;
        applyTransform(d.o);
        if (d.t > d.dur + 0.5 || d.o.x < -400) finishBird(d.o);   // pengaman jika animationend tidak terpicu
    }
}

// Rintangan terbang: tinggi terbang & ukuran acak
function createBird(x, bottomOverride) {
    let levelName = pick(BIRD_LEVELS);
    if (bottomOverride == null && !birdBandClear(birdBottom(levelName))) {
        const other = levelName === 'atas' ? 'tinggi' : 'atas';   // ketinggian lain jika ini sedang berisi koin
        if (birdBandClear(birdBottom(other))) levelName = other;
    }
    const bottomPx = (bottomOverride != null) ? bottomOverride : birdBottom(levelName);
    const el = document.createElement("div");
    el.className = "bird";
    el.style.position = "absolute";
    el.style.marginLeft = "0px";
    el.style.bottom = bottomPx + "px";
    el.style.width = BIRD_W + "px";
    el.style.height = BIRD_H + "px";
    el.style.transformOrigin = "bottom left";
    const spr = document.createElement("div");           // visual burung (child); el = kotak tabrakan 98x97
    spr.className = "bird-spr";
    el.appendChild(spr);

    const s = rand(0.9, 1.2);
    const o = {
        el, x,
        sx: s,
        sy: s,
        speedFactor: rand(BIRD_SPEED_MIN, BIRD_SPEED_MAX),   // burung lebih cepat dari latar
        kind: 'bird',
        state: 'flying',
        spr: spr,
        hitPad: 27,                     // sprite punya ruang kosong, hitbox dikecilkan
        damage: DAMAGE_BIRD
    };
    o.w = BIRD_W * s;
    o.gw = BIRD_W * s;
    o.gb = bottomPx;
    o.gh = BIRD_H * s;
    setBirdAnim(o, 'flying');
    applyTransform(o);
    area.appendChild(el);
    obstacles.push(o);
    return o;
}

// ----- Mode terbang: tumpukan box di tanah + burung di ketinggian acak -----
function spawnFlyCoins(x0) {
    const H = area.clientHeight || window.innerHeight;
    const type = pick([['row', 35], ['wave', 40], ['ring', 25]]);
    // tinggi pola di atas 'base', agar koin teratas tidak melewati batas terbang karakter
    const topExtra = type === 'row' ? 115 : (type === 'wave' ? 195 : 267);
    const base = rand(0, Math.max(10, H - 130 - topExtra));
    let right = 0;
    const put = function (x, b) { right = Math.max(right, placeCoin(x, b)); };

    if (type === 'row') {
        const n = randInt(4, 6);
        for (let i = 0; i < n; i++) put(x0 + i * 46, base);
    } else if (type === 'wave') {
        for (let i = 0; i < 6; i++) put(x0 + i * 46, base + 40 + Math.sin(i * 0.9) * 40);
    } else {
        for (let i = 0; i < 10; i++) {
            const a = i / 10 * Math.PI * 2;
            put(x0 + 80 + Math.cos(a) * 72, base + 80 + Math.sin(a) * 72);
        }
    }
    return right;
}

function pickFlyBirdBottom() {
    const H = area.clientHeight || window.innerHeight;
    // Di bawah blockTop burung pasti menabrak karakter yang diam di tanah, jadi harus terbang.
    // Sisanya lebih tinggi (bisa lewat dari bawah atau dari atas).
    const blockTop = GROUND + PLAYER_CELL_H * DINO_SCALE - DINO_PAD - 14 - 10;
    const high = Math.max(blockTop + 60, H - FLY_TOP_MARGIN - BIRD_H * 1.2);
    const roll = function () {
        return Math.random() < FLY_BIRD_LOW_CHANCE
            ? rand(GROUND + 10, blockTop)
            : rand(blockTop + 30, high);
    };
    let b = roll();
    for (let i = 0; i < 8 && !birdBandClear(b); i++) b = roll();   // hindari ketinggian yang sedang berisi koin
    return b;
}

function spawnFlyObstacle(x) {
    let o;
    let isBird = false;
    let flockOffset = 0;
    let coinRight = 0;

    if (score > FLY_BIRD_START_SCORE && Math.random() < FLY_BIRD_CHANCE) {
        isBird = true;
        o = createBird(x, pickFlyBirdBottom());
        if (Math.random() < FLY_BIRD_FLOCK_CHANCE) {      // kadang 2 burung berurutan, ketinggian berbeda
            flockOffset = speed * 0.7 + 120;
            createBird(x + flockOffset, pickFlyBirdBottom());
        }
    } else {
        o = createBox(x);                                  // barrel acak (menggelinding / dua / tumpuk tiga)
        coinRight = spawnFlyCoins(x + 220);
    }

    // Burung dibuat lebih rapat dan acak supaya sering muncul
    const minGap = isBird ? speed * 0.55 + 120 : speed * 0.85 + 160;
    const extra = isBird
        ? pick([[rand(0, 60), 40], [rand(60, 220), 40], [rand(220, 420), 20]])
        : pick([[rand(0, 80), 30], [rand(80, 260), 50], [rand(260, 480), 20]]);
    distanceToNext = Math.max(o.w + flockOffset + minGap + extra * GAP_MUL, coinRight ? coinRight - x + 100 : 0);
    if (typeof Potions !== 'undefined') Potions.onSpawn(o);   // peluang drop potion
}

function spawnObstacle() {
    // NAMELESS BEAST: 10% peluang tiap rintangan baru (lihat beast.js)
    if (typeof Beast !== 'undefined' && Beast.trySpawn()) {
        distanceToNext = speed * 0.9 + 320;    // beast menggantikan rintangan ini; beri jeda sebelum rintangan berikutnya
        return;
    }
    const x = spawnX();
    if (flyMode) { spawnFlyObstacle(x); return; }
    let o;
    let coinInfo = { shift: 0, right: 0 };

    if (birdReady && score > BIRD_START_SCORE && Math.random() < BIRD_CHANCE &&
        (birdBandClear(birdBottom('tinggi')) || birdBandClear(birdBottom('atas')))) {
        o = createBird(x);
    } else {
        o = createBox(x);
        coinInfo = spawnCoinPattern(o, x);
    }

    // Jarak ke rintangan berikutnya: acak, tapi selalu cukup untuk mendarat
    // dan lompat lagi (burung lebih cepat, jadi diberi faktor pengaman)
    const minGap = speed * AIR_TIME * JUMP_GAP_FACTOR + 120;
    const extra = pick([
        [rand(0, 90), 25],
        [rand(90, 300), 50],
        [rand(300, 600), 25]
    ]);
    // jarak ke rintangan berikutnya juga harus melewati semua koin (dan pergeseran box jika ada)
    distanceToNext = Math.max(o.w + coinInfo.shift + minGap + extra * GAP_MUL,
                              coinInfo.right ? coinInfo.right - x + 100 : 0);
    if (typeof Potions !== 'undefined') Potions.onSpawn(o);   // peluang drop potion
}

///////////////////////////////////////////////
/////////////////// JUMP //////////////////////
///////////////////////////////////////////////
function startJump(velocity) {
    isJumping = true;
    jumpHeld = true;
    jumpCount++;
    currentJumpVelocity = velocity;
    airTime = 0;
    dinoVY = velocity;
    audio_jump.currentTime = 0;
    audio_jump.play();
    dino.setAttribute('class', 'freeze');
}

// ---- STUN (Roar Shockwave Nameless Beast, lihat beast.js) ----
// Selama stun: tidak bisa lompat / terbang / pakai skill. Fisika tetap jalan (jatuh ke tanah).
let stunTimer = 0;                 // sisa detik stun
let physHeld = false;              // tombol lompat masih ditekan secara fisik (untuk mode terbang)
let stunHaloEl = null;

function isStunned() { return stunTimer > 0; }

function setStunFx(on) {
    if (on && !stunHaloEl) {
        stunHaloEl = document.createElement('div');
        stunHaloEl.id = 'stun-halo';
        dino.appendChild(stunHaloEl);
    } else if (!on && stunHaloEl) {
        stunHaloEl.remove();
        stunHaloEl = null;
    }
}

// Mengembalikan true jika stun benar-benar terjadi (false = kebal karena Purple Potion)
function applyStun(sec) {
    if (playerDead || !isMoving) return false;
    if (typeof Potions !== 'undefined' && Potions.isImmune()) return false;
    stunTimer = Math.max(stunTimer, sec);
    jumpHeld = false;
    fastFall = false;
    jumpBufferTimer = 0;
    setStunFx(true);
    return true;
}

function updateStun(dt) {
    if (stunTimer <= 0) return;
    stunTimer -= dt;
    if (stunTimer <= 0) {
        stunTimer = 0;
        setStunFx(false);
        if (flyMode && physHeld) jumpHeld = true;   // masih menahan tombol: lanjut terbang
    }
}

function jump() {
    if (!isMoving || !gameStarted || paused) return;   // abaikan input sebelum game dimulai / saat pause
    if (typeof Battle !== 'undefined' && Battle.drivesPlayer()) { Battle.pointer(true); return; }   // BATTLE MODE: klik / sentuh = naik
    physHeld = true;
    if (stunTimer > 0) return;                         // STUN: input lompat diabaikan
    if (flyMode) { jumpHeld = true; return; } // mode terbang: tahan = naik
    jumpHeld = true;

    if (!isJumping) {
        jumpCount = 0;
        startJump(JUMP_VELOCITY);
    } else if (jumpCount < MAX_JUMPS) {
        startJump(DOUBLE_JUMP_VELOCITY);
    } else {
        jumpBufferTimer = JUMP_BUFFER;
    }
}

function releaseJump() {
    if (typeof Battle !== 'undefined' && Battle.drivesPlayer()) Battle.pointer(false);
    physHeld = false;
    jumpHeld = false;
}

// Klik/sentuh sudah ditangani di bawah, jadi onclick="jump()" bawaan HTML dilepas
// agar 1 klik tidak memicu lompatan dua kali
document.body.removeAttribute('onclick');

window.addEventListener('keydown', function (e) {
    if (e.code === 'Escape') {                 // Esc = pause / lanjutkan
        e.preventDefault();
        if (!e.repeat) togglePause();
        return;
    }
    if (paused) return;                        // saat pause, tombol dipakai menu (panah, Enter, Space)
    if (typeof Battle !== 'undefined' && Battle.key(e, true)) return;   // BATTLE MODE: WASD / panah / spasi
    if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (!e.repeat) jump();
    } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        if (stunTimer <= 0) fastFall = true;
    }
});
window.addEventListener('keyup', function (e) {
    if (typeof Battle !== 'undefined' && Battle.key(e, false)) return;
    if (e.code === 'Space' || e.code === 'ArrowUp') releaseJump();
    else if (e.code === 'ArrowDown') fastFall = false;
});
window.addEventListener('touchstart', function () { jump(); }, { passive: true });
window.addEventListener('touchend', releaseJump);
window.addEventListener('mousedown', function () { jump(); });
window.addEventListener('mouseup', releaseJump);

// Fisika mode terbang: tahan = dorong naik, lepas = jatuh pelan
function updateFly(dt) {
    const H = area.clientHeight || window.innerHeight;
    const maxY = Math.max(120, H - GROUND - PLAYER_CELL_H * DINO_SCALE - FLY_TOP_MARGIN);

    if (jumpHeld) dinoVY += FLY_THRUST * dt;
    dinoVY -= FLY_GRAVITY * dt;
    dinoVY = Math.max(-FLY_MAX_FALL, Math.min(FLY_MAX_RISE, dinoVY));
    dinoY += dinoVY * dt;

    if (dinoY <= 0) { dinoY = 0; if (dinoVY < 0) dinoVY = 0; }
    if (dinoY >= maxY) { dinoY = maxY; if (dinoVY > 0) dinoVY = 0; }

    isJumping = dinoY > 0;                 // di udara = pakai frame lompat/terbang, di tanah = lari
    const cls = isJumping ? 'freeze' : '';
    if (dino.className !== cls) dino.className = cls;
    dino.style.marginBottom = (GROUND + dinoY).toFixed(2) + "px";
}

function updateDino(dt) {
    if (flyMode) { updateFly(dt); return; }
    if (jumpBufferTimer > 0) jumpBufferTimer -= dt;
    if (!isJumping) return;

    if (!jumpHeld && dinoVY > currentJumpVelocity * SHORT_HOP_CUT) {
        dinoVY = currentJumpVelocity * SHORT_HOP_CUT;
    }

    let g = dinoVY > 0 ? GRAVITY_UP : GRAVITY_DOWN;
    if (fastFall && dinoVY <= 0) g = FAST_FALL_GRAVITY;

    const newVY = dinoVY - g * dt;
    dinoY += ((dinoVY + newVY) / 2) * dt;
    dinoVY = newVY;

    if (dinoY <= 0) {
        dinoY = 0;
        dinoVY = 0;
        isJumping = false;
        landingTimer = 0.08;           // pose mendarat sesaat
        jumpCount = 0;
        dino.setAttribute('class', '');

        if (jumpBufferTimer > 0) {
            jumpBufferTimer = 0;
            startJump(JUMP_VELOCITY);
        }
    }
    dino.style.marginBottom = (GROUND + dinoY).toFixed(2) + "px";
}

///////////////////////////////////////////////
/////////////////// GAME LOOP /////////////////
///////////////////////////////////////////////
// ===================================================================
// BACKGROUND: 6 BIOME, PARALLAX 2 LAPISAN, LOOP SEAMLESS, CROSSFADE
// ===================================================================
// - Biome berganti tiap BIOME_SCORE_STEP skor, urutan tetap (tidak diacak). Biome terakhir menetap.
// - Tiap biome = 1 gambar (sudah disambung seamless di sisi kiri-kanan, TANPA mirror/flip) yang
//   dipasang sebagai 2 lapisan parallax:
//     BELAKANG : seluruh gambar (langit, awan, gunung, pepohonan, bangunan) -> bergerak lambat
//     DEPAN    : hanya pita tanah (rumput tepi + tanah) -> bergerak mengikuti laju rintangan
// - Pergantian biome = crossfade (tanpa fade to black). Lapisan lama tetap penuh sampai yang baru siap.
// - Semua gambar sudah di-preload & di-decode saat loading. Gerakan memakai transform (GPU) + delta time.
// - Background murni visual: tidak membaca/mengubah state gameplay selain membaca `score` dan `speed`.
let groups = [];                   // grup biome yang sedang ada di DOM (maks. 2: lama + baru)
let curGroup = null;               // biome yang sedang tampil penuh
let nextGroup = null;              // biome berikutnya (disiapkan / sedang di-fade-in)
let fadeT = 0;                     // progres crossfade (detik), 0 = belum mulai
let groupSeq = 0;

function bgSize(i) { return { w: BIOMES[i].w, h: BIOMES[i].h }; }

function biomeForScore(s) {
    return Math.min(BG_COUNT - 1, Math.floor(Math.max(0, s) / BIOME_SCORE_STEP));
}

function makeStrip(parent, key) {
    const st = document.createElement('div');
    st.style.cssText =
        'position:absolute;left:0;bottom:0;background-repeat:repeat-x;background-position:0 0;' +
        'will-change:transform;backface-visibility:hidden;background-image:' + backgrounds[key] + ';';
    parent.appendChild(st);
    return st;
}

function createGroup(idx, phase) {
    const root = document.createElement('div');
    root.style.cssText =
        'position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;' +
        'opacity:0;will-change:opacity;z-index:' + (-1000 + (groupSeq++)) + ';';
    const back = document.createElement('div');
    back.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;';
    const front = document.createElement('div');
    front.style.cssText =
        'position:absolute;left:0;bottom:0;width:100%;overflow:hidden;' +
        '-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 6px);' +
        'mask-image:linear-gradient(to bottom,transparent 0,#000 6px);';
    root.appendChild(back);
    root.appendChild(front);
    const g = {
        idx: idx, root: root, front: front,
        backStrip: makeStrip(back, idx), frontStrip: makeStrip(front, idx),
        P: 1, phase: phase
    };
    board.insertBefore(root, board.firstChild);
    groups.push(g);
    layoutGroup(g);
    positionGroup(g);
    return g;
}

// Geometri sebuah biome: gambar diperbesar secukupnya & digeser ke bawah supaya jalan setapaknya
// berada BG_GROUND_PX dari dasar layar (tempat kaki karakter & rintangan berdiri). Rasio gambar tetap.
function bgGeom(i, bh) {
    const b = BIOMES[i];
    const shift0 = Math.max(0, (bh * (1 - b.g) - BG_GROUND_PX) / b.g);  // px gambar turun melewati dasar layar (pas menutupi layar)
    const Hs = Math.round((bh + shift0) * BG_ZOOM);                     // diperbesar: bagian atas (langit) terpotong
    const shift = Hs * (1 - b.g) - BG_GROUND_PX;                        // jalan setapak tetap BG_GROUND_PX dari dasar layar
    const P = Math.max(1, Math.round(b.w * Hs / b.h));                  // lebar satu putaran
    return { shift: Math.round(shift), Hs: Hs, P: P };
}

function layoutGroup(g) {
    const b = BIOMES[g.idx];
    const bh = board.clientHeight || window.innerHeight, bw = board.clientWidth || window.innerWidth;
    const m = bgGeom(g.idx, bh);
    g.P = m.P;
    [g.backStrip, g.frontStrip].forEach(function (st) {
        st.style.bottom = (-m.shift) + 'px';
        st.style.width = (bw + m.P + 2) + 'px';
        st.style.height = m.Hs + 'px';
        st.style.backgroundSize = m.P + 'px ' + m.Hs + 'px';
    });
    // pita depan: dari sedikit di atas jalan setapak sampai dasar layar
    g.front.style.height = Math.round(BG_GROUND_PX + bh * 0.004) + 'px';
}

// Latar statis sebelum game mulai: sama persis dengan lapisan biome pertama supaya tidak melompat
function layoutBoardBg() {
    const bh = board.clientHeight || window.innerHeight, m = bgGeom(0, bh);
    board.style.backgroundRepeat = 'repeat-x';
    board.style.backgroundSize = m.P + 'px ' + m.Hs + 'px';
    board.style.backgroundPosition = '0 ' + (bh + m.shift - m.Hs) + 'px';
}

function positionGroup(g) {
    const d = -bgX;                                  // jarak tempuh dunia (px)
    const ob = (((g.phase + d * BG_BACK_FACTOR) % g.P) + g.P) % g.P;
    const of = (((g.phase + d * BG_FRONT_FACTOR) % g.P) + g.P) % g.P;
    g.backStrip.style.transform = 'translate3d(' + (-ob).toFixed(2) + 'px,0,0)';
    g.frontStrip.style.transform = 'translate3d(' + (-of).toFixed(2) + 'px,0,0)';
}

function layoutAllStrips() {
    groups.forEach(function (g) { layoutGroup(g); positionGroup(g); });
}

function setupBgLayers() {
    const cs = getComputedStyle(board);
    if (cs.position === 'static') board.style.position = 'relative';
    board.style.isolation = 'isolate';               // agar z-index negatif tetap di atas background board
    const first = biomeForScore(score);
    curGroup = createGroup(first, first === 0 ? 0 : Math.random() * 1000);
    curGroup.root.style.opacity = '1';
    bgKey = first;
    window.addEventListener('resize', layoutAllStrips);
}

function removeGroup(g) {
    if (!g) return;
    g.root.remove();
    const i = groups.indexOf(g);
    if (i >= 0) groups.splice(i, 1);
}

// Siapkan biome berikutnya sedikit sebelum batas skor: opacity nyaris 0 (tak terlihat) tapi sudah digambar browser
function prepareNext(idx) {
    if (nextGroup || idx >= BG_COUNT) return;
    nextGroup = createGroup(idx, Math.random() * 1000);
    nextGroup.root.style.opacity = '0.004';
    fadeT = 0;
}

function updateBackground(dt) {
    bgX -= speed * dt;
    if (!curGroup) return;

    const want = biomeForScore(score);               // biome yang seharusnya tampil menurut skor

    if (!nextGroup && curGroup.idx < BG_COUNT - 1) {
        const limit = (curGroup.idx + 1) * BIOME_SCORE_STEP;
        if (score >= limit - BG_PREWARM_SCORE) prepareNext(curGroup.idx + 1);
    }

    // crossfade dimulai TEPAT saat skor mencapai batas biome (tidak pernah lebih awal)
    if (nextGroup && want >= nextGroup.idx) {
        fadeT += (typeof Battle !== 'undefined' && Battle.holdsWorld()) ? 0 : dt;   // BATTLE MODE: background diam, biome tidak berganti
        const p = Math.min(1, fadeT / BG_FADE_SECONDS);
        nextGroup.root.style.opacity = (p * p * (3 - 2 * p)).toFixed(4);   // smoothstep
        if (p >= 1) {                                // lapisan lama sudah tertutup penuh: aman dibuang
            removeGroup(curGroup);
            curGroup = nextGroup; nextGroup = null; fadeT = 0;
            curGroup.root.style.opacity = '1';
            bgKey = curGroup.idx;
        }
    }

    groups.forEach(positionGroup);
}

function updateObstacles(dt) {
    const dinoRect = getRect(dino, DINO_PAD);

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= speed * o.speedFactor * dt;
        applyTransform(o);

        if (o.x < -250) {
            o.el.remove();
            obstacles.splice(i, 1);
            continue;
        }

        // PARRY: perisai menangkis tong / burung sebelum sempat mengenai karakter (tanpa damage)
        if (typeof Parry !== 'undefined' && Parry.active && hitRects(o).some(function (h) { return Parry.hitsRect(h); })) {
            Parry.blockObstacle(o);
            continue;
        }

        if (invulnTimer <= 0 && hitRects(o).some(function (h) { return overlap(dinoRect, h); })) {
            hitObstacle(o, i);
            if (!isMoving) return;
        }
    }
}

function updateCoins(dt) {
    const dinoRect = getRect(dino, DINO_PAD / 2);

    for (let i = coinList.length - 1; i >= 0; i--) {
        const c = coinList[i];
        c.x -= speed * dt;
        c.el.style.transform = `translate3d(${c.x.toFixed(2)}px,0,0) scale(${COIN_SCALE})`;

        if (c.x < -250) {
            c.el.remove();
            coinList.splice(i, 1);
            continue;
        }

        if (overlap(dinoRect, getRect(c.el, 0))) {
            collectCoin();
            audio_coin.currentTime = 0;
            audio_coin.play();
            const ce = c.el;                 // koin cepat hilang, digantikan ledakan kilau
            spawnFx('fx_coin', ce.getBoundingClientRect(), 0.4, 1);
            ce.style.transition = 'opacity .08s ease-out';
            ce.style.opacity = '0';
            setTimeout(function () { ce.remove(); }, 100);
            coinList.splice(i, 1);
        }
    }
}

function loop(time) {
    if (!isMoving) return;

    const dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    // BATTLE MODE (battle.js): saat Boss / Miniboss ada, dunia endless runner berhenti total
    const hold = (typeof Battle !== 'undefined') && Battle.holdsWorld();
    const targetSpeed = hold ? 0 : Math.min(BASE_SPEED + score * SPEED_GAIN, MAX_SPEED);
    speed += (targetSpeed - speed) * Math.min(1, (hold ? Battle.BRAKE : SPEED_SMOOTHING) * dt);
    if (hold && speed < 1.5) speed = 0;

    if (!hold) {                       // skor & spawn rintangan hanya jalan di endless runner
        score += speed * dt * 0.75;
        scoreEl.innerHTML = Math.floor(score);

        distanceToNext -= speed * dt;
        if (distanceToNext <= 0) spawnObstacle();
    }

    updateBackground(dt);
    if (typeof Battle !== 'undefined') Battle.update(dt);                       // BATTLE MODE: kontrol manual karakter
    if (!(typeof Battle !== 'undefined' && Battle.drivesPlayer())) updateDino(dt);   // fisika lompat lama hanya di endless runner
    updatePlayerAnim(dt);
    updateInvulnerability(dt);
    updateCoins(dt);
    updateObstacles(dt);
    updateDyingBirds(dt);
    if (typeof Potions !== 'undefined') Potions.update(dt);   // POTION & ZOLTRAK
    if (typeof Parry !== 'undefined') Parry.update(dt);        // PARRY
    if (typeof Boss !== 'undefined') Boss.update(dt);      // BOSS: naga
    updateStun(dt);
    if (typeof Beast !== 'undefined') Beast.update(dt);    // NAMELESS BEAST: Roar Shockwave

    if (DEBUG_HITBOX) {
        debugDraw([getRect(dino, DINO_PAD)].concat(
            obstacles.reduce(function (acc, o) { return acc.concat(hitRects(o)); }, [])
        ));
    }

    if (isMoving) rafId = requestAnimationFrame(loop);
}

function startGame(mode) {
    applyDifficulty();                      // pakai pilihan terbaru dari Setting
    applyCharacter();
    flyMode = (mode === 'fly');             // dari lobby: 'run' atau 'fly'
    gameStarted = true;                    // LOBBY: input lompat mulai aktif
    if (idleTimer) { clearInterval(idleTimer); idleTimer = null; }
    dino.style.transition = 'none';
    dino.style.marginBottom = GROUND + 'px';
    measureDino();
    setupBgLayers();
    createHUD();
    if (typeof Boss !== 'undefined') Boss.init();          // BOSS: naga
    if (typeof Potions !== 'undefined') Potions.init();    // POTION & ZOLTRAK: HUD & shortcut (sesuai keybind)
    if (typeof Parry !== 'undefined') Parry.init();        // PARRY: slot di bar potion
    if (typeof Beast !== 'undefined') Beast.init();        // NAMELESS BEAST
    scoreEl.innerHTML = 0;
    coinEl.innerHTML = 0;
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
}

///////////////////////////////////////////////
/////////////////// PAUSE /////////////////////
///////////////////////////////////////////////
function pauseGame() {
    if (paused || !gameStarted || !isMoving) return;
    paused = true;
    jumpHeld = false;
    fastFall = false;
    if (typeof Battle !== 'undefined') Battle.clearInput();   // tidak ada tombol yang "tersangkut" saat pause
    if (typeof Parry !== 'undefined') Parry.clear();
    Lobby.pauseMusic();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    board.classList.add('paused');          // animasi sprite ikut berhenti (lihat style.css)
    Lobby.showPause({ onContinue: resumeGame, onQuit: quitGame });
}

function resumeGame() {
    if (!paused) return;
    paused = false;
    Lobby.hidePause();
    board.classList.remove('paused');
    Lobby.resumeMusic();
    if (!isMoving) return;
    lastTime = performance.now();           // supaya waktu pause tidak dihitung sebagai dt
    rafId = requestAnimationFrame(loop);
}

function togglePause() {
    if (paused) {
        if (!Lobby.isSettingsOpen()) resumeGame();
    } else {
        pauseGame();
    }
}

function quitGame() {
    Lobby.saveRun(score, coins);            // skor terbaik & koin run ini tetap tersimpan
    Lobby.quit();                           // kembali ke lobby
}

// Pindah tab / minimize: otomatis pause supaya tidak mati saat ditinggal
document.addEventListener('visibilitychange', function () {
    if (document.hidden) pauseGame();
});

///////////////////////////////////////////////
/////////////////// GAME OVER /////////////////
///////////////////////////////////////////////
function gameOver(o) {
    isMoving = false;
    if (typeof Battle !== 'undefined') Battle.onGameOver();
    if (typeof Parry !== 'undefined') Parry.clear();
    Lobby.stopMusic();                     // musik memudar saat game over
    stunTimer = 0; setStunFx(false);
    Lobby.onGameOver(score, coins);        // LOBBY: simpan skor terbaik & total koin
    if (rafId) cancelAnimationFrame(rafId);

    document.getElementById('game-over').style.display = 'block';
    document.getElementById('final_score').innerHTML = Math.floor(score);
    const finalCoin = document.getElementById('final_coin');
    if (finalCoin) finalCoin.innerHTML = coins;

    show_explode(o);
    const sfx = hitAudio(o);
    sfx.currentTime = 0;
    sfx.play();

    dino.style.opacity = '1';
    dino.setAttribute('class', 'freeze');
    playDeathAnim();
    if (o.kind !== 'bird') o.el.style.display = 'none';          // diganti animasi ledakan (burung: animasi 'hit' sendiri)
    obstacles.forEach(function (ob) { ob.el.style.animationPlayState = 'paused'; if (ob.spr && ob !== o) ob.spr.style.animationPlayState = 'paused'; });

    sfx.onended = function () {
        audio_lose.play();
    };
}

// Dipanggil dari lobby (Pengaturan > Suara)
function setMuted(m) {
    [audio_coin, audio_jump, audio_lose, audio_explosion, audio_wood, audio_bird, audio_boom].forEach(function (a) { a.muted = !!m; });
    if (typeof Potions !== 'undefined') Potions.setMuted(m);   // SFX potion & Zoltrak
    if (typeof Beast !== 'undefined') Beast.setMuted(m);       // SFX Nameless Beast
}

function retryGame() {
    Lobby.skipNext();                      // LOBBY: Retry langsung main, tanpa lewat lobby
    document.getElementById('game-over').style.display = 'none';
    location.reload();
}

// ---- Pengaturan dari lobby: tingkat kesulitan, karakter, volume SFX ----
function applyDifficulty() {
    const d = Lobby.getDifficulty();
    BASE_SPEED = 340 * d.speed;
    MAX_SPEED = 760 * d.maxSpeed;
    SPEED_GAIN = 0.035 * d.gain;
    BIRD_START_SCORE = 300 * d.birdStart;
    BIRD_CHANCE = Math.min(0.7, 0.35 * d.birdChance);
    FLY_BIRD_START_SCORE = 60 * d.birdStart;
    FLY_BIRD_CHANCE = Math.min(0.9, 0.7 * d.birdChance);
    DAMAGE_BOX = 1;                  // barrel selalu 1 hati, apa pun tingkat kesulitannya
    DAMAGE_BIRD = d.damageBird;
    INVULN_TIME = d.invuln;
    GAP_MUL = d.gap;
    JUMP_GAP_FACTOR = d.jumpGap;
    if (!isMoving || !gameStarted) speed = BASE_SPEED;
}
function applyCharacter() {
    PLAYER_FOLDER = Lobby.getCharFolder();
    ['idle', 'run', 'jump', 'down'].forEach(function (k) { PLAYER_ANIM[k].src = PLAYER_FOLDER + k + ".webp"; });
}
function applySfxVolume() {
    const v = Lobby.getSfxVol() / 100;
    [audio_coin, audio_jump, audio_lose, audio_explosion, audio_wood, audio_bird, audio_boom].forEach(function (a) { a.volume = v; });
    if (typeof Potions !== 'undefined') Potions.setVolume(v);
    if (typeof Beast !== 'undefined') Beast.setVolume(v);
}
// (kode start-up dipindah ke paling bawah file ini, setelah semua modul di bawah terdefinisi)

////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: potion.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
/////////// POTION & ZOLTRAK SYSTEM ///////////
///////////////////////////////////////////////
// Dimuat SETELAH script.js dan SEBELUM boss.js (lihat index.html). Memakai variabel global
// script.js: area, board, dino, speed, flyMode, hearts, MAX_HEARTS, invulnTimer, obstacles,
// coinList, coinRect, getRect, overlap, spawnFx, show_explode, gainHeart, dinoY, dll.
// Jumlah potion disimpan oleh inventory.js (localStorage).
//
//   RED    (R)  +2 HP, hanya dari drop.             Tidak terpakai jika HP sudah penuh.
//   BLUE   (T)  1 potion = 1 tembakan Zoltrak.      Dibeli di Shop (50 koin) atau drop di game. Cooldown 1,5 detik.
//   PURPLE (Y)  kebal semua damage 3 detik + aura.  Hanya dari drop.
//
// Zoltrak: charge -> laser melesat -> ledakan sihir. Laser MENEMBUS: menghancurkan SEMUA obstacle di jalurnya (berhenti di boss / beast).
// Untuk melukai boss, pemain WAJIB sedang melompat (di udara) saat menembak; laser lalu membidik naga.
//
// TEST CEPAT (konsol browser):  Inventory.add('blue', 20)  /  Inventory.add('red', 5)  /  Inventory.add('purple', 5)
// Boss cepat muncul:  index.html?boss=5

const Potions = (function () {
    const nm = function (t) { return I18n.t('potion.' + t + '.name'); };
    const tp = function (t) { return I18n.t('potion.' + t + '.tip'); };
    ///////////////// KONFIGURASI /////////////////
    const IMG = 'images/potion/', ZIMG = 'images/zoltrak/';
    const HEAL = 2;                    // HP yang dipulihkan Red Potion
    const IMMUNE_TIME = 3;             // detik kebal Purple Potion
    const ZOLTRAK_CD = 1.5;            // detik cooldown Zoltrak
    const CHARGE_TIME = 0.3;           // detik "magical charge" sebelum laser ditembakkan
    const DROP_RED = 0.045;            // peluang tiap rintangan baru memunculkan Red Potion (jarang)
    const DROP_PURPLE = 0.012;         // peluang Purple Potion (sangat jarang)
    const DROP_BLUE = 0.6;             // peluang Blue Potion (lebih sering dari Red supaya gampang ketemu, tapi tidak banjir)
    const DROP_HEART = 0.05;           // peluang Hati muncul tiap rintangan baru (ambil = +1 HP, tanpa potion)
    const PICK_W = 46, PICK_H = 56;    // ukuran potion di dunia (px)

    const BEAM_SPEED = 3600;           // px/detik kepala laser
    const BEAM_SCALE = 0.8;            // pembesaran sprite laser
    const BEAM_HALF = 20;              // setengah tebal laser untuk deteksi kena (px)
    const BEAM_FPS = 18;
    const MAX_AIM = 0.9;               // sudut bidik maksimum ke naga (radian)

    const DEFS = {
        red:    { code: 'KeyR', letter: 'R', name: 'Red Potion',    tip: 'Pulihkan 2 HP',          color: '#ff5a7a', fx: 'spark_red' },
        blue:   { code: 'KeyT', letter: 'T', name: 'Blue Potion',   tip: 'Tembakkan Zoltrak',      color: '#5ab4ff', fx: 'spark_blue' },
        purple: { code: 'KeyY', letter: 'Y', name: 'Purple Potion', tip: 'Kebal 3 detik',          color: '#b57cff', fx: 'spark_purple' }
    };
    const TYPES = ['red', 'blue', 'purple'];

    // data frame sprite (hasil potong dari gambar Zoltrak)
    const BEAM = { w: 420, h: 250, n: 8, cy: 125, cap: 150, tipW: 90, end: [396, 371, 409, 297, 388, 392, 353, 331] };
    const CHARGE = { w: 240, h: 260, n: 4 };
    const BURST = { w: 320, h: 300, n: 5 };

    ///////////////// AUDIO /////////////////
    const a_charge = new Audio('audio/zoltrak_charge.wav');
    const a_fire = new Audio('audio/zoltrak_fire.wav');
    const a_hit = new Audio('audio/zoltrak_hit.wav');
    const a_use = new Audio('audio/potion_use.wav');
    const a_pick = new Audio('audio/potion_pickup.wav');
    const a_deny = new Audio('audio/potion_deny.wav');
    const audios = [a_charge, a_fire, a_hit, a_use, a_pick, a_deny];
    function play(a) { try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    function setMuted(m) { audios.forEach(function (a) { a.muted = !!m; }); }
    function setVolume(v) { audios.forEach(function (a) { a.volume = v; }); }
    try { if (typeof Lobby !== 'undefined') setVolume(Lobby.getSfxVol() / 100); } catch (e) {}

    ///////////////// STATE /////////////////
    let counts = { red: 0, blue: 0, purple: 0 };
    let cooldown = 0;                  // sisa cooldown Zoltrak (detik)
    let immuneT = 0;                   // sisa kebal (detik)
    let bolt = null;                   // tembakan Zoltrak yang sedang berjalan
    let pending = null;                // potion yang sudah "menang undian" tapi belum ketemu tempat kosong
    let inited = false;
    const pickups = [];                // { el, x, bottom, type, age }
    const particles = [];
    const bursts = [];                 // ledakan sihir: { x, y, t, dur, sc }
    let bar = null, msgEl = null, slots = {}, auraEl = null, lastCdDeg = {}, msgTimer = null, auraTick = 0;
    let canvas = null, ctx = null, cw = 0, chh = 0, dpr = 1;
    let imgBeam = null, imgBurst = null, imgCharge = null;

    const rand = function (a, b) { return Math.random() * (b - a) + a; };
    const randInt = function (a, b) { return Math.floor(rand(a, b + 1)); };

    function refreshCounts() { counts = Inventory.all(); }

    // Boleh beraksi? (game berjalan, tidak pause, tidak game over)
    function canAct() {
        return gameStarted && isMoving && !paused && !playerDead && stunTimer <= 0;   // stun: tidak bisa pakai skill
    }

    ///////////////// HUD /////////////////
    function buildHUD() {
        bar = document.createElement('div');
        bar.id = 'potion-bar';
        TYPES.forEach(function (t) {
            const d = DEFS[t];
            const s = document.createElement('div');
            s.className = 'pt-slot pt-' + t;
            s.setAttribute('role', 'button');
            const kl = function () { return Keys.label(Keys.get(t)); };
            s.setAttribute('aria-label', nm(t) + ' (' + kl() + ')');
            s.title = nm(t) + ' [' + kl() + '] - ' + tp(t);
            s.innerHTML =
                '<img class="pt-ico" src="' + IMG + t + '.webp" alt="" draggable="false">' +
                '<span class="pt-key">' + kl() + '</span>' +
                '<span class="pt-count">0</span>' +
                '<span class="pt-cd"></span><span class="pt-cdnum"></span>' +
                '<span class="pt-timer"><i></i></span>';
            // Klik di ikon TIDAK boleh dihitung sebagai lompatan (game memakai mousedown/touchstart di window)
            ['mousedown', 'touchstart', 'mouseup', 'touchend'].forEach(function (ev) {
                s.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === 'mousedown') e.preventDefault(); }, { passive: false });
            });
            s.addEventListener('click', function (e) { e.stopPropagation(); useType(t); });
            bar.appendChild(s);
            const relabel = function () {        // judul ikon & huruf tombol ikut berganti (bahasa / keybind)
                s.setAttribute('aria-label', nm(t) + ' (' + kl() + ')');
                s.title = nm(t) + ' [' + kl() + '] - ' + tp(t);
                const k = s.querySelector('.pt-key'); if (k) k.textContent = kl();
            };
            I18n.onChange(relabel);
            Keys.onChange(relabel);
            slots[t] = {
                el: s, count: s.querySelector('.pt-count'), cd: s.querySelector('.pt-cd'),
                cdnum: s.querySelector('.pt-cdnum'), timer: s.querySelector('.pt-timer i')
            };
        });
        board.appendChild(bar);

        msgEl = document.createElement('div');
        msgEl.id = 'pt-msg';
        board.appendChild(msgEl);
        renderHUD();
    }

    function renderHUD() {
        TYPES.forEach(function (t) {
            const s = slots[t];
            if (!s) return;
            s.count.textContent = counts[t];
            s.el.classList.toggle('empty', counts[t] <= 0);
        });
    }

    function bump(t) {
        const s = slots[t]; if (!s) return;
        s.el.classList.remove('bump'); void s.el.offsetWidth; s.el.classList.add('bump');
    }
    function shake(t) {
        const s = slots[t]; if (!s) return;
        s.el.classList.remove('shake'); void s.el.offsetWidth; s.el.classList.add('shake');
    }
    function say(text, color) {
        if (!msgEl) return;
        msgEl.textContent = text;
        msgEl.style.setProperty('--c', color || '#fff8e2');
        msgEl.classList.remove('on'); void msgEl.offsetWidth; msgEl.classList.add('on');
        clearTimeout(msgTimer);
        msgTimer = setTimeout(function () { msgEl.classList.remove('on'); }, 1500);
    }
    function deny(t, text) {
        shake(t); play(a_deny);
        if (text) say(text, '#ffb4c0');
    }

    // Per frame: cooldown Zoltrak & timer kebal pada ikon
    function updateHUD() {
        const b = slots.blue, p = slots.purple;
        if (b) {
            const f = cooldown > 0 ? cooldown / ZOLTRAK_CD : 0;
            const deg = Math.round(f * 360);
            if (lastCdDeg.blue !== deg) { lastCdDeg.blue = deg; b.cd.style.setProperty('--cd', deg + 'deg'); }
            b.el.classList.toggle('cooling', cooldown > 0);
            b.cdnum.textContent = cooldown > 0 ? cooldown.toFixed(1) : '';
        }
        if (p) {
            p.el.classList.toggle('active', immuneT > 0);
            p.timer.style.width = (immuneT > 0 ? immuneT / IMMUNE_TIME * 100 : 0) + '%';
        }
    }

    ///////////////// PARTIKEL & EFEK DOM /////////////////
    // Sparkle DOM (ikut pause: memakai animasi CSS) di titik layar (clientX/Y)
    function puff(cx, cy, fxName, size, dur) {
        const br = board.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = 'pt-puff';
        el.style.cssText = 'left:' + (cx - br.left - size / 2) + 'px;top:' + (cy - br.top - size / 2) + 'px;' +
            'width:' + size + 'px;height:' + size + 'px;background-image:url("' + IMG + 'fx_' + fxName + '.webp");' +
            'animation-duration:' + (dur || 0.9) + 's;';
        area.appendChild(el);
        el.addEventListener('animationend', function () { el.remove(); });
    }
    function floatText(cx, cy, text, color) {
        const br = board.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = 'pt-float';
        el.textContent = text;
        el.style.cssText = 'left:' + (cx - br.left) + 'px;top:' + (cy - br.top) + 'px;color:' + color + ';';
        area.appendChild(el);
        el.addEventListener('animationend', function () { el.remove(); });
    }
    function playerCenter() {
        const r = dino.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height * 0.5, r: r };
    }

    ///////////////// PEMAKAIAN POTION /////////////////
    function useType(t) {
        if (!inited) return false;
        if (!canAct()) return false;
        if (t === 'red') return useRed();
        if (t === 'blue') return useBlue();
        if (t === 'purple') return usePurple();
        return false;
    }

    function useRed() {
        refreshCounts();
        if (counts.red <= 0) { deny('red', I18n.t('pt.out', { name: nm('red') })); return false; }
        if (hearts >= MAX_HEARTS) { deny('red', I18n.t('pt.hpFull')); return false; }   // potion tidak terbuang
        if (!Inventory.use('red')) { deny('red'); return false; }
        const heal = Math.min(HEAL, MAX_HEARTS - hearts);
        for (let i = 0; i < heal; i++) gainHeart();                  // memakai sistem hati yang sudah ada (+ animasi pop)
        refreshCounts(); renderHUD(); bump('red');
        const c = playerCenter();
        puff(c.x, c.y - 10, 'spark_red', 170, 0.9);
        floatText(c.x, c.r.top, '+' + heal + ' HP', '#ff7a94');
        play(a_use);
        return true;
    }

    function usePurple() {
        refreshCounts();
        if (counts.purple <= 0) { deny('purple', I18n.t('pt.out', { name: nm('purple') })); return false; }
        if (immuneT > 0) { deny('purple', I18n.t('pt.stillImmune')); return false; }       // jangan buang potion saat masih aktif
        if (!Inventory.use('purple')) { deny('purple'); return false; }
        immuneT = IMMUNE_TIME;
        invulnTimer = Math.max(invulnTimer, IMMUNE_TIME);             // semua pemeriksaan damage di game memakai invulnTimer
        refreshCounts(); renderHUD(); bump('purple');
        setAura(true);
        const c = playerCenter();
        puff(c.x, c.y, 'spark_purple', 190, 1.0);
        floatText(c.x, c.r.top, I18n.t('pt.immune'), '#c9a0ff');
        play(a_use);
        return true;
    }

    function setAura(on) {
        if (on) {
            if (!auraEl) {
                auraEl = document.createElement('div');
                auraEl.id = 'potion-aura';
                auraEl.innerHTML = '<i class="pa-glow"></i><i class="pa-ring"></i><i class="pa-ring2"></i>';
                dino.appendChild(auraEl);
            }
            auraEl.classList.remove('ending');
            auraEl.style.display = 'block';
        } else if (auraEl) {
            auraEl.style.display = 'none';
        }
    }

    function updateImmunity(dt) {
        if (immuneT <= 0) return;
        immuneT -= dt;
        dino.style.opacity = '1';                                     // jangan berkedip seperti kebal-setelah-terluka
        if (immuneT <= 0.7 && auraEl) auraEl.classList.add('ending');
        auraTick -= dt;
        if (auraTick <= 0) {                                          // percikan cahaya ungu naik dari karakter
            auraTick = 0.16;
            const r = dino.getBoundingClientRect();
            puff(r.left + r.width * rand(0.2, 0.8), r.top + r.height * rand(0.45, 0.95), 'spark_white', rand(26, 40), 0.7);
        }
        if (immuneT <= 0) { immuneT = 0; setAura(false); }
    }

    ///////////////// DROP & PICKUP /////////////////
    function rollDrop() {
        const r = Math.random();
        if (r < DROP_PURPLE) return 'purple';
        if (r < DROP_PURPLE + DROP_RED) return 'red';
        if (r < DROP_PURPLE + DROP_RED + DROP_BLUE) return 'blue';
        if (r < DROP_PURPLE + DROP_RED + DROP_BLUE + DROP_HEART) return 'heart';
        return null;
    }

    // true jika kotak (bottom-up) bebas dari koin, rintangan, dan potion lain
    function spotFree(l, r, b, t) {
        const m = 10;
        for (const c of coinList) {
            if (c.x < -60) continue;
            const q = coinRect(c.x, c.bottom);
            if (r + m > q.l && l - m < q.r && t + m > q.b && b - m < q.t) return false;
        }
        for (const o of obstacles) {
            if (r + m > o.x && l - m < o.x + o.gw && t + m > o.gb && b - m < o.gb + o.gh) return false;
        }
        for (const p of pickups) {
            if (r + m > p.x && l - m < p.x + PICK_W && t + m > p.bottom && b - m < p.bottom + PICK_H) return false;
        }
        return true;
    }

    // Dipanggil script.js setiap kali rintangan baru dibuat
    function onSpawn(o) {
        if (!inited || !o) return;
        if (!pending) pending = rollDrop();
        if (!pending) return;
        const H = area.clientHeight || window.innerHeight;
        let spots = [];
        if (flyMode) {
            for (let i = 0; i < 6; i++) spots.push([o.x + o.gw + rand(160, 340), rand(GROUND + 50, Math.max(GROUND + 80, H - 290))]);
        } else if (o.kind === 'barrel') {
            const top = o.gb + o.gh;                                  // melayang di atas tong: harus melompat untuk mengambilnya
            const cx = o.x + o.gw / 2 - PICK_W / 2;
            [[0, 28], [70, 28], [-70, 28], [0, 90], [140, 28]].forEach(function (d) { spots.push([cx + d[0], top + d[1]]); });
        } else {
            spots.push([o.x + o.gw + 150, 100], [o.x + o.gw + 230, 100]);   // setelah burung: setinggi badan, tanpa perlu lompat
        }
        for (const s of spots) {
            if (spotFree(s[0], s[0] + PICK_W, s[1], s[1] + PICK_H)) {
                createPickup(pending, s[0], s[1]);
                pending = null;
                return;
            }
        }
        // tidak ada tempat kosong: simpan, coba lagi pada rintangan berikutnya
    }

    function createPickup(type, x, bottom) {
        const el = document.createElement('div');
        el.className = 'pt-pickup pt-' + type;
        el.style.cssText = 'width:' + PICK_W + 'px;height:' + PICK_H + 'px;bottom:' + bottom.toFixed(1) + 'px;' +
            'transform:translate3d(' + x.toFixed(1) + 'px,0,0);';
        if (type === 'heart') {
            el.innerHTML = '<i class="pk-aura"></i>';
            const hs = makeHeartSVG();                                // hati pixel yang sama dengan HUD
            hs.setAttribute('class', 'heart pk-heart');
            el.appendChild(hs);
        } else {
            el.innerHTML = '<i class="pk-aura"></i><img src="' + IMG + type + '.webp" alt="" draggable="false">';
        }
        area.appendChild(el);
        pickups.push({ el: el, x: x, bottom: bottom, type: type, age: 0 });
    }

    function updatePickups(dt) {
        if (!pickups.length) return;
        const pr = getRect(dino, DINO_PAD / 2);
        for (let i = pickups.length - 1; i >= 0; i--) {
            const p = pickups[i];
            p.x -= speed * dt; p.age += dt;
            p.el.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,0,0)';
            if (p.x < -250) { p.el.remove(); pickups.splice(i, 1); continue; }
            if (overlap(pr, p.el.getBoundingClientRect())) {           // collision dengan player
                if (p.type === 'heart' && hearts >= MAX_HEARTS) continue;   // HP penuh: hati dibiarkan lewat
                collect(p);
                p.el.remove(); pickups.splice(i, 1);
            }
        }
    }

    function collect(p) {
        if (p.type === 'heart') {                                    // +1 HP langsung
            gainHeart();
            const hr = p.el.getBoundingClientRect();
            puff(hr.left + hr.width / 2, hr.top + hr.height / 2, 'spark_red', 130, 0.7);
            floatText(hr.left + hr.width / 2, hr.top, '+1 HP', '#ff5a7a');
            play(a_pick);
            return;
        }
        const d = DEFS[p.type];
        const added = Inventory.add(p.type, 1);
        refreshCounts(); renderHUD(); bump(p.type);
        const r = p.el.getBoundingClientRect();
        puff(r.left + r.width / 2, r.top + r.height / 2, d.fx, 130, 0.7);
        floatText(r.left + r.width / 2, r.top, added ? '+1 ' + nm(p.type) : I18n.t('pt.full', { name: nm(p.type) }), d.color);
        play(a_pick);
    }

    ///////////////// ZOLTRAK /////////////////
    function muzzle() {
        const r = dino.getBoundingClientRect();
        return { x: r.left + r.width * 0.8, y: r.top + r.height * 0.45 };
    }

    function useBlue() {
        if (typeof Parry !== 'undefined' && Parry.active) { deny('blue', I18n.t('pt.parryLock')); return false; }   // sedang parry: Zoltrak dikunci
        refreshCounts();
        if (cooldown > 0) { deny('blue'); return false; }            // cooldown: tidak mengurangi potion
        if (counts.blue <= 0) { deny('blue', I18n.t('pt.out', { name: nm('blue') })); return false; }
        if (bolt) { deny('blue'); return false; }
        if (!Inventory.use('blue')) { deny('blue'); return false; }  // potion berkurang hanya jika tembakan benar-benar dimulai
        cooldown = ZOLTRAK_CD;
        refreshCounts(); renderHUD(); bump('blue');
        const fromAir = dinoY > 6;                                   // sudah melompat saat menekan Zoltrak?
        bolt = { phase: 'charge', t: 0, age: 0, fromAir: fromAir, ox: 0, oy: 0, dx: 1, dy: 0, ang: 0, head: 0, tail: 0, hit: false, tx: 0, ty: 0, done: new Set() };
        const bossUp = (typeof Boss !== 'undefined') && Boss.getHitbox();
        if (bossUp && !fromAir) say(I18n.t('pt.jumpFirst'), '#bfe0ff');
        if (typeof Battle !== 'undefined') Battle.faceRight(0.65);   // BATTLE MODE: menembak selalu menghadap kanan
        play(a_charge);
        return true;
    }

    // Titik tembak & arah dikunci saat charge selesai
    function releaseBolt() {
        const m = muzzle();
        bolt.ox = m.x; bolt.oy = m.y;
        let ang = 0;
        const hb = (typeof Boss !== 'undefined') ? Boss.getHitbox() : null;
        if (hb && bolt.fromAir) {                                     // di udara + naga ada: bidik tubuh naga
            const tx = hb.left + (hb.right - hb.left) * 0.4, ty = hb.top + (hb.bottom - hb.top) * 0.5;
            ang = Math.atan2(ty - m.y, Math.max(40, tx - m.x));
            ang = Math.max(-MAX_AIM, Math.min(MAX_AIM, ang));
        }
        const bhb = (typeof Beast !== 'undefined') ? Beast.getHitbox() : null;      // Nameless Beast: bidik jika sinar lurus meleset
        if (bhb && !(hb && bolt.fromAir) && (m.y < bhb.top + 8 || m.y > bhb.bottom - 8)) {
            const tx = bhb.left + (bhb.right - bhb.left) * 0.4, ty = bhb.top + (bhb.bottom - bhb.top) * 0.5;
            ang = Math.max(-MAX_AIM, Math.min(MAX_AIM, Math.atan2(ty - m.y, Math.max(40, tx - m.x))));
        }
        bolt.ang = ang; bolt.dx = Math.cos(ang); bolt.dy = Math.sin(ang);
        bolt.phase = 'beam'; bolt.t = 0; bolt.age = 0; bolt.head = 0; bolt.tail = 0;
        play(a_fire);
        sparkBurst(m.x, m.y, 10, 90, 260, '#bfe9ff', false);
    }

    // Jarak sepanjang sinar sampai masuk ke kotak (diperbesar setengah tebal laser). null jika tidak kena.
    function rayHit(bolt_, L, T, R, B) {
        const m = BEAM_HALF;
        L -= m; T -= m; R += m; B += m;
        let tmin = -Infinity, tmax = Infinity;
        if (Math.abs(bolt_.dx) < 1e-6) { if (bolt_.ox < L || bolt_.ox > R) return null; }
        else { const t1 = (L - bolt_.ox) / bolt_.dx, t2 = (R - bolt_.ox) / bolt_.dx; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2)); }
        if (Math.abs(bolt_.dy) < 1e-6) { if (bolt_.oy < T || bolt_.oy > B) return null; }
        else { const t1 = (T - bolt_.oy) / bolt_.dy, t2 = (B - bolt_.oy) / bolt_.dy; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2)); }
        if (tmax < Math.max(tmin, 0)) return null;
        return Math.max(tmin, 0);
    }

    // Semua obstacle di jalur laser sejauh 'reach' yang belum kena (laser MENEMBUS obstacle).
    // Hanya obstacle yang sudah masuk layar. Diurutkan dari yang terdekat.
    function findObstacleHits(reach) {
        const list = [];
        for (const o of obstacles) {
            if (bolt.done.has(o)) continue;
            const r = o.el.getBoundingClientRect();
            if (r.left > VW) continue;                 // masih di luar layar
            const pad = (o.kind === 'bird') ? 12 : 4;
            const s = rayHit(bolt, r.left + pad, r.top + pad, r.right - pad, r.bottom - pad);
            if (s !== null && s <= reach) list.push({ s: s, kind: 'obstacle', o: o });
        }
        list.sort(function (x, y) { return x.s - y.s; });
        return list;
    }

    // Boss / Nameless Beast: laser BERHENTI di sini. Mengembalikan { s, kind } terdekat atau null.
    function findBlocker(reach) {
        let best = null;
        const hb = (typeof Boss !== 'undefined') ? Boss.getHitbox() : null;
        if (hb) {
            const s = rayHit(bolt, hb.left, hb.top, hb.right, hb.bottom);
            if (s !== null && s <= reach) best = { s: s, kind: 'boss' };
        }
        const bb = (typeof Beast !== 'undefined') ? Beast.getHitbox() : null;
        if (bb) {
            const s = rayHit(bolt, bb.left, bb.top, bb.right, bb.bottom);
            if (s !== null && s <= reach && (!best || s < best.s)) best = { s: s, kind: 'beast' };
        }
        return best;
    }

    function updateBolt(dt) {
        if (!bolt) return;
        bolt.age += dt; bolt.t += dt;
        if (bolt.phase === 'charge') {
            const m = muzzle();
            if (Math.random() < dt * 60) {                            // partikel tertarik ke ujung tongkat
                const a = rand(0, Math.PI * 2), d = rand(50, 95);
                particles.push({ x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, tx: m.x, ty: m.y, conv: true, life: 0.22, max: 0.22, size: randInt(3, 5), c: '#cfeaff' });
            }
            if (bolt.t >= CHARGE_TIME) releaseBolt();
            return;
        }
        if (bolt.phase === 'beam') {
            const reach = Math.hypot(VW, VH) + 200;
            bolt.head = Math.min(reach, bolt.head + BEAM_SPEED * dt);
            if (Math.random() < dt * 70) {                            // percikan di sepanjang laser
                const s = rand(0, bolt.head);
                particles.push({ x: bolt.ox + bolt.dx * s, y: bolt.oy + bolt.dy * s + rand(-14, 14), vx: rand(-30, 30), vy: rand(-40, 20), life: 0.35, max: 0.35, size: randInt(2, 4), c: '#e8f6ff' });
            }
            const blk = findBlocker(bolt.head);
            const limit = blk ? blk.s : bolt.head;                    // obstacle di belakang boss/beast tidak kena
            findObstacleHits(limit).forEach(function (tg) {           // tembus: SEMUA obstacle di jalur ikut hancur
                bolt.done.add(tg.o);
                hitTarget(tg);
            });
            if (blk) { bolt.head = blk.s; hitTarget(blk); bolt.phase = 'fade'; bolt.t = 0; }
            else if (bolt.head >= reach) { bolt.phase = 'fade'; bolt.t = 0; }
            return;
        }
        if (bolt.phase === 'fade') {
            bolt.tail = Math.min(bolt.head, bolt.tail + BEAM_SPEED * 0.9 * dt);
            if (bolt.t >= 0.32) bolt = null;
        }
    }

    function hitTarget(tg) {
        const px = bolt.ox + bolt.dx * tg.s, py = bolt.oy + bolt.dy * tg.s;
        bolt.hit = true;
        if (tg.kind === 'obstacle') {
            addBurst(px, py, 0.62);
            sparkBurst(px, py, 18, 120, 420, '#dff4ff', true);
            destroyObstacle(tg.o);
            play(a_hit);
        } else if (tg.kind === 'beast') {                             // Nameless Beast: 1 tembakan langsung kalah
            addBurst(px, py, 1.05);
            sparkBurst(px, py, 26, 140, 500, '#e6d8ff', true);
            play(a_hit);
            Beast.takeHit();
        } else {
            const valid = bolt.fromAir && Boss.getHitbox();           // hanya hit valid jika sudah melompat
            addBurst(px, py, valid ? 1.05 : 0.5);
            sparkBurst(px, py, valid ? 26 : 8, 140, 500, '#dff4ff', true);
            play(a_hit);
            if (valid) Boss.takeHit();
            else say(I18n.t('pt.jumpFirst'), '#bfe0ff');
        }
    }

    function destroyObstacle(o) {
        const i = obstacles.indexOf(o);
        if (i < 0) return;
        obstacles.splice(i, 1);                                       // langsung tidak bisa menabrak lagi
        if (o.kind === 'bird' && killBird(o)) {                       // burung: animasi 'death' sendiri, hitbox sudah dicabut di atas
            try { const sfxb = audio_bird; sfxb.currentTime = 0; sfxb.play(); } catch (e) {}
            return;
        }
        const r = o.el.getBoundingClientRect();
        try { show_explode(o); } catch (e) {}                         // animasi pecah bawaan: tong pecah + debu / burung hancur
        shards(r, o.kind);
        o.el.style.transition = 'filter .09s';
        o.el.style.filter = 'brightness(3.2) saturate(.2)';          // kilatan sihir sesaat
        setTimeout(function () { o.el.remove(); }, 95);               // dihapus setelah animasi pecah mulai menutupi
        const sfx = (o.kind === 'bird') ? audio_bird : audio_wood;
        try { sfx.currentTime = 0; sfx.play(); } catch (e) {}
    }

    // Serpihan kayu / bulu
    function shards(r, kind) {
        const n = kind === 'bird' ? 10 : 16;
        const cols = kind === 'bird' ? ['#4a4e69', '#9a8c98', '#6b6f8e', '#f4a261'] : ['#8a5a2b', '#b9803f', '#5e3a1a', '#d9a05a'];
        for (let i = 0; i < n; i++) {
            particles.push({
                x: r.left + rand(0.2, 0.8) * r.width, y: r.top + rand(0.2, 0.8) * r.height,
                vx: rand(-120, 380), vy: rand(-380, -60), g: 1500, life: rand(0.5, 0.9), max: 0.9,
                size: randInt(4, 8), c: cols[randInt(0, cols.length - 1)], solid: true
            });
        }
    }

    function sparkBurst(x, y, n, vmin, vmax, color, gravity) {
        for (let i = 0; i < n; i++) {
            const a = rand(0, Math.PI * 2), v = rand(vmin, vmax);
            const life = rand(0.35, 0.85);
            particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity ? 380 : 0, drag: 2.2, life: life, max: life, size: randInt(2, 5), c: Math.random() < 0.5 ? color : '#7fc4ff' });
        }
    }
    function addBurst(x, y, sc) { bursts.push({ x: x, y: y, t: 0, dur: 0.55, sc: sc }); }

    ///////////////// GAMBAR (CANVAS) /////////////////
    function buildCanvas() {
        canvas = document.createElement('canvas');
        canvas.id = 'zoltrak-fx';
        board.appendChild(canvas);
        ctx = canvas.getContext('2d');
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        imgBeam = new Image(); imgBeam.src = ZIMG + 'beam.webp';
        imgBurst = new Image(); imgBurst.src = ZIMG + 'burst.webp';
        imgCharge = new Image(); imgCharge.src = ZIMG + 'charge.webp';
    }
    function resizeCanvas() {
        if (!canvas) return;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        cw = board.clientWidth || window.innerWidth;
        chh = board.clientHeight || window.innerHeight;
        canvas.width = Math.round(cw * dpr); canvas.height = Math.round(chh * dpr);
        canvas.style.width = cw + 'px'; canvas.style.height = chh + 'px';
    }

    function drawBeam(ox, oy, ang, tail, head, fi, thick, alpha) {
        const L = head - tail;
        if (L <= 2) return;
        const sc = BEAM_SCALE;
        const endX = BEAM.end[fi], fx = fi * BEAM.w;
        const cap = BEAM.cap, tip = BEAM.tipW, bodyW = Math.max(10, endX - cap - tip);
        const hh = BEAM.h * sc * thick, y0 = -BEAM.cy * sc * thick;
        ctx.save();
        ctx.translate(ox, oy); ctx.rotate(ang); ctx.translate(tail, 0);
        ctx.globalAlpha = alpha;
        const natural = (cap + bodyW + tip) * sc;
        if (L >= (cap + tip) * sc) {
            const capW = cap * sc, tipWd = tip * sc;
            ctx.drawImage(imgBeam, fx, 0, cap, BEAM.h, 0, y0, capW, hh);
            ctx.drawImage(imgBeam, fx + cap, 0, bodyW, BEAM.h, capW - 1, y0, L - capW - tipWd + 2, hh);
            ctx.drawImage(imgBeam, fx + endX - tip, 0, tip, BEAM.h, L - tipWd, y0, tipWd, hh);
        } else {
            ctx.drawImage(imgBeam, fx, 0, endX, BEAM.h, 0, y0, L, hh);      // laser baru muncul: seluruh sprite dipadatkan
        }
        // lapisan cahaya tambahan
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.45;
        ctx.drawImage(imgBeam, fx + cap, 0, bodyW, BEAM.h, cap * sc * 0.5, y0 * 0.7, Math.max(2, L - cap * sc * 0.5 - tip * sc * 0.5), hh * 0.7);
        ctx.restore();
    }

    function drawFx(dt) {
        if (!ctx) return;
        const active = bolt || particles.length || bursts.length;
        if (!active && !drawFx.dirty) return;
        drawFx.dirty = !!active;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, chh);
        if (!active) return;
        const cr = canvas.getBoundingClientRect();
        const ox0 = cr.left, oy0 = cr.top;                            // client -> canvas
        ctx.imageSmoothingEnabled = true;

        // ---- charge ----
        if (bolt && bolt.phase === 'charge' && imgCharge.complete) {
            const m = muzzle();
            const p = Math.min(1, bolt.t / CHARGE_TIME);
            const fi = Math.min(CHARGE.n - 1, Math.floor(p * CHARGE.n));
            const sc = 0.45 + p * 0.55;
            const w = CHARGE.w * sc * 0.8, h = CHARGE.h * sc * 0.8;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.5 + 0.5 * p;
            ctx.drawImage(imgCharge, fi * CHARGE.w, 0, CHARGE.w, CHARGE.h, m.x - ox0 - w / 2, m.y - oy0 - h / 2, w, h);
            // halo
            const g = ctx.createRadialGradient(m.x - ox0, m.y - oy0, 2, m.x - ox0, m.y - oy0, 46 * sc);
            g.addColorStop(0, 'rgba(220,240,255,.85)'); g.addColorStop(1, 'rgba(90,170,255,0)');
            ctx.fillStyle = g; ctx.fillRect(m.x - ox0 - 60, m.y - oy0 - 60, 120, 120);
            ctx.restore();
        }

        // ---- laser ----
        if (bolt && (bolt.phase === 'beam' || bolt.phase === 'fade') && imgBeam.complete) {
            const total = bolt.phase === 'beam' ? bolt.t : 0.2 + bolt.t;      // animasi frame berjalan terus
            let fi = Math.min(BEAM.n - 1, Math.floor((bolt.age) * BEAM_FPS));
            let thick = 1, alpha = 1;
            if (bolt.phase === 'fade') { const q = Math.min(1, bolt.t / 0.32); thick = 1 - q * 0.55; alpha = 1 - q * q; }
            drawBeam(bolt.ox - ox0, bolt.oy - oy0, bolt.ang, bolt.tail, bolt.head, fi, thick, alpha);
            void total;
        }

        // ---- ledakan sihir ----
        if (imgBurst.complete) {
            for (let i = bursts.length - 1; i >= 0; i--) {
                const b = bursts[i];
                b.t += dt;
                const p = b.t / b.dur;
                if (p >= 1) { bursts.splice(i, 1); continue; }
                const fi = Math.min(BURST.n - 1, Math.floor(p * BURST.n));
                const sc = b.sc * (1 + p * 0.15);
                ctx.save();
                ctx.globalAlpha = 1 - Math.max(0, p - 0.7) / 0.3;
                ctx.drawImage(imgBurst, fi * BURST.w, 0, BURST.w, BURST.h, b.x - ox0 - BURST.w * sc / 2, b.y - oy0 - BURST.h * sc / 2, BURST.w * sc, BURST.h * sc);
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha *= 0.5 * (1 - p);
                ctx.drawImage(imgBurst, fi * BURST.w, 0, BURST.w, BURST.h, b.x - ox0 - BURST.w * sc / 2, b.y - oy0 - BURST.h * sc / 2, BURST.w * sc, BURST.h * sc);
                ctx.restore();
            }
        }

        // ---- partikel (hilang bertahap) ----
        for (let i = particles.length - 1; i >= 0; i--) {
            const q = particles[i];
            q.life -= dt;
            if (q.life <= 0) { particles.splice(i, 1); continue; }
            if (q.conv) {                                              // tertarik ke titik tembak
                const k = 1 - q.life / q.max;
                q.x += (q.tx - q.x) * Math.min(1, k * 0.35 + dt * 8);
                q.y += (q.ty - q.y) * Math.min(1, k * 0.35 + dt * 8);
            } else {
                if (q.drag) { const f = Math.max(0, 1 - q.drag * dt); q.vx *= f; q.vy *= f; }
                q.vy += (q.g || 0) * dt;
                q.x += q.vx * dt; q.y += q.vy * dt;
            }
            const a = Math.min(1, q.life / (q.max * 0.6));
            ctx.globalAlpha = a;
            ctx.fillStyle = q.c;
            if (!q.solid) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillRect(Math.round(q.x - ox0), Math.round(q.y - oy0), q.size, q.size); ctx.restore(); }
            else ctx.fillRect(Math.round(q.x - ox0), Math.round(q.y - oy0), q.size, q.size);
        }
        ctx.globalAlpha = 1;
    }

    ///////////////// UPDATE (dipanggil dari loop() di script.js) /////////////////
    function update(dt) {
        if (!inited) return;
        if (cooldown > 0) { cooldown -= dt; if (cooldown < 0) cooldown = 0; }
        updateImmunity(dt);
        updatePickups(dt);
        updateBolt(dt);
        drawFx(dt);
        updateHUD();
    }

    ///////////////// KEYBOARD /////////////////
    function onKey(e) {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;   // jangan ganggu pengetikan
        for (const k of TYPES) {
            if (e.code === Keys.get(k)) {
                if (!canAct()) return;
                e.preventDefault();
                useType(k);
                return;
            }
        }
    }

    ///////////////// INIT (dipanggil startGame) /////////////////
    function init() {
        if (inited) return;
        inited = true;
        refreshCounts();
        buildHUD();
        buildCanvas();
        window.addEventListener('keydown', onKey);
        // keadaan game saat tab disembunyikan sudah ditangani pause di script.js
    }

    return {
        init: init, update: update, onSpawn: onSpawn,
        audios: audios, setMuted: setMuted, setVolume: setVolume, destroyObstacle: destroyObstacle,
        isImmune: function () { return immuneT > 0; },
        isBusyCharging: function () { return !!bolt; },
        debug: { pickups: pickups, counts: function () { return counts; } },
        get cooldown() { return cooldown; }
    };
})();

////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: parry.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
/////////////////// PARRY /////////////////////
///////////////////////////////////////////////
// Dimuat SETELAH potion.js dan SEBELUM boss.js (lihat index.html). Memakai variabel global script.js:
// dino, area, board, obstacles, gameStarted, isMoving, paused, playerDead, stunTimer, dll.
//
// Ability TANPA cooldown. Tombolnya diatur di Pengaturan > Tombol (bawaan: E).
//   - TAHAN tombol parry  -> parry terus menerus (perisai emas muncul di karakter)
//   - LEPAS tombol        -> parry berhenti
//   - Saat parry aktif, Zoltrak TIDAK bisa dipakai (potion.js memeriksa Parry.active)
//   - Saat parry aktif, karakter bergerak lebih lambat saat battle (battle.js memakai Parry.MOVE_MUL)
//
// Yang ditangkis perisai (tanpa damage):
//   - tong & burung    : hancur menabrak perisai
//   - bola api naga    : ditangkis. PERFECT PARRY (tepat dalam PERFECT_WINDOW detik setelah tombol baru ditekan)
//                        memantulkan bola api kembali ke naga = 1 damage ke naga
//   - Roar Shockwave   : tidak ada stun & tidak ada damage

const Parry = (function () {
    const PERFECT_WINDOW = 0.3;        // detik sejak parry mulai: tangkisan di rentang ini = PERFECT PARRY
    const MOVE_MUL = 0.6;              // pengali kecepatan gerak saat battle selama parry aktif
    const ZONE_FRONT = 34, ZONE_TOP = 14;     // perisai lebih besar dari hitbox karakter (px)

    let inited = false, held = false, active = false, activeT = 0;
    let shield = null, slot = null, keyEl = null;
    let msgT = 0;

    // Parry HANYA ada saat melawan Nameless Beast (minibos) atau Naga (boss). Saat lari biasa tidak ada parry.
    function inBattle() {
        return typeof Battle !== 'undefined' && (Battle.mode === 'BOSS_BATTLE' || Battle.mode === 'MINIBOSS_BATTLE');
    }
    function canAct() {
        return inited && gameStarted && isMoving && !paused && !playerDead && stunTimer <= 0 && inBattle();
    }

    ///////////////// STATUS & AREA PERISAI /////////////////
    function zone() {
        const r = dino.getBoundingClientRect();
        return { left: r.left + 4, right: r.right + ZONE_FRONT, top: r.top - ZONE_TOP, bottom: r.bottom };
    }
    function hitsRect(rc) {
        const z = zone();
        return z.left < rc.right && z.right > rc.left && z.top < rc.bottom && z.bottom > rc.top;
    }
    function hitsCircle(cx, cy, r) {
        const z = zone();
        const nx = Math.max(z.left, Math.min(cx, z.right)), ny = Math.max(z.top, Math.min(cy, z.bottom));
        const dx = cx - nx, dy = cy - ny;
        return dx * dx + dy * dy <= r * r;
    }
    function isPerfect() { return active && activeT <= PERFECT_WINDOW; }

    ///////////////// EFEK /////////////////
    function spark(x, y, perfect) {
        const e = document.createElement('div');
        e.className = 'pr-spark' + (perfect ? ' perfect' : '');
        e.style.left = x + 'px'; e.style.top = y + 'px';
        e.innerHTML = '<i></i><b></b>';
        area.appendChild(e);
        e.addEventListener('animationend', function () { e.remove(); });
        setTimeout(function () { if (e.parentNode) e.remove(); }, 900);
    }
    function say(x, y, text, color) {
        const br = board.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = 'pt-float';
        el.textContent = text;
        el.style.cssText = 'left:' + x + 'px;top:' + y + 'px;color:' + color + ';';
        area.appendChild(el);
        el.addEventListener('animationend', function () { el.remove(); });
        void br;
    }

    // Dipanggil setiap ada yang berhasil ditangkis. (x, y) = titik benturan di koordinat layar.
    function feedback(x, y, perfect, text) {
        spark(x, y, perfect);
        if (typeof Sfx !== 'undefined') Sfx.play('parry_block');
        if (msgT <= 0 || perfect) {
            msgT = 0.35;
            const r = dino.getBoundingClientRect();
            say(r.left + r.width * 0.5, r.top - 4, text || (perfect ? I18n.t('parry.perfect') : I18n.t('parry.block')), perfect ? '#fff3a6' : '#ffe27a');
        }
        if (shield) { shield.classList.remove('hit'); void shield.offsetWidth; shield.classList.add('hit'); }
    }

    // Tong / burung menabrak perisai: hancur tanpa damage
    function blockObstacle(o) {
        const r = o.el.getBoundingClientRect(), z = zone();
        feedback(Math.min(z.right - 10, r.left + r.width * 0.2), r.top + r.height * 0.5, isPerfect());
        if (typeof Potions !== 'undefined' && Potions.destroyObstacle) Potions.destroyObstacle(o);
        else { const i = obstacles.indexOf(o); if (i >= 0) obstacles.splice(i, 1); o.el.remove(); }
    }

    ///////////////// AKTIF / TIDAK /////////////////
    function buildShield() {
        shield = document.createElement('div');
        shield.id = 'parry-shield';
        shield.innerHTML = '<i class="pr-glow"></i><i class="pr-ring"></i><i class="pr-ring pr-r2"></i><i class="pr-arc"></i>';
        dino.appendChild(shield);
    }
    function setActive(on) {
        if (on === active) return;
        active = on;
        if (!shield) buildShield();
        shield.classList.toggle('on', on);
        if (slot) slot.el.classList.toggle('active', on);
        if (on) { activeT = 0; if (typeof Sfx !== 'undefined') Sfx.play('parry_start'); }
    }

    function press() { held = true; }
    function release() { held = false; }
    function clear() { held = false; setActive(false); }

    function update(dt) {
        if (!inited) return;
        if (msgT > 0) msgT -= dt;
        if (slot) slot.el.style.display = inBattle() ? '' : 'none';     // ikon parry hanya tampil saat battle
        const want = held && canAct();
        setActive(want);
        if (active) activeT += dt;
        if (shield) shield.classList.toggle('perfect', active && activeT <= PERFECT_WINDOW);
    }

    ///////////////// HUD: slot parry di bar potion /////////////////
    function labelText() { return Keys.label(Keys.get('parry')); }
    function renderSlot() {
        if (!slot) return;
        keyEl.textContent = labelText();
        slot.el.title = I18n.t('parry.name') + ' [' + labelText() + '] - ' + I18n.t('parry.tip');
        slot.el.setAttribute('aria-label', slot.el.title);
    }
    function buildSlot() {
        const bar = document.getElementById('potion-bar');
        if (!bar) return;
        const s = document.createElement('div');
        s.className = 'pt-slot pt-parry';
        s.setAttribute('role', 'button');
        s.innerHTML =
            '<svg class="pt-ico pr-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2 20 5v6.2c0 5-3.3 8.6-8 10.6-4.7-2-8-5.6-8-10.6V5z" fill="#ffe27a" stroke="#1b2a6b" stroke-width="1.8" stroke-linejoin="round"/>' +
            '<path d="M12 5.2 17.2 7v4.3c0 3.5-2.2 6-5.2 7.6-3-1.6-5.2-4.1-5.2-7.6V7z" fill="#fff8e2" stroke="#e0b04a" stroke-width="1"/></svg>' +
            '<span class="pt-key"></span><span class="pt-hold" data-i18n="parry.hold"></span>';
        keyEl = s.querySelector('.pt-key');
        // Tahan klik / sentuh pada ikon = parry (untuk layar sentuh). Tidak boleh dihitung sebagai lompatan.
        const stop = function (e) { e.stopPropagation(); };
        ['mousedown', 'touchstart'].forEach(function (ev) {
            s.addEventListener(ev, function (e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (canAct()) press(); }, { passive: false });
        });
        ['mouseup', 'touchend', 'touchcancel', 'mouseleave'].forEach(function (ev) {
            s.addEventListener(ev, function (e) { stop(e); release(); }, { passive: true });
        });
        s.addEventListener('click', stop);
        bar.appendChild(s);
        slot = { el: s };
        I18n.apply(s);
        renderSlot();
    }

    ///////////////// KEYBOARD /////////////////
    function typing(e) {
        const t = e.target;
        return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    }
    function onKeyDown(e) {
        if (!inited || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
        if (e.code !== Keys.get('parry')) return;
        e.preventDefault();
        if (canAct()) press();
    }
    function onKeyUp(e) { if (inited && e.code === Keys.get('parry')) release(); }

    function init() {
        if (inited) return;
        inited = true;
        buildShield();
        buildSlot();
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', clear);
        document.addEventListener('visibilitychange', function () { if (document.hidden) clear(); });
        Keys.onChange(renderSlot);
        I18n.onChange(renderSlot);
    }

    return {
        init: init, update: update, clear: clear,
        zone: zone, hitsRect: hitsRect, hitsCircle: hitsCircle, isPerfect: isPerfect,
        feedback: feedback, blockObstacle: blockObstacle,
        MOVE_MUL: MOVE_MUL, PERFECT_WINDOW: PERFECT_WINDOW,
        get active() { return active; },
        get held() { return held; }
    };
})();

////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: boss.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
/////////////////// BOSS: NAGA ////////////////
///////////////////////////////////////////////
// Dimuat SETELAH script.js (lihat index.html). Memakai variabel global script.js:
// area, board, dino, speed, flyMode, hearts, invulnTimer, hurtTimer, DAMAGE_BIRD, dll.
//
// Isi saat ini:
//   1. Bos muncul sekali setelah SPAWN_AFTER detik bermain (waktu pause tidak dihitung)
//   2. Animasi terbang (loop seamless) + naik-turun + miring tipis mengikuti momentum
//   3. Serangan bola api: mulut terbuka -> api terkumpul -> bola api -> ditembak ke kiri -> ledakan
//   4. Animasi jatuh ke tanah saat bos kalah: panggil Boss.defeat()
//      (bos dikalahkan dengan BOSS_HP hit Zoltrak, lihat takeHit)
//
// TEST CEPAT: buka game dengan  index.html?boss=5  (bos muncul 5 detik setelah game mulai)
//   tombol B = munculkan bos sekarang, K = kalahkan bos (lihat animasi jatuh)

const Boss = (function () {
    ///////////////// KONFIGURASI /////////////////
    const IMG = 'images/boss/';
    let SPAWN_AFTER = 120;           // detik bermain sebelum bos muncul (2 menit)
    const SIZE_MULT = 5;             // tinggi bos = 5x tinggi rintangan
    const REF_OBSTACLE_H = 90;       // tinggi tong (barrel_single) di layar, px
    const REF_DRAGON_H = 170;        // tinggi naga pada sprite asli (px), dasar perhitungan skala
    const MAX_H_FRACTION = 0.55;     // bos tidak boleh lebih tinggi dari sekian bagian layar

    const FLY_FPS = 14;              // kecepatan kepakan sayap
    const ENTER_FPS = 20;            // kepakan lebih cepat saat baru datang
    const ENTER_TIME = 1.5;          // detik: terbang masuk dari kanan layar
    const BOB_AMP = 16;              // naik-turun badan (px pada skala 2.65)
    const SWAY_AMP = 10;             // goyang depan-belakang (px)
    const TILT_DEG = 2.2;            // kemiringan tubuh mengikuti momentum

    // Serangan dibuat CEPAT: gerakan membuka mulut singkat, jeda antar serangan pendek, bola api melesat kencang.
    const FIRST_ATTACK_DELAY = 0.7;  // detik setelah tiba sebelum serangan pertama
    const ATTACK_MIN = 1.3, ATTACK_MAX = 2.3;   // jeda antar serangan (detik)
    const RAGE_HP = 0.5;             // saat HP <= sebagian ini: naga mengamuk (menembak lebih sering + 2 bola api beruntun)
    const RAGE_CD_MUL = 0.7;         // pengali jeda serangan saat mengamuk
    const RAGE_SECOND_SHOT = 0.22;   // detik antara bola api pertama dan kedua saat mengamuk
    const ATK_DURS = [0.08, 0.08, 0.08, 0.08, 0.22];  // lama tiap frame serangan: buka mulut, api berkumpul, bola api terbentuk
    const ATK_LAUNCH_AT = 0.08 * 4 + 0.12;      // detik ke berapa bola api dilepas
    const ATK_END = 0.08 * 4 + 0.22 + 0.06;

    const FIRE_SCALE_REL = 0.6;      // ukuran bola api relatif terhadap skala bos
    const FIRE_HIT_R = 40;           // radius hitbox bola api (px sprite asli)
    // Kecepatan bola api (px/detik, dunia virtual). Saat battle dunia berhenti, jadi kecepatannya TIDAK bergantung pada laju lari.
    const FIRE_SPEED = 780;
    const FIRE_SPEED_RAGE = 960;
    const FIRE_MAX_ANGLE = 1.3;      // sudut tembak maksimum (radian) ke bawah/atas
    const FIRE_LEAD_MAX = 0.8;       // detik maksimum 'membidik ke depan' (memperkirakan posisi player saat bola api tiba)
    const FIRE_LEAD_MUL = 0.9;       // seberapa penuh perkiraan gerak player dipakai (1 = penuh)
    const FIRE_HOMING_TIME = 0.9;    // detik setelah ditembak, bola api masih membelok mengikuti player
    const FIRE_TURN_RATE = 2.3;      // radian/detik kemampuan membelok
    const REFLECT_SPEED = 1250;      // kecepatan bola api yang dipantulkan Perfect Parry
    const BOSS_REWARD = 1000;        // koin hadiah saat naga kalah
    const GROUND_LINE = 62;          // tinggi tanah dari dasar layar (sama dengan dasar tong)

    const FALL_GRAVITY = 1500;       // px/s^2 gravitasi saat naga jatuh
    const FALL_KICK = -170;          // dorongan awal ke atas saat terkena (px/s), supaya jatuh terasa halus
    const DEATH_DONE_AT = 2.3;       // BATTLE MODE: detik setelah mendarat (frame terakhir ~1,15 dtk + ditahan) sebelum bangkai memudar
    const DEATH_FADE = 0.6;          // lama bangkai memudar
    const DEATH_GROUND = 52;         // dasar tubuh naga saat tergeletak, dari dasar layar
    const FRICTION = 3.2;            // seberapa cepat bangkai ikut tergeser oleh laju dunia

    const BOSS_HP = 15;               // jumlah hit Zoltrak yang valid untuk mengalahkan bos (lihat potion.js)
    const HURT_TIME = 0.3;           // lama reaksi terluka (kilat putih + terdorong)

    ///////////////// DATA SPRITE (dari build.py) /////////////////
    const CELL = { w: 283, h: 211, ax: 31, ay: 119, flyN: 17, atkN: 5 };
    const FLY_BOTTOM = [185, 183, 180, 179, 182, 177, 180, 168, 180, 182, 174, 177, 177, 178, 205, 185, 185];
    const MOUTH = { x: 37.6, y: 138.9 };
    const FIRE = { w: 221, h: 135, ax: 50, ay: 68, n: 4, seq: [0, 1, 2, 1], fps: 12 };
    const EXPL = { w: 212, h: 164, n: 5 };
    const DEATH = { w: 308, h: 203, ax: 8, ay: 197, n: 9 };
    const DUST = { w: 278, h: 140, n: 2 };

    ///////////////// STATE /////////////////
    let state = 'idle';              // idle | enter | hover | attack | dying | dead
    let spawned = false, defeated = false;
    let playTime = 0, t = 0, flapT = 0, stateT = 0;
    let W = 0, H = 0, S = 2.65, hoverX = 0, hoverY = 0;
    let headX = 0, headY = 0;        // posisi titik anchor kepala di layar
    let el = null, curSheet = '', curFrame = -1;
    let nextAttack = 0, launched = false;
    let debug = false;
    const fireballs = [];
    const fxList = [];
    let death = null, dEl = null;
    let shakeT = 0, shakeAmp = 0;
    let hp = BOSS_HP, hurtT = 0, barEl = null;
    let secondShotT = -1;            // hitung mundur bola api kedua (mode mengamuk)
    function raging() { return hp <= BOSS_HP * RAGE_HP; }

    ///////////////// UTIL /////////////////
    const rand = function (a, b) { return Math.random() * (b - a) + a; };
    const easeOutCubic = function (p) { return 1 - Math.pow(1 - p, 3); };
    const lerp = function (a, b, p) { return a + (b - a) * p; };

    function playBoom() {
        if (typeof audio_boom === 'undefined') return;
        try { audio_boom.currentTime = 0; const p = audio_boom.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }

    function layout() {
        W = area.clientWidth || window.innerWidth;
        H = board.clientHeight || window.innerHeight;
        const targetH = Math.min(SIZE_MULT * REF_OBSTACLE_H, MAX_H_FRACTION * H);
        S = Math.round(targetH / REF_DRAGON_H * 100) / 100;
        hoverX = W - (CELL.w - CELL.ax - 6) * S - 14;                 // seluruh tubuh tetap terlihat
        hoverY = Math.max(H * 0.5, 110 + CELL.ay * S + 20);           // sayap tidak menutupi HUD
        if (el) {
            el.style.width = (CELL.w * S) + 'px';
            el.style.height = (CELL.h * S) + 'px';
            el.style.transformOrigin = ((CELL.ax + 80) * S) + 'px ' + (CELL.ay * S) + 'px';
            curSheet = ''; curFrame = -1; el._sheet = '';
        }
    }

    function preload() {
        ['boss_fly', 'boss_attack', 'boss_fireball', 'boss_explosion', 'boss_death', 'boss_dust'].forEach(function (n) {
            const im = new Image(); im.src = IMG + n + '.webp';
            if (im.decode) im.decode().catch(function () {});
        });
    }

    // Tampilkan frame ke-i dari sheet (nama file tanpa .webp), n = jumlah frame, cw/ch = ukuran 1 frame (px sprite asli)
    function setFrame(node, sheet, n, cw, ch, i, scale) {
        node._sheet = node._sheet || '';
        if (node._sheet !== sheet) {
            node.style.backgroundImage = 'url("' + IMG + sheet + '.webp")';
            node.style.backgroundSize = (cw * n * scale) + 'px ' + (ch * scale) + 'px';
            node._sheet = sheet;
        }
        node.style.backgroundPosition = (-i * cw * scale) + 'px 0px';
    }

    ///////////////// EFEK SPRITE (JS, ikut tergeser oleh dunia) /////////////////
    // opt: sheet, cw, ch, n, cx, cy (titik anchor di layar), ax, ay (anchor di sprite), sc, dur,
    //      delay, scroll (ikut geser kiri), fade, rise, grow, frames
    function addFx(o) {
        const e = document.createElement('div');
        e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:7;opacity:0;will-change:transform;' +
            'width:' + (o.cw * o.sc) + 'px;height:' + (o.ch * o.sc) + 'px;' +
            'background:url("' + IMG + o.sheet + '.webp") 0 0/' + (o.cw * o.n * o.sc) + 'px ' + (o.ch * o.sc) + 'px no-repeat;' +
            'transform-origin:' + (o.ax * o.sc) + 'px ' + (o.ay * o.sc) + 'px;';
        area.appendChild(e);
        o.el = e; o.t = -(o.delay || 0);
        o.frames = o.frames || Array.apply(null, { length: o.n }).map(function (_, i) { return i; });
        fxList.push(o);
    }
    function explosionAt(x, y, sc, scroll, delay) {
        addFx({ sheet: 'boss_explosion', cw: EXPL.w, ch: EXPL.h, n: EXPL.n, cx: x, cy: y, ax: EXPL.w / 2, ay: EXPL.h / 2,
                sc: sc, dur: 0.7, scroll: !!scroll, delay: delay || 0 });
    }
    function updateFx(dt) {
        for (let i = fxList.length - 1; i >= 0; i--) {
            const f = fxList[i];
            f.t += dt;
            if (f.t < 0) continue;
            const p = f.t / f.dur;
            if (p >= 1) { f.el.remove(); fxList.splice(i, 1); continue; }
            if (f.scroll) f.cx -= speed * dt;
            const fi = f.frames[Math.min(f.frames.length - 1, Math.floor(p * f.frames.length))];
            f.el.style.backgroundPosition = (-fi * f.cw * f.sc) + 'px 0px';
            f.el.style.opacity = f.fade ? String(Math.max(0, 1 - p * p)) : (p > 0.85 ? String((1 - p) / 0.15) : '1');
            const g = 1 + (f.grow || 0) * p;
            f.el.style.transform = 'translate3d(' + (f.cx - f.ax * f.sc).toFixed(1) + 'px,' +
                (f.cy - f.ay * f.sc - (f.rise || 0) * p).toFixed(1) + 'px,0) scale(' + g.toFixed(3) + ')';
        }
    }

    ///////////////// MUNCUL & TERBANG /////////////////
    function spawn() {
        if (spawned) return;
        spawned = true; state = 'enter'; stateT = 0; t = 0; flapT = 0;
        if (typeof Battle !== 'undefined') Battle.begin('boss');      // BATTLE MODE: dunia berhenti, kontrol manual
        el = document.createElement('div');
        el.id = 'boss';
        el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:6;will-change:transform;' +
            'background-repeat:no-repeat;';
        area.appendChild(el);
        buildBar();
        layout();
        headX = W + 100; headY = hoverY - 40;
        nextAttack = FIRST_ATTACK_DELAY;
        render(0);
    }

    function tickSecondShot(dt) {
        if (secondShotT < 0) return;
        secondShotT -= dt;
        if (secondShotT <= 0) { secondShotT = -1; launchFireball(); }
    }

    function flapFrame() { return Math.floor(flapT * (state === 'enter' ? ENTER_FPS : FLY_FPS)) % CELL.flyN; }

    // Gambar naga di posisi sekarang. ph = kekuatan naik-turun (0..1)
    function render(ph) {
        const T = CELL.flyN / FLY_FPS;                       // lama 1 siklus kepakan
        const u = flapT * FLY_FPS / CELL.flyN;               // fase siklus (0..1, berulang)
        const k = S / 2.65;
        const bob = -Math.sin(u * Math.PI * 2) * BOB_AMP * k * ph;          // badan naik saat sayap turun
        const sway = Math.sin(u * Math.PI * 2 - 0.8) * SWAY_AMP * k * ph;   // momentum maju-mundur
        const hk = hurtT > 0 ? hurtT / HURT_TIME : 0;                       // reaksi terkena Zoltrak: 1 -> 0
        const tilt = Math.sin(u * Math.PI * 2 - 1.2) * TILT_DEG * ph + hk * 6;       // ekor & badan sedikit terlambat
        const x = headX + sway + hk * 22 * k, y = headY + bob - hk * 8 * k;

        if (state === 'attack') {
            let i = 0, acc = 0;
            for (let j = 0; j < ATK_DURS.length; j++) { acc += ATK_DURS[j]; if (stateT < acc) { i = j; break; } i = j; }
            if (curSheet !== 'boss_attack' || curFrame !== i) { setFrame(el, 'boss_attack', CELL.atkN, CELL.w, CELL.h, i, S); curSheet = 'boss_attack'; curFrame = i; }
        } else {
            const i = flapFrame();
            if (curSheet !== 'boss_fly' || curFrame !== i) { setFrame(el, 'boss_fly', CELL.flyN, CELL.w, CELL.h, i, S); curSheet = 'boss_fly'; curFrame = i; }
        }
        el.style.transform = 'translate3d(' + (x - CELL.ax * S).toFixed(1) + 'px,' + (y - CELL.ay * S).toFixed(1) + 'px,0) rotate(' + tilt.toFixed(2) + 'deg)';
        el._x = x - CELL.ax * S; el._y = y - CELL.ay * S;
        el.style.filter = hk > 0 ? 'brightness(' + (1 + 1.7 * hk).toFixed(2) + ') saturate(.55)' : '';
    }

    ///////////////// HP & HIT (Zoltrak, lihat potion.js) /////////////////
    // Kotak tabrak tubuh naga dalam koordinat layar (client). null jika bos belum/tidak bisa diserang.
    function getHitbox() {
        if (!el || (state !== 'hover' && state !== 'attack')) return null;
        const br = board.getBoundingClientRect();
        const x0 = br.left + el._x, y0 = br.top + el._y, w = CELL.w * S, h = CELL.h * S;
        return { left: x0 + w * 0.05, right: x0 + w * 0.94, top: y0 + h * 0.08, bottom: y0 + h * 0.88 };
    }

    // Bar HP di tengah atas layar: isi merah berkurang tiap hit, jejak putih menyusul pelan
    function buildBar() {
        if (barEl) return;
        barEl = document.createElement('div');
        barEl.id = 'boss-bar';
        barEl.className = 'hp-bar';
        barEl.innerHTML = '<span class="hb-name" data-i18n="boss.name">' + I18n.t('boss.name') + '</span>' +
            '<div class="hb-track"><i class="hb-lag"></i><i class="hb-fill"></i></div><span class="hb-num"></span>';
        board.appendChild(barEl);
        renderBar(true);
    }
    function renderBar(silent) {
        if (!barEl) return;
        const pct = (Math.max(0, hp) / BOSS_HP * 100) + '%';
        barEl.querySelector('.hb-fill').style.width = pct;
        barEl.querySelector('.hb-lag').style.width = pct;
        barEl.querySelector('.hb-num').textContent = hp + '/' + BOSS_HP;
        if (silent) return;
        barEl.classList.remove('hit'); void barEl.offsetWidth; barEl.classList.add('hit');
    }

    // Satu hit Zoltrak yang VALID (pemain sedang melompat). Hit ke-2 -> animasi kalah.
    function takeHit() {
        if (!el || defeated || (state !== 'hover' && state !== 'attack')) return false;
        hp = Math.max(0, hp - 1);
        hurtT = HURT_TIME;
        renderBar();
        if (hp <= 0) {
            if (typeof awardCoins === 'function') awardCoins(BOSS_REWARD, 'reward.boss');   // hadiah mengalahkan naga
            defeat();
            if (barEl) setTimeout(function () { barEl.classList.add('gone'); }, 900);
        }
        return true;
    }

    ///////////////// BOLA API /////////////////
    // Kecepatan player (px/detik, koordinat layar: y positif = turun). Di battle: gerak kiri-kanan dari Battle, naik-turun dari dinoVY.
    function playerVel() {
        const bx = (typeof Battle !== 'undefined' && Battle.drivesPlayer()) ? Battle.vx : 0;
        return { vx: bx || 0, vy: -(typeof dinoVY !== 'undefined' ? dinoVY : 0) };
    }
    function playerCenter() {
        const pr = dino.getBoundingClientRect();
        return { x: pr.left + pr.width * 0.5, y: pr.top + pr.height * 0.55 };
    }

    // Titik bidik: posisi player SAAT BOLA API TIBA (diperkirakan dari arah & kecepatan geraknya)
    function aimPoint(mx, my, v) {
        const c = playerCenter(), vel = playerVel();
        let t = 0;
        for (let i = 0; i < 4; i++) {
            const px = c.x + vel.vx * t * FIRE_LEAD_MUL, py = c.y + vel.vy * t * FIRE_LEAD_MUL;
            t = Math.min(FIRE_LEAD_MAX, Math.hypot(px - mx, py - my) / v);
        }
        const gy = H - GROUND_LINE - 30;
        return { x: c.x + vel.vx * t * FIRE_LEAD_MUL, y: Math.max(70, Math.min(gy, c.y + vel.vy * t * FIRE_LEAD_MUL)) };
    }

    function launchFireball() {
        if (!el) return;
        const S_f = S * FIRE_SCALE_REL;
        const mx = el._x + MOUTH.x * S, my = el._y + MOUTH.y * S;     // titik mulut di layar
        const v = raging() ? FIRE_SPEED_RAGE : FIRE_SPEED;

        const aim = aimPoint(mx, my, v);
        let ang = Math.atan2(aim.y - my, Math.max(60, mx - aim.x));   // sudut ke bawah (+) / ke atas (-), selalu menuju kiri
        ang = Math.max(-FIRE_MAX_ANGLE, Math.min(FIRE_MAX_ANGLE, ang));

        const e = document.createElement('div');
        e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:8;will-change:transform;' +
            'width:' + (FIRE.w * S_f) + 'px;height:' + (FIRE.h * S_f) + 'px;' +
            'background:url("' + IMG + 'boss_fireball.webp") 0 0/' + (FIRE.w * FIRE.n * S_f) + 'px ' + (FIRE.h * S_f) + 'px no-repeat;' +
            'transform-origin:' + (FIRE.ax * S_f) + 'px ' + (FIRE.ay * S_f) + 'px;';
        area.appendChild(e);
        const fb = { el: e, x: mx, y: my, vx: -Math.cos(ang) * v, vy: Math.sin(ang) * v, v: v, rot: -ang, sc: S_f, age: 0, kind: 'fireball', gw: FIRE.w * S_f, reflected: false };
        fb.rect = function () { return { left: fb.x, right: fb.x, top: fb.y, bottom: fb.y, width: 0, height: 0 }; };
        fireballs.push(fb);
        drawFireball(fb);
    }

    function drawFireball(fb) {
        const gs = Math.min(1, 0.35 + fb.age / 0.15 * 0.65);          // membesar dari mulut
        const fi = FIRE.seq[Math.floor(fb.age * FIRE.fps) % FIRE.seq.length];
        fb.el.style.backgroundPosition = (-fi * FIRE.w * fb.sc) + 'px 0px';
        fb.el.style.transform = 'translate3d(' + (fb.x - FIRE.ax * fb.sc).toFixed(1) + 'px,' + (fb.y - FIRE.ay * fb.sc).toFixed(1) +
            'px,0) rotate(' + fb.rot.toFixed(3) + 'rad) scale(' + gs.toFixed(3) + ')';
        fb.gs = gs;
    }

    function removeFireball(i) { fireballs[i].el.remove(); fireballs.splice(i, 1); }

    function circleHitsRect(cx, cy, r, b) {
        const nx = Math.max(b.left, Math.min(cx, b.right)), ny = Math.max(b.top, Math.min(cy, b.bottom));
        const dx = cx - nx, dy = cy - ny;
        return dx * dx + dy * dy <= r * r;
    }

    // Player terkena bola api (aturan sama seperti hitObstacle di script.js)
    function hitPlayer(fb, index) {
        loseHearts(DAMAGE_BIRD);
        flashDamage();
        if (hearts <= 0) { gameOver(fb); return; }     // show_explode() & hitAudio() di script.js mengenali kind 'fireball'
        spawnFx('fx_fireball', fb.rect(), 0.7, 1.5);
        playBoom();
        removeFireball(index);
        invulnTimer = INVULN_TIME;
        hurtT_player();
    }
    function hurtT_player() { hurtTimer = 0.35; }

    // Bola api membelok pelan mengikuti player selama FIRE_HOMING_TIME (selama belum melewati player)
    function homeToPlayer(fb, dt) {
        const c = playerCenter();
        if (fb.x < c.x - 30) return;
        const vel = playerVel();
        const tx = c.x + vel.vx * 0.18, ty = c.y + vel.vy * 0.18;
        const cur = Math.atan2(fb.vy, fb.vx), want = Math.atan2(ty - fb.y, tx - fb.x);
        let d = want - cur;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        const step = Math.max(-FIRE_TURN_RATE * dt, Math.min(FIRE_TURN_RATE * dt, d));
        const h = cur + step;
        fb.vx = Math.cos(h) * fb.v; fb.vy = Math.sin(h) * fb.v;
        fb.rot = h - Math.PI;
    }

    // Perfect Parry: bola api berbalik arah menuju naga
    function reflectFireball(fb) {
        fb.reflected = true; fb.age = 0; fb.v = REFLECT_SPEED;
        const h = Math.atan2(0, 1);
        fb.vx = Math.cos(h) * fb.v; fb.vy = 0; fb.rot = h - Math.PI;
        Parry.feedback(fb.x, fb.y, true, I18n.t('parry.reflect'));
    }

    function updateReflected(fb, i, dt) {
        const hb = getHitbox();
        if (!hb) { explosionAt(fb.x, fb.y, fb.sc * 0.9, false); removeFireball(i); return; }
        const tx = (hb.left + hb.right) / 2, ty = (hb.top + hb.bottom) / 2;
        const h = Math.atan2(ty - fb.y, tx - fb.x);
        fb.vx = Math.cos(h) * fb.v; fb.vy = Math.sin(h) * fb.v; fb.rot = h - Math.PI;
        fb.x += fb.vx * dt; fb.y += fb.vy * dt;
        drawFireball(fb);
        const R = FIRE_HIT_R * fb.sc * fb.gs;
        if (circleHitsRect(fb.x, fb.y, R, hb)) {
            explosionAt(fb.x, fb.y, fb.sc * 1.2, false);
            playBoom();
            shakeT = 0.25; shakeAmp = 6;
            removeFireball(i);
            takeHit();                                                // pantulan Perfect Parry = 1 damage ke naga
        }
    }

    function updateFireballs(dt) {
        const groundY = H - GROUND_LINE;
        for (let i = fireballs.length - 1; i >= 0; i--) {
            const fb = fireballs[i];
            fb.age += dt;
            if (fb.reflected) { updateReflected(fb, i, dt); continue; }
            if (fb.age < FIRE_HOMING_TIME && isMoving) homeToPlayer(fb, dt);
            fb.x += fb.vx * dt; fb.y += fb.vy * dt;
            drawFireball(fb);
            const R = FIRE_HIT_R * fb.sc * fb.gs;

            if (fb.x < -FIRE.w * fb.sc) { removeFireball(i); continue; }

            // PARRY: perisai menangkis. Tepat waktu (Perfect) = bola api dipantulkan ke naga.
            if (state !== 'dying' && state !== 'dead' && isMoving && typeof Parry !== 'undefined' && Parry.active && Parry.hitsCircle(fb.x, fb.y, R)) {
                if (Parry.isPerfect() && el) reflectFireball(fb);
                else {
                    Parry.feedback(fb.x, fb.y, false);
                    explosionAt(fb.x, fb.y, fb.sc * 0.7, false);
                    removeFireball(i);
                }
                continue;
            }

            if (state !== 'dying' && state !== 'dead' && invulnTimer <= 0 && isMoving) {
                const pr = getRect(dino, DINO_PAD);
                if (circleHitsRect(fb.x, fb.y, R, pr)) { hitPlayer(fb, i); if (!isMoving) return; continue; }
            }
            if (fb.y + R * 0.5 >= groundY) {                          // kena tanah: meledak, ledakan ikut bergeser bersama tanah
                explosionAt(fb.x, groundY - 46 * (fb.sc / 1.6), fb.sc * 0.95, true);
                playBoom();
                removeFireball(i);
            }
        }
    }

    ///////////////// KALAH: JATUH KE TANAH /////////////////
    // Dipanggil saat bos dikalahkan: naga jatuh dengan gravitasi, mendarat, berdebu, lalu ikut tergeser bersama tanah
    function defeat() {
        if (!spawned || state === 'dying' || state === 'dead' || defeated) return;
        defeated = true; state = 'dying';
        const k = S / 2.65;

        // bola api yang masih melayang ikut meledak
        for (let i = fireballs.length - 1; i >= 0; i--) { explosionAt(fireballs[i].x, fireballs[i].y, fireballs[i].sc * 0.9, false); removeFireball(i); }

        // naga pengganti: sprite jatuh, melanjutkan posisi kepala & dasar tubuh yang sekarang
        const f = curSheet === 'boss_fly' ? Math.max(0, curFrame) : 0;
        const bottomNow = el._y + FLY_BOTTOM[f] * S;
        dEl = document.createElement('div');
        dEl.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:6;will-change:transform,filter;' +
            'background-repeat:no-repeat;width:' + (DEATH.w * S) + 'px;height:' + (DEATH.h * S) + 'px;' +
            'transform-origin:' + (DEATH.ax * S) + 'px ' + (DEATH.ay * S) + 'px;filter:brightness(2.4) saturate(.6);';
        area.appendChild(dEl);
        el.style.display = 'none';
        death = { sx: el._x + CELL.ax * S, by: bottomNow, vx: -70 * k, vy: FALL_KICK * k, t: 0, landed: false, landT: 0, frame: -1 };
        setFrame(dEl, 'boss_death', DEATH.n, DEATH.w, DEATH.h, 0, S);
        drawDeath();

        // ledakan kecil di badan saat terkena pukulan terakhir
        const bx = el._x + CELL.w * S * 0.42, by = el._y + CELL.h * S * 0.5;
        explosionAt(bx, by, S * 0.8, false, 0);
        explosionAt(bx - 90 * k, by + 25 * k, S * 0.55, false, 0.16);
        explosionAt(bx + 80 * k, by - 20 * k, S * 0.6, false, 0.3);
        playBoom();
    }

    function drawDeath() {
        const d = death, k = S / 2.65;
        let rot = d.landed ? Math.max(0, 8 * (1 - d.landT / 0.2)) : Math.min(1, d.t / 0.7) * 8;     // hidung sedikit turun lalu rata saat mendarat
        dEl.style.transform = 'translate3d(' + (d.sx - DEATH.ax * S).toFixed(1) + 'px,' + (d.by - DEATH.ay * S).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
    }

    function touchDown() {
        const k = S / 2.65, d = death;
        d.landed = true; d.landT = 0;
        const gy = H - DEATH_GROUND;
        // debu: gumpalan di depan + awan panjang di belakang, keduanya ikut tergeser oleh tanah
        addFx({ sheet: 'boss_dust', cw: DUST.w, ch: DUST.h, n: DUST.n, cx: d.sx + 120 * k, cy: gy + 6, ax: DUST.w / 2, ay: DUST.h,
                sc: S * 0.62, dur: 1.0, scroll: true, fade: true, frames: [1], grow: 0.35, rise: 14 });
        addFx({ sheet: 'boss_dust', cw: DUST.w, ch: DUST.h, n: DUST.n, cx: d.sx + 330 * k, cy: gy + 8, ax: DUST.w / 2, ay: DUST.h,
                sc: S * 0.72, dur: 1.3, scroll: true, fade: true, frames: [0], grow: 0.3, rise: 8, delay: 0.08 });
        playBoom();
        shakeT = 0.4; shakeAmp = 9 * k;
    }

    // Urutan frame jatuh: 0 menukik, 1 menahan jatuh, 2 menyentuh tanah, 3 mendarat, 4..8 menurunkan badan sampai tergeletak
    function deathFrame() {
        const d = death;
        if (!d.landed) return d.t < 0.34 ? 0 : 1;
        const L = d.landT;
        if (L < 0.14) return 2;
        if (L < 0.30) return 3;
        return Math.min(8, 4 + Math.floor((L - 0.30) / 0.17));
    }

    function updateDeath(dt) {
        const d = death, k = S / 2.65;
        d.t += dt;
        if (d.t > 0.14 && dEl.style.filter) dEl.style.filter = '';          // kilatan putih saat terkena

        if (!d.landed) {
            d.vy += FALL_GRAVITY * k * dt;
            d.by += d.vy * dt;
            d.sx += d.vx * dt;
            const gy = H - DEATH_GROUND;
            if (d.by >= gy) { d.by = gy; touchDown(); }
        } else {
            d.landT += dt;
            d.vx += (-speed - d.vx) * Math.min(1, FRICTION * dt);           // pelan-pelan ikut laju tanah
            d.sx += d.vx * dt;
        }
        const fi = deathFrame();
        if (fi !== d.frame) { setFrame(dEl, 'boss_death', DEATH.n, DEATH.w, DEATH.h, fi, S); d.frame = fi; }
        drawDeath();

        if (typeof Battle !== 'undefined' && Battle.holdsWorld()) {
            // BATTLE MODE: dunia berhenti, bangkai tidak keluar layar sendiri. Setelah animasi jatuh selesai
            // + jeda singkat, bangkai memudar lalu dihapus, baru endless running dilanjutkan.
            if (d.landed && d.landT >= DEATH_DONE_AT) {
                d.fade = (d.fade || 0) + dt;
                dEl.style.opacity = String(Math.max(0, 1 - d.fade / DEATH_FADE));
                if (d.fade >= DEATH_FADE) finishDeath();
            }
        } else if (d.sx + DEATH.w * S < -60) {                               // bangkai sudah keluar layar
            finishDeath();
        }
    }

    // Bangkai & bos benar-benar hilang: tidak ada sisa animasi / hitbox. Battle Mode boleh berakhir.
    function finishDeath() {
        if (dEl) { dEl.remove(); dEl = null; }
        death = null; state = 'dead';
        if (el) { el.remove(); el = null; }
        if (typeof Battle !== 'undefined') Battle.foeDown('boss');
    }

    function updateShake(dt) {
        if (shakeT <= 0) return;
        shakeT -= dt;
        if (shakeT <= 0) { area.style.transform = ''; return; }
        const a = shakeAmp * (shakeT / 0.4);
        area.style.transform = 'translate(' + ((Math.random() - 0.5) * 2 * a).toFixed(1) + 'px,' + ((Math.random() - 0.5) * 2 * a).toFixed(1) + 'px)';
    }

    ///////////////// UPDATE (dipanggil dari loop() di script.js) /////////////////
    function update(dt) {
        updateFx(dt);
        updateShake(dt);
        if (hurtT > 0) hurtT = Math.max(0, hurtT - dt);

        if (state === 'idle') {
            if (!spawned && !defeated) {
                const busy = (typeof Battle !== 'undefined') && Battle.isBusy();   // saat battle lain berlangsung: tunggu
                if (!busy) playTime += dt;
                if (playTime >= SPAWN_AFTER && !busy) spawn();
            }
            return;
        }
        if (state === 'dead') { updateFireballs(dt); return; }
        if (state === 'dying') { updateFireballs(dt); if (death) updateDeath(dt); return; }

        t += dt; flapT += dt; stateT += dt;

        if (state === 'enter') {
            const p = Math.min(1, stateT / ENTER_TIME), e = easeOutCubic(p);
            headX = lerp(W + 100, hoverX, e);
            headY = lerp(hoverY - 40, hoverY, e);
            render(e);
            if (p >= 1) { state = 'hover'; stateT = 0; }
        } else if (state === 'hover') {
            headX = hoverX; headY = hoverY;
            nextAttack -= dt;
            if (nextAttack <= 0) { state = 'attack'; stateT = 0; launched = false; }
            tickSecondShot(dt);
            render(1);
        } else if (state === 'attack') {
            headX = hoverX; headY = hoverY;
            render(1);
            if (!launched && stateT >= ATK_LAUNCH_AT) {
                launched = true; launchFireball();
                if (raging()) secondShotT = RAGE_SECOND_SHOT;               // mengamuk: 2 bola api beruntun, tiap bola membidik ulang
            }
            tickSecondShot(dt);
            if (stateT >= ATK_END) { state = 'hover'; stateT = 0; nextAttack = rand(ATTACK_MIN, ATTACK_MAX) * (raging() ? RAGE_CD_MUL : 1); curSheet = ''; }
        }
        updateFireballs(dt);
    }

    ///////////////// INIT & DEBUG /////////////////
    function init() {
        const m = /[?&]boss=([0-9.]*)/.exec(location.search);
        if (m) { debug = true; SPAWN_AFTER = m[1] === '' ? 5 : parseFloat(m[1]); }
        preload();
        window.addEventListener('resize', function () { if (spawned) layout(); });
        if (debug) {
            window.addEventListener('keydown', function (e) {
                if (e.repeat) return;
                if (e.code === 'KeyB' && state === 'idle' && !spawned) spawn();
                else if (e.code === 'KeyK') defeat();
            });
        }
    }

    return { init: init, update: update, defeat: defeat, spawn: spawn, getHitbox: getHitbox, takeHit: takeHit,
             get hp() { return hp; },
             get state() { return state; }, isActive: function () { return state !== 'idle' && state !== 'dead'; } };
})();

////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: beast.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
////////// NAMELESS BEAST: ROAR SHOCKWAVE //////
///////////////////////////////////////////////
// Dimuat SETELAH script.js, potion.js, boss.js (lihat index.html).
// Memakai variabel global script.js: area, board, dino, obstacles, speed, applyStun(), dll.
//
// Isi:
//   1. Spawn: 10% dari tiap rintangan baru menjadi Nameless Beast (Beast.trySpawn dipanggil dari spawnObstacle)
//      Tinggi beast = 3x tinggi rintangan biasa (tong = 90px). Hanya 1 beast di layar, tidak muncul saat bos naga aktif.
//   2. Alur: masuk dari kanan -> BERHENTI -> ngaungan (buka mulut, tubuh & surai bergetar)
//      -> Roar Shockwave (cincin energi ungu/putih/biru membesar ke segala arah) -> ulang terus
//      sampai beast DIKALAHKAN dengan Zoltrak (beast tidak pernah pergi / mati sendiri).
//   3. Shockwave: tong & burung yang tersentuh cincin langsung hancur (1x per objek, animasi bawaan masing-masing).
//      Player yang tersentuh cincin stun 0,5 detik (kebal jika Purple Potion aktif). Roar yang kena juga mengurangi 1 hati.
//   4. Beast (miniboss) kalah dengan BEAST_HP (3) tembakan Zoltrak (potion.js memanggil Beast.getHitbox() & Beast.takeHit()).
//      Bar HP-nya tampil di tengah atas layar. Jika dikalahkan saat ngaungan, serangan dibatalkan.
//
// TEST CEPAT: buka game dengan  index.html?beast=3  (beast muncul 3 detik setelah game mulai)
//   tombol N = munculkan beast sekarang, M = kalahkan beast

const Beast = (function () {
    ///////////////// KONFIGURASI /////////////////
    const IMG = 'images/beast/';
    let SPAWN_CHANCE = 0.05;         // peluang tiap rintangan baru menjadi beast
    const SIZE_MULT = 3;             // tinggi beast = 3x tinggi rintangan biasa
    const REF_OBSTACLE_H = 90;       // tinggi tong di layar, px
    const MAX_H_FRACTION = 0.5;      // beast tidak boleh lebih tinggi dari sekian bagian layar
    const GROUND_LINE = 58;          // tinggi telapak kaki dari dasar layar

    const ENTER_TIME = 1.3;          // detik: berlari masuk dari kanan
    const WALK_FPS = 12;
    const FIRST_WAIT = 0.9;          // diam sebelum serangan pertama
    const NEXT_WAIT = 2.6;           // diam antar serangan (jeda total antar gelombang = ini + sekitar 1,8 dtk animasi)

    const WINDUP = [0.18, 0.22, 0.3];      // lama tiap pose bersiap (3 pose)
    const ROAR_TOTAL = 1.1;          // lama fase ngaungan
    const ROAR_FLICKER = 0.14;       // busur suara berkedip tiap sekian detik
    const RELEASE_AT = 0.85;         // detik ke berapa (dalam fase ngaungan) gelombang dilepas
    const DIE_LYING = 0.13, DIE_DISSOLVE = 0.1;   // detik per frame: roboh, lalu jadi serpihan sihir

    const WAVE_DUR = 0.95;           // lama gelombang membesar
    const WAVE_BAND = 38;            // setengah tebal pita tumbukan gelombang (px)
    const WAVE_MIN_R = 380;          // jangkauan minimum
    const WAVE_REACH = 150;          // jangkauan lebih dari posisi player (supaya pasti mengenai di tanah)
    const STUN_TIME = 0.5;           // detik stun pada player
    const BEAST_HP = 5;              // jumlah tembakan Zoltrak untuk mengalahkan beast (miniboss)
    const BEAST_REWARD = 100;        // koin hadiah saat beast kalah

    ///////////////// DATA SPRITE (dari nameless_Monster.webp) /////////////////
    // ax/by = titik jangkar (kepala, telapak kaki) di dalam tiap sel, supaya posisi tetap sama antar animasi
    const SHEETS = {
        move: { src: 'beast_move', w: 373, h: 258, n: 9,  ax: 40,  by: 255 },   // 0-8 siklus lari
        roar: { src: 'beast_roar', w: 536, h: 251, n: 6,  ax: 178, by: 248 },   // 0-1 langkah, 2 berdiri, 3 mulut terbuka, 4-5 ngaungan
        die:  { src: 'beast_die',  w: 366, h: 170, n: 11, ax: 42,  by: 160 }    // 0-3 roboh, 4-10 jadi serpihan sihir
    };
    const BODY_H = 248;              // tinggi beast pada sprite (px), dasar perhitungan skala
    const HIT = { left: 38, right: 206, top: 240 };   // kotak badan untuk Zoltrak (relatif jangkar, px sprite)
    const CHEST = { dx: 111, dy: 124 };               // titik asal gelombang (dada), relatif jangkar kepala
    const RING = { src: 'shock_ring.webp', size: 768, crest: 150 };           // cincin energi (crest = jari-jari pita terang)

    ///////////////// STATE /////////////////
    let state = 'idle';              // idle | enter | stand | windup | roar | dying
    let W = 0, H = 0, S = 1.6;
    let anchorX = 0, standX = 0, feetY = 0;
    let el = null, stateT = 0, clockT = 0, attacks = 0, waitT = 0, released = false;
    let flashT = 0;
    let hp = BEAST_HP, barEl = null;
    let playTime = 0, debug = false, debugAt = -1, debugDone = false;
    let canvas = null, ctx = null, cw = 0, ch = 0;
    let imgRing = null, ringReady = false;
    let shakeT = 0, shakeAmp = 0;
    const waves = [];
    const parts = [];

    const rand = function (a, b) { return Math.random() * (b - a) + a; };
    const easeOutCubic = function (p) { return 1 - Math.pow(1 - p, 3); };
    const lerp = function (a, b, p) { return a + (b - a) * p; };

    ///////////////// AUDIO /////////////////
    const a_roar = new Audio('audio/beast_roar.wav');
    const a_wave = new Audio('audio/beast_wave.wav');
    const audios = [a_roar, a_wave];
    function play(a) { try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    function setMuted(m) { audios.forEach(function (a) { a.muted = !!m; }); }
    function setVolume(v) { audios.forEach(function (a) { a.volume = v; }); }
    try { if (typeof Lobby !== 'undefined') setVolume(Lobby.getSfxVol() / 100); } catch (e) {}

    ///////////////// LAYOUT /////////////////
    function areaPoint(r) { const a = area.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top }; }

    function layout() {
        W = area.clientWidth || window.innerWidth;
        H = area.clientHeight || window.innerHeight;
        const targetH = Math.min(SIZE_MULT * REF_OBSTACLE_H, MAX_H_FRACTION * H);
        S = Math.round(targetH / BODY_H * 100) / 100;
        feetY = H - GROUND_LINE;
        const dr = dino.getBoundingClientRect(), ar = area.getBoundingClientRect();
        const pcx = dr.left - ar.left + dr.width / 2;
        const m = SHEETS.move;
        // berhenti di tengah layar, tapi seluruh tubuh (termasuk ekor) tetap terlihat
        standX = Math.min(pcx + 0.40 * W, W - (m.w - m.ax - 30) * S);
        standX = Math.max(standX, pcx + 260);
        if (cw !== W || ch !== H) resizeCanvas();
    }

    function resizeCanvas() {
        if (!canvas) return;
        cw = W; ch = H;
        canvas.width = cw; canvas.height = ch;
        canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    }

    // titik asal gelombang: dada beast
    function origin() { return { x: anchorX + CHEST.dx * S, y: feetY - CHEST.dy * S }; }

    ///////////////// SPRITE /////////////////
    function setFrame(sheetName, i) {
        const sh = SHEETS[sheetName];
        if (el._sheet !== sheetName) {
            el.style.width = (sh.w * S) + 'px';
            el.style.height = (sh.h * S) + 'px';
            el.style.backgroundImage = 'url("' + IMG + sh.src + '.webp")';
            el.style.backgroundSize = (sh.w * sh.n * S) + 'px ' + (sh.h * S) + 'px';
            el.style.transformOrigin = (sh.ax * S) + 'px ' + (sh.by * S) + 'px';
            el._sheet = sheetName;
        }
        el.style.backgroundPosition = (-i * sh.w * S) + 'px 0px';
        el._cur = sh;
    }

    // jx/jy = getaran (px), rot = derajat, sy = skala vertikal (nafas / getar surai)
    function place(jx, jy, rot, sy) {
        const sh = el._cur;
        const x = anchorX - sh.ax * S + (jx || 0), y = feetY - sh.by * S + (jy || 0);
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (rot || 0).toFixed(2) + 'deg) scale(1,' + (sy || 1).toFixed(3) + ')';
    }

    function createEl() {
        el = document.createElement('div');
        el.id = 'nameless-beast';
        el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;will-change:transform;background-repeat:no-repeat;';
        el._sheet = '';
        area.insertBefore(el, dino.nextSibling);    // di belakang rintangan, di depan background
    }

    ///////////////// HITBOX (untuk Zoltrak, koordinat client) /////////////////
    function getHitbox() {
        if (!el || state === 'idle' || state === 'dying') return null;
        const ar = area.getBoundingClientRect();
        return {
            left: ar.left + anchorX - HIT.left * S, right: ar.left + anchorX + HIT.right * S,
            top: ar.top + feetY - HIT.top * S, bottom: ar.top + feetY
        };
    }

    ///////////////// BAR HP (tengah atas layar) /////////////////
    function buildBar() {
        if (barEl) return;
        barEl = document.createElement('div');
        barEl.id = 'beast-bar';
        barEl.className = 'hp-bar beast';
        barEl.innerHTML = '<span class="hb-name" data-i18n="beast.name">' + I18n.t('beast.name') + '</span>' +
            '<div class="hb-track"><i class="hb-lag"></i><i class="hb-fill"></i></div><span class="hb-num"></span>';
        const bossBar = document.getElementById('boss-bar');
        if (bossBar && !bossBar.classList.contains('gone')) barEl.classList.add('stack');   // bos naga juga tampil: turun satu baris
        board.appendChild(barEl);
        renderBar(true);
    }
    function renderBar(silent) {
        if (!barEl) return;
        const pct = (Math.max(0, hp) / BEAST_HP * 100) + '%';
        barEl.querySelector('.hb-fill').style.width = pct;
        barEl.querySelector('.hb-lag').style.width = pct;
        barEl.querySelector('.hb-num').textContent = hp + '/' + BEAST_HP;
        if (silent) return;
        barEl.classList.remove('hit'); void barEl.offsetWidth; barEl.classList.add('hit');
    }
    function removeBar() { if (barEl) { barEl.remove(); barEl = null; } }

    // Satu tembakan Zoltrak kena. HP berkurang; baru roboh saat HP habis.
    function takeHit() {
        if (state === 'idle' || state === 'dying') return false;
        hp = Math.max(0, hp - 1);
        renderBar();
        const o = origin();
        if (hp > 0) {                                       // masih hidup: kilat putih + percikan, serangan tetap berjalan
            flashT = 0.14;
            burst(o.x, o.y, 20, ['#ffffff', '#d9c8ff', '#9b7bff', '#7fc4ff']);
            shakeT = 0.2; shakeAmp = 3;
            return true;
        }
        try { a_roar.pause(); } catch (e) {}
        released = true;                                    // serangan yang belum dilepas dibatalkan
        if (typeof awardCoins === 'function') awardCoins(BEAST_REWARD, 'reward.beast');   // hadiah mengalahkan beast
        burst(o.x, o.y, 46, ['#ffffff', '#d9c8ff', '#9b7bff', '#7fc4ff']);
        state = 'dying'; stateT = 0; flashT = 0.14;
        if (barEl) barEl.classList.add('gone');
        return true;
    }

    ///////////////// SPAWN /////////////////
    function trySpawn() {
        if (state !== 'idle') return false;
        if (typeof Boss !== 'undefined' && Boss.isActive()) return false;
        if (typeof Battle !== 'undefined' && !Battle.canStart()) return false;
        if (Math.random() >= SPAWN_CHANCE) return false;
        spawn();
        return true;
    }

    function spawn() {
        if (state !== 'idle') return;
        layout();
        if (!el) createEl();
        el.style.opacity = '1'; el.style.filter = '';
        attacks = 0; released = true; stateT = 0; clockT = 0;
        hp = BEAST_HP; removeBar(); buildBar();
        anchorX = W + SHEETS.move.ax * S + 30;              // kepala tepat di luar layar kanan
        state = 'enter';
        setFrame('move', 0); place();
        if (typeof Battle !== 'undefined') Battle.begin('beast');   // BATTLE MODE: dunia berhenti, kontrol manual
    }

    function remove() {
        removeBar();
        if (el) { el.remove(); el = null; }
        state = 'idle';
        if (typeof Battle !== 'undefined') Battle.foeDown('beast');   // animasi mati selesai: Battle Mode boleh berakhir
    }

    ///////////////// SERANGAN: ROAR SHOCKWAVE /////////////////
    function startAttack() {
        attacks++;
        state = 'windup'; stateT = 0; released = false;
    }

    function releaseWave() {
        released = true;
        const o = origin();
        const dr = dino.getBoundingClientRect(), ar = area.getBoundingClientRect();
        const px = dr.left - ar.left + dr.width / 2;
        const py = feetY - (dr.height * 0.5);                       // titik tengah player saat di tanah
        const rMax = Math.max(WAVE_MIN_R, Math.hypot(o.x - px, o.y - py) + WAVE_REACH);
        waves.push({ x: o.x, y: o.y, t: 0, r: 0, prevR: 0, rMax: rMax, hitPlayer: false, rot: rand(0, 6.283), seed: rand(0, 100) });
        play(a_wave);
        shakeT = 0.4; shakeAmp = 6;
        burst(o.x, o.y, 34, ['#ffffff', '#d9c8ff', '#9b7bff', '#7fc4ff'], 1.4);
    }

    // jarak terdekat & terjauh dari titik (ox,oy) ke sebuah persegi
    function rectDist(ox, oy, L, T, R, B) {
        const nx = Math.max(L, Math.min(ox, R)), ny = Math.max(T, Math.min(oy, B));
        const dmin = Math.hypot(ox - nx, oy - ny);
        const dmax = Math.max(Math.hypot(ox - L, oy - T), Math.hypot(ox - R, oy - T), Math.hypot(ox - L, oy - B), Math.hypot(ox - R, oy - B));
        return [dmin, dmax];
    }

    // Roar kena player = 1 hati (kebal saat Purple Potion / masa kebal setelah terkena).
    function roarDamage(dr) {
        if (invulnTimer > 0) return;
        loseHearts(1);
        flashDamage();
        if (hearts <= 0) {
            // objek tiruan agar gameOver() bisa menampilkan ledakan di posisi player
            gameOver({ kind: 'fireball', el: { style: {} }, rect: function () { return dr; } });
            return;
        }
        invulnTimer = INVULN_TIME;
        hurtTimer = 0.35;
    }

    function updateWaves(dt) {
        for (let i = waves.length - 1; i >= 0; i--) {
            const w = waves[i];
            w.t += dt;
            const p = Math.min(1, w.t / WAVE_DUR);
            w.prevR = w.r;
            w.r = w.rMax * (1 - Math.pow(1 - p, 2.2));              // membesar cepat lalu melambat (smooth)
            const r0 = w.prevR - WAVE_BAND, r1 = w.r + WAVE_BAND;   // hanya aktif saat PITA gelombang menyentuh

            // --- objek: tong & burung langsung hancur (sekali saja) ---
            const ar = area.getBoundingClientRect();
            obstacles.slice().forEach(function (o) {
                if (o._swHit) return;
                const r = o.el.getBoundingClientRect();
                const d = rectDist(w.x, w.y, r.left - ar.left, r.top - ar.top, r.right - ar.left, r.bottom - ar.top);
                if (d[0] <= r1 && d[1] >= r0) {
                    o._swHit = true;
                    burst(r.left - ar.left + r.width / 2, r.top - ar.top + r.height / 2, 16, ['#ffffff', '#c9b4ff', '#8f72ff']);
                    if (typeof Potions !== 'undefined' && Potions.destroyObstacle) Potions.destroyObstacle(o);
                    else { const k = obstacles.indexOf(o); if (k >= 0) obstacles.splice(k, 1); o.el.remove(); }
                }
            });

            // --- player: stun 0,5 detik (tanpa damage HP) ---
            if (!w.hitPlayer && typeof playerDead !== 'undefined' && !playerDead) {
                const dr = dino.getBoundingClientRect();
                const sx = dr.width * 0.22, sy = dr.height * 0.15;
                const d = rectDist(w.x, w.y, dr.left - ar.left + sx, dr.top - ar.top + sy, dr.right - ar.left - sx, dr.bottom - ar.top - sy);
                if (d[0] <= r1 && d[1] >= r0) {
                    w.hitPlayer = true;
                    const hx = dr.left - ar.left + dr.width / 2, hy = dr.top - ar.top - 6;
                    if (typeof Parry !== 'undefined' && Parry.active) {          // PARRY: gelombang ditangkis, tanpa stun & tanpa damage
                        Parry.feedback(hx, hy + 30, Parry.isPerfect());
                        burst(hx, hy + 30, 14, ['#ffe27a', '#ffffff', '#fff3a6']);
                    } else if (applyStun(STUN_TIME)) {
                        floatText(hx, hy, I18n.t('beast.stun'), '#ffe27a');
                        burst(hx, hy + 30, 14, ['#ffe27a', '#ffffff', '#c9b4ff']);
                        roarDamage(dr);                                          // tiap roar yang kena = 1 hati
                    } else {
                        floatText(hx, hy, I18n.t('pt.immune'), '#d9a8ff');      // Purple Potion: kebal stun
                    }
                }
            }

            // --- partikel di pita gelombang ---
            const n = Math.min(10, Math.floor(dt * 420 * (1 - p * 0.7) + Math.random()));
            for (let k = 0; k < n && parts.length < 420; k++) {
                const a = rand(0, 6.283), rr = w.r + rand(-WAVE_BAND, WAVE_BAND * 0.6);
                const x = w.x + Math.cos(a) * rr, y = w.y + Math.sin(a) * rr;
                if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
                const sp = rand(30, 140);
                parts.push({ x: x, y: y, vx: Math.cos(a) * sp + rand(-30, 30), vy: Math.sin(a) * sp + rand(-50, 10),
                    life: rand(0.35, 0.75), max: 0.75, size: rand(1.5, 3.6),
                    c: ['#ffffff', '#d9c8ff', '#a98bff', '#7fc4ff'][Math.floor(rand(0, 4))] });
            }
            if (p >= 1) waves.splice(i, 1);
        }
    }

    function burst(x, y, n, cols, power) {
        const pw = power || 1;
        for (let i = 0; i < n && parts.length < 480; i++) {
            const a = rand(0, 6.283), sp = rand(60, 320) * pw;
            parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: rand(0.35, 0.8), max: 0.8,
                size: rand(2, 4.5), c: cols[Math.floor(rand(0, cols.length))] });
        }
    }

    function floatText(x, y, txt, color) {
        const d = document.createElement('div');
        d.className = 'pt-float';
        d.textContent = txt;
        d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.color = color;
        area.appendChild(d);
        setTimeout(function () { d.remove(); }, 1200);
    }

    ///////////////// GAMBAR (canvas) /////////////////
    function wobblePath(cx, cy, r, amp, ph, t) {
        const N = 96;
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
            const th = i / N * 6.2832;
            const rr = r + amp * (Math.sin(th * 3 + ph + t * 9) + 0.6 * Math.sin(th * 7 - ph * 1.7 + t * 14) + 0.4 * Math.sin(th * 13 + ph * 0.6 - t * 20));
            const x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr;
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.closePath();
    }

    function annulusClip(x, y, rOut, rIn) {
        ctx.beginPath();
        ctx.arc(x, y, rOut, 0, 6.2832);
        ctx.arc(x, y, Math.max(1, rIn), 0, 6.2832, true);
        ctx.clip('evenodd');
    }

    function drawWave(w) {
        const p = Math.min(1, w.t / WAVE_DUR), r = w.r;
        const a = Math.min(1, w.t / 0.07) * (p < 0.7 ? 1 : Math.max(0, 1 - (p - 0.7) / 0.3));
        if (r < 6 || a <= 0.01) return;

        // kilatan awal di titik asal
        const f = Math.max(0, 1 - w.t / 0.32);
        if (f > 0) {
            const g = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, 230);
            g.addColorStop(0, 'rgba(255,255,255,' + (0.85 * f) + ')');
            g.addColorStop(0.35, 'rgba(190,150,255,' + (0.5 * f) + ')');
            g.addColorStop(1, 'rgba(120,160,255,0)');
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = g;
            ctx.fillRect(w.x - 230, w.y - 230, 460, 460);
        }

        // cincin sprite (pita setebal T mengikuti gelombang, tidak memenuhi layar)
        if (ringReady) {
            const s = r / RING.crest, T = Math.max(70, Math.min(170, r * 0.38)), half = RING.size / 2 * s;
            const layers = [[1.0, 0.3], [0.64, 0.38], [0.34, 0.46]];
            ctx.globalCompositeOperation = 'source-over';
            layers.forEach(function (L) {
                ctx.save();
                annulusClip(w.x, w.y, r + T * L[0] / 2, r - T * L[0] / 2);
                ctx.globalAlpha = a * L[1];
                ctx.translate(w.x, w.y); ctx.rotate(w.rot + w.t * 0.35);
                ctx.drawImage(imgRing, -half, -half, half * 2, half * 2);
                ctx.restore();
            });
            ctx.globalCompositeOperation = 'lighter';           // lapisan cahaya: inti ring jadi putih-ungu
            [layers[1], layers[2]].forEach(function (L) {
                ctx.save();
                annulusClip(w.x, w.y, r + T * L[0] / 2, r - T * L[0] / 2);
                ctx.globalAlpha = a * 0.45;
                ctx.translate(w.x, w.y); ctx.rotate(w.rot * 0.6 - w.t * 0.5);
                ctx.drawImage(imgRing, -half, -half, half * 2, half * 2);
                ctx.restore();
            });
        }

        // garis distorsi energi: cincin bergelombang putih / ungu / biru
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineJoin = 'round';
        const rings = [
            [r + 16, 7, 5, '#5aa8ff', 5, 0.35], [r - 8, 6, 9, '#a07cff', 7, 0.5],
            [r, 4, 3, '#f1e9ff', 2.5, 0.95], [r * 0.8, 3, 6, '#c9b4ff', 2, 0.4]
        ];
        rings.forEach(function (R, idx) {
            wobblePath(w.x, w.y, R[0], R[1], w.seed + idx * 1.3, w.t);
            ctx.globalAlpha = a * R[5];
            ctx.strokeStyle = R[3]; ctx.lineWidth = R[4] * (1 + (1 - p) * 0.8);
            ctx.stroke();
        });
        ctx.globalAlpha = 1;
    }

    function drawParts(dt) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = parts.length - 1; i >= 0; i--) {
            const q = parts[i];
            q.life -= dt;
            if (q.life <= 0) { parts.splice(i, 1); continue; }
            q.vx *= (1 - 1.6 * dt); q.vy *= (1 - 1.6 * dt);
            q.x += q.vx * dt; q.y += q.vy * dt;
            const k = q.life / q.max;
            ctx.globalAlpha = Math.min(1, k * 1.4);
            ctx.fillStyle = q.c;
            const s = q.size * (0.5 + k * 0.7);
            ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
    }

    let dirty = false;
    function draw(dt) {
        if (!ctx) return;
        if (!waves.length && !parts.length) {
            if (dirty) { ctx.clearRect(0, 0, cw, ch); dirty = false; }
            return;
        }
        ctx.clearRect(0, 0, cw, ch);
        dirty = true;
        waves.forEach(drawWave);
        drawParts(dt);
        ctx.globalCompositeOperation = 'source-over';
    }

    function updateShake(dt) {
        if (shakeT <= 0) return;
        shakeT -= dt;
        if (shakeT <= 0) { area.style.transform = ''; return; }
        const a = shakeAmp * (shakeT / 0.4);
        area.style.transform = 'translate(' + ((Math.random() - 0.5) * 2 * a).toFixed(1) + 'px,' + ((Math.random() - 0.5) * 2 * a).toFixed(1) + 'px)';
    }

    ///////////////// UPDATE (dipanggil dari loop() di script.js) /////////////////
    function update(dt) {
        if (debug && !debugDone && state === 'idle') {
            playTime += dt;
            if (playTime >= debugAt && (typeof Battle === 'undefined' || Battle.canStart())) { debugDone = true; spawn(); }
        }
        updateWaves(dt);
        updateShake(dt);
        draw(dt);
        if (flashT > 0) {
            flashT -= dt;
            if (el) el.style.filter = flashT > 0 ? 'brightness(3.2) saturate(.3)' : '';
        }
        if (state === 'idle' || !el) return;

        stateT += dt; clockT += dt;

        if (state === 'enter') {
            const p = Math.min(1, stateT / ENTER_TIME);
            anchorX = lerp(W + SHEETS.move.ax * S + 30, standX, easeOutCubic(p));
            setFrame('move', Math.floor(clockT * WALK_FPS) % SHEETS.move.n);
            place(0, 0);
            if (p >= 1) { state = 'stand'; stateT = 0; waitT = attacks === 0 ? FIRST_WAIT : NEXT_WAIT; }
        } else if (state === 'stand') {
            // BERHENTI: berdiri diam, bernapas pelan
            anchorX = standX;
            setFrame('roar', 2);                       // pose berdiri tegak
            place(0, 0, 0, 1 + Math.sin(clockT * 3) * 0.008);
            if (stateT >= waitT) startAttack();
        } else if (state === 'windup') {
            // bersiap: jongkok (1) -> bangkit (2) -> mulut terbuka (3), tubuh mulai bergetar
            anchorX = standX;
            const total = WINDUP[0] + WINDUP[1] + WINDUP[2];
            const f = stateT < WINDUP[0] ? 1 : (stateT < WINDUP[0] + WINDUP[1] ? 2 : 3);
            const k = Math.min(1, stateT / total);
            setFrame('roar', f);
            place((Math.random() - 0.5) * 2 * (1 + 2 * k), 0, (Math.random() - 0.5) * 0.6 * k, 1 + (Math.random() - 0.5) * 0.02 * k);
            if (stateT >= total) { state = 'roar'; stateT = 0; play(a_roar); }
        } else if (state === 'roar') {
            anchorX = standX;
            // busur suara berkedip (pose 4 = dengan busur, pose 5 = tanpa busur)
            setFrame('roar', 4 + (Math.floor(stateT / ROAR_FLICKER) % 2));
            // tubuh & surai bergetar mengikuti suara ngaungan
            const amp = 4 + 2.5 * Math.sin(stateT * 40);
            place((Math.random() - 0.5) * 2 * amp, (Math.random() - 0.5) * amp, Math.sin(stateT * 52) * 0.9, 1 + Math.sin(stateT * 46) * 0.03);
            if (!released && stateT >= RELEASE_AT) releaseWave();
            if (stateT >= ROAR_TOTAL) { state = 'stand'; stateT = 0; clockT = 0; waitT = NEXT_WAIT; }
        } else if (state === 'dying') {
            // dikalahkan Zoltrak: roboh (4 frame), lalu jadi serpihan sihir (7 frame)
            const lyingT = 4 * DIE_LYING, total = lyingT + 7 * DIE_DISSOLVE;
            const f = stateT < lyingT ? Math.floor(stateT / DIE_LYING) : 4 + Math.min(6, Math.floor((stateT - lyingT) / DIE_DISSOLVE));
            setFrame('die', f);
            place();
            el.style.opacity = stateT > total - 0.15 ? String(Math.max(0, (total - stateT) / 0.15)) : '1';
            if (stateT >= total) remove();
        }
    }

    ///////////////// INIT /////////////////
    function init() {
        const m = /[?&]beast=([0-9.]*)/.exec(location.search);
        if (m) { debug = true; debugAt = m[1] === '' ? 3 : parseFloat(m[1]); }
        imgRing = new Image();
        imgRing.onload = function () { ringReady = true; };
        imgRing.src = IMG + RING.src;
        ['beast_move', 'beast_roar', 'beast_die'].forEach(function (n) {
            const im = new Image(); im.src = IMG + n + '.webp';
            if (im.decode) im.decode().catch(function () {});
        });
        canvas = document.createElement('canvas');
        canvas.id = 'beast-fx';
        area.appendChild(canvas);
        ctx = canvas.getContext('2d');
        layout();
        resizeCanvas();
        window.addEventListener('resize', function () { layout(); if (el) { el._sheet = ''; } });
        if (debug) {
            window.addEventListener('keydown', function (e) {
                if (e.repeat) return;
                if (e.code === 'KeyN' && state === 'idle') spawn();
                else if (e.code === 'KeyM') takeHit();
            });
        }
    }

    return {
        init: init, update: update, trySpawn: trySpawn, spawn: spawn,
        getHitbox: getHitbox, takeHit: takeHit,
        audios: audios, setMuted: setMuted, setVolume: setVolume,
        get state() { return state; }, isActive: function () { return state !== 'idle'; }
    };
})();

////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: battle.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
///////// BATTLE MODE: BOSS & MINIBOSS ////////
///////////////////////////////////////////////
// Dimuat PALING AKHIR (setelah beast.js, lihat index.html). Memakai variabel global script.js:
// dino, speed, dinoY, dinoVY, isJumping, stunTimer, hurtTimer, playerDead, GROUND, VW, VH, PLAYER_ANIM, showFrame, dll.
//
// Saat Boss (naga) atau Miniboss (Nameless Beast) MUNCUL, endless running dihentikan dan permainan
// berubah jadi arena battle. Saat musuhnya KALAH (animasi kematian selesai), endless running lanjut.
//
//   Mode (Battle.mode):
//     RUNNING            endless runner normal
//     BOSS_BATTLE        melawan Boss (naga)
//     MINIBOSS_BATTLE    melawan Miniboss (Nameless Beast)
//     BATTLE_TRANSITION  musuh sudah kalah: karakter kembali ke posisi lari, jeda singkat, lalu RUNNING
//
//   Selama battle:
//     - dunia berhenti: kecepatan 0 (background, koin, potion, efek ikut berhenti), skor & spawn rintangan berhenti
//     - karakter dikendalikan manual:
//         W / Arrow Up (/ Spasi / klik)   naik (tahan)       A / Arrow Left   kiri
//         D / Arrow Right                  kanan              S / Arrow Down   nunduk (crouch)
//       lepas W = jatuh pelan ke tanah. Diagonal dinormalisasi.
//       Tekan A / kiri: karakter BERBALIK menghadap kiri (lari berbalik arah, bukan jalan mundur); D / kanan: menghadap kanan lagi.
//       Saat menembak Zoltrak karakter otomatis menghadap kanan (sinar & lubang tembak selalu ke kanan).
//     - Zoltrak (T), potion (R/Y), HP, damage, serangan boss/beast: sama persis seperti sebelumnya
//
//   Hook di file lain (semuanya ber-guard `typeof Battle !== 'undefined'`):
//     script.js : loop() (kecepatan dunia, skor, spawn, pemanggilan update), input keyboard/klik, animasi pemain,
//                 updateBackground() (crossfade biome ditahan), pauseGame()/gameOver() (bersihkan input)
//     boss.js   : spawn() -> Battle.begin('boss');  animasi mati selesai -> Battle.foeDown('boss')
//     beast.js  : spawn() -> Battle.begin('beast'); animasi mati selesai -> Battle.foeDown('beast')
//
// TEST CEPAT: index.html?beast=3 / index.html?boss=5 (lihat beast.js & boss.js)

const Battle = (function () {
    ///////////////// KONFIGURASI /////////////////
    const MOVE_SPEED = 440;            // px/detik gerak kiri-kanan (dunia virtual 800px tinggi)
    const UP_SPEED = 470;              // px/detik naik saat W ditahan
    const FALL_SPEED = 400;            // px/detik kecepatan jatuh saat W dilepas
    const ACCEL_X = 4200, DECEL_X = 5400;     // percepatan horizontal (besar = responsif, tetap halus)
    const RISE_ACCEL = 3600, FALL_ACCEL = 2400;
    const CROUCH_MOVE_MUL = 0.4;       // saat nunduk, gerak kiri-kanan melambat jadi 40% (0 = tidak bisa bergerak saat nunduk)
    const SQUASH_X = 1.06, SQUASH_Y = 0.74;   // bentuk karakter saat nunduk (menempel di kaki) => hitbox ikut mengecil
    const EDGE = 0;                    // batas arena = tepi layar (sprite karakter selalu utuh, tidak terpotong)
    const BEAST_GAP = 24;              // jarak aman dari Nameless Beast (px)
    const BRAKE = 9;                   // seberapa cepat dunia berhenti (1/detik)
    const TRANS_PAUSE = 1.2;           // detik jeda setelah musuh kalah, sebelum lari lagi
    const RETURN_SPEED = 520;          // px/detik karakter kembali ke posisi lari
    const HINT_SECONDS = 6;

    ///////////////// STATE /////////////////
    const RUNNING = 'RUNNING', BOSS = 'BOSS_BATTLE', MINI = 'MINIBOSS_BATTLE', TRANS = 'BATTLE_TRANSITION';
    let mode = RUNNING;
    const foes = [];                   // musuh yang masih hidup: 'boss' / 'beast'
    const DIRS = { KeyW: 'up', ArrowUp: 'up', Space: 'up', KeyA: 'left', ArrowLeft: 'left', KeyS: 'down', ArrowDown: 'down', KeyD: 'right', ArrowRight: 'right' };
    const pressed = new Set();         // kode tombol yang sedang ditahan selama battle
    let swallow = new Set();           // tombol yang masih ditahan saat battle selesai: diabaikan sampai dilepas
    let pointerUp = false;             // klik / sentuh = naik (untuk layar sentuh)
    let px = 50, pvx = 0, baseX = 50;  // posisi horizontal karakter (margin-left, px), kecepatan, posisi lari normal
    let crouching = false;
    let facing = 1;                    // 1 = menghadap kanan, -1 = menghadap kiri (sprite dibalik horizontal)
    let faceLock = 0;                  // detik: arah hadap dikunci (saat menembak Zoltrak)
    let lastTf = '';
    let transT = 0;
    let runClk = 0, idleClk = 0;
    let hintEl = null, hintTimer = null;

    const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    const approach = function (cur, target, maxStep) { return cur + clamp(target - cur, -maxStep, maxStep); };
    const has = function (dir) { let r = false; pressed.forEach(function (c) { if (DIRS[c] === dir) r = true; }); return r; };

    // Bentuk karakter = arah hadap (balik horizontal) x nunduk (memendek ke arah kaki)
    function syncTransform() {
        const sx = (facing < 0 ? -1 : 1) * (crouching ? SQUASH_X : 1);
        const sy = crouching ? SQUASH_Y : 1;
        const tf = (sx === 1 && sy === 1) ? '' : 'scale(' + sx + ',' + sy + ')';
        if (tf !== lastTf) { lastTf = tf; dino.style.transform = tf; }
    }
    // Zoltrak: karakter menghadap kanan dan arahnya dikunci sebentar (charge + sinar)
    function faceRight(sec) {
        if (mode === RUNNING) return;
        facing = 1; faceLock = sec || 0.6;
        syncTransform();
    }

    ///////////////// STATUS (dibaca game lain) /////////////////
    function holdsWorld() { return mode !== RUNNING; }          // dunia endless runner berhenti
    function drivesPlayer() { return mode !== RUNNING; }        // karakter dikendalikan Battle Mode
    function canStart() { return mode === RUNNING; }            // boleh memunculkan boss / miniboss baru
    function isBusy() { return mode !== RUNNING; }

    ///////////////// INPUT /////////////////
    // Dipanggil dari keydown/keyup di script.js. true = tombol sudah ditangani di sini.
    function key(e, down) {
        const dir = DIRS[e.code];
        if (!dir) return false;
        if (mode === RUNNING) {                                  // di luar battle: kontrol lama tidak diubah
            if (swallow.has(e.code)) {                           // tombol sisa battle yang masih ditahan: jangan terbawa
                e.preventDefault();
                if (!down) swallow.delete(e.code);
                return true;
            }
            return false;
        }
        e.preventDefault();                                      // panah / spasi tidak menggulir halaman
        if (down) { if (!e.repeat) pressed.add(e.code); }
        else { pressed.delete(e.code); swallow.delete(e.code); }
        return true;
    }
    function pointer(down) { pointerUp = !!down; }
    function clearInput() { pressed.clear(); swallow.clear(); pointerUp = false; }

    window.addEventListener('blur', clearInput);                 // pindah jendela: tidak ada tombol "tersangkut"

    ///////////////// PETUNJUK KONTROL /////////////////
    function showHint() {
        if (!hintEl) {
            hintEl = document.createElement('div');
            hintEl.id = 'battle-hint';
            board.appendChild(hintEl);
        }
        hintEl.innerHTML = I18n.t('battle.hint', { t: Keys.label(Keys.get('blue')), p: Keys.label(Keys.get('parry')) });
        hintEl.classList.remove('on'); void hintEl.offsetWidth; hintEl.classList.add('on');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(function () { if (hintEl) hintEl.classList.remove('on'); }, HINT_SECONDS * 1000);
    }

    ///////////////// MULAI / SELESAI /////////////////
    // Rintangan yang masih ada di layar saat battle mulai: dihancurkan (tanpa damage) supaya arena bersih.
    function clearHazards() {
        obstacles.slice().forEach(function (o) {
            const onScreen = o.el.getBoundingClientRect().left < VW;
            if (onScreen && typeof Potions !== 'undefined' && Potions.destroyObstacle) { Potions.destroyObstacle(o); return; }
            const i = obstacles.indexOf(o);
            if (i >= 0) obstacles.splice(i, 1);
            o.el.remove();
        });
    }

    function refreshMode() { mode = foes.indexOf('boss') >= 0 ? BOSS : MINI; }

    // Dipanggil boss.js / beast.js saat musuh muncul
    function begin(kind) {
        if (foes.indexOf(kind) < 0) foes.push(kind);
        if (mode === BOSS || mode === MINI) { refreshMode(); return; }      // sudah di arena: cukup perbarui jenis battle
        const wasTransition = (mode === TRANS);
        refreshMode();
        clearInput();
        if (!wasTransition) { baseX = parseFloat(getComputedStyle(dino).marginLeft) || 50; px = baseX; pvx = 0; }
        // serahkan fisika karakter ke Battle Mode (lompatan lama dibatalkan, posisi vertikal dilanjutkan)
        jumpHeld = false; fastFall = false; jumpBufferTimer = 0; physHeld = false;
        isJumping = dinoY > 0;
        dino.style.transition = 'transform .09s ease-out';
        dino.style.transformOrigin = '50% 100%';
        if (!wasTransition) { facing = 1; faceLock = 0; lastTf = ''; }
        clearHazards();
        showHint();
    }

    // Dipanggil boss.js / beast.js saat musuh sudah kalah DAN animasi kematiannya selesai
    function foeDown(kind) {
        const i = foes.indexOf(kind);
        if (i >= 0) foes.splice(i, 1);
        if (foes.length) { refreshMode(); return; }
        if (mode !== BOSS && mode !== MINI) return;
        mode = TRANS; transT = 0;
        pressed.forEach(function (c) { swallow.add(c); });       // tombol yang masih ditahan tidak boleh terbawa ke endless runner
        pressed.clear(); pointerUp = false;
        if (hintEl) hintEl.classList.remove('on');
    }

    function finish() {
        mode = RUNNING;
        pressed.forEach(function (c) { swallow.add(c); });
        pressed.clear(); pointerUp = false;
        crouching = false; facing = 1; faceLock = 0; lastTf = '';
        // kembalikan karakter ke kondisi endless runner (posisi & kontrol lama)
        dino.style.marginLeft = '';
        dino.style.transform = '';
        dino.style.transformOrigin = '';
        dino.style.transition = 'none';
        px = baseX; pvx = 0;
        dinoY = 0; dinoVY = 0; isJumping = false; jumpCount = 0; landingTimer = 0;
        jumpHeld = false; fastFall = false; jumpBufferTimer = 0; physHeld = false;
        dino.setAttribute('class', '');
        dino.style.marginBottom = GROUND + 'px';
        distanceToNext = Math.max(distanceToNext, 420);          // rintangan pertama tidak langsung menyusul
    }

    // Game over di tengah battle: bentuk karakter dikembalikan supaya animasi jatuh normal
    function onGameOver() {
        clearInput();
        crouching = false; facing = 1; faceLock = 0; lastTf = '';
        dino.style.transition = 'none';
        dino.style.transform = '';
    }

    ///////////////// UPDATE (dipanggil dari loop() di script.js) /////////////////
    function stepPlayer(dt) {
        const inTrans = (mode === TRANS);
        const ctrl = !inTrans && stunTimer <= 0 && !playerDead;            // stun / transisi: kontrol mati
        const left = ctrl && has('left'), right = ctrl && has('right');
        const up = ctrl && (has('up') || pointerUp), down = ctrl && has('down');

        // --- target kecepatan ---
        faceLock = Math.max(0, faceLock - dt);
        let tvx = 0, upSpeed = UP_SPEED, wantUp = false;
        if (inTrans) {
            const dx = baseX - px;
            tvx = Math.abs(dx) < 3 ? 0 : Math.sign(dx) * RETURN_SPEED;        // kembali ke posisi lari
            facing = tvx === 0 ? 1 : Math.sign(tvx);                           // berbalik menuju posisi lari, lalu menghadap kanan lagi
        } else {
            const dir = (right ? 1 : 0) - (left ? 1 : 0);
            if (dir !== 0 && faceLock <= 0) facing = dir;                      // A / kiri: berbalik ke kiri. D / kanan: ke kanan
            wantUp = up;
            const diag = (dir !== 0 && wantUp) ? Math.SQRT1_2 : 1;            // diagonal dinormalisasi
            const pm = (typeof Parry !== 'undefined' && Parry.active) ? Parry.MOVE_MUL : 1;     // parry: gerak lebih lambat
            tvx = dir * MOVE_SPEED * diag * (down ? CROUCH_MOVE_MUL : 1) * pm;
            upSpeed = UP_SPEED * diag * pm;
        }

        // --- horizontal ---
        const w = PLAYER_CELL_W * DINO_SCALE;
        const ax = (tvx === 0 || (pvx !== 0 && Math.sign(tvx) !== Math.sign(pvx))) ? DECEL_X : ACCEL_X;
        pvx = approach(pvx, tvx, ax * dt);
        px += pvx * dt;
        let minX = -EDGE, maxX = VW - w + EDGE;
        if (typeof Beast !== 'undefined' && Beast.state !== 'idle' && Beast.state !== 'dying') {
            const hb = Beast.getHitbox();                                      // jangan tembus badan Nameless Beast
            if (hb) maxX = Math.min(maxX, hb.left - BEAST_GAP - w * 0.86);
        }
        maxX = Math.max(maxX, minX);
        if (!inTrans) {
            if (px < minX) { px = minX; if (pvx < 0) pvx = 0; }
            if (px > maxX) { px = maxX; if (pvx > 0) pvx = 0; }
        }

        // --- vertikal: tahan W = naik, lepas = jatuh pelan ---
        const maxY = Math.max(120, VH - GROUND - PLAYER_CELL_H * DINO_SCALE - FLY_TOP_MARGIN);
        const tvy = wantUp ? upSpeed : -FALL_SPEED;
        dinoVY = approach(dinoVY, tvy, (tvy > dinoVY ? RISE_ACCEL : FALL_ACCEL) * dt);
        dinoY += dinoVY * dt;
        if (dinoY <= 0) { dinoY = 0; if (dinoVY < 0) dinoVY = 0; }
        if (dinoY >= maxY) { dinoY = maxY; if (dinoVY > 0) dinoVY = 0; }
        isJumping = dinoY > 0;
        const cls = isJumping ? 'freeze' : '';
        if (dino.className !== cls) dino.className = cls;
        dino.style.marginBottom = (GROUND + dinoY).toFixed(2) + 'px';
        dino.style.marginLeft = px.toFixed(2) + 'px';

        // --- nunduk: karakter memendek ke arah kaki (tidak turun / tidak bergerak). Tidak saat stun atau pose terluka ---
        const wantCrouch = ctrl && down && hurtTimer <= 0;
        crouching = wantCrouch;
        syncTransform();
    }

    function update(dt) {
        if (mode === RUNNING) return;
        stepPlayer(dt);
        if (mode === TRANS) {
            transT += dt;
            const home = Math.abs(px - baseX) < 3 && Math.abs(pvx) < 40;
            if ((transT >= TRANS_PAUSE && dinoY <= 0.5 && home) || transT > 6) finish();   // 6 dtk = pengaman
        }
    }

    // Animasi karakter selama battle (dipanggil dari updatePlayerAnim; stun & terluka sudah ditangani di sana)
    function animate(dt) {
        if (crouching) { showFrame(PLAYER_ANIM.jump, 4); return; }          // lutut menekuk + bentuk memendek
        if (dinoY > 2) {
            const col = dinoVY > 140 ? 1 : (dinoVY > -140 ? 2 : 3);
            showFrame(PLAYER_ANIM.jump, col);
            return;
        }
        if (Math.abs(pvx) > 30) {                                           // bergerak kiri/kanan: animasi lari di tempat (tidak di-mirror)
            runClk += dt * 13;
            showFrame(PLAYER_ANIM.run, Math.floor(runClk) % PLAYER_ANIM.run.frames);
            return;
        }
        idleClk += dt / 0.16;
        showFrame(PLAYER_ANIM.idle, Math.floor(idleClk) % PLAYER_ANIM.idle.frames);
    }

    return {
        begin: begin, foeDown: foeDown, update: update, animate: animate,
        key: key, pointer: pointer, clearInput: clearInput, onGameOver: onGameOver,
        holdsWorld: holdsWorld, drivesPlayer: drivesPlayer, canStart: canStart, isBusy: isBusy,
        BRAKE: BRAKE, faceRight: faceRight,
        get mode() { return mode; },
        get facing() { return facing; },
        get crouching() { return crouching; },
        get x() { return px; },
        get vx() { return pvx; }
    };
})();

////////////////////////////////////////////////////////////////////////////////
// ===== START-UP GAME: dijalankan terakhir, setelah Potions/Parry/Boss/Beast/Battle terdefinisi =====
////////////////////////////////////////////////////////////////////////////////
applyDifficulty();
applyCharacter();
applySfxVolume();

setupPlayer();

// Muat semua gambar di latar belakang (maks. 10 detik). Menu langsung tampil;
// layar loading baru muncul setelah pemain menekan Play (lihat lobby.js).
const assetsReady = Promise.race([
    Promise.all([preloadBackgrounds(), preloadPlayer()]),
    new Promise(function (resolve) { setTimeout(resolve, 10000); })
]);

board.style.backgroundImage = backgrounds[0];   // adegan awal sudah punya latar saat hitung mundur
// Posisi & ukuran sama persis dengan lapisan biome pertama (tinggi = layar, rata kiri-bawah) supaya tidak melompat saat game mulai
layoutBoardBg();
window.addEventListener('resize', layoutBoardBg);

Lobby.show(assetsReady, startGame);
