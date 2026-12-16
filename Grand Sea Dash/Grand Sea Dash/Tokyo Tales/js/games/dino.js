/* ==========================================================
   Game 1 — Alley Dash (mode lari, tokoh: Doraemon Pelari)
   - LOMPAT (Spasi / ↑ / klik kiri): lewati rintangan di permukaan jalan.
   - NUNDUK (tahan ↓ / klik kanan): lewati rintangan yang berada di atas jalur.
   ========================================================== */

const DINO = {
  X: 64,
  WIDTH: 30, HEIGHT: 50,
  DUCK_WIDTH: 32, DUCK_HEIGHT: 26,
  GROUND_Y: 290,
  JUMP_SPEED: 640, GRAVITY: 1800,
  FAST_FALL: 2.5,
  START_SPEED: 300, ACCELERATION: 5,
  SPACING: [0.9, 1.8],

  PHASE_METERS: 120,
  START_PHASE: 0,

  FLYER_FROM_METER: 80,
  FLYER_CHANCE: 0.32,
  FLYER_ALT: 34,
  FLYER_EXTRA_SPEED: 85,

  ARC_CHANCE: 0.35,
  ROW_CHANCE: 0.35,
  ARC_HEIGHT: 45,
  COIN_GAP: 28,
};

const GROUND_OBSTACLES = [
  { type: 'lantern', trunks: 1, h: 38 },
  { type: 'lantern', trunks: 1, h: 38 },
  { type: 'lantern', trunks: 1, h: 52 },
  { type: 'lantern', trunks: 2, h: 40 },
  { type: 'bush', w: 36, h: 24 },
  { type: 'bush', w: 46, h: 30 },
];
const TRUNK_WIDTH = 20, TRUNK_GAP = 8;

const DAY_PALETTES = [
  { label: 'Pagi',  skyTop: '#8ecae6', skyBottom: '#ffe5ec', hillFar: '#b5838d', hillNear: '#6d6875',
    ground: '#52796f', groundEdge: '#2f3e46', cloud: '#ffffff',
    sunX: 120, sunY: 165, sunColor: '#fff3b0', sunAlpha: 1, moonAlpha: 0, stars: 0 },
  { label: 'Siang', skyTop: '#4ea8de', skyBottom: '#caf0f8', hillFar: '#74c69d', hillNear: '#40916c',
    ground: '#8d99ae', groundEdge: '#2b2d42', cloud: '#ffffff',
    sunX: 330, sunY: 60, sunColor: '#fffbd0', sunAlpha: 1, moonAlpha: 0, stars: 0 },
  { label: 'Sore',  skyTop: '#f3722c', skyBottom: '#f9c74f', hillFar: '#9b5de5', hillNear: '#5e548e',
    ground: '#6c584c', groundEdge: '#3d342c', cloud: '#ffd6a5',
    sunX: 520, sunY: 120, sunColor: '#fff3b0', sunAlpha: 1, moonAlpha: 0, stars: 0 },
  { label: 'Malam', skyTop: '#141226', skyBottom: '#2b2d42', hillFar: '#22223b', hillNear: '#1b1528',
    ground: '#354f52', groundEdge: '#1b262c', cloud: '#4a4e69',
    sunX: 580, sunY: 240, sunColor: '#ffb36b', sunAlpha: 0, moonAlpha: 1, stars: 1 },
];

