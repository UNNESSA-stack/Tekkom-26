/* =====================================================
   KINGDOM RUNNER - Royal Dash
   Endless Runner bertema kerajaan (HTML + CSS + JavaScript)
   ===================================================== */
(() => {
'use strict';

const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const W = 960, H = 540, GY = 450;           // lebar, tinggi, garis tanah
canvas.width = W; canvas.height = H;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const mod = (n, m) => ((n % m) + m) % m;

/* ---------------- ASET GAMBAR ---------------- */
const files = {
  run1: 'knight_run1', run2: 'knight_run2', jump: 'knight_jump', slide: 'knight_slide',
  coin: 'coin', spike: 'spike', spike2: 'spike2', barrel: 'barrel', gate: 'gate',
  bat: 'bat', crown: 'crown', castle: 'castle'
};
const IMG = {};
let loaded = 0, assetsReady = false;
const total = Object.keys(files).length;
for (const [k, f] of Object.entries(files)) {
  const im = new Image();
  im.onload = im.onerror = () => { if (++loaded === total) onReady(); };
  im.src = `assets/img/${f}.svg`;
  IMG[k] = im;
}
function onReady() {
  assetsReady = true;
}
function drawImg(img, x, y, w, h) {
  if (img && img.complete && img.naturalWidth) ctx.drawImage(img, x, y, w, h);
}

/* ---------------- AUDIO ---------------- */
const bgm = new Audio('assets/audio/bgm.wav');
bgm.loop = true; bgm.volume = 0.5;
const sfx = {};
['jump', 'coin', 'hit', 'slide', 'crown', 'gameover'].forEach(n => {
  sfx[n] = new Audio(`assets/audio/${n}.wav`); sfx[n].volume = 0.7;
});
let muted = false;
function play(n) {
  if (muted || !sfx[n]) return;
  const a = sfx[n].cloneNode(); a.volume = sfx[n].volume; a.play().catch(() => {});
}
function setMute(m) {
  muted = m; bgm.muted = m; $('btnMute').textContent = m ? '🔇' : '🔊';
}

/* ---------------- STATE ---------------- */
let state = 'menu';           // menu | play | over
let paused = false;
let best = 0;
try { best = +localStorage.getItem('kr_best') || 0; } catch (e) {}

const G = {};                 // data permainan
const P = {};                 // pemain
let obs = [], items = [], parts = [], ghosts = [], lines = [];
let shake = 0, flash = 0;
const keys = { down: false };

const palettes = [
  { top: [43, 16, 85],  bot: [255, 138, 76], star: .25 },   // senja
  { top: [10, 14, 48],  bot: [70, 48, 130],  star: 1 },     // malam
  { top: [27, 58, 107], bot: [255, 179, 107], star: .15 }   // fajar
];
const sky = { top: [...palettes[0].top], bot: [...palettes[0].bot], star: palettes[0].star };
const stars = Array.from({ length: 70 }, () => ({ x: rand(0, W), y: rand(0, 280), r: rand(.6, 1.8), p: rand(0, 6) }));

function reset() {
  Object.assign(G, { time: 0, gx: 0, dist: 0, base: 420, speed: 420, coins: 0, bonus: 0, score: 0,
                     inv: 0, spawnT: 1.2, crownCool: 8 });
  Object.assign(P, { x: 170, y: GY, vy: 0, jumps: 0, sliding: false, slideT: 0, slideKey: false });
  obs = []; items = []; parts = []; ghosts = []; lines = [];
  shake = 0; flash = 0;
}
reset();

/* ---------------- INPUT ---------------- */
function jump() {
  if (state !== 'play' || paused) return;
  if (P.jumps >= 2) return;
  P.vy = P.jumps === 0 ? -900 : -820;
  P.jumps++; P.sliding = false;
  play('jump');
  burst(P.x - 10, P.y, 10, { color: '255,230,150', vy: 80, spread: 160, size: 3 });
}
function slide(fromKey) {
  if (state !== 'play' || paused) return;
  if (P.y < GY - 1) { P.vy = Math.max(P.vy, 900); return; }   // turun cepat di udara
  if (!P.sliding) play('slide');
  P.sliding = true; P.slideT = 0.65; P.slideKey = !!fromKey;
}
addEventListener('keydown', e => {
  const k = e.key;
  if ([' ', 'ArrowUp', 'ArrowDown', 'w', 'W', 's', 'S'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
    if (state === 'menu' && assetsReady) startGame();
    else if (state === 'over' && G.canRestart) startGame();
    else jump();
  } else if (k === 'ArrowDown' || k === 's' || k === 'S') { keys.down = true; slide(true); }
  else if (k === 'Enter') { if (state !== 'play') startGame(); }
  else if (k === 'p' || k === 'P') togglePause();
  else if (k === 'm' || k === 'M') setMute(!muted);
});
addEventListener('keyup', e => {
  if (['ArrowDown', 's', 'S'].includes(e.key)) {
    keys.down = false;
    if (P.slideKey) { P.sliding = false; P.slideKey = false; }
  }
});
// sentuhan & mouse
let ty = null;
canvas.addEventListener('touchstart', e => { ty = e.touches[0].clientY; e.preventDefault(); }, { passive: false });
canvas.addEventListener('touchend', e => {
  const dy = e.changedTouches[0].clientY - ty;
  if (dy > 35) slide(false); else jump();
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('mousedown', () => jump());

/* ---------------- UI ---------------- */
$('btnStart').onclick = () => { if (assetsReady) startGame(); };
$('btnRestart').onclick = startGame;
$('btnResume').onclick = togglePause;
$('btnPause').onclick = togglePause;
$('btnMute').onclick = () => setMute(!muted);
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !paused) togglePause(); });

function startGame() {
  reset(); state = 'play'; paused = false;
  $('menu').classList.add('hidden'); $('over').classList.add('hidden'); $('pause').classList.add('hidden');
  bgm.volume = 0.5; bgm.playbackRate = 1;
  bgm.play().catch(() => {});
}
function togglePause() {
  if (state !== 'play') return;
  paused = !paused;
  $('pause').classList.toggle('hidden', !paused);
  $('btnPause').textContent = paused ? '▶' : '❚❚';
  paused ? bgm.pause() : bgm.play().catch(() => {});
}
function gameOver() {
  state = 'over'; G.canRestart = false;
  shake = 0.6; flash = 1;
  play('hit'); setTimeout(() => play('gameover'), 350);
  bgm.volume = 0.18;
  burst(P.x, P.y - 40, 40, { color: '255,200,80', vy: -100, spread: 420, size: 5, life: 1.1 });
  if (G.score > best) { best = G.score; try { localStorage.setItem('kr_best', best); } catch (e) {} }
  setTimeout(() => {
    $('finalScore').textContent = G.score; $('finalCoins').textContent = G.coins; $('bestScore').textContent = best;
    $('over').classList.remove('hidden'); G.canRestart = true;
  }, 900);
}

/* ---------------- PARTIKEL / EFEK ---------------- */
function burst(x, y, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), s = rand(.2, 1) * (o.spread || 200);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + (o.vy || 0),
      life: rand(.4, 1) * (o.life || .6), max: o.life || .6, size: rand(.6, 1.4) * (o.size || 3),
      color: o.color || '255,220,120', g: o.g ?? 300, add: o.add !== false });
  }
}
function auraTrail(dt) {
  // jejak aura emas di belakang pemain
  const cy = P.y - (P.sliding ? 28 : 50);
  const n = G.inv > 0 ? 5 : (G.speed > 600 ? 3 : 2);
  for (let i = 0; i < n; i++) {
    parts.push({ x: P.x - 24 + rand(-8, 8), y: cy + rand(-34, 34), vx: -G.speed * rand(.25, .6), vy: rand(-40, 40),
      life: rand(.35, .7), max: .7, size: rand(2, G.inv > 0 ? 7 : 5),
      color: G.inv > 0 ? (Math.random() < .5 ? '140,220,255' : '255,255,255') : '255,205,90', g: -20, add: true });
  }
  // debu di kaki
  if (P.y >= GY - 1 && !P.sliding && Math.random() < .5)
    parts.push({ x: P.x - 20, y: GY - 2, vx: -G.speed * .3 + rand(-30, 10), vy: rand(-70, -20),
      life: .4, max: .4, size: rand(3, 7), color: '160,130,100', g: 80, add: false });
  if (P.sliding && Math.random() < .9)
    parts.push({ x: P.x + 30, y: GY - 2, vx: rand(100, 220), vy: rand(-120, -30), life: .35, max: .35,
      size: rand(2, 4), color: '255,200,100', g: 400, add: true });
}

