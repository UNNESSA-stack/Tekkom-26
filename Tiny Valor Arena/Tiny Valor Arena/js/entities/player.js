// Pemain (Leo): gerak 8 arah, tebas, guling (kebal sesaat), terluka, pulih.
// Nyawa dihitung dalam "seperempat hati": 12 poin = 3 hati.
class Player {
  constructor(world, x, y) {
    this.world = world;          // scene arena (berisi musuh, benda padat, batas)
    this.x = x;                  // posisi kaki karakter di dunia
    this.y = y;
    this.r = 15;                 // radius tabrakan

    // statistik dasar (bisa berubah lewat upgrade)
    this.maxHp = 12;
    this.hp = 12;
    this.speed = 165;            // piksel per detik
    this.damage = 2;
    this.attackSpeed = 1;
    this.reach = 78;             // jangkauan tebasan
    this.armor = 0;              // pengurang damage yang diterima
    this.rollCdMult = 1;
    this.meatChance = 0.18;      // peluang musuh menjatuhkan daging
    this.drainEvery = 0;         // 0 = tidak aktif; N = pulih tiap N kill
    this.upgrades = {};          // id upgrade -> berapa kali diambil

    // status
    this.state = 'idle';         // idle, run, attack, roll, hurt, dead
    this.stateTime = 0;
    this.aimX = 1;               // arah hadap/serang terakhir
    this.aimY = 0;
    this.facingX = 1;            // 1 = kanan, -1 = kiri (untuk membalik sprite)
    this.invincible = 0;         // sisa waktu kebal
    this.rollCd = 0;             // sisa jeda guling
    this.rollDirX = 0;
    this.rollDirY = 0;
    this.hitDone = false;        // tebasan ini sudah mengenai musuh atau belum
    this.kbX = 0;                // kecepatan dorongan (knockback)
    this.kbY = 0;
    this.killCounter = 0;
    this.clock = 0;

    this.sprite = new AnimatedSprite({
      idle: { image: Assets.get('warriorIdle'), frames: 8, fps: 8 },
      run: { image: Assets.get('warriorRun'), frames: 6, fps: 12 },
      attack: { image: Assets.get('warriorAttack'), frames: 4, fps: 14, loop: false }
    }, 192);
    this.sprite.play('idle');
  }

  get sortY() { return this.y; }

  update(dt) {
    this.clock += dt;
    if (this.state === 'dead') {
      this.sprite.update(dt);
      return;
    }
    this.rollCd = Math.max(0, this.rollCd - dt);
    this.invincible = Math.max(0, this.invincible - dt);
    this.stateTime += dt;
    const dir = Input.axis();

    if (this.state === 'idle' || this.state === 'run') {
      this.moveFree(dt, dir);
      if (Input.wasPressed('attack')) this.startAttack(dir);
      else if (Input.wasPressed('roll') && this.rollCd <= 0) this.startRoll(dir);
    } else if (this.state === 'attack') {
      this.updateAttack(dt);
    } else if (this.state === 'roll') {
      this.updateRoll(dt);
    } else if (this.state === 'hurt') {
      if (this.stateTime >= 0.22) this.state = 'idle';
    }

    // dorongan dari serangan musuh, meluruh cepat
    this.x += this.kbX * dt;
    this.y += this.kbY * dt;
    const decay = Math.exp(-9 * dt);
    this.kbX *= decay;
    this.kbY *= decay;

    // dorong keluar dari benda padat dan batas arena
    const body = { x: this.x, y: this.y, r: this.r };
    Physics.resolve(body, this.world.solids, this.world.bounds);
    this.x = body.x;
    this.y = body.y;

    this.sprite.update(dt);
  }

  moveFree(dt, dir) {
    if (dir.x !== 0 || dir.y !== 0) {
      this.x += dir.x * this.speed * dt;
      this.y += dir.y * this.speed * dt;
      this.aimX = dir.x;
      this.aimY = dir.y;
      if (dir.x !== 0) this.facingX = dir.x > 0 ? 1 : -1;
      this.state = 'run';
      this.sprite.play('run');
    } else {
      this.state = 'idle';
      this.sprite.play('idle');
    }
  }

  // ---- Tebas ----
  startAttack(dir) {
    if (Input.attackByMouse && this.aimAtCursor()) {
      // klik kiri: tebas persis ke arah kursor
    } else {
      if (dir.x !== 0 || dir.y !== 0) { this.aimX = dir.x; this.aimY = dir.y; }
      this.assistAim();
    }
    if (this.aimX !== 0) this.facingX = this.aimX > 0 ? 1 : -1;
    this.state = 'attack';
    this.stateTime = 0;
    this.hitDone = false;
    this.sprite.animations.attack.fps = 14 * this.attackSpeed;
    this.sprite.play('attack', true);
    Sound.play('sword', 0.4);
  }

  // Arahkan serangan ke kursor mouse. Mengembalikan false jika kursor terlalu dekat dengan pemain.
  aimAtCursor() {
    const cam = this.world.camera;
    const dx = cam.x + Input.mouse.x - this.x;
    const dy = cam.y + Input.mouse.y - (this.y - 18);
    const len = Math.hypot(dx, dy);
    if (len < 8) return false;
    this.aimX = dx / len;
    this.aimY = dy / len;
    return true;
  }

