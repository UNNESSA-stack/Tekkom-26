'use strict';
/* =====================================================================
   GOTHAM RUNNER: BATMAN VS JOKER  -  game.js
   Pure HTML5 Canvas + Web Audio. No dependencies.

   NOTE: sprite sheets are read from assets_data.js (embedded base64), so
   the game works when index.html is simply double-clicked (file://).
   Keep assets_data.js next to index.html / game.js. If it is missing, the
   game falls back to the PNG files (needs http://) and then to built-in art.
   ===================================================================== */

/* ---------------------------------------------------------------------
   1. ASSET PATHS + CONFIG  (edit these to swap files/paths effortlessly)
   --------------------------------------------------------------------- */
// Folders searched in order for every file below.
const ASSET_PATHS = ['./assets/', './'];

// Centralised sprite-sheet configuration.
const ASSETS = {
  batmanRunJump:       { file: 'batman_run_jump.png' },        // run (row 0, 8f) + jump (row 1, 8f)
  batmanSlide:         { file: 'batman_slide.png' },           // 8f slide
  batmanRunThrow:      { file: 'batman_run_throw.png' },       // 8f run & throw (2 rows x 4)
  batmanHurtGameOver:  { file: 'batman_hurt_gameover.png' },   // hurt (row 0, 4f) + knockdown (row 1, 4f)
  batmanAirActions:    { file: 'batman_air_actions.png' },     // grapple/glide (row 0) + jump&throw (row 1)
  jokerSheet:          { file: 'joker_sheet.png' },            // attack (row 0, 8f) + hit/defeat (row 1, 8f)
  chasersAndBatarang:  { file: 'chasers_and_batarang.png' },   // heli (4f), drone (4f), batarang (8f)
  rooftopsAndObstacles:{ file: 'rooftops_and_obstacles.png' }, // tiles + obstacles
  parallaxLayers:      { file: 'parallax_layers.png' },        // 4 stacked parallax strips
  uiAndVfx:            { file: 'ui_and_vfx.png' }              // HUD, pickups, VFX
};

// Row/frame layout of the animated sheets (frames are auto-detected by
// scanning the transparent gaps, then fall back to an equal grid).
const SHEET_LAYOUT = {
  batmanRunJump:      { rows: 2, per: 8 },
  batmanSlide:        { rows: 1, per: 8 },
  batmanRunThrow:     { rows: 2, per: 4 },
  batmanHurtGameOver: { rows: 2, per: 4 },
  batmanAirActions:   { rows: 2, per: 8 },
  jokerSheet:         { rows: 2, per: 8 },
  chasersAndBatarang: { rows: 3, per: [4, 4, 8] }
};

// Static sprites cut out of the "atlas-style" sheets. Rects are in the
// coordinate space of a 2576x1449 reference image and are scaled to the
// real image size. [x0, y0, x1, y1, trim?]   (trim defaults to true)
const REF_W = 2576, REF_H = 1449;
const UI_REGIONS = {
  heartFull: [75, 60, 290, 235], heartHalf: [325, 60, 540, 235], heartEmpty: [575, 60, 790, 235],
  batIcon: [900, 105, 1075, 185],
  btnJump: [1115, 255, 1365, 505], btnSlide: [1415, 255, 1665, 505], btnAttack: [1715, 255, 1965, 505],
  pickCoin: [85, 600, 350, 865], pickAmmo: [455, 610, 775, 875], pickMedkit: [870, 600, 1160, 860],
  pickShield: [1325, 580, 1640, 890], pickStar: [1790, 565, 2070, 860], pickMagnet: [2190, 570, 2430, 865],
  fxDust1: [60, 1020, 400, 1310], fxDust2: [430, 1040, 750, 1300], fxSpark: [790, 985, 1170, 1340],
  fxBoom: [1220, 1000, 1590, 1320], fxSwipe: [1625, 975, 2070, 1320], fxGas: [2110, 975, 2480, 1330]
};
const ROOF_REGIONS = {
  edgeL: [65, 55, 430, 378, false], mid1: [485, 205, 865, 378, false], mid2: [880, 205, 1230, 378, false],
  mid3: [1245, 205, 1605, 378, false], bridge: [1595, 140, 2190, 378], edgeR: [2150, 55, 2510, 378, false],
  waterTower: [225, 435, 495, 1015], ac: [580, 615, 1255, 1000], gargoyle: [1325, 570, 1670, 1005],
  chimney: [1760, 425, 2070, 1005], transformer: [2140, 480, 2450, 995], crates: [110, 1090, 555, 1400],
  pipes: [610, 1205, 1135, 1390], barbed: [1210, 1105, 1645, 1390], barrel: [1745, 1105, 1940, 1395],
  trash: [2015, 1145, 2460, 1405]
};
// parallax strips in the reference space: [x0, y0, x1, y1]
const PARA_REGIONS = {
  sky: [70, 58, 2508, 376], far: [70, 405, 2508, 716], mid: [70, 744, 2508, 1055], near: [70, 1085, 2508, 1395]
};

/* ---------------------------------------------------------------------
   2. CONSTANTS + SMALL HELPERS
   --------------------------------------------------------------------- */
const W = 1280, H = 720;          // logical canvas size (16:9)
const GY = 540;                   // rooftop surface (ground) y
const PX = 270;                   // player's fixed screen x
const PLAYER_DRAW_H = 150;        // sprite height of the hero
const VILLAIN_DRAW_H = 165;
const GRAVITY = 2700, JUMP_V = -1000;
const MAX_HEALTH = 6;             // in half-hearts (3 hearts)
const MAX_AMMO = 9;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const FONT = 'Impact, "Arial Black", "Haettenschweiler", sans-serif';

/* ---------------------------------------------------------------------
   3. IMAGE LOADING, WHITE-BACKGROUND REMOVAL, SLICING
   --------------------------------------------------------------------- */
/**
 * Loads assets_data.js (sprite sheets embedded as data URIs). A plain <script>
 * tag is allowed on file://, and images made from data: URIs do NOT taint the
 * canvas, so pixel processing works even when index.html is double-clicked.
 */
function loadEmbeddedAssets() {
  return new Promise((resolve) => {
    if (window.ASSET_DATA) { resolve(); return; }
    const tryPaths = ['assets_data.js', './assets/assets_data.js'];
    let i = 0;
    const next = () => {
      if (window.ASSET_DATA || i >= tryPaths.length) { resolve(); return; }
      const s = document.createElement('script');
      s.src = tryPaths[i++];
      s.onload = () => resolve();
      s.onerror = () => { s.remove(); next(); };
      document.head.appendChild(s);
    };
    next();
  });
}

function loadImage(file) {
  return new Promise((resolve) => {
    // 1) embedded data URI (works from file://), 2) normal files over http.
    const embedded = window.ASSET_DATA && window.ASSET_DATA[file];
    let i = 0;
    const next = () => {
      if (i >= ASSET_PATHS.length) { resolve(null); return; }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = next;
      img.src = ASSET_PATHS[i++] + file;
    };
    if (embedded) {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = next;   // fall back to files if decoding fails
      img.src = embedded;
    } else next();
  });
}

function toCanvas(src) {
  const c = document.createElement('canvas');
  c.width = src.naturalWidth || src.width;
  c.height = src.naturalHeight || src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

/**
 * Converts the plain white background of a sprite sheet into real
 * transparency on an offscreen canvas. Only white connected to the image
 * border is removed (flood-fill), so white details inside a sprite - eyes,
 * teeth, highlights - survive. Returns a canvas, or null if the browser
 * blocks pixel access (file:// origin).
 */
function removeWhiteBackground(img, threshold = 240) {
  const c = toCanvas(img);
  const cx = c.getContext('2d', { willReadFrequently: true });
  let data;
  try { data = cx.getImageData(0, 0, c.width, c.height); } catch (e) { return null; }
  const w = c.width, h = c.height, d = data.data;
  const isBg = (p) => { const i = p * 4; return d[i] >= threshold && d[i + 1] >= threshold && d[i + 2] >= threshold; };
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  const push = (x, y) => {
    const p = y * w + x;
    if (seen[p] || !isBg(p)) return;
    seen[p] = 1; stack[sp++] = p;
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (sp > 0) {
    const p = stack[--sp];
    d[p * 4 + 3] = 0;
    const x = p % w, y = (p / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  // Soften the light fringe left around the removed area.
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x, i = p * 4;
      if (d[i + 3] === 0) continue;
      if (Math.min(d[i], d[i + 1], d[i + 2]) < 205) continue;
      if (d[(p - 1) * 4 + 3] === 0 || d[(p + 1) * 4 + 3] === 0 || d[(p - w) * 4 + 3] === 0 || d[(p + w) * 4 + 3] === 0) {
        d[i + 3] = 70;
      }
    }
  }
  cx.putImageData(data, 0, 0);
  return c;
}

/** Find [start,end] runs where arr[i] >= min, merging runs closer than gapTol. */
function findRuns(arr, min, gapTol) {
  const runs = [];
  let s = -1;
  for (let i = 0; i <= arr.length; i++) {
    const on = i < arr.length && arr[i] >= min;
    if (on && s < 0) s = i;
    if (!on && s >= 0) { runs.push([s, i - 1]); s = -1; }
  }
  const out = [];
  for (const r of runs) {
    if (out.length && r[0] - out[out.length - 1][1] - 1 <= gapTol) out[out.length - 1][1] = r[1];
    else out.push(r.slice());
  }
  return out.filter((r) => r[1] - r[0] >= 4);
}
/** Merge the closest neighbouring runs until only n remain. */
function mergeToCount(runs, n) {
  while (runs.length > n) {
    let bi = 0, bg = Infinity;
    for (let i = 0; i < runs.length - 1; i++) {
      const g = runs[i + 1][0] - runs[i][1];
      if (g < bg) { bg = g; bi = i; }
    }
    runs.splice(bi, 2, [runs[bi][0], runs[bi + 1][1]]);
  }
  return runs;
}
/** Split [a,b] into n frames at the emptiest columns near the equal boundaries
 *  (for sheets whose frames touch/overlap so no clean gap exists). */
function valleySplit(colSum, a, b, n) {
  const w = (b - a + 1) / n, cuts = [a];
  for (let i = 1; i < n; i++) {
    const c = Math.round(a + i * w), lo = Math.max(cuts[i - 1] + 20, Math.round(c - w * 0.3)), hi = Math.min(b - 20, Math.round(c + w * 0.3));
    let m = Infinity, xs = [];
    for (let x = lo; x <= hi; x++) { if (colSum[x] < m) { m = colSum[x]; xs = [x]; } else if (colSum[x] === m) xs.push(x); }
    cuts.push(xs.length ? xs[xs.length >> 1] : c);
  }
  cuts.push(b + 1);
  const out = [];
  for (let i = 0; i < n; i++) out.push([cuts[i], cuts[i + 1] - 1]);
  return out;
}
/** Inside one frame slice, erase tiny stray pieces (cape tips of the neighbour frame) and
 *  return the horizontal centre of mass, a much steadier anchor than the bounding box. */
function cleanSlice(d, w, y0, y1, x0, x1) {
  const sw = x1 - x0 + 1, sh = y1 - y0 + 1, lab = new Int32Array(sw * sh), sizes = [0], pix = [null];
  let n = 0;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const p = y * sw + x;
    if (lab[p] || d[((y0 + y) * w + x0 + x) * 4 + 3] <= 40) continue;
    n++; const st = [p]; lab[p] = n; let cnt = 0; const list = [];
    while (st.length) {
      const q = st.pop(); cnt++; list.push(q);
      const qx = q % sw, qy = (q / sw) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = qx + dx, ny = qy + dy;
        if (nx < 0 || ny < 0 || nx >= sw || ny >= sh) continue;
        const r = ny * sw + nx;
        if (lab[r] || d[((y0 + ny) * w + x0 + nx) * 4 + 3] <= 40) continue;
        lab[r] = n; st.push(r);
      }
    }
    sizes.push(cnt); pix.push(list);
  }
  const big = Math.max(...sizes);
  let sx = 0, sn = 0;
  for (let k = 1; k <= n; k++) {
    if (sizes[k] < big * 0.12) { for (const q of pix[k]) d[((y0 + ((q / sw) | 0)) * w + x0 + (q % sw)) * 4 + 3] = 0; }
    else for (const q of pix[k]) { sx += q % sw; sn++; }
  }
  return sn ? x0 + sx / sn : (x0 + x1) / 2;
}
function equalSplit(a, b, n) {
  const out = [], w = (b - a + 1) / n;
  for (let i = 0; i < n; i++) out.push([Math.round(a + i * w), Math.round(a + (i + 1) * w - 1)]);
  return out;
}

