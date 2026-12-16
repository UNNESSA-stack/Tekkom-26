/* =========================================================
   SCRIPT.JS - OTAK dari game Percival's Odyssey (Endless Runner Medieval)
   ---------------------------------------------------------
   Isi file ini (dari atas ke bawah):
     1. KONFIGURASI      -> angka-angka yang bisa kamu ubah-ubah
     2. DATA             -> musuh, perk, power up, skill, pola koin
     3. SAVE / LOAD      -> menyimpan koin, level, perk, setting
     4. AUDIO
     5. VARIABEL GAME
     6. FUNGSI BANTU     -> tabrakan, buat objek, ledakan, teks melayang
     7. NYAWA PEMAIN     -> kena damage, sembuh
     8. KESATRIA         -> lompat, slide, turun cepat, serang
     9. MUSUH            -> batu (berbagai ukuran), burung, musuh elit (1 & 3 darah)
    10. BOS              -> muncul tiap skor 10000, 7 darah, kabur
    11. KOIN             -> pola koin teratur/acak
    12. PERK             -> Jimat, Gelombang Kejut, Pisau Emas, Roti
    13. GAME LOOP        -> "jantung" game, jalan terus ~60x/detik
    14. STATUS GAME      -> mulai, game over, menu
    15. UI               -> menu, setting, shop
    16. INPUT            -> keyboard & mouse
    17. MULAI GAME
   ========================================================= */


/* =========================================================
   1. KONFIGURASI
   Ubah angka di sini untuk mengatur "rasa" game.
   Satuan: px = piksel, "per detik" = px/detik
   ========================================================= */
const CONFIG = {
    GROUND: 55,              // tinggi tanah dari dasar layar (px)
    DINO_X: 50,              // posisi kesatria dari kiri layar (px)

    GRAVITY: 2200,           // tarikan gravitasi
    JUMP_SPEED: 850,         // kekuatan lompat

    START_SPEED: 380,        // kecepatan awal dunia bergerak ke kiri (px/detik)
    MAX_SPEED: 900,          // kecepatan maksimal (naik pelan-pelan: makin lama makin cepat)
    SPEED_ACCEL: 8,          // tambahan kecepatan tiap detik

    PX_PER_SCORE: 6,         // tiap 6 px jarak tempuh = 1 skor
    BG_CHANGE_SCORE: 1000,   // background ganti tiap kelipatan skor ini
    BG_PARALLAX: 0.5,        // background bergerak lebih lambat dari tanah
    MENU_SCROLL_SPEED: 60,   // kecepatan background saat di main menu

    // ----- Nyawa pemain -----
    BASE_HP: 3,              // darah awal pemain
    HP_PER_LEVEL: 1,         // tambahan darah tiap level power up HP
    INVULN_TIME: 1.2,        // detik kebal setelah terkena serangan

    // ----- Serangan & Cooldown -----
    ATTACK_COOLDOWN: 1.5,    // COOLDOWN serangan Pedang & Scepter (detik)
    PERK_COOLDOWN: 5,        // COOLDOWN tiap perk (detik); dihitung sendiri-sendiri per perk
    SLASH_SPEED: 1500,       // kecepatan proyektil tebasan pedang (px/detik)
    SLASH_DAMAGE: 1,         // damage serangan biasa
    KNIFE_SPEED: 1400,       // kecepatan pisau emas
    KNIFE_DAMAGE: 5,         // damage pisau emas

    // ----- Senjata -----
    BOW_COOLDOWN: 2,         // COOLDOWN Busur setelah menembak (detik)
    BOW_CHARGE_TIME: 2,      // lama menahan tombol agar damage Busur penuh (detik)
    BOW_MAX_DAMAGE: 3,       // damage Busur saat tahanan penuh (tap cepat = 1)
    BOW_SPEED: 1700,         // kecepatan anak panah
    MAGIC_SPEED: 1300,       // kecepatan bola sihir Scepter
    SCEPTER_HEAL_CHANCE: 0.05, // peluang memulihkan 1 HP tiap bola sihir mengenai musuh (5%)

    // ----- Skill slide / turun cepat -----
    SLIDE_TIME: 0.7,         // lama slide (detik)
    ATTACK_ANIM_TIME: 0.3,   // lama animasi serang Pedang/Scepter (5 frame, detik)

    // ----- Sprite kesatria (strip gambar di images/knight, lihat ASSETS.md) -----
    SPRITE_SIZE: 162,        // ukuran 1 frame di layar (px); otomatis diteruskan ke CSS (--fw)
    RUN_FPS_BASE: 9,         // animasi lari: frame per detik = RUN_FPS_BASE + kecepatan / RUN_FPS_DIV
    RUN_FPS_DIV: 90,
    FAST_FALL_SPEED: 1500,   // kecepatan jatuh saat "turun cepat"
    SLIDE_COOLDOWN: 1,       // COOLDOWN skill slide (detik)

    // ----- Skill double jump & parry -----
    DOUBLE_JUMP_SPEED: 780,  // kekuatan lompat kedua di udara
    DOUBLE_JUMP_COOLDOWN: 2, // COOLDOWN double jump (detik) setelah lompat kedua dipakai
    PARRY_WINDOW: 0.35,      // lama "jendela tangkis": musuh yang menyentuh kesatria saat ini ditangkis (detik)
    PARRY_COOLDOWN: 2,       // COOLDOWN parry (detik); parry yang berhasil langsung me-reset cooldown ini
    PARRY_DEFLECTS_FIREBALL: true, // true = parry juga bisa menangkis bola api bos

    // ----- Musuh -----
    BIRD_START_SCORE: 150,   // gagak baru muncul setelah skor ini
    BIRD_CHANCE: 0.35,       // peluang musuh berikutnya berupa gagak
    ELITE_START_SCORE: 300,  // musuh elit baru muncul setelah skor ini
    ELITE_CHANCE: 0.2,       // peluang musuh berikutnya berupa elit (3 darah)
    BIRD_EXTRA_SPEED: 90,    // gagak terbang sedikit lebih cepat dari tanah
    BIRD_LOW_Y: 15,          // tinggi gagak rendah   (dilompati)
    BIRD_MID_Y: 52,          // tinggi gagak sedang   (dilompati tinggi / slide / diserang)
    BIRD_HIGH_Y: 110,        // tinggi gagak tinggi   (jangan lompat, tetap di tanah)

    // ----- Burung peralihan: mulai di atas lalu pindah ke bawah (atau sebaliknya) -----
    SWOOP_START_SCORE: 400,  // burung peralihan baru muncul setelah skor ini
    SWOOP_CHANCE: 0.2,       // peluang musuh berikutnya berupa burung peralihan
    SWOOP_WARN_TIME: 0.5,    // lama tanda peringatan "!" sebelum burung pindah (detik)
    SWOOP_MOVE_TIME: 0.3,    // lama perpindahan tinggi (detik)
    SWOOP_REACT_TIME: 0.45,  // waktu minimal yang tersisa untuk bereaksi setelah burung selesai pindah

    // ----- Koin -----
    COIN_PATTERN_CHANCE: 0.65, // peluang deretan koin muncul di antara dua musuh

    // ----- Bos -----
    BOSS_INTERVAL: 10000,    // bos muncul tiap kelipatan skor ini
    BOSS_DURATION: 2000,     // bos bertahan sebelum kabur (dalam skor)
    BOSS_HP: 7,              // darah bos
    BOSS_REWARD: 50,         // koin tambahan jika bos dikalahkan
    BOSS_NAME: 'Ksatria Kegelapan',
    BOSS_ENTER_SPEED: 350,   // kecepatan bos masuk dari kanan (px/detik)
    BOSS_RETREAT_SPEED: 450, // kecepatan bos mundur ke kanan
    BOSS_ATTACK_MIN: 1.4,    // jeda serangan bos paling cepat (detik)
    BOSS_ATTACK_MAX: 2.2,    // jeda serangan bos paling lambat
    BOSS_ENRAGE_HP: 3,       // jika darah bos <= ini, bos menyerang lebih cepat
    BOSS_BIRD_CHANCE: 0.5,   // peluang serangan bos berupa burung (sisanya batu)

    // Serangan BOLA API bos (tidak bisa dihancurkan serangan senjata/pisau emas, hanya Gelombang Kejut)
    BOSS_FIREBALL_CHANCE: 0.4, // peluang serangan bos berupa rangkaian bola api
    BOSS_FIRE_WARN: 1.0,     // aba-aba: bos menyala ungu sekian detik sebelum bola api pertama
    FIREBALL_GAP: 1.25,      // jarak waktu antar bola api dalam satu rangkaian (detik)
    FIREBALL_EXTRA_SPEED: 120, // bola api melaju lebih cepat dari tanah
    FIREBALL_LOW_Y: 5,       // bola api RENDAH  (harus DILOMPATI)
    FIREBALL_HIGH_Y: 110,    // bola api TINGGI  (jangan lompat, tetap di tanah)

    SHOCKWAVE_SPEED: 1800,   // kecepatan gelombang kejut (px/detik)

    STARTER_PERKS: 1         // jumlah tiap perk di awal (supaya mudah dicoba)
};

// Daftar gambar background (berganti tiap CONFIG.BG_CHANGE_SCORE skor)
// Urutan: kastil -> salju -> malam -> gurun, lalu mengulang dari awal.
// (Background HELL tidak ada di daftar ini: ia hanya muncul saat bos ada, lihat setHellBackground)
const BACKGROUNDS = [
    "url('images/background/bg1_kastil.jpg')",
    "url('images/background/bg2_salju.jpg')",
    "url('images/background/bg3_malam.jpg')",
    "url('images/background/bg4_gurun.jpg')"
];

// Gambar yang dimuat lebih dulu supaya animasi tidak berkedip saat pertama tampil
const PRELOAD_IMAGES = [
    'images/background/bg1_kastil.jpg', 'images/background/bg2_salju.jpg', 'images/background/bg3_malam.jpg',
    'images/background/bg4_gurun.jpg', 'images/background/bg_hell.jpg',
    'images/knight/run.png', 'images/knight/jump.png', 'images/knight/slide.png', 'images/knight/death.png',
    'images/knight/attack_sword.png', 'images/knight/attack_bow.png', 'images/knight/attack_scepter.png',
    'images/enemy/rock_small.png', 'images/enemy/rock_slab.png', 'images/enemy/rock_spire.png',
    'images/enemy/rock_big.png', 'images/enemy/rock_wide.png', 'images/enemy/rock_tall.png',
    'images/enemy/bird_normal.png', 'images/enemy/bird_swoop.png', 'images/enemy/fireball.svg',
    'images/effect/slash_fly.png', 'images/effect/slash_hit.png', 'images/effect/arrow_fly.png',
    'images/effect/arrow_hit.png', 'images/effect/magic_fly.png', 'images/effect/magic_hit.png',
    'images/effect/explosion_fire.png', 'images/effect/explosion_stone.png', 'images/effect/golden_knife.svg',
    'images/boss/boss_dark_knight.svg', 'images/coin/coin.png'
];
PRELOAD_IMAGES.forEach(function (src) { new Image().src = src; });


/* =========================================================
   2. DATA
   ========================================================= */

// ----- Variasi batu (rintangan darat). Dipilih acak tiap kali batu muncul -----
// img = file di images/enemy, w/h = ukuran tampil (px), weight = seberapa sering muncul (makin besar makin sering),
// hit = jarak yang dipotong dari tiap sisi gambar untuk hitbox (batu runcing dipotong lebih banyak di sisi).
// Tinggi batu paling tinggi 109 px agar selalu bisa dilompati (puncak lompatan kesatria sekitar 164 px).
const ROCK_VARIANTS = [
    { name: 'kecil',   img: 'rock_small', w: 48,  h: 47,  weight: 3, hit: { left: 7,  right: 7,  top: 8,  bottom: 2 } },
    { name: 'pipih',   img: 'rock_slab',  w: 82,  h: 57,  weight: 2, hit: { left: 6,  right: 6,  top: 12, bottom: 2 } },
    { name: 'runcing', img: 'rock_spire', w: 69,  h: 93,  weight: 2, hit: { left: 18, right: 18, top: 8,  bottom: 2 } },
    { name: 'besar',   img: 'rock_big',   w: 97,  h: 83,  weight: 2, hit: { left: 8,  right: 8,  top: 10, bottom: 2 } },
    { name: 'lebar',   img: 'rock_wide',  w: 112, h: 68,  weight: 2, hit: { left: 8,  right: 8,  top: 12, bottom: 2 } },
    { name: 'tinggi',  img: 'rock_tall',  w: 69,  h: 109, weight: 2, hit: { left: 11, right: 11, top: 8,  bottom: 2 } }
];

