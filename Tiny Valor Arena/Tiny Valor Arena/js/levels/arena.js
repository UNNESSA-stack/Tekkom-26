// Arena: tempat seluruh pertarungan. Mengatur gelombang musuh, upgrade, HUD, dan layar akhir.
// Keadaan (state) arena:
//   intro     -> banner "Gelombang N" tampil sebentar
//   playing   -> musuh muncul dan bertarung
//   cleared   -> gelombang selesai, jeda singkat
//   upgrade   -> pemain memilih 1 dari 3 upgrade
//   bossdown  -> boss kalah, sisa musuh meledak, lalu menang
//   dying     -> pemain gugur, sebentar sebelum layar kalah
//   paused / gameover / victory
class ArenaScene {
  constructor() {
    this.camera = new Camera(CONFIG.WIDTH, CONFIG.HEIGHT);
    this.bounds = CONFIG.ARENA;
    this.camera.bounds = this.bounds;

    this.props = [];       // dekorasi yang digambar urut dari atas ke bawah
    this.solids = [];      // benda padat untuk tabrakan
    this.buildArena();

    this.player = new Player(this, 0, 110);
    this.enemies = [];
    this.arrows = [];
    this.pickups = [];
    this.camera.snapTo(this.player);

    this.wave = 0;
    this.score = 0;
    this.kills = 0;
    this.time = 0;                 // lama bermain (detik)
    this.queue = [];               // jenis musuh yang belum muncul
    this.spawnTimer = 0;
    this.upgradeChoices = [];
    this.newRecord = false;
    this.state = 'intro';
    this.stateTime = 0;
    this.prevState = 'playing';
    this.fps = 60;

    Effects.clear();
    this.startWave(1);
  }

  // ------------------------------------------------------------ pembangunan arena
  addProp(imageName, x, y, opts = {}) {
    const img = Assets.get(imageName);
    const src = opts.src || [0, 0, img.width, img.height];
    this.props.push({
      x, y, sortY: y,
      draw(ctx) {
        ctx.drawImage(img, src[0], src[1], src[2], src[3],
          Math.round(x + (opts.ox || 0) - src[2] / 2), Math.round(y + (opts.oy || 0) - src[3] / 2), src[2], src[3]);
      }
    });
    if (opts.circle) this.solids.push({ x, y, r: opts.circle });
  }

  buildArena() {
    const tree = { oy: -64, src: [0, 0, 192, 256], circle: 20 };
    // pohon di empat sudut
    this.addProp('tree1', -560, -300, tree);
    this.addProp('tree1', 560, -300, tree);
    this.addProp('tree1', -560, 330, tree);
    this.addProp('tree1', 560, 330, tree);
    // batu penghalang di tengah (tempat bersembunyi dari panah)
    this.addProp('rock1', -220, -90, { circle: 22 });
    this.addProp('rock1', 220, -90, { circle: 22 });
    this.addProp('rock1', -220, 190, { circle: 22 });
    this.addProp('rock1', 220, 190, { circle: 22 });
    // semak hiasan
    const bush = { src: [0, 0, 128, 128] };
    this.addProp('bush1', -380, 40, bush);
    this.addProp('bush1', 400, 60, bush);
    this.addProp('bush1', 0, -280, bush);
    this.addProp('bush1', -90, 290, bush);
  }

  // ------------------------------------------------------------ gelombang dan musuh
  startWave(n) {
    this.wave = n;
    this.queue = buildWaveQueue(n);
    this.spawnTimer = 0.4;
    this.setState('intro');
    Sound.playMusic(n === CONFIG.TOTAL_WAVES ? 'boss' : 'battle');
    Sound.play('wave', 0.5);
  }

  setState(name) {
    this.state = name;
    this.stateTime = 0;
    Sound.setMuffled(name === 'paused' || name === 'upgrade');   // musik teredam saat jeda / pilih upgrade
  }

