/**
 * LevelGenerator.js
 * Sistem Separated Platform Patterns (5 pola terstruktur & terukur):
 * 1. P1_NORMAL_GAP: Platform normal -> celah kecil -> platform normal
 * 2. P2_LOW_TO_HIGH: Platform rendah -> celah sedang -> platform tinggi
 * 3. P3_TRIPLE_WIDE: Tiga platform lebar terpisah dengan celah aman
 * 4. P4_SAFE_SECTION: Platform lebar bebas rintangan + jeda aman
 * 5. P5_PLATFORM_OBSTACLE: Platform lebar dengan 1 obstacle aman -> celah -> platform pendaratan bersih
 *
 * Aturan:
 * - Maksimal 2 celah menantang berurutan, selalu diikuti jalur aman.
 * - Tidak ada obstacle di sisi pendaratan platform.
 * - Semua celah & beda ketinggian diuji terhadap kecepatan lari dan kemampuan lompatan Knight.
 */
class LevelGenerator {
  constructor(platformSystem, obstacleSpawner) {
    this.platforms = platformSystem;
    this.obstacles = obstacleSpawner;
    this.baseGroundY = 420;
    this.lastY = 420;

    this.consecutiveChallengingGaps = 0;
    this.forceSafeNext = false;
    this.lastPattern = 'P4_SAFE_SECTION';
  }

  reset(baseGroundY, viewWidth) {
    this.baseGroundY = baseGroundY;
    this.lastY = baseGroundY;
    this.consecutiveChallengingGaps = 0;
    this.forceSafeNext = false;
    this.lastPattern = 'P4_SAFE_SECTION';

    this.platforms.reset();
    this.obstacles.reset();

    // Platform awal yang luas dan aman
    this.platforms.addPlatform({
      x: -60,
      y: baseGroundY,
      w: Math.max(760, viewWidth * 0.82),
      h: 96,
      kind: 'stone_ruin'
    });
  }

  getRightmostX() {
    let maxX = 0;
    for (const p of this.platforms.platforms) {
      if (p.x + p.w > maxX) maxX = p.x + p.w;
    }
    return maxX;
  }

  update(viewWidth, speed, difficulty, distance = 0) {
    let rightX = this.getRightmostX();
    while (rightX < viewWidth + 750) {
      rightX = this.generateNextPattern(rightX, speed, difficulty, distance);
    }
  }

  /**
   * Menghitung celah maksimum yang dijamin aman untuk dilewati dalam 1 lompatan.
   */
  getSafeGap(speed, size = 'small') {
    if (size === 'small') {
      return Math.min(115, Math.round(78 + speed * 0.055));
    }
    // Medium gap (tetap jauh di bawah batas lompatan ~255px+)
    return Math.min(138, Math.round(96 + speed * 0.065));
  }

  clampY(y) {
    const minY = this.baseGroundY - 68;
    const maxY = this.baseGroundY + 22;
    return Math.max(minY, Math.min(maxY, y));
  }

  choosePattern(distance) {
    if (this.forceSafeNext || this.consecutiveChallengingGaps >= 2) {
      this.forceSafeNext = false;
      this.consecutiveChallengingGaps = 0;
      return 'P4_SAFE_SECTION';
    }

    const r = Math.random();
    if (distance < 160) {
      // Early Game: fokus platform normal + celah kecil & safe section
      if (r < 0.34) return 'P4_SAFE_SECTION';
      if (r < 0.68) return 'P1_NORMAL_GAP';
      if (r < 0.88) return 'P5_PLATFORM_OBSTACLE';
      return 'P3_TRIPLE_WIDE';
    }

    if (distance < 480) {
      // Mid Game: memperkenalkan rendah -> tinggi & 3 platform lebar
      if (r < 0.22) return 'P4_SAFE_SECTION';
      if (r < 0.44) return 'P1_NORMAL_GAP';
      if (r < 0.64) return 'P2_LOW_TO_HIGH';
      if (r < 0.82) return 'P3_TRIPLE_WIDE';
      return 'P5_PLATFORM_OBSTACLE';
    }

    // Late Game: semua pola aktif dengan aturan jeda aman tetap terjaga
    if (r < 0.18) return 'P4_SAFE_SECTION';
    if (r < 0.38) return 'P1_NORMAL_GAP';
    if (r < 0.58) return 'P2_LOW_TO_HIGH';
    if (r < 0.78) return 'P3_TRIPLE_WIDE';
    return 'P5_PLATFORM_OBSTACLE';
  }

