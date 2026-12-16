(function (global) {
  "use strict";

  class FantasyRunnerApp {
    constructor() {
      this.cfg = global.GAME_CONFIG;
      this.audio = new global.AudioManager();
      this.activeGameScene = null;
      this.state = "menu"; // menu | playing | paused | gameover

      const keys = this.cfg.STORAGE_KEYS;
      this.highScore = this._readInt(keys.HIGH_SCORE, 0);
      this.bestCoins = this._readInt(keys.BEST_COINS, 0);
      this.bestGems = this._readInt(keys.BEST_GEMS, 0);
      this.totalCoins = this._readInt(keys.TOTAL_COINS, 0);
      this.totalGems = this._readInt(keys.TOTAL_GEMS, 0);

      this.dom = {
        hud: document.getElementById("hud"),
        hudLeft: document.getElementById("hud-left"),
        hudScore: document.getElementById("hud-score"),
        hudBest: document.getElementById("hud-best"),
        hudCoins: document.getElementById("hud-coins"),
        hudGems: document.getElementById("hud-gems"),
        hudBiome: document.getElementById("hud-biome"),
        hudSpeed: document.getElementById("hud-speed"),
        hudPowerups: document.getElementById("hud-powerups"),

        menuScreen: document.getElementById("menu-screen"),
        menuHighScore: document.getElementById("menu-highscore"),
        menuBestCoins: document.getElementById("menu-best-coins"),
        menuBestGems: document.getElementById("menu-best-gems"),

        pauseScreen: document.getElementById("pause-screen"),
        gameoverScreen: document.getElementById("gameover-screen"),
        newBestBadge: document.getElementById("new-best-badge"),
        finalScore: document.getElementById("final-score"),
        finalHighScore: document.getElementById("final-highscore"),
        finalCoins: document.getElementById("final-coins"),
        finalGems: document.getElementById("final-gems"),
        finalBiome: document.getElementById("final-biome"),

        btnStart: document.getElementById("btn-start"),
        btnMute: document.getElementById("btn-mute"),
        btnPause: document.getElementById("btn-pause"),
        btnResume: document.getElementById("btn-resume"),
        btnPauseRestart: document.getElementById("btn-pause-restart"),
        btnPauseMute: document.getElementById("btn-pause-mute"),
        btnPauseMenu: document.getElementById("btn-pause-menu"),
        btnRestart: document.getElementById("btn-restart"),
        btnGameoverMenu: document.getElementById("btn-gameover-menu")
      };
    }

    _readInt(key, fallback) {
      try {
        const val = parseInt(global.localStorage.getItem(key), 10);
        return Number.isFinite(val) && val >= 0 ? val : fallback;
      } catch (_e) {
        return fallback;
      }
    }

    _writeInt(key, val) {
      try {
        global.localStorage.setItem(key, String(Math.floor(val)));
      } catch (_e) {
        // Ignore storage restrictions
      }
    }

    init() {
      global.gameApp = this;
      this._bindUiEvents();
      this._syncMuteLabels();
      this._refreshMenuRecords();

      this.phaserGame = new Phaser.Game({
        type: global.location && global.location.protocol === "file:" ? Phaser.CANVAS : Phaser.AUTO,
        parent: "phaser-container",
        width: this.cfg.WIDTH,
        height: this.cfg.HEIGHT,
        backgroundColor: "#081221",
        scale: {
          mode: Phaser.Scale.NONE
        },
        scene: [global.BootScene, global.MenuScene, global.GameScene]
      });
    }

    _onBtnClick(btn, handler) {
      if (!btn) return;
      btn.addEventListener("click", (e) => {
        if (e.currentTarget && typeof e.currentTarget.blur === "function") {
          e.currentTarget.blur();
        }
        handler(e);
      });
    }

    _bindUiEvents() {
      this._onBtnClick(this.dom.btnStart, () => {
        this.audio.playClick();
        this.startNewRun();
      });

      this._onBtnClick(this.dom.btnRestart, () => {
        this.audio.playClick();
        this.startNewRun();
      });

      this._onBtnClick(this.dom.btnPauseRestart, () => {
        this.audio.playClick();
        this.startNewRun();
      });

      this._onBtnClick(this.dom.btnPause, () => {
        this.audio.playClick();
        this.togglePause();
      });

      this._onBtnClick(this.dom.btnResume, () => {
        this.audio.playClick();
        this.resumeRun();
      });

      this._onBtnClick(this.dom.btnPauseMenu, () => {
        this.audio.playClick();
        this.returnToMenu();
      });

      this._onBtnClick(this.dom.btnGameoverMenu, () => {
        this.audio.playClick();
        this.returnToMenu();
      });

      const handleMute = () => {
        this.audio.toggleMute();
        this._syncMuteLabels();
        if (!this.audio.isMuted() && (this.state === "menu" || this.state === "playing")) {
          this.audio.startBgm();
        }
      };
      this._onBtnClick(this.dom.btnMute, handleMute);
      this._onBtnClick(this.dom.btnPauseMute, handleMute);

      // Start menu music on the first user gesture. Browsers block autoplay
      // before interaction, so this also retries playback after that gesture.
      global.addEventListener("pointerdown", () => {
        if (this.state === "menu") this.audio.startBgm();
      }, true);

      global.addEventListener("keydown", (e) => {
        if (this.state === "menu") this.audio.startBgm();
        // Prevent Space/Arrow keys from scrolling or triggering focused buttons
        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "ArrowDown" || e.code === "ArrowLeft" || e.code === "ArrowRight") {
          e.preventDefault();
        }
        if (e.code === "Enter" && (this.state === "menu" || this.state === "gameover")) {
          e.preventDefault();
          this.audio.playClick();
          this.startNewRun();
        } else if (e.code === "KeyP" || e.code === "Escape") {
          if (this.state === "playing" || this.state === "paused") {
            e.preventDefault();
            this.audio.playClick();
            this.togglePause();
          }
        }
      });

      // Reset stuck keyboard states if browser tab loses focus
      global.addEventListener("blur", () => {
        if (this.state === "playing" && this.activeGameScene) {
          this.togglePause();
        }
      });
    }

    _syncMuteLabels() {
      const label = this.audio.isMuted() ? "SOUND: OFF" : "SOUND: ON";
      this.dom.btnMute.textContent = label;
      this.dom.btnPauseMute.textContent = label;
    }

    _refreshMenuRecords() {
      this.dom.menuHighScore.textContent = String(this.highScore);
      this.dom.menuBestCoins.textContent = String(this.bestCoins);
      this.dom.menuBestGems.textContent = String(this.bestGems);
    }

    startNewRun() {
      this.state = "playing";
      this.dom.menuScreen.classList.add("hidden");
      this.dom.pauseScreen.classList.add("hidden");
      this.dom.gameoverScreen.classList.add("hidden");
      this.dom.btnPause.classList.remove("hidden");
      this.dom.hudLeft.classList.remove("hidden");

      const sm = this.phaserGame.scene;
      if (sm.isActive("MenuScene")) sm.stop("MenuScene");
      sm.start("GameScene");

      this.audio.startBgm();
    }

    togglePause() {
      if (this.state === "playing") {
        this.state = "paused";
        if (this.activeGameScene) this.activeGameScene.setPaused(true);
        this.dom.pauseScreen.classList.remove("hidden");
        this.dom.btnPause.textContent = "RESUME";
        this.audio.stopBgm();
      } else if (this.state === "paused") {
        this.resumeRun();
      }
    }

    resumeRun() {
      if (this.state !== "paused") return;
      this.state = "playing";
      if (this.activeGameScene) this.activeGameScene.setPaused(false);
      this.dom.pauseScreen.classList.add("hidden");
      this.dom.btnPause.textContent = "PAUSE";
      this.audio.startBgm();
    }

    returnToMenu() {
      this.state = "menu";
      this.activeGameScene = null;
      // This method is called by a menu button click, which is a valid
      // browser gesture for starting the menu soundtrack.
      this.audio.startBgm();

      const sm = this.phaserGame.scene;
      if (sm.isActive("GameScene")) sm.stop("GameScene");
      sm.start("MenuScene");

      this.dom.pauseScreen.classList.add("hidden");
      this.dom.gameoverScreen.classList.add("hidden");
      this.dom.btnPause.classList.add("hidden");
      this.dom.btnPause.textContent = "PAUSE";
      this.dom.hudLeft.classList.add("hidden");
      this.dom.menuScreen.classList.remove("hidden");
      this._refreshMenuRecords();
    }

    onMenuReady() {
      this.state = "menu";
      this.audio.startBgm();
      this.dom.hudLeft.classList.add("hidden");
      this.dom.btnPause.classList.add("hidden");
      this.dom.menuScreen.classList.remove("hidden");
      this._refreshMenuRecords();
    }

    onGameStarted(scene) {
      this.activeGameScene = scene;
      this.dom.btnPause.textContent = "PAUSE";
    }

    updateHud(stats) {
      this.dom.hudScore.textContent = String(stats.score);
      this.dom.hudBest.textContent = String(Math.max(this.highScore, stats.score));
      this.dom.hudCoins.textContent = String(stats.coins);
      this.dom.hudGems.textContent = String(stats.gems);
      this.dom.hudBiome.textContent = stats.biomeName;
      this.dom.hudSpeed.textContent = `${stats.speedRatio.toFixed(1)}x`;
      if (this.dom.hudPowerups && stats.powerups) {
        const info = {
          shield: { icon: "🛡", name: "Perisai", max: 10 },
          magnet: { icon: "🧲", name: "Magnet", max: 12 },
          double: { icon: "✦", name: "Koin x2", max: 12 },
          boost: { icon: "⚡", name: "Boost", max: 8 }
        };
        const active = Object.keys(info).filter((key) => stats.powerups[key] > 0);
        const sig = active.join(",");
        if (sig !== this._puSig) {
          this._puSig = sig;
          this.dom.hudPowerups.innerHTML = active.length
            ? active.map((key) => `<span class="pu-chip pu-${key}" data-k="${key}"><span class="pu-ico">${info[key].icon}</span><span class="pu-name">${info[key].name}</span><b class="pu-time"></b><i class="pu-bar"><u></u></i></span>`).join("")
            : "✦ Bonus: -";
        }
        this.dom.hudPowerups.querySelectorAll(".pu-chip").forEach((chip) => {
          const key = chip.getAttribute("data-k");
          const remain = stats.powerups[key];
          chip.querySelector(".pu-time").textContent = `${Math.ceil(remain)}s`;
          chip.querySelector(".pu-bar u").style.width = `${Math.min(100, (remain / info[key].max) * 100)}%`;
          chip.classList.toggle("pu-warn", remain < 2.5);
        });
      }
    }

    pulseCoinHud() {
      const el = this.dom.hudCoins && this.dom.hudCoins.closest(".pill-stat");
      if (!el) return;
      el.classList.remove("bump");
      void el.offsetWidth;
      el.classList.add("bump");
    }

    onGameOver(summary) {
      this.state = "gameover";
      const keys = this.cfg.STORAGE_KEYS;
      const isNewBest = summary.score > this.highScore;

      if (isNewBest) {
        this.highScore = summary.score;
        this._writeInt(keys.HIGH_SCORE, this.highScore);
      }
      if (summary.coins > this.bestCoins) {
        this.bestCoins = summary.coins;
        this._writeInt(keys.BEST_COINS, this.bestCoins);
      }
      if (summary.gems > this.bestGems) {
        this.bestGems = summary.gems;
        this._writeInt(keys.BEST_GEMS, this.bestGems);
      }

      this.totalCoins += summary.coins;
      this.totalGems += summary.gems;
      this._writeInt(keys.TOTAL_COINS, this.totalCoins);
      this._writeInt(keys.TOTAL_GEMS, this.totalGems);

      this.dom.finalScore.textContent = String(summary.score);
      this.dom.finalHighScore.textContent = String(this.highScore);
      this.dom.finalCoins.textContent = String(summary.coins);
      this.dom.finalGems.textContent = String(summary.gems);
      this.dom.finalBiome.textContent = summary.biomeName;
      this.dom.newBestBadge.classList.toggle("hidden", !isNewBest);

      this.dom.btnPause.classList.add("hidden");
      this.dom.gameoverScreen.classList.remove("hidden");
    }
  }

  global.addEventListener("DOMContentLoaded", () => {
    const app = new FantasyRunnerApp();
    app.init();
  });
})(window);