// ----- Jenis musuh -----
// cls = class CSS, w/h = ukuran gambar tampil, y = tinggi dasar dari tanah (null = acak untuk burung),
// hp = darah, extra = tambahan kecepatan, hit = hitbox.
// Burung: gambarnya "sel" 98 x 132 px (kepala di tengah, sayap naik-turun), jadi yShift menggeser sel ke bawah
// supaya tinggi KEPALA/tubuh burung sama dengan tinggi yang sudah diatur di CONFIG (BIRD_LOW_Y dst).
const ENEMY_TYPES = {
    // Batu biasa: w/h/hit di sini hanya cadangan, ukuran sebenarnya dari ROCK_VARIANTS (rocks = true)
    box:        { cls: 'rock', rocks: true, w: 60, h: 60, y: 0, hp: 1, extra: 0,
                  hit: { left: 8, right: 8, top: 10, bottom: 2 } },
    // Batu elit: batu besar berpendar merah, 3 darah
    elite_box:  { cls: 'rock elite', img: 'rock_big', w: 118, h: 102, y: 0, hp: 3, extra: 0,
                  hit: { left: 10, right: 10, top: 12, bottom: 2 } },
    bird:       { cls: 'bird',       w: 98,  h: 132, y: null, yShift: -35.5, hp: 1, extra: CONFIG.BIRD_EXTRA_SPEED,
                  hit: { left: 8, right: 26, top: 53, bottom: 48 } },
    elite_bird: { cls: 'bird elite', w: 127, h: 172, y: null, yShift: -54.6, hp: 3, extra: CONFIG.BIRD_EXTRA_SPEED,
                  hit: { left: 10, right: 34, top: 69, bottom: 62 } },
    // Burung peralihan (biru): swoop = true -> mulai dari atas/bawah, memberi peringatan, lalu pindah jalur
    swoop_bird: { cls: 'bird swoop', w: 98,  h: 132, y: 0,    yShift: -35.5, hp: 1, extra: CONFIG.BIRD_EXTRA_SPEED,
                  swoop: true,
                  hit: { left: 8, right: 26, top: 53, bottom: 48 } },
    // Bola api bos: indestructible = true -> kebal serangan senjata & pisau emas, hanya mati oleh Gelombang Kejut
    fireball:   { cls: 'fireball',   w: 56, h: 56, y: 0,    hp: 1, extra: CONFIG.FIREBALL_EXTRA_SPEED,
                  indestructible: true,
                  hit: { left: 12, right: 10, top: 12, bottom: 12 } }
};

// ----- Perk (peralatan sekali pakai, stok dibeli di Shop) -----
// code = tombol keyboard, keyLabel = huruf yang ditampilkan
// Mau tambah perk baru? Tambah di sini, buat fungsi aktivasinya di bagian 12, daftarkan di PERK_ACTIONS.
const PERKS = {
    charm: {
        name: 'Jimat', desc: 'Kebal 1 serangan',
        code: 'KeyC', keyLabel: 'C', icon: '🧿', price: 60
    },
    shockwave: {
        name: 'Gelombang Kejut', desc: 'Hancurkan semua rintangan & bola api di depan (bos tidak terpengaruh)',
        code: 'KeyV', keyLabel: 'V', icon: '🌊', price: 80
    },
    golden_knife: {
        name: 'Pisau Emas', desc: 'Lempar pisau yang memberi 5 damage ke musuh pertama yang kena',
        code: 'KeyB', keyLabel: 'B', icon: '🗡️', price: 75
    },
    bread: {
        name: 'Roti', desc: 'Pulihkan 1 darah yang hilang',
        code: 'KeyN', keyLabel: 'N', icon: '🍞', price: 50
    }
};

// ----- Power Up (naik level 1-3) -----
// Harga = basePrice + priceStep * level_saat_ini  ->  100, 200, 300
const POWERUPS = {
    hp: {
        name: 'Nyawa (HP)', desc: '+1 darah maksimum tiap level (3 sampai 6)',
        icon: '❤️', maxLevel: 3, basePrice: 100, priceStep: 100,
        stat: function (level) { return 'HP maksimum: ' + (CONFIG.BASE_HP + level * CONFIG.HP_PER_LEVEL); }
    }
};

// ----- Skill (dibeli sekali, aktif selamanya) -----
const SKILLS = {
    slide: {
        name: 'Slide / Turun Cepat',
        desc: 'Tekan S: slide di tanah, atau turun cepat lalu slide saat di udara (cooldown 1 detik)',
        icon: '💨', price: 150
    },
    double_jump: {
        name: 'Double Jump',
        desc: 'Tekan tombol lompat lagi saat di udara untuk lompat kedua (cooldown 2 detik)',
        icon: '🦘', price: 500
    },
    parry: {
        name: 'Parry',
        desc: 'Tekan E tepat sebelum tertabrak: musuh ditangkis & hancur tanpa kena damage (cooldown 2 detik; parry berhasil = cooldown langsung ulang)',
        icon: '🤺', price: 750
    }
};

// ----- Jenis proyektil (dipakai senjata) -----
// Gambar proyektil = strip frame di images/effect/<sheet>.png (frame berjajar ke kanan, dimainkan berurutan).
//   sheet/n    = nama file & jumlah frame saat melesat      w/h = ukuran 1 frame di layar (px)
//   ax         = posisi UJUNG DEPAN proyektil di dalam gambar (px dari kiri)
//   front      = jarak ujung depan dari tubuh kesatria saat proyektil muncul
//   y          = tinggi dasar gambar dari tanah            fps = kecepatan animasi
//   hold       = true: berhenti di frame terakhir (efek membesar); false: diulang terus
//   hit        = hitbox (jarak dipotong dari tiap sisi; NEGATIF = hitbox lebih besar dari gambar)
//   hitFx      = efek yang muncul saat mengenai sesuatu (lihat FX_DEFS)
const PROJECTILE_TYPES = {
    slash: { sheet: 'slash_fly', n: 3, w: 155, h: 168, y: -9, front: 40, ax: 150, fps: 20, hold: true,
             speed: CONFIG.SLASH_SPEED, hitFx: 'slash_hit',
             hit: { left: 80, right: 4, top: 4, bottom: 4 } },        // tinggi: mengenai burung tinggi juga
    arrow: { sheet: 'arrow_fly', n: 2, w: 108, h: 47, y: 31, front: 30, ax: 105, fps: 24, hold: false,
             speed: CONFIG.BOW_SPEED, hitFx: 'arrow_hit',
             hit: { left: 64, right: 3, top: -22, bottom: -22 } },    // lurus: burung tinggi perlu lompat dulu
    magic: { sheet: 'magic_fly', n: 3, w: 113, h: 68, y: 26, front: 45, ax: 103, fps: 14, hold: true,
             speed: CONFIG.MAGIC_SPEED, hitFx: 'magic_hit',
             hit: { left: 58, right: 8, top: -10, bottom: -10 } }
};

// ----- Senjata (diganti lewat tab Senjata di Shop) -----
// charge = true -> serangan ditahan dulu (Busur). healChance = peluang memulihkan HP saat mengenai musuh.
const WEAPONS = {
    sword: {
        name: 'Pedang', icon: '⚔️', price: 0,
        projectile: 'slash', damage: CONFIG.SLASH_DAMAGE, cooldown: CONFIG.ATTACK_COOLDOWN,
        desc: 'Tebasan proyektil yang tinggi. 1 damage, cooldown 1,5 detik'
    },
    bow: {
        name: 'Busur', icon: '🏹', price: 250,
        projectile: 'arrow', damage: 1, charge: true, cooldown: CONFIG.BOW_COOLDOWN,
        desc: 'Tahan tombol serang 2 detik: damage naik hingga 3 (tap cepat tetap 1). Cooldown 2 detik'
    },
    scepter: {
        name: 'Scepter', icon: '🪄', price: 400,
        projectile: 'magic', damage: CONFIG.SLASH_DAMAGE, cooldown: CONFIG.ATTACK_COOLDOWN,
        healChance: CONFIG.SCEPTER_HEAL_CHANCE,
        desc: 'Proyektil sihir. Tiap mengenai musuh ada peluang 5% memulihkan 1 HP. Cooldown 1,5 detik'
    }
};

// ----- Pola koin: [jarak dari titik tengah (px), tinggi dari tanah (px)] -----
const COIN_PATTERNS = [
    [[0, 35], [45, 35], [90, 35], [135, 35], [180, 35]],         // lurus di tanah
    [[0, 35], [45, 90], [90, 120], [135, 90], [180, 35]],        // lengkung (5 koin untuk lompat)
    [[0, 130], [45, 130], [90, 130], [135, 130], [180, 130]],    // lurus tinggi (harus lompat)
    [[0, 35], [45, 60], [90, 85], [135, 110], [180, 135]],       // tangga naik
    [[0, 40], [45, 100], [90, 40], [135, 100], [180, 40]]        // zigzag
];


/* =========================================================
   3. SAVE / LOAD (disimpan di browser lewat localStorage)
   ========================================================= */
const SAVE_KEY = 'knightRunSave';
let save = loadSave();

function loadSave() {
    // Data awal (dipakai saat pertama kali main)
    const data = {
        coins: 0,            // total koin (dipakai belanja di Shop)
        best: 0,             // skor terbaik
        inventory: {},       // stok tiap perk
        levels: { hp: 0 },   // level tiap power up
        skills: { slide: false, double_jump: false, parry: false }, // skill yang sudah dibeli
        weapons: { owned: { sword: true, bow: false, scepter: false }, equipped: 'sword' }, // senjata
        sfxVol: 0.7,         // volume efek suara (0 - 1)
        musicVol: 0.4        // volume backsound (0 - 1)
    };
    for (const id in PERKS) data.inventory[id] = CONFIG.STARTER_PERKS;

    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
            const saved = JSON.parse(raw);
            Object.assign(data, saved);
            // Gabungkan data bersarang agar item baru tetap punya nilai awal
            data.inventory = Object.assign({}, data.inventory, saved.inventory);
            data.levels = Object.assign({ hp: 0 }, saved.levels);
            data.skills = Object.assign({ slide: false, double_jump: false, parry: false }, saved.skills);
            const sw = saved.weapons || {};
            data.weapons = {
                owned: Object.assign({ sword: true, bow: false, scepter: false }, sw.owned),
                equipped: sw.equipped || 'sword'
            };
            if (!data.weapons.owned[data.weapons.equipped]) data.weapons.equipped = 'sword';
        }
    } catch (err) {
        // Jika localStorage tidak tersedia, game tetap jalan tanpa penyimpanan
    }
    return data;
}

function saveGame() {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (err) { /* abaikan */ }
}


/* =========================================================
   4. AUDIO
   ========================================================= */
const audio_coin = new Audio('audio/coin.wav');
const audio_jump = new Audio('audio/jump.wav');
const audio_lose = new Audio('audio/lose.wav');
const audio_explosion = new Audio('audio/explosion.ogg');
const audio_click = new Audio('audio/click.wav');
const audio_shield = new Audio('audio/shield.wav');       // dipakai untuk Jimat
const audio_shockwave = new Audio('audio/shockwave.wav');
const audio_attack = new Audio('audio/attack.wav');
const audio_hit = new Audio('audio/hit.wav');
const audio_hurt = new Audio('audio/hurt.wav');
const audio_boss = new Audio('audio/boss.wav');
const audio_heal = new Audio('audio/heal.wav');
const audio_warn = new Audio('audio/warn.wav');       // peringatan burung peralihan
const audio_parry = new Audio('audio/parry.wav');     // tangkisan Parry
const audio_bow = new Audio('audio/bow.wav');         // tembakan Busur
const audio_magic = new Audio('audio/magic.wav');     // bola sihir Scepter
const audio_music = new Audio('audio/backsound.ogg');
audio_music.loop = true;

