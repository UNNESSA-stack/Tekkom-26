// Musuh. Kelas dasar Enemy berisi hal yang sama (nyawa, dorongan, gambar),
// lalu tiap jenis (Warrior, Archer, Lancer, Boss) menulis sendiri perilakunya di think().
// Setiap musuh punya "state" (keadaan): spawn -> chase -> windup/telegraph -> serang -> recover -> chase ...
class Enemy {
  constructor(world, x, y, cfg) {
    this.world = world;
    this.x = x;
    this.y = y;
    this.type = cfg.type;
    this.r = cfg.r;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.speed = cfg.speed;
    this.damage = cfg.damage;
    this.score = cfg.score;
    this.scale = cfg.scale || 1;
    this.offsetY = cfg.offsetY || -18;    // geser sprite ke atas agar kaki pas di titik (x, y)
    this.stunTime = cfg.stunTime === undefined ? 0.2 : cfg.stunTime;   // lama terhenti saat kena
    this.isBoss = false;

    this.state = 'spawn';                 // musuh muncul dulu (kebal dan transparan) selama spawnTime
    this.stateTime = 0;
    this.spawnTime = 0.7;
    this.stun = 0;
    this.cooldown = 0.6 + Math.random() * 0.6;
    this.kbX = 0;
    this.kbY = 0;
    this.flash = 0;
    this.facingX = -1;
    this.dead = false;
    this.clock = Math.random() * 10;
  }

  get sortY() { return this.y; }

  // Pakai gambar kustom dari ENEMY_SKINS jika ada; jika tidak, pakai sprite Tiny Swords bawaan.
  useSkin(fallbackFactory) {
    const sprite = buildSkinSprite(this.type);
    if (sprite) {
      this.sprite = sprite;
      this.offsetY = 0;                      // kaki sprite kustom tepat di titik (x, y)
      this.scale = 1;
      this.skinHeight = sprite.height;
      const skin = ENEMY_SKINS[this.type];
      if (skin.radius) this.r = skin.radius;
    } else {
      this.sprite = fallbackFactory();
      this.skinHeight = 74;
    }
  }

  // Bisa dikenai serangan pemain?
  targetable() {
    return !this.dead && this.state !== 'spawn';
  }

  setState(name) {
    this.state = name;
    this.stateTime = 0;
  }

  takeDamage(amount, fromX, fromY, knock = 160) {
    if (!this.targetable()) return;
    this.hp -= amount;
    this.flash = 0.12;
    const dx = this.x - fromX, dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    const resist = this.isBoss ? 0.15 : 1;       // boss hampir tidak terdorong
    this.kbX = (dx / len) * knock * resist;
    this.kbY = (dy / len) * knock * resist;
    this.stun = this.stunTime;
    this.onHurt();
    Effects.popup(this.x, this.y - 60 * this.scale, String(amount), '#ffffff');
    if (this.hp <= 0) {
      this.dead = true;
      this.world.onEnemyKilled(this);
    }
  }

  onHurt() { /* diganti subclass bila serangan harus terputus saat kena */ }

  update(dt) {
    this.clock += dt;
    this.stateTime += dt;
    this.flash = Math.max(0, this.flash - dt);

    if (this.state === 'spawn') {
      if (this.stateTime >= this.spawnTime) this.setState('chase');
    } else if (this.stun > 0) {
      this.stun -= dt;
    } else {
      this.think(dt);
    }

    // dorongan karena terkena serangan
    this.x += this.kbX * dt;
    this.y += this.kbY * dt;
    const decay = Math.exp(-10 * dt);
    this.kbX *= decay;
    this.kbY *= decay;

    const body = { x: this.x, y: this.y, r: this.r };
    Physics.resolve(body, this.world.solids, this.world.bounds);
    this.x = body.x;
    this.y = body.y;
    this.sprite.update(dt);
  }

  // Jarak dan arah (sudah dinormalkan) ke pemain
  toPlayer() {
    const p = this.world.player;
    const dx = p.x - this.x, dy = p.y - this.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    return { dx: dx / dist, dy: dy / dist, dist };
  }

