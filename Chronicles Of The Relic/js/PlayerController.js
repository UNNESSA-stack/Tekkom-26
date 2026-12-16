/**
 * PlayerController.js
 * Knight Auto-Runner: berlari otomatis di posisi X relatif tetap, hanya dikontrol dengan JUMP & SLIDE.
 * Menggunakan 100% animasi procedural KnightAnimation (tanpa sprite sheet eksternal).
 */
class PlayerController {
  constructor(gravitySystem, jumpCtrl, slideCtrl, audio) {
    this.gravity = gravitySystem;
    this.jumpCtrl = jumpCtrl;
    this.slideCtrl = slideCtrl;
    this.audio = audio;
    this.anim = new KnightAnimation();

    this.x = 260;
    this.y = 300;
    this.prevY = 300;
    this.vy = 0;

    this.width = 72;
    this.height = 84;

    this.isGrounded = false;
    this.standingPlatform = null;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.justLanded = false;
    this.landTimer = 0;

    this.isSliding = false;
    this.slideTimer = 0;

    this.hp = 3;
    this.maxHp = 3;
    this.invulnTimer = 0;
    this.hitTimer = 0;
    this.isDead = false;
    this.hasArtifact = true;

    this.state = 'run'; // idle | run | jump | fall | land | slide | hit | dead
    this.runTime = 0;
    this.stepSoundCooldown = 0;
  }

  reset(fixedX, groundY) {
    this.x = fixedX;
    this.y = groundY - this.height;
    this.prevY = this.y;
    this.vy = 0;

    this.isGrounded = true;
    this.standingPlatform = null;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.justLanded = false;
    this.landTimer = 0;
    this.isSliding = false;
    this.slideTimer = 0;

    this.hp = this.maxHp;
    this.invulnTimer = 0;
    this.hitTimer = 0;
    this.isDead = false;
    this.state = 'run';
    this.runTime = 0;
  }

  jump() {
    this.jumpCtrl.requestJump(this);
  }

  slide() {
    this.slideCtrl.requestSlide(this, this.audio);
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

  update(dt, fixedX, platforms) {
    this.x = fixedX;
    this.justLanded = false;

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hitTimer > 0) this.hitTimer -= dt;
    if (this.landTimer > 0) this.landTimer -= dt;
    if (this.stepSoundCooldown > 0) this.stepSoundCooldown -= dt;

    if (!this.isDead) {
      this.slideCtrl.update(this, dt);
      this.jumpCtrl.update(this, dt, this.audio);
    }

    this.gravity.apply(this, dt);
    PlatformCollision.resolvePlatforms(this, platforms);

    if (this.justLanded) this.audio.playFootstep();

    if (this.isDead) {
      this.state = 'dead';
    } else if (this.hitTimer > 0) {
      this.state = 'hit';
    } else if (!this.isGrounded) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
    } else if (this.isSliding) {
      this.state = 'slide';
    } else if (this.landTimer > 0) {
      this.state = 'land';
    } else {
      this.state = 'run';
      this.runTime += dt;
      if (Math.sin(this.runTime * 16) > 0.92 && this.stepSoundCooldown <= 0) {
        this.audio.playFootstep();
        this.stepSoundCooldown = 0.18;
      }
    }

    this.anim.update(dt, this.state);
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
    if (this.isGrounded) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(this.x + this.width * 0.5, this.y + this.height + 1, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    this.anim.draw(
      ctx,
      this.x,
      this.y,
      this.width,
      this.height,
      this.hasArtifact,
      this.invulnTimer,
      this.isDead
    );
  }
}