// Memutar efek suara sesuai volume di Setting
function playSfx(sound) {
    if (save.sfxVol <= 0) return;
    sound.volume = save.sfxVol;
    sound.currentTime = 0;
    sound.play().catch(function () { /* browser menolak autoplay: abaikan */ });
}

function applyMusicVolume() { audio_music.volume = save.musicVol; }
function playMusic() { audio_music.play().catch(function () { /* abaikan */ }); }


/* =========================================================
   5. VARIABEL GAME
   ========================================================= */
const board = document.getElementById('board');
const area = document.getElementById('area');
const spriteEl = document.getElementById('sprite');   // gambar kesatria (strip) di dalam #dino
const dinoEl = document.getElementById('dino');     // elemen kesatria (id lama "dino" dipertahankan)
const auraEl = document.getElementById('aura');
const scoreEl = document.getElementById('score');
const coinEl = document.getElementById('coin');
const bgA = document.getElementById('bg-a');                   // dua lapisan background untuk transisi mulus
const bgB = document.getElementById('bg-b');
const hellEl = document.getElementById('bg-hell');             // lapisan background hell (muncul saat bos ada)
const chargeEl = document.getElementById('charge-bar');       // bar tahanan Busur
const chargeFillEl = document.getElementById('charge-fill');

// STATUS GAME: 'menu' | 'playing' | 'gameover'
// Selama status bukan 'playing', kesatria tidak bisa lompat/serang dan perk tidak bisa dipakai.
let state = 'menu';

// Hitbox kesatria saat berdiri dan saat slide (slide = lebih pendek)
const HIT_STAND = { left: 22, right: 22, top: 12, bottom: 10 };
const HIT_SLIDE = { left: 14, right: 10, top: 52, bottom: 10 };

// Data kesatria: x,y = posisi (y = tinggi di atas tanah), w,h = ukuran gambar
const dino = { el: dinoEl, x: CONFIG.DINO_X, y: 0, w: 110, h: 110, hit: HIT_STAND };
let dinoVY = 0;            // kecepatan vertikal (positif = naik)
let onGround = true;       // true jika menapak tanah
let sliding = false;       // sedang slide?
let slideTimer = 0;        // sisa waktu slide
let pendingSlide = false;  // true = akan slide begitu mendarat (setelah turun cepat)
let attackCooldown = 0;    // sisa COOLDOWN serangan (detik)
let attackCooldownTotal = CONFIG.ATTACK_COOLDOWN;  // lama cooldown serangan terakhir (untuk tampilan tombol)
let slideCooldown = 0;     // sisa COOLDOWN slide
let doubleJumpCooldown = 0;// sisa COOLDOWN double jump
let usedDoubleJump = false;// lompat kedua sudah dipakai di lompatan ini?
let parryTimer = 0;        // sisa "jendela tangkis" Parry (>0 = sedang menangkis)
let parryCooldown = 0;     // sisa COOLDOWN Parry
let charging = false;      // sedang menahan serangan Busur?
let chargeTime = 0;        // lama tahanan Busur (detik)
let perkCooldowns = {};    // sisa COOLDOWN tiap perk, contoh: { charm: 0, shockwave: 2.5 }
let cdButtons = [];        // tombol di layar yang menampilkan cooldown (diisi renderPerkBar)
let fireHintShown = false; // petunjuk bola api sudah ditampilkan di permainan ini?
let attackAnimTimer = 0;   // sisa waktu animasi serang
let attackAnimTotal = CONFIG.ATTACK_ANIM_TIME; // lama animasi serang yang sedang diputar
let attackAnimFrom = 0;    // frame awal animasi serang (Busur: frame 3 saat melepas tembakan)
let attackAnimCount = 5;   // jumlah frame animasi serang yang diputar
let jumpAge = 0;           // lama kesatria di udara sejak lompat (untuk memilih frame lompat)
let runClock = 0;          // penghitung waktu animasi lari

let playerHP = 3;          // darah pemain saat ini
let maxHP = 3;             // darah maksimum pemain (dipengaruhi power up HP)
let invulnTimer = 0;       // sisa waktu kebal setelah kena serangan
let charmActive = false;   // Jimat sedang aktif?

let obstacles = [];        // semua musuh/rintangan di layar
let coins = [];            // semua koin di layar
let projectiles = [];      // proyektil: tebasan, panah, bola sihir, pisau emas
let boss = null;           // data bos (null = tidak ada bos)
let lastBossCycle = 0;     // bos ke-berapa yang sudah muncul (agar tidak muncul dobel)
let shockwave = null;      // data gelombang kejut (null = tidak ada)

let speed = CONFIG.START_SPEED;
let distance = 0;          // total jarak tempuh (px)
let score = 0;
let runCoins = 0;          // koin yang dikumpulkan di permainan ini
let nextSpawn = 0;         // sisa jarak sebelum musuh berikutnya muncul
let bgOffset = 0;
let currentBiome = -1;


/* =========================================================
   6. FUNGSI BANTU
   ========================================================= */
function randomBetween(min, max) { return min + Math.random() * (max - min); }

// Membuat objek game (musuh, koin, peluru). Mengembalikan data: elemen + posisi + ukuran + hitbox
function createEntity(className, x, y, w, h, hit) {
    const el = document.createElement('div');
    el.className = className;
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    area.appendChild(el);
    return { el: el, x: x, y: y, w: w, h: h, hit: hit };
}

// Menaruh elemen HTML di posisi sesuai data x,y miliknya
function renderEntity(e) {
    e.el.style.left = e.x + 'px';
    e.el.style.bottom = (CONFIG.GROUND + e.y) + 'px';
}

// Menghitung kotak tabrakan (hitbox) sebuah objek
function getHitbox(e) {
    return {
        left: e.x + e.hit.left,
        right: e.x + e.w - e.hit.right,
        bottom: e.y + e.hit.bottom,
        top: e.y + e.h - e.hit.top
    };
}

// Apakah dua objek bertabrakan?
function isColliding(a, b) {
    const A = getHitbox(a);
    const B = getHitbox(b);
    return A.left < B.right && A.right > B.left &&
           A.bottom < B.top && A.top > B.bottom;
}

/* ----- EFEK (ledakan, benturan proyektil) -----
   Efek berupa strip frame di images/effect/<img>.png yang dimainkan SEKALI lalu hilang sendiri.
   n = jumlah frame, w/h = ukuran 1 frame di layar (px), ax/ay = titik pusat efek di dalam gambar, dur = lama (detik) */
const FX_DEFS = {
    slash_hit:       { img: 'slash_hit',       n: 2, w: 102, h: 145, ax: 44.8, ay: 72.9, dur: 0.22 },
    arrow_hit:       { img: 'arrow_hit',       n: 3, w: 140, h: 124, ax: 69.5, ay: 62.0, dur: 0.30 },
    magic_hit:       { img: 'magic_hit',       n: 3, w: 130, h: 128, ax: 63.2, ay: 65.0, dur: 0.30 },
    explosion_fire:  { img: 'explosion_fire',  n: 6, w: 134, h: 135, ax: 67.2, ay: 66.7, dur: 0.60 },
    explosion_stone: { img: 'explosion_stone', n: 5, w: 122, h: 134, ax: 60.8, ay: 66.8, dur: 0.55 }
};

// Menampilkan efek. cx, cy = titik pusat (px dari kiri & dari BAWAH layar), scale = pembesaran
function spawnFx(name, cx, cy, scale) {
    const d = FX_DEFS[name];
    const el = document.createElement('div');
    el.className = 'fx';
    el.style.width = d.w + 'px';
    el.style.height = d.h + 'px';
    el.style.left = (cx - d.ax) + 'px';
    el.style.bottom = (cy - (d.h - d.ay)) + 'px';
    el.style.backgroundImage = "url('images/effect/" + d.img + ".png')";
    el.style.backgroundSize = (d.n * 100) + '% 100%';
    el.style.transformOrigin = d.ax + 'px ' + d.ay + 'px';      // membesar dari titik pusat
    el.style.transform = 'scale(' + (scale || 1) + ')';
    el.style.animation = 'fx' + d.n + ' ' + d.dur + 's steps(' + d.n + ') forwards';   // keyframes fx2, fx3, fx5, fx6 ada di style.css
    area.appendChild(el);
    el.addEventListener('animationend', function () { el.remove(); });
}

// Ledakan. kind = 'fire' (musuh kalah, kesatria mati, bos kalah) | 'stone' (batu pecah) | 'magic' (percikan biru)
function spawnExplosion(cx, cy, scale, kind) {
    const name = (kind === 'stone') ? 'explosion_stone' : (kind === 'magic' ? 'magic_hit' : 'explosion_fire');
    spawnFx(name, cx, cy, scale || 1);
}

// Teks melayang di layar (contoh: "+50 Coin")
function showToast(text) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    board.appendChild(el);
    el.addEventListener('animationend', function () { el.remove(); });
}

// Membuat elemen berkedip putih sebentar (tanda terkena serangan)
function flashElement(el) {
    el.classList.add('flash');
    setTimeout(function () { el.classList.remove('flash'); }, 100);
}

// Background HELL: tampil (fade) selama bos ada, hilang (fade) saat bos kalah / sudah pergi.
// Setelah hilang, tampak lagi background biasa sesuai skor (rangkaian 4 background).
function setHellBackground(on) {
    hellEl.classList.toggle('show', on);
}

// Transisi background: ada DUA lapisan (bgA & bgB). Lapisan baru diberi gambar berikutnya lalu
// dimunculkan perlahan (fade, diatur CSS) di atas lapisan lama, sehingga perpindahan terlihat mulus.
let bgFront = bgA;           // lapisan yang sedang terlihat penuh
let bgFadeTimer = null;

// instant = true -> ganti langsung tanpa fade (dipakai saat permainan di-reset)
function setBiome(index, instant) {
    if (index === currentBiome && !instant) return;
    const first = (currentBiome === -1);
    currentBiome = index;
    clearTimeout(bgFadeTimer);

    const back = (bgFront === bgA) ? bgB : bgA;      // lapisan yang sedang tersembunyi
    if (instant || first) {
        bgFront.classList.add('snap'); back.classList.add('snap');   // matikan animasi fade sementara
        bgFront.style.backgroundImage = BACKGROUNDS[index];
        bgFront.style.opacity = 1;
        back.style.opacity = 0;
        void bgFront.offsetWidth;                                   // paksa browser menerapkan perubahan
        bgFront.classList.remove('snap'); back.classList.remove('snap');
        return;
    }

    back.style.backgroundImage = BACKGROUNDS[index];
    back.style.zIndex = -2;                          // lapisan baru berada di atas
    bgFront.style.zIndex = -3;
    back.style.opacity = 1;                          // CSS memudarkannya perlahan (transition)
    const old = bgFront;
    bgFront = back;
    // Setelah fade selesai, lapisan lama disembunyikan tanpa animasi
    bgFadeTimer = setTimeout(function () {
        old.classList.add('snap');
        old.style.opacity = 0;
        void old.offsetWidth;
        old.classList.remove('snap');
    }, 2000);
}

function scrollBackground(amount) {
    bgOffset -= amount;
    const x = bgOffset + 'px';
    bgA.style.backgroundPositionX = x;               // semua lapisan bergeser sama persis
    bgB.style.backgroundPositionX = x;
    hellEl.style.backgroundPositionX = x;
}


/* =========================================================
   7. NYAWA PEMAIN
   ========================================================= */

// Menggambar hati sesuai darah sekarang: ❤️ = ada, 🖤 = hilang
function renderHearts() {
    document.getElementById('hp-bar').textContent =
        '❤️'.repeat(playerHP) + '🖤'.repeat(maxHP - playerHP);
}

