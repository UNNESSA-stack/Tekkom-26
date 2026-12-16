(function (global) {
  "use strict";

  class MenuScene extends Phaser.Scene {
    constructor() {
      super({ key: "MenuScene" });
    }

    create() {
      const cfg = global.GAME_CONFIG;
      const w = cfg.WIDTH;
      const h = cfg.HEIGHT;
      const groundY = cfg.GROUND_Y;

      this.anims.resumeAll();
      this.tweens.resumeAll();

      this.sky = this.add.tileSprite(0, 0, w, 600, "bgPanorama").setOrigin(0, 0);
      this.mid = this.add.tileSprite(0, 0, w, 600, "bgPanorama").setOrigin(0, 0).setAlpha(0);
      this.ground = this.add.tileSprite(0, groundY, w, h - groundY, "bgPanoramaGround").setOrigin(0, 0);

      // Ambient magical firefly particles
      this.particles = this.add.particles(0, 0, "fxSparkle", {
        x: { min: 0, max: w },
        y: { min: 80, max: groundY - 20 },
        lifespan: 4200,
        speedX: { min: -28, max: 12 },
        speedY: { min: -18, max: 12 },
        scale: { start: 0.25, end: 0.05 },
        alpha: { start: 0.85, end: 0 },
        tint: [0x6ee7b7, 0xfde047, 0x38bdf8],
        frequency: 170,
        blendMode: "ADD"
      });

      // Hero ground shadow & animated adventurer preview
      this.shadow = this.add.ellipse(w * 0.44, groundY + 4, 84, 20, 0x000000, 0.36);

      const runSpec = global.PLAYER_SPRITES.run;
      this.hero = this.add.sprite(w * 0.44, groundY + runSpec.offsetY, "charRun")
        .setOrigin(0.5, 1)
        .setScale(runSpec.scale * 1.15);
      this.hero.play({ key: "player-run", frameRate: 10 });

      // Decorative floating crystal on the path ahead
      this.previewCrystal = this.add.image(w * 0.56, groundY - 82, "itemCrystal").setScale(0.95);
      this.tweens.add({
        targets: this.previewCrystal,
        y: groundY - 96,
        duration: 1400,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });

      this.fg = this.add.tileSprite(0, groundY - 30, w, 44, "bgForegroundFlora")
        .setOrigin(0, 0)
        .setAlpha(0.84);

      if (global.gameApp && typeof global.gameApp.onMenuReady === "function") {
        global.gameApp.onMenuReady();
      }
    }

    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1000);
      this.sky.tilePositionX += 38 * dt;
      // The generated panorama has a blended left/right seam for clean looping.
      this.ground.tilePositionX += 190 * dt;
      this.fg.tilePositionX += 190 * dt; // sama dengan tanah
    }
  }

  global.MenuScene = MenuScene;
})(window);
