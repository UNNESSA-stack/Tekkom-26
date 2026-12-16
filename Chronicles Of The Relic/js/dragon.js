/**
 * Ancient Dragon dengan 2x2 Animated Sprite Sheet (Fly Up, Fly Down, Roar, Fire Breath)
 */
class Dragon {
  constructor(spriteSheetImg, audio) {
    this.sprite = spriteSheetImg;
    this.audio = audio;

    this.x = -40;
    this.y = 140;
    this.baseX = 24;
    this.baseY = 135;
    this.width = 240;
    this.height = 195;

    this.flapTime = 0;
    this.threatLevel = 0;

    this.attackState = 'idle'; // idle | charge_warn | charge_dash | fire_warn | fire_stream | chase_event
    this.attackTimer = 0;
    this.nextAttackCooldown = 9.0;
    this.fireBalls = [];
    this.chargeX = 0;
    this.chargeHitChecked = false;
    this.chaseEventActive = false;
    this.wingFlapTimer = 0;
  }

  reset(canvasWidth, groundY) {
    this.baseX = Math.max(10, canvasWidth * 0.015);
    this.baseY = Math.max(55, groundY - 260);
    this.x = this.baseX;
    this.y = this.baseY;
    this.threatLevel = 0;
    this.attackState = 'idle';
    this.attackTimer = 0;
    this.nextAttackCooldown = 8.5;
    this.fireBalls = [];
    this.chargeX = 0;
    this.chargeHitChecked = false;
    this.chaseEventActive = false;
  }

  onPlayerHit() {
    this.threatLevel = Math.min(2.5, this.threatLevel + 0.85);
    this.audio.playDragonRoar();
  }