// Pemain terkena serangan sebesar "amount" darah
function damagePlayer(amount) {
    // Jimat menahan serangan: tidak ada darah yang hilang
    if (charmActive) {
        charmActive = false;
        auraEl.classList.remove('active');
        invulnTimer = 0.6;
        playSfx(audio_shield);
        renderPerkBar();
        return;
    }

    playerHP = Math.max(0, playerHP - amount);
    renderHearts();
    playSfx(audio_hurt);

    if (playerHP <= 0) {
        gameOver();
        return;
    }
    // Masih hidup: kebal sementara + berkedip
    invulnTimer = CONFIG.INVULN_TIME;
    dinoEl.classList.add('hurt');
}

// Memulihkan 1 darah. Mengembalikan false jika darah sudah penuh.
function healPlayer(amount) {
    if (playerHP >= maxHP) return false;
    playerHP = Math.min(maxHP, playerHP + amount);
    renderHearts();
    playSfx(audio_heal);
    showToast('+' + amount + ' HP');
    return true;
}


/* =========================================================
   8. KESATRIA (lompat, slide, serang)
   ========================================================= */

// Lompat. Di tanah = lompat biasa. Di udara = lompat kedua (hanya jika skill Double Jump sudah dibeli).
function jump() {
    if (state !== 'playing') return;   // perbaikan bug: setelah mati tidak bisa lompat

    if (!onGround) {
        if (save.skills.double_jump && !usedDoubleJump && doubleJumpCooldown <= 0) {
            usedDoubleJump = true;
            doubleJumpCooldown = CONFIG.DOUBLE_JUMP_COOLDOWN;
            pendingSlide = false;
            dinoVY = CONFIG.DOUBLE_JUMP_SPEED;           // dorongan ke atas kedua kali
            jumpAge = 0.08;                              // langsung ke frame 'naik'
            spawnExplosion(dino.x + dino.w / 2, CONFIG.GROUND + dino.y + 10, 0.45, 'magic');   // percikan kecil
            playSfx(audio_jump);
        }
        return;
    }

    if (sliding) endSlide();           // lompat membatalkan slide
    onGround = false;
    usedDoubleJump = false;
    dinoVY = CONFIG.JUMP_SPEED;
    jumpAge = 0;                       // mulai hitung lama di udara (untuk frame lompat)
    playSfx(audio_jump);
}

// Skill (tombol S): slide di tanah, atau turun cepat lalu slide saat di udara. Ada COOLDOWN.
function slide() {
    if (state !== 'playing') return;
    if (!save.skills.slide) {
        showToast('Skill Slide belum dibeli');
        return;
    }
    if (slideCooldown > 0) return;
    slideCooldown = CONFIG.SLIDE_COOLDOWN;

    if (onGround) {
        startSlide();
    } else {
        dinoVY = -CONFIG.FAST_FALL_SPEED;   // jatuhkan dengan cepat
        pendingSlide = true;                // slide otomatis begitu mendarat
    }
}

function startSlide() {
    sliding = true;
    slideTimer = CONFIG.SLIDE_TIME;
    dino.hit = HIT_SLIDE;                   // hitbox jadi lebih pendek
}

function endSlide() {
    sliding = false;
    dino.hit = HIT_STAND;
}

// Skill Parry (tombol E): membuka "jendela tangkis" singkat. Musuh yang menyentuh kesatria
// selama jendela ini ditangkis & hancur tanpa mengurangi darah (lihat updateObstacles).
function parry() {
    if (state !== 'playing') return;
    if (!save.skills.parry) {
        showToast('Skill Parry belum dibeli');
        return;
    }
    if (parryCooldown > 0 || parryTimer > 0) return;    // masih cooldown / sedang menangkis

    parryTimer = CONFIG.PARRY_WINDOW;
    parryCooldown = CONFIG.PARRY_COOLDOWN;
    dinoEl.classList.add('parrying');
    playSfx(audio_parry);
}

// Parry berhasil menangkis musuh "o"
function parrySuccess(o) {
    destroyObstacle(o);                     // musuh hancur (ada ledakan + suara)
    parryCooldown = 0;                      // hadiah: cooldown parry langsung ulang
    invulnTimer = Math.max(invulnTimer, 0.3);
    playSfx(audio_parry);
    showToast('PARRY!');
}

/* ----- SENJATA & SERANGAN -----
   Tombol serang (klik kanan / F) memakai senjata yang sedang dipakai (WEAPONS[save.weapons.equipped]):
   - Pedang & Scepter: langsung menembakkan proyektil saat tombol DITEKAN.
   - Busur: tombol ditahan dulu (bar tahanan), proyektil keluar saat tombol DILEPAS. */

function currentWeapon() { return WEAPONS[save.weapons.equipped]; }

// Memulai cooldown serangan selama "sec" detik
function startAttackCooldown(sec) {
    attackCooldown = sec;
    attackCooldownTotal = sec;
}

// Dipanggil saat tombol serang DITEKAN
function attack() {
    if (state !== 'playing') return;
    if (attackCooldown > 0 || charging) return;     // masih cooldown / sedang menahan

    const w = currentWeapon();
    if (w.charge) {
        startCharge();                              // Busur: mulai menahan
        return;
    }
    fireWeapon(w, w.damage);
    startAttackCooldown(w.cooldown);
}

// Menembakkan proyektil senjata dengan damage tertentu
function fireWeapon(w, damage) {
    // Animasi serang: Pedang & Scepter memutar 5 frame; Busur hanya 2 frame terakhir (tali dilepas)
    attackAnimTotal = w.charge ? 0.25 : CONFIG.ATTACK_ANIM_TIME;
    attackAnimTimer = attackAnimTotal;
    attackAnimFrom = w.charge ? 3 : 0;
    attackAnimCount = w.charge ? 2 : 5;
    const sound = { sword: audio_attack, bow: audio_bow, scepter: audio_magic }[save.weapons.equipped];
    playSfx(sound);
    fireProjectile(w.projectile, damage);
}

// Membuat 1 proyektil di depan kesatria. kind = 'slash' | 'arrow' | 'magic'
function fireProjectile(kind, damage) {
    const t = PROJECTILE_TYPES[kind];
    // x dihitung supaya UJUNG DEPAN proyektil muncul sejauh t.front di depan kesatria
    const p = createEntity('proj ' + kind, dino.x + dino.w + t.front - t.ax, dino.y + t.y, t.w, t.h, t.hit);
    p.speed = t.speed;
    p.damage = damage;
    p.kind = kind;
    p.age = 0;                                       // lama proyektil sudah melesat (untuk memilih frame)
    p.el.style.backgroundImage = "url('images/effect/" + t.sheet + ".png')";
    p.el.style.backgroundSize = (t.n * 100) + '% 100%';   // 1 frame = selebar elemen
    if (kind === 'arrow') {                          // panah makin besar jika damage-nya makin tinggi
        p.el.style.transformOrigin = 'right center';
        p.el.style.transform = 'scale(' + (1 + (damage - 1) * 0.3) + ')';
    }
    setProjectileFrame(p, 0);
    projectiles.push(p);
    renderEntity(p);
}

// Memilih frame gambar proyektil berdasarkan lama ia melesat
function setProjectileFrame(p, frame) {
    const t = PROJECTILE_TYPES[p.kind];
    if (frame === p.frame) return;
    p.frame = frame;
    p.el.style.backgroundPositionX = (t.n > 1 ? frame / (t.n - 1) * 100 : 0) + '%';
}

// Efek saat proyektil mengenai sesuatu (percikan sihir, anak panah patah, tebasan buyar)
function spawnProjectileImpact(p) {
    const t = PROJECTILE_TYPES[p.kind];
    if (!t) return;                                  // pisau emas tidak punya efek benturan
    spawnFx(t.hitFx, p.x + t.ax, CONFIG.GROUND + p.y + p.h / 2, 1);
}

// ----- Busur: tahan untuk menambah damage -----
function startCharge() {
    charging = true;
    chargeTime = 0;
    chargeEl.classList.remove('hidden');
    updateChargeBar();
}

// Damage sesuai lama tahanan: 0 dtk = 1, 1 dtk = 2, 2 dtk (penuh) = 3
function chargeDamage() {
    const steps = CONFIG.BOW_MAX_DAMAGE - 1;
    return Math.min(CONFIG.BOW_MAX_DAMAGE, 1 + Math.floor(chargeTime / CONFIG.BOW_CHARGE_TIME * steps + 1e-6));
}

// Menggambar bar tahanan di atas kepala kesatria
function updateChargeBar() {
    const ratio = Math.min(1, chargeTime / CONFIG.BOW_CHARGE_TIME);
    chargeFillEl.style.width = (ratio * 100) + '%';
    chargeEl.classList.toggle('full', ratio >= 1);
    chargeEl.style.left = (dino.x + 5) + 'px';
    chargeEl.style.bottom = (CONFIG.GROUND + dino.y + dino.h + 6) + 'px';
}

// Membatalkan tahanan tanpa menembak (saat pause, game over, dll)
function cancelCharge() {
    charging = false;
    chargeTime = 0;
    chargeEl.classList.add('hidden');
}

// Dipanggil saat tombol serang DILEPAS: Busur menembak dengan damage sesuai tahanan
function releaseAttack() {
    if (!charging) return;
    const dmg = chargeDamage();
    cancelCharge();
    if (state !== 'playing') return;

    const w = currentWeapon();
    fireWeapon(w, dmg);
    startAttackCooldown(w.cooldown);
}

/* ----- SPRITE KESATRIA -----
   Gambar kesatria berupa "strip": beberapa frame berjajar dalam satu file PNG (images/knight/*.png).
   setSprite(nama, nomorFrame) memilih strip dan frame yang tampil di layar.
   updateKnightSprite() memilih strip/frame yang cocok dengan keadaan kesatria, dipanggil tiap frame. */
const SPRITE_FRAMES = { run: 6, jump: 5, slide: 4, death: 5, attack_sword: 5, attack_bow: 5, attack_scepter: 5 };
let spriteSheet = '';
let spriteFrame = -1;

function setSprite(sheet, frame) {
    if (sheet !== spriteSheet) {                             // ganti strip
        spriteSheet = sheet;
        spriteEl.dataset.sheet = sheet;                      // CSS memilih file gambar dari nama ini
        spriteEl.style.setProperty('--n', SPRITE_FRAMES[sheet]);   // jumlah frame di strip
        spriteFrame = -1;
    }
    if (frame !== spriteFrame) {                             // ganti frame
        spriteFrame = frame;
        spriteEl.style.setProperty('--f', frame);            // nomor frame yang tampil (mulai dari 0)
    }
}

function updateKnightSprite(dt) {
    const weaponSheet = 'attack_' + save.weapons.equipped;   // attack_sword / attack_bow / attack_scepter
    if (!onGround) jumpAge += dt;

    if (charging) {                                          // Busur: sedang menarik tali
        setSprite(weaponSheet, chargeTime < 0.12 ? 1 : 2);
    } else if (attackAnimTimer > 0) {                        // animasi serang
        const progress = 1 - attackAnimTimer / attackAnimTotal;   // 0 -> 1
        const step = Math.min(attackAnimCount - 1, Math.floor(progress * attackAnimCount));
        setSprite(weaponSheet, attackAnimFrom + step);
    } else if (sliding) {                                    // slide: mulai - meluncur - bangun
        const p = 1 - slideTimer / CONFIG.SLIDE_TIME;
        setSprite('slide', p < 0.15 ? 0 : (p < 0.5 ? 1 : (p < 0.85 ? 2 : 3)));
    } else if (!onGround) {                                  // di udara: frame dipilih dari kecepatan naik/turun
        let f;
        if (jumpAge < 0.07) f = 0;                           // awal lompat
        else if (dinoVY > 300) f = 1;                        // naik
        else if (dinoVY > -300) f = 2;                       // puncak
        else f = dino.y < 45 ? 4 : 3;                        // turun / hampir mendarat
        setSprite('jump', f);
    } else {                                                 // di tanah: berlari, makin cepat makin kencang kakinya
        runClock += dt * (CONFIG.RUN_FPS_BASE + speed / CONFIG.RUN_FPS_DIV);
        setSprite('run', Math.floor(runClock) % SPRITE_FRAMES.run);
    }
}

