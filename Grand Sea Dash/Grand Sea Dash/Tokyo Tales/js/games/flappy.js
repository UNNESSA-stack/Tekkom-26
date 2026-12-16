/* ==========================================================
   Game 2 — Bamboo Flight (mode terbang, tokoh: Doraemon Baling-Baling)
   Tekan tombol untuk terbang melewati celah tiang rintangan!
   ========================================================== */

const FLAPPY = {
  X: 140, RADIUS: 12,
  GRAVITY: 950, FLAP_SPEED: -310,
  PIPE_WIDTH: 52, PIPE_SPEED: 170, PIPE_GAP: 132, PIPE_EVERY: 1.6,
  COIN_CHANCE: 0.5,
  ROW_CHANCE: 0.25,
  COIN_GAP: 26,
};

// Variasi warna pada tiang rintangan.
const BAMBOO_COLORS = [
  ['#52b788', '#2d6a4f', '#95d5b2'],
  ['#74c69d', '#40916c', '#b7e4c7'],
  ['#e9c46a', '#b5832c', '#faedcd'],
  ['#e63946', '#9e1b26', '#ff8fa3'],
];

GAMES.push({
  id: 'flappy',
  name: 'Bamboo Sky',
  description: 'Terbang dengan baling-baling bambu melewati celah tiang bambu Jepang.',
  goal: 'Terbang lewati celah bambu sejauh mungkin.',
  controls: 'Spasi / ↑ / klik / tap = terbang naik',
  rules: [
    'Tekan Spasi / klik untuk terbang naik.',
    'Jangan sentuh tiang bambu, tanah, atau langit.',
  ],
  theme: ['#52b788', '#ffb7c5'],
  defaultCharacter: 'doraemon_copter',
  usesLeftRight: false,
  coinLabel: 'Dorayaki',
  touch: [{ label: 'Terbang!', action: 'ACTION', side: 'right' }],

  init() {
    this.y = HEIGHT / 2;
    this.velocityY = 0;
    this.speed = FLAPPY.PIPE_SPEED * speedMul();
    this.pipes = [];
    this.spawnTimer = 0.6;
    this.lastGapY = undefined;
    this.scroll = 0;
  },

  preview() {
    this.scroll = 300;
    this.y = 175;
    this.velocityY = -120;
    this.pipes = [
      { x: 330, gapY: 190, colors: BAMBOO_COLORS[0] },
      { x: 530, gapY: 130, colors: BAMBOO_COLORS[2] },
    ];
    return [{ x: 356, y: 190 }, { x: 430, y: 160 }, { x: 456, y: 160 }, { x: 482, y: 160 }];
  },

  onInput() {
    this.velocityY = FLAPPY.FLAP_SPEED;
    sfx('jump');
  },

  update(dt) {
    this.velocityY += FLAPPY.GRAVITY * dt;
    this.y += this.velocityY * dt;
    this.scroll += this.speed * dt;

    if (this.y < FLAPPY.RADIUS) { this.y = FLAPPY.RADIUS; this.velocityY = 0; hurt(); }
    if (this.y > HEIGHT - FLAPPY.RADIUS) { this.y = HEIGHT - FLAPPY.RADIUS; this.velocityY = FLAPPY.FLAP_SPEED; hurt(); }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const gapY = this.nextGapY || rand(100, 260);
      this.nextGapY = rand(100, 260);
      this.pipes.push({ x: WIDTH + 30, gapY, colors: pick(BAMBOO_COLORS) });
      this.addCoins(WIDTH + 30, gapY);
      this.spawnTimer = FLAPPY.PIPE_EVERY * FLAPPY.PIPE_SPEED / this.speed;
    }

    const half = FLAPPY.PIPE_GAP / 2;
    for (const p of this.pipes) {
      p.x -= this.speed * dt;
      const top    = { x: p.x, y: 0,           w: FLAPPY.PIPE_WIDTH, h: p.gapY - half };
      const bottom = { x: p.x, y: p.gapY + half, w: FLAPPY.PIPE_WIDTH, h: HEIGHT };
      if (overlap(this.playerBox(), top) || overlap(this.playerBox(), bottom)) hurt();
    }
    this.pipes = this.pipes.filter(p => p.x > -70);

    addDistance(dt);
  },

  addCoins(pipeX, gapY) {
  if (Math.random() < FLAPPY.COIN_CHANCE) {
    state.coinList.push({ x: pipeX + FLAPPY.PIPE_WIDTH / 2, y: gapY });
  }
  if (Math.random() < FLAPPY.ROW_CHANCE) {
    const spacing = FLAPPY.PIPE_EVERY * FLAPPY.PIPE_SPEED;   // jarak antar pipa
    const midX = pipeX + spacing / 2;                        // masih di luar layar
    const midY = (gapY + this.nextGapY) / 2;
    for (let i = -1; i <= 1; i++) {
      state.coinList.push({ x: midX + i * FLAPPY.COIN_GAP, y: midY });
    }
  }
  },

  playerBox() { return { x: FLAPPY.X - 14, y: this.y - 12, w: 28, h: 24 }; },

  moveCoin(coin, dt) { coin.x -= this.speed * dt; },
  obstacleBoxes() {
    const half = FLAPPY.PIPE_GAP / 2, boxes = [];
    for (const p of this.pipes) {
      boxes.push({ x: p.x, y: 0, w: FLAPPY.PIPE_WIDTH, h: p.gapY - half });
      boxes.push({ x: p.x, y: p.gapY + half, w: FLAPPY.PIPE_WIDTH, h: HEIGHT });
    }
    return boxes;
  },

  /** Gambar satu tiang rintangan beruas dengan gaya pixel art. */
  drawBambooSegment(x, y, w, h, colors, isTop) {
    if (h <= 0) return;
    const [body, dark, light] = colors;
    const ix = px(x), iy = px(y), iw = px(w), ih = px(h);

    // Garis tepi dan badan tiang
    pxRect(ix + 2, iy, iw - 4, ih, '#1b1528');
    pxRect(ix + 4, iy, iw - 8, ih, body);
    // Highlight sisi kiri & bayangan sisi kanan
    pxRect(ix + 8, iy, 6, ih, light);
    pxRect(ix + iw - 12, iy, 6, ih, dark);

    // Garis pembagi pada badan tiang
    for (let ry = iy + 18; ry < iy + ih - 12; ry += 36) {
      pxRect(ix + 2, ry, iw - 4, 4, dark);
    }

    // Bagian ujung tiang
    const capY = isTop ? iy + ih - 18 : iy;
    pxRect(ix - 2, capY, iw + 4, 18, '#1b1528');
    pxRect(ix, capY + 2, iw, 14, dark);
    pxRect(ix + 4, capY + 4, 8, 10, light);
  },

  draw() {
    const s = this.scroll, half = FLAPPY.PIPE_GAP / 2, W = FLAPPY.PIPE_WIDTH;

    // --- Latar permainan ---
    drawSky('#90e0ef', '#ffe5ec');
    drawClouds(s * 0.08, '#ffffff');
    drawMountFuji(wrapX(660 - s * 0.03, WIDTH + 360) - 180, 320, 1.3);
    drawLandmarks(s * 0.14, 326, 0.85, 0.9);
    drawHills('#74c69d', 325, 8, 90, s * 0.3);
    pxRect(0, HEIGHT - 16, WIDTH, 16, '#40916c');
    pxRect(0, HEIGHT - 16, WIDTH, 4, '#2d6a4f');

    // --- Tiang rintangan ---
    for (const p of this.pipes) {
      const topEnd = p.gapY - half;
      const bottomStart = p.gapY + half;
      this.drawBambooSegment(p.x, 0, W, topEnd, p.colors, true);
      this.drawBambooSegment(p.x, bottomStart, W, HEIGHT - bottomStart, p.colors, false);
    }

    // --- Tokoh Doraemon Baling-Baling ---
    ctx.globalAlpha = blinkAlpha();
    const who = characterFor(this);
    drawCharacter(who, FLAPPY.X, this.y, {
      mode: 'float', anchor: 'center', scale: scaleFor(who, 42), angle: clamp(this.velocityY / 900, -0.3, 0.4),
    });
    ctx.globalAlpha = 1;
  },
});