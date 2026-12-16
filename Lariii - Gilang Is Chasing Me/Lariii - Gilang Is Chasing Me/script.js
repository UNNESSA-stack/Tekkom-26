/* ====== ISI DATA DIRI DI SINI (tampil di menu Kredit) ====== */
const KREDIT_NAMA = 'Ferbyan Manuel Taga';
const KREDIT_NIM  = '2605110062';

/* ====== PENGATURAN GAME (ubah di sini) ====== */
// Loncat
const GRAVITASI        = 0.8;   // gravitasi saat naik
const GRAVITASI_JATUH  = 1.3;   // gravitasi saat turun (lebih besar = tidak melayang lama)
const KEKUATAN_LONCAT  = 11.5;  // tinggi loncat ~ 77px, di udara sekitar 0,42 detik

// Kecepatan (dihitung per 1/60 detik, jadi sama di layar 60Hz maupun 144Hz)
const KECEPATAN_AWAL   = 6;
const KECEPATAN_MAKS   = 12;
const PERCEPATAN       = 0.0004;
const BONUS_KECEPATAN  = 0.5;

// Jarak antar rintangan dihitung dari WAKTU supaya selalu sinkron dengan kecepatan
const SELA_MIN         = 0.9;   // detik
const SELA_MAX         = 1.6;   // detik

// Skor & level
const SKOR_PER_DETIK   = 12;
const SKOR_PER_LEVEL   = 100;
const SKOR_KELUAR      = 50;    // pada skor ini game keluar dari kotak
const DURASI_MELEBAR   = 1000;  // lama animasi kotak membesar jadi layar penuh (ms)
const DINO_POSISI      = 0.33;  // posisi dino dari kiri (0-1 dari lebar layar)
const DINO_X_MIN       = 130;   // batas paling kiri (px)

// tema area tiap level
const TEMA = [
  { nama: 'Lost Crossroads', langit: '#0b1220', kabut: 'rgba(110,150,210,.18)', glow: '#8fb8ff' },
  { nama: 'Green Trail',             langit: '#0b1f1a', kabut: 'rgba(90,200,140,.16)', glow: '#6dffa6' },
  { nama: 'Fungal Mire',              langit: '#1a1229', kabut: 'rgba(190,120,220,.16)', glow: '#e08bff' },
  { nama: 'Rain City',              langit: '#10151f', kabut: 'rgba(170,190,215,.20)', glow: '#9ff0ff' },
  { nama: 'The Deep Nest',            langit: '#160b0d', kabut: 'rgba(220,90,90,.14)', glow: '#ff7a6b' }
];

/* Fase arah: mulai level 5, arah berganti tiap LEVEL_FASE level.
   Fase ganjil (5, 15, ...) = kiri/kanan acak, fase genap (10, 20, ...) = atas/bawah acak. */
const LEVEL_FASE       = 5;
const DURASI_JEDA      = 900;

/* Item terbang */
const LEVEL_ITEM_MULAI = 2;
const PELUANG_ITEM     = 0.25;
const DURASI_TERBANG   = 7000;
const KECEPATAN_NAIK   = 5;
const KECEPATAN_TURUN  = 5;
const TINGGI_TERBANG   = 260;   // batas ketinggian saat terbang (px dari tanah)

/* Pengejar (monster raksasa) ala polisi di Subway Surfers */
const SKALA_PENGEJAR   = 3;     // ukuran maksimum monster (1 = seukuran dasar, 3 = raksasa)
const HENTAKAN_AKTIF   = true;  // layar bergetar kecil tiap langkah monster saat dekat
const INTRO_FRAME      = 150;   // lama animasi pembuka (1/60 detik) = sekitar 2,5 detik
const KEJAR_DURASI     = 10;    // detik pengejar tetap dekat setelah kamu tersandung
const KEBAL_DETIK      = 1.5;   // kebal sesaat setelah tersandung
const SUARA_INTRO_AKTIF = true; // geraman & langkah monster saat animasi pembuka (false = senyap)
const VOLUME_PENGEJAR  = 0.3;

/* Musik latar: taruh file audio di folder "musik" (lihat petunjuk) */
const MUSIK_LOBBY  = 'musik/lobby.mp3';   // diputar saat di lobby
const MUSIK_MAIN   = 'musik/main.mp3';    // diputar saat bermain
const VOLUME_MUSIK = 0.5;                 // 0 sampai 1 (dikalikan slider volume di menu Opsi)

/* Suara */
const JUMPSCARE_AKTIF  = true;
const JUMPSCARE_DURASI = 1300;
const SUARA_AKTIF      = true;
const VOLUME_JUMPSCARE = 0.35;
const VOLUME_LONCAT    = 0.25;