  // Bantuan bidik: jika ada musuh dekat di sekitar arah hadap, arahkan tebasan ke sana
  assistAim() {
    let best = null;
    let bestDist = 140;
    for (const e of this.world.enemies) {
      if (!e.targetable()) continue;
      const dx = e.x - this.x, dy = e.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < bestDist && (dx * this.aimX + dy * this.aimY) / (dist || 1) > 0.4) {
        best = { x: dx / dist, y: dy / dist };
        bestDist = dist;
      }
    }
    if (best) { this.aimX = best.x; this.aimY = best.y; }
  }

  updateAttack(dt) {
    // sedikit maju ke depan di awal tebasan
    if (this.stateTime < 0.12) {
      this.x += this.aimX * 90 * dt;
      this.y += this.aimY * 90 * dt;
    }
    if (!this.hitDone && this.stateTime >= 0.14 / this.attackSpeed) {
      this.hitDone = true;
      this.swing();
    }
    if (this.sprite.finished) {
      this.state = 'idle';
      this.sprite.play('idle');
    }
  }

  // Tebasan mengenai semua musuh dalam kipas di depan pemain
  swing() {
    let hits = 0;
    for (const e of this.world.enemies) {
      if (!e.targetable()) continue;
      const dx = e.x - this.x, dy = e.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > this.reach + e.r) continue;
      const dot = dist === 0 ? 1 : (dx * this.aimX + dy * this.aimY) / dist;
      if (dot < 0.25) continue;       // di luar kipas depan
      e.takeDamage(this.damage, this.x, this.y, 190);
      hits++;
    }
    if (hits > 0) {
      Effects.hitStop(0.045);
      Effects.shake(3, 0.12);
      Sound.play('hit', 0.5);
    }
  }

  // ---- Guling ----
  startRoll(dir) {
    let dx = dir.x, dy = dir.y;
    if (dx === 0 && dy === 0) {
      // tanpa tombol arah: klik kanan menghindar ke arah kursor, tombol K ke arah hadap terakhir
      if (Input.rollByMouse && this.aimAtCursor()) { dx = this.aimX; dy = this.aimY; }
      else { dx = this.aimX; dy = this.aimY; }
    }
    const len = Math.hypot(dx, dy) || 1;
    this.rollDirX = dx / len;
    this.rollDirY = dy / len;
    if (this.rollDirX !== 0) this.facingX = this.rollDirX > 0 ? 1 : -1;
    this.state = 'roll';
    this.stateTime = 0;
    this.invincible = Math.max(this.invincible, 0.28);
    this.rollCd = 0.9 * this.rollCdMult;
    this.sprite.play('run');
    Effects.puff(this.x, this.y + 4, 'dust', 0.7);
    Sound.play('roll', 0.45);
  }

  updateRoll(dt) {
    this.x += this.rollDirX * 295 * dt;
    this.y += this.rollDirY * 295 * dt;
    if (this.stateTime >= 0.24) {
      this.state = 'idle';
      this.sprite.play('idle');
    }
  }

  // ---- Terluka dan pulih ----
  // fromX/fromY = posisi penyerang (untuk arah dorongan). Mengembalikan true jika kena.
  hurt(amount, fromX, fromY) {
    if (this.state === 'dead' || this.invincible > 0) return false;
    const dmg = Math.max(1, amount - this.armor);
    this.hp -= dmg;
    this.invincible = 1.0;
    const dx = this.x - fromX, dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.kbX = (dx / len) * 240;
    this.kbY = (dy / len) * 240;
    this.state = 'hurt';
    this.stateTime = 0;
    this.sprite.play('idle');
    Effects.shake(6, 0.22);
    Effects.hitStop(0.06);
    Effects.popup(this.x, this.y - 56, '-' + dmg, '#ff6b6b');
    Sound.play('hurt', 0.55);
    if (this.hp <= 0) {
      this.hp = 0;
      this.state = 'dead';
      this.world.onPlayerDead();
    }
    return true;
  }

  heal(amount) {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    if (this.hp > before) Effects.popup(this.x, this.y - 56, '+' + (this.hp - before), '#7dff8a');
  }

  // Dipanggil arena setiap musuh kalah (untuk upgrade Haus Darah)
  onKill() {
    if (this.drainEvery > 0) {
      this.killCounter++;
      if (this.killCounter >= this.drainEvery) {
        this.killCounter = 0;
        this.heal(2);
      }
    }
  }

  draw(ctx) {
    // bayangan oval di bawah kaki
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 6, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    let alpha = 1;
    if (this.state === 'roll') alpha = 0.6;
    else if (this.state === 'dead') alpha = 0.45;
    else if (this.invincible > 0 && Math.floor(this.clock * 20) % 2 === 0) alpha = 0.4;   // berkedip saat kebal
    // sprite digeser 18 piksel ke atas agar kaki pas di titik (x, y)
    this.sprite.draw(ctx, this.x, this.y - 18, this.facingX < 0, alpha);

    if (CONFIG.DEBUG) {
      ctx.strokeStyle = 'rgba(80, 255, 80, 0.9)';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
