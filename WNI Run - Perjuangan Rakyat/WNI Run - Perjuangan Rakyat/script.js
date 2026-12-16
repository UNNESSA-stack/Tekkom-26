'use strict';
///////////////////////////////////////////////
/////////////////// KONFIGURASI ///////////////
///////////////////////////////////////////////
// Semua satuan memakai "unit dunia" (tinggi dunia tampil ~720 unit; otomatis
// diskalakan ke layar), jadi gameplay sama di layar kecil maupun besar.
const CONFIG = {
    playerX: 170,           // posisi X karakter saat bermain
    boxSize: 64,            // ukuran 1 kotak rintangan
    coinSpacing: 50,

    // Fisika lompat (sama seperti versi sebelumnya)
    jumpVelocity: 900,      // kecepatan awal lompat (unit/detik)
    gravity: 2000,          // gravitasi saat naik
    fallMultiplier: 1,      // gravitasi lebih berat saat turun
    apexHangFactor: 0.6,    // gravitasi lebih ringan di puncak -> ada "hang time"
    jumpCut: 0.45,          // lepas tombol lebih awal -> lompatan lebih pendek
    jumpBufferTime: 0.12,   // toleransi menekan lompat sesaat sebelum mendarat (detik)
    coyoteTime: 0.08,       // toleransi lompat sesaat setelah meninggalkan tanah
    maxJumps: 2,            // 2 = double jump (1 = lompat biasa saja)
    doubleJumpVelocity: 820,// kecepatan lompatan kedua
    doubleJumpDelay: 0.1,   // jeda minimum sebelum lompatan kedua boleh dipakai (detik)
    fastFall: 3,            // tahan tombol bawah di udara -> jatuh lebih cepat

    // Nyawa & item kekuatan
    hp: 5,                  // HP awal (3 kali kena baru kalah)
    invulnTime: 1.6,        // detik kebal setelah terkena rintangan
    firstPower: 2200,       // jarak sebelum item kekuatan pertama muncul
    powerGap: [3800, 6500], // jarak antar item kekuatan (acak)
    powers: {
        apar:   { time: 5,  height: 170 },            // terbang
        magnet: { time: 8,  radius: 300 },            // tarik uang
        kopi:   { time: 10, mult: 2, jump: 1.1 }      // uang x2 + lompat lebih tinggi
    },
    // Siklus latar (saat latar = Otomatis): hutan x3 atau x5 -> lalu kota -> ulang.
    // Satu "segmen" = bgInterval meter. Hutan berulang 3 atau 5 segmen (acak), tiap gedung 1 segmen.
    bgInterval: 1000,
    forestRepeats: [2, 4],   // tile hutan polos sebelum tiap gedung (+ ~1 tile hutan di gambar transisi => total 3 atau 5)
    cityOrder: ['kopdes', 'ikn', 'monas', 'istana'],
    
    menuSpeed: 95,          // kecepatan dunia di menu utama

    debug: false            // tekan tombol H saat bermain untuk melihat hitbox
};

// Tingkat kesulitan (Normal = nilai asli game ini)
const DIFFICULTY = {
    santai: { baseSpeed: 290, maxSpeed: 350, accel: 0.015, minGapTime: 0.95, gapRandomTime: 1.1 },
    normal: { baseSpeed: 340, maxSpeed: 400, accel: 0.02,  minGapTime: 0.85, gapRandomTime: 1 },
    sulit:  { baseSpeed: 400, maxSpeed: 520, accel: 0.03,  minGapTime: 0.82, gapRandomTime: 0.9 }
};

// Rintangan selain kotak. hit = kotak tabrakan relatif terhadap sisi kiri rintangan
// (l = geser dari kiri, w/h = ukuran, lift = tinggi dari dasar). extra = kecepatan tambahan
// di atas kecepatan dunia. gap = tambahan jarak aman setelah rintangan ini (x kecepatan).
const OBS = {
    mbg:  { name: 'Mobil MBG',        tip: 'Lompat!',                  w: 250, h: 110, extra: 110, gap: 0.4,
            hit: [{ l: 24, w: 202, h: 90, lift: 6 }] },
    palm: { name: 'Sawit Terbakar',   tip: 'Lompat tinggi / double jump', w: 128, h: 218, extra: 0, gap: 0.1,
            hit: [{ l: 46, w: 36, h: 150, lift: 0 }, { l: 28, w: 72, h: 46, lift: 0 }] },
    gas:  { name: 'Gas Melon Terbang', tip: 'Menunduk (↓ / S)!',       w: 150, h: 73,  extra: 70, gap: 0.2, flyBase: 86,
            hit: [{ l: 44, w: 62, h: 56, lift: 16 }] }
};

// Musik latar (folder sound/).
// Menu & awal permainan: Himawari. Lagu TIDAK berganti mengikuti latar gedung - diputar sampai habis lalu lagu berikutnya di "playlist".
// Begitu memasuki area boss, lagu berganti ke Sanjou (diulang selama boss); setelah boss selesai lanjut ke lagu playlist berikutnya.
const MUSIC = {
    fadeTime: 2.2,            // lama crossfade antar lagu (detik)
    tracks: {
        sanjou:   { src: 'sound/jkt-sanjou.mp3',      title: 'JKT48 - JKT Sanjou (8-bit)' },
        gomen:    { src: 'sound/gomen-ne-summer.mp3', title: 'JKT48 - Gomen ne Summer (8-bit)' },
        heavy:    { src: 'sound/heavy-rotation.mp3',  title: 'JKT48 - Heavy Rotation (8-bit)' },
        himawari: { src: 'sound/himawari.mp3',        title: 'JKT48 - Himawari (8-bit)' }
    },
    menu: 'himawari',
    playlist: ['himawari', 'heavy', 'gomen'],     // urutan lagu saat berjalan (tanpa mengikuti latar)
    boss: 'sanjou'                                // lagu area boss
};

// ground = posisi kaki karakter (pecahan tinggi layar) pada tiap latar
const BACKGROUNDS = [
    { key: 'hutan',   name: 'Hutan',          type: 'forest', src: 'images/background/bg-hutan.webp',   ground: 0.86, dust: '#c98b52' },
    { key: 'kopdes',  name: 'Kopdes',         type: 'city',   src: 'images/background/bg-kopdes.webp', trans: 'images/background/trans-kopdes.webp', zone: [0.2448, 0.6151],  ground: 0.86, dust: '#c98b52', place: 'Koperasi Pondok Pinda (Kopdes)' },
    { key: 'ikn',     name: 'IKN',            type: 'city',   src: 'images/background/bg-ikn.webp', trans: 'images/background/trans-ikn.webp', zone: [0.4036, 0.7819],     ground: 0.86, dust: '#c98b52', place: 'Ibu Kota Nusantara (IKN)' },
    { key: 'monas',   name: 'Monas',          type: 'city',   src: 'images/background/bg-monas.webp', trans: 'images/background/trans-monas.webp', zone: [0.4416, 0.8381],   ground: 0.86, dust: '#c98b52', place: 'Monumen Nasional (Monas)' },
    { key: 'istana',  name: 'Istana Merdeka', type: 'city',   src: 'images/background/bg-istana.webp', trans: 'images/background/trans-istana.webp', zone: [0.3575, 0.6753],  ground: 0.86, dust: '#c98b52', place: 'Istana Merdeka' }
];
const bgByKey = (k) => BACKGROUNDS.find(b => b.key === k);

// Karakter. Frame dibaca dari atlas (images/sprites/*.webp).
// Ketiga karakter (Rakyat Biasa, Mahasiswa, Pejabat) memakai tata letak yang sama: SATU atlas per karakter, 8 kolom. Semua pose (lari, lompat, slide, kena damage, mati)
// berada di atlas yang sama dengan skala piksel yang sama, jadi ukuran karakter selalu konsisten antar pose.
// Urutan frame: 0-3 diam, 4-7 jalan, 8-12 lari, 13-18 lompat, 19-23 slide, 24-29 serang, 30-33 kena damage, 34-42 mati.
const ATLAS_ANIMS = {
    idle:    { f: [0, 1, 2, 3, 2, 1], fps: 5 },
    walk:    { f: [4, 0, 5, 1, 6, 2, 7, 3], fps: 6 },   // langkah (frame walk) diselingi pose lewat (frame idle) supaya gerak jalan lebih halus
    run:     { f: [8, 9, 10, 11, 12] },
    takeoff: { f: [13] },
    rise:    { f: [14] },
    apex:    { f: [16] },
    fall:    { f: [17] },
    land:    { f: [18] },
    duck:    { f: [21] },
    flip:    { f: [15] },        // salto double jump (lutut ditekuk)
    hit:     { f: [30] }
};
const makePose = (deathHead) => ({
    slide: [19, 20, 21], slideFps: 8, slideEnd: 23,     // jongkok -> badan turun -> meluncur (ditahan) -> bangkit saat tombol dilepas
    hurt: [30, 31, 32, 33], hurtTime: 0.4,              // kena damage (dipetakan ke lama efek terpental)
    death: [34, 35, 36, 37, 38, 39, 40, 41, 42], deathLand: 4, deathFps: 7,   // 0-3 terpental di udara, 4-8 jatuh & terkapar
    deathHead,   // posisi kepala per frame mati (untuk bintang pusing), pecahan dari drawH
});
function makeCharacter(name, src, cell, hb, deathHead) {
    return {
        name, src,
        cols: 8, fw: cell.fw, fh: cell.fh, drawH: cell.drawH,
        pose: makePose(deathHead),                      // pose slide, kena damage, mati dari atlas yang sama
        // hitbox pas dengan gambar; dw/dh/dx = saat meluncur (slide)
        hb,
        duck: { sx: 1, sy: 1, rot: 0 },
        anims: ATLAS_ANIMS
    };
}
const CHARACTERS = {
    rakyat: makeCharacter('Rakyat Biasa', 'images/sprites/rakyat.webp', { fw: 336, fh: 284, drawH: 164.49 },
        { w: 75.6, h: 148.8, x: -0.8, dw: 101.9, dh: 78.0, dx: -6.3 }, [[0.0335, 0.6849], [0.0132, 0.6391], [-0.0397, 0.5826], [-0.0167, 0.5053], [-0.0245, 0.3604], [-0.0307, 0.2625], [-0.0364, 0.2389], [-0.1056, 0.338], [0.183, 0.3239]]),
    mahasiswa: makeCharacter('Mahasiswa', 'images/sprites/mahasiswa.webp', { fw: 346, fh: 286, drawH: 165.65 },
        { w: 76.5, h: 146.9, x: -0.7, dw: 106.0, dh: 78.0, dx: -6.9 }, [[0.0241, 0.7573], [0.0113, 0.7281], [-0.0473, 0.664], [-0.0108, 0.5895], [-0.0307, 0.3741], [-0.0388, 0.2664], [-0.0374, 0.2477], [-0.0938, 0.3531], [0.1766, 0.3217]]),
    pejabat: makeCharacter('Pejabat', 'images/sprites/pejabat.webp', { fw: 348, fh: 296, drawH: 171.44 },
        { w: 76.1, h: 154.6, x: -1.2, dw: 109.5, dh: 78.0, dx: -6.7 }, [[0.0301, 0.7633], [0.0141, 0.6791], [-0.0465, 0.6519], [-0.0054, 0.5856], [-0.0231, 0.3966], [-0.036, 0.2669], [-0.0293, 0.2632], [-0.0946, 0.4054], [0.1436, 0.3277]])
};

// Uang Rupiah. Koin logam (sering) dan uang kertas (langka, nilai besar).
const POWERS = {
    apar:   { name: 'APAR Terbang',   color: '#ff5a4a', tip: 'Terbang 5 detik & kebal rintangan. Tahan lompat = naik, ▼ = turun.' },
    magnet: { name: 'Magnet Dompet',  color: '#4fd8ff', tip: 'Menarik semua uang di sekitar selama 8 detik.' },
    ayam:   { name: 'Ayam Goreng',    color: '#ffb347', tip: 'Menambah 1 HP.' },
    kopi:   { name: 'Kopi Semangat',  color: '#d9a066', tip: 'Uang x2 dan lompat lebih tinggi selama 10 detik.' }
};
const COINS = [
    { id: 'c100',  value: 100,  label: '100',   ring: '#e08a3c', ringD: '#a85a1c', mid: '#f4b068', midD: '#c97a30', weight: 60 },
    { id: 'c500',  value: 500,  label: '500',   ring: '#dfe6ec', ringD: '#98a6b3', mid: '#f5f9fc', midD: '#bfcad4', weight: 30 },
    { id: 'c1000', value: 1000, label: '1000',  ring: '#d9e0e6', ringD: '#94a2af', mid: '#ffd23a', midD: '#e0a000', weight: 10 }
];
const NOTES = [
    { id: 'n2k',   value: 2000,   label: '2.000',   base: '#8f9aa6', light: '#cfd7de', dark: '#56616c', weight: 35 },
    { id: 'n5k',   value: 5000,   label: '5.000',   base: '#b07548', light: '#e3bf9d', dark: '#6e4426', weight: 28 },
    { id: 'n10k',  value: 10000,  label: '10.000',  base: '#7d4fb3', light: '#c7acea', dark: '#48267a', weight: 20 },
    { id: 'n20k',  value: 20000,  label: '20.000',  base: '#3f9f5b', light: '#a2dcb2', dark: '#1f6a37', weight: 10 },
    { id: 'n50k',  value: 50000,  label: '50.000',  base: '#3b82d0', light: '#a0cdf7', dark: '#1d4f8f', weight: 5 },
    { id: 'n100k', value: 100000, label: '100.000', base: '#dc4343', light: '#f7a8a8', dark: '#8d1f1f', weight: 2 }
];

const INK = '#1d1a26';

///////////////////////////////////////////////
/////////////////// HELPER ////////////////////
///////////////////////////////////////////////
const $ = (id) => document.getElementById(id);
function rand(min, max) { return Math.random() * (max - min) + min; }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function approach(v, target, step) { return v < target ? Math.min(target, v + step) : Math.max(target, v - step); }
function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function fmtRp(n) { return 'Rp ' + fmtNum(n); }
function weighted(list) {
    let total = 0;
    for (const x of list) total += x.weight;
    let r = Math.random() * total;
    for (const x of list) { if ((r -= x.weight) <= 0) return x; }
    return list[0];
}
// Saat dibuka langsung lewat file:// (tanpa server), gambar dianggap lintas-asal sehingga canvas "tainted" dan toDataURL() ditolak.
// setImgFromCanvas mencoba dataURL; kalau ditolak, <img> diganti elemen <canvas> salinan (tampilan sama, tanpa perlu server).
function setImgFromCanvas(img, cv) {
    try { img.src = cv.toDataURL(); return img; } catch (e) {
        const c = makeCanvas(cv.width, cv.height); c.getContext('2d').drawImage(cv, 0, 0);
        c.id = img.id; c.className = img.className; c.alt = '';
        const w = img.getAttribute('width'), h = img.getAttribute('height');
        c.style.cssText = img.style.cssText;
        if (w) c.style.width = w + 'px'; if (h) c.style.height = h + 'px';
        if (!w && !h) { c.style.height = '36px'; c.style.width = 'auto'; c.style.maxWidth = '72px'; c.style.objectFit = 'contain'; }
        if (img.parentNode) img.replaceWith(c);
        return c;
    }
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function loadImage(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(img);   // jangan memblokir game bila 1 gambar gagal
        img.src = src;
    });
}
function ready(img) { return !!img && (img instanceof HTMLCanvasElement ? img.width > 0 : (img.complete && img.naturalWidth > 0)); }

///////////////////////////////////////////////
/////////////////// PENGATURAN ////////////////
///////////////////////////////////////////////
const SETTINGS_KEY = 'dinoRun.settings.v1';
const STATS_KEY = 'dinoRun.stats.v1';
const defaultSettings = { sound: true, volume: 0.8, music: true, musicVolume: 0.6, shake: true, character: 'rakyat', difficulty: 'normal', bg: 'auto', mode: 'story', endlessBg: 'burn' };
const defaultStats = { bestDist: 0, bestMoney: 0, wallet: 0, runs: 0 };

function loadJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (raw) return Object.assign({}, fallback, JSON.parse(raw));
    } catch (e) { /* penyimpanan tidak tersedia */ }
    return Object.assign({}, fallback);
}
function saveJSON(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) { /* abaikan */ }
}
const settings = loadJSON(SETTINGS_KEY, defaultSettings);
const stats = loadJSON(STATS_KEY, defaultStats);
stats.ach = (stats.ach && typeof stats.ach === 'object') ? stats.ach : {};          // pencapaian yang sudah didapat: { id: waktu }
stats.musicSec = (stats.musicSec && typeof stats.musicSec === 'object') ? stats.musicSec : {};   // detik mendengar tiap lagu (untuk "Wota")
stats.bossWins = Number(stats.bossWins) || 0;                                         // berapa kali Raja Tikus sudah dikalahkan
// Karakter Pejabat terkunci sampai boss pertama dikalahkan
function charLocked(key) { return key === 'pejabat' && stats.bossWins < 1; }
if (!CHARACTERS[settings.character] || charLocked(settings.character)) settings.character = 'rakyat';
if (!DIFFICULTY[settings.difficulty]) settings.difficulty = 'normal';
if (settings.mode !== 'story' && settings.mode !== 'endless') settings.mode = 'story';
if (settings.endlessBg !== 'burn' && settings.endlessBg !== 'bright') settings.endlessBg = 'burn';
if (settings.bg !== 'auto' && !BACKGROUNDS.some(b => b.key === settings.bg)) settings.bg = 'auto';
settings.volume = clamp(Number(settings.volume) || 0, 0, 1);
settings.musicVolume = clamp(Number(settings.musicVolume) || 0, 0, 1);

///////////////////////////////////////////////
/////////////////// AUDIO /////////////////////
///////////////////////////////////////////////
const sounds = {
    coin: new Audio('audio/coin.wav'),
    jump: new Audio('audio/jump.wav'),
    lose: new Audio('audio/lose.wav'),
    explosion: new Audio('audio/explosion.oga')
};
Object.values(sounds).forEach(a => { a.preload = 'auto'; });

function sfx(name, rate) {
    if (!settings.sound || settings.volume <= 0) return null;
    try {
        const a = sounds[name].cloneNode();     // clone: suara bisa tumpang tindih
        a.volume = settings.volume;
        if (rate) a.playbackRate = rate;
        a.play().catch(() => {});
        return a;
    } catch (e) { return null; }
}

let audioCtx = null;
function blip(freq, dur) {
    if (!settings.sound || settings.volume <= 0) return;
    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'square';
        o.frequency.value = freq || 660;
        g.gain.value = settings.volume * 0.06;
        o.connect(g); g.connect(audioCtx.destination);
        o.start();
        o.stop(audioCtx.currentTime + (dur || 0.06));
    } catch (e) { /* abaikan */ }
}

///////////////////////////////////////////////
/////////////////// MUSIK /////////////////////
///////////////////////////////////////////////
// Tiap lagu punya "gain" 0..1 yang bergerak halus menuju target. Lagu baru naik
// sementara lagu lama turun (equal-power) sehingga volume total terasa rata.
const music = { tracks: {}, idx: 0, wasBoss: false, target: null, duck: 1, duckTo: 1, rate: 1, rateTo: 1, unlocked: false };

function initMusic() {
    for (const key of Object.keys(MUSIC.tracks)) {
        const a = new Audio(MUSIC.tracks[key].src);
        a.loop = (key === MUSIC.boss);          // lagu playlist diputar sampai habis; lagu boss diulang
        a.preload = 'auto';
        a.preservesPitch = false; a.mozPreservesPitch = false; a.webkitPreservesPitch = false;   // efek "kaset melambat"
        const t = { key, a, gain: 0, dead: false, pending: false };
        a.addEventListener('error', () => { t.dead = true; });
        a.addEventListener('ended', () => {         // lagu habis -> lagu berikutnya di playlist
            if (music.target !== key || key === MUSIC.boss) return;
            t.gain = 0; a.currentTime = 0;
            music.idx = (music.idx + 1) % MUSIC.playlist.length;
        });
        music.tracks[key] = t;
    }
}

function toast(text, ms) {
    const el = $('toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), ms || 2600);
}

function announceTrack() {
    const tr = MUSIC.tracks[music.target];
    if (tr && settings.music && music.unlocked) toast('♪ ' + tr.title, 3000);
}

// Browser hanya mengizinkan suara setelah ada interaksi pertama (klik / tombol)
function unlockMusic() {
    if (music.unlocked) return;
    music.unlocked = true;
    const hint = $('music-hint');
    if (hint) hint.classList.add('hidden');
    announceTrack();
}

function setMusicTarget(key) {
    if (music.target === key) return;
    music.target = key;
    announceTrack();
}

// Pilih lagu & efek sesuai keadaan game
function syncMusic() {
    if (state === 'loading') return;
    let key;
    if (state === 'menu') { music.idx = 0; music.wasBoss = false; key = MUSIC.menu; }
    else if (boss.mode !== 'off') { music.wasBoss = true; key = MUSIC.boss; }        // masuk area boss -> Sanjou
    else {
        if (music.wasBoss) { music.wasBoss = false; music.idx = (music.idx + 1) % MUSIC.playlist.length; }
        key = MUSIC.playlist[music.idx % MUSIC.playlist.length];
    }
    setMusicTarget(key);
    music.duckTo = state === 'paused' ? 0.3 : (state === 'over' ? 0.3 : 1);
    music.rateTo = (state === 'over' && overT < 0.9) ? 0.5 : 1;       // kalah: musik melambat seperti kaset
}

// "Wota": tiap lagu dianggap sudah diputar setelah didengar ±60 detik (atau sampai habis); keempat lagu -> pencapaian
let listenSave = 0;
function trackListen(key, dt) {
    const v = (stats.musicSec[key] || 0);
    if (v >= 60) return;
    stats.musicSec[key] = v + dt; listenSave += dt;
    if (stats.musicSec[key] >= 60) { listenSave = 99; if (Object.keys(MUSIC.tracks).every(k => (stats.musicSec[k] || 0) >= 60)) unlockAch('wota'); }
    if (listenSave > 15) { listenSave = 0; saveJSON(STATS_KEY, stats); }
}
function updateMusic(dt) {
    music.duck = approach(music.duck, music.duckTo, dt * 2.5);
    music.rate = approach(music.rate, music.rateTo, dt * 1.4);
    const on = settings.music && music.unlocked && settings.musicVolume > 0 && !document.hidden;
    for (const t of Object.values(music.tracks)) {
        if (t.dead) continue;
        const want = (t.key === music.target && on) ? 1 : 0;
        t.gain = approach(t.gain, want, dt / MUSIC.fadeTime);
        if (on && t.gain > 0.5 && !t.a.paused) trackListen(t.key, dt);
        t.a.volume = clamp(Math.sin(t.gain * Math.PI / 2) * music.duck * settings.musicVolume, 0, 1);
        t.a.playbackRate = clamp(music.rate, 0.25, 2);
        if (t.gain > 0 && t.a.paused && !t.pending) {
            t.pending = true;
            const p = t.a.play();
            if (p && p.then) p.then(() => { t.pending = false; }, () => { t.pending = false; });
            else t.pending = false;
        } else if (t.gain <= 0 && !t.a.paused) {
            t.a.pause();
            t.a.currentTime = 0;        // lagu selalu mulai dari awal saat dipilih lagi
        }
    }
}

///////////////////////////////////////////////
/////////////////// GRAFIK UANG ///////////////
///////////////////////////////////////////////
// Digambar lewat kode dengan gaya yang sama seperti karakter:
// garis tepi tebal gelap, warna jenuh, kilau putih.
function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
}
function fitText(g, text, cx, cy, maxW, size, weight) {
    let s = size;
    g.font = `${weight || 900} ${s}px 'Arial Black', 'Arial', sans-serif`;
    while (g.measureText(text).width > maxW && s > 8) {
        s -= 2;
        g.font = `${weight || 900} ${s}px 'Arial Black', 'Arial', sans-serif`;
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(4, s * 0.2);
    g.strokeStyle = INK;
    g.strokeText(text, cx, cy);
    g.fillStyle = '#fff8e1';
    g.fillText(text, cx, cy);
}

// ---------- Uang bergaya pixel art ----------
// Digambar pada kisi kecil (koin 24x24, uang kertas 48x24) lalu diperbesar 4x tanpa penghalusan.
const PX_FONT = {
    '0': ['111','101','101','101','111'], '1': ['010','110','010','010','111'],
    '2': ['111','001','111','100','111'], '3': ['111','001','111','001','111'],
    '4': ['101','101','111','001','001'], '5': ['111','100','111','001','111'],
    '6': ['111','100','111','101','111'], '7': ['111','001','001','001','001'],
    '8': ['111','101','111','101','111'], '9': ['111','101','111','001','111'],
    '.': ['0','0','0','0','1'],
    'R': ['110','101','110','101','101'], 'p': ['110','101','110','100','100']
};
function pxText(g, text, x, y, color, shadow) {
    const glyphs = [...text].map(ch => PX_FONT[ch] || PX_FONT['0']);
    let cx = x;
    const put = (col, dy) => {
        g.fillStyle = col; cx = x;
        for (const gl of glyphs) {
            const w = gl[0].length;
            for (let r = 0; r < 5; r++) for (let c = 0; c < w; c++) if (gl[r][c] === '1') g.fillRect(cx + c, y + r + dy, 1, 1);
            cx += w + 1;
        }
    };
    if (shadow) put(shadow, 1);
    put(color, 0);
    return cx - 1 - x;                       // lebar teks
}
function pxWidth(text) { return [...text].reduce((w, ch) => w + (PX_FONT[ch] || PX_FONT['0'])[0].length + 1, -1); }
function pxUp(small, k) {
    const c = makeCanvas(small.width * k, small.height * k), g = c.getContext('2d');
    g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, c.width, c.height);
    return c;
}

function makeCoinFace(d) {
    const N = 24, c = makeCanvas(N, N), g = c.getContext('2d');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dist = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2), lit = (x + y) < N - 2;
        let col = null;
        if (dist <= 12) col = INK;
        if (dist <= 10.6) col = lit ? d.ring : d.ringD;
        if (dist <= 10.6 && dist > 9.6 && (x + y) <= 17) col = '#ffffff';       // kilau di tepi kiri-atas
        if (dist <= 9.6) col = d.ringD;                                         // alur dalam
        if (dist <= 8.6) col = lit ? d.mid : d.midD;
        if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
    const w = pxWidth(d.label);
    pxText(g, d.label, Math.round((N - w) / 2), 9, INK, null);
    return pxUp(c, 4);
}

function makeNoteFace(d) {
    const W = 48, H = 24, c = makeCanvas(W, H), g = c.getContext('2d');
    const box = (x0, y0, x1, y1, col) => {                    // kotak dengan sudut terpotong 1px
        g.fillStyle = col;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            if ((x === x0 || x === x1) && (y === y0 || y === y1)) continue;
            g.fillRect(x, y, 1, 1);
        }
    };
    box(0, 0, W - 1, H - 1, INK);
    box(1, 1, W - 2, H - 2, d.base);
    box(3, 3, W - 4, H - 4, d.dark);
    box(4, 4, W - 5, H - 5, d.light);
    // pola titik-titik (dither)
    g.fillStyle = d.dark; g.globalAlpha = 0.22;
    for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) if ((x + y * 2) % 5 === 0) g.fillRect(x, y, 1, 1);
    g.globalAlpha = 1;
    // lambang bintang di kiri
    const ex = 11, ey = 12;
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
        const dist = Math.hypot(x + 0.5 - 7, y + 0.5 - 7);
        if (dist <= 6.8) { g.fillStyle = dist <= 5.4 ? d.base : INK; g.fillRect(ex - 7 + x, ey - 7 + y, 1, 1); }
    }
    const star = ['0001000', '0011100', '1111111', '0111110', '0011100', '0110110', '0100010'];
    g.fillStyle = '#fff8e1';
    for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (star[r][q] === '1') g.fillRect(ex - 3 + q, ey - 3 + r, 1, 1);
    // nominal: "Rp" di atas, angka di bawah
    pxText(g, 'Rp', 29, 5, '#fff8e1', INK);
    const w = pxWidth(d.label);
    pxText(g, d.label, 19 + Math.floor((25 - w) / 2), 12, '#fff8e1', INK);
    // kilau pojok kiri-atas
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.fillRect(5, 5, 3, 1); g.fillRect(5, 6, 1, 2);
    return pxUp(c, 4);
}
const art = { coins: {}, notes: {} };
function buildMoneyArt() {
    for (const d of COINS) { d.face = makeCoinFace(d); art.coins[d.id] = d; }
    for (const d of NOTES) { d.face = makeNoteFace(d); art.notes[d.id] = d; }
}

