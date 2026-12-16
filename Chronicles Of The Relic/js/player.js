/**
 * Player (Gothic Knight) dengan Armor Silver-Charcoal, Helm Unik, & Artefak Cyan
 */
class Player {
  constructor(gothicSpriteImg, audio) {
    this.sprite = gothicSpriteImg;
    this.audio = audio;

    this.baseX = 220;
    this.x = this.baseX;
    this.y = 0;
    this.groundY = 400;

    this.width = 76;
    this.height = 88;
    this.vy = 0;
    this.gravity = 2150;
    this.jumpForce = -790;

    this.isGrounded = true;
    this.isSliding = false;
    this.slideTimer = 0;
    this.slideDuration = 0.62;
    this.landTimer = 0;

    this.hp = 3;
    this.maxHp = 3;
    this.invulnTimer = 0;
    this.hitTimer = 0;
    this.isDead = false;
    this.hasArtifact = true;

    this.state = 'run'; // idle, run, jump, fall, land, slide, hit, dead
    this.runTime = 0;
    this.stepSoundCooldown = 0;

    this.moveLeft = false;
    this.moveRight = false;
    this.offsetX = 0;
    this.justLanded = false;
  }

  reset(groundY, baseX) {
    this.groundY = groundY;
    this.baseX = baseX;
    this.x = baseX;
    this.offsetX = 0;
    this.y = groundY - this.height;
    this.vy = 0;
    this.isGrounded = true;
    this.isSliding = false;
    this.slideTimer = 0;
    this.landTimer = 0;
    this.hp = this.maxHp;
    this.invulnTimer = 0;
    this.hitTimer = 0;
    this.isDead = false;
    this.state = 'run';
    this.runTime = 0;
    this.justLanded = false;
  }

  jump() {
    if (this.isDead) return false;
    if (this.isGrounded) {
      this.vy = this.jumpForce;
      this.isGrounded = false;
      this.isSliding = false;
      this.slideTimer = 0;
      this.landTimer = 0;
      this.state = 'jump';
      this.audio.playJump();
      return true;
    }
    return false;
  }

  slide() {
    if (this.isDead) return false;
    if (this.isGrounded && !this.isSliding) {
      this.isSliding = true;
      this.slideTimer = this.slideDuration;
      this.state = 'slide';
      this.audio.playSlide();
      return true;
    } else if (!this.isGrounded) {
      this.vy = Math.max(this.vy, 650);
      return true;
    }
    return false;
  }

  takeDamage() {
    if (this.invulnTimer > 0 || this.isDead) return false;
    this.hp = Math.max(0, this.hp - 1);
    this.invulnTimer = 1.35;
    this.hitTimer = 0.35;
    this.audio.playHit();
    if (this.hp <= 0) {
      this.die();
    } else {
      this.state = 'hit';
    }
    return true;
  }

  die() {
    this.isDead = true;
    this.isSliding = false;
    this.state = 'dead';
  }

  update(dt, groundY, baseX) {
    this.groundY = groundY;
    this.baseX = baseX;
    this.justLanded = false;

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hitTimer > 0) this.hitTimer -= dt;
    if (this.landTimer > 0) this.landTimer -= dt;
    if (this.stepSoundCooldown > 0) this.stepSoundCooldown -= dt;

    if (this.isDead) {
      this.vy += this.gravity * dt;
      this.y = Math.min(this.groundY - this.height, this.y + this.vy * dt);
      return;
    }

    if (this.moveLeft) this.offsetX -= 200 * dt;
    if (this.moveRight) this.offsetX += 200 * dt;
    this.offsetX = Math.max(-75, Math.min(100, this.offsetX));
    this.x = this.baseX + this.offsetX;

    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.isSliding = false;
    }

    if (!this.isGrounded) {
      this.vy += this.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= this.groundY - this.height) {
        this.y = this.groundY - this.height;
        this.vy = 0;
        this.isGrounded = true;
        this.landTimer = 0.12;
        this.justLanded = true;
        this.audio.playFootstep();
      }
    } else {
      this.y = this.groundY - this.height;
    }

    if (this.hitTimer > 0) this.state = 'hit';
    else if (!this.isGrounded) this.state = this.vy < 0 ? 'jump' : 'fall';
    else if (this.isSliding) this.state = 'slide';
    else if (this.landTimer > 0) this.state = 'land';
    else this.state = 'run';

    if (this.state === 'run') {
      this.runTime += dt;
      if (Math.sin(this.runTime * 16) > 0.92 && this.stepSoundCooldown <= 0) {
        this.audio.playFootstep();
        this.stepSoundCooldown = 0.18;
      }
    }
  }

  getHitbox() {
    if (this.isSliding) {
      return {
        x: this.x + 14,
        y: this.y + this.height * 0.52,
        w: this.width - 22,
        h: this.height * 0.45
      };
    }
    return {
      x: this.x + 20,
      y: this.y + 14,
      w: this.width - 38,
      h: this.height - 18
    };
  }

  draw(ctx, time) {
    ctx.save();
    if (this.invulnTimer > 0 && !this.isDead && Math.floor(this.invulnTimer * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Bayangan di tanah
    const groundDist = Math.max(0, this.groundY - (this.y + this.height));
    const shadowScale = Math.max(0.35, 1 - groundDist / 260);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(
      this.x + this.width * 0.5,
      this.groundY + 2,
      26 * shadowScale,
      7 * shadowScale,
      0, 0, Math.PI * 2
    );
    ctx.fill();

    // Cahaya Artefak Cyan
    if (this.hasArtifact && !this.isDead) {
      const orbX = this.x + this.width * 0.72;
      const orbY = this.isSliding ? this.y + this.height * 0.62 : this.y + this.height * 0.44;
      const pulse = 1 + Math.sin(time * 7) * 0.18;
      const grad = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, 28 * pulse);
      grad.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
      grad.addColorStop(0.45, 'rgba(34, 211, 238, 0.45)');
      grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 28 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    ctx.translate(cx, cy);

    // Animasi bobbing & squash/stretch natural
    if (this.state === 'run') {
      const bob = Math.abs(Math.sin(this.runTime * 14)) * -4;
      ctx.translate(0, bob);
      ctx.rotate(Math.sin(this.runTime * 14) * 0.04);
    } else if (this.state === 'land') {
      ctx.scale(1.08, 0.92);
    } else if (this.state === 'jump') {
      ctx.scale(0.95, 1.05);
    } else if (this.state === 'dead') {
      ctx.translate(0, 24);
      ctx.rotate(-1.35);
      ctx.globalAlpha = 0.75;
    }

    // 2x2 gothic_knight_sheet.png:
    // [0,0] Run | [1,0] Jump/Fall | [0,1] Slide | [1,1] Hit/Death
    let col = 0;
    let row = 0;
    if (this.state === 'jump' || this.state === 'fall') {
      col = 1; row = 0;
    } else if (this.state === 'slide' || this.state === 'land') {
      col = 0; row = 1;
    } else if (this.state === 'hit' || this.state === 'dead') {
      col = 1; row = 1;
    }

    if (this.sprite && this.sprite.complete && this.sprite.naturalWidth > 0) {
      const fw = this.sprite.naturalWidth / 2;
      const fh = this.sprite.naturalHeight / 2;
      ctx.drawImage(
        this.sprite,
        col * fw, row * fh, fw, fh,
        -this.width / 2 - 12, -this.height / 2 - 10,
        this.width + 24, this.height + 18
      );
    }

    ctx.restore();
  }
}
