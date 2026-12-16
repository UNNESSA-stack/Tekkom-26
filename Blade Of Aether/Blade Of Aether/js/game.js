/**
 * Blade of Aether: Expedition 33 Edition — QTE Ring, Real-Time Parry/Dodge, Counterattack & AP
 * Created by Muhammad Rizqi Kurniawan | powered by Murikunz
 */
const SAVE_KEY = "blade_of_aether_e33_v1";

const BOSS_SVG_TEMPLATES = {
  // BOSS 1: ÉVEQUE (Chroma Bishop bertongkat cahaya & sayap geometris emas)
  EVEQUE: `
    <svg class="boss-svg-art" viewBox="0 0 320 300" aria-label="Éveque">
      <defs>
        <linearGradient id="evequeRobe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f5efe6" />
          <stop offset="55%" stop-color="#9c8972" />
          <stop offset="100%" stop-color="#2b211a" />
        </linearGradient>
        <linearGradient id="evequeGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff3bf" />
          <stop offset="100%" stop-color="#b38736" />
        </linearGradient>
      </defs>
      <g class="boss-body-group" stroke="#120c08" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">
        <g class="boss-wing-right">
          <polygon points="180,100 285,35 262,115 292,140 195,148" fill="url(#evequeGold)" />
        </g>
        <g class="boss-wing-left">
          <polygon points="145,100 45,38 68,115 40,142 135,148" fill="url(#evequeGold)" />
        </g>
        <path d="M132,120 L102,272 L165,256 L228,272 L198,120 Z" fill="url(#evequeRobe)" />
        <polygon points="148,125 182,125 174,230 156,230" fill="#800f2f" />
        <circle cx="165" cy="76" r="24" fill="#1a1412" />
        <polygon points="165,24 146,66 184,66" fill="url(#evequeGold)" />
        <circle cx="165" cy="78" r="7" fill="#e6c27a" stroke="none" />
        <g class="boss-weapon-group">
          <line x1="120" y1="265" x2="88" y2="48" stroke="#e6c27a" stroke-width="6" />
          <polygon points="88,24 72,52 88,78 104,52" fill="#d93848" />
        </g>
      </g>
    </svg>
  `,

  // BOSS 2: GOBLU (Abyssal Colossus dengan tombak gelombang & zirah biru-emas)
  GOBLU: `
    <svg class="boss-svg-art" viewBox="0 0 320 300" aria-label="Goblu">
      <defs>
        <linearGradient id="gobluArmor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#99e9f2" />
          <stop offset="55%" stop-color="#1c7ed6" />
          <stop offset="100%" stop-color="#0b1d3a" />
        </linearGradient>
        <linearGradient id="gobluFin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e6c27a" />
          <stop offset="100%" stop-color="#1864ab" />
        </linearGradient>
      </defs>
      <g class="boss-body-group" stroke="#061021" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round">
        <g class="boss-wing-right">
          <path d="M185,105 Q265,42 296,82 Q256,105 280,132 Q225,148 188,138 Z" fill="url(#gobluFin)" />
        </g>
        <g class="boss-wing-left">
          <path d="M145,105 Q75,45 45,86 Q85,108 62,134 Q115,148 148,138 Z" fill="url(#gobluFin)" />
        </g>
        <polygon points="122,95 208,95 196,195 134,195" fill="url(#gobluArmor)" />
        <path d="M134,195 L112,272 L152,256 L165,276 L178,256 L218,272 L196,195 Z" fill="#102a4c" />
        <polygon points="145,52 185,52 192,92 165,104 138,92" fill="url(#gobluArmor)" />
        <polygon points="165,22 152,52 178,52" fill="#e6c27a" />
        <rect x="150" y="68" width="30" height="7" rx="3" fill="#ff4d6d" stroke="none" />
        <g class="boss-weapon-group">
          <line x1="220" y1="150" x2="34" y2="115" stroke="#e6c27a" stroke-width="6" />
          <polygon points="34,115 74,98 62,115 74,132" fill="#66d9e8" />
        </g>
      </g>
    </svg>
  `,

  // BOSS 3: THE PAINTRESS [33] (Sosok Monolith raksasa dengan kuas raksasa & angka 33)
  THE_PAINTRESS: `
    <svg class="boss-svg-art" viewBox="0 0 320 300" aria-label="The Paintress">
      <defs>
        <linearGradient id="paintressRobe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3b1838" />
          <stop offset="50%" stop-color="#190a1f" />
          <stop offset="100%" stop-color="#08030a" />
        </linearGradient>
        <linearGradient id="brushChroma" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ff4d6d" />
          <stop offset="50%" stop-color="#e6c27a" />
          <stop offset="100%" stop-color="#4dabf7" />
        </linearGradient>
      </defs>
      <g class="boss-body-group" stroke="#08030a" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round">
        <circle cx="165" cy="92" r="58" fill="none" stroke="#e6c27a" stroke-width="3" opacity="0.85" />
        <g class="boss-wing-right">
          <path d="M185,105 L288,24 L305,98 L266,95 L280,145 L192,145 Z" fill="#2b0d29" />
        </g>
        <g class="boss-wing-left">
          <path d="M145,105 L48,26 L30,98 L68,95 L54,145 L140,145 Z" fill="#2b0d29" />
        </g>
        <path d="M124,145 L96,276 L165,256 L234,276 L206,145 Z" fill="url(#paintressRobe)" />
        <polygon points="122,94 208,94 194,174 136,174" fill="#4a153b" />
        <text x="165" y="144" text-anchor="middle" fill="#e6c27a" stroke="none" font-family="Georgia, serif" font-weight="900" font-size="26">33</text>
        <polygon points="144,48 186,48 182,88 165,98 148,88" fill="#f5efe6" />
        <polygon points="150,66 161,71 151,76" fill="#d93848" stroke="none" />
        <polygon points="180,66 169,71 179,76" fill="#d93848" stroke="none" />
        <g class="boss-weapon-group">
          <line x1="145" y1="158" x2="26" y2="104" stroke="#e6c27a" stroke-width="7" />
          <path d="M26,104 L6,88 L14,116 L36,118 Z" fill="url(#brushChroma)" />
        </g>
      </g>
    </svg>
  `,
};

class EpicBattleEngine {
  constructor() {
    this.inMainMenu = true;
    this.activeCategory = "sword";
    this.pendingSkillId = null;
    this.defenseState = null;
    this.session = 0; // berubah tiap pindah mode, membatalkan animasi lama
    this.platformBounds = {};

    this.cacheDom();
    this.setupExpeditionHudLabels();
    this.watchPlatformLayout();
    this.applyPlayerAssets();
    this.bindEvents();
    this.runner = new ExpeditionRunner(this);
    this.resetBattle(false);
    this.openMainMenu();
  }

  cacheDom() {
    this.playerPlatform = document.getElementById("player-platform");
    this.enemyPlatform = document.getElementById("enemy-platform");
    this.screen = document.getElementById("game-screen");
    this.stageBg = document.getElementById("stage-bg");
    this.darkVignette = document.getElementById("dark-vignette");
    this.screenFlash = document.getElementById("screen-flash");

    // Main Menu DOM
    this.mainMenuOverlay = document.getElementById("main-menu-overlay");
    this.btnNewGame = document.getElementById("btn-new-game");
    this.btnContinueGame = document.getElementById("btn-continue-game");
    this.btnOpenCodex = document.getElementById("btn-open-codex");
    this.btnOpenControls = document.getElementById("btn-open-controls");
    this.btnOpenCredits = document.getElementById("btn-open-credits");
    this.menuBtnBgm = document.getElementById("menu-btn-bgm");
    this.menuBtnSfx = document.getElementById("menu-btn-sfx");

    // Sub-Modal DOM
    this.menuSubmodal = document.getElementById("menu-submodal");
    this.submodalTitle = document.getElementById("submodal-title");
    this.submodalBody = document.getElementById("submodal-body");
    this.btnCloseSubmodal = document.getElementById("btn-close-submodal");

    // Top Speech Bubble & Boss HUD
    this.bossHudBox = document.querySelector(".boss-hud-box");
    this.hintText = document.getElementById("battle-hint-text");
    this.bossStageBadge = document.getElementById("boss-stage-badge");
    this.enemyNameEl = document.getElementById("enemy-name");
    this.enemyHpCurrEl = document.getElementById("enemy-hp-current");
    this.enemyHpMaxEl = document.getElementById("enemy-hp-max");
    this.enemyHpFillEl = document.getElementById("enemy-hp-fill");
    this.enemyHpTrailEl = document.getElementById("enemy-hp-trail");
    this.turnBadge = document.getElementById("turn-badge");

    // Fighters, Reticle & Floating Head Statuses
    this.battleStage = document.querySelector(".battle-stage");
    this.playerEntity = document.getElementById("player-entity");
    this.playerSprite = document.getElementById("player-sprite");
    this.playerAura = document.getElementById("player-aura");
    this.playerShieldDome = document.getElementById("player-shield-dome");
    this.playerTurnPointer = document.getElementById("player-turn-pointer");
    this.playerStatusList = document.getElementById("player-status-list");

    this.enemyEntity = document.getElementById("enemy-entity");
    this.enemyAura = document.getElementById("enemy-aura");
    this.enemyRig = document.getElementById("enemy-rig");
    this.enemyStatusList = document.getElementById("enemy-status-list");
    this.enemyTargetReticle = document.getElementById("enemy-target-reticle");
    this.fxLayer = document.getElementById("fx-layer");

    // Bottom Left Party Box
    this.heroNameTag = document.getElementById("hero-name-tag");
    this.stanceLabel = document.getElementById("active-stance-label");
    this.playerHpCurrEl = document.getElementById("player-hp-current");
    this.playerHpMaxEl = document.getElementById("player-hp-max");
    this.playerHpFillEl = document.getElementById("player-hp-fill");

    this.playerApCurrEl = document.getElementById("player-mp-current");
    this.playerApMaxEl = document.getElementById("player-mp-max");
    this.playerApFillEl = document.getElementById("player-mp-fill");

    this.playerSlCurrEl = document.getElementById("player-sl-current");
    this.playerSlFillEl = document.getElementById("player-sl-fill");

    // Bottom Center Command Deck
    this.cmdActorLabel = document.getElementById("cmd-actor-label");
    this.commandColumnsWrap = document.getElementById("command-columns-wrap");
    this.categoryButtons = document.querySelectorAll(".ebf-cmd-row");
    this.sublistTitleLeft = document.getElementById("sublist-title-left");
    this.sublistTitleRight = document.getElementById("sublist-title-right");
    this.ebfSkillList = document.getElementById("ebf-skill-list");

    // Help Column
    this.infoSkillDesc = document.getElementById("info-skill-desc");
    this.infoPowerVal = document.getElementById("info-power-val");
    this.infoAccVal = document.getElementById("info-acc-val");
    this.infoElemVal = document.getElementById("info-elem-val");

    // Target Cancel Box
    this.targetCancelBox = document.getElementById("target-cancel-box");
    this.btnCancelTarget = document.getElementById("btn-cancel-target");

    // Bottom Right Utility Boxes
    this.btnBgm = document.getElementById("btn-bgm");
    this.btnSfx = document.getElementById("btn-sfx");
    this.btnRestart = document.getElementById("btn-restart");
    this.btnMainMenu = document.getElementById("btn-main-menu");

    // Result Modal
    this.resultOverlay = document.getElementById("result-overlay");
    this.resultTitle = document.getElementById("result-title");
    this.resultSubtitle = document.getElementById("result-subtitle");
    this.btnNextBoss = document.getElementById("btn-next-boss");
    this.btnPlayAgain = document.getElementById("btn-play-again");
    this.btnResultMenu = document.getElementById("btn-result-menu");
  }

