'use strict';

/**
 * ============================================================================
 * ASSET MANAGER — Auto-Transparent Chroma Key, Auto-Trim Bounding Box,
 * Precision Sprite Sheet Slicer (1x4 Ninja, 1x2 Enemy, 1x2 Vertical Tileset,
 * 1x3 Horizontal Projectiles)
 * ============================================================================
 */
class AssetManager {
  constructor() {
    this.totalAssets = 5;
    this.loadedAssets = 0;
    this.isReady = false;

    this.bg = null;
    this.ninja = {
      right: [],
      left: [],
      trimBoxes: [],
      portrait: null
    };
    this.enemy = {
      right: [],
      left: [],
      trimBoxes: []
    };
    this.tiles = {
      cliff: null,
      bridge: null
    };
    this.projectiles = {
      right: [], // [0]: Kunai w/ Red Ribbon, [1]: 4-Point Shuriken w/ Gold Center, [2]: Fire Dragon Wave
      left: []
    };
    this.props = {
      kunai: null,
      lantern: null,
      jar: null,
      crate: null,
      orb: null,
      scroll: null
    };
  }

  getProgress() {
    return Math.min(100, Math.round((this.loadedAssets / this.totalAssets) * 100));
  }

  static createOffscreenCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(width));
    canvas.height = Math.max(1, Math.floor(height));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas, ctx };
  }

  async loadAll(onProgress) {
    this.loadedAssets = 0;
    const notify = () => {
      this.loadedAssets += 1;
      if (typeof onProgress === 'function') {
        onProgress(this.getProgress());
      }
    };

    const [bgRes, ninjaRes, enemyRes, tilesRes, projectilesRes] = await Promise.all([
      this._loadImage('./assets/bg.png').then((img) => {
        notify();
        return img;
      }),
      this._loadImage('./assets/ninja.png').then((img) => {
        notify();
        return img;
      }),
      this._loadImage('./assets/enemy.png').then((img) => {
        notify();
        return img;
      }),
      this._loadImage('./assets/tiles.png').then((img) => {
        notify();
        return img;
      }),
      this._loadImage('./assets/projectiles.png').then((img) => {
        notify();
        return img;
      })
    ]);

    // 1. Background (assets/bg.png)
    this.bg = bgRes || this._buildFallbackBackground();

    // 2. Ninja 1x4 Horizontal Sprite Sheet (assets/ninja.png)
    if (ninjaRes) {
      this._processNinjaSheet(ninjaRes);
    } else {
      this._buildFallbackNinja();
    }

    // 3. Enemy 1x2 Horizontal Sprite Sheet (assets/enemy.png)
    if (enemyRes) {
      this._processEnemySheet(enemyRes);
    } else {
      this._buildFallbackEnemy();
    }

    // 4. Tiles 1x2 Vertical Tileset (assets/tiles.png)
    if (tilesRes) {
      this._processTilesSheet(tilesRes);
    } else {
      this._buildFallbackTiles();
    }

    // 5. Projectiles 1x3 Horizontal Sprite Sheet (assets/projectiles.png)
    if (projectilesRes) {
      this._processProjectilesSheet(projectilesRes);
    } else {
      this._buildFallbackProjectiles();
    }

    // Bake crisp 16-bit auxiliary props (Lantern, Jar, Orb, Scroll + Kunai ref)
    this._bakeAuxiliaryProps();

    this.isReady = true;
  }

  _loadImage(src) {
    return new Promise((resolve) => {
      const __k = String(src).replace(/^\.\//, '');
      const __e = (typeof window !== 'undefined' && window.EMBEDDED_ASSETS) ? window.EMBEDDED_ASSETS[__k] : null;
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        console.warn(`[AssetManager] Could not load ${src}, engaging fallback art.`);
        resolve(null);
      };
      img.src = __e || src;
    });
  }

  /**
   * Converts pure white background pixels and faint background-remover haze
   * into clean transparent pixels (Alpha = 0) on an off-screen canvas.
   */
  _applyWhiteChromaKey(sourceImg) {
    const { canvas, ctx } = AssetManager.createOffscreenCanvas(sourceImg.width, sourceImg.height);
    ctx.drawImage(sourceImg, 0, 0);
    try {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a < 140 || (r > 235 && g > 235 && b > 235)) {
          data[i + 3] = 0;
        }
      }
      ctx.putImageData(imageData, 0, 0);
    } catch (_err) {
      // Safe guard if browser restricts getImageData under strict local file:// origin
    }
    return canvas;
  }

  /**
   * Scans the outer non-transparent pixel boundaries of a canvas.
   */
  _computeTrimBounds(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    try {
      const data = ctx.getImageData(0, 0, w, h).data;
      let minX = w;
      let minY = h;
      let maxX = -1;
      let maxY = -1;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const alpha = data[(y * w + x) * 4 + 3];
          if (alpha > 140) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX >= minX && maxY >= minY) {
        return {
          x: minX,
          y: minY,
          w: maxX - minX + 1,
          h: maxY - minY + 1
        };
      }
    } catch (_err) {
      // Fallback bounds if pixel inspection is blocked
    }
    return { x: 0, y: 0, w, h };
  }

  /**
   * Detects isolated horizontal sprite clusters separated by empty columns,
   * falling back to equal division.
   */
  _sliceHorizontalClusters(keyedCanvas, expectedCount = 3) {
    const w = keyedCanvas.width;
    const h = keyedCanvas.height;
    const ctx = keyedCanvas.getContext('2d');

    try {
      const data = ctx.getImageData(0, 0, w, h).data;
      const colHasPixel = new Uint8Array(w);

      for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
          if (data[(y * w + x) * 4 + 3] > 140) {
            colHasPixel[x] = 1;
            break;
          }
        }
      }

      const clusters = [];
      let inCluster = false;
      let startX = 0;
      const gapTolerance = Math.max(4, Math.floor(w * 0.015));
      let emptyRun = 0;

      for (let x = 0; x < w; x++) {
        if (colHasPixel[x]) {
          if (!inCluster) {
            inCluster = true;
            startX = x;
          }
          emptyRun = 0;
        } else if (inCluster) {
          emptyRun++;
          if (emptyRun > gapTolerance) {
            clusters.push({ startX, endX: x - emptyRun });
            inCluster = false;
          }
        }
      }
      if (inCluster) {
        clusters.push({ startX, endX: w - 1 });
      }

      if (clusters.length === expectedCount) {
        return clusters.map((c) => {
          const sliceW = Math.max(1, c.endX - c.startX + 1);
          const raw = this._sliceCanvas(keyedCanvas, c.startX, 0, sliceW, h);
          const trim = this._computeTrimBounds(raw);
          return this._sliceCanvas(raw, trim.x, trim.y, trim.w, trim.h);
        });
      }
    } catch (_err) {
      // Fallback to equal division below
    }

    const frameW = Math.floor(w / expectedCount);
    const slices = [];
    for (let i = 0; i < expectedCount; i++) {
      const rawFrame = this._sliceCanvas(keyedCanvas, i * frameW, 0, frameW, h);
      const trim = this._computeTrimBounds(rawFrame);
      slices.push(this._sliceCanvas(rawFrame, trim.x, trim.y, trim.w, trim.h));
    }
    return slices;
  }

  /**
   * Detects isolated vertical sprite clusters separated by empty rows.
   */
  _sliceVerticalClusters(keyedCanvas, expectedCount = 2) {
    const w = keyedCanvas.width;
    const h = keyedCanvas.height;
    const ctx = keyedCanvas.getContext('2d');

    try {
      const data = ctx.getImageData(0, 0, w, h).data;
      const rowHasPixel = new Uint8Array(h);

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 140) {
            rowHasPixel[y] = 1;
            break;
          }
        }
      }

      const clusters = [];
      let inCluster = false;
      let startY = 0;
      const gapTolerance = Math.max(4, Math.floor(h * 0.02));
      let emptyRun = 0;

      for (let y = 0; y < h; y++) {
        if (rowHasPixel[y]) {
          if (!inCluster) {
            inCluster = true;
            startY = y;
          }
          emptyRun = 0;
        } else if (inCluster) {
          emptyRun++;
          if (emptyRun > gapTolerance) {
            clusters.push({ startY, endY: y - emptyRun });
            inCluster = false;
          }
        }
      }
      if (inCluster) {
        clusters.push({ startY, endY: h - 1 });
      }

      if (clusters.length === expectedCount) {
        return clusters.map((c) => {
          const sliceH = Math.max(1, c.endY - c.startY + 1);
          const raw = this._sliceCanvas(keyedCanvas, 0, c.startY, w, sliceH);
          const trim = this._computeTrimBounds(raw);
          return this._sliceCanvas(raw, trim.x, trim.y, trim.w, trim.h);
        });
      }
    } catch (_err) {
      // Fallback to equal division below
    }

    const halfH = Math.floor(h / expectedCount);
    const slices = [];
    for (let i = 0; i < expectedCount; i++) {
      const raw = this._sliceCanvas(keyedCanvas, 0, i * halfH, w, halfH);
      const trim = this._computeTrimBounds(raw);
      slices.push(this._sliceCanvas(raw, trim.x, trim.y, trim.w, trim.h));
    }
    return slices;
  }

  _isSpriteSolid(canvas, minSolidRatio = 0.25) {
    if (!canvas || canvas.width < 10 || canvas.height < 6) return false;
    try {
      const ctx = canvas.getContext('2d');
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let solid = 0;
      const total = canvas.width * canvas.height;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 180) solid++;
      }
      return solid / total >= minSolidRatio;
    } catch (_err) {
      return true;
    }
  }

  _sliceCanvas(source, sx, sy, sw, sh) {
    const { canvas, ctx } = AssetManager.createOffscreenCanvas(sw, sh);
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
    return canvas;
  }

  _flipHorizontal(source) {
    const { canvas, ctx } = AssetManager.createOffscreenCanvas(source.width, source.height);
    ctx.translate(source.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, 0, 0);
    return canvas;
  }

  /**
   * Processes assets/ninja.png (1x4 Horizontal Sprite Sheet):
   * 0: Idle (+ auto-crops head portrait for HUD)
   * 1: Run
   * 2: Jump / Fall
   * 3: Slash Attack (with red-white crescent arc)
   */
  _processNinjaSheet(img) {
    const keyed = this._applyWhiteChromaKey(img);
    const frameW = Math.floor(keyed.width / 4);
    const frameH = keyed.height;

    this.ninja.right = [];
    this.ninja.left = [];
    this.ninja.trimBoxes = [];

    for (let i = 0; i < 4; i++) {
      const rawFrame = this._sliceCanvas(keyed, i * frameW, 0, frameW, frameH);
      const trim = this._computeTrimBounds(rawFrame);
      const cropped = this._sliceCanvas(rawFrame, trim.x, trim.y, trim.w, trim.h);
      this.ninja.right.push(cropped);
      this.ninja.left.push(this._flipHorizontal(cropped));
      this.ninja.trimBoxes.push(trim);
    }

    // Auto-crop Ninja head/mask from Frame 0 (Idle) for Top-Left HUD Portrait
    const idleFrame = this.ninja.right[0];
    const headSize = Math.max(16, Math.floor(Math.min(idleFrame.width * 0.65, idleFrame.height * 0.42)));
    const headX = Math.max(0, Math.floor(idleFrame.width * 0.32));
    const headY = Math.max(0, Math.floor(idleFrame.height * 0.14));
    const { canvas: portraitCanvas, ctx: pCtx } = AssetManager.createOffscreenCanvas(36, 36);
    pCtx.drawImage(idleFrame, headX, headY, headSize, headSize, 0, 0, 36, 36);
    this.ninja.portrait = portraitCanvas;
  }

  /**
   * Processes assets/enemy.png (1x2 Horizontal Sprite Sheet):
   * 0: Walk / Patrol
   * 1: Lunging Spear Attack
   */
  _processEnemySheet(img) {
    const keyed = this._applyWhiteChromaKey(img);
    const frames = this._sliceHorizontalClusters(keyed, 2);

    this.enemy.right = [];
    this.enemy.left = [];
    this.enemy.trimBoxes = [];

    for (let i = 0; i < frames.length; i++) {
      const cropped = frames[i];
      this.enemy.right.push(cropped);
      this.enemy.left.push(this._flipHorizontal(cropped));
      this.enemy.trimBoxes.push({ x: 0, y: 0, w: cropped.width, h: cropped.height });
    }
  }

  /**
   * Processes assets/tiles.png (1x2 Vertical Tileset):
   * Top Half: Mossy Stone Cliff (type: "cliff")
   * Bottom Half: Rope-Tied Wooden Bridge (type: "bridge")
   * Requires solid pixel density so eroded background-removed tiles cleanly use
   * the 16-bit pixel-art stone cliff & wooden bridge instead of disappearing.
   */
  _processTilesSheet(img) {
    this._buildFallbackTiles();
    const fallbackCliff = this.tiles.cliff;
    const fallbackBridge = this.tiles.bridge;

    const keyed = this._applyWhiteChromaKey(img);
    const parts = this._sliceVerticalClusters(keyed, 2);

    this.tiles.cliff = this._isSpriteSolid(parts[0], 0.58) ? parts[0] : fallbackCliff;
    this.tiles.bridge = this._isSpriteSolid(parts[1], 0.42) ? parts[1] : fallbackBridge;
  }

  /**
   * Processes assets/projectiles.png (1x3 Horizontal + auto flipX):
   * Frame 0: Silver Throwing Kunai w/ Red Ribbon Handle
   * Frame 1: Four-Pointed Metallic Ninja Shuriken Star w/ Gold Center
   * Frame 2: Roaring Crimson & Golden-Orange Japanese Fire Dragon Head + Flame Wave
   */
  _processProjectilesSheet(img) {
    this._buildFallbackProjectiles();
    const fbRight = [...this.projectiles.right];
    const fbLeft = [...this.projectiles.left];

    const keyed = this._applyWhiteChromaKey(img);
    const frames = this._sliceHorizontalClusters(keyed, 3);

    this.projectiles.right = [];
    this.projectiles.left = [];

    for (let i = 0; i < 3; i++) {
      const cropped = frames[i];
      if (this._isSpriteSolid(cropped, 0.22)) {
        this.projectiles.right.push(cropped);
        this.projectiles.left.push(this._flipHorizontal(cropped));
      } else {
        this.projectiles.right.push(fbRight[i]);
        this.projectiles.left.push(fbLeft[i]);
      }
    }
  }

  _bakeAuxiliaryProps() {
    // Keep props.kunai synced with Frame 0 of projectiles
    this.props.kunai = this.projectiles.right[0] || null;

    // Red Paper Lantern (20x28)
    const { canvas: lantern, ctx: lCtx } = AssetManager.createOffscreenCanvas(20, 28);
    lCtx.fillStyle = '#090a0f';
    lCtx.fillRect(8, 0, 4, 4);
    lCtx.fillStyle = '#f59e0b';
    lCtx.fillRect(5, 4, 10, 3);
    lCtx.fillRect(5, 22, 10, 3);
    lCtx.fillStyle = '#dc2626';
    lCtx.fillRect(3, 7, 14, 15);
    lCtx.fillStyle = '#f87171';
    lCtx.fillRect(5, 9, 10, 11);
    lCtx.fillStyle = '#fef08a';
    lCtx.fillRect(7, 11, 6, 7);
    lCtx.fillStyle = '#991b1b';
    lCtx.fillRect(3, 12, 14, 1);
    lCtx.fillRect(3, 16, 14, 1);
    lCtx.fillRect(9, 25, 2, 3);
    this.props.lantern = lantern;

    // Ceramic Jar (24x28)
    const { canvas: jar, ctx: jCtx } = AssetManager.createOffscreenCanvas(24, 28);
    jCtx.fillStyle = '#090a0f';
    jCtx.fillRect(6, 2, 12, 4);
    jCtx.fillRect(4, 6, 16, 18);
    jCtx.fillRect(6, 24, 12, 4);
    jCtx.fillStyle = '#7c2d12';
    jCtx.fillRect(5, 7, 14, 16);
    jCtx.fillStyle = '#c2410c';
    jCtx.fillRect(7, 8, 9, 13);
    jCtx.fillStyle = '#fb923c';
    jCtx.fillRect(8, 9, 3, 10);
    jCtx.fillStyle = '#f59e0b';
    jCtx.fillRect(7, 3, 10, 3);
    this.props.jar = jar;

    // Health Orb (18x18)
    const { canvas: orb, ctx: oCtx } = AssetManager.createOffscreenCanvas(18, 18);
    oCtx.fillStyle = '#064e3b';
    oCtx.fillRect(4, 2, 10, 14);
    oCtx.fillRect(2, 4, 14, 10);
    oCtx.fillStyle = '#10b981';
    oCtx.fillRect(4, 4, 10, 10);
    oCtx.fillStyle = '#6ee7b7';
    oCtx.fillRect(5, 5, 6, 6);
    oCtx.fillStyle = '#ffffff';
    oCtx.fillRect(6, 6, 3, 3);
    this.props.orb = orb;

    // Golden Scroll (22x16)
    const { canvas: scroll, ctx: sCtx } = AssetManager.createOffscreenCanvas(22, 16);
    sCtx.fillStyle = '#090a0f';
    sCtx.fillRect(1, 2, 20, 12);
    sCtx.fillStyle = '#fef3c7';
    sCtx.fillRect(4, 4, 14, 8);
    sCtx.fillStyle = '#f59e0b';
    sCtx.fillRect(2, 3, 3, 10);
    sCtx.fillRect(17, 3, 3, 10);
    sCtx.fillStyle = '#e11d48';
    sCtx.fillRect(10, 4, 2, 8);
    this.props.scroll = scroll;
  }

  _buildFallbackBackground() {
    const { canvas, ctx } = AssetManager.createOffscreenCanvas(960, 540);
    const grad = ctx.createLinearGradient(0, 0, 0, 540);
    grad.addColorStop(0, '#070614');
    grad.addColorStop(0.6, '#1a0c28');
    grad.addColorStop(1, '#2b0d24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(680, 150, 68, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
  }

  _buildFallbackNinja() {
    for (let i = 0; i < 4; i++) {
      const w = i === 3 ? 68 : 36;
      const { canvas, ctx } = AssetManager.createOffscreenCanvas(w, 46);
      ctx.fillStyle = '#1e2238';
      ctx.fillRect(8, 12, 20, 32);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(6, 8, 24, 5);
      ctx.fillStyle = '#f1c29b';
      ctx.fillRect(12, 13, 12, 5);
      if (i === 3) {
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(28, 6, 36, 32);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(32, 10, 28, 24);
      }
      this.ninja.right.push(canvas);
      this.ninja.left.push(this._flipHorizontal(canvas));
      this.ninja.trimBoxes.push({ x: 0, y: 0, w, h: 46 });
    }
    this.ninja.portrait = this._sliceCanvas(this.ninja.right[0], 4, 4, 28, 28);
  }

  _buildFallbackEnemy() {
    for (let i = 0; i < 2; i++) {
      const w = i === 1 ? 56 : 42;
      const { canvas, ctx } = AssetManager.createOffscreenCanvas(w, 46);
      ctx.fillStyle = '#334155';
      ctx.fillRect(10, 12, 22, 32);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(6, 6, 30, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 24, w, 4);
      this.enemy.right.push(canvas);
      this.enemy.left.push(this._flipHorizontal(canvas));
      this.enemy.trimBoxes.push({ x: 0, y: 0, w, h: 46 });
    }
  }

  _buildFallbackTiles() {
    // 16-Bit Mossy Stone Cliff (48x48)
    const { canvas: cliff, ctx: cCtx } = AssetManager.createOffscreenCanvas(48, 48);
    cCtx.fillStyle = '#090d16';
    cCtx.fillRect(0, 0, 48, 48);

    // Chiseled dark indigo-slate stone blocks
    cCtx.fillStyle = '#1e293b';
    cCtx.fillRect(1, 9, 21, 16);
    cCtx.fillRect(24, 9, 23, 16);
    cCtx.fillRect(0, 27, 13, 19);
    cCtx.fillRect(15, 27, 21, 19);
    cCtx.fillRect(38, 27, 10, 19);

    // Stone bevel highlights & shadow edges
    cCtx.fillStyle = '#334155';
    cCtx.fillRect(2, 10, 19, 3);
    cCtx.fillRect(25, 10, 21, 3);
    cCtx.fillRect(16, 28, 19, 3);
    cCtx.fillStyle = '#0f172a';
    cCtx.fillRect(2, 22, 19, 3);
    cCtx.fillRect(25, 22, 21, 3);

    // Top Mossy Turf Layer
    cCtx.fillStyle = '#064e3b';
    cCtx.fillRect(0, 0, 48, 9);
    cCtx.fillStyle = '#059669';
    cCtx.fillRect(0, 0, 48, 6);
    cCtx.fillStyle = '#34d399';
    cCtx.fillRect(3, 1, 11, 2);
    cCtx.fillRect(22, 1, 15, 2);
    cCtx.fillRect(41, 1, 5, 2);
    // Hanging moss tufts
    cCtx.fillStyle = '#059669';
    cCtx.fillRect(6, 6, 4, 4);
    cCtx.fillRect(28, 6, 5, 5);
    cCtx.fillRect(42, 6, 3, 3);
    this.tiles.cliff = cliff;

    // 16-Bit Rope-Tied Wooden Bridge (48x20)
    const { canvas: bridge, ctx: bCtx } = AssetManager.createOffscreenCanvas(48, 20);
    bCtx.fillStyle = '#090a0f';
    bCtx.fillRect(0, 4, 48, 13);
    bCtx.fillStyle = '#78350f';
    bCtx.fillRect(1, 5, 22, 11);
    bCtx.fillRect(25, 5, 22, 11);
    bCtx.fillStyle = '#b45309';
    bCtx.fillRect(2, 6, 20, 4);
    bCtx.fillRect(26, 6, 20, 4);
    bCtx.fillStyle = '#d97706';
    bCtx.fillRect(3, 7, 18, 2);
    bCtx.fillRect(27, 7, 18, 2);
    // Golden Hemp Rope Lashings
    bCtx.fillStyle = '#f59e0b';
    bCtx.fillRect(0, 2, 48, 2);
    bCtx.fillRect(9, 4, 3, 14);
    bCtx.fillRect(36, 4, 3, 14);
    bCtx.fillStyle = '#fde047';
    bCtx.fillRect(10, 4, 1, 14);
    bCtx.fillRect(37, 4, 1, 14);
    this.tiles.bridge = bridge;
  }

  /**
   * 16-Bit Ninja Gaiden Style Pixel-Art Projectiles (Sharp Crisp Pixel Edges):
   * 0: Sleek silver throwing kunai knife with a red ribbon handle
   * 1: Four-pointed metallic ninja shuriken star with gold center
   * 2: Roaring crimson and golden-orange Japanese fire dragon head + swirling flame wave
   */
  _buildFallbackProjectiles() {
    // ------------------------------------------------------------------------
    // 0. SLEEK SILVER THROWING KUNAI WITH RED RIBBON HANDLE (30x12)
    // ------------------------------------------------------------------------
    const { canvas: kunai, ctx: kCtx } = AssetManager.createOffscreenCanvas(30, 12);
    kCtx.fillStyle = '#090a0f';
    kCtx.fillRect(0, 1, 8, 4);
    kCtx.fillRect(1, 7, 7, 4);
    kCtx.fillStyle = '#be123c';
    kCtx.fillRect(1, 2, 6, 2);
    kCtx.fillRect(2, 8, 5, 2);
    kCtx.fillStyle = '#fb7185';
    kCtx.fillRect(3, 2, 4, 1);
    kCtx.fillRect(4, 8, 3, 1);

    kCtx.fillStyle = '#090a0f';
    kCtx.fillRect(7, 3, 8, 6);
    kCtx.fillStyle = '#475569';
    kCtx.fillRect(8, 4, 2, 4);
    kCtx.fillStyle = '#e11d48';
    kCtx.fillRect(10, 4, 4, 4);
    kCtx.fillStyle = '#1e293b';
    kCtx.fillRect(11, 4, 1, 4);

    kCtx.fillStyle = '#090a0f';
    kCtx.fillRect(14, 2, 5, 8);
    kCtx.fillRect(19, 3, 6, 6);
    kCtx.fillRect(25, 4, 4, 4);
    kCtx.fillRect(29, 5, 1, 2);

    kCtx.fillStyle = '#ffffff';
    kCtx.fillRect(15, 3, 6, 2);
    kCtx.fillRect(21, 4, 6, 1);
    kCtx.fillRect(27, 5, 2, 1);

    kCtx.fillStyle = '#cbd5e1';
    kCtx.fillRect(15, 5, 12, 2);

    kCtx.fillStyle = '#64748b';
    kCtx.fillRect(15, 7, 6, 2);
    kCtx.fillRect(21, 7, 5, 1);

    // ------------------------------------------------------------------------
    // 1. FOUR-POINTED METALLIC NINJA SHURIKEN STAR WITH GOLD CENTER (26x26)
    // ------------------------------------------------------------------------
    const { canvas: shuriken, ctx: shCtx } = AssetManager.createOffscreenCanvas(26, 26);
    shCtx.fillStyle = '#090a0f';
    shCtx.fillRect(11, 0, 4, 26);
    shCtx.fillRect(9, 4, 8, 18);
    shCtx.fillRect(0, 11, 26, 4);
    shCtx.fillRect(4, 9, 18, 8);
    shCtx.fillRect(7, 7, 12, 12);

    // Top & Bottom Blades
    shCtx.fillStyle = '#f8fafc';
    shCtx.fillRect(12, 1, 1, 8);
    shCtx.fillRect(11, 5, 2, 4);
    shCtx.fillRect(12, 17, 1, 8);
    shCtx.fillRect(11, 17, 2, 4);
    shCtx.fillStyle = '#64748b';
    shCtx.fillRect(13, 1, 1, 8);
    shCtx.fillRect(13, 5, 2, 4);
    shCtx.fillRect(13, 17, 1, 8);
    shCtx.fillRect(13, 17, 2, 4);

    // Left & Right Blades
    shCtx.fillStyle = '#f8fafc';
    shCtx.fillRect(1, 12, 8, 1);
    shCtx.fillRect(5, 11, 4, 2);
    shCtx.fillRect(17, 12, 8, 1);
    shCtx.fillRect(17, 11, 4, 2);
    shCtx.fillStyle = '#64748b';
    shCtx.fillRect(1, 13, 8, 1);
    shCtx.fillRect(5, 13, 4, 2);
    shCtx.fillRect(17, 13, 8, 1);
    shCtx.fillRect(17, 13, 4, 2);

    // Gold Center Hub
    shCtx.fillStyle = '#b45309';
    shCtx.fillRect(8, 8, 10, 10);
    shCtx.fillStyle = '#f59e0b';
    shCtx.fillRect(9, 9, 8, 8);
    shCtx.fillStyle = '#fde047';
    shCtx.fillRect(9, 9, 4, 4);
    shCtx.fillStyle = '#090a0f';
    shCtx.fillRect(11, 11, 4, 4);

    // ------------------------------------------------------------------------
    // 2. ROARING CRIMSON & GOLDEN-ORANGE JAPANESE FIRE DRAGON HEAD + WAVE (132x76)
    // ------------------------------------------------------------------------
    const { canvas: dragon, ctx: dCtx } = AssetManager.createOffscreenCanvas(132, 76);

    // Swirling Flame Energy Wave Tail
    dCtx.fillStyle = '#9f1239';
    dCtx.fillRect(4, 26, 22, 24);
    dCtx.fillRect(20, 18, 28, 36);
    dCtx.fillRect(42, 12, 34, 48);
    dCtx.fillRect(14, 14, 14, 8);
    dCtx.fillRect(30, 8, 16, 8);
    dCtx.fillRect(16, 54, 16, 8);
    dCtx.fillRect(36, 58, 18, 8);

    dCtx.fillStyle = '#e11d48';
    dCtx.fillRect(8, 28, 20, 18);
    dCtx.fillRect(24, 22, 26, 28);
    dCtx.fillRect(46, 16, 30, 40);

    dCtx.fillStyle = '#f97316';
    dCtx.fillRect(14, 31, 18, 12);
    dCtx.fillRect(28, 25, 24, 22);
    dCtx.fillRect(48, 20, 28, 32);
    dCtx.fillRect(22, 16, 10, 6);
    dCtx.fillRect(26, 52, 12, 6);

    dCtx.fillStyle = '#facc15';
    dCtx.fillRect(24, 33, 16, 8);
    dCtx.fillRect(38, 27, 22, 18);
    dCtx.fillRect(56, 24, 20, 24);

    // Swept-Back Golden Dragon Horns & Crimson Mane
    dCtx.fillStyle = '#090a0f';
    dCtx.fillRect(60, 4, 24, 8);
    dCtx.fillRect(54, 2, 10, 6);
    dCtx.fillStyle = '#f59e0b';
    dCtx.fillRect(62, 5, 20, 6);
    dCtx.fillStyle = '#fde047';
    dCtx.fillRect(56, 3, 18, 3);

    dCtx.fillStyle = '#be123c';
    dCtx.fillRect(64, 12, 18, 12);
    dCtx.fillRect(62, 50, 20, 14);
    dCtx.fillStyle = '#f43f5e';
    dCtx.fillRect(66, 14, 14, 8);

    // Roaring Japanese Dragon Head
    dCtx.fillStyle = '#090a0f';
    dCtx.fillRect(74, 12, 42, 24);
    dCtx.fillRect(112, 14, 16, 18);
    dCtx.fillRect(122, 10, 6, 8);

    dCtx.fillStyle = '#be123c';
    dCtx.fillRect(76, 14, 38, 20);
    dCtx.fillRect(112, 16, 14, 14);

    dCtx.fillStyle = '#f97316';
    dCtx.fillRect(80, 16, 24, 6);
    dCtx.fillRect(114, 18, 10, 8);
    dCtx.fillStyle = '#fde047';
    dCtx.fillRect(84, 17, 14, 3);
    dCtx.fillRect(123, 11, 4, 6);

    // Glowing Dragon Eye
    dCtx.fillStyle = '#090a0f';
    dCtx.fillRect(92, 21, 10, 7);
    dCtx.fillStyle = '#fde047';
    dCtx.fillRect(93, 22, 8, 5);
    dCtx.fillStyle = '#ffffff';
    dCtx.fillRect(96, 23, 4, 3);

    // Roaring Open Mouth & Blazing Throat
    dCtx.fillStyle = '#f97316';
    dCtx.fillRect(82, 34, 34, 18);
    dCtx.fillStyle = '#fde047';
    dCtx.fillRect(84, 36, 26, 12);
    dCtx.fillStyle = '#ffffff';
    dCtx.fillRect(86, 39, 16, 6);

    // Upper Fangs
    dCtx.fillStyle = '#ffffff';
    dCtx.fillRect(102, 33, 4, 6);
    dCtx.fillRect(110, 33, 4, 7);
    dCtx.fillRect(118, 31, 5, 8);

    // Lower Roaring Jaw
    dCtx.fillStyle = '#090a0f';
    dCtx.fillRect(76, 50, 44, 14);
    dCtx.fillRect(114, 46, 12, 14);
    dCtx.fillStyle = '#be123c';
    dCtx.fillRect(78, 52, 40, 10);
    dCtx.fillRect(114, 48, 10, 10);
    dCtx.fillStyle = '#f97316';
    dCtx.fillRect(82, 54, 30, 5);
    dCtx.fillStyle = '#facc15';
    dCtx.fillRect(72, 60, 14, 6);

    // Lower Fangs
    dCtx.fillStyle = '#ffffff';
    dCtx.fillRect(100, 46, 4, 6);
    dCtx.fillRect(108, 45, 4, 7);
    dCtx.fillRect(116, 42, 5, 8);

    this.projectiles.right = [kunai, shuriken, dragon];
    this.projectiles.left = [
      this._flipHorizontal(kunai),
      this._flipHorizontal(shuriken),
      this._flipHorizontal(dragon)
    ];
  }
}