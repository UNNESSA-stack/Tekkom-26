/**
 * PhysicsSystem.js
 * Sistem fisika 2D platformer: Gravity, Jump Velocity, Coyote Time, Jump Buffering,
 * Horizontal Acceleration/Friction, serta deteksi Landing & Falling.
 */
class PhysicsSystem {
  constructor() {
    this.gravity = 1980;
    this.maxFallSpeed = 1050;
    this.jumpVelocity = -760;
    this.moveSpeed = 320;
    this.groundAccel = 2400;
    this.airAccel = 1600;
    this.friction = 2200;

    this.coyoteDuration = 0.12;
    this.jumpBufferDuration = 0.13;
  }

  updateEntity(entity, dt, input) {
    entity.prevX = entity.x;
    entity.prevY = entity.y;
    entity.justLanded = false;

    // Coyote time & Jump buffer timers
    if (entity.isGrounded) {
      entity.coyoteTimer = this.coyoteDuration;
    } else {
      entity.coyoteTimer = Math.max(0, entity.coyoteTimer - dt);
    }

    if (entity.jumpBufferTimer > 0) {
      entity.jumpBufferTimer = Math.max(0, entity.jumpBufferTimer - dt);
    }

    // Horizontal movement
    const accel = entity.isGrounded ? this.groundAccel : this.airAccel;
    let dir = 0;
    if (input.left) dir -= 1;
    if (input.right) dir += 1;

    if (dir !== 0) {
      entity.facing = dir;
      const targetVx = dir * (entity.isSliding ? this.moveSpeed * 1.18 : this.moveSpeed);
      if (entity.vx < targetVx) {
        entity.vx = Math.min(targetVx, entity.vx + accel * dt);
      } else if (entity.vx > targetVx) {
        entity.vx = Math.max(targetVx, entity.vx - accel * dt);
      }
    } else {
      // Friction
      const decel = entity.isGrounded ? this.friction : this.friction * 0.45;
      if (entity.vx > 0) entity.vx = Math.max(0, entity.vx - decel * dt);
      else if (entity.vx < 0) entity.vx = Math.min(0, entity.vx + decel * dt);
    }

    // Eksekusi Jump jika jumpBuffer aktif & masih dalam coyoteTime
    if (entity.jumpBufferTimer > 0 && entity.coyoteTimer > 0 && !entity.isDead) {
      entity.vy = this.jumpVelocity;
      entity.isGrounded = false;
      entity.coyoteTimer = 0;
      entity.jumpBufferTimer = 0;
      entity.isSliding = false;
      entity.didJump = true;
    } else {
      entity.didJump = false;
    }

    // Gravity
    entity.vy = Math.min(this.maxFallSpeed, entity.vy + this.gravity * dt);

    // Integrasi posisi
    entity.x += entity.vx * dt;
    entity.y += entity.vy * dt;
  }
}