/**
 * Grid/frame slicing helper: detects `rows` horizontal bands and `per`
 * frames per band by looking at the transparent gaps. If the artwork is
 * too tightly packed to detect, falls back to an equal grid. Returns
 * rows[] of frames {x,y,w,h} tightly cropped around the artwork.
 */
function autoSlice(cnv, rows, per) {
  const w = cnv.width, h = cnv.height;
  const cctx = cnv.getContext('2d', { willReadFrequently: true });
  const imgData = cctx.getImageData(0, 0, w, h), d = imgData.data;
  let cleaned = false;
  const rowSum = new Uint16Array(h);
  for (let y = 0; y < h; y++) {
    let n = 0;
    for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) n++;
    rowSum[y] = n;
  }
  let bands = mergeToCount(findRuns(rowSum, 3, 10), rows);
  if (bands.length < rows) {
    const all = findRuns(rowSum, 3, 99999);
    const a = all.length ? all[0][0] : 0, b = all.length ? all[0][1] : h - 1;
    bands = equalSplit(a, b, rows);
  }
  const out = [];
  bands.forEach((band, bi) => {
    const n = Array.isArray(per) ? per[bi] : per;
    const colSum = new Uint16Array(w);
    for (let x = 0; x < w; x++) {
      let c = 0;
      for (let y = band[0]; y <= band[1]; y++) if (d[(y * w + x) * 4 + 3] > 40) c++;
      colSum[x] = c;
    }
    let cols = mergeToCount(findRuns(colSum, 2, 4), n);
    let anchors = null;
    if (cols.length < n) {   // frames touch each other -> cut at the emptiest columns instead of a blind equal grid
      const all = findRuns(colSum, 2, 99999);
      const a = all.length ? all[0][0] : 0, b = all.length ? all[0][1] : w - 1;
      cols = valleySplit(colSum, a, b, n);
      anchors = cols.map((c) => cleanSlice(d, w, band[0], band[1], c[0], c[1]));
      cleaned = true;
    }
    out.push(cols.map((c, ci) => {
      let y0 = band[1], y1 = band[0];
      for (let y = band[0]; y <= band[1]; y++) {
        for (let x = c[0]; x <= c[1]; x++) {
          if (d[(y * w + x) * 4 + 3] > 40) { if (y < y0) y0 = y; if (y > y1) y1 = y; break; }
        }
      }
      if (y1 < y0) { y0 = band[0]; y1 = band[1]; }
      return { x: c[0], y: y0, w: c[1] - c[0] + 1, h: y1 - y0 + 1, ax: anchors ? anchors[ci] : undefined };
    }));
  });
  if (cleaned) cctx.putImageData(imgData, 0, 0);
  return out;
}

/** Crop a rect out of a canvas; optionally trim transparent margins. */
function cropSprite(src, x0, y0, x1, y1, trim = true) {
  x0 = clamp(Math.round(x0), 0, src.width - 1); x1 = clamp(Math.round(x1), x0 + 1, src.width);
  y0 = clamp(Math.round(y0), 0, src.height - 1); y1 = clamp(Math.round(y1), y0 + 1, src.height);
  const w = x1 - x0, h = y1 - y0;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.drawImage(src, x0, y0, w, h, 0, 0, w, h);
  if (!trim) return c;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  try {
    const d = cx.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 40) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
  } catch (e) { return c; }
  if (maxX < 0) return c;
  const t = document.createElement('canvas');
  t.width = maxX - minX + 1; t.height = maxY - minY + 1;
  t.getContext('2d').drawImage(c, minX, minY, t.width, t.height, 0, 0, t.width, t.height);
  return t;
}
function cutRegions(cnv, regions, into) {
  const sx = cnv.width / REF_W, sy = cnv.height / REF_H;
  for (const [name, r] of Object.entries(regions)) {
    into[name] = cropSprite(cnv, r[0] * sx, r[1] * sy, r[2] * sx, r[3] * sy, r[4] !== false);
  }
}
/** Fade the top of a layer canvas into transparency so stacked parallax strips blend. */
function fadeTop(cnv, frac) {
  const cx = cnv.getContext('2d');
  const g = cx.createLinearGradient(0, 0, 0, cnv.height * frac);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  cx.globalCompositeOperation = 'destination-in';
  cx.fillStyle = g;
  cx.fillRect(0, 0, cnv.width, cnv.height);
  cx.globalCompositeOperation = 'source-over';
}

/* Loaded assets live here (everything is optional - fallbacks exist). */
const SHEETS = {};   // animated sheets: { canvas, rows:[[frame]], maxH }
const SPR = {};      // static sprites: name -> canvas
const BG = {};       // pre-scaled parallax layers: key -> canvas
let assetReport = { loaded: [], missing: [], blocked: false };

function loadOptionalScript(paths, isReady) {
  return new Promise((resolve) => {
    if (isReady()) { resolve(); return; }
    let i = 0;
    const next = () => {
      if (isReady() || i >= paths.length) { resolve(); return; }
      const sc = document.createElement('script');
      sc.src = paths[i++]; sc.onload = () => resolve(); sc.onerror = () => { sc.remove(); next(); };
      document.head.appendChild(sc);
    };
    next();
  });
}
/** Joker extra art (helicopter + weapons) cut from joker_extra.js into JX.* */
const JX = {};
async function loadJokerExtra() {
  await loadOptionalScript(['joker_extra.js', './assets/joker_extra.js'], () => !!window.JOKER_EXTRA);
  const E = window.JOKER_EXTRA; if (!E) return;
  const load = (u) => new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = u; });
  for (const k of ['heli', 'bomb', 'rocket', 'teeth', 'card', 'gas', 'boom']) {
    const arr = await Promise.all((E[k] || []).map(load));
    if (arr.length && arr.every(Boolean)) JX[k] = arr;
  }
}
/** Draw a Joker-extra sprite centred at (cx,cy), scaled to height h, optional flip/rotation. */
function drawJX(key, frame, cx, cy, h, flip, rot, alpha) {
  const list = JX[key]; if (!list) return false;
  const im = list[frame % list.length], w = im.width * (h / im.height);
  ctx.save(); ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  if (flip) ctx.scale(-1, 1);
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

async function loadAllAssets() {
  await loadEmbeddedAssets();
  await loadOptionalScript(['audio.js', './assets/audio.js'], () => !!window.GameAudio);
  await loadJokerExtra();
  const entries = Object.entries(ASSETS);
  const imgs = await Promise.all(entries.map(([, a]) => loadImage(a.file)));
  for (let i = 0; i < entries.length; i++) {
    const [key] = entries[i];
    const img = imgs[i];
    if (!img) { assetReport.missing.push(key); continue; }
    try {
      if (key === 'parallaxLayers') { buildParallaxFromImage(img); assetReport.loaded.push(key); continue; }
      const clean = removeWhiteBackground(img, 240);
      if (!clean) { assetReport.blocked = true; assetReport.missing.push(key); continue; }
      if (SHEET_LAYOUT[key]) {
        const L = SHEET_LAYOUT[key];
        const rows = autoSlice(clean, L.rows, L.per);
        let maxH = 1;
        rows.forEach((r) => r.forEach((f) => { if (f.h > maxH) maxH = f.h; }));
        SHEETS[key] = { canvas: clean, rows, maxH };
      } else if (key === 'uiAndVfx') cutRegions(clean, UI_REGIONS, SPR);
      else if (key === 'rooftopsAndObstacles') cutRegions(clean, ROOF_REGIONS, SPR);
      assetReport.loaded.push(key);
    } catch (err) {
      console.warn('Asset processing failed for', key, err);
      assetReport.missing.push(key);
    }
  }
}

/** Build the 4 parallax layers from the strip sheet (no white removal except the near strip). */
function buildParallaxFromImage(img) {
  const full = toCanvas(img);
  const sx = full.width / REF_W, sy = full.height / REF_H;
  const strip = (name) => {
    const r = PARA_REGIONS[name];
    return cropSprite(full, r[0] * sx, r[1] * sy, r[2] * sx, r[3] * sy, false);
  };
  const near = removeWhiteBackground(strip('near'), 240);
  if (!near && !assetReport.blocked) assetReport.blocked = true;
  const defs = [
    ['sky', strip('sky'), 0, 480, false],
    ['far', strip('far'), 150, 360, 0.5],
    ['mid', strip('mid'), 232, 320, 0.45],
    ['near', near, 262, 300, false]
  ];
  for (const [key, src, y, h, fade] of defs) {
    if (!src) continue;
    const scale = h / src.height;
    const c = document.createElement('canvas');
    c.width = Math.round(src.width * scale); c.height = h;
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    if (fade) fadeTop(c, fade);
    BG[key] = { canvas: c, y, flip: key !== 'near' };
  }
}

/** Procedural parallax used whenever the strip image is unavailable. */
function buildParallaxFallback() {
  const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const R = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  if (!BG.sky) {
    BG.sky = { y: 0, flip: true, canvas: mk(1600, 480, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#05070f'); gr.addColorStop(1, '#1c2440');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const rnd = R(7);
      for (let i = 0; i < 26; i++) { // storm clouds
        g.fillStyle = `rgba(${20 + rnd() * 20},${26 + rnd() * 20},${48 + rnd() * 25},.55)`;
        g.beginPath(); g.ellipse(rnd() * w, rnd() * h * .7, 120 + rnd() * 160, 28 + rnd() * 30, 0, 0, 7); g.fill();
      }
      g.fillStyle = '#dfe8ff'; g.shadowColor = '#9db8ff'; g.shadowBlur = 40;
      g.beginPath(); g.arc(420, 110, 46, 0, 7); g.fill(); g.shadowBlur = 0;
      // generic signal-lamp in the clouds (a simple glowing ellipse)
      g.fillStyle = 'rgba(230,240,255,.18)'; g.beginPath(); g.ellipse(1150, 120, 70, 42, 0, 0, 7); g.fill();
    }) };
  }
  const skyline = (seed, base, minH, maxH, col, winCol, wMin, wMax) => (g, w, h) => {
    const rnd = R(seed); let x = 0;
    while (x < w) {
      const bw = wMin + rnd() * (wMax - wMin), bh = minH + rnd() * (maxH - minH);
      g.fillStyle = col; g.fillRect(x, base - bh, bw, bh);
      if (rnd() > .6) { g.beginPath(); g.moveTo(x + bw * .3, base - bh); g.lineTo(x + bw * .5, base - bh - 40 - rnd() * 40); g.lineTo(x + bw * .7, base - bh); g.fill(); }
      g.fillStyle = winCol;
      for (let k = 0; k < bw * bh / 900; k++) if (rnd() > .7) g.fillRect(x + 6 + rnd() * (bw - 14), base - bh + 8 + rnd() * (bh - 16), 3, 4);
      x += bw - 4;
    }
  };
  if (!BG.far) BG.far = { y: 150, flip: true, canvas: mk(1600, 360, skyline(11, 360, 120, 300, '#0d1224', 'rgba(255,230,150,.5)', 60, 130)) };
  if (!BG.mid) BG.mid = { y: 232, flip: true, canvas: mk(1600, 320, skyline(23, 320, 90, 210, '#080b17', 'rgba(255,220,120,.6)', 80, 170)) };
  if (!BG.near) BG.near = { y: 262, flip: false, canvas: mk(1600, 300, skyline(37, 300, 50, 150, '#05060d', 'rgba(255,200,90,.65)', 90, 200)) };
}

/* ---------------------------------------------------------------------
   4. SPRITE DRAW HELPERS
   --------------------------------------------------------------------- */