/* ====== ELEMEN ====== */
const $ = id => document.getElementById(id);
const game = $('game'), dunia = $('dunia'), dino = $('dino'), pengejar = $('pengejar');
const pilar = $('pilar'), batu = $('batu');
const skorEl = $('skor'), rekorEl = $('rekor'), levelEl = $('levelInfo');
const banner = $('levelBanner'), pesan = $('pesan'), jumpscare = $('jumpscare');
const terbangInfo = $('terbangInfo');
const terbangBar = terbangInfo.querySelector('i');
const lobby = $('lobby');
const panelLobby = { menu: $('panelMenu'), opsi: $('panelOpsi'), kredit: $('panelKredit') };
const sliderVolume = $('sliderVolume'), volumeTeks = $('volumeTeks');

const DINO_W = 44, DINO_H = 50;
const LANGKAH = 1000 / 60;      // 1 langkah logika = 1/60 detik
const TINGGI_DASAR_PENGEJAR = 102, LEBAR_DASAR_PENGEJAR = 90;

/* ====== STATE ====== */
let y, vy, skor, level, kecepatan, jarakBerikut, geser;
let dinoX = DINO_X_MIN;
let intro = 0, kejar = false, sisaKejar = 0, kebal = 0, langkahKaki = 0;
let skalaP = 1, pengejarX = -400;
let kaktusList = [], item = null;
let berjalan = false, sedangJumpscare = false, diLobby = true;
let arah = 'kanan';             // kanan | kiri | atas | bawah
let jeda = false;
let terbang = false, akhirTerbang = 0, rasioTerbang = 1;
let tekanNaik = false, tekanTurun = false;
let rekor = 0, skorTampil = -1, sedangUdara = false;
let audioCtx = null, volume = 0.7;
let idLoop = 0, terakhir = 0, akumulator = 0, timerJumpscare = 0;

// ukuran dunia disimpan (cache) supaya tidak memaksa browser menghitung ulang layout tiap frame
let lebarDunia = 800, tinggiDunia = 300;
function ukuranDunia() { lebarDunia = dunia.clientWidth; tinggiDunia = dunia.clientHeight; }
if ('ResizeObserver' in window) new ResizeObserver(ukuranDunia).observe(dunia);

const acak = daftar => daftar[Math.floor(Math.random() * daftar.length)];
const batasTerbang = () => Math.min(TINGGI_TERBANG, tinggiDunia - DINO_H - 20);
const targetDinoX = () => Math.max(DINO_X_MIN, Math.round(lebarDunia * DINO_POSISI));
const skalaTarget = () => Math.max(1, Math.min(SKALA_PENGEJAR, (tinggiDunia - 60) / TINGGI_DASAR_PENGEJAR));
const jarakAcak = () => kecepatan * 60 * (SELA_MIN + Math.random() * (SELA_MAX - SELA_MIN));

// kaki berlari makin cepat saat game makin cepat
function aturKaki() {
  const dur = Math.max(0.09, 0.2 - (kecepatan - KECEPATAN_AWAL) * 0.016);
  dino.style.setProperty('--dk', dur.toFixed(3) + 's');
}

function terapkanTema() {
  const t = TEMA[(level - 1) % TEMA.length];
  game.style.setProperty('--langit', t.langit);
  game.style.setProperty('--kabut', t.kabut);
  game.style.setProperty('--glow', t.glow);
  levelEl.textContent = 'Level ' + level + ' · ' + t.nama;
}

/* ====== KOTAK KECIL -> LAYAR PENUH (animasi ukuran mulus) ====== */
function keluarKotak() {
  const r = game.getBoundingClientRect();
  game.style.transition = 'none';
  game.classList.add('keluar');
  game.style.top = r.top + 'px';
  game.style.left = r.left + 'px';
  game.style.width = r.width + 'px';
  game.style.height = r.height + 'px';
  game.style.borderRadius = '12px';
  void game.offsetWidth;
  const ease = DURASI_MELEBAR + 'ms cubic-bezier(.45, 0, .2, 1)';
  game.style.transition =
    ['top', 'left', 'width', 'height', 'border-radius'].map(p => p + ' ' + ease).join(', ') +
    ', background 1s';
  game.style.top = game.style.left = game.style.width = game.style.height = game.style.borderRadius = '';
}

function resetKotak() {
  game.classList.remove('keluar');
  game.style.transition = '';
  game.style.top = game.style.left = game.style.width = game.style.height = game.style.borderRadius = '';
}

