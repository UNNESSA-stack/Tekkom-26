const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");


const H = 720;
const GROUND = 590;
let W = 1280, SC = 1, OFFY = 0, DPR = 1;


function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(vw * DPR);
  canvas.height = Math.round(vh * DPR);
  SC = Math.min(vh / H, vw / 960);
  W = vw / SC;
  OFFY = (vh - H * SC) / 2;
}
window.addEventListener("resize", resize);
resize();

/* ---------- konstanta ---------- */
const GRAVITY = 0.8;
const JUMP_POWER = -13;
const BASE_SPEED = 3.6;  // kecepatan awal (pelan)
const MAX_SPEED = 10;    // kecepatan maksimum
const ACCEL = 60;        // makin besar = percepatan makin lambat

const OUT = "#0b0418";   // warna garis tepi sprite
const HOT = "#ff3d71";


const IMAGES = { player: "", 
                              run: ["asets/karakter/arthur_run1.png" ,
                                    "asets/karakter/arthur_run2.png" ,
                                    "asets/karakter/arthur_run3.png"
],                                    jumpStart: "asets/karakter/arthur_jump1.png",
                                      air: "asets/karakter/arthur_jump2.png", 
                                      land: "",
                                      playerDead: "", 
                                      hero: "asets/karakter/arthur_lobby.png" };
const PLAYER_H = 70;    
const HERO_H = 760;      
const PIXEL_ART = true; 
const IMG = { run: [] };
function loadImg(src, done) {
  if (!src) return;
  const im = new Image();
  im.onload = () => done(im);
  im.onerror = () => console.warn("Gambar gagal dimuat: " + src + ". Memakai gambar bawaan.");
  im.src = src;
}
Object.keys(IMAGES).forEach((k) => {
  if (k === "run") IMAGES.run.forEach((src, i) => loadImg(src, (im) => { IMG.run[i] = im; }));
  else loadImg(IMAGES[k], (im) => { IMG[k] = im; });
});
// pilih gambar sesuai keadaan: berlari, mulai lompat, di udara, mendarat, atau mati
function playerImage(run, dead) {
  const rf = IMG.run.filter(Boolean), base = IMG.player || rf[0] || IMG.air;
  if (dead) return IMG.playerDead || base;
  if (!dino.onGround) return (dino.airT < 5 && IMG.jumpStart) || IMG.air || base;
  if (dino.landT > 0 && IMG.land) return IMG.land;
  if (run && rf.length) return rf[Math.floor(frame / Math.max(3, Math.round(24 / speed))) % rf.length];
  return base;
}
function drawSprite(im, cx, bottom, h) {
  const w = (h * im.width) / im.height;
  ctx.imageSmoothingEnabled = !PIXEL_ART;
  ctx.drawImage(im, Math.round(cx - w / 2), Math.round(bottom - h), Math.round(w), Math.round(h));
  ctx.imageSmoothingEnabled = false;
}