  generateNextPattern(rightX, speed, difficulty, distance) {
    const pattern = this.choosePattern(distance);
    this.lastPattern = pattern;

    const smallGap = this.getSafeGap(speed, 'small');
    const medGap = this.getSafeGap(speed, 'medium');

    // Pola 1: Platform normal -> celah kecil -> platform normal
    if (pattern === 'P1_NORMAL_GAP') {
      const y1 = this.clampY(this.lastY + (Math.random() - 0.5) * 24);
      const y2 = this.clampY(y1 + (Math.random() - 0.5) * 24);
      const w1 = 350 + Math.random() * 70;
      const w2 = 360 + Math.random() * 80;

      const x1 = rightX + smallGap;
      this.platforms.addPlatform({ x: x1, y: y1, w: w1, h: 86, kind: 'stone_ruin' });

      const x2 = x1 + w1 + smallGap;
      this.platforms.addPlatform({ x: x2, y: y2, w: w2, h: 86, kind: 'stone_ruin' });

      this.lastY = y2;
      this.consecutiveChallengingGaps += 1;
      return x2 + w2;
    }

    // Pola 2: Platform rendah -> celah sedang -> platform tinggi
    if (pattern === 'P2_LOW_TO_HIGH') {
      const lowY = this.clampY(this.baseGroundY + 18);
      const highY = this.clampY(lowY - 46); // Beda tinggi <= 46px (sangat mudah dilompati)
      const wLow = 350;
      const wHigh = 390;

      const xLow = rightX + smallGap;
      this.platforms.addPlatform({ x: xLow, y: lowY, w: wLow, h: 82, kind: 'stone_ruin' });

      const xHigh = xLow + wLow + medGap;
      this.platforms.addPlatform({ x: xHigh, y: highY, w: wHigh, h: 92, kind: 'broken_bridge' });

      this.lastY = highY;
      this.consecutiveChallengingGaps += 2;
      this.forceSafeNext = true; // Jalur aman setelah rangkaian menantang
      return xHigh + wHigh;
    }

    // Pola 3: Tiga platform dengan ukuran cukup lebar
    if (pattern === 'P3_TRIPLE_WIDE') {
      let curX = rightX;
      let curY = this.lastY;
      const widths = [320, 310, 350];
      for (let i = 0; i < 3; i++) {
        curX += smallGap;
        curY = this.clampY(curY + (i === 1 ? -22 : 14));
        const kind = i === 1 ? 'broken_bridge' : 'stone_ruin';
        this.platforms.addPlatform({ x: curX, y: curY, w: widths[i], h: 84, kind });
        curX += widths[i];
      }
      this.lastY = curY;
      this.consecutiveChallengingGaps += 2;
      this.forceSafeNext = true; // Jalur aman setelah 3 lompatan beruntun
      return curX;
    }

    // Pola 4: Safe Section (platform luas tanpa obstacle)
    if (pattern === 'P4_SAFE_SECTION') {
      const ySafe = this.clampY(this.baseGroundY + (Math.random() - 0.5) * 18);
      const wSafe = 540 + Math.random() * 120;
      const xSafe = rightX + smallGap;

      this.platforms.addPlatform({ x: xSafe, y: ySafe, w: wSafe, h: 96, kind: 'stone_ruin' });
      this.lastY = ySafe;
      this.consecutiveChallengingGaps = 0;
      return xSafe + wSafe;
    }

    // Pola 5: Platform normal -> obstacle sederhana (di tengah, bukan sisi mendarat) -> platform normal bersih
    const yObs = this.clampY(this.lastY + (Math.random() - 0.5) * 20);
    const leadIn = Math.max(250, Math.round(speed * 0.62));
    const leadOut = Math.max(240, Math.round(speed * 0.58));
    const wObsPlat = leadIn + leadOut + 80;
    const xObsPlat = rightX + smallGap;

    this.platforms.addPlatform({ x: xObsPlat, y: yObs, w: wObsPlat, h: 90, kind: 'stone_ruin' });

    const obX = xObsPlat + leadIn;
    if (Math.random() < 0.42) {
      this.obstacles.spawnOverheadObstacle(obX, yObs);
    } else {
      this.obstacles.spawnGroundObstacle(obX, yObs);
    }

    // Platform pendaratan bersih setelah celah kecil
    const yNext = this.clampY(yObs + (Math.random() - 0.5) * 18);
    const xNext = xObsPlat + wObsPlat + smallGap;
    const wNext = 380;
    this.platforms.addPlatform({ x: xNext, y: yNext, w: wNext, h: 88, kind: 'stone_ruin' });

    this.lastY = yNext;
    this.consecutiveChallengingGaps += 1;
    this.forceSafeNext = true;
    return xNext + wNext;
  }
}
