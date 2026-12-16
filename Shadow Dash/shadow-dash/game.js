(() => {
'use strict';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let RS = 1;                                                    // render scale: backing store follows the on-screen size, so sprites stay sharp on big / HiDPI screens
function fitCanvas() { const cap = matchMedia('(pointer:coarse)').matches ? 1.7 : 2.4; RS = Math.max(1, Math.min(cap, (cv.clientWidth || 900) / 900 * (window.devicePixelRatio || 1))); const w = Math.round(900 * RS), h = Math.round(400 * RS); if (cv.width !== w) { cv.width = w; cv.height = h; } }
addEventListener('resize', fitCanvas); fitCanvas();
const W = 900, H = 400, GY = 330, GT = 14;      // ukuran logis, garis tanah, tebal "bibir" tanah
const $ = id => document.getElementById(id);

// ---------- State ----------
let state = 'start', speed = 330, dist = 0, score = 0, lives = 3, shieldT = 0, invuln = 0, nextSpawn = 1.2, nextPower = 8, time = 0, flash = 0;
let hi = 0;
let B = null, BH = [], LT = [], bossWarn = false, warnT = 0, stage = 0, nextBoss = 1500, bgFrom = 0, bgTo = 0, bgT = 1, bannerQ = null, bossIntroT = 0, bossTint = '8,24,8', scoreD = 0, tScale = 1, hitStop = 0, bossAmb = 0, bossCycle = 0;
try { hi = +localStorage.getItem('shadowdash-hi') || 0; } catch (e) {}
$('hs0').textContent = hi;
// Koin & upgrade (tersimpan di localStorage)
let bank = 0, UPG = { kat: 0, shu: 0, kun: 0, shd: 0, mag: 0, hp: 0 };
try { bank = +localStorage.getItem('shadowdash-coins') || 0; Object.assign(UPG, JSON.parse(localStorage.getItem('shadowdash-upg') || '{}')); } catch (e) {}
const saveBank = () => { try { localStorage.setItem('shadowdash-coins', bank); } catch (e) {} };
const saveUpg = () => { try { localStorage.setItem('shadowdash-upg', JSON.stringify(UPG)); } catch (e) {} };
const UPDEF = [
  { k: 'kat', n: 'Lightning Katana', max: 5, cost: [100, 160, 240, 340, 480], v: l => `Cooldown ${(3 - .4 * l).toFixed(1)} s` },
  { k: 'shu', n: 'Shuriken Pouch',   max: 5, cost: [100, 150, 220, 320, 450], v: l => `Holds ${5 + l} shuriken` },
  { k: 'kun', n: 'Kunai Pouch',      max: 5, cost: [100, 150, 220, 320, 450], v: l => `Holds ${3 + l} kunai` },
  { k: 'shd', n: 'Sturdy Shield',    max: 5, cost: [100, 160, 240, 340, 480], v: l => `Shield lasts ${12 + 3 * l} s` },
  { k: 'mag', n: 'Coin Magnet',      max: 5, cost: [100, 160, 240, 340, 480], v: l => l ? `Pulls coins ${l * 45} px` : 'Not active' },
  { k: 'hp',  n: 'Extra Life',       max: 2, cost: [200, 400],                v: l => `${3 + l} lives` }
];
let maxLives = 3, shieldDur = 12, magR = 0, combo = 0, comboT = 0, mult = 1, runCoins = 0, coins = [], nextCoin = 2.5, coinChain = 0, coinChainT = 0, shopOpen = false;
const sfx = (n, a) => { if (window.SFX) SFX.play(n, a); };
function applyUpgrades() {
  maxLives = 3 + UPG.hp; shieldDur = 12 + 3 * UPG.shd; magR = UPG.mag * 45;
  WP.sh.max = 5 + UPG.shu; WP.ku.max = 3 + UPG.kun; WP.ka.cdMax = 3 - .4 * UPG.kat;
}
const P = { x: 110, y: GY, vy: 0, jumps: 0, duck: false, spin: 0, landT: 0, deadT: 0, w: 34, h: 54 };
let obs = [], pows = [], parts = [], amb = [], floats = [], decor = [], hist = [];
let assetErr = false, banner = 0, bannerName = '', bannerSub = '', lastBi = 0, shake = 0, stepT = 0;
let maxCombo = 0, paused = false, tipDone = (() => { try { return localStorage.getItem('shadowdash-tip') === '1'; } catch (e) { return false; } })(), comboI = 0, projs = [], slashFx = null, bonus = 0, wFail = 0, wFailK = '';
const WP = { sh: { n: 5, max: 5, reg: 0, cd: 0, cdMax: .28 }, ku: { n: 3, max: 3, reg: 0, cd: 0, cdMax: .45 }, ka: { cd: 0, cdMax: 3 } };
let overT = 0, overShown = false, deathSpeed = 330, nextFloat = 1, decorGap = 120, starT = 6, ambT = 0, lineT = 0, trailT = 0;
const BANNER_T = 2.8;

// ---------- Helpers ----------
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
function reset() {
  applyUpgrades(); speed = 330; dist = 0; score = 0; lives = maxLives; shieldT = 0; invuln = 0; time = 0; flash = 0;
  nextSpawn = 1.2; nextPower = 8; obs = []; pows = []; parts = []; amb = []; hist = []; lastBi = 0; banner = 0; shake = 0;
  overT = 0; overShown = false; decorGap = 120; nextFloat = 1;
  projs = []; slashFx = null; comboI = 0; bonus = 0; wFail = 0; Object.assign(WP.sh, { n: WP.sh.max, reg: 0, cd: 0 }); Object.assign(WP.ku, { n: WP.ku.max, reg: 0, cd: 0 }); WP.ka.cd = 0;
  maxCombo = 0; B = null; BH = []; LT = []; bossWarn = false; stage = 0; nextBoss = BIOME_LEN; bgFrom = bgTo = 0; bgT = 1; bannerQ = null; bossIntroT = 0; scoreD = 0; tScale = 1; hitStop = 0; bossAmb = 0;
  coins = []; combo = 0; comboT = 0; mult = 1; runCoins = 0; nextCoin = 2.5; coinChain = 0; coinChainT = 0;
  Object.assign(P, { y: GY, vy: 0, jumps: 0, duck: false, spin: 0, landT: 0, deadT: 0 });
  seedWorld();
}

// ---------- Aset ----------
// SPRITE_DATA + SPRITE_MAP (sprite.js), BG_DATA + BGFX_DATA (backgrounds.js). Fallback: file di assets/
const MAP = (typeof SPRITE_MAP !== 'undefined') ? SPRITE_MAP : null;
const SPR = new Image();
let RED = null, WHITE = null, GROUND = [];
SPR.onerror = () => { assetErr = true; };
SPR.onload = () => { try { initTextures(); } catch (e) { console.error(e); } };
SPR.src = (typeof SPRITE_DATA !== 'undefined') ? SPRITE_DATA : 'assets/sprites.png';
const ready = () => !!(MAP && SPR.complete && SPR.naturalWidth);
const fr = n => MAP && MAP[n];

const BG_SRC = (typeof BG_DATA !== 'undefined') ? BG_DATA : ['assets/bg_forest_day.jpg', 'assets/bg_castle_dusk.jpg', 'assets/bg_city_night.jpg'];
const ALT_SRC = (typeof BGALT_DATA !== 'undefined') ? BGALT_DATA : [null, 'assets/bg_castle_dusk_alt.jpg', 'assets/bg_city_night_alt.jpg'];
const FX_SRC = (typeof BGFX_DATA !== 'undefined') ? BGFX_DATA : ['forest_day', 'castle_dusk', 'city_night'].map(n => ['A', 'B', 'H'].map(t => `assets/fx_${n}_${t}.png`));
// hz = bagian tinggi gambar di mana tanah dimulai, far = kecepatan parallax langit
const BIOMES = [
  { name: 'Ninja Forest', sub: 'Day',  hz: .84, far: .25, dust: '#cfe6a0', gr: 'plat_grass_long', gt: null,                       fog: '190,255,190', pet: ['#ffb3cf', '#ff8fb8', '#ffd0e0'], flo: ['plat_grass_float', 'plat_wood_beam', 'plat_rope_bridge'], blk: ['plat_grass_small', 'plat_grass_med', 'plat_grass_slope'], dec: ['deco_sakura', 'deco_bonsai', 'deco_sign', 'deco_fence', 'deco_lantern', 'deco_bonsai'], fb: ['#4aa0d8', '#3f8a52'] },
  { name: 'Ninja Castle', sub: 'Dusk', hz: .88, far: .22, dust: '#f0cf9a', gr: 'plat_stone_long', gt: 'rgba(255,110,50,.22)',  fog: '255,170,110', pet: ['#ffb86a', '#ff8a4a'],             flo: ['plat_stone_thin', 'plat_wood_beam', 'plat_rope_bridge'],  blk: ['plat_stone_small', 'plat_stone_small', 'plat_stone_slope'], dec: ['deco_banner', 'deco_lantern', 'deco_bonsai', 'deco_sign', 'deco_fence', 'deco_banner'], fb: ['#fdb827', '#c4532d'] },
  { name: 'Ninja City', sub: 'Night',   hz: .85, far: .30, dust: '#b8c8e8', gr: 'plat_stone_long', gt: 'rgba(30,50,150,.40)',   fog: '140,200,255', pet: ['#9fc4ff'],                          flo: ['plat_stone_thin', 'plat_wood_beam', 'plat_rope_bridge'],  blk: ['plat_stone_small', 'plat_stone_small', 'plat_stone_slope'], dec: ['deco_lantern', 'deco_banner', 'deco_fence', 'deco_sign', 'deco_lantern', 'deco_banner'], fb: ['#10204a', '#0a1020'] }
];
BIOMES.forEach((B, i) => {
  B.img = new Image(); B.img.onerror = () => { assetErr = true; }; B.img.src = BG_SRC[i];
  B.alt = ALT_SRC[i] ? Object.assign(new Image(), { src: ALT_SRC[i] }) : null;      // varian tanpa matahari/bulan untuk tile cermin
  B.fx = FX_SRC[i].map(s => { const im = new Image(); im.src = s; return im; });     // [A, B, halo]
});
const BIOME_LEN = 1500;                       // poin skor per biome
const biomeIndex = () => bgT < .5 ? bgFrom : bgTo;      // biome changes only after a boss falls, then crossfades over ~3.4 s
const bgE = () => bgT * bgT * (3 - 2 * bgT);

// kilau (glow) additif, dibuat sekali
const GLOW = {};
[['o', '255,170,60'], ['c', '110,220,255'], ['w', '255,255,255'], ['r', '255,70,70'], ['y', '255,225,110'], ['p', '255,150,200'], ['g', '140,255,90']].forEach(([k, c]) => {
  const t = document.createElement('canvas'); t.width = t.height = 64; const g = t.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, `rgba(${c},.95)`); r.addColorStop(.35, `rgba(${c},.35)`); r.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); GLOW[k] = t;
});
function glow(x, y, r, col, a) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(a); ctx.drawImage(GLOW[col], x - r, y - r, r * 2, r * 2); ctx.restore();
}
function tint(color) {
  const c = document.createElement('canvas'); c.width = SPR.naturalWidth; c.height = SPR.naturalHeight; const g = c.getContext('2d');
  g.drawImage(SPR, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c;
}
function makeGround(b) {
  const f = fr(BIOMES[b].gr), m = 22, sw = f[2] - m * 2, GH = H - GY + GT, sc = GH / f[3], tw = Math.round(sw * sc);
  const c = document.createElement('canvas'); c.width = tw * 2; c.height = GH; const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(SPR, f[0] + m, f[1], sw, f[3], 0, 0, tw, GH);                                   // potongan tengah + cermin = tanpa sambungan
  g.save(); g.translate(tw * 2, 0); g.scale(-1, 1); g.drawImage(SPR, f[0] + m, f[1], sw, f[3], 0, 0, tw, GH); g.restore();
  if (BIOMES[b].gt) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = BIOMES[b].gt; g.fillRect(0, 0, c.width, GH); }
  return c;
}
function initTextures() { RED = tint('#ff3040'); WHITE = tint('#ffffff'); GROUND = [0, 1, 2].map(makeGround); }

// Gambar satu sprite atlas ke kotak tujuan (opsional dibalik)
function put(name, x, y, w, h, flip, atlas) {
  const f = fr(name); if (!f) return;
  if (flip) { ctx.save(); ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(atlas || SPR, f[0], f[1], f[2], f[3], 0, 0, w, h); ctx.restore(); }
  else ctx.drawImage(atlas || SPR, f[0], f[1], f[2], f[3], x, y, w, h);
}
function putSub(name, sx, sy, sw, sh, x, y, w, h) { const f = fr(name); ctx.drawImage(SPR, f[0] + sx, f[1] + sy, sw, sh, x, y, w, h); }

// ---------- Background (parallax, dicermin agar mulus) ----------
function tileMirror(img, sy, sh, dy, dh, scale, off, ref, alt, skipOdd) {
  ref = ref || img;
  const rw = ref.naturalWidth, iw = img.naturalWidth || img.width, r = iw / rw, tw = rw * scale;
  for (let k = Math.floor(off / tw); k * tw - off < W; k++) {
    const x = Math.floor(k * tw - off);
    if ((k & 1) && skipOdd) continue;
    ctx.save();
    if (k & 1) { const im2 = (alt && alt.complete && alt.naturalWidth) ? alt : img; ctx.translate(x + tw + 1, 0); ctx.scale(-1, 1); ctx.drawImage(im2, 0, sy * r, iw, sh * r, 0, dy, tw + 1, dh); }
    else ctx.drawImage(img, 0, sy * r, iw, sh * r, x, dy, tw + 1, dh);
    ctx.restore();
  }
}
function drawBiomeBG(b, a, fxK = 1) {
  const B = BIOMES[b], img = B.img;
  ctx.save(); ctx.globalAlpha = a;
  if (!img.complete || !img.naturalWidth) {
    const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, B.fb[0]); g.addColorStop(1, B.fb[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); return;
  }
  const hzPx = B.hz * img.naturalHeight, s = GY / hzPx, off = dist * B.far, top = GY - hzPx * s;
  ctx.imageSmoothingEnabled = true;
  tileMirror(img, 0, hzPx, top, hzPx * s, s, off, img, B.alt);
  // Efek cahaya: jendela & lentera berkedip, halo matahari/bulan bernapas, kilau air terjun
  a *= fxK; if (a <= .01) { ctx.restore(); return; }                                   // light effects only on the dominant side of a crossfade = cheaper + smoother
  const [fa, fb, fh] = B.fx;
  ctx.globalCompositeOperation = 'lighter';
  if (fh && fh.complete && fh.naturalWidth && b > 0) {
    ctx.globalAlpha = a * (.26 + .1 * Math.sin(time * .8)); tileMirror(fh, 0, hzPx, top, hzPx * s, s, off, img, null, true);
  }
  if (fa && fa.complete && fa.naturalWidth) {
    const f1 = b === 0 ? .35 + .3 * Math.sin(time * 3.2) : .6 + .25 * Math.sin(time * 5.1 + 1) + .15 * Math.sin(time * 17.3);
    ctx.globalAlpha = a * clamp(f1) * (b === 0 ? .8 : 1); tileMirror(fa, 0, hzPx, top, hzPx * s, s, off, img);
  }
  if (fb && fb.complete && fb.naturalWidth) {
    const f2 = b === 0 ? .35 + .3 * Math.sin(time * 3.2 + 2.2) : .55 + .25 * Math.sin(time * 4.3 + 3) + .15 * Math.sin(time * 13.7 + 2);
    ctx.globalAlpha = a * clamp(f2) * (b === 0 ? .8 : 1); tileMirror(fb, 0, hzPx, top, hzPx * s, s, off, img);
  }
  ctx.restore();
}
const biomeFade = () => bgT < 1 ? bgE() : 0;
function drawBackground() {
  if (bgT >= 1) drawBiomeBG(bgTo, 1);
  else { const e = bgE(); drawBiomeBG(bgFrom, 1, Math.max(0, 1 - 2 * e)); drawBiomeBG(bgTo, e, Math.max(0, 2 * e - 1)); }
}

// ---------- Platform tanah (aset platform) ----------
function drawGroundTex(b, a) {
  const g = GROUND[b]; if (!g) return;
  ctx.save(); ctx.globalAlpha = a; ctx.imageSmoothingEnabled = true;
  const w = g.width, off = dist % w;
  for (let x = -off; x < W; x += w) ctx.drawImage(g, Math.floor(x), GY - GT);
  ctx.restore();
}
function drawGround() {
  const b = biomeIndex(), f = biomeFade();
  if (!ready() || !GROUND.length) { ctx.fillStyle = '#2a2a2a'; ctx.fillRect(0, GY, W, H - GY); return; }
  if (bgT >= 1) drawGroundTex(bgTo, 1); else { drawGroundTex(bgFrom, 1); drawGroundTex(bgTo, bgE()); }
  const g = ctx.createLinearGradient(0, GY - GT, 0, GY + 10); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, GY - GT, W, 24);
}

