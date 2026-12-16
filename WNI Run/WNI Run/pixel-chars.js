(() => {
  'use strict';

  // Unified Pixel-Art Character Sprite & Dynamic Animation Engine
  // Styled directly after the user's reference sprite:
  // ~35px tall 2.5-head chibi pixel proportions, crisp 1px black outline (#121014),
  // tall 2x3 pixel eyes with white sclera, tousled 3-tone pixel hair, detailed clothing,
  // and rich dynamic animations (idle breathing, eye blink, lip-sync mouth, expressions,
  // 4-frame walk, 6-frame sprint, jump, nod/bow, cigarette puff, document & tool actions).

  const GRID_W = 56;
  const GRID_H = 56;
  const ANCHOR_X = 28; // horizontal center in grid
  const FEET_Y = 50;   // bottom of shoes in grid (leaves 6px bottom pad + plenty of top/side room for placards/tools)
  const OUTLINE_HEX = '#121014';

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

  // Reusable scratch buffer & offscreen canvas (zero per-frame GC, ~0.04ms per draw)
  const scratchCanvas = document.createElement('canvas');
  scratchCanvas.width = GRID_W;
  scratchCanvas.height = GRID_H;
  const scratchCtx = scratchCanvas.getContext('2d');
  const scratchImg = scratchCtx.createImageData(GRID_W, GRID_H);
  const pixData = scratchImg.data;
  const alphaMask = new Uint8Array(GRID_W * GRID_H);

  function clearGrid() {
    pixData.fill(0);
  }

  function px(x, y, hex) {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 1 || xi >= GRID_W - 1 || yi < 1 || yi >= GRID_H - 1) return;
    const [r, g, b] = parseHex(hex);
    const idx = (yi * GRID_W + xi) * 4;
    pixData[idx] = r;
    pixData[idx + 1] = g;
    pixData[idx + 2] = b;
    pixData[idx + 3] = 255;
  }

  function rect(x, y, w, h, hex) {
    const x0 = Math.round(x), y0 = Math.round(y);
    const iw = Math.round(w), ih = Math.round(h);
    for (let dy = 0; dy < ih; dy++) {
      for (let dx = 0; dx < iw; dx++) px(x0 + dx, y0 + dy, hex);
    }
  }

  function line(x0, y0, x1, y1, hex) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      px(x0 + (x1 - x0) * (i / steps), y0 + (y1 - y0) * (i / steps), hex);
    }
  }

  // Crisp 1-pixel solid dark outline around all non-transparent silhouette pixels (exact reference style!)
  function applyOutline(hex = OUTLINE_HEX) {
    const [or, og, ob] = parseHex(hex);
    for (let i = 0; i < GRID_W * GRID_H; i++) {
      alphaMask[i] = pixData[i * 4 + 3] > 0 ? 1 : 0;
    }
    for (let y = 1; y < GRID_H - 1; y++) {
      const row = y * GRID_W;
      for (let x = 1; x < GRID_W - 1; x++) {
        const i = row + x;
        if (alphaMask[i]) continue;
        if (alphaMask[i - 1] || alphaMask[i + 1] || alphaMask[i - GRID_W] || alphaMask[i + GRID_W]) {
          const idx = i * 4;
          pixData[idx] = or;
          pixData[idx + 1] = og;
          pixData[idx + 2] = ob;
          pixData[idx + 3] = 255;
        }
      }
    }
  }

  // Blit pixel grid onto target canvas with nearest-neighbor crispness
  function flushToCanvas(ctx, cx, feetY, scale, faceLeft, tiltRad = 0) {
    scratchCtx.putImageData(scratchImg, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(cx), Math.round(feetY));
    if (tiltRad) ctx.rotate(tiltRad);
    if (faceLeft) ctx.scale(-1, 1);
    ctx.drawImage(
      scratchCanvas,
      Math.round(-ANCHOR_X * scale),
      Math.round(-FEET_Y * scale),
      Math.round(GRID_W * scale),
      Math.round(GRID_H * scale)
    );
    ctx.restore();
  }

  // =========================================================================
  // DYNAMIC PIXEL BODY PART BUILDERS (Facing RIGHT by default!)
  // =========================================================================

  // Draws legs + shoes/boots with 4-frame walk, 6-frame run, jump, or idle stance
  function drawPixelLegs(ox, oy, anim, phase, pantDark, pantMid, shoeCol, soleCol, seated = false) {
    if (seated) return; // Bos seated behind desk doesn't need legs below desk

    const drawLeg = (lx, ly, h, col, shoeC, soleC, kickX = 0) => {
      // Pant leg
      rect(lx, ly, 4, h, col);
      px(lx, ly + 1, OUTLINE_HEX); // subtle crease
      // Shoe / sneaker / mining boot with crisp sole & toe highlight (like reference!)
      const sx = lx + kickX;
      const sy = ly + h;
      rect(sx, sy, 5, 2, shoeC);
      rect(sx, sy + 2, 5, 1, soleC); // bright sneaker sole / boot welt
      px(sx + 4, sy + 1, soleC);     // toe highlight pixel
    };

    if (anim === 'run') {
      // 6-frame dynamic high-speed pixel sprint cycle!
      const f = ((Math.floor(phase) % 6) + 6) % 6;
      const poses = [
        // [backX, backY, backH, frontX, frontY, frontH]
        [-6, -9, 6,  2, -9, 6],
        [-3, -8, 6,  4, -10, 5],
        [ 0, -9, 6, -1, -8, 6],
        [ 3, -9, 6, -5, -9, 6],
        [ 4, -10, 5, -3, -8, 6],
        [-1, -8, 6,  1, -9, 6]
      ];
      const [bx, by, bh, fx, fy, fh] = poses[f];
      drawLeg(ox + bx, oy + by, bh, pantDark, '#1b1a20', soleCol);
      drawLeg(ox + fx, oy + fy, fh, pantMid, shoeCol, soleCol);
    } else if (anim === 'walk') {
      // 4-frame crisp pixel walk cycle!
      const f = ((Math.floor(phase) % 4) + 4) % 4;
      const poses = [
        [-4, -10, 7,  1, -10, 7], // stride A
        [-2, -10, 7, -1, -11, 6], // passing A
        [ 1, -10, 7, -4, -10, 7], // stride B
        [-1, -11, 6, -2, -10, 7]  // passing B
      ];
      const [bx, by, bh, fx, fy, fh] = poses[f];
      drawLeg(ox + bx, oy + by, bh, pantDark, '#1b1a20', soleCol);
      drawLeg(ox + fx, oy + fy, fh, pantMid, shoeCol, soleCol);
    } else if (anim === 'jump') {
      // Dynamic mid-air leap pose (back leg trailing, front knee tucked!)
      drawLeg(ox - 5, oy - 9, 6, pantDark, '#1b1a20', soleCol);
      drawLeg(ox + 2, oy - 11, 5, pantMid, shoeCol, soleCol);
    } else {
      // Planted idle stance matching reference image!
      drawLeg(ox - 4, oy - 10, 7, pantDark, '#1b1a20', soleCol);
      drawLeg(ox + 1, oy - 10, 7, pantMid, shoeCol, soleCol);
      // Inner leg separation shadow
      line(ox, oy - 9, ox, oy - 3, OUTLINE_HEX);
    }
  }

  // Draws head + warm peach face + 2x3 pixel eyes + dynamic blink/lip-sync/expressions + hair/hat!
  function drawPixelHead(ox, oy, opts) {
    const {
      skin = '#f7c79c',
      skinShade = '#df9e72',
      eyeIris = '#2b1d17',
      expression = 'neutral',
      speaking = false,
      blinking = false,
      now = 0,
      hairStyle = 'tousled', // 'tousled' | 'slicked' | 'parted' | 'short'
      hairDark = '#3d2415',
      hairMid = '#633c22',
      hairLight = '#875534',
      hatType = 'none', // 'none' | 'yellow-helmet' | 'foreman-helmet' | 'peci'
      mustache = null,
      sigh = false
    } = opts;

    // Neck (2px tall, 3px wide, shaded)
    rect(ox - 1, oy - 22, 3, 2, skinShade);
    px(ox, oy - 21, skin);

    // Rounded pixel face block (10px wide x 9px tall: x = ox-4..ox+5, y = oy-31..oy-23)
    rect(ox - 4, oy - 31, 10, 9, skin);
    // Slightly rounded chin corners
    px(ox - 4, oy - 23, skinShade);
    // Warm left cheek & under-bang shadow (signature depth from reference!)
    rect(ox - 4, oy - 30, 2, 7, skinShade);
    rect(ox - 4, oy - 31, 10, 2, skinShade);
    // Cute pixel ear on left side (exact match to reference!)
    rect(ox - 6, oy - 27, 2, 3, skin);
    px(ox - 5, oy - 26, skinShade);

    // --- EYES (Reference signature: tall 2x3 eyes with white sclera on left, dark iris on right) ---
    const eyeY = oy - 28;
    const leftEyeX = ox - 1;
    const rightEyeX = ox + 4;

    if (blinking || expression === 'sigh') {
      // Closed eyelids (gentle 1px dark line)
      rect(leftEyeX, eyeY + 1, 2, 1, OUTLINE_HEX);
      rect(rightEyeX, eyeY + 1, 2, 1, OUTLINE_HEX);
      if (expression === 'sigh') {
        px(leftEyeX - 1, eyeY, skinShade);
        px(rightEyeX + 1, eyeY, skinShade);
      }
    } else if (expression === 'shock') {
      // Wide shocked eyes (extra bright white sclera + tiny 1px pupils)
      rect(leftEyeX, eyeY, 2, 3, '#ffffff');
      px(leftEyeX + 1, eyeY + 1, OUTLINE_HEX);
      rect(rightEyeX, eyeY, 2, 3, '#ffffff');
      px(rightEyeX + 1, eyeY + 1, OUTLINE_HEX);
    } else {
      // Classic reference-style tall 2x3 eyes!
      // Left eye
      rect(leftEyeX, eyeY, 1, 3, '#ffffff');
      rect(leftEyeX + 1, eyeY, 1, 3, eyeIris);
      px(leftEyeX + 1, eyeY, OUTLINE_HEX);
      // Right eye (closer to front edge, 2px wide)
      rect(rightEyeX, eyeY, 1, 3, '#ffffff');
      rect(rightEyeX + 1, eyeY, 1, 3, eyeIris);
      px(rightEyeX + 1, eyeY, OUTLINE_HEX);

      // Half-lidded smug eyes for Bos smirk
      if (expression === 'smirk') {
        rect(leftEyeX, eyeY, 2, 1, skinShade);
        rect(rightEyeX, eyeY, 2, 1, skinShade);
      }
    }

    // --- EXPRESSIVE EYEBROWS ---
    if (expression === 'angry') {
      // Steep furrowed angry brows!
      px(leftEyeX - 1, eyeY - 2, OUTLINE_HEX);
      px(leftEyeX, eyeY - 1, OUTLINE_HEX);
      px(leftEyeX + 1, eyeY - 1, OUTLINE_HEX);
      px(rightEyeX, eyeY - 1, OUTLINE_HEX);
      px(rightEyeX + 1, eyeY - 2, OUTLINE_HEX);
    } else if (expression === 'annoyed' || expression === 'determined') {
      rect(leftEyeX - 1, eyeY - 1, 3, 1, OUTLINE_HEX);
      rect(rightEyeX, eyeY - 1, 2, 1, OUTLINE_HEX);
      if (expression === 'annoyed') px(leftEyeX + 1, eyeY, OUTLINE_HEX);
    } else if (expression === 'smirk') {
      rect(leftEyeX, eyeY - 1, 2, 1, OUTLINE_HEX);
      px(rightEyeX, eyeY - 2, OUTLINE_HEX);
      px(rightEyeX + 1, eyeY - 1, OUTLINE_HEX);
    }

    // Optional neat mustache (Bos / Mandor)
    if (mustache) {
      rect(ox + 1, oy - 25, 4, 1, mustache);
    }

    // --- DYNAMIC LIP-SYNC TALKING MOUTH & EMOTION ---
    const talkCycle = speaking ? (Math.floor(now / 115) % 3) : 0;
    const mouthY = oy - 24;
    if (expression === 'shock') {
      rect(ox + 2, mouthY, 2, 2, '#7d2024');
    } else if (expression === 'angry' && (speaking ? talkCycle !== 0 : true)) {
      // Wide shouting mouth!
      rect(ox + 1, mouthY, 3, 2, '#8a1e24');
      px(ox + 2, mouthY, '#f7ece6'); // tiny teeth flash
    } else if (speaking && talkCycle === 1) {
      rect(ox + 2, mouthY, 2, 1, '#752928');
    } else if (speaking && talkCycle === 2) {
      rect(ox + 1, mouthY, 3, 2, '#752928');
    } else if (expression === 'smirk') {
      px(ox + 2, mouthY, '#8c4b3a');
      px(ox + 3, mouthY - 1, '#8c4b3a');
    } else if (expression === 'annoyed' || expression === 'determined') {
      rect(ox + 1, mouthY, 3, 1, '#8c4b3a');
    }

    // --- HAIR (Tousled reference style / Executive slicked / Neat parted) ---
    if (hairStyle === 'slicked') {
      // Bos: slicked-back dark executive hair with silver temple streaks
      rect(ox - 6, oy - 34, 12, 4, hairMid);
      rect(ox - 5, oy - 36, 10, 3, hairMid);
      rect(ox - 7, oy - 33, 3, 6, hairDark);
      rect(ox - 5, oy - 31, 3, 4, hairDark);
      // Silver side & crown sheen streaks
      rect(ox - 5, oy - 32, 2, 2, '#9ba3b5');
      rect(ox - 2, oy - 35, 5, 1, hairLight);
      px(ox + 4, oy - 32, hairDark);
    } else if (hairStyle === 'parted') {
      // Kacung: neat parted dark hair
      rect(ox - 6, oy - 34, 12, 4, hairMid);
      rect(ox - 4, oy - 36, 9, 2, hairLight);
      rect(ox - 7, oy - 32, 3, 6, hairDark);
      rect(ox - 4, oy - 31, 4, 2, hairDark);
      px(ox + 1, oy - 30, hairMid);
      px(ox + 4, oy - 30, hairMid);
    } else if (hairStyle === 'short') {
      // Short hair peeking cleanly under hardhats/peci
      rect(ox - 6, oy - 32, 3, 6, hairDark);
      rect(ox - 5, oy - 31, 2, 4, hairMid);
      rect(ox - 3, oy - 31, 8, 2, hairDark);
      px(ox + 1, oy - 30, hairMid);
    } else {
      // Iconic tousled messy spiky pixel hair directly inspired by reference image!
      // Upper crown volume
      rect(ox - 6, oy - 36, 11, 5, hairMid);
      rect(ox - 4, oy - 37, 8, 2, hairLight);
      // Fluffy spikes poking left, back, and front-right
      rect(ox - 8, oy - 34, 3, 4, hairDark);
      px(ox - 9, oy - 34, hairMid);
      rect(ox - 7, oy - 30, 3, 4, hairDark);
      rect(ox + 4, oy - 34, 3, 3, hairMid);
      px(ox + 7, oy - 33, hairDark);
      // Textured bangs draping over forehead (signature jagged pixel bangs!)
      rect(ox - 4, oy - 31, 9, 2, hairDark);
      px(ox - 2, oy - 30, hairMid);
      px(ox + 2, oy - 30, hairMid);
      px(ox + 5, oy - 30, hairDark);
      // Warm lighter pixel highlights on top crown
      rect(ox - 3, oy - 35, 3, 2, hairLight);
      rect(ox + 1, oy - 35, 3, 1, hairLight);
      px(ox - 5, oy - 33, hairLight);
    }

    // --- HEADWEAR (Yellow Helmet, Foreman White/Red Helmet, or Indonesian Peci) ---
    if (hatType === 'yellow-helmet' || hatType === 'foreman-helmet') {
      const isF = hatType === 'foreman-helmet';
      const dome = isF ? '#f2f0e8' : '#f7c931';
      const shade = isF ? '#cfc9bc' : '#d69718';
      const shine = isF ? '#ffffff' : '#fff39c';
      const ridge = isF ? '#d63327' : '#ffe166';
      // Rounded pixel helmet dome
      rect(ox - 6, oy - 35, 13, 4, dome);
      rect(ox - 5, oy - 37, 11, 2, dome);
      rect(ox - 3, oy - 38, 7, 1, ridge);
      rect(ox - 1, oy - 38, 3, 5, ridge); // center ridge / foreman red stripe
      // Right-side shading & top-left shine
      rect(ox + 4, oy - 36, 3, 5, shade);
      rect(ox - 4, oy - 36, 2, 2, shine);
      // Forward-extending hard-hat brim
      rect(ox - 7, oy - 32, 16, 2, shade);
      rect(ox - 6, oy - 32, 14, 1, dome);
    } else if (hatType === 'peci') {
      // Classic Indonesian dark woven peci cap with golden edge trim
      rect(ox - 5, oy - 37, 11, 6, '#1e1c24');
      rect(ox - 4, oy - 37, 5, 5, '#312e3b'); // subtle highlight
      rect(ox - 5, oy - 32, 11, 1, '#d9b148'); // gold lower trim
    }

    // Pulsing pixel red anger cross on temple when furious!
    if (expression === 'angry') {
      const pulse = Math.floor(now / 180) % 2;
      const ax = ox - 4, ay = oy - 32 - pulse;
      px(ax - 1, ay, '#e63329');
      px(ax + 1, ay, '#e63329');
      px(ax, ay - 1, '#e63329');
      px(ax, ay + 1, '#e63329');
      px(ax, ay, '#ffd959');
    }

    // Sigh puff drifting out when worker sighs
    if (sigh) {
      const sOff = Math.floor((now / 220) % 3);
      rect(ox + 8 + sOff, oy - 23, 3, 2, '#eef4fa');
      px(ox + 11 + sOff, oy - 22, '#dce6f2');
    }
  }

  // Draws pixel arm + hand + optional prop (cigarette, report, shovel, pickaxe, document, placard)
  function drawPixelArm(ox, oy, sleeveCol, sleeveHi, skin, pose, anim, phase, now, faceLeft, placardText) {
    // Default arm swing synchronized with walk / sprint!
    let handDx = -1, handDy = -13;
    if (anim === 'run') {
      const sw = Math.round(Math.sin(phase * 1.05) * 4);
      handDx = sw;
      handDy = -15 - Math.abs(sw) * 0.4;
    } else if (anim === 'walk') {
      const sw = Math.round(Math.sin(phase * 1.57) * 3);
      handDx = sw;
      handDy = -13;
    } else if (anim === 'jump') {
      handDx = 3;
      handDy = -19;
    }

    if (pose === 'point') {
      // Pointing arm extended forward
      rect(ox, oy - 19, 8, 3, sleeveCol);
      rect(ox + 1, oy - 19, 6, 1, sleeveHi);
      rect(ox + 8, oy - 19, 3, 2, skin);
    } else if (pose === 'throw') {
      // Arm raised high behind head winding up to throw tool!
      rect(ox - 5, oy - 26, 4, 7, sleeveCol);
      rect(ox - 4, oy - 26, 2, 6, sleeveHi);
      rect(ox - 5, oy - 28, 3, 2, skin);
    } else if (pose === 'cigarette') {
      // Bos raising cigarette & puffing periodically!
      const puffCycle = (now % 4200) / 4200;
      const puffing = puffCycle > 0.62 && puffCycle < 0.84;
      const liftY = puffing ? -4 : 0;
      rect(ox + 2, oy - 18 + liftY, 6, 3, sleeveCol);
      rect(ox + 2, oy - 18 + liftY, 5, 1, sleeveHi);
      rect(ox + 8, oy - 18 + liftY, 2, 2, skin);
      // Pixel cigarette + glowing orange ember!
      rect(ox + 10, oy - 18 + liftY, 4, 1, '#faf8f0');
      px(ox + 10, oy - 18 + liftY, '#d49a52'); // filter
      px(ox + 14, oy - 18 + liftY, puffing ? '#ffae38' : '#f25724'); // hot glowing tip
    } else if (pose === 'paper') {
      // Kacung holding official white report paper forward
      rect(ox + 1, oy - 18, 6, 3, sleeveCol);
      rect(ox + 1, oy - 18, 5, 1, sleeveHi);
      rect(ox + 7, oy - 18, 2, 2, skin);
      // Crisp white document folder
      rect(ox + 7, oy - 23, 6, 7, '#faf7ec');
      line(ox + 8, oy - 21, ox + 11, oy - 21, '#8c8577');
      line(ox + 8, oy - 19, ox + 11, oy - 19, '#8c8577');
    } else if (pose === 'document' || pose === 'point-document') {
      // Pemimpin Warga holding up official evidence document & pointing at it!
      const shake = pose === 'point-document' ? (Math.floor(now / 150) % 2) : 0;
      rect(ox + 1, oy - 19, 6, 3, sleeveCol);
      rect(ox + 7, oy - 19, 2, 2, skin);
      // White legal document with red official seal
      rect(ox + 8, oy - 26 - shake, 7, 9, '#fcf9ee');
      line(ox + 9, oy - 24 - shake, ox + 13, oy - 24 - shake, '#736d62');
      line(ox + 9, oy - 22 - shake, ox + 13, oy - 22 - shake, '#736d62');
      rect(ox + 11, oy - 20 - shake, 2, 2, '#cf3028'); // official red stamp
      if (pose === 'point-document') {
        // Pointing hand tapping document
        rect(ox + 5 + shake, oy - 22, 3, 2, skin);
      }
    } else if (pose === 'shovel') {
      // Holding pixel shovel (sekop)
      rect(ox - 2, oy - 19, 4, 6, sleeveCol);
      rect(ox - 1, oy - 19, 2, 5, sleeveHi);
      rect(ox - 1, oy - 13, 3, 2, skin);
      line(ox + 1, oy - 12, ox + 8, oy - 25, '#8c5f38');
      rect(ox + 6, oy - 29, 5, 5, '#8c99a8');
      rect(ox + 7, oy - 28, 2, 3, '#d1dde8');
    } else if (pose === 'pickaxe') {
      // Holding pixel pickaxe (beliung)
      rect(ox - 2, oy - 19, 4, 6, sleeveCol);
      rect(ox - 1, oy - 19, 2, 5, sleeveHi);
      rect(ox - 1, oy - 13, 3, 2, skin);
      line(ox + 1, oy - 12, ox + 7, oy - 24, '#8c5f38');
      line(ox + 2, oy - 26, ox + 11, oy - 22, '#7d8a99');
      px(ox + 7, oy - 24, '#cbd7e3');
    } else if (pose === 'placard') {
      // Holding wooden protest placard raised high!
      const shake = Math.round(Math.sin(now * 0.015) * 1.2);
      rect(ox + 1, oy - 21, 5, 3, sleeveCol);
      rect(ox + 6, oy - 21, 2, 2, skin);
      // Wooden pole going straight up
      rect(ox + 6, oy - 44 + shake, 2, 26, '#875c38');
    } else {
      // Natural swinging/resting pixel arm matching reference jacket sleeve!
      const ax = ox - 4 + handDx;
      const ay = oy - 19;
      rect(ax, ay, 4, 7, sleeveCol);
      rect(ax, ay, 2, 6, sleeveHi);
      rect(ax + 1, ay + 7, 3, 2, skin);
    }
  }

  // =========================================================================
  // HIGH-LEVEL CHARACTER PRESETS (Bos, Kacung, Mandor, Worker, Leader, Villager)
  // =========================================================================

  function drawPixelCharacter(ctx, cx, feetY, config) {
    const {
      role = 'worker', // 'boss' | 'henchman' | 'foreman' | 'worker' | 'leader' | 'villager'
      variant = 0,
      faceLeft = false,
      anim = 'idle', // 'idle' | 'walk' | 'run' | 'jump' | 'seated'
      animPhase = 0,
      expression = 'neutral',
      speaking = false,
      armPose = 'idle',
      placardText = '',
      sigh = false,
      nodY = 0,
      recoil = 0,
      scale = 1.9,
      now = performance.now(),
      seed = 0
    } = config;

    clearGrid();

    // Natural eye blink every ~3.5s staggered by character seed
    const blinkCycle = ((now * 0.001 + seed * 1.37) % 3.6);
    const blinking = blinkCycle > 3.46 && expression !== 'angry' && expression !== 'shock';

    // Subtle organic breathing / step vertical bounce
    const isRunning = anim === 'run';
    const isWalking = anim === 'walk';
    const isSeated = anim === 'seated';
    const breathY = (!isRunning && !isWalking && anim !== 'jump') ? Math.round(Math.sin(now * 0.004 + seed) * 0.6) : 0;
    const stepBounce = isRunning ? ((Math.floor(animPhase) % 3 === 0) ? -1 : 0) : isWalking ? ((Math.floor(animPhase) % 2 === 1) ? -1 : 0) : 0;
    const ox = ANCHOR_X;
    const oy = FEET_Y + stepBounce;
    const headDrop = Math.round(nodY * 0.5) + breathY;

    // 1. Character Style Palette by Role
    let pantDark = '#1c1d24', pantMid = '#2b2d38', shoeCol = '#23242b', soleCol = '#e6e8ec';
    let jacketDark = '#294d29', jacketMid = '#3d6e38', jacketHi = '#558c47';
    let hairStyle = 'tousled', hairDark = '#3d2415', hairMid = '#633c22', hairLight = '#875534';
    let hatType = 'none', eyeIris = '#2b1d17', mustache = null;

    if (role === 'boss') {
      jacketDark = '#1b1d26'; jacketMid = '#282c38'; jacketHi = '#3d4354';
      hairStyle = 'slicked'; hairDark = '#181a21'; hairMid = '#292d3a'; hairLight = '#8c94a8';
      eyeIris = '#2e3847'; mustache = '#2a2d38';
    } else if (role === 'henchman') {
      pantDark = '#1a1e29'; pantMid = '#272e3f'; shoeCol = '#191a21'; soleCol = '#474954';
      jacketDark = '#21293b'; jacketMid = '#303b54'; jacketHi = '#465575';
      hairStyle = 'parted'; hairDark = '#261a17'; hairMid = '#3f2d27'; hairLight = '#63483f';
    } else if (role === 'foreman') {
      pantDark = '#1d222e'; pantMid = '#2c3447'; shoeCol = '#261c17'; soleCol = '#4d3b2f';
      jacketDark = '#1e2738'; jacketMid = '#2b384f'; jacketHi = '#405270';
      hairStyle = 'short'; hairDark = '#211b1b'; hairMid = '#362d2c'; hairLight = '#544644';
      hatType = 'foreman-helmet'; mustache = '#292220';
    } else if (role === 'worker') {
      pantDark = '#1f232e'; pantMid = '#30384a'; shoeCol = '#261c17'; soleCol = '#524034';
      jacketDark = '#b54312'; jacketMid = '#e3631b'; jacketHi = '#f7852d';
      hairStyle = 'short'; hairDark = '#2b1d15'; hairMid = '#473022'; hairLight = '#6b4833';
      hatType = 'yellow-helmet';
    } else if (role === 'leader') {
      pantDark = '#211c19'; pantMid = '#332b26'; shoeCol = '#3b291e'; soleCol = '#664a37';
      jacketDark = '#4a3324'; jacketMid = '#6b4a34'; jacketHi = '#8a6246';
      hairStyle = 'short'; hairDark = '#1d1a1c'; hairMid = '#2e2a2e'; hairLight = '#4d464d';
      hatType = 'peci';
    } else {
      // Villager crowd — Variant 0 wears the iconic forest-green hoodie from the reference image!
      const palettes = [
        ['#264726', '#386634', '#508546', '#3d2415', '#633c22', '#875534'], // Ref green hoodie + brown hair!
        ['#5c2c22', '#824132', '#a85a45', '#1d191b', '#30292d', '#4d4349'], // Warm rust jacket + dark hair
        ['#2a3d52', '#3d5873', '#587899', '#2b1e16', '#4a3325', '#6e4d39'], // Slate blue jacket + brown hair
        ['#4f3d28', '#73593a', '#96764f', '#241c1a', '#3d302c', '#5e4b44']  // Earthy tan shirt + dark brown hair
      ];
      const p = palettes[variant % palettes.length];
      jacketDark = p[0]; jacketMid = p[1]; jacketHi = p[2];
      hairDark = p[3]; hairMid = p[4]; hairLight = p[5];
      pantDark = '#191a20'; pantMid = '#282a33'; shoeCol = '#23242b'; soleCol = '#e6e8ec';
      hairStyle = 'tousled';
    }

    // 2. Draw Back Arm (subtle behind torso)
    if (!isSeated) {
      const bSw = isRunning ? Math.round(-Math.sin(animPhase * 1.05) * 3) : isWalking ? Math.round(-Math.sin(animPhase * 1.57) * 2) : 0;
      rect(ox + 3 + bSw, oy - 19 + breathY, 3, 7, jacketDark);
      px(ox + 4 + bSw, oy - 12 + breathY, '#e0a274');
    }

    // 3. Draw Dynamic Legs
    drawPixelLegs(ox, oy, anim, animPhase, pantDark, pantMid, shoeCol, soleCol, isSeated);

    // 4. Draw Torso / Outfit (y = oy-21..oy-10, width = 10px: ox-5..ox+4)
    const ty = oy - 21 + breathY;
    rect(ox - 5, ty, 10, 11, jacketMid);
    rect(ox - 5, ty, 3, 11, jacketHi);   // sunlit left side
    rect(ox + 2, ty, 3, 11, jacketDark); // right shadow side

    // Outfit-specific pixel details!
    if (role === 'boss') {
      // White V-neck dress shirt + crimson silk tie + gold pocket square!
      rect(ox - 1, ty, 4, 6, '#f5f4f0');
      rect(ox, ty + 1, 2, 7, '#b81d2a');
      px(ox, ty + 1, '#e33946');
      rect(ox - 4, ty + 4, 2, 1, '#f0cc5c'); // gold pocket square
      // Left hand holding open white report document
      rect(ox - 10, ty + 2, 6, 8, '#faf7ec');
      line(ox - 9, ty + 4, ox - 6, ty + 4, '#878072');
      line(ox - 9, ty + 6, ox - 6, ty + 6, '#878072');
      rect(ox - 6, ty + 6, 2, 2, '#f7c79c'); // hand gripping letter
    } else if (role === 'henchman') {
      // Crisp white shirt collar + dark tie
      rect(ox, ty, 3, 5, '#f2f3f5');
      rect(ox + 1, ty + 1, 1, 5, '#1b2030');
    } else if (role === 'foreman') {
      // Supervisor dark jacket + red collar + neon-yellow reflective H-straps + utility belt
      rect(ox - 1, ty, 4, 2, '#d43628');
      rect(ox - 5, ty + 5, 10, 2, '#e8f560');
      rect(ox - 3, ty + 1, 1, 8, '#e8f560');
      rect(ox + 2, ty + 1, 1, 8, '#e8f560');
      rect(ox - 5, ty + 9, 10, 2, '#211a18');
      px(ox + 1, ty + 9, '#e0b748');
    } else if (role === 'worker') {
      // Orange high-vis vest over dark shirt + bright reflective H-straps + utility belt
      rect(ox - 5, ty + 5, 10, 2, '#e8f560');
      rect(ox - 3, ty + 1, 1, 8, '#e8f560');
      rect(ox + 2, ty + 1, 1, 8, '#e8f560');
      rect(ox - 5, ty + 9, 10, 2, '#211a18');
      px(ox + 1, ty + 9, '#d9b148');
    } else if (role === 'leader') {
      // Traditional batik woven accent stripes + green village scarf
      rect(ox - 5, ty, 10, 2, '#3a5738');
      rect(ox - 4, ty + 4, 8, 1, '#c99d55');
      rect(ox - 4, ty + 7, 8, 1, '#c99d55');
    } else if (variant % 4 === 0) {
      // Reference hoodie details: hood collar, drawstrings & front kangaroo pocket!
      rect(ox - 6, ty - 1, 4, 3, jacketDark); // hood resting at back
      px(ox + 1, ty + 1, jacketDark); // drawstring left
      px(ox + 3, ty + 1, jacketDark); // drawstring right
      rect(ox - 2, ty + 7, 6, 3, jacketDark); // kangaroo pocket
      rect(ox - 1, ty + 8, 4, 2, jacketMid);
    }

    // 5. Draw Head + Dynamic Facial Mimik
    drawPixelHead(ox, oy + headDrop, {
      skin: role === 'foreman' ? '#edb98c' : '#f7c79c',
      skinShade: role === 'foreman' ? '#d19264' : '#df9e72',
      eyeIris,
      expression,
      speaking,
      blinking,
      now,
      hairStyle,
      hairDark,
      hairMid,
      hairLight,
      hatType,
      mustache,
      sigh
    });

    // 6. Draw Front Arm + Action Props
    const armSleeve = role === 'worker' ? '#364054' : jacketMid;
    const armSleeveHi = role === 'worker' ? '#4f5d78' : jacketHi;
    drawPixelArm(ox, oy + breathY, armSleeve, armSleeveHi, '#f7c79c', armPose, anim, animPhase, now, faceLeft, placardText);

    // 7. Apply signature 1px solid dark pixel outline!
    applyOutline(OUTLINE_HEX);

    // 8. Soft ground contact shadow (unless seated behind desk)
    if (!isSeated) {
      ctx.save();
      ctx.fillStyle = 'rgba(14, 10, 10, 0.36)';
      ctx.beginPath();
      ctx.ellipse(cx, feetY + 1, 13 * (scale / 1.9), 3.2 * (scale / 1.9), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Blit crisp pixel sprite to screen!
    const tilt = recoil ? -recoil * 0.28 : (isRunning ? (faceLeft ? -0.09 : 0.09) : 0);
    flushToCanvas(ctx, cx, feetY, scale, faceLeft, tilt);

    // 10. Optional crisp pixel protest placard signboard drawn right on top of the pole (readable left-to-right!)
    if (armPose === 'placard' && placardText) {
      const shake = Math.round(Math.sin(now * 0.015) * 1.2) * scale;
      const poleDir = faceLeft ? -1 : 1;
      const signX = Math.round(cx + poleDir * 7 * scale);
      const signY = Math.round(feetY - 46 * scale + shake);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = OUTLINE_HEX;
      ctx.fillRect(signX - 27, signY - 12, 54, 20);
      ctx.fillStyle = '#f5e8ca';
      ctx.fillRect(signX - 25, signY - 10, 50, 16);
      ctx.fillStyle = '#d9c498';
      ctx.fillRect(signX - 25, signY + 3, 50, 3);
      ctx.fillStyle = '#a81c1c';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(placardText, signX, signY + 1);
      ctx.restore();
    }
  }

  window.drawPixelCharacter = drawPixelCharacter;
})();