// Menggerakkan kesatria naik/turun setiap frame (fisika sederhana)
function updateDino(dt) {
    if (onGround) return;

    dinoVY -= CONFIG.GRAVITY * dt;
    dino.y += dinoVY * dt;

    if (dino.y <= 0) {                      // mendarat
        dino.y = 0;
        dinoVY = 0;
        onGround = true;
        usedDoubleJump = false;
        if (pendingSlide) {                 // tadi turun cepat -> langsung slide
            pendingSlide = false;
            startSlide();
        }
    }
}

// Mengurus semua timer kesatria (kebal, jeda serang, slide)
function updateDinoTimers(dt) {
    if (invulnTimer > 0) {
        invulnTimer -= dt;
        if (invulnTimer <= 0) dinoEl.classList.remove('hurt');
    }
    if (attackCooldown > 0) attackCooldown -= dt;
    if (slideCooldown > 0) slideCooldown -= dt;
    if (doubleJumpCooldown > 0) doubleJumpCooldown -= dt;
    if (parryCooldown > 0) parryCooldown -= dt;
    if (parryTimer > 0) {
        parryTimer -= dt;
        if (parryTimer <= 0) dinoEl.classList.remove('parrying');
    }
    if (charging) {                              // Busur: tahanan bertambah selama tombol ditekan
        chargeTime = Math.min(chargeTime + dt, CONFIG.BOW_CHARGE_TIME);
        updateChargeBar();
    }
    for (const id in perkCooldowns) {            // cooldown tiap perk berkurang
        if (perkCooldowns[id] > 0) perkCooldowns[id] -= dt;
    }
    if (attackAnimTimer > 0) attackAnimTimer -= dt;
    if (sliding) {
        slideTimer -= dt;
        if (slideTimer <= 0) endSlide();
    }
}


/* =========================================================
   9. MUSUH (batu, burung, dan versi elit)
   - Musuh biasa: 1 darah. Musuh elit: 3 darah (sprite berbeda + bar kecil).
   - Serangan mengurangi darah; darah 0 = musuh hancur.
   ========================================================= */

// Membuat satu musuh di posisi x. typeKey = 'box' (batu) | 'elite_box' (batu elit) | 'bird' | 'elite_bird' | 'swoop_bird'
function createEnemy(typeKey, x, yOverride) {
    const t = ENEMY_TYPES[typeKey];

    // yOverride (opsional) = paksa tinggi tertentu, dipakai bola api.
    // Gagak punya tinggi acak (rendah / sedang / tinggi)
    let y = (yOverride !== undefined) ? yOverride : t.y;
    if (y === null) {
        const r = Math.random();
        y = r < 0.4 ? CONFIG.BIRD_LOW_Y : (r < 0.7 ? CONFIG.BIRD_MID_Y : CONFIG.BIRD_HIGH_Y);
    }

    // Ukuran & gambar: batu biasa memilih salah satu variasi (kecil, pipih, runcing, besar, lebar, tinggi)
    let w = t.w, h = t.h, hit = t.hit, img = t.img, variant = null;
    if (t.rocks) {
        variant = pickRockVariant();
        w = variant.w; h = variant.h; hit = variant.hit; img = variant.img;
    }

    // Burung peralihan: arah acak. 'down' = mulai di atas lalu turun, 'up' = mulai di bawah lalu naik
    let swoopDir = null;
    if (t.swoop) {
        swoopDir = Math.random() < 0.5 ? 'down' : 'up';
        y = (swoopDir === 'down') ? CONFIG.BIRD_HIGH_Y : CONFIG.BIRD_LOW_Y;
    }

    y += (t.yShift || 0);        // koreksi tinggi sel gambar burung (lihat ENEMY_TYPES)

    const e = createEntity(t.cls, x, y, w, h, hit);
    e.type = typeKey;
    e.variant = variant ? variant.name : null;
    if (img) e.el.style.backgroundImage = "url('images/enemy/" + img + ".png')";   // gambar batu
    if (t.swoop) {
        // fromY = tinggi awal, toY = tinggi tujuan (selisihnya sama dengan jarak antara jalur atas dan bawah)
        e.swoop = { dir: swoopDir, state: 'idle', timer: 0, fromY: y,
                    toY: y + ((swoopDir === 'down') ? (CONFIG.BIRD_LOW_Y - CONFIG.BIRD_HIGH_Y)
                                                    : (CONFIG.BIRD_HIGH_Y - CONFIG.BIRD_LOW_Y)),
                    mark: null };
    }
    e.extraSpeed = t.extra;
    e.hp = t.hp;
    e.maxHp = t.hp;
    e.indestructible = !!t.indestructible;   // true = kebal serangan biasa & pisau emas

    // Musuh dengan darah > 1 diberi bar darah kecil di atasnya
    if (t.hp > 1) {
        const bar = document.createElement('div');
        bar.className = 'enemy-hp';
        e.hpFill = document.createElement('div');
        e.hpFill.className = 'enemy-hp-fill';
        bar.appendChild(e.hpFill);
        e.el.appendChild(bar);
    }

    obstacles.push(e);
    renderEntity(e);
    return e;
}

// Memilih satu variasi batu secara acak sesuai bobotnya (weight) di ROCK_VARIANTS
function pickRockVariant() {
    let total = 0;
    ROCK_VARIANTS.forEach(function (v) { total += v.weight; });
    let r = Math.random() * total;
    for (let i = 0; i < ROCK_VARIANTS.length; i++) {
        r -= ROCK_VARIANTS[i].weight;
        if (r < 0) return ROCK_VARIANTS[i];
    }
    return ROCK_VARIANTS[0];
}

// Memilih jenis musuh secara acak (berdasarkan skor)
// allowSwoop = false -> tidak boleh burung peralihan (dipakai bos, karena jaraknya terlalu dekat untuk peringatan)
function pickEnemyType(birdChance, allowSwoop) {
    if (allowSwoop !== false && score >= CONFIG.SWOOP_START_SCORE && Math.random() < CONFIG.SWOOP_CHANCE) {
        return 'swoop_bird';
    }
    const elite = score >= CONFIG.ELITE_START_SCORE && Math.random() < CONFIG.ELITE_CHANCE;
    const bird = score >= CONFIG.BIRD_START_SCORE && Math.random() < birdChance;
    if (bird) return elite ? 'elite_bird' : 'bird';
    return elite ? 'elite_box' : 'box';
}

// Musuh terkena serangan sebesar "amount" darah
function damageEnemy(e, amount) {
    if (e.indestructible) return;           // bola api tidak bisa dirusak serangan biasa
    e.hp -= amount;
    playSfx(audio_hit);
    flashElement(e.el);
    if (e.hpFill) e.hpFill.style.width = Math.max(0, e.hp / e.maxHp * 100) + '%';
    if (e.hp <= 0) destroyObstacle(e);
}

// Menghancurkan musuh (dengan ledakan)
function destroyObstacle(o) {
    // Efek di tengah hitbox musuh. Batu pecah berkeping-keping, musuh lain meledak jadi api.
    const hb = getHitbox(o);
    const cx = (hb.left + hb.right) / 2;
    const cy = CONFIG.GROUND + (hb.bottom + hb.top) / 2;
    if (o.type === 'box' || o.type === 'elite_box') {
        spawnExplosion(cx, cy, Math.max(0.8, Math.min(1.7, Math.max(o.w, o.h) / 85)), 'stone');
    } else {
        spawnExplosion(cx, cy, o.maxHp > 1 ? 1.5 : (o.type === 'fireball' ? 0.8 : 1), 'fire');
    }
    playSfx(audio_explosion);
    o.el.remove();
    obstacles.splice(obstacles.indexOf(o), 1);
}

// Memunculkan musuh baru tiap jarak tertentu (dihentikan saat ada bos)
function updateSpawner(dt) {
    if (boss) return;                       // saat bos ada, bos yang menyerang

    nextSpawn -= speed * dt;
    if (nextSpawn > 0) return;

    const x = area.clientWidth + 60;
    const enemy = createEnemy(pickEnemyType(CONFIG.BIRD_CHANCE), x);

    // Jarak ke musuh berikutnya: makin cepat game, makin lebar (supaya sempat mendarat).
    // Batu yang lebar diberi jarak tambahan karena kesatria perlu waktu lebih lama untuk melewatinya.
    const isRock = (enemy.type === 'box' || enemy.type === 'elite_box');
    const minGap = speed * 0.85 + 200 + (isRock ? Math.max(0, enemy.w - 80) : 0);
    const gap = randomBetween(minGap, minGap * 1.7);
    nextSpawn = gap;

    // Kadang taruh deretan koin tepat di tengah-tengah antara dua musuh
    if (Math.random() < CONFIG.COIN_PATTERN_CHANCE) createCoinPattern(x + gap / 2);
}

// Perilaku burung peralihan: idle -> warn (tanda "!") -> move (pindah jalur) -> done
function updateSwoop(o, dt) {
    const s = o.swoop;
    if (!s || s.state === 'done') return;

    if (s.state === 'idle') {
        // Mulai peringatan saat sudah cukup dekat. Jarak dihitung supaya setelah peringatan + perpindahan
        // masih tersisa SWOOP_REACT_TIME detik untuk bereaksi. Tidak mulai sebelum burung masuk layar.
        const vel = speed + o.extraSpeed;
        const knightRight = dino.x + dino.w;
        const needed = vel * (CONFIG.SWOOP_WARN_TIME + CONFIG.SWOOP_MOVE_TIME + CONFIG.SWOOP_REACT_TIME);
        const visible = area.clientWidth - knightRight - 60;
        if (o.x - knightRight <= Math.min(needed, visible)) {
            // Layar sempit = jarak pendek: waktu peringatan & perpindahan dipendekkan secukupnya
            // (minimal separuh) supaya sisa waktu bereaksi tetap sekitar SWOOP_REACT_TIME.
            const timeLeft = (o.x - knightRight) / vel;
            const full = CONFIG.SWOOP_WARN_TIME + CONFIG.SWOOP_MOVE_TIME;
            const scale = Math.min(1, Math.max(0.5, (timeLeft - CONFIG.SWOOP_REACT_TIME) / full));
            s.warnTime = CONFIG.SWOOP_WARN_TIME * scale;
            s.moveTime = CONFIG.SWOOP_MOVE_TIME * scale;
            s.state = 'warn';
            s.timer = s.warnTime;
            o.el.classList.add('warning');                          // burung menyala merah
            s.mark = document.createElement('div');                 // tanda "!" + panah arah pindah
            s.mark.className = 'swoop-warn';
            s.mark.textContent = (s.dir === 'down') ? '!▼' : '!▲';
            o.el.appendChild(s.mark);
            playSfx(audio_warn);
        }

    } else if (s.state === 'warn') {
        s.timer -= dt;
        if (s.timer <= 0) {
            s.state = 'move';
            s.timer = s.moveTime;
            o.el.classList.remove('warning');
            if (s.mark) { s.mark.remove(); s.mark = null; }
        }

    } else if (s.state === 'move') {
        s.timer -= dt;
        const k = 1 - Math.max(0, s.timer) / s.moveTime;   // 0 -> 1
        const ease = k * k * (3 - 2 * k);                              // gerak halus
        o.y = s.fromY + (s.toY - s.fromY) * ease;
        if (s.timer <= 0) { o.y = s.toY; s.state = 'done'; }
    }
}

// Menggerakkan musuh & mengecek tabrakan dengan kesatria
function updateObstacles(dt) {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= (speed + o.extraSpeed) * dt;
        updateSwoop(o, dt);                 // khusus burung peralihan (musuh lain diabaikan)
        renderEntity(o);

        if (o.x < -150) {                   // sudah lewat layar -> hapus
            o.el.remove();
            obstacles.splice(i, 1);
            continue;
        }

        // Tabrakan hanya berlaku jika pemain tidak sedang kebal
        if (invulnTimer <= 0 && isColliding(dino, o)) {
            // Sedang Parry -> ditangkis, tidak kena damage
            if (parryTimer > 0 && (!o.indestructible || CONFIG.PARRY_DEFLECTS_FIREBALL)) {
                parrySuccess(o);
                continue;
            }
            destroyObstacle(o);             // musuh yang menabrak ikut hancur
            damagePlayer(1);                // pemain kehilangan 1 darah
            if (state !== 'playing') return;
        }
    }
}