/* ====== MULAI / SELESAI ====== */
function mulai() {
  bersihkanSemua();
  akhiriTerbang();
  y = 0; vy = 0; skor = 0; level = 1; geser = 0; skorTampil = -1;
  kecepatan = KECEPATAN_AWAL;
  jarakBerikut = kecepatan * 60 * 1.3;
  kejar = false; sisaKejar = 0; kebal = 0; langkahKaki = 0;
  dino.classList.remove('kebal', 'udara');
  sedangUdara = false;
  aturKaki();
  jeda = false;

  resetKotak();
  game.classList.remove('bahaya');
  terapkanTema();
  aturArah('kanan');
  ukuranDunia();
  dinoX = targetDinoX();
  skalaP = skalaTarget();
  pengejarX = -LEBAR_DASAR_PENGEJAR * skalaP - 80;
  skorEl.textContent = '0';
  pesan.classList.add('hidden');
  render();
  putarMusik('main', true);

  // animasi pembuka: monster raksasa muncul dan mengejar
  intro = INTRO_FRAME;
  tampilkanBanner('RUN!');
  getarkan();
  if (SUARA_INTRO_AKTIF) suaraGeram(1.2);

  berjalan = true;
  terakhir = 0; akumulator = 0;
  cancelAnimationFrame(idLoop);
  idLoop = requestAnimationFrame(loop);
}

function loncat() {
  if (sedangJumpscare || diLobby || intro > 0) return;
  if (!berjalan) { mulai(); return; }
  if (terbang) return;              // saat terbang dikontrol lewat tombol naik/turun
  if (y === 0) { vy = KEKUATAN_LONCAT; suaraLoncat(); }
}

function selesai() {
  berjalan = false;
  hentikanMusik(500);
  akhiriTerbang();
  if (JUMPSCARE_AKTIF) jalankanJumpscare();
  else tampilkanGameOver();
}

function tampilkanGameOver() {
  pesan.innerHTML = '<h1>Caught!</h1><p>Score: ' + Math.floor(skor) +
    ' &nbsp;|&nbsp; Level: ' + level +
    '</p><p>Press Space or tap to play again</p>' +
    '<button class="menu-btn kecil" id="btnMenu">Main Menu</button>';
  pesan.classList.remove('hidden');
}

/* ====== RINTANGAN & ITEM ====== */
function buatKaktus() {              // "kaktus" = duri tanaman
  const el = document.createElement('div');
  el.className = 'kaktus';
  el.appendChild(document.createElement('i'));
  const tinggi = 30 + Math.random() * 30;
  el.style.height = tinggi + 'px';
  el.style.transform = 'translate3d(' + lebarDunia + 'px,0,0)';
  dunia.appendChild(el);
  kaktusList.push({ el, x: lebarDunia, w: 28, h: tinggi });
}

function buatItem(x) {
  const el = document.createElement('div');
  el.className = 'item';
  const alt = 60 + Math.random() * 50;
  el.style.bottom = (50 + alt) + 'px';
  el.style.transform = 'translate3d(' + x + 'px,0,0)';
  dunia.appendChild(el);
  item = { el, x, w: 30, h: 30, alt };
}

function bersihkanSemua() {
  kaktusList.forEach(k => k.el.remove());
  if (item) item.el.remove();
  kaktusList = []; item = null;
}

/* ====== TERBANG ====== */
function mulaiTerbang() {
  terbang = true;
  akhirTerbang = performance.now() + DURASI_TERBANG;
  vy = 0;
  suaraItem();
  dino.classList.add('terbang');
  terbangInfo.classList.remove('hidden');
  tampilkanBanner('FLYING!');
}

function akhiriTerbang() {
  terbang = false;
  dino.classList.remove('terbang', 'berkedip');
  terbangInfo.classList.add('hidden');
}

/* ====== ARAH & LEVEL ====== */
// kanan = normal | kiri = dibalik | bawah/atas = layar diputar 90°
function aturArah(baru) {
  arah = baru;
  dunia.classList.toggle('kiri', baru === 'kiri');
  const cw = game.clientWidth, ch = game.clientHeight;
  dunia.style.cssText = '';
  if (baru === 'kiri') {
    dunia.style.transform = 'scaleX(-1)';
  } else if (baru === 'atas' || baru === 'bawah') {
    dunia.style.inset = 'auto';
    dunia.style.width  = ch + 'px';
    dunia.style.height = cw + 'px';
    dunia.style.left   = (cw - ch) / 2 + 'px';
    dunia.style.top    = (ch - cw) / 2 + 'px';
    dunia.style.transform = baru === 'bawah' ? 'rotate(90deg)' : 'rotate(-90deg)';
  }
  ukuranDunia();
}

function tampilkanBanner(teks) {
  banner.textContent = teks;
  banner.classList.add('hidden');
  void banner.offsetWidth;          // restart animasi
  banner.classList.remove('hidden');
}

const NAMA_ARAH = {
  kanan: 'DIRECTION: RIGHT', kiri: 'DIRECTION: LEFT',
  atas: 'OBSTACLES FROM ABOVE', bawah: 'OBSTACLES FROM BELOW'
};

