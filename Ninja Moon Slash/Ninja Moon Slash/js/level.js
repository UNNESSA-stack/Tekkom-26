'use strict';

/**
 * ============================================================================
 * LEVEL MODULE — STAGE 3-2: BLOOD MOON PAGODA & SHOGUN COURTYARD
 * Renders Parallax Blood Moon Background (./assets/bg.png), Cliff & Bridge
 * Tiles (./assets/tiles.png 1x2), Torii Gates, Lanterns, Destructible Jars,
 * Pickups, Tactical Enemy Spawns (Ronin, Shielded Ashigaru, Tengu Archer),
 * and Boss Kurogane Arena Gate Lock
 * ============================================================================
 */
class LevelManager {
  constructor() {
    this.platforms = [];
    this.decorations = [];
    this.destructibles = [];
    this.pickups = [];
    this.enemies = [];
    this.boss = null;
    this.bossLocked = false;
    this.animTimer = 0;

    this.buildStage();
  }

  buildStage() {
    this.bossLocked = false;
    this.animTimer = 0;

    const floorY = 468;
    const floorH = 72;

    // ------------------------------------------------------------------------
    // 1. PLATFORMS ('cliff' = solid terrain, 'bridge' = one-way wooden bridge)
    // ------------------------------------------------------------------------
    this.platforms = [
      // ZONE 1: Outer Pagoda Approach (0 - 1180)
      { x: 0, y: floorY, w: 1180, h: floorH, type: 'cliff' },
      { x: 310, y: 356, w: 180, h: 20, type: 'bridge' },
      { x: 560, y: 266, w: 170, h: 20, type: 'bridge' },
      { x: 810, y: 344, w: 220, h: 20, type: 'bridge' },

      // ZONE 2: Wall-Jump Canyon & Ironclad Guardhouse (1330 - 2260)
      { x: 1330, y: floorY, w: 930, h: floorH, type: 'cliff' },
      // Vertical Wall-Jump Pillar
      { x: 1460, y: 248, w: 56, h: 220, type: 'cliff' },
      { x: 1790, y: 296, w: 210, h: 20, type: 'bridge' },

      // ZONE 3: Crimson Torii Stairway & Double Bridge Gauntlet (2400 - 3440)
      { x: 2400, y: floorY, w: 1040, h: floorH, type: 'cliff' },
      { x: 2470, y: 364, w: 170, h: 20, type: 'bridge' },
      { x: 2710, y: 274, w: 210, h: 20, type: 'bridge' },
      { x: 2990, y: 196, w: 180, h: 20, type: 'bridge' },
      { x: 3180, y: 336, w: 190, h: 20, type: 'bridge' },

      // ZONE 4: Pre-Boss Shrine Sanctuary (3560 - 4160)
      { x: 3560, y: floorY, w: 600, h: floorH, type: 'cliff' },
      { x: 3690, y: 314, w: 180, h: 20, type: 'bridge' },
      { x: 3940, y: 356, w: 170, h: 20, type: 'bridge' },

      // ZONE 5: Blood Shogun Courtyard — Boss Kurogane Arena (4160 - 5200)
      { x: 4160, y: floorY, w: 1040, h: floorH, type: 'cliff' },
      { x: 4250, y: 316, w: 150, h: 20, type: 'bridge' },
      { x: 4940, y: 316, w: 150, h: 20, type: 'bridge' }
    ];

    // ------------------------------------------------------------------------
    // 2. ENVIRONMENTAL PROPS (Torii Gates & Stone Lanterns)
    // ------------------------------------------------------------------------
    this.decorations = [
      { x: 165, y: floorY, type: 'torii' },
      { x: 440, y: floorY, type: 'lantern' },
      { x: 1040, y: floorY, type: 'lantern' },
      { x: 1590, y: floorY, type: 'torii' },
      { x: 2140, y: floorY, type: 'lantern' },
      { x: 2620, y: floorY, type: 'lantern' },
      { x: 3320, y: floorY, type: 'torii' },
      { x: 3990, y: floorY, type: 'torii' },
      { x: 4180, y: floorY, type: 'lantern' },
      { x: 5130, y: floorY, type: 'lantern' }
    ];

    // ------------------------------------------------------------------------
    // 3. DESTRUCTIBLE CERAMIC JARS (Drops: 'riceball', 'scroll', 'coin')
    // ------------------------------------------------------------------------
    this.destructibles = [
      { x: 385, y: 356 - 26, w: 22, h: 26, drop: 'scroll', broken: false },
      { x: 740, y: floorY - 26, w: 22, h: 26, drop: 'coin', broken: false },
      { x: 1375, y: floorY - 26, w: 22, h: 26, drop: 'riceball', broken: false },
      { x: 2180, y: floorY - 26, w: 22, h: 26, drop: 'scroll', broken: false },
      { x: 3065, y: 196 - 26, w: 22, h: 26, drop: 'riceball', broken: false },
      { x: 3495, y: 314 - 26, w: 22, h: 26, drop: 'coin', broken: false },
      // Sanctuary Jars right before Boss Arena
      { x: 3985, y: 356 - 26, w: 22, h: 26, drop: 'riceball', broken: false },
      { x: 4045, y: 356 - 26, w: 22, h: 26, drop: 'scroll', broken: false }
    ];

    // ------------------------------------------------------------------------
    // 4. FLOATING PICKUPS
    // ------------------------------------------------------------------------
    this.pickups = [
      { x: 635, y: 234, w: 20, h: 18, vy: 0, bob: 0.4, type: 'coin', collected: false, collectedScore: 0 },
      { x: 1478, y: 214, w: 20, h: 18, vy: 0, bob: 1.2, type: 'scroll', collected: false, collectedScore: 0 },
      { x: 2805, y: 242, w: 20, h: 18, vy: 0, bob: 2.0, type: 'coin', collected: false, collectedScore: 0 }
    ];

    // ------------------------------------------------------------------------
    // 5. TACTICAL ENEMY SQUADS ('ronin', 'shielded', 'archer')
    // ------------------------------------------------------------------------
    this.enemies = [
      // Zone 1: Ronin Patrol + Elevated Tengu Archer on Bridge
      new Enemy({
        x: 540,
        y: floorY - 46,
        patrolMinX: 430,
        patrolMaxX: 790,
        type: 'ronin'
      }),
      new Enemy({
        x: 910,
        y: 344 - 46,
        patrolMinX: 816,
        patrolMaxX: 1024,
        type: 'archer'
      }),
      new Enemy({
        x: 1020,
        y: floorY - 46,
        patrolMinX: 850,
        patrolMaxX: 1155,
        type: 'ronin'
      }),

      // Zone 2: Ironclad Ashigaru Shield Wall + High Bridge Tengu Archer Crossfire
      new Enemy({
        x: 1760,
        y: floorY - 48,
        patrolMinX: 1550,
        patrolMaxX: 1980,
        type: 'shielded'
      }),
      new Enemy({
        x: 1890,
        y: 296 - 46,
        patrolMinX: 1796,
        patrolMaxX: 1994,
        type: 'archer'
      }),

      // Zone 3: Torii Stairway Mixed Formation
      new Enemy({
        x: 2630,
        y: floorY - 46,
        patrolMinX: 2450,
        patrolMaxX: 2840,
        type: 'ronin'
      }),
      new Enemy({
        x: 2810,
        y: 274 - 46,
        patrolMinX: 2716,
        patrolMaxX: 2914,
        type: 'archer'
      }),
      new Enemy({
        x: 3060,
        y: floorY - 48,
        patrolMinX: 2880,
        patrolMaxX: 3260,
        type: 'shielded'
      }),
      new Enemy({
        x: 3270,
        y: 336 - 46,
        patrolMinX: 3186,
        patrolMaxX: 3364,
        type: 'archer'
      }),

      // Zone 4: Final Shrine Vanguard
      new Enemy({
        x: 3740,
        y: floorY - 48,
        patrolMinX: 3590,
        patrolMaxX: 3920,
        type: 'shielded'
      }),
      new Enemy({
        x: 3775,
        y: 314 - 46,
        patrolMinX: 3696,
        patrolMaxX: 3864,
        type: 'archer'
      })
    ];

    // ------------------------------------------------------------------------
    // 6. FINAL BOSS: KUROGANE, THE BLOOD SHOGUN
    // ------------------------------------------------------------------------
    this.boss = new Boss(4920, floorY - 74);
  }