// Efek tambahan saat proyektil mengenai sesuatu: bola sihir Scepter punya peluang memulihkan 1 HP
function onProjectileHit(p) {
    if (p.kind === 'magic' && Math.random() < CONFIG.SCEPTER_HEAL_CHANCE) healPlayer(1);
}

// Menggerakkan semua proyektil (tebasan, panah, bola sihir, pisau emas) dan mengecek apakah mengenai musuh/bos
function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.x += p.speed * dt;
        renderEntity(p);

        // Animasi proyektil (pisau emas tidak punya 'kind', gambarnya tetap)
        if (p.kind) {
            const t = PROJECTILE_TYPES[p.kind];
            p.age += dt;
            const step = Math.floor(p.age * t.fps);
            setProjectileFrame(p, t.hold ? Math.min(t.n - 1, step) : step % t.n);
        }

        let hit = false;

        // Mengenai musuh biasa/elit?
        for (let j = 0; j < obstacles.length; j++) {
            if (obstacles[j].indestructible) continue;      // proyektil menembus bola api tanpa efek
            if (isColliding(p, obstacles[j])) {
                damageEnemy(obstacles[j], p.damage);
                onProjectileHit(p);
                hit = true;
                break;
            }
        }

        // Mengenai bos? (bos yang sedang kabur kebal)
        if (!hit && boss && (boss.state === 'entering' || boss.state === 'fighting') &&
            isColliding(p, boss)) {
            damageBoss(p.damage);
            onProjectileHit(p);
            hit = true;
        }

        // Proyektil hilang jika mengenai sesuatu (dengan efek benturan) atau keluar layar
        if (hit) spawnProjectileImpact(p);
        if (hit || p.x > area.clientWidth + 100) {
            p.el.remove();
            projectiles.splice(i, 1);
        }
    }
}


/* =========================================================
   10. BOS (minibos)
   - Muncul tiap kelipatan skor CONFIG.BOSS_INTERVAL (10000), bertahan CONFIG.BOSS_DURATION (2000 skor).
   - Punya 7 darah, ada bar HP + nama di atas layar.
   - Menyerang dengan melempar batu / burung acak, dan menembakkan BOLA API (kebal serangan senjata & pisau emas, hanya mati oleh Gelombang Kejut).
   - Berdiri di sisi kanan layar; semua proyektil bisa mengenainya dari jauh.
   - Alur status: 'entering' (masuk) -> 'fighting' (bertarung) -> 'retreating' (kabur ke kanan)
   - Dikalahkan sebelum kabur = +50 koin. Kabur duluan = tidak dapat apa-apa.
   - TIPS UJI CEPAT: buka Console browser (F12) saat bermain, ketik:  distance = 9950 * 6
   ========================================================= */

// Cek tiap frame: sudah waktunya bos muncul?
function checkBossSpawn() {
    const cycle = Math.floor(score / CONFIG.BOSS_INTERVAL);   // 0 sebelum 10000, 1 setelah 10000, dst
    if (cycle >= 1 && cycle > lastBossCycle && !boss) {
        lastBossCycle = cycle;
        spawnBoss();
    }
}

// Memunculkan bos dari sisi kanan layar
function spawnBoss() {
    const x = area.clientWidth + 50;
    const e = createEntity('boss', x, 0, 150, 170,
        { left: 30, right: 30, top: 20, bottom: 10 });
    e.hp = CONFIG.BOSS_HP;
    e.maxHp = CONFIG.BOSS_HP;
    e.state = 'entering';
    e.targetX = area.clientWidth - 150 - 80;       // posisi berdiri bos
    e.endScore = score + CONFIG.BOSS_DURATION;     // skor saat bos mulai kabur
    e.attackTimer = 1.2;                           // serangan pertama setelah 1,2 detik
    e.fireQueue = [];                              // antrean bola api yang akan ditembakkan ('low' / 'high')
    e.fireTimer = 0;                               // hitung mundur ke bola api berikutnya
    boss = e;
    renderEntity(boss);

    showBossBar(CONFIG.BOSS_NAME);
    setHellBackground(true);                       // latar berubah menjadi hell
    playSfx(audio_boss);
    showToast('BOS MUNCUL!');
}

// Menampilkan bar HP bos + nama
function showBossBar(name) {
    document.getElementById('boss-name').textContent = name;
    document.getElementById('boss-bar').classList.remove('hidden');
    updateBossBar();
}

// Memperbarui panjang bar HP bos
function updateBossBar() {
    if (!boss) return;
    document.getElementById('boss-fill').style.width = (boss.hp / boss.maxHp * 100) + '%';
    document.getElementById('boss-hp-text').textContent = boss.hp + ' / ' + boss.maxHp;
}

// Menyembunyikan bar HP bos
function hideBossBar() {
    document.getElementById('boss-bar').classList.add('hidden');
}

// Bos terkena serangan
function damageBoss(amount) {
    if (!boss) return;
    boss.hp = Math.max(0, boss.hp - amount);
    playSfx(audio_hit);
    flashElement(boss.el);
    updateBossBar();
    if (boss.hp <= 0) killBoss();
}

// Bos dikalahkan: ledakan + hadiah koin langsung + bar hilang
function killBoss() {
    spawnExplosion(boss.x + boss.w / 2, CONFIG.GROUND + boss.y + boss.h / 2, 2.6, 'fire');
    playSfx(audio_explosion);

    runCoins += CONFIG.BOSS_REWARD;                // hadiah koin langsung
    coinEl.textContent = runCoins;
    showToast('+' + CONFIG.BOSS_REWARD + ' Coin!');

    hideBossBar();
    setHellBackground(false);                      // latar kembali ke rangkaian biasa
    boss.el.remove();
    boss = null;
    nextSpawn = 700;                               // musuh biasa muncul lagi setelah jeda
}

// Bos menyerang biasa: melempar batu / burung dari posisinya
function bossAttack() {
    boss.el.classList.add('attacking');
    setTimeout(function () { if (boss) boss.el.classList.remove('attacking'); }, 400);
    createEnemy(pickEnemyType(CONFIG.BOSS_BIRD_CHANCE, false), boss.x + 10);
}

// Rangkaian bola api yang mungkin dipakai bos. 'low' = rendah (lompat), 'high' = tinggi (jangan lompat).
// Jarak waktu antar bola api (CONFIG.FIREBALL_GAP) cukup untuk mendarat dulu, jadi tetap bisa dihindari.
const FIRE_PATTERNS = [
    ['low'], ['high'],
    ['low', 'high'], ['high', 'low']
];
const FIRE_PATTERNS_ENRAGED = FIRE_PATTERNS.concat([
    ['low', 'high', 'low'], ['high', 'low', 'high']      // lebih panjang saat darah bos tinggal sedikit
]);

// Bos mulai menyiapkan rangkaian bola api (menyala ungu dulu sebagai aba-aba)
function startFirePattern() {
    const enraged = boss.hp <= CONFIG.BOSS_ENRAGE_HP;
    const list = enraged ? FIRE_PATTERNS_ENRAGED : FIRE_PATTERNS;
    boss.fireQueue = list[Math.floor(Math.random() * list.length)].slice();
    boss.fireTimer = CONFIG.BOSS_FIRE_WARN;             // jeda aba-aba sebelum bola api pertama
    boss.el.classList.add('casting');                   // bos menyala ungu

    // Petunjuk sekali per permainan supaya pemain tahu cara menghadapi bola api
    if (!fireHintShown) {
        fireHintShown = true;
        showToast('BOLA API! Hanya V (Gelombang Kejut) yang bisa menghancurkan');
    }
}

// Menembakkan 1 bola api dari posisi bos. kind = 'low' atau 'high'
function spawnFireball(kind) {
    const y = (kind === 'high') ? CONFIG.FIREBALL_HIGH_Y : CONFIG.FIREBALL_LOW_Y;
    createEnemy('fireball', boss.x + 10, y);
    boss.el.classList.add('attacking');
    setTimeout(function () { if (boss) boss.el.classList.remove('attacking'); }, 400);
}

// Mengatur serangan bos saat berdiri jauh (lempar batu/burung atau tembak bola api)
function updateBossAttacks(dt) {
    // Sedang menembakkan rangkaian bola api: tidak melempar batu/burung dulu
    if (boss.fireQueue.length > 0) {
        boss.fireTimer -= dt;
        if (boss.fireTimer <= 0) {
            spawnFireball(boss.fireQueue.shift());
            if (boss.fireQueue.length > 0) {
                boss.fireTimer = CONFIG.FIREBALL_GAP;   // bola api berikutnya
            } else {
                boss.el.classList.remove('casting');    // rangkaian selesai
                boss.attackTimer = randomBetween(CONFIG.BOSS_ATTACK_MIN, CONFIG.BOSS_ATTACK_MAX) + 0.6;
            }
        }
        return;
    }

    boss.attackTimer -= dt;
    if (boss.attackTimer > 0) return;

    if (Math.random() < CONFIG.BOSS_FIREBALL_CHANCE) {
        startFirePattern();
    } else {
        bossAttack();
        const enraged = boss.hp <= CONFIG.BOSS_ENRAGE_HP;   // darah sedikit -> menyerang lebih cepat
        boss.attackTimer = randomBetween(CONFIG.BOSS_ATTACK_MIN, CONFIG.BOSS_ATTACK_MAX) * (enraged ? 0.6 : 1);
    }
}

// Perilaku bos saat 'fighting': berdiri di kanan dan menyerang
function updateBossFight(dt) {
    updateBossAttacks(dt);
}

// Menjalankan perilaku bos tiap frame
function updateBoss(dt) {
    if (!boss) return;

    if (boss.state === 'entering') {
        // Masuk dari kanan sampai posisi berdiri
        boss.x -= CONFIG.BOSS_ENTER_SPEED * dt;
        if (boss.x <= boss.targetX) {
            boss.x = boss.targetX;
            boss.state = 'fighting';
        }

    } else if (boss.state === 'fighting') {
        updateBossFight(dt);
        // Waktu habis (skor sudah bertambah 2000) -> bos kabur ke kanan
        if (score >= boss.endScore) {
            boss.state = 'retreating';
            boss.el.classList.remove('casting');
            hideBossBar();                          // bar HP hilang saat bos pergi
        }

    } else if (boss.state === 'retreating') {
        // Mundur ke kanan sampai keluar layar, lalu dihapus (tanpa hadiah)
        boss.x += CONFIG.BOSS_RETREAT_SPEED * dt;
        if (boss.x > area.clientWidth + 100) {
            setHellBackground(false);               // bos sudah pergi -> latar kembali ke rangkaian biasa
            boss.el.remove();
            boss = null;
            nextSpawn = 700;
            return;
        }
    }
    renderEntity(boss);
}


/* =========================================================
   11. KOIN
   Koin muncul dalam POLA (lurus, lengkung, tangga, zigzag) di antara dua musuh.
   ========================================================= */

// Membuat satu deret koin dengan pola acak, berpusat di centerX
function createCoinPattern(centerX) {
    const pattern = COIN_PATTERNS[Math.floor(Math.random() * COIN_PATTERNS.length)];
    pattern.forEach(function (pos) {
        const coin = createEntity('coin_sprite', centerX - 90 + pos[0], pos[1], 15, 20,
            { left: -8, right: -8, top: -8, bottom: -8 });   // hitbox lebih besar agar mudah diambil
        coins.push(coin);
        renderEntity(coin);
    });
}

function updateCoins(dt) {
    for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.x -= speed * dt;
        renderEntity(c);

        if (c.x < -100) {
            c.el.remove();
            coins.splice(i, 1);
        } else if (isColliding(dino, c)) {
            runCoins++;
            coinEl.textContent = runCoins;
            playSfx(audio_coin);
            c.el.remove();
            coins.splice(i, 1);
        }
    }
}


/* =========================================================
   12. PERK
   Dipakai dengan menekan tombol (C / V / B / N) atau klik tombol di layar.
   Setiap pemakaian mengurangi 1 stok. Stok dibeli di Shop.
   Fungsi aktivasi mengembalikan true jika perk BERHASIL dipakai.
   ========================================================= */