  update(dt, canvasWidth, groundY, player, ui, game) {
    this.flapTime += dt;
    this.wingFlapTimer += dt;
    if (this.wingFlapTimer > 0.7) {
      this.wingFlapTimer = 0;
      if (this.attackState !== 'idle') this.audio.playWingFlap();
    }

    // Asap & bara naga organik
    if (Math.random() < 0.35) {
      game.spawnSmokeParticle(this.x + this.width * 0.45, this.y + this.height * 0.45);
    }

    this.baseX = Math.max(8, canvasWidth * 0.012) + this.threatLevel * 28;
    this.baseY = Math.max(46, groundY - 255);

    if (this.threatLevel > 0 && this.attackState === 'idle') {
      this.threatLevel = Math.max(0, this.threatLevel - dt * 0.08);
    }

    for (let i = this.fireBalls.length - 1; i >= 0; i--) {
      const fb = this.fireBalls[i];
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      fb.life -= dt;
      game.spawnFireParticle(fb.x, fb.y);

      const box = { x: fb.x - fb.r * 0.65, y: fb.y - fb.r * 0.65, w: fb.r * 1.3, h: fb.r * 1.3 };
      if (!fb.hit && Collision.rectsOverlap(player.getHitbox(), box)) {
        fb.hit = true;
        if (player.takeDamage()) {
          game.triggerShake(14, 0.35);
          this.onPlayerHit();
        }
      }
      if (fb.life <= 0 || fb.x > canvasWidth + 100) {
        this.fireBalls.splice(i, 1);
      }
    }

    if (this.attackState === 'idle') {
      this.x += (this.baseX - this.x) * Math.min(1, dt * 4);
      this.y += (this.baseY + Math.sin(this.flapTime * 4.5) * 16 - this.y) * Math.min(1, dt * 5);

      this.nextAttackCooldown -= dt;
      if (this.nextAttackCooldown <= 0) {
        const roll = Math.random();
        if (roll < 0.36) this.startChargeAttack(ui, game);
        else if (roll < 0.72) this.startFireBreath(ui, game);
        else this.startChaseEvent(ui, game);
      }
    } else if (this.attackState === 'charge_warn') {
      this.attackTimer -= dt;
      this.y += ((groundY - 175) - this.y) * Math.min(1, dt * 6);
      this.x = this.baseX - 18 + Math.sin(this.flapTime * 35) * 4;
      game.triggerShake(3, 0.1);
      if (this.attackTimer <= 0) {
        this.attackState = 'charge_dash';
        this.attackTimer = 1.05;
        this.chargeX = this.x;
        this.chargeHitChecked = false;
        this.audio.playDragonRoar();
        game.triggerShake(10, 0.25);
        ui.hideDragonWarning();
      }
    } else if (this.attackState === 'charge_dash') {
      this.attackTimer -= dt;
      this.chargeX += (canvasWidth * 0.92) * dt;
      this.x = this.chargeX;
      this.y = groundY - 165 + Math.sin(this.flapTime * 20) * 5;
      game.spawnFireParticle(this.x + 30, this.y + 125);

      if (!this.chargeHitChecked) {
        const chargeBox = {
          x: this.x + 45,
          y: this.y + 60,
          w: this.width - 70,
          h: this.height - 80
        };
        if (Collision.rectsOverlap(player.getHitbox(), chargeBox)) {
          this.chargeHitChecked = true;
          if (player.takeDamage()) {
            game.triggerShake(15, 0.35);
            this.onPlayerHit();
          }
        }
      }

      if (this.attackTimer <= 0 || this.x > canvasWidth + 60) {
        this.x = -this.width;
        this.attackState = 'idle';
        this.nextAttackCooldown = Math.max(5.5, 9.5 - game.difficulty * 0.45);
      }
    } else if (this.attackState === 'fire_warn') {
      this.attackTimer -= dt;
      this.x += (this.baseX + 26 - this.x) * Math.min(1, dt * 5);
      this.y += ((groundY - 195) - this.y) * Math.min(1, dt * 6);
      if (this.attackTimer <= 0) {
        this.attackState = 'fire_stream';
        this.attackTimer = 1.4;
        this.audio.playFireBreath();
        game.triggerShake(9, 0.4);
        ui.hideDragonWarning();
        for (let i = 0; i < 6; i++) {
          this.fireBalls.push({
            x: this.x + this.width * 0.85 - i * 28,
            y: groundY - 74 + (i % 2 === 0 ? -12 : 4),
            vx: 495 + game.difficulty * 22,
            vy: 0,
            r: 20,
            life: 2.2,
            hit: false
          });
        }
      }
    } else if (this.attackState === 'fire_stream') {
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.attackState = 'idle';
        this.nextAttackCooldown = Math.max(5.5, 9.5 - game.difficulty * 0.45);
      }
    } else if (this.attackState === 'chase_event') {
      this.attackTimer -= dt;
      this.x += ((this.baseX + 68) - this.x) * Math.min(1, dt * 4);
      this.y = this.baseY + Math.sin(this.flapTime * 8) * 14;
      if (this.attackTimer <= 0) {
        this.chaseEventActive = false;
        this.attackState = 'idle';
        this.nextAttackCooldown = Math.max(6, 10 - game.difficulty * 0.4);
        ui.hideDragonWarning();
        this.audio.playMusic('gameplay');
      }
    }
  }

  startChargeAttack(ui, game) {
    this.attackState = 'charge_warn';
    this.attackTimer = 1.45;
    this.audio.playDragonRoar();
    ui.showDragonWarning('⚡ DRAGON CHARGE! LOMPAT!');
    game.triggerShake(5, 0.3);
  }

  startFireBreath(ui, game) {
    this.attackState = 'fire_warn';
    this.attackTimer = 1.35;
    this.audio.playDragonRoar();
    ui.showDragonWarning('🔥 FIRE BREATH! SLIDE (⬇)!');
    game.triggerShake(4, 0.25);
  }

  startChaseEvent(ui, game) {
    this.attackState = 'chase_event';
    this.attackTimer = 5.5;
    this.chaseEventActive = true;
    this.audio.playDragonRoar();
    this.audio.playMusic('dragon');
    ui.showDragonWarning('🐉 DRAGON CHASE! BERTAHANLAH!');
    game.triggerShake(7, 0.35);
  }

  draw(ctx, time) {
    ctx.save();

    for (const fb of this.fireBalls) {
      const grad = ctx.createRadialGradient(fb.x, fb.y, 3, fb.x, fb.y, fb.r * 1.45);
      grad.addColorStop(0, '#fff7cc');
      grad.addColorStop(0.45, '#ff9900');
      grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fb.x, fb.y, fb.r * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.attackState === 'fire_warn') {
      const mx = this.x + this.width * 0.88;
      const my = this.y + this.height * 0.48;
      const r = 18 + Math.sin(time * 24) * 6;
      const g = ctx.createRadialGradient(mx, my, 2, mx, my, r * 1.8);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#fb923c');
      g.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, r * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    ctx.translate(cx, cy);

    // Pilih frame pada 2x2 dragon_sheet.png:
    // [0,0] Sayap naik | [1,0] Sayap turun | [0,1] Mengaum | [1,1] Semburan api
    let col = Math.floor(this.flapTime * 4.2) % 2;
    let row = 0;
    if (this.attackState === 'charge_warn' || this.attackState === 'chase_event') {
      col = 0; row = 1;
    } else if (this.attackState === 'fire_warn' || this.attackState === 'fire_stream' || this.attackState === 'charge_dash') {
      col = 1; row = 1;
    }

    const bob = Math.sin(this.flapTime * 4.5) * 0.035;
    ctx.rotate(this.attackState === 'charge_dash' ? 0.06 : bob);

    if (this.sprite && this.sprite.complete && this.sprite.naturalWidth > 0) {
      const fw = this.sprite.naturalWidth / 2;
      const fh = this.sprite.naturalHeight / 2;
      ctx.drawImage(
        this.sprite,
        col * fw, row * fh, fw, fh,
        -this.width / 2, -this.height / 2, this.width, this.height
      );
    }

    ctx.restore();
  }
}
