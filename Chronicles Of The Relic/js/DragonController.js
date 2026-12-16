/**
 * DragonController.js
 * Naga mengejar dari kejauhan di belakang layar pada mode Auto-Run dengan state machine IDLE->WARNING->ATTACK->RECOVERY.
 * Menggunakan 100% animasi procedural DragonAnimation (tanpa sprite sheet eksternal).
 */
class DragonController {
  constructor(audio, vfx) {
    this.audio = audio;
    this.vfx = vfx;
    this.anim = new DragonAnimation();
    this.laser = new LaserTargeting(vfx);
    this.attack = new DragonAttack(audio, vfx);

    this.width = 225;
    this.height = 180;
    this.homeX = 10;
    this.homeY = 120;
    this.x = this.homeX;
    this.y = this.homeY;

    this.state = 'IDLE';
    this.stateTimer = 0;
    this.cooldown = 6.5;
    this.chargeX = 0;
    this.chaseEventActive = false;
  }

  reset(viewWidth, groundY) {
    this.homeX = Math.max(-10, viewWidth * 0.01);
    this.homeY = Math.max(40, groundY - 255);
    this.x = this.homeX;
    this.y = this.homeY;

    this.state = 'IDLE';
    this.stateTimer = 0;
    this.cooldown = 6.0;
    this.chaseEventActive = false;
    this.laser.reset();
    this.attack.reset();
  }

  stopAll() {
    this.state = 'IDLE';
    this.chaseEventActive = false;
    this.laser.reset();
    this.attack.reset();
  }

  onPlayerHit() {
    this.audio.playDragonRoar();
  }

  update(dt, viewWidth, player, ui, difficulty) {
    const safeHomeX = Math.min(player.x - this.width - 40, Math.max(-10, viewWidth * 0.01));
    const safeHomeY = Math.max(35, player.y - 115);

    if (Math.random() < 0.32) {
      this.vfx.spawnSmoke(this.x + this.width * 0.38, this.y + this.height * 0.45);
    }

    const pBox = player.getHitbox();
    this.anim.update(dt, this.state, this.x, this.y, pBox.x, pBox.y);

    if (this.state === 'IDLE') {
      this.chaseEventActive = false;
      this.x += (safeHomeX - this.x) * Math.min(1, dt * 3.5);
      this.y += (safeHomeY + Math.sin(this.anim.time * 3.2) * 14 - this.y) * Math.min(1, dt * 3.5);

      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.enterWarning(player, ui, difficulty);
      }
    } else if (this.state === 'WARNING') {
      this.stateTimer -= dt;
      this.x += ((safeHomeX - 18) - this.x) * Math.min(1, dt * 4);
      this.y += ((safeHomeY - 10) - this.y) * Math.min(1, dt * 4);

      if (Math.random() < 0.45) {
        this.vfx.spawnEnergyCharge(this.x + this.width * 0.84, this.y + this.height * 0.38);
      }

      const eyeX = this.x + this.width * 0.84;
      const eyeY = this.y + this.height * 0.38;
      this.laser.update(dt, eyeX, eyeY, pBox);

      if (this.stateTimer <= 0) {
        this.enterAttack(difficulty, ui);
      }
    } else if (this.state === 'ATTACK') {
      this.stateTimer -= dt;
      if (this.attack.type === 'charge') {
        this.chargeX += (viewWidth * 1.05) * dt;
        this.x = this.chargeX;
        const targetDragonY = this.laser.currentY - this.height * 0.5;
        this.y += (targetDragonY - this.y) * Math.min(1, dt * 9);
        this.vfx.spawnFire(this.x + 30, this.y + 110);
        if (this.x > viewWidth + 50 || this.stateTimer <= 0) {
          this.enterRecovery();
        }
      } else {
        this.x += ((safeHomeX + 10) - this.x) * Math.min(1, dt * 5);
        if (this.stateTimer <= 0) {
          this.enterRecovery();
        }
      }
    } else if (this.state === 'RECOVERY') {
      this.stateTimer -= dt;
      if (this.attack.type === 'charge' && this.x > safeHomeX + 160) {
        this.x = -this.width;
      }
      this.x += (safeHomeX - this.x) * Math.min(1, dt * 3.8);
      this.y += (safeHomeY - this.y) * Math.min(1, dt * 3.8);

      if (this.stateTimer <= 0) {
        this.state = 'IDLE';
        this.chaseEventActive = false;
        this.cooldown = Math.max(4.0, 7.5 - difficulty * 0.45);
        this.audio.playMusic('gameplay');
      }
    }

    this.attack.updateActive(
      dt,
      viewWidth,
      player,
      { x: this.x, y: this.y, w: this.width, h: this.height },
      this.state
    );
  }

  enterWarning(player, ui, difficulty) {
    this.state = 'WARNING';
    const warnDuration = Math.max(1.3, 1.85 - difficulty * 0.05);
    this.stateTimer = warnDuration;
    this.chaseEventActive = true;
    this.audio.playMusic('dragon');

    const atkType = this.attack.chooseAttackType();
    this.attack.prepareWarning(
      atkType,
      { x: this.x, y: this.y, w: this.width, h: this.height },
      player,
      this.laser,
      ui,
      warnDuration
    );
  }

  enterAttack(difficulty, ui) {
    this.state = 'ATTACK';
    ui.hideDragonWarning();
    if (this.attack.type === 'charge') {
      this.stateTimer = 1.1;
      this.chargeX = this.x;
    } else {
      this.stateTimer = 1.35;
    }

    this.attack.launchAttack(
      { x: this.x, y: this.y, w: this.width, h: this.height },
      difficulty,
      this.laser
    );
  }

  enterRecovery() {
    this.state = 'RECOVERY';
    this.stateTimer = 1.15;
  }

  draw(ctx, viewWidth) {
    this.laser.draw(ctx, viewWidth);
    this.attack.draw(ctx);
    this.anim.draw(ctx, this.x, this.y, this.width, this.height, this.state, this.attack.type);
  }
}
