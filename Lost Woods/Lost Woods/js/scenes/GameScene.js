(function (global) {
  "use strict";

  class GameScene extends Phaser.Scene {
    constructor() {
      super({ key: "GameScene" });
    }

    create() {
      const cfg = global.GAME_CONFIG;
      this.cfg = cfg;
      this.audio = global.gameApp ? global.gameApp.audio : null;

      // Always resume global Phaser animation & tween managers when (re)starting a run
      this.anims.resumeAll();
      this.tweens.resumeAll();
      if (this.input && this.input.keyboard) {
        this.input.keyboard.resetKeys();
      }

      this.isRunning = true;
      this.isPaused = false;
      this.isGameOver = false;

      this.score = 0;
      this.distance = 0;
      this.coins = 0;
      this.gems = 0;
      this.elapsedTime = 0;
      this.worldSpeed = cfg.BASE_SPEED;
      this.topSpeedRatio = 1.0;

      this.biomeIndex = 0;
      this.isTransitioningBiome = false;
      this.nextSpawnDistance = 520;
      this.dustCooldown = 0;

      // Active entities
      this.obstacles = [];
      this.items = [];
      this.pits = [];
      this.floatingTexts = [];
      this.activePowerups = { shield: 0, magnet: 0, double: 0, boost: 0 };
      this.powerupsCollected = 0;
      this.puPity = 0; // detik sejak bonus terakhir muncul (jaminan agar tidak terlalu lama tanpa bonus)

      // Input state
      this.keys = this.input.keyboard.addKeys({
        up: Phaser.Input.Keyboard.KeyCodes.UP,
        w: Phaser.Input.Keyboard.KeyCodes.W,
        space: Phaser.Input.Keyboard.KeyCodes.SPACE,
        down: Phaser.Input.Keyboard.KeyCodes.DOWN,
        s: Phaser.Input.Keyboard.KeyCodes.S,
        left: Phaser.Input.Keyboard.KeyCodes.LEFT,
        a: Phaser.Input.Keyboard.KeyCodes.A,
        right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
        d: Phaser.Input.Keyboard.KeyCodes.D
      });
      this.virtualMoveLeft = false;
      this.virtualMoveRight = false;
      this.slideHeld = false;
      this.prevJumpDown = false;
      this.prevSlideDown = false;

      // Also listen directly to keydown events so fast Space/W/Up taps are never missed
      const jumpPressed = () => {
        this.prevJumpDown = true;
        this.requestJump();
      };
      const jumpReleased = () => {
        if (this.player && !this.player.grounded && this.player.vy < -180) {
          this.player.vy *= 0.48;
          this.player.jumpHoldTimer = 0;
        }
        this.prevJumpDown = false;
      };
      this.input.keyboard.on("keydown-SPACE", jumpPressed);
      this.input.keyboard.on("keydown-UP", jumpPressed);
      this.input.keyboard.on("keydown-W", jumpPressed);
      this.input.keyboard.on("keyup-SPACE", jumpReleased);
      this.input.keyboard.on("keyup-UP", jumpReleased);
      this.input.keyboard.on("keyup-W", jumpReleased);
      this.input.keyboard.on("keydown-DOWN", () => this.requestSlide(true));
      this.input.keyboard.on("keydown-S", () => this.requestSlide(true));

      this._createParallaxWorld();
      this._createParticleSystems();
      this._createPlayer();
      this._createPowerupFx();
      this._createJuiceFx();
      this._createBiomeBanner();
      this._bindSwipeGestures();

      if (global.gameApp && typeof global.gameApp.onGameStarted === "function") {
        global.gameApp.onGameStarted(this);
      }
      this._syncHud();
    }

    _createParallaxWorld() {
      const w = this.cfg.WIDTH;
      const h = this.cfg.HEIGHT;
      const gy = this.cfg.GROUND_Y;
      const first = global.BIOMES[0];

      // One continuous panorama contains every realm in sequence. Its left and
      // right edges are blended to form a seamless horizontal loop.
      this.skyCurr = this.add.tileSprite(0, 0, w, 600, "bgPanorama")
        .setOrigin(0, 0).setDepth(0);
      this.skyNext = this.add.tileSprite(0, 0, w, 600, "bgPanorama")
        .setOrigin(0, 0).setDepth(1).setAlpha(0);

      // The panorama already contains the scenery, so the old middle layer is
      // kept invisible for compatibility with the existing transition logic.
      this.midCurr = this.add.tileSprite(0, 0, w, 600, "bgPanorama")
        .setOrigin(0, 0).setDepth(2).setAlpha(0);
      this.midNext = this.add.tileSprite(0, 0, w, 600, "bgPanorama")
        .setOrigin(0, 0).setDepth(3).setAlpha(0);

      this.groundCurr = this.add.tileSprite(0, gy, w, h - gy, "bgPanoramaGround")
        .setOrigin(0, 0).setDepth(5);
      this.groundNext = this.add.tileSprite(0, gy, w, h - gy, "bgPanoramaGround")
        .setOrigin(0, 0).setDepth(6).setAlpha(0);

      // Chasm abyss + rocky cliff edges rendered dynamically over ground pits
      this.chasmGraphics = this.add.graphics().setDepth(7);

      // Foreground scrolling silhouette flora resting on grass ridge
      this.fgFlora = this.add.tileSprite(0, gy - 30, w, 44, "bgForegroundFlora")
        .setOrigin(0, 0)
        .setDepth(25)
        .setAlpha(1);

      // Rumput hanya tampil di atas tanah: area jurang dipotong lewat mask
      this.grassMaskGfx = this.make.graphics({ x: 0, y: 0, add: false });
      this.fgFlora.setMask(this.grassMaskGfx.createGeometryMask());
    }

    _createParticleSystems() {
      const first = global.BIOMES[0];

      // Ambient magical fireflies / motes drifting across the fantasy sky
      this.ambientParticles = this.add.particles(0, 0, "fxSparkle", {
        x: { min: 0, max: this.cfg.WIDTH },
        y: { min: 70, max: this.cfg.GROUND_Y - 25 },
        lifespan: 3800,
        speedX: { min: -70, max: -20 },
        speedY: { min: -16, max: 16 },
        scale: { start: 0.24, end: 0.04 },
        alpha: { start: 0.85, end: 0 },
        tint: first.particleTint,
        frequency: 150,
        blendMode: "ADD"
      }).setDepth(4);

      // Dust & sparkle burst emitters (manual explode)
      this.dustEmitter = this.add.particles(0, 0, "fxDust", {
        lifespan: 360,
        speedX: { min: -160, max: -60 },
        speedY: { min: -55, max: -10 },
        scale: { start: 0.52, end: 0.1 },
        alpha: { start: 0.72, end: 0 },
        emitting: false
      }).setDepth(14);

      this.sparkleEmitter = this.add.particles(0, 0, "fxSparkle", {
        lifespan: 480,
        speed: { min: 55, max: 190 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.45, end: 0 },
        alpha: { start: 1, end: 0 },
        blendMode: "ADD",
        emitting: false
      }).setDepth(22);
    }

    _createPlayer() {
      const gy = this.cfg.GROUND_Y;
      const runCfg = global.PLAYER_SPRITES.run;

      this.playerShadow = this.add.ellipse(this.cfg.PLAYER_START_X, gy + 4, 76, 18, 0x000000, 0.36)
        .setDepth(13);
      this.shieldAura = this.add.ellipse(this.cfg.PLAYER_START_X, gy - 58, 112, 132, 0x38bdf8, 0.10)
        .setStrokeStyle(4, 0x7dd3fc, 0.9).setDepth(14).setVisible(false);

      this.playerSprite = this.add.sprite(this.cfg.PLAYER_START_X, gy + runCfg.offsetY, runCfg.key)
        .setOrigin(0.5, 1)
        .setScale(runCfg.scale)
        .setDepth(15);
      this.playerSprite.play("player-run");

      this.player = {
        x: this.cfg.PLAYER_START_X,
        y: gy,
        vx: 0,
        vy: 0,
        grounded: true,
        fallingInPit: false,
        sliding: false,
        slideTimer: 0,
        slideElapsed: 0,
        queuedSlide: false,
        jumpBufferTimer: 0,
        coyoteTimer: 0,
        jumpHoldTimer: 0,
        animState: "run",
        animTime: 0
      };
    }

    _createBiomeBanner() {
      const first = global.BIOMES[0];
      this.biomeBanner = this.add.text(this.cfg.WIDTH * 0.5, 118, first.name.toUpperCase(), {
        fontFamily: "Segoe UI, system-ui, sans-serif",
        fontSize: "26px",
        fontStyle: "900",
        color: "#ffffff",
        stroke: "#091322",
        strokeThickness: 6
      }).setOrigin(0.5).setDepth(30).setAlpha(0);
      this._showBiomeBanner(first.name, first.accentHex);
    }

    _showBiomeBanner(name, accentHex) {
      this.biomeBanner.setText(`REALM: ${name.toUpperCase()}`);
      this.biomeBanner.setColor(accentHex || "#ffffff");
      this.biomeBanner.setAlpha(0).setY(108);
      this.tweens.killTweensOf(this.biomeBanner);
      this.tweens.add({
        targets: this.biomeBanner,
        alpha: 1,
        y: 122,
        duration: 380,
        ease: "Quad.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: this.biomeBanner,
            alpha: 0,
            delay: 1400,
            duration: 500
          });
        }
      });
    }

    _bindSwipeGestures() {
      let startY = null;
      let startX = null;
      this.input.on("pointerdown", (pointer) => {
        if (!this.isRunning || this.isPaused || this.isGameOver) return;
        startY = pointer.y;
        startX = pointer.x;
      });
      this.input.on("pointermove", (pointer) => {
        if (startY === null || !pointer.isDown || !this.isRunning || this.isPaused || this.isGameOver) return;
        const dy = pointer.y - startY;
        const dx = pointer.x - startX;
        if (Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx)) {
          if (dy < 0) this.requestJump();
          else this.requestSlide(false);
          startY = null;
          startX = null;
        }
      });
      this.input.on("pointerup", () => {
        startY = null;
        startX = null;
      });
    }

    setPaused(paused) {
      this.isPaused = paused;
      if (this.input && this.input.keyboard) {
        this.input.keyboard.resetKeys();
      }
      this.prevJumpDown = false;
      this.prevSlideDown = false;
      this.slideHeld = false;
      if (paused) {
        this.anims.pauseAll();
        this.tweens.pauseAll();
        this.ambientParticles.pause();
      } else {
        this.anims.resumeAll();
        this.tweens.resumeAll();
        this.ambientParticles.resume();
      }
    }

    requestJump() {
      if (!this.isRunning || this.isPaused || this.isGameOver) return;
      if (this.player.grounded || this.player.coyoteTimer > 0) {
        this._executeJump();
      } else {
        this.player.jumpBufferTimer = this.cfg.JUMP_BUFFER_TIME || 0.16;
      }
    }

    _executeJump() {
      const p = this.player;
      p.grounded = false;
      p.sliding = false;
      p.slideTimer = 0;
      p.slideElapsed = 0;
      p.queuedSlide = false;
      p.jumpBufferTimer = 0;
      p.coyoteTimer = 0;
      p.jumpHoldTimer = this.cfg.JUMP_HOLD_DURATION || 0.17;
      p.vy = this.cfg.JUMP_VELOCITY;
      p.animState = "jump";
      p.animTime = 0;

      const jumpCfg = global.PLAYER_SPRITES.jump;
      this.playerSprite.setTexture(jumpCfg.key, 0).setScale(jumpCfg.scale);
      if (this.audio) this.audio.playJump();
      this.sparkleEmitter.setParticleTint(0x7dd3fc);
      this.sparkleEmitter.explode(8, p.x, this.cfg.GROUND_Y - 12);
      this._onJumpFx();
    }

    requestSlide(isHeld) {
      if (!this.isRunning || this.isPaused || this.isGameOver) return;
      const p = this.player;
      this.slideHeld = Boolean(isHeld);
      if (p.grounded) {
        if (!p.sliding) {
          this._startSlide();
        }
      } else {
        p.vy = Math.max(p.vy, this.cfg.FAST_FALL_VELOCITY);
        p.queuedSlide = true;
      }
    }

    _startSlide() {
      const p = this.player;
      p.sliding = true;
      p.slideTimer = this.cfg.SLIDE_DURATION;
      p.slideElapsed = 0;
      p.animState = "slide";
      p.animTime = 0;
      const slideCfg = global.PLAYER_SPRITES.slide;
      this.playerSprite.setTexture(slideCfg.key, 0).setScale(slideCfg.scale);
      if (this.audio) this.audio.playSlide();
      this.dustEmitter.explode(5, p.x - 10, this.cfg.GROUND_Y - 8);
    }

    releaseSlideHold() {
      this.slideHeld = false;
    }

    setVirtualHorizontal(dir) {
      this.virtualMoveLeft = dir < 0;
      this.virtualMoveRight = dir > 0;
    }

    update(_time, delta) {
      if (!this.isRunning || this.isPaused || this.isGameOver) return;
      const dt = Math.min(0.05, delta / 1000);

      this._pollKeyboardInputs();

      this.elapsedTime += dt;
      this.puPity += dt;
      if (this.nearMissCooldown > 0) {
        this.nearMissCooldown = Math.max(0, this.nearMissCooldown - dt);
        if (this.nearMissCooldown === 0) this.nearMissStreak = 0;
      }
      Object.keys(this.activePowerups).forEach((key) => {
        this.activePowerups[key] = Math.max(0, this.activePowerups[key] - dt);
      });
      this.worldSpeed = Math.min(
        this.cfg.MAX_SPEED,
        this.cfg.BASE_SPEED + this.elapsedTime * this.cfg.SPEED_RAMP_PER_SEC
      );
      const speedRatio = this.worldSpeed / this.cfg.BASE_SPEED;
      if (speedRatio > this.topSpeedRatio) {
        this.topSpeedRatio = speedRatio;
      }

      const moveDx = this.worldSpeed * dt;
      this.distance += moveDx * 0.045;
      this.score += moveDx * 0.045 * (this.activePowerups.boost > 0 ? 1.5 : 1);

      this._updateBiomeProgression();
      this._updateParallax(moveDx);
      this._updatePlayer(dt, speedRatio, moveDx);
      this._updateSpawner(moveDx, speedRatio);
      this._updateEntities(moveDx, dt);
      this._updatePowerupFx(dt);
      this._updateJuice(dt);
      this._renderChasms();
      this._checkCollisions();
      this._syncHud();
    }

    _pollKeyboardInputs() {
      const jumpDown = this.keys.space.isDown || this.keys.up.isDown || this.keys.w.isDown;
      if (jumpDown && !this.prevJumpDown) {
        this.requestJump();
      } else if (!jumpDown && this.prevJumpDown && !this.player.grounded && this.player.vy < -180) {
        // Releasing jump early trims the ascent, giving the player precise jump-height control.
        this.player.vy *= 0.48;
        this.player.jumpHoldTimer = 0;
      }
      this.prevJumpDown = jumpDown;

      const slideDown = this.keys.down.isDown || this.keys.s.isDown;
      if (slideDown && !this.prevSlideDown) {
        this.requestSlide(true);
      } else if (!slideDown && this.prevSlideDown) {
        this.releaseSlideHold();
      }
      this.prevSlideDown = slideDown;
    }

    _updateBiomeProgression() {
      const targetIndex = Math.floor(this.score / this.cfg.BIOME_SCORE_STEP) % global.BIOMES.length;
      if (targetIndex !== this.biomeIndex && !this.isTransitioningBiome) {
        this._transitionToBiome(targetIndex);
      }
    }

    _transitionToBiome(nextIdx) {
      // Keep the panorama moving continuously. Only update realm information;
      // do not swap background textures when the score reaches a new stage.
      this.isTransitioningBiome = true;
      const nextBiome = global.BIOMES[nextIdx];
      if (this.audio) this.audio.playBiomeShift();
      this._biomeTransitionFx(nextBiome, nextIdx);
      this.biomeIndex = nextIdx;
      this.ambientParticles.setParticleTint(nextBiome.particleTint);
      this.isTransitioningBiome = false;
    }

    _updateParallax(moveDx) {
      const layers = [
        [this.skyCurr, 0.24],
        [this.skyNext, 0.24],
        [this.midCurr, 0.0],
        [this.midNext, 0.0],
        [this.groundCurr, 1.0],
        [this.groundNext, 1.0],
        [this.fgFlora, 1.0]
      ];
      for (let i = 0; i < layers.length; i += 1) {
        layers[i][0].tilePositionX += moveDx * layers[i][1];
      }
    }

    _isOverPit(px) {
      for (let i = 0; i < this.pits.length; i += 1) {
        const pit = this.pits[i];
        if (px > pit.x + 14 && px < pit.x + pit.width - 14) {
          return pit;
        }
      }
      return null;
    }

    _updatePlayer(dt, speedRatio, moveDx) {
      const p = this.player;
      const gy = this.cfg.GROUND_Y;

      // Left / Right horizontal movement to dodge danger & line up jumps
      let moveDir = 0;
      if (!p.fallingInPit) {
        if (this.keys.left.isDown || this.keys.a.isDown || this.virtualMoveLeft) moveDir -= 1;
        if (this.keys.right.isDown || this.keys.d.isDown || this.virtualMoveRight) moveDir += 1;
      }

      if (p.fallingInPit) {
        // Carry player horizontally with the chasm opening so they fall cleanly between cliff walls
        p.x -= moveDx;
      } else {
        const targetVx = moveDir * this.cfg.PLAYER_MOVE_SPEED_X;
        const response = moveDir === 0 ? (this.cfg.PLAYER_DECEL_X || 24) : (this.cfg.PLAYER_ACCEL_X || 19);
        p.vx = Phaser.Math.Linear(p.vx, targetVx, 1 - Math.exp(-response * dt));
        p.x = Phaser.Math.Clamp(
          p.x + p.vx * dt,
          this.cfg.PLAYER_MIN_X,
          this.cfg.PLAYER_MAX_X
        );
      }

      if (p.jumpBufferTimer > 0) {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }
      if (p.grounded) {
        p.coyoteTimer = this.cfg.COYOTE_TIME || 0.11;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      // Check if grounded player ran off into a ground chasm
      if (p.grounded && this._isOverPit(p.x)) {
        p.grounded = false;
        p.sliding = false;
        p.fallingInPit = true;
        p.vy = 40;
      }

      // Vertical jump & chasm falling physics
      if (!p.grounded) {
        const jumpHeld = this.keys.space.isDown || this.keys.up.isDown || this.keys.w.isDown;
        const holdingRise = p.jumpHoldTimer > 0 && jumpHeld && p.vy < 0;
        if (p.jumpHoldTimer > 0) p.jumpHoldTimer = Math.max(0, p.jumpHoldTimer - dt);
        const gravityScale = holdingRise ? (this.cfg.JUMP_HOLD_GRAVITY_SCALE || 0.58) : 1;
        p.vy += this.cfg.GRAVITY * gravityScale * dt;
        p.y += p.vy * dt;

        if (!p.fallingInPit && p.y >= gy) {
          if (this._isOverPit(p.x)) {
            p.fallingInPit = true;
          } else {
            p.y = gy;
            const impact = p.vy;
            p.vy = 0;
            p.grounded = true;
            this.dustEmitter.explode(6, p.x, gy - 6);
            this._onLanding(impact);

            if (p.jumpBufferTimer > 0) {
              this._executeJump();
              return;
            }
            if (p.queuedSlide) {
              p.queuedSlide = false;
              this._startSlide();
            } else {
              this._switchToRun();
            }
          }
        }

        if (p.fallingInPit && p.y > this.cfg.HEIGHT + 115) {
          this._triggerGameOver();
          return;
        }
      }

      // Slide timer
      if (p.grounded && p.sliding) {
        p.slideTimer -= dt;
        p.slideElapsed += dt;
        if (this.slideHeld && p.slideTimer < 0.16 && p.slideElapsed < this.cfg.MAX_SLIDE_HOLD) {
          p.slideTimer = 0.16;
        }
        if (p.slideTimer <= 0 && (!this.slideHeld || p.slideElapsed >= this.cfg.MAX_SLIDE_HOLD)) {
          p.sliding = false;
          this._switchToRun();
        }
      }

      // Running dust puffs
      if (p.grounded && !p.sliding && !this._isOverPit(p.x)) {
        this.dustCooldown -= dt;
        if (this.dustCooldown <= 0) {
          this.dustCooldown = Math.max(0.14, 0.28 / speedRatio);
          this.dustEmitter.explode(2, p.x - 26, gy - 6);
        }
      }

      this._updatePlayerSpriteVisuals(dt, speedRatio, moveDir);
    }

    _switchToRun() {
      const p = this.player;
      const runCfg = global.PLAYER_SPRITES.run;
      p.animState = "run";
      p.animTime = 0;
      this.playerSprite.setScale(runCfg.scale);
      this.playerSprite.play("player-run", true);
    }

    _updatePlayerSpriteVisuals(dt, speedRatio, moveDir) {
      const p = this.player;
      p.animTime += dt;

      if (!p.grounded) {
        const jumpCfg = global.PLAYER_SPRITES.jump;
        let frame = 5;
        if (p.animTime < 0.06) frame = 0;
        else if (p.vy < -360) frame = 1;
        else if (p.vy < -140) frame = 2;
        else if (Math.abs(p.vy) <= 140) frame = 3;
        else if (p.y < this.cfg.GROUND_Y - 45) frame = 4;

        this.playerSprite.stop();
        this.playerSprite.setTexture(jumpCfg.key, frame);
        this.playerSprite.setScale(jumpCfg.scale);
        this.playerSprite.setPosition(p.x, p.y + jumpCfg.offsetY);
        this.playerSprite.setAngle(moveDir * 3);
      } else if (p.sliding) {
        const slideCfg = global.PLAYER_SPRITES.slide;
        let frame = 1;
        if (p.slideElapsed < 0.09) frame = 0;
        else if (p.slideTimer <= 0.11 && !this.slideHeld) frame = 3;
        else frame = Math.floor(p.animTime * 8) % 2 === 0 ? 1 : 2;

        this.playerSprite.stop();
        this.playerSprite.setTexture(slideCfg.key, frame);
        this.playerSprite.setScale(slideCfg.scale);
        this.playerSprite.setPosition(p.x, p.y + slideCfg.offsetY);
        this.playerSprite.setAngle(0);
      } else {
        const runCfg = global.PLAYER_SPRITES.run;
        this.playerSprite.setScale(runCfg.scale);
        if (!this.playerSprite.anims.isPlaying || this.playerSprite.anims.currentAnim.key !== "player-run") {
          this.playerSprite.play("player-run");
        }
        const horizFactor = moveDir > 0 ? 1.15 : moveDir < 0 ? 0.85 : 1.0;
        this.playerSprite.anims.timeScale = Math.min(1.85, speedRatio * horizFactor);
        this.playerSprite.setPosition(p.x, p.y + runCfg.offsetY);
        this.playerSprite.setAngle(moveDir * 3.5);
      }
      this.shieldAura.setVisible(false); // diganti efek perisai baru di _updatePowerupFx

      // Squash & stretch: meregang saat melayang, memipih saat mendarat
      const sq = this.squash;
      let tx = 1;
      let ty = 1;
      if (!p.grounded && !p.fallingInPit) {
        const k = Math.min(1, Math.abs(p.vy) / 950);
        tx = 1 - 0.05 * k;
        ty = 1 + 0.08 * k;
      }
      const rate = Math.min(1, dt * (p.grounded ? 13 : 9));
      sq.x += (tx - sq.x) * rate;
      sq.y += (ty - sq.y) * rate;
      this.playerSprite.setScale(this.playerSprite.scaleX * sq.x, this.playerSprite.scaleY * sq.y);

      // Ground shadow tracking height & position (hide over chasms)
      const hideShadow = p.fallingInPit || Boolean(this._isOverPit(p.x));
      this.playerShadow.setVisible(!hideShadow);
      if (!hideShadow) {
        const heightAbove = Math.max(0, this.cfg.GROUND_Y - p.y);
        const shadowScale = Math.max(0.35, 1 - heightAbove / 320);
        this.playerShadow.setPosition(p.x, this.cfg.GROUND_Y + 4);
        this.playerShadow.setScale((p.sliding ? 1.45 : 1.0) * shadowScale, shadowScale);
        this.playerShadow.setAlpha(0.36 * shadowScale);
      }
    }

    // ------------------------------------------------------------------
    // Efek visual (gaya elegan: tipis, lembut, tidak berlebihan)
    // ------------------------------------------------------------------
    _createPowerupFx() {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const font = "Segoe UI, system-ui, sans-serif";
      this.cameras.main.setZoom(1);

      this.puColors = { shield: 0x7dd3fc, magnet: 0xfda4af, double: 0xfcd34d, boost: 0x6ee7b7 };
      this.puNames = {
        shield: "PERISAI AKTIF",
        magnet: "MAGNET AKTIF",
        double: "KOIN x2 AKTIF",
        boost: "BOOST AKTIF"
      };

      this.fxBack = this.add.graphics().setDepth(12).setBlendMode(Phaser.BlendModes.ADD);
      this.fxFront = this.add.graphics().setDepth(16).setBlendMode(Phaser.BlendModes.ADD);
      this.fxScreen = this.add.graphics().setDepth(24).setBlendMode(Phaser.BlendModes.ADD);
      this.flashRect = this.add.rectangle(W * 0.5, H * 0.5, W, H, 0xffffff, 0).setDepth(40);
      this.flashAlpha = 0;
      this.flashColor = 0xffffff;

      this.fxRings = [];
      this.boostLevel = 0;
      this.puEmitTimer = 0;
      this.puSparkTimer = 0;

      this.speedLines = [];
      for (let i = 0; i < 8; i += 1) {
        this.speedLines.push({
          x: Math.random() * W,
          y: 100 + Math.random() * (this.cfg.GROUND_Y - 150),
          len: 90 + Math.random() * 140,
          speed: 1.3 + Math.random() * 1.2
        });
      }

      this.puTrail = this.add.particles(0, 0, "fxSparkle", {
        lifespan: 640,
        speed: { min: 10, max: 50 },
        angle: { min: 160, max: 200 },
        gravityY: -20,
        scale: { start: 0.4, end: 0 },
        alpha: { start: 0.7, end: 0 },
        blendMode: "ADD",
        emitting: false
      }).setDepth(14);

      this.puBanner = this.add.text(W * 0.5, 165, "", {
        fontFamily: font, fontSize: "22px", fontStyle: "600", color: "#ffffff", letterSpacing: 7
      }).setOrigin(0.5).setDepth(31).setAlpha(0).setShadow(0, 2, "#000000", 8, false, true);
      this.puBannerLine = this.add.rectangle(W * 0.5, 188, 90, 2, 0xffffff, 1).setDepth(31).setAlpha(0);
      this.puBannerLife = 0;
    }

    _hexCss(color) {
      return `#${color.toString(16).padStart(6, "0")}`;
    }

    _addRing(x, y, color, maxRadius, life, width, flat) {
      this.fxRings.push({ x, y, color, r0: 14, r1: maxRadius, life, maxLife: life, w: width, flat: Boolean(flat) });
    }

    _flash(color, alpha) {
      this.flashColor = color;
      this.flashAlpha = alpha;
    }

    _showPowerupBanner(text, color) {
      this.puBanner.setText(text);
      this.puBanner.setColor(this._hexCss(color));
      this.puBannerLine.setFillStyle(color, 1);
      this.puBannerLife = 1.9;
    }

    _onPowerupPickup(kind) {
      const color = this.puColors[kind];
      const px = this.player.x;
      const py = this.player.y - 58;
      this._addRing(px, py, color, 130, 0.7, 2);
      this._flash(color, 0.05);
      this._showPowerupBanner(this.puNames[kind], color);
      this.sparkleEmitter.setParticleTint(color);
      this.sparkleEmitter.explode(10, px, py);
    }

    _updatePowerupFx(dt) {
      const pu = this.activePowerups;
      const p = this.player;
      const t = this.elapsedTime;
      const cx = p.x;
      const cy = p.y - 58;
      const back = this.fxBack;
      const front = this.fxFront;
      const scr = this.fxScreen;
      back.clear();
      front.clear();
      scr.clear();

      // Berdenyut lembut saat sisa waktu < 2.5 detik (bukan berkedip keras)
      const blink = (k) => (pu[k] > 0 && pu[k] < 2.5 ? 0.62 + 0.38 * Math.sin(t * 9) : 1);

      // --- Cahaya lembut di sekitar item bonus yang belum diambil ---
      for (let i = 0; i < this.items.length; i += 1) {
        const item = this.items[i];
        if (!item.spec.powerup || item.collected) continue;
        const col = this.puColors[item.spec.kind];
        const ix = item.x + item.width * 0.5;
        const iy = item.y + item.height * 0.5;
        const pulse = 1 + Math.sin(t * 4 + item.bobPhase) * 0.08;
        back.fillStyle(col, 0.10).fillCircle(ix, iy, 46 * pulse);
        back.fillStyle(col, 0.12).fillCircle(ix, iy, 29 * pulse);
        front.lineStyle(1.5, col, 0.55).strokeCircle(ix, iy, 36 * pulse);
        const rot = t * 1.6 + item.bobPhase;
        front.lineStyle(2, 0xffffff, 0.5);
        front.beginPath();
        front.arc(ix, iy, 36 * pulse, rot, rot + 0.9);
        front.strokePath();
      }

      // --- PERISAI: gelembung tipis, satu busur berputar pelan ---
      if (pu.shield > 0) {
        const a = blink("shield");
        const R = 76 * (1 + Math.sin(t * 3) * 0.015);
        back.fillStyle(0x7dd3fc, 0.05 * a).fillCircle(cx, cy, R);
        back.fillStyle(0x7dd3fc, 0.05 * a).fillCircle(cx, cy, R * 0.7);
        front.lineStyle(2, 0x7dd3fc, 0.65 * a).strokeCircle(cx, cy, R);
        front.lineStyle(1, 0xffffff, 0.22 * a).strokeCircle(cx, cy, R - 8);
        front.lineStyle(2.5, 0xe0f7ff, 0.6 * a);
        for (let i = 0; i < 2; i += 1) {
          const sa = t * 1.1 + i * Math.PI;
          front.beginPath();
          front.arc(cx, cy, R + 6, sa, sa + 0.7);
          front.strokePath();
        }
        front.lineStyle(3, 0xffffff, 0.3 * a);
        front.beginPath();
        front.arc(cx, cy, R - 4, -2.5, -1.9);
        front.strokePath();
      }

      // --- MAGNET: jangkauan tarik (300px) tampil halus + garis tipis ke koin ---
      if (pu.magnet > 0) {
        const a = blink("magnet");
        const mx = p.x;
        const my = p.y - 70;
        const RANGE = 300;
        back.fillStyle(0xfda4af, 0.05 * a).fillCircle(mx, my, 54);
        front.lineStyle(1.5, 0xfda4af, 0.22 * a);
        for (let i = 0; i < 36; i += 2) {
          const sa = t * 0.5 + (i * Math.PI * 2) / 36;
          front.beginPath();
          front.arc(mx, my, RANGE, sa, sa + (Math.PI * 2) / 36);
          front.strokePath();
        }
        const ph = (t * 0.6) % 1;
        front.lineStyle(2, 0xfda4af, 0.4 * Math.sin(ph * Math.PI) * a)
          .strokeCircle(mx, my, RANGE * (1 - ph) + 18);
        for (let i = 0; i < this.items.length; i += 1) {
          const item = this.items[i];
          if (item.collected || item.spec.kind !== "coin") continue;
          const ix = item.x + item.width * 0.5;
          const iy = item.y + item.height * 0.5;
          const d = Math.hypot(mx - ix, my - iy);
          if (d >= RANGE) continue;
          const k = 1 - d / RANGE;
          back.fillStyle(0xfcd34d, (0.10 + 0.16 * k) * a).fillCircle(ix, iy, 16 + 6 * k);
          front.lineStyle(1, 0xfda4af, (0.15 + 0.30 * k) * a)
            .lineBetween(ix, iy, ix + (mx - ix) * 0.35, iy + (my - iy) * 0.35);
        }
      }

      // --- KOIN x2: aura emas samar dan cincin lembut di kaki ---
      if (pu.double > 0) {
        const a = blink("double");
        const gy = this.cfg.GROUND_Y + 4;
        back.fillStyle(0xfcd34d, 0.05 * a).fillCircle(cx, cy, 60);
        back.fillStyle(0xfcd34d, 0.10 * a).fillEllipse(cx, gy, 110, 22);
        front.lineStyle(1.5, 0xfde68a, 0.55 * a).strokeEllipse(cx, gy, 110 + Math.sin(t * 3) * 6, 22);
        this.puSparkTimer += dt;
        if (this.puSparkTimer > 0.16) {
          this.puSparkTimer = 0;
          this.puTrail.setParticleTint(0xfde68a);
          this.puTrail.emitParticleAt(cx + (Math.random() - 0.5) * 70, cy + (Math.random() - 0.5) * 90, 1);
        }
      }

      // --- BOOST: garis kecepatan tipis dan jejak halus ---
      const boostTarget = pu.boost > 0 ? 1 : 0;
      this.boostLevel += (boostTarget - this.boostLevel) * Math.min(1, dt * 5);
      const b = this.boostLevel;
      if (b > 0.02) {
        const a = blink("boost") * b;
        const W = this.cfg.WIDTH;
        for (let i = 0; i < this.speedLines.length; i += 1) {
          const l = this.speedLines[i];
          l.x -= (this.worldSpeed * l.speed + 500) * dt;
          if (l.x + l.len < 0) {
            l.x = W + Math.random() * 240;
            l.y = 100 + Math.random() * (this.cfg.GROUND_Y - 150);
          }
          scr.lineStyle(1.5, 0xa7f3d0, 0.22 * a).lineBetween(l.x, l.y, l.x + l.len * b, l.y);
        }
        back.fillStyle(0x6ee7b7, 0.07 * a).fillCircle(cx, cy, 58);
        front.lineStyle(1.5, 0x6ee7b7, 0.5 * a)
          .strokeEllipse(cx, this.cfg.GROUND_Y + 4, 110 + Math.sin(t * 5) * 8, 22);
        this.puEmitTimer += dt;
        if (this.puEmitTimer > 0.05) {
          this.puEmitTimer = 0;
          this.puTrail.setParticleTint(0x6ee7b7);
          this.puTrail.emitParticleAt(cx - 24, cy + (Math.random() - 0.5) * 60, 1);
        }
      }
      this.cameras.main.setZoom(1 + 0.012 * b);

      // --- Cincin tipis (saat ambil bonus / perisai pecah) ---
      for (let i = this.fxRings.length - 1; i >= 0; i -= 1) {
        const r = this.fxRings[i];
        r.life -= dt;
        if (r.life <= 0) {
          this.fxRings.splice(i, 1);
          continue;
        }
        const prog = 1 - r.life / r.maxLife;
        const eased = 1 - (1 - prog) * (1 - prog);
        const rad = r.r0 + (r.r1 - r.r0) * eased;
        front.lineStyle(Math.max(1, r.w * (1 - prog)), r.color, 0.6 * (1 - prog));
        if (r.flat) front.strokeEllipse(r.x, r.y, rad * 2, rad * 0.5);
        else front.strokeCircle(r.x, r.y, rad);
      }

      // --- Kilat layar sangat halus ---
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.6);
        this.flashRect.setFillStyle(this.flashColor, this.flashAlpha);
      }

      // --- Teks bonus: muncul dan menghilang pelan ---
      if (this.puBannerLife > 0) {
        this.puBannerLife = Math.max(0, this.puBannerLife - dt);
        const age = 1.9 - this.puBannerLife;
        const alpha = Math.min(1, age / 0.3, this.puBannerLife / 0.6);
        this.puBanner.setAlpha(alpha).setY(165 - Math.min(1, age / 1.9) * 6);
        this.puBannerLine.setAlpha(alpha * 0.8).setScale(Math.min(1, age / 0.5), 1);
      } else {
        this.puBanner.setAlpha(0);
        this.puBannerLine.setAlpha(0);
      }
    }

    // ------------------------------------------------------------------
    // Squash & stretch halus, debu, combo koin, transisi area
    // ------------------------------------------------------------------
    _createJuiceFx() {
      const W = this.cfg.WIDTH;
      const H = this.cfg.HEIGHT;
      const font = "Segoe UI, system-ui, sans-serif";
      const c0 = parseInt(global.BIOMES[0].accentHex.slice(1), 16);

      this.squash = { x: 1, y: 1 };
      this.combo = 0;
      this.comboTimer = 0;
      this.bestCombo = 0;
      this.nearMisses = 0;
      this.nearMissStreak = 0;
      this.nearMissCooldown = 0;
      this.skillBonus = 0;
      this.flyCount = 0;
      this.juice = {
        zoomPunch: 0, dim: 0, tintMix: 1, tintBoost: 0,
        fromColor: c0, toColor: c0, curColor: c0, comboPunch: 1
      };

      this.tintRect = this.add.rectangle(W * 0.5, this.cfg.GROUND_Y * 0.5, W, this.cfg.GROUND_Y, c0, 0.05).setDepth(4.5);
      this.dimRect = this.add.rectangle(W * 0.5, H * 0.5, W, H, 0x000000, 0).setDepth(39);

      this.landDust = this.add.particles(0, 0, "fxDust", {
        lifespan: 420,
        speedX: { min: -150, max: 150 },
        speedY: { min: -70, max: -15 },
        gravityY: 220,
        scale: { start: 0.42, end: 0.1 },
        alpha: { start: 0.5, end: 0 },
        emitting: false
      }).setDepth(14);

      this.comboLabel = this.add.text(W - 110, 150, "COMBO", {
        fontFamily: font, fontSize: "13px", fontStyle: "600", color: "#ffffff", letterSpacing: 5
      }).setOrigin(0.5).setDepth(31).setVisible(false).setAlpha(0.8)
        .setShadow(0, 2, "#000000", 6, false, true);
      this.comboText = this.add.text(W - 110, 182, "", {
        fontFamily: font, fontSize: "38px", fontStyle: "700", color: "#e9d8a6"
      }).setOrigin(0.5).setDepth(31).setVisible(false).setShadow(0, 2, "#000000", 8, false, true);
      this.comboBar = this.add.graphics().setDepth(31);

      this.realmSub = this.add.text(W * 0.5, 242, "", {
        fontFamily: font, fontSize: "15px", fontStyle: "600", color: "#ffffff", letterSpacing: 7
      }).setOrigin(0.5).setDepth(38).setAlpha(0).setShadow(0, 2, "#000000", 8, false, true);
      this.realmTitle = this.add.text(W * 0.5, 288, "", {
        fontFamily: font, fontSize: "42px", fontStyle: "600", color: "#ffffff", letterSpacing: 9
      }).setOrigin(0.5).setDepth(38).setAlpha(0).setShadow(0, 3, "#000000", 14, false, true);
      this.realmBar = this.add.rectangle(W * 0.5, 322, 240, 2, 0xffffff, 1).setDepth(38).setAlpha(0);
    }

    _onJumpFx() {
      const p = this.player;
      this.squash.x = 0.92;
      this.squash.y = 1.10;
      this.landDust.explode(3, p.x, this.cfg.GROUND_Y - 4);
    }

    _onLanding(impact) {
      const p = this.player;
      const gy = this.cfg.GROUND_Y;
      const k = Math.min(1, Math.max(0.25, impact / 1100));
      this.squash.x = 1 + 0.16 * k;
      this.squash.y = 1 - 0.15 * k;
      this.landDust.explode(Math.round(4 + 5 * k), p.x, gy - 4);
      if (k > 0.55) this._addRing(p.x, gy + 2, 0xffffff, 50 + 40 * k, 0.32, 2, true);
      if (this.audio && this.audio.playLand) this.audio.playLand(k);
    }

    _comboColor() {
      if (this.combo >= 25) return 0xffffff;
      if (this.combo >= 10) return 0xfcd34d;
      return 0xe9d8a6;
    }

    _bumpCombo() {
      this.combo += 1;
      this.comboTimer = 1.6;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.juice.comboPunch = 1.16;
      // Bonus skor kecil untuk combo tinggi
      if (this.combo >= 5) this.score += Math.floor(this.combo / 5) * 5;

      if ([10, 25, 50].indexOf(this.combo) !== -1) {
        this._addRing(this.player.x, this.player.y - 58, this._comboColor(), 110, 0.55, 2);
      }
    }

    _breakCombo() {
      const n = this.combo;
      this.combo = 0;
      this.comboTimer = 0;
      if (n >= 5) {
        const x = this.cfg.WIDTH - 110;
        const textObj = this.add.text(x, 232, `combo x${n}`, {
          fontFamily: "Segoe UI, sans-serif", fontSize: "14px", fontStyle: "600", color: "#cbd5e1"
        }).setOrigin(0.5).setDepth(31).setShadow(0, 2, "#000000", 6, false, true);
        this.floatingTexts.push({ textObj, x, y: 232, life: 0.8, maxLife: 0.8 });
        if (this.audio && this.audio.playComboBreak) this.audio.playComboBreak();
      }
    }

    _getHudCoinTarget() {
      try {
        const el = global.gameApp.dom.hudCoins;
        const c = this.game.canvas.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        if (r.width > 0 && c.width > 0) {
          return {
            x: (r.left + r.width / 2 - c.left) * (this.cfg.WIDTH / c.width),
            y: (r.top + r.height / 2 - c.top) * (this.cfg.HEIGHT / c.height)
          };
        }
      } catch (_err) {
        // pakai posisi cadangan
      }
      return { x: 230, y: 53 };
    }

    _flyCoinToHud(cx, cy) {
      if (this.flyCount >= 6) return;
      this.flyCount += 1;
      const t = this._getHudCoinTarget();
      const spr = this.add.image(cx, cy, "fxSparkle")
        .setTint(0xfde68a).setScale(0.45).setAlpha(0.9).setDepth(35).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: spr,
        x: t.x,
        y: t.y,
        scale: 0.2,
        duration: 400 + Math.random() * 100,
        ease: "Cubic.easeIn",
        onComplete: () => {
          spr.destroy();
          this.flyCount = Math.max(0, this.flyCount - 1);
          if (global.gameApp && typeof global.gameApp.pulseCoinHud === "function") global.gameApp.pulseCoinHud();
        }
      });
    }

    _onGemFx(kind, cx, cy) {
      if (kind === "crystal") {
        this._addRing(cx, cy, 0x7dd3fc, 90, 0.5, 2);
        this.sparkleEmitter.setParticleTint(0x7dd3fc);
        this.sparkleEmitter.explode(10, cx, cy);
      } else {
        this.sparkleEmitter.setParticleTint(0xfda4af);
        this.sparkleEmitter.explode(6, cx, cy);
      }
    }

    _biomeTransitionFx(next, nextIdx) {
      const j = this.juice;
      const accent = parseInt(next.accentHex.slice(1), 16);
      const px = this.player.x;
      const py = this.player.y - 58;

      // Layar meredup tipis dan warna latar bergeser perlahan
      this.tweens.killTweensOf(j);
      j.fromColor = j.curColor;
      j.toColor = accent;
      j.tintMix = 0;
      this.tweens.add({ targets: j, dim: { from: 0, to: 0.22 }, duration: 380, yoyo: true, hold: 200, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: j, tintMix: { from: 0, to: 1 }, duration: 2000, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: j, tintBoost: { from: 0.10, to: 0 }, duration: 2200, ease: "Sine.easeOut" });

      // Judul area: muncul pelan, naik sedikit, lalu memudar
      this.tweens.killTweensOf([this.realmTitle, this.realmSub, this.realmBar]);
      this.realmTitle.setText(next.name.toUpperCase()).setAlpha(0).setY(298);
      this.realmSub.setText(`REALM ${nextIdx + 1}`).setColor(next.accentHex).setAlpha(0);
      this.realmBar.setFillStyle(accent, 1).setAlpha(0).setScale(0, 1);
      this.tweens.add({
        targets: this.realmTitle, alpha: 1, y: 288, duration: 700, ease: "Sine.easeOut",
        onComplete: () => {
          this.tweens.add({ targets: this.realmTitle, alpha: 0, delay: 1400, duration: 800 });
        }
      });
      this.tweens.add({
        targets: this.realmSub, alpha: 0.95, duration: 700, delay: 150, ease: "Sine.easeOut",
        onComplete: () => {
          this.tweens.add({ targets: this.realmSub, alpha: 0, delay: 1250, duration: 800 });
        }
      });
      this.tweens.add({
        targets: this.realmBar, alpha: 0.9, scaleX: 1, duration: 800, delay: 100, ease: "Cubic.easeOut",
        onComplete: () => {
          this.tweens.add({ targets: this.realmBar, alpha: 0, delay: 1200, duration: 800 });
        }
      });

      // Satu gelombang cahaya tipis dan sedikit percikan
      this._addRing(px, py, accent, 560, 1.3, 2);
      this._flash(accent, 0.06);
      this.sparkleEmitter.setParticleTint(accent);
      this.sparkleEmitter.explode(14, px, py);
    }

    _updateJuice(dt) {
      const j = this.juice;
      const W = this.cfg.WIDTH;

      // Warna tint area (berubah halus antar area)
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(j.fromColor),
        Phaser.Display.Color.IntegerToColor(j.toColor),
        100,
        Math.round(Math.min(1, Math.max(0, j.tintMix)) * 100)
      );
      j.curColor = Phaser.Display.Color.GetColor(Math.round(c.r), Math.round(c.g), Math.round(c.b));
      this.tintRect.setFillStyle(j.curColor, 0.05 + j.tintBoost);
      this.dimRect.setFillStyle(0x000000, j.dim);

      // Combo: waktu habis -> putus
      if (this.combo > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this._breakCombo();
      }
      j.comboPunch += (1 - j.comboPunch) * Math.min(1, dt * 9);

      this.comboBar.clear();
      if (this.combo >= 2) {
        const col = this._comboColor();
        this.comboText.setVisible(true).setText(`x${this.combo}`).setColor(this._hexCss(col)).setScale(j.comboPunch);
        this.comboLabel.setVisible(true);
        this.comboBar.fillStyle(0x000000, 0.35).fillRoundedRect(W - 165, 214, 110, 3, 1.5);
        this.comboBar.fillStyle(col, 0.9).fillRoundedRect(W - 165, 214, 110 * Math.max(0, this.comboTimer / 1.6), 3, 1.5);
      } else {
        this.comboText.setVisible(false);
        this.comboLabel.setVisible(false);
      }
    }

    _updateSpawner(moveDx, speedRatio) {
      this.nextSpawnDistance -= moveDx;
      if (this.nextSpawnDistance > 0) return;

      const difficulty = Math.min(1, (speedRatio - 1) / 1.15);
      // Jika sudah >14 detik tanpa bonus, paksa area harta berisi bonus
      const forceBonus = this.puPity > 14 && this.elapsedTime > 3;
      const roll = forceBonus ? 0.95 : Math.random();
      const startX = this.cfg.WIDTH + 100;

      if (roll < 0.28) {
        // Ground obstacle + coin arc overhead
        const spec = this._pickGroundObstacle(difficulty);
        this._spawnObstacle(spec, startX);
        this._spawnCoinArc(startX + spec.width * 0.5, this.cfg.GROUND_Y - spec.height - 92, 3);
        this.nextSpawnDistance = this._computeSafeGap(speedRatio, 1.0);
      } else if (roll < 0.52 && this.elapsedTime > 2.2) {
        // Ground chasm ("jurang") + jump guide coin/gem arc
        const pitWidth = Math.round(145 + Math.random() * 65 + difficulty * 35);
        this._spawnPit(startX, pitWidth);
        this._spawnCoinArc(startX + pitWidth * 0.5, this.cfg.GROUND_Y - 128, 3);
        if (Math.random() < 0.55) {
          this._spawnItem(Math.random() < 0.5 ? "gem" : "crystal", startX + pitWidth * 0.5, this.cfg.GROUND_Y - 165);
        }
        this.nextSpawnDistance = pitWidth + this._computeSafeGap(speedRatio, 1.08);
      } else if (roll < 0.74) {
        // Overhead hazard (thorns or flying bat) + ground coins & gem underneath
        const spec = this._pickOverheadObstacle();
        this._spawnObstacle(spec, startX);
        this._spawnLineItems(startX - 42, this.cfg.GROUND_Y - 28, 3, 56, "coin");
        if (Math.random() < 0.45) {
          this._spawnItem("gem", startX + 126, this.cfg.GROUND_Y - 30);
        }
        this.nextSpawnDistance = this._computeSafeGap(speedRatio, 1.04);
      } else if (roll < (0.84 + difficulty * 0.08) && difficulty > 0.12) {
        // Two-part combo with safe gap and crystal reward; frequency rises gradually.
        const first = this._pickGroundObstacle(difficulty);
        const midGap = 340 + speedRatio * 145;
        const second = Math.random() < 0.48 ? this._pickOverheadObstacle() : this._pickGroundObstacle(difficulty);
        this._spawnObstacle(first, startX);
        this._spawnItem("crystal", startX + midGap * 0.5, this.cfg.GROUND_Y - 135);
        this._spawnObstacle(second, startX + midGap);
        this.nextSpawnDistance = midGap + this._computeSafeGap(speedRatio, 1.15);
      } else {
        // Treasure stretch: coins + gem + crystal
        this._spawnLineItems(startX, this.cfg.GROUND_Y - 34, 4, 56, "coin");
        this._spawnItem("gem", startX + 120, this.cfg.GROUND_Y - 125);
        this._spawnItem("crystal", startX + 245, this.cfg.GROUND_Y - 140);
        if (forceBonus || Math.random() < 0.6) {
          this._spawnItem(this._pickPowerup(), startX + 350, this.cfg.GROUND_Y - 145);
          this.puPity = 0;
        }
        this.nextSpawnDistance = this._computeSafeGap(speedRatio, 0.92);
      }
    }

    _pickPowerup() {
      const pool = ["shield", "shield", "magnet", "double", "boost"]; // perisai 40%
      return pool[Math.floor(Math.random() * pool.length)];
    }

    _spawnPit(x, width) {
      this.pits.push({ x, width });
    }

    _pickGroundObstacle(difficulty) {
      // Unlock creatures & arcane geysers progressively
      const pool = global.OBSTACLE_SPECS.slice(0, difficulty > 0.1 ? 6 : 4);
      return pool[Math.floor(Math.random() * pool.length)];
    }

    _pickOverheadObstacle() {
      const overhead = [global.OBSTACLE_SPECS[6], global.OBSTACLE_SPECS[7]];
      return overhead[Math.floor(Math.random() * overhead.length)];
    }

    _computeSafeGap(speedRatio, factor) {
      const minTime = Math.max(0.82, 1.10 - (speedRatio - 1) * 0.16);
      const variation = 150 + Math.min(100, this.elapsedTime * 1.2);
      return this.worldSpeed * minTime * factor + Math.random() * variation;
    }

    _spawnObstacle(spec, x) {
      // Ground sprites contain a few transparent pixels below their artwork.
      // Nudge only ground hazards down so the visible artwork rests on the floor.
      const groundInset = {
        rock: 5,
        crate: 6,
        log: 5,
        spikes: 3,
        geyser: 2,
        slime: 5
      };
      const groundOffset = spec.elevation === 0 ? (groundInset[spec.kind] || 0) : 0;
      const y = this.cfg.GROUND_Y - spec.elevation - spec.height + groundOffset;
      let sprite;
      if (spec.animated) {
        sprite = this.add.sprite(x, y, spec.key).setOrigin(0, 0).setDepth(14);
        sprite.play(spec.anim);
      } else {
        sprite = this.add.image(x, y, spec.key).setOrigin(0, 0).setDepth(14);
      }
      sprite.setDisplaySize(spec.width, spec.height);

      this.obstacles.push({
        spec,
        sprite,
        x,
        y,
        baseY: y,
        width: spec.width,
        height: spec.height,
        phase: Math.random() * Math.PI * 2
      });
    }

    _spawnItem(kindKey, centerX, centerY) {
      const spec = global.ITEM_SPECS[kindKey] || global.ITEM_SPECS.coin;
      const x = centerX - spec.size * 0.5;
      const y = centerY - spec.size * 0.5;
      let sprite;
      if (spec.anim) {
        sprite = this.add.sprite(x, y, spec.key).setOrigin(0, 0).setDepth(14);
        sprite.play(spec.anim);
      } else {
        sprite = this.add.image(x, y, spec.key).setOrigin(0, 0).setDepth(14);
      }
      sprite.setDisplaySize(spec.size, spec.size);

      this.items.push({
        spec,
        sprite,
        x,
        y,
        baseY: y,
        width: spec.size,
        height: spec.size,
        bobPhase: Math.random() * Math.PI * 2,
        collected: false
      });
    }

    _spawnCoinArc(centerX, peakY, count) {
      const spacing = 54;
      const startX = centerX - ((count - 1) * spacing) / 2;
      for (let i = 0; i < count; i += 1) {
        const norm = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
        const arcOffset = norm * norm * 36;
        this._spawnItem("coin", startX + i * spacing, peakY + arcOffset);
      }
    }

    _spawnLineItems(startX, y, count, spacing, kindKey) {
      for (let i = 0; i < count; i += 1) {
        this._spawnItem(kindKey, startX + i * spacing, y);
      }
    }

    _updateEntities(moveDx, dt) {
      for (let i = this.pits.length - 1; i >= 0; i -= 1) {
        this.pits[i].x -= moveDx;
        if (this.pits[i].x + this.pits[i].width < -140) {
          this.pits.splice(i, 1);
        }
      }

      for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
        const obs = this.obstacles[i];
        obs.x -= moveDx + (obs.spec.speedBonus || 0) * dt;
        obs.phase += dt * 5.2;

        if (obs.spec.swoop) {
          obs.y = obs.baseY + Math.sin(obs.phase) * 14;
        } else if (obs.spec.pulse) {
          const scalePulse = 0.96 + Math.sin(obs.phase * 1.4) * 0.06;
          obs.sprite.setDisplaySize(obs.width, obs.height * scalePulse);
          obs.y = this.cfg.GROUND_Y - obs.height * scalePulse + 2;
        }
        obs.sprite.setPosition(obs.x, obs.y);
        this._checkNearMiss(obs);

        if (obs.x + obs.width < -140) {
          obs.sprite.destroy();
          this.obstacles.splice(i, 1);
        }
      }

      for (let i = this.items.length - 1; i >= 0; i -= 1) {
        const item = this.items[i];
        item.x -= moveDx;
        if (this.activePowerups.magnet > 0 && item.spec.kind === "coin") {
          const dx = this.player.x - (item.x + item.width * 0.5);
          const dy = (this.player.y - 70) - (item.y + item.height * 0.5);
          if (Math.hypot(dx, dy) < 300) {
            item.x += dx * Math.min(1, dt * 5.5);
            item.magnetOffsetY = (item.magnetOffsetY || 0) + dy * Math.min(1, dt * 5.5);
          }
        }
        item.bobPhase += dt * 4.5;
        item.y = item.baseY + Math.sin(item.bobPhase) * 6 + (item.magnetOffsetY || 0);
        item.sprite.setPosition(item.x, item.y);

        if (item.collected || item.x + item.width < -100) {
          item.sprite.destroy();
          this.items.splice(i, 1);
        }
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
        const ft = this.floatingTexts[i];
        ft.y -= 46 * dt;
        ft.life -= dt;
        ft.textObj.setPosition(ft.x, ft.y);
        ft.textObj.setAlpha(Math.max(0, ft.life / ft.maxLife));
        if (ft.life <= 0) {
          ft.textObj.destroy();
          this.floatingTexts.splice(i, 1);
        }
      }
    }

    _checkNearMiss(obs) {
      if (obs.nearMissAwarded || !this.player || this.isGameOver) return;
      const p = this.player;
      // Only evaluate once the obstacle has just crossed the runner's position.
      const right = obs.x + obs.width;
      if (right > p.x + 58 || right < p.x - 48) return;
      const playerBox = this._getPlayerHitbox();
      const obstacleBox = {
        x: obs.x + 10, y: obs.y + 10,
        width: Math.max(14, obs.width - 20),
        height: Math.max(14, obs.height - 16)
      };
      if (this._rectsOverlap(playerBox, obstacleBox)) return;
      const padded = {
        x: obstacleBox.x - 28, y: obstacleBox.y - 28,
        width: obstacleBox.width + 56, height: obstacleBox.height + 56
      };
      if (!this._rectsOverlap(playerBox, padded)) return;

      obs.nearMissAwarded = true;
      this.nearMisses += 1;
      this.nearMissStreak += 1;
      this.nearMissCooldown = 2.4;
      const reward = 60 + Math.min(140, this.nearMissStreak * 20);
      this.skillBonus += reward;
      this.score += reward;
      this._bumpCombo();
      const label = this.add.text(p.x + 42, p.y - 132, `NEAR MISS  +${reward}`, {
        fontFamily: "Segoe UI, sans-serif", fontSize: "17px", fontStyle: "900",
        color: "#a7f3d0", stroke: "#09251d", strokeThickness: 4
      }).setOrigin(0.5).setDepth(32);
      this.floatingTexts.push({ textObj: label, x: p.x + 42, y: p.y - 132, life: 0.82, maxLife: 0.82 });
      this.sparkleEmitter.setParticleTint(0x6ee7b7);
      this.sparkleEmitter.explode(5, p.x + 30, p.y - 48);
      if (this.audio && this.audio.playCollect) this.audio.playCollect("gem", this.combo);
    }

    _updateGrassMask() {
      const m = this.grassMaskGfx;
      m.clear();
      m.fillStyle(0xffffff, 1);
      const pits = this.pits.slice().sort((a, b) => a.x - b.x);
      let cursor = 0;
      for (let i = 0; i < pits.length; i += 1) {
        const pit = pits[i];
        if (pit.x > cursor) m.fillRect(cursor, 0, pit.x - cursor, this.cfg.HEIGHT);
        cursor = Math.max(cursor, pit.x + pit.width);
      }
      if (cursor < this.cfg.WIDTH) m.fillRect(cursor, 0, this.cfg.WIDTH - cursor, this.cfg.HEIGHT);
    }

    _renderChasms() {
      const g = this.chasmGraphics;
      g.clear();
      this._updateGrassMask();
      if (this.pits.length === 0) return;

      const gy = this.cfg.GROUND_Y;
      const h = this.cfg.HEIGHT;
      const abyssH = h - gy + 8;

      for (let i = 0; i < this.pits.length; i += 1) {
        const pit = this.pits[i];
        // Deep chasm abyss void covering ground tile inside the pit
        g.fillGradientStyle(0x060c18, 0x060c18, 0x02040a, 0x02040a, 1);
        g.fillRect(pit.x, gy - 2, pit.width, abyssH);

        // Subtle misty glow rising inside the abyss
        g.fillGradientStyle(0x164e63, 0x164e63, 0x02040a, 0x02040a, 0.28, 0.28, 0, 0);
        g.fillRect(pit.x + 8, gy + 28, Math.max(8, pit.width - 16), abyssH - 30);

        // Left cliff edge rock face & soft rim
        g.fillStyle(0x2a1a12, 1);
        g.fillRoundedRect(pit.x - 16, gy + 4, 22, abyssH - 4, 8);
        g.fillStyle(0x4b3222, 1);
        g.fillRoundedRect(pit.x - 12, gy, 16, 26, 6);

        // Right cliff edge rock face & soft rim
        g.fillStyle(0x2a1a12, 1);
        g.fillRoundedRect(pit.x + pit.width - 6, gy + 4, 22, abyssH - 4, 8);
        g.fillStyle(0x4b3222, 1);
        g.fillRoundedRect(pit.x + pit.width - 4, gy, 16, 26, 6);
      }
    }

    _getPlayerHitbox() {
      const p = this.player;
      if (p.sliding) {
        return { x: p.x - 42, y: p.y - 62, width: 88, height: 60 };
      }
      return { x: p.x - 24, y: p.y - 118, width: 48, height: 116 };
    }

    _rectsOverlap(a, b) {
      return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
      );
    }

    _checkCollisions() {
      const hb = this._getPlayerHitbox();
      const pickupBox = {
        x: hb.x - 12,
        y: hb.y - 10,
        width: hb.width + 24,
        height: hb.height + 20
      };

      for (let i = 0; i < this.items.length; i += 1) {
        const item = this.items[i];
        if (item.collected) continue;
        if (this._rectsOverlap(pickupBox, item)) {
          item.collected = true;
          const coinMultiplier = this.activePowerups.double > 0 ? 2 : 1;
          this.coins += item.spec.coins * coinMultiplier;
          this.gems += item.spec.gems;
          this.score += item.spec.points * (item.spec.kind === "coin" ? coinMultiplier : 1);
          if (item.spec.powerup) {
            this.powerupsCollected += 1;
            if (item.spec.kind === "shield") this.activePowerups.shield = 12;
            if (item.spec.kind === "magnet") this.activePowerups.magnet = 14;
            if (item.spec.kind === "double") this.activePowerups.double = 12;
            if (item.spec.kind === "boost") this.activePowerups.boost = 8;
          }

          if (item.spec.kind === "coin") this._bumpCombo();
          if (this.audio) this.audio.playCollect(item.spec.kind, this.combo);
          const cx = item.x + item.width * 0.5;
          const cy = item.y + item.height * 0.5;
          this.sparkleEmitter.setParticleTint(
            item.spec.kind === "coin" ? 0xfde047 : item.spec.kind === "gem" ? 0xfb7185 : item.spec.kind === "crystal" ? 0x38bdf8 : 0x7dd3fc
          );
          this.sparkleEmitter.explode(10, cx, cy);
          if (item.spec.powerup) this._onPowerupPickup(item.spec.kind, cx, cy);
          if (item.spec.kind === "coin") this._flyCoinToHud(cx, cy);
          if (item.spec.kind === "gem" || item.spec.kind === "crystal") this._onGemFx(item.spec.kind, cx, cy);

          const textObj = this.add.text(cx, item.y, item.spec.powerup ? `+${item.spec.kind.toUpperCase()}!` : (item.spec.kind === "coin" && coinMultiplier > 1 ? `+${item.spec.points * coinMultiplier} x2` : `+${item.spec.points}`), {
            fontFamily: "Segoe UI, sans-serif",
            fontSize: "20px",
            fontStyle: "900",
            color: item.spec.color,
            stroke: "#091322",
            strokeThickness: 4
          }).setOrigin(0.5).setDepth(28);
          this.floatingTexts.push({ textObj, x: cx, y: item.y, life: 0.65, maxLife: 0.65 });
        }
      }

      for (let i = 0; i < this.obstacles.length; i += 1) {
        const obs = this.obstacles[i];
        const obsBox = {
          x: obs.x + 10,
          y: obs.y + 10,
          width: Math.max(14, obs.width - 20),
          height: Math.max(14, obs.height - 16)
        };
        if (this._rectsOverlap(hb, obsBox)) {
          if (this.activePowerups.shield > 0) {
            this.activePowerups.shield = 0;
            this.sparkleEmitter.setParticleTint(0x7dd3fc);
            this.sparkleEmitter.explode(18, this.player.x, this.player.y - 55);
            this._addRing(this.player.x, this.player.y - 58, 0x7dd3fc, 150, 0.6, 2);
            this._flash(0x7dd3fc, 0.06);
            this._showPowerupBanner("PERISAI PECAH", 0x7dd3fc);
            obs.sprite.destroy();
            this.obstacles.splice(i, 1);
            continue;
          }
          this._triggerGameOver();
          return;
        }
      }
    }

    _triggerGameOver() {
      this.isRunning = false;
      this.isGameOver = true;
      this.anims.pauseAll();
      this.ambientParticles.pause();
      this.cameras.main.setZoom(1);
      if (this.audio) {
        this.audio.stopBgm(true); // true = kembalikan lagu ke awal
        this.audio.playCollision();
      }
      this.sparkleEmitter.setParticleTint(0xf43f5e);
      this.sparkleEmitter.explode(16, this.player.x, this.player.y - 50);

      if (global.gameApp && typeof global.gameApp.onGameOver === "function") {
        global.gameApp.onGameOver({
          score: Math.floor(this.score),
          coins: this.coins,
          gems: this.gems,
          biomeName: global.BIOMES[this.biomeIndex].name,
          topSpeedRatio: this.topSpeedRatio,
          powerupsCollected: this.powerupsCollected,
          nearMisses: this.nearMisses || 0,
          skillBonus: this.skillBonus || 0
        });
      }
    }

    _syncHud() {
      if (global.gameApp && typeof global.gameApp.updateHud === "function") {
        global.gameApp.updateHud({
          score: Math.floor(this.score),
          coins: this.coins,
          gems: this.gems,
          speedRatio: this.worldSpeed / this.cfg.BASE_SPEED,
          powerups: this.activePowerups,
          biomeName: global.BIOMES[this.biomeIndex].name
        });
      }
    }
  }

  global.GameScene = GameScene;
})(window);