  setupExpeditionHudLabels() {
    document.querySelectorAll(".stat-prefix").forEach((el) => {
      if (el.textContent.trim() === "MP") el.textContent = "AP";
    });
    document.querySelectorAll(".limit-prefix").forEach((el) => {
      el.textContent = "GRADIENT";
    });
  }

  getCurrentBoss() {
    const idx = this.state ? this.state.bossIndex : 0;
    return GAME_CONFIG.enemies[idx] || GAME_CONFIG.enemies[0];
  }

  applyTransparentCutout(imgEl, srcPath, tolerance = 42, fallbackPath = null) {
    if (!imgEl || !srcPath) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const bgR = d[0];
        const bgG = d[1];
        const bgB = d[2];

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const isBgColor = (idx) => {
          const p = idx * 4;
          return (
            Math.abs(d[p] - bgR) <= tolerance &&
            Math.abs(d[p + 1] - bgG) <= tolerance &&
            Math.abs(d[p + 2] - bgB) <= tolerance
          );
        };

        const enqueue = (x, y) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (visited[idx]) return;
          visited[idx] = 1;
          if (isBgColor(idx)) {
            queue[tail++] = idx;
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

        while (head < tail) {
          const idx = queue[head++];
          d[idx * 4 + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        ctx.putImageData(imgData, 0, 0);

        // Buang ruang kosong di sekeliling altar agar posisinya akurat
        let x0 = w, y0 = h, x1 = 0, y1 = 0;
        for (let i = 0; i < w * h; i++) {
          if (d[i * 4 + 3] > 40) {
            const x = i % w;
            const y = (i - x) / w;
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
          }
        }
        const cropped = document.createElement("canvas");
        cropped.width = Math.max(1, x1 - x0 + 1);
        cropped.height = Math.max(1, y1 - y0 + 1);
        cropped.getContext("2d").drawImage(canvas, -x0, -y0);
        imgEl.src = cropped.toDataURL("image/png");
      } catch {
        imgEl.src = srcPath;
      }
    };
    img.onerror = () => {
      if (fallbackPath && fallbackPath !== srcPath) {
        this.applyTransparentCutout(imgEl, fallbackPath, tolerance, null);
      } else {
        imgEl.style.display = "none";
      }
    };
    img.src = srcPath;
  }

  applyPlayerAssets() {
    const { assets, player } = GAME_CONFIG;
    this.stageBg.src = assets.background;
    this.playerSprite.src = assets.playerIdle;
    this.heroNameTag.textContent = player.name;
    this.cmdActorLabel.textContent = player.name;

    // Preload sprite aksi agar animasi langsung muncul tanpa delay
    [assets.playerAttack, assets.playerParry, assets.playerHurt].forEach((src) => {
      if (src) {
        const preload = new Image();
        preload.src = src;
      }
    });

    if (this.playerPlatform) {
      this.applyTransparentCutout(this.playerPlatform, assets.playerPlatform, 42);
    }
    if (this.enemyPlatform) {
      this.applyTransparentCutout(
        this.enemyPlatform,
        assets.enemyPlatform,
        42,
        assets.playerPlatform
      );
    }

    const pFlip = player.flipHorizontal ? -1 : 1;
    this.playerSprite.style.transform = `scale(${pFlip * player.spriteScale}, ${player.spriteScale})`;
  }

  // Letakkan altar tepat di bawah kaki karakter, di ukuran layar apa pun
  alignPlatforms() {
    const place = (platform, footX, footY, cfg) => {
      if (!platform || !platform.offsetHeight) return;
      platform.style.left = `${footX - platform.offsetWidth / 2 + cfg.offsetX}px`;
      platform.style.top = `${footY - platform.offsetHeight * cfg.surface}px`;
    };

    const sprite = this.playerSprite;
    if (sprite.naturalWidth) {
      const idle = this.heroBounds;
      const centerX = idle ? (idle.box.x + idle.box.w / 2) / idle.w : 0.5;
      const feetY = idle ? (idle.box.y + idle.box.h) / idle.h : 1;
      place(
        this.playerPlatform,
        this.playerEntity.offsetLeft + sprite.offsetLeft + sprite.offsetWidth * centerX,
        this.playerEntity.offsetTop + sprite.offsetTop + sprite.offsetHeight * feetY,
        GAME_CONFIG.platforms.player
      );
    }

    // Boss digambar di viewBox 320x300: kaki di y=272, tengah badan di x=165
    const rig = this.enemyRig;
    const k = Math.min(rig.offsetWidth / 320, rig.offsetHeight / 300);
    place(
      this.enemyPlatform,
      this.enemyEntity.offsetLeft + rig.offsetLeft + rig.offsetWidth / 2 + 5 * k,
      this.enemyEntity.offsetTop + rig.offsetTop + rig.offsetHeight / 2 + 122 * k,
      GAME_CONFIG.platforms.enemy
    );
  }

  watchPlatformLayout() {
    const idle = new Image();
    idle.onload = () => {
      const box = getOpaqueBounds(idle);
      if (box) this.heroBounds = { box, w: idle.naturalWidth, h: idle.naturalHeight };
      this.alignPlatforms();
    };
    idle.src = GAME_CONFIG.assets.playerIdle;

    [this.playerPlatform, this.enemyPlatform, this.playerSprite].forEach((el) =>
      el?.addEventListener("load", () => this.alignPlatforms())
    );
    window.addEventListener("resize", () => this.alignPlatforms());
  }

  setEnemyPose(pose) {
    if (!this.enemyRig) return;
    this.enemyRig.classList.remove("state-idle", "state-attack", "state-hurt");
    this.enemyRig.classList.add(`state-${pose}`);
  }

  applyStageEnvironment(boss) {
    this.screen.classList.remove("stage-theme-1", "stage-theme-2", "stage-theme-3");
    if (boss.bgThemeClass) {
      this.screen.classList.add(boss.bgThemeClass);
    }

    if (boss.bgImage) {
      const tester = new Image();
      tester.onload = () => {
        this.stageBg.src = boss.bgImage;
      };
      tester.onerror = () => {
        this.stageBg.src = GAME_CONFIG.assets.background;
      };
      tester.src = boss.bgImage;
    } else {
      this.stageBg.src = GAME_CONFIG.assets.background;
    }

    if (!this.inMainMenu) {
      SFX.playBgm(null, boss.bgm, boss.synthTrackIndex ?? 0);
    }
  }

  applyBossVisuals() {
    const boss = this.getCurrentBoss();
    const totalBosses = GAME_CONFIG.enemies.length;
    const stageNum = (this.state ? this.state.bossIndex : 0) + 1;

    this.bossStageBadge.textContent = `ACT ${stageNum}/${totalBosses}`;
    this.enemyNameEl.textContent = boss.name;
    this.enemyEntity.classList.remove("boss-defeated");
    this.bossHudBox.classList.remove("boss-hidden");

    this.enemyRig.innerHTML = BOSS_SVG_TEMPLATES[boss.id] || BOSS_SVG_TEMPLATES.THE_PAINTRESS;
    this.setEnemyPose("idle");

    const auraMap = {
      EVEQUE: "aura-boss-fire",
      GOBLU: "aura-boss-storm",
      THE_PAINTRESS: "aura-boss-void",
    };
    this.enemyAura.className = `fighter-aura ${auraMap[boss.id] || "aura-boss-void"}`;

    this.applyStageEnvironment(boss);
    this.alignPlatforms();
  }

  // ============================================================================
  // CLAIR OBSCUR: OFFENSIVE QTE TIMING RING SYSTEM
  // ============================================================================
  runSkillQTE(ringCount = 1) {
    return new Promise(async (resolve) => {
      let perfectCount = 0;
      let goodCount = 0;

      this.screen.classList.add("qte-zoom");

      for (let r = 0; r < ringCount; r++) {
        const result = await this.runSingleQteRing(r + 1, ringCount);
        if (result === "PERFECT") perfectCount++;
        else if (result === "GOOD") goodCount++;
      }

      this.screen.classList.remove("qte-zoom");

      if (perfectCount === ringCount) {
        resolve({ mult: 1.5, apBonus: 1, grade: "PERFECT" });
      } else if (perfectCount > 0 || goodCount > 0) {
        resolve({ mult: 1.2, apBonus: 0, grade: "GOOD" });
      } else {
        resolve({ mult: 1.0, apBonus: 0, grade: "MISS" });
      }
    });
  }

  runSingleQteRing(index, total) {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "e33-qte-overlay";
      overlay.innerHTML = `
        <div class="e33-qte-target-ring"></div>
        <div class="e33-qte-shrink-ring"></div>
        <div class="e33-qte-label">[SPACE / KLIK] ${total > 1 ? `(${index}/${total})` : ""}</div>
      `;
      this.screen.appendChild(overlay);

      const shrinkEl = overlay.querySelector(".e33-qte-shrink-ring");
      const startSize = 165;
      const targetSize = 68;
      const durationMs = 950;
      const startTime = performance.now();
      let settled = false;
      let rafId = null;

      const cleanup = (grade) => {
        if (settled) return;
        settled = true;
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener("keydown", onKey);
        this.screen.removeEventListener("pointerdown", onClick);
        overlay.remove();
        resolve(grade);
      };

      const evaluate = () => {
        const elapsed = performance.now() - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const currentSize = startSize - (startSize - targetSize) * progress;
        const diff = Math.abs(currentSize - targetSize);

        if (diff <= 18) {
          SFX.playQtePerfect();
          this.spawnFloatingText("⚜️ PERFECT!", "73%", "25%", "ft-crit");
          cleanup("PERFECT");
        } else if (diff <= 38) {
          SFX.playHover();
          this.spawnFloatingText("GOOD!", "74%", "26%", "ft-guard");
          cleanup("GOOD");
        } else {
          this.spawnFloatingText("MISS", "75%", "27%", "ft-status");
          cleanup("MISS");
        }
      };

      const onKey = (e) => {
        if (e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          evaluate();
        }
      };

      const onClick = (e) => {
        e.preventDefault();
        evaluate();
      };

      setTimeout(() => {
        if (settled) return;
        window.addEventListener("keydown", onKey);
        this.screen.addEventListener("pointerdown", onClick);
      }, 80);

      const tick = (now) => {
        if (settled) return;
        const elapsed = now - startTime;
        const progress = elapsed / durationMs;
        if (progress >= 1.12) {
          this.spawnFloatingText("MISS", "75%", "27%", "ft-status");
          cleanup("MISS");
          return;
        }
        const size = Math.max(36, startSize - (startSize - targetSize) * progress);
        shrinkEl.style.width = `${size}px`;
        shrinkEl.style.height = `${size}px`;
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    });
  }