function naikLevel() {
  level++;
  kecepatan = Math.min(KECEPATAN_MAKS, kecepatan + BONUS_KECEPATAN);
  aturKaki();
  terapkanTema();

  let teks = 'LEVEL ' + level;
  if (level % LEVEL_FASE === 0) {
    const fase = level / LEVEL_FASE;
    const arahBaru = fase % 2 === 1 ? acak(['kiri', 'kanan']) : acak(['atas', 'bawah']);
    teks += ' · ' + NAMA_ARAH[arahBaru] + ' (' + LEVEL_FASE + ' LEVELS)';
    if (arahBaru !== arah) {
      aturArah(arahBaru);
      bersihkanSemua();
      jarakBerikut = kecepatan * 60 * 1.3;
      jeda = true;
      setTimeout(() => { jeda = false; }, DURASI_JEDA);
    }
  }
  tampilkanBanner(teks);
}

/* ====== EFEK GETAR (Web Animations, tanpa memaksa layout) ====== */
function getarkan() {
  if (!dunia.animate) return;
  dunia.animate([
    { translate: '0 0' }, { translate: '-9px 5px' }, { translate: '8px -5px' },
    { translate: '-7px -3px' }, { translate: '6px 4px' }, { translate: '0 0' }
  ], { duration: 500, easing: 'ease-out' });
}
function hentakkan() {
  if (!dunia.animate) return;
  dunia.animate([
    { translate: '0 0' }, { translate: '0 5px' }, { translate: '0 -2px' }, { translate: '0 0' }
  ], { duration: 260 });
}

/* ====== LOOP: logika 60x per detik, gambar (render) sekali per frame ====== */
function loop(now) {
  if (!berjalan) return;
  if (!terakhir) terakhir = now;
  akumulator += Math.min(now - terakhir, 100);   // batasi supaya tidak "loncat" setelah tab ditinggal
  terakhir = now;

  let n = 0;
  while (akumulator >= LANGKAH && berjalan && n < 5) {
    langkah();
    akumulator -= LANGKAH;
    n++;
  }
  if (n === 5) akumulator = 0;                   // kalau tertinggal jauh, jangan menumpuk
  render();
  if (berjalan) idLoop = requestAnimationFrame(loop);
}

// semua perubahan tampilan ditulis di sini, hanya lewat transform (ringan, diproses GPU)
function render() {
  const udara = y > 0;
  if (udara !== sedangUdara) {
    sedangUdara = udara;
    dino.classList.toggle('udara', udara);
  }
  dino.style.transform = 'translate3d(' + dinoX + 'px,' + (-y) + 'px,0)';
  for (let i = 0; i < kaktusList.length; i++) {
    const k = kaktusList[i];
    k.el.style.transform = 'translate3d(' + k.x + 'px,0,0)';
  }
  if (item) item.el.style.transform = 'translate3d(' + item.x + 'px,0,0)';
  pengejar.style.transform = 'translate3d(' + pengejarX + 'px,0,0) scale(' + skalaP + ')';
  pilar.style.transform = 'translate3d(' + (-(geser * 0.25) % 170) + 'px,0,0)';
  batu.style.transform = 'translate3d(' + (-geser % 70) + 'px,0,0)';
  if (terbang) terbangBar.style.transform = 'scaleX(' + rasioTerbang + ')';
}

function gerakDino() {               // dino bergeser halus saat ukuran layar berubah
  dinoX += (targetDinoX() - dinoX) * 0.08;
}

// monster raksasa bergerak halus menuju posisi dekat / jauh, plus suara langkahnya
function gerakPengejar(dekat) {
  skalaP += (skalaTarget() - skalaP) * 0.05;
  const lebarP = LEBAR_DASAR_PENGEJAR * skalaP;
  const target = dekat ? dinoX - 24 - lebarP : -lebarP - 80;
  pengejarX += (target - pengejarX) * (dekat ? 0.12 : 0.04);
  langkahKaki++;
  if (langkahKaki % 17 === 0) {
    if (intro === 0 || SUARA_INTRO_AKTIF) suaraLangkah(dekat ? 1 : 0.2);
    if (dekat && HENTAKAN_AKTIF) hentakkan();
  }
}

function tersandung(i) {
  kaktusList[i].el.remove();
  kaktusList.splice(i, 1);
  kejar = true;
  sisaKejar = KEJAR_DURASI * 60;
  kebal = Math.round(KEBAL_DETIK * 60);
  game.classList.add('bahaya');
  getarkan();
  suaraTersandung();
  tampilkanBanner("TRIPPED! HE'S CLOSING IN!");
  if (y === 0 && !terbang) vy = 7;   // terpental kecil
}

