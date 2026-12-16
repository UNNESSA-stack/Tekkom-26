/* game.js — inti permainan: loop, fisika, tabrakan, gambar. Tidak menyentuh menu/HTML.
 * API:  DashGame.mount(canvas, {onScore,onLives,onBerries,onSkill,onOver})
 *       DashGame.start() / stop()   DashGame.jump()   DashGame.setDuck(bool)
 *       DashGame.useSkill()         DashGame.setCharacter(id)   DashGame.attack()
 */
(function () {
  const { W, H, GROUND: G } = CFG;

  const RS = CFG.renderScale || 3;   // skala resolusi kanvas (2-3 cukup)

  let cv;
  let ctx;
  let cb = {};
  let raf = 0;
  let last = 0;
  let S = null;
  let duckHeld = false;
  let running = false;
  let hero = Chars.byId('captain');
  let attackBtn = null;   // tombol Serang di HUD (muncul saat ada bos)

  const call = (name, ...a) => cb[name] && cb[name](...a);

  /* ---------- state ---------- */
  function reset() {
    S = {
      t: 0,
      dist: 0,
      speed: CFG.startSpeed,
      lives: CFG.lives,
      berries: 0,
      inv: 0,
      shake: 0,
      over: false,
      nextAt: 500,
      dustT: 0,
      skillCd: 0,
      shield: 0,
      magnet: 0,
      slash: 0,
      skillAnim: 0,
      runF: 0,       // penghitung frame animasi lari (mengikuti kecepatan)
      lastMeat: 0,   // jarak saat daging terakhir muncul
      pets: [],      // pet yang sedang mengikuti pemain
      lostPets: [],  // pet yang terlempar saat kena rintangan (efek)
      petHist: [],   // riwayat tinggi lompatan pemain (supaya pet menirunya)
      nextFogAt: 3500,   // rintangan berkabut baru boleh muncul setelah jarak ini
      nextPetAt: 4000,   // pet pertama baru boleh muncul setelah jarak ini (≈ 160 m)
      p: { y: 0, vy: 0, onGround: true, landT: 0, duck: false, jumps: 0 },
      obs: [],
      pickups: [],
      shots: [],         // peluru serangan pemain
      boss: null,        // bos yang sedang melawan (null = tidak ada)
      bossLvl: 0,
      nextBossAt: window.Boss ? Boss.firstAt() : Infinity,
      atkCd: 0,
      bossBanner: null
    };

    Fx.clear();
    if (attackBtn) attackBtn.hidden = true;
    call('onLives', S.lives);
    call('onScore', 0);
    call('onBerries', 0);
    call('onSkill', 1);
    setPets();
  }

  /* ---------- aksi pemain ---------- */
  function jump() {
    if (!running || S.over) return;
    const p = S.p;
    const maxJumps = CFG.maxJumps || 2; // 2 = lompat sekali + lompat kedua (double jump)

    if (p.onGround) {
      p.vy = CFG.jumpV;
      p.onGround = false;
      p.jumps = 1;
      Sound.sfx('jump');
      Fx.burst(CFG.px, G, 5, 'rgba(255,255,255,.7)', 60, 0.35);
    } else if (p.jumps < maxJumps) {
      p.vy = CFG.jumpV * (CFG.doubleJumpMul || 0.92);
      p.jumps++;
      Sound.sfx('jump');
      Fx.burst(CFG.px, G - p.y, 8, 'rgba(154,230,255,.9)', 90, 0.4);
    }
  }

  function useSkill() {
    if (!running || S.over || S.skillCd > 0) return;
    Skills.use(hero.skill, S);
    S.skillAnim = 0.45;
    S.skillCd = SKILLS[hero.skill].cd;
    Sound.sfx('skill');
  }

  /* Serangan biasa (F / Z / tombol Serang): gayanya beda tiap karakter, lihat boss.js */
  function attack() {
    if (!running || S.over || !window.Boss) return;
    if (Boss.fire(S, hero.id)) {
      S.skillAnim = Math.max(S.skillAnim, 0.22);   // pakai pose 'skill' dari sprite
      Sound.sfx('jump');
    }
  }

  // Nunduk dinonaktifkan (sprite tidak punya pose nunduk)
  const setDuck = () => {};

  function onKey(e, down) {
    const k = e.key;
    if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
      if (down) jump();
      e.preventDefault();
    } else if (down && ['Shift', 'e', 'E', 'x', 'X'].includes(k)) {
      useSkill();
      e.preventDefault();
    } else if (down && !e.repeat && ['f', 'F', 'z', 'Z'].includes(k)) {
      attack();
      e.preventDefault();
    } else if (down && !e.repeat && (k === 'b' || k === 'B') && running && !S.over && window.Boss) {
      Boss.summon(S);                 // pintasan uji coba: panggil bos sekarang (hapus baris ini kalau tidak perlu)
      e.preventDefault();
    }
  }

  const kd = e => onKey(e, true);
  const ku = e => onKey(e, false);

  /* ---------- update ---------- */
  function update(dt) {
    S.t += dt;
    S.shake = Math.max(0, S.shake - dt * 30);
    Fx.update(dt, S.speed);

    if (S.over) return;

    const p = S.p;
    S.speed = Math.min(CFG.maxSpeed, CFG.startSpeed + S.dist * CFG.accel);
    S.dist += S.speed * dt;
    // Langkah kaki mengikuti kecepatan lantai (tidak seperti meluncur). strideFrame = px per frame.
    S.runF += dt * Math.max(10, Math.min(22, S.speed / (CFG.strideFrame || 14)));
    p.duck = duckHeld && p.onGround;

    for (const k of ['inv', 'shield', 'magnet', 'slash', 'skillCd', 'skillAnim']) {
      S[k] = Math.max(0, S[k] - dt);
    }
    call('onSkill', 1 - S.skillCd / SKILLS[hero.skill].cd);

    // Fisika lompat & efek debu
    if (!p.onGround) {
      p.y += p.vy * dt;
      p.vy -= CFG.gravity * dt * (duckHeld ? 1.6 : 1);
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
        p.onGround = true;
        p.jumps = 0;
        p.landT = 1;
        Fx.burst(CFG.px, G, 8, 'rgba(255,255,255,.8)', 90, 0.4);
      }
    } else if ((S.dustT -= dt) <= 0) {
      S.dustT = 0.07;
      Fx.burst(CFG.px - 12, G, 1, 'rgba(255,255,255,.6)', 30, 0.4);
    }

    p.landT = Math.max(0, p.landT - dt * 6);
    updatePets(dt);
    if (window.Boss) Boss.update(S, dt, call);   // bos + peluru pemain
    if (attackBtn) {                              // tombol Serang di HUD: muncul saat ada bos, isi = cooldown
      attackBtn.hidden = !S.boss;
      if (S.boss && window.Boss) {
        const cd = Boss.cdOf(hero.id);
        const r = cd ? 1 - Math.min(1, (S.atkCd || 0) / cd) : 1;
        attackBtn.style.setProperty('--p', r);
        attackBtn.classList.toggle('ready', r >= 1);
      }
    }

    // Spawn & pergerakan rintangan serta pickup
    if (S.dist >= S.nextAt && !S.boss) {   // selama bos ada, rintangan biasa berhenti muncul
      const obsBefore = S.obs.length;
      const pkBefore = S.pickups.length;
      Spawner.spawn(S);
      placeItems(obsBefore, pkBefore);   // susun ulang koin, daging, & buah
    }
    S.obs.forEach(o => {
      if (o.type === 'ball') bombUpdate(o, dt);
      else if (o.type === 'cannon' && !o.crawl) {
        o.crawl = true;              // siput merayap pelan ke arah pemain
        o.vx = (o.vx || 0) - 30;
      }
      o.x += (-S.speed + (o.vx || 0)) * dt;
    });
    S.pickups.forEach(k => {
      k.x -= S.speed * dt;
    });
    S.obs = S.obs.filter(o => o.x > -80 && !o.dead);
    S.obs.forEach(o => {                           // saat kabut tersingkap: semburan awan kecil
      if (o.fog && !o.revealed && fogAlpha(o) <= 0) {
        o.revealed = true;
        Fx.burst(o.x, G - 26, 14, '#ffffff', 110, 0.7);
      }
    });
    S.pickups = S.pickups.filter(k => k.x > -40);

    // Deteksi pickup, tabrakan rintangan, & skor
    const h = p.duck ? CFG.duckH : CFG.standH;
    const feet = G - p.y;
    const cy = feet - h / 2;

    handlePickups(cy);
    handleObstacles(feet, h);
    call('onScore', Math.floor(S.dist / 25));
  }

  /* Penataan koin, daging, & buah misterius.
   * Item dari spawner dibuang, lalu disusun ulang supaya:
   *  - koin melengkung di atas rintangan (mengikuti lintasan lompat),
   *  - koin lurus & daging/buah hanya di ruang kosong antar rintangan,
   *  - semua item pasti bisa dijangkau. */
  const FOG_GAP = CFG.fogGap || 6000;   // jarak rata-rata antar jebakan berkabut (px lari ≈ 240 m)

  /* ---------- Pet (Poro) ---------- */
  const PET_GAP = () => CFG.petGap || 12000;  // jarak rata-rata antar pet (≈ 480 m); ubah CFG.petGap untuk menyesuaikan
  const maxPets = () => CFG.maxPets || 5;

  function setPets() {
    const el = document.getElementById('pets');
    if (el) el.textContent = S.pets.length;
    call('onPets', S.pets.length);
  }

  function addPet(x, y) {
    S.pets.push({ x, yy: 0, vy: 0, lift: Math.max(0, G - y) });   // lift = tinggi awal saat diambil
    setPets();
  }

  function losePet() {
    const pt = S.pets.pop();                                      // pet paling belakang yang hilang
    S.lostPets.push({ x: pt.x, y: G - pt.yy, vx: -110, vy: -260, rot: 0, t: 0 });
    setPets();
    return pt;
  }

  function updatePets(dt) {
    const p = S.p;
    S.petHist.push({ t: S.t, y: p.y });
    while (S.petHist.length > 2 && S.t - S.petHist[1].t > 1.5) S.petHist.shift();

    const sp = Math.max(14, Math.min(26, (CFG.px - 14) / Math.max(1, S.pets.length)));
    S.pets.forEach((pt, i) => {
      pt.x += (CFG.px - sp * (i + 1) - pt.x) * Math.min(1, dt * 9);
      pt.lift *= Math.max(0, 1 - dt * 8);
      // pet meniru lompatan pemain dengan sedikit tertinggal (efek ular)
      const tt = S.t - (i + 1) * 0.1;
      let y = S.petHist[0].y;
      for (let k = S.petHist.length - 1; k >= 0; k--) {
        if (S.petHist[k].t <= tt) { y = S.petHist[k].y; break; }
      }
      pt.vy = (y - pt.yy) / Math.max(dt, 1e-3);
      pt.yy = y;
    });

    S.lostPets.forEach(l => {
      l.t += dt;
      l.x += l.vx * dt;
      l.vy += 900 * dt;
      l.y += l.vy * dt;
      l.rot += dt * 10;
    });
    S.lostPets = S.lostPets.filter(l => l.t < 0.9);
  }

  function drawPets() {
    const poro = (x, feetY, o) => {
      if (!Sprites.draw(ctx, x, feetY, o, { id: 'poro' })) {      // cadangan kalau sprite belum termuat
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x, feetY - 14, 14, 0, 7);
        ctx.fill();
      }
    };

    // pet yang bisa diambil: bergoyang + cahaya merah muda
    S.pickups.forEach(k => {
      if (k.kind !== 'pet') return;
      const bob = Math.sin(S.t * 4 + k.x * 0.05) * 3;
      ctx.fillStyle = `rgba(255,190,225,${0.22 + 0.12 * Math.sin(S.t * 6)})`;
      ctx.beginPath();
      ctx.arc(k.x, k.y + bob, 24, 0, 7);
      ctx.fill();
      poro(k.x, k.y + bob + 17, { t: S.t, onGround: true, idle: true });
    });

    // pet yang mengikuti pemain (paling belakang digambar dulu)
    for (let i = S.pets.length - 1; i >= 0; i--) {
      const pt = S.pets[i];
      const air = pt.yy > 1;
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      ctx.beginPath();
      ctx.ellipse(pt.x, G + 3, Math.max(5, 12 - pt.yy * 0.05), 3, 0, 0, 7);
      ctx.fill();
      poro(pt.x, G - pt.yy - pt.lift, { t: S.t + i * 0.37, onGround: !air, vy: pt.vy, rf: S.runF + i * 1.7, speed: S.speed, jumps: 1 });
    }

    // pet yang terlempar karena rintangan
    S.lostPets.forEach(l => {
      ctx.save();
      ctx.translate(l.x, l.y - 14);
      ctx.rotate(l.rot);
      ctx.globalAlpha = Math.max(0, 1 - l.t / 0.9);
      poro(0, 14, { t: S.t, hurt: true, onGround: true });
      ctx.restore();
    });
  }

  const MEAT_GAP = 3500;   // jarak minimum antar daging (≈ 140 m)

  function placeItems(obsBefore, pkBefore) {
    S.pickups.splice(pkBefore);                       // buang item bawaan spawner
    const fresh = S.obs.slice(obsBefore);

    const apex = (CFG.jumpV * CFG.jumpV) / (2 * CFG.gravity);   // tinggi puncak 1x lompat
    const mid = G - CFG.standH / 2;                              // tinggi badan saat lari
    const reach = apex * 0.85;                                   // tinggi aman untuk dijangkau

    // Bendera melayang: dibuat setinggi rintangan yang harus dilompati (tanpa nunduk)
    fresh.forEach(o => {
      if (o.type === 'gull') {
        const topH = Math.min(62, reach - 24);
        o.w = 38;
        o.h = 30;
        o.y = G - topH;
      }
    });

    const solid = fresh.filter(o => o.type !== 'ball');

    // Jebakan: sesekali rintangan tanah tertutup kabut sampai pemain mendekat
    solid.forEach(o => {
      if ((o.type === 'barrel' || o.type === 'cannon') && S.dist > 3000 && S.dist >= S.nextFogAt && Math.random() < 0.4) {
        o.fog = true;
        S.nextFogAt = S.dist + FOG_GAP * (0.7 + Math.random() * 0.8);
      }
    });
    const startX = fresh.length ? Math.min(...fresh.map(o => o.x - o.w / 2)) : W + 20;   // tempat spawn
    const nextX = startX + Math.max(0, (S.nextAt || 0) - S.dist);   // posisi rintangan berikutnya
    const add = (kind, x, y) => S.pickups.push({ kind, x, y });

    let freeFrom = startX + 30;   // awal ruang kosong setelah rintangan

    if (solid.length) {
      const gMin = Math.min(...solid.map(o => o.x - o.w / 2));
      const gMax = Math.max(...solid.map(o => o.x + o.w / 2));
      const topH = Math.max(...solid.map(o => G - o.y));         // tinggi rintangan dari tanah
      const peak = topH + 34;                                     // tinggi koin tertinggi

      // Koin melengkung di atas rintangan (hanya kalau pasti terjangkau)
      if (peak <= reach && !solid.some(o => o.fog)) {      // rintangan berkabut: tanpa koin petunjuk
        const n = Math.max(5, Math.min(9, Math.round((gMax - gMin + 100) / 30)));
        const cx = (gMin + gMax) / 2;
        for (let i = 0; i < n; i++) {
          const f = i / (n - 1);
          const x = cx + (i - (n - 1) / 2) * 30;
          let h = CFG.standH / 2 + (peak - CFG.standH / 2) * Math.sin(f * Math.PI);
          if (x > gMin - 12 && x < gMax + 12) h = Math.max(h, topH + 24);   // tidak menempel rintangan
          add('berry', x, G - Math.min(h, reach));
        }
      }
      freeFrom = gMax + 70;
    }

    // Ruang kosong sebelum rintangan berikutnya
    const freeTo = nextX - 80;
    const room = freeTo - freeFrom;
    if (room >= 70) {
      const petOk = S.pets.length < maxPets() && S.dist >= S.nextPetAt;
      const petNow = petOk && Math.random() < 0.6;
      if (petNow) {
        add('pet', freeFrom + room / 2, mid - 6);
        // pet berikutnya makin lama kalau pet yang dibawa sudah banyak, dengan sedikit acak
        S.nextPetAt = S.dist + PET_GAP() * (0.8 + Math.random() * 0.6) + S.pets.length * 1000;
      }
      const r = Math.random();
      // Daging jarang: hanya kalau nyawa berkurang dan sudah cukup jauh dari daging sebelumnya
      const wantLife = S.lives < CFG.maxLives && S.dist - S.lastMeat > MEAT_GAP;
      if (!petNow && wantLife && r < 0.3) {
        add('meat', freeFrom + room / 2, mid);
        S.lastMeat = S.dist;
      } else if (!petNow && r > (S.skillCd > 1.5 ? 0.88 : 0.96)) {
        add('fruit', freeFrom + room / 2, mid - 10);
      } else if (!petNow && room >= 120 && r > 0.3) {
        const n = Math.min(6, Math.floor(room / 32));
        const x0 = freeFrom + (room - (n - 1) * 32) / 2;
        for (let i = 0; i < n; i++) add('berry', x0 + i * 32, mid - 4);
      }
    }
  }

  /* Peluru meriam: menunggu di atas layar, lalu jatuh & meledak */
  const FALL = 0.9;     // detik waktu jatuh
  const AHEAD = 170;    // jarak mendarat di depan pemain (px)

  function bombUpdate(o, dt) {
    if (!o.bomb) {
      o.bomb = true;
      o.vx = 0;
      o.w = 24;
      o.h = 24;
      o.y = -90;
      o.state = 'wait';
      o.tf = 0;
      o.te = 0;
    }
    if (o.state === 'wait') {
      if (o.x <= CFG.px + AHEAD + S.speed * FALL) {
        o.state = 'fall';
        o.tf = 0;
        o.y0 = o.y;
      }
    } else if (o.state === 'fall') {
      o.tf += dt;
      const f = Math.min(1, o.tf / FALL);
      o.y = o.y0 + (G - o.h - o.y0) * f * f;
      if (f >= 1) {
        o.state = 'boom';
        o.te = 0;
        o.w = 80;
        o.h = 56;
        o.y = G - 56;
        S.shake = Math.max(S.shake, 7);
        Fx.burst(o.x, G - 16, 22, '#ffb22e', 220, 0.7);
        Fx.burst(o.x, G - 16, 10, '#666', 120, 0.9);
      }
    } else if (o.state === 'boom') {
      o.te += dt;
      if (o.te > 0.5) o.dead = true;
    }
  }

  /* Seberapa pekat kabut di depan rintangan jebakan: pekat dari jauh, memudar saat dekat */
  function fogAlpha(o) {
    const reveal = 130 + S.speed * 0.5;            // jarak mulai tersingkap (makin cepat, makin awal)
    return Math.max(0, Math.min(1, (o.x - CFG.px - reveal) / 90));
  }

  /* Bayangan lembut di dek di bawah item yang melayang */
  function drawPickupShadows() {
    S.pickups.forEach(k => {
      if (k.kind === 'pet') return;
      const h = G - k.y;
      const a = Math.max(0, 0.2 - h * 0.0011);
      if (a <= 0.01) return;
      ctx.fillStyle = `rgba(0,0,0,${a})`;
      ctx.beginPath();
      ctx.ellipse(k.x, G + 3, k.kind === 'meat' ? 11 : 8, 2.6, 0, 0, 7);
      ctx.fill();
    });
  }

  function drawObstacle(o) {
    if (o.type === 'shock') {                       // gelombang serangan bos
      Boss.drawShock(ctx, o, S.t);
      return;
    }
    if (o.type === 'ball') {
      if (o.state === 'fall') Props.warning(ctx, o.x - S.speed * (FALL - o.tf), G + 2, S.t, o.tf / FALL);
      if (o.state === 'boom') Props.explosion(ctx, o.x, G - 4, o.te / 0.5);
      else if (o.y > -40) {
        if (o.thunder) Boss.drawOrb(ctx, o.x, o.y + o.h / 2, S.t);
        else Props.ball(ctx, o.x, o.y + o.h / 2, S.t);
      }
    } else if (o.type === 'barrel' || o.type === 'cannon') {
      Props[o.type](ctx, o.x, G + 2, S.t);
      if (o.fog) Props.fog(ctx, o.x, G + 2, Math.max(o.w + 80, 110), Math.max(o.h + 50, 80), S.t, fogAlpha(o));
    } else {
      ctx.fillStyle = 'rgba(0,0,0,.14)';           // bayangan bendera yang melayang
      ctx.beginPath();
      ctx.ellipse(o.x, G + 3, 17, 3.5, 0, 0, 7);
      ctx.fill();
      Props[o.type](ctx, o.x, o.y + o.h / 2, S.t);
    }
  }

  function handlePickups(cy) {
    for (let i = S.pickups.length - 1; i >= 0; i--) {
      const k = S.pickups[i];
      const dx = CFG.px - k.x;
      const dy = cy - k.y;
      const d = Math.hypot(dx, dy);

      if (S.magnet > 0 && k.kind === 'berry' && d < CFG.magnetRange && d > 1) {
        k.x += (dx / d) * 520 * (1 / 60);
        k.y += (dy / d) * 520 * (1 / 60);
      }

      if (d < 28) {
        S.pickups.splice(i, 1);
        if (k.kind === 'berry') {
          S.berries++;
          Sound.sfx('berry');
          Fx.burst(k.x, k.y, 8, '#ffd23f', 110, 0.5);
          call('onBerries', S.berries);
        }
        if (k.kind === 'meat') {
          S.lives = Math.min(CFG.maxLives, S.lives + 1);
          Sound.sfx('life');
          Fx.burst(k.x, k.y, 10, '#ff6b6b', 120, 0.6);
          call('onLives', S.lives);
        }
        if (k.kind === 'pet') {
          if (S.pets.length < maxPets()) {
            addPet(k.x, k.y);
            Sound.sfx('life');
            Fx.burst(k.x, k.y, 14, '#ff9ecb', 140, 0.6);
          } else {                         // pet sudah penuh: diganti bonus Berry
            S.berries += 5;
            Sound.sfx('berry');
            Fx.burst(k.x, k.y, 10, '#ffd23f', 120, 0.5);
            call('onBerries', S.berries);
          }
        }
        if (k.kind === 'fruit') {
          S.skillCd = 0;
          Sound.sfx('skill');
          Fx.burst(k.x, k.y, 12, '#c58bff', 130, 0.6);
        }
      }
    }
  }

  function handleObstacles(feet, h) {
    if (S.inv > 0) return;

    const a = { l: CFG.px - CFG.halfW, r: CFG.px + CFG.halfW, t: feet - h, b: feet };
    for (const o of S.obs) {
      const m = 5;
      const b = { l: o.x - o.w / 2 + m, r: o.x + o.w / 2 - m, t: o.y + m, b: o.y + o.h - m };

      if (!(a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t)) continue;

      S.obs.splice(S.obs.indexOf(o), 1);

      // Perisai menahan tabrakan
      if (S.shield > 0) {
        Fx.burst(o.x, o.y + o.h / 2, 12, '#9ae6ff', 140, 0.5);
        Sound.sfx('berry');
        return;
      }

      // Pet menahan tabrakan: satu pet hilang, nyawa tetap
      if (S.pets.length > 0 && CFG.petAbsorbs !== false) {
        const gone = losePet();
        S.inv = CFG.invuln * 0.7;
        S.shake = 5;
        Sound.sfx('hit');
        Fx.burst(gone.x, G - 20, 14, '#ff9ecb', 150, 0.6);
        return;
      }

      S.lives--;
      S.inv = CFG.invuln;
      S.shake = 8;
      Sound.sfx('hit');
      Fx.burst(CFG.px, feet - h / 2, 14, '#ffe14d', 160, 0.6);
      call('onLives', S.lives);

      if (S.lives <= 0) {
        S.over = true;
        Sound.sfx('over');
        call('onOver', Math.floor(S.dist / 25), S.berries);
      }
      return;
    }
  }

  /* ---------- gambar ---------- */
  // Seluruh dunia (latar, rintangan, item) digambar langsung beresolusi penuh di kanvas utama.

  function draw() {
    ctx.setTransform(RS, 0, 0, RS, 0, 0);   // koordinat game tetap W x H
    ctx.save();
    ctx.globalAlpha = 1;
    if (S.shake > 0) {
      ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
    }

    Scenery.draw(ctx, W, H, G, S.t, S.dist);
    drawPickupShadows();
    S.pickups.forEach(k => { if (k.kind !== 'pet') Props[k.kind](ctx, k.x, k.y, S.t); });
    S.obs.forEach(drawObstacle);
    if (window.Boss) Boss.drawBoss(ctx, S);

    const p = S.p;
    const feet = G - p.y;

    // Kedip saat kebal: karakter hilang sebentar (bukan setengah transparan)
    const blinkOff = S.inv > 0 && !S.over && Math.floor(S.inv * 10) % 4 === 0;

    drawPets();

    // Bayangan karakter di dek
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath();
    ctx.ellipse(CFG.px, G + 3, Math.max(8, 22 - p.y * 0.08), 5, 0, 0, 7);
    ctx.fill();

    // Karakter utama
    if (!blinkOff) Chars.draw(
      ctx,
      CFG.px,
      feet,
      {
        t: S.t,
        onGround: p.onGround,
        vy: p.vy,
        duck: p.duck,
        landT: p.landT,
        jumps: p.jumps,
        rf: S.runF,
        hurt: S.over || S.inv > CFG.invuln - 0.35,
        skill: S.skillAnim > 0
      },
      hero
    );
    ctx.globalAlpha = 1;
    if (window.Boss) Boss.drawShots(ctx, S);

    // Gelembung perisai
    if (S.shield > 0) {
      ctx.strokeStyle = `rgba(154,230,255,${0.5 + Math.sin(S.t * 10) * 0.2})`;
      ctx.fillStyle = 'rgba(154,230,255,.08)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(CFG.px, feet - 32, 42, 0, 7);
      ctx.fill();
      ctx.stroke();
    }

    // Cincin magnet
    if (S.magnet > 0) {
      ctx.strokeStyle = 'rgba(255,207,63,.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(CFG.px, feet - 32, 40 + ((S.t * 90) % 60), 0, 7);
      ctx.stroke();
    }

    // Efek tebasan
    if (S.slash > 0) {
      const f = 1 - S.slash / 0.35;
      ctx.strokeStyle = `rgba(255,255,255,${1 - f})`;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(CFG.px, feet - 30, 40 + f * CFG.slashRange * 0.9, -0.9, 0.9);
      ctx.stroke();
    }

    Fx.draw(ctx);
    if (window.Boss) Boss.drawHud(ctx, S);
    ctx.restore();
  }

  function loop(ts) {
    if (!running) return;
    const dt = Math.min(0.033, (ts - last) / 1000 || 0);
    last = ts;
    update(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  /* ---------- API publik ---------- */
  window.DashGame = {
    mount(canvas, callbacks) {
      cv = canvas;
      ctx = cv.getContext('2d');
      const duckBtn = document.getElementById('t-duck');
      if (duckBtn) duckBtn.style.display = 'none'; // tombol nunduk disembunyikan
      if (!window.Boss) console.warn('boss.js belum termuat: bos & serangan tidak aktif (cek js/game/boss.js dan <script> di index.html)');
      const bindAttack = el => {
        if (el && !el._bound) {
          el._bound = true;
          el.addEventListener('pointerdown', e => {
            e.preventDefault();
            e.stopPropagation();
            attack();
          });
        }
      };
      bindAttack(document.getElementById('t-attack'));      // tombol Serang (layar sentuh)
      attackBtn = document.getElementById('attack-btn');    // tombol Serang di HUD
      bindAttack(attackBtn);
      // Kanvas dibuat beresolusi tinggi (RS x) supaya karakter tajam & geraknya halus.
      // Dunia game tetap berbentuk pixel (digambar di kanvas kecil lalu diperbesar tanpa penghalusan).
      cv.width = W * RS;
      cv.height = H * RS;
      cb = callbacks || {};
      reset();
      draw();
    },

    setCharacter(id) {
      hero = Chars.byId(id);
    },

    start() {
      this.stop();
      reset();
      running = true;
      last = performance.now();
      addEventListener('keydown', kd);
      addEventListener('keyup', ku);
      raf = requestAnimationFrame(loop);
    },

    stop() {
      running = false;
      cancelAnimationFrame(raf);
      duckHeld = false;
      removeEventListener('keydown', kd);
      removeEventListener('keyup', ku);
    },

    jump,
    setDuck,
    useSkill,
    attack
  };
})();