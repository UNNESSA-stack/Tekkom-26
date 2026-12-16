'use strict';

/**
 * ============================================================================
 * MAIN ENGINE — NEO-EDO CYBER-SHINOBI EDITION (main.js)
 * Features:
 * - Pixel-Art Awakened Solar-Crimson Flame Katana (Connected-Component Blade
 *   Reforge + Crisp Pixel Crescent Flame Aura & Embers)
 * - Smart Cluster Sprite Slicer + Auto-Headband HUD Portrait Scanner
 * - Custom Keybinds, Top-10 Leaderboard, Velocity Look-Ahead Camera,
 *   Target-Lock Crimson Domain, and Multi-Phase Boss Kurogane Telemetry
 * ============================================================================
 */

const STORAGE_KEYS = Object.freeze({
  SETTINGS: 'ninja_moon_slash_settings_v1',
  LEADERBOARD: 'ninja_moon_slash_leaderboard_v1'
});

const DEFAULT_KEYBINDS = Object.freeze({
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'Space',
  slash: 'KeyZ',
  kunai: 'KeyX',
  ultimate: 'KeyC',
  dash: 'ShiftLeft'
});

const ACTION_LABELS = Object.freeze({
  left: 'MOVE LEFT',
  right: 'MOVE RIGHT',
  jump: 'JUMP',
  slash: 'SLASH ATTACK',
  kunai: 'THROW KUNAI',
  ultimate: 'CRIMSON DOMAIN ULT',
  dash: 'SHADOW DASH'
});

/**
 * ----------------------------------------------------------------------------
 * SETTINGS MANAGER (Volume + Custom Keybinds persisted in localStorage)
 * ----------------------------------------------------------------------------
 */
class SettingsManager {
  constructor(sound) {
    this.sound = sound;
    this.bgmVolume = 55;
    this.sfxVolume = 75;
    this.bgmMuted = false;
    this.keybinds = { ...DEFAULT_KEYBINDS };
    this.load();
    this.applyAudio();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.bgmVolume === 'number') this.bgmVolume = parsed.bgmVolume;
      if (typeof parsed.sfxVolume === 'number') this.sfxVolume = parsed.sfxVolume;
      if (typeof parsed.bgmMuted === 'boolean') this.bgmMuted = parsed.bgmMuted;
      if (parsed.keybinds && typeof parsed.keybinds === 'object') {
        this.keybinds = { ...DEFAULT_KEYBINDS, ...parsed.keybinds };
      }
    } catch (_err) {
      // Ignore storage errors and keep defaults
    }
  }

  save() {
    try {
      localStorage.setItem(
        STORAGE_KEYS.SETTINGS,
        JSON.stringify({
          bgmVolume: this.bgmVolume,
          sfxVolume: this.sfxVolume,
          bgmMuted: this.bgmMuted,
          keybinds: this.keybinds
        })
      );
    } catch (_err) {
      // Ignore quota errors
    }
  }

  applyAudio() {
    this.sound.setBgmVolume(this.bgmVolume / 100);
    this.sound.setBgmMuted(this.bgmMuted);
    this.sound.setSfxVolume(this.sfxVolume / 100);
  }

  rebindAction(targetAction, newCode) {
    const oldCode = this.keybinds[targetAction];
    let swappedAction = null;

    for (const [action, assignedCode] of Object.entries(this.keybinds)) {
      if (action !== targetAction && assignedCode === newCode) {
        this.keybinds[action] = oldCode;
        swappedAction = action;
        break;
      }
    }

    this.keybinds[targetAction] = newCode;
    this.save();
    return swappedAction;
  }

  resetDefaults() {
    this.bgmVolume = 55;
    this.sfxVolume = 75;
    this.bgmMuted = false;
    this.keybinds = { ...DEFAULT_KEYBINDS };
    this.applyAudio();
    this.save();
  }
}

/**
 * ----------------------------------------------------------------------------
 * LEADERBOARD MANAGER (Top 10 Arcade High Scores in localStorage)
 * ----------------------------------------------------------------------------
 */
class LeaderboardManager {
  constructor() {
    this.entries = [];
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.LEADERBOARD);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.entries = parsed;
          this._sortAndTrim();
          return;
        }
      }
    } catch (_err) {
      // Seed defaults below
    }

    this.entries = [
      { name: 'HAYABUSA', score: 12500, combo: 18 },
      { name: 'KAGE', score: 9800, combo: 14 },
      { name: 'MUSASHI', score: 7600, combo: 11 },
      { name: 'HANZO', score: 5400, combo: 8 },
      { name: 'KUNOICHI', score: 3200, combo: 6 }
    ];
    this.save();
  }

  _sortAndTrim() {
    this.entries.sort((a, b) => b.score - a.score || b.combo - a.combo);
    if (this.entries.length > 10) {
      this.entries = this.entries.slice(0, 10);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(this.entries));
    } catch (_err) {
      // Ignore quota errors
    }
  }

  qualifies(score) {
    if (score <= 0) return false;
    if (this.entries.length < 10) return true;
    return score > this.entries[this.entries.length - 1].score;
  }

  addRecord(rawName, score, combo) {
    const cleanName =
      (rawName || 'SHINOBI')
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 8) || 'SHINOBI';

    this.entries.push({
      name: cleanName,
      score: Math.floor(score),
      combo: Math.floor(combo)
    });
    this._sortAndTrim();
    this.save();
  }
}

/**
 * ----------------------------------------------------------------------------
 * CINEMATIC CAMERA (Velocity Look-Ahead + Directional Shake + Hit-Stop)
 * ----------------------------------------------------------------------------
 */
class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.lookAheadX = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeMag = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.hitStopTimer = 0;
    this.lockedToBoss = false;
  }

  reset() {
    this.x = 0;
    this.y = 0;
    this.lookAheadX = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeMag = 0;
    this.hitStopTimer = 0;
    this.lockedToBoss = false;
  }

  triggerHitStop(duration = 0.038) {
    this.hitStopTimer = Math.max(this.hitStopTimer, duration);
  }

  triggerShake(dirX, dirY, mag) {
    this.shakeDirX = dirX;
    this.shakeDirY = dirY;
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  update(dt, player, logicalWidth) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
    }

    if (player.x >= ENT_CONST.BOSS_TRIGGER_X) {
      this.lockedToBoss = true;
    }

    if (this.lockedToBoss) {
      const arenaTarget = Math.min(
        ENT_CONST.LEVEL_WIDTH - logicalWidth,
        ENT_CONST.BOSS_ARENA_LEFT
      );
      this.x += (arenaTarget - this.x) * 0.085;
    } else {
      const velocityBoost = Math.max(-48, Math.min(48, player.vx * 0.14));
      const targetLookAhead = player.facing * 96 + velocityBoost;
      this.lookAheadX += (targetLookAhead - this.lookAheadX) * 0.08;
      const targetX = Math.max(
        0,
        Math.min(
          ENT_CONST.LEVEL_WIDTH - logicalWidth,
          player.x + player.w * 0.5 + this.lookAheadX - logicalWidth * 0.42
        )
      );
      this.x += (targetX - this.x) * 0.13;
    }

    if (this.shakeMag > 0.15) {
      const jx = (Math.random() * 2 - 1) * this.shakeMag * 0.65 + this.shakeDirX * this.shakeMag * 0.5;
      const jy = (Math.random() * 2 - 1) * this.shakeMag * 0.65 + this.shakeDirY * this.shakeMag * 0.5;
      this.shakeX = Math.round(jx);
      this.shakeY = Math.round(jy);
      this.shakeMag *= Math.pow(0.84, dt * 60);
    } else {
      this.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  get renderX() {
    return Math.round(this.x + this.shakeX);
  }

  get renderY() {
    return Math.round(this.y + this.shakeY);
  }
}

/**
 * ----------------------------------------------------------------------------
 * MAIN GAME ENGINE CONTROLLER
 * ----------------------------------------------------------------------------
 */
class GameEngine {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');

    this.baseLogicalHeight = 540;
    this.logicalWidth = 960;
    this.logicalHeight = 540;
    this.handleResize();

    this.assets = new AssetManager();
    this.sound = new SoundFX();
    this.settings = new SettingsManager(this.sound);
    this.leaderboard = new LeaderboardManager();
    this.camera = new Camera();
    this.particles = new ParticleSystem();
    this.level = new LevelManager();
    this.player = new Player(96, 424);

    this.emberTimer = 0;

    // State: LOADING | MENU | PLAYING | PAUSED | VICTORY | GAMEOVER
    this.state = 'LOADING';
    this.settingsReturnState = 'MENU';
    this.listeningAction = null;

    this.keysDown = new Set();
    this.justPressed = new Set();

    this.score = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.kills = 0;
    this.projectiles = [];
    this.scoreSubmitted = false;
    this.hudClock = 0;

    // Jutsu 4: Crimson Domain: Tsukikage Cinematic State
    this.domainTimer = 0;
    this.domainDuration = 0.55;
    this.domainFadeTimer = 0;
    this.domainFlashTimer = 0;
    this.domainSlashesTriggered = 0;

    this.stepMs = 1000 / 60;
    this.dt = 1 / 60;
    this.lastTimestamp = 0;
    this.accumulator = 0;