function drawCoin(g, d, x, y, size, phase) {
    const w = Math.round(Math.abs(Math.cos(phase)) * 6) / 6;       // lebar bertahap (efek pixel)
    g.imageSmoothingEnabled = false;
    if (w > 0.2) {
        g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(w, 1);
        g.drawImage(d.face, -size / 2, -size / 2, size, size);
        g.restore();
    } else {                                    // sisi koin saat tegak lurus
        const ew = Math.round(size / 6), eh = Math.round(size * 0.9);
        g.fillStyle = INK; g.fillRect(Math.round(x - ew / 2 - 2), Math.round(y - eh / 2 - 2), ew + 4, eh + 4);
        g.fillStyle = d.ringD; g.fillRect(Math.round(x - ew / 2), Math.round(y - eh / 2), ew, eh);
    }
    g.imageSmoothingEnabled = true;
}
function drawNote(g, d, x, y, w, t) {
    const h = w / 2;
    g.save();
    g.translate(x, y);
    g.rotate(Math.sin(t * 2.6) * 0.14);
    g.scale(1 + Math.sin(t * 5.2) * 0.04, 1);
    g.imageSmoothingEnabled = false;
    g.drawImage(d.face, -w / 2, -h / 2, w, h);
    g.imageSmoothingEnabled = true;
    g.restore();
}

///////////////////////////////////////////////
/////////////////// STATE /////////////////////
///////////////////////////////////////////////
const canvas = $('stage');
const ctx = canvas.getContext('2d');
const view = { w: 1280, h: 720, scale: 1, dpr: 1 };

const assets = { bg: {}, trans: {}, bgB: {}, transB: {}, ob: {}, items: {}, chars: {}, explode: null, box: null };

let state = 'loading';          // loading | menu | playing | paused | over
let settingsReturn = 'menu';    // layar tujuan setelah menutup pengaturan
let lastTime = 0;
let diff = DIFFICULTY[settings.difficulty];

// dunia
let bgX = 0;
let bgPlan = [], musicCycle = 0, placeShown = '';
let bgCur = BACKGROUNDS[0];
let groundFrac = BACKGROUNDS[0].ground;
let speed = 0, topSpeed = 0, distance = 0, money = 0, shownMoney = 0, lastScoreShown = -1;
let distSinceSpawn = 0, nextGap = 300, lastGroupWidth = 0;
let obstacles = [], items = [], particles = [], popups = [];
let explosion = null;
let shake = 0;
let overT = 0, overShown = false, overShownAt = 0;
let time = 0;

let wantDuck = false;           // tombol menunduk sedang ditahan
let lastKind = 'box';           // jenis rintangan terakhir (agar jenis khusus tidak berulang)
const hintShown = {};

const player = {
    x: 170, y: 0, vy: 0, onGround: true, coyote: 0, jumpBuffer: 0,
    animT: 0, takeoffT: 0, landT: 0, squash: 0, stretch: 0, dustT: 0, face: 1, walking: false,
    rot: 0, vx: 0, dead: false, hover: 0,
    jumpsLeft: 0, airT: 0, flipT: 0, duckAmt: 0,
    hp: 3, maxHp: 3, invuln: 0, hitT: 0, flyT: 0, magnetT: 0, coffeeT: 0
};
let jumpHeld = false, distSincePower = 0, nextPower = 2200, flyCoinT = 0, fxT = { foam: 0, ring: 0, steam: 0 };

function groundY() { return view.h * groundFrac; }
function char() { return assets.chars[settings.character] || assets.chars.rakyat; }

///////////////////////////////////////////////
/////////////////// UKURAN LAYAR //////////////
///////////////////////////////////////////////
function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.scale = Math.max(0.35, Math.min(h / 720, w / 700));
    view.w = w / view.scale;
    view.h = h / view.scale;
    canvas.width = Math.round(w * view.dpr);
    canvas.height = Math.round(h * view.dpr);
}
window.addEventListener('resize', resize);

///////////////////////////////////////////////
/////////////////// LATAR /////////////////////
///////////////////////////////////////////////
// Latar = jalur panjang yang bergulir bersama dunia (tanpa fade waktu). Urutan:
//   [hutan x2|4 (tile seamless)] + [transisi hutan->KOPDES->hutan] + [hutan x2|4] + [IKN] + ... + [ISTANA] -> ulang
// Gambar transisi dibuat dengan sambungan (seam) terbaik antara hutan dan gedung, jadi gedung "tumbuh" dari hutan.
let bgOrigin = 0;                       // posisi bgX saat lari dimulai
const cycleReps = [];                   // jumlah tile hutan sebelum tiap gedung (acak, tetap selama satu lari)
function repsFor(c) {
    while (cycleReps.length <= c) cycleReps.push(CONFIG.forestRepeats[Math.floor(Math.random() * CONFIG.forestRepeats.length)]);
    return cycleReps[c];
}
function panelImg(bg, trans, burn) {
    // burn = latar versi KEBAKARAN (images/background/burn/): dipakai sampai boss pertama dikalahkan. Ukuran gambar sama persis dengan versi biasa.
    const img = burn ? (trans ? assets.transB[bg.key] : assets.bgB[bg.key]) : null;
    return ready(img) ? img : (trans ? assets.trans[bg.key] : assets.bg[bg.key]);
}
function panelW(bg, trans) { const img = panelImg(bg, trans); return ready(img) ? view.h * img.naturalWidth / img.naturalHeight : view.h * 2; }
const BG_FOREST = BACKGROUNDS[0];
// daftar panel yang terlihat pada rentang [x0, x1] (koordinat jalur). stage = jumlah gedung yang sudah dimasuki sebelum panel.
function bgPanels(x0, x1) {
    const out = [];
    let cursor = 0, n = 0;
    for (let c = 0; c < 100000; c++) {
        const bgB = bgByKey(CONFIG.cityOrder[c % CONFIG.cityOrder.length]);
        const reps = repsFor(c);
        for (let i = 0; i < reps; i++) {
            const w = panelW(BG_FOREST, false);
            if (cursor + w >= x0) out.push({ bg: BG_FOREST, trans: false, x: cursor, w, stage: c });
            cursor += w;
            if (cursor > x1) return out;
        }
        const w = panelW(bgB, true);
        if (cursor + w >= x0) out.push({ bg: bgB, trans: true, x: cursor, w, stage: c });
        cursor += w;
        if (cursor > x1) return out;
    }
    return out;
}
function bgPos() { return bgX - bgOrigin; }
function resetPlan() {
    cycleReps.length = 0; musicCycle = 0; placeShown = '';
    const wF = panelW(BG_FOREST, false);
    bgOrigin = bgX - (((bgX % wF) + wF) % wF);   // hutan periodik -> tidak ada loncatan gambar
    bgCur = BG_FOREST;
}
function showPlace(bg) {
    const el = $('place-toast');
    if (!el || !bg.place || state !== 'playing') return;
    el.textContent = bg.place;
    el.classList.add('show');
    clearTimeout(showPlace.t);
    showPlace.t = setTimeout(() => el.classList.remove('show'), 2600);
}
// tentukan latar "aktif" (untuk musik, nama tempat) dari panel di bawah karakter
function updateBackground() {
    groundFrac = BG_FOREST.ground;
    if (boss.mode === 'enter' || boss.mode === 'talk' || boss.mode === 'fight' || boss.mode === 'dying' || boss.mode === 'outro') return;     // latar Istana dikunci selama lawan boss
    if (settings.bg !== 'auto') { bgCur = bgByKey(settings.bg) || BG_FOREST; musicCycle = 0; return; }
    if (state === 'menu' || state === 'loading') { bgCur = BG_FOREST; musicCycle = 0; return; }
    const px = bgPos() + (player.x || 150);
    const cur = bgPanels(px, px).find(p => px >= p.x && px < p.x + p.w);
    if (!cur) return;
    let bg = BG_FOREST, stage = cur.stage;           // stage = gedung yang sudah dilewati
    if (cur.trans && px >= cur.x + cur.w * cur.bg.zone[0]) { stage = cur.stage + 1; if (px < cur.x + cur.w * cur.bg.zone[1]) bg = cur.bg; }
    else if (cur.trans) stage = cur.stage;
    musicCycle = stage;
    if (bg !== bgCur) { bgCur = bg; showPlace(bgCur); }
}
// satu lapis latar (versi biasa atau kebakaran)
function paintBg(g, burn, alpha) {
    g.save();
    g.globalAlpha = alpha;
    if (settings.bg !== 'auto' || state === 'menu' || state === 'loading') {
        // latar tetap: tile seamless berulang (menu selalu hutan)
        const bg = (settings.bg !== 'auto' ? bgByKey(settings.bg) : null) || BG_FOREST;
        const img = burn && ready(assets.bgB[bg.key]) ? assets.bgB[bg.key] : assets.bg[bg.key];
        if (ready(img)) {
            const w = view.h * img.naturalWidth / img.naturalHeight;
            let x = -(((bgX % w) + w) % w);
            for (; x < view.w; x += w) g.drawImage(img, Math.floor(x), 0, Math.ceil(w) + 1, view.h);
        }
    } else {
        const pos = bgPos();
        for (const p of bgPanels(pos, pos + view.w)) {
            const img = panelImg(p.bg, p.trans, burn);
            if (ready(img)) g.drawImage(img, Math.floor(p.x - pos), 0, Math.ceil(p.w) + 1, view.h);
        }
    }
    g.restore();
}
// Sebelum boss pertama dikalahkan latar berupa versi kebakaran; setelah itu memudar ke latar biasa.
// MODE: Story Mode = kebakaran sampai boss pertama kalah (menu juga kebakaran). Tak Terbatas = latar tetap sesuai pilihan pemain (kebakaran / cerah), menu mengikuti.
function modeBurn() { return settings.mode === 'story' ? 1 : (settings.endlessBg === 'burn' ? 1 : 0); }
let menuBurn = -1, menuBurnT = 0;
function drawBackground(g) {
    let k;
    if (state === 'menu' || state === 'loading') {              // latar menu mengikuti mode, berganti halus
        const now = performance.now(), dt = menuBurnT ? Math.min(0.1, (now - menuBurnT) / 1000) : 0; menuBurnT = now;
        const tgt = modeBurn();
        menuBurn = menuBurn < 0 ? tgt : (menuBurn < tgt ? Math.min(tgt, menuBurn + dt / 0.5) : Math.max(tgt, menuBurn - dt / 0.5));
        k = menuBurn;
    } else { menuBurnT = 0; menuBurn = modeBurn(); k = burnFade; }
    if (k < 1) paintBg(g, false, 1);
    if (k > 0) paintBg(g, true, k);
}

///////////////////////////////////////////////
/////////////////// KARAKTER //////////////////
///////////////////////////////////////////////
function currentAnim() {
    if (player.dead || player.hitT > 0) return 'hit';
    if (state === 'menu') return 'walk';       // di menu utama karakter berjalan di tempat
    if ((elder.mode === 'talk' || boss.mode === 'talk') && player.onGround) return 'idle';       // saat dialog: berdiri diam (idle), bukan berlari
    if (bossControls() && player.guard) return 'guard';
    if (bossControls() && attack.t > 0) return 'throw';
    if (!player.onGround) {
        if (player.flipT > 0) return 'flip';
        if (player.takeoffT > 0) return 'takeoff';
        if (player.vy > 220) return 'rise';
        if (player.vy > -140) return 'apex';
        return 'fall';
    }
    if (player.duckAmt > 0.35) return 'duck';
    if (player.landT > 0) return 'land';
    if (bossControls()) return player.walking ? 'run' : 'idle';        // lawan boss: bergerak manual (A/D atau ← →), animasi LARI saat bergerak
    return 'run';
}

function frameFor(ch, animName) {
    const a = ch.anims[animName] || ch.anims.run;
    let fps = a.fps;
    if (!fps) fps = bossControls() ? 13 : clamp(speed / 340, 0.7, 1.6) * 13;      // lari makin cepat = animasi makin cepat (lawan boss: kecepatan lari tetap)
    const idx = Math.floor(player.animT * fps) % a.f.length;
    return a.f[a.f.length > 1 ? idx : 0];
}

function drawSprite(g, ch, frame, x, feetY, sx, sy, rot, pivot) {
    const img = ch.img;
    if (!ready(img)) return;
    const col = frame % ch.cols, row = Math.floor(frame / ch.cols);
    const h = ch.drawH, w = h * ch.fw / ch.fh;
    g.save();
    g.translate(x, feetY);
    g.scale(sx, sy);
    g.translate(0, -pivot);
    g.rotate(rot);
    g.translate(0, pivot);
    g.drawImage(img, col * ch.fw + 0.5, row * ch.fh + 0.5, ch.fw - 1, ch.fh - 1, -w / 2, -h + 2, w, h);
    g.restore();
}

function drawPlayer(g) {
    const ch = char();
    if (!ch) return;
    const gy = groundY();
    const feet = gy - player.y;

    // bayangan di tanah (mengecil saat melompat)
    const k = clamp(1 - player.y / 420, 0.35, 1);
    g.fillStyle = `rgba(20, 15, 30, ${0.28 * k})`;
    g.beginPath();
    g.ellipse(player.x + (player.dead && !ch.pose ? 20 : 0), gy + 2, (player.dead && ch.pose ? 70 : 46) * k, 9 * k, 0, 0, Math.PI * 2);
    g.fill();

    // squash & stretch
    let sx = 1 + player.squash * 0.16 - player.stretch * 0.07;
    let sy = 1 - player.squash * 0.16 + player.stretch * 0.1;
    // menunduk: badan ditekan dan condong ke depan
    const da = player.dead ? 0 : player.duckAmt;
    sx *= lerp(1, ch.duck.sx, da);
    sy *= lerp(1, ch.duck.sy, da);
    // lari: sedikit memantul tiap langkah
    let bob = 0;
    if (state === 'playing' && player.onGround && !player.dead) bob = Math.abs(Math.sin(player.animT * 13 * (bossControls() ? (player.walking ? 340 : 0) : speed) / 340 * 0.6)) * 3;
    else if (state === 'menu') bob = Math.abs(Math.sin(player.animT * ch.anims.walk.fps * Math.PI / 2)) * 2.5;   // menu: badan naik-turun mengikuti langkah
    const lean = state === 'playing' && !player.onGround && !player.dead && player.flipT <= 0 ? clamp(-player.vy / 3500, -0.16, 0.2) : 0;

    const anim = currentAnim();
    const face = (boss.mode !== 'off' || elder.mode === 'talk') ? player.face : 1;              // lawan boss: karakter menghadap arah gerak (flip)
    if (face < 0) { g.save(); g.translate(player.x, 0); g.scale(-1, 1); g.translate(-player.x, 0); }
    drawPowerBehind(g, ch, feet);
    if (player.invuln > 0 && !player.dead && elder.mode !== 'talk' && boss.mode !== 'talk' && Math.floor(time * 16) % 2 === 0) g.globalAlpha = 0.35;     // berkedip saat kebal
    let frame = frameFor(ch, anim), rotDraw = player.rot + lean + ch.duck.rot * da;
    let deathPose = false, rigid = false;
    const P = ch.pose;
    if (P && player.dead) {
        // animasi mati: terpental di udara (frame 0-3) lalu terjatuh & terkapar (frame 4-8)
        deathPose = true; rigid = true;
        const D = P.death;
        if (player.onGround) frame = D[Math.min(P.deathLand + Math.floor(Math.max(0, player.animT - (player.deadLandT || 0)) * P.deathFps), D.length - 1)];
        else { const t = player.animT; frame = D[t < 0.1 ? 0 : t < 0.22 ? 1 : t < 0.36 ? 2 : 3]; }
    } else if (P && anim === 'hit') {
        // kena damage: urutan frame mengikuti sisa waktu efek terpental
        rigid = true;
        frame = P.hurt[Math.min(P.hurt.length - 1, Math.floor((1 - clamp(player.hitT / P.hurtTime, 0, 1)) * P.hurt.length))];
    } else if (P && (anim === 'guard' || anim === 'throw')) {
        // berlindung (frame 26: tangan di depan) / melempar emas (frame 25-28) dari atlas
        rigid = true;
        frame = anim === 'guard' ? 26 : 25 + Math.min(3, Math.floor((1 - clamp(attack.t / BOSS_CFG.attackTime, 0, 1)) * 4));
    } else if (P && anim === 'duck') {
        // animasi slide: jongkok -> badan turun -> meluncur (ditahan) -> bangkit saat tombol dilepas
        rigid = true;
        frame = (wantDuck && state === 'playing') ? P.slide[Math.min(Math.floor((player.slideT || 0) * P.slideFps), P.slide.length - 1)] : P.slideEnd;
    }
    if (rigid) { sx = 1; sy = 1; bob = 0; rotDraw = 0; }     // pose khusus digambar apa adanya: tanpa squash/stretch/miring agar ukurannya konsisten
    drawSprite(g, ch, frame, player.x, feet - bob, sx, sy, rotDraw, ch.drawH * 0.4);
    g.globalAlpha = 1;
    drawPowerFront(g, ch, feet);
    if (player.guard) {                                              // perisai di depan karakter
        const sx = player.x + 40, sy = feet - 78, pulse = 0.5 + 0.5 * Math.sin(time * 14);
        g.save();
        const gr = g.createRadialGradient(sx - 20, sy, 8, sx - 20, sy, 82);
        gr.addColorStop(0, 'rgba(160,235,255,0.05)'); gr.addColorStop(1, 'rgba(110,210,255,' + (0.30 + 0.12 * pulse) + ')');
        g.fillStyle = gr; g.beginPath(); g.arc(sx - 20, sy, 82, -1.15, 1.15); g.lineTo(sx - 20, sy); g.fill();
        g.strokeStyle = 'rgba(230,250,255,' + (0.7 + 0.3 * pulse) + ')'; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.arc(sx - 20, sy, 82, -1.15, 1.15); g.stroke();
        g.restore();
    }
    if (face < 0) g.restore();

    // bintang pusing setelah menabrak
    if (player.dead && player.onGround) {
        let cx, cy;
        if (P) {
            const hd = P.deathHead[Math.max(0, frame - P.death[0])] || P.deathHead[0];
            cx = player.x + hd[0] * ch.drawH; cy = feet + 2 - hd[1] * ch.drawH - 16;
        } else {
            const lying = deathPose && frame >= 3;
            cx = player.x + (lying ? -14 : 8); cy = feet - ch.drawH * (lying ? 0.3 : 0.62);
        }
        for (let i = 0; i < 3; i++) {
            const a = time * 5 + i * Math.PI * 2 / 3;
            drawStar(g, cx + Math.cos(a) * 34, cy + Math.sin(a) * 10, 9, '#ffd23a');
        }
    }

    if (CONFIG.debug) {
        const hb = playerHitbox();
        g.strokeStyle = 'rgba(255,0,0,0.9)'; g.lineWidth = 2;
        g.strokeRect(hb.l, hb.t, hb.r - hb.l, hb.b - hb.t);
    }
}

function drawStar(g, x, y, r, color) {
    g.fillStyle = color; g.strokeStyle = INK; g.lineWidth = 2.5; g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? r : r * 0.45, a = -Math.PI / 2 + i * Math.PI / 5;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath(); g.stroke(); g.fill();
}

function playerHitbox() {
    const hb = char().hb;
    const duck = player.duckAmt > 0.5 && player.onGround && !player.dead;
    const w = duck ? hb.dw : hb.w, h = duck ? hb.dh : hb.h;
    const fc = boss.mode !== 'off' ? player.face : 1;
    const cx = player.x + fc * (hb.x + (duck ? (hb.dx != null ? hb.dx : 6) : 0)), bottom = groundY() - player.y;
    return { l: cx - w / 2, r: cx + w / 2, t: bottom - h, b: bottom };
}

///////////////////////////////////////////////
/////////////////// LOMPAT ////////////////////
///////////////////////////////////////////////
function startJump() {
    player.onGround = false;
    player.vy = CONFIG.jumpVelocity * (player.coffeeT > 0 ? CONFIG.powers.kopi.jump : 1);
    player.takeoffT = 0.06;
    player.stretch = 1;
    player.coyote = 0;
    player.jumpsLeft = CONFIG.maxJumps - 1;
    player.airT = 0;
    player.flipT = 0;
    sfx('jump');
    burstDust(player.x - 10, 6, 0.8);
}

// Lompatan kedua di udara: dorongan baru + salto
function doubleJump() {
    player.jumpsLeft--;
    player.vy = CONFIG.doubleJumpVelocity * (player.coffeeT > 0 ? CONFIG.powers.kopi.jump : 1);
    player.stretch = 1;
    player.takeoffT = 0;
    player.flipT = 0.001;
    sfx('jump', 1.3);
    particles.push({ kind: 'ring', x: player.x, y: groundY() - player.y + 4, vx: 0, vy: 0, r: 10, life: 0, max: 0.38 });
    burstSpark(player.x, groundY() - player.y - 20, 6, '#ffffff');
}

// Dipanggil saat tombol lompat ditekan (spasi / klik / ketuk)
function jump() {
    if (state !== 'playing' || player.dead) return;
    jumpHeld = true;
    if (player.flyT > 0) return;                 // saat terbang: lompat = naik (ditangani di updatePlayer)
    if (player.onGround || player.coyote > 0) startJump();
    else if (player.jumpsLeft > 0 && player.airT > CONFIG.doubleJumpDelay) doubleJump();
    else if (player.jumpsLeft <= 0) player.jumpBuffer = CONFIG.jumpBufferTime;     // ingat input, dieksekusi saat mendarat
}

// Dipanggil saat tombol dilepas: lompat lebih pendek jika dilepas cepat
function releaseJump() {
    jumpHeld = false;
    player.jumpBuffer = 0;
    if (!player.onGround && player.vy > 0 && state === 'playing' && player.flipT <= 0) player.vy *= CONFIG.jumpCut;
}

function setDuck(on) { wantDuck = !!on && state === 'playing'; }

function updatePlayer(dt) {
    player.animT += dt;
    player.squash = Math.max(0, player.squash - dt * 6);
    player.stretch = Math.max(0, player.stretch - dt * 5);
    if (player.takeoffT > 0) player.takeoffT -= dt;
    if (player.landT > 0) player.landT -= dt;
    if (player.jumpBuffer > 0) player.jumpBuffer -= dt;
    if (player.coyote > 0) player.coyote -= dt;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.hitT > 0) player.hitT -= dt;

    if (player.dead) {
        player.duckAmt = 0; player.flipT = 0;
        // terpental ke belakang lalu terkapar
        if (!player.onGround) {
            player.vy -= CONFIG.gravity * dt;
            player.y += player.vy * dt;
            player.x += player.vx * dt;
            player.rot = approach(player.rot, -1.25, 4 * dt);
            if (player.y <= 0) { player.y = 0; player.onGround = true; player.vx = 0; player.squash = 1; player.deadLandT = player.animT; burstDust(player.x, 10, 1); }
        }
        return;
    }

    if (bossControls()) {                        // lawan boss: berjalan manual
        const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        player.guard = keys.guard && boss.mode === 'fight' && !player.dead;      // berlindung (F / Shift)
        const sp = BOSS_CFG.walkSpeed * (player.guard ? BOSS_CFG.guardSlow : attack.t > 0 ? 0.55 : 1) * (wantDuck && player.onGround ? 0.6 : 1);
        player.walking = dir !== 0 && player.onGround && !player.guard && attack.t <= 0;
        if (dir !== 0 && !player.guard) player.face = dir;                  // flip sesuai arah gerak (saat berlindung tetap menghadap boss)
        player.x = clamp(player.x + dir * sp * dt, 70, Math.min(view.w - 250, boss.x - 112));
    } else { player.walking = false; player.guard = false; if (boss.mode === 'off') player.face = 1; }

    if (player.flyT > 0) {                       // terbang dengan APAR: melayang, bisa naik/turun
        const target = CONFIG.powers.apar.height + (jumpHeld ? 95 : 0) - (wantDuck ? 105 : 0) + Math.sin(time * 5) * 7;
        player.vy = clamp((target - player.y) * 5, -320, 320);
        player.y = approach(player.y, target, 520 * dt);
        player.onGround = false; player.airT = 0.3; player.coyote = 0; player.jumpBuffer = 0;
        player.duckAmt = 0; player.flipT = 0; player.jumpsLeft = 0;
        player.rot = lerp(player.rot, -0.1, Math.min(1, dt * 6));
        return;
    }
    const ducking = wantDuck && state === 'playing';
    player.duckAmt = approach(player.duckAmt, ducking && player.onGround ? 1 : 0, dt * 10);
    if (ducking && player.onGround) player.slideT = (player.slideT || 0) + dt; else if (player.duckAmt <= 0.01) player.slideT = 0;

    if (!player.onGround) {
        player.airT += dt;
        let g = CONFIG.gravity;
        if (player.vy < 0) g *= CONFIG.fallMultiplier;
        if (Math.abs(player.vy) < 120) g *= CONFIG.apexHangFactor;     // melayang sebentar di puncak
        if (ducking && player.vy < 0) g *= CONFIG.fastFall;             // tahan bawah = jatuh cepat
        player.vy -= g * dt;
        player.y += player.vy * dt;

        if (player.flipT > 0) {                                        // salto saat double jump
            player.flipT += dt / 0.5;
            if (player.flipT >= 1) { player.flipT = 0; player.rot = 0; }
            else player.rot = player.flipT * Math.PI * 2;
        }
        if (player.y <= 0) {
            player.y = 0; player.vy = 0; player.onGround = true;
            player.flipT = 0; player.rot = 0;
            player.landT = 0.1; player.squash = 1; player.animT = 0;
            burstDust(player.x, 9, 1);
            if (player.jumpBuffer > 0) { player.jumpBuffer = 0; startJump(); }
        }
    } else {
        player.coyote = CONFIG.coyoteTime;
        // debu saat berlari (lebih banyak saat meluncur menunduk)
        player.dustT -= dt;
        if (state === 'playing' && player.landT <= 0 && player.dustT <= 0) {
            player.dustT = player.duckAmt > 0.5 ? 0.07 : 0.16;
            burstDust(player.x - 22, 1, player.duckAmt > 0.5 ? 0.9 : 0.5);
        }
    }
}

