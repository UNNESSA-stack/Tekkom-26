/* dunia/suasana.js — 3 suasana (Komplek, Malam Berhantu, Pantai Senja) + gerbang cahaya tiap 300 m */
// ===== Gerbang cahaya & pergantian suasana (tiap 300 m) =====
const STEP = 300;
const THEMES = [
  { name: 'Komplek Siang', sky: ['#5fb4ea', '#d9f1fb'], tint: null, ground: ['#dcbd85', '#7fbb4c', '#a96f48', '#6aa83e', '#c8a56c', '#945d3a'] },
  { name: 'Malam Berhantu', sky: ['#0a0822', '#3b2a68'], tint: 'rgba(12,8,45,.5)', ground: ['#7a6f8c', '#3e6b4f', '#4b3b63', '#2d5a40', '#9288a8', '#3a2a55'] },
  { name: 'Pantai Senja', sky: ['#6e5cb8', '#ffb27a'], tint: 'rgba(255,130,60,.16)', ground: ['#f1d9a2', '#e9c987', '#c99a62', '#d9b672', '#ffe9b8', '#b78750'] },
];
let zone = 0, crossings = 0, portal = null, flash = 0, banner = 0, puffs = [], grace = 0;
const resetZone = () => { zone = 0; crossings = 0; portal = null; flash = 0; banner = 0; puffs = []; grace = 0; };

function sea(width, base, scroll) {
  const g = ctx.createLinearGradient(0, base - 95, 0, base - 18);
  g.addColorStop(0, '#f6b88a'); g.addColorStop(0.15, '#4aa6c8'); g.addColorStop(1, '#2a74a6');
  ctx.fillStyle = g; ctx.fillRect(0, base - 95, width, 77);
  const rf = ctx.createLinearGradient(0, base - 92, 0, base - 20);
  rf.addColorStop(0, 'rgba(255,240,190,.6)'); rf.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = rf; ctx.beginPath(); ctx.moveTo(width * 0.62 - 30, base - 92); ctx.lineTo(width * 0.62 + 30, base - 92);
  ctx.lineTo(width * 0.62 + 12, base - 20); ctx.lineTo(width * 0.62 - 12, base - 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.5;
  for (let r = 0; r < 4; r++) {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 6) ctx.lineTo(x, base - 80 + r * 15 + Math.sin((x + scroll * 0.5) / (14 + r * 5)) * 2);
    ctx.stroke();
  }
}
function palm(x, base, s) {
  ctx.strokeStyle = '#8a6140'; ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + 18 * s, base - 55 * s, x + 6 * s, base - 105 * s); ctx.stroke();
  ctx.lineCap = 'butt';
  const hx = x + 6 * s, hy = base - 105 * s;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.95 + i * 0.34 * Math.PI / 1.0, len = 50 * s;
    ctx.fillStyle = i % 2 ? '#3f9a56' : '#52b46a'; ctx.beginPath(); ctx.moveTo(hx, hy);
    ctx.quadraticCurveTo(hx + Math.cos(a) * len * 0.6, hy + Math.sin(a) * len * 0.6 - 14 * s, hx + Math.cos(a) * len, hy + Math.sin(a) * len + 16 * s);
    ctx.quadraticCurveTo(hx + Math.cos(a) * len * 0.5, hy + Math.sin(a) * len * 0.5 + 4 * s, hx, hy); ctx.fill();
  }
  circle(hx - 4 * s, hy + 6 * s, 5 * s, '#7a4c2c'); circle(hx + 5 * s, hy + 8 * s, 5 * s, '#6b4125');
  casts.push({ x: x - 8 * s, w: 16 * s, h: 100 * s });
}
function palms(o, base) { palm(o + 160, base, 1.15); palm(o + 330, base, 0.9); palm(o + 560, base, 1.05); }
function deadTree(x, base, s) {                         // pohon gundul yang menyeramkan
  const bark = ctx.createLinearGradient(x - 8 * s, 0, x + 8 * s, 0);
  bark.addColorStop(0, '#3b3050'); bark.addColorStop(1, '#171126');
  poly([[x - 8 * s, base], [x - 4 * s, base - 70 * s], [x + 4 * s, base - 70 * s], [x + 9 * s, base]], bark);
  casts.push({ x: x - 24 * s, w: 48 * s, h: 100 * s });
  for (const [dx, dy, ex, ey, w] of [[0, 70, -36, 112, 6], [0, 70, 34, 116, 6], [-3, 56, -42, 78, 5], [3, 52, 40, 84, 5], [-18, 96, -34, 92, 3], [20, 98, 40, 108, 3], [-30, 105, -52, 100, 2.5], [28, 106, 52, 120, 2.5]]) {
    line(x + dx * s, base - dy * s, x + ex * s, base - ey * s, '#1b1530', w * s);
  }
}
function fog(width, base, scroll) {                     // kabut tipis yang melayang di tanah
  for (let i = 0; i < 9; i++) {
    const x = wrapX(i * 130 - scroll * (0.25 + (i % 3) * 0.08), width + 260) - 130, y = base - 14 - (i % 3) * 20;
    const g = ctx.createRadialGradient(x, y, 4, x, y, 90);
    g.addColorStop(0, 'rgba(215,220,245,.26)'); g.addColorStop(1, 'rgba(215,220,245,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 100, y - 45, 200, 90);
  }
}
function bats(width) {                                  // kelelawar melintas
  for (let i = 0; i < 5; i++) {
    const x = wrapX(i * 190 - state.time * (40 + i * 6), width + 100) - 50;
    const y = 40 + (i * 41) % 100 + Math.sin(state.time * 2 + i) * 12, f = Math.sin(state.time * 14 + i) * 8;
    ctx.fillStyle = '#0d0a1c'; ctx.beginPath(); ctx.ellipse(x, y, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x, y - 1); ctx.quadraticCurveTo(x + d * 12, y - 12 - f, x + d * 20, y - 2 + f);
      ctx.quadraticCurveTo(x + d * 12, y + 1, x + d * 8, y + 4); ctx.quadraticCurveTo(x + d * 4, y + 1, x, y + 3); ctx.fill();
    }
    circle(x - 2, y - 1, 1, '#ff5a5a'); circle(x + 2, y - 1, 1, '#ff5a5a');
  }
}
/** Gerbang cahaya: bingkai ungu dengan pusaran terang di dalamnya */
function gate(cx, bottom, w, h) {
  const t = state.time, top = bottom - h, r = w / 2;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(cx, bottom - h / 2, 4, cx, bottom - h / 2, h * 0.85);
  halo.addColorStop(0, 'rgba(255,190,240,.5)'); halo.addColorStop(1, 'rgba(160,120,255,0)');
  ctx.fillStyle = halo; ctx.fillRect(cx - h, bottom - h * 1.5, h * 2, h * 2);
  ctx.restore();
  const path = (inset) => {
    ctx.beginPath(); ctx.moveTo(cx - r + inset, bottom); ctx.lineTo(cx - r + inset, top + r);
    ctx.arc(cx, top + r, r - inset, Math.PI, 0); ctx.lineTo(cx + r - inset, bottom); ctx.closePath();
  };
  path(0); const fr = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
  fr.addColorStop(0, '#9b7bf0'); fr.addColorStop(0.5, '#e6d4ff'); fr.addColorStop(1, '#6b52c8'); ctx.fillStyle = fr; ctx.fill();
  path(6);
  const sw = ctx.createRadialGradient(cx + Math.sin(t * 2) * 6, bottom - h * 0.5 + Math.cos(t * 2.4) * 8, 2, cx, bottom - h * 0.5, h * 0.6);
  sw.addColorStop(0, '#fffbe8'); sw.addColorStop(0.35, '#ffc0ec'); sw.addColorStop(0.75, '#8a7cf5'); sw.addColorStop(1, '#4b3aa8');
  ctx.fillStyle = sw; ctx.fill();
  for (let i = 0; i < 6; i++) {                          // kilau yang mengitari
    const a = t * 1.6 + i * 1.05, sx = cx + Math.cos(a) * (r + 8), sy = bottom - h * 0.5 + Math.sin(a) * h * 0.42, q = 3 + 2 * Math.sin(t * 5 + i);
    ctx.fillStyle = '#fff6b8'; ctx.beginPath(); ctx.moveTo(sx, sy - q);
    ctx.quadraticCurveTo(sx, sy, sx + q, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + q);
    ctx.quadraticCurveTo(sx, sy, sx - q, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - q); ctx.fill();
  }
}
const portalDraw = (bottom, h) => { if (portal) gate(portal.x, bottom, 54, h); };

