/**
 * Core Game Engine: Gothic Fantasy Endless Platform Runner (Chrome Dino Auto-Run Style)
 * 100% Pure Procedural Canvas Animation System.
 */
class Game {
  constructor(canvas, audio, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.ui = ui;

    this.vfx = new VisualEffects();
    this.env = new EnvironmentRenderer();
    this.autoRun = new AutoRunController();
    this.gravity = new GravitySystem();
    this.jumpCtrl = new JumpController();
    this.slideCtrl = new SlideController();
    this.scoreSys = new DistanceScoreSystem();

    this.platforms = new PlatformSystem();
    this.obstacles = new ObstacleSpawner();
    this.levelGen = new LevelGenerator(this.platforms, this.obstacles);

    this.player = new PlayerController(this.gravity, this.jumpCtrl, this.slideCtrl, audio);
    this.dragon = new DragonController(audio, this.vfx);
    this.cutscene = new CutsceneController(audio, ui);

    this.state = 'MENU'; // MENU | CUTSCENE | PLAYING | PAUSED | GAMEOVER
    this.width = 960;
    this.height = 540;
    this.baseGroundY = 420;
    this.cameraY = 0;

    this.difficulty = 1;
    this.time = 0;
    this.bgScroll = 0;
    this.gameOverTimer = 0;
    this.gameOverReason = 'Kesatria terjatuh ke jurang gelap!';

    this.biomes = [
      { name: 'Ancient Ruins' },
      { name: 'Dark Forest' },
      { name: 'Stone Road' },
      { name: 'Mountain Path' },
      { name: 'Royal Bridge' },
      { name: 'Medieval Kingdom' }
    ];

    this.ui.showMainMenu(this.scoreSys.highScore, this.scoreSys.bestDistance);
  }

  resize(w, h) {
    this.width = w;
    this.height = h;
    this.baseGroundY = Math.floor(h * 0.76);
  }

  getFixedPlayerX() {
    return Math.max(220, Math.min(340, this.width * 0.34));
  }

  startWithCutscene() {
    this.audio.unlock();
    this.state = 'CUTSCENE';
    this.cutscene.start(() => this.startGameplay());
  }

  startGameplay() {
    this.audio.unlock();
    this.state = 'PLAYING';
    this.autoRun.reset();
    this.scoreSys.reset();
    this.difficulty = 1;
    this.cameraY = 0;
    this.gameOverTimer = 0;
    this.vfx.reset();

    this.levelGen.reset(this.baseGroundY, this.width);
    this.player.reset(this.getFixedPlayerX(), this.baseGroundY);
    this.dragon.reset(this.width, this.baseGroundY);

    this.ui.showHUD();
    this.audio.playMusic('gameplay');
  }

  pause() {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.audio.pauseMusic();
    this.ui.showPause(true);
  }

  resume() {
    if (this.state !== 'PAUSED') return;
    this.state = 'PLAYING';
    this.ui.showPause(false);
    this.audio.resumeMusic();
  }

  goToMainMenu() {
    this.state = 'MENU';
    this.cutscene.active = false;
    this.dragon.stopAll();
    this.vfx.reset();
    this.audio.playMusic('menu');
    this.ui.showMainMenu(this.scoreSys.highScore, this.scoreSys.bestDistance);
  }

  getBiomeIndex() {
    return Math.floor(this.scoreSys.distance / 220) % this.biomes.length;
  }

  getCurrentBiome() {
    return this.biomes[this.getBiomeIndex()];
  }