const FILES = { lobby:"audio/House_Building_Song.mp3", play:"audio/Heisenberg.mp3", night: "audio/unshaken.mp3", die: "" };
const Snd = (() => {
  let ac, master, tr = {}, mode = null, timer = null, nextT = 0, step = 0, on = true, vol = 0.8;
  try { const v = parseFloat(localStorage.getItem("dinoTrollVol")); if (!isNaN(v)) vol = v; } catch (e) {}
  const els = {};
  const f = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const D = { lobby: 60 / 72 / 2, play: 60 / 92 / 2, night: 60 / 104 / 2 };
  const CH = [{ b: [43, 50], a: [55, 59, 62] }, { b: [40, 47], a: [55, 59, 64] }, { b: [36, 43], a: [55, 60, 64] }, { b: [38, 45], a: [57, 62, 66] }];
  const MEL = [[0,0,71,3],[0,4,74,2],[0,6,71,2],[1,0,71,4],[1,4,67,4],[2,0,72,3],[2,4,71,2],[2,6,67,2],[3,0,69,4],[3,4,66,2],[3,6,69,2],[4,0,74,3],[4,4,71,2],[4,6,74,2],[5,0,76,4],[5,4,74,2],[5,6,71,2],[6,0,72,2],[6,2,74,2],[6,4,76,4],[7,0,74,8]];
  const CHL = [{ b: [45, 52], a: [57, 60, 64] }, { b: [41, 48], a: [57, 60, 65] }, { b: [48, 55], a: [55, 60, 64] }, { b: [43, 50], a: [55, 59, 62] }];
  const ML = [[0,0,76,4],[0,4,72,4],[1,0,69,4],[1,4,72,4],[2,0,67,6],[2,6,64,2],[3,0,62,4],[3,4,67,4],[4,0,76,3],[4,4,79,3],[5,0,77,4],[5,4,72,4],[6,0,76,6],[6,6,72,2],[7,0,71,8]];
  const NB = [40, 40, 36, 35];
  const NM = [[0,0,64,3],[0,4,67,2],[0,6,66,2],[1,0,64,4],[1,5,62,3],[2,0,67,3],[2,4,64,4],[3,0,66,2],[3,2,63,2],[3,4,59,4]];

  function note(type, fr, t, dur, v, dest, cut, glide) {
    const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter();
    o.type = type; l.type = "lowpass"; l.frequency.value = cut || 2500;
    if (glide) { o.frequency.setValueAtTime(fr * Math.pow(2, -glide / 12), t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.09); }
    else o.frequency.value = fr;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(l); l.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  function kick(t, dest, v) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.14);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.25);
  }
  function noise(t, dur, v, dest, hp) {
    const b = ac.createBuffer(1, (ac.sampleRate * dur) | 0, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; fl.type = hp ? "highpass" : "lowpass"; fl.frequency.value = hp || 300;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t);
  }
  function sched(m, s, t) {
    const d = D[m], bar = Math.floor(s / 8), k = s % 8, dest = tr[m];
    if (m === "play") { // folk akustik yang hangat
      const c = CH[bar % 4];
      if (k === 0 || k === 4) note("triangle", f(c.b[k / 4]), t, 1.4, 0.3, dest, 900);
      note("triangle", f(c.a[[0, 1, 2, 1, 0, 1, 2, 1][k]]), t, 1.1, k % 4 ? 0.12 : 0.17, dest, 2200);
      MEL.forEach(([b, st, n, len]) => { if (b === bar % 8 && st === k) note("sine", f(n), t, len * d, 0.1, dest, 3000); });
    } else if (m === "lobby") { // pelan dan luas, suasana padang pasir
      const c = CHL[bar % 4];
      if (k === 0 || k === 4) note("triangle", f(c.b[k / 4]), t, 2.2, 0.3, dest, 800);
      if (k % 2 === 0) note("triangle", f(c.a[[0, 1, 2, 1][k / 2]]), t, 1.8, 0.14, dest, 2000);
      ML.forEach(([b, st, n, len]) => { if (b === bar % 8 && st === k) note("sine", f(n), t, len * d, 0.09, dest, 3000); });
    } else { // gelap, tegang, gitar slide
      const r = NB[bar % 4];
      if ([0, 3, 4, 6].includes(k)) note("sawtooth", f(r), t, d * 1.6, 0.14, dest, 420);
      if (k === 0 || k === 4) kick(t, dest, 0.5);
      if (k % 2) noise(t, 0.04, 0.05, dest, 7000);
      if (k === 0) note("sawtooth", f(r + 12), t, d * 8, 0.035, dest, 500);
      NM.forEach(([b, st, n, len]) => { if (b === bar % 4 && st === k) note("sawtooth", f(n), t, len * d, 0.06, dest, 1800, 2); });
    }
  }
  function ensure() {
    if (ac) return true;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    ac = new C(); master = ac.createGain(); master.gain.value = on ? vol : 0; master.connect(ac.destination);
    const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain();
    dl.delayTime.value = 0.34; fb.gain.value = 0.3; wet.gain.value = 0.3;
    dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
    ["lobby", "play", "night"].forEach((n) => { tr[n] = ac.createGain(); tr[n].gain.value = 0; tr[n].connect(master); tr[n].connect(dl); });
    return true;
  }
  function tick() { while (nextT < ac.currentTime + 0.6) { sched(mode, step, nextT); nextT += D[mode]; step++; } }
  function stopAll(tc) {
    Object.values(els).forEach((e) => e.pause());
    if (ac) ["lobby", "play", "night"].forEach((n) => tr[n].gain.setTargetAtTime(0, ac.currentTime, tc));
    clearInterval(timer); timer = null; mode = null;
  }
  function music(m) {
    if (m === mode || !ensure()) return;
    if (ac.state === "suspended") ac.resume().catch(() => {});
    stopAll(mode ? 0.15 : 0.01); mode = m;
    if (FILES[m]) {
      const e = els[m] || (els[m] = Object.assign(new Audio(FILES[m]), { loop: true }));
      // kalau file gagal dimuat, otomatis pakai musik bawaan supaya tidak hening
      const fallback = () => {
        console.warn("File musik gagal dimuat: " + FILES[m] + ". Memakai musik bawaan.");
        FILES[m] = ""; delete els[m];
        if (mode === m) { mode = null; music(m); }
      };
      e.onerror = fallback;
      e.muted = !on; e.volume = vol; e.currentTime = 0;
      e.play().catch((err) => { if (err && err.name !== "NotAllowedError") fallback(); });
      return;
    }
    step = 0; nextT = ac.currentTime + 0.1;
    tr[m].gain.cancelScheduledValues(ac.currentTime); tr[m].gain.setTargetAtTime(1, ac.currentTime, 0.2);
    timer = setInterval(tick, 100); tick();
  }
  // perkiraan suara "kehilangan honor": dentuman rendah, detak, dan nada sumbang yang meluncur turun
  function death() {
    if (FILES.die) { const e = new Audio(FILES.die); e.muted = !on; e.play().catch(() => {}); return; }
    if (!ensure()) return;
    const t = ac.currentTime + 0.02;
    [0, 0.42].forEach((dt, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(95, t + dt); o.frequency.exponentialRampToValueAtTime(32, t + dt + 0.9);
      g.gain.setValueAtTime(i ? 0.6 : 0.95, t + dt); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 1.1);
      o.connect(g); g.connect(master); o.start(t + dt); o.stop(t + dt + 1.2);
    });
    [196, 207.65, 293.66, 98].forEach((fr) => {
      const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr / 2, t + 2.2);
      l.type = "lowpass"; l.frequency.setValueAtTime(1400, t); l.frequency.exponentialRampToValueAtTime(150, t + 2.2);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      o.connect(l); l.connect(g); g.connect(master); o.start(t); o.stop(t + 2.5);
    });
    noise(t, 0.9, 0.35, master, 0);
  }
  function toggle() {
    on = !on;
    if (ac) master.gain.value = on ? vol : 0;
    Object.values(els).forEach((e) => (e.muted = !on));
    return on;
  }
  function volume(v) {
    const nv = Math.min(1, Math.max(0, v));
    if (nv === vol) return;
    vol = nv;
    if (ac) master.gain.value = on ? vol : 0;
    Object.values(els).forEach((e) => (e.volume = vol));
    try { localStorage.setItem("dinoTrollVol", vol); } catch (e) {}
    if (on && ensure()) note("triangle", f(76), ac.currentTime, 0.2, 0.25, master, 2500); // bunyi contoh
  }
  // dipanggil di setiap interaksi: lanjutkan audio yang tadinya diblokir browser
  function unlock() {
    if (!ac) return;
    if (ac.state === "suspended") ac.resume().catch(() => {});
    const e = mode && els[mode];
    if (e && e.paused) e.play().catch(() => {});
  }
  const ready = () => !!ac && ac.state === "running" && !(mode && els[mode] && els[mode].paused);
  return { music, unlock, ready, stop: () => stopAll(0.1), death, toggle, volume, getVolume: () => vol, isOn: () => on, pause: (h) => { if (ac) h ? ac.suspend() : ac.resume(); } };
})();

const MSG = {
  cactus: "Tombol lompatnya ditekan, biar bisa lewat.",
  popup: "Kaktusnya tumbuh dari tanah. Cepat sekali panennya.",
  dash: "Kenapa kaktusnya ikut lari ya?",
  drop: "Awannya jatuh. Ramalan cuaca memang tidak bisa dipercaya.",
  tall: "Kaktus raksasa. Ini bisa dilewatin kok",
  hole: "Tanahnya ambruk. Tanah juga punya perasaan.",
  cloud: "Awan itu padat. Siapa sangka awan bisa membunuh?",
};

/* ---------- state ---------- */
const dino = { x: 100, y: GROUND - 40, w: 40, h: 40, vy: 0, vx: 0, rot: 0, spin: 0, airT: 0, landT: 0, onGround: true, falling: false };

let obstacles = [], holes = [], blocks = [];
let speed = BASE_SPEED;
let score = 0;
let started = false;
let gameOver = false;
let spawnTimer = 1;
let frame = 0;
let deadAt = 0;
let deaths = 0;
let best = 0;
let deathMsg = "";
let lastType = "";
let groundX = 0, farX = 0, nearX = 0;
let themeK = 0, bannerUntil = 0, shakeUntil = 0;

try { best = Number(localStorage.getItem("dinoTrollBest")) || 0; } catch (e) {}

const stars = Array.from({ length: 90 }, () => ({ fx: Math.random(), fy: Math.random(), ph: Math.random() * 6 }));
const clouds = Array.from({ length: 8 }, () => ({
  x: Math.random() * W, fy: Math.random(), w: 50 + Math.random() * 50, s: 0.15 + Math.random() * 0.25,
}));

/* ---------- layar penuh ---------- */
function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    if (p && p.catch) p.catch(() => {});
  }
}

