/**
 * CutsceneController.js
 * Cutscene State Machine eksplisit:
 * DORMANT_STATUE -> ARTIFACT_TAKEN -> STATUE_CRACKING -> DRAGON_AWAKENING -> DRAGON_CHASE -> GAMEPLAY
 *
 * - Naga menghadap ke KIRI (left-facing) dan 100% diam sebagai patung batu di fase awal.
 * - Tidak ada eye tracking atau gerakan tubuh sebelum DRAGON_AWAKENING.
 * - BGM Chase baru diputar dengan fade-in pada fase DRAGON_CHASE.
 */
class CutsceneController {
  constructor(audio, ui) {
    this.audio = audio;
    this.ui = ui;

    this.knightAnim = new KnightAnimation();
    this.dragonAnim = new DragonAnimation();
    this.env = new EnvironmentRenderer();

    this.active = false;
    this.state = 'DORMANT_STATUE';
    this.stateTimer = 0;
    this.totalTime = 0;
    this.onComplete = null;

    // Fisika nyata Knight di cutscene
    this.kx = 90;
    this.ky = 300;
    this.kvy = 0;
    this.knightH = 84;
    this.knightW = 72;

    // Posisi & progres transisi naga
    this.dragonX = 520;
    this.dragonY = 200;
    this.dragonFacing = 'left';
    this.stoneFactor = 1.0;
    this.crackProgress = 0.0;
    this.wingOpen = 0.0;
    this.awakeHeadAngle = 0;
    this.awakeJawOpen = 0;
    this.awakeEye = 0;
    this.awakeChestGlow = 0;
    this.roaredInAwakening = false;
    this.crackSoundStep = 0;

    // Efek visual cutscene
    this.artifactPulse = 0;
    this.artifactLightRadius = 0;
    this.stoneDebris = [];
    this.smokeParticles = [];
    this.cameraX = 0;
    this.subtitleStep = 0;
  }

  start(onComplete) {
    this.active = true;
    this.onComplete = onComplete;
    this.totalTime = 0;

    this.kx = 80;
    this.ky = 300;
    this.kvy = 0;

    this.dragonFacing = 'left';
    this.stoneFactor = 1.0;
    this.crackProgress = 0.0;
    this.wingOpen = 0.0;
    this.awakeHeadAngle = 0;
    this.awakeJawOpen = 0;
    this.awakeEye = 0;
    this.awakeChestGlow = 0;
    this.roaredInAwakening = false;
    this.crackSoundStep = 0;

    this.artifactPulse = 0;
    this.artifactLightRadius = 0;
    this.stoneDebris = [];
    this.smokeParticles = [];
    this.cameraX = 0;

    this.ui.showCutscene(true);
    this.enterState('DORMANT_STATUE');
  }

  enterState(newState) {
    this.state = newState;
    this.stateTimer = 0;
    this.subtitleStep = 0;

    if (newState === 'DORMANT_STATUE') {
      this.audio.playMusic('dormant'); // Tidak ada BGM chase
      this.ui.setCutsceneText(
        'Narator',
        'Di ruang terdalam reruntuhan kuno, patung naga raksasa membisu menjaga Artefak Kerajaan...'
      );
    } else if (newState === 'ARTIFACT_TAKEN') {
      this.audio.playMusic('ambience');
      this.audio.playArtifactChime();
      this.audio.playStoneRumble();
      this.ui.setCutsceneText(
        'Kesatria',
        '"Artefak Kuno berhasil kuraih! Cahayanya... bergetar menembus ruangan!"'
      );
    } else if (newState === 'STATUE_CRACKING') {
      this.crackSoundStep = 0;
      this.audio.playStoneCrack();
      this.ui.setCutsceneText(
        'Narator',
        'Getaran hebat mengguncang altar! Retakan merah mulai menjalar di tubuh patung naga!'
      );
    } else if (newState === 'DRAGON_AWAKENING') {
      this.roaredInAwakening = false;
      this.audio.playMusic('awakening');
      this.audio.playStoneShatter();
      this.ui.setCutsceneText(
        'Naga Kuno',
        'Batu pembatuan rontok... Penjaga abadi artefak itu bangkit dari tidur ratusan tahun!'
      );
    } else if (newState === 'DRAGON_CHASE') {
      this.dragonFacing = 'right';
      this.audio.playChaseBGM(1.8); // BGM utama baru mulai dengan fade-in saat mengejar!
      this.ui.setCutsceneText(
        'Kesatria',
        '"Naga itu hidup dan mengejar! Aku harus segera lari membawa artefak kembali ke kerajaan!"'
      );
    } else if (newState === 'GAMEPLAY') {
      this.finish();
    }
  }