  moveToward(dx, dy, speed, dt) {
    this.x += dx * speed * dt;
    this.y += dy * speed * dt;
    if (Math.abs(dx) > 0.2) this.facingX = dx > 0 ? 1 : -1;
  }

  think(dt) { /* diisi subclass */ }

  draw(ctx) {
    // bayangan
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 6, this.r * 1.3, this.r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    this.drawTelegraph(ctx);

    let alpha = 1;
    if (this.state === 'spawn') alpha = 0.25 + 0.35 * Math.abs(Math.sin(this.stateTime * 14));
    ctx.save();
    if (this.flash > 0 && 'filter' in ctx) ctx.filter = 'brightness(2.4)';   // kilatan putih saat kena
    this.sprite.draw(ctx, this.x, this.y + this.offsetY, this.facingX > 0, alpha, this.scale);
    ctx.restore();

    if (CONFIG.DEBUG) {
      ctx.strokeStyle = 'rgba(255, 60, 60, 0.9)';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawTelegraph(ctx) { /* peringatan serangan, diisi subclass */ }
}

// ---------------------------------------------------------------- Prajurit (jarak dekat)
class Warrior extends Enemy {
  constructor(world, x, y, mult) {
    super(world, x, y, { type: 'warrior', r: 16, hp: Math.round(6 * mult.hp), speed: 85 * mult.speed, damage: 2, score: 10 });
    this.useSkin(() => new AnimatedSprite({
      idle: { image: Assets.get('redWarIdle'), frames: 8, fps: 8 },
      run: { image: Assets.get('redWarRun'), frames: 6, fps: 12 },
      attack: { image: Assets.get('redWarAtk'), frames: 4, fps: 6.5, loop: false }
    }, 192));
    this.sprite.play('run');
  }

  onHurt() {
    if (this.state === 'windup' || this.state === 'strike') {   // serangan terputus
      this.setState('chase');
      this.cooldown = 0.5;
    }
  }

  think(dt) {
    this.cooldown -= dt;
    const t = this.toPlayer();
    if (this.state === 'chase') {
      if (t.dist > 40) { this.moveToward(t.dx, t.dy, this.speed, dt); this.sprite.play('run'); }
      else this.sprite.play('idle');
      if (t.dist < 54 && this.cooldown <= 0) {
        this.setState('windup');
        this.sprite.play('attack', true);
        if (Math.abs(t.dx) > 0.2) this.facingX = t.dx > 0 ? 1 : -1;
      }
    } else if (this.state === 'windup') {
      if (this.stateTime >= 0.42) {
        this.setState('strike');
        if (t.dist < 74) this.world.player.hurt(this.damage, this.x, this.y);
      }
    } else if (this.state === 'strike') {
      if (this.stateTime >= 0.22) this.setState('recover');
    } else if (this.state === 'recover') {
      this.sprite.play('idle');
      if (this.stateTime >= 0.6) {
        this.setState('chase');
        this.cooldown = 0.3;
      }
    }
  }
}

// ---------------------------------------------------------------- Pemanah (jarak jauh)
class Archer extends Enemy {
  constructor(world, x, y, mult) {
    super(world, x, y, { type: 'archer', r: 14, hp: Math.round(4 * mult.hp), speed: 72 * mult.speed, damage: 2, score: 15 });
    this.useSkin(() => new AnimatedSprite({
      idle: { image: Assets.get('redArIdle'), frames: 6, fps: 8 },
      run: { image: Assets.get('redArRun'), frames: 4, fps: 10 },
      shoot: { image: Assets.get('redArShoot'), frames: 8, fps: 13, loop: false }
    }, 192));
    this.sprite.play('run');
    this.shootTimer = 1 + Math.random();
    this.fired = false;
  }

  onHurt() {
    if (this.state === 'windup') {
      this.setState('chase');
      this.shootTimer = 0.8;
    }
  }

  think(dt) {
    const t = this.toPlayer();
    if (this.state === 'chase') {
      this.shootTimer -= dt;
      if (t.dist < 180) { this.moveToward(-t.dx, -t.dy, this.speed * 1.1, dt); this.sprite.play('run'); }   // menjauh
      else if (t.dist > 300) { this.moveToward(t.dx, t.dy, this.speed, dt); this.sprite.play('run'); }       // mendekat
      else { this.sprite.play('idle'); if (Math.abs(t.dx) > 0.2) this.facingX = t.dx > 0 ? 1 : -1; }
      if (this.shootTimer <= 0 && t.dist < 440) {
        this.setState('windup');
        this.fired = false;
        this.sprite.play('shoot', true);
      }
    } else if (this.state === 'windup') {
      if (Math.abs(t.dx) > 0.2) this.facingX = t.dx > 0 ? 1 : -1;
      if (!this.fired && this.stateTime >= 0.42) {     // anak panah dilepas di tengah animasi
        this.fired = true;
        this.world.arrows.push(new Arrow(this.world, this.x, this.y, t.dx, t.dy, this.damage));
        Sound.play('shoot', 0.45);
      }
      if (this.stateTime >= 0.62) {
        this.setState('chase');
        this.shootTimer = 1.6 + Math.random() * 0.8;
      }
    }
  }
}

// ---------------------------------------------------------------- Pemburu tombak (menyerbu)
class Lancer extends Enemy {
  constructor(world, x, y, mult) {
    super(world, x, y, { type: 'lancer', r: 16, hp: Math.round(5 * mult.hp), speed: 105 * mult.speed, damage: 3, score: 20, offsetY: -30 });
    this.useSkin(() => new AnimatedSprite({
      idle: { image: Assets.get('redLanIdle'), frames: 12, fps: 10 },
      run: { image: Assets.get('redLanRun'), frames: 6, fps: 12 },
      attack: { image: Assets.get('redLanAtk'), frames: 3, fps: 9 }
    }, 320));
    this.sprite.play('run');
    this.dirX = 1;
    this.dirY = 0;
    this.hitDone = false;
  }

  onHurt() {
    if (this.state === 'telegraph') {
      this.setState('chase');
      this.cooldown = 0.8;
    }
  }

  think(dt) {
    this.cooldown -= dt;
    const t = this.toPlayer();
    if (this.state === 'chase') {
      this.moveToward(t.dx, t.dy, this.speed, dt);
      this.sprite.play('run');
      if (t.dist < 300 && t.dist > 90 && this.cooldown <= 0) {
        this.setState('telegraph');
        Sound.play('warn', 0.4);
        // sprite kustom: animasi serang berjalan terus dari aba-aba (gada diangkat) sampai ayunan
        this.sprite.play(this.sprite instanceof SkinSprite ? 'attack' : 'idle', true);
      }
    } else if (this.state === 'telegraph') {
      // membidik pemain sampai sesaat sebelum menyerbu
      if (this.stateTime < 0.4) { this.dirX = t.dx; this.dirY = t.dy; }
      if (Math.abs(this.dirX) > 0.2) this.facingX = this.dirX > 0 ? 1 : -1;
      if (this.stateTime >= 0.55) {
        this.setState('dash');
        Sound.play('charge', 0.5);
        this.hitDone = false;
        if (!(this.sprite instanceof SkinSprite)) this.sprite.play('attack', true);
      }
    } else if (this.state === 'dash') {
      this.x += this.dirX * 430 * dt;
      this.y += this.dirY * 430 * dt;
      const p = this.world.player;
      if (!this.hitDone && Math.hypot(p.x - this.x, p.y - this.y) < this.r + p.r + 12) {
        this.hitDone = true;
        p.hurt(this.damage, this.x, this.y);
      }
      if (this.stateTime >= 0.38) this.setState('recover');
    } else if (this.state === 'recover') {
      this.sprite.play('idle');
      if (this.stateTime >= 0.9) {
        this.setState('chase');
        this.cooldown = 1.2 + Math.random();
      }
    }
  }

  drawTelegraph(ctx) {
    if (this.state !== 'telegraph') return;
    // garis jalur serbuan + tanda seru
    ctx.strokeStyle = 'rgba(255, 70, 70, ' + (0.35 + 0.3 * Math.sin(this.stateTime * 30)) + ')';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x + this.dirX * 165, this.y + this.dirY * 165);
    ctx.stroke();
    ctx.fillStyle = '#ff4646';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', this.x, this.y - this.skinHeight - 14);
    ctx.textAlign = 'left';
  }
}

// ---------------------------------------------------------------- Boss (nama diatur di CONFIG.BOSS_NAME)
class Boss extends Enemy {
  constructor(world, x, y, mult) {
    super(world, x, y, { type: 'boss', r: 26, hp: 80, speed: 78, damage: 4, score: 500, scale: 1.35, offsetY: -26, stunTime: 0 });
    this.isBoss = true;
    this.spawnTime = 1.2;
    this.useSkin(() => new AnimatedSprite({
      idle: { image: Assets.get('bossIdle'), frames: 8, fps: 8 },
      run: { image: Assets.get('bossRun'), frames: 6, fps: 11 },
      attack: { image: Assets.get('bossAtk'), frames: 4, fps: 6, loop: false }
    }, 192));
    this.sprite.play('run');
    this.enraged = false;
    this.slamRadius = 125;
  }