/* ---------- input ---------- */
function startGame() { started = true; resetGame(); Snd.music("play"); }
function goLobby() { Snd.stop(); Snd.music("lobby"); resetGame(); started = false; menu.screen = "main"; menu.sel = 0; }

function jump() {
  if (!started) return startGame();
  if (gameOver) {
    if (frame - deadAt > 50) { resetGame(); Snd.music("play"); }
    return;
  }
  if (dino.onGround && !dino.falling) {
    dino.vy = JUMP_POWER;
    dino.onGround = false;
    dino.airT = 0;
  }
}

document.addEventListener("visibilitychange", () => Snd.pause(document.hidden));

/* ---------- menu lobby ---------- */
const menu = { screen: "main", sel: 0, drag: false };
const MAIN = ["MULAI", "OPSI", "LAYAR PENUH"];
const OPTS = ["VOLUME", "SUARA", "LAYAR PENUH", "KEMBALI"];
const MY0 = 440, MDY = 42;
// kolom kiri lobby: kotak judul dan menu berada di tengah kolom ini
const lobbyBox = () => { const w = Math.min(W * 0.46, 680), x = W * 0.035; return { x, w, cx: x + w / 2 }; };
const menuX = () => lobbyBox().cx;
const menuItems = () => (menu.screen === "main" ? MAIN : OPTS);

function itemAt(lx, ly) {
  if (Math.abs(lx - menuX()) > 230) return -1;
  const r = ly - (MY0 - 30), i = Math.floor(r / MDY);
  return r >= 0 && i < menuItems().length && r - i * MDY < 38 ? i : -1;
}
function setVolFrom(lx) { Snd.volume(Math.round(Math.min(1, Math.max(0, (lx - (menuX() - 10)) / 220)) * 20) / 20); }

function activate(i) {
  if (menu.screen === "main") {
    if (i === 0) startGame();
    else if (i === 1) { menu.screen = "options"; menu.sel = 0; }
    else toggleFullscreen();
  } else if (i === 1) Snd.toggle();
  else if (i === 2) toggleFullscreen();
  else if (i === 3) { menu.screen = "main"; menu.sel = 1; }
}

function lobbyKey(e) {
  const n = menuItems().length, opt = menu.screen === "options";
  if (e.code === "ArrowDown") menu.sel = (menu.sel + 1) % n;
  else if (e.code === "ArrowUp") menu.sel = (menu.sel + n - 1) % n;
  else if (e.code === "Space" || e.code === "Enter") activate(menu.sel);
  else if (opt && (e.code === "ArrowLeft" || e.code === "ArrowRight")) {
    if (menu.sel === 0) Snd.volume(Math.round((Snd.getVolume() + (e.code === "ArrowLeft" ? -0.1 : 0.1)) * 10) / 10);
    else if (menu.sel === 1) Snd.toggle();
  } else if (opt && e.code === "Escape") { menu.screen = "main"; menu.sel = 1; }
}

document.addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter"].includes(e.code)) e.preventDefault();
  if (!started) return lobbyKey(e);
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "Enter") jump();
  else if (e.code === "KeyF") toggleFullscreen();
  else if (e.code === "KeyM") Snd.toggle();
  else if (e.code === "Escape" && gameOver) goLobby();
});

const toLogical = (e) => [e.clientX / SC, (e.clientY - OFFY) / SC];
canvas.addEventListener("pointerdown", (e) => {
  if (started) return jump();
  const [lx, ly] = toLogical(e), i = itemAt(lx, ly);
  if (i < 0) return;
  menu.sel = i;
  if (menu.screen === "options" && i === 0) { menu.drag = true; setVolFrom(lx); } else activate(i);
});
canvas.addEventListener("pointermove", (e) => {
  if (started) return;
  const [lx, ly] = toLogical(e);
  if (menu.drag) setVolFrom(lx);
  else { const i = itemAt(lx, ly); if (i >= 0) menu.sel = i; }
});
window.addEventListener("pointerup", () => { menu.drag = false; });
// coba putar musik lobby langsung saat halaman dibuka; kalau diblokir browser,
// musik otomatis menyala pada interaksi pertama apa pun (klik, ketuk, atau tombol)
["pointerdown", "keydown", "touchstart", "mousemove"].forEach((ev) =>
  window.addEventListener(ev, () => { Snd.unlock(); if (!started) Snd.music("lobby"); }, { passive: true })
);
Snd.music("lobby");

/* ---------- util ---------- */
function hit(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}

function die(msg, knock = true) {
  if (gameOver) return;
  gameOver = true;
  deadAt = frame;
  deaths++;
  deathMsg = msg;
  if (knock) { // dino terpental ke belakang sambil berputar, lalu jatuh keluar peta
    dino.vy = -12; dino.vx = -3; dino.spin = -0.28; dino.onGround = false;
    shakeUntil = frame + 14;
  }
  Snd.stop();
  Snd.death();
  if (Math.floor(score) > best) {
    best = Math.floor(score);
    try { localStorage.setItem("dinoTrollBest", best); } catch (e) {}
  }
}

function updateDeadDino() {
  dino.vy += GRAVITY;
  dino.y += dino.vy;
  dino.x += dino.vx;
  dino.rot += dino.spin;
}

function holeUnderDino() {
  const cx = dino.x + dino.w / 2;
  return holes.some((h) => h.state === "open" && cx > h.x + 4 && cx < h.x + h.w - 4);
}

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") + ")";
}

/* ---------- dino ---------- */
function updateDino() {
  const wasOnGround = dino.onGround;
  if (!wasOnGround) dino.airT++;
  if (dino.landT > 0) dino.landT--;
  dino.vy += GRAVITY;
  dino.y += dino.vy;

  // awan padat: begitu tersentuh, awan terungkap dan player langsung mati
  blocks.forEach((b) => {
    if (hit(dino, b)) {
      b.flash = 14;
      b.revealed = true;
      die(MSG.cloud);
    }
  });

  if (!dino.falling && dino.y >= GROUND - dino.h) {
    if (holeUnderDino()) {
      dino.falling = true;
      dino.onGround = false;
      die(MSG.hole, false);
    } else {
      dino.y = GROUND - dino.h;
      dino.vy = 0;
      dino.onGround = true;
      if (!wasOnGround) dino.landT = 9; // baru mendarat
    }
  }

}

/* ---------- spawn & jebakan ---------- */
function pickType() {
  if (score < 40) return "cactus"; // awal game aman dulu, biar player percaya
  if (Math.random() < 0.3) return "cactus";
  const pool = ["popup", "dash", "drop", "block", "collapse", "tall"].filter((t) => t !== lastType);
  return pool[Math.floor(Math.random() * pool.length)];
}