GAMES.push({
  id: 'dino',
  name: 'Sakura Dash',
  description: 'Berlari di jalanan Jepang: lompati lentera batu, tunduk di bawah Koinobori.',
  goal: 'Lari sejauh mungkin & kumpulkan Dorayaki.',
  controls: 'Lompat: Spasi / ↑ / klik kiri · Nunduk: tahan ↓ / klik kanan',
  rules: [
    'Lompat: Spasi / ↑ / klik kiri.',
    'Nunduk: tahan ↓ / klik kanan.',
  ],
  theme: ['#e63946', '#ffb7c5'],
  defaultCharacter: 'doraemon_run',
  usesLeftRight: false,
  usesDown: true,
  coinLabel: 'Dorayaki',
  touch: [
    { label: '⬇ Nunduk', action: 'DOWN', hold: true, side: 'left' },
    { label: '⬆ Lompat', action: 'ACTION', side: 'right' },
  ],
  previewScore: 130,

  init() {
    this.height = 0;
    this.velocityY = 0;
    this.ducking = false;
    this.speed = DINO.START_SPEED * speedMul();
    this.obstacles = [];
    this.spawnTimer = 1;
    this.pendingFlyer = false;
    this.scroll = 0;
  },

  preview() {
    this.scroll = 500;
    this.obstacles = [
      { type: 'lantern', x: 300, w: TRUNK_WIDTH, h: 52, trunks: 1 },
      { type: 'bush', x: 440, w: 38, h: 26 },
      { type: 'flyer', x: 540, w: 38, h: 18, alt: DINO.FLYER_ALT },
    ];
    const coins = [];
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      coins.push({ x: 300 + 10 - 64 + t * 128, y: DINO.GROUND_Y - 52 - 32 - Math.sin(t * Math.PI) * DINO.ARC_HEIGHT });
    }
    return coins;
  },

  onInput(action) {
    if (action === 'DOWN') { this.ducking = true; return; }
    if (this.height === 0) {
      this.velocityY = DINO.JUMP_SPEED;
      this.ducking = false;
      sfx('jump');
    }
  },

  onRelease() { this.ducking = false; },

  update(dt) {
    const gravity = this.ducking && this.height > 0 ? DINO.GRAVITY * DINO.FAST_FALL : DINO.GRAVITY;
    this.velocityY -= gravity * dt;
    this.height += this.velocityY * dt;
    if (this.height <= 0) { this.height = 0; this.velocityY = 0; }

    this.speed += DINO.ACCELERATION * dt;
    this.scroll += this.speed * dt;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) this.spawnObstacle();

    for (const o of this.obstacles) {
      o.x -= (o.type === 'flyer' ? this.speed + DINO.FLYER_EXTRA_SPEED : this.speed) * dt;
      if (overlap(this.playerBox(), this.collisionBox(o))) hurt();
    }
    this.obstacles = this.obstacles.filter(o => o.x > -70);

    addDistance(dt);
  },

  spawnObstacle() {
    const wantFlyer = this.pendingFlyer ||
      (state.score >= DINO.FLYER_FROM_METER && Math.random() < DINO.FLYER_CHANCE);
    if (wantFlyer && this.flyerPathBlocked()) {
      this.pendingFlyer = true;
      this.spawnTimer = 0.1;
      return;
    }
    this.pendingFlyer = false;

    const o = wantFlyer
      ? { type: 'flyer', x: WIDTH + 20, w: 38, h: 18, alt: DINO.FLYER_ALT }
      : this.makeGroundObstacle();
    this.obstacles.push(o);

    this.spawnTimer = rand(DINO.SPACING[0], DINO.SPACING[1]);
    this.addCoinPattern(o, this.spawnTimer * this.speed);
  },

  makeGroundObstacle() {
    const t = pick(GROUND_OBSTACLES);
    if (t.type === 'bush') return { type: 'bush', x: WIDTH + 60, w: t.w, h: t.h };
    return {
      type: 'lantern', x: WIDTH + 60, h: t.h, trunks: t.trunks,
      w: t.trunks * TRUNK_WIDTH + (t.trunks - 1) * TRUNK_GAP,
    };
  },

  flyerPathBlocked() {
    const groundAhead = this.obstacles.some(o => o.type !== 'flyer' && o.x + o.w > DINO.X);
    const bandTop = DINO.GROUND_Y - DINO.FLYER_ALT - 24;
    const bandBottom = DINO.GROUND_Y - DINO.FLYER_ALT + 4;
    const coinInBand = state.coinList.some(c => c.y > bandTop && c.y < bandBottom);
    return groundAhead || coinInBand;
  },

  collisionBox(o) {
    if (o.type === 'flyer') return { x: o.x + 3, y: DINO.GROUND_Y - o.alt - o.h, w: o.w - 6, h: o.h };
    return { x: o.x + 3, y: DINO.GROUND_Y - o.h + 4, w: o.w - 6, h: o.h - 4 };
  },

  playerBox() {
    if (this.ducking && this.height === 0) {
      return { x: DINO.X - 2, y: DINO.GROUND_Y - DINO.DUCK_HEIGHT, w: DINO.DUCK_WIDTH, h: DINO.DUCK_HEIGHT };
    }
    return { x: DINO.X, y: DINO.GROUND_Y - this.height - DINO.HEIGHT, w: DINO.WIDTH, h: DINO.HEIGHT };
  },

  addCoinPattern(o, gap) {
    if (o.type === 'flyer') {
      if (Math.random() < 0.6) this.addCoinRow(o.x + 100, 4);
      return;
    }
    const roll = Math.random();
    if (roll < DINO.ARC_CHANCE) {
      this.addCoinArc(o);
    } else if (roll < DINO.ARC_CHANCE + DINO.ROW_CHANCE && gap >= 330) {
      const rowLength = 4 * DINO.COIN_GAP;
      this.addCoinRow(o.x + o.w / 2 + gap / 2 - rowLength / 2, 5);
    }
  },

  addCoinRow(startX, count) {
    for (let i = 0; i < count; i++) {
      state.coinList.push({ x: startX + i * DINO.COIN_GAP, y: DINO.GROUND_Y - 12 });
    }
  },

  addCoinArc(o) {
    const count = 5, span = o.w + 110, centerX = o.x + o.w / 2;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      state.coinList.push({
        x: centerX - span / 2 + t * span,
        y: DINO.GROUND_Y - o.h - 32 - Math.sin(t * Math.PI) * DINO.ARC_HEIGHT,
      });
    }
  },

  moveCoin(coin, dt) { coin.x -= this.speed * dt; },

  obstacleBoxes() {
    return this.obstacles.map(o => {
      if (o.type === 'flyer') return { x: o.x - 6, y: DINO.GROUND_Y - o.alt - o.h - 6, w: o.w + 12, h: o.h + 12 };
      return { x: o.x - 4, y: DINO.GROUND_Y - o.h - 4, w: o.w + 8, h: o.h + 4 };
    });
  },

  dayPalette() {
    const count = DAY_PALETTES.length;
    const p = (state.score / DINO.PHASE_METERS + DINO.START_PHASE) % count;
    const i = Math.floor(p);
    const blend = smoothstep((p - i - 0.6) / 0.4);
    const a = DAY_PALETTES[i], b = DAY_PALETTES[(i + 1) % count];
    const mixed = { label: blend < 0.5 ? a.label : b.label };
    for (const key in a) {
      if (key === 'label') continue;
      mixed[key] = typeof a[key] === 'string' ? mixColor(a[key], b[key], blend) : lerp(a[key], b[key], blend);
    }
    return mixed;
  },

  draw() {
    const gy = DINO.GROUND_Y, s = this.scroll, t = state.time;

    // --- Latar permainan ---
    const sky = this.dayPalette();
    drawSky(sky.skyTop, sky.skyBottom);
    drawStars(s * 0.05, sky.stars);

    ctx.globalAlpha = sky.sunAlpha;
    circle(sky.sunX, sky.sunY, 32, sky.sunColor);
    ctx.globalAlpha = sky.moonAlpha;
    circle(520, 75, 24, '#fffbe0');
    ctx.globalAlpha = 1;

    drawClouds(s * 0.08, sky.cloud);
    drawMountFuji(wrapX(630 - s * 0.04, WIDTH + 360) - 180, gy - 20, 1.3);
    drawLandmarks(s * 0.16, gy - 12, 0.75, 0.9);
    drawHills(sky.hillFar, 250, 16, 100, s * 0.14);
    drawHills(sky.hillNear, 272, 10, 70, s * 0.28);

    // Permukaan jalan permainan
    pxRect(0, gy, WIDTH, HEIGHT - gy, sky.ground);
    pxRect(0, gy, WIDTH, 6, sky.groundEdge);
    for (let i = 0; i < 16; i++) {
      const bx = px(((i * 44 - s) % WIDTH + WIDTH) % WIDTH);
      pxRect(bx, gy + 12 + (i % 3) * 16, 14, 6, 'rgba(255,255,255,0.14)');
    }
    drawText(sky.label, WIDTH / 2, 28, 18, 'center', '#fff');

    // --- Rintangan Pixel ---
    for (const o of this.obstacles) {
      if (o.type === 'bush') this.drawBush(o, gy);
      else if (o.type === 'flyer') this.drawKoinobori(o);
      else this.drawLantern(o, gy);
    }

    // --- Tokoh Doraemon ---
    const grounded = this.height === 0;
    const mode = this.ducking && grounded ? 'duck' : (grounded ? 'run' : 'float');
    ctx.globalAlpha = blinkAlpha();
    const who = characterFor(this);
    drawCharacter(who, DINO.X + 15, gy - this.height, { mode, scale: scaleFor(who, 54), t: t * (this.speed / 300) });
    ctx.globalAlpha = 1;
  },

  /** Gambar rintangan tipe lantern. */
  drawLantern(o, gy) {
    for (let i = 0; i < o.trunks; i++) {
      const x = px(o.x + i * (TRUNK_WIDTH + TRUNK_GAP));
      const h = i === 0 ? o.h : o.h - 8;
      // Alas & Tiang batu
      pxRect(x + 2, gy - 6, TRUNK_WIDTH - 4, 6, '#6c757d');
      pxRect(x + 6, gy - h + 14, TRUNK_WIDTH - 12, h - 20, '#8d99ae');
      // Kotak lampu kuning menyala
      pxRect(x + 3, gy - h + 6, TRUNK_WIDTH - 6, 10, '#ffd166');
      pxRect(x + 6, gy - h + 8, TRUNK_WIDTH - 12, 6, '#fff3b0');
      // Bagian atas rintangan
      pxRect(x, gy - h + 2, TRUNK_WIDTH, 4, '#4a4e69');
      pxRect(x + 4, gy - h - 2, TRUNK_WIDTH - 8, 4, '#2b2d42');
    }
  },

  /** Gambar rintangan atas yang dilewati dengan menunduk. */
  drawKoinobori(o) {
    const x = px(o.x);
    const y = px(DINO.GROUND_Y - o.alt - o.h);
    const wave = Math.round(Math.sin(state.time * 10) * 2);
    // Badan ikan merah-putih
    pxRect(x, y + 2, 26, 14, '#e63946');
    pxRect(x + 2, y + 4, 8, 10, '#ffffff');
    pxRect(x + 4, y + 6, 4, 4, '#1b1528'); // mata
    // Ekor ikan berkibar
    pxRect(x + 26, y + wave, 12, 6, '#e63946');
    pxRect(x + 26, y + 10 - wave, 12, 6, '#e63946');
  },

  /** Gambar rintangan semak. */
  drawBush(o, gy) {
    const x = px(o.x);
    pxRect(x + 4, gy - o.h, o.w - 8, o.h, '#2d6a4f');
    pxRect(x, gy - o.h + 6, o.w, o.h - 6, '#40916c');
    // Detail kecil pada semak
    pxRect(x + 6, gy - o.h + 6, 4, 4, '#ffb7c5');
    pxRect(x + o.w - 12, gy - o.h + 10, 4, 4, '#ffb7c5');
  },
});