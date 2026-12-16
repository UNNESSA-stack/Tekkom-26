/**
 * PlatformCollision.js
 * Resolusi tabrakan platform untuk Auto-Runner (landing akurat dari atas + step-up aman).
 */
class PlatformCollision {
  static rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  static resolvePlatforms(player, platforms) {
    const wasGrounded = player.isGrounded;
    player.isGrounded = false;
    player.standingPlatform = null;

    const footLeft = player.x + 18;
    const footRight = player.x + player.width - 18;
    const prevBottom = player.prevY + player.height;
    const currBottom = player.y + player.height;

    for (const plat of platforms) {
      const overlapX = footRight > plat.x + 4 && footLeft < plat.x + plat.w - 4;
      if (!overlapX) continue;

      if (player.vy >= 0 && prevBottom <= plat.y + 14 && currBottom >= plat.y) {
        player.y = plat.y - player.height;
        player.vy = 0;
        player.isGrounded = true;
        player.standingPlatform = plat;
        if (!wasGrounded) {
          player.justLanded = true;
          player.landTimer = 0.12;
        }
        break;
      }
    }
  }
}

const CollisionSystem = PlatformCollision;
const Collision = PlatformCollision;