function spawn() {
  const type = pickType();
  lastType = type;
  const x = W + 10;
  const h = 30 + Math.random() * 30;

  if (type === "cactus") {
    obstacles.push({ type, x, y: GROUND - h, w: 20, h });
  } else if (type === "popup") {
    obstacles.push({ type, x, y: GROUND, w: 22, h, targetY: GROUND, rising: false, hh: h });
    const o = obstacles[obstacles.length - 1];
    o.targetY = GROUND - h;
  } else if (type === "dash") {
    obstacles.push({ type, x, y: GROUND - h, w: 20, h, extra: 0 });
  } else if (type === "drop") {
    obstacles.push({ type, x, y: GROUND - 230, w: 26, h: 50, vy: 0, falling: false });
  } else if (type === "block") {
    // kaktus palsu (tembus) + awan padat di atasnya
    obstacles.push({ type: "fake", x, y: GROUND - 40, w: 20, h: 40 });
    blocks.push({ x: x - 20, y: GROUND - 125, w: 60, h: 26, flash: 0, revealed: false });
  } else if (type === "collapse") {
    holes.push({ x, w: Math.round(40 + speed * 4.5), state: "solid", t: 0 });
  } else if (type === "tall") {
    // terlalu tinggi untuk dilompati, bagian bawahnya tembus
    obstacles.push({ type, x, y: GROUND - 340, w: 26, h: 285 });
  }
}

function updateObstacles() {
  spawnTimer--;
  if (spawnTimer <= 0) {
    spawn();
    spawnTimer = (60 + Math.random() * 60) * (6 / speed); // jarak antar rintangan tetap dalam piksel
  }

  obstacles.forEach((o) => {
    o.x -= speed + (o.extra || 0);
    const gap = o.x - (dino.x + dino.w);

    if (o.type === "popup") {
      if (!o.rising && gap < 16 * speed + 20 && gap > 0) o.rising = true;
      if (o.rising) o.y = Math.max(o.targetY, o.y - 14);
    }
    if (o.type === "dash" && !o.extra && !dino.onGround && gap < 200 && gap > 0) {
      o.extra = 4 + speed * 0.4;
    }
    if (o.type === "drop") {
      if (!o.falling && gap < 15 * speed + 25 && gap > -10) o.falling = true;
      if (o.falling && o.y < GROUND - o.h) {
        o.vy += 1.2;
        o.y = Math.min(GROUND - o.h, o.y + o.vy);
      }
    }
  });

  holes.forEach((h) => {
    h.x -= speed;
    const gap = h.x - (dino.x + dino.w);
    if (h.state === "solid" && gap < 12 * speed + 20 && gap > -h.w) {
      h.state = "shake";
      h.t = 14;
    } else if (h.state === "shake" && --h.t <= 0) {
      h.state = "open";
    }
  });

  blocks.forEach((b) => {
    b.x -= speed;
    if (b.flash > 0) b.flash--;
  });

  obstacles = obstacles.filter((o) => o.x + o.w + 20 > 0);
  holes = holes.filter((h) => h.x + h.w > 0);
  blocks = blocks.filter((b) => b.x + b.w > 0);

  if (!dino.falling) {
    // kaktus palsu ("fake") tidak punya tabrakan
    const o = obstacles.find((o) => o.type !== "fake" && hit(dino, o));
    if (o) die(MSG[o.type]);
  }
}

function updateScore() {
  score += 0.1;
  // pelan di awal, makin lama makin cepat
  speed = Math.min(MAX_SPEED, BASE_SPEED + score / ACCEL);
  // ganti tema tiap kelipatan 200: siang, senja, malam, lalu ulang
  const k = Math.floor(score / 200);
  if (k !== themeK) {
    themeK = k;
    bannerUntil = frame + 150;
    Snd.music(k % 3 === 2 ? "night" : "play");
  }
  if (!bbDone && score >= 176) { bbDone = true; bb = { x: W + 60 }; } // easter egg
  if (!fcDone && score >= 300) { fcDone = true; fc = { x: W + 60 }; } // easter egg
}

function updateBackground() {
  groundX = (groundX + speed) % 70;
  farX += speed * 0.12;
  nearX += speed * 0.3;
  if (bb) { bb.x -= speed; if (bb.x < -420) bb = null; }
  if (fc) { fc.x -= speed; if (fc.x < -420) fc = null; }
  clouds.forEach((c) => {
    c.x -= speed * c.s;
    if (c.x + c.w < 0) { c.x = W + Math.random() * 120; c.fy = Math.random(); }
  });
}

/* ---------- gambar: latar ---------- */
const DAY = { skyTop: "#4aa8ff", skyMid: "#8fd3ff", skyBot: "#d4efff", sun: "#fff3a0", sunY: 0.2, starA: 0, far: "#c98a6b", near: "#a5614a", cloud: "#ffffff", cloud2: "#ffffff", edge: "#f2c46d", gBody: "#d9a060", gDeep: "#b57a45", gTex: "#e8b878", hud: "#1d1236", hudSh: "#ffffff" };
const DUSK = { skyTop: "#3a2a8c", skyMid: "#c0467f", skyBot: "#ffa05a", sun: "#ffd166", sunY: 0.5, starA: 0.15, far: "#7a3a8f", near: "#4a2270", cloud: "#ffc2a0", cloud2: "#ffd9c4", edge: "#ff9d5c", gBody: "#4a2468", gDeep: "#321849", gTex: "#6a3a8c", hud: "#ffffff", hudSh: "#0a0418" };
const NIGHT = { skyTop: "#070817", skyMid: "#2a1a5e", skyBot: "#6a2f8f", sun: "#e8e6ff", sunY: 0.3, starA: 1, far: "#2a1650", near: "#1a0d3a", cloud: "#6a4fa0", cloud2: "#8a70c0", edge: "#8a6bd0", gBody: "#2a1650", gDeep: "#1a0d3a", gTex: "#3f2b78", hud: "#ffffff", hudSh: "#0a0418" };
const LOBBY = Object.assign({}, DUSK, { edge: "#8a0c14", gBody: "#3a0006", gDeep: "#240004", gTex: "#5a0a12" });
const THEMES = [DAY, DUSK, NIGHT];
const THEME_NAMES = ["SIANG", "SENJA", "MALAM"];

function blend(A, B, t) {
  const o = {};
  for (const k in A) o[k] = typeof A[k] === "number" ? A[k] + (B[k] - A[k]) * t : mix(A[k], B[k], t);
  return o;
}

// tema berganti tiap skor kelipatan 200, dengan transisi halus sekitar 2 detik
function currentPalette() {
  const k = Math.floor(score / 200), cur = THEMES[k % 3];
  return blend(k ? THEMES[(k + 2) % 3] : cur, cur, k ? Math.min(1, (score - 200 * k) / 15) : 1);
}

function tri(x, p) {
  const m = (((x % p) + p) % p) / p;
  return 1 - Math.abs(m * 2 - 1);
}

function drawMountains(off, base, amp, color, p1, p2) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  for (let x = 0; x <= W + 8; x += 8) {
    const y = base - amp * (0.65 * tri(x + off, p1) + 0.35 * tri(x + off, p2));
    ctx.lineTo(x, Math.round(y));
  }
  ctx.lineTo(W + 8, GROUND);
  ctx.closePath();
  ctx.fill();
}

