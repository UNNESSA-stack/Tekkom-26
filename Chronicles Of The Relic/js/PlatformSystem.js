/**
 * PlatformSystem.js
 * Platform Batu Kuno Gothic Fantasy Terpisah:
 * Bentuk batu tidak beraturan, retakan, lumut, akar menggantung, batu kecil di bawah,
 * dan retakan benturan + debu saat Knight mendarat.
 */
class PlatformSystem {
  constructor() {
    this.platforms = [];
  }

  reset() {
    this.platforms = [];
  }

  addPlatform(cfg) {
    const w = cfg.w;
    const h = cfg.h || 78;
    const seed = Math.random() * 1000;

    // Bentuk bawah batu tidak beraturan (deterministik per platform)
    const lobes = [];
    const steps = Math.max(4, Math.floor(w / 46));
    for (let i = 0; i <= steps; i++) {
      const rx = (i / steps) * w;
      const edgeTaper = (i === 0 || i === steps) ? 0.55 : 1.0;
      const depth = h * edgeTaper * (0.72 + ((Math.sin(seed + i * 2.17) + 1) * 0.5) * 0.42);
      lobes.push({ rx, depth });
    }

    // Lumut di tepi atas
    const moss = [];
    for (let mx = 18; mx < w - 34; mx += 52 + ((Math.sin(seed + mx) + 1) * 18)) {
      moss.push({
        rx: mx,
        mw: 20 + ((Math.cos(seed + mx) + 1) * 10),
        mh: 4 + ((Math.sin(seed * 2 + mx) + 1) * 2.5)
      });
    }

    // Akar & batu kecil menggantung di bawah platform
    const roots = [];
    for (let rx = 32; rx < w - 32; rx += 68 + ((Math.sin(seed + rx * 0.3) + 1) * 24)) {
      roots.push({
        rx,
        len: 16 + ((Math.cos(seed + rx) + 1) * 14),
        curve: Math.sin(seed + rx) * 10
      });
    }

    const hangingStones = [];
    for (let sx = 45; sx < w - 45; sx += 110 + ((Math.cos(seed + sx) + 1) * 35)) {
      hangingStones.push({
        rx: sx,
        offsetY: h + 12 + ((Math.sin(seed + sx) + 1) * 8),
        sw: 12 + ((Math.cos(seed + sx) + 1) * 6),
        sh: 10 + ((Math.sin(seed * 3 + sx) + 1) * 5)
      });
    }

    this.platforms.push({
      x: cfg.x,
      y: cfg.y,
      baseY: cfg.y,
      w,
      h,
      kind: cfg.kind || 'stone_ruin',
      phase: Math.random() * Math.PI * 2,
      seed,
      lobes,
      moss,
      roots,
      hangingStones,
      cracks: []
    });
  }

  addLandingCrack(plat, impactX) {
    if (!plat || plat.cracks.length > 4) return;
    plat.cracks.push({
      relX: Math.max(14, Math.min(plat.w - 14, impactX - plat.x)),
      life: 1.0
    });
  }

  update(dt, speed) {
    for (let i = this.platforms.length - 1; i >= 0; i--) {
      const p = this.platforms[i];
      p.x -= speed * dt;
      p.phase += dt * 2.4;

      for (let c = p.cracks.length - 1; c >= 0; c--) {
        p.cracks[c].life -= dt * 0.45;
        if (p.cracks[c].life <= 0) p.cracks.splice(c, 1);
      }

      if (p.x + p.w < -280) {
        this.platforms.splice(i, 1);
      }
    }
  }

