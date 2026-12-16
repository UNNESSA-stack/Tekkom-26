(() => {
  'use strict';

  const PX = 2;
  const WORLD_H = 300;
  const ART_W = 520; // 1040 logical units wide so it covers ultrawide screens centered cleanly
  const ART_H = WORLD_H / PX; // 150
  const FLOOR_PX = 104; // y=208 logical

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

  class RoomBuffer {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.data = new Uint8ClampedArray(w * h * 4);
    }

    px(x, y, hex, alpha = 255) {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      if (xi < 0 || xi >= this.w || yi < 0 || yi >= this.h) return;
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

    rect(x, y, w, h, hex, alpha = 255) {
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          this.px(x + dx, y + dy, hex, alpha);
        }
      }
    }

    ellipse(cx, cy, rx, ry, hex, alpha = 255) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        const ny = (y - cy) / ry;
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const nx = (x - cx) / rx;
          if (nx * nx + ny * ny <= 1) this.px(x, y, hex, alpha);
        }
      }
    }

    toCanvas() {
      const c = document.createElement('canvas');
      c.width = this.w;
      c.height = this.h;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(this.w, this.h);
      img.data.set(this.data);
      ctx.putImageData(img, 0, 0);
      return c;
    }
  }

  function drawPillar(buf, cx, topY, bottomY) {
    const half = 8;
    // Capital (ornate Corinthian gold & ivory top)
    buf.rect(cx - half - 3, topY, (half + 3) * 2 + 1, 3, '#f7f1e1');
    buf.rect(cx - half - 2, topY + 3, (half + 2) * 2 + 1, 2, '#d4aa46');
    buf.rect(cx - half - 1, topY + 5, (half + 1) * 2 + 1, 3, '#e8dfc9');
    buf.rect(cx - half - 2, topY + 4, 2, 2, '#f5d976');
    buf.rect(cx + half + 1, topY + 4, 2, 2, '#997426');

    // Fluted marble shaft
    for (let y = topY + 8; y < bottomY - 7; y++) {
      for (let dx = -half; dx <= half; dx++) {
        let col = '#efe8d5';
        if (dx === -half || dx === half) col = '#a89c86';
        else if (dx < -4) col = '#fbf7ec';
        else if (dx > 4) col = '#cdc2ab';
        else if (((dx + 8) % 3) === 0) col = '#d8ceb9'; // classical flutes
        buf.px(cx + dx, y, col);
      }
    }

    // Marble pedestal base
    buf.rect(cx - half - 1, bottomY - 7, (half + 1) * 2 + 1, 2, '#d4aa46');
    buf.rect(cx - half - 2, bottomY - 5, (half + 2) * 2 + 1, 3, '#efe8d5');
    buf.rect(cx - half - 3, bottomY - 2, (half + 3) * 2 + 1, 3, '#cfc3ac');
    buf.rect(cx - half - 3, bottomY + 1, (half + 3) * 2 + 1, 1, '#5e4c3a', 140);
  }

  function drawArchedWindow(buf, cx, topY, w, h) {
    const half = Math.floor(w / 2);
    const archR = half;
    const archCenterY = topY + archR;

    // Outer classical white-gold molding
    for (let y = topY - 2; y < topY + h + 2; y++) {
      for (let x = cx - half - 3; x <= cx + half + 3; x++) {
        let inside = true;
        if (y < archCenterY) {
          const dx = (x - cx) / (archR + 3);
          const dy = (y - archCenterY) / (archR + 2);
          inside = dx * dx + dy * dy <= 1;
        }
        if (inside) buf.px(x, y, '#c9b897');
      }
    }

    // Window glass (warm dusk/night palace exterior)
    for (let y = topY; y < topY + h; y++) {
      const p = (y - topY) / h;
      for (let x = cx - half; x <= cx + half; x++) {
        if (y < archCenterY) {
          const dx = (x - cx) / archR;
          const dy = (y - archCenterY) / archR;
          if (dx * dx + dy * dy > 1) continue;
        }
        // Subtle night sky gradient + distant palace garden lamp glow
        let col = '#1b2238';
        if (p > 0.72) col = '#3d3042';
        else if (p > 0.45) col = '#282942';
        if ((x + y) % 19 === 0 && p < 0.35) col = '#d8e3ff'; // faint star
        buf.px(x, y, col);
      }
    }

    // Distant garden courtyard silhouette outside window
    buf.rect(cx - half + 1, topY + h - 10, w - 1, 10, '#171c26');
    buf.ellipse(cx - 5, topY + h - 11, 7, 5, '#1d2b24');
    buf.ellipse(cx + 8, topY + h - 10, 6, 4, '#1b2621');
    buf.px(cx + 2, topY + h - 9, '#ffd778'); // distant veranda lamp
    buf.px(cx + 2, topY + h - 8, '#e89d42');

    // White classical French mullions (window pane grid)
    for (let x = cx - half; x <= cx + half; x++) {
      buf.px(x, archCenterY, '#efe7d3');
      buf.px(x, topY + Math.floor(h * 0.56), '#efe7d3');
      buf.px(x, topY + Math.floor(h * 0.8), '#efe7d3');
    }
    for (let y = topY + 2; y < topY + h; y++) {
      buf.px(cx, y, '#efe7d3');
      buf.px(cx - Math.floor(half * 0.5), y, '#dfd5be');
      buf.px(cx + Math.floor(half * 0.5), y, '#dfd5be');
    }

    // Draped royal crimson velvet curtains on both sides
    for (const side of [-1, 1]) {
      const startX = side < 0 ? cx - half - 4 : cx + half - 5;
      for (let y = topY - 2; y < topY + h + 4; y++) {
        const p = (y - topY) / h;
        const pinch = Math.exp(-Math.pow((p - 0.62) * 5, 2)) * 3.5;
        const width = Math.max(4, Math.round(9 - pinch + (p > 0.62 ? (p - 0.62) * 5 : 0)));
        for (let i = 0; i < width; i++) {
          const px = side < 0 ? startX + i : cx + half + 4 - i;
          const pleat = (i % 3);
          let col = pleat === 0 ? '#570e18' : pleat === 1 ? '#871825' : '#a82330';
          if (i === width - 1) col = '#d9b148'; // gold embroidered trim
          buf.px(px, y, col);
        }
      }
      // Gold tie-back sash
      const tieY = topY + Math.floor(h * 0.62);
      const tieX = side < 0 ? cx - half - 4 : cx + half - 1;
      buf.rect(tieX, tieY, 6, 2, '#f0cb5b');
      buf.rect(tieX, tieY + 2, 6, 1, '#9e7521');
    }

    // Ornate golden curtain pelmet across top
    buf.rect(cx - half - 6, topY - 5, w + 13, 4, '#c79b36');
    buf.rect(cx - half - 5, topY - 4, w + 11, 2, '#f2d36b');
  }

  function drawChandelier(buf, cx, topY) {
    // Chain from ceiling
    for (let y = 0; y < topY; y++) {
      buf.px(cx, y, y % 2 === 0 ? '#e3bd54' : '#967122');
    }
    // Central ornate golden stem
    buf.rect(cx - 2, topY, 5, 4, '#c79b34');
    buf.rect(cx - 1, topY + 1, 3, 12, '#f2d268');
    buf.rect(cx - 3, topY + 10, 7, 3, '#b5882a');
    buf.px(cx, topY + 14, '#fff2b0'); // bottom crystal drop

    // Curved gold arms + glowing candles
    const arms = [-18, -10, 10, 18];
    for (const dx of arms) {
      const steps = Math.abs(dx);
      const dir = Math.sign(dx);
      for (let i = 1; i <= steps; i++) {
        const p = i / steps;
        const ax = cx + dir * i;
        const ay = topY + 10 - Math.sin(p * Math.PI) * 3 - p * 4;
        buf.px(ax, ay, i % 2 === 0 ? '#f0cd60' : '#b88a28');
      }
      const candleX = cx + dx;
      const candleY = topY + 4;
      buf.rect(candleX - 1, candleY + 2, 3, 2, '#d4a63b'); // holder
      buf.px(candleX, candleY + 1, '#fffaf0'); // candle wax
      buf.px(candleX, candleY, '#ffe47a'); // flame
      buf.px(candleX, candleY - 1, '#fff9d6'); // flame tip
      // Soft golden halo
      buf.ellipse(candleX, candleY, 6, 5, '#ffe180', 26);
    }
    buf.ellipse(cx, topY + 6, 30, 14, '#ffd975', 20);
  }

  function drawWallPortrait(buf, x, y, w, h) {
    // Gold baroque frame
    buf.rect(x, y, w, h, '#9e7521');
    buf.rect(x + 1, y + 1, w - 2, h - 2, '#ebca60');
    buf.rect(x + 2, y + 2, w - 4, h - 4, '#6e4e18');
    // Classical dark landscape / heritage painting inside
    buf.rect(x + 3, y + 3, w - 6, h - 6, '#2b3933');
    buf.rect(x + 3, y + 3, w - 6, Math.floor((h - 6) * 0.45), '#4e635a');
    buf.ellipse(x + w * 0.5, y + h * 0.58, (w - 8) * 0.35, 3, '#223625');
    buf.ellipse(x + w * 0.65, y + h * 0.4, 2, 2, '#f0d58c');
  }

  function drawPalaceDoor(buf, x, bottomY) {
    const w = 34;
    const h = 62;
    const topY = bottomY - h;

    // White & gold neoclassical door frame
    buf.rect(x - 3, topY - 4, w + 6, h + 4, '#e8dfc9');
    buf.rect(x - 4, topY - 6, w + 8, 3, '#d4aa46');
    buf.rect(x - 3, topY - 5, w + 6, 1, '#f7de7e');

    // Deep polished mahogany double doors
    buf.rect(x, topY, w, h, '#422017');
    buf.rect(x + 1, topY + 1, w - 2, h - 1, '#572b1e');
    // Center split seam
    buf.rect(x + Math.floor(w / 2), topY, 1, h, '#26110c');

    // Recessed gold-trimmed door panels (left & right leaf)
    for (const leaf of [0, 1]) {
      const lx = x + 3 + leaf * 16;
      // Upper panel
      buf.rect(lx, topY + 5, 11, 24, '#3b1c14');
      buf.rect(lx + 1, topY + 6, 9, 22, '#663525');
      buf.rect(lx + 2, topY + 7, 7, 20, '#4f271b');
      // Lower panel
      buf.rect(lx, topY + 34, 11, 22, '#3b1c14');
      buf.rect(lx + 1, topY + 35, 9, 20, '#663525');
      buf.rect(lx + 2, topY + 36, 7, 18, '#4f271b');
    }
    // Ornate brass handles
    buf.rect(x + 14, topY + 32, 2, 4, '#f2d060');
    buf.rect(x + 18, topY + 32, 2, 4, '#f2d060');
  }

  function buildPalaceBackdrop() {
    const buf = new RoomBuffer(ART_W, ART_H);
    const center = ART_W / 2; // 260

    // 1. Coffered cream & gold ceiling (y = 0..14)
    buf.rect(0, 0, ART_W, 14, '#cfc1a3');
    buf.rect(0, 0, ART_W, 6, '#bdb093');
    buf.rect(0, 11, ART_W, 2, '#d6ad45'); // crown molding gold
    buf.rect(0, 13, ART_W, 2, '#997324');
    for (let x = 20; x < ART_W; x += 48) {
      buf.rect(x, 2, 34, 6, '#e6dcc5');
      buf.rect(x + 2, 3, 30, 4, '#d9ccb0');
    }

    // 2. Ivory colonial paneled walls (y = 15..FLOOR_PX)
    buf.rect(0, 15, ART_W, FLOOR_PX - 15, '#e8dfc9');
    // Subtle vertical wallpaper stripes
    for (let x = 0; x < ART_W; x += 6) {
      buf.rect(x, 15, 2, FLOOR_PX - 37, '#dfd5bc');
    }
    // Lower dark wood & gold wainscoting (y = FLOOR_PX - 22 .. FLOOR_PX)
    buf.rect(0, FLOOR_PX - 22, ART_W, 2, '#d4aa46');
    buf.rect(0, FLOOR_PX - 20, ART_W, 20, '#5c3624');
    for (let x = 8; x < ART_W; x += 28) {
      buf.rect(x, FLOOR_PX - 17, 22, 13, '#47281b');
      buf.rect(x + 1, FLOOR_PX - 16, 20, 11, '#6b3f2a');
      buf.rect(x + 2, FLOOR_PX - 15, 18, 9, '#522f20');
    }
    buf.rect(0, FLOOR_PX - 2, ART_W, 3, '#331c13'); // baseboard

    // 3. Tall arched Istana windows with royal crimson drapes
    drawArchedWindow(buf, center - 76, 20, 44, 66);
    drawArchedWindow(buf, center + 24, 20, 44, 66);

    // 4. Classical paintings & gilded state crest on walls
    drawWallPortrait(buf, center - 152, 28, 32, 38);
    drawWallPortrait(buf, center + 126, 28, 30, 36);

    // Gilded Garuda-inspired state medallion between the two grand windows
    const medX = center - 26;
    const medY = 44;
    buf.ellipse(medX, medY, 11, 11, '#9c7220');
    buf.ellipse(medX, medY, 9, 9, '#f0cc5c');
    buf.ellipse(medX, medY, 7, 7, '#6e1922');
    // Wing motif pixels
    buf.rect(medX - 5, medY - 2, 11, 2, '#fae27d');
    buf.rect(medX - 4, medY, 9, 2, '#e3b846');
    buf.rect(medX - 2, medY + 2, 5, 2, '#fae27d');
    buf.px(medX, medY - 4, '#fff2ad');

    // 5. Grand wooden entrance double door on the right (where Kacung enters/exits)
    drawPalaceDoor(buf, center + 84, FLOOR_PX);

    // 6. Signature Istana Merdeka white fluted Corinthian marble pillars
    for (const px of [center - 196, center - 114, center - 26, center + 68, center + 178]) {
      drawPillar(buf, px, 14, FLOOR_PX);
    }

    // 7. Polished herringbone parquet floor (y = FLOOR_PX .. ART_H)
    for (let y = FLOOR_PX; y < ART_H; y++) {
      const depth = (y - FLOOR_PX) / (ART_H - FLOOR_PX);
      for (let x = 0; x < ART_W; x++) {
        const plank = ((Math.floor(x / 10) + Math.floor(y / 3)) & 1) === 0;
        let col = plank ? '#593622' : '#4a2b1b';
        if (depth > 0.65) col = plank ? '#422618' : '#361e13';
        else if (depth < 0.14) col = '#331c13'; // wall floor shadow
        if ((y % 3) === 0) col = '#382015';
        buf.px(x, y, col);
      }
    }

    // 8. Royal crimson & gold Persian carpet leading from desk to doorway
    const carpTop = FLOOR_PX + 8;
    const carpBot = ART_H - 9;
    const carpL = center - 118;
    const carpR = center + 124;
    for (let y = carpTop; y <= carpBot; y++) {
      const p = (y - carpTop) / Math.max(1, carpBot - carpTop);
      const pad = Math.round((1 - p) * 18); // subtle perspective trapezoid
      const left = carpL + pad;
      const right = carpR - pad;
      for (let x = left; x <= right; x++) {
        const edgeX = Math.min(x - left, right - x);
        const edgeY = Math.min(y - carpTop, carpBot - y);
        let col = '#7a1622';
        if (edgeX <= 1 || edgeY <= 1) col = '#c99c36'; // outer gold border
        else if (edgeX === 3 || edgeY === 2) col = '#540e18';
        else if (edgeX === 5 || edgeY === 4) col = '#e6c257'; // inner filigree border
        else if (((x + y) % 8 === 0) && ((x - y) % 8 === 0)) col = '#b0303b'; // diamond weave
        buf.px(x, y, col);
      }
    }

    // 9. Executive plush leather armchair back (behind Bos at desk)
    const chairX = center - 54;
    const chairTop = 76;
    buf.rect(chairX - 14, chairTop, 29, 34, '#241110');
    buf.rect(chairX - 12, chairTop + 2, 25, 30, '#3d1d19');
    buf.rect(chairX - 10, chairTop + 4, 21, 24, '#4f2620');
    // Leather button tufting + brass studs
    for (let bx = chairX - 13; bx <= chairX + 13; bx += 3) {
      buf.px(bx, chairTop + 1, '#d4a63d');
    }
    for (const ty of [chairTop + 9, chairTop + 16]) {
      for (const tx of [chairX - 6, chairX, chairX + 6]) {
        buf.px(tx, ty, '#261110');
        buf.px(tx + 1, ty + 1, '#6b352c');
      }
    }

    // 10. Ornate golden chandelier overhead
    drawChandelier(buf, center - 26, 10);

    return buf.toCanvas();
  }

  function buildExecutiveDesk() {
    // Separate foreground desk canvas drawn IN FRONT of Bos so Bos sits behind it!
    const w = 104;
    const h = 44;
    const buf = new RoomBuffer(w, h);

    // Desk top surface (polished dark mahogany with green leather writing blotter)
    buf.rect(2, 10, w - 4, 6, '#6e3b26');
    buf.rect(4, 11, w - 8, 4, '#874b30');
    buf.rect(22, 11, 40, 4, '#1f4d36'); // green leather desk pad
    buf.rect(23, 12, 38, 2, '#2a6345');

    // Front ornate mahogany body
    buf.rect(5, 16, w - 10, 24, '#361912');
    buf.rect(6, 17, w - 12, 22, '#4d261a');

    // Three recessed carved gold-trimmed front panels
    for (const px of [10, 38, 68]) {
      const pw = px === 38 ? 26 : 24;
      buf.rect(px, 19, pw, 16, '#2e140e');
      buf.rect(px + 1, 20, pw - 2, 14, '#c79b36'); // gold trim
      buf.rect(px + 2, 21, pw - 4, 12, '#592c1e');
      buf.rect(px + 3, 22, pw - 6, 10, '#452016');
    }

    // Gold executive nameplate on center panel
    buf.rect(45, 25, 12, 4, '#f0cc5b');
    buf.rect(46, 26, 10, 2, '#99721e');

    // Heavy desk plinth & floor shadow
    buf.rect(3, 39, w - 6, 3, '#29120d');
    buf.rect(0, 42, w, 2, '#140907', 160);

    // Desk props:
    // 1. Classic green-glass brass banker's lamp on left side of desk
    buf.rect(10, 8, 7, 3, '#d4a63b'); // brass base
    buf.rect(12, 3, 2, 6, '#e8c356'); // brass neck
    buf.rect(8, 1, 10, 4, '#1b6b45'); // emerald glass shade
    buf.rect(9, 2, 8, 2, '#34a869');
    buf.rect(10, 5, 7, 2, '#ffe994', 180); // warm glow under shade
    buf.ellipse(13, 8, 10, 6, '#ffde7d', 42);

    // 2. Stack of official reports / folders on right side of desk
    buf.rect(72, 8, 14, 3, '#e8e0c8');
    buf.rect(73, 7, 12, 2, '#f7f3e4');
    buf.rect(75, 6, 10, 2, '#d4c9ad');

    // 3. Crystal/brass ashtray near center-right
    buf.rect(60, 10, 7, 2, '#b8b0a4');
    buf.rect(61, 11, 5, 1, '#5e5652');
    buf.px(63, 10, '#f26b30'); // faint ember

    return buf.toCanvas();
  }

  class PalaceCutscene {
    constructor() {
      this.backdrop = buildPalaceBackdrop();
      this.desk = buildExecutiveDesk();
    }

    // stage: 'palace-fade-in' | 'palace-enter' | 'palace-dialogue' | 'palace-exit' | 'palace-fade-out'
    draw(ctx, viewportW, now, stage, stageElapsed, dialogueIndex, images, isTyping = false) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Center the wide palace room cleanly in any viewport width
      const roomW = this.backdrop.width * PX; // 1040
      const roomH = this.backdrop.height * PX; // 300
      const offsetX = (viewportW - roomW) / 2;
      ctx.drawImage(this.backdrop, offsetX, 0, roomW, roomH);

      const center = viewportW / 2;
      const deskX = center - 108 - (this.desk.width * PX) / 2;
      const deskY = 186;
      const bossCenterX = deskX + (this.desk.width * PX) * 0.5;

      // Bos dynamic expressions, nodding & lip-sync when speaking (dialogue index 1 & 3)
      const bossSpeaking = stage === 'palace-dialogue' && (dialogueIndex === 1 || dialogueIndex === 3);
      const bossNodY = bossSpeaking ? Math.sin(now * 0.013) * 2.2 : 0;
      const bossExpr = dialogueIndex === 3 ? 'smirk' : dialogueIndex === 1 ? 'determined' : 'smirk';

      // Draw Bos seated behind the luxury executive desk in crisp reference pixel style!
      if (window.drawPixelCharacter) {
        window.drawPixelCharacter(ctx, bossCenterX, deskY + 46, {
          role: 'boss',
          faceLeft: false,
          anim: 'seated',
          expression: bossExpr,
          speaking: bossSpeaking && isTyping,
          armPose: 'cigarette',
          nodY: bossNodY,
          scale: 2.0,
          now,
          seed: 0.4
        });
      }

      // Draw Executive Desk foreground in front of Bos's lower body
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.desk, deskX, deskY, this.desk.width * PX, this.desk.height * PX);

      // Animated curling pixel cigarette smoke rising from Bos's cigarette
      const puffCycle = (now % 4200) / 4200;
      const puffLift = (puffCycle > 0.62 && puffCycle < 0.84) ? -8 : 0;
      const smokeOriginX = bossCenterX + 28;
      const smokeOriginY = deskY + 8 + puffLift;
      for (let i = 0; i < 8; i++) {
        const life = ((now * 0.00055 + i / 8) % 1);
        const sx = smokeOriginX + Math.sin(life * 5.2 + i * 1.4) * (3 + life * 8);
        const sy = smokeOriginY - life * 38;
        const alpha = Math.sin(life * Math.PI) * 0.55;
        const sz = life > 0.6 ? 4 : 2;
        ctx.fillStyle = `rgba(235, 238, 245, ${alpha.toFixed(3)})`;
        ctx.fillRect(Math.round(sx / PX) * PX, Math.round(sy / PX) * PX, sz, sz);
      }

      // Kacung position & 4-frame pixel walk/bow/talking animations across cutscene stages
      const doorX = offsetX + (ART_W / 2 + 101) * PX;
      const standX = deskX + this.desk.width * PX + 34;
      let kacungX = doorX;
      let kacungAlpha = 0;
      let faceLeft = true; // default enters from right walking LEFT toward Bos
      let kacungAnim = 'idle';
      let walkPhase = 0;
      let kacungNodY = 0;
      let carryingPaper = true;
      let kacungSpeaking = false;

      if (stage === 'palace-enter') {
        const p = Math.min(1, stageElapsed / 1.8);
        const eased = p * (2 - p);
        kacungX = doorX + (standX - doorX) * eased;
        kacungAlpha = Math.min(1, p * 4);
        kacungAnim = p < 0.98 ? 'walk' : 'idle';
        walkPhase = stageElapsed * 7.2;
      } else if (stage === 'palace-dialogue') {
        kacungX = standX;
        kacungAlpha = 1;
        carryingPaper = dialogueIndex === 0;
        kacungSpeaking = (dialogueIndex === 0 || dialogueIndex === 2) && isTyping;
        if (dialogueIndex === 0 || dialogueIndex === 2) {
          kacungNodY = Math.sin(now * 0.012) * 1.4;
        }
      } else if (stage === 'palace-exit') {
        carryingPaper = false;
        if (stageElapsed < 0.6) {
          // Kacung bows/nods respectfully before turning around
          kacungX = standX;
          kacungAlpha = 1;
          kacungNodY = Math.sin((stageElapsed / 0.6) * Math.PI) * 5.0;
        } else {
          const p = Math.min(1, (stageElapsed - 0.6) / 1.8);
          const eased = p * p * (3 - 2 * p);
          kacungX = standX + (doorX - standX) * eased;
          kacungAlpha = p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.22) : 1;
          faceLeft = false; // turns RIGHT toward doorway
          kacungAnim = 'walk';
          walkPhase = (stageElapsed - 0.6) * 7.2;
        }
      }

      if (kacungAlpha > 0.01 && window.drawPixelCharacter) {
        ctx.save();
        ctx.globalAlpha = kacungAlpha;
        window.drawPixelCharacter(ctx, kacungX, 265, {
          role: 'henchman',
          faceLeft,
          anim: kacungAnim,
          animPhase: walkPhase,
          expression: 'determined',
          speaking: kacungSpeaking,
          armPose: carryingPaper ? 'paper' : 'idle',
          nodY: kacungNodY,
          scale: 1.92,
          now,
          seed: 1.7
        });
        ctx.restore();
      }

      // Warm luxurious chandelier ambient vignette
      const vig = ctx.createRadialGradient(center - 20, 95, 60, center, 150, Math.max(viewportW * 0.65, 320));
      vig.addColorStop(0, 'rgba(255, 224, 145, 0.06)');
      vig.addColorStop(1, 'rgba(12, 6, 4, 0.38)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewportW, WORLD_H);

      ctx.restore();
    }
  }

  window.PalaceCutscene = PalaceCutscene;
})();
