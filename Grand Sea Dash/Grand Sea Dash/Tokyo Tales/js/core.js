/* ==========================================================
   core.js — pengaturan umum, data bersama, dan fungsi bantu

   Setiap game (folder js/games/) adalah objek dengan bentuk:
   {
     id, name, description, controls,        // info untuk kartu menu
     defaultCharacter,                       // id tokoh bawaan (lihat characters.js)
     rules: ['...'],                         // aturan yang ditampilkan sebelum main
     touch,                                  // kontrol layar sentuh: [{label, action, hold, side}] atau 'stick'
     preview(),                              // susun adegan contoh untuk gambar pratinjau (boleh mengembalikan koin)
     usesLeftRight,   // true = tombol kiri/kanan, false = 1 tombol aksi
     init(),          // reset game
     usesDown,        // (opsional) true = tombol bawah dipakai untuk menunduk (lihat onRelease)
     usesMove,        // (opsional) true = bergerak bebas: baca state.keys dan onMove(x, y)
     coinLabel,       // (opsional) tulisan di header sebagai pengganti "Coin"
     onInput(action), // 'ACTION' | 'LEFT' | 'RIGHT' | 'DOWN'
     onRelease(),     // (opsional) tombol bawah dilepas
     spawnCoinGroup(),// (opsional) susun sendiri satu kelompok koin (array {x,y}); dipakai ganti spawnCoin
     coinEvery,       // (opsional) [tercepat, terlama] detik antar kelompok koin, bawaan [0.6, 1.4]
     levelStep,       // (opsional) jarak (meter) per level, bawaan LEVEL_STEP_DEFAULT
     onLevelUp(level),// (opsional) dipanggil saat naik level
     onMove(x, y),    // (opsional) mouse/jari memberi tujuan (koordinat canvas)
     update(dt),      // gerakkan semuanya (dt = detik)
     draw(),          // gambar latar + semua objek
     playerBox(),     // kotak {x,y,w,h} pemain (untuk koin)
     spawnCoin(),     // (opsional) koin pertama dari sebuah barisan koin {x,y}
     coinStep,        // (opsional) jarak antar koin dalam barisan {x,y}
     obstacleBoxes(), // (opsional) daftar kotak rintangan, supaya koin tidak menimpanya
     moveCoin(c, dt)  // gerakkan satu koin
   }
   Panggil hurt() di dalam update() kalau pemain terkena rintangan: nyawa berkurang dan
   karakter berkedip sebentar (kebal); kalau nyawa habis, game berakhir. Gambar karakter
   dengan ctx.globalAlpha = blinkAlpha() supaya ikut berkedip.
   ========================================================== */

const WIDTH = 640;          // ukuran area game (piksel canvas)
const HEIGHT = 360;
const COIN_RADIUS = 8;
const MAX_LIVES = 3;                 // jumlah nyawa di setiap game
const INVINCIBLE_SECONDS = 1.6;      // lama karakter berkedip & kebal setelah terkena rintangan
const LEVEL_STEP_DEFAULT = 150;      // meter per level (tiap game boleh mengganti lewat levelStep)
const LEVEL_SPEED_BONUS = 1.05;      // game makin cepat 5% setiap naik level

const GAMES = [];           // tiap file di js/games/ menambah satu game

// Data yang berubah selama bermain
const state = {
  game: null,       // game yang sedang dimainkan
  phase: 'countdown', // 'countdown' (hitung mundur 3-2-1) | 'playing' | 'over'
  countdown: 0,     // sisa detik hitung mundur
  goBanner: 0,      // sisa detik tulisan "GO!" tampil
  score: 0,         // jarak tempuh (meter)
  coins: 0,
  coinList: [],     // koin yang ada di layar
  coinTimer: 1,     // hitung mundur koin berikutnya
  overAt: 0,        // waktu game over
  time: 0,          // detik sejak halaman dibuka (untuk animasi)
  keys: { up: false, down: false, left: false, right: false },   // tombol arah yang sedang ditahan
  lives: MAX_LIVES,   // sisa nyawa
  invincible: 0,      // sisa detik kebal (karakter berkedip selama ini > 0)
  level: 1,           // level saat ini
  levelBanner: 0,     // sisa detik tulisan "LEVEL N!" tampil
};

