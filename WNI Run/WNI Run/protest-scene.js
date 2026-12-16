(() => {
  'use strict';

  const GROUND_Y = 250;
  const INK = '#121014';

  // =========================================================================
  // CRISP PIXEL-ART THROWN TOOL PROJECTILES (Sekop & Beliung)
  // =========================================================================

  function buildProjectileSprite(kind) {
    const w = 26, h = 26;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const px = (x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const rect = (x, y, rw, rh, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(rw), Math.round(rh)); };

    if (kind === 'shovel') {
      // Outline
      rect(2, 10, 5, 6, INK);
      rect(6, 11, 12, 4, INK);
      rect(16, 8, 8, 10, INK);
      rect(23, 9, 2, 8, INK);
      // Red D-grip + wooden shaft + gleaming steel spade
      rect(3, 11, 3, 4, '#d94c2b');
      rect(4, 12, 1, 2, '#f5986e');
      rect(6, 12, 11, 2, '#a87442');
      rect(6, 12, 11, 1, '#d49d64');
      rect(17, 9, 6, 8, '#8d9ba8');
      rect(23, 10, 1, 6, '#8d9ba8');
      rect(17, 9, 6, 3, '#d4e0eb');
      px(22, 10, '#ffffff');
    } else {
      // Outline
      rect(2, 11, 16, 4, INK);
      rect(15, 4, 6, 18, INK);
      rect(13, 3, 4, 3, INK);
      rect(13, 20, 4, 3, INK);
      // Wooden shaft + forged steel double pickaxe head
      rect(3, 12, 14, 2, '#a36f3e');
      rect(3, 12, 14, 1, '#cf9860');
      rect(16, 5, 4, 16, '#8593a3');
      rect(14, 4, 3, 2, '#8593a3');
      rect(14, 20, 3, 2, '#8593a3');
      rect(17, 5, 2, 15, '#cfdbe8');
      px(18, 6, '#ffffff');
      rect(15, 11, 4, 4, '#4e5866');
    }
    return c;
  }

  let shovelSprite = null;
  let pickaxeSprite = null;

  function drawThrownProjectile(ctx, proj) {
    if (!shovelSprite) shovelSprite = buildProjectileSprite('shovel');
    if (!pickaxeSprite) pickaxeSprite = buildProjectileSprite('pickaxe');
    const spr = proj.kind === 'shovel' ? shovelSprite : pickaxeSprite;

    ctx.save();
    ctx.translate(proj.x, proj.y);

    // Crisp motion speed streaks & spinning highlight arc so thrown tools stand out at high speed
    ctx.strokeStyle = 'rgba(255, 236, 158, 0.52)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-26, -5); ctx.lineTo(-9, -5);
    ctx.moveTo(-21, 5); ctx.lineTo(-7, 5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 244, 184, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17, proj.angle - 1.2, proj.angle + 0.5);
    ctx.stroke();

    ctx.rotate(proj.angle);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, -21, -21, 42, 42);
    ctx.restore();
  }

  // =========================================================================
  // PROTEST CUTSCENE CONTROLLER & RENDERER (Reference Pixel Characters + Lip-Sync)
  // =========================================================================

  // Critically-damped spring helper for cinema-grade smooth camera pans & zooms
  function smoothDamp(current, target, velocity, smoothTime, dt) {
    const t = Math.max(0.0001, smoothTime);
    const omega = 2 / t;
    const x = omega * dt;
    const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = current - target;
    const temp = (velocity + omega * change) * dt;
    const nextVel = (velocity - omega * temp) * exp;
    const nextVal = target + (change + temp) * exp;
    return [nextVal, nextVel];
  }

  class ProtestCutscene {
    constructor() {
      this.reset();
    }

    reset() {
      this.initialized = false;
      this.camX = 0;
      this.camVelX = 0;
      this.camZoom = 1;
      this.camZoomVel = 0;
      this.camFocusY = GROUND_Y - 46;
      this.camFocusYVel = 0;

      this.heroX = 0;
      this.heroSpeed = 0;
      this.heroAnim = 'idle';
      this.heroRunTime = 0;
      this.heroExited = false;

      this.foremanX = 0;
      this.foremanWalking = false;
      this.foremanRecoil = 0;
      this.elbowTriggered = false;
      this.elbowElapsed = 0;
    }

    isHeroMoving() {
      return this.heroAnim === 'walk' || this.heroAnim === 'run';
    }

    hasHeroExited() {
      return this.heroExited;
    }

    draw(ctx, viewportW, now, stage, stageElapsed, dlgIdx, dt, pixelMining, drawHeroAt, isTyping = false) {
      const stepDt = Math.min(0.05, Math.max(0.001, dt || 0.016));

      // World layout coordinates (plenty of breathing room between groups)
      const startHeroX = viewportW * 0.15;
      const sideWorkerX = viewportW * 0.49;
      const talkHeroX = sideWorkerX - 48;
      const foremanBaseX = viewportW * 0.72;
      const speakHeroX = foremanBaseX - 60;
      const leaderX = viewportW * 0.96;
      const warga1X = leaderX + 48;
      const warga2X = leaderX + 92;
      const bgMinerLeftX = foremanBaseX - 96;

      if (!this.initialized) {
        this.initialized = true;
        this.heroX = startHeroX;
        this.foremanX = foremanBaseX;
        this.camX = Math.max(0, startHeroX - viewportW * 0.34);
        this.camZoom = 1.04;
        this.camFocusY = GROUND_Y - 46;
      }

      // Default per-frame actor & camera targets
      let targetHeroX = this.heroX;
      let heroFaceLeft = false;

      let sideWorkerFaceLeft = false;
      let sideWorkerSigh = false;
      let sideWorkerSpeaking = false;

      let targetForemanX = foremanBaseX;
      let foremanFaceLeft = false;
      let foremanExpr = 'neutral';
      let foremanArm = 'idle';
      let foremanSpeaking = false;

      let leaderDoc = false;
      let leaderPointDoc = false;
      let leaderSpeaking = false;
      let warga1Speaking = false;
      let warga2Speaking = false;
      let workerShoutSpeaking = false;
      let crowdAgitated = false;
      let workersNoticeHero = false;

      let focusWorldX = this.heroX + 90;
      let targetZoom = 1.04;
      let targetFocusY = GROUND_Y - 46;
      let camSmoothTime = 0.42;

      // ---------------------------------------------------------------------
      // STAGE-BY-STAGE CHOREOGRAPHY & DYNAMIC SPEAKER CAMERA FOCUS
      // ---------------------------------------------------------------------
      if (stage === 'protest-notice') {
        targetHeroX = startHeroX;
        focusWorldX = this.heroX + viewportW * 0.18;
        targetZoom = 1.05;
      } else if (stage === 'protest-walk') {
        targetHeroX = talkHeroX;
        focusWorldX = this.heroX + 75;
        targetZoom = 1.08;
      } else if (stage === 'protest-ask') {
        targetHeroX = talkHeroX;
        if (dlgIdx === 0) {
          // Hero asking worker
          focusWorldX = this.heroX + 24;
          targetZoom = 1.15;
        } else {
          // Worker turns around, answers & sighs
          sideWorkerFaceLeft = true;
          sideWorkerSigh = dlgIdx === 2;
          sideWorkerSpeaking = isTyping;
          focusWorldX = sideWorkerX - 10;
          targetZoom = 1.20;
        }
      } else if (stage === 'protest-pan-right') {
        targetHeroX = talkHeroX;
        sideWorkerFaceLeft = false;
        focusWorldX = (foremanBaseX + leaderX) * 0.52;
        targetZoom = 1.05;
        camSmoothTime = 0.55;
      } else if (stage === 'protest-argument') {
        // Active speaker lip-sync flags
        warga1Speaking = (dlgIdx === 0 || dlgIdx === 8) && isTyping;
        warga2Speaking = (dlgIdx === 1 || dlgIdx === 9) && isTyping;
        leaderSpeaking = [3, 5, 6, 11, 20].includes(dlgIdx) && isTyping;
        foremanSpeaking = [2, 4, 7, 10, 13, 15, 17, 19].includes(dlgIdx) && isTyping;
        workerShoutSpeaking = (dlgIdx === 21) && isTyping;

        if (dlgIdx >= 5 && dlgIdx <= 11) {
          leaderDoc = true;
          leaderPointDoc = (dlgIdx === 5 || dlgIdx === 6 || dlgIdx === 11);
        }
        if (dlgIdx >= 7 && dlgIdx <= 11) {
          foremanExpr = 'annoyed';
          foremanArm = (dlgIdx === 7 || dlgIdx === 10) ? 'point' : 'idle';
          crowdAgitated = dlgIdx >= 8;
        }

        // Hero walks naturally forward (no teleport!) starting at line 12
        targetHeroX = dlgIdx >= 12 ? speakHeroX : talkHeroX;
        if (dlgIdx >= 12) crowdAgitated = true;

        // Foreman turns sharply toward Hero on line 13+
        if (dlgIdx >= 13) {
          foremanFaceLeft = true;
          foremanExpr = dlgIdx >= 17 ? 'angry' : dlgIdx >= 15 ? 'annoyed' : 'determined';
        }
        if (dlgIdx === 17 || dlgIdx >= 19) {
          foremanArm = 'point';
        }
        if (dlgIdx >= 19) {
          // Foreman walks menacingly closer toward Hero; other workers step/watch
          targetForemanX = foremanBaseX - 28;
          workersNoticeHero = true;
        }

        // Per-dialogue camera focus + gradually tighter zoom as tension heats up!
        switch (dlgIdx) {
          case 0:  focusWorldX = warga1X - 10;       targetZoom = 1.15; break; // Warga 1
          case 1:  focusWorldX = warga2X - 14;       targetZoom = 1.18; break; // Warga 2
          case 2:  focusWorldX = this.foremanX + 12; targetZoom = 1.16; break; // Mandor calm
          case 3:  focusWorldX = leaderX;            targetZoom = 1.22; break; // Pemimpin Warga
          case 4:  focusWorldX = this.foremanX + 8;  targetZoom = 1.24; break; // Mandor
          case 5:  focusWorldX = leaderX - 8;        targetZoom = 1.28; break; // Pemimpin Warga + dokumen
          case 6:  focusWorldX = leaderX - 8;        targetZoom = 1.32; break; // Pemimpin Warga pidato
          case 7:  focusWorldX = this.foremanX + 6;  targetZoom = 1.36; break; // Mandor mulai kesal
          case 8:  focusWorldX = warga1X - 10;       targetZoom = 1.34; break; // Warga 1 memanas
          case 9:  focusWorldX = warga2X - 12;       targetZoom = 1.36; break; // Warga 2 memanas
          case 10: focusWorldX = this.foremanX + 4;  targetZoom = 1.40; break; // Mandor membentak
          case 11: focusWorldX = leaderX - 8;        targetZoom = 1.40; break; // Pemimpin Warga tantang bukti
          case 12: focusWorldX = this.heroX + 18;    targetZoom = 1.36; break; // Karakter maju berbicara
          case 13: focusWorldX = this.foremanX - 6;  targetZoom = 1.44; break; // Mandor menoleh tajam
          case 14: focusWorldX = this.heroX + 16;    targetZoom = 1.46; break; // Karakter menjawab
          case 15: focusWorldX = this.foremanX - 8;  targetZoom = 1.54; break; // Mandor makin marah
          case 16: focusWorldX = this.heroX + 16;    targetZoom = 1.54; break; // Karakter tegas
          case 17: focusWorldX = this.foremanX - 4;  targetZoom = 1.76; targetFocusY = GROUND_Y - 54; camSmoothTime = 0.52; break; // Close-up wajah Mandor!
          case 18: focusWorldX = this.heroX + 14;    targetZoom = 1.58; targetFocusY = GROUND_Y - 48; break; // Karakter membalas
          case 19: focusWorldX = (this.foremanX + this.heroX) * 0.5 + 8; targetZoom = 1.52; break; // Mandor melangkah mendekat
          case 20: focusWorldX = leaderX - 6;        targetZoom = 1.40; break; // Pemimpin Warga membela
          case 21: focusWorldX = this.foremanX - 24; targetZoom = 1.38; break; // Pekerja Tambang marah
          default: focusWorldX = (this.foremanX + leaderX) * 0.5; targetZoom = 1.24; break;
        }
      } else if (stage === 'protest-escape' || stage === 'chase-fade') {
        workersNoticeHero = true;
        foremanFaceLeft = !this.elbowTriggered;
        foremanExpr = (this.elbowTriggered && this.elbowElapsed < 0.42) ? 'shock' : 'angry';
        targetForemanX = this.elbowTriggered ? (foremanBaseX - 44) : (foremanBaseX - 28);
        workerShoutSpeaking = isTyping;

        if (stage === 'protest-escape' && stageElapsed < 0.42) {
          // Beat 1: Hero steps back cautiously realizing danger
          targetHeroX = speakHeroX - 28;
          focusWorldX = (this.heroX + this.foremanX) * 0.5;
          targetZoom = 1.26;
        } else {
          // Beat 2: Continuous smooth acceleration sprinting rightward all the way out of frame!
          const maxSprintSpeed = 350;
          this.heroSpeed = Math.min(maxSprintSpeed, this.heroSpeed + 980 * stepDt);
          this.heroX += this.heroSpeed * stepDt;
          this.heroAnim = 'run';
          this.heroRunTime += stepDt * 1000 * Math.max(0.75, this.heroSpeed / 250);
          targetHeroX = this.heroX;

          // Trigger elbow impact right as Hero brushes past the Mandor
          if (!this.elbowTriggered && this.heroX >= this.foremanX - 18) {
            this.elbowTriggered = true;
            this.elbowElapsed = 0;
          }
          if (this.elbowTriggered) {
            this.elbowElapsed += stepDt;
            this.foremanRecoil = this.elbowElapsed < 0.5 ? Math.sin((this.elbowElapsed / 0.5) * Math.PI) : 0;
          }

          // Smooth camera zoom out & follow Hero UNTIL mining workers reach the far-left edge of the screen,
          // then camera STOPS while Hero keeps running completely out of the right edge of the frame!
          targetZoom = 1.0;
          targetFocusY = GROUND_Y - 46;
          camSmoothTime = 0.34;
          const desiredCamX = this.heroX - viewportW * 0.46;
          const stopCamX = bgMinerLeftX - 24; // puts leftmost mining worker cleanly at ~+24px (left edge of frame!)
          const clampedCamX = Math.min(desiredCamX, stopCamX);
          focusWorldX = clampedCamX + viewportW * 0.5;

          if (this.heroX > this.camX + viewportW + 90) {
            this.heroExited = true;
          }
        }
      }

      // ---------------------------------------------------------------------
      // CONTINUOUS NATURAL WALKING PHYSICS FOR HERO & FOREMAN (NO TELEPORTING!)
      // ---------------------------------------------------------------------
      if (!(stage === 'protest-escape' && stageElapsed >= 0.42) && stage !== 'chase-fade') {
        const diff = targetHeroX - this.heroX;
        if (Math.abs(diff) > 1.2) {
          const walkSpeed = stage === 'protest-escape' ? 76 : 112;
          const step = Math.sign(diff) * Math.min(Math.abs(diff), walkSpeed * stepDt);
          this.heroX += step;
          this.heroAnim = 'walk';
          this.heroRunTime += stepDt * 1000;
          this.heroSpeed = Math.abs(step / stepDt);
        } else {
          this.heroX = targetHeroX;
          this.heroAnim = 'idle';
          this.heroSpeed = 0;
        }
      }

      const fDiff = targetForemanX - this.foremanX;
      if (Math.abs(fDiff) > 1.0) {
        const fSpeed = this.elbowTriggered ? 120 : 68;
        this.foremanX += Math.sign(fDiff) * Math.min(Math.abs(fDiff), fSpeed * stepDt);
        this.foremanWalking = !this.elbowTriggered;
      } else {
        this.foremanX = targetForemanX;
        this.foremanWalking = false;
      }

      // ---------------------------------------------------------------------
      // CRITICALLY-DAMPED SMOOTH CAMERA (PAN + ZOOM + FOCUS Y)
      // ---------------------------------------------------------------------
      const targetCamX = Math.max(0, focusWorldX - viewportW * 0.5);
      [this.camX, this.camVelX] = smoothDamp(this.camX, targetCamX, this.camVelX, camSmoothTime, stepDt);
      [this.camZoom, this.camZoomVel] = smoothDamp(this.camZoom, targetZoom, this.camZoomVel, 0.52, stepDt);
      [this.camFocusY, this.camFocusYVel] = smoothDamp(this.camFocusY, targetFocusY, this.camFocusYVel, 0.48, stepDt);

      // ---------------------------------------------------------------------
      // RENDER BACKGROUND + ACTORS WITH CINEMATIC CAMERA
      // ---------------------------------------------------------------------
      ctx.save();
      if (Math.abs(this.camZoom - 1) > 0.002) {
        ctx.translate(viewportW * 0.5, this.camFocusY);
        ctx.scale(this.camZoom, this.camZoom);
        ctx.translate(-viewportW * 0.5, -this.camFocusY);
      }

      if (pixelMining) {
        const savedBg = pixelMining.scrollBg;
        const savedGround = pixelMining.scrollGround;
        pixelMining.scrollBg = savedBg + this.camX * 0.65;
        pixelMining.scrollGround = savedGround + this.camX;
        pixelMining.drawBackground(ctx, viewportW, 3, 3, 1, true, 0);
        pixelMining.drawGround(ctx, viewportW, 3, 3, 1, 0);
        pixelMining.scrollBg = savedBg;
        pixelMining.scrollGround = savedGround;
      }

      ctx.save();
      ctx.translate(-this.camX, 0);

      const drawChar = window.drawPixelCharacter;
      if (drawChar) {
        // 1. Background Miners
        drawChar(ctx, bgMinerLeftX, GROUND_Y, {
          role: 'worker',
          faceLeft: false,
          anim: 'idle',
          armPose: 'shovel',
          expression: workersNoticeHero ? 'annoyed' : 'neutral',
          scale: 1.85,
          now,
          seed: 2.1
        });
        drawChar(ctx, foremanBaseX - 38, GROUND_Y - 1, {
          role: 'worker',
          faceLeft: workersNoticeHero && !this.elbowTriggered,
          anim: 'idle',
          armPose: 'pickaxe',
          expression: workersNoticeHero ? 'angry' : 'neutral',
          speaking: workerShoutSpeaking,
          scale: 1.88,
          now,
          seed: 3.4
        });

        // 2. Side Worker that Hero asks first
        drawChar(ctx, sideWorkerX, GROUND_Y, {
          role: 'worker',
          faceLeft: sideWorkerFaceLeft,
          anim: 'idle',
          armPose: 'idle',
          sigh: sideWorkerSigh,
          expression: sideWorkerSigh ? 'sigh' : (workersNoticeHero ? 'annoyed' : 'neutral'),
          speaking: sideWorkerSpeaking,
          scale: 1.9,
          now,
          seed: 0.9
        });

        // 3. Protesting Villagers Crowd
        const protestJump = crowdAgitated ? Math.abs(Math.sin(now * 0.011)) * -3.5 : 0;

        drawChar(ctx, leaderX + 132, GROUND_Y - 1 + protestJump * 0.5, {
          role: 'villager',
          variant: 3,
          faceLeft: true,
          anim: 'idle',
          expression: crowdAgitated ? 'angry' : 'determined',
          scale: 1.84,
          now,
          seed: 7.2
        });
        drawChar(ctx, warga2X, GROUND_Y - 1 - protestJump * 0.6, {
          role: 'villager',
          variant: 2,
          faceLeft: true,
          anim: 'idle',
          armPose: 'placard',
          placardText: 'JAGA HUTAN!',
          expression: (warga2Speaking || crowdAgitated) ? 'angry' : 'determined',
          speaking: warga2Speaking,
          scale: 1.88,
          now,
          seed: 5.5
        });
        drawChar(ctx, warga1X, GROUND_Y + 1 + protestJump, {
          role: 'villager',
          variant: 0,
          faceLeft: true,
          anim: 'idle',
          armPose: 'placard',
          placardText: 'STOP TAMBANG!',
          expression: (warga1Speaking || (stage === 'protest-argument' && (dlgIdx === 0 || dlgIdx === 8))) ? 'angry' : 'determined',
          speaking: warga1Speaking,
          scale: 1.9,
          now,
          seed: 4.1
        });
        drawChar(ctx, leaderX, GROUND_Y + 2, {
          role: 'leader',
          faceLeft: true,
          anim: 'idle',
          armPose: leaderPointDoc ? 'point-document' : leaderDoc ? 'document' : (leaderSpeaking ? 'point' : 'idle'),
          expression: (stage === 'protest-argument' && (dlgIdx === 3 || dlgIdx === 5 || dlgIdx === 20)) ? 'angry' : 'determined',
          speaking: leaderSpeaking,
          scale: 1.94,
          now,
          seed: 6.3
        });

        // 4. Mandor Pekerja Tambang
        drawChar(ctx, this.foremanX, GROUND_Y + 2, {
          role: 'foreman',
          faceLeft: foremanFaceLeft,
          anim: this.foremanWalking ? 'walk' : 'idle',
          animPhase: now * 0.0085,
          expression: foremanExpr,
          speaking: foremanSpeaking,
          armPose: foremanArm,
          recoil: this.foremanRecoil,
          scale: 1.96,
          now,
          seed: 1.2
        });
      }

      // Crisp elbow impact shock lines!
      if (this.foremanRecoil > 0.22) {
        ctx.strokeStyle = '#fff5b8';
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(this.foremanX + 6 + Math.cos(ang) * 8, GROUND_Y - 34 + Math.sin(ang) * 8);
          ctx.lineTo(this.foremanX + 6 + Math.cos(ang) * 18, GROUND_Y - 34 + Math.sin(ang) * 18);
          ctx.stroke();
        }
      }

      // 5. Protagonist (smooth continuous walk & run cadence driven by heroRunTime!)
      drawHeroAt(this.heroAnim, this.heroX, 0, heroFaceLeft, this.heroRunTime);

      ctx.restore();
      ctx.restore();
    }
  }

  // =========================================================================
  // CHASE PHASE ANGRY MINERS PACK RENDERER (6-Frame High-Speed Pixel Sprint!)
  // =========================================================================

  function drawChasingMiners(ctx, chasers, now) {
    const drawChar = window.drawPixelCharacter;
    if (!drawChar) return;

    for (const c of chasers) {
      const jumping = (c.jumpH || 0) > 2;
      const y = GROUND_Y - (c.jumpH || 0);

      // Pixel dust clouds kicked up behind sprinting boots!
      if (!jumping) {
        for (let i = 0; i < 2; i++) {
          const phase = ((now * 0.009 + c.seed + i * 0.5) % 1);
          const dx = c.x - 10 - phase * 26;
          const dy = GROUND_Y - 2 - phase * 8;
          ctx.fillStyle = `rgba(148, 126, 108, ${((1 - phase) * 0.52).toFixed(2)})`;
          ctx.fillRect(Math.round(dx), Math.round(dy), 4, 4);
        }
      }

      drawChar(ctx, c.x, y, {
        role: c.isForeman ? 'foreman' : 'worker',
        faceLeft: false,
        anim: jumping ? 'jump' : 'run',
        animPhase: now * 0.015 + c.seed * 4,
        expression: 'angry',
        speaking: c.throwing || (Math.floor(now / 650 + c.seed) % 3 === 0),
        armPose: c.throwing ? 'throw' : c.toolPose,
        scale: (c.scale || 0.96) * 1.9,
        now,
        seed: c.seed
      });

      // Crisp pixel telegraph `!` alert icon above miner winding up to hurl a tool!
      if (c.throwing) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const bx = Math.round(c.x);
        const by = Math.round(y - 78);
        ctx.fillStyle = INK;
        ctx.fillRect(bx - 7, by - 9, 14, 16);
        ctx.fillStyle = '#ffdf4d';
        ctx.fillRect(bx - 5, by - 7, 10, 12);
        ctx.fillStyle = '#c41f1f';
        ctx.fillRect(bx - 1, by - 5, 2, 5);
        ctx.fillRect(bx - 1, by + 2, 2, 2);
        ctx.restore();
      }
    }
  }

  window.ProtestCutscene = ProtestCutscene;
  window.drawThrownProjectile = drawThrownProjectile;
  window.drawChasingMiners = drawChasingMiners;
})();