// ---------- Platform melayang & dekorasi (parallax tengah) ----------
function spawnFloat(x) {
  const B = BIOMES[biomeIndex()];
  floats.push({ n: pick(B.flo), x: x == null ? W + 120 : x, y: rnd(58, 170), s: rnd(.5, .78), ph: Math.random() * 6 });
}
function spawnDecor(x) {
  const B = BIOMES[biomeIndex()], n = pick(B.dec);
  decor.push({ n, x: x == null ? W + 80 : x, ph: Math.random() * 6, petal: 0 });
}
function seedWorld() {
  floats = []; decor = [];
  for (let i = 0; i < 3; i++) spawnFloat(120 + i * 330 + rnd(-40, 40));
  for (let x = 220; x < W; x += rnd(200, 420)) spawnDecor(x);
}
function drawFloats() {
  if (!ready()) return;
  for (const f of floats) {
    const fm = fr(f.n), w = fm[2] * f.s, h = fm[3] * f.s, by = Math.sin(time * 1.4 + f.ph) * 4;
    ctx.save(); ctx.globalAlpha = .8; ctx.translate(f.x + w / 2, f.y + by + h / 2); ctx.rotate(Math.sin(time * 1.1 + f.ph) * .018);
    put(f.n, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}
const DSC = { deco_sakura: .85, deco_bonsai: .78, deco_sign: .6, deco_fence: .7, deco_lantern: .8, deco_banner: .74 };
function drawDecor() {
  if (!ready()) return;
  for (const d of decor) {
    const fm = fr(d.n), s = DSC[d.n] || .7, w = fm[2] * s, h = fm[3] * s, by = GY - 6;
    ctx.save(); ctx.globalAlpha = .94; ctx.translate(d.x, by);
    if (d.n === 'deco_banner') ctx.transform(1, 0, Math.sin(time * 2.6 + d.ph) * .07, 1, 0, 0);       // spanduk berkibar
    else if (d.n === 'deco_sakura' || d.n === 'deco_bonsai') ctx.rotate(Math.sin(time * 1.3 + d.ph) * .015);   // pohon bergoyang
    put(d.n, -w / 2, -h, w, h);
    ctx.restore();
    if (d.n === 'deco_lantern') {                                                      // lampu lentera berkedip
      const fl = .55 + .2 * Math.sin(time * 9 + d.ph) + .1 * Math.sin(time * 23 + d.ph);
      glow(d.x + w * .3, by - h * .62, 46, 'o', fl * (biomeIndex() === 0 ? .55 : .9));
    }
  }
}

// ---------- Efek global ----------
const vig = document.createElement('canvas'); vig.width = W; vig.height = H;
{ const g = vig.getContext('2d'), r = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
const fogTex = BIOMES.map((B, n) => {
  const t = document.createElement('canvas'); t.width = W; t.height = 250; const g = t.getContext('2d'), c = B.fog;
  for (let i = 0; i < 9; i++) {
    const x = i * W / 9 + hash(i + n * 9) * 60, y = 100 + hash(i * 3 + n) * 50, r = 50 + hash(i * 7 + n) * 40;
    for (const ox of [-W, 0, W]) {
      const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r);
      gr.addColorStop(0, `rgba(${c},.5)`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x + ox - r, y - r, r * 2, r * 2);
    }
  }
  return t;
});
function biomeFX(b, a) {
  if (a <= 0) return;
  ctx.save();
  const ox = -((time * 18 + dist * .35) % W);
  ctx.globalAlpha = a * (b === 1 ? .35 : .5);
  ctx.drawImage(fogTex[b], ox, GY - 170); ctx.drawImage(fogTex[b], ox + W, GY - 170);
  ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter';
  if (b !== 1) {                                                                       // berkas cahaya matahari / bulan
    for (let i = 0; i < 4; i++) {
      const x = 140 + i * 230 + Math.sin(time * .5 + i * 2) * 30, w = 50 + i * 12;
      const g = ctx.createLinearGradient(0, 0, 0, GY);
      g.addColorStop(0, b === 0 ? 'rgba(255,250,190,.17)' : 'rgba(150,190,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w - 90, GY); ctx.lineTo(x - 90, GY); ctx.fill();
    }
  } else {                                                                             // cahaya senja + riak panas
    const g = ctx.createLinearGradient(0, 0, 0, GY);
    g.addColorStop(0, `rgba(255,150,60,${.14 + Math.sin(time * 1.5) * .03})`); g.addColorStop(1, 'rgba(255,110,40,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, GY);
    ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = 'rgba(255,220,170,.18)'; ctx.lineWidth = 2;
    for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) { const y = GY - 20 - j * 9 + Math.sin(x * .03 + time * 3 + j) * 2.5; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
  }
  ctx.restore();
}
function drawFX() { if (bgT >= 1) biomeFX(bgTo, 1); else { const e = bgE(); biomeFX(bgFrom, 1 - e); biomeFX(bgTo, e); } }

// ---------- Partikel ambient: daun & kelopak sakura, bara api, kunang-kunang, bintang jatuh, garis kecepatan ----------
function updateAmbient(dt, ws) {
  const b = biomeIndex();
  if ((ambT -= dt) <= 0 && amb.length < 90) {
    if (b === 0) {
      ambT = .22;
      if (Math.random() < .5) amb.push({ k: 'leaf', x: Math.random() * (W + 200), y: -10, vy: 45 + Math.random() * 40, f: .45, ph: Math.random() * 6, s: 5 + Math.random() * 5, c: pick(['#8fd45a', '#4c9a58', '#b9e36a']), life: 99, age: 0 });
      else amb.push({ k: 'petal', x: Math.random() * (W + 200), y: -10, vy: 35 + Math.random() * 30, f: .5, ph: Math.random() * 6, s: 4 + Math.random() * 3, c: pick(BIOMES[0].pet), life: 99, age: 0 });
    } else if (b === 1) {
      ambT = .09;
      amb.push({ k: 'ember', x: Math.random() * (W + 100), y: H - 20 - Math.random() * 40, vy: -(30 + Math.random() * 50), f: .5, ph: Math.random() * 6, life: 3 + Math.random() * 3, age: 0 });
      if (Math.random() < .25) amb.push({ k: 'petal', x: Math.random() * (W + 200), y: -10, vy: 40 + Math.random() * 30, f: .5, ph: Math.random() * 6, s: 4 + Math.random() * 3, c: pick(BIOMES[1].pet), life: 99, age: 0 });
    } else {
      ambT = .2;
      amb.push({ k: 'fly', x: Math.random() * W, y: 60 + Math.random() * (GY - 90), f: .25, ph: Math.random() * 6, life: 5 + Math.random() * 4, age: 0 });
    }
  }
  if (b === 2 && (starT -= dt) <= 0) {                                                  // bintang jatuh di langit malam
    starT = rnd(5, 10); amb.push({ k: 'star', x: rnd(W * .4, W), y: rnd(10, 90), vx: -rnd(500, 700), vy: rnd(140, 220), f: 0, len: 70, life: .7, age: 0 });
  }
  if (ws > 480 && (lineT -= dt) <= 0) { lineT = .05; amb.push({ k: 'line', x: W + 10, y: Math.random() * GY, vx: -(900 + Math.random() * 600), f: 0, len: 60 + Math.random() * 90, life: 99, age: 0 }); }
  for (const p of amb) {
    p.age += dt; p.x += (p.vx || 0) * dt - ws * p.f * dt;
    if (p.k === 'leaf' || p.k === 'petal') { p.y += p.vy * dt; p.x += Math.sin(time * 2 + p.ph) * 22 * dt; }
    if (p.k === 'fly') p.y += Math.sin(time * 1.5 + p.ph) * 14 * dt;
    if (p.k === 'ember') { p.y += p.vy * dt; p.x += Math.sin(time * 3 + p.ph) * 16 * dt; }
    if (p.k === 'star') p.y += p.vy * dt;
  }
  amb = amb.filter(p => p.x > -150 && p.y < H && p.y > -40 && p.age < p.life);
}
function drawAmbient() {
  for (const p of amb) {
    if (p.k === 'leaf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(time * 2 + p.ph); ctx.fillStyle = p.c; ctx.globalAlpha = .85; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .45, 0, 0, 7); ctx.fill(); ctx.restore(); }
    else if (p.k === 'petal') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(time * 1.6 + p.ph); ctx.scale(1, .55 + .45 * Math.sin(time * 3 + p.ph)); ctx.fillStyle = p.c; ctx.globalAlpha = .9; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .6, 0, 0, 7); ctx.fill(); ctx.restore(); }
    else if (p.k === 'ember') { const a = Math.sin(Math.PI * p.age / p.life); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * .9; ctx.fillStyle = '#ffb347'; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); ctx.globalAlpha = a * .25; ctx.drawImage(GLOW.o, p.x - 8, p.y - 8, 16, 16); ctx.restore(); }
    else if (p.k === 'star') { const a = Math.sin(Math.PI * p.age / p.life); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; const g = ctx.createLinearGradient(p.x, p.y, p.x + p.len, p.y - p.len * .3); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len, p.y - p.len * .3); ctx.stroke(); ctx.restore(); }
    else if (p.k === 'line') { ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len, p.y); ctx.stroke(); }
    else {
      const a = Math.sin(Math.PI * p.age / p.life) * (.65 + .35 * Math.sin(time * 6 + p.ph));
      ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 12); g.addColorStop(0, 'rgba(255,230,100,.9)'); g.addColorStop(1, 'rgba(255,230,100,0)');
      ctx.fillStyle = g; ctx.fillRect(p.x - 12, p.y - 12, 24, 24); ctx.restore();
      ctx.fillStyle = '#fff6b0'; ctx.globalAlpha = Math.max(0, a); ctx.fillRect(p.x - 1, p.y - 1, 3, 3); ctx.globalAlpha = 1;
    }
  }
}

// ---------- Partikel gameplay ----------
function add(q) { if (parts.length < 600) parts.push(q); }
function dust(x) { add({ x, y: GY - 2, vx: -60 - Math.random() * 80, vy: -40 - Math.random() * 60, l: .4, ml: .4, c: BIOMES[biomeIndex()].dust, s: 4 + Math.random() * 3 }); }
function burst(x, y, col, n = 12) { for (let i = 0; i < n; i++) add({ x, y, vx: (Math.random() - .5) * 300, vy: -Math.random() * 280, l: .6, ml: .6, c: col, s: 5 }); }
function ring(x, y, r0, r1, col, l = .4, flat = 1) { add({ k: 'ring', x, y, r: r0, r0, r1, l, ml: l, c: col, flat, vx: 0, vy: 0, g: 0 }); }
function puff(x, y, col, s, l, vx, vy) { add({ k: 'smoke', x, y, vx, vy, g: -20, l, ml: l, c: col, s }); }
function spark(x, y, vx, vy, c) { add({ k: 'spark', x, y, vx, vy, g: 700, l: .35, ml: .35, c: c || '#ffc860' }); }
function ember(x, y, c) { add({ k: 'ember', x, y, vx: rnd(-25, 25), vy: -rnd(50, 130), g: -40, l: rnd(.5, .9), ml: .9, c: c || '#ffb347' }); }
function updateParts(dt) {
  for (const q of parts) {
    q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g == null ? 900 : q.g) * dt; q.l -= dt;
    if (q.k === 'ring') q.r = q.r0 + (q.r1 - q.r0) * (1 - q.l / q.ml);
  }
  parts = parts.filter(q => q.l > 0);
}
function drawParts() {
  for (const q of parts) {
    const a = Math.max(0, q.l / (q.ml || .6));
    if (q.k === 'ring') { ctx.save(); ctx.globalAlpha = a * .8; ctx.strokeStyle = q.c; ctx.lineWidth = 1.5 + a * 2.5; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r, q.r * q.flat, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    else if (q.k === 'smoke') { ctx.save(); ctx.globalAlpha = a * .6; ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.s * (1 + (1 - a) * 1.6), 0, 7); ctx.fill(); ctx.restore(); }
    else if (q.k === 'spark') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.strokeStyle = q.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * .035, q.y - q.vy * .035); ctx.stroke(); ctx.restore(); }
    else if (q.k === 'ember') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = q.c; ctx.fillRect(q.x - 1.5, q.y - 1.5, 3, 3); ctx.globalAlpha = a * .3; ctx.drawImage(GLOW.o, q.x - 7, q.y - 7, 14, 14); ctx.restore(); }
    else if (q.k === 'text') { ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.6); ctx.font = '15px Bungee, Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.fillStyle = q.txt[0] === '-' ? '#ff9a8a' : '#ffd24a'; ctx.strokeText(q.txt, q.x, q.y); ctx.fillText(q.txt, q.x, q.y); ctx.restore(); }
    else if (q.k === 'petal') { ctx.save(); ctx.globalAlpha = a; ctx.translate(q.x, q.y); ctx.rotate(time * 3 + q.x); ctx.fillStyle = q.c; ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.4, 0, 0, 7); ctx.fill(); ctx.restore(); }
    else { ctx.globalAlpha = a; ctx.fillStyle = q.c; ctx.fillRect(q.x, q.y, q.s || 5, q.s || 5); }
  }
  ctx.globalAlpha = 1;
}

// ---------- Pemain: ninja (lari, jalan, lompat, kalah) ----------
const NS = .82;                                        // skala gambar sprite ninja
ctx.imageSmoothingQuality = 'high';
function drawFallbackNinja() {
  const d = P.duck && P.y >= GY - 1, h = d ? 32 : 54;
  ctx.save(); ctx.translate(P.x, P.y);
  if (invuln > 0 && Math.floor(invuln * 14) % 2) ctx.globalAlpha = .3;
  ctx.fillStyle = '#3a3d44'; ctx.beginPath(); ctx.roundRect(-14, -h, 28, h - 4, 10); ctx.fill();
  ctx.fillStyle = '#f4c79a'; ctx.fillRect(-2, -h + 10, 14, 8);
  ctx.fillStyle = '#8a1f1f'; ctx.fillRect(-16, -h + 6, 32, 4);
  ctx.restore();
}
// Frame pakai titik jangkar: x tengah badan, y garis tanah
function ninjaSprite(name, x, y, rot, alpha, atlas) {
  const f = fr(name); if (!f) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y);
  if (rot) { ctx.translate(0, -28); ctx.rotate(rot); ctx.translate(0, 28); }
  ctx.drawImage(atlas || SPR, f[0], f[1], f[2], f[3], -f[4] * NS, -f[5] * NS, f[2] * NS, f[3] * NS);
  ctx.restore();
}
function poseOf() {
  const air = P.y < GY - 1;
  if (state === 'over') return { n: air ? 'dead0' : 'dead' + Math.min(4, Math.floor(P.deadT / .14)), rot: air ? Math.min(.6, P.deadT * 2 + overT) : 0 };
  if (state === 'start') return { n: 'walk' + (Math.floor(time * 7) % 4), rot: 0 };
  if (air) {
    if (P.spin > 0) return { n: 'jump1', rot: (1 - P.spin / .45) * Math.PI * 2 };       // salto lompat ganda
    return { n: P.vy < 0 ? (P.vy < -620 ? 'jump0' : 'jump1') : 'jump2', rot: 0 };
  }
  if (P.duck || P.landT > 0) return { n: 'jump3', rot: 0 };                                // merunduk / mendarat
  return { n: 'run' + (Math.abs(Math.floor(dist / 26)) % 6), rot: 0 };
}
function drawNinja() {
  if (!ready()) { drawFallbackNinja(); return; }
  const pose = poseOf(), blink = state === 'play' && invuln > 0 && Math.floor(invuln * 14) % 2;
  if (state === 'play' && RED) {                                                           // bayangan merah (jejak kecepatan)
    for (const age of [.06, .12, .18]) {
      let h = null; for (let i = hist.length - 1; i >= 0; i--) if (hist[i].t <= time - age) { h = hist[i]; break; } if (!h) continue;
      const k = (speed - 330) / 430;
      ctx.save(); ctx.globalAlpha = (.34 - age * 1.2) * clamp(.35 + k + (P.y < GY - 1 ? .3 : 0)); ctx.globalCompositeOperation = 'lighter';
      ninjaSprite(h.n, P.x - speed * age * .75, h.y, h.rot, 1, RED); ctx.restore();
    }
  }
  if (shieldT > 0 && RED) glow(P.x, P.y - 30, 56, 'c', .3 + Math.sin(time * 8) * .1);
  ctx.save(); if (blink) ctx.globalAlpha = .3;
  ninjaSprite(pose.n, P.x, P.y, pose.rot, 1);
  if (WHITE && state === 'play' && invuln > 1.25) { ctx.globalAlpha = (invuln - 1.25) * 3.2; ninjaSprite(pose.n, P.x, P.y, pose.rot, 1, WHITE); }   // kilat putih saat terkena
  ctx.restore();
  if (shieldT > 0 && fr('ic_shield')) {
    const f = fr('ic_shield'), h = 18, w = h * f[2] / f[3], c = Math.cos(time * 4), sx = (Math.abs(c) < .2 ? .2 : Math.abs(c)) * (c < 0 ? -1 : 1);
    ctx.save(); ctx.translate(P.x, P.y - (P.duck && P.y >= GY - 1 ? 52 : 78) + Math.sin(time * 5) * 2); ctx.scale(sx, 1); put('ic_shield', -w / 2, -h / 2, w, h); ctx.restore();
  }
  if (shieldT > 0) {
    const d = P.duck && P.y >= GY - 1;
    ctx.save(); ctx.globalAlpha = .55 + Math.sin(time * 8) * .15; ctx.strokeStyle = '#6fe3ff'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(111,227,255,.2)'; ctx.beginPath(); ctx.arc(P.x, P.y - (d ? 20 : 30), d ? 36 : 44, 0, 7); ctx.fill(); ctx.stroke();
    ctx.setLineDash([6, 10]); ctx.lineDashOffset = -time * 40; ctx.globalAlpha = .8; ctx.beginPath(); ctx.arc(P.x, P.y - (d ? 20 : 30), (d ? 36 : 44) + 5, 0, 7); ctx.stroke(); ctx.restore();
  }
}
const pBox = () => { const h = P.duck && P.y >= GY - 1 ? 34 : 56; return { x: P.x - 13, y: P.y - h + 2, w: 28, h: h - 4 }; };

