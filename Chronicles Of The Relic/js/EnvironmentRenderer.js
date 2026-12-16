/**
 * EnvironmentRenderer.js
 * Render Environment 100% Procedural Canvas dengan 6 Bioma Gothic Fantasy:
 * Ancient Ruins, Dark Forest, Stone Road, Mountain Path, Royal Bridge, Medieval Kingdom.
 * Seluruh elemen dekoratif berada di layer background parallax agar tidak mengganggu collision.
 */
class EnvironmentRenderer {
  constructor() {
    this.leaves = Array.from({ length: 16 }, () => ({
      x: Math.random() * 1200,
      y: Math.random() * 450,
      vx: -30 - Math.random() * 40,
      vy: 20 + Math.random() * 22,
      phase: Math.random() * Math.PI * 2,
      size: 2.5 + Math.random() * 2.5
    }));

    this.biomes = [
      { name: 'Ancient Ruins', skyTop: '#0d0c18', skyBot: '#251e36', far: '#1a1628', mid: '#14111f', accent: '#38bdf8' },
      { name: 'Dark Forest', skyTop: '#091216', skyBot: '#152b27', far: '#10201f', mid: '#0b1615', accent: '#34d399' },
      { name: 'Stone Road', skyTop: '#12121d', skyBot: '#292638', far: '#1d1b2a', mid: '#151320', accent: '#a78bfa' },
      { name: 'Mountain Path', skyTop: '#101522', skyBot: '#2c3448', far: '#1e2433', mid: '#161b26', accent: '#f59e0b' },
      { name: 'Royal Bridge', skyTop: '#140e14', skyBot: '#301d22', far: '#21151b', mid: '#170f13', accent: '#fb7185' },
      { name: 'Medieval Kingdom', skyTop: '#131126', skyBot: '#3c2a2c', far: '#271e2b', mid: '#1b1520', accent: '#fbbf24' }
    ];
  }

  update(dt, viewWidth, viewHeight) {
    for (const leaf of this.leaves) {
      leaf.phase += dt * 3;
      leaf.x += (leaf.vx + Math.sin(leaf.phase) * 16) * dt;
      leaf.y += leaf.vy * dt;
      if (leaf.x < -20 || leaf.y > viewHeight) {
        leaf.x = viewWidth + Math.random() * 120;
        leaf.y = -10 - Math.random() * 120;
      }
    }
  }

  draw(ctx, w, h, scrollX, time, biomeIndex) {
    const b = this.biomes[biomeIndex % this.biomes.length];

    // 1. Langit & Bulan Gothic
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, b.skyTop);
    sky.addColorStop(1, b.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    const moonGrad = ctx.createRadialGradient(w * 0.8, h * 0.18, 12, w * 0.8, h * 0.18, 75);
    moonGrad.addColorStop(0, 'rgba(241, 245, 249, 0.88)');
    moonGrad.addColorStop(0.35, 'rgba(203, 213, 225, 0.22)');
    moonGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.18, 75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Awan Bergerak Perlahan
    const cloudOff = (scrollX * 0.06 + time * 12) % 420;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let x = -cloudOff - 420; x < w + 420; x += 420) {
      ctx.beginPath();
      ctx.ellipse(x + 120, h * 0.18, 110, 26, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 210, h * 0.16, 85, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Pegunungan & Siluet Kastil Jauh (Parallax 0.14x — murni dekorasi)
    const farOff = (scrollX * 0.14) % 360;
    ctx.fillStyle = b.far;
    for (let x = -farOff - 360; x < w + 360; x += 360) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 95, h * 0.45);
      ctx.lineTo(x + 190, h * 0.62);
      ctx.lineTo(x + 275, h * 0.38);
      ctx.lineTo(x + 360, h);
      ctx.closePath();
      ctx.fill();

      if (biomeIndex === 5 || biomeIndex === 0 || biomeIndex === 4) {
        ctx.fillRect(x + 258, h * 0.26, 26, h * 0.16);
        ctx.beginPath();
        ctx.moveTo(x + 254, h * 0.26);
        ctx.lineTo(x + 271, h * 0.19);
        ctx.lineTo(x + 288, h * 0.26);
        ctx.fill();
      }
    }

    // 4. Pilar Reruntuhan / Pohon Bergoyang / Lengkungan Jembatan (Parallax 0.28x — selalu di belakang gameplay)
    const midOff = (scrollX * 0.28) % 280;
    for (let x = -midOff - 280; x < w + 280; x += 280) {
      const sway = Math.sin(time * 1.8 + x * 0.01) * 7;

      // Pohon Gothic di background
      ctx.strokeStyle = b.mid;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 65, h);
      ctx.quadraticCurveTo(x + 65 + sway * 0.5, h * 0.68, x + 70 + sway, h * 0.44);
      ctx.stroke();

      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + 68 + sway * 0.6, h * 0.58);
      ctx.quadraticCurveTo(x + 42 + sway, h * 0.52, x + 28 + sway * 1.2, h * 0.44);
      ctx.moveTo(x + 68 + sway * 0.7, h * 0.54);
      ctx.quadraticCurveTo(x + 95 + sway, h * 0.48, x + 108 + sway * 1.1, h * 0.41);
      ctx.stroke();

      // Pilar reruntuhan background + obor berkedip lembut
      ctx.fillStyle = b.mid;
      ctx.fillRect(x + 190, h * 0.48, 22, h * 0.52);

      const flicker = 0.75 + Math.sin(time * 14 + x) * 0.22;
      const torchGrad = ctx.createRadialGradient(x + 201, h * 0.56, 1, x + 201, h * 0.56, 22 * flicker);
      torchGrad.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
      torchGrad.addColorStop(0.45, 'rgba(249, 115, 22, 0.3)');
      torchGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = torchGrad;
      ctx.beginPath();
      ctx.arc(x + 201, h * 0.56, 22 * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Jamur bercahaya dekoratif di background bawah
      const mushGlow = 0.4 + Math.sin(time * 3.5 + x * 0.05) * 0.25;
      ctx.fillStyle = b.accent;
      ctx.globalAlpha = mushGlow * 0.55;
      ctx.beginPath();
      ctx.arc(x + 132, h * 0.85, 4.5, Math.PI, 0);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 5. Kabut Bergerak (pemisah visual antara background dekoratif dan jalur utama)
    const fogGrad = ctx.createLinearGradient(0, h * 0.45, 0, h);
    fogGrad.addColorStop(0, 'rgba(12, 14, 22, 0.06)');
    fogGrad.addColorStop(1, 'rgba(12, 14, 22, 0.58)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, 0, w, h);

    // 6. Daun Jatuh
    ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
    for (const leaf of this.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.phase);
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size * 1.6, leaf.size * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