/** Draw frame idx of row `row`, bottom-centre anchored at (x, feetY). Returns false if unavailable. */
function drawFrame(sheet, row, idx, x, feetY, targetH, flip) {
  if (!sheet || !sheet.rows[row]) return false;
  const f = sheet.rows[row][idx];
  if (!f) return false;
  const s = targetH / sheet.maxH, dw = f.w * s, dh = f.h * s;
  ctx.save();
  ctx.translate(x, feetY);
  if (flip) ctx.scale(-1, 1);
  const ox = f.ax !== undefined ? -(f.ax - f.x) * s : -dw / 2;   // centre-of-mass anchor when available
  ctx.drawImage(sheet.canvas, f.x, f.y, f.w, f.h, ox, -dh, dw, dh);
  ctx.restore();
  return true;
}
/** For sheets whose rows are one flat animation (e.g. 2 rows x 4 frames). */
function drawFlat(sheet, per, i, x, feetY, targetH) {
  return drawFrame(sheet, Math.floor(i / per), i % per, x, feetY, targetH);
}
/** Draw a static sprite by name, bottom-centre anchored, scaled to height h. */
function drawSprite(name, cx, bottomY, h, alpha) {
  const s = SPR[name];
  if (!s) return false;
  const w = s.width * (h / s.height);
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.drawImage(s, cx - w / 2, bottomY - h, w, h);
  if (alpha !== undefined) ctx.globalAlpha = 1;
  return true;
}
/** Draw a static sprite centred at (cx,cy) scaled to fit `size`. */
function drawSpriteC(name, cx, cy, size, alpha, rot) {
  const s = SPR[name];
  if (!s) return false;
  const k = size / Math.max(s.width, s.height), w = s.width * k, h = s.height * k;
  ctx.save();
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.drawImage(s, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

/* ---------------------------------------------------------------------
   5. AUDIO (Web Audio API synth - no files)
   --------------------------------------------------------------------- */
const Sfx = {
  ctx: null, muted: false, noiseBuf: null,
  init() {
    if (window.GameAudio) GameAudio.unlock();
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(f0, f1, dur, type = 'square', vol = 0.1, delay = 0) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.03);
  },
  noise(dur, vol, f0, f1, type = 'bandpass', q = 1) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.noiseBuf) {
      this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t); s.stop(t + dur + 0.03);
  },
  jump() { this.tone(260, 640, 0.15, 'square', 0.06); },
  land() { this.noise(0.08, 0.07, 400, 150, 'lowpass'); },
  slide() { this.noise(0.38, 0.09, 1200, 260, 'bandpass', 1.5); },
  throw() { this.noise(0.2, 0.09, 2800, 900, 'bandpass', 2); },
  hit() { this.noise(0.22, 0.2, 900, 120, 'lowpass'); this.tone(170, 55, 0.22, 'sawtooth', 0.1); },
  boom() { this.noise(0.65, 0.3, 700, 60, 'lowpass'); this.tone(100, 28, 0.55, 'sawtooth', 0.18); },
  pickup() { this.tone(760, 760, 0.07, 'square', 0.06); this.tone(1140, 1140, 0.1, 'square', 0.06, 0.07); },
  power() { this.tone(400, 900, 0.12, 'triangle', 0.1); this.tone(600, 1400, 0.16, 'triangle', 0.1, 0.1); },
  stumble() { this.tone(240, 80, 0.32, 'square', 0.1); this.noise(0.2, 0.1, 500, 120, 'lowpass'); },
  alarm() { this.tone(940, 620, 0.16, 'square', 0.04); },
  glide() { this.noise(0.25, 0.04, 600, 1400, 'bandpass', 0.8); },
  zap() { this.noise(0.18, 0.1, 3500, 900, 'highpass', 2); },
  gameover() { this.tone(420, 50, 1.2, 'sawtooth', 0.14); this.tone(300, 40, 1.4, 'square', 0.07, 0.15); },
  laugh() { for (let i = 0; i < 5; i++) this.tone(520 - i * 20, 380 - i * 20, 0.09, 'sawtooth', 0.05, i * 0.12); },
  // --- Joker's new toys (synth fallbacks) ---
  jRocket() { this.noise(0.45, 0.14, 1800, 300, 'bandpass', 1.2); this.tone(140, 60, 0.3, 'sawtooth', 0.08); },
  jBomb() { this.tone(900, 700, 0.06, 'square', 0.05); this.tone(700, 500, 0.06, 'square', 0.05, 0.09); },
  jCard() { this.noise(0.14, 0.1, 5000, 1500, 'highpass', 2); },
  jGas() { this.noise(0.5, 0.1, 2200, 500, 'bandpass', 0.7); },
  jTeeth() { for (let i = 0; i < 3; i++) this.tone(1400, 900, 0.04, 'square', 0.05, i * 0.07); },
  jHeli() { this.noise(0.5, 0.08, 220, 160, 'lowpass', 1); }
};
// Every effect first tries the file configured in audio.js; if none exists the synth above plays.
['jump','land','slide','throw','hit','boom','pickup','power','stumble','alarm','glide','zap','gameover','laugh',
 'jRocket','jBomb','jCard','jGas','jTeeth','jHeli'].forEach((name) => {
  const synth = Sfx[name];
  Sfx[name] = function (...args) {
    if (window.GameAudio && GameAudio.sfx(name)) return;
    synth.apply(this, args);
  };
});
const music = (name) => { if (window.GameAudio) GameAudio.music(name); };

/* ---------------------------------------------------------------------
   6. OBSTACLE / PICKUP DEFINITIONS
   hit w/h = hitbox size; dh = drawn height; dmg is in half-hearts.
   dmg 0 = "stumble" hazard (slows you & pulls the chasers closer).
   --------------------------------------------------------------------- */
const OB = {
  crate:   { spr: 'crates',  w: 92,  h: 84,  dh: 102, dmg: 0, destroy: true },
  pipes:   { spr: 'pipes',   w: 104, h: 54,  dh: 66,  dmg: 0, destroy: true },
  trash:   { spr: 'trash',   w: 100, h: 78,  dh: 96,  dmg: 0, destroy: true },
  ac:      { spr: 'ac',      w: 122, h: 94,  dh: 112, dmg: 0, destroy: false },
  chimney: { spr: 'chimney', w: 58,  h: 128, dh: 150, dmg: 0, destroy: false },
  gargoyle:{ spr: 'gargoyle',w: 90,  h: 112, dh: 142, dmg: 0, destroy: false },
  barbed:  { spr: 'barbed',  w: 124, h: 62,  dh: 92,  dmg: 1, destroy: false },
  barrel:  { spr: 'barrel',  w: 58,  h: 92,  dh: 104, dmg: 1, destroy: true },
  wires:   { spr: 'transformer', w: 84, h: 178, dh: 196, dmg: 2, destroy: true, hang: true } // slide under!
};
const OB_GROUND = ['crate', 'crate', 'pipes', 'trash', 'ac', 'chimney', 'gargoyle', 'barbed', 'barrel'];

/* ---------------------------------------------------------------------
   7. GAME STATE
   --------------------------------------------------------------------- */
let G = null;       // world state
let P = null;       // player
let mode = 'loading'; // loading | menu | playing | paused | dying | over
let best = 0;
try { best = parseInt(localStorage.getItem('gothamRunnerBest') || '0', 10) || 0; } catch (e) { best = 0; }

const input = { slide: false, glide: false, jump: false };

function newPlayer() {
  return {
    x: PX, y: GY, vy: 0, grounded: true, coyote: 0, jumpBuf: 0, jumpCut: false,
    sliding: false, slideT: 0, slideExit: 0, slideReleased: true, throwT: -1, throwCD: 0, throwSpawned: false,
    hurtT: 0, invuln: 0, shield: false, gliding: false, glideE: 1.6, anim: 0,
    landT: 0, dead: false, deadT: 0, grappleAnim: 0
  };
}

function resetGame() {
  G = {
    time: 0, scroll: 0, speed: 400, score: 0, health: MAX_HEALTH, ammo: 5, ammoT: 0,
    danger: 12, calmT: 0, slowT: 0, shake: 0, flash: 0, lightning: 0, nextLightning: rand(5, 10),
    grapple: 60, multT: 0, magnetT: 0, shieldFlash: 0,
    platforms: [], obstacles: [], pickups: [], decor: [], shots: [], bats: [], drones: [], fx: [], rain: [],
    genX: 0, platformCount: 0, droneT: rand(14, 22), alarmT: 0, deathReason: '',
    joker: { state: 'hidden', t: 0, timer: rand(12, 18), x: W + 200, shots: 0, frame: 0, lane: 0, defeats: 0 },
    heliAnim: 0
  };
  P = newPlayer();
  for (let i = 0; i < 150; i++) G.rain.push({ x: Math.random() * W, y: Math.random() * H, l: rand(14, 30), v: rand(900, 1400) });
  genUntil(W * 2);
}

/* ---------------------------------------------------------------------
   8. LEVEL GENERATION
   --------------------------------------------------------------------- */
function platformAt(wx) {
  for (const p of G.platforms) if (wx >= p.x && wx < p.x + p.w) return p;
  return null;
}

function genUntil(limitX) {
  while (G.genX < limitX) makeSegment();
}

function makeSegment() {
  const first = G.platforms.length === 0;
  let x = G.genX;
  if (first) {
    G.platforms.push({ x: -500, w: 1900, type: 'roof' });
    G.genX = 1400; G.platformCount++;
    return;
  }
  // gap (open) or a girder bridge between rooftops
  const maxGap = clamp(G.speed * 0.5, 150, 285);
  const useBridge = Math.random() < 0.25;
  const gap = rand(130, maxGap);
  if (useBridge) {
    const bw = 560;
    G.platforms.push({ x, w: bw, type: 'bridge' });
    x += bw;
    G.platformCount++;
  } else {
    // coin arc over the gap, shaped like the jump
    for (let i = 0; i < 5; i++) {
      const u = i / 4;
      G.pickups.push({ type: 'coin', x: x - 30 + u * (gap + 60), y: GY - 70 - Math.sin(u * Math.PI) * 140, got: false });
    }
    x += gap;
  }
  const w = useBridge ? randi(820, 1500) : randi(900, 1800);
  const p = { x, w, type: 'roof' };
  G.platforms.push(p);
  G.platformCount++;
  populate(p);
  G.genX = x + w;
}

function populate(p) {
  // Landing space of 320 at the start, 280 at the end so every gap is fair.
  let cx = p.x + 340;
  const end = p.x + p.w - 300;
  // background decoration
  if (Math.random() < 0.55) G.decor.push({ spr: 'waterTower', x: p.x + rand(200, p.w - 300), dh: 250 });
  while (cx < end) {
    const type = Math.random() < 0.17 ? 'wires' : pick(OB_GROUND);
    const def = OB[type];
    const ob = { type, x: cx, dead: false };
    G.obstacles.push(ob);
    // coins arc above ground obstacles / low coins under hanging wires
    if (def.hang) {
      for (let i = 0; i < 4; i++) G.pickups.push({ type: 'coin', x: cx - 30 + i * 36, y: GY - 28, got: false });
    } else {
      for (let i = 0; i < 5; i++) {
        const u = i / 4;
        G.pickups.push({ type: 'coin', x: cx - 70 + u * (def.w + 140), y: GY - def.h - 36 - Math.sin(u * Math.PI) * 60, got: false });
      }
    }
    cx += def.w + rand(380, 640);
  }
  if (Math.random() < 0.4) {
    const t = pick(['ammo', 'ammo', 'shield', 'star', 'magnet', G.health < MAX_HEALTH ? 'medkit' : 'ammo', 'medkit']);
    G.pickups.push({ type: t, x: p.x + rand(500, Math.max(520, p.w - 400)), y: GY - 70, got: false });
  }
}

/* ---------------------------------------------------------------------
   9. EFFECTS
   --------------------------------------------------------------------- */
function addFx(kind, x, y, size, life, vx = 0, vy = 0) {
  G.fx.push({ kind, x, y, size, life, t: 0, vx, vy, rot: rand(-0.5, 0.5) });
}
function burstDust(x, y, n = 4) { for (let i = 0; i < n; i++) addFx('dust', x + rand(-14, 14), y - 6, rand(34, 60), rand(0.3, 0.5), rand(-120, 20), rand(-60, -10)); }
function sparks(x, y, n = 1) { for (let i = 0; i < n; i++) addFx('spark', x + rand(-10, 10), y + rand(-10, 10), rand(46, 80), 0.3); }
function explode(x, y, size = 110, joker = false) { addFx('boom', x, y, size, 0.5); if (joker) G.fx[G.fx.length - 1].jx = true; sparks(x, y, 2); Sfx.boom(); G.shake = Math.max(G.shake, 10); }
function addDanger(n) { G.danger = clamp(G.danger + n, 0, 100); if (n > 0) G.calmT = 3; }
function addScore(n) { G.score += Math.round(n * (G.multT > 0 ? 2 : 1)); }

/* ---------------------------------------------------------------------
   10. PLAYER ACTIONS
   --------------------------------------------------------------------- */
