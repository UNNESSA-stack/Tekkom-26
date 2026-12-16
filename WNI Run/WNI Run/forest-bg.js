(() => {
  'use strict';

  const PX = 2; // 1 pixel-art texel = 2x2 logical game units (H=300 -> 150px tall)
  const WORLD_H = 300;
  const GROUND_Y = 250;
  const ART_H = WORLD_H / PX; // 150
  const GROUND_PX = GROUND_Y / PX; // 125

  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  const hexCache = new Map();
  function parseHex(hex) {
    let rgb = hexCache.get(hex);
    if (!rgb) {
      const n = parseInt(hex.slice(1), 16);
      rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      hexCache.set(hex, rgb);
    }
    return rgb;
  }

  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class PixelBuffer {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.data = new Uint8ClampedArray(w * h * 4);
    }

    wrapX(x) {
      const xi = Math.floor(x);
      return ((xi % this.w) + this.w) % this.w;
    }

    setPx(x, y, hex, alpha = 255) {
      const yi = Math.floor(y);
      if (yi < 0 || yi >= this.h) return;
      const xi = this.wrapX(x);
      const [r, g, b] = parseHex(hex);
      const idx = (yi * this.w + xi) * 4;
      if (alpha >= 255 || this.data[idx + 3] === 0) {
        this.data[idx] = r;
        this.data[idx + 1] = g;
        this.data[idx + 2] = b;
        this.data[idx + 3] = alpha;
        return;
      }
      const sa = alpha / 255;
      const da = this.data[idx + 3] / 255;
      const outA = sa + da * (1 - sa);
      if (outA <= 0) return;
      this.data[idx] = Math.round((r * sa + this.data[idx] * da * (1 - sa)) / outA);
      this.data[idx + 1] = Math.round((g * sa + this.data[idx + 1] * da * (1 - sa)) / outA);
      this.data[idx + 2] = Math.round((b * sa + this.data[idx + 2] * da * (1 - sa)) / outA);
      this.data[idx + 3] = Math.round(outA * 255);
    }

    getAlpha(x, y) {
      const yi = Math.floor(y);
      if (yi < 0 || yi >= this.h) return 0;
      const xi = this.wrapX(x);
      return this.data[(yi * this.w + xi) * 4 + 3];
    }

    fillRect(x, y, w, h, hex, alpha = 255) {
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          this.setPx(x + dx, y + dy, hex, alpha);
        }
      }
    }

    fillEllipse(cx, cy, rx, ry, hex, alpha = 255) {
      const minX = Math.floor(cx - rx);
      const maxX = Math.ceil(cx + rx);
      const minY = Math.floor(cy - ry);
      const maxY = Math.ceil(cy + ry);
      for (let y = minY; y <= maxY; y++) {
        const ny = (y - cy) / ry;
        for (let x = minX; x <= maxX; x++) {
          const nx = (x - cx) / rx;
          if (nx * nx + ny * ny <= 1) {
            this.setPx(x, y, hex, alpha);
          }
        }
      }
    }

    toCanvas() {
      const canvas = document.createElement('canvas');
      canvas.width = this.w;
      canvas.height = this.h;
      const c = canvas.getContext('2d');
      const imgData = c.createImageData(this.w, this.h);
      imgData.data.set(this.data);
      c.putImageData(imgData, 0, 0);
      return canvas;
    }
  }

  function ditherBand(buf, yStart, yEnd, colA, colB) {
    const span = Math.max(1, yEnd - yStart);
    for (let y = yStart; y < yEnd; y++) {
      const t = (y - yStart) / span;
      for (let x = 0; x < buf.w; x++) {
        const threshold = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        buf.setPx(x, y, t > threshold ? colB : colA);
      }
    }
  }

  // Organic pixel leaf-sprig cluster with irregular jagged 16-bit silhouette and directional lighting
  // lightDirY: -1 for top-lit (sunlight), +1 for under-lit (wildfire glow from below)
  function drawLeafCluster(buf, cx, cy, rx, ry, palette, rng, density = 1, lightDirY = -1) {
    const [cDeep, cDark, cMid, cLight, cBright] = palette;
    const blobs = Math.max(6, Math.round((rx * ry) / 10 * density));
    const subBlobs = [];
    subBlobs.push({ x: cx, y: cy, rx: rx * 0.78, ry: ry * 0.72 });
    for (let i = 0; i < blobs; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = 0.25 + rng() * 0.78;
      subBlobs.push({
        x: cx + Math.cos(ang) * rx * dist * 0.78,
        y: cy + Math.sin(ang) * ry * dist * 0.68,
        rx: 2.0 + rng() * Math.max(2.4, rx * 0.34),
        ry: 1.6 + rng() * Math.max(2.0, ry * 0.32)
      });
    }

    const stampLeaf = (x, y, col) => {
      buf.setPx(x, y, col);
      buf.setPx(x + 1, y, col);
      if (rng() < 0.7) buf.setPx(x, y + 1, col);
      if (rng() < 0.45) buf.setPx(x - 1, y, col);
      if (rng() < 0.35) buf.setPx(x + 1, y - 1, col);
    };

    // 1. Deep silhouette & shadow base
    for (const b of subBlobs) {
      buf.fillEllipse(b.x + 0.6, b.y - lightDirY * 1.1, b.rx, b.ry, cDeep);
    }
    // 2. Dark foliage body
    for (const b of subBlobs) {
      buf.fillEllipse(b.x, b.y - lightDirY * 0.2, b.rx * 0.92, b.ry * 0.9, cDark);
    }
    // 3. Midtone organic tufts shifted toward light source
    for (const b of subBlobs) {
      const towardLight = lightDirY < 0 ? (b.y <= cy + ry * 0.42) : (b.y >= cy - ry * 0.42);
      if (towardLight) {
        buf.fillEllipse(b.x - 0.6, b.y + lightDirY * 0.5, b.rx * 0.8, b.ry * 0.76, cMid);
      }
    }
    // 4. Lit leaf tufts
    for (const b of subBlobs) {
      const strongLit = lightDirY < 0
        ? (b.y <= cy + ry * 0.06 && b.x <= cx + rx * 0.48)
        : (b.y >= cy - ry * 0.06);
      if (strongLit) {
        buf.fillEllipse(b.x - 0.6, b.y + lightDirY * 1.0, b.rx * 0.6, b.ry * 0.54, cLight);
      }
    }
    // 5. Crisp pixel leaf-sprig texture & highlights across the crown
    const leafCount = Math.round(rx * ry * 0.58);
    for (let i = 0; i < leafCount; i++) {
      const lx = cx + (rng() * 2 - 1) * rx * 1.05;
      const ly = cy + (rng() * 2 - 1) * ry * 1.02;
      const nx = (lx - cx) / Math.max(1, rx);
      const ny = (ly - cy) / Math.max(1, ry);
      if (nx * nx + ny * ny > 1.12) continue;

      const lightScore = (ny * lightDirY) * 0.72 - nx * 0.32 + (rng() - 0.5) * 0.48;
      let col = cDark;
      if (lightScore > 0.54 && cBright) col = cBright;
      else if (lightScore > 0.2) col = cLight;
      else if (lightScore > -0.14) col = cMid;
      else if (lightScore < -0.48) col = cDeep;

      stampLeaf(lx, ly, col);
    }

    // 6. Irregular perimeter leaf sprigs (breaks up any rounded ellipse outline)
    const rimCount = Math.round((rx + ry) * 1.35);
    for (let i = 0; i < rimCount; i++) {
      const ang = (i / rimCount) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      const rScale = 0.88 + rng() * 0.28;
      const fx = cx + Math.cos(ang) * rx * rScale;
      const fy = cy + Math.sin(ang) * ry * rScale;
      const towardLight = (Math.sin(ang) * lightDirY) > 0.15;
      const awayLight = (Math.sin(ang) * lightDirY) < -0.25;
      const col = awayLight
        ? (rng() < 0.55 ? cDeep : cDark)
        : towardLight
          ? (rng() < 0.35 && cBright ? cBright : rng() < 0.75 ? cLight : cMid)
          : (rng() < 0.5 ? cMid : cDark);
      stampLeaf(fx, fy, col);
      if (Math.sin(ang) > 0.25 && rng() < 0.55) {
        buf.setPx(fx, fy + 2, lightDirY < 0 ? cDeep : cLight);
      }
    }
  }

  // =========================================================================
  // PHASE 1 & PHASE 2 — LUSH SCENIC PIXEL FOREST ("HUTAN ASRI")
  // =========================================================================

  function buildSkyLayer() {
    const w = 320;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(101);

    ditherBand(buf, 0, 18, '#77c2ae', '#89ceb7');
    ditherBand(buf, 18, 36, '#89ceb7', '#9dd9be');
    ditherBand(buf, 36, 56, '#9dd9be', '#b2e3c4');
    ditherBand(buf, 56, 76, '#b2e3c4', '#c7ecc8');
    ditherBand(buf, 76, 98, '#c7ecc8', '#dbf2cb');
    ditherBand(buf, 98, h, '#dbf2cb', '#eaf7d1');

    const clouds = [
      { x: 34, y: 36, rx: 24, ry: 7 },
      { x: 112, y: 28, rx: 30, ry: 8 },
      { x: 196, y: 42, rx: 26, ry: 7 },
      { x: 274, y: 31, rx: 28, ry: 8 }
    ];
    for (const c of clouds) {
      for (let i = 0; i < 5; i++) {
        const px = c.x + (i - 2) * (c.rx * 0.34) + (rng() - 0.5) * 4;
        const py = c.y - Math.abs(i - 2) * 1.1 + (rng() - 0.5) * 2;
        const prx = c.rx * (0.46 - Math.abs(i - 2) * 0.06);
        const pry = c.ry * (0.85 - Math.abs(i - 2) * 0.12);
        buf.fillEllipse(px, py + 2, prx, pry, '#c2e6cd');
        buf.fillEllipse(px, py, prx * 0.94, pry * 0.88, '#e3f6dc');
        buf.fillEllipse(px - 1, py - 1.5, prx * 0.72, pry * 0.56, '#f6fde9');
      }
    }
    return buf.toCanvas();
  }

  function buildFarHillsLayer() {
    const w = 320;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(202);

    const hill1Y = new Float32Array(w);
    const hill2Y = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      hill1Y[x] = 66 + Math.sin(t) * 9 + Math.sin(t * 2 + 1.1) * 5 + Math.cos(t * 3 - 0.5) * 3;
      hill2Y[x] = 80 + Math.sin(t * 2 + 2.4) * 6 + Math.cos(t * 3 + 0.7) * 4 + Math.sin(t * 5) * 2;
    }

    for (let x = 0; x < w; x++) {
      const top = Math.round(hill1Y[x]);
      for (let y = top; y < h; y++) {
        const depth = y - top;
        const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        let col = '#6ab397';
        if (depth < 2) col = '#84c9aa';
        else if (depth > 18 + bayer * 8) col = '#7fc2a3';
        buf.setPx(x, y, col);
      }
    }

    for (let x = 0; x < w; x += 6) {
      const r = 3 + rng() * 3;
      buf.fillEllipse(x, hill1Y[x] - 1, r, r * 0.85, '#68b194');
      buf.fillEllipse(x - 1, hill1Y[x] - 2, r * 0.65, r * 0.55, '#86cba9');
    }

    for (let x = 0; x < w; x++) {
      const top = Math.round(hill2Y[x]);
      for (let y = top; y < h; y++) {
        const depth = y - top;
        const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        let col = '#4a9174';
        if (depth < 3) col = '#5ca684';
        else if (y > 105 + bayer * 8) col = '#63ab88';
        buf.setPx(x, y, col);
      }
    }

    for (let x = 0; x < w; x += 7) {
      const base = Math.round(hill2Y[x]);
      const r = 3.5 + rng() * 4.5;
      buf.fillEllipse(x, base - 2, r, r * 0.9, '#3f8368');
      buf.fillEllipse(x - 1, base - 3.5, r * 0.7, r * 0.65, '#59a381');
      if (rng() < 0.45) {
        buf.fillRect(x, base - 9, 1, 7, '#35735c');
        buf.fillEllipse(x, base - 10, 4.5, 2.8, '#468c70');
        buf.fillEllipse(x - 1, base - 11, 3.0, 1.8, '#69b58e');
      }
    }
    return buf.toCanvas();
  }

  function buildMidBackForestLayer() {
    const w = 320;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(303);

    const midPalette = ['#1d4c3b', '#276347', '#388052', '#5ca65c', '#8fd16c'];

    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const floorY = Math.round(104 + Math.sin(t * 2 + 0.6) * 2.5 + Math.cos(t * 4) * 1.2);
      for (let y = floorY; y < h; y++) {
        const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        const dy = y - floorY;
        let col = '#35754a';
        if (dy < 3) col = '#5da858';
        else if (dy < 7 + bayer * 3) col = '#468c4f';
        else if (dy > 14 + bayer * 4) col = '#2a613f';
        buf.setPx(x, y, col);
      }
    }

    const treeCount = 15;
    for (let i = 0; i < treeCount; i++) {
      const tx = Math.round((i / treeCount) * w + (rng() - 0.5) * 12);
      const trunkW = 3 + Math.floor(rng() * 4);
      const topY = 12 + Math.floor(rng() * 24);
      const baseY = 110 + Math.floor(rng() * 10);
      const lean = (rng() - 0.5) * 4;

      for (let y = topY; y <= baseY; y++) {
        const p = (y - topY) / Math.max(1, baseY - topY);
        const cx = tx + lean * (1 - p);
        const halfW = (trunkW * (0.72 + p * 0.35)) / 2;
        const flare = p > 0.86 ? (p - 0.86) * 12 : 0;
        const left = Math.round(cx - halfW - flare * 0.6);
        const right = Math.round(cx + halfW + flare * 0.6);
        for (let x = left; x <= right; x++) {
          const edge = (x - left) / Math.max(1, right - left);
          let col = '#2f5e4b';
          if (edge < 0.25) col = '#538e6d';
          else if (edge < 0.55) col = '#3d7359';
          else if (edge > 0.82) col = '#22493b';
          if (p > 0.78 && ((x + y) & 1) === 0 && rng() < 0.25) col = '#4a8a64';
          buf.setPx(x, y, col);
        }
      }

      const crownR = 13 + rng() * 10;
      drawLeafCluster(buf, tx + lean, topY + 6, crownR, crownR * 0.68, midPalette, rng, 0.85);
      if (rng() < 0.6) {
        drawLeafCluster(buf, tx + lean + (rng() < 0.5 ? -10 : 10), topY + 18, crownR * 0.65, crownR * 0.45, midPalette, rng, 0.7);
      }
    }

    for (let i = 0; i < 20; i++) {
      const bx = (i / 20) * w + (rng() - 0.5) * 10;
      const by = 107 + rng() * 6;
      const br = 8 + rng() * 6;
      drawLeafCluster(buf, bx, by, br, br * 0.55, midPalette, rng, 0.75);
    }

    return buf.toCanvas();
  }

  function drawHeroTree(buf, tx, baseY, trunkW, lean, crownY, crownRx, crownRy, palette, rng) {
    const height = baseY - crownY;
    const swayPhase = rng() * Math.PI * 2;
    for (let y = crownY; y <= baseY; y++) {
      const p = (y - crownY) / Math.max(1, height);
      const sway = Math.sin(p * Math.PI * 1.3 + swayPhase) * 1.4;
      const cx = tx + lean * (1 - p) + sway;
      const baseHalf = (trunkW * (0.68 + p * 0.36)) / 2;
      const rootFlare = p > 0.82 ? Math.pow((p - 0.82) / 0.18, 1.7) * (trunkW * 0.55 + 2) : 0;
      const left = Math.round(cx - baseHalf - rootFlare);
      const right = Math.round(cx + baseHalf + rootFlare * 0.9);

      for (let x = left; x <= right; x++) {
        const u = (x - left) / Math.max(1, right - left);
        const barkNoise = Math.sin(y * 0.65 + x * 1.9) + Math.cos(y * 0.25 - x * 0.8);
        let col = '#4a3228';
        if (x === left) col = '#251a19';
        else if (x === right) col = '#1b1316';
        else if (u < 0.22) col = barkNoise > 0.4 ? '#9e744c' : '#7b5539';
        else if (u < 0.45) col = barkNoise > 0.6 ? '#765037' : '#583b2c';
        else if (u < 0.72) col = barkNoise < -0.5 ? '#35221e' : '#432d25';
        else col = '#281b1b';

        if (p > 0.52 && u > 0.08 && u < 0.42 && barkNoise > 0.55) {
          col = u < 0.24 ? '#6db544' : '#3a7a38';
        }
        buf.setPx(x, y, col);
      }
    }

    if (trunkW >= 8) {
      buf.setPx(tx, baseY, '#1b1316');
      buf.setPx(tx, baseY - 1, '#281b1b');
      buf.setPx(tx + 1, baseY, '#281b1b');
    }

    for (const dir of [-1, 1]) {
      const startY = crownY + Math.floor(height * (0.14 + rng() * 0.16));
      const len = 11 + Math.floor(rng() * 12);
      const startX = tx + lean * 0.82;
      for (let i = 0; i < len; i++) {
        const bp = i / len;
        const bx = startX + dir * i * 1.15;
        const by = startY - i * 0.75 - Math.sin(bp * Math.PI) * 2;
        const thick = Math.max(1, Math.round((1 - bp * 0.65) * Math.min(3.5, trunkW * 0.32)));
        for (let t = 0; t < thick; t++) {
          buf.setPx(bx, by + t, t === 0 ? '#6e4c34' : t === thick - 1 ? '#241819' : '#442e26');
        }
      }
      drawLeafCluster(buf, startX + dir * (len * 1.1), startY - len * 0.75 - 2, crownRx * 0.58, crownRy * 0.55, palette, rng, 0.95);
    }

    drawLeafCluster(buf, tx + lean, crownY + 2, crownRx, crownRy, palette, rng, 1.05);
  }

  function drawVine(buf, x, startY, length, rng, fireMode = false) {
    let cx = x;
    const swayDir = rng() < 0.5 ? -1 : 1;
    for (let i = 0; i < length; i++) {
      const y = startY + i;
      if (i % 5 === 0) cx += Math.sin(i * 0.25) * 0.7 * swayDir;
      if (!fireMode) {
        const col = i < 4 ? '#1b472d' : i % 3 === 0 ? '#4d9c42' : '#2f703a';
        buf.setPx(cx, y, col);
        if (i > 2 && i % 4 === 0) {
          const side = ((i / 4) & 1) === 0 ? 1 : -1;
          buf.setPx(cx + side, y, '#6bbd46');
          if (rng() < 0.6) buf.setPx(cx + side * 2, y + 1, '#9be053');
        }
      } else {
        const isTip = i >= length - 2;
        const col = isTip ? '#ff8a33' : i % 3 === 0 ? '#3d1920' : '#210e16';
        buf.setPx(cx, y, col);
        if (i > 2 && i % 5 === 0) {
          const side = ((i / 5) & 1) === 0 ? 1 : -1;
          buf.setPx(cx + side, y, rng() < 0.35 ? '#d94d23' : '#2e131b');
        }
      }
    }
  }

  const HERO_TREE_LAYOUT = [
    { x: 22, w: 11, lean: -2, crownY: 16, rx: 32, ry: 18, baseY: 121 },
    { x: 76, w: 7, lean: 2, crownY: 26, rx: 22, ry: 14, baseY: 118 },
    { x: 132, w: 13, lean: 1, crownY: 14, rx: 36, ry: 19, baseY: 122 },
    { x: 186, w: 8, lean: -2, crownY: 24, rx: 25, ry: 15, baseY: 119 },
    { x: 244, w: 12, lean: 2, crownY: 15, rx: 34, ry: 18, baseY: 122 },
    { x: 300, w: 7, lean: -1, crownY: 27, rx: 23, ry: 14, baseY: 118 },
    { x: 348, w: 10, lean: -1, crownY: 17, rx: 30, ry: 17, baseY: 121 }
  ];

  function buildHeroForestLayer() {
    const w = 384;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(404);

    const heroPalette = ['#113022', '#1d4c31', '#2f733b', '#57a842', '#9be055'];
    const brightCanopy = ['#153827', '#235935', '#3c8740', '#70bf46', '#c2ef66'];

    const beams = [
      { x: 46, width: 14, alpha: 30 },
      { x: 118, width: 22, alpha: 24 },
      { x: 204, width: 16, alpha: 28 },
      { x: 288, width: 20, alpha: 24 },
      { x: 350, width: 12, alpha: 26 }
    ];
    for (const beam of beams) {
      for (let y = 12; y < GROUND_PX - 2; y++) {
        const fade = Math.sin(((y - 12) / (GROUND_PX - 14)) * Math.PI);
        const shift = (y - 12) * 0.42;
        for (let dx = 0; dx < beam.width; dx++) {
          const edgeDist = Math.min(dx, beam.width - 1 - dx) / (beam.width * 0.35);
          const edgeAlpha = Math.min(1, edgeDist);
          const a = Math.round(beam.alpha * fade * edgeAlpha);
          if (a > 3) {
            const bayer = (BAYER4[y & 3][(Math.floor(beam.x + shift + dx)) & 3] + 0.5) / 16;
            if (edgeAlpha > 0.65 || bayer < edgeAlpha) {
              buf.setPx(beam.x + shift + dx, y, '#e8ff9c', a);
            }
          }
        }
      }
    }

    for (const t of HERO_TREE_LAYOUT) {
      if (t.w <= 8) drawHeroTree(buf, t.x, t.baseY, t.w, t.lean, t.crownY, t.rx, t.ry, heroPalette, rng);
    }
    for (const t of HERO_TREE_LAYOUT) {
      if (t.w > 8) drawHeroTree(buf, t.x, t.baseY, t.w, t.lean, t.crownY, t.rx, t.ry, brightCanopy, rng);
    }

    const canopyClusters = 16;
    for (let i = 0; i < canopyClusters; i++) {
      const cx = (i / canopyClusters) * w + (rng() - 0.5) * 10;
      const cy = 4 + (i % 3) * 4 + rng() * 3;
      const rx = 20 + rng() * 14;
      const ry = 10 + rng() * 7;
      drawLeafCluster(buf, cx, cy, rx, ry, i % 2 === 0 ? heroPalette : brightCanopy, rng, 1.0);
    }

    for (const vx of [44, 94, 160, 218, 274, 326, 372]) {
      drawVine(buf, vx, 14 + Math.floor(rng() * 8), 16 + Math.floor(rng() * 20), rng, false);
    }

    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const top = Math.round(115 + Math.sin(t * 3) * 1.5 + Math.cos(t * 5 + 1) * 1);
      for (let y = top; y < h; y++) {
        const sunPatch = Math.sin(t * 5 + 0.5) + Math.cos(t * 9 - 0.3);
        let col = '#2d6b38';
        if (y === top) col = sunPatch > 0.35 ? '#9ce053' : '#53a342';
        else if (y < top + 4) col = sunPatch > 0.25 ? '#74c246' : '#3d853e';
        else col = sunPatch > 0.5 ? '#55a643' : '#275c34';
        buf.setPx(x, y, col);
      }
    }

    for (let i = 0; i < 60; i++) {
      const gx = rng() * w;
      const gy = 116 + rng() * 8;
      buf.setPx(gx, gy, rng() < 0.5 ? '#c6f067' : '#85d14b');
      buf.setPx(gx + 1, gy, '#85d14b');
    }

    return buf.toCanvas();
  }

  function drawFern(buf, bx, by, dir, size, fireMode = false) {
    for (let i = 0; i < size; i++) {
      const p = i / size;
      const x = bx + dir * i * 1.15;
      const y = by - Math.sin(p * Math.PI * 0.72) * (size * 0.78);
      buf.setPx(x, y, fireMode ? '#210e15' : '#245c32');
      const leafLen = Math.max(1, Math.round((1 - p * 0.7) * 3.5));
      for (let k = 1; k <= leafLen; k++) {
        if (!fireMode) {
          buf.setPx(x - dir * 0.3, y - k, k === leafLen ? '#8ed44c' : '#479440');
          if (k < leafLen) buf.setPx(x + dir * 0.4, y + k * 0.7, '#1b472a');
        } else {
          buf.setPx(x - dir * 0.3, y - k, k === leafLen ? '#c94922' : '#36161e');
          if (k < leafLen) buf.setPx(x + dir * 0.4, y + k * 0.7, '#140910');
        }
      }
    }
  }

  function buildUndergrowthLayer() {
    const w = 320;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(505);

    const bushPalette = ['#113020', '#1d4d2f', '#31783a', '#62b544', '#a8e658'];
    const flowerColors = ['#ffe96b', '#fffbe6', '#ff9db0', '#ffd24d'];

    const bushes = [
      { x: 18, rx: 16, ry: 7 },
      { x: 56, rx: 11, ry: 5 },
      { x: 102, rx: 18, ry: 8 },
      { x: 152, rx: 12, ry: 6 },
      { x: 196, rx: 15, ry: 7 },
      { x: 248, rx: 19, ry: 8 },
      { x: 294, rx: 13, ry: 6 }
    ];
    for (const b of bushes) {
      drawLeafCluster(buf, b.x, GROUND_PX - 2, b.rx, b.ry, bushPalette, rng, 0.95);
    }

    for (const fx of [34, 78, 126, 174, 224, 272, 310]) {
      drawFern(buf, fx, GROUND_PX - 1, -1, 7 + Math.floor(rng() * 4), false);
      drawFern(buf, fx + 1, GROUND_PX - 1, 1, 7 + Math.floor(rng() * 4), false);
    }

    for (const sx of [66, 164, 264]) {
      buf.fillEllipse(sx, GROUND_PX - 2, 5, 3, '#3c4a47');
      buf.fillEllipse(sx - 1, GROUND_PX - 3, 4, 2, '#5c6e68');
      buf.fillEllipse(sx - 1, GROUND_PX - 4, 3, 1.2, '#6cb846');
      buf.setPx(sx - 2, GROUND_PX - 4, '#a8e658');
    }

    for (let x = 0; x < w; x += 3) {
      if (rng() < 0.72) {
        const gh = 2 + Math.floor(rng() * 4);
        const lean = rng() < 0.5 ? -1 : 1;
        for (let i = 0; i < gh; i++) {
          const col = i === gh - 1 ? '#9fe053' : i === 0 ? '#225732' : '#4a9940';
          buf.setPx(x + (i > 1 ? lean : 0), GROUND_PX - 1 - i, col);
        }
      }
      if (rng() < 0.14) {
        const fc = flowerColors[Math.floor(rng() * flowerColors.length)];
        const fy = GROUND_PX - 4 - Math.floor(rng() * 4);
        buf.setPx(x, fy + 1, '#317538');
        buf.setPx(x, fy + 2, '#24572d');
        buf.setPx(x, fy, fc);
        buf.setPx(x + 1, fy, fc);
        if (rng() < 0.45) buf.setPx(x, fy - 1, '#fffef2');
      }
    }

    return buf.toCanvas();
  }

  function buildGroundLayer() {
    const w = 128;
    const h = ART_H - GROUND_PX; // 25
    const buf = new PixelBuffer(w, h);
    const rng = createRng(606);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        let col = '#3a2a21';
        if (y > 16 + bayer * 3) col = '#1c1514';
        else if (y > 10 + bayer * 3) col = '#261c18';
        else if (y > 5 + bayer * 2) col = '#31231c';
        buf.setPx(x, y, col);
      }
    }

    for (let i = 0; i < 95; i++) {
      const px = Math.floor(rng() * w);
      const py = 5 + Math.floor(rng() * (h - 6));
      const kind = rng();
      if (kind < 0.4) {
        buf.setPx(px, py, '#574336');
        buf.setPx(px + 1, py, '#47362c');
      } else if (kind < 0.78) {
        buf.setPx(px, py, '#171110');
        if (rng() < 0.5) buf.setPx(px + 1, py, '#1f1715');
      } else {
        if (py < 10) buf.setPx(px, py, '#386336');
        else buf.setPx(px, py, '#4a3529');
      }
    }

    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const lip = Math.round(3 + Math.sin(t * 8) * 1.0 + Math.cos(t * 14 + 0.8) * 0.8);
      for (let y = 0; y <= lip; y++) {
        let col = '#3c853c';
        if (y === 0) col = ((x + Math.floor(Math.sin(t * 6) * 2)) % 3 === 0) ? '#c4f266' : '#8fd64b';
        else if (y === 1) col = (x % 4 === 0) ? '#7ec746' : '#55a640';
        else if (y === lip) col = '#1f522f';
        buf.setPx(x, y, col);
      }
      buf.setPx(x, lip + 1, '#1a1412');
    }

    return buf.toCanvas();
  }

  // =========================================================================
  // PHASE 3 — WILDFIRE PIXEL FOREST ("KARHUTLA") IN THE EXACT SAME STYLE
  // =========================================================================

  function buildFireSkyLayer() {
    const w = 320;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(1101);

    // Smoky crimson-to-blazing-amber wildfire sky with silky multi-step Bayer dithering
    ditherBand(buf, 0, 16, '#190d17', '#26111c');
    ditherBand(buf, 16, 34, '#26111c', '#3c1621');
    ditherBand(buf, 34, 54, '#3c1621', '#5c1d23');
    ditherBand(buf, 54, 74, '#5c1d23', '#852a24');
    ditherBand(buf, 74, 96, '#852a24', '#b84225');
    ditherBand(buf, 96, 114, '#b84225', '#de6b2b');
    ditherBand(buf, 114, h, '#de6b2b', '#f29b38');

    // Billowing pixel smoke clouds under-lit by wildfire glow
    const smokeClouds = [
      { x: 30, y: 34, rx: 28, ry: 8 },
      { x: 108, y: 26, rx: 34, ry: 9 },
      { x: 194, y: 40, rx: 30, ry: 8 },
      { x: 274, y: 30, rx: 32, ry: 9 }
    ];
    for (const c of smokeClouds) {
      for (let i = 0; i < 6; i++) {
        const px = c.x + (i - 2.5) * (c.rx * 0.3) + (rng() - 0.5) * 4;
        const py = c.y - Math.abs(i - 2.5) * 1.0 + (rng() - 0.5) * 2;
        const prx = c.rx * (0.46 - Math.abs(i - 2.5) * 0.05);
        const pry = c.ry * (0.85 - Math.abs(i - 2.5) * 0.1);
        buf.fillEllipse(px, py + 2.2, prx, pry * 0.85, '#9e3523'); // fiery under-glow
        buf.fillEllipse(px, py, prx * 0.96, pry * 0.9, '#3a1620'); // smoke mid
        buf.fillEllipse(px - 1, py - 1.4, prx * 0.78, pry * 0.68, '#230e18'); // dark soot top
      }
    }

    return buf.toCanvas();
  }

  function buildFireFarHillsLayer() {
    const w = 320;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(1202);

    const hill1Y = new Float32Array(w);
    const hill2Y = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      hill1Y[x] = 66 + Math.sin(t) * 9 + Math.sin(t * 2 + 1.1) * 5 + Math.cos(t * 3 - 0.5) * 3;
      hill2Y[x] = 80 + Math.sin(t * 2 + 2.4) * 6 + Math.cos(t * 3 + 0.7) * 4 + Math.sin(t * 5) * 2;
    }

    // Far smoky ridge backlit by blazing sky
    for (let x = 0; x < w; x++) {
      const top = Math.round(hill1Y[x]);
      for (let y = top; y < h; y++) {
        const depth = y - top;
        const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        let col = '#692226';
        if (depth < 2) col = '#c24a27'; // hot backlit rim
        else if (depth > 16 + bayer * 8) col = '#8c2e24';
        buf.setPx(x, y, col);
      }
    }

    for (let x = 0; x < w; x += 6) {
      const r = 3 + rng() * 3;
      buf.fillEllipse(x, hill1Y[x] - 1, r, r * 0.85, '#591d24');
      buf.fillEllipse(x, hill1Y[x] - 2.2, r * 0.65, r * 0.45, '#b84225');
    }

    // Closer charred forest ridge with glowing fire pockets at its base
    for (let x = 0; x < w; x++) {
      const top = Math.round(hill2Y[x]);
      for (let y = top; y < h; y++) {
        const depth = y - top;
        const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        let col = '#3d1521';
        if (depth < 2) col = '#7a2623';
        else if (y > 106 + bayer * 8) col = '#a63622'; // lower blaze reflection
        else if (y > 96 + bayer * 8) col = '#692023';
        buf.setPx(x, y, col);
      }
    }

    for (let x = 0; x < w; x += 7) {
      const base = Math.round(hill2Y[x]);
      const r = 3.5 + rng() * 4.5;
      buf.fillEllipse(x, base - 2, r, r * 0.9, '#34121e');
      buf.fillEllipse(x, base - 3.5, r * 0.65, r * 0.5, '#6e2323');
      if (rng() < 0.45) {
        buf.fillRect(x, base - 9, 1, 7, '#290f1a');
        buf.fillEllipse(x, base - 10, 4.0, 2.4, '#471822');
      }
    }

    return buf.toCanvas();
  }

  function buildFireMidBackForestLayer() {
    const w = 320;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(1303);

    const scorchedMidPalette = ['#180b14', '#26111b', '#401821', '#7d2822', '#cf5326'];

    // Glowing fiery mist behind the mid-back trunks
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const floorY = Math.round(104 + Math.sin(t * 2 + 0.6) * 2.5 + Math.cos(t * 4) * 1.2);
      for (let y = floorY; y < h; y++) {
        const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        const dy = y - floorY;
        let col = '#4f1920';
        if (dy < 3) col = '#d95826';
        else if (dy < 7 + bayer * 3) col = '#9c3221';
        else if (dy > 14 + bayer * 4) col = '#2c111a';
        buf.setPx(x, y, col);
      }
    }

    // Pixel flames glowing in the distant background clearing
    for (let i = 0; i < 18; i++) {
      const fx = Math.round((i / 18) * w + (rng() - 0.5) * 10);
      const fh = 6 + Math.floor(rng() * 8);
      for (let dy = 0; dy < fh; dy++) {
        const width = Math.max(1, Math.round((1 - dy / fh) * 4));
        const sway = Math.round(Math.sin(dy * 0.7 + i) * 1.1);
        for (let dx = -width; dx <= width; dx++) {
          const core = Math.abs(dx) < width * 0.45 && dy < fh * 0.55;
          buf.setPx(fx + dx + sway, 108 - dy, core ? '#ffcf5c' : dy < fh * 0.6 ? '#f27829' : '#c43b20');
        }
      }
    }

    const treeCount = 15;
    for (let i = 0; i < treeCount; i++) {
      const tx = Math.round((i / treeCount) * w + (rng() - 0.5) * 12);
      const trunkW = 3 + Math.floor(rng() * 4);
      const topY = 12 + Math.floor(rng() * 24);
      const baseY = 110 + Math.floor(rng() * 10);
      const lean = (rng() - 0.5) * 4;

      for (let y = topY; y <= baseY; y++) {
        const p = (y - topY) / Math.max(1, baseY - topY);
        const cx = tx + lean * (1 - p);
        const halfW = (trunkW * (0.72 + p * 0.35)) / 2;
        const flare = p > 0.86 ? (p - 0.86) * 12 : 0;
        const left = Math.round(cx - halfW - flare * 0.6);
        const right = Math.round(cx + halfW + flare * 0.6);
        for (let x = left; x <= right; x++) {
          const edge = (x - left) / Math.max(1, right - left);
          let col = '#2a121c';
          if (edge < 0.24) col = p > 0.55 ? '#c74b24' : '#732423'; // orange fire rim light
          else if (edge < 0.55) col = '#3b1721';
          else if (edge > 0.82) col = '#190a13';
          buf.setPx(x, y, col);
        }
      }

      const crownR = 12 + rng() * 9;
      drawLeafCluster(buf, tx + lean, topY + 6, crownR, crownR * 0.64, scorchedMidPalette, rng, 0.78, 1);
      if (rng() < 0.5) {
        drawLeafCluster(buf, tx + lean + (rng() < 0.5 ? -10 : 10), topY + 18, crownR * 0.6, crownR * 0.42, scorchedMidPalette, rng, 0.65, 1);
      }
    }

    for (let i = 0; i < 20; i++) {
      const bx = (i / 20) * w + (rng() - 0.5) * 10;
      const by = 108 + rng() * 5;
      const br = 8 + rng() * 5;
      drawLeafCluster(buf, bx, by, br, br * 0.52, scorchedMidPalette, rng, 0.7, 1);
    }

    return buf.toCanvas();
  }

  function drawFireHeroTree(buf, tx, baseY, trunkW, lean, crownY, crownRx, crownRy, palette, rng) {
    const height = baseY - crownY;
    const swayPhase = rng() * Math.PI * 2;
    for (let y = crownY; y <= baseY; y++) {
      const p = (y - crownY) / Math.max(1, height);
      const sway = Math.sin(p * Math.PI * 1.3 + swayPhase) * 1.4;
      const cx = tx + lean * (1 - p) + sway;
      const baseHalf = (trunkW * (0.68 + p * 0.36)) / 2;
      const rootFlare = p > 0.82 ? Math.pow((p - 0.82) / 0.18, 1.7) * (trunkW * 0.55 + 2) : 0;
      const left = Math.round(cx - baseHalf - rootFlare);
      const right = Math.round(cx + baseHalf + rootFlare * 0.9);

      for (let x = left; x <= right; x++) {
        const u = (x - left) / Math.max(1, right - left);
        const barkNoise = Math.sin(y * 0.65 + x * 1.9) + Math.cos(y * 0.25 - x * 0.8);
        let col = '#26131a'; // charred bark midtone
        if (x === left) col = p > 0.45 ? '#b33b22' : '#4a1b22'; // hot glowing edge
        else if (x === right) col = '#11070d';
        else if (u < 0.22) col = barkNoise > 0.35 ? '#e36327' : '#852922'; // firelight rim
        else if (u < 0.45) col = barkNoise > 0.6 ? '#541e22' : '#33171e';
        else if (u < 0.75) col = barkNoise < -0.5 ? '#180b12' : '#241118';
        else col = '#140910';

        // Glowing molten ember fissures on lower charred bark
        if (p > 0.5 && u > 0.12 && u < 0.5 && barkNoise > 0.85) {
          col = u < 0.28 ? '#ffae42' : '#e05324';
        }
        buf.setPx(x, y, col);
      }
    }

    if (trunkW >= 8) {
      buf.setPx(tx, baseY, '#11070d');
      buf.setPx(tx, baseY - 1, '#e05324');
      buf.setPx(tx + 1, baseY, '#852922');
    }

    // Charred branching limbs
    for (const dir of [-1, 1]) {
      const startY = crownY + Math.floor(height * (0.14 + rng() * 0.16));
      const len = 11 + Math.floor(rng() * 12);
      const startX = tx + lean * 0.82;
      for (let i = 0; i < len; i++) {
        const bp = i / len;
        const bx = startX + dir * i * 1.15;
        const by = startY - i * 0.75 - Math.sin(bp * Math.PI) * 2;
        const thick = Math.max(1, Math.round((1 - bp * 0.65) * Math.min(3.5, trunkW * 0.32)));
        for (let t = 0; t < thick; t++) {
          buf.setPx(bx, by + t, t === thick - 1 ? '#8a2b22' : t === 0 ? '#160911' : '#2b131b');
        }
      }
      drawLeafCluster(buf, startX + dir * (len * 1.1), startY - len * 0.75 - 2, crownRx * 0.52, crownRy * 0.5, palette, rng, 0.88, 1);
    }

    drawLeafCluster(buf, tx + lean, crownY + 2, crownRx * 0.94, crownRy * 0.92, palette, rng, 0.96, 1);
  }

  function buildFireHeroForestLayer() {
    const w = 384;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(1404);

    // Dark smoky charred canopy palettes under-lit by blazing wildfire glow
    const burntDark = ['#120810', '#1e0d16', '#33151e', '#6e2321', '#bf4523'];
    const burntGlow = ['#160912', '#26111a', '#451a22', '#942e21', '#ed6e28'];

    // Diagonal smoky-amber light shafts through the burning canopy
    const shafts = [
      { x: 46, width: 14, alpha: 28 },
      { x: 118, width: 22, alpha: 24 },
      { x: 204, width: 16, alpha: 28 },
      { x: 288, width: 20, alpha: 24 },
      { x: 350, width: 12, alpha: 26 }
    ];
    for (const s of shafts) {
      for (let y = 14; y < GROUND_PX - 2; y++) {
        const fade = Math.sin(((y - 14) / (GROUND_PX - 16)) * Math.PI);
        const shift = (y - 14) * 0.38;
        for (let dx = 0; dx < s.width; dx++) {
          const edgeDist = Math.min(dx, s.width - 1 - dx) / (s.width * 0.35);
          const edgeAlpha = Math.min(1, edgeDist);
          const a = Math.round(s.alpha * fade * edgeAlpha);
          if (a > 3) {
            const bayer = (BAYER4[y & 3][(Math.floor(s.x + shift + dx)) & 3] + 0.5) / 16;
            if (edgeAlpha > 0.65 || bayer < edgeAlpha) {
              buf.setPx(s.x + shift + dx, y, '#ff8838', a);
            }
          }
        }
      }
    }

    for (const t of HERO_TREE_LAYOUT) {
      if (t.w <= 8) drawFireHeroTree(buf, t.x, t.baseY, t.w, t.lean, t.crownY, t.rx, t.ry, burntDark, rng);
    }
    for (const t of HERO_TREE_LAYOUT) {
      if (t.w > 8) drawFireHeroTree(buf, t.x, t.baseY, t.w, t.lean, t.crownY, t.rx, t.ry, burntGlow, rng);
    }

    // Overhanging smoky charred upper canopy
    const canopyClusters = 16;
    for (let i = 0; i < canopyClusters; i++) {
      const cx = (i / canopyClusters) * w + (rng() - 0.5) * 10;
      const cy = 4 + (i % 3) * 4 + rng() * 3;
      const rx = 20 + rng() * 14;
      const ry = 10 + rng() * 7;
      drawLeafCluster(buf, cx, cy, rx, ry, i % 2 === 0 ? burntDark : burntGlow, rng, 0.92, 1);
    }

    // Smoldering hanging vines
    for (const vx of [44, 94, 160, 218, 274, 326, 372]) {
      drawVine(buf, vx, 14 + Math.floor(rng() * 8), 14 + Math.floor(rng() * 16), rng, true);
    }

    // Scorched smoldering forest floor behind the trail
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const top = Math.round(115 + Math.sin(t * 3) * 1.5 + Math.cos(t * 5 + 1) * 1);
      for (let y = top; y < h; y++) {
        const coalPatch = Math.sin(t * 5 + 0.5) + Math.cos(t * 9 - 0.3);
        let col = '#29121a';
        if (y === top) col = coalPatch > 0.35 ? '#e65f26' : '#6e2322';
        else if (y < top + 4) col = coalPatch > 0.25 ? '#9e3221' : '#3a1720';
        else col = coalPatch > 0.55 ? '#6e2321' : '#1f0e16';
        buf.setPx(x, y, col);
      }
    }

    // Glowing coal flecks on the charred forest floor
    for (let i = 0; i < 65; i++) {
      const gx = rng() * w;
      const gy = 116 + rng() * 8;
      buf.setPx(gx, gy, rng() < 0.45 ? '#ffbe4d' : '#e85825');
      if (rng() < 0.5) buf.setPx(gx + 1, gy, '#c43b20');
    }

    return buf.toCanvas();
  }

  function buildFireUndergrowthLayer() {
    const w = 320;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(1505);

    const scorchedBushPalette = ['#11070d', '#1f0d16', '#381620', '#852921', '#e05b26'];

    const bushes = [
      { x: 18, rx: 16, ry: 7 },
      { x: 56, rx: 11, ry: 5 },
      { x: 102, rx: 18, ry: 8 },
      { x: 152, rx: 12, ry: 6 },
      { x: 196, rx: 15, ry: 7 },
      { x: 248, rx: 19, ry: 8 },
      { x: 294, rx: 13, ry: 6 }
    ];
    for (const b of bushes) {
      drawLeafCluster(buf, b.x, GROUND_PX - 2, b.rx, b.ry, scorchedBushPalette, rng, 0.9, 1);
    }

    for (const fx of [34, 78, 126, 174, 224, 272, 310]) {
      drawFern(buf, fx, GROUND_PX - 1, -1, 7 + Math.floor(rng() * 4), true);
      drawFern(buf, fx + 1, GROUND_PX - 1, 1, 7 + Math.floor(rng() * 4), true);
    }

    // Scorched stones with orange firelight rim
    for (const sx of [66, 164, 264]) {
      buf.fillEllipse(sx, GROUND_PX - 2, 5, 3, '#221319');
      buf.fillEllipse(sx - 1, GROUND_PX - 3, 4, 2, '#3a1e24');
      buf.fillEllipse(sx - 1, GROUND_PX - 4, 3, 1.1, '#993422');
      buf.setPx(sx - 2, GROUND_PX - 4, '#e86827');
    }

    // Small crisp pixel brush-flames & charred grass tufts along the trail edge
    for (const flx of [44, 134, 214, 286]) {
      const fh = 5 + Math.floor(rng() * 4);
      for (let dy = 0; dy < fh; dy++) {
        const half = Math.max(0, Math.round((1 - dy / fh) * 2.4));
        for (let dx = -half; dx <= half; dx++) {
          const isCore = Math.abs(dx) === 0 && dy < fh * 0.55;
          buf.setPx(flx + dx, GROUND_PX - 1 - dy, isCore ? '#ffe26b' : dy < fh * 0.6 ? '#ff7d29' : '#c73a20');
        }
      }
    }

    for (let x = 0; x < w; x += 3) {
      if (rng() < 0.65) {
        const gh = 2 + Math.floor(rng() * 4);
        const lean = rng() < 0.5 ? -1 : 1;
        for (let i = 0; i < gh; i++) {
          const col = i === gh - 1 ? (rng() < 0.3 ? '#e86425' : '#5e2124') : i === 0 ? '#180a12' : '#2e131b';
          buf.setPx(x + (i > 1 ? lean : 0), GROUND_PX - 1 - i, col);
        }
      }
    }

    return buf.toCanvas();
  }

  function buildFireGroundLayer() {
    const w = 128;
    const h = ART_H - GROUND_PX; // 25
    const buf = new PixelBuffer(w, h);
    const rng = createRng(1606);

    // Charred volcanic/ash forest loam matching Phase 1/2 ground structure
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        let col = '#2c1922';
        if (y > 16 + bayer * 3) col = '#130a10';
        else if (y > 10 + bayer * 3) col = '#1b0f16';
        else if (y > 5 + bayer * 2) col = '#24141c';
        buf.setPx(x, y, col);
      }
    }

    // Scattered ash pebbles, dark soil crevices & faint ember cinders
    for (let i = 0; i < 95; i++) {
      const px = Math.floor(rng() * w);
      const py = 5 + Math.floor(rng() * (h - 6));
      const kind = rng();
      if (kind < 0.36) {
        buf.setPx(px, py, '#472830');
        buf.setPx(px + 1, py, '#381e26');
      } else if (kind < 0.78) {
        buf.setPx(px, py, '#0f070c');
        if (rng() < 0.5) buf.setPx(px + 1, py, '#170c12');
      } else {
        if (py < 9) buf.setPx(px, py, rng() < 0.35 ? '#c44122' : '#5e2328');
        else buf.setPx(px, py, '#3a1d26');
      }
    }

    // Scalloped scorched ash & smoldering ember crust at top of ground (y = 0..5)
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const lip = Math.round(3 + Math.sin(t * 8) * 1.0 + Math.cos(t * 14 + 0.8) * 0.8);
      for (let y = 0; y <= lip; y++) {
        let col = '#4a212b';
        if (y === 0) {
          const hot = ((x + Math.floor(Math.sin(t * 6) * 2)) % 7 === 0);
          col = hot ? '#f0782c' : ((x % 3 === 0) ? '#8f3128' : '#632730');
        } else if (y === 1) {
          col = (x % 5 === 0) ? '#732a2c' : '#4f222c';
        } else if (y === lip) {
          col = '#26111a';
        }
        buf.setPx(x, y, col);
      }
      buf.setPx(x, lip + 1, '#12080e');
    }

    return buf.toCanvas();
  }

  class PixelForestBackground {
    constructor() {
      // Phase 1 & 2 lush forest layers
      this.sky = buildSkyLayer();
      this.farHills = buildFarHillsLayer();
      this.midBack = buildMidBackForestLayer();
      this.heroForest = buildHeroForestLayer();
      this.undergrowth = buildUndergrowthLayer();
      this.ground = buildGroundLayer();

      // Phase 3 burning forest layers (same pixel-art style & tile dimensions)
      this.fireSky = buildFireSkyLayer();
      this.fireFarHills = buildFireFarHillsLayer();
      this.fireMidBack = buildFireMidBackForestLayer();
      this.fireHero = buildFireHeroForestLayer();
      this.fireUndergrowth = buildFireUndergrowthLayer();
      this.fireGround = buildFireGroundLayer();

      this.scrollBg = 0;
      this.scrollGround = 0;
      this.cloudDrift = 0;
      this.ambientTime = 0;

      // Ambient sunlit forest pollen / firefly motes (Phase 1 & 2)
      const rng = createRng(909);
      this.motes = Array.from({ length: 22 }, () => ({
        x: rng() * 768,
        y: 36 + rng() * 204,
        speed: 6 + rng() * 12,
        phase: rng() * Math.PI * 2,
        size: rng() < 0.35 ? 3 : 2,
        warm: rng() < 0.65
      }));

      // Rising glowing embers & ash sparks (Phase 3)
      const fireRng = createRng(1909);
      this.embers = Array.from({ length: 30 }, () => ({
        x: fireRng() * 768,
        y: fireRng() * 240,
        driftX: 16 + fireRng() * 24,
        riseY: 14 + fireRng() * 26,
        phase: fireRng() * Math.PI * 2,
        size: fireRng() < 0.35 ? 3 : 2,
        tone: fireRng()
      }));
    }

    reset() {
      this.scrollBg = 0;
      this.scrollGround = 0;
      this.cloudDrift = 0;
      this.ambientTime = 0;
    }

    // effectiveDt is already scaled by movementFactor:
    // - 1.0 when running
    // - smoothly eases 1 -> 0 when character stops at checkpoint
    // - 0.0 when stopped / dialogue / choice / Damkar ending
    update(effectiveDt, bgSpeed, groundSpeed) {
      if (effectiveDt <= 0) return;
      this.scrollBg += bgSpeed * effectiveDt;
      this.scrollGround += groundSpeed * effectiveDt;
      this.cloudDrift += 6 * effectiveDt;
      this.ambientTime += effectiveDt;
    }

    drawTiledLayer(ctx, canvas, offsetWorld, viewportW, destY = 0) {
      const tileW = canvas.width * PX;
      const tileH = canvas.height * PX;
      const wrapped = ((offsetWorld % tileW) + tileW) % tileW;
      for (let x = -wrapped; x < viewportW + tileW; x += tileW) {
        ctx.drawImage(canvas, x, destY, tileW, tileH);
      }
    }

    drawForest(ctx, viewportW, alpha = 1) {
      if (alpha <= 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha *= alpha;

      this.drawTiledLayer(ctx, this.sky, this.scrollBg * 0.08 + this.cloudDrift, viewportW, 0);
      this.drawTiledLayer(ctx, this.farHills, this.scrollBg * 0.22, viewportW, 0);
      this.drawTiledLayer(ctx, this.midBack, this.scrollBg * 0.45, viewportW, 0);
      this.drawTiledLayer(ctx, this.heroForest, this.scrollBg * 0.78, viewportW, 0);
      this.drawTiledLayer(ctx, this.undergrowth, this.scrollBg * 1.05, viewportW, 0);

      // Forest light motes driven by ambientTime so they slow down and stop smoothly with the character
      const moteSpan = 768;
      const t = this.ambientTime;
      for (const m of this.motes) {
        const rawX = m.x - this.scrollBg * 0.9 - t * m.speed;
        const mx = ((rawX % moteSpan) + moteSpan) % moteSpan;
        const bobY = m.y + Math.sin(t * 1.8 + m.phase) * 7;
        const twinkle = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3.2 + m.phase * 1.7));
        ctx.globalAlpha = alpha * twinkle;
        ctx.fillStyle = m.warm ? '#f4ff9c' : '#b8f78b';
        for (let tx = mx; tx < viewportW + 10; tx += moteSpan) {
          ctx.fillRect(Math.round(tx / PX) * PX, Math.round(bobY / PX) * PX, m.size, m.size);
        }
      }

      ctx.restore();
    }

    drawFire(ctx, viewportW, alpha = 1, staticScene = false) {
      if (alpha <= 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha *= alpha;

      this.drawTiledLayer(ctx, this.fireSky, this.scrollBg * 0.08 + this.cloudDrift, viewportW, 0);
      this.drawTiledLayer(ctx, this.fireFarHills, this.scrollBg * 0.22, viewportW, 0);
      this.drawTiledLayer(ctx, this.fireMidBack, this.scrollBg * 0.45, viewportW, 0);
      this.drawTiledLayer(ctx, this.fireHero, this.scrollBg * 0.78, viewportW, 0);
      this.drawTiledLayer(ctx, this.fireUndergrowth, this.scrollBg * 1.05, viewportW, 0);

      // Rising glowing embers driven by ambientTime (decelerates smoothly on stop; frozen when staticScene=true)
      const emberSpan = 768;
      const t = this.ambientTime;
      for (const e of this.embers) {
        const rawX = e.x - this.scrollBg * 0.92 - t * e.driftX;
        const ex = ((rawX % emberSpan) + emberSpan) % emberSpan;
        const rawY = e.y - t * e.riseY;
        const ey = ((rawY % 236) + 236) % 236 + 8;
        const swayX = staticScene ? 0 : Math.sin(t * 2.4 + e.phase) * 5;
        const flicker = staticScene ? 0.72 : (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 5.2 + e.phase * 1.9)));
        ctx.globalAlpha = alpha * flicker;
        ctx.fillStyle = e.tone < 0.28 ? '#ffeb7a' : e.tone < 0.72 ? '#ff8b30' : '#d93d20';
        for (let tx = ex + swayX; tx < viewportW + 10; tx += emberSpan) {
          ctx.fillRect(Math.round(tx / PX) * PX, Math.round(ey / PX) * PX, e.size, e.size);
        }
      }

      ctx.restore();
    }

    drawGround(ctx, viewportW, alpha = 1) {
      if (alpha <= 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha *= alpha;
      this.drawTiledLayer(ctx, this.ground, this.scrollGround, viewportW, GROUND_Y);
      ctx.restore();
    }

    drawFireGround(ctx, viewportW, alpha = 1) {
      if (alpha <= 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha *= alpha;
      this.drawTiledLayer(ctx, this.fireGround, this.scrollGround, viewportW, GROUND_Y);
      ctx.restore();
    }
  }

  window.PixelForestBackground = PixelForestBackground;
})();
