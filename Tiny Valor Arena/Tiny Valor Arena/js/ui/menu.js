// Menu utama: latar berupa pertarungan kecil yang berjalan sendiri (Leo melawan prajurit),
// awan melayang, bara api, judul berpita, rekor skor, dan panel cara bermain.
class MenuScene {
  constructor() {
    this.time = 0;
    this.showHelp = false;

    // Leo di tengah dan musuh yang datang dari kiri/kanan (hanya hiasan, bukan gameplay)
    this.leoPos = { x: 300, y: 70 };
    this.leo = new AnimatedSprite({
      idle: { image: Assets.get('warriorIdle'), frames: 8, fps: 8 },
      attack: { image: Assets.get('warriorAttack'), frames: 4, fps: 14, loop: false }
    }, 192);
    this.leo.play('idle');
    this.leoFace = 1;
    this.leoBusy = 0;          // sisa waktu animasi tebas
    this.hitTimer = 0;         // hitung mundur sampai tebasan mengenai
    this.target = null;
    this.foes = [];
    this.spawnTimer = 0.6;
    this.nextSide = 1;

    this.clouds = [
      { name: 'cloud1', x: 60, y: 20, speed: 13, scale: 0.75 },
      { name: 'cloud2', x: 560, y: 90, speed: 8, scale: 0.9 },
      { name: 'cloud3', x: 300, y: -10, speed: 17, scale: 0.7 }
    ];
    this.embers = [];
    for (let i = 0; i < 40; i++) {
      this.embers.push({
        x: Math.random() * CONFIG.WIDTH, y: Math.random() * CONFIG.HEIGHT,
        speed: 14 + Math.random() * 26, size: 2 + Math.floor(Math.random() * 2), phase: Math.random() * 6
      });
    }

    Effects.clear();
    Sound.playMusic('menu');
  }

  start() {
    Sound.play('ui', 0.5);
    Game.changeScene(new ArenaScene());
  }

  spawnFoe() {
    const side = this.nextSide;
    this.nextSide = -this.nextSide;
    this.foes.push({
      x: this.leoPos.x + side * 560,
      y: this.leoPos.y + (Math.random() - 0.5) * 40,
      speed: 90 + Math.random() * 35,
      sprite: new AnimatedSprite({ run: { image: Assets.get('redWarRun'), frames: 6, fps: 12 } }, 192)
    });
    this.foes[this.foes.length - 1].sprite.play('run');
  }

