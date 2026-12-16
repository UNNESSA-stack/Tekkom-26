/**
 * KnightAnimation.js
 * Sistem Animasi Procedural Berbasis Bagian Tubuh (Hierarchical + Secondary Motion Bézier Cape)
 * untuk Karakter Knight Gothic Fantasy (100% Canvas, tanpa sprite eksternal).
 */
class KnightAnimation {
  constructor() {
    this.time = 0;
    this.pose = {
      bodyY: 0,
      bodyTilt: 0,
      headTilt: 0,
      legL: 0,
      legR: 0,
      kneeL: 0,
      kneeR: 0,
      armL: 0,
      armR: 0,
      swordAngle: 0,
      capeLift: 0,
      scaleX: 1,
      scaleY: 1
    };
  }

  lerp(a, b, t) {
    return a + (b - a) * Math.min(1, t);
  }

  update(dt, state) {
    this.time += dt;
    const s = this.time;
    let target = {
      bodyY: 0, bodyTilt: 0, headTilt: 0,
      legL: 0, legR: 0, kneeL: 0, kneeR: 0,
      armL: 0, armR: 0, swordAngle: -0.35,
      capeLift: 0, scaleX: 1, scaleY: 1
    };

    if (state === 'idle') {
      target.bodyY = Math.sin(s * 3.2) * 2.2;
      target.headTilt = Math.sin(s * 3.2 + 0.5) * 0.04;
      target.armL = 0.15 + Math.sin(s * 3.2) * 0.05;
      target.armR = -0.2;
      target.capeLift = Math.sin(s * 2.6) * 4;
    } else if (state === 'run') {
      const cycle = s * 14;
      target.bodyY = Math.abs(Math.sin(cycle)) * -5.5;
      target.bodyTilt = 0.16 + Math.sin(cycle * 2) * 0.03;
      target.headTilt = -0.06;
      target.legL = Math.sin(cycle) * 0.72;
      target.legR = Math.sin(cycle + Math.PI) * 0.72;
      target.kneeL = Math.max(0, -Math.cos(cycle)) * 0.65;
      target.kneeR = Math.max(0, -Math.cos(cycle + Math.PI)) * 0.65;
      target.armL = Math.sin(cycle + Math.PI) * 0.62;
      target.armR = Math.sin(cycle) * 0.45 - 0.25;
      target.swordAngle = -0.55 + Math.sin(cycle) * 0.15;
      target.capeLift = -8 + Math.sin(cycle) * 6;
    } else if (state === 'jump') {
      target.bodyY = -4;
      target.bodyTilt = -0.08;
      target.headTilt = -0.08;
      target.legL = -0.45;
      target.legR = 0.35;
      target.kneeL = 0.65;
      target.kneeR = 0.45;
      target.armL = -0.75;
      target.armR = -0.55;
      target.swordAngle = -0.85;
      target.capeLift = 16;
      target.scaleX = 0.94;
      target.scaleY = 1.07;
    } else if (state === 'fall') {
      target.bodyY = 2;
      target.bodyTilt = 0.12;
      target.headTilt = 0.1;
      target.legL = 0.28;
      target.legR = -0.25;
      target.kneeL = 0.5;
      target.kneeR = 0.65;
      target.armL = -1.1;
      target.armR = -0.85;
      target.swordAngle = -0.2;
      target.capeLift = -26;
    } else if (state === 'land') {
      target.bodyY = 11;
      target.bodyTilt = 0.24;
      target.headTilt = 0.14;
      target.legL = -0.4;
      target.legR = 0.45;
      target.kneeL = 0.85;
      target.kneeR = 0.85;
      target.armL = 0.45;
      target.armR = -0.35;
      target.capeLift = -10;
      target.scaleX = 1.12;
      target.scaleY = 0.86;
    } else if (state === 'slide') {
      target.bodyY = 24;
      target.bodyTilt = -0.62;
      target.headTilt = 0.35;
      target.legL = 1.1;
      target.legR = 0.85;
      target.kneeL = 0.12;
      target.kneeR = 0.55;
      target.armL = -0.85;
      target.armR = 0.35;
      target.swordAngle = 0.45;
      target.capeLift = -18;
      target.scaleX = 1.08;
      target.scaleY = 0.92;
    } else if (state === 'hit') {
      target.bodyY = -3;
      target.bodyTilt = -0.32;
      target.headTilt = -0.22;
      target.legL = -0.25;
      target.legR = 0.35;
      target.armL = -0.9;
      target.armR = -0.8;
      target.capeLift = 14;
    } else if (state === 'dead') {
      target.bodyY = 30;
      target.bodyTilt = -1.45;
      target.headTilt = -0.2;
      target.legL = 0.2;
      target.legR = -0.1;
      target.armL = 0.6;
      target.armR = 0.8;
      target.swordAngle = 0.9;
      target.capeLift = 8;
    }

    const blend = Math.min(1, dt * 16);
    for (const k of Object.keys(this.pose)) {
      this.pose[k] = this.lerp(this.pose[k], target[k], blend);
    }
  }