// ---------- Rintangan / jebakan ----------
// s = skala gambar, hb = kotak tabrak [x, y, w, h] sebagai pecahan dari kotak gambar
const OB = {
  spike:     { spr: 'trap_spikes',    s: 1.05, hb: [.08, .22, .84, .78] },
  saw:       { spr: 'trap_saw',       s: .82, hb: [.12, .1, .76, .9] },
  fire:      { spr: 'trap_fire',      s: .62, hb: [.2, .12, .6, .88] },
  lava:      { spr: 'trap_lava',      s: .78, hb: [.05, .3, .9, .7] },
  crate:     { spr: 'deco_crate',     s: .9,  hb: [.05, .05, .9, .95] },
  barrel:    { spr: 'deco_barrel',    s: .88, hb: [.08, .05, .84, .95] },
  rock:      { spr: 'deco_rock',      s: .62, hb: [.15, .2, .7, .8] },
  spikewall: { spr: 'trap_spikewall', s: .76, hb: [.0, .02, 1, .98] }
};
const BLK_HB = { plat_grass_small: [.08, .1, .84, .9], plat_grass_med: [.08, .1, .84, .9], plat_stone_small: [.08, .1, .84, .9], plat_grass_slope: [.3, .35, .7, .65], plat_stone_slope: [.3, .35, .7, .65] };
// [hp, poin]. Shuriken = 1 damage, kunai = 2 (menembus yang hancur), katana = 4. Lava tidak bisa dihancurkan.
const STAT = { spike: [1, 5], saw: [3, 20], fire: [2, 10], lava: [Infinity, 0], crate: [1, 10], barrel: [1, 10], rock: [3, 12], spikewall: [3, 15], block: [3, 15], rockfall: [1, 15], rubble: [2, 8], mace: [2, 25], ball: [1, 20] };
const DEBRIS = { spike: '#cfd6e4', saw: '#aab3c4', fire: '#ff9a30', crate: '#b87a3c', barrel: '#9b6a3a', block: '#8a9a6a', rock: '#8c8a84', spikewall: '#9aa0b0', mace: '#454955', ball: '#454955', rockfall: '#8c8a84', rubble: '#8c8a84' };
function addObs(o) { const st = STAT[o.k] || [1, 5]; o.hp = st[0]; o.pts = st[1]; o.hit = 0; obs.push(o); }
const GROUND_KINDS = ['spike', 'spike', 'spike', 'saw', 'saw', 'fire', 'lava', 'crate', 'barrel', 'block', 'block', 'spikewall', 'rock', 'rockfall', 'rockfall'];
const MACE_L = GY - 56 + 10;                                    // panjang rantai (dari titik gantung di atas layar)
const maceC = o => { const th = Math.sin(time * 2.4 + o.ph) * .15; return { th, x: o.x + 20 + Math.sin(th) * MACE_L, y: -10 + Math.cos(th) * MACE_L }; };
const ballC = o => ({ x: o.x + 19, y: GY - 19 - Math.abs(Math.sin(time * 3 + o.ph)) * 10 });
const RF = { big: [0, 86, 39, 32], mid: [1, 52, 28, 26], sm: [30, 70, 19, 18] };    // potongan batu di sprite trap_rockfall

function spawnObstacle() {
  const r = Math.random(), hard = Math.min(score / 3000, .5), b = biomeIndex();
  if (r < .56 - hard * .15) {
    let k = pick(GROUND_KINDS);
    if (!ready()) k = 'rock';
    if (k === 'rockfall') { addObs({ k, x: W + 30, st: 0, ry: -120, rv: 0, w: 40, h: 0, ph: Math.random() * 6 }); return; }
    if (k === 'spike') {
      const f = fr('trap_spikes'), n = 2 + (Math.random() * (1 + hard * 3) | 0), s = OB.spike.s;
      addObs({ k, x: W + 30, n, w: f[2] * s * n / 5, h: f[3] * s, hb: OB.spike.hb, ph: Math.random() * 6, sp: 0 }); return;
    }
    let name, hb, s, flip = false;
    if (k === 'block') { name = pick(BIOMES[b].blk); hb = BLK_HB[name]; s = .62; flip = /slope/.test(name); }
    else { name = OB[k].spr; hb = OB[k].hb; s = OB[k].s; }
    const f = fr(name) || [0, 0, 44, 40];
    addObs({ k, x: W + 30, spr: name, flip, w: f[2] * s, h: f[3] * s, hb: hb || OB.rock.hb, ph: Math.random() * 6, sp: 0, ft: 0 });
  } else if (r < .8) addObs({ k: 'mace', x: W + 30, w: 40, h: 40, ph: Math.random() * 6 });          // bola berduri bergantung: merunduk
  else addObs({ k: 'ball', x: W + 30, w: 38, h: 38, ph: Math.random() * 6, rot: 0 });                // bola berduri melompat: lompat
}
function oBox(o) {
  if (o.k === 'mace') { const c = maceC(o); return { x: c.x - 14, y: c.y - 14, w: 28, h: 28 }; }
  if (o.k === 'ball') { const c = ballC(o); return { x: c.x - 14, y: c.y - 14, w: 28, h: 28 }; }
  if (o.k === 'rockfall') return o.st === 1 ? { x: o.x + 3, y: o.ry - 80, w: 34, h: 80 } : null;
  if (o.k === 'rubble') return { x: o.x + 4, y: GY - 38, w: 36, h: 36 };
  const hb = o.hb; return { x: o.x + hb[0] * o.w, y: GY - o.h + hb[1] * o.h, w: hb[2] * o.w, h: hb[3] * o.h };
}
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function updateObs(o, dt, ws) {
  if (o.hit > 0) o.hit -= dt;
  if (o.x > W + 40) return;
  if (o.k === 'saw') { if ((o.sp -= dt) <= 0) { o.sp = rnd(.05, .12); spark(o.x + o.w * (Math.random() < .5 ? .15 : .85), GY - 6, rnd(-160, 160), -rnd(120, 260)); } }
  else if (o.k === 'fire') { if ((o.sp -= dt) <= 0) { o.sp = .07; ember(o.x + o.w / 2 + rnd(-8, 8), GY - o.h * .75); } }
  else if (o.k === 'lava') {
    if ((o.sp -= dt) <= 0) { o.sp = .1; ember(o.x + rnd(.1, .9) * o.w, GY - o.h * .6, '#ff7a2a'); }
    if (Math.random() < dt * 3) ring(o.x + rnd(.15, .85) * o.w, GY - o.h * .55, 1, 7, 'rgba(255,200,80,.9)', .5, .5);   // gelembung lava
  } else if (o.k === 'mace') { const c = maceC(o); if (Math.random() < dt * 8) add({ x: c.x, y: c.y + 16, vx: 0, vy: 20, g: 0, l: .3, ml: .3, c: 'rgba(160,160,170,.8)', s: 2 }); }
  else if (o.k === 'rockfall') {
    if (o.st === 0 && o.x - P.x < Math.max(speed, 300) * 1.0) { o.st = 1; o.rv = 0; }
    if (o.st === 1) {
      o.rv += 1900 * dt; o.ry += o.rv * dt;
      if (Math.random() < dt * 20) add({ x: o.x + rnd(0, 40), y: o.ry - rnd(0, 80), vx: rnd(-30, 30), vy: -rnd(0, 40), g: 0, l: .3, ml: .3, c: 'rgba(150,140,130,.8)', s: 3 });
      if (o.ry >= GY) {                                               // jatuh ke tanah -> jadi puing yang harus dilompati
        sfx('rock'); o.k = 'rubble'; o.h = 36; o.w = 44; o.hp = STAT.rubble[0]; o.pts = STAT.rubble[1]; shake = Math.max(shake, .22);
        for (let i = 0; i < 8; i++) dust(o.x + rnd(0, 44));
        for (let i = 0; i < 6; i++) spark(o.x + 20, GY - 8, rnd(-200, 200), -rnd(100, 300), '#d8cbb0');
        ring(o.x + 22, GY - 2, 6, 60, 'rgba(230,220,200,.9)', .45, .25);
      }
    }
  }
}
function shadowAt(cx, w, y = GY + 2, a = .28) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(cx, y, w, 5, 0, 0, 7); ctx.fill(); }
function twinkle(x, y, r, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); ctx.restore(); }

function drawObs(o) {
  if (o.x > W + 60 && o.k !== 'rockfall') return;
  if (!ready() && o.k !== 'rockfall') { ctx.fillStyle = '#c33'; const bx = oBox(o); ctx.fillRect(bx.x, bx.y, bx.w, bx.h); return; }
  ctx.save();
  const k = o.k;
  if (k === 'spike') {
    const f = fr('trap_spikes'); shadowAt(o.x + o.w / 2, o.w / 2);
    ctx.drawImage(SPR, f[0], f[1], f[2] * o.n / 5, f[3], o.x, GY - o.h, o.w, o.h);
    for (let i = 0; i < o.n; i++) { const ph = (time * 1.3 + o.ph + i * .8) % 3; if (ph < .4) twinkle(o.x + (i + .5) * o.w / o.n, GY - o.h + 5, 5 * Math.sin(ph / .4 * Math.PI) + 1, Math.sin(ph / .4 * Math.PI)); }
  } else if (k === 'saw') {
    shadowAt(o.x + o.w / 2, o.w * .45);
    ctx.translate(0, (Math.random() - .5) * 1.2);                                                     // getaran
    put(o.spr, o.x, GY - o.h, o.w, o.h);
    const cx = o.x + o.w * .5, cy = GY - o.h + o.h * .615, lim = GY - o.h + o.h * .77;
    ctx.save(); ctx.beginPath(); ctx.rect(o.x - 4, GY - o.h - 6, o.w + 8, lim - (GY - o.h - 6)); ctx.clip();
    ctx.translate(cx, cy); ctx.rotate(time * 16 + o.ph);
    for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, o.w * .36, 0, .5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(o.w * .33, -1, 5, 2); }
    ctx.restore();
    glow(cx, cy, 44, 'w', .12 + .06 * Math.sin(time * 30));
  } else if (k === 'fire') {
    const f = fr('trap_fire'), s = OB.fire.s, split = 58, top = GY - o.h;
    shadowAt(o.x + o.w / 2, o.w * .5);
    glow(o.x + o.w / 2, GY - o.h * .62, 70, 'o', .38 + .12 * Math.sin(time * 19) + .05 * Math.sin(time * 41));
    putSub('trap_fire', 0, split, f[2], f[3] - split, o.x, top + split * s, o.w, (f[3] - split) * s);                 // mangkuk
    ctx.save(); ctx.translate(o.x + o.w / 2, top + split * s); ctx.scale(1 + .04 * Math.sin(time * 9 + o.ph), 1 + .08 * Math.sin(time * 12 + o.ph * 2));
    putSub('trap_fire', 0, 0, f[2], split, -o.w / 2, -split * s, o.w, split * s); ctx.restore();                      // api menari
  } else if (k === 'lava') {
    shadowAt(o.x + o.w / 2, o.w * .5);
    put(o.spr, o.x, GY - o.h, o.w, o.h);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .12 + .1 * Math.sin(time * 3 + o.x * .05); ctx.fillStyle = '#ff9a30';
    ctx.fillRect(o.x + o.w * .1, GY - o.h * .72, o.w * .8, o.h * .55); ctx.restore();
    glow(o.x + o.w / 2, GY - o.h * .6, o.w * .85, 'o', .3 + .1 * Math.sin(time * 4 + o.ph));
  } else if (k === 'crate' || k === 'barrel' || k === 'rock' || k === 'block') {
    shadowAt(o.x + o.w / 2, o.w * .5);
    put(o.spr, o.x, GY - o.h, o.w, o.h, o.flip);
  } else if (k === 'spikewall') {
    shadowAt(o.x + o.w / 2, o.w);
    put(o.spr, o.x, GY - o.h, o.w, o.h);
    const ph = (time * 1.1 + o.ph) % 2.4; if (ph < .5) twinkle(o.x + 1, GY - o.h * (.2 + .17 * (Math.floor(time + o.ph) % 5)), 5, Math.sin(ph / .5 * Math.PI));
  } else if (k === 'mace') {
    const c = maceC(o), px = o.x + 20, py = -10;
    ctx.strokeStyle = '#2a2d36'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    const n = Math.round(Math.hypot(c.x - px, c.y - py) / 11), dx = (c.x - px) / n, dy = (c.y - py) / n;
    for (let i = 0; i < n; i++) {                                                                       // mata rantai
      const lx = px + dx * (i + .5), ly = py + dy * (i + .5); ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2);
      ctx.strokeStyle = i % 2 ? '#7d8494' : '#3a3e4a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, i % 2 ? 2 : 3.2, 5.5, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = '#20232a'; ctx.fillRect(px - 8, 0, 16, 6);
    glow(c.x, c.y, 40, 'r', .16 + .06 * Math.sin(time * 6));
    ctx.translate(c.x, c.y); ctx.rotate(-c.th * 2.5 + time * .6);
    putSub('trap_mace', 0, 62, 52, 43, -22, -21, 44, 36 + 7);
  } else if (k === 'ball') {
    const c = ballC(o); shadowAt(c.x, 16 - (GY - c.y - 19) * .3, GY + 2, .3);
    for (let i = 3; i >= 1; i--) { ctx.save(); ctx.globalAlpha = .12 * (4 - i); ctx.translate(c.x + i * 9, c.y); ctx.rotate(time * 7 + o.ph - i * .4); put('trap_ball', -19, -18, 38, 36); ctx.restore(); }   // jejak gerak
    glow(c.x, c.y, 36, 'r', .2 + .08 * Math.sin(time * 7));
    ctx.translate(c.x, c.y); ctx.rotate(time * 7 + o.ph); put('trap_ball', -19, -18, 38, 36);
  } else if (k === 'rubble') {
    shadowAt(o.x + 22, 24);
    putSub('trap_rockfall', ...RF.big, o.x, GY - 33, 40, 33); putSub('trap_rockfall', ...RF.mid, o.x + 14, GY - 55, 28, 26);
    putSub('trap_rockfall', ...RF.sm, o.x + 2, GY - 52, 19, 18);
  } else if (k === 'rockfall') {
    const cx = o.x + 20;
    if (o.x < W + 20) {                                                      // penanda bahaya di tanah
      const pul = .5 + .5 * Math.sin(time * (o.st ? 24 : 10));
      ctx.save(); ctx.globalAlpha = (o.st ? .55 : .25) + pul * .25; ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.ellipse(cx, GY + 1, 26, 6, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ff6b5e'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      for (let i = 0; i < 2; i++) { const y = GY - 24 - i * 12 - pul * 4; ctx.globalAlpha = .6 - i * .2; ctx.beginPath(); ctx.moveTo(cx - 8, y - 6); ctx.lineTo(cx, y + 2); ctx.lineTo(cx + 8, y - 6); ctx.stroke(); }
      ctx.restore();
    }
    if (o.st === 1 && ready()) {
      ctx.translate(cx, o.ry); const t = o.rv * .004;
      ctx.save(); ctx.rotate(t * .5); putSub('trap_rockfall', ...RF.big, -20, -33, 40, 33); ctx.restore();
      ctx.save(); ctx.translate(-4, -46); ctx.rotate(-t); putSub('trap_rockfall', ...RF.mid, -14, -13, 28, 26); ctx.restore();
      ctx.save(); ctx.translate(10, -72); ctx.rotate(t * 1.5); putSub('trap_rockfall', ...RF.sm, -9, -9, 19, 18); ctx.restore();
    }
  }
  ctx.restore();
}