function pressJump() { if (mode === 'playing') P.jumpBuf = 0.13; }
function pressAttack() {
  if (mode !== 'playing' || P.dead) return;
  if (P.throwCD > 0 || P.ammo !== undefined && G.ammo <= 0) {
    if (G.ammo <= 0) Sfx.zap();
    return;
  }
  G.ammo--; P.throwT = 0; P.throwCD = 0.3; P.throwSpawned = false;
}
function startSlide() {
  if (P.sliding || P.dead || P.hurtT > 0.3) return;
  P.sliding = true; P.slideT = 0; P.slideExit = 0; P.slideReleased = false;
  Sfx.slide(); burstDust(P.x - 20, GY, 3);
}

function hurtPlayer(dmg, label) {
  if (P.dead || P.invuln > 0) return;
  if (G.shield !== undefined && P.shield) {
    P.shield = false; G.shieldFlash = 0.5; P.invuln = 0.8; Sfx.power(); sparks(P.x, P.y - 60, 3);
    return;
  }
  P.invuln = 1.3; P.hurtT = 0.6; P.sliding = false; P.slideExit = 0;
  G.shake = 14; G.flash = 0.25;
  addDanger(dmg > 0 ? 14 + dmg * 3 : 20);
  if (dmg > 0) {
    G.health -= dmg; Sfx.hit(); sparks(P.x, P.y - 60, 2);
    if (G.health <= 0) { G.health = 0; die(label || 'Out of health'); }
  } else {
    G.slowT = 1.1; Sfx.stumble();
  }
}

function die(reason) {
  if (P.dead) return;
  P.dead = true; P.deadT = 0; P.sliding = false; G.deathReason = reason;
  mode = 'dying'; G.dyingT = 0; Sfx.gameover(); G.shake = 18; music('gameover');
}

/* ---------------------------------------------------------------------
   11. UPDATE
   --------------------------------------------------------------------- */
function playerBox() {
  if (P.sliding) return { x0: P.x - 36, x1: P.x + 36, y0: P.y - 50, y1: P.y };
  return { x0: P.x - 20, x1: P.x + 20, y0: P.y - 112, y1: P.y };
}
function obBox(ob) {
  const d = OB[ob.type], sx = ob.x - G.scroll;
  if (d.hang) return { x0: sx, x1: sx + d.w, y0: GY - 250, y1: GY - 72 };
  return { x0: sx, x1: sx + d.w, y0: GY - d.h, y1: GY };
}

function update(dt) {
  G.time += dt;
  const m = G.scroll / 50;
  let speed = Math.min(780, 400 + m * 0.32);
  if (G.slowT > 0) { G.slowT -= dt; speed *= 0.6; }
  if (mode === 'dying') speed *= Math.max(0, 1 - G.dyingT * 1.4);
  G.speed = speed;
  G.scroll += speed * dt;
  if (!P.dead) addScore(speed * dt * 0.05);
  genUntil(G.scroll + W * 2);

  // timers
  if (G.multT > 0) G.multT -= dt;
  if (G.magnetT > 0) G.magnetT -= dt;
  if (G.shieldFlash > 0) G.shieldFlash -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 40);
  if (G.flash > 0) G.flash -= dt;
  P.invuln = Math.max(0, P.invuln - dt);
  P.throwCD = Math.max(0, P.throwCD - dt);
  P.landT = Math.max(0, P.landT - dt);
  if (P.hurtT > 0) P.hurtT -= dt;
  if (P.slideExit > 0) P.slideExit -= dt;
  G.heliAnim += dt;

  // lightning
  G.nextLightning -= dt;
  if (G.nextLightning <= 0) { G.lightning = 0.35; G.nextLightning = rand(7, 14); }
  if (G.lightning > 0) G.lightning -= dt;

  // ammo recharge so the player is never soft-locked
  if (G.ammo < 3) { G.ammoT += dt; if (G.ammoT > 4) { G.ammo++; G.ammoT = 0; } } else G.ammoT = 0;
  // grapple charge
  G.grapple = Math.min(100, G.grapple + dt * 5);

  // danger decays when playing clean; rises a little over time at high speeds
  if (!P.dead) {
    G.calmT -= dt;
    if (G.calmT <= 0) G.danger = Math.max(0, G.danger - dt * 3);
    if (G.danger >= 100) die('Busted - the GCPD caught up with you');
    if (G.danger > 75) { G.alarmT -= dt; if (G.alarmT <= 0) { Sfx.alarm(); G.alarmT = 0.5; } }
  }

  updatePlayer(dt);
  updateObstacles();
  updatePickups(dt);
  updateJoker(dt);
  updateDrones(dt);
  updateShots(dt);
  updateBats(dt);
  updateFx(dt);

  // prune the world
  const cut = G.scroll - 500;
  G.platforms = G.platforms.filter((p) => p.x + p.w > cut);
  G.obstacles = G.obstacles.filter((o) => o.x + 300 > cut && !o.removed);
  G.pickups = G.pickups.filter((p) => p.x > cut && !p.got);
  G.decor = G.decor.filter((d) => d.x + 400 > cut);
  for (const r of G.rain) {
    r.x -= 260 * dt; r.y += r.v * dt;
    if (r.y > H || r.x < -20) { r.x = Math.random() * (W + 200); r.y = -30; }
  }
}

function updatePlayer(dt) {
  const p = P;
  if (p.dead) {
    p.deadT += dt;
    if (!p.grounded) { p.vy += GRAVITY * dt; p.y += p.vy * dt; }
    return;
  }
  // slide handling
  if (!input.slide) p.slideReleased = true;
  if (p.sliding) {
    p.slideT += dt;
    if (!p.grounded || (p.slideT > 0.4 && !input.slide) || p.slideT > 1.3) { p.sliding = false; p.slideExit = 0.2; }
  } else if (input.slide && p.slideReleased && p.grounded && p.hurtT <= 0) {
    startSlide();   // needs a fresh key press, so holding the key no longer re-triggers the animation in a loop
  }

  // jump (buffer + coyote time)
  p.jumpBuf -= dt;
  if (p.grounded) p.coyote = 0.1; else p.coyote -= dt;
  if (p.jumpBuf > 0 && (p.grounded || p.coyote > 0) && p.hurtT <= 0) {
    p.vy = JUMP_V; p.grounded = false; p.coyote = 0; p.jumpBuf = 0; p.jumpCut = false; p.sliding = false; p.slideExit = 0;
    p.glideE = 1.6; Sfx.jump(); burstDust(p.x, GY, 4);
  }

  const wasY = p.y;
  p.gliding = false;
  if (!p.grounded) {
    p.vy += GRAVITY * dt;
    if (!input.jump && p.vy < -350 && !p.jumpCut) { p.vy *= 0.45; p.jumpCut = true; } // variable jump height
    if (input.slide && p.vy > -200) p.vy = Math.max(p.vy, 950); // fast-fall
    if (input.glide && p.vy > 0 && p.glideE > 0 && !input.slide) { // cape glide
      p.vy = Math.min(p.vy, 115); p.glideE -= dt; p.gliding = true;
      if (Math.random() < dt * 5) Sfx.glide();
    }
    p.y += p.vy * dt;
    const wx = G.scroll + p.x;
    if (p.vy >= 0 && p.y >= GY && wasY <= GY + 14 && (platformAt(wx) || platformAt(wx - 14))) {
      p.y = GY; p.vy = 0; p.grounded = true; p.landT = 0.1; Sfx.land(); burstDust(p.x, GY, 5);
      if (input.slide && p.slideReleased) startSlide();
    }
    // fell into a gap
    if (p.y > H + 70) {
      if (G.grapple >= 100) grappleRescue(); else die('Fell between the rooftops');
    }
  } else {
    const wx = G.scroll + p.x;
    if (!platformAt(wx) && !platformAt(wx - 14)) p.grounded = false; // ran off an edge (coyote keeps jump available)
  }

  // animation clock for run cycle follows ground speed
  p.anim += dt * G.speed / 42;

  // batarang throw
  if (p.throwT >= 0) {
    p.throwT += dt;
    if (!p.throwSpawned && p.throwT > 0.13) {
      p.throwSpawned = true;
      G.bats.push({ x: p.x + 40, y: p.y - (p.grounded ? 78 : 80), vx: 1150, rot: 0 });
      Sfx.throw();
    }
    if (p.throwT > 0.38) p.throwT = -1;
  }

  // player vs. hazards are handled in updateObstacles / shots
}

/** Grapple hook rescue: pull Batman to the next rooftop and grant brief invulnerability. */
function grappleRescue() {
  G.grapple = 0;
  const wx = G.scroll + P.x;
  let target = null;
  for (const p of G.platforms) if (p.x > wx - 10 && p.type === 'roof' && (!target || p.x < target.x)) target = p;
  if (!target) { die('Fell between the rooftops'); return; }
  G.scroll = target.x + 60 - P.x;
  P.y = GY; P.vy = 0; P.grounded = true; P.invuln = 1.8; P.grappleAnim = 0.5;
  addDanger(10);
  Sfx.power(); sparks(P.x, GY - 60, 3); G.flash = 0.2;
  // clear anything sitting right on the landing spot
  for (const o of G.obstacles) { const b = obBox(o); if (b.x1 > P.x - 60 && b.x0 < P.x + 300) { o.removed = true; } }
}

function updateObstacles() {
  const pb = playerBox();
  for (const ob of G.obstacles) {
    if (ob.dead) continue;
    const b = obBox(ob);
    if (b.x1 < -200 || b.x0 > W + 200) continue;
    if (!P.dead && hit(pb, b)) {
      const d = OB[ob.type];
      if (P.invuln > 0) continue;
      ob.dead = true; ob.removed = true;
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      if (d.dmg === 0) { burstDust(cx, GY, 6); hurtPlayer(0); } else { sparks(cx, cy, 2); if (ob.type === 'wires') Sfx.zap(); hurtPlayer(d.dmg, ob.type === 'wires' ? 'Electrocuted by live wires' : 'Out of health'); }
    }
  }
}

function updatePickups(dt) {
  const pb = playerBox();
  const cx = P.x, cy = P.y - 55;
  for (const pk of G.pickups) {
    if (pk.got) continue;
    const sx = pk.x - G.scroll;
    if (G.magnetT > 0 && sx > -50 && sx < W) { // magnet pull
      const dx = cx - sx, dy = cy - pk.y, d = Math.hypot(dx, dy);
      if (d < 360) { const k = (1 - d / 360) * 900 * dt; pk.x += (dx / d) * k; pk.y += (dy / d) * k; }
    }
    const r = pk.type === 'coin' ? 16 : 26;
    if (hit(pb, { x0: pk.x - G.scroll - r, x1: pk.x - G.scroll + r, y0: pk.y - r, y1: pk.y + r })) {
      pk.got = true;
      switch (pk.type) {
        case 'coin': addScore(10); Sfx.pickup(); G.grapple = Math.min(100, G.grapple + 1.5); break;
        case 'ammo': G.ammo = Math.min(MAX_AMMO, G.ammo + 3); Sfx.power(); break;
        case 'medkit': G.health = Math.min(MAX_HEALTH, G.health + 2); Sfx.power(); break;
        case 'shield': P.shield = true; Sfx.power(); break;
        case 'star': G.multT = 10; Sfx.power(); break;
        case 'magnet': G.magnetT = 9; Sfx.power(); break;
      }
      sparks(pk.x - G.scroll, pk.y, 1);
    }
  }
}