    this._bindEvents();
    this._syncSettingsUI();
    this._renderLeaderboardTable();
  }

  handleResize() {
    const winW = Math.max(1, window.innerWidth);
    const winH = Math.max(1, window.innerHeight);
    const aspect = winW / winH;

    this.logicalHeight = this.baseLogicalHeight;
    this.logicalWidth = Math.max(480, Math.floor(this.baseLogicalHeight * aspect));

    this.canvas.width = this.logicalWidth;
    this.canvas.height = this.logicalHeight;
    this.ctx.imageSmoothingEnabled = false;
  }

  async init() {
    this.lastTimestamp = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));

    await this.assets.loadAll();
    await this._rebuildCleanNinjaSprites();
    this.setState('MENU');
  }

  _loadImageSafe(src) {
    return new Promise((resolve) => {
      const __k = String(src).replace(/^\.\//, '');
      const __e = (typeof window !== 'undefined' && window.EMBEDDED_ASSETS) ? window.EMBEDDED_ASSETS[__k] : null;
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = __e || src;
    });
  }

  /**
   * Smart Cluster Sprite Slicer + Outer Background Flood-Fill Cleaner +
   * Connected-Component Pixel-Art Solar-Crimson Flame Katana Reforge +
   * Headband-Tracking HUD Portrait Cropper
   */
  async _rebuildCleanNinjaSprites() {
    if (!this.assets || !this.assets.ninja) return;

    const img =
      (await this._loadImageSafe('./assets/ninja.png')) ||
      (await this._loadImageSafe('./assets/ninja.jpg'));

    if (!img || !img.width || !img.height) return;

    const w = img.width;
    const h = img.height;
    const sheet = document.createElement('canvas');
    sheet.width = w;
    sheet.height = h;
    const sctx = sheet.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(img, 0, 0);

    let imgData;
    try {
      imgData = sctx.getImageData(0, 0, w, h);
    } catch (_err) {
      // Safe fallback when opened directly via file:// outside VS Code
      const frameW = Math.floor(w / 4);
      const rFrames = [];
      const lFrames = [];
      for (let i = 0; i < 4; i++) {
        const rc = document.createElement('canvas');
        rc.width = frameW;
        rc.height = h;
        const rctx = rc.getContext('2d');
        rctx.imageSmoothingEnabled = false;
        rctx.drawImage(img, i * frameW, 0, frameW, h, 0, 0, frameW, h);
        rFrames.push(rc);

        const lc = document.createElement('canvas');
        lc.width = frameW;
        lc.height = h;
        const lctx = lc.getContext('2d');
        lctx.imageSmoothingEnabled = false;
        lctx.translate(frameW, 0);
        lctx.scale(-1, 1);
        lctx.drawImage(rc, 0, 0);
        lFrames.push(lc);
      }
      this.assets.ninja.right = rFrames;
      this.assets.ninja.left = lFrames;
      return;
    }
    const data = imgData.data;

    // 1. Edge Flood-Fill to strip outer white/light-gray backdrop cleanly
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let qHead = 0;
    let qTail = 0;

    const isBackdropPixel = (pIdx) => {
      const a = data[pIdx + 3];
      if (a < 25) return true;
      const r = data[pIdx];
      const g = data[pIdx + 1];
      const b = data[pIdx + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      return r > 218 && g > 218 && b > 218 && maxC - minC < 28;
    };

    const enqueue = (x, y) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      visited[idx] = 1;
      if (isBackdropPixel(idx * 4)) {
        queue[qTail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      enqueue(x, 0);
      enqueue(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      enqueue(0, y);
      enqueue(w - 1, y);
    }

    while (qHead < qTail) {
      const idx = queue[qHead++];
      data[idx * 4 + 3] = 0;
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) enqueue(x - 1, y);
      if (x + 1 < w) enqueue(x + 1, y);
      if (y > 0) enqueue(x, y - 1);
      if (y + 1 < h) enqueue(x, y + 1);
    }

    // 2. Defringe 1px semi-white outline halo left by JPEG compression
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const p = idx * 4;
        if (data[p + 3] === 0) continue;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        if (r > 205 && g > 205 && b > 205 && Math.max(r, g, b) - Math.min(r, g, b) < 25) {
          const touchesTransparent =
            data[(idx - 1) * 4 + 3] === 0 ||
            data[(idx + 1) * 4 + 3] === 0 ||
            data[(idx - w) * 4 + 3] === 0 ||
            data[(idx + w) * 4 + 3] === 0;
          if (touchesTransparent) {
            data[p + 3] = 0;
          }
        }
      }
    }

    sctx.putImageData(imgData, 0, 0);

    // 3. Detect horizontal non-transparent sprite clusters (4 poses)
    const colHasPixel = new Uint8Array(w);
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) {
        if (data[(y * w + x) * 4 + 3] > 25) {
          colHasPixel[x] = 1;
          break;
        }
      }
    }

    const segments = [];
    let inSeg = false;
    let startX = 0;
    for (let x = 0; x < w; x++) {
      if (colHasPixel[x] && !inSeg) {
        inSeg = true;
        startX = x;
      } else if (!colHasPixel[x] && inSeg) {
        inSeg = false;
        if (x - startX >= 10) {
          segments.push({ x1: startX, x2: x });
        }
      }
    }
    if (inSeg && w - startX >= 10) {
      segments.push({ x1: startX, x2: w });
    }

    // Merge detached slash arc into the 4th pose if background removal split it
    while (segments.length > 4) {
      const last = segments.pop();
      segments[segments.length - 1].x2 = last.x2;
    }

    const boxes =
      segments.length === 4
        ? segments
        : [
            { x1: 0, x2: Math.floor(w * 0.255) },
            { x1: Math.floor(w * 0.255), x2: Math.floor(w * 0.495) },
            { x1: Math.floor(w * 0.495), x2: Math.floor(w * 0.668) },
            { x1: Math.floor(w * 0.668), x2: w }
          ];

    const rightFrames = [];
    const leftFrames = [];

    for (let i = 0; i < boxes.length; i++) {
      const { x1, x2 } = boxes[i];
      let minY = h;
      let maxY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = x1; x < x2; x++) {
          if (data[(y * w + x) * 4 + 3] > 25) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxY < minY) {
        minY = 0;
        maxY = h - 1;
      }

      const fw = Math.max(1, x2 - x1);
      const fh = Math.max(1, maxY - minY + 1);

      const padL = 8;
      const padT = 8;
      const rCanvas = document.createElement('canvas');
      rCanvas.width = fw + padL;
      rCanvas.height = fh + padT;
      const rCtx = rCanvas.getContext('2d', { willReadFrequently: true });
      rCtx.imageSmoothingEnabled = false;
      rCtx.drawImage(sheet, x1, minY, fw, fh, padL, padT, fw, fh);

      // 4. Surgical Connected-Component Katana Reforge + Pixel-Art Flame Aura
      this._reforgeFrameKatanaPixelArt(rCtx, rCanvas.width, rCanvas.height, i);

      rightFrames.push(rCanvas);

      const lCanvas = document.createElement('canvas');
      lCanvas.width = rCanvas.width;
      lCanvas.height = rCanvas.height;
      const lCtx = lCanvas.getContext('2d');
      lCtx.imageSmoothingEnabled = false;
      lCtx.translate(lCanvas.width, 0);
      lCtx.scale(-1, 1);
      lCtx.drawImage(rCanvas, 0, 0);
      leftFrames.push(lCanvas);
    }

    this.assets.ninja.right = rightFrames;
    this.assets.ninja.left = leftFrames;

    // 5. Auto-locate Ninja's Crimson Headband & Face in Frame 0 for 36x36 HUD Portrait
    if (rightFrames[0]) {
      const src = rightFrames[0];
      const sw = src.width;
      const sh = src.height;
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 36;
      pCanvas.height = 36;
      const pCtx = pCanvas.getContext('2d');
      pCtx.imageSmoothingEnabled = false;

      let headCx = Math.round(sw * 0.56);
      let headCy = Math.round(sh * 0.30);

      try {
        const fData = src.getContext('2d').getImageData(0, 0, sw, sh).data;
        let sumX = 0;
        let sumY = 0;
        let count = 0;
        // Scan right/upper torso region (skip sword tip on far-left x < 30%)
        const scanX0 = Math.floor(sw * 0.30);
        const scanY1 = Math.floor(sh * 0.55);
        for (let y = 0; y < scanY1; y++) {
          for (let x = scanX0; x < sw; x++) {
            const p = (y * sw + x) * 4;
            const r = fData[p];
            const g = fData[p + 1];
            const b = fData[p + 2];
            const a = fData[p + 3];
            // Detect crimson headband pixels
            if (a > 180 && r > 140 && r > g * 1.45 && r > b * 1.45) {
              sumX += x;
              sumY += y;
              count++;
            }
          }
        }
        if (count >= 4) {
          headCx = Math.round(sumX / count);
          headCy = Math.round(sumY / count) + Math.round(sh * 0.04);
        }
      } catch (_err) {
        // Use default headCx / headCy
      }

      const cropSize = Math.max(18, Math.round(Math.min(sw * 0.58, sh * 0.38)));
      const sx = Math.max(0, Math.min(sw - cropSize, Math.round(headCx - cropSize * 0.5)));
      const sy = Math.max(0, Math.min(sh - cropSize, Math.round(headCy - cropSize * 0.45)));
      pCtx.drawImage(src, sx, sy, cropSize, cropSize, 0, 0, 36, 36);
      this.assets.ninja.portrait = pCanvas;
    }
  }

  /**
   * Surgical Connected-Component Blade Detection + Pixel-Art Solar-Crimson
   * Flame Katana Reforge.
   */
  _reforgeFrameKatanaPixelArt(ctx, cw, ch, frameIdx) {
    let imgData;
    try {
      imgData = ctx.getImageData(0, 0, cw, ch);
    } catch (_err) {
      return;
    }
    const px = imgData.data;

    if (frameIdx === 3) {
      for (let y = 0; y < ch; y++) {
        for (let x = Math.floor(cw * 0.56); x < cw; x++) {
          const p = (y * cw + x) * 4;
          if (px[p + 3] < 40) continue;
          const r = px[p];
          const g = px[p + 1];
          const b = px[p + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 215 && r > 200 && b > 190) {
            px[p] = 254;
            px[p + 1] = 249;
            px[p + 2] = 195;
          } else if (r > 150 && r > g * 1.2) {
            const t = Math.min(1, lum / 210);
            px[p] = Math.min(255, Math.round(215 + t * 40));
            px[p + 1] = Math.round(35 + t * 130);
            px[p + 2] = Math.round(10 + t * 22);
          }
        }
      }
    }

    const seedBounds =
      frameIdx === 0
        ? { x1: 0, y1: 0, x2: Math.floor(cw * 0.36), y2: Math.floor(ch * 0.44) }
        : frameIdx === 1
        ? { x1: 0, y1: 0, x2: Math.floor(cw * 0.36), y2: Math.floor(ch * 0.45) }
        : frameIdx === 2
        ? { x1: 0, y1: 0, x2: Math.floor(cw * 0.28), y2: Math.floor(ch * 0.38) }
        : { x1: 0, y1: 0, x2: Math.floor(cw * 0.38), y2: Math.floor(ch * 0.28) };

    const isBladeMetal = (idx) => {
      const p = idx * 4;
      if (px[p + 3] < 60) return false;
      const r = px[p];
      const g = px[p + 1];
      const b = px[p + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum > 96 && b >= r + 4 && !(r > 135 && g < 85);
    };

    let bestSeedIdx = -1;
    let bestSeedLum = 0;
    for (let y = seedBounds.y1; y < seedBounds.y2; y++) {
      for (let x = seedBounds.x1; x < seedBounds.x2; x++) {
        const idx = y * cw + x;
        if (!isBladeMetal(idx)) continue;
        const p = idx * 4;
        const lum = 0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2];
        if (lum > bestSeedLum) {
          bestSeedLum = lum;
          bestSeedIdx = idx;
        }
      }
    }

    if (bestSeedIdx === -1) {
      ctx.putImageData(imgData, 0, 0);
      return;
    }

    const inBlade = new Uint8Array(cw * ch);
    const q = new Int32Array(cw * ch);
    let head = 0;
    let tail = 0;

    inBlade[bestSeedIdx] = 1;
    q[tail++] = bestSeedIdx;

    const bladePixels = [];

    while (head < tail) {
      const idx = q[head++];
      const x = idx % cw;
      const y = (idx - x) / cw;
      const p = idx * 4;
      const lum = 0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2];
      bladePixels.push({ x, y, lum, idx });

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= cw || ny < 0 || ny >= ch) continue;
          if (nx > cw * 0.52 || ny > ch * 0.62) continue;
          const nIdx = ny * cw + nx;
          if (!inBlade[nIdx] && isBladeMetal(nIdx)) {
            inBlade[nIdx] = 1;
            q[tail++] = nIdx;
          }
        }
      }
    }

    for (let i = 0; i < bladePixels.length; i++) {
      const { idx, lum } = bladePixels[i];
      const p = idx * 4;
      if (lum > 188) {
        px[p] = 254;
        px[p + 1] = 240;
        px[p + 2] = 138;
      } else if (lum > 138) {
        px[p] = 249;
        px[p + 1] = 115;
        px[p + 2] = 22;
      } else {
        px[p] = 36;
        px[p + 1] = 12;
        px[p + 2] = 16;
      }
    }

    ctx.putImageData(imgData, 0, 0);

    if (bladePixels.length >= 5) {
      let tip = bladePixels[0];
      let hilt = bladePixels[0];
      for (let i = 1; i < bladePixels.length; i++) {
        const bp = bladePixels[i];
        if (bp.x + bp.y < tip.x + tip.y) tip = bp;
        if (bp.x + bp.y > hilt.x + hilt.y) hilt = bp;
      }

      const dx = tip.x - hilt.x;
      const dy = tip.y - hilt.y;
      const len = Math.hypot(dx, dy) || 1;
      let nx = dy / len;
      let ny = -dx / len;
      if (nx > 0 && ny > 0) {
        nx = -nx;
        ny = -ny;
      }

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(Math.round(hilt.x - 1), Math.round(hilt.y - 1), 3, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(hilt.x), Math.round(hilt.y), 2, 2);

      const steps = Math.max(8, Math.round(len));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const bx = hilt.x + dx * t;
        const by = hilt.y + dy * t;

        const arch = Math.sin(t * Math.PI);
        const flicker = ((s * 7 + frameIdx * 3) % 3) - 1;
        const flameReach = Math.max(1, Math.round(arch * (len * 0.24) + flicker * 0.6));

        const ox = Math.round(bx + nx * (flameReach + 1));
        const oy = Math.round(by + ny * (flameReach + 1));
        if (ox >= 0 && ox < cw && oy >= 0 && oy < ch) {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(ox, oy, 2, 2);
        }

        const mx = Math.round(bx + nx * Math.max(1, flameReach * 0.65));
        const my = Math.round(by + ny * Math.max(1, flameReach * 0.65));
        if (mx >= 0 && mx < cw && my >= 0 && my < ch) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(mx, my, 2, 2);
        }

        const ix = Math.round(bx + nx * 1);
        const iy = Math.round(by + ny * 1);
        if (ix >= 0 && ix < cw && iy >= 0 && iy < ch && s % 2 === 0) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(ix, iy, 1, 1);
        }
      }

      const tipHookX = Math.round(tip.x + (dx / len) * 2 + nx * 2);
      const tipHookY = Math.round(tip.y + (dy / len) * 2 + ny * 2);
      if (tipHookX >= 0 && tipHookX < cw && tipHookY >= 0 && tipHookY < ch) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(tipHookX - 1, tipHookY, 2, 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(tipHookX, tipHookY, 1, 1);
      }

      ctx.restore();
    }
  }

  setState(newState) {
    this.state = newState;

    const mainMenu = document.getElementById('mainMenuOverlay');
    const pauseOverlay = document.getElementById('pauseOverlay');
    const settingsOverlay = document.getElementById('settingsOverlay');
    const leaderboardOverlay = document.getElementById('leaderboardOverlay');
    const endScreenOverlay = document.getElementById('endScreenOverlay');
    const hudQuickActions = document.getElementById('hudQuickActions');

    mainMenu.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    settingsOverlay.classList.add('hidden');
    leaderboardOverlay.classList.add('hidden');
    endScreenOverlay.classList.add('hidden');
    hudQuickActions.classList.add('hidden');

    if (newState === 'MENU') {
      mainMenu.classList.remove('hidden');
    } else if (newState === 'PLAYING') {
      hudQuickActions.classList.remove('hidden');
    } else if (newState === 'PAUSED') {
      pauseOverlay.classList.remove('hidden');
    } else if (newState === 'VICTORY' || newState === 'GAMEOVER') {
      this._prepareEndScreen(newState === 'VICTORY');
      endScreenOverlay.classList.remove('hidden');
    }
  }

  startNewRun() {
    this.sound.unlock();
    this.level.buildStage();
    this.player.reset();
    this.camera.reset();
    this.particles.clear();
    this.projectiles = [];
    this.score = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.kills = 0;
    this.scoreSubmitted = false;
    this.domainTimer = 0;
    this.domainFadeTimer = 0;
    this.domainFlashTimer = 0;
    this.domainSlashesTriggered = 0;
    this.setState('PLAYING');
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.handleResize());

    window.addEventListener('keydown', (e) => {
      if (this.listeningAction) {
        e.preventDefault();
        e.stopPropagation();
        if (e.code === 'Escape') {
          this.listeningAction = null;
          this._setSettingsStatus('REMAP CANCELLED');
          this._syncSettingsUI();
          return;
        }
        const swapped = this.settings.rebindAction(this.listeningAction, e.code);
        this.sound.playMenuConfirm();
        if (swapped) {
          this._setSettingsStatus(`SWAPPED WITH ${ACTION_LABELS[swapped]}`);
        } else {
          this._setSettingsStatus(`BOUND TO ${e.code}`);
        }
        this.listeningAction = null;
        this._syncSettingsUI();
        return;
      }

      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        return;
      }

      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        const settingsOpen = !document.getElementById('settingsOverlay').classList.contains('hidden');
        const lbOpen = !document.getElementById('leaderboardOverlay').classList.contains('hidden');
        if (settingsOpen) {
          this.closeSettings();
          return;
        }
        if (lbOpen) {
          this.closeLeaderboard();
          return;
        }
        if (this.state === 'PLAYING') {
          this.sound.playMenuClick();
          this.setState('PAUSED');
          return;
        }
        if (this.state === 'PAUSED') {
          this.sound.playMenuClick();
          this.setState('PLAYING');
          return;
        }
      }

      if (!this.keysDown.has(e.code)) {
        this.justPressed.add(e.code);
        if (this.state === 'PLAYING') {
          this.player.onKeyDown(e.code, this.settings.keybinds);
        }
      }
      this.keysDown.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
      if (this.state === 'PLAYING') {
        this.player.onKeyUp(e.code, this.settings.keybinds);
      }
    });

    window.addEventListener('blur', () => {
      this.keysDown.clear();
    });

    // Main Menu Buttons
    document.getElementById('btnStartGame').addEventListener('click', () => {
      this.sound.playMenuConfirm();
      this.startNewRun();
    });

    document.getElementById('btnOpenSettings').addEventListener('click', () => {
      this.sound.playMenuClick();
      this.openSettings('MENU');
    });

    document.getElementById('btnOpenLeaderboard').addEventListener('click', () => {
      this.sound.playMenuClick();
      this.openLeaderboard();
    });

    // Quick HUD & Pause Menu Buttons
    document.getElementById('btnHudPause').addEventListener('click', () => {
      if (this.state === 'PLAYING') {
        this.sound.playMenuClick();
        this.setState('PAUSED');
      }
    });

    document.getElementById('btnHudSettings').addEventListener('click', () => {
      if (this.state === 'PLAYING') {
        this.sound.playMenuClick();
        this.setState('PAUSED');
        this.openSettings('PAUSED');
      }
    });

    document.getElementById('btnResumeGame').addEventListener('click', () => {
      this.sound.playMenuClick();
      this.setState('PLAYING');
    });

    document.getElementById('btnPauseSettings').addEventListener('click', () => {
      this.sound.playMenuClick();
      this.openSettings('PAUSED');
    });

    document.getElementById('btnRestartStage').addEventListener('click', () => {
      this.sound.playMenuConfirm();
      this.startNewRun();
    });

    document.getElementById('btnPauseMainMenu').addEventListener('click', () => {
      this.sound.playMenuClick();
      this.setState('MENU');
    });

    // Settings Modal Controls
    const sliderBgm = document.getElementById('sliderBgm');
    const sliderSfx = document.getElementById('sliderSfx');

    sliderBgm.addEventListener('input', (e) => {
      this.sound.unlock();
      this.settings.bgmVolume = Number(e.target.value);
      this.settings.applyAudio();
      this.settings.save();
      this._syncSettingsUI();
    });

    sliderSfx.addEventListener('input', (e) => {
      this.sound.unlock();
      this.settings.sfxVolume = Number(e.target.value);
      this.settings.applyAudio();
      this.settings.save();
      this._syncSettingsUI();
    });

    document.getElementById('btnMuteBgm').addEventListener('click', () => {
      this.sound.unlock();
      this.settings.bgmMuted = !this.settings.bgmMuted;
      this.settings.applyAudio();
      this.settings.save();
      this.sound.playMenuClick();
      this._syncSettingsUI();
    });

    document.getElementById('btnTestSfx').addEventListener('click', () => {
      this.sound.playCrescentFang();
      this.sound.speakVoiceLine('Tsukikage!');
    });

    document.querySelectorAll('.keybind-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playMenuClick();
        this.listeningAction = btn.dataset.action;
        this._setSettingsStatus(`LISTENING: ${ACTION_LABELS[this.listeningAction]}`);
        this._syncSettingsUI();
      });
    });

    document.getElementById('btnResetSettings').addEventListener('click', () => {
      this.settings.resetDefaults();
      this.listeningAction = null;
      this.sound.playMenuConfirm();
      this._setSettingsStatus('DEFAULTS RESTORED');
      this._syncSettingsUI();
    });

    document.getElementById('btnCloseSettings').addEventListener('click', () => {
      this.sound.playMenuClick();
      this.closeSettings();
    });

    // Leaderboard Modal Controls
    document.getElementById('btnCloseLeaderboard').addEventListener('click', () => {
      this.sound.playMenuClick();
      this.closeLeaderboard();
    });

    // End Screen & High Score Submission
    document.getElementById('btnSaveHighScore').addEventListener('click', () => {
      this._submitHighScore();
    });

    document.getElementById('inputNinjaName').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this._submitHighScore();
      }
    });

    document.getElementById('btnEndRetry').addEventListener('click', () => {
      this.sound.playMenuConfirm();
      this.startNewRun();
    });

    document.getElementById('btnEndLeaderboard').addEventListener('click', () => {
      this.sound.playMenuClick();
      this.openLeaderboard();
    });

    document.getElementById('btnEndMainMenu').addEventListener('click', () => {
      this.sound.playMenuClick();
      this.setState('MENU');
    });
  }

  openSettings(returnState) {
    this.settingsReturnState = returnState;
    this.listeningAction = null;
    this._setSettingsStatus('READY');
    this._syncSettingsUI();
    document.getElementById('settingsOverlay').classList.remove('hidden');
  }

  closeSettings() {
    this.listeningAction = null;
    document.getElementById('settingsOverlay').classList.add('hidden');
    if (this.settingsReturnState === 'MENU') {
      document.getElementById('mainMenuOverlay').classList.remove('hidden');
    } else if (this.settingsReturnState === 'PAUSED') {
      document.getElementById('pauseOverlay').classList.remove('hidden');
    }
  }

  openLeaderboard() {
    this._renderLeaderboardTable();
    document.getElementById('leaderboardOverlay').classList.remove('hidden');
  }

  closeLeaderboard() {
    document.getElementById('leaderboardOverlay').classList.add('hidden');
  }

  _setSettingsStatus(msg) {
    document.getElementById('settingsStatusMsg').textContent = msg;
  }

  _syncSettingsUI() {
    document.getElementById('sliderBgm').value = this.settings.bgmVolume;
    document.getElementById('valBgm').textContent = `${this.settings.bgmVolume}%`;

    document.getElementById('sliderSfx').value = this.settings.sfxVolume;
    document.getElementById('valSfx').textContent = `${this.settings.sfxVolume}%`;

    const muteBtn = document.getElementById('btnMuteBgm');
    muteBtn.textContent = this.settings.bgmMuted ? 'UNMUTE' : 'MUTE';
    muteBtn.classList.toggle('active-mute', this.settings.bgmMuted);

    document.querySelectorAll('.keybind-btn').forEach((btn) => {
      const action = btn.dataset.action;
      if (this.listeningAction === action) {
        btn.textContent = 'PRESS ANY KEY...';
        btn.classList.add('listening');
      } else {
        btn.textContent = this.settings.keybinds[action];
        btn.classList.remove('listening');
      }
    });
  }

  _renderLeaderboardTable() {
    const tbody = document.getElementById('leaderboardBody');
    tbody.innerHTML = '';
    this.leaderboard.entries.forEach((entry, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>#${idx + 1}</td>
        <td>${entry.name}</td>
        <td>${String(entry.score).padStart(6, '0')}</td>
        <td>${entry.combo} HIT</td>
      `;
      tbody.appendChild(tr);
    });
  }

  _prepareEndScreen(isVictory) {
    const titleEl = document.getElementById('endScreenTitle');
    const subEl = document.getElementById('endScreenSubtitle');

    if (isVictory) {
      titleEl.textContent = 'STAGE 3-2 CLEAR!';
      titleEl.className = 'modal-title gold-text';
      subEl.textContent = 'KUROGANE, THE BLOOD SHOGUN VANQUISHED';
    } else {
      titleEl.textContent = 'YOU HAVE FALLEN';
      titleEl.className = 'modal-title crimson-text';
      subEl.textContent = 'THE BLOOD MOON CLAIMS ANOTHER SHINOBI';
    }

    document.getElementById('endStatScore').textContent = String(this.score).padStart(6, '0');
    document.getElementById('endStatCombo').textContent = `${this.maxCombo} HIT`;
    document.getElementById('endStatKills').textContent = String(this.kills);

    const entryBox = document.getElementById('highScoreEntryBox');
    const savedMsg = document.getElementById('highScoreSavedMsg');
    savedMsg.classList.add('hidden');

    if (!this.scoreSubmitted && this.leaderboard.qualifies(this.score)) {
      entryBox.classList.remove('hidden');
      const input = document.getElementById('inputNinjaName');
      input.value = '';
      setTimeout(() => input.focus(), 60);
    } else {
      entryBox.classList.add('hidden');
    }
  }

  _submitHighScore() {
    if (this.scoreSubmitted) return;
    const input = document.getElementById('inputNinjaName');
    this.leaderboard.addRecord(input.value, this.score, this.maxCombo);
    this.scoreSubmitted = true;
    this.sound.playMenuConfirm();
    document.getElementById('highScoreEntryBox').classList.add('hidden');
    document.getElementById('highScoreSavedMsg').classList.remove('hidden');
    this._renderLeaderboardTable();
  }

  registerComboHit(basePoints, x, y, color = '#fde047') {
    this.comboCount += 1;
    this.comboTimer = 2.6;
    if (this.comboCount > this.maxCombo) {
      this.maxCombo = this.comboCount;
    }
    const mult = 1 + Math.min(2.0, (this.comboCount - 1) * 0.1);
    const totalPts = Math.round(basePoints * mult);
    this.score += totalPts;
    this.particles.spawnPopup(x, y, `+${totalPts}`, color);
  }

  /**
   * JUTSU 4: CRIMSON DOMAIN: TSUKIKAGE — 7 Lightning Slashes + Fire Dragon
   */
  _updateCrimsonDomain(dt) {
    if (this.domainFadeTimer > 0) {
      this.domainFadeTimer = Math.max(0, this.domainFadeTimer - dt);
    }
    if (this.domainFlashTimer > 0) {
      this.domainFlashTimer = Math.max(0, this.domainFlashTimer - dt);
    }

    if (this.domainTimer <= 0) return;

    this.domainTimer = Math.max(0, this.domainTimer - dt);
    const elapsed = this.domainDuration - this.domainTimer;
    const expectedSlashes = Math.min(7, Math.floor((elapsed / this.domainDuration) * 7) + 1);

    while (this.domainSlashesTriggered < expectedSlashes) {
      const idx = this.domainSlashesTriggered;
      this.domainSlashesTriggered += 1;

      const w = this.logicalWidth;
      const h = this.logicalHeight;
      const slashPatterns = [
        [w * 0.08, h * 0.14, w * 0.92, h * 0.78, '#e11d48'],
        [w * 0.90, h * 0.12, w * 0.12, h * 0.82, '#fb923c'],
        [w * 0.04, h * 0.48, w * 0.96, h * 0.42, '#f43f5e'],
        [w * 0.22, h * 0.05, w * 0.78, h * 0.95, '#fb7185'],
        [w * 0.82, h * 0.06, w * 0.18, h * 0.92, '#fde047'],
        [w * 0.10, h * 0.72, w * 0.90, h * 0.22, '#e11d48'],
        [w * 0.15, h * 0.28, w * 0.88, h * 0.68, '#fef08a']
      ];

      const pat = slashPatterns[idx % slashPatterns.length];
      this.particles.spawnScreenLightningSlash(pat[0], pat[1], pat[2], pat[3], pat[4]);
      this.sound.playSlash();
      this.camera.triggerShake(idx % 2 === 0 ? 1 : -1, 0.3, 6.5);

      const viewLeft = this.camera.x - 40;
      const viewRight = this.camera.x + this.logicalWidth + 40;

      for (let i = 0; i < this.level.enemies.length; i++) {
        const enemy = this.level.enemies[i];
        if (enemy.alive && enemy.x + enemy.w >= viewLeft && enemy.x <= viewRight) {
          enemy.takeDamage(16, 0, this.sound, this.particles);
          this.registerComboHit(45, enemy.x + enemy.w * 0.5, enemy.y - 10, '#fb7185');
          if (!enemy.alive) this._onEnemyDefeated(enemy);
        }
      }

      const boss = this.level.boss;
      if (boss && boss.active && boss.alive) {
        boss.takeDamage(18, this.sound, this.particles);
        this.registerComboHit(65, boss.x + boss.w * 0.5, boss.y - 12, '#fb7185');
        if (!boss.alive) this._onBossDefeated(boss);
      }
    }

    if (this.domainTimer === 0) {
      this.domainFadeTimer = 0.65;
      this.domainFlashTimer = 0.14;
      this.sound.playFireDragon();
      this.camera.triggerShake(this.player.facing, 0, 14);
      this.particles.spawnSmokeRing(
        this.player.x + this.player.w * 0.5,
        this.player.y + this.player.h * 0.5,
        '#fb923c'
      );

      const dragonW = 184;
      const dragonH = 106;
      this.projectiles.push(
        new Projectile({
          x: this.player.facing > 0 ? this.player.x + this.player.w - 8 : this.player.x - dragonW + 8,
          y: this.player.y + this.player.h * 0.5 - dragonH * 0.5 - 8,
          vx: this.player.facing * 680,
          vy: 0,
          w: dragonW,
          h: dragonH,
          owner: 'player',
          damage: 210,
          type: 'fireDragon',
          life: 2.6,
          piercing: true
        })
      );
    }
  }

  loop(timestamp) {
    const rawElapsed = timestamp - this.lastTimestamp;
    this.lastTimestamp = timestamp;
    const clampedElapsed = Math.min(rawElapsed, 100);
    this.accumulator += clampedElapsed;

    while (this.accumulator >= this.stepMs) {
      this.fixedUpdate(this.dt);
      this.justPressed.clear();
      this.accumulator -= this.stepMs;
    }

    this.render();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  fixedUpdate(dt) {
    this.hudClock += dt;

    if (this.state === 'LOADING') return;

    if (this.state === 'MENU') {
      this.camera.x = (this.camera.x + 28 * dt) % 2400;
      this.particles.update(dt, this.logicalWidth);
      return;
    }

    if (this.state !== 'PLAYING') {
      this.particles.update(dt, this.logicalWidth);
      return;
    }

    const isBossFight = Boolean(this.level.boss && this.level.boss.active && this.level.boss.alive);
    this.sound.updateBGM(dt, true, isBossFight);

    this._updateCrimsonDomain(dt);
    const timeScale = this.domainTimer > 0 ? 0.25 : 1.0;
    const simDt = dt * timeScale;

    this.camera.update(dt, this.player, this.logicalWidth);
    this.particles.update(dt, this.logicalWidth);

    if (this.camera.hitStopTimer > 0) {
      return;
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - simDt);
      if (this.comboTimer === 0) {
        this.comboCount = 0;
      }
    }

    // Update Player
    this.player.update(
      simDt,
      this.keysDown,
      this.justPressed,
      this.settings.keybinds,
      this.level,
      this.particles,
      this.sound,
      this.projectiles,
      this.assets
    );

    // Subtle rising pixel embers from the Flame Katana
    this.emberTimer += simDt;
    const isSlashing = Boolean(this.player.slashHitbox || this.player.slashTimer > 0);
    const emberInterval = isSlashing ? 0.03 : 0.14;
    if (this.emberTimer >= emberInterval) {
      this.emberTimer = 0;
      const bladeX =
        this.player.x +
        this.player.w * 0.5 +
        (isSlashing ? this.player.facing * 22 : -this.player.facing * 14);
      const bladeY = this.player.y + this.player.h * 0.26;
      this.particles.spawnBurst(
        bladeX,
        bladeY,
        isSlashing ? 3 : 1,
        ['#fef08a', '#fb923c', '#ef4444'],
        16,
        isSlashing ? 95 : 40,
        0.16,
        0.34,
        -60,
        2
      );
    }

    if (this.player.pendingCrimsonDomain) {
      this.player.pendingCrimsonDomain = false;
      this.domainTimer = this.domainDuration;
      this.domainFadeTimer = this.domainDuration + 0.65;
      this.domainFlashTimer = 0.12;
      this.domainSlashesTriggered = 0;
    }

    // Update Level Props & Pickups
    this.level.update(simDt, this.player, this.particles, this.sound);
    for (let i = this.level.pickups.length - 1; i >= 0; i--) {
      const p = this.level.pickups[i];
      if (p.collected) {
        if (p.collectedScore) this.score += p.collectedScore;
        this.level.pickups.splice(i, 1);
      }
    }

    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.update(simDt, this.level, this.particles);
      if (!proj.active) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.owner === 'player') {
        if (proj.piercing || proj.type === 'fireDragon' || proj.type === 'crescentFang') {
          for (let dIdx = 0; dIdx < this.level.destructibles.length; dIdx++) {
            const d = this.level.destructibles[dIdx];
            if (!d.broken && aabbOverlap(proj, d)) {
              d.broken = true;
              this.sound.playHit();
              this.particles.spawnBurst(
                d.x + d.w * 0.5,
                d.y + d.h * 0.5,
                12,
                ['#c2410c', '#fb923c', '#fef3c7'],
                60,
                190,
                0.2,
                0.42,
                360,
                4
              );
              this.level.pickups.push({
                x: d.x + 3,
                y: d.y + 4,
                w: 20,
                h: 18,
                vy: -160,
                bob: 0,
                type: d.drop,
                collected: false,
                collectedScore: 0
              });
            }
          }
        }

        for (let j = 0; j < this.level.enemies.length; j++) {
          const enemy = this.level.enemies[j];
          if (enemy.alive && !proj.hitTargets.has(enemy) && aabbOverlap(proj, enemy)) {
            proj.hitTargets.add(enemy);
            if (!proj.piercing) {
              proj.active = false;
            } else {
              this.camera.triggerShake(Math.sign(proj.vx), 0, 7.5);
            }

            if (proj.type === 'eclipseKunai') {
              this._deactivateChainGroup(proj.chainGroupId);
              this.player.startEclipseGrapple(enemy, this.sound, this.particles);
            }

            enemy.takeDamage(
              proj.damage,
              Math.sign(proj.vx) * (proj.piercing ? 260 : 140),
              this.sound,
              this.particles
            );
            this.registerComboHit(
              proj.type === 'fireDragon' ? 120 : proj.type === 'crescentFang' ? 95 : 55,
              enemy.x + enemy.w * 0.5,
              enemy.y - 10,
              proj.type === 'eclipseKunai' ? '#38bdf8' : proj.piercing ? '#f97316' : '#fde047'
            );
            if (!enemy.alive) this._onEnemyDefeated(enemy);
            if (!proj.active) break;
          }
        }

        const boss = this.level.boss;
        if (proj.active && boss && boss.active && boss.alive && !proj.hitTargets.has(boss) && aabbOverlap(proj, boss)) {
          proj.hitTargets.add(boss);
          if (!proj.piercing) {
            proj.active = false;
          } else {
            this.camera.triggerHitStop(0.04);
            this.camera.triggerShake(Math.sign(proj.vx), 0, 9.5);
          }

          if (proj.type === 'eclipseKunai') {
            this._deactivateChainGroup(proj.chainGroupId);
            this.player.startEclipseGrapple(boss, this.sound, this.particles);
          }

          boss.takeDamage(proj.damage, this.sound, this.particles);
          this.registerComboHit(
            proj.type === 'fireDragon' ? 250 : proj.type === 'crescentFang' ? 160 : 75,
            boss.x + boss.w * 0.5,
            boss.y - 10,
            proj.type === 'eclipseKunai' ? '#38bdf8' : proj.piercing ? '#f97316' : '#fde047'
          );
          if (!boss.alive) this._onBossDefeated(boss);
        }
      } else if (proj.owner === 'enemy') {
        if (this.player.mirageWindowTimer > 0 && this.player.chakra >= 20) {
          const parryBox = {
            x: proj.x - 24,
            y: proj.y - 24,
            w: proj.w + 48,
            h: proj.h + 48
          };
          if (aabbOverlap(parryBox, this.player)) {
            proj.active = false;
            const counterTarget =
              this.level.boss && this.level.boss.active && this.level.boss.alive
                ? this.level.boss
                : this._findNearestAliveEnemy() || {
                    x: proj.x,
                    y: proj.y,
                    w: proj.w,
                    h: proj.h,
                    facing: Math.sign(proj.vx) || -1
                  };
            this.player.triggerBloodMirage(counterTarget, this.particles, this.sound, this.camera);
            this.projectiles.splice(i, 1);
            continue;
          }
        }

        if (aabbOverlap(proj, this.player)) {
          proj.active = false;
          this.player.takeDamage(
            proj.damage,
            Math.sign(proj.vx) * 260,
            this.sound,
            this.particles,
            false,
            this.level.boss,
            this.camera
          );
        }
      }

      if (!proj.active) {
        this.projectiles.splice(i, 1);
      }
    }

    // Katana Slash Hitbox Resolution
    const slash = this.player.slashHitbox;
    if (slash) {
      for (let i = 0; i < this.level.destructibles.length; i++) {
        const d = this.level.destructibles[i];
        if (!d.broken && aabbOverlap(slash, d)) {
          d.broken = true;
          this.sound.playHit();
          this.particles.spawnBurst(
            d.x + d.w * 0.5,
            d.y + d.h * 0.5,
            12,
            ['#c2410c', '#fb923c', '#fef3c7'],
            60,
            190,
            0.2,
            0.42,
            360,
            4
          );
          this.level.pickups.push({
            x: d.x + 3,
            y: d.y + 4,
            w: 20,
            h: 18,
            vy: -160,
            bob: 0,
            type: d.drop,
            collected: false,
            collectedScore: 0
          });
        }
      }

      for (let i = 0; i < this.level.enemies.length; i++) {
        const enemy = this.level.enemies[i];
        if (enemy.alive && enemy.lastHitAttackId !== slash.attackId && aabbOverlap(slash, enemy)) {
          enemy.lastHitAttackId = slash.attackId;
          const hitDir =
            Math.sign((enemy.x + enemy.w * 0.5) - (this.player.x + this.player.w * 0.5)) ||
            this.player.facing;
          enemy.takeDamage(slash.damage, hitDir * slash.knockback, this.sound, this.particles);

          this.particles.spawnBurst(
            enemy.x + enemy.w * 0.5,
            enemy.y + enemy.h * 0.45,
            10,
            ['#fef08a', '#fb923c', '#ef4444'],
            70,
            220,
            0.16,
            0.34,
            240,
            3
          );

          const isHeavyFinisher = this.player.comboStep === 3 || slash.damage >= 42;
          this.player.chakra = Math.min(this.player.maxChakra, this.player.chakra + 15);
          this.registerComboHit(slash.damage >= 50 ? 150 : 80, enemy.x + enemy.w * 0.5, enemy.y - 12);
          this.camera.triggerHitStop(isHeavyFinisher ? 0.048 : 0.034);
          this.camera.triggerShake(hitDir, 0, isHeavyFinisher ? 7.0 : 5.2);

          if (!enemy.alive) {
            this._onEnemyDefeated(enemy);
          }
        }
      }

      const boss = this.level.boss;
      if (boss && boss.active && boss.alive && boss.lastHitAttackId !== slash.attackId && aabbOverlap(slash, boss)) {
        boss.lastHitAttackId = slash.attackId;
        boss.takeDamage(slash.damage, this.sound, this.particles);

        this.particles.spawnBurst(
          boss.x + boss.w * 0.5,
          boss.y + boss.h * 0.45,
          14,
          ['#fef08a', '#fb923c', '#ef4444'],
          85,
          250,
          0.18,
          0.38,
          240,
          3
        );

        const isHeavyFinisher = this.player.comboStep === 3 || slash.damage >= 42;
        this.player.chakra = Math.min(this.player.maxChakra, this.player.chakra + 15);
        this.registerComboHit(slash.damage >= 50 ? 200 : 110, boss.x + boss.w * 0.5, boss.y - 14, '#fb7185');
        this.camera.triggerHitStop(isHeavyFinisher ? 0.052 : 0.036);
        this.camera.triggerShake(this.player.facing, 0, isHeavyFinisher ? 8.0 : 6.0);

        if (!boss.alive) {
          this._onBossDefeated(boss);
        }
      }
    }

    // Update Tactical Enemies
    for (let i = 0; i < this.level.enemies.length; i++) {
      this.level.enemies[i].update(simDt, this.player, this.level, this.particles, this.sound, this.camera);
    }

    // Update Boss Kurogane
    if (this.level.boss) {
      this.level.boss.update(
        simDt,
        this.player,
        this.level,
        this.projectiles,
        this.particles,
        this.sound,
        this.camera
      );
    }

    if (this.player.hp <= 0) {
      this.sound.playGameOver();
      this.setState('GAMEOVER');
    }
  }

  _deactivateChainGroup(groupId) {
    if (!groupId) return;
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (p.type === 'eclipseKunai' && p.chainGroupId === groupId) {
        p.active = false;
      }
    }
  }

  _findNearestAliveEnemy() {
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.level.enemies.length; i++) {
      const e = this.level.enemies[i];
      if (!e.alive) continue;
      const d = Math.abs(e.x - this.player.x);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  _onEnemyDefeated(enemy) {
    this.kills += 1;
    this.score += enemy.scoreValue;
    this.sound.playEnemyDeath();
    this.camera.triggerShake(this.player.facing, 0, 6);
    this.particles.spawnBurst(
      enemy.x + enemy.w * 0.5,
      enemy.y + enemy.h * 0.5,
      20,
      ['#e11d48', '#fb923c', '#fef08a', '#64748b'],
      80,
      260,
      0.24,
      0.5,
      260,
      5
    );
    this.particles.spawnPopup(enemy.x + enemy.w * 0.5, enemy.y - 18, `+${enemy.scoreValue}`, '#fbbf24');
  }

  _onBossDefeated(boss) {
    this.kills += 1;
    this.score += 5000;
    this.sound.playVictory();
    this.camera.triggerHitStop(0.05);
    this.camera.triggerShake(0, 1, 15);
    this.projectiles = [];
    this.particles.spawnBurst(
      boss.x + boss.w * 0.5,
      boss.y + boss.h * 0.5,
      46,
      ['#e11d48', '#fbbf24', '#ffffff', '#fb923c'],
      90,
      340,
      0.35,
      0.85,
      220,
      6
    );
    this.setState('VICTORY');
  }

  render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    if (this.state === 'LOADING') {
      this._renderLoadingScreen(ctx);
      return;
    }

    const camX = this.camera.renderX;
    const camY = this.camera.renderY;

    // 1. Parallax Blood Moon Background
    this.level.renderBackground(ctx, camX, this.logicalWidth, this.logicalHeight, this.assets);

    // 2. Drifting Red Maple Leaves
    this.particles.renderAmbientLeaves(ctx);

    // 3. Platforms, Torii Gates, Lanterns, Jars & Pickups
    this.level.renderWorld(ctx, camX, camY, this.logicalWidth, this.assets);

    // 4. Crimson Domain: Tsukikage Eclipse Veil & Target-Lock Reticles
    if (this.domainTimer > 0 || this.domainFadeTimer > 0) {
      this._renderCrimsonDomainBackdrop(ctx, camX, camY);
    }

    // 5. Tactical Enemies & Multi-Phase Boss Kurogane
    for (let i = 0; i < this.level.enemies.length; i++) {
      this.level.enemies[i].render(ctx, camX, camY, this.assets);
    }
    if (this.level.boss) {
      this.level.boss.render(ctx, camX, camY, this.assets);
    }

    // 6. Living Shinobi Player + Crisp Pixel-Art Flame Slash Arc
    if (this.state !== 'MENU') {
      this.player.render(ctx, camX, camY, this.assets);
      this._renderPixelSlashArc(ctx, camX, camY);
    }

    // 7. Projectiles, World Particles & Screen Lightning Slashes
    for (let i = 0; i < this.projectiles.length; i++) {
      this.projectiles[i].render(ctx, camX, camY, this.assets);
    }
    this.particles.renderWorld(ctx, camX, camY);
    this.particles.renderScreenEffects(ctx);

    // 8. Crimson Domain Impact Flash
    if (this.domainFlashTimer > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(254, 240, 138, ${Math.min(0.42, this.domainFlashTimer * 2.6).toFixed(2)})`;
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
      ctx.restore();
    }

    // 9. Neo-Edo Cyber-Shinobi Visor HUD
    if (this.state === 'PLAYING' || this.state === 'PAUSED') {
      this._renderGameplayHUD(ctx);
    }
  }

  /**
   * Crisp 16-bit Pixel-Art Solar-Crimson Crescent Slash Wave during Katana Attacks
   */
  _renderPixelSlashArc(ctx, camX, camY) {
    const p = this.player;
    if (!p.slashHitbox) return;

    const dir = p.facing || 1;
    const hb = p.slashHitbox;
    const cx = Math.round(hb.x + hb.w * 0.5 - camX - dir * 6);
    const cy = Math.round(hb.y + hb.h * 0.5 - camY);
    const r = Math.max(24, Math.round(Math.max(hb.w, hb.h) * 0.54));

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const steps = 22;
    const startAng = dir > 0 ? -Math.PI * 0.44 : Math.PI * 0.56;
    const endAng = dir > 0 ? Math.PI * 0.44 : Math.PI * 1.44;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ang = startAng + (endAng - startAng) * t;
      const taper = Math.sin(t * Math.PI);

      const ox = Math.round(cx + Math.cos(ang) * r);
      const oy = Math.round(cy + Math.sin(ang) * r);
      const thick = taper > 0.45 ? 4 : 2;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(ox - Math.floor(thick * 0.5), oy - Math.floor(thick * 0.5), thick, thick);

      const mx = Math.round(cx + Math.cos(ang) * (r - 2));
      const my = Math.round(cy + Math.sin(ang) * (r - 2));
      ctx.fillStyle = '#f97316';
      ctx.fillRect(mx - 1, my - 1, taper > 0.35 ? 3 : 2, taper > 0.35 ? 3 : 2);

      if (taper > 0.2) {
        const ix = Math.round(cx + Math.cos(ang) * (r - 4));
        const iy = Math.round(cy + Math.sin(ang) * (r - 4));
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(ix, iy, 2, 2);
      }
    }

    ctx.restore();
  }

  _renderCrimsonDomainBackdrop(ctx, camX, camY) {
    const w = this.logicalWidth;
    const h = this.logicalHeight;
    const intensity =
      this.domainTimer > 0
        ? 1.0
        : Math.max(0, Math.min(1, this.domainFadeTimer / 0.65));

    ctx.save();

    ctx.fillStyle = `rgba(6, 4, 14, ${(0.76 * intensity).toFixed(2)})`;
    ctx.fillRect(0, 0, w, h);

    const moonX = Math.round(w * 0.5);
    const moonY = Math.round(h * 0.36);
    const moonR = Math.round(Math.min(w, h) * 0.27);

    const corona = ctx.createRadialGradient(moonX, moonY, moonR * 0.45, moonX, moonY, moonR * 1.75);
    corona.addColorStop(0, `rgba(225, 29, 72, ${(0.64 * intensity).toFixed(2)})`);
    corona.addColorStop(0.65, `rgba(249, 115, 22, ${(0.22 * intensity).toFixed(2)})`);
    corona.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = corona;
    ctx.fillRect(moonX - moonR * 2, moonY - moonR * 2, moonR * 4, moonR * 4);

    ctx.globalAlpha = 0.90 * intensity;
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(moonX - 8, moonY - 8, moonR * 0.88, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#06040e';
    ctx.beginPath();
    ctx.arc(moonX + 12, moonY + 10, moonR * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(moonX, moonY);
    ctx.rotate(this.hudClock * 1.8);
    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.65 * intensity).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 10, 4, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, moonR + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const viewLeft = this.camera.x - 40;
    const viewRight = this.camera.x + w + 40;
    for (let i = 0; i < this.level.enemies.length; i++) {
      const en = this.level.enemies[i];
      if (en.alive && en.x + en.w >= viewLeft && en.x <= viewRight) {
        this._drawTargetReticle(
          ctx,
          Math.round(en.x + en.w * 0.5 - camX),
          Math.round(en.y + en.h * 0.5 - camY),
          22,
          intensity
        );
      }
    }
    const boss = this.level.boss;
    if (boss && boss.active && boss.alive) {
      this._drawTargetReticle(
        ctx,
        Math.round(boss.x + boss.w * 0.5 - camX),
        Math.round(boss.y + boss.h * 0.5 - camY),
        36,
        intensity
      );
    }

    ctx.restore();
  }

  _drawTargetReticle(ctx, cx, cy, r, alpha) {
    ctx.save();
    ctx.globalAlpha = 0.85 * alpha;
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.5;
    const len = 7;

    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r + len);
    ctx.lineTo(cx - r, cy - r);
    ctx.lineTo(cx - r + len, cy - r);

    ctx.moveTo(cx + r - len, cy - r);
    ctx.lineTo(cx + r, cy - r);
    ctx.lineTo(cx + r, cy - r + len);

    ctx.moveTo(cx - r, cy + r - len);
    ctx.lineTo(cx - r, cy + r);
    ctx.lineTo(cx - r + len, cy + r);

    ctx.moveTo(cx + r - len, cy + r);
    ctx.lineTo(cx + r, cy + r);
    ctx.lineTo(cx + r, cy + r - len);
    ctx.stroke();

    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(cx - 4, cy, 9, 1);
    ctx.fillRect(cx, cy - 4, 1, 9);
    ctx.restore();
  }

  _renderLoadingScreen(ctx) {
    const w = this.logicalWidth;
    const h = this.logicalHeight;
    ctx.fillStyle = '#07080d';
    ctx.fillRect(0, 0, w, h);

    const pct = this.assets.getProgress();
    const barW = 320;
    const barH = 14;
    const bx = Math.round((w - barW) * 0.5);
    const by = Math.round(h * 0.5);

    ctx.font = `11px ${ENT_CONST.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fb923c';
    ctx.fillText(`AWAKENING SOLAR KATANA... ${pct}%`, Math.round(w * 0.5), by - 22);

    this._drawChamferRect(ctx, bx - 4, by - 4, barW + 8, barH + 8, 5, '#0f172a', '#e11d48', 1.5);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(bx, by, Math.round(barW * (pct / 100)), barH);
    ctx.textAlign = 'left';
  }

  /**
   * Helper to render an icon cleanly inside a HUD box with aspect-ratio preservation
   */
  _drawFittedIcon(ctx, icon, boxX, boxY, boxW, boxH, padX = 5, padY = 3) {
    if (!icon || !icon.width || !icon.height) return;
    const maxW = Math.max(4, boxW - padX * 2);
    const maxH = Math.max(4, boxH - padY * 2);
    const scale = Math.min(maxW / icon.width, maxH / icon.height);
    const drawW = Math.max(4, Math.round(icon.width * scale));
    const drawH = Math.max(4, Math.round(icon.height * scale));
    const dx = Math.round(boxX + (boxW - drawW) * 0.5);
    const dy = Math.round(boxY + (boxH - drawH) * 0.5);
    ctx.drawImage(icon, dx, dy, drawW, drawH);
  }

  /**
   * --------------------------------------------------------------------------
   * NEO-EDO CYBER-SHINOBI VISOR HUD
   * --------------------------------------------------------------------------
   */
  _renderGameplayHUD(ctx) {
    const w = this.logicalWidth;
    const h = this.logicalHeight;
    const p = this.player;
    ctx.save();
    ctx.textBaseline = 'top';

    ctx.strokeStyle = 'rgba(251, 146, 60, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, 22);
    ctx.lineTo(8, 8);
    ctx.lineTo(22, 8);
    ctx.moveTo(w - 22, 8);
    ctx.lineTo(w - 8, 8);
    ctx.lineTo(w - 8, 22);
    ctx.moveTo(8, h - 22);
    ctx.lineTo(8, h - 8);
    ctx.lineTo(22, h - 8);
    ctx.moveTo(w - 22, h - 8);
    ctx.lineTo(w - 8, h - 8);
    ctx.lineTo(w - 8, h - 22);
    ctx.stroke();

    // 1. TOP-LEFT: CHAMFERED SHINOBI PORTRAIT + SLANTED VITALITY & CAPACITORS
    const fx = 16;
    const fy = 14;
    const ultReady = p.chakra >= p.maxChakra;

    this._drawChamferRect(
      ctx,
      fx,
      fy,
      48,
      48,
      7,
      '#090b12',
      ultReady ? '#fbbf24' : '#e11d48',
      2
    );

    if (this.assets.ninja.portrait) {
      ctx.drawImage(this.assets.ninja.portrait, fx + 6, fy + 6);
    }

    const scanY = fy + 6 + (Math.floor(this.hudClock * 26) % 36);
    ctx.fillStyle = ultReady ? 'rgba(251, 191, 36, 0.28)' : 'rgba(225, 29, 72, 0.22)';
    ctx.fillRect(fx + 5, scanY, 38, 1);

    const bx = 72;
    const hpY = 15;
    const hpW = 198;
    const hpH = 13;
    const slant = 6;

    this._drawSlantedBar(ctx, bx, hpY, hpW, hpH, slant, 1.0, '#180c14', '#334155', 1.5);
    this._drawSlantedBar(ctx, bx, hpY, hpW, hpH, slant, p.hpTrail / p.maxHp, '#f8fafc', null, 0);
    this._drawSlantedBar(
      ctx,
      bx,
      hpY,
      hpW,
      hpH,
      slant,
      p.hp / p.maxHp,
      p.hp <= 25 ? '#ef4444' : '#e11d48',
      null,
      0
    );

    ctx.fillStyle = 'rgba(9, 11, 18, 0.65)';
    ctx.fillRect(bx + Math.round(hpW * 0.25), hpY + 1, 1, hpH - 2);
    ctx.fillRect(bx + Math.round(hpW * 0.50), hpY + 1, 1, hpH - 2);
    ctx.fillRect(bx + Math.round(hpW * 0.75), hpY + 1, 1, hpH - 2);

    ctx.font = `7px ${ENT_CONST.FONT}`;
    ctx.textAlign = 'right';
    this._drawShadowText(ctx, `${Math.ceil(p.hp)}`, bx + hpW - 8, hpY + 3, '#f8fafc');
    ctx.textAlign = 'left';

    const ckY = 33;
    const ckW = 148;
    const ckH = 9;
    this._drawSlantedBar(ctx, bx, ckY, ckW, ckH, 4, 1.0, '#081220', '#1e293b', 1.5);

    const pulse = Math.sin(this.hudClock * 14) > 0;
    const ckFillColor = ultReady
      ? pulse
        ? '#fbbf24'
        : '#f43f5e'
      : '#0ea5e9';
    this._drawSlantedBar(ctx, bx, ckY, ckW, ckH, 4, p.chakra / p.maxChakra, ckFillColor, null, 0);

    ctx.fillStyle = '#090b12';
    ctx.fillRect(bx + Math.round(ckW * 0.20), ckY, 2, ckH);
    ctx.fillRect(bx + Math.round(ckW * 0.50), ckY, 2, ckH);

    const pipStartX = bx + ckW + 8;
    for (let step = 1; step <= 3; step++) {
      const activePip = p.comboStep >= step && (p.slashTimer > 0 || p.comboWindowTimer > 0);
      const px = pipStartX + (step - 1) * 13;
      this._drawSlantedBar(
        ctx,
        px,
        ckY,
        10,
        ckH,
        3,
        1.0,
        activePip ? (step === 3 ? '#fbbf24' : '#f97316') : '#111827',
        activePip ? '#fef08a' : '#334155',
        1
      );
    }

    const statusY = 47;
    ctx.font = `7px ${ENT_CONST.FONT}`;
    if (p.iaidoCharging) {
      const chargeRatio = Math.min(1, p.slashHoldTimer / 0.35);
      const gaugeW = 84;
      this._drawSlantedBar(ctx, bx, statusY, gaugeW, 6, 3, 1.0, '#090b12', '#334155', 1);
      this._drawSlantedBar(
        ctx,
        bx,
        statusY,
        gaugeW,
        6,
        3,
        chargeRatio,
        p.iaidoReady ? '#fbbf24' : '#f97316',
        null,
        0
      );
      this._drawShadowText(
        ctx,
        p.iaidoReady ? 'SOLAR FANG LOCKED' : 'IGNITING BLADE',
        bx + gaugeW + 7,
        statusY,
        p.iaidoReady ? '#fde047' : '#fb923c'
      );
    } else if (p.mirageWindowTimer > 0) {
      this._drawShadowText(ctx, 'PHASE PARRY ACTIVE', bx, statusY, '#38bdf8');
    } else {
      const mirageReady = p.chakra >= 20 && p.dashCooldown === 0;
      this._drawShadowText(
        ctx,
        mirageReady ? `MIRAGE [${this.settings.keybinds.dash}] READY` : 'KAGU-TSUCHI BLADE // MAX',
        bx,
        statusY,
        mirageReady ? '#fb923c' : '#94a3b8'
      );
    }

    const slotY = 67;
    const canChain = p.chakra >= 25;
    const canThrow = p.chakra >= 20;
    this._drawChamferRect(
      ctx,
      fx,
      slotY,
      48,
      21,
      4,
      '#090b12',
      canChain ? '#38bdf8' : canThrow ? '#0284c7' : '#1e293b',
      1.5
    );
    const kunaiIcon = this.assets.projectiles.right[0];
    if (kunaiIcon) {
      ctx.globalAlpha = canThrow ? 1 : 0.35;
      this._drawFittedIcon(ctx, kunaiIcon, fx, slotY, 48, 21, 5, 4);
      ctx.globalAlpha = 1;
    }

    ctx.font = `7px ${ENT_CONST.FONT}`;
    this._drawShadowText(
      ctx,
      `[${this.settings.keybinds.kunai}] KUNAI // UP+${this.settings.keybinds.kunai} CHAIN`,
      fx + 54,
      slotY + 7,
      canChain ? '#7dd3fc' : canThrow ? '#cbd5e1' : '#475569'
    );

    const dragonSlotY = 92;
    this._drawChamferRect(
      ctx,
      fx,
      dragonSlotY,
      48,
      21,
      4,
      '#090b12',
      ultReady ? '#f43f5e' : '#1e293b',
      1.5
    );
    const dragonIcon = this.assets.projectiles.right[2];
    if (dragonIcon) {
      ctx.globalAlpha = ultReady ? 1 : 0.32;
      this._drawFittedIcon(ctx, dragonIcon, fx, dragonSlotY, 48, 21, 4, 2);
      ctx.globalAlpha = 1;
    }

    this._drawShadowText(
      ctx,
      ultReady
        ? `[${this.settings.keybinds.ultimate}] CRIMSON DOMAIN`
        : `DOMAIN // 100 CK`,
      fx + 54,
      dragonSlotY + 7,
      ultReady ? '#fb7185' : '#475569'
    );

    // 2. TOP-RIGHT: SECTOR TELEMETRY, SCORE & SLASH-STREAK COMBO
    ctx.textAlign = 'right';
    ctx.font = `8px ${ENT_CONST.FONT}`;
    this._drawShadowText(ctx, 'SEC 03-2 // PAGODA', w - 18, 15, '#fb923c');

    ctx.font = `13px ${ENT_CONST.FONT}`;
    this._drawShadowText(ctx, String(this.score).padStart(6, '0'), w - 18, 29, '#f8fafc');

    const aliveVanguard = this.level.enemies.filter((e) => e.alive).length;
    ctx.font = `7px ${ENT_CONST.FONT}`;
    if (this.level.boss && this.level.boss.active && this.level.boss.alive) {
      this._drawShadowText(
        ctx,
        'ARENA LOCKDOWN',
        w - 18,
        92,
        pulse ? '#f43f5e' : '#fb7185'
      );
    } else {
      this._drawShadowText(
        ctx,
        aliveVanguard > 0 ? `HOSTILES: ${String(aliveVanguard).padStart(2, '0')}` : 'SECTOR CLEAR',
        w - 18,
        92,
        aliveVanguard > 0 ? '#94a3b8' : '#fbbf24'
      );
    }

    if (this.comboCount >= 2 && this.comboTimer > 0) {
      const sizeBoost = Math.min(7, Math.floor(this.comboCount * 0.55));
      const fontSize = 14 + sizeBoost;
      const comboColor =
        this.comboCount >= 10 ? '#f43f5e' : this.comboCount >= 5 ? '#fb923c' : '#fde047';

      ctx.font = `${fontSize}px ${ENT_CONST.FONT}`;
      this._drawShadowText(ctx, `${this.comboCount} HIT`, w - 20, 116, comboColor);

      const barW = 112;
      const ratio = Math.max(0, Math.min(1, this.comboTimer / 2.6));
      this._drawSlantedBar(ctx, w - 20 - barW, 122 + fontSize, barW, 5, 3, 1.0, '#090b12', null, 0);
      this._drawSlantedBar(ctx, w - 20 - barW, 122 + fontSize, barW, 5, 3, ratio, comboColor, null, 0);
    }

    // 3. BOTTOM-CENTER: BOSS KUROGANE — CHAMFERED THREAT BLADE GAUGE
    const boss = this.level.boss;
    if (boss && boss.active && boss.alive) {
      const bossBarW = Math.min(540, w - 120);
      const bossBarH = 14;
      const bossBarX = Math.round((w - bossBarW) * 0.5);
      const bossBarY = h - 32;

      const phaseTag =
        boss.phase === 3
          ? ' // P-III OVERDRIVE'
          : boss.phase === 2
          ? ' // P-II SKYBREAKER'
          : ' // P-I';
      const titleColor =
        boss.phase === 3 ? '#f43f5e' : boss.phase === 2 ? '#fbbf24' : '#e2e8f0';

      ctx.textAlign = 'center';
      ctx.font = `8px ${ENT_CONST.FONT}`;
      this._drawShadowText(
        ctx,
        `KUROGANE${phaseTag}`,
        Math.round(w * 0.5),
        bossBarY - 15,
        titleColor
      );

      this._drawChamferRect(
        ctx,
        bossBarX - 4,
        bossBarY - 3,
        bossBarW + 8,
        bossBarH + 6,
        5,
        '#090b12',
        boss.phase === 3 ? '#f43f5e' : '#fb923c',
        1.5
      );

      const trailFill = Math.round(bossBarW * (boss.hpTrail / boss.maxHp));
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bossBarX, bossBarY, trailFill, bossBarH);

      const hpFill = Math.round(bossBarW * (boss.hp / boss.maxHp));
      ctx.fillStyle = boss.phase === 3 ? '#be123c' : '#e11d48';
      ctx.fillRect(bossBarX, bossBarY, hpFill, bossBarH);
      ctx.fillStyle = boss.phase === 3 ? '#fbbf24' : '#fb7185';
      ctx.fillRect(bossBarX, bossBarY, hpFill, 2);

      ctx.fillStyle = '#090b12';
      ctx.fillRect(bossBarX + Math.round(bossBarW * 0.65) - 1, bossBarY, 3, bossBarH);
      ctx.fillRect(bossBarX + Math.round(bossBarW * 0.30) - 1, bossBarY, 3, bossBarH);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(bossBarX + Math.round(bossBarW * 0.65), bossBarY, 1, bossBarH);
      ctx.fillRect(bossBarX + Math.round(bossBarW * 0.30), bossBarY, 1, bossBarH);
    }

    ctx.restore();
  }

  _drawChamferRect(ctx, x, y, w, h, cut, fillStyle, strokeStyle, lineWidth = 1.5) {
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w - cut, y);
    ctx.lineTo(x + w, y + cut);
    ctx.lineTo(x + w, y + h - cut);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x + cut, y + h);
    ctx.lineTo(x, y + h - cut);
    ctx.lineTo(x, y + cut);
    ctx.closePath();

    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  _drawSlantedBar(ctx, x, y, w, h, slant, ratio, fillStyle, strokeStyle, lineWidth = 1.5) {
    const clamped = Math.max(0, Math.min(1, ratio));
    const fillW = Math.round(w * clamped);
    if (fillW <= 0 && !strokeStyle) return;

    const drawW = strokeStyle ? w : fillW;
    if (drawW > 0) {
      ctx.beginPath();
      ctx.moveTo(x + slant, y);
      ctx.lineTo(x + slant + drawW, y);
      ctx.lineTo(x + drawW, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();

      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
    }
  }

  _drawShadowText(ctx, text, x, y, color) {
    ctx.fillStyle = '#07080d';
    ctx.fillText(text, Math.round(x + 2), Math.round(y + 2));
    ctx.fillStyle = color;
    ctx.fillText(text, Math.round(x), Math.round(y));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.gameEngine = new GameEngine();
  window.gameEngine.init();
});