// Jimat: pasang pelindung yang menahan 1 serangan
function activateCharm() {
    if (charmActive) return false;          // sudah aktif, jangan buang stok
    charmActive = true;
    auraEl.classList.add('active');
    playSfx(audio_shield);
    return true;
}

// Gelombang Kejut: melaju dari kesatria ke kanan dan menghancurkan semua musuh yang dilewati
function activateShockwave() {
    if (shockwave) return false;
    const el = document.createElement('div');
    el.className = 'shockwave';
    el.style.bottom = (CONFIG.GROUND - 20) + 'px';
    area.appendChild(el);

    shockwave = { el: el, front: dino.x + dino.w };   // front = posisi ujung gelombang
    el.style.left = shockwave.front + 'px';
    playSfx(audio_shockwave);
    return true;
}

function updateShockwave(dt) {
    if (!shockwave) return;

    shockwave.front += CONFIG.SHOCKWAVE_SPEED * dt;
    shockwave.el.style.left = shockwave.front + 'px';

    // Hancurkan semua musuh (berapa pun darahnya) yang sudah dilewati ujung gelombang
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        if (o.x <= shockwave.front && o.x + o.w > dino.x) destroyObstacle(o);
    }

    if (shockwave.front > area.clientWidth + 150) {
        shockwave.el.remove();
        shockwave = null;
    }
}

// Pisau Emas: lempar pisau yang memberi 5 damage ke musuh pertama yang kena
function throwKnife() {
    const knife = createEntity('knife', dino.x + dino.w - 10, dino.y + 40, 60, 22,
        { left: 0, right: 0, top: 0, bottom: 0 });
    knife.speed = CONFIG.KNIFE_SPEED;
    knife.damage = CONFIG.KNIFE_DAMAGE;
    projectiles.push(knife);
    renderEntity(knife);
    playSfx(audio_attack);
    return true;
}

// Roti: pulihkan 1 darah (tidak terpakai jika darah sudah penuh)
function eatBread() {
    if (!healPlayer(1)) {
        showToast('Darah sudah penuh');
        return false;
    }
    return true;
}

// Daftar fungsi aktivasi tiap perk (nama harus sama dengan di PERKS)
const PERK_ACTIONS = {
    charm: activateCharm,
    shockwave: activateShockwave,
    golden_knife: throwKnife,
    bread: eatBread
};

// Memakai perk berdasarkan id-nya. Setelah berhasil dipakai, perk itu COOLDOWN selama CONFIG.PERK_COOLDOWN detik.
function usePerk(id) {
    if (state !== 'playing') return;
    if (save.inventory[id] <= 0) return;       // stok habis
    if (perkCooldowns[id] > 0) return;         // masih cooldown

    const used = PERK_ACTIONS[id]();
    if (used) {
        save.inventory[id]--;                  // kurangi stok hanya jika berhasil dipakai
        perkCooldowns[id] = CONFIG.PERK_COOLDOWN;   // mulai cooldown (hanya jika berhasil dipakai)
        saveGame();
        renderPerkBar();
    }
}

// Membuat / memperbarui tombol aksi & perk di layar (berguna juga untuk layar sentuh)
function renderPerkBar() {
    const bar = document.getElementById('perk-bar');
    bar.innerHTML = '';
    cdButtons = [];

    // cdKey = 'attack' atau id perk; dipakai updateCooldownUI untuk menampilkan sisa cooldown
    function addButton(keyLabel, icon, countText, title, onClick, extraClass, cdKey) {   // mengembalikan tombolnya
        const btn = document.createElement('button');
        btn.className = 'perk-btn' + (extraClass ? ' ' + extraClass : '');
        btn.tabIndex = -1;                                   // jangan ikut fokus keyboard
        btn.innerHTML = '<span class="perk-key">' + keyLabel + '</span><span>' + icon + '</span>' +
                        (countText ? '<span>' + countText + '</span>' : '') +
                        (cdKey ? '<span class="cd-fill"></span><span class="cd-text"></span>' : '');
        if (cdKey) {
            cdButtons.push({ el: btn, key: cdKey, fill: btn.querySelector('.cd-fill'),
                             text: btn.querySelector('.cd-text'), last: '' });
        }
        btn.title = title;
        // mousedown dicegah supaya tombol tidak "fokus" (agar Spasi tidak menekan tombol ini)
        btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
        btn.addEventListener('click', onClick);
        bar.appendChild(btn);
        return btn;
    }

    // Tombol serang & slide (untuk layar sentuh / tanpa klik kanan)
    const w = currentWeapon();
    const atkBtn = addButton('F', w.icon, '', 'Serang dengan ' + w.name + ' (klik kanan / F)', function () {}, '', 'attack');
    // Tombol serang di layar: tekan = serang, lepas = tembak (untuk Busur yang harus ditahan)
    atkBtn.addEventListener('pointerdown', attack);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        atkBtn.addEventListener(ev, releaseAttack);
    });
    if (save.skills.slide) addButton('S', '💨', '', 'Slide / turun cepat (S)', slide, '', 'slide');
    if (save.skills.double_jump) addButton('2x', '🦘', '', 'Double Jump: tekan lompat lagi di udara', jump, '', 'doublejump');
    if (save.skills.parry) addButton('E', '🤺', '', 'Parry (E)', parry, '', 'parry');

    // Tombol tiap perk
    for (const id in PERKS) {
        const p = PERKS[id];
        const classes = (save.inventory[id] <= 0 ? 'empty' : '') +
                        (id === 'charm' && charmActive ? ' active' : '');
        addButton(p.keyLabel, p.icon, 'x' + save.inventory[id], p.name + ' - ' + p.desc,
                  function () { usePerk(id); }, classes, id);
    }
    updateCooldownUI();
}

// Memperbarui tampilan cooldown di tombol (dipanggil tiap frame). Tombol digelapkan + angka sisa detik.
function updateCooldownUI() {
    cdButtons.forEach(function (b) {
        let remain, total;
        if (b.key === 'attack')     { remain = attackCooldown; total = attackCooldownTotal; }
        else if (b.key === 'slide') { remain = slideCooldown;  total = CONFIG.SLIDE_COOLDOWN; }
        else if (b.key === 'doublejump') { remain = doubleJumpCooldown; total = CONFIG.DOUBLE_JUMP_COOLDOWN; }
        else if (b.key === 'parry') { remain = parryCooldown;  total = CONFIG.PARRY_COOLDOWN; }
        else                        { remain = perkCooldowns[b.key] || 0; total = CONFIG.PERK_COOLDOWN; }
        const label = remain > 0 ? remain.toFixed(1) : '';
        if (label === b.last) return;                    // tidak berubah -> tidak perlu menyentuh layar
        b.last = label;
        b.el.classList.toggle('cooling', remain > 0);
        b.fill.style.height = (remain > 0 ? Math.min(100, remain / total * 100) : 0) + '%';
        b.text.textContent = label;
    });
}


/* =========================================================
   13. GAME LOOP
   Dipanggil browser ~60 kali per detik. "dt" = selisih waktu sejak frame sebelumnya (detik).
   ========================================================= */
let lastTime = 0;

function gameLoop(time) {
    const dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    if (state === 'playing') {
        updateGame(dt);
    } else if (state === 'menu') {
        scrollBackground(CONFIG.MENU_SCROLL_SPEED * dt);
        updateKnightSprite(dt);                            // kesatria berlari di menu
    }
    // state === 'gameover' -> semuanya diam (kesatria tidak bisa bergerak)

    requestAnimationFrame(gameLoop);
}

// Semua yang diperbarui tiap frame saat game berjalan
function updateGame(dt) {
    // 1. Kecepatan naik pelan-pelan
    speed = Math.min(speed + CONFIG.SPEED_ACCEL * dt, CONFIG.MAX_SPEED);

    // 2. Jarak, skor, background, dan cek bos
    distance += speed * dt;
    const newScore = Math.floor(distance / CONFIG.PX_PER_SCORE);
    if (newScore !== score) {
        score = newScore;
        scoreEl.textContent = score;
        setBiome(Math.floor(score / CONFIG.BG_CHANGE_SCORE) % BACKGROUNDS.length);
        checkBossSpawn();
    }
    scrollBackground(speed * CONFIG.BG_PARALLAX * dt);

    // 3. Kesatria
    updateDinoTimers(dt);
    updateDino(dt);
    updateKnightSprite(dt);

    // 4. Musuh & bos
    updateSpawner(dt);
    updateBoss(dt);

    // 5. Serangan (peluru & gelombang kejut) dulu, baru tabrakan musuh
    updateProjectiles(dt);
    updateShockwave(dt);
    updateObstacles(dt);
    if (state !== 'playing') return;

    // 6. Koin
    updateCoins(dt);

    // 7. Tampilkan posisi kesatria terbaru + cooldown di tombol
    renderEntity(dino);
    updateCooldownUI();
}


/* =========================================================
   14. STATUS GAME (mulai, game over, menu)
   ========================================================= */
function setState(newState) {
    state = newState;
    board.dataset.state = newState;
}

const screens = {
    menu: document.getElementById('menu-screen'),
    settings: document.getElementById('settings-screen'),
    shop: document.getElementById('shop-screen'),
    gameover: document.getElementById('game-over'),
    pause: document.getElementById('pause-screen'),
    quit: document.getElementById('quit-screen')
};

// Menampilkan satu layar saja. null = sembunyikan semua.
function showScreen(name) {
    for (const key in screens) {
        screens[key].classList.toggle('hidden', key !== name);
    }
}

// Mengembalikan semua data game ke kondisi awal
function resetGame() {
    // Hapus semua objek yang masih ada
    obstacles.concat(coins, projectiles).forEach(function (o) { o.el.remove(); });
    obstacles = [];
    coins = [];
    projectiles = [];
    if (boss) boss.el.remove();
    boss = null;
    lastBossCycle = 0;
    shockwave = null;
    area.querySelectorAll('.fx, .shockwave').forEach(function (el) { el.remove(); });
    board.querySelectorAll('.toast').forEach(function (el) { el.remove(); });
    hideBossBar();
    setHellBackground(false);

    // Reset angka-angka
    speed = CONFIG.START_SPEED;
    distance = 0;
    score = 0;
    runCoins = 0;
    nextSpawn = 700;
    dino.y = 0;
    dino.hit = HIT_STAND;
    dinoVY = 0;
    onGround = true;
    sliding = false;
    pendingSlide = false;
    cancelCharge();
    attackCooldown = 0;
    attackCooldownTotal = CONFIG.ATTACK_COOLDOWN;
    slideCooldown = 0;
    doubleJumpCooldown = 0;
    usedDoubleJump = false;
    parryTimer = 0;
    parryCooldown = 0;
    perkCooldowns = {};          // semua perk siap dipakai di awal permainan
    fireHintShown = false;
    attackAnimTimer = 0;
    jumpAge = 0;
    runClock = 0;
    invulnTimer = 0;
    charmActive = false;

    // Darah pemain: dasar + tambahan dari power up HP
    maxHP = CONFIG.BASE_HP + save.levels.hp * CONFIG.HP_PER_LEVEL;
    playerHP = maxHP;

    // Reset tampilan
    scoreEl.textContent = '0';
    coinEl.textContent = '0';
    dinoEl.className = '';
    setSprite('run', 0);
    auraEl.classList.remove('active');
    setBiome(0, true);                 // kembali ke background pertama tanpa fade
    renderEntity(dino);
    renderHearts();
    renderPerkBar();
}

function startGame() {
    resetGame();
    setState('playing');
    showScreen(null);
    playMusic();
}

// Game over: dipanggil saat darah pemain habis
function gameOver() {
    setState('gameover');

    cancelCharge();
    dinoEl.classList.remove('hurt', 'parrying');
    dinoEl.classList.add('dead');       // CSS memutar animasi jatuh (death.png) lalu berhenti di frame terakhir
    setSprite('death', 0);

    spawnExplosion(dino.x + dino.w / 2, CONFIG.GROUND + dino.y + dino.h / 2, 1.7, 'fire');
    audio_music.pause();
    playSfx(audio_explosion);
    // Setelah suara ledakan selesai, mainkan suara kalah (hanya sekali)
    audio_explosion.onended = function () {
        audio_explosion.onended = null;
        playSfx(audio_lose);
    };

    // Simpan koin & skor terbaik
    save.coins += runCoins;
    if (score > save.best) save.best = score;
    saveGame();

    document.getElementById('final_score').textContent = score;
    document.getElementById('best_score').textContent = save.best;
    document.getElementById('final_coin').textContent = runCoins;
    showScreen('gameover');
}

