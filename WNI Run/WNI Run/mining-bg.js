(() => {
  'use strict';

  // High-detail pixel art scale: 1 art pixel = 1 logical game unit (H=300, ground=250).
  // Scales up ~2.4x–3.3x on desktop displays with nearest-neighbor rendering so every pixel stays crisp
  // while enabling rich, non-boxy organic detail on trees, cliffs, machinery, buildings, and workers.
  const PX = 1;
  const WORLD_H = 300;
  const GROUND_Y = 250;
  const ART_H = WORLD_H; // 300
  const GROUND_PX = GROUND_Y; // 250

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
    constructor(w, h, wrap = true) {
      this.w = w;
      this.h = h;
      this.wrap = wrap;
      this.data = new Uint8ClampedArray(w * h * 4);
    }

    setPx(x, y, hex, alpha = 255) {
      const yi = Math.floor(y);
      if (yi < 0 || yi >= this.h) return;
      let xi = Math.floor(x);
      if (this.wrap) xi = ((xi % this.w) + this.w) % this.w;
      else if (xi < 0 || xi >= this.w) return;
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

    fillRect(x, y, w, h, hex, alpha = 255) {
      const x0 = Math.floor(x), y0 = Math.floor(y);
      const iw = Math.round(w), ih = Math.round(h);
      for (let dy = 0; dy < ih; dy++) {
        for (let dx = 0; dx < iw; dx++) this.setPx(x0 + dx, y0 + dy, hex, alpha);
      }
    }

    fillEllipse(cx, cy, rx, ry, hex, alpha = 255) {
      const minY = Math.floor(cy - ry), maxY = Math.ceil(cy + ry);
      const minX = Math.floor(cx - rx), maxX = Math.ceil(cx + rx);
      for (let y = minY; y <= maxY; y++) {
        const ny = (y - cy) / ry;
        for (let x = minX; x <= maxX; x++) {
          const nx = (x - cx) / rx;
          if (nx * nx + ny * ny <= 1) this.setPx(x, y, hex, alpha);
        }
      }
    }

    fillCircle(cx, cy, r, hex, alpha = 255) {
      this.fillEllipse(cx, cy, r, r, hex, alpha);
    }

    // Scanline polygon fill for sloped cabs, booms, quarry roofs, angled buckets, etc.
    fillPoly(pts, hex, alpha = 255) {
      let minY = Infinity, maxY = -Infinity;
      for (const p of pts) {
        if (p[1] < minY) minY = p[1];
        if (p[1] > maxY) maxY = p[1];
      }
      const yStart = Math.floor(minY), yEnd = Math.ceil(maxY);
      const n = pts.length;
      for (let y = yStart; y <= yEnd; y++) {
        const xs = [];
        for (let i = 0; i < n; i++) {
          const [x1, y1] = pts[i];
          const [x2, y2] = pts[(i + 1) % n];
          if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
            xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
          }
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k < xs.length; k += 2) {
          if (k + 1 >= xs.length) break;
          const xL = Math.ceil(xs[k]);
          const xR = Math.floor(xs[k + 1]);
          for (let x = xL; x <= xR; x++) this.setPx(x, y, hex, alpha);
        }
      }
    }

    strokePoly(pts, hex, thick = 1, alpha = 255) {
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        this.drawLine(a[0], a[1], b[0], b[1], hex, thick, alpha);
      }
    }

    drawLine(x0, y0, x1, y1, hex, thick = 1, alpha = 255) {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      const off = Math.floor((thick - 1) / 2);
      for (let i = 0; i <= steps; i++) {
        const x = Math.round(x0 + (x1 - x0) * (i / steps));
        const y = Math.round(y0 + (y1 - y0) * (i / steps));
        for (let dy = -off; dy < thick - off; dy++) {
          for (let dx = -off; dx < thick - off; dx++) {
            this.setPx(x + dx, y + dy, hex, alpha);
          }
        }
      }
    }

    // Thick tapered capsule segment (great for excavator booms, hydraulic cylinders, curved pipes)
    drawCapsule(x0, y0, x1, y1, r0, r1, hex, alpha = 255) {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t;
        const r = r0 + (r1 - r0) * t;
        this.fillCircle(x, y, r, hex, alpha);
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

  // Organic 16/32-bit pixel foliage clusters matching forest-bg.js craftsmanship
  function drawLeafCluster(buf, cx, cy, rx, ry, palette, rng, density = 1) {
    const [cDeep, cDark, cMid, cLight, cBright] = palette;
    const blobs = Math.max(7, Math.round((rx * ry) / 42 * density));
    const subBlobs = [{ x: cx, y: cy, rx: rx * 0.78, ry: ry * 0.72 }];
    for (let i = 0; i < blobs; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = 0.25 + rng() * 0.78;
      subBlobs.push({
        x: cx + Math.cos(ang) * rx * dist * 0.78,
        y: cy + Math.sin(ang) * ry * dist * 0.68,
        rx: 3.5 + rng() * Math.max(4, rx * 0.34),
        ry: 2.8 + rng() * Math.max(3.2, ry * 0.32)
      });
    }

    const stampLeaf = (x, y, col) => {
      buf.setPx(x, y, col);
      buf.setPx(x + 1, y, col);
      buf.setPx(x, y + 1, col);
      if (rng() < 0.75) buf.setPx(x + 1, y + 1, col);
      if (rng() < 0.45) buf.setPx(x - 1, y, col);
      if (rng() < 0.4) buf.setPx(x + 2, y, col);
    };

    for (const b of subBlobs) buf.fillEllipse(b.x + 1.2, b.y + 2.0, b.rx, b.ry, cDeep);
    for (const b of subBlobs) buf.fillEllipse(b.x, b.y + 0.4, b.rx * 0.93, b.ry * 0.91, cDark);
    for (const b of subBlobs) if (b.y <= cy + ry * 0.42) buf.fillEllipse(b.x - 1.2, b.y - 1.0, b.rx * 0.82, b.ry * 0.78, cMid);
    for (const b of subBlobs) if (b.y <= cy + ry * 0.08 && b.x <= cx + rx * 0.5) buf.fillEllipse(b.x - 1.8, b.y - 1.8, b.rx * 0.62, b.ry * 0.56, cLight);

    const leafCount = Math.round(rx * ry * 0.26);
    for (let i = 0; i < leafCount; i++) {
      const lx = cx + (rng() * 2 - 1) * rx * 1.04;
      const ly = cy + (rng() * 2 - 1) * ry * 1.02;
      const nx = (lx - cx) / Math.max(1, rx);
      const ny = (ly - cy) / Math.max(1, ry);
      if (nx * nx + ny * ny > 1.1) continue;
      const score = -ny * 0.72 - nx * 0.35 + (rng() - 0.5) * 0.46;
      let col = cDark;
      if (score > 0.54 && cBright) col = cBright;
      else if (score > 0.2) col = cLight;
      else if (score > -0.14) col = cMid;
      else if (score < -0.48) col = cDeep;
      stampLeaf(lx, ly, col);
    }

    const rimCount = Math.round((rx + ry) * 1.15);
    for (let i = 0; i < rimCount; i++) {
      const ang = (i / rimCount) * Math.PI * 2 + (rng() - 0.5) * 0.22;
      const fx = cx + Math.cos(ang) * rx * (0.9 + rng() * 0.22);
      const fy = cy + Math.sin(ang) * ry * (0.9 + rng() * 0.22);
      const isBot = Math.sin(ang) > 0.25;
      const isTop = Math.sin(ang) < -0.15;
      const col = isBot ? (rng() < 0.55 ? cDeep : cDark) : isTop ? (cBright && rng() < 0.35 ? cBright : cLight) : cMid;
      stampLeaf(fx, fy, col);
      if (isBot && rng() < 0.45) buf.fillRect(fx, fy + 2, 2, 2, cDeep);
    }
  }

  // Detailed forest tree matching forest-bg.js bark texture, moss, flared roots, and branching limbs
  function drawDetailedTree(buf, tx, baseY, trunkW, lean, crownY, crownRx, crownRy, palette, rng, mossy = true) {
    const height = baseY - crownY;
    const phase = rng() * Math.PI * 2;
    for (let y = crownY; y <= baseY; y++) {
      const p = (y - crownY) / Math.max(1, height);
      const sway = Math.sin(p * Math.PI * 1.3 + phase) * 2.5;
      const cx = tx + lean * (1 - p) + sway;
      const half = (trunkW * (0.68 + p * 0.36)) / 2;
      const flare = p > 0.82 ? Math.pow((p - 0.82) / 0.18, 1.7) * (trunkW * 0.55 + 4) : 0;
      const left = Math.round(cx - half - flare);
      const right = Math.round(cx + half + flare * 0.9);
      for (let x = left; x <= right; x++) {
        const u = (x - left) / Math.max(1, right - left);
        const bark = Math.sin(y * 0.36 + x * 1.1) + Math.cos(y * 0.15 - x * 0.55);
        let col = '#4a3228';
        if (x <= left + 1) col = '#211616';
        else if (x >= right - 1) col = '#171013';
        else if (u < 0.22) col = bark > 0.35 ? '#9c724b' : '#7a5439';
        else if (u < 0.46) col = bark > 0.55 ? '#755037' : '#583b2c';
        else if (u < 0.72) col = bark < -0.45 ? '#33211d' : '#422c24';
        else col = '#261a1a';
        if (mossy && p > 0.54 && u > 0.08 && u < 0.4 && bark > 0.6) {
          col = u < 0.24 ? '#6bb343' : '#3a7838';
        }
        buf.setPx(x, y, col);
      }
    }

    // Organic branches reaching up into the foliage
    for (const dir of [-1, 1]) {
      const sy = crownY + Math.floor(height * (0.14 + rng() * 0.15));
      const len = 20 + Math.floor(rng() * 20);
      const sx = tx + lean * 0.82;
      const ex = sx + dir * len * 1.1;
      const ey = sy - len * 0.72;
      buf.drawCapsule(sx, sy, ex, ey, Math.min(4.2, trunkW * 0.26), 1.6, '#231717');
      buf.drawCapsule(sx, sy - 0.5, ex, ey - 0.5, Math.min(3.0, trunkW * 0.18), 1.0, '#5e402f');
      buf.drawLine(sx, sy - 2, ex, ey - 1, '#855d40', 1);
      drawLeafCluster(buf, ex, ey - 3, crownRx * 0.55, crownRy * 0.52, palette, rng, 0.92);
    }

    drawLeafCluster(buf, tx + lean, crownY + 4, crownRx, crownRy, palette, rng, 1.05);
  }

  // Detailed freshly cut tree stump with bark ridges, roots & wood rings
  function drawDetailedStump(buf, x, baseY, w = 16, h = 13) {
    const half = Math.round(w / 2);
    // Ground contact shadow
    buf.fillEllipse(x, baseY + 1, half + 5, 2.5, '#1a1210', 150);
    // Tapered stump trunk with flared roots
    for (let dy = 0; dy < h; dy++) {
      const p = dy / h;
      const flare = p > 0.65 ? Math.pow((p - 0.65) / 0.35, 1.5) * 5 : 0;
      const l = Math.round(x - half - flare);
      const r = Math.round(x + half + flare);
      const y = baseY - h + dy;
      for (let px = l; px <= r; px++) {
        const u = (px - l) / Math.max(1, r - l);
        const ridge = Math.sin(px * 0.9 + dy * 0.2);
        let col = '#4f3528';
        if (px === l || px === r) col = '#1d1312';
        else if (u < 0.26) col = ridge > 0.2 ? '#876042' : '#6b4933';
        else if (u > 0.74) col = '#2b1c18';
        else if (ridge < -0.5) col = '#33221b';
        buf.setPx(px, y, col);
      }
    }
    // Elliptical pale cut wood top with concentric growth rings
    buf.fillEllipse(x, baseY - h, half + 1, 3.2, '#291b16');
    buf.fillEllipse(x, baseY - h, half, 2.5, '#ddb67c');
    buf.fillEllipse(x, baseY - h, half * 0.72, 1.8, '#edd09f');
    buf.fillEllipse(x, baseY - h, half * 0.38, 1.1, '#c4965b');
    buf.setPx(x, baseY - h, '#8c6035');
  }

  // Detailed stack of felled timber logs ("tumpukan batang pohon yang baru ditebang")
  function drawDetailedLogPile(buf, cx, baseY, rows = 3, logLen = 42, rng) {
    // Contact shadow & sawdust bed
    buf.fillEllipse(cx - logLen * 0.35, baseY + 1, logLen * 0.68, 3.2, '#1a120f', 155);
    for (let r = 0; r < rows; r++) {
      const count = rows - r;
      const y = baseY - 5 - r * 8;
      const startX = cx - Math.floor((count * 9) / 2);
      for (let i = 0; i < count; i++) {
        const lx = startX + i * 9;
        const len = logLen + ((i + r) % 2) * 4;
        // Horizontal cylindrical bark body extending left-back
        for (let dy = -4; dy <= 4; dy++) {
          const yy = y + dy;
          for (let dx = -len; dx <= 0; dx++) {
            const bark = Math.sin((lx + dx) * 0.35 + dy * 1.1);
            let col = '#593927';
            if (dy === -4 || dy === 4 || dx === -len) col = '#1d1210';
            else if (dy === -3) col = bark > 0 ? '#8c6042' : '#734d34';
            else if (dy === -2) col = '#704a32';
            else if (dy >= 2) col = '#332018';
            else if (bark < -0.5) col = '#40281d';
            buf.setPx(lx + dx, yy, col);
          }
        }
        // Cut circular wood end on right with bark outline & concentric rings
        buf.fillCircle(lx, y, 4.6, '#1f1310');
        buf.fillCircle(lx, y, 3.8, '#66412c');
        buf.fillCircle(lx + 0.4, y, 3.0, '#e3be84');
        buf.fillCircle(lx + 0.4, y, 2.0, '#f0d5a3');
        buf.fillCircle(lx + 0.4, y, 1.0, '#b5844c');
      }
    }
    // Wood chips / sawdust flecks around the pile
    for (let i = 0; i < 14; i++) {
      buf.fillRect(cx - logLen * 0.8 + rng() * (logLen * 1.1), baseY - 1 + rng() * 3, 2, 1, rng() < 0.5 ? '#deb97e' : '#a87d4b');
    }
  }

  // =========================================================================
  // HIGH-DETAIL HEAVY MACHINERY (NON-BOXY BEVELED PIXEL ART)
  // =========================================================================

  // Detailed Yellow Hydraulic Excavator (~94x58 art px)
  function drawDetailedExcavator(buf, x, baseY, dir = 1, scale = 1, smokePoints = null) {
    const s = scale;
    const X = dx => x + dir * dx * s;
    const Y = dy => baseY + dy * s;
    const P = pts => pts.map(([dx, dy]) => [X(dx), Y(dy)]);

    // Ground shadow
    buf.fillEllipse(X(2), Y(1), 30 * s, 3.5 * s, '#17110e', 165);

    // 1. Detailed Crawler Track Undercarriage
    buf.drawCapsule(X(-22), Y(-5), X(22), Y(-5), 5.4 * s, 5.4 * s, '#17151a');
    buf.drawCapsule(X(-22), Y(-5), X(22), Y(-5), 4.0 * s, 4.0 * s, '#2e2c33');
    // Track link notches around perimeter
    for (let tx = -21; tx <= 21; tx += 4) {
      buf.fillRect(X(tx) - 1, Y(-10.5), 2, 2, '#1a181e');
      buf.fillRect(X(tx) - 1, Y(-0.5), 2, 2, '#141217');
    }
    // Drive sprockets & 5 lower bogie rollers
    for (const wx of [-21, 21]) {
      buf.fillCircle(X(wx), Y(-5), 3.6 * s, '#45434d');
      buf.fillCircle(X(wx), Y(-5), 1.8 * s, '#7b7885');
      buf.setPx(X(wx), Y(-5), '#222026');
    }
    for (let wx = -13; wx <= 13; wx += 6.5) {
      buf.fillCircle(X(wx), Y(-4.5), 2.3 * s, '#4d4a54');
      buf.fillCircle(X(wx), Y(-4.5), 1.0 * s, '#8b8896');
    }
    // Steel track frame beam + mud flecks
    buf.fillPoly(P([[-18, -8], [18, -8], [20, -5], [-20, -5]]), '#3b3942');
    buf.drawLine(X(-17), Y(-8), X(17), Y(-8), '#696673', 1);
    // Turntable slew ring
    buf.fillPoly(P([[-11, -13], [11, -13], [13, -10], [-13, -10]]), '#29272e');

    // 2. Beveled Counterweighted Upper Engine Body (Sloped Industrial Silhouette)
    const bodyOuter = P([[-24, -14], [-25, -22], [-21, -27], [17, -27], [20, -23], [20, -13], [-21, -13]]);
    buf.fillPoly(bodyOuter, '#1c1816');
    const bodyMid = P([[-23, -15], [-24, -22], [-20, -26], [16, -26], [19, -22], [19, -14], [-20, -14]]);
    buf.fillPoly(bodyMid, '#e8a81e');
    // Sunlit top bevel & lower shaded chassis skirt
    buf.fillPoly(P([[-20, -26], [16, -26], [18, -23], [-22, -23]]), '#ffd44d');
    buf.drawLine(X(-19), Y(-26), X(15), Y(-26), '#fff199', 1);
    buf.fillPoly(P([[-23, -17], [19, -17], [19, -14], [-20, -14]]), '#b87612');
    // Dark industrial stripe & counterweight caution chevrons
    buf.fillPoly(P([[-23, -21], [2, -21], [2, -18], [-23, -18]]), '#232026');
    for (let cx = -21; cx <= -13; cx += 4) {
      buf.drawLine(X(cx), Y(-21), X(cx + 2), Y(-18), '#f5c431', 2);
    }
    // Louvered engine radiator vents on rear panel
    for (let vy = -24; vy <= -22; vy += 1.5) {
      buf.drawLine(X(-19), Y(vy), X(-9), Y(vy), '#8f5a0e', 1);
    }
    // Exhaust pipe & curved muffler stack
    buf.fillPoly(P([[-18, -27], [-15, -27], [-15, -36], [-18, -36]]), '#2b2830');
    buf.drawLine(X(-17), Y(-27), X(-17), Y(-35), '#615d69', 1);
    buf.drawLine(X(-16), Y(-36), X(-20), Y(-38), '#2b2830', 2);
    if (smokePoints) smokePoints.push({ x: X(-20), y: Y(-39) });

    // 3. Angled Glass Operator Cabin + Interior Operator Silhouette
    const cabOuter = P([[1, -26], [3, -41], [15, -41], [20, -34], [20, -24], [1, -24]]);
    buf.fillPoly(cabOuter, '#1b181d');
    const cabBody = P([[2, -26], [4, -40], [14, -40], [19, -34], [19, -25], [2, -25]]);
    buf.fillPoly(cabBody, '#e8a81e');
    buf.drawLine(X(4), Y(-40), X(15), Y(-40), '#ffe680', 2); // cab roof highlight
    // Glowing amber safety beacon on cab roof
    buf.fillRect(X(6) - 1, Y(-44), 4 * s, 3 * s, '#ff8f1f');
    buf.setPx(X(7), Y(-43), '#fff49c');
    // Angled tinted glass window
    const winPoly = P([[4, -28], [5.5, -38], [13.5, -38], [17.5, -33], [17.5, -28]]);
    buf.fillPoly(winPoly, '#374f5c');
    // Tiny operator silhouette + yellow hardhat inside cab
    buf.fillCircle(X(10), Y(-34), 2.2 * s, '#f2c335');
    buf.fillPoly(P([[7.5, -28], [8.5, -32], [11.5, -32], [12.5, -28]]), '#262b33');
    // Crisp diagonal glass reflection streaks
    buf.drawLine(X(6), Y(-37), X(11), Y(-29), '#9ed6e3', 1, 180);
    buf.drawLine(X(9), Y(-37), X(14), Y(-29), '#cceef5', 1, 130);
    // Cab pillar bar
    buf.drawLine(X(12.5), Y(-39), X(12.5), Y(-27), '#1e1b22', 1);

    // 4. Curved Articulated Hydraulic Boom, Chrome Pistons, Hoses & Toothed Bucket
    const b0 = [X(17), Y(-23)];
    const bMid = [X(30), Y(-44)];
    const bTop = [X(43), Y(-52)];
    const stickTip = [X(58), Y(-22)];

    // Boom dark outline + beveled yellow steel + highlight edge
    buf.drawCapsule(b0[0], b0[1], bMid[0], bMid[1], 4.6 * s, 3.8 * s, '#1b1715');
    buf.drawCapsule(bMid[0], bMid[1], bTop[0], bTop[1], 3.8 * s, 3.2 * s, '#1b1715');
    buf.drawCapsule(b0[0], b0[1], bMid[0], bMid[1], 3.2 * s, 2.6 * s, '#e39f19');
    buf.drawCapsule(bMid[0], bMid[1], bTop[0], bTop[1], 2.6 * s, 2.1 * s, '#e39f19');
    buf.drawLine(b0[0], b0[1] - 2, bMid[0], bMid[1] - 2, '#ffe066', 1);
    buf.drawLine(bMid[0], bMid[1] - 2, bTop[0], bTop[1] - 2, '#ffe066', 1);

    // Main hydraulic lift cylinder + gleaming chrome rod
    buf.drawCapsule(X(20), Y(-17), X(28), Y(-32), 2.3 * s, 2.3 * s, '#25232b');
    buf.drawLine(X(28), Y(-32), X(32), Y(-40), '#d4dfe8', Math.max(1, Math.round(2 * s)));
    // Upper hydraulic cylinder & flexible black hose
    buf.drawCapsule(X(31), Y(-47), X(40), Y(-53), 1.8 * s, 1.8 * s, '#25232b');
    buf.drawLine(X(40), Y(-53), X(47), Y(-46), '#c7d4de', 1);

    // Dipper stick arm
    buf.drawCapsule(bTop[0], bTop[1], stickTip[0], stickTip[1], 3.4 * s, 2.2 * s, '#1b1715');
    buf.drawCapsule(bTop[0], bTop[1], stickTip[0], stickTip[1], 2.2 * s, 1.4 * s, '#eba91e');
    buf.drawLine(bTop[0] + dir, bTop[1], stickTip[0] + dir, stickTip[1], '#ffe066', 1);
    // Pivot joint pins
    for (const pt of [b0, bTop, stickTip]) {
      buf.fillCircle(pt[0], pt[1], 2.0 * s, '#524e59');
      buf.setPx(pt[0], pt[1], '#b8b5c2');
    }

    // Curved Steel Digging Bucket with Individual Steel Teeth & Dirt Load
    const bucketOuter = P([[56, -24], [65, -22], [67, -14], [61, -9], [52, -10], [50, -17]]);
    buf.fillPoly(bucketOuter, '#18171c');
    const bucketInner = P([[56, -22], [63, -20], [65, -15], [60, -11], [53, -12], [52, -17]]);
    buf.fillPoly(bucketInner, '#4d4c57');
    buf.drawLine(X(56), Y(-22), X(63), Y(-20), '#8c8b99', 1);
    buf.fillEllipse(X(55), Y(-15), 4 * s, 3 * s, '#6e4e37'); // scooped earth inside bucket
    // Sharp excavator teeth
    for (let ty = -15; ty <= -10; ty += 2.5) {
      buf.drawLine(X(51), Y(ty), X(47), Y(ty + 1), '#222129', 2);
      buf.setPx(X(47), Y(ty + 1), '#9ea4b0');
    }
  }

  // Detailed Heavy Bulldozer (~76x44 art px)
  function drawDetailedBulldozer(buf, x, baseY, dir = 1, smokePoints = null) {
    const X = dx => x + dir * dx;
    const Y = dy => baseY + dy;
    const P = pts => pts.map(([dx, dy]) => [X(dx), Y(dy)]);

    buf.fillEllipse(X(4), Y(1), 28, 3.2, '#17110e', 160);

    // High-drive triangular-feel caterpillar tracks
    buf.drawCapsule(X(-20), Y(-5), X(16), Y(-5), 5.2, 5.2, '#17151a');
    buf.drawCapsule(X(-20), Y(-5), X(16), Y(-5), 3.8, 3.8, '#2f2d35');
    for (let tx = -19; tx <= 15; tx += 4) {
      buf.fillRect(X(tx) - 1, Y(-10), 2, 2, '#141217');
      buf.fillRect(X(tx) - 1, Y(-1), 2, 2, '#141217');
    }
    for (const wx of [-18, -9, 0, 9, 15]) {
      buf.fillCircle(X(wx), Y(-5), 2.5, '#54515e');
      buf.setPx(X(wx), Y(-5), '#9693a3');
    }

    // Tapered engine hood & front radiator housing
    buf.fillPoly(P([[-18, -11], [-19, -24], [15, -24], [18, -19], [18, -10], [-16, -10]]), '#1b1716');
    buf.fillPoly(P([[-17, -12], [-18, -23], [14, -23], [17, -19], [17, -11], [-15, -11]]), '#e8a81e');
    buf.fillPoly(P([[-17, -23], [14, -23], [16, -20], [-18, -20]]), '#ffd857');
    buf.fillPoly(P([[-17, -15], [17, -15], [17, -11], [-15, -11]]), '#b57410');
    // Radiator grille slats
    for (let gy = -21; gy <= -14; gy += 2) {
      buf.drawLine(X(14), Y(gy), X(17), Y(gy), '#2a272e', 1);
    }
    // Engine side panel seam & hazard stripe
    buf.fillPoly(P([[-16, -19], [6, -19], [6, -16], [-16, -16]]), '#232026');
    // Exhaust pipe
    buf.fillRect(X(7) - 1, Y(-35), 3, 12, '#2a2730');
    buf.drawLine(X(7), Y(-34), X(7), Y(-24), '#6b6775', 1);
    if (smokePoints) smokePoints.push({ x: X(7), y: Y(-36) });

    // ROPS Armored Roll-Cage Cabin
    buf.fillPoly(P([[-16, -23], [-14, -39], [2, -39], [5, -31], [5, -23]]), '#1a181f');
    buf.fillPoly(P([[-14, -24], [-12, -37], [1, -37], [3.5, -31], [3.5, -24]]), '#3a525e');
    buf.fillPoly(P([[-16, -40], [4, -40], [5, -38], [-16, -38]]), '#ffd44d'); // roof canopy
    // Operator inside cab
    buf.fillCircle(X(-6), Y(-33), 2.3, '#f5c733');
    buf.fillPoly(P([[-9, -25], [-8, -31], [-4, -31], [-3, -25]]), '#282c36');
    buf.drawLine(X(-11), Y(-36), X(-6), Y(-26), '#a8dce8', 1, 150);

    // Push arms + hydraulic tilt cylinder + massive curved steel dozer blade
    buf.drawCapsule(X(4), Y(-9), X(22), Y(-7), 2.4, 2.0, '#1c1816');
    buf.drawCapsule(X(4), Y(-9), X(22), Y(-7), 1.4, 1.2, '#d99518');
    buf.drawLine(X(16), Y(-19), X(24), Y(-15), '#cbd7e0', 2);

    // Concave steel blade
    const bladeOuter = P([[21, -22], [26, -22], [29, -15], [31, -2], [23, -2], [23, -12]]);
    buf.fillPoly(bladeOuter, '#18171c');
    const bladeFace = P([[22, -20], [25, -20], [28, -14], [29, -4], [24, -4], [24, -12]]);
    buf.fillPoly(bladeFace, '#686875');
    buf.drawLine(X(25), Y(-20), X(29), Y(-5), '#a2a4b5', 1); // polished scraped steel edge

    // Pushed mound of fresh churned earth & stones in front of blade
    buf.fillEllipse(X(33), Y(-4), 8, 5, '#593d2b');
    buf.fillEllipse(X(32), Y(-6), 6, 3.5, '#825d40');
    buf.fillCircle(X(36), Y(-3), 2, '#3d2a1f');
    buf.fillCircle(X(30), Y(-7), 1.6, '#a67d58');
  }

  // Detailed Giant Mining Haul Dump Truck (~96x54 art px)
  function drawDetailedDumpTruck(buf, x, baseY, dir = 1, smokePoints = null) {
    const X = dx => x + dir * dx;
    const Y = dy => baseY + dy;
    const P = pts => pts.map(([dx, dy]) => [X(dx), Y(dy)]);

    buf.fillEllipse(X(0), Y(1), 36, 3.8, '#17110e', 165);

    // Giant heavily treaded off-road mining tires (18px diameter!)
    const drawTire = tx => {
      buf.fillCircle(X(tx), Y(-9), 9.2, '#141318');
      buf.fillCircle(X(tx), Y(-9), 7.4, '#292730');
      // Tire tread notches
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        buf.fillRect(X(tx) + Math.cos(ang) * 8.4 - 1, Y(-9) + Math.sin(ang) * 8.4 - 1, 2, 2, '#100f14');
      }
      buf.fillCircle(X(tx), Y(-9), 4.2, '#c98816'); // yellow rim
      buf.fillCircle(X(tx), Y(-9), 2.5, '#f2be2e');
      buf.fillCircle(X(tx), Y(-9), 1.1, '#292730'); // axle hub
    };

    // Steel under-chassis
    buf.fillPoly(P([[-34, -15], [32, -15], [34, -10], [-34, -10]]), '#222028');
    buf.drawLine(X(-32), Y(-14), X(30), Y(-14), '#4d4a57', 1);

    // Mound of excavated multi-tone ore & boulders heaped inside dump bed
    buf.fillEllipse(X(-14), Y(-41), 22, 9, '#4a382e');
    buf.fillEllipse(X(-16), Y(-43), 16, 6, '#6e5546');
    buf.fillEllipse(X(-12), Y(-45), 10, 4, '#8f725c');
    for (const [rx, ry, rr, rc] of [[-24, -41, 3, '#332722'], [-14, -46, 3.2, '#9e8068'], [-5, -42, 2.8, '#544137'], [-20, -44, 2.4, '#7d6352']]) {
      buf.fillCircle(X(rx), Y(ry), rr, rc);
    }

    // Heavy ribbed angular mining dump bed with protective overhang lip
    const bedOuter = P([[-38, -42], [28, -42], [28, -37], [10, -37], [10, -16], [-30, -16], [-38, -28]]);
    buf.fillPoly(bedOuter, '#1b1716');
    const bedInner = P([[-36, -40], [26, -40], [26, -38], [9, -38], [9, -17], [-29, -17], [-36, -28]]);
    buf.fillPoly(bedInner, '#e6a61e');
    // Top sunlit flange & underside shadow
    buf.fillPoly(P([[-36, -40], [26, -40], [26, -38], [-36, -38]]), '#ffe066');
    buf.fillPoly(P([[-33, -22], [9, -22], [9, -17], [-29, -17]]), '#b57410');
    // Structural vertical reinforcement ribs on dump body
    for (let rx = -30; rx <= 2; rx += 8) {
      buf.fillPoly(P([[rx, -38], [rx + 3, -38], [rx + 3, -18], [rx, -18]]), '#bd7b12');
      buf.drawLine(X(rx), Y(-38), X(rx), Y(-18), '#ffda59', 1);
    }

    // Operator cab & radiator front deck
    buf.fillPoly(P([[10, -37], [28, -37], [33, -29], [33, -15], [10, -15]]), '#1b1716');
    buf.fillPoly(P([[11, -36], [27, -36], [32, -29], [32, -16], [11, -16]]), '#e8a81e');
    buf.fillPoly(P([[11, -24], [32, -24], [32, -16], [11, -16]]), '#c48114');
    // Windshield glass + reflection
    buf.fillPoly(P([[16, -34], [26, -34], [30, -28], [16, -28]]), '#37505e');
    buf.drawLine(X(18), Y(-33), X(23), Y(-28), '#a6dbe8', 1);
    // Front access ladder, grill, and glowing headlights
    for (let ly = -23; ly <= -16; ly += 2) buf.drawLine(X(25), Y(ly), X(31), Y(ly), '#2a2730', 1);
    buf.fillRect(X(31) - 1, Y(-20), 3, 3, '#fff099');
    buf.fillCircle(X(33), Y(-19), 4, '#ffe880', 40);
    // Twin vertical exhaust stack behind cab
    buf.fillRect(X(10) - 1, Y(-47), 3, 12, '#33303a');
    buf.drawLine(X(10), Y(-46), X(10), Y(-36), '#7a7787', 1);
    if (smokePoints) smokePoints.push({ x: X(10), y: Y(-48) });

    // Tires drawn over lower axle for realistic wheel arches
    drawTire(-21);
    drawTire(18);
  }

  // =========================================================================
  // HIGH-DETAIL PIXEL MINING BUILDINGS & INDUSTRIAL STRUCTURES
  // =========================================================================

  // Stage 1: Timber & Corrugated-Zinc Site Office / Tool Shed (~74x48 art px)
  function drawSiteShed(buf, x, baseY) {
    // Ground contact shadow
    buf.fillRect(x - 36, baseY - 1, 74, 3, '#17110e', 145);
    // Concrete foundation slab
    buf.fillRect(x - 34, baseY - 4, 68, 4, '#6b6763');
    buf.fillRect(x - 34, baseY - 4, 68, 1, '#96918b');

    // Timber plank walls with realistic horizontal siding & corner posts
    buf.fillRect(x - 32, baseY - 34, 64, 30, '#241914');
    for (let py = baseY - 33; py < baseY - 4; py += 4) {
      buf.fillRect(x - 31, py, 62, 3, ((py >> 2) & 1) ? '#6e4c34' : '#5e402b');
      buf.fillRect(x - 31, py, 62, 1, '#855d40');
    }
    // Corner support timber beams
    for (const px of [x - 32, x - 4, x + 28]) {
      buf.fillRect(px, baseY - 34, 4, 30, '#3b261b');
      buf.fillRect(px + 1, baseY - 34, 1, 30, '#63432e');
    }

    // Open tool bay on right + warm lit office window on left
    buf.fillRect(x - 24, baseY - 26, 14, 11, '#1c1714');
    buf.fillRect(x - 23, baseY - 25, 12, 9, '#f2c86b'); // warm interior light
    buf.fillRect(x - 23, baseY - 25, 12, 4, '#ffea9e');
    buf.fillRect(x - 18, baseY - 25, 2, 9, '#3d281d'); // window muntin
    buf.fillRect(x - 23, baseY - 21, 12, 1, '#3d281d');
    // Fuel barrels & wooden supply crates beside doorway
    buf.fillRect(x + 4, baseY - 16, 9, 12, '#1e1c21');
    buf.fillRect(x + 5, baseY - 15, 7, 10, '#c44028'); // red diesel drum
    buf.fillRect(x + 5, baseY - 12, 7, 2, '#f0c430');
    buf.fillRect(x + 15, baseY - 14, 10, 10, '#291c14');
    buf.fillRect(x + 16, baseY - 13, 8, 8, '#a67a4c'); // crate
    buf.drawLine(x + 16, baseY - 13, x + 23, baseY - 6, '#6e4d2e', 1);

    // Slanted corrugated metal roof with overhang, pixel ribs & rust specks
    const roofPts = [[x - 38, baseY - 33], [x - 34, baseY - 42], [x + 36, baseY - 38], [x + 38, baseY - 32]];
    buf.fillPoly(roofPts, '#22262b');
    const roofInner = [[x - 36, baseY - 34], [x - 33, baseY - 41], [x + 35, baseY - 37], [x + 36, baseY - 33]];
    buf.fillPoly(roofInner, '#5a6670');
    for (let rx = x - 32; rx <= x + 32; rx += 4) {
      buf.drawLine(rx, baseY - 40, rx - 1, baseY - 33, '#7b8a96', 1);
      if ((rx % 12) === 0) buf.fillRect(rx, baseY - 36, 2, 2, '#8c5335'); // subtle rust
    }
    // Warm hanging work lamp under eaves
    buf.fillCircle(x + 12, baseY - 31, 2, '#fff2a6');
    buf.fillCircle(x + 12, baseY - 28, 10, '#ffd86b', 34);
  }

  // Stage 2: Timber & Ore Sorting Gantry Station (~92x62 art px)
  function drawSortingStation(buf, x, baseY) {
    // Steel support stilts & diagonal cross-bracing
    for (const sx of [x - 36, x - 12, x + 12, x + 36]) {
      buf.fillRect(sx - 2, baseY - 32, 4, 32, '#28252b');
      buf.fillRect(sx - 1, baseY - 32, 1, 32, '#5a5661');
    }
    buf.drawLine(x - 34, baseY - 4, x - 14, baseY - 28, '#38343d', 2);
    buf.drawLine(x - 14, baseY - 4, x - 34, baseY - 28, '#38343d', 2);
    buf.drawLine(x + 14, baseY - 4, x + 34, baseY - 28, '#38343d', 2);

    // Elevated deck platform & safety handrail
    buf.fillRect(x - 42, baseY - 33, 84, 5, '#2b2528');
    buf.fillRect(x - 41, baseY - 32, 82, 3, '#6e543e');
    // Yellow-black hazard safety beam
    buf.fillRect(x - 42, baseY - 30, 84, 2, '#e3ad22');
    for (let hx = x - 40; hx <= x + 38; hx += 8) buf.fillRect(hx, baseY - 30, 4, 2, '#1e1b21');
    // Guardrail posts
    buf.drawLine(x - 41, baseY - 40, x + 41, baseY - 40, '#d9a420', 1);
    for (let rx = x - 40; rx <= x + 40; rx += 10) buf.fillRect(rx, baseY - 40, 1, 7, '#a87d19');

    // Corrugated metal control cabin on upper deck
    buf.fillRect(x - 28, baseY - 58, 38, 25, '#201e24');
    buf.fillRect(x - 27, baseY - 57, 36, 24, '#4f575e');
    for (let cx = x - 25; cx < x + 8; cx += 3) buf.drawLine(cx, baseY - 57, cx, baseY - 34, '#636c75', 1);
    // Warm glowing control room windows
    buf.fillRect(x - 22, baseY - 52, 26, 9, '#1f1c21');
    buf.fillRect(x - 21, baseY - 51, 24, 7, '#f5cc6c');
    buf.fillRect(x - 10, baseY - 51, 2, 7, '#2d2a33');
    // Sloped roof + radio mast
    buf.fillPoly([[x - 32, baseY - 57], [x - 28, baseY - 62], [x + 13, baseY - 60], [x + 14, baseY - 57]], '#363b42');
    buf.drawLine(x + 4, baseY - 61, x + 4, baseY - 72, '#787d85', 1);
    buf.setPx(x + 4, baseY - 72, '#ff4d38');

    // Ore/timber hopper chute on right side of gantry
    buf.fillPoly([[x + 14, baseY - 52], [x + 38, baseY - 52], [x + 32, baseY - 33], [x + 20, baseY - 33]], '#262329');
    buf.fillPoly([[x + 16, baseY - 50], [x + 36, baseY - 50], [x + 31, baseY - 34], [21 + x, baseY - 34]], '#574e4a');
    buf.fillEllipse(x + 26, baseY - 52, 10, 3, '#7d624c'); // heaped dirt/ore
  }

  // Stage 3: Massive Industrial Ore Crusher, Silos & Conveyor Plant (~130x98 art px)
  function drawIndustrialPlant(buf, x, baseY, smokePoints = null) {
    // 1. Twin Riveted Cylindrical Ore Silos on left
    for (const sx of [x - 48, x - 28]) {
      buf.fillRect(sx - 9, baseY - 66, 18, 66, '#1f1b1f');
      buf.fillRect(sx - 8, baseY - 65, 16, 65, '#4c454a');
      buf.fillRect(sx - 7, baseY - 65, 4, 65, '#6b6266'); // cylindrical highlight
      buf.fillRect(sx + 4, baseY - 65, 4, 65, '#332d31'); // cylindrical shadow
      // Riveted steel bands & rust streaks
      for (let by = baseY - 58; by < baseY - 6; by += 12) {
        buf.fillRect(sx - 8, by, 16, 2, '#2d282c');
        buf.setPx(sx - 4, by + 2, '#7a452b');
      }
      // Conical silo dome cap
      buf.fillPoly([[sx - 10, baseY - 65], [sx, baseY - 74], [sx + 10, baseY - 65]], '#3a3438');
      buf.drawLine(sx - 9, baseY - 65, sx, baseY - 73, '#786e73', 1);
    }

    // 2. Main Multi-Tier Corrugated Crusher Hall
    buf.fillRect(x - 16, baseY - 62, 54, 62, '#1c181b');
    buf.fillRect(x - 15, baseY - 61, 52, 61, '#3d363b');
    for (let cx = x - 14; cx < x + 36; cx += 3) {
      buf.drawLine(cx, baseY - 61, cx, baseY - 1, '#4c444a', 1);
    }
    // Weathered rust patches on siding
    buf.fillRect(x - 12, baseY - 22, 16, 8, '#5e3929', 150);
    buf.fillRect(x + 14, baseY - 40, 14, 10, '#5e3929', 130);

    // Sawtooth industrial factory roof
    for (let i = 0; i < 3; i++) {
      const rx = x - 16 + i * 18;
      buf.fillPoly([[rx, baseY - 62], [rx + 18, baseY - 72], [rx + 18, baseY - 62]], '#2b262a');
      buf.drawLine(rx, baseY - 62, rx + 18, baseY - 72, '#695f63', 1);
    }

    // Glowing amber industrial windows & bay arch
    for (const wx of [x - 8, x + 6, x + 20]) {
      buf.fillRect(wx, baseY - 50, 9, 10, '#171316');
      buf.fillRect(wx + 1, baseY - 49, 7, 8, '#e89d42');
      buf.fillRect(wx + 1, baseY - 49, 7, 3, '#ffd778');
      buf.fillRect(wx + 4, baseY - 49, 1, 8, '#292226');
    }
    // Dark loading bay opening + glowing overhead floodlight
    buf.fillRect(x - 2, baseY - 24, 24, 24, '#141013');
    buf.fillRect(x - 4, baseY - 26, 28, 3, '#d99e20');
    for (let hx = x - 3; hx < x + 23; hx += 6) buf.fillRect(hx, baseY - 26, 3, 3, '#1a171c');
    buf.fillCircle(x + 10, baseY - 29, 2, '#fff0a6');
    buf.fillCircle(x + 10, baseY - 22, 14, '#ffbe55', 34);

    // 3. Tall Industrial Smokestacks with Red-White Warning Bands
    for (const [cx, ch] of [[x - 8, 96], [x + 26, 86]]) {
      buf.fillRect(cx - 4, baseY - ch, 9, ch - 62, '#1d191c');
      buf.fillRect(cx - 3, baseY - ch + 1, 7, ch - 63, '#4a4347');
      buf.fillRect(cx - 3, baseY - ch + 1, 2, ch - 63, '#6e6469');
      // Red/white safety stripes near stack top
      buf.fillRect(cx - 3, baseY - ch + 4, 7, 3, '#b83c2c');
      buf.fillRect(cx - 3, baseY - ch + 7, 7, 3, '#cfcac4');
      buf.fillRect(cx - 3, baseY - ch + 10, 7, 3, '#b83c2c');
      buf.fillRect(cx - 5, baseY - ch, 11, 2, '#292428');
      if (smokePoints) smokePoints.push({ x: cx, y: baseY - ch - 2 });
    }

    // 4. Inclined Steel-Truss Conveyor Bridge leading down right into an ore pile
    const c0 = [x + 34, baseY - 48];
    const c1 = [x + 82, baseY - 14];
    buf.drawCapsule(c0[0], c0[1], c1[0], c1[1], 4.2, 4.2, '#1e1a1e');
    buf.drawCapsule(c0[0], c0[1], c1[0], c1[1], 2.8, 2.8, '#4d464a');
    buf.drawLine(c0[0], c0[1] - 3, c1[0], c1[1] - 3, '#7a7073', 1);
    // Conveyor support trestles
    for (const t of [0.35, 0.72]) {
      const tx = Math.round(c0[0] + (c1[0] - c0[0]) * t);
      const ty = Math.round(c0[1] + (c1[1] - c0[1]) * t);
      buf.fillRect(tx - 1, ty, 3, baseY - ty, '#262126');
      buf.drawLine(tx - 6, baseY, tx, ty + 4, '#362f34', 1);
      buf.drawLine(tx + 6, baseY, tx, ty + 4, '#362f34', 1);
    }
    // Massive excavated ore spoil heap under conveyor chute
    buf.fillEllipse(x + 84, baseY - 5, 18, 11, '#3d312d');
    buf.fillEllipse(x + 81, baseY - 7, 13, 7, '#594840');
    buf.fillEllipse(x + 79, baseY - 9, 7, 4, '#755f52');
  }

  // =========================================================================
  // HIGH-DETAIL PIXEL MINING WORKERS (~28px tall, articulated & expressive!)
  // =========================================================================

  function drawDetailedWorker(buf, x, baseY, pose = 0, dir = 1) {
    const X = dx => x + dir * dx;
    const Y = dy => baseY + dy;

    // Ground contact shadow
    buf.fillEllipse(X(0), Y(1), 8, 2.2, '#18110e', 145);

    // Heavy steel-toe boots & shaded work trousers
    const stride = (pose === 2) ? 2 : 0;
    // Back leg
    buf.fillRect(X(-3 - stride) - 2, Y(-11), 5, 9, '#191b24');
    buf.fillRect(X(-3 - stride) - 1, Y(-10), 3, 7, '#2c3242');
    buf.fillRect(X(-4 - stride) - 1, Y(-3), 6, 3, '#171414'); // boot
    // Front leg
    buf.fillRect(X(2 + stride) - 2, Y(-11), 5, 9, '#191b24');
    buf.fillRect(X(2 + stride) - 1, Y(-10), 3, 7, '#3c455c');
    buf.fillRect(X(2 + stride) - 1, Y(-3), 6, 3, '#211c19');
    buf.setPx(X(5 + stride), Y(-2), '#4f4640'); // boot toe shine

    // Torso: dark work shirt + bright orange high-vis safety vest + reflective yellow straps
    buf.fillRect(X(-5), Y(-20), 10, 10, '#18151a'); // outline
    buf.fillRect(X(-4), Y(-19), 8, 8, '#d95818'); // orange vest
    buf.fillRect(X(-4), Y(-19), 3, 8, '#f57825'); // lit side
    buf.fillRect(X(-4), Y(-14), 8, 2, '#e3f55b'); // horizontal reflective stripe
    buf.fillRect(X(-3), Y(-19), 1, 7, '#e3f55b'); // left vertical strap
    buf.fillRect(X(2), Y(-19), 1, 7, '#e3f55b'); // right vertical strap
    // Dark utility belt
    buf.fillRect(X(-4), Y(-11), 8, 2, '#241e1d');
    buf.setPx(X(0), Y(-11), '#b8963e'); // buckle

    // Head: shaded face with crisp eye pixel & rounded yellow hard hat with visor!
    buf.fillEllipse(X(0), Y(-23.5), 4.2, 4.0, '#18151a');
    buf.fillEllipse(X(0), Y(-23.5), 3.3, 3.2, '#f2be8e');
    buf.fillRect(X(-3), Y(-24), 2, 3, '#d6996b'); // cheek shade
    buf.setPx(X(2), Y(-24), '#1a171f'); // eye
    // Rounded Yellow Safety Helmet
    buf.fillEllipse(X(0), Y(-27), 5.2, 3.4, '#18151a');
    buf.fillEllipse(X(0), Y(-27), 4.3, 2.6, '#f5c52b');
    buf.fillEllipse(X(-1), Y(-28), 2.6, 1.3, '#fff08c'); // specular dome shine
    // Helmet brim pointing forward
    buf.drawLine(X(-5), Y(-25.5), X(6), Y(-25.5), '#18151a', 2);
    buf.drawLine(X(-4), Y(-25.5), X(5), Y(-25.5), '#f5c52b', 1);

    // Articulated arms & props based on pose!
    if (pose === 0) {
      // Pose 0: Holding a detailed pixel shovel resting on the ground
      buf.drawCapsule(X(2), Y(-18), X(6), Y(-13), 1.8, 1.6, '#1b1a22');
      buf.drawCapsule(X(2), Y(-18), X(6), Y(-13), 1.0, 0.9, '#394359'); // sleeve
      buf.fillCircle(X(6), Y(-13), 1.6, '#f2be8e'); // gloved/skin hand
      buf.drawLine(X(6), Y(-22), X(9), Y(-2), '#261812', 2);
      buf.drawLine(X(6), Y(-22), X(9), Y(-2), '#b07e4c', 1);
      buf.fillRect(X(8) - 1, Y(-5), 4, 5, '#7e8994'); // steel spade
      buf.setPx(X(9), Y(-4), '#c4cfd9');
    } else if (pose === 1) {
      // Pose 1: Carrying a pickaxe (beliung) over shoulder
      buf.drawCapsule(X(1), Y(-18), X(5), Y(-19), 1.8, 1.5, '#1b1a22');
      buf.drawCapsule(X(1), Y(-18), X(5), Y(-19), 1.0, 0.9, '#394359');
      buf.drawLine(X(-7), Y(-25), X(9), Y(-16), '#261812', 2);
      buf.drawLine(X(-7), Y(-25), X(9), Y(-16), '#b8834d', 1);
      buf.drawLine(X(-10), Y(-21), X(-4), Y(-29), '#202229', 2);
      buf.drawLine(X(-10), Y(-21), X(-4), Y(-29), '#9aa7b5', 1);
    } else if (pose === 2) {
      // Pose 2: Pushing a loaded pixel wheelbarrow!
      buf.drawCapsule(X(2), Y(-17), X(8), Y(-12), 1.8, 1.5, '#1b1a22');
      buf.drawCapsule(X(2), Y(-17), X(8), Y(-12), 1.0, 0.9, '#394359');
      // Wheelbarrow handles, steel tub, dirt load & front wheel
      buf.drawLine(X(7), Y(-12), X(22), Y(-6), '#29262e', 2);
      buf.fillPoly([[X(11), Y(-14)], [X(25), Y(-14)], [X(22), Y(-7)], [X(13), Y(-7)]], '#1e2026');
      buf.fillPoly([[X(12), Y(-13)], [X(24), Y(-13)], [X(21), Y(-8)], [X(14), Y(-8)]], '#4c6d85');
      buf.fillEllipse(X(18), Y(-14), 5.5, 2.8, '#7a593f'); // dirt mound
      buf.fillEllipse(X(17), Y(-15), 3.5, 1.8, '#a67d58');
      buf.fillCircle(X(24), Y(-4), 3.5, '#18161c');
      buf.fillCircle(X(24), Y(-4), 1.8, '#8b919c');
      buf.drawLine(X(13), Y(-7), X(12), Y(0), '#2b2830', 1); // stand leg
    } else {
      // Pose 3: Supervisor checking clipboard / pointing at machinery
      buf.drawCapsule(X(2), Y(-17), X(7), Y(-15), 1.7, 1.4, '#1b1a22');
      buf.drawCapsule(X(2), Y(-17), X(7), Y(-15), 1.0, 0.8, '#394359');
      buf.fillRect(X(6), Y(-19), 5, 6, '#3b2619'); // clipboard
      buf.fillRect(X(7), Y(-18), 3, 4, '#f5f2e4'); // checklist paper
    }
  }

  // =========================================================================
  // 3 PROGRESSIVE MINING STAGE BUILDERS (PX = 1, 640 / 768 WIDE SEAMLESS)
  // =========================================================================

  const SKY_PAD_TOP = 140; // Extended seamless upper sky for wide chase view & dynamic jump camera

  function buildMiningSky(stage) {
    const w = 640;
    const h = GROUND_PX + SKY_PAD_TOP;
    const p = SKY_PAD_TOP;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(3100 + stage * 17);

    if (stage === 1) {
      // Seamless upper sky -> fresh morning sky with subtle warm dust horizon
      ditherBand(buf, 0, 75, '#599ca0', '#67a9a8');
      ditherBand(buf, 75, p, '#67a9a8', '#74b5b0');
      ditherBand(buf, p, p + 38, '#74b5b0', '#8dc5bc');
      ditherBand(buf, p + 38, p + 80, '#8dc5bc', '#a9d5c2');
      ditherBand(buf, p + 80, p + 128, '#a9d5c2', '#c6e2c6');
      ditherBand(buf, p + 128, p + 182, '#c6e2c6', '#dde8cb');
      ditherBand(buf, p + 182, h, '#dde8cb', '#ecebd0');
    } else if (stage === 2) {
      // Seamless upper sky -> warm dusty ochre-amber logging atmosphere
      ditherBand(buf, 0, 75, '#536569', '#607376');
      ditherBand(buf, 75, p, '#607376', '#6e8082');
      ditherBand(buf, p, p + 38, '#6e8082', '#869590');
      ditherBand(buf, p + 38, p + 80, '#869590', '#a3ac99');
      ditherBand(buf, p + 80, p + 130, '#a3ac99', '#bfbca0');
      ditherBand(buf, p + 130, p + 184, '#bfbca0', '#d6c8a6');
      ditherBand(buf, p + 184, h, '#d6c8a6', '#e3d2ac');
    } else {
      // Seamless upper polluted smog -> heavy industrial haze
      ditherBand(buf, 0, 72, '#1d1a1f', '#242025');
      ditherBand(buf, 72, p, '#242025', '#2c282c');
      ditherBand(buf, p, p + 36, '#2c282c', '#3d373b');
      ditherBand(buf, p + 36, p + 78, '#3d373b', '#544a49');
      ditherBand(buf, p + 78, p + 126, '#544a49', '#6e5c54');
      ditherBand(buf, p + 126, p + 180, '#6e5c54', '#8a7060');
      ditherBand(buf, p + 180, h, '#8a7060', '#a6866d');
    }

    // Layered soft pixel cumulus clouds / industrial smog banks (both standard & high-altitude bands!)
    const cloudCols = stage === 1
      ? ['#bedbcc', '#dfeee0', '#f6faee']
      : stage === 2
        ? ['#9c988a', '#bbb5a1', '#d8cfb6']
        : ['#322c30', '#484042', '#665855'];
    const highCloudCols = stage === 1
      ? ['#9ac4bc', '#b8dad0', '#d6ece2']
      : stage === 2
        ? ['#78817c', '#8f968d', '#aaa899']
        : ['#252126', '#332d31', '#453d40'];

    const drawCloudBank = (list, cols) => {
      for (const c of list) {
        for (let i = 0; i < 7; i++) {
          const px = c.x + (i - 3) * (c.rx * 0.28) + (rng() - 0.5) * 8;
          const py = c.y - Math.abs(i - 3) * 1.6 + (rng() - 0.5) * 4;
          const prx = c.rx * (0.42 - Math.abs(i - 3) * 0.045);
          const pry = c.ry * (0.88 - Math.abs(i - 3) * 0.1);
          buf.fillEllipse(px, py + 4, prx, pry, cols[0]);
          buf.fillEllipse(px, py, prx * 0.94, pry * 0.88, cols[1]);
          buf.fillEllipse(px - 2, py - 3, prx * 0.72, pry * 0.54, cols[2]);
        }
      }
    };

    // High-altitude clouds visible cleanly in wide chase view & mid-jump
    drawCloudBank([
      { x: 140, y: p - 44, rx: 66, ry: 13 },
      { x: 340, y: p - 62, rx: 74, ry: 15 },
      { x: 520, y: p - 36, rx: 62, ry: 13 }
    ], highCloudCols);

    // Main lower cloud / smog layer
    drawCloudBank([
      { x: 64, y: p + 58, rx: 56, ry: 14 },
      { x: 224, y: p + 44, rx: 68, ry: 16 },
      { x: 396, y: p + 68, rx: 60, ry: 14 },
      { x: 556, y: p + 50, rx: 64, ry: 16 }
    ], cloudCols);

    return buf.toCanvas();
  }

  function buildMiningFarHills(stage) {
    const w = 640;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(3200 + stage * 19);

    const h1 = new Float32Array(w);
    const h2 = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      h1[x] = 122 + Math.sin(t) * 18 + Math.sin(t * 2 + 1.1) * 10 + Math.cos(t * 3 - 0.4) * 6;
      h2[x] = 154 + Math.sin(t * 2 + 2.2) * 12 + Math.cos(t * 3 + 0.5) * 8 + Math.sin(t * 5) * 3;
    }

    if (stage === 1) {
      // Misty lush forested mountain range with first small cleared earth patches
      for (let x = 0; x < w; x++) {
        const top = Math.round(h1[x]);
        for (let y = top; y < h; y++) {
          const depth = y - top;
          const scar = (x > 180 && x < 280 && depth > 14) || (x > 470 && x < 548 && depth > 18);
          const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
          let col = '#5ca182';
          if (scar) col = (depth % 8 < 2) ? '#7a5c44' : '#967458';
          else if (depth < 4) col = '#7bc09e';
          else if (depth > 34 + bayer * 12) col = '#6eb392';
          buf.setPx(x, y, col);
        }
      }
      for (let x = 0; x < w; x += 10) {
        const r = 5 + rng() * 5;
        buf.fillEllipse(x, h1[x] - 2, r, r * 0.85, '#549678');
        buf.fillEllipse(x - 1, h1[x] - 4, r * 0.65, r * 0.5, '#78bd9b');
      }
      for (let x = 0; x < w; x++) {
        const top = Math.round(h2[x]);
        for (let y = top; y < h; y++) {
          const depth = y - top;
          const scar = (x > 330 && x < 438 && depth > 8);
          buf.setPx(x, y, scar ? ((depth % 7 === 0) ? '#6e4e38' : '#8c6649') : depth < 5 ? '#4c8f6e' : '#3d7d60');
        }
      }
    } else if (stage === 2) {
      // Half-stripped terraced red-clay hills with erosion gullies & retreating green ridge patches
      for (let x = 0; x < w; x++) {
        const top = Math.round(h1[x]);
        for (let y = top; y < h; y++) {
          const depth = y - top;
          const terrace = depth % 12;
          const greenPatch = ((x < 120 || (x > 350 && x < 445)) && depth < 18);
          const gully = Math.sin(x * 0.14 + y * 0.08) > 0.72;
          let col = terrace < 2 ? '#a88464' : terrace === 2 ? '#6e503b' : '#8f6c50';
          if (gully && !greenPatch) col = '#75563f';
          if (greenPatch) col = depth < 4 ? '#6e9670' : '#527a5b';
          buf.setPx(x, y, col);
        }
      }
      for (let x = 0; x < w; x++) {
        const top = Math.round(h2[x]);
        for (let y = top; y < h; y++) {
          const depth = y - top;
          const terrace = depth % 10;
          const rock = Math.sin(x * 0.25 + y * 0.3) > 0.78;
          let col = terrace < 2 ? '#916d50' : terrace === 2 ? '#593e2e' : '#75553e';
          if (rock) col = '#5e4332';
          buf.setPx(x, y, col);
        }
      }
    } else {
      // Stage 3: Towering open-pit stepped quarry benches + distant industrial cranes & conveyors!
      for (let x = 0; x < w; x++) {
        const raw = h1[x];
        const stepped = Math.floor(raw / 12) * 12;
        for (let y = stepped; y < h; y++) {
          const bench = y % 12;
          const strata = Math.sin(x * 0.09 + y * 0.22);
          let col = '#695244';
          if (bench < 2) col = '#91745d'; // flat dusty haul bench
          else if (bench === 2 || bench === 3) col = '#42322b'; // cliff shadow ledge
          else if (strata > 0.55) col = '#7a5e4d'; // iron-rich rock vein
          else if (strata < -0.55) col = '#523f37';
          buf.setPx(x, y, col);
        }
      }
      // Distant industrial skyline: cranes, lattice towers, distant smoke chimneys
      for (const tx of [96, 268, 444, 584]) {
        const base = Math.floor(h1[tx] / 12) * 12 + 8;
        const th = 32 + Math.floor(rng() * 14);
        buf.fillRect(tx - 5, base - th, 2, th, '#362c30');
        buf.fillRect(tx + 4, base - th, 2, th, '#362c30');
        for (let ty = base - th + 6; ty < base; ty += 8) {
          buf.drawLine(tx - 4, ty, tx + 4, ty - 6, '#362c30', 1);
          buf.drawLine(tx + 4, ty, tx - 4, ty - 6, '#362c30', 1);
        }
        buf.fillRect(tx - 16, base - th, 36, 3, '#362c30');
        buf.fillRect(tx + 14, base - th - 14, 5, 16, '#403538');
      }
      // Closer jagged rocky spoil ridges
      for (let x = 0; x < w; x++) {
        const top = Math.round(h2[x] + Math.sin((x / w) * Math.PI * 10) * 6);
        for (let y = top; y < h; y++) {
          const b = (y - top) % 10;
          const crack = Math.sin(x * 0.18 - y * 0.26) > 0.72;
          buf.setPx(x, y, b < 2 ? '#634d43' : b === 2 ? '#362927' : crack ? '#3d2f2d' : '#4d3b35');
        }
      }
    }

    return buf.toCanvas();
  }

  function buildMiningMidBack(stage) {
    const w = 640;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(3300 + stage * 23);

    const lushMid = ['#1d4c3b', '#276347', '#3a8252', '#5ea85c', '#8fd16c'];
    const dryMid = ['#274032', '#39573d', '#4f7047', '#749456', '#9eb56c'];

    // Background slope behind mid-back structures
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const floorY = Math.round(206 + Math.sin(t * 2 + 0.5) * 5);
      for (let y = floorY; y < h; y++) {
        const dy = y - floorY;
        const grain = Math.sin(x * 0.22 + y * 0.35);
        if (stage === 1) {
          buf.setPx(x, y, dy < 5 ? '#6d9452' : dy < 16 ? (grain > 0.3 ? '#755c44' : '#634e3b') : '#4d3c2e');
        } else if (stage === 2) {
          buf.setPx(x, y, dy < 5 ? '#a37b54' : dy < 16 ? (grain > 0.2 ? '#876345' : '#73533a') : '#593f2d');
        } else {
          buf.setPx(x, y, dy < 5 ? '#6b574d' : dy < 16 ? (grain > 0.3 ? '#52413c' : '#453733') : '#302625');
        }
      }
    }

    if (stage === 1) {
      // Fairly lush mid-back forest trees with 2 fresh clearing openings
      for (let i = 0; i < 12; i++) {
        if (i === 4 || i === 9) continue;
        const tx = Math.round((i / 12) * w + (rng() - 0.5) * 20);
        drawDetailedTree(buf, tx, 218, 8 + Math.floor(rng() * 5), (rng() - 0.5) * 6, 36 + Math.floor(rng() * 34), 26 + rng() * 14, 18 + rng() * 9, lushMid, rng, true);
      }
      // Small site timber shed & freshly cut stumps in the cleared openings
      drawSiteShed(buf, 228, 218);
      drawDetailedStump(buf, 182, 218, 12, 9);
      drawDetailedStump(buf, 492, 218, 13, 10);
      drawDetailedLogPile(buf, 524, 219, 2, 28, rng);
    } else if (stage === 2) {
      // Sparse remaining trees (only 4 left) + sorting gantry station + mounds + stumps
      for (const tx of [54, 248, 424, 582]) {
        drawDetailedTree(buf, tx, 218, 8, (rng() - 0.5) * 5, 48 + Math.floor(rng() * 24), 22 + rng() * 8, 16 + rng() * 6, dryMid, rng, false);
      }
      for (let x = 24; x < w; x += 44) {
        drawDetailedStump(buf, x, 218 + Math.floor(rng() * 4), 11, 8);
      }
      for (const mx of [152, 342, 514]) {
        buf.fillEllipse(mx, 216, 36, 17, '#78583e');
        buf.fillEllipse(mx - 6, 212, 24, 11, '#997452');
        buf.fillEllipse(mx - 10, 209, 12, 5, '#b38d66');
      }
      drawSortingStation(buf, 338, 218);
      drawSiteShed(buf, 148, 218);
    } else {
      // Stage 3: Severe open-pit industrial complex — massive ore crushers, conveyors, spoil heaps, dead snags
      for (const mx of [88, 260, 444, 594]) {
        buf.fillEllipse(mx, 216, 48, 24, '#473935');
        buf.fillEllipse(mx - 8, 211, 32, 15, '#665249');
        buf.fillEllipse(mx - 12, 207, 16, 7, '#7d6659');
      }
      drawIndustrialPlant(buf, 174, 218);
      drawIndustrialPlant(buf, 496, 218);
      for (const sx of [30, 312, 386, 616]) {
        drawDetailedStump(buf, sx, 219, 12, 11);
      }
    }

    return buf.toCanvas();
  }

  function buildMiningHero(stage) {
    const w = 768;
    const h = GROUND_PX;
    const buf = new PixelBuffer(w, h);
    const rng = createRng(3400 + stage * 29);
    const smokePoints = [];

    const heroGreen = ['#113022', '#1d4c31', '#2f733b', '#57a842', '#9be055'];
    const heroBright = ['#153827', '#235935', '#3c8740', '#70bf46', '#c2ef66'];
    const heroDry = ['#1f3827', '#325233', '#4d733e', '#789c4e', '#adc464'];

    // Subtle diagonal sunlit / dusty atmosphere shafts (matching forest-bg.js volumetric light style!)
    const shaftCol = stage === 1 ? '#ecffb0' : stage === 2 ? '#ffe5a8' : '#b89476';
    const shaftAlpha = stage === 1 ? 22 : stage === 2 ? 18 : 16;
    for (const beam of [{ x: 90, w: 28 }, { x: 260, w: 38 }, { x: 450, w: 32 }, { x: 640, w: 34 }]) {
      for (let y = 20; y < GROUND_PX - 6; y++) {
        const fade = Math.sin(((y - 20) / (GROUND_PX - 26)) * Math.PI);
        const shift = (y - 20) * 0.4;
        for (let dx = 0; dx < beam.w; dx++) {
          const edge = Math.min(dx, beam.w - 1 - dx) / (beam.w * 0.35);
          const ea = Math.min(1, edge);
          const a = Math.round(shaftAlpha * fade * ea);
          if (a > 2) {
            const bayer = (BAYER4[y & 3][(Math.floor(beam.x + shift + dx)) & 3] + 0.5) / 16;
            if (ea > 0.6 || bayer < ea) buf.setPx(beam.x + shift + dx, y, shaftCol, a);
          }
        }
      }
    }

    // Textured ground verge right behind the playable trail (y = 228..250)
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const top = Math.round(229 + Math.sin(t * 3) * 2.5 + Math.cos(t * 7) * 1.2);
      for (let y = top; y < h; y++) {
        const tex = Math.sin(x * 0.35 + y * 0.7) + Math.cos(x * 0.14 - y * 0.4);
        if (stage === 1) {
          const grassPatch = Math.sin(t * 4 + 0.3) > -0.05;
          if (grassPatch) {
            buf.setPx(x, y, y <= top + 1 ? '#8cd14b' : y < top + 7 ? (tex > 0.4 ? '#5ea842' : '#3d7d3c') : '#295c33');
          } else {
            buf.setPx(x, y, y <= top + 1 ? '#a37a54' : y < top + 7 ? (tex > 0.3 ? '#805c3e' : '#6b4b34') : '#4f3727');
          }
        } else if (stage === 2) {
          buf.setPx(x, y, y <= top + 1 ? '#b5885b' : y < top + 7 ? (tex > 0.3 ? '#8f6744' : '#785438') : '#543a28');
        } else {
          // Dark rocky churned mine floor with oily puddles reflecting industrial sky
          const puddle = (x > 276 && x < 352) || (x > 630 && x < 704);
          if (puddle && y > top + 5 && y < top + 14) {
            buf.setPx(x, y, ((x + y) % 9 === 0) ? '#8f725c' : '#2c3036');
          } else {
            buf.setPx(x, y, y <= top + 1 ? '#705b50' : y < top + 7 ? (tex > 0.3 ? '#52423c' : '#423430') : '#2e2423');
          }
        }
      }
    }

    if (stage === 1) {
      // STAGE 1: Still fairly lush rainforest trees + freshly cut log piles + 2 heavy machines + active workers
      for (const t of [
        { x: 48, w: 22, lean: -3, cy: 32, rx: 62, ry: 34, pal: heroBright },
        { x: 212, w: 18, lean: 3, cy: 40, rx: 52, ry: 29, pal: heroGreen },
        { x: 424, w: 24, lean: 2, cy: 30, rx: 66, ry: 35, pal: heroBright },
        { x: 608, w: 20, lean: -2, cy: 36, rx: 56, ry: 31, pal: heroGreen }
      ]) {
        drawDetailedTree(buf, t.x, 242, t.w, t.lean, t.cy, t.rx, t.ry, t.pal, rng, true);
      }
      // Partial lush overhanging canopy above surviving tree groups
      for (const cx of [36, 102, 212, 420, 488, 608, 680]) {
        drawLeafCluster(buf, cx, 12, 44, 21, cx % 2 === 0 ? heroGreen : heroBright, rng, 0.92);
      }
      // Foreground lush bushes & ferns near remaining trees
      for (const bx of [22, 86, 404, 588]) {
        drawLeafCluster(buf, bx, 244, 24, 11, heroGreen, rng, 0.9);
      }

      // Fresh stumps & newly felled stacked log piles
      drawDetailedStump(buf, 138, 242, 16, 12);
      drawDetailedLogPile(buf, 330, 244, 3, 44, rng);
      drawDetailedStump(buf, 518, 242, 15, 11);
      drawDetailedLogPile(buf, 724, 244, 2, 38, rng);

      // Detailed heavy machinery starting to clear the forest
      drawDetailedExcavator(buf, 294, 242, 1, 1.0, smokePoints);
      drawDetailedBulldozer(buf, 556, 242, -1, smokePoints);

      // Detailed mining workers in yellow hardhats & orange safety vests
      drawDetailedWorker(buf, 172, 244, 0, 1);
      drawDetailedWorker(buf, 378, 244, 2, -1);
      drawDetailedWorker(buf, 668, 244, 3, -1);
    } else if (stage === 2) {
      // STAGE 2: Trees becoming sparse, MANY stacked felled log piles, MORE heavy machinery & active workers
      for (const t of [
        { x: 72, w: 18, lean: -2, cy: 44, rx: 44, ry: 25 },
        { x: 456, w: 16, lean: 2, cy: 48, rx: 40, ry: 23 }
      ]) {
        drawDetailedTree(buf, t.x, 241, t.w, t.lean, t.cy, t.rx, t.ry, heroDry, rng, false);
      }
      for (const sx of [20, 148, 304, 400, 532, 684]) {
        drawDetailedStump(buf, sx, 242, 14, 11);
      }
      // Abundant stacked felled log piles!
      drawDetailedLogPile(buf, 132, 244, 4, 48, rng);
      drawDetailedLogPile(buf, 282, 244, 3, 44, rng);
      drawDetailedLogPile(buf, 514, 244, 4, 52, rng);
      drawDetailedLogPile(buf, 736, 244, 3, 44, rng);

      // More heavy machinery working across the site
      drawDetailedExcavator(buf, 204, 242, 1, 1.0, smokePoints);
      drawDetailedDumpTruck(buf, 368, 242, -1, smokePoints);
      drawDetailedBulldozer(buf, 588, 242, 1, smokePoints);
      drawDetailedExcavator(buf, 666, 242, -1, 0.9, smokePoints);

      // Active mining & logging workers
      drawDetailedWorker(buf, 96, 244, 1, 1);
      drawDetailedWorker(buf, 316, 244, 2, 1);
      drawDetailedWorker(buf, 464, 244, 3, -1);
      drawDetailedWorker(buf, 628, 244, 0, -1);
    } else {
      // STAGE 3: Severe industrial exploitation — massive crusher/drill towers, dense machinery, dark smoke!
      drawIndustrialPlant(buf, 242, 242, smokePoints);
      drawSortingStation(buf, 616, 242);

      // Excavated rubble & rocky ore mounds
      for (const mx of [44, 348, 520, 732]) {
        buf.fillEllipse(mx, 240, 34, 16, '#4d3e37');
        buf.fillEllipse(mx - 6, 236, 22, 10, '#6b564b');
        buf.fillCircle(mx - 12, 237, 4, '#2e2524');
        buf.fillCircle(mx + 8, 234, 3.5, '#3b302e');
      }

      // Dead broken stumps in the scarred wasteland
      drawDetailedStump(buf, 14, 242, 12, 10);
      drawDetailedStump(buf, 396, 242, 11, 9);

      // Dense lineup of heavy mining machinery belching exhaust smoke
      drawDetailedExcavator(buf, 114, 242, 1, 1.04, smokePoints);
      drawDetailedDumpTruck(buf, 294, 242, 1, smokePoints);
      drawDetailedBulldozer(buf, 448, 242, -1, smokePoints);
      drawDetailedExcavator(buf, 572, 242, -1, 1.0, smokePoints);
      drawDetailedDumpTruck(buf, 704, 242, -1, smokePoints);

      // Yellow-black mining safety barricades
      for (const bx of [196, 494]) {
        buf.fillRect(bx, 231, 3, 13, '#332d33');
        buf.fillRect(bx + 24, 231, 3, 13, '#332d33');
        buf.fillRect(bx - 2, 231, 31, 6, '#e8b525');
        for (let sx = 0; sx < 28; sx += 8) buf.fillPoly([[bx + sx, 231], [bx + sx + 4, 231], [bx + sx + 2, 237], [bx + sx - 2, 237]], '#1c191f');
      }

      // Workers in the heavy quarry smog
      drawDetailedWorker(buf, 186, 244, 0, 1);
      drawDetailedWorker(buf, 376, 244, 2, -1);
      drawDetailedWorker(buf, 532, 244, 3, 1);
      drawDetailedWorker(buf, 658, 244, 1, -1);
    }

    return { canvas: buf.toCanvas(), smokePoints };
  }

  function buildMiningGround(stage) {
    const w = 256;
    const h = ART_H - GROUND_PX; // 50
    const buf = new PixelBuffer(w, h);
    const rng = createRng(3600 + stage * 31);

    const strata = stage === 1
      ? ['#473427', '#3a2a20', '#2d2019', '#211713']
      : stage === 2
        ? ['#573a27', '#472f20', '#362319', '#261812']
        : ['#3b302d', '#2e2524', '#221b1b', '#171213'];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const bayer = (BAYER4[y & 3][x & 3] + 0.5) / 16;
        const wave = Math.sin(x * 0.08 + y * 0.12) * 1.5;
        let col = strata[0];
        if (y > 32 + bayer * 6 + wave) col = strata[3];
        else if (y > 20 + bayer * 6 + wave) col = strata[2];
        else if (y > 10 + bayer * 4 + wave) col = strata[1];
        buf.setPx(x, y, col);
      }
    }

    // Finely textured pebbles, rock strata, wood chips & dark crevices
    for (let i = 0; i < 240; i++) {
      const px = Math.floor(rng() * w);
      const py = 9 + Math.floor(rng() * (h - 11));
      const k = rng();
      if (k < 0.42) {
        const rw = 2 + Math.floor(rng() * 3);
        const rh = 1 + Math.floor(rng() * 2);
        buf.fillRect(px, py, rw, rh, stage === 3 ? '#5e524e' : '#735743');
        buf.setPx(px, py, stage === 3 ? '#7d6f6a' : '#94745b');
      } else if (k < 0.78) {
        buf.fillRect(px, py, 2 + Math.floor(rng() * 2), 1, '#140f0e');
      } else {
        buf.fillRect(px, py, 2, 1, stage === 1 ? '#5c7840' : stage === 2 ? '#c49962' : '#806e61');
      }
    }

    // Detailed scalloped top road / patchy grass crust (y = 0..8)
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const lip = Math.round(5 + Math.sin(t * 8) * 1.5 + Math.cos(t * 15 + 0.6) * 1.1);
      for (let y = 0; y <= lip; y++) {
        let col;
        if (stage === 1) {
          const isGrass = Math.sin(t * 3 + 0.4) > -0.1;
          if (isGrass) {
            col = y <= 1 ? ((x % 3 === 0) ? '#b8eb5c' : '#8cd14b') : y <= 3 ? '#4d963f' : '#285930';
          } else {
            col = y <= 1 ? ((x % 4 === 0) ? '#bf966b' : '#a37b54') : y <= 3 ? '#7d593b' : '#523826';
          }
        } else if (stage === 2) {
          col = y <= 1 ? ((x % 5 === 0) ? '#d9b57e' : '#b38656') : y <= 3 ? '#8c603b' : '#573925';
        } else {
          col = y <= 1 ? ((x % 4 === 0) ? '#917d6f' : '#705e54') : y <= 3 ? '#52443f' : '#302626';
        }
        buf.setPx(x, y, col);
      }
      buf.setPx(x, lip + 1, '#17100e');
      buf.setPx(x, lip + 2, '#1c1412', 140);
    }

    return buf.toCanvas();
  }

  // =========================================================================
  // HIGH-DETAIL PIXEL OBSTACLES (PX = 1, SHARP & NON-BOXY)
  // =========================================================================

  // 1. Lubang Tanah (Excavated Pit cut into ground) — 56x48 art px
  function buildPitSprite() {
    const w = 56;
    const h = 48;
    const buf = new PixelBuffer(w, h, false);
    const groundRow = 12;

    // Detailed yellow-black warning hazard sign post on left rim
    buf.fillRect(3, groundRow - 12, 3, 12, '#3d271c');
    buf.fillRect(4, groundRow - 12, 1, 12, '#6e4933');
    buf.fillRect(1, groundRow - 13, 8, 5, '#1a171c');
    buf.fillRect(2, groundRow - 12, 6, 3, '#f7c831');
    buf.drawLine(3, groundRow - 12, 2, groundRow - 10, '#1a171c', 1);
    buf.drawLine(6, groundRow - 12, 5, groundRow - 10, '#1a171c', 1);

    // Textured loose dirt mounds flanking both edges of the hole
    for (const [mx, mr] of [[8, 6.5], [48, 6.5]]) {
      buf.fillEllipse(mx, groundRow, mr, 3.6, '#5c3d28');
      buf.fillEllipse(mx, groundRow - 1, mr * 0.78, 2.4, '#8c6241');
      buf.fillEllipse(mx - 1, groundRow - 2, mr * 0.45, 1.3, '#b88b5e');
      buf.fillCircle(mx + 2, groundRow - 1, 1.2, '#3b2619');
    }

    // Open deep excavated trench with jagged stratified dirt walls & wooden shoring planks
    for (let y = groundRow; y < h - 2; y++) {
      const depth = (y - groundRow) / (h - groundRow);
      const jag = Math.round(Math.sin(y * 0.55) * 1.2);
      const shrink = Math.floor(depth * 6);
      const left = 10 + shrink + jag;
      const right = 46 - shrink - jag;
      for (let x = left; x <= right; x++) {
        let col = '#0a0709';
        if (x <= left + 1 || x >= right - 1) col = '#523727';
        else if (x <= left + 3 || x >= right - 3) col = '#2e1d16';
        else if (depth < 0.22) col = '#170f10';
        else if (depth < 0.48) col = '#110b0d';
        buf.setPx(x, y, col);
      }
    }
    // Timber shoring planks bracing the pit walls
    buf.fillRect(14, groundRow + 6, 4, 18, '#543524');
    buf.fillRect(15, groundRow + 6, 1, 18, '#7a5238');
    buf.fillRect(38, groundRow + 6, 4, 18, '#42291c');
    buf.fillRect(39, groundRow + 6, 1, 18, '#63402b');
    // Loose pebbles perched on rim
    buf.fillCircle(12, groundRow + 1, 1.4, '#a37b54');
    buf.fillCircle(43, groundRow + 2, 1.3, '#8c6646');

    return { canvas: buf.toCanvas(), groundRow };
  }

  // 2. Batang Pohon (Detailed Felled Timber Log Stack) — 54x42 art px
  function buildLogSprite() {
    const w = 54;
    const h = 42;
    const buf = new PixelBuffer(w, h, false);

    buf.fillEllipse(27, h - 2, 24, 3, '#17100e', 165);

    const drawSingleLog = (cx, cy, r) => {
      // Dark outline + rugged textured bark ring
      buf.fillCircle(cx, cy, r + 1.4, '#1b110f');
      buf.fillCircle(cx, cy, r + 0.2, '#5c3925');
      buf.fillCircle(cx - 0.8, cy - 0.8, r - 0.4, '#7d5034');
      // Pale wood cut cross-section
      buf.fillCircle(cx + 0.8, cy, r - 1.8, '#e3bc82');
      buf.fillCircle(cx + 0.8, cy - 0.4, r - 3.0, '#f2d9a8');
      // Fine concentric annual growth rings + subtle radial wood crack
      buf.fillCircle(cx + 0.8, cy, r - 4.8, '#d4a66a');
      buf.fillCircle(cx + 0.8, cy, r - 6.0, '#edd09c');
      buf.fillCircle(cx + 0.8, cy, 1.5, '#9e6b3d');
      buf.drawLine(cx + 1, cy, cx + r - 2.5, cy + 2, '#9e6b3d', 1);
    };

    // Cylindrical horizontal bark trunks receding behind the cut ends
    for (const [bx, by, bw, bh] of [[4, 21, 36, 16], [11, 8, 28, 14]]) {
      for (let dy = 0; dy < bh; dy++) {
        for (let dx = 0; dx < bw; dx++) {
          const grain = Math.sin(dx * 0.35 + dy * 0.9);
          let col = '#593725';
          if (dy === 0 || dy === bh - 1 || dx === 0) col = '#1d1210';
          else if (dy <= 2) col = grain > 0 ? '#8c5e3e' : '#734a31';
          else if (dy >= bh - 3) col = '#331f17';
          else if (grain < -0.5) col = '#3d251b';
          buf.setPx(bx + dx, by + dy, col);
        }
      }
    }

    // Pyramid of 3 prominent detailed cut log ends
    drawSingleLog(17, 29, 8.6);
    drawSingleLog(37, 29, 8.6);
    drawSingleLog(27, 15, 8.6);

    // Sawdust & bark chips at base
    for (const [sx, sy, sc] of [[6, 39, '#e0ba80'], [12, 40, '#b5844c'], [26, 39, '#ebd09c'], [45, 39, '#d6ac70'], [48, 38, '#7d5034']]) {
      buf.fillRect(sx, sy, 2, 1, sc);
    }

    return buf.toCanvas();
  }

  // 3. Alat Tambang (Detailed Crossed Beliung / Pickaxe & Sekop / Shovel planted in dirt) — 50x50 art px
  function buildToolsSprite() {
    const w = 50;
    const h = 50;
    const buf = new PixelBuffer(w, h, false);

    // Textured loose dirt & pebbles mound where tools are planted
    buf.fillEllipse(25, h - 3, 18, 5, '#2b1c14');
    buf.fillEllipse(25, h - 4, 15, 4, '#5e3f2c');
    buf.fillEllipse(24, h - 6, 10, 2.5, '#8c6345');
    buf.fillCircle(15, h - 4, 2, '#785a47');
    buf.fillCircle(35, h - 3, 2.2, '#4a3529');
    buf.fillCircle(28, h - 6, 1.5, '#b0845c');

    // --- SEKOP (Shovel) planted at right angle ---
    // Curved steel shovel blade buried into dirt mound
    const bladeOuter = [[27, 32], [38, 30], [40, 44], [33, 47], [26, 44]];
    buf.fillPoly(bladeOuter, '#1b1d24');
    const bladeFace = [[28, 33], [37, 31], [38, 43], [33, 45], [28, 43]];
    buf.fillPoly(bladeFace, '#7e8896');
    buf.fillPoly([[28, 33], [33, 32], [33, 44], [28, 43]], '#b8c4d1'); // gleaming metallic left half
    buf.drawLine(30, 34, 31, 42, '#e3ebf2', 1); // specular steel highlight
    // Wooden handle angling up-left
    buf.drawCapsule(32, 31, 18, 7, 2.4, 2.2, '#24150f');
    buf.drawCapsule(32, 31, 18, 7, 1.4, 1.3, '#a67242');
    buf.drawLine(31, 30, 17, 7, '#d19b62', 1);
    // Ergonomic red-grip D-handle at top of shovel
    buf.fillPoly([[11, 4], [21, 2], [23, 9], [14, 11]], '#1c181a');
    buf.fillPoly([[13, 6], [19, 4], [20, 7], [15, 9]], '#786e6c', 0); // cutout visual
    buf.drawLine(12, 5, 20, 3, '#d94d2b', 2); // red grip bar
    buf.drawLine(12, 5, 14, 10, '#4f545e', 2);
    buf.drawLine(20, 3, 22, 8, '#4f545e', 2);

    // --- BELIUNG (Pickaxe) planted across at opposite angle ---
    buf.drawCapsule(16, 44, 34, 10, 2.6, 2.3, '#24150f');
    buf.drawCapsule(16, 44, 34, 10, 1.5, 1.4, '#9c693b');
    buf.drawLine(15, 43, 33, 10, '#c7915a', 1);

    // Heavy curved double-ended forged steel pickaxe head!
    const hx = 33, hy = 11;
    // Left sharp curved pick point
    const leftPick = [[hx, hy - 3], [hx - 14, hy - 7], [hx - 17, hy - 4], [hx - 12, hy - 3], [hx - 2, hy + 2]];
    buf.fillPoly(leftPick, '#191b22');
    buf.fillPoly([[hx - 1, hy - 2], [hx - 13, hy - 6], [hx - 15, hy - 4], [hx - 2, hy + 1]], '#8894a3');
    buf.drawLine(hx - 1, hy - 2, hx - 14, hy - 6, '#dce6f0', 1);
    // Right flat mattock chisel blade
    const rightPick = [[hx + 1, hy - 2], [hx + 13, hy + 6], [hx + 11, hy + 11], [hx - 1, hy + 2]];
    buf.fillPoly(rightPick, '#191b22');
    buf.fillPoly([[hx + 1, hy - 1], [hx + 11, hy + 6], [hx + 10, hy + 9], [hx, hy + 2]], '#7a8694');
    buf.drawLine(hx + 2, hy, hx + 11, hy + 6, '#c7d3e0', 1);
    // Forged iron socket collar
    buf.fillRect(hx - 3, hy - 3, 7, 7, '#1b1d24');
    buf.fillRect(hx - 2, hy - 2, 5, 5, '#59616e');
    buf.fillRect(hx - 2, hy - 2, 2, 4, '#9eaab8');

    return buf.toCanvas();
  }

  class PixelMiningBackground {
    constructor() {
      this.stages = [null, null, null, null];
      // Pre-build Stage 1 immediately; Stage 2 & 3 built on demand & cached so startup stays instant!
      this.getStage(1);

      this.pitSprite = buildPitSprite();
      this.logSprite = buildLogSprite();
      this.toolsSprite = buildToolsSprite();

      this.scrollBg = 0;
      this.scrollGround = 0;
      this.cloudDrift = 0;
      this.ambientTime = 0;

      const rng = createRng(3909);
      this.dust = Array.from({ length: 32 }, () => ({
        x: rng() * 768,
        y: 30 + rng() * 210,
        speed: 14 + rng() * 20,
        phase: rng() * Math.PI * 2,
        size: rng() < 0.35 ? 3 : 2
      }));
    }

    getStage(stageNum) {
      if (!this.stages[stageNum]) {
        const hero = buildMiningHero(stageNum);
        this.stages[stageNum] = {
          sky: buildMiningSky(stageNum),
          farHills: buildMiningFarHills(stageNum),
          midBack: buildMiningMidBack(stageNum),
          hero: hero.canvas,
          smokePoints: hero.smokePoints,
          ground: buildMiningGround(stageNum)
        };
      }
      return this.stages[stageNum];
    }

    reset() {
      this.scrollBg = 0;
      this.scrollGround = 0;
      this.cloudDrift = 0;
      this.ambientTime = 0;
    }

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

    drawStageLayers(ctx, stageNum, viewportW, alpha, staticScene, camY = 0) {
      const st = this.getStage(stageNum);
      if (!st || alpha <= 0) return;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha *= alpha;

      // Seamless extended sky drawn from (skyY - SKY_PAD_TOP) so wide view & jump camera never cut off!
      const skyY = camY * 0.25;
      const farY = camY * 0.45;
      const midY = camY * 0.72;
      const heroY = camY;
      const topSkyFill = stageNum === 1 ? '#599ca0' : stageNum === 2 ? '#536569' : '#1d1a1f';
      ctx.fillStyle = topSkyFill;
      ctx.fillRect(0, -260, viewportW, Math.max(0, Math.ceil(skyY - SKY_PAD_TOP) + 264));

      this.drawTiledLayer(ctx, st.sky, this.scrollBg * 0.08 + this.cloudDrift, viewportW, skyY - SKY_PAD_TOP);
      this.drawTiledLayer(ctx, st.farHills, this.scrollBg * 0.22, viewportW, farY);
      this.drawTiledLayer(ctx, st.midBack, this.scrollBg * 0.45, viewportW, midY);
      this.drawTiledLayer(ctx, st.hero, this.scrollBg * 0.78, viewportW, heroY);

      // Multi-tone billowing pixel exhaust smoke plumes (rounded pixel puffs, not boxy squares!)
      const tileW = st.hero.width * PX;
      const wrappedHero = ((this.scrollBg * 0.78) % tileW + tileW) % tileW;
      const t = this.ambientTime;
      const puffCount = stageNum === 3 ? 8 : stageNum === 2 ? 5 : 3;
      const outerRgb = stageNum === 3 ? '30, 26, 29' : stageNum === 2 ? '84, 78, 74' : '142, 140, 134';
      const innerRgb = stageNum === 3 ? '78, 68, 68' : stageNum === 2 ? '138, 130, 122' : '192, 190, 184';
      const maxSmokeAlpha = stageNum === 3 ? 0.72 : stageNum === 2 ? 0.46 : 0.30;

      for (const sp of st.smokePoints) {
        for (let tx = sp.x * PX - wrappedHero; tx < viewportW + tileW; tx += tileW) {
          if (tx < -45 || tx > viewportW + 45) continue;
          for (let i = 0; i < puffCount; i++) {
            const life = staticScene ? ((i / puffCount) * 0.85) : ((t * 0.42 + i / puffCount) % 1);
            const sx = Math.round(tx - life * (stageNum === 3 ? 36 : 22) + Math.sin(life * 5 + i) * 4);
            const sy = Math.round(sp.y * PX + heroY - life * (stageNum === 3 ? 62 : 36));
            const r = Math.round((stageNum === 3 ? 4 : 3) + life * (stageNum === 3 ? 8 : 5));
            const a = Math.sin(life * Math.PI) * maxSmokeAlpha * alpha;
            if (a > 0.02) {
              ctx.globalAlpha = a;
              ctx.fillStyle = `rgb(${outerRgb})`;
              ctx.fillRect(sx - r, sy - r + 1, r * 2, r * 2 - 2);
              ctx.fillRect(sx - r + 1, sy - r, r * 2 - 2, r * 2);
              ctx.fillStyle = `rgb(${innerRgb})`;
              ctx.fillRect(sx - r + 1, sy - r + 1, Math.max(2, r), Math.max(2, r));
            }
          }
        }
      }

      // Dust & industrial smog motes
      const count = stageNum === 3 ? 30 : stageNum === 2 ? 16 : 8;
      const span = 768;
      ctx.fillStyle = stageNum === 3 ? '#5c4d46' : stageNum === 2 ? '#d6c098' : '#ede4be';
      for (let i = 0; i < count; i++) {
        const d = this.dust[i];
        const rawX = d.x - this.scrollBg * 0.9 - t * d.speed;
        const dx = ((rawX % span) + span) % span;
        const dy = d.y + heroY * 0.85 + (staticScene ? 0 : Math.sin(t * 2 + d.phase) * 5);
        ctx.globalAlpha = alpha * (stageNum === 3 ? 0.45 : 0.32);
        for (let tx = dx; tx < viewportW + 10; tx += span) {
          ctx.fillRect(Math.round(tx), Math.round(dy), d.size, d.size);
        }
      }

      ctx.restore();
    }

    drawBackground(ctx, viewportW, stageFrom, stageTo, blend, staticScene = false, camY = 0, topY = 0) {
      if (blend <= 0 || stageFrom === stageTo || blend >= 1) {
        this.drawStageLayers(ctx, stageTo, viewportW, 1, staticScene, camY);
      } else {
        this.drawStageLayers(ctx, stageFrom, viewportW, 1 - blend, staticScene, camY);
        this.drawStageLayers(ctx, stageTo, viewportW, blend, staticScene, camY);
      }

      // Subtle dark top scrim anchored at the ACTUAL viewport top (topY) so there is never a hard cut-off line!
      const topShade = ctx.createLinearGradient(0, topY, 0, topY + 78);
      topShade.addColorStop(0, 'rgba(18, 16, 14, 0.46)');
      topShade.addColorStop(1, 'rgba(18, 16, 14, 0)');
      ctx.fillStyle = topShade;
      ctx.fillRect(0, topY, viewportW, 78);
    }

    drawGround(ctx, viewportW, stageFrom, stageTo, blend, camY = 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const gy = GROUND_Y + camY;
      // Seamless lower earth fill below ground strip in case of vertical camera spring bounce
      const deepFill = stageTo === 1 ? '#211713' : stageTo === 2 ? '#261812' : '#171213';
      ctx.fillStyle = deepFill;
      ctx.fillRect(0, gy + 46, viewportW, 100);
      if (blend <= 0 || stageFrom === stageTo || blend >= 1) {
        this.drawTiledLayer(ctx, this.getStage(stageTo).ground, this.scrollGround, viewportW, gy);
      } else {
        ctx.globalAlpha = 1 - blend;
        this.drawTiledLayer(ctx, this.getStage(stageFrom).ground, this.scrollGround, viewportW, gy);
        ctx.globalAlpha = blend;
        this.drawTiledLayer(ctx, this.getStage(stageTo).ground, this.scrollGround, viewportW, gy);
      }
      ctx.restore();
    }

    drawObstacle(ctx, obstacle) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (obstacle.kind === 'pit') {
        const { canvas, groundRow } = this.pitSprite;
        ctx.drawImage(canvas, obstacle.x, GROUND_Y - groundRow * PX, canvas.width * PX, canvas.height * PX);
      } else if (obstacle.kind === 'log') {
        const c = this.logSprite;
        ctx.drawImage(c, obstacle.x, GROUND_Y - c.height * PX + 2, c.width * PX, c.height * PX);
      } else if (obstacle.kind === 'tools') {
        const c = this.toolsSprite;
        ctx.drawImage(c, obstacle.x, GROUND_Y - c.height * PX + 2, c.width * PX, c.height * PX);
      }
      ctx.restore();
    }
  }

  window.PixelMiningBackground = PixelMiningBackground;
})();