function langkah() {
  if (jeda) return;
  gerakDino();

  // --- animasi pembuka: monster mengejar, lalu tertinggal ---
  if (intro > 0) {
    intro--;
    geser += KECEPATAN_AWAL;
    gerakPengejar(intro > 45);
    return;
  }

  // --- dino ---
  if (terbang && performance.now() >= akhirTerbang) akhiriTerbang();

  if (terbang) {
    const sisa = akhirTerbang - performance.now();
    const target = tekanNaik ? KECEPATAN_NAIK : tekanTurun ? -KECEPATAN_TURUN : -1.2;
    vy += (target - vy) * 0.2;
    y += vy;
    const yMax = batasTerbang() - DINO_H - 2;
    if (y > yMax) { y = yMax; vy = 0; }
    if (y < 0)    { y = 0;    vy = 0; }
    rasioTerbang = Math.max(0, sisa / DURASI_TERBANG);
    dino.classList.toggle('berkedip', sisa < 1500);
  } else {
    vy -= vy > 0 ? GRAVITASI : GRAVITASI_JATUH;
    y += vy;
    if (y <= 0) { y = 0; vy = 0; }
  }

  // --- kecepatan & latar ---
  kecepatan = Math.min(KECEPATAN_MAKS, kecepatan + PERCEPATAN);
  geser += kecepatan;

  // --- pengejar ---
  gerakPengejar(kejar);
  if (kebal > 0) {
    kebal--;
    if (kebal === 0) dino.classList.remove('kebal');
  }
  if (kejar && --sisaKejar <= 0) {
    kejar = false;
    game.classList.remove('bahaya');
    tampilkanBanner('SAFE... FOR NOW');
  }

  // --- spawn kaktus (+ item di tengah jarak antar kaktus) ---
  jarakBerikut -= kecepatan;
  if (jarakBerikut <= 0) {
    buatKaktus();
    jarakBerikut = jarakAcak();
    if (level >= LEVEL_ITEM_MULAI && !terbang && !item && Math.random() < PELUANG_ITEM) {
      buatItem(lebarDunia + jarakBerikut / 2);
    }
  }

  // --- kaktus: gerak & tabrakan ---
  for (let i = kaktusList.length - 1; i >= 0; i--) {
    const k = kaktusList[i];
    k.x -= kecepatan;
    const kena =
      dinoX + DINO_W - 6 > k.x + 3 &&
      dinoX + 6 < k.x + k.w - 3 &&
      y < k.h - 5;
    if (kena && kebal === 0) {
      if (!kejar) { tersandung(i); dino.classList.add('kebal'); continue; }   // tabrakan pertama: tersandung
      selesai();                                                              // tabrakan saat dikejar: tertangkap
      return;
    }
    if (k.x < -40) { k.el.remove(); kaktusList.splice(i, 1); }
  }

  // --- item terbang ---
  if (item) {
    item.x -= kecepatan;
    const ambil =
      dinoX + DINO_W > item.x && dinoX < item.x + item.w &&
      y + DINO_H > item.alt && y < item.alt + item.h;
    if (ambil) {
      item.el.remove(); item = null;
      mulaiTerbang();
    } else if (item.x < -40) {
      item.el.remove(); item = null;
    }
  }

  // --- skor (stabil per detik) ---
  skor += SKOR_PER_DETIK / 60;
  const skorBulat = Math.floor(skor);
  if (skorBulat !== skorTampil) {
    skorTampil = skorBulat;
    skorEl.textContent = skorBulat;
  }
  if (skorBulat > rekor) {
    rekor = skorBulat;
    rekorEl.textContent = 'Best: ' + rekor;
  }
  if (skorBulat >= SKOR_KELUAR && !game.classList.contains('keluar')) keluarKotak();
  if (skorBulat >= level * SKOR_PER_LEVEL) naikLevel();
}

/* ====== SUARA (Web Audio, tanpa file) ====== */
function getAudio() {
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
const bisaBunyi = () => SUARA_AKTIF && volume > 0;

// loncat: hembusan kain halus + "hup" lembut
function suaraLoncat() {
  if (!bisaBunyi()) return;
  try {
    const ctx = getAudio(), t = ctx.currentTime, dur = 0.16;
    const v = Math.max(0.0001, VOLUME_LONCAT * volume);

    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.exponentialRampToValueAtTime(2200, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    noise.connect(bp); bp.connect(g); g.connect(ctx.destination);
    noise.start(t);

    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(420, t + 0.12);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(Math.max(0.0001, v * 0.5), t + 0.02);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(og); og.connect(ctx.destination);
    o.start(t); o.stop(t + 0.15);
  } catch (e) { console.warn('Suara tidak bisa diputar:', e); }
}

// item: denting kristal + gema
function suaraItem() {
  if (!bisaBunyi()) return;
  try {
    const ctx = getAudio(), t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = VOLUME_LONCAT * 1.2 * volume;
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.22;
    const fb = ctx.createGain();
    fb.gain.value = 0.4;
    out.connect(ctx.destination);
    out.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(ctx.destination);

    [523.25, 784, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain();
      const s = t + i * 0.09;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.5, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.9);
      o.connect(g); g.connect(out);
      o.start(s); o.stop(s + 1);
    });
  } catch (e) { console.warn('Suara tidak bisa diputar:', e); }
}