  // Memunculkan satu musuh. Tanpa posisi = acak di arena, jauh dari pemain.
  spawnEnemy(type, x, y) {
    if (x === undefined) {
      const b = this.bounds;
      for (let tries = 0; tries < 25; tries++) {
        x = b.x + 70 + Math.random() * (b.w - 140);
        y = b.y + 70 + Math.random() * (b.h - 140);
        const farFromPlayer = Math.hypot(x - this.player.x, y - this.player.y) > 280;
        const freeOfSolids = this.solids.every((s) => Math.hypot(x - s.x, y - s.y) > 60);
        if (farFromPlayer && freeOfSolids) break;
      }
    }
    if (type === 'boss') { x = 0; y = -240; }
    // musuh makin kuat tiap gelombang
    const mult = { hp: 1 + 0.07 * (this.wave - 1), speed: 1 + 0.025 * (this.wave - 1) };
    const e = createEnemy(type, this, x, y, mult);
    this.enemies.push(e);
    if (type === 'boss') Sound.play('roar', 0.7);
    Effects.puff(x, y, type === 'boss' ? 'explosion' : 'dust', type === 'boss' ? 1.1 : 0.9);
    return e;
  }

  onEnemyKilled(e) {
    this.score += e.score;
    this.kills++;
    Effects.puff(e.x, e.y - 14, 'explosion', e.isBoss ? 1.3 : 0.5, 22);
    Sound.play(e.isBoss ? 'bossdie' : 'die', e.isBoss ? 0.9 : 0.4);
    this.player.onKill();
    if (e.isBoss) {
      this.pickups.push(new MeatPickup(this, e.x, e.y));
      Effects.shake(10, 0.6);
      this.setState('bossdown');
      for (const other of this.enemies) other.takeDamage(999, e.x, e.y, 0);   // sisa musuh ikut tumbang
    } else if (Math.random() < this.player.meatChance) {
      this.pickups.push(new MeatPickup(this, e.x, e.y));
    }
  }

  onPlayerDead() {
    this.setState('dying');
  }

  // ------------------------------------------------------------ update
  update(dt) {
    if (Input.wasPressed('mute')) Sound.toggleMute();
    Effects.update(dt);
    this.fps += (1 / Math.max(dt, 0.0001) - this.fps) * 0.05;

    if (this.state === 'paused') { this.updatePaused(); return; }
    if (this.state === 'gameover' || this.state === 'victory') { this.updateEnd(); return; }
    if (this.state === 'upgrade') { this.updateUpgrade(); return; }

    if (Input.wasPressed('pause') && this.state !== 'dying') {
      this.prevState = this.state;
      this.setState('paused');
      return;
    }

    this.stateTime += dt;
    this.updateWorld(dt);

    switch (this.state) {
      case 'intro':
        if (this.stateTime > 1.8) this.setState('playing');
        break;
      case 'playing':
        this.updateSpawning(dt);
        if (this.queue.length === 0 && this.enemies.length === 0) {
          this.player.heal(2);
          Sound.play('clear', 0.5);
          this.setState('cleared');
        }
        break;
      case 'cleared':
        if (this.stateTime > 1.5) {
          this.upgradeChoices = Upgrades.pick(this.player, 3);
          this.setState('upgrade');
        }
        break;
      case 'bossdown':
        if (this.stateTime > 2.2) this.finish('victory');
        break;
      case 'dying':
        if (this.stateTime > 1.4) this.finish('gameover');
        break;
    }
  }

  updateWorld(dt) {
    if (Effects.frozen()) return;       // jeda singkat saat serangan mengenai
    this.time += dt;
    this.player.update(dt);
    for (const e of this.enemies) e.update(dt);
    this.separateEnemies();
    for (const a of this.arrows) a.update(dt);
    for (const p of this.pickups) p.update(dt);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.arrows = this.arrows.filter((a) => !a.dead);
    this.pickups = this.pickups.filter((p) => !p.dead);
    this.camera.follow(this.player, dt);
  }