// ---------- Power-up ----------
function heartPath(x, y, s) {
  ctx.beginPath(); ctx.moveTo(x, y + s * .35);
  ctx.bezierCurveTo(x - s, y - s * .4, x - s * .5, y - s, x, y - s * .45);
  ctx.bezierCurveTo(x + s * .5, y - s, x + s, y - s * .4, x, y + s * .35 + s * .65); ctx.closePath();
}
function drawPower(p) {
  const y = p.y + Math.sin(time * 4 + p.x) * 5, heart = p.t === 'heart';
  glow(p.x, y, 34 + Math.sin(time * 6) * 4, heart ? 'r' : 'c', .45);
  if (ready() && fr('ic_heart')) {
    const c = Math.cos(time * 3.2 + p.x * .02), sx = (Math.abs(c) < .16 ? .16 : Math.abs(c)) * (c < 0 ? -1 : 1);      // berputar pada sumbu tegak
    ctx.save(); ctx.translate(p.x, y); ctx.scale(sx, 1 + Math.sin(time * 6 + p.x) * .04);
    if (heart) { ctx.imageSmoothingEnabled = false; put('ic_heart', -19.5, -16.5, 39, 33); }
    else { const f = fr('ic_shield'), h = 46, w = h * f[2] / f[3]; put('ic_shield', -w / 2, -h / 2, w, h); }
    ctx.restore();
  } else {
    ctx.fillStyle = heart ? '#ff4d6d' : '#2aa7d6'; ctx.beginPath(); ctx.arc(p.x, y, 14, 0, 7); ctx.fill();
  }
  const ph = (time * .9 + p.x * .01) % 2; if (ph < .5) twinkle(p.x + 11, y - 12, 6 * Math.sin(ph / .5 * Math.PI) + 1, Math.sin(ph / .5 * Math.PI));
}

// ---------- Senjata: shuriken, kunai (lempar) & katana (tebas) ----------
function popText(x, y, txt) { add({ k: 'text', x, y, vx: 0, vy: -50, g: 0, l: .9, ml: .9, txt }); }
function registerKill() {
  combo++; comboT = 7; if (combo > maxCombo) maxCombo = combo;
  const nm = Math.min(5, 1 + Math.floor(combo / 3));
  if (nm > mult) { mult = nm; sfx('comboUp', mult); popText(P.x + 36, P.y - 96, 'COMBO x' + mult + '!'); ring(P.x, P.y - 40, 8, 74, 'rgba(255,210,70,.9)', .4); }
}
function loseCombo() { if (combo >= 3) sfx('comboLost'); combo = 0; mult = 1; comboT = 0; }
function dropCoins(x, y, n) { for (let i = 0; i < n; i++) coins.push({ x, y, vx: rnd(-120, 260), vy: -rnd(160, 380), drop: true, t: 0, ph: Math.random() * 6 }); }
function coinGet(c) {
  c.got = true; runCoins++; bank++; if (bank % 10 === 0) saveBank();
  coinChain = Math.min(coinChain + 1, 12); coinChainT = .5; sfx('coin', coinChain);
  ring(c.x, c.y, 3, 22, 'rgba(255,225,110,.9)', .25); for (let i = 0; i < 3; i++) spark(c.x, c.y, rnd(-160, 160), -rnd(40, 200), '#ffe066');
}
function destroyObs(o) {
  const bx = oBox(o) || { x: o.x, y: GY - 30, w: 30, h: 30 }, cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2, col = DEBRIS[o.k] || '#aaa';
  o.dead = true; registerKill(); const gain = o.pts * mult; bonus += gain; popText(cx, cy - 18, '+' + gain + (mult > 1 ? ' x' + mult : ''));
  dropCoins(cx, cy, Math.min(4, 1 + Math.floor(o.pts / 10)) + (mult >= 3 ? 1 : 0));
  burst(cx, cy, col, 14);
  for (let i = 0; i < 4; i++) puff(cx + rnd(-10, 10), cy + rnd(-10, 10), o.k === 'fire' ? 'rgba(200,200,210,1)' : 'rgba(150,140,130,1)', rnd(7, 12), .6, rnd(-60, 60), -rnd(10, 60));
  for (let i = 0; i < 7; i++) spark(cx, cy, rnd(-300, 300), -rnd(60, 320), o.k === 'fire' ? '#ff9a30' : '#fff2c0');
  ring(cx, cy, 6, 48, 'rgba(255,240,200,.9)', .3); shake = Math.max(shake, .1);
}
// hasil: 'kill' | 'dmg' | 'block'
function hitObs(o, dmg) {
  const bx = oBox(o); if (!bx || o.dead) return null;
  const cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2; o.hit = .12;
  if (o.hp === Infinity) { for (let i = 0; i < 5; i++) spark(cx, cy, rnd(-260, 260), -rnd(60, 260), '#ffe9a0'); ring(cx, cy, 3, 22, 'rgba(255,230,160,.9)', .2); sfx('ting'); return 'block'; }
  o.hp -= dmg;
  if (o.hp <= 0) { destroyObs(o); sfx('break'); return 'kill'; }
  for (let i = 0; i < 5; i++) spark(cx, cy, rnd(-240, 240), -rnd(40, 240), '#ffd9a0'); popText(cx, cy - 16, '-' + dmg); sfx('hit');
  return 'dmg';
}
function throwWeapon(kind) {
  if (state !== 'play') return;
  const w = kind === 'shuriken' ? WP.sh : WP.ku;
  if (w.cd > 0) return;
  if (w.n <= 0) { wFail = .35; wFailK = kind; sfx('empty'); return; }
  w.n--; w.cd = w.cdMax; sfx('throw');
  const low = P.duck && P.y >= GY - 1, y = P.y - (low ? 20 : 40);
  projs.push({ k: kind, x: P.x + 18, y, vx: kind === 'shuriken' ? 820 : 1100, vy: 0, rot: 0, dead: false, life: 2, hit: [] });
  for (let i = 0; i < 4; i++) spark(P.x + 20, y, rnd(80, 260), rnd(-80, 80), '#d8f4ff');
  glow(P.x + 20, y, 26, 'c', .5);
}
function slashKatana() {
  if (state !== 'play' || WP.ka.cd > 0) return;
  WP.ka.cd = WP.ka.cdMax; slashFx = { t: 0, hit: [], mv: comboI++ % 4 }; sfx('slash', slashFx.mv); shake = Math.max(shake, .06);
}
// Empat gerakan bergantian: 0 tebas depan, 1 tebas ke belakang, 2 silang (X), 3 putar 360
function slashSegs(mv) {
  if (mv === 0) return [{ a0: -2.3, a1: 1.0, t0: 0, d: .16 }];
  if (mv === 1) return [{ a0: -.5, a1: -3.9, t0: 0, d: .17 }];
  if (mv === 2) return [{ a0: -2.0, a1: .9, t0: 0, d: .12 }, { a0: 1.5, a1: -1.0, t0: .11, d: .12 }];
  return [{ a0: -1.6, a1: -1.6 + Math.PI * 2, t0: 0, d: .26 }];
}
const SLASH_ACTIVE = [.17, .18, .25, .27];
const slashPivot = () => ({ x: P.x + 10, y: P.y - (P.duck && P.y >= GY - 1 ? 20 : 38) });
function updateWeapons(dt) {
  const rg = B ? 1.9 : 1;
  for (const w of [WP.sh, WP.ku, WP.ka]) w.cd = Math.max(0, w.cd - dt * rg);
  wFail = Math.max(0, wFail - dt);
  for (const [w, t] of [[WP.sh, 3], [WP.ku, 2.8]]) if (w.n < w.max && (w.reg += dt * rg) >= t) { w.n++; w.reg = 0; }
  for (const p of projs) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * (p.k === 'shuriken' ? 26 : 0);
    if (p.bounce) { p.vy += 900 * dt; continue; }
    if (p.life % .03 < dt) add({ x: p.x - 8, y: p.y, vx: -40, vy: 0, g: 0, l: .18, ml: .18, c: p.k === 'shuriken' ? 'rgba(210,235,255,.9)' : 'rgba(255,220,160,.9)', s: 3 });
    const pb = p.k === 'shuriken' ? { x: p.x - 12, y: p.y - 12, w: 24, h: 24 } : { x: p.x - 18, y: p.y - 7, w: 36, h: 14 };
    if ((B || BH.length) && boss_projHit(p, pb)) continue;
    for (const o of obs) {
      if (o.dead || p.hit.includes(o) || o.x > W + 20) continue;
      const bx = oBox(o); if (!bx || !hit(pb, bx)) continue;
      p.hit.push(o);
      const r = hitObs(o, p.k === 'shuriken' ? 1 : 2);
      if (r === 'block' && p.k === 'shuriken') { p.bounce = true; p.vx = -320; p.vy = -260; p.life = .4; }
      else if (r === 'kill' && p.k === 'kunai') continue;            // kunai menembus yang hancur
      else p.dead = true;
      break;
    }
  }
  projs = projs.filter(p => !p.dead && p.x < W + 50 && p.life > 0);
  if (slashFx) {
    slashFx.t += dt;
    if (slashFx.t < SLASH_ACTIVE[slashFx.mv]) {
      const h = slashPivot(), mv = slashFx.mv;
      const z = mv === 0 ? { x: P.x + 2, y: h.y - 72, w: 128, h: 100 } : mv === 1 ? { x: P.x - 110, y: h.y - 72, w: 158, h: 100 }
        : mv === 2 ? { x: P.x + 2, y: h.y - 85, w: 135, h: 112 } : { x: P.x - 100, y: h.y - 80, w: 225, h: 112 };
      if (B || BH.length) boss_slash(z);
      for (const o of obs) {
        if (o.dead || slashFx.hit.includes(o) || o.x > W + 20) continue;
        const bx = oBox(o); if (bx && hit(z, bx)) { slashFx.hit.push(o); hitObs(o, 4); }
      }
    }
    if (slashFx && slashFx.t > .5) slashFx = null;
  }
}
function drawWeapons() {
  if (!ready()) return;
  for (const p of projs) {
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.k === 'shuriken') { glow(0, 0, 26, 'c', .4); ctx.rotate(p.rot); put('wp_shuriken', -16, -16, 32, 32); }
    else {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(-70, 0, 0, 0); g.addColorStop(0, 'rgba(255,230,170,0)'); g.addColorStop(1, 'rgba(255,240,200,.65)');
      ctx.fillStyle = g; ctx.fillRect(-70, -2, 70, 4); ctx.restore();
      glow(-4, 0, 30, 'y', .4); put('wp_kunai', -23, -9, 46, 18);
    }
    ctx.restore();
  }
  if (slashFx) {
    const t = slashFx.t, h = slashPivot(), segs = slashSegs(slashFx.mv);
    let last = null;
    for (const g of segs) {
      if (t < g.t0) continue;
      const u = Math.min(1, (t - g.t0) / g.d), e = 1 - Math.pow(1 - u, 3), ang = g.a0 + (g.a1 - g.a0) * e, dir = Math.sign(g.a1 - g.a0);
      const fade = clamp(1 - Math.max(0, t - g.t0 - g.d) / .2), s0 = ang - dir * Math.min(Math.abs(ang - g.a0), 2.1);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) { ctx.globalAlpha = fade * (.5 - i * .1); ctx.strokeStyle = i ? 'rgba(150,220,255,1)' : 'rgba(255,255,255,1)'; ctx.lineWidth = 16 - i * 4; ctx.beginPath(); ctx.arc(h.x, h.y, 96 - i * 3, Math.min(s0, ang), Math.max(s0, ang)); ctx.stroke(); }
      ctx.restore();
      if (u < 1) spark(h.x + Math.cos(ang) * 105, h.y + Math.sin(ang) * 105, Math.cos(ang + dir * 1.57) * 220, Math.sin(ang + dir * 1.57) * 220, '#d8f4ff');
      last = { ang, fade, u };
    }
    if (last) {
      ctx.save(); ctx.globalAlpha = clamp(last.fade * 1.5); ctx.translate(h.x, h.y); ctx.rotate(last.ang); put('wp_katana', -4, -7, 115, 13); ctx.restore();
      glow(h.x + Math.cos(last.ang) * 105, h.y + Math.sin(last.ang) * 105, 24, 'w', .5 * last.fade);
    }
  }
}
function drawWeaponHUD() {
  if (!ready()) return;
  const defs = [['ka', 'Z', 'wp_katana'], ['sh', 'X', 'wp_shuriken'], ['ku', 'C', 'wp_kunai']];
  defs.forEach(([k, key, spr], i) => {
    const w = WP[k], x = 14 + i * 52, y = H - 56, empty = w.max && w.n <= 0, bad = wFail > 0 && ((wFailK === 'shuriken' && k === 'sh') || (wFailK === 'kunai' && k === 'ku'));
    ctx.save();
    ctx.fillStyle = bad ? 'rgba(160,20,20,.75)' : 'rgba(8,14,12,.62)'; ctx.strokeStyle = empty ? '#a33' : 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, 44, 44, 9); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(x + 22, y + 21);
    if (k === 'ka') { ctx.rotate(-.65); put(spr, -17, -3, 36, 6.5 + 1); }
    else if (k === 'sh') { ctx.rotate(time * (w.cd > 0 ? 6 : 0)); put(spr, -13, -13, 26, 26); }
    else { ctx.rotate(-.5); put(spr, -17, -6, 34, 13); }
    ctx.restore();
    if (w.cd > 0) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x + 2, y + 2, 40, 40 * w.cd / w.cdMax); }
    ctx.font = '11px Bungee, Impact, sans-serif'; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
    ctx.strokeText(key, x + 5, y + 4); ctx.fillText(key, x + 5, y + 4);
    if (w.max && w.n < w.max) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x + 4, y + 38, 36, 4); ctx.fillStyle = '#6fe3ff'; ctx.fillRect(x + 4, y + 38, 36 * w.reg / (k === 'sh' ? 3 : 2.8), 4); }
    if (w.max) { ctx.textAlign = 'right'; ctx.fillStyle = empty ? '#ff6b5e' : '#fff'; ctx.strokeText(w.n, x + 40, y + 29); ctx.fillText(w.n, x + 40, y + 29); }
    ctx.restore();
  });
}

// ---------- Input ----------
function jump() {
  if (state !== 'play') return;
  const onGround = P.y >= GY - 1;
  if (onGround) {
    sfx('jump'); P.vy = -830; P.jumps = 1; P.duck = false; burst(P.x, GY, '#ddd', 5); ring(P.x, GY - 1, 4, 34, 'rgba(255,255,255,.8)', .3, .25);
  } else if (P.jumps < 2) {
    sfx('djump'); P.vy = -760; P.jumps = 2; P.spin = .45; burst(P.x, P.y, '#9fe', 8);
    for (let i = 0; i < 6; i++) puff(P.x + rnd(-14, 14), P.y - 26 + rnd(-10, 10), 'rgba(210,215,230,1)', rnd(6, 10), .45, rnd(-90, 30), rnd(-30, 40));   // asap ninja
    ring(P.x, P.y - 28, 6, 46, 'rgba(160,235,255,.9)', .35);
  }
}
const canStart = () => !shopOpen && (state === 'start' || (state === 'over' && overShown));
function setPause(v) {
  if (v === paused || (v && (state !== 'play' || shopOpen))) return;
  paused = v; $('pause').classList.toggle('hidden', !v); if (window.Music) { if (v) Music.pause(); else Music.resume(); } if (!v) last = performance.now();
}
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (paused) { if (['KeyP', 'Escape', 'Enter', 'Space'].includes(e.code)) setPause(false); return; }
  if (e.code === 'KeyP' || (e.code === 'Escape' && !shopOpen)) { setPause(true); return; }
  if (e.code === 'Space' || e.code === 'ArrowUp') { state === 'play' ? jump() : (e.code === 'Space' && canStart() && startGame()); }
  if (e.code === 'ArrowDown') { P.duck = true; if (P.y < GY - 1) P.vy = Math.max(P.vy, 600); }
  if (e.code === 'KeyX' || e.code === 'KeyJ') throwWeapon('shuriken');
  if (e.code === 'KeyC' || e.code === 'KeyK') throwWeapon('kunai');
  if (e.code === 'KeyZ' || e.code === 'KeyL') slashKatana();
  if (e.code === 'KeyM' && window.Music) Music.toggleMute();
  if (e.code === 'Escape' && shopOpen) closeShop();
  if (e.code === 'Enter' && canStart()) startGame();
});
addEventListener('keyup', e => { if (e.code === 'ArrowDown') P.duck = false; });
cv.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
const bind = (id, down, up) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); down(); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, up)); };
bind('bJump', jump, () => {}); bind('bKat', slashKatana, () => {}); bind('bShu', () => throwWeapon('shuriken'), () => {}); bind('bKun', () => throwWeapon('kunai'), () => {}); bind('bDuck', () => { P.duck = true; }, () => { P.duck = false; });
let sy = null; cv.addEventListener('touchstart', e => { sy = e.touches[0].clientY; }, { passive: true });
cv.addEventListener('touchmove', e => { if (sy !== null && e.touches[0].clientY - sy > 30) { P.duck = true; } }, { passive: true });
cv.addEventListener('touchend', () => { sy = null; P.duck = false; });