///////////////////////////////////////////////
/////////////////// PARTIKEL & EFEK ///////////
///////////////////////////////////////////////
function burstDust(x, n, power) {
    for (let i = 0; i < n; i++) {
        particles.push({
            kind: 'dust', x: x + rand(-8, 8), y: groundY() - rand(0, 4),
            vx: -speed * 0.25 * rand(0.3, 1) + rand(-90, 90) * (power || 1),
            vy: -rand(30, 120) * (power || 1),
            r: rand(4, 9) * (0.7 + (power || 1) * 0.3), life: 0, max: rand(0.35, 0.6)
        });
    }
}
function burstSpark(x, y, n, color) {
    for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), s = rand(90, 240);
        particles.push({ kind: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
            r: rand(4, 8), life: 0, max: rand(0.35, 0.6), color });
    }
}
function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, life: 0, max: 0.9 });
}
function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.max) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === 'star') p.vy += 700 * dt;
        else if (p.kind === 'ember') { p.vx += Math.sin(p.life * 9 + p.r) * 40 * dt; }
        else if (p.kind === 'dust') p.vy += 60 * dt;
        else if (p.kind === 'steam') p.vx += Math.sin(p.life * 7 + p.r) * 30 * dt;
    }
    for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.life += dt; p.y -= 55 * dt;
        if (p.life >= p.max) popups.splice(i, 1);
    }
    if (explosion) { explosion.t += dt; if (explosion.t > 1) explosion = null; }
    if (shake > 0) shake = Math.max(0, shake - dt * 1.6);
}
function drawEffects(g) {
    for (const p of particles) {
        const k = 1 - p.life / p.max;
        if (p.kind === 'dust') {
            g.globalAlpha = 0.55 * k;
            g.fillStyle = bgCur.dust;
            g.beginPath(); g.arc(p.x, p.y, p.r * (1.4 - k * 0.5), 0, Math.PI * 2); g.fill();
            g.globalAlpha = 1;
        } else if (p.kind === 'ember') {
            g.globalAlpha = Math.min(1, k * 1.5);
            g.fillStyle = k > 0.5 ? '#ffd23a' : '#ff6a2a';
            g.beginPath(); g.arc(p.x, p.y, p.r * (0.5 + k * 0.6), 0, Math.PI * 2); g.fill();
            g.globalAlpha = 1;
        } else if (p.kind === 'foam') {
            g.globalAlpha = 0.9 * k;
            g.fillStyle = '#ffffff'; g.strokeStyle = '#bfe8ff'; g.lineWidth = 2;
            g.beginPath(); g.arc(p.x, p.y, p.r * (1.6 - k * 0.7), 0, Math.PI * 2); g.fill(); g.stroke();
            g.globalAlpha = 1;
        } else if (p.kind === 'steam') {
            g.globalAlpha = 0.5 * k; g.fillStyle = '#f2dcc0';
            g.beginPath(); g.arc(p.x, p.y, p.r * (1.5 - k * 0.5), 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        } else if (p.kind === 'mring') {
            const cx = player.x, cy = groundY() - player.y - 46, rr = 24 + p.r * k;
            g.globalAlpha = 0.5 * (1 - k * 0.6); g.lineWidth = 3; g.strokeStyle = '#4fd8ff';
            g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
        } else if (p.kind === 'ring') {
            g.globalAlpha = k;
            g.lineWidth = 6 * k + 1;
            g.strokeStyle = '#ffffff';
            g.beginPath(); g.ellipse(p.x, p.y, p.r + (1 - k) * 70, (p.r + (1 - k) * 70) * 0.3, 0, 0, Math.PI * 2); g.stroke();
            g.globalAlpha = 1;
        } else {
            g.globalAlpha = Math.min(1, k * 1.6);
            drawStar(g, p.x, p.y, p.r * (0.6 + k * 0.6), p.color);
            g.globalAlpha = 1;
        }
    }
    if (explosion && ready(assets.explode)) {
        const f = Math.min(11, Math.floor(explosion.t * 12));
        g.imageSmoothingEnabled = false;
        const s = 2.4, w = 128 * s;
        g.drawImage(assets.explode, f * 128, 0, 128, 128, explosion.x - w / 2, groundY() + 10 - w * 0.92, w, w);
        g.imageSmoothingEnabled = true;
    }
    for (const p of popups) {
        const k = 1 - p.life / p.max;
        g.globalAlpha = Math.min(1, k * 2);
        g.font = "900 26px 'Bungee', 'Arial Black', sans-serif";
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = INK;
        g.strokeText(p.text, p.x, p.y);
        g.fillStyle = p.color; g.fillText(p.text, p.x, p.y);
        g.globalAlpha = 1;
    }
}

///////////////////////////////////////////////
/////////////////// UANG //////////////////////
///////////////////////////////////////////////
const COIN_SIZE = 48, NOTE_W = 96;

function createItem(kind, def, x, lift) {
    items.push({ kind, def, x, lift: 40 + lift, phase: rand(0, 6.28), t: rand(0, 6.28) });
}

// Koin membentuk busur di atas rintangan (mengikuti lintasan lompat)
function spawnCoinArc(startX, groupWidth, hMin, hMax) {
    const n = randInt(5, 7);
    const arcHeight = rand(hMin, hMax);
    const from = startX - 90;
    const span = groupWidth + 180;
    const coinDef = weighted(COINS);
    const noteAt = Math.random() < 0.3 ? Math.floor(n / 2) : -1;     // uang kertas di puncak lompatan
    for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const lift = arcHeight * 4 * t * (1 - t);
        if (i === noteAt) createItem('note', pickNote(), from + t * span, lift);
        else createItem('coin', coinDef, from + t * span, lift);
    }
}

// Deretan koin di celah antar rintangan, tinggi acak
function spawnCoinRow(gapStartX, gap) {
    const count = randInt(3, 5);
    const rowLength = count * CONFIG.coinSpacing;
    if (gap < rowLength + 160) return;
    const lift = pick([0, 0, 60, 110]);
    const x0 = gapStartX + (gap - rowLength) / 2;
    const coinDef = weighted(COINS);
    for (let i = 0; i < count; i++) createItem('coin', coinDef, x0 + i * CONFIG.coinSpacing, lift);
    if (Math.random() < 0.18) createItem('note', pickNote(), x0 + rowLength + 70, lift + 20);
}

// Makin jauh, uang kertas bernilai besar makin sering muncul
function pickNote() {
    const bonus = Math.min(1, distance / 12000);
    let total = 0;
    const w = NOTES.map((n, i) => { const v = n.weight * (1 + bonus * i * 0.6); total += v; return v; });
    let r = Math.random() * total;
    for (let i = 0; i < NOTES.length; i++) { if ((r -= w[i]) <= 0) return NOTES[i]; }
    return NOTES[0];
}

function addMoney(value, x, y, color) {
    if (player.coffeeT > 0) value *= CONFIG.powers.kopi.mult;
    money += value;
    addPopup(x, y - 26, '+' + fmtNum(value), color);
    const el = $('hud-money');
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}

function itemRect(it) {
    const gy = groundY();
    const cy = gy - it.lift - Math.sin(it.t * 3) * 3;
    const w = it.kind === 'power' ? 54 : it.kind === 'note' ? NOTE_W * 0.85 : COIN_SIZE * 0.9;
    const h = it.kind === 'power' ? 54 : it.kind === 'note' ? NOTE_W * 0.5 : COIN_SIZE * 0.9;
    return { cx: it.x, cy, l: it.x - w / 2, r: it.x + w / 2, t: cy - h / 2, b: cy + h / 2 };
}

function drawItems(g) {
    for (const it of items) {
        if (it.x < -100 || it.x > view.w + 100) continue;
        const r = itemRect(it);
        // bayangan kecil di tanah
        g.fillStyle = 'rgba(20,15,30,0.18)';
        g.beginPath(); g.ellipse(it.x, groundY() + 2, 14, 4, 0, 0, Math.PI * 2); g.fill();
        if (it.kind === 'power') drawPowerItem(g, it, r);
        else if (it.kind === 'note') drawNote(g, it.def, r.cx, r.cy, NOTE_W, it.t);
        else drawCoin(g, it.def, r.cx, r.cy, COIN_SIZE, it.phase + it.t * 6);
    }
}


///////////////////////////////////////////////
/////////////////// HP & ITEM KEKUATAN ////////
///////////////////////////////////////////////
function makeHeart(full) {
    const P = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
    const S = 3, cv = makeCanvas((9 + 2) * S, (8 + 2) * S), g = cv.getContext('2d');
    const on = (x, y) => y >= 0 && y < 8 && x >= 0 && x < 9 && P[y][x] === 'X';
    for (let y = -1; y <= 8; y++) for (let x = -1; x <= 9; x++) {
        let c = null;
        if (on(x, y)) c = full ? (y >= 5 ? '#c41c3a' : (y <= 1 && x <= 2 ? '#ff9aa8' : '#ff3b55')) : '#4a4256';
        else {
            let near = false;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (on(x + dx, y + dy)) near = true;
            if (near) c = INK;
        }
        if (c) { g.fillStyle = c; g.fillRect((x + 1) * S, (y + 1) * S, S, S); }
    }
    return cv.toDataURL();
}
let heartImgs = null, hpShown = -1;
function updateHpHud() {
    const el = $('hud-hp');
    if (!el) return;
    if (!heartImgs) heartImgs = { full: makeHeart(true), empty: makeHeart(false) };
    if (hpShown === player.hp + player.maxHp * 10) return;
    hpShown = player.hp + player.maxHp * 10;
    el.innerHTML = '';
    for (let i = 0; i < player.maxHp; i++) {
        const im = document.createElement('img');
        im.src = i < player.hp ? heartImgs.full : heartImgs.empty; im.alt = ''; im.width = 30; im.height = 27;
        im.className = i < player.hp ? 'heart' : 'heart empty';
        el.appendChild(im);
    }
}

const POWER_HUD = {};
function buildPowerHud() {
    const bar = $('power-bar');
    if (!bar || POWER_HUD.built) return;
    for (const id of ['apar', 'magnet', 'kopi']) {
        const chip = document.createElement('div'); chip.className = 'power-chip hidden';
        const im = document.createElement('img'); im.alt = ''; im.src = 'images/items/' + id + '.png';
        const track = document.createElement('div'); track.className = 'power-track';
        const fill = document.createElement('i'); fill.style.background = POWERS[id].color; track.appendChild(fill);
        chip.appendChild(im); chip.appendChild(track); bar.appendChild(chip);
        POWER_HUD[id] = { chip, fill, last: -1 };
    }
    POWER_HUD.built = true;
}
function updatePowerHud() {
    buildPowerHud();
    const vals = { apar: [player.flyT, CONFIG.powers.apar.time], magnet: [player.magnetT, CONFIG.powers.magnet.time], kopi: [player.coffeeT, CONFIG.powers.kopi.time] };
    for (const id in vals) {
        const h = POWER_HUD[id]; if (!h) continue;
        const [t, max] = vals[id];
        const q = t > 0 ? Math.round(t / max * 200) + 1 : 0;
        if (q === h.last && !(t > 0 && t < 1.6)) continue;
        h.last = q;
        h.chip.classList.toggle('hidden', t <= 0);
        h.chip.classList.toggle('warn', t > 0 && t < 1.6);
        h.fill.style.width = Math.max(0, t / max * 100) + '%';
    }
}

function spawnPower() {
    const list = [['apar', 0.24], ['magnet', 0.26], ['kopi', 0.26]];
    if (player.hp < player.maxHp) list.push(['ayam', player.hp <= 1 ? 0.7 : 0.3]);   // ayam hanya muncul saat HP kurang
    let r = Math.random() * list.reduce((a, b) => a + b[1], 0), id = list[0][0];
    for (const [k, w] of list) { if ((r -= w) <= 0) { id = k; break; } }
    let x = view.w + 140;
    for (let n = 0; n < 5 && obstacles.some(o => o.x < x + 120 && o.x + o.w > x - 120); n++) x += 160;
    createItem('power', { id }, x, pick([70, 100, 130]));
}

function activatePower(id, x, y) {
    const P = POWERS[id];
    burstSpark(x, y, 14, P.color);
    addPopup(player.x, groundY() - player.y - 140, P.name.toUpperCase() + '!', P.color);
    if (id === 'ayam') {
        if (player.hp < player.maxHp) { player.hp++; updateHpHud(); addPopup(x, y - 20, '+1 HP', '#6dff7a'); }
        else addMoney(5000, x, y, '#6dff7a');
        sfx('coin', 1.5);
    } else if (id === 'apar') {
        player.flyT = CONFIG.powers.apar.time; player.onGround = false; player.flipT = 0; player.jumpsLeft = 0;
        sfx('jump', 0.7);
    } else if (id === 'magnet') {
        player.magnetT = CONFIG.powers.magnet.time; sfx('coin', 0.7);
    } else if (id === 'kopi') {
        player.coffeeT = CONFIG.powers.kopi.time; sfx('coin', 0.55);
    }
    updatePowerHud();
}

function hurtPlayer(o) {
    player.hp--;
    updateHpHud();
    if (player.hp <= 0) { gameOver(o); return true; }
    const rc = obstacleRect(o), cx = (rc.l + rc.r) / 2, cy = (rc.t + rc.b) / 2;
    player.invuln = CONFIG.invulnTime; player.hitT = 0.4; player.squash = 1;
    player.onGround = false; player.vy = 360; player.jumpsLeft = CONFIG.maxJumps - 1; player.airT = 0; player.flipT = 0;
    shake = 0.45; speed *= 0.82;
    burstSpark(cx, cy, 16, '#ff9a1f'); burstSpark(player.x, groundY() - player.y - 50, 8, '#ff4d4d');
    particles.push({ kind: 'ring', x: cx, y: Math.min(cy, groundY()), vx: 0, vy: 0, r: 14, life: 0, max: 0.4 });
    addPopup(player.x, groundY() - player.y - 130, '-1 HP', '#ff5a5a');
    sfx('explosion', 1.9);
    return false;
}

// Magnet: uang di sekitar pemain tertarik ke arahnya
function pullItem(it, dt) {
    const R = CONFIG.powers.magnet.radius;
    const px = player.x, py = groundY() - player.y - 46, iy = groundY() - it.lift;
    const dx = px - it.x, dy = py - iy, d = Math.hypot(dx, dy);
    if (d >= R || d < 1) return;
    const step = Math.min(d, (520 + (R - d) * 3.2) * dt);
    it.x += dx / d * step; it.lift -= dy / d * step;
}

function updatePowers(dt) {
    const wasFly = player.flyT > 0;
    if (player.flyT > 0) player.flyT = Math.max(0, player.flyT - dt);
    if (player.magnetT > 0) player.magnetT = Math.max(0, player.magnetT - dt);
    if (player.coffeeT > 0) player.coffeeT = Math.max(0, player.coffeeT - dt);
    const feet = groundY() - player.y;
    if (player.flyT > 0) {
        fxT.foam -= dt;
        while (fxT.foam <= 0) {
            fxT.foam += 0.028;
            particles.push({ kind: 'foam', x: player.x - 38 + rand(-4, 4), y: feet - 26, vx: -speed * 0.35 + rand(-70, -10), vy: rand(170, 300),
                r: rand(4, 8), life: 0, max: rand(0.35, 0.6) });
        }
        flyCoinT -= dt;                                       // jejak koin saat terbang
        if (flyCoinT <= 0) { flyCoinT = 0.42; createItem('coin', weighted(COINS), view.w + 40, player.y + 5 + rand(-35, 35)); }
    } else if (wasFly) {                                       // terbang selesai: mendarat aman
        player.vy = 0; player.jumpsLeft = 1; player.invuln = Math.max(player.invuln, 1.2);
        addPopup(player.x, feet - 130, 'MENDARAT', '#ffffff');
    }
    if (player.magnetT > 0) {
        fxT.ring -= dt;
        if (fxT.ring <= 0) { fxT.ring = 0.5; particles.push({ kind: 'mring', x: 0, y: 0, vx: 0, vy: 0, r: CONFIG.powers.magnet.radius, life: 0, max: 0.6 }); }
    }
    if (player.coffeeT > 0) {
        fxT.steam -= dt;
        if (fxT.steam <= 0) { fxT.steam = 0.1; particles.push({ kind: 'steam', x: player.x + rand(-14, 14), y: feet - (char() ? char().drawH * 0.85 : 100), vx: rand(-10, 10), vy: -rand(40, 70), r: rand(4, 8), life: 0, max: 0.8 }); }
    }
    updatePowerHud();
}

function drawPowerItem(g, it, r) {
    const P = POWERS[it.def.id], img = assets.items[it.def.id];
    const pulse = 0.5 + 0.5 * Math.sin(it.t * 4);
    const gr = g.createRadialGradient(r.cx, r.cy, 4, r.cx, r.cy, 46);
    gr.addColorStop(0, P.color + 'aa'); gr.addColorStop(1, P.color + '00');
    g.globalAlpha = 0.55 + 0.35 * pulse; g.fillStyle = gr;
    g.beginPath(); g.arc(r.cx, r.cy, 46, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    if (!ready(img)) return;
    const sc = 56 / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * sc, h = img.naturalHeight * sc;
    g.save(); g.translate(r.cx, r.cy); g.rotate(Math.sin(it.t * 2.4) * 0.1); g.scale(1 + 0.05 * pulse, 1 + 0.05 * pulse);
    g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
}

// Efek di sekitar karakter: jetpack APAR (di belakang badan), magnet, kopi
function drawPowerBehind(g, ch, feet) {
    if (player.flyT <= 0 || player.dead) return;
    const img = assets.items.apar; if (!ready(img)) return;
    const h = 58, w = img.naturalWidth * h / img.naturalHeight;
    g.save(); g.translate(player.x - 30, feet - ch.drawH * 0.46); g.rotate(-0.5 + Math.sin(time * 18) * 0.04);
    g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
}
function drawPowerFront(g, ch, feet) {
    if (player.dead) return;
    if (player.magnetT > 0) {
        const img = assets.items.magnet;
        if (ready(img)) {
            const s = 34, y = feet - ch.drawH - 22 + Math.sin(time * 4) * 3;
            g.save(); g.translate(player.x, y); g.rotate(Math.sin(time * 3) * 0.2);
            g.drawImage(img, -s / 2, -s / 2, s, s * img.naturalHeight / img.naturalWidth); g.restore();
        }
    }
}

///////////////////////////////////////////////
/////////////////// RINTANGAN /////////////////
///////////////////////////////////////////////
// ---------- Gambar rintangan (digambar lewat kode, gaya kartun bergaris tepi tebal) ----------
// (x, y) = tengah-bawah api. Berkedip & meliuk mengikuti waktu t.
function drawFlame(g, x, y, w, h, t, ph) {
    const sway = Math.sin(t * 9 + ph) * w * 0.14;
    const hh = h * (0.9 + 0.12 * Math.sin(t * 13 + ph * 2));
    const layer = (sc, col, ink) => {
        g.beginPath();
        g.moveTo(x - w * sc / 2, y);
        g.bezierCurveTo(x - w * sc / 2, y - hh * sc * 0.45, x - w * sc * 0.18 + sway * 0.5, y - hh * sc * 0.7, x + sway, y - hh * sc);
        g.bezierCurveTo(x + w * sc * 0.22 + sway * 0.5, y - hh * sc * 0.6, x + w * sc / 2, y - hh * sc * 0.4, x + w * sc / 2, y);
        g.closePath();
        if (ink) { g.lineWidth = 4; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); }
        g.fillStyle = col; g.fill();
    };
    layer(1, '#ff4d1f', true);
    layer(0.72, '#ff9a1f', false);
    layer(0.42, '#ffe36a', false);
}

function drawPalmLegacy(g, o, base, t) {
    const cx = o.x + o.w / 2, topY = base - 150;
    g.lineJoin = 'round'; g.lineCap = 'round';

    // batang (menghitam di bawah karena terbakar)
    const grad = g.createLinearGradient(0, base, 0, topY);
    grad.addColorStop(0, '#2b1a10'); grad.addColorStop(0.55, '#5a3820'); grad.addColorStop(1, '#7a4a28');
    g.beginPath();
    g.moveTo(cx - 19, base);
    g.quadraticCurveTo(cx - 13, base - 85, cx - 4, topY);
    g.lineTo(cx + 16, topY);
    g.quadraticCurveTo(cx + 19, base - 85, cx + 19, base);
    g.closePath();
    g.fillStyle = grad; g.fill();
    g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    // bekas pangkal pelepah sawit
    g.strokeStyle = 'rgba(20,10,5,0.55)'; g.lineWidth = 3;
    for (let y = base - 16; y > topY + 8; y -= 15) {
        const k = (base - y) / 150, half = lerp(16, 8, k), off = lerp(0, 6, k);
        g.beginPath(); g.moveTo(cx - half + off, y); g.lineTo(cx + off, y + 6); g.lineTo(cx + half + off, y); g.stroke();
    }

    // pelepah daun
    const kx = cx + 6, ky = topY + 2;
    const fronds = [[-3.05, 78], [-2.55, 86], [-2.05, 78], [-1.57, 66], [-1.09, 78], [-0.59, 86], [-0.1, 78]];
    const tips = [];
    for (const [a, L] of fronds) {
        const droop = 24 * Math.abs(Math.cos(a));
        const tx = kx + Math.cos(a) * L, ty = ky + Math.sin(a) * L * 0.7 + droop;
        const qx = kx + Math.cos(a) * L * 0.5, qy = ky + Math.sin(a) * L * 0.9 - 14;
        g.beginPath(); g.moveTo(kx, ky); g.quadraticCurveTo(qx, qy, tx, ty);
        g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
        g.lineWidth = 9; g.strokeStyle = '#3e8a38'; g.stroke();
        g.lineWidth = 2.5; g.strokeStyle = '#8fd06a';
        g.beginPath(); g.moveTo(kx, ky - 2); g.quadraticCurveTo(qx, qy - 2, tx, ty - 2); g.stroke();
        g.fillStyle = '#2b2118'; g.beginPath(); g.arc(tx, ty, 6, 0, Math.PI * 2); g.fill();      // ujung hangus
        tips.push([tx, ty]);
    }
    // api di mahkota & ujung pelepah
    drawFlame(g, kx, ky + 8, 70, 84, t, 0.3);
    tips.forEach((p, i) => { if (i % 2 === 0) drawFlame(g, p[0], p[1] + 5, 24, 36, t, i + 1); });
    // api di pangkal batang
    drawFlame(g, cx - 26, base, 38, 46, t, 2.1);
    drawFlame(g, cx + 24, base, 42, 54, t, 3.4);
    drawFlame(g, cx, base, 56, 70, t, 4.2);
}

function drawMBGLegacy(g, o, base, t) {
    const x = o.x, bob = Math.sin(t * 16) * 1.1;
    g.save(); g.translate(0, bob);
    g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = INK;

    // sorot lampu depan
    g.fillStyle = 'rgba(255, 233, 120, 0.25)';
    g.beginPath(); g.moveTo(x + 6, base - 44); g.lineTo(x - 78, base - 66); g.lineTo(x - 78, base - 8); g.closePath(); g.fill();

    // kotak kargo
    g.fillStyle = '#fff6dd'; roundRect(g, x + 56, base - 90, 98, 68, 9); g.fill();
    g.save(); roundRect(g, x + 56, base - 90, 98, 68, 9); g.clip();
    g.fillStyle = '#2fa14a'; g.fillRect(x + 56, base - 42, 98, 20);
    g.restore();
    roundRect(g, x + 56, base - 90, 98, 68, 9); g.stroke();
    g.font = "900 31px 'Arial Black', 'Arial', sans-serif";
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7;
    g.strokeStyle = INK; g.strokeText('MBG', x + 105, base - 66);
    g.fillStyle = '#ff7a2f'; g.fillText('MBG', x + 105, base - 66);
    // piring makanan kecil di bawah tulisan
    g.lineWidth = 3; g.strokeStyle = INK; g.fillStyle = '#fff';
    g.beginPath(); g.arc(x + 105, base - 32, 8, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(x + 105, base - 32, 4, 0, Math.PI * 2); g.fill();

    // kabin (menghadap kiri)
    g.lineWidth = 4; g.strokeStyle = INK;
    g.fillStyle = '#2fa14a';
    g.beginPath();
    g.moveTo(x + 4, base - 24); g.lineTo(x + 4, base - 50);
    g.quadraticCurveTo(x + 6, base - 58, x + 20, base - 62);
    g.lineTo(x + 30, base - 82); g.lineTo(x + 58, base - 82); g.lineTo(x + 58, base - 24);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#a9e0f7';
    g.beginPath(); g.moveTo(x + 34, base - 77); g.lineTo(x + 53, base - 77); g.lineTo(x + 53, base - 59); g.lineTo(x + 25, base - 59); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x + 38, base - 73); g.lineTo(x + 32, base - 63); g.stroke();
    // lampu & bumper
    g.lineWidth = 3; g.strokeStyle = INK;
    g.fillStyle = '#ffe36a'; g.beginPath(); g.arc(x + 7, base - 42, 6, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#d9d4c7'; roundRect(g, x - 2, base - 30, 18, 9, 3); g.fill(); g.stroke();

    // roda berputar
    const wheel = (cx, cy) => {
        g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#b8c0c8'; g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
        g.strokeStyle = INK; g.lineWidth = 2.5;
        for (let i = 0; i < 4; i++) {
            const a = -t * 18 + i * Math.PI / 2;
            g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); g.stroke();
        }
    };
    wheel(x + 32, base - 15); wheel(x + 124, base - 15);
    g.restore();
}

function drawGasLegacy(g, o, base, t) {
    const bob = Math.sin(o.t * 3) * 12;
    const bottom = base - o.flyBase - bob;
    const cx = o.x + o.w / 2, cy = bottom - 31;
    const flick = 0.5 + 0.5 * Math.sin(t * 11 + o.t);

    // cahaya dari dalam labu
    const gr = g.createRadialGradient(cx, cy, 8, cx, cy, 74);
    gr.addColorStop(0, `rgba(255,170,40,${0.38 + 0.2 * flick})`); gr.addColorStop(1, 'rgba(255,170,40,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 74, 0, Math.PI * 2); g.fill();

    g.save(); g.translate(cx, cy); g.rotate(Math.sin(t * 4 + o.t) * 0.1);
    g.lineJoin = 'round';
    // sayap kelelawar
    const flap = Math.sin(t * 16 + o.t);
    for (const sgn of [-1, 1]) {
        g.save(); g.scale(sgn, 1); g.translate(24, -6); g.rotate(-0.35 * flap - 0.15);
        g.fillStyle = '#5b2f86'; g.strokeStyle = INK; g.lineWidth = 4;
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(22, -34, 50, -16); g.quadraticCurveTo(42, -8, 46, 4);
        g.quadraticCurveTo(34, -2, 28, 12); g.quadraticCurveTo(18, 4, 0, 14); g.closePath(); g.fill(); g.stroke();
        g.restore();
    }
    // tabung gas 3 kg (hijau melon)
    g.fillStyle = '#6fc04a'; roundRect(g, -27, -31, 54, 62, 17); g.fill();
    g.save(); roundRect(g, -27, -31, 54, 62, 17); g.clip();
    g.fillStyle = '#4e9a35'; g.fillRect(8, -31, 22, 64);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-21, -24, 6, 40);
    g.restore();
    g.lineWidth = 4.5; g.strokeStyle = INK; roundRect(g, -27, -31, 54, 62, 17); g.stroke();
    // kerah & pegangan
    g.lineWidth = 4; g.fillStyle = '#5aa23c'; roundRect(g, -19, -43, 38, 14, 6); g.fill(); g.stroke();
    g.fillStyle = '#1f3320'; roundRect(g, -11, -39, 22, 6, 3); g.fill();
    // katup = tangkai labu
    g.fillStyle = '#ffb400'; roundRect(g, -5, -55, 10, 13, 3); g.fill(); g.stroke();
    // wajah jack-o'-lantern yang menyala
    g.fillStyle = flick > 0.5 ? '#ffd23a' : '#ff9a1f'; g.lineWidth = 3;
    for (const ex of [-15, 4]) {
        g.beginPath(); g.moveTo(ex, -7); g.lineTo(ex + 11, -7); g.lineTo(ex + 5.5, -19); g.closePath(); g.fill(); g.stroke();
    }
    g.beginPath();
    g.moveTo(-19, 4); g.lineTo(-12, 10); g.lineTo(-6, 3); g.lineTo(0, 11); g.lineTo(6, 3); g.lineTo(12, 10); g.lineTo(19, 4);
    g.lineTo(15, 22); g.lineTo(8, 17); g.lineTo(0, 24); g.lineTo(-8, 17); g.lineTo(-15, 22);
    g.closePath(); g.fill(); g.stroke();
    g.restore();
}


// ---------- Rintangan bergambar (sprite) + animasi ----------
// Koordinat sumber (px pada gambar asli) -> dipakai untuk memotong sayap/roda saat menggambar.
const SPR = {
    gas:  { w: 330, h: 161, s: 330 / 1447, bodyX: [466, 980], wingL: 466, wingR: 980, pivot: [490, 316, 958], eyes: [[633, 360], [812, 360]] },
    van:  { w: 440, h: 194, s: 440 / 1401, wheelR: 66, hubs: { l: [195, 507.5], r: [1152.5, 508.5] }, tireR: 118 },
    palm: { w: 280, h: 476 }
};

function drawMBG(g, o, base, t) {
    const img = assets.ob && assets.ob.van, wl = assets.ob && assets.ob.wl, wr = assets.ob && assets.ob.wr;
    if (!ready(img)) return drawMBGLegacy(g, o, base, t);
    const P = SPR.van, k = o.w / P.w, h = P.h * k, s = P.s * k;
    const bob = Math.sin(t * 17) * 0.9, pitch = Math.sin(t * 6.5) * 0.006;
    // sorot lampu depan
    g.fillStyle = 'rgba(255, 233, 120, 0.22)';
    const ly = base - h * 0.5;
    g.beginPath(); g.moveTo(o.x + 4, ly); g.lineTo(o.x - 84, ly - 22); g.lineTo(o.x - 84, ly + 30); g.closePath(); g.fill();
    g.save();
    g.translate(o.x + o.w / 2, base); g.rotate(pitch); g.translate(-(o.x + o.w / 2), -base + bob);
    g.drawImage(img, o.x, base - h, o.w, h);
    // roda berputar (cakram pelek digambar di atas roda diam)
    const rot = -((typeof bgX === 'number' ? bgX : 0) + o.extra * (o.t || 0)) / (P.tireR * s);
    for (const [nm, im] of [['l', wl], ['r', wr]]) {
        if (!ready(im)) continue;
        const hub = P.hubs[nm], r = P.wheelR * s;
        g.save(); g.translate(o.x + hub[0] * s, base - h + hub[1] * s); g.rotate(rot);
        g.drawImage(im, -r, -r, r * 2, r * 2); g.restore();
    }
    g.restore();
}