/* ---------------- SPAWN ---------------- */
function spawn() {
  const x = W + 60, r = Math.random();
  let o, arc = 120;
  if (r < .22)      o = { t: 'spike',  x, y: GY - 42, w: 50,  h: 42, pad: 7 };
  else if (r < .38) o = { t: 'spike2', x, y: GY - 42, w: 100, h: 42, pad: 9 };
  else if (r < .55) o = { t: 'barrel', x, y: GY - 62, w: 52,  h: 62, pad: 7 };
  else if (r < .72) o = { t: 'gate',   x, y: GY - 90, w: 64,  h: 90, pad: 7 };
  else            { o = { t: 'bat',    x, y: GY - 84, w: 60,  h: 40, pad: 9 }; arc = 0; }
  obs.push(o);
  if (Math.random() < .7) {          // koin: melengkung di atas rintangan / lurus di bawah kelelawar
    for (let i = 0; i < 5; i++)
      items.push({ t: 'coin', x: x + o.w / 2 - 80 + i * 40, y: GY - 40 - Math.sin(i / 4 * Math.PI) * arc - (arc ? 0 : 0), r: 15, ph: rand(0, 6) });
  }
  if (G.crownCool <= 0 && Math.random() < .35) {
    items.push({ t: 'crown', x: x + 260, y: GY - 150, r: 26, ph: 0 }); G.crownCool = 22;
  }
}