document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); else if (paused && window.Music) setTimeout(() => Music.pause(), 60); });
addEventListener('blur', () => setPause(true));
$('pauseBtn').addEventListener('click', () => setPause(true)); $('resume').addEventListener('click', () => setPause(false)); $('quit').addEventListener('click', () => { setPause(false); lives = 0; gameOver(); });
function startGame() { if (window.SFX) SFX.unlock(); sfx('click'); reset(); { const m = /boss(\d)/.exec(location.hash); if (m) { stage = +m[1]; bgFrom = bgTo = stage % 3; scoreD = (nextBoss - 40) * 12; } } if (window.Music) Music.start(); banner = BANNER_T; bannerName = BIOMES[stage % 3].name; bannerSub = BIOMES[stage % 3].sub; state = 'play'; $('start').classList.add('hidden'); $('over').classList.add('hidden'); }
{ const mb = $('mute'); if (window.Music) Music.onMute = m => { mb.classList.toggle('off', m); mb.title = m ? 'Music off (M)' : 'Music on (M)'; }; mb.addEventListener('click', () => { if (window.Music) Music.toggleMute(); mb.blur(); }); }
function refreshBank() { for (const id of ['bk0', 'bk1', 'bk2']) { const e = $(id); if (e) e.textContent = bank; } }
function renderShop() {
  refreshBank(); const g = $('shopGrid'); g.innerHTML = '';
  for (const u of UPDEF) {
    const lv = UPG[u.k], maxed = lv >= u.max, cost = u.cost[lv], d = document.createElement('div'); d.className = 'u';
    d.innerHTML = `<div class="un">${u.n}</div><div class="ud">${u.v(lv)}${maxed ? '' : ' &rarr; ' + u.v(lv + 1)}</div><div class="pips">${'&#9679;'.repeat(lv)}<i>${'&#9679;'.repeat(u.max - lv)}</i></div>`;
    const b = document.createElement('button'); b.textContent = maxed ? 'MAX' : 'Buy \u00b7 ' + cost; b.disabled = maxed; if (!maxed && bank < cost) b.className = 'dis';
    b.onclick = () => {
      if (maxed) return;
      if (bank < cost) { sfx('deny'); return; }
      bank -= cost; UPG[u.k]++; saveBank(); saveUpg(); sfx('buy'); renderShop();
    };
    d.appendChild(b); g.appendChild(d);
  }
}
function openShop() { if (window.SFX) SFX.unlock(); sfx('click'); shopOpen = true; renderShop(); $('shop').classList.remove('hidden'); }
function closeShop() { sfx('click'); shopOpen = false; $('shop').classList.add('hidden'); refreshBank(); }
$('shopBtn0').onclick = openShop; $('shopBtn1').onclick = openShop; $('shopClose').onclick = closeShop; refreshBank();
$('go').onclick = startGame; $('again').onclick = () => { if (canStart()) startGame(); };

function gameOver() {
  if (window.Music) Music.stop(1.1); sfx('over'); saveBank(); $('rc').textContent = runCoins; refreshBank();
  state = 'over'; overT = 0; overShown = false; deathSpeed = speed; P.deadT = 0; P.duck = false; P.spin = 0;
  const nh = score > hi;
  if (nh) { hi = score; try { localStorage.setItem('shadowdash-hi', hi); } catch (e) {} }
  $('stats').textContent = (B ? 'Defeated by ' + B.D.name + ' \u2022 ' : '') + 'Bosses beaten: ' + stage + ' \u2022 Best combo: ' + maxCombo + ' \u2022 ' + BIOMES[stage % 3].name;
  $('fs').textContent = score; $('hs1').textContent = hi; $('nh').classList.toggle('hidden', !nh);
  for (let i = 0; i < 8; i++) puff(P.x + rnd(-12, 12), P.y - rnd(10, 50), 'rgba(40,40,52,1)', rnd(8, 14), .8, rnd(-60, 60), -rnd(20, 70));
  setTimeout(() => { if (state === 'over') { $('over').classList.remove('hidden'); overShown = true; } }, 1250);
}
function damage(o, ov) {
  if (invuln > 0) return;
  const bx = ov || oBox(o);
  if (window.Music) Music.duck(); loseCombo(); sfx(shieldT > 0 ? 'shieldBreak' : 'hurt');
  invuln = 1.5; burst(P.x, P.y - 30, shieldT > 0 ? '#6fe3ff' : '#ff6b5e', 16); flash = .25; shake = .3;
  for (let i = 0; i < 8; i++) spark(P.x, P.y - 30, rnd(-320, 320), -rnd(60, 340), shieldT > 0 ? '#9ff0ff' : '#ffb060');
  ring(bx.x + bx.w / 2, bx.y + bx.h / 2, 6, 54, shieldT > 0 ? 'rgba(111,227,255,.9)' : 'rgba(255,120,90,.9)', .35);
  if (shieldT > 0) { shieldT = 0; return; }
  if (--lives <= 0) gameOver();
}


// ---------- BOSS FIGHTS ----------
// A boss waits at the end of every biome (every 1500 points). Beating it moves the world to the next biome.
// Stone Golem (Forest, easy) -> Dark Warlord (Castle, medium) -> Blood Empress (City, hard); then the cycle repeats a bit harder.
const BI = {}, BP = {}, BM = (typeof BOSS_DATA !== 'undefined') ? BOSS_DATA : {};
for (const k in BM) { BI[k] = new Image(); BI[k].src = BM[k].src; BP[k] = new Image(); BP[k].src = BM[k].portrait; }
const bossReady = k => !!(BM[k] && BI[k] && BI[k].complete && BI[k].naturalWidth);
// d = difficulty: cd = pause between attacks, spd = projectile speed, tel = extra warning time, n / nR = number of spikes (normal / rage), dbl = double shots in rage, fps = animation speed (slower = easier to read)
const BDEF = {
  golem:   { name: 'STONE GOLEM',   tag: 'Guardian of the Ancient Forest', tint: '8,24,8',  hp: 40, hx: 735, bw: 104, bh: 150, fy: GY + 3,  hover: false, dust: '#cdb88a', ember: '#9dff5a', d: { cd: [1.8, 2.7], spd: .8,  tel: .55, n: 2, nR: 3, dbl: false, fps: .85, lead: 2.2 } },
  warlord: { name: 'DARK WARLORD',  tag: 'Lord of the Ruined Castle',      tint: '14,4,40', hp: 60, hx: 750, bw: 84,  bh: 142, fy: GY + 3,  hover: false, dust: '#c9a39a', ember: '#ff6a3a', d: { cd: [1.3, 2.1], spd: .95, tel: .3,  n: 3, nR: 4, dbl: true,  fps: .95, lead: 1.8 } },
  empress: { name: 'BLOOD EMPRESS', tag: 'Queen of the Night City',        tint: '60,0,34', hp: 84, hx: 740, bw: 92,  bh: 142, fy: GY - 16, hover: true,  dust: '#ff6f9c', ember: '#ff3a8a', d: { cd: [1.0, 1.7], spd: 1.08, tel: .12, n: 4, nR: 5, dbl: true,  fps: 1.05, lead: 1.5 } }
};
const BOSS_ORDER = ['golem', 'warlord', 'empress'];
const later = (t, fn) => LT.push({ t, fn });

// ----- pose animation -----
// Each boss is a set of 16 high-res poses. An animation = keyframes {p: pose, t: seconds, x/y: px offset (x = forward), r: lean in degrees (forward +), sx/sy: squash & stretch about the feet}.
// Poses are blended and the body transform is eased between keys, which gives smooth, natural motion from still art.
const K = (p, t, o) => Object.assign({ p, t }, o);
const ANIM_COMMON = {
  hit: k => ({ k: [K(12, 0, { x: -9, r: -4 }), K(12, .12, { x: -6, r: -3 }), K(0, .26)] })
};
const AN = {
  golem: {
    idle: { loop: 1, k: [K(0, 0), K(1, .8, { y: -1 }), K(0, 1.6)] },
    rage: { loop: 1, k: [K(14, 0), K(14, .5, { sy: 1.025 }), K(14, 1)] },
    walk: { loop: 1, k: [K(2, 0), K(3, .32, { y: -2 }), K(2, .64)] },
    run:  { loop: 1, k: [K(4, 0), K(5, .2, { y: -3 }), K(4, .4)] },
    hit:  ANIM_COMMON.hit(),
    die:  { k: [K(12, 0, { x: -8 }), K(13, .35, { x: -10, sy: .96 }), K(11, .7, { x: -8, sy: .9 }), K(15, 1.15, { x: -6 }), K(15, 1.6)] },
    tr:   { k: [K(8, 0), K(8, .35, { sy: 1.03 }), K(14, .55, { sy: 1.07 }), K(14, 1.3)] },
    a1:   { k: [K(6, 0, { x: -6 }), K(6, .5, { x: -9, r: -3 }), K(7, .62, { x: 10, r: 6 }), K(7, 1), K(0, 1.35)] },                // fire @2: hammer punch
    a2:   { k: [K(8, 0, { sy: .95 }), K(10, .3, { y: -26 }), K(10, .42, { y: -42 }), K(11, .62, { sy: .93 }), K(11, 1), K(0, 1.35)] }, // fire @3: leap + ground pound
    a3:   { k: [K(8, 0), K(8, .55, { sy: 1.03 }), K(6, .68, { x: 8, r: 5 }), K(6, .95, { x: 4 }), K(0, 1.25)] },                     // fire @2: throw
    a5:   { k: [K(8, 0), K(8, .6, { sy: 1.03 }), K(7, .74, { x: 6, r: 4 }), K(7, 1.15), K(0, 1.55)] }                                // fire @2: rupture
  },
  warlord: {
    idle: { loop: 1, k: [K(0, 0), K(1, .6, { y: -1 }), K(0, 1.2)] },
    rage: { loop: 1, k: [K(14, 0), K(14, .4, { sy: 1.02 }), K(14, .8)] },
    walk: { loop: 1, k: [K(2, 0), K(3, .26, { y: -2 }), K(2, .52)] },
    run:  { loop: 1, k: [K(4, 0), K(5, .16, { y: -3 }), K(4, .32)] },
    hit:  ANIM_COMMON.hit(),
    die:  { k: [K(12, 0, { x: -8 }), K(11, .35, { x: -6, sy: .92 }), K(15, .8), K(15, 1.5)] },
    tr:   { k: [K(6, 0), K(14, .35, { sy: 1.04 }), K(14, 1.25)] },
    a1:   { k: [K(6, 0), K(6, .42, { x: -6, r: -3 }), K(7, .54, { x: 9, r: 5 }), K(7, .9), K(0, 1.2)] },                              // fire @2: sword slash
    s1:   { k: [K(6, 0), K(6, .38, { r: -3 }), K(13, .52, { x: 4 }), K(13, .95), K(0, 1.3)] },                                       // fire @2: energy wave
    s2:   { k: [K(6, 0), K(6, .42), K(8, .56, { x: 6, r: 6 }), K(8, 1.05), K(0, 1.45)] },                                            // fire @2: blast
    s3:   { k: [K(11, 0, { sy: .95 }), K(10, .28, { y: -30 }), K(10, .42, { y: -54 }), K(8, .64, { sy: .95 }), K(8, 1.05), K(0, 1.45)] } // fire @3: leap quake
  },
  empress: {
    idle: { loop: 1, k: [K(0, 0), K(1, .9, { y: -1 }), K(0, 1.8)] },
    rage: { loop: 1, k: [K(14, 0), K(14, .5, { sy: 1.02 }), K(14, 1)] },
    walk: { loop: 1, k: [K(2, 0), K(3, .36), K(2, .72)] },
    run:  { loop: 1, k: [K(4, 0), K(5, .2), K(4, .4)] },
    hit:  ANIM_COMMON.hit(),
    die:  { k: [K(12, 0, { x: -8 }), K(15, .55, { x: -6, y: 15 }), K(15, 1.1, { y: 15 }), K(15, 1.5, { y: 15 })] },
    tr:   { k: [K(8, 0), K(14, .45, { sy: 1.04 }), K(14, 1.4)] },
    a1:   { k: [K(8, 0), K(8, .42, { x: -6 }), K(9, .54, { x: 8, r: 4 }), K(9, .9), K(0, 1.2)] },                                    // fire @2: crescent sweep
    a2:   { k: [K(6, 0), K(6, .38), K(7, .52, { x: 4 }), K(7, .95), K(0, 1.25)] },                                                   // fire @2: blood orb
    s1:   { k: [K(6, 0), K(13, .45), K(13, 1.05), K(0, 1.4)] },                                                                      // fire @1: drain circle
    s2:   { k: [K(6, 0), K(10, .45, { y: -4 }), K(10, 1.1, { y: -4 }), K(0, 1.45)] }                                                 // fire @1: spear rain
  }
};
for (const k in AN) { AN[k].move = AN[k].walk; }
const animDur = (kind, a) => { const k = AN[kind][a].k; return k[k.length - 1].t; };
function evalAnim(an, t) {
  const k = an.k, T = k[k.length - 1].t;
  t = an.loop ? t % T : Math.min(t, T);
  let i = 0; while (i < k.length - 2 && t >= k[i + 1].t) i++;
  const a = k[i], b = k[i + 1] || a, f = clamp((t - a.t) / Math.max(1e-4, b.t - a.t)), e = f * f * (3 - 2 * f);
  const L = (u, v, d) => { const x = u === undefined ? d : u, y = v === undefined ? d : v; return x + (y - x) * e; };
  let mix = 0; if (a.p !== b.p) { mix = an.loop ? e : clamp((f - .45) / .55); mix = mix * mix * (3 - 2 * mix); }
  return { pa: a.p, pb: b.p, mix, x: L(a.x, b.x, 0), y: L(a.y, b.y, 0), r: L(a.r, b.r, 0), sx: L(a.sx, b.sx, 1), sy: L(a.sy, b.sy, 1) };
}
function bossBox() { const D = B.D; return { x: B.x - D.bw / 2, y: B.y - D.bh - (D.hover ? 0 : 3), w: D.bw, h: D.bh }; }

function startBoss() {
  const kind = BOSS_ORDER[stage % 3], D = BDEF[kind]; bossCycle = Math.floor(stage / 3);
  const max = Math.round(D.hp * (1 + .5 * bossCycle));
  B = { kind, D, hp: max, max, spd: 1, pw: D.d.spd * (1 + .1 * bossCycle), x: W + 190, y: D.fy, st: 'enter', anim: 'idle', at: 0, flash: 0, hitT: 0, rage: false, needRage: false, inv: true, cd: D.d.lead, steps: [], last: '', contact: false, healFlash: 0, dieT: 0, fade: 1, stepSnd: 0, alert: 0 };
  bossTint = D.tint; bossIntroT = 3.4; banner = 0; shake = Math.max(shake, .5); sfx('bossRoar');
  BH = []; LT = []; bossWarn = false;
}
function bossIdleAnim() { return B.rage ? 'rage' : 'idle'; }