function drawGas(g, o, base, t) {
    const img = assets.ob && assets.ob.gas;
    if (!ready(img)) return drawGasLegacy(g, o, base, t);
    const P = SPR.gas, k = o.w / P.w, h = P.h * k, s = P.s;
    const bob = Math.sin(o.t * 3) * 12;
    const bottom = base - o.flyBase - bob, top = bottom - h;
    const cx = o.x + o.w / 2, cy = top + h * 0.5;
    const flick = 0.5 + 0.5 * Math.sin(t * 11 + o.t);
    // cahaya dari mata/mulut
    const gr = g.createRadialGradient(cx, cy, 6, cx, cy, 84);
    gr.addColorStop(0, `rgba(255,170,40,${0.30 + 0.16 * flick})`); gr.addColorStop(1, 'rgba(255,170,40,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 84, 0, Math.PI * 2); g.fill();

    g.save();
    g.translate(cx, cy); g.rotate(Math.sin(t * 4 + o.t) * 0.07); g.scale(1, 1 + 0.03 * Math.sin(t * 14 + o.t)); g.translate(-cx, -cy);
    const flap = Math.sin(t * 15 + o.t);
    const sx = (v) => v * s;                         // px gambar asli -> px sprite
    // sayap (digambar di belakang badan), berputar pada sambungannya
    const pyD = top + sx(P.pivot[1]) * k;
    const wing = (srcX, srcW, pivotX, ang) => {
        const pxD = o.x + sx(pivotX) * k;
        g.save(); g.translate(pxD, pyD); g.rotate(ang);
        g.drawImage(img, srcX, 0, srcW, P.h, o.x + srcX * k - pxD, top - pyD, srcW * k, h);
        g.restore();
    };
    const A = 0.42 * flap + 0.06;
    wing(0, sx(P.wingL), P.pivot[0], A);
    wing(sx(P.wingR), P.w - sx(P.wingR), P.pivot[2], -A);
    // badan
    const bx0 = sx(P.bodyX[0]), bw = sx(P.bodyX[1] - P.bodyX[0]);
    g.drawImage(img, bx0, 0, bw, P.h, o.x + bx0 * k, top, bw * k, h);
    // mata menyala
    g.globalCompositeOperation = 'lighter';
    for (const [ex, ey] of P.eyes) {
        const x = o.x + sx(ex) * k, y = top + sx(ey) * k;
        const eg = g.createRadialGradient(x, y, 1, x, y, 15);
        eg.addColorStop(0, `rgba(255,210,80,${0.35 + 0.35 * flick})`); eg.addColorStop(1, 'rgba(255,170,40,0)');
        g.fillStyle = eg; g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.restore();
}

function drawPalm(g, o, base, t) {
    const img = assets.ob && assets.ob.palm;
    if (!ready(img)) return drawPalmLegacy(g, o, base, t);
    const P = SPR.palm, k = o.w / P.w, h = P.h * k, cx = o.x + o.w / 2;
    const flick = 0.5 + 0.5 * Math.sin(t * 12 + o.t);
    // cahaya api di sekitar mahkota
    const gy = base - h * 0.62;
    const gr = g.createRadialGradient(cx, gy, 10, cx, gy, 120);
    gr.addColorStop(0, `rgba(255,140,40,${0.30 + 0.16 * flick})`); gr.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, gy, 120, 0, Math.PI * 2); g.fill();
    // goyang tertiup angin per irisan: pangkal diam, ujung paling bergoyang; area api berkibar lebih cepat
    const step = 3, top = base - h;
    for (let sy = 0; sy < P.h; sy += step) {
        const f = 1 - (sy + step / 2) / P.h;                 // 0 di dasar, 1 di puncak
        const dy = top + sy * k;
        const sway = Math.sin(t * 2.4 + o.t) * 4.2 * Math.pow(f, 1.6) + Math.sin(t * 5.3 + o.t * 2) * 1.4 * f * f;
        const fire = f > 0.33 ? Math.sin(t * 14 + sy * 0.07 + o.t) * 1.1 * Math.min(1, (f - 0.33) * 3) : 0;
        g.drawImage(img, 0, sy, P.w, Math.min(step, P.h - sy), o.x + sway + fire, dy, o.w, step * k + 0.6);
    }
    // api tambahan yang menjilat dari mahkota
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `rgba(255,170,60,${0.10 + 0.12 * flick})`;
    g.beginPath(); g.ellipse(cx + Math.sin(t * 5 + o.t) * 5, base - h * 0.72, o.w * 0.36, h * 0.2 * (0.9 + 0.12 * flick), 0, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
}

// Satu fungsi untuk semua jenis rintangan khusus (dipakai game & panduan)
function drawObstacleArt(g, o, base, t) {
    if (o.kind === 'mbg') drawMBG(g, o, base, t);
    else if (o.kind === 'palm') drawPalm(g, o, base, t);
    else if (o.kind === 'gas') drawGas(g, o, base, t);
}

// ---------- Logika rintangan ----------
function pickGroupSize() {
    const r = Math.random();
    if (distance > 3000 && r < 0.15) return 3;
    if (distance > 800 && r < 0.40) return 2;
    return 1;
}

// Jenis rintangan muncul bertahap seiring jarak; jenis khusus tidak muncul 2x berturut-turut
let forceKind = null;           // hanya untuk pengujian
function chooseObstacleKind() {
    if (forceKind) return forceKind;
    const opts = [{ k: 'box', weight: 10 }];
    if (distance > 700)  opts.push({ k: 'mbg',  weight: 3.5 });
    if (distance > 1000) opts.push({ k: 'gas',  weight: 3.5 });
    if (distance > 1500) opts.push({ k: 'palm', weight: 3.2 });
    return weighted(opts.filter(o => o.k === 'box' || o.k !== lastKind)).k;
}

function spawnObstacleGroup() {
    const kind = chooseObstacleKind();
    lastKind = kind;
    const startX = view.w + 60;
    const px = CONFIG.playerX;
    const B = CONFIG.boxSize;
    let groupWidth, extraGap = 0;
    const r = Math.random();

    if (kind === 'box') {
        const size = pickGroupSize();
        const tall = size === 1 && distance > 1200 && Math.random() < 0.22;     // kotak bertumpuk
        for (let i = 0; i < size; i++) obstacles.push({ kind: 'box', x: startX + i * B, w: B, h: tall ? B * 2 : B, extra: 0 });
        groupWidth = size * B;
        // Uang acak: busur di atas rintangan, deretan di celah, atau tidak ada
        if (r < 0.45) spawnCoinArc(startX, groupWidth, tall ? 150 : 90, tall ? 180 : 125);
    } else {
        const def = OBS[kind];
        // Rintangan yang lebih cepat dari dunia dimunculkan lebih jauh agar tiba pada waktu yang sama
        // seolah kecepatannya biasa -> jarak waktu antar rintangan tetap adil.
        const x = px + (startX - px) * (topSpeed + def.extra) / topSpeed;
        obstacles.push({ kind, x, w: def.w, h: def.h, extra: def.extra, flyBase: def.flyBase || 0, hit: def.hit,
            t: rand(0, 6), emberT: 0, exhaustT: 0 });
        groupWidth = def.w;
        extraGap = def.gap * topSpeed;
        if (kind === 'mbg' && r < 0.6) spawnCoinArc(startX, groupWidth, 125, 160);
        if (kind === 'palm' && r < 0.6) spawnCoinArc(startX, groupWidth, 175, 205);
        if (kind === 'gas' && r < 0.75) {        // hadiah koin di bawah gas bagi yang berani menunduk
            const x0 = startX + groupWidth / 2 - 75;
            const coinDef = weighted(COINS);
            for (let i = 0; i < 4; i++) createItem('coin', coinDef, x0 + i * CONFIG.coinSpacing, 0);
        }
        if (kind === 'gas' && !hintShown.gas) { hintShown.gas = true; toast('Awas, gas terbang! Tahan ↓ / S (atau tombol ▼) untuk menunduk', 4200); }
        if (kind === 'palm' && !hintShown.palm) { hintShown.palm = true; toast('Sawit terbakar! Lompat tinggi atau double jump (tekan lompat 2x)', 4200); }
    }

    lastGroupWidth = groupWidth;
    // Jarak ke rintangan berikutnya: acak, tapi selalu cukup untuk mendarat & lompat lagi
    const minGap = topSpeed * diff.minGapTime;
    nextGap = minGap + Math.random() * topSpeed * diff.gapRandomTime + extraGap;
    if (kind === 'box' && r >= 0.45 && r < 0.75) spawnCoinRow(startX + groupWidth, nextGap);
}

function updateSpawner(dt) {
    distSincePower += speed * dt;
    if (distSincePower >= nextPower) {
        distSincePower = 0; nextPower = rand(CONFIG.powerGap[0], CONFIG.powerGap[1]);
        spawnPower();
    }
    distSinceSpawn += speed * dt;
    if (distSinceSpawn >= nextGap + lastGroupWidth) {
        distSinceSpawn = 0;
        spawnObstacleGroup();
    }
}

// Kotak tabrakan (bisa lebih dari satu per rintangan)
function obstacleRects(o) {
    const base = groundY() + 4;
    if (o.kind === 'box') return [{ l: o.x, r: o.x + o.w, t: base - o.h, b: base, inset: 6 }];
    const lift = o.flyBase ? o.flyBase + Math.sin(o.t * 3) * 12 : 0;
    return o.hit.map(h => {
        const b = base - lift - (h.lift || 0);
        return { l: o.x + h.l, r: o.x + h.l + h.w, t: b - h.h, b, inset: 0 };
    });
}
function obstacleRect(o) {           // kotak pembungkus (untuk penempatan efek & pengujian)
    const rs = obstacleRects(o);
    return { l: Math.min(...rs.map(r => r.l)), r: Math.max(...rs.map(r => r.r)),
             t: Math.min(...rs.map(r => r.t)), b: Math.max(...rs.map(r => r.b)) };
}

function drawObstacles(g) {
    const base = groundY() + 4;
    for (const o of obstacles) {
        if (o.x > view.w + 140) continue;
        if (o.kind === 'box') {
            const box = assets.box;
            if (!ready(box)) continue;
            g.imageSmoothingEnabled = false;
            const rc = obstacleRects(o)[0];
            const rows = Math.round(o.h / o.w);
            g.fillStyle = 'rgba(20,15,30,0.25)';
            g.beginPath(); g.ellipse((rc.l + rc.r) / 2, rc.b + 1, o.w * 0.5, 7, 0, 0, Math.PI * 2); g.fill();
            for (let k = 0; k < rows; k++) g.drawImage(box, rc.l, rc.b - (k + 1) * o.w, o.w, o.w);
            g.imageSmoothingEnabled = true;
        } else {
            const sh = o.kind === 'gas' ? clamp(1 - (o.flyBase + Math.sin(o.t * 3) * 12) / 260, 0.3, 1) : 1;
            g.fillStyle = 'rgba(20,15,30,0.25)';
            g.beginPath(); g.ellipse(o.x + o.w / 2, base - 2, o.w * 0.46 * sh, 7 * sh, 0, 0, Math.PI * 2); g.fill();
            drawObstacleArt(g, o, base, o.t);
        }
        if (CONFIG.debug) {
            g.strokeStyle = 'rgba(255,0,0,0.9)'; g.lineWidth = 2;
            for (const rc of obstacleRects(o)) g.strokeRect(rc.l + rc.inset, rc.t + rc.inset, rc.r - rc.l - rc.inset * 2, rc.b - rc.t - rc.inset);
        }
    }
}

function hitObstacle(hb, o) {
    for (const rc of obstacleRects(o)) {
        const ins = rc.inset;
        if (hb.l < rc.r - ins && hb.r > rc.l + ins && hb.t < rc.b && hb.b > rc.t + ins) return true;
    }
    return false;
}


///////////////////////////////////////////////
////////////////////// TOKO ///////////////////
///////////////////////////////////////////////
// Toko dalam perjalanan (tombol 🛒 / tekan B). Item LANGSUNG TERPAKAI begitu dibeli. Harga naik 50% setiap pembelian item yang sama.
const SHOP_ITEMS = [
    { id: 'ayam',   price: 3000, desc: 'Pulihkan 1 HP' },
    { id: 'magnet', price: 1500, desc: 'Tarik uang di sekitar (8 dtk)' },
    { id: 'kopi',   price: 1500, desc: 'Uang x2, lompat lebih tinggi, lemparan emas x2 (10 dtk)' },
    { id: 'apar',   price: 2500, desc: 'Terbang sementara & kebal rintangan' }
];
let shopBought = {};
const INV_ORDER = ['ayam', 'magnet', 'kopi', 'apar'];            // urutan slot & tombol 1-4
const inv = { ayam: 0, magnet: 0, kopi: 0, apar: 0 };             // tas item perjalanan (dibeli di toko; dipakai manual)
let shopMode = 'run';                 // 'run' = uang perjalanan (item langsung terpakai) | 'menu' = Dompet Total (bekal, dipakai otomatis saat mulai main)
// ---------- Pencapaian ----------
const ACHIEVEMENTS = [
    { id: 'merdeka',     name: 'Merdeka?',       icon: 'merdeka',     desc: 'Kalahkan Raja Tikus Garuda, boss pertama. Karakter Pejabat terbuka.' },
    { id: 'naikpangkat', name: 'Naik Pangkat',   icon: 'naikpangkat', desc: 'Mainkan karakter Pejabat untuk pertama kalinya.' },
    { id: 'wota',        name: 'Wota',           icon: 'wota',        desc: 'Dengarkan keempat lagu JKT48 di dalam game.' },
    { id: 'pantang',     name: 'Pantang Mundur', icon: 'pantang',     desc: 'Pilih Lanjut saat Pak Tua mencoba menghentikanmu.' },
    { id: 'penakut',     name: 'Penakut',        icon: 'penakut',     desc: 'Pilih Tidak saat Pak Tua mencoba menghentikanmu, lalu kembali ke menu.' }
];
const achQueue = [];
function unlockAch(id) {
    const a = ACHIEVEMENTS.find(x => x.id === id);
    if (!a || stats.ach[id]) return;
    stats.ach[id] = Date.now(); saveJSON(STATS_KEY, stats);
    achQueue.push(a); showNextAch();
}
let achShowing = 0;
function showNextAch() {                                              // notifikasi di KANAN atas (kartu hitam seperti kartu jurus boss), maksimal 3 sekaligus
    const box = $('achv-toasts');
    if (!box) return;
    while (achQueue.length && achShowing < 3) {
        const a = achQueue.shift(); achShowing += 1;
        const el = document.createElement('div'); el.className = 'achv-toast';
        el.innerHTML = '<img alt="" src="images/ach/' + a.icon + '.webp"><div><small></small><b></b></div>';
        el.querySelector('small').textContent = a.title || 'PENCAPAIAN DIBUKA';
        el.querySelector('b').textContent = a.name;
        box.appendChild(el); sfx('coin', 1.5);
        setTimeout(() => el.classList.add('out'), 4300);
        setTimeout(() => { el.remove(); achShowing -= 1; showNextAch(); }, 4750);
    }
}
function shopMoney() { return shopMode === 'menu' ? stats.wallet : money; }
function shopPrice(it) { return shopMode === 'menu' ? it.price : Math.round(it.price * (1 + 0.5 * (shopBought[it.id] || 0)) / 100) * 100; }
function shopBlocked(it) { return ''; }          // item dipakai manual: boleh dibeli kapan saja (aturan pemakaian ada di useItem)
function openShop() {
    if (state !== 'playing' || elder.mode === 'talk' || introStep) return;
    shopMode = 'run';
    state = 'paused'; wantDuck = false; releaseJump(); keys.left = keys.right = keys.guard = false;
    renderShop(''); showScreen('shop');
}
function openMenuShop() {
    if (state !== 'menu') return;
    shopMode = 'menu'; stats.stash = stats.stash || {};
    renderShop(''); showScreen('shop');
}
function closeShop() {
    if ($('shop').classList.contains('hidden')) return;
    if (shopMode === 'menu') { showScreen('menu'); refreshMenuStats(); }
    else if (state === 'paused') resumeGame();
}
function openAchievements() {
    const list = $('achv-list'); list.innerHTML = '';
    for (const a of ACHIEVEMENTS) {
        const got = !!stats.ach[a.id], d = document.createElement('div');
        d.className = 'achv-item' + (got ? ' got' : '');
        d.innerHTML = '<img alt="" src="images/ach/' + a.icon + '.webp"><div class="achv-txt"><b></b><small></small></div><span class="achv-mark"></span>';
        d.querySelector('b').textContent = a.name; d.querySelector('small').textContent = a.desc;
        d.querySelector('.achv-mark').textContent = got ? '✔' : '🔒';
        list.appendChild(d);
    }
    showScreen('achv');
}
// Bekal dari Toko menu: dipakai otomatis (1 per jenis) saat perjalanan dimulai
// Bekal dari Toko menu masuk ke tas saat perjalanan dimulai (dipakai manual dengan tombol 1-4)
function loadStash() {
    stats.stash = stats.stash || {};
    for (const id of INV_ORDER) inv[id] = 0;
    const got = [];
    for (const id of INV_ORDER) {
        const n = stats.stash[id] || 0;
        if (n > 0) { inv[id] += n; stats.stash[id] = 0; got.push(n + 'x ' + POWERS[id].name); }
    }
    if (got.length) { saveJSON(STATS_KEY, stats); toast('Bekal masuk tas: ' + got.join(', ') + '. Pakai dengan tombol 1-4.', 4200); }
    updateItemBar();
}
// Item yang tidak terpakai dikembalikan ke bekal (tidak hilang)
function stashInventory() {
    let any = false; stats.stash = stats.stash || {};
    for (const id of INV_ORDER) if (inv[id] > 0) { stats.stash[id] = (stats.stash[id] || 0) + inv[id]; inv[id] = 0; any = true; }
    if (any) saveJSON(STATS_KEY, stats);
    updateItemBar();
}
function updateItemBar() {
    const bar = $('item-bar'); if (!bar) return;
    bar.querySelectorAll('.item-slot').forEach((b) => {
        const id = b.dataset.id, n = inv[id] || 0;
        b.classList.toggle('empty', n <= 0);
        b.querySelector('.is-count').textContent = n;
    });
}
// Pakai item dari tas (tombol 1-4 atau klik/sentuh slot)
function useItem(id) {
    if (state !== 'playing' || player.dead || elder.mode === 'talk' || boss.mode === 'talk' || introStep) return;
    const y = groundY() - player.y - 150, x = clamp(player.x, 90, view.w - 90);
    if (!(inv[id] > 0)) { addPopup(x, y, 'ITEM HABIS', '#ff9a4a'); return; }
    if (id === 'ayam' && player.hp >= player.maxHp) { addPopup(x, y, 'HP SUDAH PENUH', '#6dff7a'); return; }
    if (id === 'apar' && boss.mode !== 'off') { addPopup(x, y, 'TIDAK BISA SAAT BOSS', '#ff9a4a'); return; }
    inv[id]--; updateItemBar();
    activatePower(id, player.x, groundY() - player.y - 60);
    sfx('coin', 1.3);
}
function renderShop(msg) {
    $('shop-title').textContent = shopMode === 'menu' ? '🛒 TOKO BEKAL' : '🛒 TOKO';
    $('shop-label').textContent = shopMode === 'menu' ? 'Dompet Total:' : 'Uangmu:';
    $('shop-hint').innerHTML = shopMode === 'menu' ? 'Bekal dibayar dari Dompet Total dan masuk ke tas saat perjalanan dimulai. Di dalam game, <b>pakai manual</b> dengan tombol <kbd>1</kbd>–<kbd>4</kbd>. Di toko ini <kbd>1</kbd>–<kbd>4</kbd> untuk membeli, <kbd>B</kbd> menutup.' : 'Item yang dibeli masuk ke tas dan <b>dipakai manual</b>: tekan <kbd>1</kbd>–<kbd>4</kbd> saat bermain (atau ketuk slot item). Di toko ini <kbd>1</kbd>–<kbd>4</kbd> untuk membeli, <kbd>B</kbd> menutup.';
    $('shop-money').textContent = fmtRp(shopMoney());
    $('shop-msg').textContent = msg || '';
    const list = $('shop-list'); list.innerHTML = '';
    SHOP_ITEMS.forEach((it, k) => {
        const price = shopPrice(it), block = shopBlocked(it), poor = shopMoney() < price, own = shopMode === 'menu' ? ((stats.stash || {})[it.id] || 0) : (inv[it.id] || 0);
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'shop-item' + (block || poor ? ' off' : '');
        b.innerHTML = '<img alt="" src="images/items/' + it.id + '.png"><span class="si-text"><b>' + POWERS[it.id].name + '</b><small>' + it.desc + '</small>' + (block ? '<em>' + block + '</em>' : '') + (own ? '<em class="own">Punya: ' + own + '</em>' : '') + '</span><span class="si-price">' + fmtRp(price) + '<kbd>' + (k + 1) + '</kbd></span>';
        b.addEventListener('click', (e) => { e.stopPropagation(); buyShop(it.id); });
        list.appendChild(b);
    });
}
function buyShop(id) {
    const it = SHOP_ITEMS.find(i => i.id === id); if (!it) return;
    const price = shopPrice(it);
    if (shopMoney() < price) { renderShop('Uang tidak cukup'); sfx('lose', 1.8); return; }
    if (shopMode === 'menu') {                                                  // bekal untuk perjalanan berikutnya
        stats.wallet -= price; stats.stash = stats.stash || {}; stats.stash[id] = (stats.stash[id] || 0) + 1;
        saveJSON(STATS_KEY, stats); refreshMenuStats(); sfx('coin', 1.3);
        renderShop(POWERS[id].name + ' dibeli — masuk tas saat mulai main');
        return;
    }
    money -= price; shopBought[id] = (shopBought[id] || 0) + 1;
    inv[id] += 1; updateItemBar();                                               // masuk tas, dipakai MANUAL (tombol 1-4)
    sfx('coin', 1.3);
    renderShop(POWERS[id].name + ' masuk tas — tekan ' + (INV_ORDER.indexOf(id) + 1) + ' untuk memakai');
}

///////////////////////////////////////////////
////////////////// PAK TUA ////////////////////
///////////////////////////////////////////////
// Di tengah perjalanan (±1,5 menit, sebelum boss pertama) Pak Tua menghadang di jalan: dunia berhenti, terjadi percakapan,
// lalu pemain memilih [Lanjut] atau [Tidak]. Pak Tua hanya muncul sekali per permainan.
const ELDER_CFG = { scale: 0.41, standOffset: 330 };
// Pak Tua muncul tepat di TENGAH perjalanan menuju boss: setengah dari waktu paling awal boss boleh muncul. Boss tidak akan muncul
// sebelum pemain bertemu Pak Tua (lihat updateBossDirector), berapa pun menit bossnya muncul.
function elderAt() { return Math.max(20, Math.round(BOSS_CFG.firstAt * 0.5)); }
const ELDER_FRAME = { cw: 194, ch: 370, n: 4 };     // atlas images/ui/paktua.webp: 4 frame idle (194x370)
const ELDER_TALK = [
    { who: 'elder',  text: 'Tahan langkahmu! Kau tidak merasakan getaran dari atas menara itu? Raja Tikus sudah tahu ada penyusup yang mendekat.' },
    { who: 'player', text: 'Aku tahu risikonya, Kek. Tapi kalau tidak ada yang mengalahkannya, negeri ini tidak akan pernah pulih.' },
    { who: 'elder',  text: 'Anak muda selalu keras kepala... Banyak yang nekat ke sana sebelum dirimu, dan tak satu pun yang kembali. Pikirkan lagi selagi kau masih bisa berbalik!' }
];
const ELDER_CHOICES = [
    { id: 'go',   label: 'Lanjut', hint: 'Tetap melangkah menuju area Boss' },
    { id: 'back', label: 'Tidak',  hint: 'lanjut ke menu awal' }
];
const ELDER_BRANCH = {
    go: [
        { who: 'player', text: 'Terima kasih sudah memperingatkan, Kek. Tapi aku tidak akan mundur sekarang.' },
        { who: 'elder',  tag: 'menghela napas panjang', text: 'Kalau begitu, jaga dirimu baik-baik. Semoga kau lebih kuat dari mereka yang datang sebelum ini.' }
    ],
    back: [
        { who: 'player', text: 'Mungkin Kakek benar... Aku harus memastikan semuanya siap dulu sebelum masuk ke sana.' },
        { who: 'elder',  text: 'Keputusan bijak, Nak. Kembalilah saat kau benar-benar siap.' }
    ]
};

// Percakapan setelah boss pertama dikalahkan (hanya pemain yang bicara)
const VICTORY_SCRIPT = {
    talk: [
        { who: 'player', tag: 'menurunkan bahunya, menghela napas lega', text: 'Berhasil... Dalang di balik semua kekacauan ini akhirnya jatuh. Inti Garuda sudah kembali tenang, dan orang-orang di bawah sana bisa bernapas lega lagi.' },
        { who: 'player', text: 'Meski begitu, kedamaian bukan sesuatu yang datang sekali lalu dijaga tanpa usaha. Sisa-sisa anomali ini masih belum sepenuhnya lenyap. Apa aku harus tetap tinggal untuk menumpas semuanya tanpa batas, atau cukup sampai di sini dan pulang?' }
    ],
    choices: [
        { id: 'go',   label: 'Mode Tak Terbatas', hint: 'Lanjutkan bertarung menghadapi gelombang musuh tanpa henti' },
        { id: 'back', label: 'Kembali ke Menu',   hint: 'Akhiri permainan dan kembali ke menu utama' }
    ],
    branch: {
        go:   [{ who: 'player', tag: 'kembali bersiap', text: 'Batas sejati baru terasa saat kita memilih untuk tidak berhenti. Selama bayangan masih muncul, aku akan tetap berdiri di sini!' }],
        back: [{ who: 'player', tag: 'tersenyum tipis lalu berbalik pergi', text: 'Terkadang, kemenangan terbaik adalah tahu kapan harus pulang dan membiarkan dunia kembali bernapas. Indonesia sudah selamat.' }]
    }
};
const ELDER_SCRIPT = { talk: ELDER_TALK, choices: ELDER_CHOICES, branch: ELDER_BRANCH };

const elder = {
    mode: 'off', vic: false, vicWait: 0, vicStage: 0, script: null,            // off | pending | coming | brake | talk | leaving
    done: false, noSpawn: false, x: 0,
    queue: [], idx: 0, phase: 'main', choice: 0, typing: false, timer: 0, picked: '', img: null
};
function elderHolds() { return elder.mode === 'brake' || elder.mode === 'talk'; }
function elderActive() { return elder.mode !== 'off'; }

function resetElder() {
    elder.mode = 'off'; elder.done = false; elder.noSpawn = false; elder.x = 0; elder.picked = ''; elder.vic = false;
    clearInterval(elder.timer); elder.typing = false;
    const el = $('elder-talk'); if (el) el.classList.add('hidden');
}

function startVictoryTalk() {                                               // setelah boss pertama: notifikasi skin baru -> dunia berhenti, pemain bicara & memilih
    elder.vic = true; elder.mode = 'pending'; elder.noSpawn = true; elder.picked = ''; elder.vicWait = 0; elder.vicStage = 0;
}
function updateElder(dt) {
    if (elder.vic) {
        if (elder.vicStage === 0) {                                           // 1) latar jadi cerah dulu  2) notifikasi pencapaian/skin  3) baru percakapan
            if (settings.mode === 'story' && burnFade > 0.01) return;
            elder.vicStage = 1; unlockAch('merdeka');
            if (boss.newSkin) { boss.newSkin = false; achQueue.push({ name: 'Pejabat', icon: 'naikpangkat', title: 'SKIN BARU DIDAPAT' }); showNextAch(); }
            elder.vicWait = 3.2;
        }
        if (elder.vicWait > 0) { elder.vicWait -= dt; return; }
        if (elder.mode === 'pending' && !obstacles.some(o => o.x + o.w > player.x - 40)) elder.mode = 'brake';
        else if (elder.mode === 'brake' && speed < 6) startElderTalk(VICTORY_SCRIPT);
        return;
    }
    if (elder.done) return;
    if (elder.mode === 'off') {
        if (playTime < elderAt() || boss.mode !== 'off' || boss.noSpawn || boss.defeated > 0) return;
        elder.mode = 'pending'; elder.noSpawn = true;                       // berhenti memunculkan rintangan baru
        return;
    }
    if (elder.mode === 'pending') {
        if (!obstacles.some(o => o.x + o.w > player.x - 40)) { elder.mode = 'coming'; elder.x = view.w + 120; }
        return;
    }
    if (elder.mode === 'coming' || elder.mode === 'brake') {
        elder.x -= speed * dt;                                               // berdiri di jalan, ikut bergeser bersama dunia
        if (elder.mode === 'coming' && elder.x <= player.x + ELDER_CFG.standOffset + speed * speed / 2400) elder.mode = 'brake';
        else if (elder.mode === 'brake' && speed < 6) startElderTalk();
        return;
    }
    if (elder.mode === 'leaving') {
        elder.x -= speed * dt;
        if (elder.x < -220) { elder.mode = 'off'; elder.done = true; elder.noSpawn = false; distSinceSpawn = 0; nextGap = 600; lastGroupWidth = 0; }
    }
}

// ---------- Dialog ----------
function startElderTalk(script) {
    elder.script = script || ELDER_SCRIPT;
    elder.mode = 'talk'; elder.queue = elder.script.talk; elder.idx = 0; elder.phase = 'main'; elder.picked = '';
    wantDuck = false; releaseJump(); keys.left = keys.right = false;
    player.invuln = 999;
    $('elder-talk').classList.remove('hidden');
    showElderLine();
}
function elderSpeaker(line) {
    if (line.who === 'elder') return { name: 'Pak Tua' + (line.tag ? ' (' + line.tag + ')' : ''), face: 'images/ui/face-paktua.webp' };
    const key = settings.character, ch = CHARACTERS[key] || CHARACTERS.rakyat;
    return { name: ch.name + (line.tag ? ' (' + line.tag + ')' : ''), face: 'images/ui/face-' + key + '.webp' };
}
function showElderLine() {
    const line = elder.queue[elder.idx], sp = elderSpeaker(line);
    $('et-face').src = sp.face; $('et-name').textContent = sp.name;
    $('et-choices').classList.add('hidden'); $('et-next').classList.add('hidden');
    const box = $('elder-box'); box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
    $('et-text').textContent = '';
    let i = 0; elder.typing = true; clearInterval(elder.timer);
    elder.timer = setInterval(() => {
        i += 1; $('et-text').textContent = line.text.slice(0, i);
        if (i >= line.text.length) elderLineDone();
    }, 26);
}
function elderLineDone() {
    clearInterval(elder.timer); elder.typing = false;
    const last = elder.idx >= elder.queue.length - 1;
    if (last && elder.phase === 'main') showElderChoices();
    else $('et-next').classList.remove('hidden');
}
function showElderChoices() {
    elder.phase = 'choice'; elder.choice = 0;
    const box = $('et-choices'); box.innerHTML = '';
    elder.script.choices.forEach((c, k) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn dlg-choice'; b.dataset.k = k;
        b.innerHTML = '<b>' + c.label + '</b><small>(' + c.hint + ')</small>';
        b.addEventListener('pointerenter', () => { elder.choice = k; markElderChoice(); });
        b.addEventListener('click', (e) => { e.stopPropagation(); elder.choice = k; pickElderChoice(); });
        box.appendChild(b);
    });
    box.classList.remove('hidden'); markElderChoice();
}
function markElderChoice() { document.querySelectorAll('#et-choices .dlg-choice').forEach((b, k) => b.classList.toggle('sel', k === elder.choice)); }
function pickElderChoice() {
    if (elder.phase !== 'choice') return;
    const c = elder.script.choices[elder.choice];
    elder.picked = c.id; elder.phase = 'branch';
    elder.queue = elder.script.branch[c.id]; elder.idx = 0;
    if (c.id === 'back') player.face = -1;                                   // berbalik
    sfx('coin', 1.2);
    showElderLine();
}
function elderAdvance() {
    if (elder.mode !== 'talk') return;
    if (elder.typing) { const line = elder.queue[elder.idx]; $('et-text').textContent = line.text; elderLineDone(); return; }
    if (elder.phase === 'choice') return;                                    // menunggu pilihan
    if (elder.idx < elder.queue.length - 1) { elder.idx += 1; showElderLine(); return; }
    if (elder.phase === 'branch') finishElder();
}
function elderKey(e) {                                                       // true = tombol sudah ditangani
    if (elder.mode !== 'talk') return false;
    if (elder.phase === 'choice') {
        if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowDown' || e.code === 'KeyS') { elder.choice = 1 - elder.choice; markElderChoice(); }
        else if (e.code === 'Digit1' || e.code === 'Numpad1') { elder.choice = 0; pickElderChoice(); }
        else if (e.code === 'Digit2' || e.code === 'Numpad2') { elder.choice = 1; pickElderChoice(); }
        else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) pickElderChoice();
    } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) elderAdvance();
    e.preventDefault();
    return true;
}
function finishElder() {
    $('elder-talk').classList.add('hidden');
    clearInterval(elder.timer); elder.typing = false;
    if (elder.vic) {                                                          // percakapan setelah boss pertama
        elder.vic = false; elder.noSpawn = false; player.face = 1;
        if (elder.picked === 'back') { elder.mode = 'off'; retreatToMenu(); return; }
        elder.mode = 'off'; player.invuln = 0.8; distSinceSpawn = 0; nextGap = 700; lastGroupWidth = 0;
        addPopup(player.x + 30, groundY() - player.y - 190, 'LANJUT!', '#ffd23a');
        toast('Mode Tak Terbatas: gelombang musuh tanpa henti!', 3200);
        return;
    }
    if (elder.picked === 'go') unlockAch('pantang'); else if (elder.picked === 'back') unlockAch('penakut');
    if (elder.picked === 'back') {
        // Tidak: kembali ke menu awal (uang perjalanan tetap disimpan ke dompet)
        elder.mode = 'off'; elder.done = true; elder.noSpawn = false; player.face = 1;
        retreatToMenu();
        return;
    }
    elder.mode = 'leaving';
    player.invuln = 0.8; player.face = 1;
    addPopup(player.x + 30, groundY() - player.y - 190, 'MAJU!', '#ffd23a');
    toast('Menuju area Boss…', 3000);
}
// Simpan hasil perjalanan lalu kembali ke menu awal (tanpa layar game over)
function retreatToMenu() {
    const score = Math.floor(distance) + 1;
    if (score > stats.bestDist) stats.bestDist = score;
    if (money > stats.bestMoney) stats.bestMoney = money;
    stats.wallet += money; stats.runs += 1;
    saveJSON(STATS_KEY, stats);
    goMenu();
    toast('Kamu kembali ke menu. Uang perjalanan Rp ' + fmtNum(money) + ' disimpan.', 3800);
}