  skip() {
    if (!this.active) return;
    this.audio.playChaseBGM(1.0);
    this.finish();
  }

  finish() {
    this.active = false;
    this.ui.showCutscene(false);
    if (this.onComplete) this.onComplete();
  }

  spawnStoneDebris(cx, cy, count, spreadX = 120) {
    for (let i = 0; i < count; i++) {
      this.stoneDebris.push({
        x: cx + (Math.random() - 0.5) * spreadX,
        y: cy + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 140,
        vy: -60 - Math.random() * 140,
        size: 4 + Math.random() * 7,
        life: 0.9 + Math.random() * 0.5
      });
    }
  }

  spawnSmoke(cx, cy, count) {
    for (let i = 0; i < count; i++) {
      this.smokeParticles.push({
        x: cx + (Math.random() - 0.5) * 110,
        y: cy + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 55,
        vy: -25 - Math.random() * 45,
        r: 10 + Math.random() * 18,
        life: 0.9 + Math.random() * 0.5
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.stoneDebris.length - 1; i >= 0; i--) {
      const d = this.stoneDebris[i];
      d.vy += 900 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
      if (d.life <= 0) this.stoneDebris.splice(i, 1);
    }
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const s = this.smokeParticles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.r += 16 * dt;
      s.life -= dt;
      if (s.life <= 0) this.smokeParticles.splice(i, 1);
    }
  }

  update(dt, w, h) {
    if (!this.active) return;
    this.stateTimer += dt;
    this.totalTime += dt;

    const groundY = Math.floor(h * 0.78);
    const pedestalX = w * 0.48;
    const statueX = w * 0.54;
    const statueY = groundY - 218;

    this.env.update(dt, w, h);

    // Gravitasi nyata Knight
    this.kvy += 1950 * dt;
    this.ky += this.kvy * dt;
    if (this.ky >= groundY - this.knightH) {
      this.ky = groundY - this.knightH;
      this.kvy = 0;
    }

    if (this.state === 'DORMANT_STATUE') {
      // Naga 100% diam sebagai patung batu menghadap kiri
      this.dragonX = statueX;
      this.dragonY = statueY;
      this.dragonFacing = 'left';
      this.stoneFactor = 1.0;
      this.crackProgress = 0;

      // Knight masuk ruangan mendekati artefak di bawah patung
      const targetX = pedestalX - 58;
      if (this.kx < targetX) {
        this.kx = Math.min(targetX, this.kx + 125 * dt);
        this.knightAnim.update(dt, 'run');
      } else {
        this.knightAnim.update(dt, 'idle');
      }

      if (this.stateTimer > 2.0 && this.subtitleStep === 0) {
        this.subtitleStep = 1;
        this.ui.setCutsceneText(
          'Kesatria',
          '"Artefak Kuno berkilau tepat di bawah patung naga batu itu. Saatnya mengambilnya."'
        );
      }

      if (this.stateTimer >= 4.2 && this.kx >= targetX - 2) {
        this.enterState('ARTIFACT_TAKEN');
      }
    } else if (this.state === 'ARTIFACT_TAKEN') {
      // Naga MASIH 100% patung batu diam
      this.dragonX = statueX;
      this.dragonY = statueY;
      this.dragonFacing = 'left';
      this.stoneFactor = 1.0;

      this.knightAnim.update(dt, 'idle');
      this.artifactPulse += dt * 4;
      this.artifactLightRadius = Math.min(260, this.stateTimer * 150);

      // Retakan awal muncul perlahan di akhir fase
      this.crackProgress = Math.max(0, (this.stateTimer - 1.2) * 0.14);
      if (this.stateTimer > 1.3 && Math.random() < 0.2) {
        this.spawnStoneDebris(statueX + 110, statueY + 95, 1, 70);
      }

      if (this.stateTimer >= 2.4) {
        this.enterState('STATUE_CRACKING');
      }
    } else if (this.state === 'STATUE_CRACKING') {
      // Patung masih membeku, retakan menyebar dari tubuh -> kepala -> sayap
      this.dragonX = statueX;
      this.dragonY = statueY;
      this.dragonFacing = 'left';
      this.stoneFactor = 1.0;

      const p = Math.min(1, this.stateTimer / 3.0);
      this.crackProgress = 0.18 + p * 0.82;
      this.knightAnim.update(dt, 'idle');

      if (p > 0.35 && this.crackSoundStep === 0) {
        this.crackSoundStep = 1;
        this.audio.playStoneCrack();
      } else if (p > 0.7 && this.crackSoundStep === 1) {
        this.crackSoundStep = 2;
        this.audio.playStoneCrack();
      }

      if (Math.random() < 0.5) {
        this.spawnStoneDebris(statueX + 110, statueY + 90, 2, 130);
      }

      if (this.stateTimer >= 3.0) {
        this.enterState('DRAGON_AWAKENING');
      }
    } else if (this.state === 'DRAGON_AWAKENING') {
      // Kebangkitan bertahap: kepala -> sayap -> tubuh & rahang + raungan -> mata merah -> sisa batu rontok
      const dur = 3.6;
      const p = Math.min(1, this.stateTimer / dur);
      this.dragonFacing = 'left';
      this.dragonX = statueX;
      this.dragonY = statueY - Math.max(0, (p - 0.42) / 0.58) * 32;

      // 0.0 - 0.3: kepala mulai terangkat perlahan
      this.awakeHeadAngle = p < 0.3 ? (-0.28 * (p / 0.3)) : (-0.28 + Math.sin(p * 10) * 0.05);
      // 0.25 - 0.6: sayap mulai terbuka & melepaskan serpihan batu
      this.wingOpen = Math.max(0, Math.min(1, (p - 0.22) / 0.4));
      // 0.45 - 0.8: rahang terbuka disertai raungan
      if (p >= 0.45 && !this.roaredInAwakening) {
        this.roaredInAwakening = true;
        this.audio.playDragonRoar();
        this.audio.playStoneShatter();
      }
      this.awakeJawOpen = p > 0.45 && p < 0.85 ? Math.sin(((p - 0.45) / 0.4) * Math.PI) * 0.68 : 0.08;
      // 0.5 - 0.85: mata menyala merah
      this.awakeEye = Math.max(0, Math.min(1, (p - 0.48) / 0.3));
      this.awakeChestGlow = Math.max(0, Math.min(1, (p - 0.45) / 0.35));
      // 0.4 - 0.95: warna batu terlepas berubah menjadi naga Gothic hidup
      this.stoneFactor = Math.max(0, 1 - Math.max(0, (p - 0.35) / 0.6));
      this.crackProgress = Math.max(0, 1 - Math.max(0, (p - 0.55) / 0.35));

      this.dragonAnim.wingPhase += dt * (2.5 + p * 3.0);
      this.dragonAnim.time += dt;
      this.knightAnim.update(dt, 'idle');

      if (Math.random() < 0.55) {
        this.spawnStoneDebris(this.dragonX + 110, this.dragonY + 95, 2, 160);
      }
      if (p > 0.3 && Math.random() < 0.45) {
        this.spawnSmoke(this.dragonX + 110, this.dragonY + 100, 1);
      }

      if (this.stateTimer >= dur) {
        this.enterState('DRAGON_CHASE');
      }
    } else if (this.state === 'DRAGON_CHASE') {
      // Naga sudah sepenuhnya hidup, mengejar Knight yang berlari ke kanan keluar reruntuhan
      const dur = 2.8;
      const p = Math.min(1, this.stateTimer / dur);

      this.stoneFactor = 0;
      this.crackProgress = 0;
      this.dragonFacing = 'right';

      // Knight berlari ke kanan & melompati puing
      this.kx += 215 * dt;
      if (this.stateTimer > 0.95 && this.stateTimer < 1.15 && this.ky >= groundY - this.knightH - 2) {
        this.kvy = -660;
      }
      const kState = this.ky < groundY - this.knightH - 2 ? (this.kvy < 0 ? 'jump' : 'fall') : 'run';
      this.knightAnim.update(dt, kState);

      // Kamera mengikuti Knight, naga mengejar di belakang Knight
      const targetCamX = Math.max(0, this.kx - w * 0.34);
      this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 6);

      const targetDragonX = this.kx - 265;
      const targetDragonY = groundY - 245;
      this.dragonX += (targetDragonX - this.dragonX) * Math.min(1, dt * 3.8);
      this.dragonY += (targetDragonY - this.dragonY) * Math.min(1, dt * 4.0);
      this.dragonAnim.update(dt, 'ATTACK', this.dragonX, this.dragonY, this.kx, this.ky);

      if (Math.random() < 0.35) {
        this.spawnSmoke(this.dragonX + 80, this.dragonY + 95, 1);
      }

      if (p >= 1) {
        this.enterState('GAMEPLAY');
      }
    }

    this.updateParticles(dt);
  }