// bunyi kecil saat memegang / melepas karakter di lobby
function suaraKlik(dari, ke) {
  if (!bisaBunyi()) return;
  try {
    const ctx = getAudio(), t = ctx.currentTime;
    const v = Math.max(0.0001, VOLUME_LONCAT * 0.8 * volume);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(dari, t);
    o.frequency.exponentialRampToValueAtTime(ke, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.16);
  } catch (e) { /* abaikan */ }
}

// geraman monster (nada rendah bergetar)
function suaraGeram(dur) {
  if (!bisaBunyi()) return;
  try {
    const ctx = getAudio(), t = ctx.currentTime;
    const v = Math.max(0.0001, VOLUME_PENGEJAR * volume);
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, t);
    osc.frequency.linearRampToValueAtTime(45, t + dur);
    const amp = ctx.createGain();            // getaran (tremolo) ala geraman
    amp.gain.value = 0.55;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 24;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.45;
    lfo.connect(lfoGain); lfoGain.connect(amp.gain);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(700, t);
    lp.frequency.linearRampToValueAtTime(220, t + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(v, t + 0.12);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp); amp.connect(lp); lp.connect(env); env.connect(ctx.destination);
    osc.start(t); lfo.start(t);
    osc.stop(t + dur); lfo.stop(t + dur);
  } catch (e) { console.warn('Suara tidak bisa diputar:', e); }
}

// langkah kaki berat monster raksasa (skala 0-1 = seberapa dekat)
function suaraLangkah(skala) {
  if (!bisaBunyi()) return;
  try {
    const ctx = getAudio(), t = ctx.currentTime;
    const v = Math.max(0.0001, VOLUME_PENGEJAR * 1.3 * volume * skala);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(95, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 0.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.23);
  } catch (e) { /* abaikan */ }
}

// tersandung: "bonk" + monster menggeram dekat
function suaraTersandung() {
  if (!bisaBunyi()) return;
  try {
    const ctx = getAudio(), t = ctx.currentTime;
    const v = Math.max(0.0001, VOLUME_LONCAT * 1.4 * volume);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.26);
  } catch (e) { /* abaikan */ }
  suaraGeram(0.9);
}

function mainkanTeriakan() {
  if (!bisaBunyi()) return;
  try {
    const ctx = getAudio(), t = ctx.currentTime;
    const dur = JUMPSCARE_DURASI / 1000;
    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.max(0.0001, VOLUME_JUMPSCARE * volume), t);
    master.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    master.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(1500, t + 0.3);
    osc.frequency.linearRampToValueAtTime(900, t + dur);
    osc.connect(master);
    osc.start(t); osc.stop(t + dur);

    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.connect(master);
    noise.start(t);
  } catch (e) { console.warn('Suara tidak bisa diputar:', e); }
}

/* ====== MUSIK LATAR (file audio sendiri, diputar berulang dengan fade) ====== */
const bisaAudio = typeof Audio !== 'undefined';
const buatMusik = src => { const a = new Audio(src); a.loop = true; a.preload = 'auto'; a.volume = 0; return a; };
const musik = bisaAudio ? { lobby: buatMusik(MUSIK_LOBBY), main: buatMusik(MUSIK_MAIN) } : {};
let musikDiminta = null;              // musik yang seharusnya sedang diputar
const volumeMusik = () => Math.min(1, VOLUME_MUSIK * volume);

function fadeKe(a, target, ms, selesai) {
  clearInterval(a._fade);
  const awal = a.volume, total = Math.max(1, Math.round(ms / 30));
  let i = 0;
  a._fade = setInterval(() => {
    i++;
    a.volume = Math.min(1, Math.max(0, awal + (target - awal) * i / total));
    if (i >= total) { clearInterval(a._fade); if (selesai) selesai(); }
  }, 30);
}

function putarMusik(nama, dariAwal) {
  musikDiminta = nama;
  if (!bisaAudio || !SUARA_AKTIF) return;
  Object.keys(musik).forEach(k => {
    if (k !== nama) fadeKe(musik[k], 0, 500, () => musik[k].pause());
  });
  const a = musik[nama];
  clearInterval(a._fade);
  if (dariAwal) { try { a.currentTime = 0; } catch (e) {} }
  const masuk = () => fadeKe(a, volumeMusik(), 700);
  const p = a.play();
  if (p && p.then) p.then(masuk).catch(() => {});   // gagal = belum ada klik / file belum ada
  else masuk();
}

function hentikanMusik(ms) {
  musikDiminta = null;
  Object.values(musik).forEach(a => fadeKe(a, 0, ms, () => a.pause()));
}

// browser baru mengizinkan suara setelah klik/tombol pertama
['pointerdown', 'keydown'].forEach(ev =>
  document.addEventListener(ev, () => { if (musikDiminta) putarMusik(musikDiminta); }, { once: true }));