// ----- attacks (each returns a list of steps; fire:{keyIndex: fn} runs when the animation reaches that key) -----
const stAnim = (anim, fire, o) => Object.assign({ type: 'anim', anim, spd: B.D.d.fps * (B.rage ? 1.12 : 1), fire: fire || {} }, o);
const stMove = (x, v, anim, o) => Object.assign({ type: 'move', x, v, anim, spd: 1 }, o);
const stWarn = (dur) => ({ type: 'wait', dur, anim: bossIdleAnim(), spd: 1, on: () => { B.alert = dur; sfx('warn2'); ring(B.x, B.y - 60, 6, 70, 'rgba(255,200,80,.9)', .5, .5); } });
const sp = v => v * B.pw * (B.rage ? 1.1 : 1);
const cnt = () => B.rage ? B.D.d.nR : B.D.d.n;
function fireProj(o) { BH.push(Object.assign({ t: 'proj', age: 0, life: 5, rot: 0, hp: 1, vy: 0, g: 0, r: 16 }, o)); }
function spikeAt(delay, o) { const x = P.x + speed * delay; BH.push(Object.assign({ t: 'spike', x, tel: delay, tel0: delay, st: 0, tt: 0, k: 'rock', w: 46, h: 76, sky: false }, o)); }
function wave(o) { BH.push(Object.assign({ t: 'wave', x: B.x - 60, vx: -sp(560), k: 'rock', ph: Math.random() * 6, age: 0 }, o)); sfx('quake'); }
function meleeZone(x, y, w, h, fx) {
  ring(x + w * .5, GY - 20, 10, 80, fx || 'rgba(255,240,200,.8)', .3, .35);
  if (hit(pBox(), { x, y, w, h })) damage(null, { x, y, w, h });
}
const lowY = () => GY - 20, highY = () => GY - 66;
const pickY = () => (P.y < GY - 60 ? GY - 92 : (Math.random() < .5 ? lowY() : highY()));
const spikeGap = () => B.kind === 'golem' ? .42 : .32;
const spikeLead = () => .8 + B.D.d.tel;

const ATK = {
  golem: {
    throw() { const y = Math.random() < .5 ? lowY() : highY();
      return [stAnim('a3', { 2: () => { fireProj({ k: 'rock', x: B.x - 70, y, vx: -sp(520), r: 17, hp: 3, spin: 1 }); sfx('throw'); shake = Math.max(shake, .1); } })]; },
    slam() {
      return [stAnim('a2', { 3: () => { wave({ k: 'rock', x: B.x - 80 }); shake = Math.max(shake, .35); for (let i = 0; i < 10; i++) puff(B.x - 70 + rnd(-30, 30), GY - 6, 'rgba(190,170,130,1)', rnd(8, 14), .8, rnd(-160, 20), -rnd(10, 60)); } })]; },
    rupture() {
      return [stAnim('a5', { 2: () => { sfx('rumble'); for (let i = 0; i < cnt(); i++) spikeAt(spikeLead() + i * spikeGap(), { k: 'rock' }); } })]; },
    charge() {
      return [stWarn(.8),
        stMove(262, 420, 'run', { contact: true, on: () => sfx('bossRoar') }),
        stAnim('a1', { 2: () => { meleeZone(P.x - 14, GY - 76, 108, 76, 'rgba(255,240,200,.9)'); shake = Math.max(shake, .3); sfx('rock'); for (let i = 0; i < 8; i++) dust(B.x - 80 + rnd(-20, 20)); } }),
        stMove(B.D.hx, 300, 'walk')]; }
  },
  warlord: {
    blade() { const y = Math.random() < .5 ? lowY() - 4 : highY() + 4;
      return [stAnim('s1', { 2: () => { fireProj({ k: 'blade', x: B.x - 80, y, vx: -sp(640), r: 20, hp: Infinity, col: '255,60,50' }); sfx('blade');
        if (B.rage && B.D.d.dbl) later(.4, () => B && B.st !== 'die' && fireProj({ k: 'blade', x: B.x - 80, y: y < GY - 40 ? highY() + 4 : lowY() - 4, vx: -sp(640), r: 20, hp: Infinity, col: '255,60,50' })); } })]; },
    dash() {
      return [stWarn(.7),
        stMove(236, 820, 'run', { contact: true, on: () => sfx('dash') }),
        stAnim('a1', { 2: () => { meleeZone(P.x - 14, GY - 84, 124, 84, 'rgba(255,90,70,.9)'); fx_slashArc(B.x - 70, GY - 62); shake = Math.max(shake, .25); sfx('slash', 0); } }),
        stMove(B.D.hx, 560, 'move')]; },
    blast() {
      return [stAnim('s2', { 2: () => { sfx('rumble'); for (let i = 0; i < cnt(); i++) spikeAt(spikeLead() + i * spikeGap(), { k: 'blood' }); } })]; },
    quake() {
      return [stAnim('s3', { 3: () => { wave({ k: 'blood', x: B.x - 80 }); ring(B.x - 40, GY - 4, 10, 150, 'rgba(255,60,60,.9)', .5, .25); shake = Math.max(shake, .4); if (B.rage) later(.6, () => B && B.st !== 'die' && wave({ k: 'blood', x: B.x - 80 })); } })]; }
  },
  empress: {
    orb() { const y = pickY();
      return [stAnim('a2', { 2: () => { fireProj({ k: 'orb', x: B.x - 80, y, vx: -sp(500), r: 15, hp: 1 }); sfx('orb');
        if (B.rage && B.D.d.dbl) later(.3, () => B && B.st !== 'die' && (fireProj({ k: 'orb', x: B.x - 80, y: y > GY - 40 ? highY() : lowY(), vx: -sp(500), r: 15, hp: 1 }), sfx('orb'))); } })]; },
    crescent() {
      return [stAnim('a1', { 2: () => { fireProj({ k: 'blade', x: B.x - 80, y: GY - 30, vx: -sp(660), r: 22, hp: Infinity, col: '255,70,150', big: 1 }); sfx('blade'); } })]; },
    rain() {
      return [stAnim('s2', { 1: () => { sfx('warn2'); for (let i = 0; i < cnt(); i++) spikeAt(spikeLead() + .15 + i * spikeGap(), { k: 'blood', sky: true, w: 40, h: 80 }); } })]; },
    drain() {
      return [stAnim('s1', { 1: () => { sfx('rumble'); spikeAt(1.2, { k: 'blood', w: 116, h: 88, drain: true }); if (B.rage) spikeAt(1.65, { k: 'blood', w: 116, h: 88, drain: true }); } })]; }
  }
};
function chooseAttack() {
  let list = Object.keys(ATK[B.kind]);
  list = list.filter(k => !((k === 'charge' || k === 'dash') && B.hp > B.max * (B.kind === 'golem' ? .75 : .8)));   // melee rushes only later in the fight
  let k; do { k = list[Math.random() * list.length | 0]; } while (k === B.last && list.length > 1);
  B.last = k; B.steps = ATK[B.kind][k](); B.st = 'seq';
}
function beginRage() {
  B.needRage = false; B.inv = true; B.st = 'seq';
  B.steps = [stAnim('tr', {}, { spd: 1, on: () => { B.rage = true; shake = Math.max(shake, .6); flash = .18; sfx('rage'); banner = 2; bannerName = 'RAGE MODE'; bannerSub = B.D.name; ring(B.x, B.y - 60, 20, 280, 'rgba(255,60,60,.9)', .7, .5); ring(B.x, B.y - 60, 10, 170, 'rgba(255,200,120,.9)', .5, .5); for (let i = 0; i < 24; i++) ember(B.x + rnd(-60, 60), B.y - rnd(0, 120), B.D.ember); } })];
}
function fx_slashArc(x, y) { for (let i = 0; i < 14; i++) spark(x + rnd(-40, 20), y + rnd(-36, 36), -rnd(120, 420), rnd(-120, 120), '#ff7a6a'); ring(x, y, 8, 90, 'rgba(255,90,70,.9)', .25, .8); }

function hurtBoss(dmg, px, py) {
  if (!B || B.inv || B.st === 'die' || B.st === 'enter') return false;
  B.hp = Math.max(0, B.hp - dmg); B.flash = .13; B.hitT = .2; bonus += dmg * 3; registerKill(); sfx('bossHit');
  popText(px, py - 20, '-' + dmg); for (let i = 0; i < 6; i++) spark(px, py, rnd(-260, 260), -rnd(40, 260), B.kind === 'golem' ? '#ffe0a0' : '#ff9aa8');
  if (B.kind === 'golem') for (let i = 0; i < 3; i++) puff(px, py, 'rgba(170,150,120,1)', rnd(5, 9), .5, rnd(-60, 60), -rnd(10, 50));
  if (Math.random() < .5) dropCoins(px, py, 1);
  if (B.hp <= 0) killBoss(); else if (!B.rage && B.hp <= B.max * .3) B.needRage = true;
  return true;
}
function killBoss() {
  B.st = 'die'; B.at = 0; B.anim = 'die'; B.spd = 1; B.inv = true; B.dieT = 0; B.steps = []; BH = []; LT = [];
  tScale = .35; shake = .7; flash = .22; sfx('bossDie'); if (window.Music) Music.duck();
  ring(B.x, B.y - 60, 10, 260, 'rgba(255,240,200,.95)', .6, .6);
}
function finishBoss() {
  const bx = B.x, by = B.y - 60, bn = Math.round(400 * (1 + bossCycle * .5));
  bonus += bn; dropCoins(bx, by, 4); for (let i = 0; i < 6; i++) later(i * .08, () => dropCoins(bx + rnd(-20, 20), by + rnd(-20, 20), 5));
  pows.push({ t: 'heart', x: bx - 20, y: GY - 80 }); lives = Math.min(maxLives, lives + 1);
  banner = BANNER_T; bannerName = 'BOSS DEFEATED'; bannerSub = '+' + bn + ' points'; sfx('victory');
  B = null; bossWarn = false; nextSpawn = 3.2;
  if (stage === 0 && !tipDone) { tipDone = true; try { localStorage.setItem('shadowdash-tip', '1'); } catch (e) {} }
  stage++; nextBoss = score + BIOME_LEN;                                       // next biome fades in smoothly (see update)
  bannerQ = { t: 3.4, name: BIOMES[stage % 3].name, sub: BIOMES[stage % 3].sub };
}
function bossPlayerContact() { if (B.contact && hit(pBox(), { x: B.x - B.D.bw * .4, y: B.y - B.D.bh * .8, w: B.D.bw * .8, h: B.D.bh * .8 })) damage(null, bossBox()); }

function updateBoss(dt) {
  const D = B.D;
  B.flash = Math.max(0, B.flash - dt); B.hitT = Math.max(0, B.hitT - dt); B.alert = Math.max(0, B.alert - dt);
  for (const l of LT) l.t -= dt; for (const l of LT.filter(l => l.t <= 0)) l.fn(); LT = LT.filter(l => l.t > 0);
  B.at += dt;
  if (D.hover) B.y = D.fy;
  if (B.st !== 'enter' || B.x < W) {
    if (B.rage && Math.random() < dt * 28) ember(B.x + rnd(-40, 40), B.y - rnd(10, 120), D.ember);
    if (B.kind === 'empress' && Math.random() < dt * 14) add({ k: 'petal', x: B.x + rnd(-50, 50), y: B.y - rnd(0, 130), vx: rnd(-40, 20), vy: rnd(-10, 30), g: 20, l: 1.4, ml: 1.4, c: pick(['#ff4d8a', '#c8205a', '#ff8ab4']) });
    if (B.kind === 'warlord' && Math.random() < dt * 9) ember(B.x + rnd(-30, 30), B.y - rnd(0, 90), '#ff7a4a');
    if (B.kind === 'golem' && B.st !== 'die' && Math.random() < dt * 4) add({ x: B.x + rnd(-40, 40), y: B.y - rnd(40, 140), vx: rnd(-10, 10), vy: rnd(20, 50), g: 40, l: .8, ml: .8, c: '#7aa84a', s: 2.5 });
  }
  if (B.st === 'enter') {
    B.anim = D.hover ? 'move' : (B.kind === 'golem' ? 'walk' : 'run'); B.spd = 1; B.x -= 300 * dt;
    if (!D.hover && (B.stepSnd -= dt) <= 0) { B.stepSnd = .34; shake = Math.max(shake, .1); dust(B.x - 30); sfx('rock'); }
    if (B.x <= D.hx) { B.x = D.hx; B.st = 'idle'; B.inv = false; B.cd = D.d.lead; B.anim = 'idle'; B.at = 0; }
    return;
  }
  if (B.st === 'die') {
    B.dieT += dt; B.spd = 1; const dur = animDur(B.kind, 'die'), done = B.at >= dur;
    if (Math.random() < dt * 14) { const ex = B.x + rnd(-50, 50), ey = B.y - rnd(10, 120); burst(ex, ey, pick(['#ffcf6a', '#ff7a4a', D.dust]), 6); ring(ex, ey, 4, rnd(30, 60), 'rgba(255,220,160,.9)', .3); for (let i = 0; i < 3; i++) puff(ex, ey, 'rgba(60,50,50,1)', rnd(8, 14), .8, rnd(-50, 50), -rnd(20, 70)); sfx('boom'); }
    if (done) { B.fade = Math.max(0, 1 - (B.at - dur) / 1.1); for (let i = 0; i < 2; i++) ember(B.x + rnd(-55, 55), B.y - rnd(0, 110), pick([D.dust, '#ffd38a', D.ember])); }
    if (done && B.fade <= 0) finishBoss();
    return;
  }
  B.contact = false;
  if (B.needRage && B.st === 'idle') beginRage();
  if (B.st === 'idle') {
    B.spd = 1;
    if (B.hitT > 0) { B.anim = 'hit'; B.at = .2 - B.hitT; } else B.anim = bossIdleAnim();
    B.x += (D.hx - B.x) * Math.min(1, dt * 3);
    if ((B.cd -= dt * (B.rage ? 1.3 : 1)) <= 0) chooseAttack();
    return;
  }
  const s = B.steps[0];
  if (!s) { B.st = 'idle'; B.cd = rnd(D.d.cd[0], D.d.cd[1]); B.anim = bossIdleAnim(); B.at = 0; return; }
  if (!s.init) { s.init = true; s.t = 0; s.fi = 0; if (s.on) s.on(); }
  s.t += dt; B.anim = s.anim; B.spd = s.spd; B.at = s.t; B.contact = !!s.contact;
  if (s.type === 'move') {
    const dx = s.x - B.x, m = s.v * dt;
    if (Math.abs(dx) <= m) { B.x = s.x; B.steps.shift(); } else B.x += Math.sign(dx) * m;
    if (!D.hover && Math.random() < dt * 22) dust(B.x + rnd(-30, 30));
    if (s.contact) bossPlayerContact();
  } else if (s.type === 'wait') {
    if (s.t >= s.dur) B.steps.shift();
  } else {
    const keys = AN[B.kind][s.anim].k, at = s.t * s.spd;
    while (s.fi < keys.length - 1 && at >= keys[s.fi + 1].t) { s.fi++; if (s.fire[s.fi]) s.fire[s.fi](); }
    if (at >= keys[keys.length - 1].t) B.steps.shift();
  }
  if (B.steps[0] === undefined && B.st === 'seq') B.inv = false;
}