/* ---------------- UPDATE ---------------- */
function updateSky(dt) {
  const pal = palettes[Math.floor(G.score / 1500) % palettes.length];
  for (let i = 0; i < 3; i++) {
    sky.top[i] = lerp(sky.top[i], pal.top[i], dt * .6);
    sky.bot[i] = lerp(sky.bot[i], pal.bot[i], dt * .6);
  }
  sky.star = lerp(sky.star, pal.star, dt * .6);
}
function hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

function update(dt) {
  G.time += dt; G.crownCool -= dt;
  G.base = Math.min(G.base + 7 * dt, 820);
  if (G.inv > 0) G.inv -= dt;
  G.speed = G.base * (G.inv > 0 ? 1.35 : 1);
  G.gx += G.speed * dt; G.dist += G.speed * dt;
  G.score = Math.floor(G.dist / 12) + G.coins * 10 + G.bonus;
  bgm.playbackRate = 1 + clamp((G.base - 420) / 400, 0, .25) * .6;

  // pemain
  if (P.sliding) {
    if (!P.slideKey) { P.slideT -= dt; if (P.slideT <= 0) P.sliding = false; }
  }
  if (P.y < GY || P.vy < 0) {
    P.vy += 2300 * dt; P.y += P.vy * dt;
    if (P.y >= GY) {
      P.y = GY; P.vy = 0; P.jumps = 0;
      burst(P.x, GY - 2, 10, { color: '190,160,120', vy: -60, spread: 140, size: 5, add: false, g: 200 });
      if (keys.down) slide(true);
    }
  }
  const box = playerBox();

  // spawn rintangan
  G.spawnT -= dt;
  if (G.spawnT <= 0) { spawn(); G.spawnT = (rand(520, 900) + G.speed * .25) / G.speed; }

  // rintangan
  for (const o of obs) {
    o.x -= G.speed * dt;
    if (o.dead) continue;
    const hb = { x: o.x + o.pad, y: o.y + o.pad * .6, w: o.w - o.pad * 2, h: o.h - o.pad * .6 };
    if (hit(box, hb)) {
      if (G.inv > 0) {   // aura mahkota menghancurkan rintangan
        o.dead = true; G.bonus += 25;
        burst(o.x + o.w / 2, o.y + o.h / 2, 24, { color: '140,220,255', spread: 380, size: 5, life: .8 });
        shake = Math.max(shake, .2);
      } else { gameOver(); return; }
    }
  }
  obs = obs.filter(o => o.x > -150 && !o.dead);

  // item
  for (const it of items) {
    it.x -= G.speed * dt; it.ph += dt * 8;
    const ib = { x: it.x - it.r, y: it.y - it.r, w: it.r * 2, h: it.r * 2 };
    if (!it.got && hit(box, { x: ib.x - 6, y: ib.y - 6, w: ib.w + 12, h: ib.h + 12 })) {
      it.got = true;
      if (it.t === 'coin') { G.coins++; play('coin'); burst(it.x, it.y, 8, { color: '255,225,90', spread: 200, size: 3, life: .45 }); }
      else { G.inv = 6; play('crown'); flash = .6; G.bonus += 50;
             burst(it.x, it.y, 50, { color: '255,240,160', spread: 520, size: 5, life: 1 }); }
    }
  }
  items = items.filter(i => i.x > -60 && !i.got);

  // efek lari
  auraTrail(dt);
  ghosts.unshift({ y: P.y, img: playerSprite().img, dw: playerSprite().dw, dh: playerSprite().dh });
  if (ghosts.length > 7) ghosts.pop();
  const inten = clamp((G.speed - 480) / 380, 0, 1) + (G.inv > 0 ? .7 : 0);
  if (Math.random() < inten * 1.2 * dt * 60 * .5)
    lines.push({ x: W + 20, y: rand(30, GY - 10), len: rand(80, 220), sp: rand(1.6, 2.6) });
  for (const l of lines) l.x -= G.speed * l.sp * dt;
  lines = lines.filter(l => l.x + l.len > 0);

  updateParts(dt); updateSky(dt);
  shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt * 1.5);
}
function updateIdle(dt) {      // animasi di menu / game over
  G.time += dt; G.gx += (state === 'menu' ? 160 : 40) * dt; G.speed = 160;
  if (state === 'menu') { P.y = GY; auraTrail(dt); }
  updateParts(dt); updateSky(dt);
  shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt * 1.5);
}
function updateParts(dt) {
  for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
  parts = parts.filter(p => p.life > 0);
  if (parts.length > 600) parts.splice(0, parts.length - 600);
}
function playerBox() {
  return P.sliding ? { x: P.x - 28, y: P.y - 36, w: 56, h: 36 } : { x: P.x - 17, y: P.y - 84, w: 34, h: 84 };
}
function playerSprite() {
  if (P.sliding) return { img: IMG.slide, dw: 110, dh: 64 };
  if (P.y < GY - 1) return { img: IMG.jump, dw: 84, dh: 100 };
  return { img: (Math.floor(G.time * 12) % 2) ? IMG.run1 : IMG.run2, dw: 84, dh: 100 };
}

