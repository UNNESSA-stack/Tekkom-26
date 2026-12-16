/**
 * ObstacleManager: Rintangan di atas platform dalam koordinat dunia 2D Platformer
 */
class ObstacleManager {
  constructor(obstaclesSpriteImg) {
    this.sprite = obstaclesSpriteImg;
    this.obstacles = [];
  }

  reset() {
    this.obstacles = [];
  }

  spawnOnPlatform(worldX, platformY) {
    const types = ['fallen_log', 'ruins_rock', 'spikes', 'broken_cart', 'fire_wall', 'ruined_pillar'];
    const type = types[Math.floor(Math.random() * types.length)];

    let ob = { type, x: worldX, y: platformY, w: 64, h: 54, hit: false, animTime: 0 };
    if (type === 'fallen_log') {
      ob.w = 80; ob.h = 50; ob.y = platformY - ob.h + 4;
    } else if (type === 'ruins_rock') {
      ob.w = 64; ob.h = 58; ob.y = platformY - ob.h + 4;
    } else if (type === 'spikes') {
      ob.w = 72; ob.h = 46; ob.y = platformY - ob.h + 4;
    } else if (type === 'broken_cart') {
      ob.w = 88; ob.h = 62; ob.y = platformY - ob.h + 4;
    } else if (type === 'fire_wall') {
      ob.w = 66; ob.h = 64; ob.y = platformY - ob.h + 4;
    } else if (type === 'ruined_pillar') {
      ob.w = 64; ob.h = 68; ob.y = platformY - ob.h + 4;
    }
    this.obstacles.push(ob);
  }

  update(dt, cameraX) {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      this.obstacles[i].animTime += dt;
      if (this.obstacles[i].x + this.obstacles[i].w < cameraX - 500) {
        this.obstacles.splice(i, 1);
      }
    }
  }

  getHitbox(ob) {
    return {
      x: ob.x + ob.w * 0.22,
      y: ob.y + ob.h * 0.22,
      w: Math.max(16, ob.w * 0.56),
      h: Math.max(16, ob.h * 0.7)
    };
  }

  draw(ctx, cameraX, viewWidth) {
    const sheetReady = this.sprite && this.sprite.complete && this.sprite.naturalWidth > 0;
    const cellMap = {
      fallen_log: [0, 0],
      ruins_rock: [1, 0],
      spikes: [2, 0],
      broken_cart: [0, 1],
      fire_wall: [1, 1],
      ruined_pillar: [2, 1]
    };

    for (const ob of this.obstacles) {
      if (ob.x + ob.w < cameraX - 60 || ob.x > cameraX + viewWidth + 60) continue;
      if (!sheetReady || !cellMap[ob.type]) continue;

      const [col, row] = cellMap[ob.type];
      const fw = this.sprite.naturalWidth / 3;
      const fh = this.sprite.naturalHeight / 2;

      ctx.save();
      ctx.drawImage(this.sprite, col * fw, row * fh, fw, fh, ob.x, ob.y, ob.w, ob.h);
      ctx.restore();
    }
  }
}