  // ============================================================================
  // CLAIR OBSCUR: REAL-TIME TELEGRAPH, DODGE & PARRY WINDOW
  // ============================================================================
  waitForDefensiveReaction(telegraphMs = 620) {
    return new Promise((resolve) => {
      const flare = document.createElement("div");
      flare.className = "e33-telegraph-flare";
      this.enemyEntity.appendChild(flare);

      const prompt = document.createElement("div");
      prompt.className = "e33-defense-prompt";
      prompt.innerHTML = `
        <button class="e33-def-btn btn-parry" type="button">[Q] PARRY</button>
        <button class="e33-def-btn btn-dodge" type="button">[E / SPACE] DODGE</button>
      `;
      this.screen.appendChild(prompt);

      const startTime = performance.now();
      let actionTaken = null;
      let resolved = false;

      const triggerParry = () => {
        if (actionTaken) return;
        const elapsed = performance.now() - startTime;
        if (elapsed >= 230) {
          actionTaken = "PARRY";
          this.playerEntity.classList.add("is-parrying");
          if (GAME_CONFIG.assets.playerParry) {
            this.playerSprite.src = GAME_CONFIG.assets.playerParry;
          }
        } else {
          actionTaken = "FAILED_PARRY";
          if (GAME_CONFIG.assets.playerParry) {
            this.playerSprite.src = GAME_CONFIG.assets.playerParry;
            setTimeout(() => {
              if (this.state.turn === "BUSY" && actionTaken === "FAILED_PARRY") {
                this.playerSprite.src = GAME_CONFIG.assets.playerIdle;
              }
            }, 150);
          }
          this.spawnFloatingText("TOO EARLY!", "20%", "32%", "ft-status");
        }
      };

      const triggerDodge = () => {
        if (actionTaken) return;
        const elapsed = performance.now() - startTime;
        if (elapsed >= 130) {
          actionTaken = "DODGE";
          this.playerEntity.classList.add("is-dodging");
        } else {
          actionTaken = "FAILED_PARRY";
        }
      };

      const onKey = (e) => {
        const k = e.key.toUpperCase();
        if (k === "Q" || k === "F") {
          e.preventDefault();
          triggerParry();
        } else if (k === "E" || e.code === "Space") {
          e.preventDefault();
          triggerDodge();
        }
      };

      const onContext = (e) => {
        e.preventDefault();
        triggerParry();
      };

      prompt.querySelector(".btn-parry").addEventListener("click", triggerParry);
      prompt.querySelector(".btn-dodge").addEventListener("click", triggerDodge);
      window.addEventListener("keydown", onKey);
      this.screen.addEventListener("contextmenu", onContext);

      setTimeout(() => {
        if (resolved) return;
        resolved = true;
        window.removeEventListener("keydown", onKey);
        this.screen.removeEventListener("contextmenu", onContext);
        flare.remove();
        prompt.remove();
        this.playerEntity.classList.remove("is-dodging");
        if (actionTaken !== "PARRY") {
          this.playerEntity.classList.remove("is-parrying");
        }
        resolve(actionTaken || "HIT");
      }, telegraphMs);
    });
  }

  async executeCounterattack() {
    this.setHint(`<span>EXPEDITION COUNTER!</span> ${GAME_CONFIG.player.name} membalas telak!`);
    this.playerEntity.classList.remove("is-parrying", "is-dodging");
    this.playerSprite.src = GAME_CONFIG.assets.playerAttack;

    const pRect = this.playerEntity.getBoundingClientRect();
    const eRect = this.enemyEntity.getBoundingClientRect();
    const dashDist = Math.max(130, eRect.left - pRect.right + 10);
    this.playerEntity.style.transform = `translateX(${dashDist}px)`;

    await this.wait(180);

    const stance = GAME_CONFIG.stances[this.state.stance];
    const counterDmg = Math.round(GAME_CONFIG.player.baseAttack * 1.65 * stance.atkMult);
    this.state.enemyHp = Math.max(0, this.state.enemyHp - counterDmg);

    SFX.playQtePerfect();
    SFX.playHit(true);
    this.triggerShake();
    this.triggerFlash("#e6c27a", 0.32);
    this.spawnVfxElement("vfx-dark-slash", "75%", "62%", 360);
    this.enemyEntity.classList.add("hit-flash");
    this.setEnemyPose("hurt");

    this.spawnFloatingText("⚜️ COUNTER!", "71%", "22%", "ft-crit");
    this.spawnFloatingText(`${counterDmg}!`, "74%", "31%", "ft-crit");
    this.updateHud();

    await this.wait(280);
    this.enemyEntity.classList.remove("hit-flash");
    this.setEnemyPose("idle");
    this.playerEntity.style.transform = "translateX(0)";
    this.playerSprite.src = GAME_CONFIG.assets.playerIdle;
  }