// ---------- Gambar ----------
function drawElder(g) {
    if (elder.vic || elder.mode === 'off' || elder.mode === 'pending' || !ready(elder.img)) return;
    const gy = groundY(), S = ELDER_CFG.scale, F = ELDER_FRAME;
    const fr = Math.floor(time * 4) % F.n, dw = F.cw * S, dh = F.ch * S;
    g.fillStyle = 'rgba(20,15,30,0.3)';
    g.beginPath(); g.ellipse(elder.x, gy + 3, 40, 7, 0, 0, Math.PI * 2); g.fill();
    g.drawImage(elder.img, fr * F.cw, 0, F.cw, F.ch, elder.x - dw / 2, gy + 3 - dh, dw, dh);
    if (elder.mode === 'talk' && elder.phase !== 'branch' && elder.queue[elder.idx] && elder.queue[elder.idx].who === 'elder') {
        // tanda bicara
        g.save(); g.fillStyle = INK; g.font = "14px 'Press Start 2P', monospace"; g.textAlign = 'center';
        g.fillText('!', elder.x, gy - dh - 8 + Math.sin(time * 8) * 2); g.restore();
    }
}

///////////////////////////////////////////////
/////////////////// BOSS //////////////////////
///////////////////////////////////////////////
// Raja Tikus Garuda. Muncul saat latar = Istana Merdeka setelah ±3 menit bermain.
// Alur: [off] -> brake (dunia berhenti di depan Istana) -> enter (boss terbang masuk) -> fight -> dying -> outro -> [off]
// Saat bertemu boss dunia berhenti: karakter berjalan manual (← → / A D), lompat & menunduk tetap bisa,
// serangan jarak dekat = SHIFT (atau tombol ⚔ di layar sentuh). Boss punya 5 serangan.
const BOSS_CFG = {
    firstAt: 1,        // detik waktu bermain sebelum boss boleh muncul (menunggu latar Istana)
    interval: 60,       // jeda (detik bermain) sampai boss berikutnya
    hp: 24,              // HP boss pertama; +25% setiap boss berikutnya
    scale: 0.95,         // ukuran gambar boss
    walkSpeed: 250,      // kecepatan jalan karakter (unit/detik)
    attackTime: 0.3,     // lama animasi melempar
    attackCd: 0.3,       // jeda antar lemparan
    goldCost: 10000,     // biaya Rupiah per emas batangan yang dilempar
    goldDmg: 2,          // damage emas batangan ke boss
    goldAirDmg: 3,       // damage jika dilempar sambil melompat
    goldSpeed: 570,      // kecepatan mendatar emas
    goldUp: 400,         // kecepatan awal ke atas
    gravity: 1500,       // gravitasi emas (lengkung parabola; terlalu jauh = jatuh sebelum mengenai boss)
    guardSlow: 0.35,     // kecepatan jalan saat berlindung
    reward: 100000       // hadiah Rupiah (x level boss)
};
// Sprite boss (garuda_tikus_spritesheet_hd_transparan): images/boss/boss.webp. Semua frame dibaca urut dari kiri ke kanan.
// Tiap frame = [x, y, lebar, tinggi, jangkar-x, jangkar-y] (jangkar = tengah cakar & alas kaki).
const BOSS_FRAMES = {
    idle: [[0, 0, 185, 246, 89, 246], [186, 0, 177, 250, 87, 250], [364, 0, 177, 250, 87, 250], [542, 0, 175, 251, 87, 251], [718, 0, 172, 253, 85, 253], [891, 0, 177, 252, 86, 252], [1069, 0, 173, 255, 87, 255], [1243, 0, 173, 254, 88, 254]],   // IDLE (8 frame)
    coin: [[0, 0, 229, 251, 120, 251, 1, 1.08],  [231, 0, 231, 252, 122, 252, 1, 1.08],  [464, 0, 231, 262, 122, 262, 1, 1.08],  [697, 0, 230, 268, 122, 268, 1, 1.08],  [929, 0, 229, 285, 124, 285, 1, 1.08],  [1160, 0, 227, 302, 126, 302, 1, 1.08],  [1389, 0, 225, 316, 128, 316, 1, 1.08],  [1616, 0, 229, 340, 130, 338, 1, 1.08],  [1847, 0, 232, 360, 132, 357, 1, 1.08],  [2081, 0, 237, 364, 136, 366, 1, 1.08],  [2320, 0, 240, 364, 133, 366, 1, 1.08],  [2562, 0, 240, 358, 131, 361, 1, 1.08],  [2804, 0, 241, 356, 130, 359, 1, 1.08],  [3047, 0, 245, 383, 127, 380, 1, 1.08],  [3294, 0, 252, 399, 127, 392, 1, 1.08],  [3548, 0, 263, 412, 127, 401, 1, 1.08],  [3813, 0, 246, 395, 117, 387, 1, 1.08],  [4061, 0, 233, 376, 107, 371, 1, 1.08],  [4296, 0, 218, 350, 97, 350, 1, 1.08],  [4516, 0, 222, 350, 105, 345, 1, 1.08],  [4740, 0, 218, 344, 103, 340, 1, 1.08],  [4960, 0, 219, 333, 107, 333, 1, 1.08]],   // JURUS 1 'Uang Maha Esa' (Sprite_Griffon_Hujan_Koin_Emas, 8 frame, atlas images/boss/boss-coin.webp)
    suap: [[0, 0, 216, 223, 106, 223, 4, 1.15],  [218, 0, 222, 228, 106, 228, 4, 1.15],  [442, 0, 221, 237, 108, 237, 4, 1.15],  [665, 0, 219, 244, 109, 244, 4, 1.15],  [886, 0, 224, 248, 113, 248, 4, 1.15],  [1112, 0, 230, 254, 117, 254, 4, 1.15],  [1344, 0, 221, 260, 120, 260, 4, 1.15],  [1567, 0, 216, 265, 120, 264, 4, 1.15],  [1785, 0, 212, 266, 121, 266, 4, 1.15],  [1999, 0, 207, 268, 122, 268, 4, 1.15],  [2208, 0, 215, 278, 128, 276, 4, 1.15],  [2425, 0, 218, 289, 130, 286, 4, 1.15],  [2645, 0, 220, 294, 131, 294, 4, 1.15],  [2867, 0, 222, 299, 131, 297, 4, 1.15],  [3091, 0, 221, 299, 130, 298, 4, 1.15],  [3314, 0, 224, 296, 132, 296, 4, 1.15],  [3540, 0, 225, 296, 133, 296, 4, 1.15],  [3767, 0, 225, 294, 133, 293, 4, 1.15],  [3994, 0, 223, 284, 132, 284, 4, 1.15],  [4219, 0, 229, 276, 138, 277, 4, 1.15],  [4450, 0, 220, 268, 129, 268, 4, 1.15],  [4672, 0, 212, 258, 121, 258, 4, 1.15]],   // JURUS 4 'Dipimpin oleh Suap' (garuda mengepak sayap, 8 frame, atlas images/boss/boss-suap.webp)
    pesta: [[0, 0, 216, 246, 109, 246, 3, 1.08],  [218, 0, 212, 254, 106, 254, 3, 1.08],  [432, 0, 211, 272, 106, 272, 3, 1.08],  [645, 0, 210, 286, 107, 286, 3, 1.08],  [857, 0, 210, 300, 107, 300, 3, 1.08],  [1069, 0, 213, 306, 110, 306, 3, 1.08],  [1284, 0, 214, 312, 112, 312, 3, 1.08],  [1500, 0, 214, 331, 114, 329, 3, 1.08],  [1716, 0, 215, 344, 116, 340, 3, 1.08],  [1933, 0, 214, 346, 118, 346, 3, 1.08],  [2149, 0, 220, 365, 124, 365, 3, 1.08],  [2371, 0, 224, 377, 129, 377, 3, 1.08],  [2597, 0, 228, 370, 135, 370, 3, 1.08],  [2827, 0, 232, 417, 136, 415, 3, 1.08],  [3061, 0, 236, 418, 137, 417, 3, 1.08],  [3299, 0, 227, 418, 138, 418, 3, 1.08],  [3528, 0, 222, 403, 133, 397, 3, 1.08],  [3752, 0, 216, 379, 128, 376, 3, 1.08],  [3970, 0, 203, 332, 116, 333, 3, 1.08],  [4175, 0, 197, 326, 111, 326, 3, 1.08],  [4374, 0, 189, 314, 104, 314, 3, 1.08],  [4565, 0, 180, 300, 99, 300, 3, 1.08]],   // JURUS 3 'Pesta Dosa' (garuda angkat gelas + aura api, 8 frame, atlas images/boss/boss-pesta.webp)
    adil: [[0, 0, 206, 327, 116, 326, 2, 1.1],  [208, 0, 202, 330, 113, 329, 2, 1.1],  [412, 0, 197, 333, 110, 332, 2, 1.1],  [611, 0, 190, 335, 106, 334, 2, 1.1],  [803, 0, 193, 346, 108, 345, 2, 1.1],  [998, 0, 194, 357, 109, 356, 2, 1.1],  [1194, 0, 194, 367, 109, 366, 2, 1.1],  [1390, 0, 197, 375, 111, 374, 2, 1.1],  [1589, 0, 199, 382, 112, 381, 2, 1.1],  [1790, 0, 199, 386, 112, 386, 2, 1.1],  [1991, 0, 200, 387, 113, 386, 2, 1.1],  [2193, 0, 199, 388, 113, 386, 2, 1.1],  [2394, 0, 197, 385, 112, 384, 2, 1.1],  [2593, 0, 199, 423, 113, 421, 2, 1.1],  [2794, 0, 200, 444, 114, 442, 2, 1.1],  [2996, 0, 202, 459, 115, 458, 2, 1.1],  [3200, 0, 200, 447, 113, 446, 2, 1.1],  [3402, 0, 197, 435, 111, 434, 2, 1.1],  [3601, 0, 193, 419, 108, 418, 2, 1.1],  [3796, 0, 191, 407, 110, 406, 2, 1.1],  [3989, 0, 179, 393, 104, 392, 2, 1.1],  [4170, 0, 169, 376, 99, 376, 2, 1.1]],   // JURUS 2 'Kesiaan yang Adil' (garuda angkat tangan + aura timbangan, 8 frame, atlas images/boss/boss-adil.webp)
    stomp: [[0, 0, 224, 247, 94, 246, 5, 1.03],  [226, 0, 225, 277, 95, 277, 5, 1.03],  [453, 0, 226, 285, 96, 285, 5, 1.03],  [681, 0, 226, 291, 97, 292, 5, 1.03],  [909, 0, 229, 307, 100, 300, 5, 1.03],  [1140, 0, 232, 324, 103, 308, 5, 1.03],  [1374, 0, 235, 336, 106, 313, 5, 1.03],  [1611, 0, 248, 394, 111, 373, 5, 1.03],  [1861, 0, 258, 408, 116, 389, 5, 1.03],  [2121, 0, 268, 423, 121, 403, 5, 1.03],  [2391, 0, 266, 450, 122, 433, 5, 1.03],  [2659, 0, 262, 468, 123, 455, 5, 1.03],  [2923, 0, 258, 479, 124, 474, 5, 1.03],  [3183, 0, 258, 473, 122, 470, 5, 1.03],  [3443, 0, 257, 464, 119, 462, 5, 1.03],  [3702, 0, 254, 448, 115, 448, 5, 1.03],  [3958, 0, 250, 429, 112, 433, 5, 1.03],  [4210, 0, 245, 404, 108, 412, 5, 1.03],  [4457, 0, 241, 373, 105, 384, 5, 1.03],  [4700, 0, 231, 364, 100, 377, 5, 1.03],  [4933, 0, 220, 354, 94, 368, 5, 1.03],  [5155, 0, 209, 310, 89, 324, 5, 1.03]],   // jurus 5: hentakan kaki (15 frame = 8 gambar asli + 7 frame antara hasil interpolasi gerak; genap = asli, ganjil = antara)
    seq:  [[0, 256, 197, 244, 106, 244], [198, 256, 193, 243, 101, 243], [392, 256, 189, 250, 98, 250], [582, 256, 184, 246, 96, 246], [766, 256, 194, 250, 96, 250], [961, 256, 190, 253, 102, 253], [1152, 256, 187, 250, 102, 250], [1340, 256, 180, 255, 97, 255], [0, 512, 196, 250, 103, 250], [197, 512, 200, 250, 104, 250], [398, 512, 194, 251, 100, 251], [592, 512, 189, 254, 92, 254], [782, 512, 188, 255, 95, 255], [972, 512, 186, 257, 98, 257], [1159, 512, 188, 260, 92, 260], [1348, 512, 174, 259, 88, 259]]    // ALERT / WARNING (16 frame): 0-7 aba-aba, 8-15 mengaum. Dipakai sebagai animasi semua jurus
};
const BOSS_FX = [[[0, 174, 171, 298], [173, 113, 191, 359], [366, 82, 180, 390], [548, 39, 198, 433], [748, 0, 198, 472], [948, 1, 198, 471], [1148, 10, 186, 462], [1336, 18, 175, 454]], [[0, 271, 223, 115], [223, 214, 201, 176], [424, 206, 183, 181], [607, 197, 184, 193], [791, 196, 233, 194], [1024, 196, 198, 195], [1222, 196, 219, 195], [1441, 196, 231, 195]], [[0, 396, 224, 155], [224, 396, 205, 153], [429, 420, 213, 135], [642, 425, 225, 125], [867, 430, 169, 120], [1036, 430, 239, 121], [1275, 429, 217, 122], [1492, 424, 180, 126]], [[0, 641, 200, 68], [200, 596, 262, 114], [462, 611, 148, 100], [610, 593, 183, 116], [793, 588, 243, 123], [1036, 604, 219, 106], [1255, 616, 212, 95], [1467, 597, 205, 114]], [[0, 725, 203, 182], [203, 725, 219, 183], [422, 770, 195, 137], [617, 783, 181, 124], [798, 731, 210, 177], [1008, 742, 215, 165], [1223, 730, 226, 178], [1449, 750, 223, 157]],
    [[38, 305, 134, 124], [275, 244, 180, 201], [532, 208, 207, 241], [808, 0, 219, 458], [1069, 127, 258, 336], [1346, 81, 269, 391], [1645, 121, 244, 347], [1935, 180, 213, 292]],
    [[9, 353, 245, 97],  [273, 338, 244, 116],  [538, 297, 251, 161],  [807, 272, 263, 186],  [1092, 220, 266, 246],  [1377, 270, 257, 189],  [1655, 273, 247, 187],  [1924, 299, 238, 158]]];   // baris 6 = images/boss/fx-pesta.webp (api menyembur dari tanah, 8 frame)
// baris 7 = images/boss/fx-suap.webp (gelombang api+uang kepakan sayap, 8 frame; gambar menghadap KANAN -> dibalik saat dipakai)
BOSS_FX.push([[10, 437, 196, 114],  [212, 415, 219, 136],  [440, 379, 218, 173],  [658, 363, 235, 193],  [893, 344, 240, 216],  [1133, 343, 229, 217],  [1362, 363, 208, 196],  [1571, 389, 196, 167]]);
BOSS_FX.push([[0, 0, 243, 155],  [245, 0, 251, 235],  [498, 0, 248, 276],  [748, 0, 255, 372],  [1005, 0, 284, 397],  [1291, 0, 252, 347],  [1545, 0, 225, 288],  [1772, 0, 215, 242]]);   // baris 8 = images/boss/fx-stomp.webp (api merah + siluet rakyat + lingkaran sihir; dasar lingkaran = alas gambar)
// baris 5 = images/boss/fx-adil.webp (tiang cahaya timbangan keadilan, 8 frame)

// 5 serangan. Animasi semua jurus memakai 16 frame ALERT / WARNING (dari kiri ke kanan).
// n = jumlah frame, step = detik per frame, fireAt = frame ke berapa serangan keluar, hold = lama frame terakhir ditahan.
const BOSS_LEAD_T = 0;
// JURUS 2 - Kesiaan yang Adil: laser cahaya dari atas yang mengincar pemain tepat 3 kali berturut-turut.
// Tiap laser: membuntuti posisi pemain (track) -> mengunci (lock, garis merah berkedip: saatnya menghindar!) -> menyambar (strike) -> memudar (fade).
const LASER = { count: 3, gap: 1.5, track: 0.8, lock: 0.65, strike: 0.45, fade: 0.3, follow: 210, halfW: 46,
                track2: 0.7, follow2: 235 };              // track2/follow2 = nilai saat boss di fase 2 (HP < 50%)
const LASER_TOTAL = (LASER.count - 1) * LASER.gap + LASER.track + LASER.lock + LASER.strike + LASER.fade;
// JURUS 1 - Uang yang Maha Esa: hujan emas, tepat 3 tiang muncul BERSAMAAN dan berjarak (RAIN.spacing = jarak antar tiang)
const RAIN = { count: 3, spacing: 300, halfW: 70 };
// JURUS 3 - Pesta Dosa: Raja Tikus memanggil semburan api tepat di bawah pemain (posisi dikunci saat api muncul) -> pemain harus bergerak menghindar.
// Tiap api: bidikan merah di tanah (warn) -> menyembur (burst, frame 2-5 berbahaya) -> padam (fade).
const FIRE = { count: 3, count2: 3, gap: 0.85, gap2: 0.7, warn: 0.9, warn2: 0.75, burst: 0.5, fade: 0.35, halfW: 74, scale: 0.9 };
const FIRE_TOTAL = (FIRE.count2 - 1) * FIRE.gap2 + FIRE.warn + FIRE.burst + FIRE.fade;      // batas atas (fase 2) agar boss tidak selesai sebelum api padam
// JURUS 5 - Sial bagi Seluruh Rakyat Indonesia: Raja Tikus menghentakkan kaki ke tanah -> layar bergetar -> api merah + siluet rakyat menyembur di SELURUH area sekitar boss
// (zona lebar tanpa celah; pemain harus MENJAUH). Lingkaran sihir merah muncul lebih dulu sebagai peringatan.
const STOMP = { warn: 1.1, burst: 0.7, fade: 0.5, spread: 0.1, fireT: 0.28, step: 0.14 };
const STOMP_TOTAL = STOMP.fireT + STOMP.warn + 0.3 + STOMP.burst + STOMP.fade;
const BOSS_SKILLS = [
    { name: 'Uang yang Maha Esa',                 n: 8,  fireAt: 2,  step: 0.17,  hold: 0.5  },   // hujan emas: 3 tiang koin jatuh bersamaan di 3 titik berjarak
    { name: 'Kesiaan yang Adil',                  n: 8,  fireAt: 2,  step: 0.2,   hold: 0.4 + LASER_TOTAL - 1.2 },   // laser dari atas mengincar pemain 3x
    { name: 'Pesta Dosa',                         n: 8,  fireAt: 3,  step: 0.15,  hold: 0.45 + FIRE_TOTAL - 1.2 },   // api menyembur di bawah pemain (menghindar!)
    { name: 'Dipimpin oleh Suap',                 n: 8,  fireAt: 4,  step: 0.16,  hold: 0.55 },   // gelombang api menyapu tanah (lompati)
    { name: 'Sial bagi Seluruh Rakyat Indonesia', n: 15, fireAt: 2,  step: STOMP.step, hold: STOMP_TOTAL - 15 * STOMP.step }    // hentakan kaki: api merah beruntun (cari celah aman!)
];
// Percakapan sebelum pertarungan (wajah = ekspresi Raja Tikus 0-5 dari potret)
const BOSS_TALK = [
    { who: 'boss',   face: 2, text: 'Mengagumkan... Kau melewati para penjaga, monster bayangan, bahkan peringatan orang tua di gerbang bawah. Sayang sekali, perjalananmu berhenti di ruangan ini.' },
    { who: 'player', text: 'Kalau kau memang sekuat itu, kenapa harus bersembunyi di istana busukmu dan mengirim bawahanmu untuk menghentikanku?' },
    { who: 'boss',   face: 0, tag: 'terkekeh dingin', text: 'Bersembunyi? Aku sedang menyempurnakan kendaliku atas Inti Garuda. Sebentar lagi, seluruh energi negeri ini akan tunduk sepenuhnya padaku dan tak ada penyintas rendahan yang bisa mengubahnya.' },
    { who: 'player', text: 'Kau membuat rakyat hidup dalam ketakutan, merusak seluruh kota, dan menyebut itu kesempurnaan? Kau sudah kehilangan akal sehatmu.' },
    { who: 'boss',   face: 5, tag: 'aura ungu meledak di sekitarnya, mengguncang lantai batu', aura: true, text: 'Akulah satu-satunya masa depan Indonesia! Sekarang, lenyaplah bersama sisa-sisa dunia lamamu!' }
];
// Wajah di kartu jurus (ekspresi 0-5) untuk jurus 1-5
const BOSS_SKILL_FACE = [2, 3, 1, 0, 5];

const boss = {
    mode: 'off', at: BOSS_CFG.firstAt, level: 0, noSpawn: false,
    x: 0, hp: 1, maxHp: 1, state: 'idle', timer: 0, atk: -1, lastAtk: -1, sinceUlt: 0, atkT: 0, fired: false, defeated: 0,
    flash: 0, introT: 0, dieT: 0, outT: 0, banner: 0, hazards: [], img: null, imgCoin: null, imgAdil: null, fxAdil: null, imgPesta: null, fxPesta: null, imgSuap: null, fxSuap: null, imgStomp: null, fxStomp: null, atkDur: 0, xfade: 0.2, curF: null, prevF: null, frameT: 0, fxRain: null, fx: null, fxSolid: null, faces: [], aura: 0, talkIdx: 0, talkTyping: false, talkTimer: 0
};
let playTime = 0;                                   // detik bermain (tanpa jeda)
let burnFade = 1;                                   // 1 = latar kebakaran (sebelum boss pertama kalah), memudar ke 0 setelahnya
const keys = { left: false, right: false, guard: false };   // tombol jalan & berlindung (mode boss)
const attack = { t: 0, cd: 0, hit: false };         // animasi & jeda melempar emas
const golds = [];                                   // emas batangan yang sedang melayang

function bossHolds() { return boss.mode === 'brake' || boss.mode === 'enter' || boss.mode === 'talk' || boss.mode === 'fight' || boss.mode === 'dying' || boss.mode === 'outro'; }
function bossControls() { return state === 'playing' && (boss.mode === 'enter' || boss.mode === 'fight' || boss.mode === 'dying' || boss.mode === 'outro'); }
function bossFightX() { return Math.max(480, view.w - 190); }
function bossHurtbox() { const g = groundY(); return { l: boss.x - 62, r: boss.x + 62, t: g - 215, b: g }; }
function rectsOverlap(a, b) { return a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t; }