/* ---- Joker encounter: enter -> taunt -> aim -> fire (x2-3) -> leave. Batarang hit = defeat ---- */
const JOKER_X = W - 190;
function jokerBox() { const j = G.joker; return { x0: j.x - 34, x1: j.x + 34, y0: GY - 140, y1: GY }; }
function updateJoker(dt) {
  const j = G.joker;
  j.t += dt;
  switch (j.state) {
    case 'hidden':
      j.timer -= dt;
      if (j.timer <= 0 && !P.dead && G.scroll > 600) { j.state = 'enter'; j.t = 0; j.x = W + 220; j.shots = 0; Sfx.laugh(); music('boss'); }
      break;
    case 'enter':
      j.x = lerp(j.x, JOKER_X, Math.min(1, dt * 4.5));
      if (j.t > 0.9) { j.state = 'taunt'; j.t = 0; }
      break;
    case 'taunt':
      j.x = JOKER_X;
      if (j.t > 1.0) { j.state = 'aim'; j.t = 0; j.lane = randi(0, 5); }
      break;
    case 'aim':
      if (j.t > 0.7) { j.state = 'fire'; j.t = 0; j.fired = false; }
      break;
    case 'fire':
      if (j.t > 0.15 && !j.fired) { j.fired = true; jokerShoot(); }
      if (j.t > 0.5) {
        j.shots++;
        if (j.shots >= 3) { j.state = 'leave'; j.t = 0; } else { j.state = 'taunt'; j.t = 0; }
      }
      break;
    case 'leave':
      if (j.t < 0.01) Sfx.jHeli();
      j.x += (j.t < 0.35 ? 120 : 520) * dt;   // the helicopter lifts off, then speeds away
      if (j.x > W + 240) { j.state = 'hidden'; j.timer = rand(16, 26); music('game'); }
      break;
    case 'down':
      if (j.t > 1.9) { j.state = 'leave'; j.t = 0; }
      break;
  }
}
function jokerShoot() {
  const j = G.joker;
  // lane 0 gas (jump/shield) | 1 low rocket (jump) | 2 high rocket (slide)
  //      3 rolling bomb (jump) | 4 hopping teeth (jump) | 5 flying card (slide)
  const X = j.x - 45;
  if (j.lane === 0) { G.shots.push({ kind: 'gas', x: X - 5, y: GY - 52, w: 110, h: 96, vx: -(G.speed + 20), life: 7, t: 0 }); Sfx.jGas(); }
  else if (j.lane === 1) { G.shots.push({ kind: 'rocket', x: X, y: GY - 36, w: 74, h: 26, vx: -(G.speed + 300), life: 5, t: 0 }); Sfx.jRocket(); }
  else if (j.lane === 2) { G.shots.push({ kind: 'rocket', x: X, y: GY - 100, w: 74, h: 26, vx: -(G.speed + 300), life: 5, t: 0 }); Sfx.jRocket(); }
  else if (j.lane === 3) { G.shots.push({ kind: 'bomb', x: X, y: GY - 24, w: 44, h: 44, vx: -(G.speed + 130), life: 6, t: 0 }); Sfx.jBomb(); }
  else if (j.lane === 4) { G.shots.push({ kind: 'teeth', x: X, y: GY - 28, w: 52, h: 44, vx: -(G.speed + 170), life: 6, t: 0, by: GY - 28 }); Sfx.jTeeth(); }
  else { G.shots.push({ kind: 'card', x: X, y: GY - 98, w: 56, h: 30, vx: -(G.speed + 560), life: 4, t: 0 }); Sfx.jCard(); }
  sparks(j.x - 55, GY - 90, 1);
}
function jokerHit() {
  const j = G.joker;
  if (j.state === 'hidden' || j.state === 'down' || j.state === 'leave') return;
  j.state = 'down'; j.t = 0; j.defeats++;
  addScore(500); addDanger(-18); G.calmT = 3;
  sparks(j.x, GY - 90, 3); Sfx.hit(); G.shake = Math.max(G.shake, 8);
  G.shots = G.shots.filter((s) => s.x < j.x - 100); // clears / interrupts his attack
}

/* ---- GCPD drones ---- */
function updateDrones(dt) {
  G.droneT -= dt;
  if (G.droneT <= 0 && G.scroll > 4000 && !P.dead) {
    G.droneT = rand(9, 16);
    G.drones.push({ x: W + 80, base: GY - 95, t: 0, hp: 1 });
  }
  const pb = playerBox();
  for (const d of G.drones) {
    d.t += dt;
    d.x -= (G.speed + 140) * dt;
    d.y = d.base + Math.sin(d.t * 3) * 10;
    if (!P.dead && P.invuln <= 0 && hit(pb, { x0: d.x - 34, x1: d.x + 34, y0: d.y - 28, y1: d.y + 28 })) {
      d.dead = true; explode(d.x, d.y, 90); hurtPlayer(1, 'Out of health');
    }
  }
  G.drones = G.drones.filter((d) => !d.dead && d.x > -120);
}

function updateShots(dt) {
  const pb = playerBox();
  for (const s of G.shots) {
    s.x += s.vx * dt; s.life -= dt; s.t = (s.t || 0) + dt;
    if (s.kind === 'teeth') s.y = s.by - Math.abs(Math.sin(s.t * 6.5)) * 62;   // hops along the roof
    if (s.kind === 'gas') { s.w += dt * 14; s.h += dt * 6; s.y -= dt * 2; }
    const box = { x0: s.x - s.w / 2, x1: s.x + s.w / 2, y0: s.y - s.h / 2, y1: s.y + s.h / 2 };
    if (!P.dead && hit(pb, box)) {
      if (s.kind === 'rocket' || s.kind === 'bomb') { s.life = 0; explode(s.x, s.y, 100, true); hurtPlayer(2, 'Blown up by the Joker'); }
      else if (s.kind === 'teeth' || s.kind === 'card') { s.life = 0; sparks(s.x, s.y, 2); hurtPlayer(1, 'Chewed up by the Joker'); }
      else if (P.invuln <= 0) { s.life = 0; sparks(s.x, s.y, 1); Sfx.stumble(); hurtPlayer(0); addDanger(6); }
    }
  }
  G.shots = G.shots.filter((s) => s.life > 0 && s.x > -200);
}

function updateBats(dt) {
  for (const b of G.bats) {
    b.x += b.vx * dt; b.rot += dt * 30;
    if (b.dead) continue;
    const bb = { x0: b.x - 22, x1: b.x + 22, y0: b.y - 22, y1: b.y + 22 };
    // Joker
    const j = G.joker;
    if (j.state !== 'hidden' && j.state !== 'down' && j.state !== 'leave' && hit(bb, jokerBox())) { b.dead = true; jokerHit(); continue; }
    // drones
    for (const d of G.drones) {
      if (!d.dead && hit(bb, { x0: d.x - 36, x1: d.x + 36, y0: d.y - 30, y1: d.y + 30 })) {
        d.dead = true; b.dead = true; explode(d.x, d.y, 90); addScore(150); addDanger(-6); break;
      }
    }
    if (b.dead) continue;
    // enemy projectiles
    for (const s of G.shots) {
      if (hit(bb, { x0: s.x - s.w / 2, x1: s.x + s.w / 2, y0: s.y - s.h / 2, y1: s.y + s.h / 2 })) {
        s.life = 0; b.dead = true; sparks(s.x, s.y, 1); addScore(40);
        if (s.kind === 'rocket') explode(s.x, s.y, 80);
        break;
      }
    }
    if (b.dead) continue;
    // obstacles
    for (const ob of G.obstacles) {
      if (ob.dead) continue;
      const ob2 = obBox(ob);
      if (hit(bb, ob2)) {
        b.dead = true;
        const d = OB[ob.type];
        if (d.destroy) {
          ob.dead = true; ob.removed = true;
          addScore(50); addDanger(-6);
          explode((ob2.x0 + ob2.x1) / 2, (ob2.y0 + ob2.y1) / 2, 90);
        } else { sparks(b.x, b.y, 1); Sfx.hit(); }
        break;
      }
    }
  }
  G.bats = G.bats.filter((b) => !b.dead && b.x < W + 80);
}

function updateFx(dt) {
  for (const f of G.fx) { f.t += dt; f.x += f.vx * dt - G.speed * dt * (f.kind === 'dust' ? 0.6 : 0.3); f.y += f.vy * dt; }
  G.fx = G.fx.filter((f) => f.t < f.life);
}

/* ---------------------------------------------------------------------
   12. FALLBACK (PROCEDURAL) ART - original designs, used when a sprite
   sheet is missing/unreadable so the game never shows blank boxes.
   --------------------------------------------------------------------- */
