(function (global) {
  "use strict";

  const IMAGE_ASSETS = [
    ["charIdle", "assets/character/main-character.png"],

    ["bgForestSky", "assets/background/forest-sky.png"],
    ["bgForestMid", "assets/background/generated/forest-realm.png"],
    ["bgForestGround", "assets/background/forest-ground.png"],

    ["bgRuinsSky", "assets/background/ruins-sky.png"],
    ["bgRuinsMid", "assets/background/generated/ruins-realm.png"],
    ["bgRuinsGround", "assets/background/ruins-ground.png"],

    ["bgCaveSky", "assets/background/cave-sky.png"],
    ["bgCaveMid", "assets/background/generated/cave-realm.png"],
    ["bgCaveGround", "assets/background/cave-ground.png"],

    ["bgIslandsSky", "assets/background/islands-sky.png"],
    ["bgIslandsMid", "assets/background/generated/islands-realm.png"],
    ["bgIslandsGround", "assets/background/islands-ground.png"],

    ["bgCastleSky", "assets/background/castle-sky.png"],
    ["bgCastleMid", "assets/background/generated/castle-realm.png"],
    ["bgCastleGround", "assets/background/castle-ground.png"],

    ["bgPanorama", "assets/background/generated/continuous-panorama.png"],
    ["bgPanoramaGround", "assets/background/generated/continuous-ground.png"],

    ["bgForegroundFlora", "assets/background/foreground-grass.png"],

    ["obsRock", "assets/obstacles/rock.png"],
    ["obsCrate", "assets/obstacles/crate.png"],
    ["obsLog", "assets/obstacles/log.png"],
    ["obsSpikes", "assets/obstacles/spikes.png"],
    ["obsThorns", "assets/obstacles/overhead-thorns.png"],
    ["obsGeyser", "assets/obstacles/arcane-geyser.png"],

    ["itemGem", "assets/items/gem.png"],
    ["itemCrystal", "assets/items/crystal.png"],

    ["fxSparkle", "assets/effects/sparkle.png"],
    ["fxDust", "assets/effects/dust.png"],
    ["powerShield", "assets/powerups/shield.png"],
    ["powerMagnet", "assets/powerups/magnet.png"],
    ["powerDouble", "assets/powerups/double.png"],
    ["powerBoost", "assets/powerups/boost.png"]
  ];

  const SPRITESHEET_ASSETS = [
    ["charRun", "assets/character/run.png", 274, 384],
    ["charJump", "assets/character/jump.png", 270, 416],
    ["charSlide", "assets/character/slide.png", 498, 398],
    ["obsSlime", "assets/obstacles/slime.png", 96, 84],
    ["obsBat", "assets/obstacles/bat.png", 112, 96],
    ["itemCoin", "assets/items/coin.png", 64, 64]
  ];

  function loadHtmlImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Failed to load image: " + src));
      img.src = src;
    });
  }

  class BootScene extends Phaser.Scene {
    constructor() {
      super({ key: "BootScene" });
    }

    create() {
      const w = this.scale.width;
      const h = this.scale.height;

      const loadingText = this.add.text(w * 0.5, h * 0.5, "Loading Realm Runner...", {
        fontFamily: "Segoe UI, sans-serif",
        fontSize: "24px",
        fontStyle: "700",
        color: "#ffffff"
      }).setOrigin(0.5);

      const imageTasks = IMAGE_ASSETS.map(([key, src]) =>
        loadHtmlImage(src).then((img) => {
          if (!this.textures.exists(key)) {
            this.textures.addImage(key, img);
          }
        })
      );

      const sheetTasks = SPRITESHEET_ASSETS.map(([key, src, frameWidth, frameHeight]) =>
        loadHtmlImage(src).then((img) => {
          if (!this.textures.exists(key)) {
            this.textures.addSpriteSheet(key, img, { frameWidth, frameHeight });
          }
        })
      );

      Promise.all([...imageTasks, ...sheetTasks])
        .then(() => {
          loadingText.destroy();
          this._registerAnimations();
          this.scene.start("MenuScene");
        })
        .catch((err) => {
          console.error(err);
          loadingText.setText("Failed to load game assets. Check console.");
        });
    }

    _registerAnimations() {
      if (!this.anims.exists("player-run")) {
        this.anims.create({
          key: "player-run",
          frames: this.anims.generateFrameNumbers("charRun", { start: 0, end: 7 }),
          frameRate: 13,
          repeat: -1
        });
      }

      if (!this.anims.exists("player-jump")) {
        this.anims.create({
          key: "player-jump",
          frames: this.anims.generateFrameNumbers("charJump", { start: 0, end: 5 }),
          frameRate: 12,
          repeat: 0
        });
      }

      if (!this.anims.exists("player-slide")) {
        this.anims.create({
          key: "player-slide",
          frames: this.anims.generateFrameNumbers("charSlide", { start: 0, end: 3 }),
          frameRate: 10,
          repeat: 0
        });
      }

      if (!this.anims.exists("slime-bounce")) {
        this.anims.create({
          key: "slime-bounce",
          frames: this.anims.generateFrameNumbers("obsSlime", { start: 0, end: 1 }),
          frameRate: 5,
          repeat: -1
        });
      }

      if (!this.anims.exists("bat-fly")) {
        this.anims.create({
          key: "bat-fly",
          frames: this.anims.generateFrameNumbers("obsBat", { start: 0, end: 1 }),
          frameRate: 8,
          repeat: -1
        });
      }

      if (!this.anims.exists("coin-spin")) {
        this.anims.create({
          key: "coin-spin",
          frames: this.anims.generateFrameNumbers("itemCoin", { start: 0, end: 3 }),
          frameRate: 10,
          repeat: -1
        });
      }
    }
  }

  global.BootScene = BootScene;
})(window);
