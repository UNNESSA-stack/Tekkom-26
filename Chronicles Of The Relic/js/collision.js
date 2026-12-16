/**
 * Collision Detection & Fairness Utilities
 */
const Collision = {
  /**
   * Axis-Aligned Bounding Box (AABB) overlap check.
   */
  rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  },

  /**
   * Mengecek apakah Knight jatuh ke dalam lubang (pit).
   */
  checkPitFall(playerBox, pitObstacle, groundY) {
    const centerX = playerBox.x + playerBox.w * 0.5;
    const overPit = centerX > pitObstacle.x + 10 && centerX < pitObstacle.x + pitObstacle.w - 10;
    const onOrBelowGround = playerBox.y + playerBox.h >= groundY - 4;
    return overPit && onOrBelowGround;
  }
};
