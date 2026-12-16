/**
 * AutoRunController.js
 * Peningkatan kecepatan yang lambat, bertahap, dan adil (Early -> Mid -> Late Game).
 */
class AutoRunController {
  constructor() {
    this.baseSpeed = 340;
    this.currentSpeed = 340;
    this.speedMultiplier = 1.0;
  }

  reset() {
    this.currentSpeed = this.baseSpeed;
    this.speedMultiplier = 1.0;
  }

  update(distance, isChaseActive) {
    // Progresi kecepatan lambat dan bertahap (1.0x -> maks 1.68x)
    const chaseBoost = isChaseActive ? 1.05 : 1.0;
    const baseProgress = 1 + Math.min(0.60, distance / 1350);
    this.speedMultiplier = Math.min(1.68, baseProgress * chaseBoost);
    this.currentSpeed = this.baseSpeed * this.speedMultiplier;
    return this.currentSpeed;
  }
}

class GravitySystem {
  constructor() {
    this.gravity = 2100;
    this.maxFallSpeed = 1100;
  }

  apply(entity, dt) {
    entity.prevY = entity.y;
    entity.vy = Math.min(this.maxFallSpeed, entity.vy + this.gravity * dt);
    entity.y += entity.vy * dt;
  }
}

class JumpController {
  constructor() {
    this.jumpVelocity = -790;
    this.coyoteDuration = 0.12;
    this.bufferDuration = 0.14;
  }

  requestJump(player) {
    if (player.isDead) return;
    player.jumpBufferTimer = this.bufferDuration;
  }

  update(player, dt, audio) {
    if (player.isGrounded) {
      player.coyoteTimer = this.coyoteDuration;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (player.jumpBufferTimer > 0) {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    }

    // Lompatan tunggal (tanpa double jump)
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0 && !player.isDead) {
      player.vy = this.jumpVelocity;
      player.isGrounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.isSliding = false;
      player.slideTimer = 0;
      audio.playJump();
    }
  }
}

class SlideController {
  constructor() {
    this.duration = 0.62;
  }

  requestSlide(player, audio) {
    if (player.isDead) return;
    if (player.isGrounded && !player.isSliding) {
      player.isSliding = true;
      player.slideTimer = this.duration;
      audio.playSlide();
    } else if (!player.isGrounded) {
      // Fast-fall saat menekan Slide di udara
      player.vy = Math.max(player.vy, 680);
    }
  }

  update(player, dt) {
    if (player.isSliding) {
      player.slideTimer -= dt;
      if (player.slideTimer <= 0) {
        player.isSliding = false;
      }
    }
  }
}

class DistanceScoreSystem {
  constructor() {
    this.distance = 0;
    this.score = 0;
    this.highScore = 0;
    this.bestDistance = 0;
    this.load();
  }

  load() {
    try {
      this.highScore = Number(localStorage.getItem('relic_runner_highscore')) || 0;
      this.bestDistance = Number(localStorage.getItem('relic_runner_bestdist')) || 0;
    } catch (_) {
      this.highScore = 0;
      this.bestDistance = 0;
    }
  }

  reset() {
    this.distance = 0;
    this.score = 0;
  }

  update(speed, speedMult, dt) {
    const deltaMeters = (speed * dt) / 28;
    this.distance += deltaMeters;
    this.score += deltaMeters * 10 * speedMult;
  }

  saveIfBest() {
    let isNew = false;
    const fs = Math.floor(this.score);
    const fd = Math.floor(this.distance);
    if (fs > this.highScore) {
      this.highScore = fs;
      isNew = true;
    }
    if (fd > this.bestDistance) {
      this.bestDistance = fd;
    }
    try {
      localStorage.setItem('relic_runner_highscore', String(this.highScore));
      localStorage.setItem('relic_runner_bestdist', String(this.bestDistance));
    } catch (_) {}
    return isNew;
  }
}
