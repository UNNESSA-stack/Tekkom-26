/**
 * CameraController.js
 * Kamera Side-Scrolling 2D dengan smooth lerp X/Y agar mengikuti ketinggian dan posisi Knight.
 */
class CameraController {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.maxXReached = 0;
  }

  reset(playerX, playerY, viewWidth, viewHeight) {
    this.x = Math.max(0, playerX - viewWidth * 0.36);
    this.y = playerY - viewHeight * 0.56;
    this.maxXReached = this.x;
  }

  update(dt, player, viewWidth, viewHeight) {
    // Target X: tempatkan player sekitar 36% dari kiri layar, izinkan backtrack terbatas
    const desiredX = player.x - viewWidth * 0.36;
    const minCamX = Math.max(0, this.maxXReached - viewWidth * 0.35);
    const clampedTargetX = Math.max(minCamX, desiredX);

    this.x += (clampedTargetX - this.x) * Math.min(1, dt * 6.5);
    if (this.x > this.maxXReached) this.maxXReached = this.x;

    // Target Y: ikuti ketinggian platform secara halus
    const desiredY = player.y - viewHeight * 0.58;
    const clampedY = Math.max(-220, Math.min(180, desiredY));
    this.y += (clampedY - this.y) * Math.min(1, dt * 4.5);
  }
}