/* ---------------- RENDER ---------------- */
const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, GY);
  g.addColorStop(0, rgb(sky.top)); g.addColorStop(1, rgb(sky.bot));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // bintang
  for (const s of stars) {
    ctx.globalAlpha = sky.star * (.5 + .5 * Math.sin(G.time * 2 + s.p));
    ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // matahari / bulan
  const sx = 740, sy = 150 + Math.min(1, sky.star) * -10;
  const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 150);
  sg.addColorStop(0, 'rgba(255,240,190,.9)'); sg.addColorStop(.3, 'rgba(255,200,120,.35)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = sg; ctx.fillRect(sx - 150, sy - 150, 300, 300);
  ctx.fillStyle = sky.star > .6 ? '#f4f1dd' : '#ffe9b0';
  ctx.beginPath(); ctx.arc(sx, sy, 38, 0, 7); ctx.fill();
}
function ridge(off, base, amp, color, f) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, GY);
  for (let x = 0; x <= W; x += 20) {
    const t = x + off;
    ctx.lineTo(x, base - amp * (.55 + .3 * Math.sin(t * f) + .15 * Math.sin(t * f * 2.7 + 1)));
  }
  ctx.lineTo(W, GY); ctx.closePath(); ctx.fill();
}
function drawBackground() {
  drawSky();
  ridge(G.gx * .06, 330, 160, 'rgba(40,20,80,.55)', .006);
  // kastil (parallax)
  ctx.globalAlpha = .75;
  for (let k = 0; k < 3; k++) {
    const x = mod(k * 700 - G.gx * .18, 2100) - 440;
    drawImg(IMG.castle, x, GY - 275, 420, 290);
  }
  ctx.globalAlpha = 1;
  ridge(G.gx * .25, 440, 110, 'rgba(22,8,48,.85)', .009);
  // pohon / benteng dekat
  for (let k = 0; k < 8; k++) {
    const x = mod(k * 260 - G.gx * .45, 2080) - 120, h = 70 + (k * 37 % 50);
    ctx.fillStyle = '#12082a';
    ctx.beginPath(); ctx.moveTo(x, GY); ctx.lineTo(x + 25, GY - h); ctx.lineTo(x + 50, GY); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 5, GY - h * .5); ctx.lineTo(x + 25, GY - h - 30); ctx.lineTo(x + 45, GY - h * .5); ctx.fill();
  }
}
function drawPillarsAndTorches() {
  for (let k = 0; k < 4; k++) {
    const x = mod(k * 420 - G.gx, 1680) - 120;
    // tiang batu
    const g = ctx.createLinearGradient(x, 0, x + 34, 0);
    g.addColorStop(0, '#2e2547'); g.addColorStop(.5, '#4a3f6b'); g.addColorStop(1, '#241c3a');
    ctx.fillStyle = g; ctx.fillRect(x, GY - 210, 34, 210);
    ctx.fillStyle = '#5b4f80'; ctx.fillRect(x - 6, GY - 218, 46, 12); ctx.fillRect(x - 6, GY - 8, 46, 8);
    // bendera kerajaan
    ctx.fillStyle = '#b3122b';
    const wave = Math.sin(G.time * 5 + k) * 5;
    ctx.beginPath(); ctx.moveTo(x + 6, GY - 190); ctx.lineTo(x + 28, GY - 190);
    ctx.lineTo(x + 28 + wave * .3, GY - 130); ctx.lineTo(x + 17 + wave, GY - 144); ctx.lineTo(x + 6, GY - 130); ctx.fill();
    ctx.fillStyle = '#ffd54a'; ctx.fillRect(x + 13, GY - 180, 8, 8);
    // obor + api
    const tx = x + 17, ty = GY - 90;
    ctx.fillStyle = '#6a421c'; ctx.fillRect(tx - 3, ty, 6, 22);
    const fl = 1 + Math.sin(G.time * 18 + k * 3) * .25 + Math.random() * .1;
    ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createRadialGradient(tx, ty - 4, 2, tx, ty - 4, 90 * fl);
    fg.addColorStop(0, 'rgba(255,170,60,.55)'); fg.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = fg; ctx.fillRect(tx - 100, ty - 100, 200, 200);
    ctx.fillStyle = 'rgba(255,200,70,.95)';
    ctx.beginPath(); ctx.ellipse(tx, ty - 8, 6 * fl, 13 * fl, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,200,.9)';
    ctx.beginPath(); ctx.ellipse(tx, ty - 5, 3, 7 * fl, 0, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
}
function drawGround() {
  ctx.fillStyle = '#1a1030'; ctx.fillRect(0, GY, W, H - GY);
  // bata
  ctx.strokeStyle = '#3a2d5c'; ctx.lineWidth = 2;
  for (let r = 0; r < 3; r++) {
    const y = GY + 16 + r * 24, off = (r % 2) * 40;
    ctx.beginPath();
    ctx.moveTo(0, y); ctx.lineTo(W, y);
    for (let x = -80 + mod(-G.gx, 80); x < W + 80; x += 80) { ctx.moveTo(x + off, y); ctx.lineTo(x + off, y + 24); }
    ctx.stroke();
  }
  // karpet kerajaan
  ctx.fillStyle = '#b3122b'; ctx.fillRect(0, GY, W, 12);
  ctx.fillStyle = '#ffd54a'; ctx.fillRect(0, GY, W, 3); ctx.fillRect(0, GY + 11, W, 2);
  ctx.fillStyle = 'rgba(255,213,74,.55)';
  for (let x = mod(-G.gx, 40) - 40; x < W; x += 40) ctx.fillRect(x, GY + 5, 14, 2);
}
function drawObstacle(o) {
  const m = { spike: IMG.spike, spike2: IMG.spike2, barrel: IMG.barrel, gate: IMG.gate, bat: IMG.bat };
  if (o.t === 'bat') {
    const flap = Math.sin(G.time * 22) * .25;
    ctx.save(); ctx.translate(o.x + o.w / 2, o.y + o.h / 2 + Math.sin(G.time * 6) * 3); ctx.scale(1, 1 + flap);
    ctx.shadowColor = '#b050ff'; ctx.shadowBlur = 18;
    drawImg(IMG.bat, -o.w / 2, -o.h / 2, o.w, o.h); ctx.restore();
  } else drawImg(m[o.t], o.x, o.y, o.w, o.h);
}
function drawItem(it) {
  if (it.t === 'coin') {
    const sx = Math.abs(Math.cos(it.ph)), r = it.r;
    ctx.save(); ctx.shadowColor = '#ffd54a'; ctx.shadowBlur = 14;
    drawImg(IMG.coin, it.x - r * sx, it.y - r, r * 2 * Math.max(.15, sx), r * 2); ctx.restore();
  } else {
    const bob = Math.sin(G.time * 4) * 6, s = 1 + Math.sin(G.time * 6) * .06;
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(it.x, it.y + bob, 4, it.x, it.y + bob, 70);
    g.addColorStop(0, 'rgba(255,230,120,.8)'); g.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = g; ctx.fillRect(it.x - 70, it.y + bob - 70, 140, 140);
    ctx.globalCompositeOperation = 'source-over';
    drawImg(IMG.crown, it.x - 28 * s, it.y + bob - 24 * s, 56 * s, 48 * s);
  }
}
function drawAura() {
  const cy = P.y - (P.sliding ? 30 : 50);
  const pulse = 1 + Math.sin(G.time * 8) * .08;
  const inv = G.inv > 0;
  const r = (inv ? 120 : 75 + clamp((G.speed - 420) / 8, 0, 40)) * pulse;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(P.x, cy, 8, P.x, cy, r);
  if (inv) { g.addColorStop(0, 'rgba(180,235,255,.65)'); g.addColorStop(.5, 'rgba(100,170,255,.3)'); g.addColorStop(1, 'rgba(80,120,255,0)'); }
  else     { g.addColorStop(0, 'rgba(255,225,120,.45)'); g.addColorStop(.6, 'rgba(255,170,60,.18)'); g.addColorStop(1, 'rgba(255,140,40,0)'); }
  ctx.fillStyle = g; ctx.fillRect(P.x - r, cy - r, r * 2, r * 2);
  if (inv) {        // cincin & percikan mahkota
    ctx.strokeStyle = 'rgba(200,240,255,.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(P.x, cy, 62 * pulse, 0, 7); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = G.time * 4 + i * Math.PI / 4;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(P.x + Math.cos(a) * 62, cy + Math.sin(a) * 62, 3, 0, 7); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawPlayer() {
  const s = playerSprite(), air = P.y < GY - 1;
  // bayangan
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  const sh = clamp(1 - (GY - P.y) / 300, .3, 1);
  ctx.beginPath(); ctx.ellipse(P.x, GY + 6, 34 * sh, 6 * sh, 0, 0, 7); ctx.fill();
  // after-image (efek kecepatan)
  const ghostOn = G.speed > 560 || G.inv > 0;
  if (ghostOn && state === 'play') {
    for (let i = 1; i < ghosts.length; i += 1) {
      const gh = ghosts[i];
      ctx.globalAlpha = .22 * (1 - i / ghosts.length);
      if (G.inv > 0) ctx.filter = 'hue-rotate(160deg) brightness(1.6)';
      drawImg(gh.img, P.x - gh.dw / 2 - i * 18, gh.y - gh.dh, gh.dw, gh.dh);
      ctx.filter = 'none';
    }
    ctx.globalAlpha = 1;
  }
  const bob = (!air && !P.sliding) ? -Math.abs(Math.sin(G.time * 12)) * 5 : 0;
  ctx.save();
  if (G.inv > 0) { ctx.shadowColor = '#9be3ff'; ctx.shadowBlur = 25; }
  else { ctx.shadowColor = '#ffd54a'; ctx.shadowBlur = 12; }
  if (air) { ctx.translate(P.x, P.y - 50); ctx.rotate(clamp(P.vy / 2600, -.25, .3)); ctx.translate(-P.x, -(P.y - 50)); }
  drawImg(s.img, P.x - s.dw / 2, P.y - s.dh + bob, s.dw, s.dh);
  ctx.restore();
}
function drawParticles() {
  for (const p of parts) {
    const a = clamp(p.life / p.max, 0, 1);
    ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
    ctx.fillStyle = `rgba(${p.color},${a * (p.add ? .9 : .6)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (.4 + a * .6), 0, 7); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawSpeedLines() {
  ctx.globalCompositeOperation = 'lighter';
  for (const l of lines) {
    const g = ctx.createLinearGradient(l.x, 0, l.x + l.len, 0);
    g.addColorStop(0, 'rgba(255,230,150,0)'); g.addColorStop(1, G.inv > 0 ? 'rgba(170,230,255,.55)' : 'rgba(255,230,150,.4)');
    ctx.fillStyle = g; ctx.fillRect(l.x, l.y, l.len, 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}
function text(t, x, y, size, color, align = 'left') {
  ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", Verdana, Arial, sans-serif`; ctx.textAlign = align;
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,10,0,.85)'; ctx.strokeText(t, x, y);
  ctx.fillStyle = color; ctx.fillText(t, x, y);
}
function drawHUD() {
  ctx.fillStyle = 'rgba(20,8,45,.6)'; ctx.fillRect(14, 12, 250, 74);
  ctx.strokeStyle = '#c98b06'; ctx.lineWidth = 2; ctx.strokeRect(14, 12, 250, 74);
  text('SKOR  ' + G.score, 26, 40, 22, '#ffd54a');
  drawImg(IMG.coin, 26, 50, 24, 24);
  text('x ' + G.coins, 56, 69, 18, '#fff3cf');
  text('REKOR ' + Math.max(best, G.score), 252, 69, 14, '#c9b98c', 'right');
  if (G.inv > 0) {
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(W / 2 - 110, 16, 220, 14);
    ctx.fillStyle = '#7fd4ff'; ctx.fillRect(W / 2 - 108, 18, 216 * (G.inv / 6), 10);
    text('AURA MAHKOTA', W / 2, 52, 16, '#bfeaff', 'center');
  }
  const lv = Math.floor((G.base - 420) / 50) + 1;
  text('Kecepatan Lv.' + lv, W - 60, H - 14, 14, '#c9b98c', 'right');
}
function drawVignette() {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * .95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,0,25,.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function render() {
  ctx.save();
  if (shake > 0) ctx.translate(rand(-1, 1) * shake * 16, rand(-1, 1) * shake * 16);
  drawBackground();
  drawPillarsAndTorches();
  drawGround();
  items.forEach(drawItem);
  obs.forEach(drawObstacle);
  if (state !== 'over' || G.canRestart === false) { drawAura(); drawPlayer(); }
  drawParticles();
  drawSpeedLines();
  ctx.restore();
  drawVignette();
  if (state === 'play') drawHUD();
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * .6})`; ctx.fillRect(0, 0, W, H); }
}

/* ---------------- LOOP ---------------- */
let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min((t - last) / 1000, .033); last = t;
  if (!paused) { state === 'play' ? update(dt) : updateIdle(dt); }
  render();
}
requestAnimationFrame(frame);
})();