  // ============================================================================
  // MAIN MENU & SAVE DATA HANDLERS
  // ============================================================================
  hasSaveData() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      return data && data.playerHp > 0 && data.enemyHp > 0;
    } catch {
      return false;
    }
  }

  saveProgress() {
    try {
      const payload = {
        phase: this.phase,
        bossIndex: this.state.bossIndex,
        stance: this.state.stance,
        playerHp: this.state.playerHp,
        playerAp: this.state.playerAp,
        playerSl: this.state.playerSl,
        enemyHp: this.state.enemyHp,
        playerStatuses: this.state.playerStatuses,
        enemyStatuses: this.state.enemyStatuses,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {}
  }

  clearSaveData() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {}
  }

  refreshContinueState() {
    const available = this.hasSaveData();
    this.btnContinueGame.disabled = !available;
    this.btnContinueGame.classList.toggle("disabled-save", !available);
  }

  openMainMenu() {
    this.inMainMenu = true;
    this.leaveCurrentScene();
    this.exitTargetMode(true);
    this.state.turn = "MENU";
    this.menuSubmodal.classList.add("hidden");
    this.resultOverlay.classList.add("hidden");
    this.refreshContinueState();
    this.mainMenuOverlay.classList.remove("hidden");
  }

  startNewGame() {
    this.clearSaveData();
    this.inMainMenu = false;
    this.mainMenuOverlay.classList.add("hidden");
    SFX.playStance();
    this.resetBattle(false);
    this.startRunPhase(0);
  }

  continueSavedGame() {
    if (!this.hasSaveData()) return;
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      this.inMainMenu = false;
      this.mainMenuOverlay.classList.add("hidden");
      SFX.playStance();

      const bossIndex = Math.min(saved.bossIndex || 0, GAME_CONFIG.enemies.length - 1);
      this.state = {
        turn: "PLAYER",
        bossIndex,
        stance: saved.stance || "A",
        playerHp: saved.playerHp,
        playerAp: saved.playerAp ?? GAME_CONFIG.player.startAp,
        playerSl: saved.playerSl || 0,
        enemyHp: saved.enemyHp,
        playerStatuses: saved.playerStatuses || [],
        enemyStatuses: saved.enemyStatuses || [],
      };

      this.leaveCurrentScene();
      this.phase = "BATTLE";
      this.exitTargetMode(true);
      this.applyBossVisuals();
      this.playerPlatform?.classList.remove("platform-hidden");
      this.enemyPlatform?.classList.remove("platform-hidden");
      this.playerSprite.src = GAME_CONFIG.assets.playerIdle;
      this.playerEntity.style.transform = "translateX(0)";
      this.enemyEntity.style.transform = "translateX(0)";
      this.darkVignette.classList.remove("active");
      this.fxLayer.innerHTML = "";
      this.resultOverlay.classList.add("hidden");

      this.setStance(this.state.stance, true);
      this.selectCategory("sword", true);
      this.setHint(`Ekspedisi dilanjutkan melawan <span>${this.getCurrentBoss().name}</span>!`);
      this.updateHud();
      if (saved.phase === "RUN") this.startRunPhase(bossIndex);
    } catch {
      this.startNewGame();
    }
  }

  openSubmodal(title, htmlContent) {
    SFX.playStance();
    this.submodalTitle.textContent = title;
    this.submodalBody.innerHTML = htmlContent;
    this.menuSubmodal.classList.remove("hidden");
  }

  syncAudioButtons() {
    const bgmLabel = `BGM: ${SFX.bgmEnabled ? "ON" : "OFF"}`;
    const sfxLabel = `SFX: ${SFX.enabled ? "ON" : "OFF"}`;
    this.btnBgm.textContent = bgmLabel;
    this.menuBtnBgm.textContent = bgmLabel;
    this.btnSfx.textContent = sfxLabel;
    this.menuBtnSfx.textContent = sfxLabel;
  }

  resetBattle(shouldSave = true) {
    this.leaveCurrentScene();
    this.phase = "BATTLE";
    this.exitTargetMode(true);
    const firstBoss = GAME_CONFIG.enemies[0];

    this.state = {
      turn: this.inMainMenu ? "MENU" : "PLAYER",
      bossIndex: 0,
      stance: "A",
      playerHp: GAME_CONFIG.player.maxHp,
      playerAp: GAME_CONFIG.player.startAp,
      playerSl: GAME_CONFIG.player.startSl,
      enemyHp: firstBoss.maxHp,
      playerStatuses: [],
      enemyStatuses: [],
    };

    this.applyBossVisuals();
    this.playerPlatform?.classList.remove("platform-hidden");
    this.enemyPlatform?.classList.remove("platform-hidden");
    this.playerSprite.src = GAME_CONFIG.assets.playerIdle;
    this.playerEntity.classList.remove("is-running", "is-dodging", "is-parrying");
    this.playerEntity.style.transition = "";
    this.playerEntity.style.transform = "translateX(0)";
    this.enemyEntity.style.transform = "translateX(0)";
    this.darkVignette.classList.remove("active");
    this.fxLayer.innerHTML = "";
    this.resultOverlay.classList.add("hidden");

    this.setStance("A", true);
    this.selectCategory("sword", true);
    this.setHint(`Act I (${firstBoss.locationName}): <span>${firstBoss.name}</span> menghadang Ekspedisi 33!`);
    this.updateHud();
    if (shouldSave && !this.inMainMenu) {
      this.saveProgress();
    }
  }

  // ============================================================================
  // ALUR GAME: LARI (RUNNER) -> BOSS (TURN-BASED) -> LARI -> ...
  // ============================================================================
  leaveCurrentScene() {
    this.session++;
    this.runner?.stop();
    this.retryAct = null;
    this.screen.classList.remove("is-run-phase", "qte-zoom");
    this.screen
      .querySelectorAll(".e33-qte-overlay, .e33-defense-prompt, .e33-telegraph-flare, .stage-speed-lines")
      .forEach((el) => el.remove());
    this.playerEntity.classList.remove("is-running", "is-dodging", "is-parrying", "hit-flash");
    this.enemyEntity.classList.remove("hit-flash");
    this.playerEntity.style.transition = "";
    this.enemyEntity.style.transition = "";
    this.playerEntity.style.transform = "translateX(0)";
    this.enemyEntity.style.transform = "translateX(0)";
    this.playerSprite.src = GAME_CONFIG.assets.playerIdle;
    this.darkVignette.classList.remove("active");
    this.fxLayer.innerHTML = "";
  }

  startRunPhase(bossIndex) {
    this.leaveCurrentScene();
    const boss = GAME_CONFIG.enemies[bossIndex];

    this.phase = "RUN";
    this.state.turn = "RUNNER";
    this.playerPlatform?.classList.remove("platform-hidden");
    this.enemyPlatform?.classList.remove("platform-hidden");
    this.state.bossIndex = bossIndex;
    this.state.enemyHp = boss.maxHp;
    this.state.enemyStatuses = [];
    this.state.playerStatuses = [];
    this.applyBossVisuals();
    this.updateHud();
    this.resultOverlay.classList.add("hidden");
    this.screen.classList.add("is-run-phase");
    this.saveProgress();

    this.runner.start(bossIndex, {
      onBoss: ({ orbs }) => this.startBossBattle(orbs),
      onDeath: ({ score }) => this.handleRunFailed(score),
    });
  }

  async startBossBattle(orbs) {
    this.leaveCurrentScene();
    const boss = this.getCurrentBoss();

    this.phase = "BATTLE";
    this.state.turn = "TRANSITION";
    this.playerPlatform?.classList.remove("platform-hidden");
    this.enemyPlatform?.classList.remove("platform-hidden");
    this.applyBossVisuals();
    this.selectCategory("sword", true);
    this.updateHud();
    this.triggerFlash("#e6c27a", 0.85);

    // Player & boss meluncur masuk arena
    this.playerEntity.style.transition = "none";
    this.enemyEntity.style.transition = "none";
    this.playerEntity.style.transform = "translateX(-45vw)";
    this.enemyEntity.style.transform = "translateX(45vw)";
    void this.playerEntity.offsetWidth;
    this.playerEntity.style.transition = "transform 0.75s cubic-bezier(0.22, 1, 0.36, 1)";
    this.enemyEntity.style.transition = "transform 0.75s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease";
    this.playerEntity.style.transform = "translateX(0)";
    this.enemyEntity.style.transform = "translateX(0)";
    this.setHint(`<span>${boss.name}</span> menghadang! Chroma terkumpul: <span>${orbs}</span>`);

    await this.wait(760);
    this.playerEntity.style.transition = "";
    this.enemyEntity.style.transition = "";
    this.state.turn = "PLAYER";
    this.setHint(
      `Act ${this.state.bossIndex + 1}/${GAME_CONFIG.enemies.length}: Hadapi <span>${boss.name}</span>! Pilih aksimu.`
    );
    this.updateHud();
    this.saveProgress();
  }

  handleRunFailed(score) {
    const act = this.state.bossIndex;
    this.state.turn = "OVER";
    this.clearSaveData();
    this.retryAct = act;
    this.resultTitle.textContent = "GOMMAGE...";
    this.resultTitle.style.color = "#d93848";
    this.resultSubtitle.textContent = `Tumbang saat berlari di Act ${act + 1} (skor ${score}/${GAME_CONFIG.runner.targetScores[act]}).`;
    this.btnNextBoss.textContent = `Ulangi Act ${act + 1}`;
    this.btnNextBoss.classList.remove("hidden");
    this.resultOverlay.classList.remove("hidden");
  }

  retryRun() {
    if (this.retryAct === null) return;
    this.state.playerHp = GAME_CONFIG.player.maxHp;
    this.state.playerAp = GAME_CONFIG.player.startAp;
    this.state.playerSl = 0;
    this.startRunPhase(this.retryAct);
  }

  async transitionToNextStage() {
    const defeatedBoss = this.getCurrentBoss();
    const nextIdx = this.state.bossIndex + 1;
    const nextBoss = GAME_CONFIG.enemies[nextIdx];

    this.exitTargetMode(true);
    this.state.turn = "TRANSITION";
    this.updateHud();

    SFX.playHit(true);
    this.triggerShake();
    this.enemyEntity.classList.add("boss-defeated");
    this.bossHudBox.classList.add("boss-hidden");
    this.enemyPlatform?.classList.add("platform-hidden");

    const hpRecover = Math.round(GAME_CONFIG.player.maxHp * 0.45);
    this.state.playerHp = Math.min(GAME_CONFIG.player.maxHp, this.state.playerHp + hpRecover);
    this.state.playerAp = Math.min(GAME_CONFIG.player.maxAp, this.state.playerAp + 3);
    this.updateHud();
    SFX.playHoly();
    this.spawnFloatingText(`+${hpRecover} HP`, "21%", "42%", "ft-heal");
    this.spawnFloatingText(`+3 AP`, "21%", "35%", "ft-guard");
    this.setHint(`<span>${defeatedBoss.name}</span> terhapus! Lanjut berlari menuju <span>${nextBoss.locationName}</span>...`);
    await this.wait(1100);

    this.playerPlatform?.classList.add("platform-hidden");
    this.playerEntity.classList.add("is-running");
    this.playerEntity.style.transition = "transform 0.9s ease-in";
    this.playerEntity.style.transform = "translateX(115vw)";
    await this.wait(920);

    this.startRunPhase(nextIdx);
  }

  // ============================================================================
  // COMMAND MENU & TARGET RETICLE SYSTEM
  // ============================================================================
  selectCategory(cat, silent = false) {
    this.activeCategory = cat;
    this.categoryButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.cat === cat);
    });

    if (!silent) SFX.playHover();
    this.renderCategoryList();
  }

  renderCategoryList() {
    const cat = this.activeCategory;
    const isPlayerTurn = this.state && this.state.turn === "PLAYER";
    this.ebfSkillList.innerHTML = "";

    if (cat === "tactics") {
      this.sublistTitleLeft.textContent = "Stances";
      this.sublistTitleRight.textContent = "AP+";

      ["A", "S", "D"].forEach((code) => {
        const st = GAME_CONFIG.stances[code];
        const btn = document.createElement("button");
        btn.className = `skill-row-btn ${this.state.stance === code ? "selected" : ""}`;
        btn.disabled = !isPlayerTurn;
        btn.innerHTML = `
          <span class="skill-row-left"><span class="mini-key">${st.key}</span> ${st.name}</span>
          <span class="skill-row-mp">+${st.apRegenBonus} AP</span>
        `;
        btn.addEventListener("mouseenter", () => {
          SFX.playHover();
          this.showStanceHelp(code);
        });
        btn.addEventListener("click", () => {
          if (this.state.turn === "PLAYER") {
            this.setStance(code);
            this.renderCategoryList();
          }
        });
        this.ebfSkillList.appendChild(btn);
      });

      this.showStanceHelp(this.state.stance);
      return;
    }

    const titleMap = {
      attack: "Basic Strike",
      sword: "Chroma Skills",
      special: "Tints & Gradient",
    };
    this.sublistTitleLeft.textContent = titleMap[cat] || "Skills";
    this.sublistTitleRight.textContent = "AP";

    const skillIds = GAME_CONFIG.categories[cat] || GAME_CONFIG.categories.sword;
    skillIds.forEach((skillId, idx) => {
      const sk = GAME_CONFIG.skills[skillId];
      if (!sk) return;

      const enoughAp = this.state.playerAp >= sk.apCost;
      const enoughSl = this.state.playerSl >= sk.slRequired;
      const costText = sk.slRequired > 0 ? `${sk.slRequired}%` : `${sk.apCost} AP`;

      const btn = document.createElement("button");
      btn.className = `skill-row-btn ${sk.isUltimate ? "ultimate-row" : ""}`;
      btn.disabled = !isPlayerTurn || !enoughAp || !enoughSl;
      btn.innerHTML = `
        <span class="skill-row-left"><span class="mini-key">${idx + 1}</span> ${sk.name}</span>
        <span class="skill-row-mp">${costText}</span>
      `;

      btn.addEventListener("mouseenter", () => {
        SFX.playHover();
        this.showSkillHelp(skillId);
      });

      btn.addEventListener("click", () => {
        this.handleSkillSelect(skillId);
      });

      this.ebfSkillList.appendChild(btn);
      if (idx === 0) this.showSkillHelp(skillId);
    });
  }

  showSkillHelp(skillId) {
    const sk = GAME_CONFIG.skills[skillId];
    if (!sk) return;

    this.infoSkillDesc.innerHTML = sk.desc;
    this.infoPowerVal.textContent = sk.powerDisplay || Math.round(sk.multiplier * 100);
    this.infoAccVal.textContent = sk.accDisplay || "0 AP";
    this.infoElemVal.textContent = sk.elementDisplay || "Chroma";
  }

  showStanceHelp(code) {
    const st = GAME_CONFIG.stances[code];
    if (!st) return;
    this.infoSkillDesc.innerHTML = st.desc;
    this.infoPowerVal.textContent = `${Math.round(st.atkMult * 100)}% ATK`;
    this.infoAccVal.textContent = `${Math.round((1 - st.dmgTakenMult) * 100)}% DEF`;
    this.infoElemVal.textContent = "Stance";
  }

  handleSkillSelect(skillId) {
    if (this.state.turn !== "PLAYER") return;
    const sk = GAME_CONFIG.skills[skillId];
    if (!sk) return;

    if (this.state.playerAp < sk.apCost) {
      this.setHint(`<span>AP</span> tidak cukup! Gunakan <span>Lumiere Slash</span> atau sukseskan <span>[Q] Parry</span>.`);
      return;
    }
    if (this.state.playerSl < sk.slRequired) {
      this.setHint(`Bar <span>GRADIENT</span> harus 100% untuk mengaktifkan <span>${sk.name}</span>!`);
      return;
    }

    if (sk.type === "support") {
      this.executePlayerSkill(skillId);
      return;
    }

    const boss = this.getCurrentBoss();
    SFX.playStance();
    this.pendingSkillId = skillId;
    this.commandColumnsWrap.classList.add("hidden");
    this.targetCancelBox.classList.remove("hidden");
    this.enemyTargetReticle.classList.remove("hidden");
    this.enemyEntity.classList.add("targetable");
    this.setHint(`Klik <span>${boss.name}</span> untuk mengeksekusi <span>${sk.name}</span> (Siapkan QTE)!`);
  }

  exitTargetMode(silent = false) {
    this.pendingSkillId = null;
    if (this.commandColumnsWrap) this.commandColumnsWrap.classList.remove("hidden");
    if (this.targetCancelBox) this.targetCancelBox.classList.add("hidden");
    if (this.enemyTargetReticle) this.enemyTargetReticle.classList.add("hidden");
    if (this.enemyEntity) this.enemyEntity.classList.remove("targetable");

    if (!silent && this.state && this.state.turn === "PLAYER") {
      SFX.playHover();
      this.setHint(`${GAME_CONFIG.player.name}: Pilih aksi atau skill!`);
    }
  }

  buildCodexHtml() {
    const bossHtml = GAME_CONFIG.enemies
      .map(
        (b, i) =>
          `<p><b>⚜️ Act ${i + 1}/3 — ${b.name} (${b.maxHp.toLocaleString("id-ID")} HP):</b> ${b.title} (Base ATK: ${b.baseAttack})</p>`
      )
      .join("");

    const swordHtml = GAME_CONFIG.categories.sword
      .map((id) => {
        const s = GAME_CONFIG.skills[id];
        return `<p><b>⚔️ ${s.name} (${s.apCost} AP — ${s.elementDisplay}):</b> ${s.desc}</p>`;
      })
      .join("");

    const specialHtml = GAME_CONFIG.categories.special
      .map((id) => {
        const s = GAME_CONFIG.skills[id];
        const cost = s.slRequired > 0 ? `${s.slRequired}% GRADIENT` : `${s.apCost} AP`;
        return `<p><b>✨ ${s.name} (${cost} — ${s.elementDisplay}):</b> ${s.desc}</p>`;
      })
      .join("");

    return `<h3>Expedition 33 Bosses</h3>${bossHtml}<h3>Chroma Sword Skills</h3>${swordHtml}<h3>Tints & Gradient</h3>${specialHtml}`;
  }

  bindEvents() {
    const startBgmOnce = () => {
      const boss = this.getCurrentBoss();
      SFX.playBgm(
        () => {
          window.removeEventListener("pointerdown", startBgmOnce);
          window.removeEventListener("keydown", startBgmOnce);
        },
        boss.bgm,
        boss.synthTrackIndex ?? 0
      );
    };
    window.addEventListener("pointerdown", startBgmOnce);
    window.addEventListener("keydown", startBgmOnce);

    document.querySelectorAll(".ebf-menu-item").forEach((item) => {
      item.addEventListener("mouseenter", () => {
        if (!item.disabled) SFX.playHover();
      });
    });

    this.btnNewGame.addEventListener("click", () => this.startNewGame());
    this.btnContinueGame.addEventListener("click", () => this.continueSavedGame());

    this.btnOpenCodex.addEventListener("click", () => {
      this.openSubmodal("Expedition Journal", this.buildCodexHtml());
    });

    this.btnOpenControls.addEventListener("click", () => {
      this.openSubmodal(
        "Reactive Combat Controls",
        `
        <p><b>Expedition Run:</b> [SPACE / ↑ / Tap] lompat, [↓ / S] menunduk, [P] pause. Kumpulkan Chroma ◆ untuk Gradient & AP. Capai skor target untuk memunculkan boss.</p>
        <p><b>Offensive QTE [SPACE / Klik]:</b> Saat menyerang, tekan tepat ketika cincin putih masuk ke lingkaran emas untuk <b>PERFECT (1.5x DMG + 1 AP)</b>.</p>
        <p><b>Real-Time Parry [Q / F / Klik Kanan]:</b> Tangkis serangan musuh tepat sebelum kena untuk <b>0 DMG + 1 AP</b> dan memicu <b>EXPEDITION COUNTER</b>!</p>
        <p><b>Real-Time Dodge [E / SPACE]:</b> Menghindar dari serangan musuh dengan jendela waktu yang lebih aman.</p>
        <p><b>Stances [A / S / D]:</b> [A] Balanced (+1 AP), [S] Defensive (-40% DMG, +2 AP), [D] Virtuose (+50% ATK).</p>
        `
      );
    });

    this.btnOpenCredits.addEventListener("click", () => {
      this.openSubmodal(
        "Credits",
        `
        <p><b>Game Title:</b> Blade of Aether — Expedition 33 Edition</p>
        <p><b>Creator &amp; Developer:</b> Muhammad Rizqi Kurniawan</p>
        <p><b>Powered by:</b> Murikunz</p>
        <p><b>Combat Inspiration:</b> Clair Obscur: Expedition 33 &amp; EBF2</p>
        <p><b>Engine:</b> HTML5 / CSS3 / Vanilla JS &amp; Web Audio API</p>
        `
      );
    });

    this.btnCloseSubmodal.addEventListener("click", () => {
      SFX.playHover();
      this.menuSubmodal.classList.add("hidden");
    });

    this.menuBtnBgm.addEventListener("click", () => {
      SFX.toggleBgm();
      this.syncAudioButtons();
    });

    this.menuBtnSfx.addEventListener("click", () => {
      SFX.toggle();
      this.syncAudioButtons();
    });

    this.categoryButtons.forEach((btn) => {
      const cat = btn.dataset.cat;
      btn.addEventListener("mouseenter", () => {
        if (this.state.turn === "PLAYER" && !this.pendingSkillId) {
          this.selectCategory(cat);
        }
      });
      btn.addEventListener("click", () => {
        if (this.state.turn !== "PLAYER") return;
        this.selectCategory(cat);
        if (cat === "attack") {
          this.handleSkillSelect("SLASH");
        }
      });
    });

    this.enemyEntity.addEventListener("click", () => {
      if (this.state.turn === "PLAYER" && this.pendingSkillId) {
        const idToFire = this.pendingSkillId;
        this.exitTargetMode(true);
        this.executePlayerSkill(idToFire);
      }
    });

    this.btnCancelTarget.addEventListener("click", () => {
      this.exitTargetMode(false);
    });

    window.addEventListener("keydown", (e) => {
      if (this.inMainMenu) {
        if (e.key === "Escape" && !this.menuSubmodal.classList.contains("hidden")) {
          this.menuSubmodal.classList.add("hidden");
        } else if (e.key === "Enter" && this.menuSubmodal.classList.contains("hidden")) {
          e.preventDefault();
          this.startNewGame();
        }
        return;
      }

      if (e.key === "Escape" && this.pendingSkillId) {
        this.exitTargetMode(false);
        return;
      }

      if ((e.key === "Enter" || e.key === " ") && this.pendingSkillId && this.state.turn === "PLAYER") {
        e.preventDefault();
        const idToFire = this.pendingSkillId;
        this.exitTargetMode(true);
        this.executePlayerSkill(idToFire);
        return;
      }

      const key = e.key.toUpperCase();
      if (key === "R" && this.state.turn === "PLAYER") {
        this.startNewGame();
        return;
      }
      if (this.state.turn !== "PLAYER") return;

      if (["1", "2", "3", "4", "5"].includes(key)) {
        const idx = parseInt(key, 10) - 1;
        const list = GAME_CONFIG.categories[this.activeCategory] || GAME_CONFIG.categories.sword;
        if (list[idx]) {
          this.exitTargetMode(true);
          this.showSkillHelp(list[idx]);
          this.executePlayerSkill(list[idx]);
        }
        return;
      }

      if (["A", "S", "D"].includes(key)) {
        this.exitTargetMode(true);
        this.setStance(key);
        this.selectCategory("tactics", true);
      } else if (GAME_CONFIG.quickKeys[key]) {
        const skillId = GAME_CONFIG.quickKeys[key];
        this.exitTargetMode(true);
        this.showSkillHelp(skillId);
        this.executePlayerSkill(skillId);
      }
    });

    this.btnBgm.addEventListener("click", () => {
      SFX.toggleBgm();
      this.syncAudioButtons();
    });

    this.btnSfx.addEventListener("click", () => {
      SFX.toggle();
      this.syncAudioButtons();
    });

    this.btnNextBoss.addEventListener("click", () => this.retryRun());
    this.btnRestart.addEventListener("click", () => this.startNewGame());
    this.btnMainMenu.addEventListener("click", () => this.openMainMenu());
    this.btnPlayAgain.addEventListener("click", () => this.startNewGame());
    this.btnResultMenu.addEventListener("click", () => this.openMainMenu());
  }

  setHint(html) {
    this.hintText.innerHTML = html;
  }

  setStance(code, silent = false) {
    const st = GAME_CONFIG.stances[code];
    if (!st) return;

    this.state.stance = code;
    this.stanceLabel.textContent = st.name;
    this.playerAura.className = `fighter-aura ${st.auraClass}`;

    if (!silent) {
      SFX.playStance();
      this.setHint(`${GAME_CONFIG.player.name} beralih ke stance <span>${st.name}</span>!`);
      this.saveProgress();
    }
  }

  applyStatus(list, newStatus) {
    const existing = list.find((s) => s.type === newStatus.type);
    if (existing) {
      existing.turns = Math.max(existing.turns, newStatus.turns);
    } else {
      list.push({ ...newStatus });
    }
  }

  hasStatus(list, type) {
    return list.some((s) => s.type === type && s.turns > 0);
  }

  removeStatus(list, type) {
    const idx = list.findIndex((s) => s.type === type);
    if (idx !== -1) list.splice(idx, 1);
  }

  renderStatusList(container, list) {
    const classMap = {
      burn: "st-burn",
      chill: "st-chill",
      defdown: "st-defdown",
      stun: "st-stun",
      curse: "st-curse",
      regen: "st-regen",
      shield: "st-shield",
      empower: "st-empower",
    };

    const shortIconMap = {
      burn: "🔥",
      chill: "❄️",
      defdown: "🛡️↓",
      stun: "⚡",
      curse: "💀",
      regen: "💚",
      shield: "🛡️",
      empower: "⚔️↑",
    };

    container.innerHTML = list
      .map(
        (st) =>
          `<span class="ebf-head-badge ${classMap[st.type] || ""}" title="${st.label}">${shortIconMap[st.type] || "✨"}${st.turns}</span>`
      )
      .join("");
  }

  updateHud() {
    const { player } = GAME_CONFIG;
    const boss = this.getCurrentBoss();
    const s = this.state;

    const ePct = Math.max(0, (s.enemyHp / boss.maxHp) * 100);
    this.bossStageBadge.textContent = `ACT ${s.bossIndex + 1}/${GAME_CONFIG.enemies.length}`;
    this.enemyNameEl.textContent = boss.name;
    this.enemyHpCurrEl.textContent = Math.max(0, Math.round(s.enemyHp));
    this.enemyHpMaxEl.textContent = boss.maxHp;
    this.enemyHpFillEl.style.width = `${ePct}%`;
    setTimeout(() => {
      this.enemyHpTrailEl.style.width = `${ePct}%`;
    }, 260);

    const pHpPct = Math.max(0, (s.playerHp / player.maxHp) * 100);
    const pApPct = Math.max(0, (s.playerAp / player.maxAp) * 100);
    const pSlPct = Math.min(100, Math.max(0, s.playerSl));

    this.playerHpCurrEl.textContent = Math.max(0, Math.round(s.playerHp));
    this.playerHpMaxEl.textContent = player.maxHp;
    this.playerHpFillEl.style.width = `${pHpPct}%`;

    this.playerApCurrEl.textContent = Math.max(0, Math.round(s.playerAp));
    this.playerApMaxEl.textContent = player.maxAp;
    this.playerApFillEl.style.width = `${pApPct}%`;

    this.playerSlCurrEl.textContent = Math.round(pSlPct);
    this.playerSlFillEl.style.width = `${pSlPct}%`;

    this.renderStatusList(this.playerStatusList, s.playerStatuses);
    this.renderStatusList(this.enemyStatusList, s.enemyStatuses);
    this.playerShieldDome.classList.toggle("hidden", !this.hasStatus(s.playerStatuses, "shield"));

    const isPlayerTurn = s.turn === "PLAYER";
    this.turnBadge.textContent = isPlayerTurn
      ? "EXPEDITION TURN"
      : s.turn === "TRANSITION"
        ? "MARCHING..."
        : "BOSS TURN [PARRY/DODGE]";
    this.turnBadge.className = `turn-badge ${isPlayerTurn ? "player-turn" : "enemy-turn"}`;
    this.playerTurnPointer.classList.toggle("hidden", !isPlayerTurn);

    this.renderCategoryList();
  }

  async executePlayerSkill(skillId) {
    if (this.state.turn !== "PLAYER") return;
    const skill = GAME_CONFIG.skills[skillId];
    if (!skill) return;

    if (this.state.playerAp < skill.apCost || this.state.playerSl < skill.slRequired) return;

    this.exitTargetMode(true);
    this.state.turn = "BUSY";
    this.state.playerAp -= skill.apCost;
    if (skill.isUltimate) {
      this.state.playerSl = 0;
    } else {
      this.state.playerSl = Math.min(100, this.state.playerSl + (skill.slGain || 0));
    }
    this.updateHud();

    const stance = GAME_CONFIG.stances[this.state.stance];

    if (skill.type === "support") {
      this.setHint(`${GAME_CONFIG.player.name} menggunakan <span>${skill.name}</span>!`);
      this.playerSprite.src = GAME_CONFIG.assets.playerAttack;
      this.playerEntity.classList.add("hit-flash");
      SFX.playHoly();

      const circleColor = skill.id === "WAR_CRY" ? "#d93848" : skill.id === "AEGIS_BARRIER" ? "#74c0fc" : "#e6c27a";
      this.triggerFlash(circleColor, 0.25);
      this.spawnMagicCircle("26%", "70%", circleColor);

      if (skill.cleanse) {
        this.removeStatus(this.state.playerStatuses, "burn");
        this.removeStatus(this.state.playerStatuses, "curse");
      }

      if (skill.grantBuffs) {
        skill.grantBuffs.forEach((b) => this.applyStatus(this.state.playerStatuses, b));
      }

      if (skill.healAmount) {
        const stanceBonus = this.state.stance === "S" ? 1.25 : 1.0;
        const healed = Math.round(skill.healAmount * stanceBonus);
        this.state.playerHp = Math.min(GAME_CONFIG.player.maxHp, this.state.playerHp + healed);
        this.spawnFloatingText(`+${healed}`, "22%", "42%", "ft-heal");
      }

      await this.wait(220);
      this.playerEntity.classList.remove("hit-flash");
      if (skill.grantBuffs && skill.grantBuffs[0]) {
        this.spawnFloatingText(`${skill.grantBuffs[0].label}!`, "20%", "34%", "ft-guard");
      }
      this.updateHud();

      await this.wait(560);
      this.playerSprite.src = GAME_CONFIG.assets.playerIdle;
    } else {
      this.setHint(`Tekan <span>[SPACE]</span> atau <span>KLIK</span> saat cincin menyentuh lingkaran emas!`);

      const session = this.session;
      const qteResult = await this.runSkillQTE(skill.qteRings || 1);
      if (session !== this.session) return;

      this.setHint(
        skill.isUltimate
          ? `${GAME_CONFIG.player.name}: For those who come after! <span>GOMMAGE [33]!</span>`
          : `${GAME_CONFIG.player.name} mengeksekusi <span>${skill.name}</span> (${qteResult.grade})!`
      );

      this.playerSprite.src = GAME_CONFIG.assets.playerAttack;
      this.playerEntity.classList.add("hit-flash");
      setTimeout(() => this.playerEntity.classList.remove("hit-flash"), 160);

      if (["SLASH", "FLARE_SLASH", "FROST_CLEAVE", "SOUL_EATER"].includes(skill.id)) {
        const pRect = this.playerEntity.getBoundingClientRect();
        const eRect = this.enemyEntity.getBoundingClientRect();
        const dashDist = Math.max(120, eRect.left - pRect.right + 10);
        this.playerEntity.style.transform = `translateX(${dashDist}px)`;
      } else if (skill.isUltimate) {
        this.darkVignette.classList.add("active");
        this.spawnMagicCircle("77%", "72%", "#d93848");
      }

      await this.wait(200);

      let playerAtkMod = stance.atkMult * qteResult.mult;
      if (this.hasStatus(this.state.playerStatuses, "empower")) playerAtkMod *= 1.35;
      if (this.hasStatus(this.state.playerStatuses, "curse")) playerAtkMod *= 0.75;

      let enemyDefMod = 1.0;
      if (this.hasStatus(this.state.enemyStatuses, "defdown")) enemyDefMod *= 1.35;
      if (this.hasStatus(this.state.enemyStatuses, "chill")) enemyDefMod *= 1.3;
      if (this.hasStatus(this.state.enemyStatuses, "curse")) enemyDefMod *= 1.25;

      const isMeltdownCombo =
        skill.id === "FLARE_SLASH" &&
        (this.hasStatus(this.state.enemyStatuses, "defdown") || this.hasStatus(this.state.enemyStatuses, "chill"));

      if (isMeltdownCombo) {
        enemyDefMod *= 1.35;
        this.spawnFloatingText("COMBO: MELTDOWN!", "68%", "20%", "ft-crit");
      }

      const totalBase = GAME_CONFIG.player.baseAttack * skill.multiplier * playerAtkMod * enemyDefMod;
      const perHit = totalBase / skill.hits;
      let totalDamageDealt = 0;

      for (let i = 0; i < skill.hits; i++) {
        const variance = 0.93 + Math.random() * 0.14;
        let critRate = this.state.stance === "D" ? 0.35 : 0.15;
        if (qteResult.grade === "PERFECT") critRate += 0.25;

        const isCrit = Math.random() < critRate;
        const dmg = Math.round(perHit * variance * (isCrit ? 1.4 : 1.0));
        totalDamageDealt += dmg;

        this.state.enemyHp = Math.max(0, this.state.enemyHp - dmg);
        this.triggerShake();
        this.playSkillVfx(skill.vfx, i);

        this.enemyEntity.classList.add("hit-flash");
        this.setEnemyPose("hurt");
        this.spawnFloatingText(
          isCrit ? `${dmg}!` : `${dmg}`,
          `${73 + (i % 2) * 4}%`,
          `${32 + i * 4}%`,
          isCrit ? "ft-crit" : "ft-damage"
        );

        this.updateHud();
        await this.wait(skill.isUltimate ? 145 : 195);
        this.enemyEntity.classList.remove("hit-flash");
      }

      const totalApGain = (skill.apGainOnHit || 0) + (qteResult.apBonus || 0);
      if (totalApGain > 0) {
        this.state.playerAp = Math.min(GAME_CONFIG.player.maxAp, this.state.playerAp + totalApGain);
        this.spawnFloatingText(`+${totalApGain} AP`, "22%", "38%", "ft-guard");
      }

      if (skill.lifestealRatio && totalDamageDealt > 0) {
        const drainedHp = Math.round(totalDamageDealt * skill.lifestealRatio);
        this.state.playerHp = Math.min(GAME_CONFIG.player.maxHp, this.state.playerHp + drainedHp);
        this.spawnFloatingText(`+${drainedHp} HP`, "22%", "42%", "ft-heal");
      }

      if (skill.dispelEnemy && this.state.enemyStatuses.length > 0) {
        this.removeStatus(this.state.enemyStatuses, "empower");
      }

      if (skill.inflict) {
        this.applyStatus(this.state.enemyStatuses, skill.inflict);
        this.spawnFloatingText(`${skill.inflict.label}!`, "72%", "27%", "ft-status");
      }

      if (skill.stunChance && Math.random() < skill.stunChance) {
        const stunLabel = skill.vfx === "ice" ? "❄️ FROZEN" : "⚡ STUNNED";
        this.applyStatus(this.state.enemyStatuses, { type: "stun", turns: 1, label: stunLabel });
        await this.wait(150);
        this.spawnFloatingText(`${stunLabel}!`, "71%", "21%", "ft-crit");
      }

      this.updateHud();

      await this.wait(300);
      this.setEnemyPose("idle");
      this.playerEntity.style.transform = "translateX(0)";
      this.playerSprite.src = GAME_CONFIG.assets.playerIdle;
      this.darkVignette.classList.remove("active");
    }

    if (this.state.enemyHp <= 0) {
      await this.handleBossDefeated();
      return;
    }

    await this.executeEnemyTurn();
  }

  async handleBossDefeated() {
    const isFinalBoss = this.state.bossIndex >= GAME_CONFIG.enemies.length - 1;
    if (!isFinalBoss) {
      await this.transitionToNextStage();
    } else {
      this.endBattle(true);
    }
  }

  playSkillVfx(vfxType, hitIndex) {
    const xPos = `${73 + (hitIndex % 4) * 3}%`;
    switch (vfxType) {
      case "fire":
        SFX.playFire();
        this.triggerFlash("#e68a2e", 0.22);
        this.spawnFirePillar(xPos, "72%");
        break;
      case "ice":
        SFX.playThunder();
        this.triggerFlash("#99e9f2", 0.24);
        this.spawnVfxElement("vfx-ice-spike", xPos, "72%", 460);
        break;
      case "thunder":
        SFX.playThunder();
        this.triggerFlash("#e6c27a", 0.28);
        this.spawnLightningBolt(xPos, "72%");
        break;
      case "earth":
        SFX.playHit(true);
        this.triggerFlash("#e6c27a", 0.24);
        this.spawnVfxElement("vfx-earth-quake", xPos, "72%", 490);
        break;
      case "dark":
        SFX.playHit(true);
        this.triggerFlash("#d93848", 0.24);
        this.spawnVfxElement("vfx-dark-slash", xPos, "62%", 360);
        break;
      case "starfall":
        SFX.playHoly();
        this.triggerFlash("#fff9db", 0.25);
        this.spawnVfxElement("vfx-starfall-beam", xPos, "72%", 350);
        break;
      case "ragnarok":
        SFX.playFire();
        this.triggerFlash("#d93848", 0.32);
        this.spawnMeteorSword(`${70 + (hitIndex % 4) * 4}%`, "72%");
        break;
      default:
        SFX.playHit(false);
        this.spawnVfxElement("vfx-dark-slash", xPos, "62%", 340);
        break;
    }
  }

  async executeEnemyTurn() {
    const boss = this.getCurrentBoss();
    this.updateHud();

    if (this.hasStatus(this.state.enemyStatuses, "burn")) {
      const burnDmg = Math.round(GAME_CONFIG.player.baseAttack * 0.65);
      this.state.enemyHp = Math.max(0, this.state.enemyHp - burnDmg);
      SFX.playFire();
      this.spawnFirePillar("77%", "72%");
      this.spawnFloatingText(`🔥 ${burnDmg}`, "73%", "32%", "ft-status");
      this.updateHud();
      await this.wait(520);

      if (this.state.enemyHp <= 0) {
        await this.handleBossDefeated();
        return;
      }
    }

    if (this.hasStatus(this.state.enemyStatuses, "stun")) {
      this.setHint(`<span>${boss.name}</span> terhenti oleh Chroma dan melewati gilirannya!`);
      this.spawnFloatingText("⚡ STUNNED!", "74%", "35%", "ft-status");
      await this.wait(850);
      this.tickStatuses(this.state.enemyStatuses);
      await this.startNextPlayerRound();
      return;
    }

    const moves = boss.moves;
    const move = moves[Math.floor(Math.random() * moves.length)];
    const stance = GAME_CONFIG.stances[this.state.stance];

    this.setHint(`${boss.name}: <span>${move.name}</span>! Tekan <span>[Q] PARRY</span> atau <span>[E] DODGE</span>!`);
    this.setEnemyPose("attack");
    await this.wait(320);

    if (move.vfx === "buff") {
      SFX.playHoly();
      this.spawnMagicCircle("77%", "72%", "#e6c27a");
      if (move.selfHeal) {
        this.state.enemyHp = Math.min(boss.maxHp, this.state.enemyHp + move.selfHeal);
        this.spawnFloatingText(`+${move.selfHeal}`, "73%", "34%", "ft-heal");
      }
      if (move.selfBuff) {
        this.applyStatus(this.state.enemyStatuses, move.selfBuff);
        await this.wait(220);
        this.spawnFloatingText(`${move.selfBuff.label}!`, "72%", "26%", "ft-status");
      }
      this.setHint(move.hint);
      this.updateHud();
      await this.wait(620);
      this.setEnemyPose("idle");
    } else {
      let bossAtkMod = 1.0;
      if (this.hasStatus(this.state.enemyStatuses, "empower")) bossAtkMod *= 1.35;
      if (this.hasStatus(this.state.enemyStatuses, "burn")) bossAtkMod *= 0.85;
      if (this.hasStatus(this.state.enemyStatuses, "curse")) bossAtkMod *= 0.75;

      let playerDefMod = stance.dmgTakenMult;
      if (this.hasStatus(this.state.playerStatuses, "shield")) playerDefMod *= 0.5;
      if (this.hasStatus(this.state.playerStatuses, "curse")) playerDefMod *= 1.25;

      const totalBase = boss.baseAttack * move.multiplier * bossAtkMod * playerDefMod;
      const perHit = totalBase / move.hits;

      let parryCount = 0;
      let tookDamageThisTurn = false;

      for (let i = 0; i < move.hits; i++) {
        const session = this.session;
        const reaction = await this.waitForDefensiveReaction(move.telegraphMs || 620);
        if (session !== this.session) return;

        if (reaction === "PARRY") {
          parryCount++;
          this.state.playerAp = Math.min(GAME_CONFIG.player.maxAp, this.state.playerAp + 1);
          this.state.playerSl = Math.min(100, this.state.playerSl + 12);
          this.playerEntity.classList.add("is-parrying");
          if (GAME_CONFIG.assets.playerParry) {
            this.playerSprite.src = GAME_CONFIG.assets.playerParry;
          }
          SFX.playParry();
          this.triggerFlash("#e6c27a", 0.3);
          this.triggerShake();
          this.spawnMagicCircle("24%", "68%", "#e6c27a");
          this.spawnFloatingText("⚔️ PARRY! (+1 AP)", "17%", `${34 + i * 5}%`, "ft-crit");
          this.updateHud();
          await this.wait(280);
          this.playerEntity.classList.remove("is-parrying");
          this.playerSprite.src = GAME_CONFIG.assets.playerIdle;
        } else if (reaction === "DODGE") {
          SFX.playDodge();
          this.spawnFloatingText("💨 DODGE!", "19%", `${35 + i * 5}%`, "ft-guard");
          await this.wait(200);
        } else {
          tookDamageThisTurn = true;
          const variance = 0.9 + Math.random() * 0.2;
          const dmg = Math.max(15, Math.round(perHit * variance));
          this.state.playerHp = Math.max(0, this.state.playerHp - dmg);
          this.state.playerSl = Math.min(100, this.state.playerSl + 8);

          this.triggerShake();
          if (move.vfx === "thunder") {
            SFX.playThunder();
            this.triggerFlash("#e6c27a", 0.22);
            this.spawnLightningBolt(`${21 + i * 4}%`, "72%");
          } else if (move.vfx === "fire") {
            SFX.playFire();
            this.triggerFlash("#d93848", 0.22);
            this.spawnFirePillar(`${21 + i * 4}%`, "72%");
          } else if (move.vfx === "ice") {
            SFX.playThunder();
            this.triggerFlash("#99e9f2", 0.22);
            this.spawnVfxElement("vfx-ice-spike", `${21 + i * 4}%`, "72%", 460);
          } else {
            SFX.playHit(true);
            this.triggerFlash("#d93848", 0.25);
            this.spawnVfxElement("vfx-dark-slash", `${21 + i * 4}%`, "62%", 360);
          }

          this.playerEntity.classList.add("hit-flash");
          this.playerSprite.src = GAME_CONFIG.assets.playerHurt;

          const isGuarded = this.state.stance === "S" || this.hasStatus(this.state.playerStatuses, "shield");
          const label = isGuarded ? `GUARD ${dmg}` : `${dmg}`;
          const cls = isGuarded ? "ft-guard" : "ft-enemy-hit";
          this.spawnFloatingText(label, `${19 + (i % 2) * 4}%`, `${36 + i * 4}%`, cls);

          this.updateHud();
          await this.wait(210);
          this.playerEntity.classList.remove("hit-flash");
        }
      }

      if (tookDamageThisTurn) {
        if (move.apDrain) {
          this.state.playerAp = Math.max(0, this.state.playerAp - move.apDrain);
          this.spawnFloatingText(`-${move.apDrain} AP`, "20%", "28%", "ft-status");
        }
        if (move.inflict) {
          this.applyStatus(this.state.playerStatuses, move.inflict);
          this.spawnFloatingText(`${move.inflict.label}!`, "20%", "24%", "ft-status");
        }
      }

      this.updateHud();
      await this.wait(260);
      this.playerSprite.src = GAME_CONFIG.assets.playerIdle;
      this.setEnemyPose("idle");

      if (parryCount === move.hits && this.state.playerHp > 0) {
        await this.executeCounterattack();
        if (this.state.enemyHp <= 0) {
          await this.handleBossDefeated();
          return;
        }
      }
    }

    if (this.state.playerHp <= 0) {
      this.endBattle(false);
      return;
    }

    this.tickStatuses(this.state.enemyStatuses);
    await this.startNextPlayerRound();
  }

  async startNextPlayerRound() {
    const stance = GAME_CONFIG.stances[this.state.stance];

    if (this.hasStatus(this.state.playerStatuses, "regen")) {
      const regenHp = 230;
      this.state.playerHp = Math.min(GAME_CONFIG.player.maxHp, this.state.playerHp + regenHp);
      this.spawnFloatingText(`+${regenHp}`, "21%", "42%", "ft-heal");
    }

    if (this.hasStatus(this.state.playerStatuses, "burn")) {
      const burnHp = 95;
      this.state.playerHp = Math.max(0, this.state.playerHp - burnHp);
      this.spawnFloatingText(`🔥 ${burnHp}`, "21%", "35%", "ft-enemy-hit");
      if (this.state.playerHp <= 0) {
        this.endBattle(false);
        return;
      }
    }

    this.tickStatuses(this.state.playerStatuses);
    this.state.playerAp = Math.min(GAME_CONFIG.player.maxAp, this.state.playerAp + stance.apRegenBonus);

    this.state.turn = "PLAYER";
    this.setHint(`${GAME_CONFIG.player.name}: Giliranmu! (+${stance.apRegenBonus} AP)`);
    this.updateHud();
    this.saveProgress();
  }

  tickStatuses(list) {
    for (let i = list.length - 1; i >= 0; i--) {
      list[i].turns -= 1;
      if (list[i].turns <= 0) {
        list.splice(i, 1);
      }
    }
  }

  endBattle(victory) {
    const boss = this.getCurrentBoss();
    const totalBosses = GAME_CONFIG.enemies.length;

    this.exitTargetMode(true);
    this.state.turn = "OVER";
    this.updateHud();
    this.clearSaveData();
    this.btnNextBoss.classList.add("hidden");
    this.resultOverlay.classList.remove("hidden");

    if (victory) {
      this.resultTitle.textContent = "EXPEDITION TRIUMPH!";
      this.resultTitle.style.color = "#e6c27a";
      this.resultSubtitle.textContent = `Monolith terbebas! Seluruh 3 Boss (${GAME_CONFIG.enemies.map((e) => e.name).join(", ")}) telah dikalahkan!`;
    } else {
      this.resultTitle.textContent = "GOMMAGE...";
      this.resultTitle.style.color = "#d93848";
      this.resultSubtitle.textContent = `${GAME_CONFIG.player.name} gugur di hadapan ${boss.name} (Act ${this.state.bossIndex + 1}/${totalBosses}).`;
    }
  }

  // ============================================================================
  // SPELL VFX SPAWNERS
  // ============================================================================
  spawnVfxElement(className, leftPct, topPct, durationMs) {
    const el = document.createElement("div");
    el.className = className;
    el.style.left = leftPct;
    el.style.top = topPct;
    this.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), durationMs);
  }

  spawnFloatingText(text, leftPct, topPct, className) {
    const el = document.createElement("div");
    el.className = `floating-text ${className}`;
    el.textContent = text;
    el.style.left = leftPct;
    el.style.top = topPct;
    this.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 1050);
  }

  spawnFirePillar(leftPct, topPct) {
    this.spawnVfxElement("vfx-fire-pillar", leftPct, topPct, 460);
  }

  spawnLightningBolt(leftPct, topPct) {
    this.spawnVfxElement("vfx-lightning-bolt", leftPct, topPct, 340);
  }

  spawnMagicCircle(leftPct, topPct, color) {
    const el = document.createElement("div");
    el.className = "vfx-magic-circle";
    el.style.left = leftPct;
    el.style.top = topPct;
    el.style.borderColor = color;
    el.style.boxShadow = `0 0 22px ${color}, inset 0 0 18px ${color}`;
    this.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 760);
  }

  spawnMeteorSword(leftPct, topPct) {
    this.spawnVfxElement("vfx-meteor-sword", leftPct, topPct, 340);
  }

  triggerShake() {
    this.screen.classList.remove("shake");
    void this.screen.offsetWidth;
    this.screen.classList.add("shake");
  }

  triggerFlash(color, opacity) {
    this.screenFlash.style.background = color;
    this.screenFlash.style.opacity = opacity;
    setTimeout(() => {
      this.screenFlash.style.opacity = "0";
    }, 110);
  }

  wait(ms) {
    const session = this.session;
    return new Promise((resolve) => setTimeout(() => session === this.session && resolve(), ms));
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.battleGame = new EpicBattleEngine();
});