  draw(ctx, w, h) {
    if (!this.active) return;
    const groundY = Math.floor(h * 0.78);

    ctx.save();

    // Screen shake pada STATUE_CRACKING & DRAGON_AWAKENING
    if (this.state === 'STATUE_CRACKING' || this.state === 'DRAGON_AWAKENING') {
      const mag = this.state === 'DRAGON_AWAKENING' ? 6.5 : 3.5;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Background environment procedural (Ruins)
    this.env.draw(ctx, w, h, this.cameraX * 0.6, this.totalTime, 0);
    ctx.fillStyle = 'rgba(10, 8, 16, 0.32)';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-this.cameraX, 0);

    // Lantai batu pijakan
    ctx.fillStyle = '#211d26';
    ctx.fillRect(this.cameraX - 50, groundY, w + 150, h - groundY);
    ctx.fillStyle = '#544a5e';
    ctx.fillRect(this.cameraX - 50, groundY, w + 150, 6);

    // Altar / Pedestal Artefak di bawah patung naga
    const pedestalX = w * 0.48;
    ctx.fillStyle = '#332e3c';
    ctx.fillRect(pedestalX - 22, groundY - 24, 44, 24);
    ctx.fillStyle = '#4c4558';
    ctx.fillRect(pedestalX - 28, groundY - 30, 56, 8);

    // Artefak Kuno di altar (sebelum diambil)
    if (this.state === 'DORMANT_STATUE') {
      const ay = groundY - 46 + Math.sin(this.totalTime * 3) * 3;
      const g = ctx.createRadialGradient(pedestalX, ay, 2, pedestalX, ay, 28);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#22d3ee');
      g.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pedestalX, ay, 28, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.state === 'ARTIFACT_TAKEN') {
      // Cahaya artefak menyebar ke ruangan
      const ax = this.kx + this.knightW * 0.72;
      const ay = this.ky + this.knightH * 0.42;
      const r = Math.max(40, this.artifactLightRadius);
      const g = ctx.createRadialGradient(ax, ay, 4, ax, ay, r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      g.addColorStop(0.25, 'rgba(34, 211, 238, 0.45)');
      g.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ax, ay, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Naga (Patung Diam -> Retak -> Kebangkitan Bertahap -> Mengejar)
    const isFrozen = (
      this.state === 'DORMANT_STATUE' ||
      this.state === 'ARTIFACT_TAKEN' ||
      this.state === 'STATUE_CRACKING'
    );

    const dragonOpts = {
      facing: this.dragonFacing,
      frozen: isFrozen,
      stoneFactor: this.stoneFactor,
      crackProgress: this.crackProgress
    };

    if (this.state === 'DRAGON_AWAKENING') {
      dragonOpts.wingOpen = this.wingOpen;
      dragonOpts.headAngleOverride = this.awakeHeadAngle;
      dragonOpts.jawOpenOverride = this.awakeJawOpen;
      dragonOpts.eyeIntensityOverride = this.awakeEye;
      dragonOpts.chestGlowOverride = this.awakeChestGlow;
      dragonOpts.bodyBobOverride = Math.sin(this.dragonAnim.wingPhase) * 4 * this.wingOpen;
    }

    this.dragonAnim.draw(
      ctx,
      this.dragonX,
      this.dragonY,
      245,
      210,
      this.state === 'DRAGON_CHASE' ? 'ATTACK' : 'IDLE',
      'fireball',
      dragonOpts
    );

    // Partikel asap & debu batu
    for (const s of this.smokeParticles) {
      ctx.fillStyle = `rgba(120, 115, 130, ${Math.max(0, s.life * 0.35)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#78716c';
    for (const d of this.stoneDebris) {
      ctx.fillRect(d.x, d.y, d.size, d.size);
    }

    // Bayangan & Knight Procedural
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(this.kx + this.knightW * 0.5, groundY + 1, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const hasArtifact = this.state !== 'DORMANT_STATUE';
    this.knightAnim.draw(ctx, this.kx, this.ky, this.knightW, this.knightH, hasArtifact, 0, false);

    ctx.restore();

    // Letterbox sinematik
    ctx.fillStyle = '#07050a';
    ctx.fillRect(0, 0, w, 42);
    ctx.fillRect(0, h - 42, w, 42);

    ctx.restore();
  }
}
