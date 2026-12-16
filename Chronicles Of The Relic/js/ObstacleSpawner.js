/**
 * ObstacleSpawner.js
 * 100% Procedural Canvas Art untuk seluruh rintangan Ground & Overhead (tanpa sprite sheet eksternal).
 * Mendukung deterministic spawning untuk Pattern A–E dengan hitbox yang adil.
 */
class ObstacleSpawner {
  constructor() {
    this.obstacles = [];
  }

  reset() {
    this.obstacles = [];
  }

  spawnGroundObstacle(x, platformY, forcedType = null) {
    const groundTypes = ['spikes', 'ruins_rock', 'fallen_log', 'broken_cart', 'fire_wall', 'ruined_pillar'];
    const type = forcedType || groundTypes[Math.floor(Math.random() * groundTypes.length)];
    const ob = { category: 'ground', type, x, y: platformY, w: 60, h: 48, hit: false, animTime: 0 };

    if (type === 'fallen_log') { ob.w = 72; ob.h = 38; }
    else if (type === 'ruins_rock') { ob.w = 54; ob.h = 44; }
    else if (type === 'spikes') { ob.w = 64; ob.h = 36; }
    else if (type === 'broken_cart') { ob.w = 72; ob.h = 46; }
    else if (type === 'fire_wall') { ob.w = 50; ob.h = 48; }
    else if (type === 'ruined_pillar') { ob.w = 48; ob.h = 52; }

    ob.y = platformY - ob.h + 2;
    this.obstacles.push(ob);
    return ob;
  }

  spawnOverheadObstacle(x, platformY, forcedType = null) {
    const overTypes = ['hanging_pillar', 'tree_branch', 'low_gate', 'ceiling_trap'];
    const type = forcedType || overTypes[Math.floor(Math.random() * overTypes.length)];
    const ob = {
      category: 'overhead',
      type,
      x,
      y: platformY - 130,
      w: 74,
      h: 70,
      hit: false,
      animTime: 0
    };
    this.obstacles.push(ob);
    return ob;
  }

  spawnOnPlatform(x, platformY) {
    if (Math.random() < 0.36) return this.spawnOverheadObstacle(x, platformY);
    return this.spawnGroundObstacle(x, platformY);
  }

  update(dt, speed) {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      this.obstacles[i].x -= speed * dt;
      this.obstacles[i].animTime += dt;
      if (this.obstacles[i].x + this.obstacles[i].w < -160) {
        this.obstacles.splice(i, 1);
      }
    }
  }

  getHitbox(ob) {
    if (ob.category === 'overhead') {
      return { x: ob.x + 12, y: ob.y, w: ob.w - 24, h: ob.h - 6 };
    }
    return {
      x: ob.x + ob.w * 0.22,
      y: ob.y + ob.h * 0.22,
      w: Math.max(14, ob.w * 0.56),
      h: Math.max(14, ob.h * 0.72)
    };
  }

  draw(ctx, viewWidth) {
    for (const ob of this.obstacles) {
      if (ob.x + ob.w < -40 || ob.x > viewWidth + 40) continue;
      ctx.save();

      if (ob.category === 'overhead') {
        const sway = ob.type === 'tree_branch' ? Math.sin(ob.animTime * 4) * 3 : 0;
        ctx.fillStyle = ob.type === 'tree_branch' ? '#36271e' : '#2b2633';
        ctx.fillRect(ob.x + sway, ob.y - 160, ob.w, ob.h + 160);
        ctx.fillStyle = ob.type === 'ceiling_trap' ? '#991b1b' : '#574e63';
        ctx.fillRect(ob.x - 4 + sway, ob.y + ob.h - 10, ob.w + 8, 10);

        if (ob.type === 'ceiling_trap') {
          ctx.fillStyle = '#cbd5e1';
          for (let sx = ob.x + 6; sx < ob.x + ob.w - 8; sx += 16) {
            ctx.beginPath();
            ctx.moveTo(sx, ob.y + ob.h);
            ctx.lineTo(sx + 7, ob.y + ob.h + 12);
            ctx.lineTo(sx + 14, ob.y + ob.h);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⬇ SLIDE', ob.x + ob.w / 2, ob.y + ob.h + 24);
      } else if (ob.type === 'spikes') {
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        const count = 4;
        const sw = ob.w / count;
        for (let i = 0; i < count; i++) {
          ctx.beginPath();
          ctx.moveTo(ob.x + i * sw, ob.y + ob.h);
          ctx.lineTo(ob.x + i * sw + sw * 0.5, ob.y);
          ctx.lineTo(ob.x + (i + 1) * sw, ob.y + ob.h);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (ob.type === 'fire_wall') {
        for (let f = 0; f < 4; f++) {
          const fx = ob.x + 8 + f * 12;
          const fh = ob.h * (0.7 + Math.sin(ob.animTime * 14 + f) * 0.25);
          const grad = ctx.createLinearGradient(fx, ob.y + ob.h - fh, fx, ob.y + ob.h);
          grad.addColorStop(0, '#fde047');
          grad.addColorStop(0.5, '#f97316');
          grad.addColorStop(1, '#991b1b');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(fx - 7, ob.y + ob.h);
          ctx.quadraticCurveTo(fx, ob.y + ob.h - fh, fx + 7, ob.y + ob.h);
          ctx.fill();
        }
      } else if (ob.type === 'fallen_log') {
        ctx.fillStyle = '#4a3222';
        ctx.strokeStyle = '#1c120c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ob.x, ob.y + 8, ob.w, ob.h - 8, 8);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#474152';
        ctx.strokeStyle = '#14111a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#6b627a';
        ctx.fillRect(ob.x + 6, ob.y + 6, ob.w - 12, 6);
      }

      ctx.restore();
    }
  }
}