function fbHero(x, feet, modeName, t) {
  ctx.save();
  ctx.translate(x, feet);
  const sw = Math.sin(t * 14);
  if (modeName === 'dead') { ctx.rotate(-1.45); ctx.translate(-10, -6); }
  if (modeName === 'slide') ctx.scale(1, 0.55);
  const air = modeName === 'air' || modeName === 'glide';
  // cape
  ctx.fillStyle = '#0d1019';
  ctx.beginPath(); ctx.moveTo(-4, -104);
  if (modeName === 'glide') { ctx.lineTo(-62, -120); ctx.lineTo(-48, -78); ctx.lineTo(-20, -96); ctx.lineTo(28, -84); ctx.lineTo(62, -122); ctx.lineTo(10, -104); }
  else { ctx.lineTo(-70 - sw * 6, -60); ctx.lineTo(-52, -42); ctx.lineTo(-62 + sw * 4, -22); ctx.lineTo(-34, -30); ctx.lineTo(-12, -10); ctx.lineTo(4, -68); }
  ctx.closePath(); ctx.fill();
  // legs
  ctx.strokeStyle = '#2d3447'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  const l1 = air ? 18 : sw * 24, l2 = air ? -10 : -sw * 24;
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(l1, -22 - (air ? 14 : 0)); ctx.lineTo(l1 + 8, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(l2, -22); ctx.lineTo(l2 - 6, -2); ctx.stroke();
  // torso
  ctx.fillStyle = '#3a4258'; ctx.beginPath(); ctx.roundRect(-16, -108, 34, 62, 9); ctx.fill();
  ctx.fillStyle = '#d6a832'; ctx.fillRect(-16, -60, 34, 7);
  // arms
  ctx.strokeStyle = '#242b3d'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(8, -96); ctx.lineTo(P && P.throwT >= 0 ? 44 : 24, P && P.throwT >= 0 ? -100 : -74); ctx.stroke();
  // head / hood with glowing eye slits
  ctx.fillStyle = '#12151f'; ctx.beginPath(); ctx.arc(6, -122, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8eefc'; ctx.fillRect(8, -125, 8, 3);
  ctx.restore();
}
function fbVillain(x, feet, frame, state) {
  ctx.save();
  ctx.translate(x, feet);
  ctx.scale(-1, 1); // faces left
  if (state === 'down') { ctx.rotate(1.3); ctx.translate(-20, -10); }
  ctx.fillStyle = '#5a1620'; ctx.beginPath(); ctx.moveTo(-26, -60); ctx.lineTo(30, -60); ctx.lineTo(40, -4); ctx.lineTo(-40, -4); ctx.fill();
  ctx.fillStyle = '#2a2f3d'; ctx.fillRect(-18, -10, 14, 12); ctx.fillRect(6, -10, 14, 12);
  ctx.fillStyle = '#3b2030'; ctx.beginPath(); ctx.roundRect(-24, -118, 50, 62, 10); ctx.fill();
  ctx.fillStyle = '#c9c4b4'; ctx.beginPath(); ctx.arc(0, -134, 18, 0, 7); ctx.fill();   // round pale mask
  ctx.fillStyle = '#7dff2a'; ctx.beginPath(); ctx.arc(-6, -136, 5, 0, 7); ctx.arc(8, -136, 5, 0, 7); ctx.fill(); // lenses
  ctx.fillStyle = '#222'; ctx.fillRect(-9, -124, 18, 5);
  // gas launcher tube
  ctx.fillStyle = '#4b5a3e'; ctx.fillRect(-64, -100, 70, 16);
  ctx.fillStyle = '#2b3322'; ctx.fillRect(-70, -104, 12, 24);
  if (state === 'fire') { ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.arc(-78, -92, 14, 0, 7); ctx.fill(); }
  ctx.restore();
}
function fbBatarang(x, y, rot, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = '#1a1f2c'; ctx.strokeStyle = '#9fb4d9'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(a - .5) * 26, Math.sin(a - .5) * 26, Math.cos(a) * 24, Math.sin(a) * 24);
    ctx.quadraticCurveTo(Math.cos(a + .2) * 12, Math.sin(a + .2) * 12, 0, 0);
  }
  ctx.fill(); ctx.stroke(); ctx.restore();
}
function fbHeli(x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#20283d'; ctx.beginPath(); ctx.ellipse(0, 0, 78, 30, 0, 0, 7); ctx.fill();
  ctx.fillRect(-150, -8, 90, 10);
  ctx.strokeStyle = 'rgba(200,210,230,.55)'; ctx.lineWidth = 4;
  const a = Math.sin(t * 40) * 120; ctx.beginPath(); ctx.moveTo(-a, -36); ctx.lineTo(a, -36); ctx.stroke();
  ctx.fillStyle = (Math.floor(t * 6) % 2) ? '#4f8bff' : '#ff4b4b'; ctx.fillRect(-10, -34, 20, 6);
  const g = ctx.createLinearGradient(40, 20, 260, 330);
  g.addColorStop(0, 'rgba(255,240,170,.55)'); g.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(50, 22); ctx.lineTo(180, 360); ctx.lineTo(420, 330); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function fbDrone(x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#242c40'; ctx.fillRect(-26, -10, 52, 22);
  ctx.strokeStyle = 'rgba(200,210,230,.6)'; ctx.lineWidth = 3;
  for (const dx of [-36, 36]) { ctx.beginPath(); ctx.ellipse(dx, -14, 20, 5, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = (Math.floor(t * 8) % 2) ? '#4f8bff' : '#ff4b4b'; ctx.fillRect(-8, -14, 16, 5);
  ctx.fillStyle = '#e6f4ff'; ctx.beginPath(); ctx.arc(0, 18, 6, 0, 7); ctx.fill();
  ctx.restore();
}
function fbObstacle(type, x0, w, hh) {
  const y = GY - hh;
  ctx.save();
  switch (type) {
    case 'crate': ctx.fillStyle = '#6a5035'; ctx.fillRect(x0, y, w, hh); ctx.strokeStyle = '#2b1f13'; ctx.lineWidth = 4; ctx.strokeRect(x0 + 2, y + 2, w - 4, hh - 4); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, GY); ctx.stroke(); break;
    case 'pipes': ctx.fillStyle = '#5a4b45'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.roundRect(x0, GY - 18 * (i + 1), w, 17, 8); ctx.fill(); } break;
    case 'trash': ctx.fillStyle = '#15171f'; ctx.beginPath(); ctx.ellipse(x0 + w * .35, GY - 30, 32, 30, 0, 0, 7); ctx.ellipse(x0 + w * .7, GY - 24, 28, 24, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#4a4e5a'; ctx.fillRect(x0 + w * .55, y + 6, 34, 40); break;
    case 'ac': ctx.fillStyle = '#2b3140'; ctx.fillRect(x0, y, w, hh); ctx.strokeStyle = '#11141c'; ctx.lineWidth = 3; ctx.strokeRect(x0, y, w, hh); ctx.beginPath(); ctx.arc(x0 + w * .4, y + hh / 2, hh * .34, 0, 7); ctx.stroke(); break;
    case 'chimney': ctx.fillStyle = '#5c2f2a'; ctx.fillRect(x0, y, w, hh); ctx.fillStyle = '#2a2d36'; ctx.fillRect(x0 - 6, y - 8, w + 12, 12); break;
    case 'gargoyle': ctx.fillStyle = '#2d313c'; ctx.fillRect(x0, GY - 36, w + 10, 36); ctx.beginPath(); ctx.ellipse(x0 + w / 2, y + 40, 28, 40, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x0 + 14, y + 30); ctx.lineTo(x0 - 18, y); ctx.lineTo(x0 + 30, y + 14); ctx.fill(); break;
    case 'barbed': ctx.strokeStyle = '#8a8f9c'; ctx.lineWidth = 3; ctx.fillStyle = '#3b3f4a'; ctx.fillRect(x0 - 4, y, 8, hh); ctx.fillRect(x0 + w - 4, y, 8, hh); for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let i = 0; i <= 12; i++) ctx.lineTo(x0 + i * w / 12, y + 10 + k * 18 + (i % 2) * 7); ctx.stroke(); } break;
    case 'barrel': ctx.fillStyle = '#4c8a1f'; ctx.fillRect(x0, y, w, hh); ctx.fillStyle = '#e8d423'; ctx.fillRect(x0, y + hh * .25, w, 10); ctx.fillRect(x0, y + hh * .7, w, 10); ctx.fillStyle = '#e9e9e9'; ctx.beginPath(); ctx.arc(x0 + w / 2, y + hh / 2, 9, 0, 7); ctx.fill(); break;
    case 'wires': {
      ctx.strokeStyle = '#3a2c2c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 + w / 2, GY - 260); ctx.lineTo(x0 + w / 2, GY - 140); ctx.stroke();
      ctx.fillStyle = '#2a2f3b'; ctx.fillRect(x0, GY - 150, w, 78); ctx.fillStyle = '#ffd23c'; ctx.fillRect(x0 + w / 2 - 6, GY - 128, 12, 12);
      if (Math.floor(G.time * 12) % 2) { ctx.strokeStyle = '#ffe96a'; ctx.beginPath(); ctx.moveTo(x0 - 6, GY - 120); ctx.lineTo(x0 - 18, GY - 108); ctx.lineTo(x0 - 8, GY - 98); ctx.stroke(); }
      break;
    }
  }
  ctx.restore();
}
function fbPickup(type, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  switch (type) {
    case 'coin': ctx.fillStyle = '#ffd23c'; ctx.strokeStyle = '#a8761b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 14 * Math.abs(Math.cos(t * 3)) + 3, 15, 0, 0, 7); ctx.fill(); ctx.stroke(); break;
    case 'ammo': fbBatarang(0, 0, t * 2, 0.8); break;
    case 'medkit': ctx.fillStyle = '#d9d9d9'; ctx.fillRect(-18, -14, 36, 28); ctx.fillStyle = '#e0262b'; ctx.fillRect(-4, -10, 8, 20); ctx.fillRect(-10, -4, 20, 8); break;
    case 'shield': ctx.fillStyle = 'rgba(80,190,255,.45)'; ctx.strokeStyle = '#7fe0ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill(); ctx.stroke(); break;
    case 'star': ctx.fillStyle = '#ffd23c'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 22, a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.fillStyle = '#6a3d00'; ctx.font = `14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('2x', 0, 5); break;
    case 'magnet': ctx.strokeStyle = '#b05bff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 2, 14, Math.PI, 0); ctx.lineTo(14, 16); ctx.moveTo(-14, 2); ctx.lineTo(-14, 16); ctx.stroke(); break;
  }
  ctx.restore();
}
function fbHeart(x, y, s, fill) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const path = () => { ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-26, -8, -14, -24, 0, -12); ctx.bezierCurveTo(14, -24, 26, -8, 0, 8); ctx.closePath(); };
  ctx.fillStyle = '#1a1f2c'; path(); ctx.fill();
  if (fill > 0) {
    ctx.save(); path(); ctx.clip(); ctx.fillStyle = '#e0262b';
    ctx.fillRect(-30, -30, fill === 1 ? 30 : 60, 60); ctx.restore();
  }
  ctx.strokeStyle = '#5b6685'; ctx.lineWidth = 2; path(); ctx.stroke();
  ctx.restore();
}

/* ---------------------------------------------------------------------
   13. RENDERING
   --------------------------------------------------------------------- */
function drawBackground() {
  // base sky colour
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#05070f'); g.addColorStop(1, '#0b1020');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const layers = [['sky', 0.02], ['far', 0.07], ['mid', 0.17], ['near', 0.42]];
  for (const [key, k] of layers) {
    const L = BG[key]; if (!L) continue;
    const cw = L.canvas.width;
    const off = (G.scroll * k) % (cw * 2);
    // flipped neighbouring tiles hide the seams of non-tileable art
    const start = -off;
    for (let i = 0, x = start; x < W; i++, x += cw) {
      if (x + cw < 0) continue;
      const tile = Math.floor((off + (x - start)) / cw) % 2;
      if (L.flip && tile) { ctx.save(); ctx.translate(x + cw, L.y); ctx.scale(-1, 1); ctx.drawImage(L.canvas, 0, 0); ctx.restore(); }
      else ctx.drawImage(L.canvas, x, L.y);
    }
  }
  // deep dark below the rooftops (visible inside gaps)
  const fog = ctx.createLinearGradient(0, GY, 0, H);
  fog.addColorStop(0, 'rgba(6,8,16,.2)'); fog.addColorStop(1, 'rgba(2,3,8,.95)');
  ctx.fillStyle = fog; ctx.fillRect(0, GY, W, H - GY);
}

function drawPlatforms() {
  const TH = H - GY;
  for (const p of G.platforms) {
    const x0 = p.x - G.scroll, x1 = x0 + p.w;
    if (x1 < -50 || x0 > W + 50) continue;
    if (p.type === 'bridge' && SPR.bridge) {
      const b = SPR.bridge, k = 1.0, deckOff = 70 * (b.height / 238);
      ctx.drawImage(b, x0, GY - deckOff * k, p.w, b.height * k);
      continue;
    }
    if (p.type === 'bridge') { // fallback girder
      ctx.fillStyle = '#1d2230'; ctx.fillRect(x0, GY, p.w, 18);
      ctx.strokeStyle = '#3a4258'; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = x0; x < x1; x += 36) { ctx.moveTo(x, GY + 18); ctx.lineTo(x + 18, GY + 70); ctx.lineTo(x + 36, GY + 18); }
      ctx.stroke(); continue;
    }
    if (SPR.mid1 && SPR.edgeL && SPR.edgeR) {
      const tiles = [SPR.mid1, SPR.mid2, SPR.mid3].filter(Boolean);
      const sc = TH / tiles[0].height;
      const eL = SPR.edgeL, eR = SPR.edgeR;
      const eScale = TH / (eL.height * (173 / 323)); // use the top 173px band of the edge art
      const eW = eL.width * eScale;
      ctx.drawImage(eL, 0, 0, eL.width, eL.height * (173 / 323), x0, GY, eW, TH);
      ctx.drawImage(eR, 0, 0, eR.width, eR.height * (173 / 323), x1 - eW, GY, eW, TH);
      let i = 0;
      for (let x = x0 + eW - 2; x < x1 - eW; i++) {
        const t = tiles[i % tiles.length], tw = t.width * sc;
        const dw = Math.min(tw, x1 - eW - x + 2);
        if (x + dw > -10 && x < W + 10) ctx.drawImage(t, 0, 0, t.width * (dw / tw), t.height, x, GY, dw, TH);
        x += tw - 2;
      }
    } else {
      ctx.fillStyle = '#3a211f'; ctx.fillRect(x0, GY + 18, p.w, TH);
      ctx.fillStyle = '#1b1f2b'; ctx.fillRect(x0 - 8, GY, p.w + 16, 18);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let y = GY + 36; y < H; y += 24) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
      ctx.stroke();
    }
    // wet-roof sheen
    ctx.fillStyle = 'rgba(140,170,255,.10)'; ctx.fillRect(Math.max(0, x0), GY, Math.min(W, x1) - Math.max(0, x0), 3);
  }
}

function drawWorldObjects() {
  for (const d of G.decor) {
    const sx = d.x - G.scroll;
    if (sx < -300 || sx > W + 300) continue;
    if (!drawSprite(d.spr, sx, GY + 4, d.dh, 0.92)) { ctx.fillStyle = '#1c1812'; ctx.fillRect(sx - 40, GY - 200, 80, 90); ctx.fillRect(sx - 4, GY - 110, 8, 110); }
  }
  for (const ob of G.obstacles) {
    if (ob.dead) continue;
    const def = OB[ob.type], sx = ob.x - G.scroll;
    if (sx < -300 || sx > W + 200) continue;
    const bottom = def.hang ? GY - 62 : GY + 2;
    if (!drawSprite(def.spr, sx + def.w / 2, bottom, def.dh)) fbObstacle(ob.type, sx, def.w, def.h);
    if (def.hang && Math.floor(G.time * 14) % 3 === 0) { sparks(sx + 10, GY - 160, 0); addFx('spark', sx + rand(0, def.w), GY - rand(90, 200), 36, 0.12); }
  }
  for (const pk of G.pickups) {
    if (pk.got) continue;
    const sx = pk.x - G.scroll;
    if (sx < -40 || sx > W + 40) continue;
    const bob = Math.sin(G.time * 4 + pk.x * 0.01) * 4;
    const names = { coin: 'pickCoin', ammo: 'pickAmmo', medkit: 'pickMedkit', shield: 'pickShield', star: 'pickStar', magnet: 'pickMagnet' };
    const size = pk.type === 'coin' ? 34 : 54;
    if (pk.type !== 'coin') { ctx.save(); ctx.globalAlpha = .25; ctx.fillStyle = '#9fd0ff'; ctx.beginPath(); ctx.arc(sx, pk.y + bob, 34, 0, 7); ctx.fill(); ctx.restore(); }
    if (!drawSpriteC(names[pk.type], sx, pk.y + bob, size)) fbPickup(pk.type, sx, pk.y + bob, G.time);
  }
}

function drawPlayer() {
  const p = P, t = G.time, x = p.x, feet = p.y, h = PLAYER_DRAW_H;
  ctx.save();
  if (p.invuln > 0 && !p.dead && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha = 0.45;
  let ok = false, fb = 'run';
  const runF = Math.floor(p.anim) % 8;
  if (p.dead) {
    ok = drawFrame(SHEETS.batmanHurtGameOver, 1, Math.min(3, Math.floor(p.deadT * 3.4)), x, p.y > GY + 40 ? feet : GY, h); fb = 'dead';
  } else if (p.hurtT > 0) {
    ok = drawFrame(SHEETS.batmanHurtGameOver, 0, clamp(Math.floor((0.6 - p.hurtT) / 0.6 * 4), 0, 3), x, feet, h); fb = p.grounded ? 'run' : 'air';
  } else if (p.grappleAnim > 0) {
    p.grappleAnim -= 1 / 60; ok = drawFrame(SHEETS.batmanAirActions, 0, Math.floor(clamp(1 - p.grappleAnim / 0.5, 0, 0.99) * 4), x, feet, h);
  } else if (p.sliding) {
    // frame 0 of the sheet is a run pose, so the entry starts at the crouch (1) -> slide (2) -> low glide (3/4)
    const s = p.slideT, idx = s < 0.06 ? 1 : s < 0.14 ? 2 : (Math.floor((s - 0.14) / 0.16) % 2 ? 4 : 3);
    ok = drawFrame(SHEETS.batmanSlide, 0, idx, x, feet, h); fb = 'slide';
  } else if (p.slideExit > 0 && p.grounded) {
    ok = drawFrame(SHEETS.batmanSlide, 0, 5 + Math.min(2, Math.floor((0.2 - p.slideExit) / 0.07)), x, feet, h);
  } else if (p.throwT >= 0 && p.grounded) {
    const seq = [1, 2, 3, 4, 6]; // run & throw frames
    ok = drawFlat(SHEETS.batmanRunThrow, 4, seq[Math.min(4, Math.floor(p.throwT / 0.38 * 5))], x, feet, h);
  } else if (!p.grounded) {
    fb = p.gliding ? 'glide' : 'air';
    if (p.throwT >= 0 && SHEETS.batmanAirActions) ok = drawFrame(SHEETS.batmanAirActions, 1, Math.min(7, Math.floor(p.throwT / 0.38 * 8)), x, feet, h);
    else if (p.gliding && SHEETS.batmanAirActions) ok = drawFrame(SHEETS.batmanAirActions, 0, 4 + (Math.floor(t * 8) % 4), x, feet, h);
    else if (p.gliding) ok = drawFrame(SHEETS.batmanRunJump, 1, 3, x, feet, h);
    else {
      const vy = p.vy, idx = vy < -520 ? 1 : vy < -150 ? 2 : vy < 200 ? 3 : 4;
      ok = drawFrame(SHEETS.batmanRunJump, 1, idx, x, feet, h);
    }
  } else if (p.landT > 0) {
    ok = drawFrame(SHEETS.batmanRunJump, 1, 5, x, feet, h);
  } else {
    ok = drawFrame(SHEETS.batmanRunJump, 0, runF, x, feet, h);
  }
  if (!ok) fbHero(x, feet, fb, p.anim / 2);
  ctx.restore();
  // blue bat-shield bubble
  if (p.shield) {
    ctx.save(); ctx.globalAlpha = 0.55 + Math.sin(G.time * 8) * 0.12;
    const gr = ctx.createRadialGradient(x, feet - 62, 10, x, feet - 62, 86);
    gr.addColorStop(0, 'rgba(120,210,255,.05)'); gr.addColorStop(1, 'rgba(90,190,255,.6)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, feet - 62, 84, 0, 7); ctx.fill(); ctx.restore();
  }
  if (G.magnetT > 0) { ctx.save(); ctx.strokeStyle = `rgba(190,120,255,${0.25 + Math.sin(G.time * 10) * 0.1})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, feet - 60, 200 + Math.sin(G.time * 6) * 8, 0, 7); ctx.stroke(); ctx.restore(); }
  if (P.sliding && Math.random() < 0.5) addFx('dust', x - 30, GY - 4, 30, 0.3, rand(-80, -20), rand(-30, 0));
}