function retryGame() { startGame(); }

// ----- PAUSE (tombol Esc) -----
// Saat status 'paused', game loop tidak memperbarui apa pun, jadi semuanya berhenti.
function pauseGame() {
    if (state !== 'playing') return;
    cancelCharge();                              // tahanan Busur dibatalkan saat pause
    document.getElementById('pause-score').textContent = score;
    document.getElementById('pause-coin').textContent = runCoins;
    setState('paused');
    showScreen('pause');
}

function resumeGame() {
    if (state !== 'paused') return;
    setState('playing');
    showScreen(null);
}

// Dari pause kembali ke menu: koin & skor terbaik permainan ini tetap disimpan
function quitRunToMenu() {
    save.coins += runCoins;
    if (score > save.best) save.best = score;
    saveGame();
    goMenu();
}

// ----- KELUAR GAME -----
// Browser biasanya TIDAK mengizinkan halaman menutup tab-nya sendiri (kecuali dibuka lewat script),
// jadi kalau window.close() gagal, ditampilkan layar "Terima kasih" agar pemain menutup tab sendiri.
function quitGame() {
    audio_music.pause();
    window.close();
    showScreen('quit');
}

function goMenu() {
    resetGame();
    setState('menu');
    updateMenuCoin();
    showScreen('menu');
    playMusic();
}


/* =========================================================
   15. UI (menu, setting, shop)
   ========================================================= */
function updateMenuCoin() {
    document.getElementById('menu-coin').textContent = save.coins;
}

// ----- SETTING -----
const sliderSfx = document.getElementById('slider-sfx');
const sliderMusic = document.getElementById('slider-music');

function renderSettings() {
    sliderSfx.value = Math.round(save.sfxVol * 100);
    sliderMusic.value = Math.round(save.musicVol * 100);
    document.getElementById('value-sfx').textContent = sliderSfx.value + '%';
    document.getElementById('value-music').textContent = sliderMusic.value + '%';
}

sliderSfx.addEventListener('input', function () {
    save.sfxVol = sliderSfx.value / 100;
    document.getElementById('value-sfx').textContent = sliderSfx.value + '%';
    saveGame();
});
sliderSfx.addEventListener('change', function () { playSfx(audio_coin); });   // contoh suara

sliderMusic.addEventListener('input', function () {
    save.musicVol = sliderMusic.value / 100;
    document.getElementById('value-music').textContent = sliderMusic.value + '%';
    applyMusicVolume();
    saveGame();
});

// ----- SHOP -----
let shopTab = 'powerup';     // tab yang sedang dibuka: 'powerup' | 'skill' | 'weapon' | 'perk'

// Menambah satu baris item ke daftar Shop
function addShopRow(list, icon, name, desc, meta, btnText, disabled, done, onClick) {
    const row = document.createElement('div');
    row.className = 'shop-item';
    row.innerHTML =
        '<div class="shop-icon">' + icon + '</div>' +
        '<div><div class="shop-name">' + name + '</div>' +
        '<div class="shop-desc">' + desc + '</div>' +
        '<div class="shop-meta">' + meta + '</div></div>';

    const btn = document.createElement('button');
    btn.className = 'shop-buy' + (done ? ' done' : '');
    btn.textContent = btnText;
    btn.disabled = disabled;
    btn.addEventListener('click', onClick);
    row.appendChild(btn);
    list.appendChild(row);
}

// Menggambar ulang isi Shop sesuai tab yang aktif
function renderShop() {
    document.getElementById('shop-coin').textContent = save.coins;
    document.querySelectorAll('.tab').forEach(function (t) {
        t.classList.toggle('active', t.dataset.tab === shopTab);
    });

    const list = document.getElementById('shop-list');
    list.innerHTML = '';

    if (shopTab === 'powerup') {
        for (const id in POWERUPS) {
            const p = POWERUPS[id];
            const level = save.levels[id];
            const maxed = level >= p.maxLevel;
            const price = p.basePrice + p.priceStep * level;       // 100, 200, 300
            const pips = '●'.repeat(level) + '○'.repeat(p.maxLevel - level);
            addShopRow(list, p.icon, p.name, p.desc,
                'Level <span class="pips">' + pips + '</span> &middot; ' + p.stat(level),
                maxed ? 'MAX' : 'Beli ' + price,
                maxed || save.coins < price, maxed,
                function () { buyUpgrade(id); });
        }

    } else if (shopTab === 'skill') {
        for (const id in SKILLS) {
            const s = SKILLS[id];
            const owned = save.skills[id];
            addShopRow(list, s.icon, s.name, s.desc,
                owned ? 'Sudah dimiliki' : 'Belum dimiliki',
                owned ? 'Dimiliki' : 'Beli ' + s.price,
                owned || save.coins < s.price, owned,
                function () { buySkill(id); });
        }

    } else if (shopTab === 'weapon') {
        for (const id in WEAPONS) {
            const wp = WEAPONS[id];
            const owned = save.weapons.owned[id];
            const equipped = save.weapons.equipped === id;
            addShopRow(list, wp.icon, wp.name, wp.desc,
                equipped ? 'Sedang dipakai' : (owned ? 'Dimiliki' : 'Belum dimiliki'),
                equipped ? 'Dipakai' : (owned ? 'Pakai' : 'Beli ' + wp.price),
                equipped || (!owned && save.coins < wp.price), equipped,
                function () { if (owned) equipWeapon(id); else buyWeapon(id); });
        }

    } else {
        for (const id in PERKS) {
            const p = PERKS[id];
            addShopRow(list, p.icon, p.name + ' [' + p.keyLabel + ']', p.desc,
                'Dimiliki: ' + save.inventory[id],
                'Beli ' + p.price,
                save.coins < p.price, false,
                function () { buyPerk(id); });
        }
    }
}

// Setelah membeli: simpan, bunyikan suara, perbarui tampilan
function afterPurchase() {
    saveGame();
    playSfx(audio_coin);
    renderShop();
    updateMenuCoin();
}

// Membeli 1 level power up
function buyUpgrade(id) {
    const p = POWERUPS[id];
    const level = save.levels[id];
    const price = p.basePrice + p.priceStep * level;
    if (level >= p.maxLevel || save.coins < price) return;
    save.coins -= price;
    save.levels[id]++;
    afterPurchase();
}

// Membeli skill (sekali saja)
function buySkill(id) {
    const s = SKILLS[id];
    if (save.skills[id] || save.coins < s.price) return;
    save.coins -= s.price;
    save.skills[id] = true;
    afterPurchase();
}

// Memakai senjata yang sudah dimiliki
function equipWeapon(id) {
    if (!save.weapons.owned[id]) return;
    save.weapons.equipped = id;
    afterPurchase();
}

// Membeli senjata (sekali), langsung dipakai
function buyWeapon(id) {
    const price = WEAPONS[id].price;
    if (save.weapons.owned[id] || save.coins < price) return;
    save.coins -= price;
    save.weapons.owned[id] = true;
    save.weapons.equipped = id;
    afterPurchase();
}

// Membeli 1 stok perk
function buyPerk(id) {
    const price = PERKS[id].price;
    if (save.coins < price) return;
    save.coins -= price;
    save.inventory[id]++;
    afterPurchase();
}

// Klik tab Shop
document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
        shopTab = tab.dataset.tab;
        renderShop();
    });
});

// ----- TOMBOL-TOMBOL MENU -----
document.getElementById('btn-play').addEventListener('click', startGame);
document.getElementById('btn-setting').addEventListener('click', function () {
    renderSettings();
    showScreen('settings');
});
document.getElementById('btn-shop').addEventListener('click', function () {
    renderShop();
    showScreen('shop');
});
document.getElementById('btn-settings-back').addEventListener('click', function () { showScreen('menu'); });
document.getElementById('btn-shop-back').addEventListener('click', function () { showScreen('menu'); });
document.getElementById('retry-button').addEventListener('click', retryGame);
document.getElementById('btn-resume').addEventListener('click', resumeGame);
document.getElementById('btn-pause-menu').addEventListener('click', quitRunToMenu);
document.getElementById('btn-quit').addEventListener('click', quitGame);
document.getElementById('btn-quit-back').addEventListener('click', function () { showScreen('menu'); playMusic(); });
document.getElementById('menu-button').addEventListener('click', goMenu);

// Semua tombol dengan class "btn" berbunyi "klik" saat ditekan
document.querySelectorAll('.btn').forEach(function (btn) {
    btn.addEventListener('click', function () { playSfx(audio_click); });
});


/* =========================================================
   16. INPUT (keyboard & mouse)
   Tombol di bawah ini TETAP (tidak bisa diganti pemain), dijelaskan di Setting.
     Lompat : Klik Kiri / Spasi / Panah Atas / W
     Serang : Klik Kanan / F (Busur: tahan lalu lepas)
     Slide  : S (skill)
     Parry  : E (skill)    Double Jump: tekan lompat lagi di udara (skill)
     Perk   : C Jimat, V Gelombang Kejut, B Pisau Emas, N Roti
     Retry  : R (saat Game Over)
   ========================================================= */
window.addEventListener('keydown', function (e) {
    if (e.repeat) return;                       // abaikan jika tombol ditahan


    // Esc: pause / lanjutkan saat bermain; di menu = kembali dari Setting/Shop/Keluar
    if (e.code === 'Escape') {
        if (state === 'playing') pauseGame();
        else if (state === 'paused') resumeGame();
        else if (state === 'menu' && screens.menu.classList.contains('hidden')) {
            showScreen('menu');
            if (audio_music.paused) playMusic();
        }
        return;
    }

    if (state === 'gameover' && e.code === 'KeyR') {
        retryGame();
        return;
    }
    if (state !== 'playing') return;            // di luar game berjalan, input diabaikan

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();                     // cegah halaman ikut scroll
        jump();
        return;
    }
    if (e.code === 'KeyF') { attack(); return; }
    if (e.code === 'KeyS') { slide(); return; }
    if (e.code === 'KeyE') { parry(); return; }

    // Perk: cari perk yang tombolnya cocok
    for (const id in PERKS) {
        if (e.code === PERKS[id].code) usePerk(id);
    }
});

// Tombol serang dilepas -> Busur menembak (Pedang & Scepter tidak terpengaruh)
window.addEventListener('keyup', function (e) {
    if (e.code === 'KeyF') releaseAttack();
});
window.addEventListener('pointerup', function (e) {
    if (e.button === 2) releaseAttack();
});
window.addEventListener('blur', cancelCharge);     // jendela kehilangan fokus -> batalkan tahanan

// Pindah tab / jendela saat bermain -> otomatis pause supaya tidak kena rintangan
document.addEventListener('visibilitychange', function () {
    if (document.hidden && state === 'playing') pauseGame();
});

// Mouse: klik kiri (button 0) = lompat, klik kanan (button 2) = serang
board.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button, input')) return;
    if (e.button === 0) jump();
    else if (e.button === 2) attack();
});

// Matikan menu klik-kanan bawaan browser di dalam game
board.addEventListener('contextmenu', function (e) { e.preventDefault(); });

// Browser memblokir suara sebelum pemain berinteraksi -> mulai backsound saat input pertama
function startMusicOnFirstInput() {
    playMusic();
    window.removeEventListener('pointerdown', startMusicOnFirstInput);
    window.removeEventListener('keydown', startMusicOnFirstInput);
}
window.addEventListener('pointerdown', startMusicOnFirstInput);
window.addEventListener('keydown', startMusicOnFirstInput);


/* =========================================================
   17. MULAI GAME
   ========================================================= */
applyMusicVolume();
document.documentElement.style.setProperty('--fw', CONFIG.SPRITE_SIZE + 'px');   // ukuran frame sprite untuk CSS
renderSettings();
updateMenuCoin();
resetGame();
showScreen('menu');
requestAnimationFrame(gameLoop);