function setBossControls(on) { const el = $('boss-controls'); if (el) el.classList.toggle('hidden', !on); }
function updateBossBar() {
    const bar = $('boss-bar'), hp = $('boss-hp');
    if (!bar || !hp) return;
    const keys = $('boss-keys'); if (keys) keys.classList.toggle('hidden', !(boss.mode === 'enter' || boss.mode === 'fight'));      // petunjuk tombol tetap tampil sampai boss kalah
    bar.classList.toggle('hidden', !(boss.mode === 'enter' || boss.mode === 'talk' || boss.mode === 'fight' || boss.mode === 'dying'));
    hp.style.width = Math.max(0, boss.hp / boss.maxHp * 100).toFixed(1) + '%';
    $('boss-name').textContent = 'RAJA TIKUS GARUDA' + (boss.level > 1 ? '  Lv.' + boss.level : '');
}

function resetBoss() {
    music.idx = 0; music.wasBoss = false;                       // permainan baru: mulai lagi dari Himawari
    boss.mode = 'off'; boss.at = BOSS_CFG.firstAt; boss.level = 0; boss.noSpawn = false;
    boss.hazards.length = 0; boss.flash = 0; boss.banner = 0; boss.state = 'idle'; boss.lastAtk = -1; boss.sinceUlt = 0;
    playTime = 0; attack.t = 0; attack.cd = 0; attack.hit = false; boss.defeated = 0; burnFade = modeBurn(); player.face = 1;
    golds.length = 0; keys.guard = false; player.guard = false; boss.aura = 0; clearInterval(boss.talkTimer); boss.talkTyping = false;
    keys.left = keys.right = false;
    setBossControls(false); updateBossBar();
    resetElder();
}

// posisi layar (x) tengah gedung Istana pada jalur latar berikutnya, atau null
function istanaCenterScreenX() {
    const pos = bgPos();
    for (const p of bgPanels(pos - view.w * 0.5, pos + 9000)) {
        if (p.trans && p.bg.key === 'istana') {
            const cx = p.x + p.w * (p.bg.zone[0] + p.bg.zone[1]) / 2 - pos;
            if (cx > view.w * 0.12) return cx;
        }
    }
    return null;
}

// Menentukan kapan boss muncul & mengerem dunia di depan Istana
function syncBossKeys() {                                                  // petunjuk tombol: tampil selama boss ada (masuk & bertarung), hilang saat boss kalah / permainan berakhir
    const k = $('boss-keys'); if (k) k.classList.toggle('hidden', !(state === 'playing' && (boss.mode === 'enter' || boss.mode === 'fight')));
}
function updateBossDirector(dt) {
    if (boss.mode === 'off') {
        if (playTime < boss.at || elder.mode !== 'off' || (!elder.done && boss.defeated === 0)) return;     // boss baru boleh muncul setelah bertemu Pak Tua
        if (settings.bg !== 'auto' && settings.bg !== 'istana') return;       // hanya di latar Istana
        const clear = !obstacles.some(o => o.x + o.w > player.x - 40);
        if (settings.bg === 'istana' || bgCur.key === 'istana') {
            boss.noSpawn = true;
            if (clear) boss.mode = 'brake';
            return;
        }
        const cx = istanaCenterScreenX();
        if (cx == null) return;
        if (cx < 2800) boss.noSpawn = true;                                   // berhenti memunculkan rintangan baru
        if (cx <= view.w * 0.5 + speed * speed / 2400 + 8 && (clear || cx < view.w * 0.3)) boss.mode = 'brake';
        return;
    }
    if (boss.mode === 'brake') {
        if (speed < 6) startBossEnter();
        return;
    }
}

function startBossEnter() {
    boss.mode = 'enter'; boss.level++;
    boss.maxHp = Math.round(BOSS_CFG.hp * (1 + 0.25 * (boss.level - 1))); boss.hp = boss.maxHp;
    boss.x = view.w + 280; boss.introT = 0; boss.state = 'idle'; boss.timer = 1.6; boss.atkT = 0; boss.fired = false; boss.lastAtk = -1; boss.sinceUlt = 0;
    boss.hazards.length = 0;
    obstacles.length = 0; items.length = 0;
    player.hp = player.maxHp; hpShown = -1; updateHpHud();
    player.flyT = 0; player.magnetT = 0; player.coffeeT = 0; player.invuln = Math.max(player.invuln, 1.2);
    updatePowerHud(); updateBossBar(); setBossControls(true);
    wantDuck = false; releaseJump();
    shake = 0.5; sfx('explosion', 0.6);
    toast('Raja Tikus Garuda muncul!', 2400);
}

function bossPickAttack() {
    if (boss.sinceUlt >= 4) return 4;
    const pool = [0, 1, 2, 3].filter(i => i !== boss.lastAtk);
    return pool[Math.floor(Math.random() * pool.length)];
}

function updateBossAI(dt) {
    const phase2 = boss.hp < boss.maxHp * 0.5;
    if (boss.state === 'idle') {
        boss.timer -= dt;
        if (boss.timer <= 0) {
            boss.atk = bossPickAttack(); boss.lastAtk = boss.atk;
            boss.sinceUlt = boss.atk === 4 ? 0 : boss.sinceUlt + 1;
            boss.state = 'atk'; boss.atkT = 0; boss.fired = false; boss.banner = 0; boss.atkDur = 0;
            sfx('coin', 0.5);
        }
        return;
    }
    const S = BOSS_SKILLS[boss.atk];
    boss.atkT += dt; boss.banner += dt;
    if (!boss.fired && boss.atkT >= BOSS_LEAD_T + S.fireAt * S.step) { fireBossAttack(boss.atk); boss.fired = true; }
    if (boss.atkT >= (boss.atkDur || BOSS_LEAD_T + S.n * S.step + S.hold)) { boss.state = 'idle'; boss.timer = phase2 ? rand(0.7, 1.2) : rand(1.2, 1.9); }
}

function fireBossAttack(i) {
    const g = groundY(), H = boss.hazards, phase2 = boss.hp < boss.maxHp * 0.5;
    const minX = 80, maxX = Math.max(minX + 100, boss.x - 140);
    if (i === 0) {                                  // Uang yang Maha Esa: hujan emas, 3 tiang BERSAMAAN & berjarak (efek 8 frame: 0-3 jatuh, 4-7 menghantam)
        const range = maxX - minX, sp = Math.min(RAIN.spacing, range / (RAIN.count - 1));       // jarak antar tiang (menyesuaikan lebar layar)
        const hw = clamp(sp / 2 - 40, 40, RAIN.halfW);                                           // layar sempit: tiang lebih ramping agar tetap ada celah
        const slack = Math.max(0, range - sp * (RAIN.count - 1));
        const j = Math.floor(Math.random() * RAIN.count);                                       // tiang ke-j diarahkan dekat posisi pemain
        const off = clamp(player.x + rand(-40, 40) - minX - j * sp, 0, slack);
        for (let k = 0; k < RAIN.count; k++) H.push({ type: 'rain', x: minX + off + k * sp, t: 0, warn: 0.8, dur: 1.45, hw });
        sfx('coin', 0.7);
    } else if (i === 1) {                           // Kesiaan yang Adil: laser dari atas mengincar pemain 3 kali
        const tr = phase2 ? LASER.track2 : LASER.track, fl = phase2 ? LASER.follow2 : LASER.follow;
        for (let k = 0; k < LASER.count; k++)
            H.push({ type: 'laser', x: clamp(player.x, minX, maxX), t: -k * LASER.gap, track: tr, lock: LASER.lock, strike: LASER.strike, fade: LASER.fade,
                     follow: fl, dur: tr + LASER.lock + LASER.strike + LASER.fade, init: false, locked: false, struck: false });
        sfx('coin', 0.5);
    } else if (i === 2) {                           // Pesta Dosa: api menyembur di bawah pemain, berturut-turut
        const n = phase2 ? FIRE.count2 : FIRE.count, gp = phase2 ? FIRE.gap2 : FIRE.gap, wn = phase2 ? FIRE.warn2 : FIRE.warn;
        for (let k = 0; k < n; k++)
            H.push({ type: 'fire', x: player.x, t: -k * gp, warn: wn, burst: FIRE.burst, fade: FIRE.fade, dur: wn + FIRE.burst + FIRE.fade, init: false, erupted: false });
        addPopup(clamp(player.x, 90, view.w - 90), g - player.y - 170, 'MENJAUH DARI API!', '#ff7a3a');
        sfx('explosion', 1.0);
    } else if (i === 3) {                           // Dipimpin oleh Suap: gelombang api di tanah
        H.push({ type: 'wave', x: boss.x - 90, vx: -340, t: 0, spawn: 0.15, end: -1 });                    // kepakan sayap -> gelombang api & uang melaju ke kiri (lompati)
        if (phase2) H.push({ type: 'wave', x: boss.x - 90, vx: -340, t: -0.9, spawn: 0.15, end: -1 });
        addPopup(clamp(player.x, 90, view.w - 90), g - player.y - 170, 'LOMPAT!', '#ff9a4a');
        sfx('explosion', 1.2);
    } else {                                        // Sial bagi Seluruh Rakyat Indonesia: hentakan kaki -> zona api di sekitar boss
        const R = clamp(view.w * 0.22, 190, 300) * (phase2 ? 1.12 : 1), n = Math.max(2, Math.round(2 * R / 270));
        H.push({ type: 'stomp', x: boss.x - 100, R, n, t: 0, E: STOMP.warn, burst: STOMP.burst, fade: STOMP.fade, dur: STOMP.warn + 0.3 + STOMP.burst + STOMP.fade, erupted: false });
        boss.atkDur = STOMP_TOTAL + 0.15;
        addPopup(clamp(player.x, 90, view.w - 90), g - player.y - 170, 'MENJAUH!', '#ff5a5a');
        sfx('explosion', 0.7);
    }
    shake = Math.max(shake, 0.2);
}

function hazardRects(h) {
    const g = groundY();
    if (h.t < 0) return [];
    if (h.type === 'rain')   { const w = h.hw || RAIN.halfW; return (h.t >= h.warn && h.t < h.warn + 0.5) ? [{ l: h.x - w, r: h.x + w, t: g - 280, b: g }] : []; }
    if (h.type === 'laser')  { const s0 = h.track + h.lock; return (h.t >= s0 && h.t < s0 + h.strike * 0.9) ? [{ l: h.x - LASER.halfW, r: h.x + LASER.halfW, t: g - 1400, b: g }] : []; }
    if (h.type === 'fire')   { const s0 = h.warn + 0.12; return (h.t >= s0 && h.t < h.warn + h.burst) ? [{ l: h.x - FIRE.halfW, r: h.x + FIRE.halfW, t: g - 170, b: g }] : []; }
    if (h.type === 'slash')  return (h.t < h.spawn || h.end >= 0) ? [] : [{ l: h.x - 58, r: h.x + 58, t: g - h.cy - 50, b: g - h.cy + 50 }];
    if (h.type === 'wave')   return (h.t < h.spawn || h.end >= 0) ? [] : [{ l: h.x - 80, r: h.x + 60, t: g - 105, b: g }];
    if (h.type === 'stomp')  { const u = h.t - h.E; return (u >= 0.12 && u < h.burst + 0.2) ? [{ l: h.x - h.R, r: h.x + h.R, t: g - 260, b: g }] : []; }
    return [];
}

// kotak serangan boss -> "rintangan" semu supaya memakai hurtPlayer() yang sama (HP, efek, kebal sebentar, game over)
function bossHitPlayer(r) {
    const w = r.r - r.l, h = r.b - r.t;
    return hurtPlayer({ kind: 'bossfx', x: r.l, w, h, extra: 0, flyBase: 0, t: 0, hit: [{ l: 0, w, h, lift: groundY() + 4 - r.b }] });
}

function updateBossHazards(dt) {
    const hb = playerHitbox();
    for (let i = boss.hazards.length - 1; i >= 0; i--) {
        const h = boss.hazards[i];
        h.t += dt;
        if (h.t < 0) continue;
        if (h.type === 'laser') {                                            // membuntuti pemain -> mengunci -> menyambar
            const lim = Math.min(view.w - 250, boss.x - 112);
            if (!h.init) { h.init = true; h.x = clamp(player.x, 70, lim); }
            if (h.t < h.track) h.x += clamp(clamp(player.x, 70, lim) - h.x, -h.follow * dt, h.follow * dt);
            else if (!h.locked) { h.locked = true; sfx('coin', 1.7); }
            if (!h.struck && h.t >= h.track + h.lock) {
                h.struck = true; sfx('explosion', 1.3); shake = Math.max(shake, 0.4);
                burstSpark(h.x, groundY() - 20, 14, '#ffd23a'); burstSpark(h.x, groundY() - 60, 6, '#ffffff');
            }
        }
        if (h.type === 'fire') {                                             // posisi api dikunci di bawah pemain saat api muncul
            if (!h.init) { h.init = true; h.x = clamp(player.x, 70, Math.min(view.w - 250, boss.x - 112)); sfx('coin', 0.9); }
            if (!h.erupted && h.t >= h.warn) {
                h.erupted = true; sfx('explosion', 1.1); shake = Math.max(shake, 0.25);
                burstSpark(h.x, groundY() - 30, 12, '#ff7a2a'); burstSpark(h.x, groundY() - 60, 6, '#ffe27a');
            }
        }
        if (h.type === 'stomp' && !h.erupted && h.t >= h.E) {               // hentakan: api menyembur ke seluruh area, layar bergetar
            h.erupted = true; sfx('explosion', 1.5); shake = Math.max(shake, 1.0);
            for (let k = 0; k < 4; k++) burstSpark(h.x + rand(-h.R, h.R), groundY() - rand(20, 90), 8, k % 2 ? '#ff2a3a' : '#ffb0a0');
        }
        if (h.type === 'stomp' && h.erupted && h.t < h.E + h.burst && Math.random() < dt * 6) shake = Math.max(shake, 0.4);       // getaran tanah selama api menyembur
        if (h.type === 'slash' || h.type === 'wave') {
            if (h.end >= 0) { if (h.t - h.end > 0.22) { boss.hazards.splice(i, 1); } continue; }      // frame terakhir (7): efek menghilang
            if (h.t >= h.spawn) {
                h.x += h.vx * dt;
                if (h.x < 60) { h.end = h.t; continue; }
                if (h.type === 'wave' && Math.random() < dt * 30) particles.push({ kind: 'ember', x: h.x + rand(-60, 60), y: groundY() - rand(5, 60), vx: rand(-30, 10), vy: -rand(60, 140), r: rand(2, 4.5), life: 0, max: rand(0.4, 0.8) });
            }
        } else if (h.t > h.dur) { boss.hazards.splice(i, 1); continue; }
        if (h.type === 'rain' && !h.dropped && h.t >= h.warn) {             // Uang yang Maha Esa menurunkan uang pecahan Rp 5.000 (modal untuk melempar emas)
            h.dropped = true;
            createItem('note', NOTES.find(n => n.id === 'n5k'), clamp(h.x + rand(-30, 30), 60, view.w - 60), rand(0, 20));
        }
        if (h.type === 'wave' && !h.dropped && h.t >= h.spawn) {              // Dipimpin oleh Suap: tiap gelombang menjatuhkan uang kertas Rp 50.000 (hadiah bagi yang berani mendekat)
            h.dropped = true;
            createItem('note', NOTES.find(n => n.id === 'n50k'), rand(180, Math.max(260, boss.x - 330)), rand(0, 50));
            addPopup(clamp(player.x + 120, 90, view.w - 90), groundY() - 200, 'UANG Rp 50.000!', '#ffd23a');
        }
        // berlindung (F/Shift) menahan PROYEKTIL boss (tebasan sayap & gelombang api) yang datang dari depan
        if ((h.type === 'slash' || h.type === 'wave') && player.guard && player.face > 0 && h.end < 0 && h.t >= h.spawn) {
            const fy = groundY() - player.y, sh = { l: player.x - 8, r: player.x + 72, t: fy - 150, b: fy };
            if (hazardRects(h).some(r => rectsOverlap(sh, r))) {
                h.end = h.t;
                burstSpark(player.x + 66, fy - 70, 10, '#8fe4ff'); burstSpark(player.x + 66, fy - 70, 5, '#ffffff');
                addPopup(player.x + 30, fy - 150, 'BLOK!', '#8fe4ff');
                sfx('coin', 2); shake = Math.max(shake, 0.15);
                continue;
            }
        }
        if (!player.dead && player.invuln <= 0 && player.flyT <= 0) {
            for (const r of hazardRects(h)) {
                if (rectsOverlap(hb, r)) { if (bossHitPlayer(r)) return; break; }
            }
        }
    }
}

// Lempar emas batangan (E): -Rp 10.000, damage 2 (3 jika dilempar sambil melompat). Lintasan parabola mengikuti gravitasi.
function throwGold() {
    if (!bossControls() || boss.mode !== 'fight' || player.dead || attack.t > 0 || attack.cd > 0 || player.guard) return;
    const fy = groundY() - player.y;
    if (money + stats.wallet < BOSS_CFG.goldCost) { meleeHit(); return; }   // uang perjalanan + dompet total habis -> pukul dari JARAK DEKAT
    // bayar emas: pakai uang perjalanan dulu, kekurangannya diambil dari DOMPET TOTAL
    const fromRun = Math.min(money, BOSS_CFG.goldCost), fromWallet = BOSS_CFG.goldCost - fromRun;
    money -= fromRun;
    if (fromWallet > 0) { stats.wallet -= fromWallet; saveJSON(STATS_KEY, stats); }
    const air = !player.onGround && player.y > 24, f = player.face;
    golds.push({ x: player.x + f * 34, y: fy - 108, vx: f * BOSS_CFG.goldSpeed, vy: -(BOSS_CFG.goldUp + Math.max(0, player.vy) * 0.25), rot: 0, dmg: air ? BOSS_CFG.goldAirDmg : BOSS_CFG.goldDmg, air, t: 0 });
    attack.t = BOSS_CFG.attackTime; attack.cd = BOSS_CFG.attackCd;
    addPopup(player.x, fy - 130, '-Rp ' + fmtNum(BOSS_CFG.goldCost) + (fromWallet > 0 ? ' (dompet)' : ''), fromWallet > 0 ? '#ffb347' : '#ffd23a');
    sfx('jump', 1.6);
}

// Pukulan jarak dekat (uang habis): damage 1 (x2 saat kopi), jangkauan pendek di depan pemain -> harus mendekati boss
const MELEE = { reach: 120, dmg: 1, cd: 0.45, show: 0.22 };
const meleeFx = { t: 0, x: 0, y: 0, f: 1 };
function meleeHit() {
    const fy = groundY() - player.y, f = player.face;
    attack.t = BOSS_CFG.attackTime; attack.cd = MELEE.cd;
    meleeFx.t = MELEE.show; meleeFx.x = player.x + f * 52; meleeFx.y = fy - 90; meleeFx.f = f;
    const sw = f > 0 ? { l: player.x, r: player.x + MELEE.reach, t: fy - 190, b: fy } : { l: player.x - MELEE.reach, r: player.x, t: fy - 190, b: fy };
    sfx('jump', 1.2);
    if (rectsOverlap(sw, bossHurtbox())) { damageBoss(MELEE.dmg * (player.coffeeT > 0 ? 2 : 1), meleeFx.x + f * 40, fy - 100); addPopup(player.x, fy - 150, 'PUKUL!', '#ffffff'); }
    else addPopup(clamp(player.x, 90, view.w - 90), fy - 150, 'UANG HABIS! Dekati boss', '#ff9a4a');
}
function damageBoss(n, x, y) {
    if (boss.mode !== 'fight') return;
    boss.hp = Math.max(0, boss.hp - n);
    boss.flash = 0.14;
    burstSpark(x, y, 8, '#ffd23a'); burstSpark(x, y, 4, '#ffffff');
    addPopup(x, y - 24, '-' + n, '#ffffff');
    sfx('coin', 1.5);
    shake = Math.max(shake, 0.12);
    if (boss.hp <= 0) startBossDying();
    updateBossBar();
}

function updateAttack(dt) {
    if (attack.cd > 0) attack.cd -= dt;
    if (attack.t > 0) attack.t = Math.max(0, attack.t - dt);
    if (meleeFx.t > 0) meleeFx.t -= dt;
    // emas batangan: gerak parabola (gravitasi) lalu cek tabrakan dengan badan boss
    const g0 = groundY(), hb = bossHurtbox();
    for (let i = golds.length - 1; i >= 0; i--) {
        const o = golds[i];
        o.t += dt; o.vy += BOSS_CFG.gravity * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += (o.vx >= 0 ? 1 : -1) * dt * 13;
        if (Math.random() < dt * 30) particles.push({ kind: 'ember', x: o.x, y: o.y, vx: rand(-20, 20), vy: rand(-20, 20), r: rand(1.5, 3), life: 0, max: 0.35 });
        const r = { l: o.x - 14, r: o.x + 14, t: o.y - 10, b: o.y + 10 };
        if (boss.mode === 'fight' && rectsOverlap(r, hb)) {
            damageBoss(o.dmg * (player.coffeeT > 0 ? 2 : 1), o.x, o.y);
            if (o.air) addPopup(o.x, o.y - 50, 'LONCATAN!', '#ffd23a');
            golds.splice(i, 1); continue;
        }
        if (o.y >= g0 - 8) {                                   // jatuh ke tanah: tidak sampai ke boss
            burstSpark(o.x, g0 - 6, 5, '#ffd23a');
            if (boss.mode === 'fight' && o.x < hb.l - 10 && o.vx > 0) addPopup(o.x, g0 - 70, 'TERLALU JAUH!', '#ff9a4a');
            golds.splice(i, 1); continue;
        }
        if (o.x < -60 || o.x > view.w + 80) golds.splice(i, 1);
    }
}

function startBossDying() {
    boss.mode = 'dying'; boss.dieT = 0; boss.hazards.length = 0; boss.state = 'idle'; boss.atkT = 0;
    shake = 0.7; sfx('explosion', 0.8);
    updateBossBar();
}

function updateBossFight(dt) {
    if (boss.mode === 'off' || boss.mode === 'brake') return;
    if (boss.flash > 0) boss.flash -= dt;
    updateAttack(dt);
    if (boss.mode === 'enter') {
        boss.introT += dt;
        const k = clamp(boss.introT / 1.8, 0, 1), e = 1 - Math.pow(1 - k, 3), tx = bossFightX();
        boss.x = lerp(view.w + 280, tx, e);
        if (k >= 1) startBossTalk();
        return;
    }
    if (boss.mode === 'talk') {                                              // percakapan dengan Raja Tikus; aura ungu pada baris terakhir
        if (boss.aura > 0 && boss.aura < 1 && boss.talkIdx < BOSS_TALK.length - 1) boss.aura = Math.max(0, boss.aura - dt);
        if (BOSS_TALK[boss.talkIdx] && BOSS_TALK[boss.talkIdx].aura && Math.random() < dt * 20) burstSpark(boss.x + rand(-90, 90), groundY() - rand(30, 230), 4, Math.random() < 0.6 ? '#b66bff' : '#e3c2ff');
        return;
    }
    if (boss.mode === 'fight') {
        updateBossAI(dt);
        updateBossHazards(dt);
        if (boss.mode === 'fight' && player.x > boss.x - 112) player.x = boss.x - 112;
        return;
    }
    if (boss.mode === 'dying') {
        boss.dieT += dt;
        if (Math.random() < dt * 14) {
            const bx = boss.x + rand(-80, 80), by = groundY() - rand(40, 220);
            burstSpark(bx, by, 5, Math.random() < 0.5 ? '#ffb02e' : '#ff5a2a');
            particles.push({ kind: 'ring', x: bx, y: by, vx: 0, vy: 0, r: 10, life: 0, max: 0.4 });
        }
        if (boss.dieT > 0.5 && Math.floor(boss.dieT * 8) !== Math.floor((boss.dieT - dt) * 8)) { shake = Math.max(shake, 0.3); sfx('explosion', rand(0.9, 1.5)); }
        if (boss.dieT >= 3.0) {
            boss.mode = 'outro'; boss.outT = 0; boss.defeated++;
            boss.newSkin = stats.bossWins < 1; stats.bossWins += 1; saveJSON(STATS_KEY, stats);          // boss kalah: Pejabat terbuka + pencapaian
            const reward = BOSS_CFG.reward * boss.level;
            for (let k = 0; k < 6; k++) burstSpark(boss.x + rand(-90, 90), groundY() - rand(60, 220), 6, '#ffd23a');
            addMoney(reward, clamp(player.x + 60, 100, view.w - 100), groundY() - 200, '#ffd23a');
            addPopup(view.w / 2, groundY() - 330, 'BOSS KALAH!', '#ffffff');
            toast('Raja Tikus Garuda dikalahkan!  Perjalanan dilanjutkan…', 3600);
            sfx('coin', 0.9);
            updateBossBar();
        }
        return;
    }
    if (boss.mode === 'outro') {
        boss.outT += dt;
        if (boss.outT >= 1.4) {
            boss.mode = 'off'; boss.noSpawn = false; boss.at = playTime + BOSS_CFG.interval;
            setBossControls(false); keys.left = keys.right = keys.guard = false; attack.t = 0; golds.length = 0;
            distSinceSpawn = 0; nextGap = 700; lastGroupWidth = 0;
            updateBossBar();
            if (boss.defeated === 1) startVictoryTalk();                          // boss pertama kalah: percakapan + pilihan
        }
    }
}


// ---------- Percakapan dengan Raja Tikus (sebelum pertarungan) ----------
function startBossTalk() {
    boss.mode = 'talk'; boss.talkIdx = 0; boss.aura = 0;
    wantDuck = false; releaseJump(); keys.left = keys.right = keys.guard = false;
    player.invuln = 999; player.face = 1;
    $('elder-talk').classList.remove('hidden');
    showBossTalkLine();
}
function bossTalkSpeaker(line) {
    if (line.who === 'boss') return { name: 'Raja Tikus' + (line.tag ? ' (' + line.tag + ')' : ''), face: 'images/ui/face-raja-' + (line.face || 0) + '.webp' };
    const key = settings.character, ch = CHARACTERS[key] || CHARACTERS.rakyat;
    return { name: ch.name, face: 'images/ui/face-' + key + '.webp' };
}
function showBossTalkLine() {
    const line = BOSS_TALK[boss.talkIdx], sp = bossTalkSpeaker(line);
    $('et-face').src = sp.face; $('et-name').textContent = sp.name;
    $('et-choices').classList.add('hidden'); $('et-next').classList.add('hidden');
    const box = $('elder-box'); box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
    if (line.aura) { boss.aura = 1; shake = 0.9; sfx('explosion', 0.6); burstSpark(boss.x, groundY() - 120, 24, '#b66bff'); }
    $('et-text').textContent = '';
    let i = 0; boss.talkTyping = true; clearInterval(boss.talkTimer);
    boss.talkTimer = setInterval(() => {
        i += 1; $('et-text').textContent = line.text.slice(0, i);
        if (i >= line.text.length) bossTalkLineDone();
    }, 24);
}
function bossTalkLineDone() { clearInterval(boss.talkTimer); boss.talkTyping = false; $('et-next').classList.remove('hidden'); }
function bossTalkAdvance() {
    if (boss.mode !== 'talk') return;
    if (boss.talkTyping) { $('et-text').textContent = BOSS_TALK[boss.talkIdx].text; bossTalkLineDone(); return; }
    if (boss.talkIdx < BOSS_TALK.length - 1) { boss.talkIdx += 1; showBossTalkLine(); return; }
    endBossTalk();
}
function endBossTalk() {
    clearInterval(boss.talkTimer); boss.talkTyping = false;
    $('elder-talk').classList.add('hidden');
    boss.mode = 'fight'; boss.timer = 1.4; boss.state = 'idle'; updateBossBar();
    player.invuln = 1.2;
    shake = Math.max(shake, 0.3);
}
function bossTalkKey(e) {
    if (boss.mode !== 'talk') return false;
    if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) bossTalkAdvance();
    e.preventDefault();
    return true;
}

// ---------- Gambar ----------
function drawBossFxFrame(g, row, fr, cx, bottom, scale, alpha, flip) {
    const r = BOSS_FX[row][fr];
    // baris 0-1 (emas, terang): blend 'screen' pada sheet latar hitam; baris 2-4 (api/merah, gelap): versi RGBA agar warna tidak pucat di latar terang
    const solid = row >= 2 && row <= 4, img = row === 8 ? boss.fxStomp : row === 7 ? boss.fxSuap : row === 6 ? boss.fxPesta : row === 5 ? boss.fxAdil : row === 0 ? boss.fxRain : solid ? boss.fxSolid : boss.fx;
    if (!r || !ready(img)) return;
    g.save();
    g.globalCompositeOperation = (solid || row === 0 || row >= 5) ? 'source-over' : 'screen';
    g.globalAlpha = alpha == null ? 1 : alpha;
    if (flip) { g.translate(cx, 0); g.scale(-1, 1); g.drawImage(img, r[0], r[1], r[2], r[3], -r[2] * scale / 2, bottom - r[3] * scale, r[2] * scale, r[3] * scale); }
    else g.drawImage(img, r[0], r[1], r[2], r[3], cx - r[2] * scale / 2, bottom - r[3] * scale, r[2] * scale, r[3] * scale);
    g.restore();
}