function drawJoker() {
  const j = G.joker;
  if (j.state === 'hidden') return;
  const x = j.x;
  if (j.state === 'leave' && JX.heli) {   // Joker escapes in his helicopter
    const rise = Math.min(1, j.t / 1.2), hy = GY - 118 - rise * 150 - Math.sin(G.time * 6) * 4;
    const fr = j.t < 0.35 ? 2 : [0, 1, 3, 1][Math.floor(G.time * 16) % 4];   // frame 2 = nose gun out
    drawJX('heli', fr, x, hy, 112, j.t > 0.35);   // art faces left; mirror once it flies off to the right
    return;
  }
  // scaffold ledge he stands on
  if (j.state !== 'leave' || x < W) {
    ctx.fillStyle = '#10131c'; ctx.fillRect(x - 100, GY, 200, 16);
    ctx.strokeStyle = '#2a3147'; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = -100; i < 100; i += 40) { ctx.moveTo(x + i, GY + 16); ctx.lineTo(x + i + 20, GY + 70); ctx.lineTo(x + i + 40, GY + 16); }
    ctx.stroke();
  }
  const S = SHEETS.jokerSheet;
  let row = 0, idx = 0, st = 'idle';
  switch (j.state) {
    case 'enter': case 'taunt': idx = [0, 1, 2, 1][Math.floor(j.t * 7) % 4]; break;
    case 'aim': idx = j.t < 0.35 ? 3 : 4; st = 'aim'; break;
    case 'fire': idx = j.t < 0.15 ? 5 : (j.lane === 0 ? 6 : 7); st = 'fire'; break;
    case 'down': row = 1; idx = Math.min(7, Math.floor(j.t * 8)); st = 'down'; break;
    case 'leave': row = 1; idx = 7; st = 'down'; break;
  }
  // the artwork faces right; the Joker faces left toward Batman, so mirror it
  if (!drawFrame(S, row, idx, x, GY, VILLAIN_DRAW_H, true)) fbVillain(x, GY, idx, st);
}