const canvas = document.getElementById('canvas');
let ctx = canvas.getContext('2d');   // 'let' supaya bisa dialihkan sementara ke canvas lain (lihat withContext)

/** Bulatkan koordinat ke grid pixel 2x2 agar terlihat tajam seperti pixel art */
function px(v) { return Math.round(v / 2) * 2; }

/** Jalankan fn dengan semua gambar diarahkan ke context lain */
function withContext(target, fn) {
  const saved = ctx;
  ctx = target;
  ctx.imageSmoothingEnabled = false;
  try { fn(); } finally { ctx = saved; }
}

// ---------- Fungsi bantu ----------
function rand(min, max) { return min + Math.random() * (max - min); }
function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

/** Batasi angka agar tetap di antara min dan max */
function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

/** Transparansi karakter: berkedip (pudar-terang) selama kebal, selain itu 1 */
function blinkAlpha() {
  return state.invincible > 0 && Math.floor(state.invincible * 10) % 2 === 0 ? 0.25 : 1;
}

/** Apakah dua kotak {x,y,w,h} bertabrakan? */
function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Tambah skor sesuai waktu berjalan (10 meter per detik) */
function addDistance(dt) { state.score += dt * 10; }

/** Teks di canvas dengan bayangan tipis supaya terbaca di latar apa pun */
const SOFT_TEXT = { '#fff': '#f2f7fa', '#ffe135': '#f3d76a', '#7dffb5': '#9be8c0' };   // warna teks yang tidak terlalu menyilaukan
function drawText(text, x, y, size, align, color) {
  ctx.font = '700 ' + Math.round(size * 0.78) + 'px "Silkscreen", "Press Start 2P", monospace';
  ctx.textAlign = align;
  ctx.fillStyle = '#1b1528';
  ctx.fillText(text, Math.round(x) + 2, Math.round(y) + 2); // bayangan keras khas pixel art
  ctx.fillStyle = SOFT_TEXT[color] || color;
  ctx.fillText(text, Math.round(x), Math.round(y));
}

// ---------- Penyimpanan di browser ----------
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; }
  catch (e) { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch (e) { /* abaikan kalau penyimpanan tidak tersedia */ }
}

const best = load('best', {});                                  // { dino: 120, ... }
const settings = Object.assign(
  { sound: true, difficulty: 1, character: 'auto', touch: 'auto', fullscreen: true, soft: true },
  load('settings', {})
);
// character: 'auto' (tokoh bawaan tiap game) atau id tokoh | touch: 'auto' | 'on' | 'off' | fullscreen: true/false

/** Pengali kecepatan sesuai pengaturan (Santai / Normal / Ngebut) */
function speedMul() { return [0.85, 1, 1.2][settings.difficulty]; }

// ---------- Efek suara sederhana (tanpa file audio) ----------
let audioCtx = null;
const SOUNDS = {            // [frekuensi awal, frekuensi akhir, durasi, bentuk gelombang]
  jump: [300, 650, 0.12, 'square'],
  coin: [880, 1400, 0.10, 'triangle'],
  over: [320, 70, 0.45, 'sawtooth'],
  hit:  [240, 80, 0.25, 'square'],
  level: [500, 1100, 0.30, 'triangle'],
};
function sfx(name) {
  if (!settings.sound) return;
  try {
    audioCtx = audioCtx || new AudioContext();
    const [f1, f2, len, wave] = SOUNDS[name];
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(f2, t + len);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + len);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + len);
  } catch (e) { /* suara tidak tersedia */ }
}