function drawZoneMarker(g, x, y, rx, color, a) {
    g.save();
    g.globalAlpha = a;
    const gr = g.createRadialGradient(x, y, 4, x, y, rx);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(x, y, rx, rx * 0.17, 0, 0, Math.PI * 2); g.fill();
    g.restore();
}

// badan boss + bayangan + nama jurus (digambar di belakang karakter)
function bossSheet(f) {                                                         // atlas gambar milik sebuah frame boss
    return (f[6] === 5 && ready(boss.imgStomp)) ? boss.imgStomp : (f[6] === 4 && ready(boss.imgSuap)) ? boss.imgSuap : (f[6] === 3 && ready(boss.imgPesta)) ? boss.imgPesta : (f[6] === 2 && ready(boss.imgAdil)) ? boss.imgAdil : (f[6] === 1 && ready(boss.imgCoin)) ? boss.imgCoin : boss.img;
}
function bossFrameNow() {
    const F = BOSS_FRAMES;
    if (boss.mode === 'dying' || boss.mode === 'outro') return F.seq[8 + Math.floor(boss.dieT * 10) % 8];
    if (boss.state === 'atk' && boss.mode === 'fight') {
        // jurus 1-5: tiap sheet berisi 22 frame = 8 gambar asli (indeks 0,3,6,...) + 2 frame antara di setiap pasangan (interpolasi gerak) -> animasi 3x lebih rapat & mulus
        const S = BOSS_SKILLS[boss.atk], j = Math.floor(boss.atkT / S.step * 3), rem = S.n * S.step + S.hold - boss.atkT;
        // jurus 2/3: bersiap, lalu TAHAN pose puncak (tanpa berdenyut agar tidak memusingkan) dan mereda perlahan di akhir
        if (boss.atk === 1 || boss.atk === 2) {
            const A = boss.atk === 1 ? F.adil : F.pesta;
            if (j <= 12) return A[j];
            return A[rem < 0.9 ? 13 + Math.min(8, Math.floor((0.9 - rem) / 0.1)) : 12];
        }
        if (boss.atk === 3) return F.suap[Math.min(21, j)];                       // jurus 4: mengepak sayap
        if (boss.atk === 0) return F.coin[Math.min(21, j)];                       // jurus 1
        if (boss.atk === 4) {                                                     // jurus 5: bersiap (kaki terangkat TAHAN) -> hentak tepat saat api menyembur -> tahan puncak -> mereda
            const t = boss.atkT, E0 = STOMP.fireT + STOMP.warn, tEnd = boss.atkDur || (S.n * S.step + S.hold), r = tEnd - t;
            if (t < E0 - 0.12) return F.stomp[Math.min(6, Math.floor(t / (STOMP.step * 2 / 3)))];
            const u = t - (E0 - 0.12);
            if (r < 0.9 && u > 0.34) return F.stomp[13 + Math.min(8, Math.floor((0.9 - r) / 0.1))];
            return F.stomp[u < 0.04 ? 7 : u < 0.08 ? 8 : u < 0.15 ? 9 : u < 0.2 ? 10 : u < 0.25 ? 11 : 12];
        }
    }
    return F.idle[0];                                                            // tidak mengeluarkan jurus / bertemu pemain: DIAM satu pose
}

// badan boss + bayangan + nama jurus (digambar di belakang karakter)
function drawBoss(g) {
    if (boss.mode === 'off' || boss.mode === 'brake' || !ready(boss.img)) return;
    const gy = groundY(), S = BOSS_CFG.scale;
    // penanda area bahaya
    for (const h of boss.hazards) {
        if (h.t < 0) continue;
        const pulse = 0.5 + 0.5 * Math.sin(time * 18);
        if (h.type === 'rain' && h.t < h.warn + 0.5) drawZoneMarker(g, h.x, gy + 4, (h.hw || RAIN.halfW) * 1.3, '#ffcf3a', 0.30 + 0.35 * pulse);
        else if (h.type === 'laser' && h.t < h.track + h.lock + h.strike) {        // lingkaran bidikan di tanah: emas saat membuntuti, merah saat terkunci
            const locked = h.t >= h.track, c = locked ? '#ff3a3a' : '#ffe27a';
            drawZoneMarker(g, h.x, gy + 4, 78, c, locked ? 0.35 + 0.4 * pulse : 0.25 + 0.2 * Math.min(1, h.t / h.track));
            g.save(); g.strokeStyle = locked ? 'rgba(255,70,70,0.95)' : 'rgba(255,226,122,0.85)'; g.lineWidth = 3; g.setLineDash(locked ? [] : [10, 8]);
            g.beginPath(); g.ellipse(h.x, gy + 4, LASER.halfW, LASER.halfW * 0.17, 0, 0, Math.PI * 2); g.stroke(); g.restore();
        }
        else if (h.type === 'fire' && h.t < h.warn + h.burst) {                    // lingkaran peringatan merah di tanah, makin pekat sebelum api menyembur
            const k = clamp(h.t / h.warn, 0, 1);
            drawZoneMarker(g, h.x, gy + 4, FIRE.halfW * 1.35, '#ff3a1a', h.t < h.warn ? 0.2 + 0.45 * k * (0.7 + 0.3 * pulse) : 0.55);
            if (h.t < h.warn) { g.save(); g.strokeStyle = 'rgba(255,90,40,' + (0.5 + 0.4 * k) + ')'; g.lineWidth = 3; g.setLineDash([12, 8]);
                g.beginPath(); g.ellipse(h.x, gy + 4, FIRE.halfW, FIRE.halfW * 0.17, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
        }
        else if (h.type === 'stomp' && h.t < h.E + h.burst) {                      // lingkaran sihir merah di tanah sekitar boss, makin pekat sebelum menyembur
            const k = clamp(h.t / h.E, 0, 1);
            drawZoneMarker(g, h.x, gy + 4, h.R * 1.05, '#ff1a3a', h.t < h.E ? 0.15 + 0.42 * k * (0.7 + 0.3 * pulse) : 0.5);
            if (h.t < h.E) {
                g.save(); g.strokeStyle = 'rgba(255,60,80,0.9)'; g.lineWidth = 4; g.setLineDash([14, 10]);
                g.beginPath(); g.ellipse(h.x, gy + 4, h.R, h.R * 0.17, 0, 0, Math.PI * 2); g.stroke(); g.restore();
                const tw = 2 * h.R / h.n;
                for (let i = 0; i < h.n; i++) drawBossFxFrame(g, 8, 0, h.x - h.R + tw * (i + 0.5), gy + 8, tw / 243, 0.2 + 0.6 * k);
            }
        }
    }
    // bayangan
    g.fillStyle = 'rgba(20,15,30,0.3)';
    g.beginPath(); g.ellipse(boss.x, gy + 3, 104, 12, 0, 0, Math.PI * 2); g.fill();
    // aura ungu (baris terakhir percakapan)
    if (boss.aura > 0) {
        const pul = 0.75 + 0.25 * Math.sin(time * 9), r = 190 + 30 * pul;
        const gr = g.createRadialGradient(boss.x, gy - 120, 20, boss.x, gy - 120, r);
        gr.addColorStop(0, 'rgba(190,110,255,' + (0.55 * boss.aura) + ')'); gr.addColorStop(0.55, 'rgba(120,50,200,' + (0.32 * boss.aura) + ')'); gr.addColorStop(1, 'rgba(60,10,120,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(boss.x, gy - 120, r, 0, Math.PI * 2); g.fill();
    }

    // pose (semua frame dibaca urut dari kiri)
    // transisi halus antar-frame: frame sebelumnya tetap tergambar penuh, frame baru memudar masuk di atasnya (crossfade ~0,11 dtk)
    const f = bossFrameNow();
    if (f !== boss.curF) {                                                          // lebur halus: lama = hampir selama 1 langkah animasi (maks 0,3 dtk) agar tidak terlihat meloncat
        const stp = (boss.state === 'atk' && boss.mode === 'fight') ? BOSS_SKILLS[boss.atk].step : 0.2;
        boss.xfade = (boss.state === 'atk' && boss.mode === 'fight' && boss.atk === 4) ? 0.05 : (boss.state === 'atk' && boss.mode === 'fight') ? clamp(stp / 3 * 0.95, 0.04, 0.3) : 0.19; boss.prevF = boss.curF; boss.curF = f; boss.frameT = time;
    }
    const blend = boss.prevF ? clamp((time - boss.frameT) / boss.xfade, 0, 1) : 1;
    let ox = 0, oy = 0, alpha = 1;                                                  // idle DIAM (tanpa goyang)
    if (boss.mode === 'enter') oy -= (1 - clamp(boss.introT / 1.8, 0, 1)) * 40;      // turun perlahan saat masuk
    if (boss.mode === 'dying') { ox = rand(-1, 1) * 7; oy = boss.dieT * 14; alpha = 1 - clamp((boss.dieT - 1.6) / 1.3, 0, 1); }
    if (boss.mode === 'outro') alpha = 0;
    if (alpha > 0) {
        const dw = f[2] * S, dh = f[3] * S, dx = boss.x - f[4] * S + ox, dy = gy + 4 - f[5] * S + oy;
        g.save();
        g.globalAlpha = alpha;
        const drawF = (fm, a) => {
            const im = bossSheet(fm), kk = S * (fm[7] || 1), ww = fm[2] * kk, hh = fm[3] * kk, xx = boss.x - fm[4] * kk + ox, yy = gy + 4 - fm[5] * kk + oy;
            g.globalAlpha = alpha * a; g.drawImage(im, fm[0], fm[1], fm[2], fm[3], xx, yy, ww, hh);
            if (boss.flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * a * clamp(boss.flash / 0.14, 0, 1) * 0.65; g.drawImage(im, fm[0], fm[1], fm[2], fm[3], xx, yy, ww, hh); g.globalCompositeOperation = 'source-over'; }
        };
        if (blend < 1 && boss.prevF && boss.mode !== 'dying') drawF(boss.prevF, 1);
        drawF(f, blend < 1 && boss.prevF && boss.mode !== 'dying' ? blend : 1);
        g.restore();
    }

    // nama jurus
    if (boss.state === 'atk' && boss.mode === 'fight' && boss.banner < 1.7) {
        const a = clamp(Math.min(boss.banner * 5, (1.7 - boss.banner) * 4), 0, 1);
        g.save();
        g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = "13px 'Press Start 2P', 'Courier New', monospace";
        g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK;
        const txt = BOSS_SKILLS[boss.atk].name, tx = clamp(boss.x - 20, 200, view.w - 200), ty = Math.max(150, gy - 340);
        g.strokeText(txt, tx, ty); g.fillStyle = '#ffd23a'; g.fillText(txt, tx, ty);
        g.restore();
    }
    drawBossCards(g);
}

// kartu jurus (wajah Raja Tikus + nama jurus) saat jurus dimulai (potret besar di kiri saat boss masuk sudah dihapus)
function drawBossCards(g) {
    if (boss.state === 'atk' && boss.mode === 'fight') {
        const f = boss.faces[BOSS_SKILL_FACE[boss.atk]], t = boss.atkT, end = 1.6;
        const a = clamp(Math.min(t / 0.25, (end - t) / 0.3), 0, 1);
        if (a > 0 && ready(f)) {
            const fs = 92, bw = 330, bh = 108, x = 22 + (1 - a) * -(bw + 30), y = 156;
            g.save(); g.globalAlpha = Math.min(1, a * 1.4);
            g.fillStyle = '#08080d'; g.fillRect(x, y, bw, bh);
            g.strokeStyle = '#ffd23a'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, bw - 4, bh - 4);
            g.fillStyle = '#2b2f4a'; g.fillRect(x + 8, y + 8, fs, fs); g.drawImage(f, x + 8, y + 8, fs, fs);
            g.textAlign = 'left'; g.textBaseline = 'top';
            g.font = "10px 'Press Start 2P', 'Courier New', monospace"; g.fillStyle = '#ffd23a'; g.fillText('JURUS ' + (boss.atk + 1), x + fs + 18, y + 14);
            g.font = "bold 17px 'Courier New', monospace"; g.fillStyle = '#fff';
            const words = BOSS_SKILLS[boss.atk].name.split(' '); let line = '', ly = y + 36;
            for (const w2 of words) { const test = line ? line + ' ' + w2 : w2; if (g.measureText(test).width > bw - fs - 34 && line) { g.fillText(line, x + fs + 18, ly); line = w2; ly += 20; } else line = test; }
            g.fillText(line, x + fs + 18, ly);
            g.restore();
        }
    }
}

// efek serangan boss (digambar di depan karakter, blend 'screen')
function drawGolds(g) {
    if (meleeFx.t > 0) {                                                    // busur pukulan jarak dekat
        const k = 1 - meleeFx.t / MELEE.show;
        g.save(); g.translate(meleeFx.x, meleeFx.y); g.scale(meleeFx.f, 1);
        g.globalAlpha = 1 - k; g.strokeStyle = '#ffffff'; g.lineWidth = 9 - 5 * k; g.lineCap = 'round';
        g.beginPath(); g.arc(-10, 0, 62 + 26 * k, -1.0, 1.0); g.stroke();
        g.strokeStyle = '#ffd23a'; g.lineWidth = 4; g.beginPath(); g.arc(-10, 0, 52 + 26 * k, -0.9, 0.9); g.stroke();
        g.restore();
    }
    if (!golds.length) return;
    const img = assets.items.gold;
    for (const o of golds) {
        g.save(); g.translate(o.x, o.y); g.rotate(o.rot);
        if (ready(img)) g.drawImage(img, -22, -16.5, 44, 33);
        else { g.fillStyle = '#ffd23a'; g.fillRect(-18, -10, 36, 20); }
        g.restore();
    }
}

// Laser Kesiaan yang Adil: garis bidik tipis dari langit (membuntuti) -> merah berkedip (terkunci) -> sinar cahaya tebal menyambar + tiang timbangan di tanah
function drawLaser(g, h, gy) {
    const top = -60, s0 = h.track + h.lock, s1 = s0 + h.strike;
    g.save();
    if (h.t < s0) {
        const locked = h.t >= h.track, k = clamp(h.t / h.track, 0, 1), flick = 0.5 + 0.5 * Math.sin(time * 42);
        const w = locked ? 6 : 2 + 2 * k, a = locked ? 0.55 + 0.4 * flick : 0.18 + 0.32 * k;
        g.globalCompositeOperation = 'lighter';
        const lg = g.createLinearGradient(0, top, 0, gy);
        const col = locked ? '255,70,60' : '255,226,120';
        lg.addColorStop(0, 'rgba(' + col + ',0)'); lg.addColorStop(0.35, 'rgba(' + col + ',' + a + ')'); lg.addColorStop(1, 'rgba(' + col + ',' + Math.min(1, a + 0.2) + ')');
        g.fillStyle = lg; g.fillRect(h.x - w / 2, top, w, gy - top);
        const fr = locked ? 1 + Math.min(1, Math.floor((h.t - h.track) / h.lock * 2)) : 0;
        g.globalCompositeOperation = 'source-over';
        drawBossFxFrame(g, 5, fr, h.x, gy + 2, 0.9 + 0.3 * k, 0.45 + 0.5 * k);
    } else {
        const sT = h.t - s0, fadeK = h.t < s1 ? 1 : clamp(1 - (h.t - s1) / h.fade, 0, 1);
        const open = clamp(sT / 0.07, 0, 1), wb = LASER.halfW * 2 * (0.6 + 0.4 * open) * (h.t < s1 ? 1 : 0.5 + 0.5 * fadeK);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = fadeK;
        const hg = (x0, w, a) => {
            const gr = g.createLinearGradient(x0, 0, x0 + w, 0);
            gr.addColorStop(0, 'rgba(255,190,50,0)'); gr.addColorStop(0.3, 'rgba(255,214,90,' + 0.65 * a + ')');
            gr.addColorStop(0.5, 'rgba(255,255,235,' + a + ')'); gr.addColorStop(0.7, 'rgba(255,214,90,' + 0.65 * a + ')'); gr.addColorStop(1, 'rgba(255,190,50,0)');
            g.fillStyle = gr; g.fillRect(x0, top, w, gy - top);
        };
        hg(h.x - wb * 1.6, wb * 3.2, 0.28); hg(h.x - wb / 2, wb, 1);               // pendar luar + inti sinar
        const sg = g.createRadialGradient(h.x, 0, 4, h.x, 0, 150);                  // pendar di sumber (langit)
        sg.addColorStop(0, 'rgba(255,245,200,0.9)'); sg.addColorStop(1, 'rgba(255,200,60,0)');
        g.fillStyle = sg; g.beginPath(); g.arc(h.x, 0, 150, 0, Math.PI * 2); g.fill();
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        const fr = h.t < s1 ? 3 + Math.min(2, Math.floor(sT / h.strike * 3)) : 6 + Math.min(1, Math.floor((h.t - s1) / h.fade * 2));
        drawBossFxFrame(g, 5, fr, h.x, gy + 2, 1.25, fadeK);
    }
    g.restore();
}

function drawBossFx(g) {
    drawGolds(g);
    if (boss.mode === 'off' || boss.mode === 'brake') return;
    const gy = groundY() + 4;
    for (const h of boss.hazards) {
        if (h.t < 0) continue;
        if (h.type === 'rain') {                    // efek Hujan Emas: frame 0-7 dari kiri
            const hold = 0.4, fr = h.t < h.warn ? Math.min(3, Math.floor(h.t / h.warn * 4)) : 4 + Math.min(3, Math.floor((h.t - h.warn) / hold * 4));
            const fade = h.t < h.warn + hold ? 1 : clamp(1 - (h.t - h.warn - hold) / (h.dur - h.warn - hold), 0, 1);
            drawBossFxFrame(g, 0, fr, h.x, gy + 2, (h.hw || RAIN.halfW) / RAIN.halfW, fade);
        } else if (h.type === 'fire') {             // api: 0-1 bara membesar (peringatan), 2-5 menyembur, 6-7 padam
            let fr, al = 1;
            if (h.t < h.warn) { const k = h.t / h.warn; fr = k < 0.5 ? 0 : 1; al = 0.45 + 0.5 * k; }
            else if (h.t < h.warn + h.burst) fr = 2 + Math.min(3, Math.floor((h.t - h.warn) / h.burst * 4));
            else { fr = 6 + Math.min(1, Math.floor((h.t - h.warn - h.burst) / h.fade * 2)); al = clamp(1 - (h.t - h.warn - h.burst) / h.fade * 0.6, 0.3, 1); }
            drawBossFxFrame(g, 6, fr, h.x, gy + 8, FIRE.scale, al);
        } else if (h.type === 'laser') {
            drawLaser(g, h, gy);
        } else if (h.type === 'slash' || h.type === 'wave') {   // Tebasan Sayap / Gelombang Api: 0-1 (atau 0) muncul, 2-6 (1-6) melaju, 7 menghilang
            const row = h.type === 'slash' ? 2 : 3;
            let fr;
            if (h.end >= 0) fr = 7;
            else if (h.t < h.spawn) fr = h.type === 'slash' ? Math.min(1, Math.floor(h.t / h.spawn * 2)) : 0;
            else if (h.type === 'slash') fr = 2 + Math.floor((h.t - h.spawn) * 14) % 5;
            else fr = 1 + Math.floor((h.t - h.spawn) * 12) % 6;
            if (row === 2) { const r = BOSS_FX[2][fr], cy = gy - h.cy + 4; drawBossFxFrame(g, 2, fr, h.x, cy + r[3] * 0.9 / 2, 0.9, 1); }
            else {                                                       // gelombang kepakan sayap: 0-1 muncul, 2-5 melaju (berputar), 6-7 pudar; gambar dibalik agar melaju ke kiri
                let wf;
                if (h.end >= 0) wf = (h.t - h.end) < 0.1 ? 6 : 7;
                else if (h.t < h.spawn) wf = 0;
                else { const k = Math.floor((h.t - h.spawn) * 11); wf = k < 1 ? 1 : 2 + (k - 1) % 4; }
                drawBossFxFrame(g, 7, wf, h.x, gy + 6, 1.0, 1, true);
            }
        } else if (h.type === 'stomp' && h.t >= h.E) {   // api merah + siluet rakyat di seluruh zona: menyembur dari tengah (di bawah boss) ke tepi
            const tw = 2 * h.R / h.n, sc = tw * 1.08 / 243;
            for (let i = 0; i < h.n; i++) {
                const d = Math.abs(i - (h.n - 1) / 2) * STOMP.spread * 2, u = h.t - h.E - d;
                if (u < 0) continue;
                let fr, al = 1;
                if (u < 0.07) fr = 1; else if (u < 0.14) fr = 2;
                else if (u < h.burst) fr = 3 + Math.min(2, Math.floor((u - 0.14) / ((h.burst - 0.14) / 3)));
                else { const f = (u - h.burst) / h.fade; fr = f < 0.5 ? 6 : 7; al = clamp(1 - f * 0.7, 0.3, 1); }
                drawBossFxFrame(g, 8, fr, h.x - h.R + tw * (i + 0.5), gy + 8, sc, al);
            }
        }
    }
    if (CONFIG.debug) {
        g.strokeStyle = 'rgba(255,0,0,0.9)'; g.lineWidth = 2;
        for (const h of boss.hazards) for (const r of hazardRects(h)) g.strokeRect(r.l, r.t, r.r - r.l, r.b - r.t);
        const hb = bossHurtbox(); g.strokeStyle = 'rgba(0,200,255,0.9)'; g.strokeRect(hb.l, hb.t, hb.r - hb.l, hb.b - hb.t);
        if (player.guard) { const fy = groundY() - player.y; g.strokeStyle = 'rgba(120,230,255,0.9)'; g.strokeRect(player.x - 8, fy - 150, 80, 150); }
    }
}

///////////////////////////////////////////////
/////////////////// UPDATE ////////////////////
///////////////////////////////////////////////
function updateWorld(dt) {
    topSpeed = Math.min(diff.maxSpeed, diff.baseSpeed + distance * diff.accel);
    const hold = bossHolds() || elderHolds();          // lawan boss / bicara dengan Pak Tua: dunia berhenti
    speed = approach(speed, hold ? 0 : topSpeed, (hold ? 1200 : 520) * dt);      // akselerasi halus
    distance += speed * dt;
    bgX += speed * dt;

    const score = Math.floor(distance);
    if (score !== lastScoreShown) { $('score').textContent = score; lastScoreShown = score; }
}

function updateObjects(dt) {
    const dx = speed * dt;
    const hb = playerHitbox();

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= dx + o.extra * dt;
        if (o.t !== undefined) o.t += dt;
        if (o.x < -200) { obstacles.splice(i, 1); continue; }
        if (o.x < view.w) {
            if (o.kind === 'palm') {                 // bara api beterbangan
                o.emberT -= dt;
                if (o.emberT <= 0) {
                    o.emberT = 0.06;
                    particles.push({ kind: 'ember', x: o.x + o.w / 2 + rand(-44, 44), y: groundY() - rand(40, 205),
                        vx: rand(-30, 10), vy: -rand(50, 120), r: rand(2, 4.5), life: 0, max: rand(0.5, 0.9) });
                }
            } else if (o.kind === 'mbg') {           // asap knalpot
                o.exhaustT -= dt;
                if (o.exhaustT <= 0) {
                    o.exhaustT = 0.11;
                    particles.push({ kind: 'dust', x: o.x + o.w + 2, y: groundY() - 16, vx: 40 + rand(0, 40), vy: -rand(20, 50),
                        r: rand(4, 7), life: 0, max: 0.5 });
                }
            }
        }
        if (!player.dead && player.flyT <= 0 && player.invuln <= 0 && hitObstacle(hb, o)) {
            if (hurtPlayer(o)) return;           // HP habis -> kalah
            obstacles.splice(i, 1);              // rintangan hancur, game lanjut
            continue;
        }
    }

    for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.x -= dx; it.t += dt;
        if (it.x < -150) { items.splice(i, 1); continue; }
        if (player.magnetT > 0 && it.kind !== 'power') pullItem(it, dt);
        const r = itemRect(it);
        if (hb.l < r.r && hb.r > r.l && hb.t < r.b && hb.b > r.t) {
            if (it.kind === 'power') { activatePower(it.def.id, it.x, r.cy); items.splice(i, 1); continue; }
            const note = it.kind === 'note';
            addMoney(it.def.value, it.x, r.cy, note ? it.def.light : '#ffd23a');
            burstSpark(it.x, r.cy, note ? 10 : 6, note ? it.def.light : '#ffd23a');
            sfx('coin', note ? 0.85 : 1);
            items.splice(i, 1);
        }
    }

    // hitung-naik tampilan uang
    if (shownMoney < money) shownMoney = Math.min(money, shownMoney + Math.max(50, (money - shownMoney) * 8 * dt));
    else if (shownMoney > money) shownMoney = Math.max(money, shownMoney - Math.max(50, (shownMoney - money) * 8 * dt));
    $('coin').textContent = fmtRp(shownMoney);
}

function update(dt) {
    time += dt;
    updateBackground();
    updateEffects(dt);

    if (state === 'menu' || state === 'loading') {
        speed = CONFIG.menuSpeed;
        bgX += speed * dt;
        player.animT += dt;
        player.x = lerp(player.x, clamp(view.w * 0.2, 110, 340), Math.min(1, dt * 4));
        return;
    }
    syncBossKeys();
    if (state === 'playing') {
        playTime += dt;
        updateBossDirector(dt);
        updateElder(dt);
        updateWorld(dt);
        if (!bossControls() && boss.mode !== 'talk' && elder.mode !== 'talk') player.x = lerp(player.x, CONFIG.playerX, Math.min(1, dt * 5));
        updatePowers(dt);
        updatePlayer(dt);
        if (!boss.noSpawn && !elder.noSpawn) updateSpawner(dt);
        updateObjects(dt);
        updateBossFight(dt);
        if (settings.mode === 'story' && boss.defeated > 0 && burnFade > 0) burnFade = Math.max(0, burnFade - dt / 1.0);      // api padam: latar langsung memudar jadi cerah (±1 detik)
        return;
    }
    if (state === 'over') {
        speed = approach(speed, 0, 1400 * dt);
        bgX += speed * dt;
        for (const o of obstacles) { o.x -= speed * dt; if (o.t !== undefined) o.t += dt; }
        for (const it of items) { it.x -= speed * dt; it.t += dt; }
        updatePlayer(dt);
        overT += dt;
        if (!overShown && overT > 1.0) { overShown = true; overShownAt = performance.now(); showOverScreen(); }
    }
}

///////////////////////////////////////////////
/////////////////// RENDER ////////////////////
///////////////////////////////////////////////
function render() {
    const g = ctx;
    g.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';

    g.save();
    if (shake > 0 && settings.shake) g.translate(rand(-1, 1) * shake * 16, rand(-1, 1) * shake * 12);

    // latar (crossfade antar latar)
    drawBackground(g);

    drawObstacles(g);
    drawItems(g);

    // di menu: uang melayang di atas karakter sebagai hiasan
    if (state === 'menu' || state === 'loading') drawMenuDecor(g);

    drawElder(g);
    drawBoss(g);
    drawPlayer(g);
    drawBossFx(g);
    drawEffects(g);
    g.restore();
}

function drawMenuDecor(g) {
    if (!art.coins.c1000) return;
    const gy = groundY(), px = player.x;
    drawCoin(g, art.coins.c1000, px - 70, gy - 210 + Math.sin(time * 2) * 6, 48, time * 4);
    drawNote(g, art.notes.n100k, px + 20, gy - 250 + Math.sin(time * 2 + 1) * 6, 96, time);
    drawCoin(g, art.coins.c500, px + 100, gy - 200 + Math.sin(time * 2 + 2) * 6, 48, time * 4 + 2);
}

let skinPos = '';
function placeSkinButton() {
    const b = $('btn-skin');
    if (state !== 'menu' || b.classList.contains('hidden')) return;
    const x = Math.round(player.x * view.scale), y = Math.round((groundY() + 22) * view.scale);
    const key = x + ',' + y;
    if (key !== skinPos) { skinPos = key; b.style.left = x + 'px'; b.style.top = y + 'px'; }
}

function frame(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);     // batasi agar tidak "loncat" saat tab tidak aktif
    lastTime = now;
    if (state !== 'paused') update(dt);
    syncMusic();
    updateMusic(dt);
    render();
    placeSkinButton();
    requestAnimationFrame(frame);
}

///////////////////////////////////////////////
/////////////////// ALUR GAME /////////////////
///////////////////////////////////////////////
const SCREENS = ['menu', 'mode', 'settings', 'howto', 'pause', 'game-over', 'skin', 'intro', 'shop', 'achv'];
function showScreen(id) {
    for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
    $('hud').classList.toggle('hidden', !(state === 'playing' || state === 'paused' || state === 'over'));
    $('btn-skin').classList.toggle('hidden', !(id === 'menu' && state === 'menu'));
    $('touch-controls').classList.toggle('hidden', state !== 'playing');
}