  draw(ctx, time, viewWidth) {
    for (const p of this.platforms) {
      if (p.x + p.w < -60 || p.x > viewWidth + 60) continue;
      ctx.save();

      // 1. Akar menggantung di bawah batu
      ctx.strokeStyle = '#3b2f26';
      ctx.lineWidth = 2;
      for (const r of p.roots) {
        const sway = Math.sin(time * 2.2 + r.rx * 0.05) * 3;
        ctx.beginPath();
        ctx.moveTo(p.x + r.rx, p.y + p.h * 0.65);
        ctx.quadraticCurveTo(
          p.x + r.rx + r.curve + sway * 0.5,
          p.y + p.h * 0.65 + r.len * 0.6,
          p.x + r.rx + sway,
          p.y + p.h * 0.65 + r.len
        );
        ctx.stroke();
      }

      // 2. Batu kecil melayang / menggantung di bawah platform
      for (const hs of p.hangingStones) {
        const bob = Math.sin(time * 2.6 + hs.rx * 0.04) * 3;
        ctx.fillStyle = '#2d2836';
        ctx.strokeStyle = '#14111a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x + hs.rx, p.y + hs.offsetY + bob);
        ctx.lineTo(p.x + hs.rx + hs.sw, p.y + hs.offsetY + 2 + bob);
        ctx.lineTo(p.x + hs.rx + hs.sw * 0.65, p.y + hs.offsetY + hs.sh + bob);
        ctx.lineTo(p.x + hs.rx + hs.sw * 0.2, p.y + hs.offsetY + hs.sh * 0.8 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 3. Badan Platform Batu Tidak Beraturan
      if (p.kind === 'broken_bridge') {
        // Jembatan batu + kayu kuno
        ctx.fillStyle = '#3d2a1e';
        ctx.strokeStyle = '#140e0a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, 22, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#6c4932';
        for (let bx = p.x + 6; bx < p.x + p.w - 16; bx += 24) {
          ctx.fillRect(bx, p.y + 2, 18, 6);
        }
        // Penyangga batu di ujung jembatan
        ctx.fillStyle = '#352f3e';
        ctx.fillRect(p.x + 8, p.y + 18, 22, 42);
        ctx.fillRect(p.x + p.w - 30, p.y + 18, 22, 42);
      } else {
        const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
        grad.addColorStop(0, '#443d4f');
        grad.addColorStop(0.35, '#2c2734');
        grad.addColorStop(1, '#16131c');

        ctx.fillStyle = grad;
        ctx.strokeStyle = '#0f0c14';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p.x + 4, p.y);
        ctx.lineTo(p.x + p.w - 4, p.y);
        ctx.lineTo(p.x + p.w, p.y + 8);
        for (let i = p.lobes.length - 1; i >= 0; i--) {
          ctx.lineTo(p.x + p.lobes[i].rx, p.y + p.lobes[i].depth);
        }
        ctx.lineTo(p.x, p.y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Garis tepi atas terang agar platform gameplay kontras & jelas terbaca
        ctx.fillStyle = '#857a96';
        ctx.fillRect(p.x + 3, p.y, p.w - 6, 5);

        // Tekstur blok batu & retakan permanen
        ctx.strokeStyle = 'rgba(15, 12, 20, 0.55)';
        ctx.lineWidth = 1.6;
        for (let bx = p.x + 36; bx < p.x + p.w - 28; bx += 54) {
          ctx.beginPath();
          ctx.moveTo(bx, p.y + 6);
          ctx.lineTo(bx - 4, p.y + 24);
          ctx.lineTo(bx + 6, p.y + 38);
          ctx.stroke();
        }

        // Lumut Gothic di permukaan batu
        ctx.fillStyle = '#2d5a43';
        for (const m of p.moss) {
          ctx.beginPath();
          ctx.ellipse(p.x + m.rx + m.mw * 0.5, p.y + 3, m.mw * 0.5, m.mh, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Retakan benturan sementara saat Knight mendarat
      for (const c of p.cracks) {
        ctx.strokeStyle = `rgba(210, 230, 250, ${c.life * 0.7})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p.x + c.relX, p.y + 2);
        ctx.lineTo(p.x + c.relX - 9, p.y + 13);
        ctx.moveTo(p.x + c.relX, p.y + 2);
        ctx.lineTo(p.x + c.relX + 10, p.y + 11);
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}
