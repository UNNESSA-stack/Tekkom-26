/* ==========================================================
   effects.js — alat gambar gaya Pixel Art
   ========================================================== */

function pxRect(x, y, w, h, color) {
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
}

function circle(x, y, r, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ctx.fill();
}

function rrect(x, y, w, h, radius, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, radius || 0); ctx.fill();
}

function triangle(x1, y1, x2, y2, x3, y3, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.fill();
}

function glow(color, blur) { /* dimatikan untuk tampilan pixel yang bersih */ }
function noGlow() {}

// ---------- Latar ----------
function drawSky(top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawHills(color, baseY, amp, wave, offset) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, HEIGHT);
  for (let x = 0; x <= WIDTH; x += 2) ctx.lineTo(x, baseY + Math.sin((x + offset) / wave) * amp);
  ctx.lineTo(WIDTH, HEIGHT); ctx.fill();
}

function drawCloud(x, y, s, color) {
  circle(x + 8 * s, y + 2 * s, 8 * s, color); circle(x + 18 * s, y - 3 * s, 12 * s, color);
  circle(x + 29 * s, y + 2 * s, 8 * s, color); rrect(x + 8 * s, y + 2 * s, 21 * s, 8 * s, 0, color);
}

const CLOUDS = [[60, 50, 1], [260, 90, 0.8], [430, 40, 1.2], [560, 100, 0.7]];
function drawClouds(offset, color) {
  const span = WIDTH + 140;
  for (const [cx, cy, s] of CLOUDS) {
    const x = ((cx - offset) % span + span) % span - 70;
    drawCloud(x, cy, s, color);
  }
}

const STARS = Array.from({ length: 60 }, () => ({
  x: rand(0, WIDTH), y: rand(0, HEIGHT * 0.65), size: pick([2, 4]), depth: rand(0.2, 1), phase: rand(0, 6),
}));

function drawStars(offset, strength = 1) {
  ctx.fillStyle = '#fff8d6';
  for (const s of STARS) {
    const x = px(((s.x - offset * s.depth) % WIDTH + WIDTH) % WIDTH);
    ctx.globalAlpha = strength * (0.4 + 0.6 * Math.round((Math.sin(state.time * 3 + s.phase) + 1) / 2));
    ctx.fillRect(x, px(s.y), s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

// ---------- Item Koleksi: Dorayaki Pixel ----------
function drawCoin(coin) {
  const x = coin.x, y = coin.y + Math.sin(state.time * 6 + coin.x * 0.05) * 2;
  rrect(x - 10, y - 8, 20, 9, [9, 9, 2, 2], '#d98236');
  rrect(x - 9, y - 1, 18, 3, 1, '#5e1924');
  rrect(x - 10, y + 1, 20, 6, [2, 2, 6, 6], '#c46d25');
  rrect(x - 5, y - 6, 6, 2, 1, '#ffd194');
}

// ---------- Warna & Partikel ----------
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

function mixColor(hex1, hex2, t) {
  const toRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const a = toRgb(hex1), b = toRgb(hex2);
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')';
}

const particles = [];
let shakeTime = 0;

function updateParticles(dt) {
  shakeTime = Math.max(0, shakeTime - dt);
  for (const p of particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].age >= particles[i].life) particles.splice(i, 1);
  }
}

function drawParticles() {
  for (const p of particles) {
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = fade;
    pxRect(p.x, p.y, p.r, p.r, p.color);
  }
  ctx.globalAlpha = 1;
}

function wrapX(x, span) { return ((x % span) + span) % span; }

function stick(color, x1, y1, x2, y2, width) {
  ctx.strokeStyle = color; ctx.lineWidth = px(width);
  ctx.beginPath(); ctx.moveTo(px(x1), px(y1)); ctx.lineTo(px(x2), px(y2)); ctx.stroke();
}