function refreshMenuStats() {
    $('st-dist').textContent = fmtNum(stats.bestDist) + ' m';
    $('st-money').textContent = fmtRp(stats.bestMoney);
    $('st-wallet').textContent = fmtRp(stats.wallet);
}

function resetRun() {
    diff = DIFFICULTY[settings.difficulty];
    obstacles = []; items = []; particles = []; popups = []; explosion = null;
    distance = 0; money = 0; shownMoney = 0; lastScoreShown = -1; shopBought = {};
    speed = Math.min(speed, 140);
    topSpeed = diff.baseSpeed;
    distSinceSpawn = 0; lastGroupWidth = 0;
    shake = 0; overT = 0; overShown = false;
    lastKind = 'box'; wantDuck = false;
    Object.assign(player, { y: 0, vy: 0, onGround: true, coyote: 0, jumpBuffer: 0, animT: 0, takeoffT: 0,
        landT: 0, squash: 0, stretch: 0, dustT: 0, rot: 0, vx: 0, dead: false, jumpsLeft: 0, airT: 0, flipT: 0, duckAmt: 0,
        hp: CONFIG.hp, maxHp: CONFIG.hp, invuln: 0, hitT: 0, flyT: 0, magnetT: 0, coffeeT: 0 });
    jumpHeld = false; distSincePower = 0; nextPower = CONFIG.firstPower; flyCoinT = 0;
    hpShown = -1; updateHpHud(); updatePowerHud();
    $('score').textContent = '0';
    $('coin').textContent = fmtRp(0);
    resetPlan();
    resetBoss();
    spawnObstacleGroup();
}

// ---------- Surat pembuka + percakapan karakter ----------
// Alur: tekan MAIN -> surat (gulungan) -> LANJUT -> kotak dialog hitam di bawah (wajah karakter yang dipakai) -> klik/Enter -> game mulai.
const INTRO_LINE = 'Jadi dalangnya memang Pejabat itu. Baiklah, kalau dia yang memulai kekacauan ini, akulah yang akan mengakhirinya.';
let introStep = 0, introTimer = 0, introTyping = false;
function startIntro() {
    if (state !== 'menu' || introStep) return;
    introStep = 1;
    showScreen('intro');
    const sc = $('intro-scroll'); sc.style.animation = 'none'; void sc.offsetWidth; sc.style.animation = '';     // ulang animasi gulungan terbuka
    fitLetter();
    $('intro-dialog').classList.add('hidden');
    $('btn-letter-next').classList.remove('hidden');
}
// kecilkan huruf surat sampai seluruh isi muat di dalam gulungan (aman untuk font cadangan & layar kecil)
function fitLetter() {
    const box = document.querySelector('#intro .scroll-text'), p = box && box.querySelector('p'), sc = $('intro-scroll');
    if (!p || !sc.clientWidth) return;
    let fs = sc.clientWidth * 0.05;
    p.style.fontSize = fs + 'px';
    while (box.scrollHeight > box.clientHeight + 1 && fs > 8) { fs -= 0.5; p.style.fontSize = fs + 'px'; }
}
function introAdvance() {
    if (introStep === 1) {
        introStep = 2;
        $('btn-letter-next').classList.add('hidden');
        const key = settings.character, ch = CHARACTERS[key] || CHARACTERS.rakyat;
        $('dlg-face').src = 'images/ui/face-' + key + '.webp';
        $('dlg-name').textContent = ch.name;
        $('dlg-text').textContent = '';
        $('dlg-next').classList.add('hidden');
        const dlg = $('intro-dialog'); dlg.classList.remove('hidden'); dlg.style.animation = 'none'; void dlg.offsetWidth; dlg.style.animation = '';
        let i = 0; introTyping = true; clearInterval(introTimer);
        introTimer = setInterval(() => {
            i += 1; $('dlg-text').textContent = INTRO_LINE.slice(0, i);
            if (i >= INTRO_LINE.length) introTypingDone();
        }, 32);
    } else if (introStep === 2) {
        if (introTyping) { $('dlg-text').textContent = INTRO_LINE; introTypingDone(); }
        else endIntro();
    }
}
function introTypingDone() { clearInterval(introTimer); introTyping = false; $('dlg-next').classList.remove('hidden'); }
function endIntro() {
    clearInterval(introTimer); introTyping = false; introStep = 0;
    startGame();
}

function startGame() {
    if (state === 'playing') return;
    resetRun();
    player.maxHp = CONFIG.hp; player.hp = CONFIG.hp; hpShown = -1; updateHpHud();     // HP awal mengikuti CONFIG.hp
    state = 'playing';
    showScreen(null);
    if (settings.character === 'pejabat') unlockAch('naikpangkat');                // memakai Pejabat untuk pertama kalinya
    loadStash();                                                       // bekal dari Toko menu masuk ke tas (dipakai manual)
}

function goMenu() {
    stashInventory();
    state = 'menu';
    obstacles = []; items = []; particles = []; popups = []; explosion = null;
    Object.assign(player, { y: 0, vy: 0, onGround: true, rot: 0, dead: false, squash: 0, stretch: 0, landT: 0, takeoffT: 0, flipT: 0, duckAmt: 0,
        invuln: 0, hitT: 0, flyT: 0, magnetT: 0, coffeeT: 0 });
    wantDuck = false; jumpHeld = false;
    shake = 0;
    resetBoss();
    refreshMenuStats();
    showScreen('menu');
}

function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    wantDuck = false;
    releaseJump();
    showScreen('pause');
}
function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    lastTime = performance.now();
    showScreen(null);
}

function gameOver(box) {
    stashInventory();
    state = 'over';
    wantDuck = false;
    player.dead = true;
    player.onGround = false;
    player.vy = 520; player.vx = -105;
    player.animT = 0; player.deadLandT = 0; player.slideT = 0;
    shake = 0.55;
    const rc = obstacleRect(box);
    explosion = { x: Math.min(rc.l + 10, player.x + 40), t: 0 };
    burstSpark(player.x, groundY() - 60, 12, '#ffd23a');

    // hasil dihitung & disimpan sekarang
    const score = Math.floor(distance) + 1;
    const newDist = score > stats.bestDist, newMoney = money > stats.bestMoney;
    if (newDist) stats.bestDist = score;
    if (newMoney) stats.bestMoney = money;
    stats.wallet += money;
    stats.runs += 1;
    saveJSON(STATS_KEY, stats);
    gameOver.result = { score, newDist, newMoney };

    const a = sfx('explosion');
    if (a) a.onended = () => sfx('lose');
}

function showOverScreen() {
    const r = gameOver.result;
    $('final_score').textContent = fmtNum(r.score);
    $('final_money').textContent = fmtRp(money);
    $('final_wallet').textContent = fmtRp(stats.wallet);
    $('badge-dist').classList.toggle('hidden', !r.newDist);
    $('badge-money').classList.toggle('hidden', !(r.newMoney && money > 0));
    $('over-title').textContent = money >= 10000 ? 'Lumayan, Juragan!' : 'Kamu Kalah';
    showScreen('game-over');
    $('retry-button').focus({ preventScroll: true });
}

///////////////////////////////////////////////
/////////////////// UI PENGATURAN /////////////
///////////////////////////////////////////////
function openSettings(from) {
    settingsReturn = from;
    syncSettingsUI(); syncModeUI();
    showScreen('settings');
}
function closeSettings() {
    saveJSON(SETTINGS_KEY, settings);
    if (settingsReturn === 'pause') showScreen('pause'); else showScreen('menu');
}

function syncModeUI() {
    for (const b of $('set-difficulty').children) b.classList.toggle('on', b.dataset.v === settings.difficulty);
    for (const b of $('set-mode').children) b.classList.toggle('on', b.dataset.mode === settings.mode);
    for (const b of $('set-endless-bg').children) b.classList.toggle('on', b.dataset.v === settings.endlessBg);
    $('row-endless-bg').classList.toggle('hidden', settings.mode !== 'endless');
    $('mode-label').textContent = settings.mode === 'story' ? 'STORY' : 'TAK TERBATAS';
}

function syncSettingsUI() {
    $('set-sound').checked = settings.sound;
    $('set-volume').value = Math.round(settings.volume * 100);
    $('set-volume').disabled = !settings.sound;
    $('set-volume-val').textContent = Math.round(settings.volume * 100) + '%';
    $('set-music').checked = settings.music;
    $('set-music-volume').value = Math.round(settings.musicVolume * 100);
    $('set-music-volume').disabled = !settings.music;
    $('set-music-volume-val').textContent = Math.round(settings.musicVolume * 100) + '%';
    $('set-shake').checked = settings.shake;
    for (const b of $('set-difficulty').children) b.classList.toggle('on', b.dataset.v === settings.difficulty);
    for (const b of $('set-bg').children) b.classList.toggle('on', b.dataset.v === settings.bg);
    for (const b of $('set-character').children) {
        const lk = charLocked(b.dataset.v);
        b.classList.toggle('on', b.dataset.v === settings.character); b.classList.toggle('locked', lk);
        const lb = b.querySelector('span'); if (lb) lb.textContent = (lk ? '🔒 ' : '') + CHARACTERS[b.dataset.v].name;
    }
}

function buildSettingsUI() {
    // pilihan karakter dengan pratinjau
    const grid = $('set-character');
    for (const key of Object.keys(CHARACTERS)) {
        const ch = CHARACTERS[key];
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'choice'; b.dataset.v = key;
        const cv = makeCanvas(192, 192);
        const g = cv.getContext('2d');
        if (ready(ch.img)) {
            const h = 176, w = h * ch.fw / ch.fh;
            const f = ch.anims.idle.f[0];
            g.drawImage(ch.img, (f % ch.cols) * ch.fw, Math.floor(f / ch.cols) * ch.fh, ch.fw, ch.fh, (192 - w) / 2, 192 - h - 8, w, h);
        }
        b.appendChild(cv);
        const label = document.createElement('span'); label.textContent = ch.name;
        b.appendChild(label);
        b.addEventListener('click', () => {
            if (charLocked(key)) { toast('Terkunci! Kalahkan Raja Tikus Garuda untuk membuka karakter ' + ch.name + '.', 3200); return; }
            settings.character = key; syncSettingsUI(); saveJSON(SETTINGS_KEY, settings);
        });
        grid.appendChild(b);
    }
    // latar
    const bgBox = $('set-bg');
    const opts = [{ key: 'auto', name: 'Otomatis' }].concat(BACKGROUNDS);
    for (const o of opts) {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.v = o.key; b.textContent = o.name;
        b.addEventListener('click', () => { settings.bg = o.key; syncSettingsUI(); saveJSON(SETTINGS_KEY, settings); });
        bgBox.appendChild(b);
    }
    for (const b of $('set-difficulty').children) {
        b.addEventListener('click', () => { settings.difficulty = b.dataset.v; syncModeUI(); saveJSON(SETTINGS_KEY, settings); });
    }
    $('set-sound').addEventListener('change', (e) => { settings.sound = e.target.checked; syncSettingsUI(); saveJSON(SETTINGS_KEY, settings); if (settings.sound) blip(880, 0.08); });
    $('set-shake').addEventListener('change', (e) => { settings.shake = e.target.checked; saveJSON(SETTINGS_KEY, settings); });
    $('set-volume').addEventListener('input', (e) => {
        settings.volume = clamp(Number(e.target.value) / 100, 0, 1);
        $('set-volume-val').textContent = e.target.value + '%';
    });
    $('set-volume').addEventListener('change', () => { saveJSON(SETTINGS_KEY, settings); sfx('coin'); });
    $('set-music').addEventListener('change', (e) => { settings.music = e.target.checked; syncSettingsUI(); saveJSON(SETTINGS_KEY, settings); if (settings.music) { unlockMusic(); announceTrack(); } });
    $('set-music-volume').addEventListener('input', (e) => {
        settings.musicVolume = clamp(Number(e.target.value) / 100, 0, 1);
        $('set-music-volume-val').textContent = e.target.value + '%';
    });
    $('set-music-volume').addEventListener('change', () => saveJSON(SETTINGS_KEY, settings));

    $('btn-reset').addEventListener('click', () => {
        if (window.confirm('Hapus semua rekor, dompet, dan pencapaian? Kamu harus mengulang dari awal (karakter Pejabat terkunci lagi).')) {
            for (const k of Object.keys(stats)) delete stats[k];
            Object.assign(stats, JSON.parse(JSON.stringify(defaultStats)));
            stats.ach = {}; stats.musicSec = {}; stats.bossWins = 0; stats.stash = {};
            achQueue.length = 0;
            if (charLocked(settings.character)) settings.character = 'rakyat';        // Pejabat terkunci lagi
            saveJSON(STATS_KEY, stats); saveJSON(SETTINGS_KEY, settings);
            syncSettingsUI(); refreshMenuStats();
            toast('Semua rekor, dompet, dan pencapaian dihapus. Mulai dari awal!', 3000);
        }
    });

    // panduan nilai uang
    const guide = $('money-guide');
    const all = COINS.map(d => ({ d, text: fmtRp(d.value) })).concat(NOTES.map(d => ({ d, text: fmtRp(d.value) })));
    for (const x of all) {
        const div = document.createElement('div'); div.className = 'money-item';
        const img = document.createElement('img'); img.alt = '';
        const sp = document.createElement('span'); sp.textContent = x.text;
        div.appendChild(img); setImgFromCanvas(img, x.d.face); div.appendChild(sp); guide.appendChild(div);
    }
    setImgFromCanvas($('hud-coin'), art.coins.c1000.face);

    // panduan rintangan
    const og = $('obs-guide');
    const kinds = [{ kind: 'box', name: 'Kotak Merah', tip: 'Lompat!' }].concat(Object.keys(OBS).map(k => Object.assign({ kind: k }, OBS[k])));
    for (const k of kinds) {
        const def = OBS[k.kind] || { w: 64, h: 64 };
        const pad = 12, cw = def.w + pad * 2, ch = (def.flyBase ? def.h + 14 : def.h) + 14;
        const cv = makeCanvas(cw * 2, ch * 2), g = cv.getContext('2d');
        g.scale(2, 2);
        const base = ch - 6;
        if (k.kind === 'box') { if (ready(assets.box)) { g.imageSmoothingEnabled = false; g.drawImage(assets.box, pad, base - 64, 64, 64); } }
        else drawObstacleArt(g, Object.assign({}, def, { kind: k.kind, x: pad, t: 0, flyBase: def.flyBase ? 6 : 0 }), base, 0.2);
        const div = document.createElement('div'); div.className = 'money-item obs-item';
        const img = document.createElement('img'); img.alt = '';
        const nm = document.createElement('span'); nm.textContent = k.name;
        const tp = document.createElement('small'); tp.textContent = k.tip;
        div.appendChild(img); setImgFromCanvas(img, cv); div.appendChild(nm); div.appendChild(tp); og.appendChild(div);
    }

    // panduan item kekuatan
    const pg = $('power-guide');
    const shortTip = { apar: 'Terbang 5 dtk & kebal', magnet: 'Tarik uang 8 dtk', ayam: '+1 HP', kopi: 'Uang x2 & lompat tinggi 10 dtk' };
    for (const id of ['apar', 'magnet', 'ayam', 'kopi']) {
        const div = document.createElement('div'); div.className = 'money-item obs-item';
        const img = document.createElement('img'); img.alt = ''; img.src = 'images/items/' + id + '.png'; img.style.height = '56px'; img.style.width = 'auto'; img.style.objectFit = 'contain';
        const nm = document.createElement('span'); nm.textContent = POWERS[id].name;
        const tp = document.createElement('small'); tp.textContent = shortTip[id];
        div.appendChild(img); div.appendChild(nm); div.appendChild(tp); pg.appendChild(div);
    }
}

///////////////////////////////////////////////
/////////////////// EVENT /////////////////////
///////////////////////////////////////////////
function bindEvents() {
    $('btn-play').addEventListener('click', startIntro);
    $('elder-talk').addEventListener('pointerdown', (e) => e.stopPropagation());
    $('elder-talk').addEventListener('click', (e) => { if (e.target.closest('.dlg-choice')) return; if (boss.mode === 'talk') bossTalkAdvance(); else elderAdvance(); });
    window.addEventListener('resize', () => { if (introStep) fitLetter(); });
    $('intro').addEventListener('click', (e) => { if (e.target.closest('#btn-intro-skip')) { if (introStep) endIntro(); } else introAdvance(); });
    $('btn-settings').addEventListener('click', () => openSettings('menu'));
    $('btn-howto').addEventListener('click', () => showScreen('howto'));
    $('btn-mode').addEventListener('click', () => { syncModeUI(); showScreen('mode'); });
    $('btn-mode-back').addEventListener('click', () => { saveJSON(SETTINGS_KEY, settings); showScreen('menu'); });
    for (const b of $('set-mode').children) b.addEventListener('click', () => { settings.mode = b.dataset.mode; syncModeUI(); saveJSON(SETTINGS_KEY, settings); });
    for (const b of $('set-endless-bg').children) b.addEventListener('click', () => { settings.endlessBg = b.dataset.v; syncModeUI(); saveJSON(SETTINGS_KEY, settings); });
    $('btn-menu-shop').addEventListener('click', openMenuShop);
    $('btn-achv').addEventListener('click', openAchievements);
    $('btn-achv-back').addEventListener('click', () => showScreen('menu'));
    $('btn-howto-back').addEventListener('click', () => showScreen('menu'));
    $('btn-skin').addEventListener('click', () => { syncSettingsUI(); showScreen('skin'); $('btn-skin').classList.add('hidden'); });
    $('btn-skin-back').addEventListener('click', () => { saveJSON(SETTINGS_KEY, settings); showScreen('menu'); });
    $('btn-settings-back').addEventListener('click', closeSettings);
    $('btn-pause').addEventListener('click', (e) => { e.stopPropagation(); pauseGame(); });
    $('btn-shop').addEventListener('click', (e) => { e.stopPropagation(); openShop(); });
    document.querySelectorAll('#item-bar .item-slot').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); useItem(b.dataset.id); }));
    $('btn-shop-close').addEventListener('click', closeShop);
    $('btn-resume').addEventListener('click', resumeGame);
    $('btn-pause-settings').addEventListener('click', () => openSettings('pause'));
    $('btn-pause-menu').addEventListener('click', retreatToMenu);               // keluar dari jeda: hasil perjalanan (uang, jarak, rekor) tetap disimpan
    $('retry-button').addEventListener('click', () => { if (performance.now() - overShownAt > 350) startGame(); });
    $('btn-over-menu').addEventListener('click', goMenu);

    // klik tombol apa pun -> bunyi kecil, lalu lepas fokus agar Spasi tidak menekan tombol lagi
    document.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (b) { blip(660, 0.05); }
    });

    // interaksi pertama membuka izin suara (aturan browser) -> musik mulai
    const unlock = () => unlockMusic();
    document.addEventListener('pointerdown', unlock, { capture: true });
    document.addEventListener('keydown', unlock, { capture: true });

    // tombol menunduk di layar sentuh
    const dk = $('btn-duck');
    const duckOn = (e) => { e.preventDefault(); e.stopPropagation(); setDuck(true); };
    const duckOff = (e) => { e.stopPropagation(); wantDuck = false; };
    dk.addEventListener('pointerdown', duckOn);
    dk.addEventListener('pointerup', duckOff);
    dk.addEventListener('pointercancel', duckOff);
    dk.addEventListener('pointerleave', duckOff);

    window.addEventListener('keydown', (e) => {
        if (elderKey(e) || bossTalkKey(e)) return;                       // percakapan dengan Pak Tua / Raja Tikus
        if (!$('shop').classList.contains('hidden')) {   // toko (dalam perjalanan atau di menu)
            if (e.code === 'KeyB' || (shopMode === 'menu' && e.code === 'Escape')) { e.preventDefault(); closeShop(); return; }
            const n = ({ Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 })[e.code];
            if (n !== undefined) { e.preventDefault(); if (SHOP_ITEMS[n]) buyShop(SHOP_ITEMS[n].id); return; }
        }
        if (introStep) {                                                  // surat & dialog pembuka
            if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (!e.repeat) introAdvance(); }
            else if (e.code === 'Escape') { e.preventDefault(); endIntro(); }
            return;
        }
        if (state === 'playing') {
            // lawan boss: jalan manual & serangan jarak dekat
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); keys.left = true; return; }
            if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); keys.right = true; return; }
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyF') { e.preventDefault(); keys.guard = true; return; }
            if (e.code === 'KeyE') { e.preventDefault(); if (!e.repeat) throwGold(); return; }
            if (e.code === 'KeyB') { e.preventDefault(); if (!e.repeat) openShop(); return; }
            { const n = ({ Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 })[e.code]; if (n !== undefined) { e.preventDefault(); if (!e.repeat) useItem(INV_ORDER[n]); return; } }
        }
        if ((e.code === 'ArrowDown' || e.code === 'KeyS') && state === 'playing') { e.preventDefault(); setDuck(true); return; }
        const jumpKey = e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW';
        if (jumpKey && state === 'playing') {
            e.preventDefault();
            if (!e.repeat) jump();
            return;
        }
        if (e.code === 'Escape' || e.code === 'KeyP') {
            if (state === 'playing') { pauseGame(); return; }
            if (state === 'paused' && $('pause').classList.contains('hidden') === false) { resumeGame(); return; }
            if (!$('settings').classList.contains('hidden')) { closeSettings(); return; }
            if (!$('howto').classList.contains('hidden')) { showScreen('menu'); return; }
            if (!$('skin').classList.contains('hidden')) { saveJSON(SETTINGS_KEY, settings); showScreen('menu'); return; }
        }
        if (e.code === 'KeyH' && state === 'playing') CONFIG.debug = !CONFIG.debug;
        // Pintasan: Enter di menu utama / layar kalah
        if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement === document.body) {
            if (state === 'menu' && !$('menu').classList.contains('hidden')) startIntro();
        }
    });
    window.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyF') keys.guard = false;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') wantDuck = false;
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') releaseJump();
    });

    // sentuh / klik di area game = lompat
    const board = $('board');
    board.addEventListener('pointerdown', (e) => {
        if (state !== 'playing' || elder.mode === 'talk' || boss.mode === 'talk' || e.target.closest('button')) return;
        e.preventDefault();
        jump();
    });
    const up = () => releaseJump();
    board.addEventListener('pointerup', up);
    board.addEventListener('pointercancel', up);

    document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
    window.addEventListener('blur', () => { wantDuck = false; keys.left = keys.right = keys.guard = false; pauseGame(); });

    // tombol sentuh mode boss: ◀ ▶ jalan, ⚔ serang
    const holdBtn = (id, on, off) => {
        const b = $(id); if (!b) return;
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); on(); });
        for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, (e) => { e.stopPropagation(); off(); });
    };
    holdBtn('btn-left', () => { keys.left = true; }, () => { keys.left = false; });
    holdBtn('btn-right', () => { keys.right = true; }, () => { keys.right = false; });
    holdBtn('btn-guard', () => { keys.guard = true; }, () => { keys.guard = false; });
    holdBtn('btn-throw', () => throwGold(), () => {});
}

///////////////////////////////////////////////
/////////////////// MULAI /////////////////////
///////////////////////////////////////////////
async function boot() {
    resize();
    buildMoneyArt();
    initMusic();

    const jobs = [];
    for (const bg of BACKGROUNDS) {
        jobs.push(loadImage(bg.src).then(img => { assets.bg[bg.key] = img; }));
        if (bg.trans) jobs.push(loadImage(bg.trans).then(img => { assets.trans[bg.key] = img; }));
        // versi kebakaran (sama ukuran, tepi kiri-kanan menyambung dengan tile hutan)
        jobs.push(loadImage(bg.src.replace('images/background/', 'images/background/burn/')).then(img => { assets.bgB[bg.key] = img; }));
        if (bg.trans) jobs.push(loadImage(bg.trans.replace('images/background/', 'images/background/burn/')).then(img => { assets.transB[bg.key] = img; }));
    }
    for (const key of Object.keys(CHARACTERS)) {
        jobs.push(loadImage(CHARACTERS[key].src).then(img => { CHARACTERS[key].img = img; assets.chars[key] = CHARACTERS[key]; }));
    }
    jobs.push(loadImage('images/effect/explode.png').then(img => { assets.explode = img; }));
    jobs.push(loadImage('images/boss/boss.webp').then(img => { boss.img = img; }));
    jobs.push(loadImage('images/boss/boss-coin.webp').then(img => { boss.imgCoin = img; }));
    jobs.push(loadImage('images/boss/boss-adil.webp').then(img => { boss.imgAdil = img; }));
    jobs.push(loadImage('images/boss/boss-suap.webp').then(img => { boss.imgSuap = img; }));
    jobs.push(loadImage('images/boss/fx-suap.webp').then(img => { boss.fxSuap = img; }));
    jobs.push(loadImage('images/boss/boss-pesta.webp').then(img => { boss.imgPesta = img; }));
    jobs.push(loadImage('images/boss/fx-pesta.webp').then(img => { boss.fxPesta = img; }));
    jobs.push(loadImage('images/boss/fx-adil.webp').then(img => { boss.fxAdil = img; }));
    jobs.push(loadImage('images/boss/fx-rain.webp').then(img => { boss.fxRain = img; }));
    for (let k = 0; k < 6; k++) jobs.push(loadImage('images/ui/face-raja-' + k + '.webp').then(img => { boss.faces[k] = img; }));
    jobs.push(loadImage('images/ui/paktua.webp').then(img => { elder.img = img; }));
    jobs.push(loadImage('images/boss/boss-stomp.webp').then(img => { boss.imgStomp = img; }));
    jobs.push(loadImage('images/boss/fx-stomp.webp').then(img => { boss.fxStomp = img; }));
    jobs.push(loadImage('images/obstacle/redbox.png').then(img => { assets.box = img; }));
    for (const id of ['apar', 'magnet', 'ayam', 'kopi', 'gold']) jobs.push(loadImage('images/items/' + id + '.png').then(img => { assets.items[id] = img; }));
    for (const [k, f] of [['gas', 'gas.png'], ['van', 'van.png'], ['wl', 'van-wheel-l.png'], ['wr', 'van-wheel-r.png'], ['palm', 'palm.png']])
        jobs.push(loadImage('images/obstacle/' + f).then(img => { assets.ob[k] = img; }));
    await Promise.all(jobs);

    bgCur = settings.bg === 'auto' ? BACKGROUNDS[0] : (bgByKey(settings.bg) || BACKGROUNDS[0]);
    groundFrac = BG_FOREST.ground;
    player.x = clamp(view.w * 0.2, 110, 340);

    buildSettingsUI();
    bindEvents();
    refreshMenuStats();
    state = 'menu';
    showScreen('menu');
    lastTime = performance.now();
    requestAnimationFrame(frame);
}

// Akses ringan untuk pengujian/debug lewat konsol
window.DinoRun = {
    get state() { return state; }, get obstacles() { return obstacles; }, get items() { return items; },
    get player() { return player; }, get money() { return money; }, get distance() { return distance; },
    get view() { return view; }, get music() { return music; }, get wantDuck() { return wantDuck; }, forceKind(k) { forceKind = k; },
    assets, OBS, POWERS, activatePower, hurtPlayer, updateHpHud, get bgCur() { return bgCur; }, get bgPlan() { return bgPlan; }, get musicCycle() { return musicCycle; },
    get boss() { return boss; }, get elder() { return elder; }, elderNow() { if (state === 'playing') playTime = Math.max(playTime, elderAt()); }, get burnFade() { return burnFade; }, get playTime() { return playTime; }, setPlayTime(t) { playTime = t; }, throwGold, keys, golds,
    get inv() { return inv; }, get stash() { return stats.stash; },
    setMoney(v) { money = v; shownMoney = v; }, setWallet(v) { stats.wallet = v; saveJSON(STATS_KEY, stats); refreshMenuStats(); }, get wallet() { return stats.wallet; },
    bossAttack(i) { boss.atk = i; boss.lastAtk = i; boss.state = 'atk'; boss.atkT = 0; boss.fired = false; boss.banner = 0; boss.atkDur = 0; },
    get stats() { return stats; }, unlockAch, startVictoryTalk,
    bossNow() { if (state === 'playing' && boss.mode === 'off') { boss.noSpawn = true; boss.mode = 'brake'; } },
    setDistance(d) { distance = d; }, setBgX(x) { bgX = x; }, get bgPos() { return bgPos(); }, bgPanels, 
    stats, settings, CONFIG, groundY, playerHitbox, obstacleRect, obstacleRects, jump, releaseJump, setDuck
};

boot();