const MESAS = [[80, 260, 170], [520, 190, 230], [900, 300, 130]];
function drawMesas(off, color, k) {
  ctx.fillStyle = color;
  for (let r = -1; r < 3; r++) MESAS.forEach(([mx, mw, mh]) => {
    const x = (mx + r * 1400) * k - (off % (1400 * k)), w = mw * k, h = mh * k;
    if (x > W || x + w < 0) return;
    ctx.beginPath();
    ctx.moveTo(x, GROUND); ctx.lineTo(x + w * 0.1, GROUND - h); ctx.lineTo(x + w * 0.9, GROUND - h); ctx.lineTo(x + w, GROUND);
    ctx.fill();
    ctx.fillRect(x + w * 0.3, GROUND - h - 14, w * 0.35, 14);
  });
}

function cloudShape(x, y, w) {
  ctx.fillRect(x, y + 12, w, 14);
  ctx.fillRect(x + w * 0.14, y + 3, w * 0.4, 14);
  ctx.fillRect(x + w * 0.5, y + 8, w * 0.34, 12);
}

function drawBackground(P, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, P.skyTop); g.addColorStop(0.6, P.skyMid); g.addColorStop(1, P.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (P.starA > 0.02) {
    ctx.fillStyle = "#fff";
    stars.forEach((s) => {
      ctx.globalAlpha = P.starA * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(frame / 25 + s.ph)));
      ctx.fillRect(Math.round(s.fx * W), Math.round(s.fy * GROUND * 0.6), 2, 2);
    });
    ctx.globalAlpha = 1;
  }

  // matahari / bulan
  const sx = W * 0.72, sy = GROUND * P.sunY, R = o.sunR || 64;
  ctx.fillStyle = P.sun;
  ctx.globalAlpha = 0.25;
  ctx.beginPath(); ctx.arc(sx, sy, R * 1.45, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(sx, sy, R, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = P.cloud;
  ctx.globalAlpha = 0.8;
  clouds.forEach((c) => cloudShape(Math.round(c.x), Math.round(40 + c.fy * GROUND * 0.5), c.w));
  ctx.globalAlpha = 1;

  if (o.mesas) {
    drawMesas(farX, P.far, 0.9);
    drawMesas(nearX, P.near, 1.25);
  } else {
    drawMountains(farX, GROUND - 20, 190, P.far, 420, 143);
    drawMountains(nearX, GROUND, 120, P.near, 260, 89);
  }
}

function drawGround(P) {
  ctx.fillStyle = P.gBody;
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = P.gDeep;
  ctx.fillRect(0, GROUND + 44, W, H - GROUND - 44);
  ctx.fillStyle = P.edge;
  ctx.fillRect(0, GROUND, W, 4);

  ctx.fillStyle = P.gTex;
  for (let x = -groundX; x < W; x += 70) {
    ctx.fillRect(x, GROUND + 14, 12, 3);
    ctx.fillRect(x + 36, GROUND + 28, 6, 3);
    ctx.fillRect(x + 18, GROUND + 58, 16, 3);
    ctx.fillRect(x + 50, GROUND + 90, 10, 3);
  }

  holes.forEach((h) => {
    if (h.state === "solid") {
      ctx.fillStyle = "#2a1040";
      ctx.fillRect(h.x + h.w / 2, GROUND + 5, 2, 6); // retakan kecil sebagai petunjuk
    } else if (h.state === "shake") {
      ctx.fillStyle = P.gBody;
      ctx.fillRect(h.x, GROUND + (frame % 4 < 2 ? 3 : -2), h.w, 12);
      ctx.fillStyle = "#2a1040";
      ctx.fillRect(h.x + h.w * 0.3, GROUND + 4, 2, 10);
      ctx.fillRect(h.x + h.w * 0.65, GROUND + 6, 2, 12);
    } else {
      ctx.fillStyle = "#10051a";
      ctx.fillRect(h.x, GROUND, h.w, H - GROUND);
      ctx.fillStyle = P.edge;
      ctx.fillRect(h.x - 3, GROUND, 3, 10);
      ctx.fillRect(h.x + h.w, GROUND, 3, 10);
    }
  });
}

/* ---------- easter egg: papan reklame "Better Call Aji" (muncul di skor 176) ---------- */
let bb = null, bbDone = false;
const BULB = ["#ff2e4d", "#ffd23f", "#2fa8ff", "#ffffff", "#3ddc84"];

// hanya hiasan latar: tidak punya hitbox dan digambar di belakang rintangan & dino
function drawBillboard() {
  if (!bb) return;
  const K = 3; // skala papan (3x lebih besar)
  ctx.save();
  ctx.translate(Math.round(bb.x), GROUND);
  ctx.scale(K, K);
  const x = 0, w = 108, h = 34, y = -50; // koordinat lokal: y = 0 adalah permukaan tanah
  ctx.fillStyle = "#2b2b33";
  ctx.fillRect(x + 16, y + h, 6, -(y + h));
  ctx.fillRect(x + w - 22, y + h, 6, -(y + h));
  ctx.fillStyle = OUT;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = "#14337a";
  ctx.fillRect(x, y, w, h);
  label("BETTER CALL", x + w / 2, y + 15, 7, "#ffffff", "center", "#14337a");
  label("AJI!", x + w / 2, y + 28, 11, "#ffd23f", "center", "#d7263d");

  // lampu warna-warni berkejaran di sepanjang tepi papan
  let i = 0;
  const bulb = (bx, by) => {
    const on = (i + (frame >> 4)) % 3 !== 0, c = BULB[(i + (frame >> 3)) % BULB.length];
    i++;
    if (on) { ctx.fillStyle = c; ctx.globalAlpha = 0.35; ctx.fillRect(bx - 2, by - 2, 7, 7); ctx.globalAlpha = 1; }
    ctx.fillStyle = on ? c : "#3a3a55";
    ctx.fillRect(bx, by, 3, 3);
  };
  for (let px = 2; px <= w - 5; px += 8) bulb(x + px, y + 1);
  for (let py = 9; py <= h - 10; py += 8) bulb(x + w - 4, y + py);
  for (let px = w - 5; px >= 2; px -= 8) bulb(x + px, y + h - 4);
  for (let py = h - 10; py >= 9; py -= 8) bulb(x + 1, y + py);
  ctx.restore();
}

/* ---------- easter egg: papan "Fight Club" (muncul di skor 300) ---------- */
let fc = null, fcDone = false;

// hiasan latar bergaya film Fight Club: beton kotor, sabun pink, lampu neon yang berkedip,
// dan tanda "cigarette burn" di pojok. Tidak punya hitbox.
function drawFightClub() {
  if (!fc) return;
  ctx.save();
  ctx.translate(Math.round(fc.x), GROUND);
  ctx.scale(3, 3); // ukuran sama dengan papan Better Call Aji
  const x = 0, w = 108, h = 34, y = -50;
  const BG = "#2d302b", PAPER = "#e8e4d0";

  ctx.fillStyle = "#5a3d2b"; // tiang berkarat
  ctx.fillRect(x + 16, y + h, 6, -(y + h));
  ctx.fillRect(x + w - 22, y + h, 6, -(y + h));
  ctx.fillStyle = OUT;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = BG;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#6b6f63";
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y, 1, h);

  // noda dan kotoran
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? "#1f211d" : "#3b3e37";
    ctx.fillRect(x + 2 + ((i * 37) % 102), y + 2 + ((i * 17) % 30), i % 3 ? 1 : 2, i % 4 ? 1 : 2);
  }
  ctx.fillStyle = "#1f211d";
  ctx.fillRect(x + 86, y, 3, 15);
  ctx.fillRect(x + 22, y + 24, 2, 10);

  // sabun pink
  ctx.fillStyle = OUT;
  ctx.fillRect(x + 5, y + 7, 28, 18);
  ctx.fillStyle = "#f29ab4";
  ctx.fillRect(x + 6, y + 8, 26, 16);
  ctx.fillStyle = "#ffd0de";
  ctx.fillRect(x + 6, y + 8, 26, 2);
  ctx.fillRect(x + 6, y + 8, 2, 16);
  ctx.fillStyle = "#c46f8c";
  ctx.fillRect(x + 6, y + 22, 26, 2);
  ctx.fillRect(x + 30, y + 8, 2, 16);
  ctx.fillRect(x + 12, y + 14, 14, 1);
  ctx.fillRect(x + 14, y + 17, 10, 1);

  label("FIGHT", x + 70, y + 13, 10, PAPER, "center", BG);
  label("CLUB", x + 70, y + 24, 10, PAPER, "center", BG);
  label("1ST RULE: SHHH", x + 54, y + 31, 5, "#a9a58f", "center", BG);

  // goresan seperti cetakan film yang rusak
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = BG;
  ctx.fillRect(x + 52, y + 4, 1, 11);
  ctx.fillRect(x + 60, y + 16, 14, 1);
  ctx.fillRect(x + 84, y + 13, 1, 10);
  ctx.fillRect(x + 76, y + 6, 9, 1);
  ctx.globalAlpha = 1;

  // lampu neon yang berkedip
  const t = frame % 90, lit = t >= 3 && !(t >= 10 && t < 13);
  ctx.fillStyle = "#14161a";
  ctx.fillRect(x + 53, y - 12, 2, 10);
  ctx.fillRect(x + 46, y - 14, 16, 4);
  if (lit) {
    ctx.fillStyle = "#d8e48a";
    ctx.fillRect(x + 49, y - 10, 10, 2);
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.moveTo(x + 48, y - 8); ctx.lineTo(x + 60, y - 8); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = "#000";
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
  }

  // tanda "cigarette burn" di pojok kanan atas
  if (frame % 240 < 6) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(x + w - 10, y + 3, 5, 5);
    ctx.fillStyle = BG;
    ctx.fillRect(x + w - 9, y + 4, 3, 3);
  }
  ctx.restore();
}