  update(dt) {
    this.time += dt;

    if (this.state === 'MENU') {
      this.bgScroll += 45 * dt;
      this.env.update(dt, this.width, this.height);
      this.dragon.anim.update(dt, 'IDLE', this.width * 0.08, this.baseGroundY - 260, this.width * 0.72, this.baseGroundY);
      this.player.anim.update(dt, 'run');
      return;
    }

    if (this.state === 'CUTSCENE') {
      this.cutscene.update(dt, this.width, this.height);
      return;
    }

    if (this.state === 'PAUSED') {
      return;
    }

    if (this.state === 'GAMEOVER') {
      this.vfx.update(dt);
      this.player.update(dt, this.getFixedPlayerX(), this.platforms.platforms);
      if (this.gameOverTimer > 0) {
        this.gameOverTimer -= dt;
        if (this.gameOverTimer <= 0) {
          const isNew = this.scoreSys.saveIfBest();
          this.ui.showGameOver(
            this.scoreSys.distance,
            this.scoreSys.score,
            this.scoreSys.highScore,
            isNew,
            this.gameOverReason
          );
        }
      }
      return;
    }

    // PLAYING (Auto-Run)
    this.difficulty = 1 + this.scoreSys.distance / 320;
    const speed = this.autoRun.update(this.scoreSys.distance, this.dragon.chaseEventActive);
    this.scoreSys.update(speed, this.autoRun.speedMultiplier, dt);
    this.bgScroll += speed * dt;

    this.env.update(dt, this.width, this.height);
    this.platforms.update(dt, speed);
    this.obstacles.update(dt, speed);
    this.levelGen.update(this.width, speed, this.difficulty, this.scoreSys.distance);

    this.player.update(dt, this.getFixedPlayerX(), this.platforms.platforms);

    const targetCamY = Math.max(-90, Math.min(50, (this.player.y + this.player.height) - this.baseGroundY));
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 4.5);

    if (this.player.justLanded) {
      this.vfx.spawnDust(this.player.x + this.player.width * 0.5, this.player.y + this.player.height, true);
      if (this.player.standingPlatform) {
        this.platforms.addLandingCrack(this.player.standingPlatform, this.player.x + this.player.width * 0.5);
      }
    } else if (this.player.isGrounded && Math.random() < 0.35) {
      this.vfx.spawnDust(this.player.x + 20, this.player.y + this.player.height, false);
    }

    this.vfx.spawnAtmosphericDust(this.width, this.baseGroundY);
    this.dragon.update(dt, this.width, this.player, this.ui, this.difficulty);
    this.vfx.update(dt);

    if (this.player.y > this.baseGroundY + 260) {
      this.triggerGameOver('Kesatria terjatuh ke jurang gelap!');
      return;
    }

    const pBox = this.player.getHitbox();
    for (const ob of this.obstacles.obstacles) {
      if (!ob.hit && PlatformCollision.rectsOverlap(pBox, this.obstacles.getHitbox(ob))) {
        ob.hit = true;
        if (this.player.takeDamage()) {
          this.vfx.spawnImpact(pBox.x + pBox.w / 2, pBox.y + pBox.h / 2);
          this.vfx.triggerShake(12, 0.3);
          this.dragon.onPlayerHit();
          if (this.player.isDead) {
            this.triggerGameOver('Naga Kuno dan rintangan mengalahkanmu!');
            return;
          }
        }
      }
    }

    if (this.player.isDead) {
      this.triggerGameOver('Serangan Naga Kuno menghancurkan pertahananmu!');
      return;
    }

    this.ui.updateHUD(
      this.scoreSys.distance,
      this.scoreSys.score,
      this.scoreSys.highScore,
      this.autoRun.speedMultiplier,
      this.player.hp,
      this.player.maxHp,
      this.getCurrentBiome().name
    );
  }

  triggerGameOver(reason) {
    this.state = 'GAMEOVER';
    this.gameOverReason = reason;
    this.gameOverTimer = 0.85;
    this.player.die();
    this.dragon.stopAll();
    this.ui.hideDragonWarning();
    this.audio.playMusic('gameover');
    this.vfx.triggerShake(15, 0.4);
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.state === 'CUTSCENE') {
      this.cutscene.draw(ctx, this.width, this.height);
      ctx.restore();
      return;
    }

    if (this.state === 'PLAYING') {
      this.vfx.applyShake(ctx);
    }

    this.env.draw(ctx, this.width, this.height, this.bgScroll, this.time, this.getBiomeIndex());

    if (this.state === 'MENU') {
      this.dragon.anim.draw(ctx, this.width * 0.06, this.baseGroundY - 265, 225, 180, 'IDLE', 'charge');
      this.player.x = this.width * 0.72;
      this.player.y = this.baseGroundY - this.player.height;
      this.player.state = 'run';
      this.player.isGrounded = true;
      this.player.draw(ctx, this.time);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(0, -this.cameraY);

    this.platforms.draw(ctx, this.time, this.width);
    this.obstacles.draw(ctx, this.width);
    this.vfx.drawParticles(ctx);
    this.player.draw(ctx, this.time);
    this.dragon.draw(ctx, this.width);

    ctx.restore();

    this.vfx.drawDangerVignette(ctx, this.width, this.height);
    ctx.restore();
  }
}