/* ====== JUMPSCARE ====== */
function jalankanJumpscare() {
  sedangJumpscare = true;
  jumpscare.classList.add('hidden');
  void jumpscare.offsetWidth;       // restart animasi wajah
  jumpscare.classList.remove('hidden');
  mainkanTeriakan();

  timerJumpscare = setTimeout(() => {
    jumpscare.classList.add('hidden');
    sedangJumpscare = false;
    tampilkanGameOver();
  }, JUMPSCARE_DURASI);
}

/* ====== LOBBY: KSATRIA TERBANG YANG BISA DIPEGANG & DILEMPAR ====== */
const lobiDino = $('lobiDino'), lobiSkala = lobiDino.querySelector('.lobi-skala');
const lobiTip = $('lobiTip'), cahaya = $('cahayaKursor');
const LB = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, tAkhir: 0, miring: 0,
             pegang: false, px: 0, py: 0, dx: 0, dy: 0, jalan: false, siap: false, terakhir: 0 };
const lebarLayar = () => window.innerWidth || 800;
const tinggiLayar = () => window.innerHeight || 600;

// tujuan terbang acak: lebih sering di sisi kiri/kanan supaya tidak menutupi menu
function lobiTargetBaru() {
  const W = lebarLayar(), H = tinggiLayar();
  LB.tx = (Math.random() < 0.5 ? 0.08 + Math.random() * 0.17 : 0.75 + Math.random() * 0.17) * W;
  LB.ty = (0.15 + Math.random() * 0.65) * H;
  LB.tAkhir = performance.now() + 2500 + Math.random() * 2500;
}

function lobiMulai() {
  if (LB.jalan) return;
  LB.jalan = true;
  LB.terakhir = 0;
  if (!LB.siap) {
    LB.x = lebarLayar() * 0.8; LB.y = tinggiLayar() * 0.4;
    lobiTargetBaru();
    LB.siap = true;
  }
  requestAnimationFrame(lobiLoop);
}

function lobiLoop(now) {
  if (!diLobby) { LB.jalan = false; return; }    // berhenti sendiri saat game dimulai
  const dt = Math.min(2.5, (now - (LB.terakhir || now)) / 16.667);
  LB.terakhir = now;
  const W = lebarLayar(), H = tinggiLayar();
  const minX = 60, maxX = W - 60, minY = 70, maxY = H - 60;

  if (LB.pegang) {                               // mengikuti kursor / jari, dengan sedikit tertinggal
    const gx = Math.min(maxX, Math.max(minX, LB.px - LB.dx));
    const gy = Math.min(maxY, Math.max(minY, LB.py - LB.dy));
    const nx = LB.x + (gx - LB.x) * Math.min(1, 0.4 * dt);
    const ny = LB.y + (gy - LB.y) * Math.min(1, 0.4 * dt);
    LB.vx = (nx - LB.x) / dt;
    LB.vy = (ny - LB.y) / dt;
    LB.x = nx; LB.y = ny;
  } else {                                       // terbang melayang ke tujuan acak
    if (now > LB.tAkhir) lobiTargetBaru();
    LB.vx += (LB.tx - LB.x) * 0.0008 * dt;
    LB.vy += (LB.ty - LB.y) * 0.0008 * dt;
    const redam = Math.pow(0.985, dt);
    LB.vx *= redam; LB.vy *= redam;
    LB.x += LB.vx * dt;
    LB.y += LB.vy * dt;
    if (LB.x < minX) { LB.x = minX; LB.vx = Math.abs(LB.vx) * 0.7; }
    if (LB.x > maxX) { LB.x = maxX; LB.vx = -Math.abs(LB.vx) * 0.7; }
    if (LB.y < minY) { LB.y = minY; LB.vy = Math.abs(LB.vy) * 0.7; }
    if (LB.y > maxY) { LB.y = maxY; LB.vy = -Math.abs(LB.vy) * 0.7; }
  }

  // badan miring mengikuti arah gerak
  const sasaran = Math.max(-30, Math.min(30, LB.vx * 2.2));
  LB.miring += (sasaran - LB.miring) * Math.min(1, 0.12 * dt);
  const goyang = LB.pegang ? 0 : Math.sin(now / 380) * 7;

  lobiDino.style.transform = 'translate3d(' + (LB.x - 22) + 'px,' + (LB.y - 25 + goyang) + 'px,0)';
  lobiSkala.style.rotate = LB.miring + 'deg';
  requestAnimationFrame(lobiLoop);
}