/* ---------- gambar: karakter & rintangan ---------- */
function drawParts(parts) {
  ctx.fillStyle = OUT;
  parts.forEach(([x, y, w, h]) => ctx.fillRect(x - 2, y - 2, w + 4, h + 4));
  parts.forEach(([x, y, w, h, c]) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); });
}

function drawDinoAt(x, y, run, dead) {
  const pim = playerImage(run, dead);
  if (pim) { // pakai gambar buatan sendiri
    const bob = run && !IMG.run.some(Boolean) ? Math.abs(Math.sin(frame / 4)) * 2 : 0; // memantul kecil jika tanpa gambar lari
    drawSprite(pim, x + 20, y + 40 - bob, PLAYER_H);
    return;
  }
  const C = "#5ee6ff", B = "#e8fdff", D = "#2fb4d6", SP = "#ffd23f";
  const step = Math.floor(frame / 5) % 2;
  const l1 = run ? (step ? 10 : 6) : 9;
  const l2 = run ? (step ? 6 : 10) : 9;

  drawParts([
    [x + 8, y + 30, 8, l1, D],
    [x + 20, y + 30, 8, l2, D],
    [x, y + 16, 10, 8, C],
    [x + 4, y + 14, 26, 18, C],
    [x + 10, y + 22, 16, 9, B],
    [x + 22, y + 6, 10, 12, C],
    [x + 24, y, 16, 16, C],
    [x + 32, y + 10, 8, 4, "#ff7aa8"],
    [x + 8, y + 8, 5, 6, SP],
    [x + 15, y + 7, 5, 7, SP],
    [x + 22, y + 15, 12, 5, "#d7263d"],   // bandana merah
    [x + 20, y - 1, 26, 4, "#7a4a1e"],    // topi koboi
    [x + 25, y - 9, 15, 9, "#8b5a2b"],
    [x + 25, y - 3, 15, 3, "#d7263d"],
  ]);

  ctx.fillStyle = dead ? HOT : "#fff";
  ctx.fillRect(x + 30, y + 3, 6, 7);
  if (!dead) { ctx.fillStyle = OUT; ctx.fillRect(x + 33, y + 4, 3, 5); }
}

function drawDino() {
  ctx.save();
  if (dino.rot) { // berputar saat terpental
    ctx.translate(dino.x + 20, dino.y + 20);
    ctx.rotate(dino.rot);
    ctx.translate(-(dino.x + 20), -(dino.y + 20));
  }
  drawDinoAt(dino.x, dino.y, dino.onGround && !gameOver && started, gameOver || dino.falling);
  ctx.restore();
}

function drawCactus(o, fake) {
  const h = o.h;
  // kaktus palsu: warna sedikit lebih kebiruan dan agak transparan, bedanya tipis saja
  const fill = fake ? "#3ccfa0" : "#2fcf7a";
  const hi = fake ? "#8dffd0" : "#7dffb0";
  const sh = fake ? "#27a384" : "#1ea060";
  if (fake) ctx.globalAlpha = 0.86;
  drawParts([
    [o.x, o.y, o.w, h, fill],
    [o.x - 8, o.y + h * 0.4, 10, 6, fill],
    [o.x - 8, o.y + h * 0.2, 6, h * 0.25, fill],
    [o.x + o.w - 2, o.y + h * 0.55, 10, 6, fill],
    [o.x + o.w + 4, o.y + h * 0.3, 6, h * 0.3, fill],
  ]);
  ctx.fillStyle = hi;
  ctx.fillRect(o.x + 3, o.y + 3, 4, h - 6);
  ctx.fillStyle = sh;
  ctx.fillRect(o.x + o.w - 5, o.y + 3, 3, h - 6);
  ctx.globalAlpha = 1;
}

