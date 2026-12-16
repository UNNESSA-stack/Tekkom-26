/**
 * DragonAnimation.js
 * Sistem Animasi Skeletal / Hierarchical Procedural untuk Naga Gothic Fantasy:
 * Mendukung orientasi kiri ('left') & kanan ('right'), mode patung batu diam total (frozen),
 * retakan bercahaya merah bertahap (crackProgress), dan transisi kebangkitan bertahap.
 */
class DragonAnimation {
  constructor() {
    this.time = 0;
    this.headAngle = 0;
    this.eyeIntensity = 0.5;
    this.jawOpen = 0.08;
    this.wingPhase = 0;
    this.chestGlow = 0;
  }

  lerpColor(hexA, hexB, t) {
    const k = Math.max(0, Math.min(1, t));
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) * (1 - k) + ((b >> 16) & 255) * k);
    const g = Math.round(((a >> 8) & 255) * (1 - k) + ((b >> 8) & 255) * k);
    const bl = Math.round((a & 255) * (1 - k) + (b & 255) * k);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  update(dt, state, dragonX, dragonY, playerX, playerY) {
    if (state === 'DORMANT') return;

    this.time += dt;

    const dx = Math.max(80, playerX - dragonX);
    const dy = playerY - dragonY;
    const desiredHead = Math.max(-0.22, Math.min(0.24, Math.atan2(dy, dx) * 0.45));
    this.headAngle += (desiredHead - this.headAngle) * Math.min(1, dt * 5);

    const wingSpeed = state === 'ATTACK' ? 8.5 : (state === 'WARNING' ? 6.5 : 4.2);
    this.wingPhase += wingSpeed * dt;

    const targetEye = (state === 'WARNING' || state === 'ATTACK') ? 1.0 : 0.48;
    const targetJaw = state === 'WARNING' ? 0.35 : (state === 'ATTACK' ? 0.65 : 0.06);
    const targetGlow = (state === 'WARNING' || state === 'ATTACK') ? 1.0 : 0.0;

    this.eyeIntensity += (targetEye - this.eyeIntensity) * Math.min(1, dt * 6);
    this.jawOpen += (targetJaw - this.jawOpen) * Math.min(1, dt * 8);
    this.chestGlow += (targetGlow - this.chestGlow) * Math.min(1, dt * 5);
  }

  drawWing(ctx, flapAngle, isBackWing, isCharge, stoneFactor) {
    ctx.save();
    ctx.translate(isBackWing ? 12 : -4, -18);
    const ang = isCharge ? -0.95 : flapAngle;
    ctx.rotate(ang);

    const membraneCol = this.lerpColor(isBackWing ? '#29222c' : '#3a2d36', isBackWing ? '#3d3a45' : '#4a4652', stoneFactor);
    const boneCol = this.lerpColor('#524b5c', '#5d5966', stoneFactor);
    const outlineCol = this.lerpColor('#0e0b12', '#26232c', stoneFactor);

    // Membran sayap Bézier
    ctx.fillStyle = membraneCol;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-45, -72, -105, -52);
    ctx.quadraticCurveTo(-82, -20, -90, 8);
    ctx.quadraticCurveTo(-55, -8, -44, 16);
    ctx.quadraticCurveTo(-22, 0, 0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tulang sayap
    ctx.strokeStyle = boneCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-98, -48);
    ctx.moveTo(-42, -22);
    ctx.lineTo(-85, 4);
    ctx.stroke();

    ctx.restore();
  }

  drawCracks(ctx, crackProgress) {
    if (crackProgress <= 0.01) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawCrackPath = (pts, threshold, maxAlpha = 0.95) => {
      if (crackProgress < threshold) return;
      const localP = Math.min(1, (crackProgress - threshold) / 0.3);
      const count = Math.max(1, Math.floor(localP * (pts.length - 1)));

      // Cahaya merah dari balik retakan
      ctx.strokeStyle = `rgba(255, 42, 72, ${localP * maxAlpha * 0.55})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= count; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();

      // Garis retakan tajam
      ctx.strokeStyle = `rgba(255, 110, 110, ${localP * maxAlpha})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= count; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    };

    // 1. Retakan dimulai dari tubuh (0.0 -> 0.45)
    drawCrackPath([[-14, -10], [-2, -2], [8, 8], [20, 2], [28, -4]], 0.02);
    drawCrackPath([[4, -18], [0, -4], [-10, 10], [-18, 18]], 0.14);

    // 2. Menyebar ke leher & kepala (0.38 -> 0.72)
    drawCrackPath([[26, -6], [38, -14], [52, -22], [66, -24]], 0.36);
    drawCrackPath([[54, -22], [60, -14], [72, -16]], 0.50);

    // 3. Menyebar ke sayap (0.62 -> 1.0)
    drawCrackPath([[-4, -18], [-22, -32], [-44, -40], [-68, -46]], 0.62);
    drawCrackPath([[-18, -28], [-34, -16], [-50, -10]], 0.74);

    ctx.restore();
  }

  draw(ctx, x, y, width, height, state, attackType, options = {}) {
    const facing = options.facing || 'right';
    const frozen = Boolean(options.frozen);
    const stoneFactor = typeof options.stoneFactor === 'number' ? options.stoneFactor : 0;
    const crackProgress = typeof options.crackProgress === 'number' ? options.crackProgress : 0;

    const cx = x + width * 0.48;
    const cy = y + height * 0.54;
    const isCharge = !frozen && state === 'ATTACK' && attackType === 'charge';

    const headAng = typeof options.headAngleOverride === 'number'
      ? options.headAngleOverride
      : (frozen ? 0 : this.headAngle);
    const jawOp = typeof options.jawOpenOverride === 'number'
      ? options.jawOpenOverride
      : (frozen ? 0 : this.jawOpen);
    const eyeInt = typeof options.eyeIntensityOverride === 'number'
      ? options.eyeIntensityOverride
      : (frozen ? 0 : this.eyeIntensity);
    const chestGl = typeof options.chestGlowOverride === 'number'
      ? options.chestGlowOverride
      : (frozen ? 0 : this.chestGlow);

    ctx.save();
    ctx.translate(cx, cy);
    if (facing === 'left') {
      ctx.scale(-1, 1);
    }

    const bodyBob = frozen ? 0 : (typeof options.bodyBobOverride === 'number' ? options.bodyBobOverride : Math.sin(this.wingPhase) * 6);
    const bodyRot = frozen ? 0 : (isCharge ? 0.14 : Math.sin(this.time * 2.5) * 0.04);
    ctx.translate(0, bodyBob);
    ctx.rotate(bodyRot);

    let flap = -0.95; // Terlipat rapat (pose patung batu)
    if (!frozen) {
      const activeFlap = Math.sin(this.wingPhase) * 0.55 - 0.25;
      if (typeof options.wingOpen === 'number') {
        const openK = Math.max(0, Math.min(1, options.wingOpen));
        flap = -0.95 * (1 - openK) + activeFlap * openK;
      } else {
        flap = activeFlap;
      }
    }

    const outlineCol = this.lerpColor('#0e0b12', '#26232c', stoneFactor);
    const tailCol = this.lerpColor('#1e1b24', '#3b3744', stoneFactor);
    const legCol = this.lerpColor('#25212b', '#413d4a', stoneFactor);
    const bodyCol = this.lerpColor('#2b2733', '#494553', stoneFactor);
    const neckCol = this.lerpColor('#2d2836', '#4c4856', stoneFactor);
    const hornCol = this.lerpColor('#4b4554', '#635e6e', stoneFactor);
    const upperJawCol = this.lerpColor('#332d3d', '#504c5a', stoneFactor);
    const lowerJawCol = this.lerpColor('#241f2b', '#3f3b47', stoneFactor);

    // 1. Sayap Belakang
    this.drawWing(ctx, flap * 0.85, true, isCharge, stoneFactor);

    // 2. Ekor Bersegmen (diam kaku saat frozen)
    ctx.save();
    ctx.strokeStyle = tailCol;
    ctx.lineCap = 'round';
    let tx = -28;
    let ty = 6;
    for (let i = 0; i < 4; i++) {
      const nx = tx - 24;
      const wave = frozen ? 2 : Math.sin(this.time * 5 - i * 0.9) * (6 + i * 2);
      const ny = ty + wave;
      ctx.lineWidth = 14 - i * 2.8;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      tx = nx; ty = ny;
    }
    ctx.restore();

    // 3. Kaki Naga
    ctx.fillStyle = legCol;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-22, 12, 14, 24, 5);
    ctx.roundRect(12, 10, 12, 22, 5);
    ctx.fill();
    ctx.stroke();

    // 4. Tubuh & Sisik
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 24, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cahaya energi di dada saat Awakening / Fire Breath / Warning
    if (chestGl > 0.05) {
      const cg = ctx.createRadialGradient(22, 4, 2, 22, 4, 30);
      cg.addColorStop(0, `rgba(255, 80, 50, ${0.75 * chestGl})`);
      cg.addColorStop(1, 'rgba(220, 20, 60, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(22, 4, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Leher & Kepala + Rahang + Tanduk + Mata
    ctx.save();
    ctx.translate(32, -8);
    ctx.rotate(headAng);

    // Leher
    ctx.fillStyle = neckCol;
    ctx.strokeStyle = outlineCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.quadraticCurveTo(16, 4, 26, -12);
    ctx.lineTo(14, -22);
    ctx.quadraticCurveTo(2, -6, -10, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Kepala
    ctx.translate(26, -16);

    // Tanduk panjang
    ctx.fillStyle = hornCol;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.quadraticCurveTo(-24, -28, -32, -24);
    ctx.quadraticCurveTo(-18, -14, -10, -4);
    ctx.fill();
    ctx.stroke();

    // Rahang Atas
    ctx.fillStyle = upperJawCol;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(28, -4);
    ctx.lineTo(24, 4);
    ctx.lineTo(-8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rahang Bawah (Articulated Jaw)
    ctx.save();
    ctx.translate(0, 3);
    ctx.rotate(jawOp);
    ctx.fillStyle = lowerJawCol;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(22, 2);
    ctx.lineTo(18, 9);
    ctx.lineTo(-4, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Cahaya mulut saat terbuka
    if (!frozen && jawOp > 0.25) {
      const mg = ctx.createRadialGradient(14, 4, 1, 14, 4, 16);
      mg.addColorStop(0, '#fff5d6');
      mg.addColorStop(0.5, 'rgba(255, 60, 40, 0.85)');
      mg.addColorStop(1, 'rgba(220, 20, 60, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(14, 4, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mata (mati/batu saat eyeInt <= 0.02, menyala merah saat hidup)
    if (eyeInt > 0.02) {
      const eyeGlowR = 8 + eyeInt * 12;
      const eg = ctx.createRadialGradient(8, -4, 1, 8, -4, eyeGlowR);
      eg.addColorStop(0, '#ffffff');
      eg.addColorStop(0.3, `rgba(255, 30, 65, ${0.95 * eyeInt})`);
      eg.addColorStop(1, 'rgba(220, 20, 60, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(8, -4, eyeGlowR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cekungan mata batu patung yang mati
      ctx.fillStyle = '#231f2a';
      ctx.beginPath();
      ctx.ellipse(8, -4, 3.2, 2.0, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 6. Sayap Depan
    this.drawWing(ctx, flap, false, isCharge, stoneFactor);

    // 7. Retakan merah saat patung pecah
    if (crackProgress > 0.01) {
      this.drawCracks(ctx, crackProgress);
    }

    ctx.restore();
  }
}