function drawChasers() {
  // GCPD helicopter closes in from the left as danger rises
  const hx = -240 + G.danger * 5.3, hy = 82 + Math.sin(G.time * 1.7) * 12;
  const hf = Math.floor(G.heliAnim * 14) % 4;
  // spotlight beam on the ground (the sprite has its own small beam; this adds a real cone)
  if (G.danger > 5) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createLinearGradient(hx + 40, hy + 30, hx + 300, GY);
    gr.addColorStop(0, 'rgba(255,240,170,.28)'); gr.addColorStop(1, 'rgba(255,240,170,.05)');
    ctx.fillStyle = gr; ctx.beginPath();
    ctx.moveTo(hx + 50, hy + 40); ctx.lineTo(hx + 190 + G.danger * 2, GY + 4); ctx.lineTo(hx + 480 + G.danger * 2, GY + 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if (!drawFrame(SHEETS.chasersAndBatarang, 0, hf, hx, hy + 70, 135)) fbHeli(hx, hy, G.heliAnim);
  for (const d of G.drones) {
    const f = Math.floor(G.time * 16) % 4;
    if (!drawFrame(SHEETS.chasersAndBatarang, 1, f, d.x, d.y + 34, 72)) fbDrone(d.x, d.y, G.time);
  }
}

function drawShots() {
  for (const s of G.shots) {
    if (s.kind === 'gas') {
      const size = s.w * 1.5, wob = Math.sin(G.time * 5 + s.x * 0.02) * 6;
      ctx.save(); ctx.globalAlpha = clamp(s.life / 1.2, 0, 0.9);
      if (!drawSpriteC('fxGas', s.x, s.y + wob, size, undefined, Math.sin(G.time) * 0.1)) {
        const g = ctx.createRadialGradient(s.x, s.y, 5, s.x, s.y, s.w * 0.7);
        g.addColorStop(0, 'rgba(150,255,60,.85)'); g.addColorStop(1, 'rgba(90,220,40,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.w * 0.7, 0, 7); ctx.fill();
      }
      ctx.restore();
      drawJX('gas', Math.floor(s.t * 8) % 2, s.x, s.y + 4, 54, false, s.t * 2);
    } else if (s.kind === 'bomb') {
      const f = Math.floor(G.time * 10) % 2;
      if (!drawJX('bomb', f, s.x, s.y, 58, false, -s.t * 7)) { ctx.fillStyle = '#4b2a7a'; ctx.beginPath(); ctx.arc(s.x, s.y, 20, 0, 7); ctx.fill(); }
    } else if (s.kind === 'teeth') {
      const f = Math.floor(s.t * 9) % 2;
      if (!drawJX('teeth', f, s.x, s.y, 56, false, Math.sin(s.t * 13) * 0.12)) { ctx.fillStyle = '#fff'; ctx.fillRect(s.x - 22, s.y - 14, 44, 28); }
    } else if (s.kind === 'card') {
      if (!drawJX('card', Math.floor(s.t * 14) % 2, s.x, s.y, 52, false, Math.sin(s.t * 20) * 0.35)) { ctx.fillStyle = '#d9c4ff'; ctx.fillRect(s.x - 18, s.y - 12, 36, 24); }
    } else if (drawJX('rocket', Math.floor(G.time * 16) % 2, s.x, s.y, 36, true)) {
      // purple Joker rocket sprite (art faces right, so it is mirrored to fly left)
    } else { // rocket (original design, fallback)
      ctx.save(); ctx.translate(s.x, s.y);
      const fl = ctx.createLinearGradient(30, 0, 90, 0); fl.addColorStop(0, 'rgba(255,200,60,.9)'); fl.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = fl; ctx.beginPath(); ctx.moveTo(34, -9); ctx.lineTo(96 + Math.random() * 14, 0); ctx.lineTo(34, 9); ctx.fill();
      ctx.fillStyle = '#566048'; ctx.fillRect(-30, -9, 64, 18);
      ctx.fillStyle = '#c43b2b'; ctx.beginPath(); ctx.moveTo(-30, -9); ctx.lineTo(-48, 0); ctx.lineTo(-30, 9); ctx.fill();
      ctx.fillStyle = '#2b3322'; ctx.fillRect(10, -9, 8, 18);
      ctx.restore();
    }
  }
}

function drawBats() {
  for (const b of G.bats) {
    // swipe trail
    ctx.save(); ctx.globalAlpha = 0.5;
    if (!drawSpriteC('fxSwipe', b.x - 60, b.y, 90, 0.35)) { ctx.strokeStyle = 'rgba(200,220,255,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x - 90, b.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.restore();
    const f = Math.floor(b.rot / 3) % 8;
    if (!drawFrame(SHEETS.chasersAndBatarang, 2, f, b.x, b.y + 22, 46)) fbBatarang(b.x, b.y, b.rot, 1);
  }
}

function drawFx() {
  for (const f of G.fx) {
    const u = f.t / f.life, a = 1 - u * u;
    const names = { dust: Math.random() < 0.5 ? 'fxDust1' : 'fxDust2', spark: 'fxSpark', boom: 'fxBoom' };
    const size = f.size * (0.6 + u * 0.7);
    if (f.jx && drawJX('boom', Math.floor(u * 4) % 2, f.x, f.y, size * 1.25, false, f.rot, a)) continue;
    if (f.kind === 'dust') {
      if (!drawSpriteC(f.dust || (f.dust = (Math.random() < 0.5 ? 'fxDust1' : 'fxDust2')), f.x, f.y, size, a * 0.85)) {
        ctx.fillStyle = `rgba(170,175,190,${a * 0.5})`; ctx.beginPath(); ctx.arc(f.x, f.y, size * 0.35, 0, 7); ctx.fill();
      }
    } else if (!drawSpriteC(names[f.kind], f.x, f.y, size, a, f.rot)) {
      ctx.fillStyle = f.kind === 'boom' ? `rgba(255,150,40,${a})` : `rgba(255,230,120,${a})`;
      ctx.beginPath(); ctx.arc(f.x, f.y, size * 0.4, 0, 7); ctx.fill();
    }
  }
}

function drawRainAndLight() {
  ctx.save();
  ctx.strokeStyle = 'rgba(170,190,235,.32)'; ctx.lineWidth = 1.4; ctx.beginPath();
  for (const r of G.rain) { ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - r.l * 0.2, r.y - r.l); }
  ctx.stroke();
  if (G.lightning > 0) { ctx.fillStyle = `rgba(210,225,255,${clamp(G.lightning, 0, 1) * 0.35})`; ctx.fillRect(0, 0, W, H); }
  // danger vignette
  if (G.danger > 55) {
    const a = (G.danger - 55) / 45 * (0.25 + Math.sin(G.time * 9) * 0.08);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(255,30,30,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,60,60,${G.flash * 0.7})`; ctx.fillRect(0, 0, W, H); }
  if (G.shieldFlash > 0) { ctx.fillStyle = `rgba(100,200,255,${G.shieldFlash * 0.5})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

/* ---- HUD (drawn on the canvas, buttons are DOM) ---- */
function plate(x, y, w, h, label, value) {
  ctx.save();
  ctx.fillStyle = '#1a1f2e'; ctx.strokeStyle = '#5b3a2a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0a0c14'; ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 5); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c'; ctx.font = `15px ${FONT}`; ctx.fillText(label, x + w / 2, y + 22);
  ctx.fillStyle = '#fff3a8'; ctx.font = `34px ${FONT}`; ctx.shadowColor = '#000'; ctx.shadowBlur = 4; ctx.fillText(value, x + w / 2, y + h - 12);
  ctx.restore();
}
function bar(x, y, w, h, v, col, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,18,.8)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col; ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(v, 0, 1), h - 4);
  ctx.strokeStyle = '#4a5578'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#e8ecf8'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(label, x + w + 8, y + h - 2);
  ctx.restore();
}
function drawHUD() {
  // hearts
  for (let i = 0; i < 3; i++) {
    const hv = G.health - i * 2, state = hv >= 2 ? 2 : hv === 1 ? 1 : 0;
    const name = state === 2 ? 'heartFull' : state === 1 ? 'heartHalf' : 'heartEmpty';
    const hx = 24 + i * 62, hy = 18;
    if (!drawSpriteC(name, hx + 28, hy + 24, 56)) fbHeart(hx + 28, hy + 26, 1.05, state);
  }
  // ammo
  if (!drawSpriteC('batIcon', 52, 92, 56)) fbBatarang(48, 92, 0, 0.7);
  ctx.save(); ctx.fillStyle = '#fff'; ctx.font = `30px ${FONT}`; ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
  ctx.fillText('x ' + G.ammo, 86, 102); ctx.restore();
  // chaser / grapple meters
  bar(24, 122, 150, 14, G.danger / 100, G.danger > 70 ? '#ff3a3a' : '#e8a22a', 'GCPD HEAT');
  bar(24, 144, 150, 10, G.grapple / 100, G.grapple >= 100 ? '#5fd6ff' : '#3a6a88', G.grapple >= 100 ? 'GRAPPLE READY' : 'GRAPPLE');
  // score + distance plates
  plate(W / 2 - 215, 12, 200, 62, 'SCORE', String(Math.floor(G.score)).padStart(5, '0'));
  plate(W / 2 + 15, 12, 200, 62, 'DISTANCE', String(Math.floor(G.scroll / 50)).padStart(3, '0') + 'm');
  // power-up timers
  let px = W / 2 - 215;
  const chips = [];
  if (G.multT > 0) chips.push(['pickStar', G.multT / 10, '2x']);
  if (G.magnetT > 0) chips.push(['pickMagnet', G.magnetT / 9, '']);
  if (P.shield) chips.push(['pickShield', 1, '']);
  for (const [spr, v] of chips) {
    if (!drawSpriteC(spr, px + 18, 100, 34)) { ctx.fillStyle = '#7fd0ff'; ctx.beginPath(); ctx.arc(px + 18, 100, 14, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(8,10,18,.8)'; ctx.fillRect(px + 40, 94, 70, 10); ctx.fillStyle = '#ffd23c'; ctx.fillRect(px + 41, 95, 68 * v, 8);
    px += 124;
  }
  // joker hint
  if (G.joker.state === 'aim') {
    ctx.save(); ctx.fillStyle = `rgba(255,60,60,${0.6 + Math.sin(G.time * 18) * 0.4})`; ctx.font = `28px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(['GAS!  JUMP / SHIELD', 'LOW SHOT!  JUMP', 'HIGH SHOT!  SLIDE', 'BOMB ROLLING!  JUMP', 'TEETH!  JUMP', 'FLYING CARD!  SLIDE'][G.joker.lane], W / 2, 150);
    ctx.restore();
  }
}

function render() {
  ctx.save();
  if (G.shake > 0) ctx.translate(rand(-G.shake, G.shake) * 0.5, rand(-G.shake, G.shake) * 0.5);
  drawBackground();
  drawPlatforms();
  drawWorldObjects();
  drawJoker();
  drawPlayer();
  drawShots();
  drawBats();
  drawFx();
  drawChasers();
  ctx.restore();
  drawRainAndLight();
  drawHUD();
}

/* ---------------------------------------------------------------------
   14. MAIN LOOP + FLOW (menu / pause / game over)
   --------------------------------------------------------------------- */
let last = 0;
function loop(ts) {
  const dt = Math.min(0.033, (ts - last) / 1000 || 0.016);
  last = ts;
  if (G) {
    if (mode === 'playing') update(dt);
    else if (mode === 'dying') {
      G.dyingT += dt; update(dt);
      if (G.dyingT > 1.7) finishGame();
    } else if (mode === 'menu' || mode === 'loading') { // living background behind the title screen
      G.scroll += 140 * dt; G.time += dt; G.heliAnim += dt;
      genUntil(G.scroll + W * 2);
      G.platforms = G.platforms.filter((p) => p.x + p.w > G.scroll - 500);
      G.obstacles.length = 0; G.pickups.length = 0;
      for (const r of G.rain) { r.x -= 260 * dt; r.y += r.v * dt; if (r.y > H || r.x < -20) { r.x = Math.random() * (W + 200); r.y = -30; } }
      G.fx = G.fx.filter((f) => (f.t += dt) < f.life);
      P.anim += dt * 3.5;
    }
    render();
  }
  requestAnimationFrame(loop);
}

function startGame() {
  Sfx.init();
  resetGame();
  mode = 'playing';
  music('game');
  ['startScreen', 'pauseScreen', 'overScreen'].forEach((id) => $(id).classList.add('hidden'));
  input.slide = input.glide = input.jump = false;
}
function setPaused(p) {
  if (p && mode === 'playing') { mode = 'paused'; $('pauseScreen').classList.remove('hidden'); if (window.GameAudio) GameAudio.pauseMusic(); }
  else if (!p && mode === 'paused') { mode = 'playing'; $('pauseScreen').classList.add('hidden'); Sfx.init(); if (window.GameAudio) GameAudio.resumeMusic(); }
}
function finishGame() {
  mode = 'over';
  const sc = Math.floor(G.score), dist = Math.floor(G.scroll / 50);
  if (sc > best) { best = sc; try { localStorage.setItem('gothamRunnerBest', String(best)); } catch (e) { /* ignore */ } }
  $('overScore').textContent = String(sc);
  $('overDist').textContent = dist + 'm';
  $('overBest').textContent = String(best);
  $('overReason').textContent = G.deathReason;
  $('overScreen').classList.remove('hidden');
}

/* ---------------------------------------------------------------------
   15. INPUT (keyboard + mouse/touch buttons)
   --------------------------------------------------------------------- */
const KEY = {
  jump: ['ArrowUp', 'KeyW', 'Space'],
  slide: ['ArrowDown', 'KeyS'],
  attack: ['KeyJ', 'KeyZ', 'Enter', 'KeyX'],
  glide: ['ShiftLeft', 'ShiftRight', 'KeyE', 'KeyG']
};
const held = new Set();
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) { return; }
  held.add(e.code);
  if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'playing') setPaused(true); else if (mode === 'paused') setPaused(false); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (mode === 'menu' && (e.code === 'Enter' || e.code === 'Space') && !$('btnStart').disabled) { startGame(); return; }
  if (mode === 'over' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR')) { startGame(); return; }
  if (mode === 'paused' && (e.code === 'Enter' || e.code === 'Space')) { setPaused(false); return; }
  Sfx.init();
  if (KEY.jump.includes(e.code)) { input.jump = true; pressJump(); }
  if (KEY.slide.includes(e.code)) input.slide = true;
  if (KEY.attack.includes(e.code)) pressAttack();
  if (KEY.glide.includes(e.code)) input.glide = true;
});
window.addEventListener('keyup', (e) => {
  held.delete(e.code);
  if (KEY.jump.includes(e.code) && !KEY.jump.some((k) => held.has(k))) input.jump = false;
  if (KEY.slide.includes(e.code) && !KEY.slide.some((k) => held.has(k))) input.slide = false;
  if (KEY.glide.includes(e.code) && !KEY.glide.some((k) => held.has(k))) input.glide = false;
});
window.addEventListener('blur', () => { held.clear(); input.slide = input.glide = input.jump = false; if (mode === 'playing') setPaused(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'playing') setPaused(true); });

function bindButton(id, down, up) {
  const el = $(id);
  const on = (e) => { e.preventDefault(); Sfx.init(); el.classList.add('pressed'); try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } down(); };
  const off = (e) => { e.preventDefault(); el.classList.remove('pressed'); if (up) up(); };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('lostpointercapture', () => { el.classList.remove('pressed'); if (up) up(); });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
bindButton('btnJump', () => { input.jump = true; pressJump(); }, () => { input.jump = false; });
bindButton('btnSlide', () => { input.slide = true; }, () => { input.slide = false; });
bindButton('btnAttack', () => pressAttack(), null);
bindButton('btnGlide', () => { input.glide = true; }, () => { input.glide = false; });

function toggleMute() {
  Sfx.muted = !Sfx.muted;
  if (window.GameAudio) GameAudio.setMuted(Sfx.muted);
  $('btnMute').classList.toggle('off', Sfx.muted);
  $('btnMute').textContent = Sfx.muted ? 'MUTE' : 'SND';
  try { localStorage.setItem('gothamRunnerMuted', Sfx.muted ? '1' : '0'); } catch (e) { /* ignore */ }
}
$('btnMute').addEventListener('click', (e) => { e.currentTarget.blur(); Sfx.init(); toggleMute(); });
$('btnPause').addEventListener('click', (e) => { e.currentTarget.blur(); if (mode === 'playing') setPaused(true); else if (mode === 'paused') setPaused(false); });
$('btnStart').addEventListener('click', startGame);
$('btnResume').addEventListener('click', () => setPaused(false));
$('btnRestart').addEventListener('click', startGame);

/* ---------------------------------------------------------------------
   16. BOOT
   --------------------------------------------------------------------- */
/** Put the sprite-sheet button art on the DOM touch buttons when available. */
function applyButtonArt() {
  const map = { btnJump: 'btnJump', btnSlide: 'btnSlide', btnAttack: 'btnAttack' };
  for (const [id, spr] of Object.entries(map)) {
    if (!SPR[spr]) continue;
    try {
      $(id).style.backgroundImage = `url(${SPR[spr].toDataURL('image/png')})`;
      $(id).classList.add('has-art');
    } catch (e) { /* tainted canvas: keep CSS buttons */ }
  }
}

async function boot() {
  try { Sfx.muted = localStorage.getItem('gothamRunnerMuted') === '1'; } catch (e) { Sfx.muted = false; }
  if (Sfx.muted) { $('btnMute').classList.add('off'); $('btnMute').textContent = 'MUTE'; }
  resetGame();            // lets the animated background run while assets load
  mode = 'loading';
  requestAnimationFrame(loop);
  try { await loadAllAssets(); } catch (e) { console.warn('Asset loading error', e); }
  buildParallaxFallback(); // fills any missing layer
  applyButtonArt();
  const note = $('loadNote');
  if (assetReport.blocked) note.textContent = 'Tip: put assets_data.js next to index.html (or use Live Server) so sprite sheets load - using built-in art for now.';
  else if (assetReport.missing.length) note.textContent = 'Using built-in art for: ' + assetReport.missing.join(', ');
  else note.textContent = '';
  console.info('[Gotham Runner] assets loaded:', assetReport.loaded, 'missing:', assetReport.missing);
  $('btnStart').disabled = false;
  $('btnStart').textContent = 'START GAME';
  resetGame();
  mode = 'menu';
  if (window.GameAudio) GameAudio.setMuted(Sfx.muted);
  music('menu');   // starts after the first click/key press (browser autoplay rule)
}
boot();