function drawTall(o) {
  const { x, y, w, h } = o;
  const G = "#2fcf7a";
  const vh = GROUND - y; // tampilan sampai tanah, sama persis seperti kaktus biasa

  drawParts([
    [x, y, w, vh, G],
    [x - 16, y + h * 0.45, 18, 8, G],
    [x - 16, y + h * 0.45 - 46, 8, 54, G],
    [x + w - 2, y + h * 0.62, 18, 8, G],
    [x + w + 8, y + h * 0.62 - 56, 8, 64, G],
  ]);
  ctx.fillStyle = "#7dffb0";
  ctx.fillRect(x + 4, y + 4, 5, vh - 8);
  ctx.fillStyle = "#1ea060";
  ctx.fillRect(x + w - 7, y + 4, 3, vh - 8);
}

function drawObstacles(P) {
  // popup dipotong di garis tanah supaya terlihat muncul dari bawah
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, GROUND);
  ctx.clip();
  obstacles.forEach((o) => {
    if (o.type === "drop") return;
    if (o.type === "tall") drawTall(o);
    else drawCactus(o, o.type === "fake");
  });
  ctx.restore();

  // awan yang jatuh: tampilannya sama dengan awan padat (hitbox tidak berubah)
  obstacles.forEach((o) => {
    if (o.type !== "drop") return;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = P.cloud2;
    cloudShape(Math.round(o.x + o.w / 2 - 30), Math.round(o.y + (o.h - 26) / 2), 60);
    ctx.globalAlpha = 1;
  });

  // awan padat: sama seperti awan latar, hanya sedikit lebih pekat
  blocks.forEach((b) => {
    if (!b.revealed) return; // sebelum disentuh, awan ini tidak terlihat sama sekali
    const jig = b.flash > 0 ? (b.flash % 4 < 2 ? 2 : -2) : 0;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = b.flash > 0 ? "#ffffff" : P.cloud2;
    cloudShape(Math.round(b.x), Math.round(b.y + jig), b.w);
    ctx.globalAlpha = 1;
  });
}

/* ---------- gambar: teks & HUD ---------- */
function label(str, x, y, size, color, align, sh, font) {
  ctx.font = size + "px " + (font || "'Press Start 2P', monospace");
  ctx.textAlign = align;
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = sh || "#0a0418";
  ctx.fillText(str, x + 2, y + 2);
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrap(str, maxW, size) {
  ctx.font = size + "px 'Press Start 2P', monospace";
  const lines = [];
  let line = "";
  str.split(" ").forEach((w) => {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  });
  lines.push(line);
  return lines;
}

function drawHud(P) {
  const pad = (n) => String(n).padStart(5, "0");
  label("HI " + pad(best) + "  " + pad(Math.floor(score)), W - 30, 46, 18, P.hud, "right", P.hudSh);
  label("Gagal: " + deaths, 30, 46, 18, HOT, "left", P.hudSh);
  if (frame < bannerUntil) { // nama tema muncul sebentar saat berganti
    ctx.globalAlpha = Math.min(1, (bannerUntil - frame) / 40);
    label(THEME_NAMES[themeK % 3], W / 2, 130, 34, P.hud, "center", P.hudSh);
    ctx.globalAlpha = 1;
  }
}

function drawGameOver() {
  const dt = frame - deadAt - 40; // muncul setelah animasi terpental
  if (dt <= 0) return;
  ctx.globalAlpha = Math.min(1, dt / 20);
  ctx.fillStyle = "rgba(10,4,24,0.55)";
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  let y = 230;
  label("GAME OVER", cx, y, 44, HOT, "center");
  y += 64;
  wrap(deathMsg, W - 200, 16).forEach((l) => { label(l, cx, y, 16, "#fff", "center"); y += 32; });
  if (dt > 30) label("Spasi / ketuk: coba lagi    Esc: lobby", cx, y + 30, 13, "#ffd23f", "center");
  ctx.globalAlpha = 1;
}

/* ---------- lobby ---------- */
// lingkaran dengan tepi kasar seperti cipratan cat
function roughCircle(cx, cy, r, jit, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const n = Math.sin(a * 7 + seed) * 0.5 + Math.sin(a * 17 + seed * 2) * 0.35 + Math.sin(a * 31 + seed * 3) * 0.15;
    const rr = r + jit * n;
    ctx[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function pine(x, base, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 3, base - h * 0.25, 6, h * 0.25);
  for (let i = 0; i < 4; i++) {
    const w = h * 0.3 * (1 - i * 0.18), y = base - h * (0.2 + i * 0.2);
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); ctx.lineTo(x, y - h * 0.28); ctx.fill();
  }
}

// persegi panjang bertepi kasar seperti cap/cat
function jagged(x, y, w, h, j, seed, color) {
  const pts = [], step = 14;
  for (let t = 0; t <= w; t += step) pts.push([x + t, y]);
  for (let t = 0; t <= h; t += step) pts.push([x + w, y + t]);
  for (let t = w; t >= 0; t -= step) pts.push([x + t, y + h]);
  for (let t = h; t >= 0; t -= step) pts.push([x, y + t]);
  const rnd = (i) => { const n = Math.sin(i * 12.9898 + seed) * 43758.5453; return (n - Math.floor(n) - 0.5) * 2 * j; };
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([px, py], i) => ctx[i ? "lineTo" : "moveTo"](px + rnd(i), py + rnd(i + 99)));
  ctx.closePath();
  ctx.fill();
}

function star(cx, cy, R, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.45 : R;
    ctx[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

// latar lobby: poster merah bernoda, matahari besar bertepi kasar, pinus, dan bukit gelap
function drawLobbyBackdrop() {
  ctx.fillStyle = "#d8121b";
  ctx.fillRect(0, 0, W, H);
  const dg = ctx.createRadialGradient(0, 0, 40, 0, 0, W * 0.55); // pojok kiri atas lebih gelap
  dg.addColorStop(0, "rgba(90,0,6,0.7)"); dg.addColorStop(1, "rgba(90,0,6,0)");
  ctx.fillStyle = dg;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 90; i++) { // goresan kuas
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = i % 2 ? "#5a0006" : "#ff6a5a";
    ctx.fillRect(((i * 173) % W) - 60, (i * 61) % H, 80 + ((i * 37) % 240), 2 + (i % 3));
  }
  ctx.fillStyle = "#ffb0a0";
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 140; i++) ctx.fillRect((i * 331) % W, (i * 173) % H, 2, 2);
  ctx.globalAlpha = 1;

  const sx = W * 0.73, sy = H * 0.52, R = Math.min(300, W * 0.21);
  roughCircle(sx, sy, R * 1.12, 24, 1, "rgba(240,120,20,0.5)");
  for (let i = 0; i < 28; i++) { // cipratan di tepi matahari
    const a = i * 2.399, d = R * (1.05 + 0.1 * Math.sin(i * 5));
    roughCircle(sx + Math.cos(a) * d, sy + Math.sin(a) * d, 6 + (i % 4) * 3, 3, i, "rgba(240,120,20,0.8)");
  }
  roughCircle(sx, sy, R, 12, 4, "#f08a14");
  roughCircle(sx, sy, R * 0.88, 10, 7, "#ffbd1c");
  roughCircle(sx, sy, R * 0.5, 8, 2, "rgba(255,214,70,0.55)");

  [[sx + R * 0.55, 150], [sx + R * 0.85, 110], [sx + R * 0.3, 100], [sx - R * 0.9, 90], [sx - R * 0.75, 120]]
    .forEach(([x, h]) => pine(x, H - 40, h, "#9a0c14"));

  ctx.fillStyle = "#170003"; // bukit gelap di dasar poster
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, H - 34 - 26 * tri(x + farX, 280) - 12 * tri(x + farX * 1.3, 97));
  ctx.lineTo(W + 8, H);
  ctx.fill();
}