  think(dt) {
    this.cooldown -= dt;
    const t = this.toPlayer();

    // fase 2: nyawa di bawah separuh -> lebih cepat dan memanggil pasukan (sekali)
    if (!this.enraged && this.hp <= this.maxHp / 2) {
      this.enraged = true;
      this.speed *= 1.35;
      Effects.shake(9, 0.5);
      Effects.popup(this.x, this.y - 110, 'MENGAMUK!', '#ff7b3a');
      for (let i = 0; i < 3; i++) this.world.spawnEnemy('warrior', this.x + (i - 1) * 90, this.y + 70);
    }

    if (this.state === 'chase') {
      if (t.dist > 70) { this.moveToward(t.dx, t.dy, this.speed, dt); this.sprite.play('run'); }
      else this.sprite.play('idle');
      if (t.dist < 130 && this.cooldown <= 0) {
        this.setState('windup');
        this.sprite.play('attack', true);
      }
    } else if (this.state === 'windup') {
      if (this.stateTime >= 0.75) {
        this.setState('slam');
        const p = this.world.player;
        if (Math.hypot(p.x - this.x, p.y - this.y) < this.slamRadius + p.r) p.hurt(this.damage, this.x, this.y);
        Effects.shake(9, 0.3);
        Effects.puff(this.x, this.y, 'explosion', 0.9, 20);
        Sound.play('slam', 0.8);
      }
    } else if (this.state === 'slam') {
      if (this.stateTime >= 0.25) this.setState('recover');
    } else if (this.state === 'recover') {
      this.sprite.play('idle');
      if (this.stateTime >= (this.enraged ? 0.6 : 1.0)) {
        this.setState('chase');
        this.cooldown = this.enraged ? 0.4 : 1.0;
      }
    }
  }

  drawTelegraph(ctx) {
    if (this.state !== 'windup') return;
    // lingkaran merah yang membesar menunjukkan area hantaman
    const k = Math.min(1, this.stateTime / 0.75);
    ctx.fillStyle = 'rgba(255, 50, 50, ' + (0.12 + 0.2 * k) + ')';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.slamRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 80, 80, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.slamRadius * k, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Membuat musuh sesuai nama jenisnya
function createEnemy(type, world, x, y, mult) {
  if (type === 'archer') return new Archer(world, x, y, mult);
  if (type === 'lancer') return new Lancer(world, x, y, mult);
  if (type === 'boss') return new Boss(world, x, y, mult);
  return new Warrior(world, x, y, mult);
}