  update(dt, player, particles, sound) {
    this.animTimer += dt;

    if (!this.bossLocked && player.x >= ENT_CONST.BOSS_TRIGGER_X) {
      this.bossLocked = true;
    }

    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (pk.collected) continue;

      pk.bob += dt * 4.5;
      if (pk.vy !== 0) {
        pk.vy = Math.min(ENT_CONST.MAX_FALL_SPEED, pk.vy + ENT_CONST.GRAVITY * dt);
        pk.y += pk.vy * dt;
        for (let pIdx = 0; pIdx < this.platforms.length; pIdx++) {
          const plat = this.platforms[pIdx];
          if (aabbOverlap(pk, plat) && pk.vy > 0) {
            pk.y = plat.y - pk.h - 4;
            pk.vy = 0;
          }
        }
      }

      if (aabbOverlap(pk, player)) {
        pk.collected = true;
        const cx = pk.x + pk.w * 0.5;
        const cy = pk.y;

        if (pk.type === 'riceball') {
          player.hp = Math.min(player.maxHp, player.hp + 25);
          pk.collectedScore = 150;
          sound.playPickup(false);
          particles.spawnBurst(cx, cy, 10, ['#4ade80', '#ffffff', '#fbbf24'], 40, 130, 0.2, 0.4, -40, 3);
          particles.spawnPopup(cx, cy - 8, '+25 HP', '#4ade80');
        } else if (pk.type === 'scroll') {
          player.chakra = Math.min(player.maxChakra, player.chakra + 40);
          pk.collectedScore = 250;
          sound.playPickup(true);
          particles.spawnBurst(cx, cy, 12, ['#38bdf8', '#fbbf24', '#ffffff'], 50, 150, 0.2, 0.42, -50, 3);
          particles.spawnPopup(cx, cy - 8, '+40 CHAKRA', '#38bdf8');
        } else {
          pk.collectedScore = 300;
          sound.playPickup(false);
          particles.spawnBurst(cx, cy, 10, ['#fbbf24', '#fde047', '#ffffff'], 45, 140, 0.2, 0.4, -45, 3);
          particles.spawnPopup(cx, cy - 8, '+300 PTS', '#fbbf24');
        }
      }
    }
  }

  renderBackground(ctx, camX, logicalWidth, logicalHeight, assets) {
    // Deep twilight night base
    ctx.fillStyle = '#090a14';
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);

    if (assets.bg) {
      const scale = logicalHeight / Math.max(1, assets.bg.height);
      const drawW = Math.round(assets.bg.width * scale);
      const parallaxX = Math.round(camX * 0.22) % drawW;

      for (let x = -parallaxX; x < logicalWidth; x += drawW) {
        ctx.drawImage(assets.bg, x, 0, drawW, logicalHeight);
      }
    } else {
      // Fallback Blood Moon & Distant Mountain Silhouette
      const moonX = Math.round(logicalWidth * 0.72 - (camX * 0.04) % 240);
      const moonY = 112;
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(moonX - 6, moonY - 6, 48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle crimson horizon atmospheric gradient
    const mistGrad = ctx.createLinearGradient(0, logicalHeight * 0.55, 0, logicalHeight);
    mistGrad.addColorStop(0, 'rgba(15, 10, 25, 0)');
    mistGrad.addColorStop(1, 'rgba(190, 18, 60, 0.22)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, Math.round(logicalHeight * 0.55), logicalWidth, Math.round(logicalHeight * 0.45));
  }

  renderWorld(ctx, camX, camY, logicalWidth, assets) {
    const viewLeft = camX - 120;
    const viewRight = camX + logicalWidth + 120;

    // 1. Background Shrine Decorations (Torii Gates & Stone Lanterns)
    for (let i = 0; i < this.decorations.length; i++) {
      const dec = this.decorations[i];
      if (dec.x < viewLeft - 80 || dec.x > viewRight + 80) continue;
      const dx = Math.round(dec.x - camX);
      const dy = Math.round(dec.y - camY);

      if (dec.type === 'torii') {
        this._renderToriiGate(ctx, dx, dy);
      } else if (dec.type === 'lantern') {
        this._renderStoneLantern(ctx, dx, dy);
      }
    }

    // 2. Platforms ('cliff' and 'bridge' from ./assets/tiles.png 1x2)
    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      if (p.x + p.w < viewLeft || p.x > viewRight) continue;

      const px = Math.round(p.x - camX);
      const py = Math.round(p.y - camY);

      if (p.type === 'cliff') {
        const tile = assets.tiles.cliff;
        if (tile) {
          const tw = Math.max(16, tile.width);
          const th = Math.max(16, tile.height);
          ctx.save();
          ctx.beginPath();
          ctx.rect(px, py, p.w, p.h);
          ctx.clip();
          for (let tx = px; tx < px + p.w; tx += tw) {
            for (let ty = py; ty < py + p.h; ty += th) {
              ctx.drawImage(tile, tx, ty, tw, th);
            }
          }
          ctx.restore();
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(px, py, p.w, p.h);
        }
        // Crisp crimson-gold top edge highlight
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(px, py, p.w, 2);
      } else if (p.type === 'bridge') {
        const tile = assets.tiles.bridge;
        if (tile) {
          const tw = Math.max(16, tile.width);
          ctx.save();
          ctx.beginPath();
          ctx.rect(px, py, p.w, p.h);
          ctx.clip();
          for (let tx = px; tx < px + p.w; tx += tw) {
            ctx.drawImage(tile, tx, py, tw, p.h);
          }
          ctx.restore();
        } else {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px, py, p.w, p.h);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(px, py, p.w, 2);
        }
      }
    }

    // 3. Destructible Ceramic Jars
    for (let i = 0; i < this.destructibles.length; i++) {
      const d = this.destructibles[i];
      if (d.x + d.w < viewLeft || d.x > viewRight) continue;
      const dx = Math.round(d.x - camX);
      const dy = Math.round(d.y - camY);

      if (!d.broken) {
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(dx + 2, dy, d.w - 4, d.h);
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(dx + 3, dy + 4, d.w - 6, d.h - 5);
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(dx + 5, dy + 6, d.w - 10, d.h - 10);
        // Rim & crimson seal ribbon
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(dx + 4, dy + 1, d.w - 8, 3);
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(dx + 3, dy + 12, d.w - 6, 3);
      } else {
        // Shattered ceramic shards on the ground
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(dx + 2, dy + d.h - 4, 6, 4);
        ctx.fillRect(dx + 12, dy + d.h - 3, 7, 3);
      }
    }

    // 4. Floating Pickups (Riceball, Chakra Scroll, Gold Koban Coin)
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (pk.collected || pk.x + pk.w < viewLeft || pk.x > viewRight) continue;

      const bobOffset = Math.round(Math.sin(pk.bob) * 3);
      const px = Math.round(pk.x - camX);
      const py = Math.round(pk.y - camY) + bobOffset;

      if (pk.type === 'riceball') {
        // Onigiri
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(px + 2, py + 2, 16, 14);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(px + 4, py + 3, 12, 12);
        ctx.fillRect(px + 2, py + 8, 16, 7);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(px + 7, py + 10, 6, 5);
      } else if (pk.type === 'scroll') {
        // Blue-Gold Ninja Chakra Scroll
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(px + 1, py + 3, 18, 12);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(px + 3, py + 4, 14, 10);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(px + 1, py + 3, 3, 12);
        ctx.fillRect(px + 16, py + 3, 3, 12);
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(px + 9, py + 4, 2, 10);
      } else {
        // Gold Koban Coin
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(px + 4, py + 1, 12, 16);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(px + 5, py + 2, 10, 14);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(px + 7, py + 4, 3, 10);
      }
    }

    // 5. Boss Arena Crimson Seal Barrier (when locked into Kurogane fight)
    if (this.bossLocked) {
      const gateX = Math.round(ENT_CONST.BOSS_ARENA_LEFT - camX);
      const pulse = 0.45 + Math.sin(this.animTimer * 10) * 0.2;
      ctx.save();
      ctx.fillStyle = `rgba(225, 29, 72, ${pulse.toFixed(2)})`;
      ctx.fillRect(gateX, 0, 8, 468);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(gateX + 3, 0, 2, 468);
      ctx.restore();
    }
  }

  _renderToriiGate(ctx, x, groundY) {
    const h = 118;
    const topY = groundY - h;

    // Pillars
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(x - 28, topY + 14, 10, h - 14);
    ctx.fillRect(x + 18, topY + 14, 10, h - 14);
    ctx.fillStyle = '#be123c';
    ctx.fillRect(x - 26, topY + 14, 6, h - 14);
    ctx.fillRect(x + 20, topY + 14, 6, h - 14);

    // Lower crossbeam (Nuki)
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(x - 36, topY + 32, 72, 7);

    // Top lintel (Kasagi)
    ctx.fillStyle = '#090a0f';
    ctx.fillRect(x - 46, topY + 4, 92, 6);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(x - 44, topY + 10, 88, 7);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x - 6, topY + 16, 12, 16);
  }

  _renderStoneLantern(ctx, x, groundY) {
    // Base & Post
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 8, groundY - 6, 16, 6);
    ctx.fillRect(x - 4, groundY - 34, 8, 28);
    // Lantern Box & Roof
    ctx.fillStyle = '#475569';
    ctx.fillRect(x - 9, groundY - 48, 18, 14);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 13, groundY - 54, 26, 6);

    // Flickering Crimson-Gold Flame Core
    const flicker = Math.sin(this.animTimer * 16 + x) > 0;
    ctx.fillStyle = flicker ? '#fbbf24' : '#f97316';
    ctx.fillRect(x - 4, groundY - 45, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 2, groundY - 43, 4, 4);
  }
}