// kotak judul: hitam, bingkai putih kasar, huruf condensed tebal, bintang merah di kanan
function drawTitleBox(top) {
  const B = lobbyBox(), pad = 28, TW = B.w * 0.7 - pad, lines = ["RED COWBOY", "REDEMPTION"];
  const font = (sz) => sz + "px Anton, Impact, 'Arial Narrow', sans-serif";
  const sizes = lines.map((t) => { ctx.font = font(100); return (100 * TW) / ctx.measureText(t).width; });
  let y = top + pad;
  const base = sizes.map((sz) => { y += sz * 0.74; const b = y; y += 16; return b; });
  const bh = y - 16 + pad - top, tx = B.x + pad;

  jagged(B.x - 8, top - 8, B.w + 16, bh + 16, 5, 3, "#fff");
  jagged(B.x - 1, top - 1, B.w + 2, bh + 2, 2.5, 8, "#0a0a0a");

  ctx.textAlign = "left";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  lines.forEach((t, i) => { ctx.font = font(sizes[i]); ctx.strokeText(t, tx, base[i]); ctx.fillText(t, tx, base[i]); });

  ctx.fillStyle = "#0a0a0a"; // huruf tergerus
  ctx.globalAlpha = 0.85;
  for (let i = 0; i < 80; i++) ctx.fillRect(tx + ((i * 47) % TW), top + pad + ((i * 31) % (bh - 2 * pad)), 2 + (i % 3), 2);
  ctx.globalAlpha = 1;

  const rw = B.w - 2 * pad - TW; // area untuk bintang merah
  star(tx + TW + pad + rw / 2 - pad / 2, top + bh / 2, Math.min(rw / 2 + 6, bh * 0.36), "#e0121c");
  return top + bh + 8;
}

function drawMenu() {
  const c = menuX(), opt = menu.screen === "options";
  menuItems().forEach((t, i) => {
    const y = MY0 + i * MDY, sel = i === menu.sel, col = sel ? "#ffd23f" : "#f1d9ff";
    if (opt && i === 0) {
      const bx = c - 10, bw = 220, v = Snd.getVolume();
      label("VOLUME", c - 210, y, 16, col, "left");
      ctx.fillStyle = "#0b0418"; ctx.fillRect(bx - 3, y - 21, bw + 6, 24);
      ctx.fillStyle = "#5a0008"; ctx.fillRect(bx, y - 18, bw, 18);
      ctx.fillStyle = sel ? "#ffd23f" : "#f08a14"; ctx.fillRect(bx, y - 18, bw * v, 18);
      label(Math.round(v * 100) + "%", bx + bw + 14, y, 12, col, "left");
      return;
    }
    if (opt && i === 1) t = "SUARA: " + (Snd.isOn() ? "HIDUP" : "MATI");
    if (opt && i === 2) t = "LAYAR PENUH: " + (document.fullscreenElement ? "AKTIF" : "MATI");
    label(sel ? "> " + t + " <" : t, c, y, 18, col, "center");
  });
}

function drawLobby() {
  drawLobbyBackdrop();

  // karakter besar di depan matahari (terpotong tepi bawah layar seperti poster)
  const hx = W * 0.73, him = IMG.hero || IMG.player, bob = Math.sin(frame / 18) * 2;
  if (him) {
    drawSprite(him, hx, H + 8 - bob, HERO_H);
  } else {
    ctx.save(); ctx.translate(hx - 180, H - 10); ctx.scale(9, 9);
    drawDinoAt(0, -40 - bob / 9, false, false);
    ctx.restore();
  }

  ctx.fillStyle = "#ffd9a0"; // debu beterbangan
  ctx.globalAlpha = 0.3;
  for (let i = 0; i < 40; i++) {
    const x = (((i * 97 - frame * (0.6 + (i % 5) * 0.25)) % W) + W) % W;
    ctx.fillRect(x, 80 + ((i * 53) % 520) + Math.sin((frame + i * 9) / 30) * 6, 3, 3);
  }
  ctx.globalAlpha = 1;

  const v = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 800);
  v.addColorStop(0, "rgba(40,0,4,0)"); v.addColorStop(1, "rgba(40,0,4,0.5)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);

  const cx = lobbyBox().cx, bottom = drawTitleBox(140);
  if (menu.screen === "options") label("- OPSI -", cx, bottom + 40, 14, "#fff", "center");
  drawMenu();
  if (best) label("REKOR " + String(best).padStart(5, "0"), cx, 612, 12, "#fff", "center");
  label("Spasi / panah atas: lompat   M: suara   F: layar penuh", cx, 645, 9, "#ffd9d0", "center");
  label("Esc: kembali ke lobby", cx, 662, 9, "#ffd9d0", "center");
  if (!Snd.ready()) label("Klik atau tekan tombol apa saja untuk menyalakan musik", cx, 702, 9, "#ffd9d0", "center");
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0a0418";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(SC * DPR, 0, 0, SC * DPR, 0, OFFY * DPR);
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  const sh = shakeUntil - frame;
  if (sh > 0) ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  if (!started) {
    drawLobby();
  } else {
    const P = currentPalette();
    drawBackground(P);
    drawGround(P);
    drawBillboard();
    drawFightClub();
    drawObstacles(P);
    drawDino();
    drawHud(P);
    if (gameOver) drawGameOver();
  }
  ctx.restore();
}

/* ---------- loop (60 langkah per detik di semua monitor) ---------- */
function update() {
  frame++;
  if (!started) { updateBackground(); return; }
  if (gameOver) { updateDeadDino(); return; }
  updateDino();
  updateObstacles();
  updateScore();
  updateBackground();
}

const STEP = 1000 / 60;
let last = null, acc = 0;

function loop(now) {
  if (last === null) last = now;
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= STEP) { update(); acc -= STEP; }
  draw();
  requestAnimationFrame(loop);
}

function resetGame() {
  obstacles = [];
  holes = [];
  blocks = [];
  score = 0;
  speed = BASE_SPEED;
  spawnTimer = 1;
  lastType = "";
  themeK = 0;
  bb = null;
  bbDone = false;
  fc = null;
  fcDone = false;
  bannerUntil = 0;
  shakeUntil = 0;
  Object.assign(dino, { x: 100, y: GROUND - dino.h, vy: 0, vx: 0, rot: 0, spin: 0, airT: 0, landT: 0, onGround: true, falling: false });
  gameOver = false;
}

requestAnimationFrame(loop);