lobiDino.addEventListener('pointerdown', e => {
  e.preventDefault();
  try { lobiDino.setPointerCapture(e.pointerId); } catch (err) {}
  LB.pegang = true;
  LB.px = e.clientX; LB.py = e.clientY;
  LB.dx = e.clientX - LB.x; LB.dy = e.clientY - LB.y;
  lobiDino.classList.add('digenggam');
  lobiTip.classList.add('hidden');
  suaraKlik(520, 760);
});
lobiDino.addEventListener('pointermove', e => {
  if (LB.pegang) { LB.px = e.clientX; LB.py = e.clientY; }
});
function lobiLepas() {
  if (!LB.pegang) return;
  LB.pegang = false;
  lobiDino.classList.remove('digenggam');
  const maks = 40;                               // batas kecepatan lemparan (px per frame)
  LB.vx = Math.max(-maks, Math.min(maks, LB.vx));
  LB.vy = Math.max(-maks, Math.min(maks, LB.vy));
  lobiTargetBaru();
  suaraKlik(760, 420);
}
lobiDino.addEventListener('pointerup', lobiLepas);
lobiDino.addEventListener('pointercancel', lobiLepas);
document.addEventListener('pointermove', e => {  // cahaya mengikuti kursor di lobby
  if (diLobby) cahaya.style.transform = 'translate3d(' + (e.clientX - 200) + 'px,' + (e.clientY - 200) + 'px,0)';
});

/* ====== LOBBY ====== */
function tampilPanel(nama) {
  Object.entries(panelLobby).forEach(([k, el]) => el.classList.toggle('hidden', k !== nama));
  const pertama = panelLobby[nama].querySelector('button, input');
  if (pertama) pertama.focus({ preventScroll: true });
}

function bukaLobby() {
  berjalan = false;
  cancelAnimationFrame(idLoop);
  clearTimeout(timerJumpscare);
  sedangJumpscare = false;
  jumpscare.classList.add('hidden');
  pesan.classList.add('hidden');
  akhiriTerbang();
  bersihkanSemua();
  intro = 0; kejar = false;
  resetKotak();
  game.classList.remove('bahaya');
  aturArah('kanan');
  diLobby = true;
  lobby.classList.remove('hidden');
  tampilPanel('menu');
  putarMusik('lobby');
  lobiMulai();
}

function mulaiDariLobby() {
  diLobby = false;
  lobby.classList.add('hidden');
  if (document.activeElement) document.activeElement.blur();
  mulai();
}

function aturVolume(persen) {
  volume = persen / 100;
  volumeTeks.textContent = Math.round(persen) + '%';
  try { localStorage.setItem('ksatriaVolume', String(persen)); } catch (e) {}
  if (bisaAudio && musikDiminta && musik[musikDiminta]) {   // volume musik ikut slider secara langsung
    const a = musik[musikDiminta];
    clearInterval(a._fade);
    a.volume = volumeMusik();
  }
}

$('kreditNama').textContent = KREDIT_NAMA;
$('kreditNim').textContent  = KREDIT_NIM;
try {
  const simpan = localStorage.getItem('ksatriaVolume');
  if (simpan !== null && !isNaN(+simpan)) sliderVolume.value = +simpan;
} catch (e) {}
aturVolume(+sliderVolume.value);

$('btnMulai').addEventListener('click', mulaiDariLobby);
$('btnOpsi').addEventListener('click', () => tampilPanel('opsi'));
$('btnKredit').addEventListener('click', () => tampilPanel('kredit'));
$('btnOpsiKembali').addEventListener('click', () => tampilPanel('menu'));
$('btnKreditKembali').addEventListener('click', () => tampilPanel('menu'));
sliderVolume.addEventListener('input', () => aturVolume(+sliderVolume.value));
sliderVolume.addEventListener('change', suaraLoncat);   // contoh suara saat slider dilepas

/* ====== KONTROL ====== */
document.addEventListener('keydown', e => {
  if (e.code === 'Escape') {
    if (diLobby) tampilPanel('menu');
    else bukaLobby();
    return;
  }

  if (diLobby) {                    // navigasi menu dengan panah atas/bawah
    if ((e.code === 'ArrowDown' || e.code === 'ArrowUp') && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      const panel = Object.values(panelLobby).find(p => !p.classList.contains('hidden'));
      const tombol = Array.from(panel.querySelectorAll('button'));
      const i = tombol.indexOf(document.activeElement);
      const geserIdx = e.code === 'ArrowDown' ? 1 : -1;
      tombol[(i + geserIdx + tombol.length) % tombol.length].focus();
    }
    return;
  }

  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    tekanNaik = true;
    if (!e.repeat) loncat();
  } else if (e.code === 'ArrowDown') {
    e.preventDefault();
    tekanTurun = true;
  }
});
document.addEventListener('keyup', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp') tekanNaik = false;
  if (e.code === 'ArrowDown') tekanTurun = false;
});
game.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  tekanNaik = true;
  loncat();
});
game.addEventListener('click', e => {
  if (e.target.id === 'btnMenu') bukaLobby();
});
window.addEventListener('pointerup', () => { tekanNaik = false; });
window.addEventListener('pointercancel', () => { tekanNaik = false; });

// mulai dari lobby
tampilPanel('menu');
putarMusik('lobby');
lobiMulai();