/** Kilatan putih, asap puff, dan nama suasana baru: digambar paling depan */
function fx() {
  for (const p of puffs) {
    const k = p.age / 0.8;
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.85;
    circle(p.x, p.y, p.r * (0.5 + k), '#fff'); circle(p.x + 3, p.y + 3, p.r * (0.4 + k) * 0.7, '#e3dcf5');
  }
  ctx.globalAlpha = 1;
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, flash / 0.7)})`; ctx.fillRect(0, 0, WIDTH, HEIGHT); }
  if (banner > 0) { ctx.globalAlpha = Math.min(1, banner); drawText(THEMES[zone].name, WIDTH / 2, 72, 24, 'center', '#fff'); ctx.globalAlpha = 1; }
}
function zoneStep(game, dt, playerX) {
  flash = Math.max(0, flash - dt); banner = Math.max(0, banner - dt); grace = Math.max(0, grace - dt);
  if (portal || grace > 0) game.spawnTimer = Math.max(game.spawnTimer, 0.3);   // tidak ada rintangan baru di sekitar gerbang
  for (const p of puffs) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  puffs = puffs.filter(p => p.age < 0.8);
  if (!portal && state.score >= (crossings + 1) * STEP - 20) portal = { x: WIDTH + 60 };
  if (!portal) return;
  portal.x -= game.speed * dt;
  if (portal.x < playerX) {                             // masuk gerbang: pindah suasana
    crossings++; zone = crossings % THEMES.length;
    flash = 0.7; banner = 2.4; grace = 2;
    if (game.obstacles) game.obstacles = game.obstacles.filter(o => o.x < playerX);        // lapangan bersih saat pindah
    if (game.pipes) game.pipes = game.pipes.filter(o => o.x < playerX - 60);
    for (let i = 0; i < 16; i++) puffs.push({ x: playerX + 10, y: game.id === 'dino' ? DINO.GROUND_Y - 30 : HEIGHT / 2, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.7) * 160, r: 14 + Math.random() * 14, age: 0 });
    portal = null; sfx('level');
  }
}
const withZone = (game, playerX) => {
  const init = game.init, update = game.update;
  game.init = function () { resetZone(); init.call(this); };
  game.update = function (dt) { update.call(this, dt); zoneStep(this, dt, playerX); };
};