  // Musuh yang bertumpuk saling mendorong supaya tidak menyatu jadi satu titik
  separateEnemies() {
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const min = (a.r + b.r) * 0.9;
        if (dist > 0 && dist < min) {
          const push = (min - dist) / 2;
          const wa = a.isBoss ? 0.1 : 1, wb = b.isBoss ? 0.1 : 1;
          a.x -= (dx / dist) * push * wa;
          a.y -= (dy / dist) * push * wa;
          b.x += (dx / dist) * push * wb;
          b.y += (dy / dist) * push * wb;
        }
      }
    }
  }

  updateSpawning(dt) {
    if (this.queue.length === 0) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnEnemy(this.queue.shift());
      this.spawnTimer = Math.max(0.35, 1.0 - 0.07 * this.wave);
    }
  }

  updateUpgrade() {
    const picks = ['pick1', 'pick2', 'pick3'];
    for (let i = 0; i < this.upgradeChoices.length; i++) {
      const rect = this.cardRect(i);
      const clicked = UI.hover(rect.x, rect.y, rect.w, rect.h) && Input.clicked;
      if (Input.wasPressed(picks[i]) || clicked) {
        Upgrades.take(this.player, this.upgradeChoices[i]);
        Input.consumeClick();
        Sound.play('upgrade', 0.6);
        this.startWave(this.wave + 1);
        return;
      }
    }
  }

  updatePaused() {
    if (Input.wasPressed('pause')) this.setState(this.prevState);
  }

  updateEnd() {
    if (Input.wasPressed('confirm')) Game.changeScene(new ArenaScene());
    if (Input.wasPressed('pause')) Game.changeScene(new MenuScene());
  }

  finish(result) {
    this.newRecord = Save.update(this.score, this.wave);
    this.setState(result);
    Sound.jingle(result === 'victory' ? 'victory' : 'defeat');
  }

  cardRect(i) {
    return { x: 90 + i * 282, y: 150, w: 264, h: 270 };
  }

  // ------------------------------------------------------------ gambar
  draw(ctx) {
    ctx.clearRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    this.camera.begin(ctx);
    const o = Effects.shakeOffset();
    ctx.translate(o.x, o.y);
    Ground.draw(ctx, this.camera.x, this.camera.y, this.camera.w, this.camera.h);

    // semua benda digambar urut dari atas ke bawah supaya tumpang tindihnya benar
    const drawables = [].concat(this.props, this.pickups, this.enemies, this.arrows, [this.player]);
    drawables.sort((a, b) => a.sortY - b.sortY);
    for (const d of drawables) d.draw(ctx);
    Effects.drawWorld(ctx);
    if (CONFIG.DEBUG) this.drawDebug(ctx);
    this.camera.end(ctx);

    this.drawHUD(ctx);
    this.drawOverlay(ctx);
  }

  drawDebug(ctx) {
    ctx.strokeStyle = 'rgba(255, 60, 60, 0.9)';
    ctx.lineWidth = 2;
    for (const s of this.solids) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeRect(this.bounds.x, this.bounds.y, this.bounds.w, this.bounds.h);
  }

  drawHUD(ctx) {
    const p = this.player;
    UI.hearts(ctx, p.hp, p.maxHp, 12, 10);
    this.drawDodge(ctx, 14, 52);

    // gelombang + sisa musuh
    const left = this.enemies.length + this.queue.length;
    UI.text(ctx, 'Gelombang ' + this.wave + '/' + CONFIG.TOTAL_WAVES, 480, 30, 24, '#fff3c4', 'center');
    UI.text(ctx, 'Musuh: ' + left, 480, 52, 16, '#ffd0d0', 'center');

    // skor
    UI.text(ctx, 'Skor ' + this.score, 946, 30, 24, '#ffffff', 'right');
    UI.text(ctx, 'Rekor ' + Save.best.score, 946, 52, 15, '#ffe08a', 'right');

    // bar nyawa boss
    for (const e of this.enemies) {
      if (!e.isBoss || e.state === 'spawn') continue;
      const w = 420, x = 270, y = 70;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(x - 3, y - 3, w + 6, 20);
      ctx.fillStyle = '#b01e2a';
      ctx.fillRect(x, y, w * Math.max(0, e.hp / e.maxHp), 14);
      UI.text(ctx, CONFIG.BOSS_NAME.toUpperCase(), 480, y + 12, 14, '#fff', 'center');
    }

    // daftar upgrade yang dimiliki
    let line = 0;
    for (const u of Upgrades.pool) {
      const n = p.upgrades[u.id];
      if (!n) continue;
      UI.text(ctx, u.name + ' x' + n, 14, 520 - line * 17, 13, '#d8f0ff', 'left', '#000');
      line++;
    }
    UI.text(ctx, Sound.muted ? 'M: suara mati' : 'M: suara hidup', 946, 530, 13, '#cfd8e0', 'right');

    if (CONFIG.DEBUG) UI.text(ctx, 'FPS ' + Math.round(this.fps) + '  musuh ' + this.enemies.length, 14, 80, 14, '#fff');
  }

  // Bar menghindar: terisi seiring jeda guling selesai, berdenyut saat siap dipakai
  drawDodge(ctx, x, y) {
    const p = this.player;
    const total = 0.9 * p.rollCdMult;
    const ready = p.rollCd <= 0;
    const fill = ready ? 1 : 1 - Math.min(1, p.rollCd / total);
    const w = 190, h = 24;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 7);

    UI.roundRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(10, 16, 28, 0.72)';
    ctx.fill();
    ctx.save();
    UI.roundRect(ctx, x, y, w, h, 12);
    ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    if (ready) { g.addColorStop(0, '#9ff0ff'); g.addColorStop(1, '#2fa8d8'); }
    else { g.addColorStop(0, '#5f86a6'); g.addColorStop(1, '#34546e'); }
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w * fill, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';       // kilap tipis di bagian atas bar
    ctx.fillRect(x, y + 2, w * fill, 5);
    ctx.restore();
    UI.roundRect(ctx, x, y, w, h, 12);
    ctx.lineWidth = 3;
    ctx.strokeStyle = ready ? 'rgba(190, 245, 255, ' + (0.65 + 0.35 * pulse) + ')' : '#c9d4de';
    ctx.stroke();

    UI.text(ctx, ready ? 'MENGHINDAR SIAP' : 'MENGHINDAR', x + w / 2, y + 17, 15, ready ? '#ffffff' : '#d5e3ee', 'center', '#0b1c2c');
    UI.text(ctx, 'K / Shift / Klik Kanan', x + 4, y + h + 15, 12, '#bcd2e4', 'left', '#0b1c2c');
  }

  drawOverlay(ctx) {
    if (['intro', 'playing', 'cleared', 'bossdown'].includes(this.state)) Input.cursor = 'crosshair';
    const W = CONFIG.WIDTH, H = CONFIG.HEIGHT;
    if (this.state === 'intro') {
      const a = this.stateTime < 0.3 ? this.stateTime / 0.3 : (this.stateTime > 1.5 ? Math.max(0, (1.8 - this.stateTime) / 0.3) : 1);
      ctx.globalAlpha = a;
      if (this.wave === CONFIG.TOTAL_WAVES) {
        UI.text(ctx, 'GELOMBANG TERAKHIR', 480, 250, 46, '#ff6b6b', 'center');
        UI.text(ctx, CONFIG.BOSS_NAME + ' ' + CONFIG.BOSS_TITLE + ' menyerbu kamp Valoria!', 480, 290, 22, '#ffffff', 'center');
      } else {
        UI.text(ctx, 'GELOMBANG ' + this.wave, 480, 250, 52, '#fff3c4', 'center');
        if (this.wave === 1) UI.text(ctx, 'Pertahankan kamp pengungsi Valoria!', 480, 290, 22, '#ffffff', 'center');
      }
      ctx.globalAlpha = 1;
      if (this.wave === 1) {
        UI.text(ctx, 'WASD gerak  |  J / Klik Kiri tebas  |  K / Klik Kanan menghindar  |  Esc jeda', 480, 505, 16, '#ffffff', 'center');
      }
    } else if (this.state === 'cleared') {
      UI.text(ctx, 'Gelombang ' + this.wave + ' selesai!', 480, 250, 44, '#a8ff9c', 'center');
    } else if (this.state === 'bossdown') {
      UI.text(ctx, CONFIG.BOSS_NAME.toUpperCase() + ' TUMBANG!', 480, 250, 46, '#ffd86b', 'center');
    } else if (this.state === 'upgrade') {
      this.drawUpgrade(ctx);
    } else if (this.state === 'paused') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, W, H);
      UI.panel(ctx, 300, 130, 360, 290, 'wood');
      UI.text(ctx, 'DIJEDA', 480, 195, 42, '#fff3c4', 'center', '#2a1608');
      if (UI.button(ctx, 'LANJUT', 340, 225, 280, 56)) this.setState(this.prevState);
      if (UI.button(ctx, 'MENU UTAMA', 340, 305, 280, 56, 'red')) Game.changeScene(new MenuScene());
      UI.text(ctx, 'Esc: lanjut', 480, 395, 16, '#e8d6b0', 'center', '#2a1608');
    } else if (this.state === 'gameover' || this.state === 'victory') {
      this.drawEnd(ctx);
    }
  }

  drawUpgrade(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    UI.text(ctx, 'PILIH UPGRADE', 480, 100, 42, '#fff3c4', 'center');
    UI.text(ctx, 'Klik kartu atau tekan 1 / 2 / 3', 480, 128, 17, '#ffffff', 'center');
    for (let i = 0; i < this.upgradeChoices.length; i++) {
      const u = this.upgradeChoices[i];
      const r = this.cardRect(i);
      const over = UI.hover(r.x, r.y, r.w, r.h);
      UI.panel(ctx, r.x, r.y - (over ? 6 : 0), r.w, r.h, 'paper');
      const ty = r.y - (over ? 6 : 0);
      UI.text(ctx, String(i + 1), r.x + 28, ty + 40, 34, '#7a3b10', 'center', '#fff3d8');
      UI.text(ctx, u.name, r.x + r.w / 2, ty + 110, 26, '#3a2008', 'center', '#f6e7c6');
      // deskripsi dipecah per kata agar muat di kartu
      const words = u.desc.split(' ');
      let row = '';
      let y = ty + 160;
      for (const w of words) {
        if ((row + ' ' + w).length > 22) { UI.text(ctx, row.trim(), r.x + r.w / 2, y, 18, '#4a2f12', 'center', '#f6e7c6'); row = ''; y += 24; }
        row += ' ' + w;
      }
      UI.text(ctx, row.trim(), r.x + r.w / 2, y, 18, '#4a2f12', 'center', '#f6e7c6');
      const have = this.player.upgrades[u.id] || 0;
      if (have > 0) UI.text(ctx, 'dimiliki: ' + have, r.x + r.w / 2, ty + 250, 15, '#6a4a22', 'center', '#f6e7c6');
    }
  }

  drawEnd(ctx) {
    const win = this.state === 'victory';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    UI.panel(ctx, 230, 36, 500, 470, 'paper');
    UI.text(ctx, win ? 'KAMU MENANG!' : 'KAMU GUGUR', 480, 100, 46, win ? '#2e7d32' : '#b3261e', 'center', '#fff3d8');
    const sub = win
      ? [CONFIG.BOSS_NAME + ' tumbang dan kamp Valoria selamat.', 'Perjalanan merebut kastil baru dimulai...']
      : ['Pasukan Legiun terlalu kuat kali ini.', 'Bangkit dan coba lagi, Kapten!'];
    UI.text(ctx, sub[0], 480, 138, 17, '#4a2f12', 'center', '#f6e7c6');
    UI.text(ctx, sub[1], 480, 162, 17, '#4a2f12', 'center', '#f6e7c6');
    const mins = Math.floor(this.time / 60), secs = Math.floor(this.time % 60);
    const rows = [
      ['Skor', this.score + (this.newRecord ? '  (REKOR BARU!)' : '')],
      ['Gelombang', this.wave + ' / ' + CONFIG.TOTAL_WAVES],
      ['Musuh dikalahkan', String(this.kills)],
      ['Waktu', mins + ':' + String(secs).padStart(2, '0')]
    ];
    rows.forEach((r, i) => {
      UI.text(ctx, r[0], 275, 222 + i * 34, 22, '#4a2f12', 'left', '#f6e7c6');
      UI.text(ctx, r[1], 685, 222 + i * 34, 22, '#7a3b10', 'right', '#f6e7c6');
    });
    if (UI.button(ctx, 'MAIN LAGI (Enter)', 290, 372, 380, 54, 'blue', 24)) Game.changeScene(new ArenaScene());
    else if (UI.button(ctx, 'MENU UTAMA (Esc)', 290, 440, 380, 54, 'red', 24)) Game.changeScene(new MenuScene());
  }
}