  drawLeg(ctx, hipX, hipY, hipAngle, kneeAngle, isBack) {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(hipAngle);

    // Paha (armor charcoal)
    ctx.fillStyle = isBack ? '#242936' : '#333a4a';
    ctx.strokeStyle = '#0f1218';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 17, 4);
    ctx.fill();
    ctx.stroke();

    // Lutut & Betis
    ctx.translate(0, 15);
    ctx.rotate(kneeAngle);
    ctx.fillStyle = isBack ? '#475569' : '#64748b';
    ctx.beginPath();
    ctx.roundRect(-4.5, 0, 9, 17, 3);
    ctx.fill();
    ctx.stroke();

    // Sepatu besi
    ctx.fillStyle = isBack ? '#1e293b' : '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(-4, 14, 14, 6, 3);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  draw(ctx, x, y, width, height, hasArtifact, invulnTimer, isDead) {
    const p = this.pose;
    ctx.save();

    if (invulnTimer > 0 && !isDead && Math.floor(invulnTimer * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    const cx = x + width * 0.5;
    const cy = y + height * 0.56 + p.bodyY;

    ctx.translate(cx, cy);
    ctx.scale(p.scaleX, p.scaleY);
    ctx.rotate(p.bodyTilt);

    // 1. Jubah Belakang (Secondary Motion Bézier Curve)
    const wave = Math.sin(this.time * 10) * 6;
    ctx.save();
    ctx.fillStyle = '#1b2230';
    ctx.strokeStyle = '#0c0f17';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.bezierCurveTo(-24, -8 + p.capeLift * 0.4, -38, 6 + p.capeLift + wave, -44, 22 + p.capeLift);
    ctx.bezierCurveTo(-28, 25 + p.capeLift * 0.6, -14, 18, -2, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. Kaki Belakang & Tangan Belakang
    this.drawLeg(ctx, -3, 12, p.legL, p.kneeL, true);

    ctx.save();
    ctx.translate(-5, -10);
    ctx.rotate(p.armL);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0f1218';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-4, 0, 8, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Badan & Armor Silver-Charcoal
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f1218';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-12, -16, 24, 30, 6);
    ctx.fill();
    ctx.stroke();

    // Pelat dada silver
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(-9, -13, 18, 16, 4);
    ctx.fill();

    // Sabuk
    ctx.fillStyle = '#5c4028';
    ctx.fillRect(-12, 6, 24, 5);

    // 4. Kaki Depan
    this.drawLeg(ctx, 3, 12, p.legR, p.kneeR, false);

    // 5. Kepala & Helm Gothic Bertanduk
    ctx.save();
    ctx.translate(1, -20);
    ctx.rotate(p.headTilt);

    // Tanduk melengkung khas Gothic
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f1218';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.quadraticCurveTo(-14, -28, -6, -34);
    ctx.quadraticCurveTo(-5, -24, 1, -15);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, -14);
    ctx.quadraticCurveTo(14, -27, 8, -33);
    ctx.quadraticCurveTo(7, -23, 8, -14);
    ctx.fill();
    ctx.stroke();

    // Helm utama
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(-12, -18, 24, 21, 8);
    ctx.fill();
    ctx.stroke();

    // Visor gelap & mata bersinar halus
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4, -10, 15, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(4, -9, 5, 2.5);
    ctx.restore();

    // 6. Tangan Depan, Pedang, & Artefak Cyan
    ctx.save();
    ctx.translate(5, -10);
    ctx.rotate(p.armR);

    // Bahu pauldron
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f1218';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lengan
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(-4, 2, 8, 20, 4);
    ctx.fill();
    ctx.stroke();

    // Pedang
    ctx.save();
    ctx.translate(2, 20);
    ctx.rotate(p.swordAngle);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-2, -4, 4, 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(4, -5);
    ctx.lineTo(-4, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Artefak Kuno Cyan bercahaya
    if (hasArtifact && !isDead) {
      const pulse = 1 + Math.sin(this.time * 7) * 0.18;
      const g = ctx.createRadialGradient(8, 16, 1, 8, 16, 20 * pulse);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, 'rgba(34, 211, 238, 0.9)');
      g.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(8, 16, 20 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }
}