  update(dt) {
    this.time += dt;
    Effects.update(dt);
    this.leo.update(dt);
    if (Input.wasPressed('mute')) Sound.toggleMute();
    if (Input.wasPressed('help')) this.showHelp = !this.showHelp;
    if (Input.wasPressed('pause') && this.showHelp) this.showHelp = false;
    if (Input.wasPressed('confirm') && !this.showHelp) { this.start(); return; }

    // awan dan bara bergerak pelan
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > CONFIG.WIDTH + 40) c.x = -480;
    }
    for (const e of this.embers) {
      e.y -= e.speed * dt;
      e.x += Math.sin(this.time + e.phase) * 10 * dt;
      if (e.y < -10) { e.y = CONFIG.HEIGHT + 10; e.x = Math.random() * CONFIG.WIDTH; }
    }

    // musuh muncul bergantian dan berjalan ke arah Leo
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.foes.length < 3) {
      this.spawnFoe();
      this.spawnTimer = 1.2 + Math.random() * 0.9;
    }
    for (const f of this.foes) {
      const dx = this.leoPos.x - f.x;
      if (Math.abs(dx) > 64) f.x += Math.sign(dx) * f.speed * dt;     // berhenti dekat Leo
      f.y += (this.leoPos.y - f.y) * Math.min(1, dt * 1.5);
      f.flip = dx < 0;
      f.sprite.update(dt);
    }

    // Leo menebas musuh terdekat
    if (this.leoBusy > 0) {
      this.leoBusy -= dt;
      this.hitTimer -= dt;
      if (this.hitTimer <= 0 && this.target) {
        const f = this.target;
        this.target = null;
        this.foes = this.foes.filter((o) => o !== f);
        Effects.puff(f.x, f.y - 14, 'explosion', 0.55, 22);
        Effects.puff(f.x, f.y + 4, 'dust', 0.8);
        Effects.popup(f.x, f.y - 70, '2', '#ffffff');
      }
      if (this.leoBusy <= 0) this.leo.play('idle');
    } else {
      let near = null;
      for (const f of this.foes) {
        if (Math.abs(f.x - this.leoPos.x) < 90 && (!near || Math.abs(f.x) < Math.abs(near.x))) near = f;
      }
      if (near) {
        this.leoFace = near.x >= 0 ? 1 : -1;
        this.leo.play('attack', true);
        this.leoBusy = 0.42;
        this.hitTimer = 0.16;
        this.target = near;
      }
    }
  }

  // Pita judul: ujung kiri, tengah (diregangkan), ujung kanan
  drawRibbon(ctx, x, y, w, h) {
    const img = Assets.get('ribbon');
    const k = h / img.height;
    const end = 62 * k;
    ctx.drawImage(img, 0, 0, 62, 60, x, y, end, h);
    ctx.drawImage(img, 62, 0, 64, 60, x + end, y, w - 2 * end, h);
    ctx.drawImage(img, 126, 0, 62, 60, x + w - end, y, end, h);
  }

  draw(ctx) {
    ctx.clearRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // dunia: tanah, Leo, dan musuh (kamera bergoyang sangat pelan)
    const camX = -480 + Math.sin(this.time * 0.25) * 18;
    const camY = -400;   // Leo bertarung di bagian bawah layar, di bawah judul
    ctx.save();
    ctx.translate(-camX, -camY);
    Ground.draw(ctx, camX, camY, CONFIG.WIDTH, CONFIG.HEIGHT);
    const actors = [{ y: this.leoPos.y, leo: true }].concat(this.foes.map((f) => ({ y: f.y, foe: f })));
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) {
      const px = a.leo ? this.leoPos.x : a.foe.x;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(px, a.y + 6, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      if (a.leo) this.leo.draw(ctx, px, a.y - 22, this.leoFace < 0, 1, 1.25);
      else a.foe.sprite.draw(ctx, px, a.y - 22, a.foe.flip, 1, 1.25);
    }
    Effects.drawWorld(ctx);
    ctx.restore();

    TitleArt.scenery(ctx, this.time);   // kastil, menara, dan rumah dua kerajaan
    TitleArt.trees(ctx, this.time);     // pohon di tepi layar

    // awan melayang di langit atas
    ctx.globalAlpha = 0.9;
    for (const c of this.clouds) {
      const img = Assets.get(c.name);
      ctx.drawImage(img, Math.round(c.x), Math.round(c.y), img.width * c.scale, img.height * c.scale);
    }
    ctx.globalAlpha = 1;

    // gelap di tepi layar (vignette) dan di atas agar judul terbaca
    const vg = ctx.createRadialGradient(480, 290, 200, 480, 290, 620);
    vg.addColorStop(0, 'rgba(6, 10, 24, 0)');
    vg.addColorStop(1, 'rgba(6, 10, 24, 0.78)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    const tg = ctx.createLinearGradient(0, 0, 0, 240);
    tg.addColorStop(0, 'rgba(6, 10, 24, 0.55)');
    tg.addColorStop(1, 'rgba(6, 10, 24, 0)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, 0, CONFIG.WIDTH, 240);

    // semburat emas senja agar suasana fantasi medieval
    const gold = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
    gold.addColorStop(0, 'rgba(255, 170, 60, 0.10)');
    gold.addColorStop(1, 'rgba(120, 40, 90, 0.12)');
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // bara api melayang naik
    for (const e of this.embers) {
      const flick = 0.35 + 0.65 * Math.abs(Math.sin(this.time * 3 + e.phase));
      ctx.fillStyle = 'rgba(255, ' + Math.floor(150 + 80 * flick) + ', 60, ' + (0.25 + 0.55 * flick) + ')';
      ctx.fillRect(Math.round(e.x), Math.round(e.y), e.size, e.size);
    }

    // judul bergaya Warfare (pedang bersilang, medali, pita perkamen)
    TitleArt.draw(ctx, 480, this.time);

    if (!this.showHelp) {
      if (UI.button(ctx, 'MULAI BERTAHAN', 340, 352, 280, 54, 'blue', 28)) this.start();
      else if (UI.button(ctx, 'CARA BERMAIN', 340, 414, 280, 44, 'blue', 22)) this.showHelp = true;
      if (UI.button(ctx, Sound.muted ? 'SUARA: MATI' : 'SUARA: HIDUP', 770, 16, 174, 40, 'blue', 16)) Sound.toggleMute();

      // panel rekor
      UI.panel(ctx, 24, 436, 250, 80, 'paper');
      if (Save.best.score > 0) {
        UI.text(ctx, 'REKOR', 44, 466, 16, '#7a3b10', 'left', '#fff3d8');
        UI.text(ctx, Save.best.score + ' poin', 44, 494, 26, '#3a2008', 'left', '#fff3d8');
        UI.text(ctx, 'Gel. ' + Save.best.wave + '/' + CONFIG.TOTAL_WAVES, 252, 494, 18, '#7a3b10', 'right', '#fff3d8');
      } else {
        UI.text(ctx, 'Belum ada rekor', 149, 484, 20, '#5a3a18', 'center', '#fff3d8');
      }
      UI.text(ctx, 'Enter: mulai   H: cara bermain', 944, 530, 14, '#cfd8e0', 'right');
      UI.text(ctx, 'Bertahan ' + CONFIG.TOTAL_WAVES + ' gelombang. Kalahkan ' + CONFIG.BOSS_NAME + '.', 480, 482, 16, '#ffe9a0', 'center', '#2a1608');
    } else {
      this.drawHelp(ctx);
    }
  }

  drawHelp(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    UI.panel(ctx, 150, 50, 660, 440, 'wood');
    UI.text(ctx, 'CARA BERMAIN', 480, 108, 42, '#fff3c4', 'center', '#2a1608');
    const rows = [
      ['Gerak', 'WASD atau tombol panah'],
      ['Tebas', 'J, Spasi, atau Klik Kiri (ke arah kursor)'],
      ['Menghindar', 'K, Shift, atau Klik Kanan (kebal sesaat)'],
      ['Jeda', 'Esc atau P'],
      ['Suara', 'M']
    ];
    rows.forEach((r, i) => {
      UI.text(ctx, r[0], 200, 160 + i * 36, 22, '#ffd98a', 'left', '#2a1608');
      UI.text(ctx, r[1], 360, 160 + i * 36, 20, '#ffffff', 'left', '#2a1608');
    });
    UI.text(ctx, 'Hindari lingkaran merah (hantaman boss) dan garis merah (serbuan tombak).', 480, 366, 17, '#f0e0c0', 'center', '#2a1608');
    UI.text(ctx, 'Ambil daging untuk pulih. Pilih 1 dari 3 upgrade tiap gelombang.', 480, 390, 17, '#f0e0c0', 'center', '#2a1608');
    UI.text(ctx, 'Bertahan ' + CONFIG.TOTAL_WAVES + ' gelombang dan kalahkan ' + CONFIG.BOSS_NAME + '!', 480, 414, 17, '#f0e0c0', 'center', '#2a1608');
    if (UI.button(ctx, 'TUTUP', 380, 430, 200, 46, 'red', 22)) this.showHelp = false;
  }
}