// ----- hazards -----
function projBox(h) { return { x: h.x - h.r * (h.big ? 1.2 : 1), y: h.y - h.r, w: h.r * 2.2, h: h.r * 2 }; }
function updateHazards(dt) {
  for (const h of BH) {
    h.age += dt;
    if (h.t === 'proj') {
      h.x += h.vx * dt; h.y += h.vy * dt; h.vy += h.g * dt; h.life -= dt; h.rot += dt * (h.spin ? 9 : 0);
      if (Math.random() < dt * 40) add({ x: h.x + 10, y: h.y + rnd(-6, 6), vx: -30, vy: rnd(-20, 20), g: 0, l: .25, ml: .25, c: h.k === 'rock' ? 'rgba(160,140,110,.8)' : (h.k === 'orb' ? 'rgba(255,80,140,.9)' : 'rgba(255,100,80,.9)'), s: h.k === 'rock' ? 3 : 4 });
      if (h.x < -60 || h.life <= 0) h.dead = true;
      else if (hit(pBox(), projBox(h))) { h.dead = true; damage(null, projBox(h)); burst(h.x, h.y, h.k === 'rock' ? '#a89878' : '#ff4d8a', 10); }
    } else if (h.t === 'wave') {
      h.x += h.vx * dt; if (h.x < -80) h.dead = true;
      if (Math.random() < dt * 40) { if (h.k === 'rock') dust(h.x + rnd(-20, 20)); else ember(h.x + rnd(-20, 20), GY - rnd(5, 30), '#ff4a4a'); }
      if (hit(pBox(), { x: h.x - 26, y: GY - 48, w: 52, h: 48 })) { h.dead = true; damage(null, { x: h.x - 26, y: GY - 48, w: 52, h: 48 }); }
    } else if (h.t === 'spike') {
      h.x -= speed * dt;
      if (h.st === 0) { h.tel -= dt; if (h.tel <= 0) { h.st = 1; h.tt = 0; shake = Math.max(shake, .18); sfx('spikeUp'); for (let i = 0; i < 8; i++) spark(h.x + rnd(-h.w / 2, h.w / 2), GY - 4, rnd(-200, 200), -rnd(80, 320), h.k === 'rock' ? '#e8d9b0' : '#ff7a8a'); ring(h.x, GY - 2, 6, h.w * 1.2, h.k === 'rock' ? 'rgba(230,215,180,.9)' : 'rgba(255,80,110,.9)', .35, .22); } }
      else { h.tt += dt; if (h.tt < .36) { const bx = { x: h.x - h.w * .42, y: GY - h.h * .75, w: h.w * .84, h: h.h * .75 }; if (hit(pBox(), bx)) { damage(null, bx); if (h.drain && B && B.st !== 'die') { B.hp = Math.min(B.max, B.hp + Math.round(B.max * .05)); B.healFlash = .6; popText(B.x, B.y - 130, '+HP'); } } } if (h.tt > .8) h.dead = true; }
      if (h.x < -80) h.dead = true;
    }
  }
  BH = BH.filter(h => !h.dead);
}
function destroyProj(h, why) {
  h.dead = true; bonus += 5; popText(h.x, h.y - 14, why || '+5'); sfx('break');
  burst(h.x, h.y, h.k === 'rock' ? '#a89878' : '#ff4d8a', 12); ring(h.x, h.y, 4, 38, h.k === 'rock' ? 'rgba(230,210,170,.9)' : 'rgba(255,90,150,.9)', .3);
  for (let i = 0; i < 6; i++) spark(h.x, h.y, rnd(-260, 260), -rnd(40, 260), '#fff2c0');
}
function boss_projHit(p, pb) {
  if (B && !B.inv && B.st !== 'die' && B.st !== 'enter') { const bb = bossBox(); if (hit(pb, bb)) { hurtBoss(p.k === 'shuriken' ? 1 : 2, p.x, p.y); p.dead = true; return true; } }
  for (const h of BH) if (h.t === 'proj' && !h.dead && hit(pb, projBox(h))) {
    if (h.hp === Infinity) { for (let i = 0; i < 5; i++) spark(h.x, h.y, rnd(-260, 260), -rnd(60, 260), '#ffe9a0'); sfx('ting'); if (p.k === 'shuriken') { p.bounce = true; p.vx = -320; p.vy = -260; p.life = .4; } else p.dead = true; return true; }
    h.hp -= p.k === 'shuriken' ? 1 : 2; if (h.hp <= 0) destroyProj(h); else { sfx('hit'); for (let i = 0; i < 4; i++) spark(h.x, h.y, rnd(-200, 200), -rnd(40, 200), '#ffd9a0'); }
    p.dead = true; return true;
  }
  return false;
}
function boss_slash(z) {
  if (B && !B.inv && B.st !== 'die' && B.st !== 'enter' && (slashFx.bossHits || 0) < (slashFx.mv === 2 ? 2 : 1) && hit(z, bossBox())) {
    slashFx.bossHits = (slashFx.bossHits || 0) + 1; const bb = bossBox(); hurtBoss(4, bb.x + 10, P.y - 50); hitStop = .05; shake = Math.max(shake, .15);
  }
  for (const h of BH) if (h.t === 'proj' && !h.dead && hit(z, projBox(h))) destroyProj(h, 'PARRY!');
}

