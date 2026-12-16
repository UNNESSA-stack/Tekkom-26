/**
 * CollisionSystem.js
 * Resolusi tabrakan platform (landing dari atas, solid side/bottom untuk static wall)
 * serta deteksi tabrakan AABB untuk rintangan dan serangan naga.
 */
class CollisionSystem {
  static rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  /**
   * Memeriksa dan menyelesaikan pendaratan Knight di atas platform.
   * Mendukung platform solid maupun one-way floating/moving/temporary platforms.
   */
  static resolvePlatforms(player, platforms) {
    const wasGrounded = player.isGrounded;
    player.isGrounded = false;
    player.standingPlatform = null;

    const footLeft = player.x + 18;
    const footRight = player.x + player.width - 18;
    const prevBottom = player.prevY + player.height;
    const currBottom = player.y + player.height;

    for (const plat of platforms) {
      if (plat.collapsed) continue;

      // Drop-through untuk floating/temporary platform saat menekan Down
      if (plat.oneWay && player.dropThroughTimer > 0) continue;

      const overlapX = footRight > plat.x + 4 && footLeft < plat.x + plat.w - 4;
      if (!overlapX) continue;

      // Mendarat di atas platform (swept check agar tidak menembus platform)
      const tolerance = 10;
      if (player.vy >= 0 && prevBottom <= plat.prevY + tolerance && currBottom >= plat.y) {
        player.y = plat.y - player.height;
        player.vy = 0;
        player.isGrounded = true;
        player.standingPlatform = plat;

        if (!wasGrounded) {
          player.justLanded = true;
          player.landTimer = 0.13;
        }

        // Ikuti pergerakan platform jika Moving Platform
        if (plat.dx) player.x += plat.dx;
        if (plat.dy) player.y += plat.dy;

        // Picu timer runtuh jika Temporary Platform
        if (plat.type === 'temporary' && !plat.triggered) {
          plat.triggered = true;
          plat.collapseTimer = 0.65;
        }
        break;
      }

      // Solid collision dari samping/bawah untuk platform tebal (static/castle)
      if (!plat.oneWay && plat.h >= 48) {
        const box = { x: player.x + 16, y: player.y + 10, w: player.width - 32, h: player.height - 14 };
        if (CollisionSystem.rectsOverlap(box, plat)) {
          // Dorong keluar dari samping
          const prevRight = player.prevX + player.width - 16;
          const prevLeft = player.prevX + 16;
          if (prevRight <= plat.x + 6) {
            player.x = plat.x - (player.width - 16);
            player.vx = Math.min(0, player.vx);
          } else if (prevLeft >= plat.x + plat.w - 6) {
            player.x = plat.x + plat.w - 16;
            player.vx = Math.max(0, player.vx);
          }
        }
      }
    }
  }
}

// Alias kompatibilitas untuk modul lain
const Collision = CollisionSystem;