// ----- drawing -----
function drawBoss() {
  if (!B || !bossReady(B.kind)) return;
  const D = B.D, m = BM[B.kind], sc = m.scale, img = BI[B.kind], PS = m.poses;
  const an = AN[B.kind][B.anim] || AN[B.kind].idle, ev = evalAnim(an, B.at * B.spd);
  const bob = D.hover ? Math.sin(time * 2.3) * 6 : 0, fy = B.y + bob, al = B.fade;
  const calm = B.st === 'idle' || B.st === 'seq', br = calm ? 1 + .012 * Math.sin(time * 2.6) : 1;
  const jx = B.st === 'die' && B.fade >= 1 && B.at < 1.2 ? rnd(-2.5, 2.5) : 0;
  shadowAt(B.x, D.bw * (D.hover ? .46 : .6) * (1 - bob / 60), GY + 3, (D.hover ? .22 : .34) * al);
  if (B.kind === 'empress') glow(B.x, fy - 70, 120 + Math.sin(time * 3) * 8, 'r', (B.rage ? .45 : .22) * al);
  if (B.kind === 'warlord') { glow(B.x, fy - 60, 100, 'y', .14 * al); if (B.rage) glow(B.x, fy - 40, 110, 'r', .32 * al); }
  if (B.kind === 'golem' && B.rage) glow(B.x, fy - 70, 110, 'g', .3 * al);
  const s0 = B.steps[0];
  if (B.st === 'seq' && s0 && s0.type === 'anim' && s0.init && s0.anim !== 'tr' && !B.inv) glow(B.x - 40, fy - 80, 26 + Math.min(1, s0.t * 1.4) * 22, B.kind === 'golem' ? 'g' : (B.kind === 'warlord' ? 'r' : 'p'), Math.min(.6, s0.t * 1.1) * al);
  const pose = (i, a, add, ox) => {
    const p = PS[i]; ctx.save(); ctx.globalAlpha = a; ctx.translate(B.x + jx + (ox || 0), fy); ctx.scale(-1, 1); ctx.translate(ev.x, ev.y); ctx.rotate(ev.r * Math.PI / 180); ctx.scale(ev.sx, ev.sy * br);
    if (add) ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(img, p[0], p[1], p[2], p[3], -p[4] * sc, -p[5] * sc, p[2] * sc, p[3] * sc); ctx.restore();
  };
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (B.st === 'seq' && s0 && s0.type === 'move' && s0.contact) { pose(ev.pa, .16 * al, true, 62); pose(ev.pa, .26 * al, true, 32); }   // speed afterimages while rushing
  pose(ev.pa, al, false); if (ev.mix > .01) pose(ev.pb, al * ev.mix, false);
  if (B.rage && B.st !== 'die') pose(ev.pa, al * (.1 + .06 * Math.sin(time * 9)), true);
  if (B.flash > 0) { const a = Math.min(.85, B.flash * 6) * al; pose(ev.pa, a, true); if (ev.mix > .01) pose(ev.pb, a * ev.mix, true); }
  if (B.healFlash > 0) { B.healFlash -= .016; pose(ev.pa, B.healFlash * .8, true); }
  if (B.inv && B.st !== 'enter' && B.st !== 'die') { ctx.save(); ctx.globalAlpha = .35 + .15 * Math.sin(time * 14); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(B.x, fy - D.bh / 2, D.bw * .75, D.bh * .62, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  if (B.alert > 0) {
    const ay = fy - D.bh - 18 - Math.abs(Math.sin(time * 14)) * 6; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '34px Bungee, Impact, sans-serif'; ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ffd24a';
    ctx.strokeText('!', B.x, ay); ctx.fillText('!', B.x, ay); ctx.restore();
  }
}
function drawHazards() {
  for (const h of BH) {
    if (h.t === 'proj') {
      ctx.save(); ctx.translate(h.x, h.y);
      if (h.k === 'rock') { glow(0, 0, 28, 'o', .18); ctx.rotate(h.rot); ctx.fillStyle = '#7d7260'; ctx.strokeStyle = '#3a342a'; ctx.lineWidth = 2; ctx.beginPath();
        const pts = [[-16, -4], [-8, -16], [6, -15], [16, -3], [11, 12], [-5, 16], [-15, 9]]; pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(5, -14); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6a8a4a'; ctx.fillRect(-10, -15, 9, 3); }
      else if (h.k === 'orb') { const p = 1 + Math.sin(h.age * 22) * .12; glow(0, 0, 52 * p, 'r', .55); glow(0, 0, 26, 'p', .85); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,120,190,.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 14 * p, 0, 7); ctx.stroke(); ctx.rotate(h.age * 8); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 1.4); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); }
      else {
        const s = h.big ? 1.35 : 1; ctx.globalCompositeOperation = 'lighter'; glow(0, 0, 60 * s, h.col === '255,70,150' ? 'p' : 'r', .4);
        for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(${k ? h.col : '255,255,255'},${.9 - k * .25})`; ctx.lineWidth = 9 - k * 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(26 * s, 0, 34 * s - k * 2, Math.PI * .68, Math.PI * 1.32); ctx.stroke(); }
        const g = ctx.createLinearGradient(0, 0, 90, 0); g.addColorStop(0, `rgba(${h.col},.5)`); g.addColorStop(1, `rgba(${h.col},0)`); ctx.fillStyle = g; ctx.fillRect(0, -9, 90, 18); }
      ctx.restore();
    } else if (h.t === 'wave') {
      ctx.save(); ctx.translate(h.x, GY);
      const blood = h.k === 'blood';
      if (blood) { glow(0, -20, 54, 'r', .5); ctx.globalCompositeOperation = 'lighter'; }
      for (let k = 0; k < 5; k++) { const hh = 22 + 18 * Math.abs(Math.sin(h.ph + k * 1.7 + h.age * 14)), xx = -24 + k * 12;
        ctx.fillStyle = blood ? `rgba(255,${60 + k * 12},70,.85)` : (k % 2 ? '#9a8660' : '#7a694a'); ctx.beginPath(); ctx.moveTo(xx - 7, 0); ctx.lineTo(xx, -hh); ctx.lineTo(xx + 7, 0); ctx.closePath(); ctx.fill();
        if (!blood) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(xx - 7, 0); ctx.lineTo(xx, -hh); ctx.lineTo(xx - 1, 0); ctx.closePath(); ctx.fill(); } }
      ctx.restore();
    } else if (h.t === 'spike') {
      const blood = h.k === 'blood';
      if (h.st === 0) {
        const pul = .5 + .5 * Math.sin(time * (h.tel < .35 ? 30 : 12)), a = clamp(1 - h.tel / h.tel0) * .6 + .25;
        ctx.save(); ctx.globalAlpha = a * (.6 + pul * .4); ctx.fillStyle = blood ? '#ff2850' : '#ff9a30'; ctx.beginPath(); ctx.ellipse(h.x, GY + 1, h.w * .75, 6, 0, 0, 7); ctx.fill();
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = blood ? 'rgba(255,120,140,.9)' : 'rgba(255,220,140,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(h.x, GY + 1, h.w * .75 + (1 - a) * 18, 7, 0, 0, 7); ctx.stroke(); ctx.restore();
        if (h.sky && h.tel < .45) { const u = 1 - h.tel / .45, sy = -70 + u * u * (GY + 70); ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(h.x, sy, 30, 'r', .7); ctx.fillStyle = '#ff3d6e'; ctx.beginPath(); ctx.moveTo(h.x - 6, sy - 40); ctx.lineTo(h.x + 6, sy - 40); ctx.lineTo(h.x, sy + 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(h.x - 1, sy - 40, 2, 40); ctx.restore(); }
      } else {
        const u = h.tt < .1 ? h.tt / .1 : (h.tt < .5 ? 1 : Math.max(0, 1 - (h.tt - .5) / .3)), n = Math.max(3, Math.round(h.w / 16));
        ctx.save(); ctx.translate(h.x, GY + 1); if (blood) { glow(0, -h.h * .4, h.w, 'r', .6 * u); }
        for (let k = 0; k < n; k++) { const t = (k + .5) / n - .5, hh = h.h * u * (1 - Math.abs(t) * 1.1) * (.8 + .2 * hash(k + h.x)), xx = t * h.w, bw = h.w / n * .62;
          ctx.fillStyle = blood ? (k % 2 ? '#d41848' : '#8a1030') : (k % 2 ? '#a08c62' : '#7a6a4a'); ctx.beginPath(); ctx.moveTo(xx - bw, 0); ctx.lineTo(xx + (hash(k) - .5) * 6, -hh); ctx.lineTo(xx + bw, 0); ctx.closePath(); ctx.fill();
          ctx.fillStyle = blood ? 'rgba(255,170,190,.5)' : 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.moveTo(xx - bw, 0); ctx.lineTo(xx, -hh); ctx.lineTo(xx - bw * .2, 0); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }
    }
  }
}
function portraitSq(k, x, y, s) { const im = BP[k]; if (!im || !im.complete || !im.naturalWidth) return; const m = Math.min(im.naturalWidth, im.naturalHeight); ctx.drawImage(im, (im.naturalWidth - m) / 2, (im.naturalHeight - m) / 2, m, m, x, y, s, s); }
function drawBossHUD() {
  if (!B || B.st === 'enter') return;
  const w = 290, x = (W - w) / 2 + 14, y = 14, p = B.hp / B.max, flick = B.flash > 0;
  ctx.save();
  ctx.beginPath(); ctx.arc(x - 20, y + 20, 19, 0, 7); ctx.fillStyle = '#000'; ctx.fill(); ctx.save(); ctx.clip(); portraitSq(B.kind, x - 39, y + 1, 38); ctx.restore();
  ctx.strokeStyle = B.rage ? '#ff5a4a' : '#d9b24c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x - 20, y + 20, 19, 0, 7); ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '13px Bungee, Impact, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.fillStyle = B.rage ? '#ff6b5e' : '#fff';
  const t = B.D.name + (B.rage ? '  \u2022 RAGE' : ''); ctx.strokeText(t, x, y - 2); ctx.fillText(t, x, y - 2);
  ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y + 18, w, 13, 5); ctx.fill(); ctx.stroke();
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, B.rage ? '#ff3b3b' : '#ff8a3c'); g.addColorStop(1, B.rage ? '#b01020' : '#e03a3a');
  ctx.fillStyle = flick ? '#fff' : g; ctx.beginPath(); ctx.roundRect(x + 2, y + 20, Math.max(0, (w - 4) * p), 9, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 2 + (w - 4) * .3, y + 18, 2, 13);
  ctx.restore();
}
function drawBossIntro() {
  if (bossIntroT <= 0 || !B) return;
  const T = 3.4, t = bossIntroT, a = Math.min(1, (T - t) * 3, t * 1.6), k = clamp((T - t) * 2.4), off = (1 - k * (2 - k)) * -80;
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.1, 'rgba(0,0,0,.74)'); g.addColorStop(.9, 'rgba(0,0,0,.74)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 84, W, 130);
  const px = 118 + off, py = 90, ps = 118;
  ctx.fillStyle = '#000'; ctx.fillRect(px - 4, py - 4, ps + 8, ps + 8); portraitSq(B.kind, px, py, ps);
  ctx.strokeStyle = '#d9b24c'; ctx.lineWidth = 3; ctx.strokeRect(px - 3, py - 3, ps + 6, ps + 6); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1; ctx.strokeRect(px - 6, py - 6, ps + 12, ps + 12);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.font = '15px Bungee, Impact, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ff5a4a'; ctx.strokeText('BOSS FIGHT', 262 - off * .6, 112); ctx.fillText('BOSS FIGHT', 262 - off * .6, 112);
  ctx.font = '40px Bungee, Impact, sans-serif'; ctx.lineWidth = 7; ctx.fillStyle = '#fff'; ctx.strokeText(B.D.name, 262 - off * .6, 150); ctx.fillText(B.D.name, 262 - off * .6, 150);
  ctx.font = '14px system-ui, sans-serif'; ctx.lineWidth = 4; ctx.fillStyle = '#ffd9a0'; ctx.strokeText(B.D.tag, 264 - off * .6, 186); ctx.fillText(B.D.tag, 264 - off * .6, 186);
  if (!tipDone && stage === 0) { ctx.font = '12px system-ui, sans-serif'; ctx.fillStyle = '#9fffc8'; const tip = 'TIP: jump over low shots, duck under high ones \u2022 throw weapons (X / C) or slash (Z) to hurt the boss'; ctx.strokeText(tip, 264 - off * .6, 204); ctx.fillText(tip, 264 - off * .6, 204); }
  ctx.restore();
}
function drawHints() {                                              // first boss only: tells the player how to dodge
  if (tipDone || stage > 0 || !B || B.st === 'die') return;
  for (const h of BH) {
    if ((h.t !== 'proj' && h.t !== 'wave') || h.x <= P.x || h.x - P.x > 340) continue;
    const low = h.t === 'wave' || h.y >= GY - 40, a = clamp(1 - (h.x - P.x) / 340 + .25) * (.7 + .3 * Math.sin(time * 14));
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '15px Bungee, Impact, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.fillStyle = low ? '#7dffb0' : '#ffd24a';
    const t = low ? '\u25B2 JUMP' : '\u25BC DUCK'; ctx.strokeText(t, P.x + 6, P.y - 96); ctx.fillText(t, P.x + 6, P.y - 96); ctx.restore();
  }
}
function drawWarning() {
  if (!bossWarn || B) return;
  const a = .5 + .5 * Math.sin(time * 9);
  ctx.save(); ctx.fillStyle = `rgba(255,0,0,${.07 + a * .08})`; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '40px Bungee, Impact, sans-serif'; ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.globalAlpha = .55 + a * .45; ctx.fillStyle = '#ff4a3a';
  ctx.strokeText('WARNING!', W / 2, 125); ctx.fillText('WARNING!', W / 2, 125);
  ctx.font = '16px Bungee, Impact, sans-serif'; ctx.lineWidth = 4; ctx.fillStyle = '#ffd24a'; ctx.strokeText('A BOSS IS APPROACHING', W / 2, 158); ctx.fillText('A BOSS IS APPROACHING', W / 2, 158);
  ctx.restore();
}
function drawBossAmbient() {
  if (bossAmb <= 0.01) return;
  ctx.save(); ctx.fillStyle = `rgba(${bossTint},${.2 * bossAmb})`; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function bossFlow(dt) {
  bossIntroT = Math.max(0, bossIntroT - dt);
  if (!B && !bossWarn && score >= nextBoss && bossReady(BOSS_ORDER[stage % 3])) { bossWarn = true; warnT = 0; sfx('warn'); }
  if (bossWarn && !B) { warnT += dt; if (warnT > 2.4 && !obs.some(o => !o.dead && o.x > -60)) startBoss(); }
  bossAmb += ((B ? 1 : 0) - bossAmb) * Math.min(1, dt * 1.5);
  if (B) { updateBoss(dt); updateHazards(dt); }
}

// ---------- Update ----------
function updateWorld(dt, ws) {
  for (const f of floats) f.x -= ws * .5 * dt;
  floats = floats.filter(f => f.x > -240);
  if ((nextFloat -= dt) <= 0) { nextFloat = rnd(2.2, 4.8) * (330 / Math.max(ws, 120)); if (floats.length < 6) spawnFloat(); }
  for (const d of decor) {
    d.x -= ws * .92 * dt;
    if (d.n === 'deco_sakura' && d.x > -40 && d.x < W + 20 && (d.petal -= dt) <= 0) { d.petal = rnd(.25, .6); add({ k: 'petal', x: d.x + rnd(-30, 30), y: GY - rnd(60, 100), vx: rnd(-30, 10), vy: rnd(10, 40), g: 25, l: 1.8, ml: 1.8, c: pick(BIOMES[0].pet) }); }
  }
  decor = decor.filter(d => d.x > -120);
  decorGap -= ws * dt;
  if (decorGap <= 0) { spawnDecor(); decorGap = rnd(190, 440); }
}
function update(dt) {
  { const tb = stage % 3; if (tb !== bgTo) { bgFrom = bgTo; bgTo = tb; bgT = 0; } if (bgT < 1) bgT = Math.min(1, bgT + dt / 3.4); }
  time += dt; shake = Math.max(0, shake - dt); banner = Math.max(0, banner - dt); flash = Math.max(0, flash - dt);
  let ws;
  if (state === 'play') { ws = speed = Math.min(330 + score * .12, B ? 470 : 760); if (window.Music) Music.update(speed, biomeIndex()); }
  else if (state === 'over') { overT += dt; ws = deathSpeed * Math.pow(Math.max(0, 1 - overT / .8), 2); }
  else ws = 60;
  dist += ws * dt;
  updateAmbient(dt, ws); updateWorld(dt, ws); updateParts(dt);
  if (state === 'start') return;
  // fisika pemain (juga saat kalah supaya jatuh ke tanah)
  const wasAir = P.y < GY - 1;
  P.vy += 2400 * dt; P.y += P.vy * dt; P.spin = Math.max(0, P.spin - dt); P.landT = Math.max(0, P.landT - dt);
  if (P.y >= GY) {
    if (wasAir) {
      P.landT = .1;
      if (state === 'play') { sfx('land'); for (let i = 0; i < 6; i++) dust(P.x + (Math.random() - .5) * 20); ring(P.x, GY - 1, 6, 44, 'rgba(255,255,255,.55)', .3, .22); }
      else shake = Math.max(shake, .15);
    }
    P.y = GY; P.vy = 0; P.jumps = 0; P.spin = 0;
    if (state === 'play' && (stepT -= dt) <= 0) {
      stepT = P.duck ? .05 : .11; dust(P.x - 10);
      if (P.duck) spark(P.x - 12, GY - 3, -rnd(80, 200), -rnd(30, 120), '#ffe9a0');                  // percikan saat meluncur
    }
  }
  if (state === 'over') {
    if (P.y >= GY) P.deadT += dt;
    for (const o of obs) { o.x -= ws * dt; updateObs(o, dt, ws); }
    for (const p of pows) p.x -= ws * dt;
    for (const c of coins) c.x -= ws * dt;
    return;
  }
  hist.push({ t: time, n: poseOf().n, y: P.y, rot: poseOf().rot }); while (hist.length > 24) hist.shift();
  const bi = Math.floor(score / BIOME_LEN);
  if (!B) scoreD += speed * dt;
  score = Math.floor(scoreD / 12) + bonus;
  if (bannerQ && (bannerQ.t -= dt) <= 0) { banner = BANNER_T; bannerName = bannerQ.name; bannerSub = bannerQ.sub; bannerQ = null; }
  invuln = Math.max(0, invuln - dt); shieldT = Math.max(0, shieldT - dt);
  if (combo > 0 && (comboT -= dt) <= 0) loseCombo();
  if ((coinChainT -= dt) <= 0) coinChain = 0;
  updateCoins(dt);
  bossFlow(dt);
  nextSpawn -= dt;
  if (nextSpawn <= 0 && !bossWarn && !B) { spawnObstacle(); nextSpawn = Math.max(.55, (1.5 + Math.random() * 1.1) * (400 / speed) * 1.15); }
  nextPower -= dt;
  if (nextPower <= 0) {
    const t = lives < maxLives && Math.random() < .55 ? 'heart' : 'shield';
    pows.push({ t, x: W + 30, y: GY - 80 - Math.random() * 40 }); nextPower = 9 + Math.random() * 8;
  }
  updateWeapons(dt);
  const pb = pBox();
  for (const o of obs) {
    o.x -= speed * dt; updateObs(o, dt, speed);
    if (o.dead) continue;
    const bx = oBox(o); if (bx && hit(pb, bx)) { damage(o); if (state !== 'play') break; }
  }
  for (const p of pows) {
    p.x -= speed * dt;
    if (!p.got && Math.abs(p.x - P.x) < 28 && Math.abs(p.y - (P.y - 30)) < 44) {
      p.got = true; const col = p.t === 'heart' ? '#ff4d6d' : '#6fe3ff'; burst(p.x, p.y, col, 14);
      ring(p.x, p.y, 6, 56, col, .4); for (let i = 0; i < 6; i++) spark(p.x, p.y, rnd(-260, 260), -rnd(40, 260), '#fff');
      if (p.t === 'heart') { lives = Math.min(maxLives, lives + 1); sfx('heart'); } else { shieldT = shieldDur; sfx('shield'); }
    }
  }
  obs = obs.filter(o => o.x > -120 && !o.dead); pows = pows.filter(p => p.x > -40 && !p.got);
}

// ---------- Koin ----------
function spawnCoins() {
  const n0 = pick(['line', 'arc', 'high', 'arc']), x0 = W + 30, cs = [];
  if (n0 === 'line') for (let i = 0; i < 5; i++) cs.push([x0 + i * 34, GY - 36]);
  else if (n0 === 'high') for (let i = 0; i < 5; i++) cs.push([x0 + i * 34, GY - 118]);
  else for (let i = 0; i < 7; i++) cs.push([x0 + i * 32, GY - 34 - 92 * Math.sin(Math.PI * i / 6)]);
  for (const [x, y] of cs) coins.push({ x, y, ph: Math.random() * 6, t: 0 });
}
function updateCoins(dt) {
  if ((nextCoin -= dt) <= 0) { if (obs.some(o => o.x > W - 200)) nextCoin = .5; else { spawnCoins(); nextCoin = rnd(3.2, 5.5); } }
  const px = P.x, py = P.y - 30;
  for (const c of coins) {
    c.t += dt;
    if (c.drop && c.t < .35) { c.x += c.vx * dt - speed * dt * .6; c.y += c.vy * dt; c.vy += 900 * dt; }
    else {
      const dx = px - c.x, dy = py - c.y, d = Math.hypot(dx, dy), pull = c.drop ? 99999 : magR;
      if (d < pull) { const sp = (c.drop ? 760 : 520) * dt, k = Math.min(1, sp / (d || 1)); c.x += dx * k; c.y += dy * k; if (!c.drop) c.x -= speed * dt * .15; }
      else c.x -= speed * dt;
    }
    if (!c.got && Math.hypot(px - c.x, py - c.y) < 26) coinGet(c);
  }
  coins = coins.filter(c => !c.got && c.x > -40 && c.y < H + 20);
}
function drawCoin(c) {
  const sx = Math.cos(time * 6 + c.ph), w = Math.max(.18, Math.abs(sx)) * 9, y = c.y + Math.sin(time * 4 + c.ph) * 2;
  glow(c.x, y, 17, 'y', .3);
  ctx.save(); ctx.translate(c.x, y); ctx.lineWidth = 2; ctx.strokeStyle = '#8a5a00'; ctx.fillStyle = '#f5b800';
  ctx.beginPath(); ctx.ellipse(0, 0, w, 9, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.ellipse(0, 0, w * .62, 6, 0, 0, 7); ctx.fill();
  if (Math.abs(sx) > .45) { ctx.fillStyle = '#fff7c4'; ctx.fillRect(-1, -4, 2, 8); }
  ctx.restore();
}

// ---------- HUD ----------
function drawHUD() {
  ctx.font = '22px Bungee, Impact, sans-serif'; ctx.textBaseline = 'top';
  for (let i = 0; i < maxLives; i++) {
    const x = 14 + i * 44, y = 12, on = i < lives, beat = on && lives === 1 ? 1 + Math.sin(time * 9) * .08 : 1;
    if (ready() && fr('ic_heart')) {
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = on ? 1 : .28; ctx.translate(x + 19.5, y + 16.5); ctx.scale(beat, beat); put('ic_heart', -19.5, -16.5, 39, 33); ctx.restore();
    } else { ctx.fillStyle = on ? '#ff4d6d' : 'rgba(0,0,0,.45)'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; heartPath(x + 18, y + 18, 15); ctx.stroke(); ctx.fill(); }
  }
  if (shieldT > 0) {
    if (ready() && fr('ic_shield')) {
      const f = fr('ic_shield'), h = 30, w = h * f[2] / f[3], c = Math.cos(time * 3), sx = (Math.abs(c) < .2 ? .2 : Math.abs(c)) * (c < 0 ? -1 : 1);
      ctx.save(); ctx.translate(14 + w / 2, 62 + h / 2); ctx.scale(sx, 1); put('ic_shield', -w / 2, -h / 2, w, h); ctx.restore();
    }
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(52, 70, 100, 12);
    ctx.fillStyle = '#6fe3ff'; ctx.fillRect(54, 72, 96 * shieldT / shieldDur, 8);
  }
  ctx.textAlign = 'right'; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff';
  const s = String(score).padStart(5, '0'); ctx.strokeText('SCORE ' + s, W - 18, 14); ctx.fillText('SCORE ' + s, W - 18, 14);
  ctx.font = '15px Bungee, Impact, sans-serif'; ctx.fillStyle = '#ffc93c';
  const h = 'BEST ' + String(Math.max(hi, score)).padStart(5, '0'); ctx.strokeText(h, W - 18, 44); ctx.fillText(h, W - 18, 44);
  // koin
  ctx.font = '16px Bungee, Impact, sans-serif'; ctx.fillStyle = '#ffe066'; const ct = String(runCoins);
  ctx.strokeText(ct, W - 44, 66); ctx.fillText(ct, W - 44, 66); drawCoin({ x: W - 28, y: 75, ph: 0 });
  // combo
  if (combo > 0) {
    const col = ['#fff', '#ffe066', '#ffb347', '#ff7a5a', '#ff4d6d'][mult - 1], pulse = 1 + (mult > 1 ? Math.sin(time * 10) * .04 : 0);
    ctx.save(); ctx.translate(W - 18, 98); ctx.scale(pulse, pulse); ctx.font = (mult > 1 ? 22 : 15) + 'px Bungee, Impact, sans-serif'; ctx.textAlign = 'right'; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.fillStyle = col;
    const tx = (mult > 1 ? 'x' + mult + '  ' : '') + 'COMBO ' + combo; ctx.strokeText(tx, 0, 0); ctx.fillText(tx, 0, 0); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(W - 138, 126, 120, 6); ctx.fillStyle = col; ctx.fillRect(W - 138, 126, 120 * clamp(comboT / 7), 6);
  }
  ctx.textAlign = 'left';
}
function drawBanner() {
  if (banner <= 0 || state === 'start') return;
  const a = Math.min(1, (BANNER_T - banner) * 3, banner * 2);
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '44px Bungee, Impact, sans-serif'; ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff';
  const y = 120 - (1 - a) * 14; ctx.strokeText(bannerName, W / 2, y); ctx.fillText(bannerName, W / 2, y);
  ctx.font = '22px Bungee, Impact, sans-serif'; ctx.lineWidth = 5; ctx.fillStyle = '#ffc93c'; ctx.strokeText(bannerSub.toUpperCase(), W / 2, y + 38); ctx.fillText(bannerSub.toUpperCase(), W / 2, y + 38);
  ctx.restore();
}

// ---------- Render ----------
function render() {
  ctx.setTransform(RS, 0, 0, RS, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - .5) * shake * 30, (Math.random() - .5) * shake * 30);
  drawBackground();
  drawFloats();
  drawAmbient();
  drawGround();
  drawDecor();
  if (state !== 'over' || P.y < GY - 1 || P.deadT < .5) shadowAt(P.x, 22 - (GY - P.y) / 12, GY + 3, .25);
  for (const p of pows) drawPower(p);
  for (const c of coins) drawCoin(c);
  for (const o of obs) { drawObs(o); if (o.hit > 0) { const bx = oBox(o); if (bx) glow(bx.x + bx.w / 2, bx.y + bx.h / 2, 34, 'w', o.hit * 5); } }
  if (state === 'start') P.y = GY;
  drawBoss();
  drawNinja();
  drawWeapons();
  drawHazards();
  drawHints();
  drawParts();
  drawFX();
  drawBossAmbient();
  ctx.restore();
  ctx.drawImage(vig, 0, 0);
  if (flash > 0) { ctx.fillStyle = `rgba(255,60,60,${flash * 1.4})`; ctx.fillRect(0, 0, W, H); }
  if (state === 'play' && lives === 1) { const a = .16 + .1 * Math.sin(time * 7), r = ctx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .6); r.addColorStop(0, 'rgba(255,0,0,0)'); r.addColorStop(1, `rgba(255,20,20,${a})`); ctx.fillStyle = r; ctx.fillRect(0, 0, W, H); }
  if (state !== 'start') { drawHUD(); drawWeaponHUD(); drawBossHUD(); }
  drawWarning();
  drawBossIntro();
  drawBanner();
  if (assetErr) {
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(0, H - 26, W, 26); ctx.fillStyle = '#ffd24a';
    ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Images failed to load. Extract the zip and open index.html, or use shadow-dash-standalone.html', W / 2, H - 13); ctx.restore();
  }
}

// ---------- Loop utama ----------
let last = performance.now();
let pauseVis = 'none';
function loop(now) {
  const rdt = Math.min(Math.max((now - last) / 1000, 0), 1 / 30); last = now;
  if (paused) { requestAnimationFrame(loop); return; }
  { const pv = state === 'play' ? '' : 'none'; if (pv !== pauseVis) { pauseVis = pv; $('pauseBtn').style.display = pv; } }
  tScale = Math.min(1, tScale + rdt * .75);
  if (hitStop > 0) { hitStop -= rdt; try { render(); } catch (e) { console.error(e); } requestAnimationFrame(loop); return; }
  const dt = rdt * tScale;
  try { update(dt); render(); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
if (/debug/.test(location.hash)) window.__sd = { kill: () => { if (B && B.st !== 'die' && B.st !== 'enter') { B.inv = false; B.hp = 0; killBoss(); } }, god: () => { invuln = 1e9; }, info: () => ({ stage, bgT, score, nextBoss, boss: B && B.kind }) };
reset(); requestAnimationFrame(loop);
})();
