(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM Elements
  const hudOverlay = document.getElementById('hud-overlay');
  const hudCats = document.getElementById('hud-cats');
  const hudScore = document.getElementById('hud-score');
  const hudFish = document.getElementById('hud-fish');
  const hudDistance = document.getElementById('hud-distance');
  const hudPowerups = document.getElementById('hud-powerups');

  const screenStart = document.getElementById('screen-start');
  const screenPause = document.getElementById('screen-pause');
  const screenGameOver = document.getElementById('screen-gameover');

  const finalScoreEl = document.getElementById('final-score');
  const finalMaxCatsEl = document.getElementById('final-maxcats');
  const finalHighScoreEl = document.getElementById('final-highscore');
  const newRecordBadge = document.getElementById('new-record-badge');

  const btnStart = document.getElementById('btn-start');
  const mainMenuPanel = document.getElementById('main-menu-panel');
  const menuOptionsPanel = document.getElementById('menu-options-panel');
  const btnOptions = document.getElementById('btn-options');
  const btnOptionsBack = document.getElementById('btn-options-back');
  const btnMusicOn = document.getElementById('btn-music-on');
  const btnMusicOff = document.getElementById('btn-music-off');
  const btnPause = document.getElementById('btn-pause');
  const btnResume = document.getElementById('btn-resume');
  const btnQuitPause = document.getElementById('btn-quit-pause');
  const btnRestart = document.getElementById('btn-restart');
  const btnMenu = document.getElementById('btn-menu');

  const audio = new window.CatAudio();
  const MUSIC_PREF_KEY = 'cat_stampede_music_enabled_v1';
  try {
    audio.musicEnabled = window.localStorage.getItem(MUSIC_PREF_KEY) === 'true';
  } catch {}

  let worldW = 960;
  let worldH = 480;
  let renderScale = 1;
  let dpr = 1;
  let baseFloorY = 418;
  let backgroundOffset = 0;
  let starfieldOffset = 0;
  let leadX = 240;

  const GRAVITY = 1800;
  const JUMP_FORCE = -700;
  const POWERUP_DURATION = 5;
  const STORAGE_KEY = 'cat_stampede_highscore_v1';

  // Power-up Sprite Assets
  function loadSprite(src) {
    const img = new Image();
    img.loaded = false;
    img.onload = () => {
      img.loaded = true;
    };
    img.src = src;
    return img;
  }

  const BACKGROUND = loadSprite('../../public/game-assets/background-hd.jpg');

  const OBSTACLE_SPRITES = {
    trash: loadSprite('../../public/game-assets/sprites/trash-can.png'),
    cart: loadSprite('../../public/game-assets/sprites/van.png'),
    yellowCar: loadSprite('../../public/game-assets/sprites/yellow-car.png'),
    truck: loadSprite('../../public/game-assets/sprites/red-van.png'),
    pickup20: loadSprite('../../public/game-assets/sprites/green-pickup.png'),
    boxTruck26: loadSprite('../../public/game-assets/sprites/monster-truck-26.png'),
  };

  const CAT_SPRITES = {
    jump: loadSprite('../../public/game-assets/sprites/cats-jump-sheet.png'),
    run: loadSprite('../../public/game-assets/sprites/cats-run-sheet.png'),
  };

  const CAT_WIDTH = 52;
  const CAT_HEIGHT = 42;

  const CAT_SHEET_ROWS = [0, 1, 2, 3, 4, 5, 6, 7]; // Orange, calico, black, gray, siamese, white, tuxedo, tabby.
  const CAT_SHEET_ROW_TOP = 100;
  const CAT_SHEET_ROW_STEP = 174;
  const CAT_SHEET_FRAME_H = 160;
  const CAT_RUN_FRAME_X = [136, 333, 526, 727, 942, 1153];
  const CAT_RUN_FRAME_W = [190, 190, 200, 200, 200, 200];
  const CAT_JUMP_FRAME_X = [84, 289, 507, 730, 967];
  const CAT_JUMP_FRAME_W = [190, 205, 210, 215, 190];

  const FISH_SPRITE = loadSprite('../../public/game-assets/sprites/fish-atlas.png');
  const FISH_SPRITE_COLUMNS = 7;
  const FISH_SPRITE_CELL_W = 384;
  const FISH_SPRITE_CELL_H = 252;
  const FISH_SPRITE_CELLS = [...Array.from({ length: 40 }, (_, i) => i), 41];
  const FISH_SPRITE_COUNT = FISH_SPRITE_CELLS.length;
  const FISH_SPRITE_VISIBLE_SIZES = [
    [317, 156], [317, 155], [324, 137], [326, 136], [325, 141], [320, 151], [315, 158],
    [295, 113], [267, 91], [301, 116], [292, 112], [308, 110], [274, 97], [290, 115],
    [316, 141], [276, 160], [316, 142], [282, 151], [296, 158], [286, 155], [328, 120],
    [285, 164], [309, 152], [322, 154], [267, 164], [303, 146], [316, 141], [318, 158],
    [325, 144], [315, 146], [315, 132], [315, 124], [286, 156], [316, 141], [287, 157],
    [321, 139], [318, 141], [318, 134], [327, 125], [250, 96], [0, 0], [273, 88],
  ];
  const FISH_SPRITE_REFERENCE_AREA = 328 * 164;

  const POWERUP_SPRITES = {
    magnet: loadSprite('../../public/game-assets/sprites/magnet.png'),
    shield: loadSprite('../../public/game-assets/sprites/shield.png'),
    catnip: loadSprite('../../public/game-assets/sprites/star.png'),
  };

  const FUR_PALETTES = [
    { body: '#fb923c', belly: '#fed7aa', stripe: '#c2410c', name: 'Oyen' },
    { body: '#f8fafc', belly: '#ffffff', stripe: '#fb923c', name: 'Calico' },
    { body: '#302d35', belly: '#45414b', stripe: '#1d1b22', name: 'Hitam' },
    { body: '#94a3b8', belly: '#e2e8f0', stripe: '#475569', name: 'Abu' },
    { body: '#f2e5cb', belly: '#fff7e8', stripe: '#594637', name: 'Siam' },
    { body: '#f8fafc', belly: '#ffffff', stripe: '#dbeafe', name: 'Putih' },
    { body: '#303038', belly: '#f8fafc', stripe: '#1e1b24', name: 'Tuxedo' },
    { body: '#9a7352', belly: '#d7b58e', stripe: '#5d4230', name: 'Tabby' },
  ];

  function loadHighScore() {
    try {
      return Number(window.localStorage.getItem(STORAGE_KEY) || 0);
    } catch {
      return 0;
    }
  }

  function saveHighScore(val) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(val));
    } catch {
      // Ignore storage failures
    }
  }

  // State
  let gameState = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
  let highScore = loadHighScore();
  let lastTime = 0;
  let strayPaletteCursor = 0;
  let previousLeaderPaletteIdx = -1;

  let baseSpeed = 220;
  let speed = 220;
  let distance = 0;
  let fishCount = 0;
  let bonusScore = 0;
  let score = 0;
  let maxCats = 1;
  let shakeTimer = 0;

  let catnipTimer = 0;
  let magnetTimer = 0;
  let shieldTimer = 0;
  let jumpHeld = false;

  let cats = [];
  let segments = [];
  let obstacles = [];
  let strays = [];
  let items = [];
  let particles = [];
  let flyingDebris = [];
  let floatingTexts = [];
  let jumpQueue = [];

  let renderedNightAmount = 0;
  const TIME_OF_DAY_CYCLE_DISTANCE = 1400;
  const TIME_OF_DAY_KEYFRAMES = [
    { distance: 0, sky: [70, 160, 220], skyAlpha: 0, scene: [0, 0, 0], sceneAlpha: 0, night: 0 },
    { distance: 220, sky: [70, 160, 220], skyAlpha: 0, scene: [0, 0, 0], sceneAlpha: 0, night: 0 },
    { distance: 420, sky: [244, 132, 84], skyAlpha: 0.34, scene: [193, 91, 71], sceneAlpha: 0.10, night: 0 },
    { distance: 540, sky: [244, 132, 84], skyAlpha: 0.34, scene: [193, 91, 71], sceneAlpha: 0.10, night: 0 },
    { distance: 760, sky: [22, 36, 91], skyAlpha: 0.72, scene: [12, 20, 52], sceneAlpha: 0.42, night: 1 },
    { distance: 960, sky: [22, 36, 91], skyAlpha: 0.72, scene: [12, 20, 52], sceneAlpha: 0.42, night: 1 },
    { distance: 1120, sky: [238, 151, 145], skyAlpha: 0.34, scene: [184, 102, 127], sceneAlpha: 0.12, night: 0.12 },
    { distance: 1290, sky: [238, 151, 145], skyAlpha: 0.34, scene: [184, 102, 127], sceneAlpha: 0.12, night: 0.12 },
    { distance: 1400, sky: [70, 160, 220], skyAlpha: 0, scene: [0, 0, 0], sceneAlpha: 0, night: 0 },
  ];

  function getTimeOfDayLighting() {
    const phase = distance % TIME_OF_DAY_CYCLE_DISTANCE;
    let from = TIME_OF_DAY_KEYFRAMES[0];
    let to = TIME_OF_DAY_KEYFRAMES[TIME_OF_DAY_KEYFRAMES.length - 1];
    for (let i = 0; i < TIME_OF_DAY_KEYFRAMES.length - 1; i++) {
      if (phase >= TIME_OF_DAY_KEYFRAMES[i].distance && phase < TIME_OF_DAY_KEYFRAMES[i + 1].distance) {
        from = TIME_OF_DAY_KEYFRAMES[i];
        to = TIME_OF_DAY_KEYFRAMES[i + 1];
        break;
      }
    }

    const rawT = (phase - from.distance) / Math.max(1, to.distance - from.distance);
    const t = rawT * rawT * (3 - 2 * rawT);
    const mixColor = (a, b) => a.map((channel, i) => Math.round(channel + (b[i] - channel) * t));
    return {
      sky: mixColor(from.sky, to.sky),
      skyAlpha: from.skyAlpha + (to.skyAlpha - from.skyAlpha) * t,
      scene: mixColor(from.scene, to.scene),
      sceneAlpha: from.sceneAlpha + (to.sceneAlpha - from.sceneAlpha) * t,
      night: from.night + (to.night - from.night) * t,
    };
  }

  function rgba(color, alpha) {
    return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
  }

  function drawTimeOfDayOverlay() {
    const lighting = getTimeOfDayLighting();
    renderedNightAmount = lighting.night;
    if (lighting.sceneAlpha > 0) {
      ctx.fillStyle = rgba(lighting.scene, lighting.sceneAlpha);
      ctx.fillRect(0, 0, worldW, worldH);
    }

    if (lighting.skyAlpha > 0) {
      const skyHeight = worldH * 0.72;
      const skyTint = ctx.createLinearGradient(0, 0, 0, skyHeight);
      skyTint.addColorStop(0, rgba(lighting.sky, lighting.skyAlpha));
      skyTint.addColorStop(0.68, rgba(lighting.sky, lighting.skyAlpha * 0.78));
      skyTint.addColorStop(1, rgba(lighting.sky, 0));
      ctx.fillStyle = skyTint;
      ctx.fillRect(0, 0, worldW, skyHeight);
    }

    if (lighting.night > 0.01) {
      ctx.save();
      ctx.fillStyle = '#fff3c4';
      for (let i = 0; i < 34; i++) {
        const x = ((i * 127.7 + 31 - starfieldOffset) % worldW + worldW) % worldW;
        const y = 12 + ((i * 47.3 + 19) % Math.max(1, worldH * 0.43));
        const size = i % 7 === 0 ? 2 : 1.3;
        ctx.globalAlpha = lighting.night * (0.36 + (i % 4) * 0.12);
        ctx.fillRect(x, y, size, size);
      }
      ctx.restore();
    }
  }

  const skyline = Array.from({ length: 24 }, (_, i) => ({
    x: i * 95,
    w: 65 + (i % 3) * 24,
    h: 110 + ((i * 53) % 130),
  }));

  const clouds = Array.from({ length: 8 }, (_, i) => ({
    x: i * 190,
    y: 48 + (i % 3) * 34,
    w: 72 + (i % 2) * 28,
  }));

  function resizeCanvas() {
    const parent = canvas.parentElement;
    const cssW = (parent ? parent.clientWidth : window.innerWidth) || 960;
    const cssH = (parent ? parent.clientHeight : window.innerHeight) || 480;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));

    const isPortrait = cssW < cssH;
    const minW = isPortrait ? 420 : 580;
    const minH = 390;
    renderScale = Math.min(cssW / minW, cssH / minH);

    worldW = cssW / renderScale;
    worldH = cssH / renderScale;
    leadX = isPortrait ? 135 : Math.min(240, Math.round(worldW * 0.27));

    const prevFloor = baseFloorY;
    baseFloorY = Math.round(worldH * 0.87);
    const dy = baseFloorY - prevFloor;

    if (dy !== 0 && segments.length > 0) {
      for (const s of segments) s.y += dy;
      for (const c of cats) c.y += dy;
      for (const o of obstacles) o.y += dy;
      for (const st of strays) st.y += dy;
      for (const it of items) it.y += dy;
      for (const p of particles) p.y += dy;
      for (const d of flyingDebris) d.y += dy;
      for (const ft of floatingTexts) ft.y += dy;
    }

    if (cats.length > 0) {
      layoutCatTargets();
    }
  }

  resizeCanvas();

  syncAudioOption();

  function addFloatingText(x, y, text, color = '#ffffff') {
    floatingTexts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 50,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 3 + Math.random() * 4,
        color,
      });
    }
  }

  function createCat(index, x, y, paletteIdx = index % FUR_PALETTES.length) {
    return {
      x,
      y,
      w: CAT_WIDTH,
      h: CAT_HEIGHT,
      vy: 0,
      onGround: true,
      coyoteTimer: 0,
      jumpTimer: 0,
      standingOn: null,
      clearedBlockedObstacle: false,
      palette: FUR_PALETTES[paletteIdx],
      runPhase: index * 0.9,
      invulnTimer: 0,
    };
  }

  function layoutCatTargets() {
    if (cats.length === 0) return;

    const minX = 24;
    const backSpan = Math.max(0, leadX - minX);
    const followerCount = cats.length - 1;
    const spacing = followerCount > 0
      ? Math.min(CAT_WIDTH * 0.72, backSpan / followerCount)
      : 0;

    cats[0].targetX = leadX;
    for (let i = 1; i < cats.length; i++) {
      // Keep the leader in front and assign follower slots in recruitment order.
      cats[i].targetX = Math.max(minX, leadX - i * spacing);
    }
  }

  function addCatToSwarm(paletteIdx) {
    const tail = cats[cats.length - 1] || { x: leadX, y: baseFloorY - CAT_HEIGHT };
    const newCat = createCat(
      cats.length,
      Math.max(24, tail.x - CAT_WIDTH * 0.72),
      tail.y - CAT_HEIGHT * 0.27,
      paletteIdx
    );
    newCat.onGround = false;
    newCat.vy = -220;
    // Append to the tail so recruits follow the leader and every earlier cat in order.
    cats.push(newCat);
    layoutCatTargets();
    if (cats.length > maxCats) {
      maxCats = cats.length;
    }
  }

  let fishSpriteDeck = [];
  let fishSpriteCursor = 0;

  function resetFishSpriteDeck() {
    fishSpriteDeck = Array.from({ length: FISH_SPRITE_COUNT }, (_, i) => i);
    for (let i = fishSpriteDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [fishSpriteDeck[i], fishSpriteDeck[j]] = [fishSpriteDeck[j], fishSpriteDeck[i]];
    }
    fishSpriteCursor = 0;
  }

  function createFishItem(x, y, bob) {
    if (fishSpriteDeck.length === 0 || fishSpriteCursor >= fishSpriteDeck.length) resetFishSpriteDeck();
    return { type: 'fish', x, y, r: 15, bob, spriteIndex: fishSpriteDeck[fishSpriteCursor++] };
  }

  function populateSegment(seg, isStarter = false, segmentDistance = distance) {
    if (isStarter) {
      // Starter fish line gives the player an early collectible.
      for (let i = 0; i < 7; i++) {
        items.push(createFishItem(seg.x + 520 + i * 44, seg.y - 22, i * 0.5));
      }
      return;
    }

    const obstacleChance = Math.min(0.9, 0.65 + segmentDistance * 0.00017);
    const hasObstacle = seg.w >= 460 && Math.random() < obstacleChance;
    const ox = seg.x + seg.w * 0.54;

    // Obstacle tiers unlock as the player travels farther.
    const obstacleTiers = [
      { kind: 'trash', label: '3', requiredCats: 3, points: 45, w: 58, h: 65 },
      { kind: 'yellowCar', label: '6', requiredCats: 6, points: 90, w: 157, h: 63 },
      { kind: 'cart', label: '10', requiredCats: 10, points: 150, w: 134, h: 83 },
      ...(segmentDistance >= 280 ? [{ kind: 'truck', label: '16', requiredCats: 16, points: 210, w: 148, h: 87 }] : []),
      ...(segmentDistance >= 560 ? [{ kind: 'pickup20', label: '20', requiredCats: 20, points: 280, w: 184, h: 94 }] : []),
      ...(segmentDistance >= 900 ? [{ kind: 'boxTruck26', label: '26', requiredCats: 26, points: 360, w: 202, h: 108 }] : []),
    ];

    function addObstacleAt(x) {
      const tier = obstacleTiers[Math.floor(Math.random() * obstacleTiers.length)];
      obstacles.push({
        ...tier,
        x: x - tier.w / 2,
        y: seg.y - tier.h,
        hitOnce: false,
      });
    }

    // Keep wide buffers between obstacles and both platform edges and each other.
    if (hasObstacle) {
      const extraObstacleChance = Math.min(0.65, Math.max(0, (segmentDistance - 250) * 0.00045));
      if (seg.w >= 1400 && Math.random() < extraObstacleChance) {
        // With obstacle widths up to 196 px, these centers leave at least ~330 px clear.
        addObstacleAt(seg.x + seg.w * 0.31);
        addObstacleAt(seg.x + seg.w * 0.69);
      } else {
        addObstacleAt(seg.x + seg.w * 0.50);
      }
    }

    // Spawn strays by their center point, grounded and clear of every obstacle.
    if (Math.random() < 0.65) {
      const minX = seg.x + CAT_WIDTH / 2 + 24;
      const maxX = seg.x + seg.w - CAT_WIDTH / 2 - 24;
      for (let attempt = 0; attempt < 12 && minX <= maxX; attempt++) {
        const sx = minX + Math.random() * (maxX - minX);
        const clearOfObstacles = obstacles.every((obs) =>
          sx + CAT_WIDTH / 2 + 88 < obs.x || sx - CAT_WIDTH / 2 - 88 > obs.x + obs.w
        );
        if (clearOfObstacles) {
          strays.push({
            x: sx,
            y: seg.y - CAT_HEIGHT / 2,
            paletteIdx: strayPaletteCursor++ % FUR_PALETTES.length,
            bob: Math.random() * Math.PI,
          });
          break;
        }
      }
    }

    // Reject fish whose visible body would intersect an obstacle.
    function addFishIfClear(x, y, bob) {
      const fishHalfWidth = 20;
      const fishHalfHeight = 14;
      const obstacleSideClearance = 104;
      const obstacleVerticalClearance = 20;
      const blocked = obstacles.some((obs) =>
        x + fishHalfWidth > obs.x - obstacleSideClearance &&
        x - fishHalfWidth < obs.x + obs.w + obstacleSideClearance &&
        y + fishHalfHeight > obs.y - obstacleVerticalClearance &&
        y - fishHalfHeight < obs.y + obs.h + obstacleVerticalClearance
      );
      if (!blocked) items.push(createFishItem(x, y, bob));
    }

    // Curved fish can spawn on clear flat roads and beside obstacles, with clearance.
    const count = 6 + Math.floor(Math.random() * 3);
    const arcChance = hasObstacle ? 0.12 : 0.45;
    let safeArcIntervals = [{ start: seg.x + 40, end: seg.x + seg.w - 40 }];
    for (const obs of obstacles) {
      if (obs.x >= seg.x + seg.w || obs.x + obs.w <= seg.x) continue;
      const blockedStart = obs.x - 124;
      const blockedEnd = obs.x + obs.w + 124;
      safeArcIntervals = safeArcIntervals.flatMap((interval) => {
        if (blockedEnd <= interval.start || blockedStart >= interval.end) return [interval];
        const pieces = [];
        if (blockedStart > interval.start) pieces.push({ start: interval.start, end: blockedStart });
        if (blockedEnd < interval.end) pieces.push({ start: blockedEnd, end: interval.end });
        return pieces;
      });
    }
    const safeArcInterval = safeArcIntervals
      .filter((interval) => interval.end > interval.start)
      .sort((a, b) => (b.end - b.start) - (a.end - a.start))[0];
    const arcCount = safeArcInterval
      ? Math.min(count, Math.floor((safeArcInterval.end - safeArcInterval.start) / 44) + 1)
      : 0;

    if (Math.random() < arcChance && arcCount >= 3) {
      const arcStart = safeArcInterval.start +
        ((safeArcInterval.end - safeArcInterval.start) - (arcCount - 1) * 44) / 2;
      const arcBaseHeight = 72;
      const arcHeight = 44;
      for (let i = 0; i < arcCount; i++) {
        const fx = arcStart + i * 44;
        addFishIfClear(
          fx,
          seg.y - arcBaseHeight - Math.sin((i / Math.max(1, arcCount - 1)) * Math.PI) * arcHeight,
          i * 0.6
        );
      }
    } else {
      const fishStart = hasObstacle ? seg.x + 80 : seg.x + 110;
      const maxFishX = hasObstacle ? ox - 36 : seg.x + seg.w - 50;
      for (let i = 0; i < count; i++) {
        const fx = fishStart + i * 44;
        if (fx < maxFishX) {
          addFishIfClear(fx, seg.y - 22, i * 0.5);
        }
      }
    }

    // Power-ups: hanya 2 jenis (Bintang & Magnet)
    if (Math.random() < 0.35) {
      const type = Math.random() < 0.5 ? 'catnip' : 'magnet';
      items.push({
        type,
        x: seg.x + seg.w * 0.32,
        y: seg.y - (Math.random() < 0.5 ? 42 : 112),
        r: 16,
        bob: 0,
      });
    }
  }

  function ensureSegments() {
    let last = segments[segments.length - 1];
    while (last.x + last.w < worldW + 460) {
      const generatedDistance = distance + Math.max(0, last.x + last.w - leadX) / 30;
      const pitChance = Math.min(0.82, 0.42 + generatedDistance * 0.0007);
      const hasPit = Math.random() < pitChance;
      const pitRoll = Math.random();
      const maxPitWidth = Math.min(280, 230 + Math.max(0, baseSpeed - 220) * 0.35);
      const shortPitMax = Math.min(200, maxPitWidth - 40);
      const longPitMin = Math.min(maxPitWidth - 15, shortPitMax + 25);
      const pitWidth = !hasPit ? 0 : pitRoll < 0.5
        ? 155 + Math.random() * (shortPitMax - 155)
        : longPitMin + Math.random() * (maxPitWidth - longPitMin);
      const pitLeft = last.x + last.w;
      const nextX = pitLeft + pitWidth;
      // Keep a wider stretch of safe road on both sides of obstacles before each pit.
      const minPlatformWidth = Math.max(920, worldW * 0.72 + 400);
      const maxPlatformWidth = Math.max(minPlatformWidth + 160, worldW + 700);
      const nextW = minPlatformWidth + Math.random() * (maxPlatformWidth - minPlatformWidth);
      const nextY = baseFloorY;
      const seg = { x: nextX, w: nextW, y: nextY };
      segments.push(seg);
      populateSegment(seg, false, generatedDistance);

      if (hasPit) {
        const pitFishCount = Math.max(5, Math.floor(pitWidth / 38));
        for (let i = 0; i < pitFishCount; i++) {
          const t = i / (pitFishCount - 1);
          items.push(createFishItem(
            pitLeft + 10 + t * (pitWidth - 20),
            baseFloorY - 76 - Math.sin(t * Math.PI) * 60,
            i * 0.45
          ));
        }
      }

      last = seg;
    }
  }

  function chooseLeaderPaletteIndex() {
    let paletteIdx = Math.floor(Math.random() * FUR_PALETTES.length);
    if (FUR_PALETTES.length > 1 && paletteIdx === previousLeaderPaletteIdx) {
      paletteIdx = (paletteIdx + 1 + Math.floor(Math.random() * (FUR_PALETTES.length - 1))) % FUR_PALETTES.length;
    }
    previousLeaderPaletteIdx = paletteIdx;
    return paletteIdx;
  }

  function resetGame() {
    baseSpeed = 220;
    speed = 220;
    distance = 0;
    fishCount = 0;
    bonusScore = 0;
    score = 0;
    maxCats = 1;
    strayPaletteCursor = 0;
    shakeTimer = 0;
    catnipTimer = 0;
    magnetTimer = 0;
    shieldTimer = 0;
    jumpHeld = false;

    backgroundOffset = 0;
    starfieldOffset = 0;
    segments = [{ x: 0, w: Math.max(worldW + 460, 920), y: baseFloorY }];
    obstacles = [];
    strays = [];
    items = [];
    resetFishSpriteDeck();
    particles = [];
    flyingDebris = [];
    floatingTexts = [];
    jumpQueue = [];

    cats = [createCat(0, leadX, baseFloorY - CAT_HEIGHT, chooseLeaderPaletteIndex())];
    layoutCatTargets();

    populateSegment(segments[0], true);
    ensureSegments();
    updateHud();
  }

  function startGame() {
    audio.ensureContext();
    audio.startMusic();
    resetGame();
    gameState = 'playing';
    screenStart.classList.add('hidden');
    screenPause.classList.add('hidden');
    screenGameOver.classList.add('hidden');
    hudOverlay.classList.remove('hidden');
    btnPause.disabled = false;
  }

  function togglePause() {
    if (gameState === 'playing') {
      gameState = 'paused';
      audio.pauseMusic();
      screenPause.classList.remove('hidden');
    } else if (gameState === 'paused') {
      gameState = 'playing';
      audio.resumeMusic();
      screenPause.classList.add('hidden');
      lastTime = performance.now();
    }
  }

  function returnToMenu() {
    gameState = 'menu';
    audio.resumeMusic();
    mainMenuPanel.classList.remove('hidden');
    menuOptionsPanel.classList.add('hidden');
    screenPause.classList.add('hidden');
    screenGameOver.classList.add('hidden');
    hudOverlay.classList.add('hidden');
    screenStart.classList.remove('hidden');
    btnPause.disabled = true;
  }

  function triggerGameOver(reason) {
    if (gameState === 'gameover') return;
    gameState = 'gameover';
    audio.stopMusic();
    audio.gameOver();
    shakeTimer = 0;
    btnPause.disabled = true;
    screenStart.classList.add('hidden');
    screenPause.classList.add('hidden');
    hudOverlay.classList.add('hidden');

    const isNewRecord = score > highScore;
    if (isNewRecord) {
      highScore = score;
      saveHighScore(highScore);
    }

    finalScoreEl.textContent = String(score);
    finalMaxCatsEl.querySelector('.hud-stat-count').textContent = String(maxCats);
    finalHighScoreEl.textContent = String(highScore);
    window.CatSharedBus?.eventBus.emit('game:over', { score, maxCats, highScore, fishCount, distance: Math.floor(distance), isNewRecord, reason });
    newRecordBadge.classList.toggle('hidden', !isNewRecord);
    screenGameOver.classList.remove('hidden');
  }

  function triggerJump() {
    if (gameState !== 'playing') return;
    const lead = cats[0];
    if (!lead || lead.blocked || (!lead.onGround && lead.coyoteTimer <= 0)) return;

    // Start a fresh wave only when the lead cat can jump, so the pack never jumps alone.
    jumpQueue.length = 0;
    jumpHeld = true;
    lead.vy = JUMP_FORCE;
    lead.onGround = false;
    lead.coyoteTimer = 0;
    lead.jumpTimer = 1.25;
    lead.standingOn = null;
    spawnParticles(lead.x + lead.w / 2, lead.y + lead.h, '#fed7aa', 6);

    for (let i = 1; i < cats.length; i++) {
      jumpQueue.push({ cat: cats[i], delay: i * 0.032, remaining: 1.25 });
    }
    if (cats.length > 0) {
      audio.jump();
    }
  }

  function releaseJump() {
    jumpHeld = false;
  }

  function getSegmentUnder(cat) {
    const cx = cat.x + cat.w * 0.5;
    for (const seg of segments) {
      if (cx >= seg.x - 8 && cx <= seg.x + seg.w + 8) {
        return seg;
      }
    }
    return null;
  }

  function removeCatAt(idx, reasonText) {
    const removed = cats[idx];
    if (!removed) return;
    spawnParticles(removed.x + removed.w / 2, removed.y + removed.h / 2, removed.palette.body, 12);
    cats.splice(idx, 1);
    layoutCatTargets();
    if (cats.length === 0) {
      triggerGameOver(reasonText);
    } else {
      audio.ouch();
    }
  }

  function updateHud() {
    hudCats.querySelector('.hud-stat-count').textContent = String(cats.length);
    hudScore.textContent = String(score);
    hudFish.querySelector('.hud-stat-count').textContent = String(fishCount);
    hudDistance.textContent = `${Math.floor(distance)} m`;

    const badges = [];
    if (catnipTimer > 0) {
      badges.push(`<span class="powerup-badge catnip"><img class="powerup-badge-icon" src="../../public/game-assets/sprites/star.png" alt="">BINTANG ${catnipTimer.toFixed(1)}s</span>`);
    }
    if (magnetTimer > 0) {
      badges.push(`<span class="powerup-badge magnet"><img class="powerup-badge-icon" src="../../public/game-assets/sprites/magnet.png" alt="">MAGNET ${magnetTimer.toFixed(1)}s</span>`);
    }
    if (shieldTimer > 0) {
      badges.push(`<span class="powerup-badge shield"><img class="powerup-badge-icon" src="../../public/game-assets/sprites/shield.png" alt="">PERISAI ${shieldTimer.toFixed(1)}s</span>`);
    }
    const badgeMarkup = badges.join('');
    if (hudPowerups.dataset.badgeMarkup !== badgeMarkup) {
      hudPowerups.innerHTML = badgeMarkup;
      hudPowerups.dataset.badgeMarkup = badgeMarkup;
    }
  }

  function update(dt) {
    baseSpeed = Math.min(400, baseSpeed + 4.5 * dt);
    speed = catnipTimer > 0 ? Math.min(450, baseSpeed * 1.12) : baseSpeed;
    const dx = speed * dt;

    distance += dx / 30;
    backgroundOffset = (backgroundOffset + dx) % Math.max(1, worldW * 2);
    starfieldOffset = (starfieldOffset + dx) % Math.max(1, worldW);
    score = Math.floor(distance * 5) + bonusScore;

    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (catnipTimer > 0) catnipTimer = Math.max(0, catnipTimer - dt);
    if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
    if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);

    // Background parallax
    for (const b of skyline) {
      b.x -= dx * 0.18;
      if (b.x + b.w < -20) {
        b.x += skyline.length * 95;
      }
    }
    for (const c of clouds) {
      c.x -= dx * 0.08;
      if (c.x + c.w < -40) c.x = worldW + 60;
    }

    // Move segments
    for (let i = segments.length - 1; i >= 0; i--) {
      segments[i].x -= dx;
      const gapRightEdge = segments[i + 1]?.x ?? (segments[i].x + segments[i].w);
      if (gapRightEdge < -200) {
        segments.splice(i, 1);
      }
    }
    ensureSegments();

    // Process delayed wave jumps
    for (let i = jumpQueue.length - 1; i >= 0; i--) {
      const q = jumpQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        const c = q.cat;
        if (!cats.includes(c)) {
          jumpQueue.splice(i, 1);
          continue;
        }
        if (c.blocked) {
          jumpQueue.splice(i, 1);
          continue;
        }
        if (c.onGround || c.coyoteTimer > 0) {
          c.vy = JUMP_FORCE;
          c.onGround = false;
          c.coyoteTimer = 0;
          c.jumpTimer = 1.25;
          c.standingOn = null;
          jumpQueue.splice(i, 1);
        } else {
          q.remaining -= dt;
          if (q.remaining <= 0) jumpQueue.splice(i, 1);
        }
      }
    }

    // Update cats
    for (let i = cats.length - 1; i >= 0; i--) {
      const c = cats[i];
      if (c.blocked) {
        const blockedObstacle = c.blockedBy;
        if (blockedObstacle?.smashed) {
          c.blocked = false;
          c.blockedBy = null;
          c.blockedDuringJump = false;
          c.clearedBlockedObstacle = false;
        } else {
          // Once held by an obstacle, this cat stays grounded and cannot jump over it.
          c.x -= dx;
          c.y = baseFloorY - c.h;
          c.vy = 0;
          c.onGround = true;
          c.coyoteTimer = 0;
          c.runPhase = 0;
          c.blockedDuringJump = false;
          c.clearedBlockedObstacle = false;
          if (c.x + c.w < 0) {
            removeCatAt(i, 'Pasukan kucing tertinggal setelah terhalang rintangan!');
            if (gameState !== 'playing') return;
          }
          continue;
        }
      }

      if (c.standingOn) {
        const stillOverObstacle =
          obstacles.includes(c.standingOn) &&
          c.x + c.w > c.standingOn.x &&
          c.x < c.standingOn.x + c.standingOn.w;
        if (!stillOverObstacle) c.standingOn = null;
      }

      if (c.blocked) {
        c.runPhase = 0;
      } else {
        // Keep the run cycle active while the cat walks across an obstacle top.
        c.runPhase += dt * (speed / 35);
      }
      if (c.jumpTimer > 0) c.jumpTimer = Math.max(0, c.jumpTimer - dt);
      if (c.invulnTimer > 0) c.invulnTimer = Math.max(0, c.invulnTimer - dt);

      // Smoothly move toward formation X
      if (!c.blocked && !c.standingOn && typeof c.targetX === 'number') {
        c.x += (c.targetX - c.x) * Math.min(1, dt * 5.5);
      }

      const prevBottom = c.y + c.h;
      c.prevBottom = prevBottom;
      const gFactor = jumpHeld && c.vy < 0 ? 0.62 : 1;
      c.vy += GRAVITY * gFactor * dt;
      c.y += c.vy * dt;

      const seg = c.standingOn ? null : c.blocked ? { y: baseFloorY } : getSegmentUnder(c);
      if (seg && c.vy >= 0 && prevBottom <= seg.y + 18 && c.y + c.h >= seg.y) {
        c.y = seg.y - c.h;
        c.vy = 0;
        c.onGround = true;
        c.coyoteTimer = 0.09;
      } else {
        c.onGround = false;
        if (c.coyoteTimer > 0) c.coyoteTimer -= dt;
      }

      if (c.y > worldH + 36) {
        removeCatAt(i, 'Pasukan kucing terjatuh ke jurang antar atap!');
        if (gameState !== 'playing') return;
      }
    }

    // Recruit stray cats
    for (let i = strays.length - 1; i >= 0; i--) {
      const st = strays[i];
      st.x -= dx;
      st.bob += dt * 5;

      if (st.x < -60) {
        strays.splice(i, 1);
        continue;
      }

      let recruited = false;
      for (const c of cats) {
        if (Math.abs(c.x + c.w / 2 - st.x) < 34 && Math.abs(c.y + c.h / 2 - st.y) < 36) {
          recruited = true;
          break;
        }
      }

      if (recruited) {
        addCatToSwarm(st.paletteIdx);
        bonusScore += 25;
        audio.meow();
        spawnParticles(st.x, st.y, '#fbbf24', 12);
        addFloatingText(st.x, st.y - 18, '+1 KUCING!', '#fbbf24');
        strays.splice(i, 1);
      }
    }

    // Obstacles collision & smash
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      obs.x -= dx;

      if (obs.x + obs.w < -120) {
        obstacles.splice(i, 1);
        continue;
      }

      const smashApproachRange = obs.w + CAT_WIDTH + obs.requiredCats * CAT_WIDTH * 0.72;
      const nearbySmashCats = cats.filter((c) => {
        const centerX = c.x + c.w / 2;
        const groundedAtObstacle = c.blockedBy === obs ||
          (c.onGround && !c.blocked && !c.standingOn && c.invulnTimer <= 0);
        return groundedAtObstacle &&
          centerX >= obs.x - smashApproachRange &&
          centerX <= obs.x + obs.w / 2;
      }).length;
      const canSmash = nearbySmashCats >= obs.requiredCats;

      for (let ci = cats.length - 1; ci >= 0; ci--) {
        const c = cats[ci];
        if (c.invulnTimer > 0 || c.blocked) continue;

        const horizontalOverlap = c.x + c.w - 5 > obs.x + 4 && c.x + 5 < obs.x + obs.w - 4;
        const hit =
          c.x + 5 < obs.x + obs.w - 4 &&
          c.x + c.w - 5 > obs.x + 4 &&
          c.y + 4 < obs.y + obs.h &&
          c.y + c.h > obs.y + 4;
        const topLanding =
          horizontalOverlap &&
          c.vy >= 0 &&
          c.prevBottom <= obs.y + 8 &&
          c.y + c.h >= obs.y;

        if (topLanding) {
          c.y = obs.y - c.h;
          c.vy = 0;
          c.onGround = true;
          c.coyoteTimer = 0.09;
          c.standingOn = obs;
          continue;
        }

        if (hit && canSmash) {
          if (shieldTimer > 0) shieldTimer = 0;
          bonusScore += obs.points;
          shakeTimer = 0.16;
          audio.smash();
          spawnParticles(obs.x + obs.w / 2, obs.y + obs.h / 2, '#fb923c', 16);
          addFloatingText(obs.x + obs.w / 2, obs.y - 14, `+${obs.points} SMASH!`, '#34d399');
          flyingDebris.push({
            kind: obs.kind,
            sprite: OBSTACLE_SPRITES[obs.kind],
            x: obs.x,
            y: obs.y,
            w: obs.w,
            h: obs.h,
            vx: 360 + Math.random() * 140,
            vy: -360,
            angle: 0,
            rotSpeed: 8,
          });
          obs.smashed = true;
          obstacles.splice(i, 1);
          break;
        }

        if (hit && shieldTimer > 0) {
          shieldTimer = 0;
          shakeTimer = 0.18;
          audio.smash();
          spawnParticles(obs.x + obs.w / 2, obs.y + obs.h / 2, '#fb923c', 20);
          spawnParticles(c.x + c.w / 2, c.y + c.h / 2, '#fbbf24', 12);
          addFloatingText(obs.x + obs.w / 2, obs.y - 14, 'PERISAI SMASH!', '#34d399');
          flyingDebris.push({
            kind: obs.kind,
            sprite: OBSTACLE_SPRITES[obs.kind],
            x: obs.x,
            y: obs.y,
            w: obs.w,
            h: obs.h,
            vx: 300 + Math.random() * 100,
            vy: -300,
            angle: 0,
            rotSpeed: 7,
          });
          obs.smashed = true;
          obstacles.splice(i, 1);
          break;
        }

        if (!hit) continue;

        c.blocked = true;
        c.blockedBy = obs;
        c.blockedDuringJump = false;
        c.clearedBlockedObstacle = false;
        c.y = baseFloorY - c.h;
        c.vy = 0;
        c.onGround = true;
        c.coyoteTimer = 0;
        c.runPhase = 0;
        shakeTimer = 0.2;
        break;
      }
    }

    // Collectibles (fish & powerups)
    const lead = cats[0];
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.x -= dx;
      it.bob += dt * 4.5;

      if (it.type === 'fish' && lead && magnetTimer > 0) {
        const tx = lead.x + lead.w / 2;
        const ty = lead.y + lead.h / 2;
        const d = Math.hypot(tx - it.x, ty - it.y);
        if (d < 260 && d > 1) {
          it.x += ((tx - it.x) / d) * 600 * dt;
          it.y += ((ty - it.y) / d) * 600 * dt;
        }
      }

      if (it.x < -50) {
        items.splice(i, 1);
        continue;
      }

      let collected = false;
      for (const c of cats) {
        if (Math.hypot(c.x + c.w / 2 - it.x, c.y + c.h / 2 - it.y) < it.r + 22) {
          collected = true;
          break;
        }
      }

      if (collected) {
        if (it.type === 'fish') {
          fishCount += 1;
          bonusScore += 15;
          audio.fish();
          spawnParticles(it.x, it.y, '#fbbf24', 7);
        } else if (it.type === 'catnip') {
          catnipTimer = POWERUP_DURATION;
          shieldTimer = POWERUP_DURATION;
          bonusScore += 50;
          audio.powerup();
          spawnParticles(it.x, it.y, '#fbbf24', 18);
          addFloatingText(it.x, it.y - 18, 'BINTANG! CEPAT + PERISAI!', '#fbbf24');
        } else if (it.type === 'magnet') {
          magnetTimer = POWERUP_DURATION;
          bonusScore += 30;
          audio.powerup();
          spawnParticles(it.x, it.y, '#ef4444', 14);
          addFloatingText(it.x, it.y - 18, 'MAGNET IKAN!', '#fbbf24');
        } else if (it.type === 'shield') {
          shieldTimer = POWERUP_DURATION;
          bonusScore += 30;
          audio.powerup();
          spawnParticles(it.x, it.y, '#34d399', 14);
          addFloatingText(it.x, it.y - 18, 'PERISAI AKTIF!', '#34d399');
        }
        items.splice(i, 1);
      }
    }

    // Flying debris
    for (let i = flyingDebris.length - 1; i >= 0; i--) {
      const d = flyingDebris[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 1200 * dt;
      d.angle += d.rotSpeed * dt;
      if (d.y > worldH + 100 || d.x > worldW + 160) {
        flyingDebris.splice(i, 1);
      }
    }

    // Particles & Floating Texts
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 44 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    updateHud();
  }

  function drawCat(cat, x, y) {
    const isSuper = catnipTimer > 0;
    const paletteIndex = Math.max(0, FUR_PALETTES.indexOf(cat.palette));
    const sheetRow = CAT_SHEET_ROWS[paletteIndex] ?? 0;
    const rowTop = CAT_SHEET_ROW_TOP + sheetRow * CAT_SHEET_ROW_STEP;
    const airborne = !cat.onGround && !cat.standingOn;
    const sprite = airborne ? CAT_SPRITES.jump : CAT_SPRITES.run;

    ctx.save();
    if (isSuper) {
      ctx.shadowColor = '#f472b6';
      ctx.shadowBlur = 14;
    }

    if (sprite && sprite.loaded) {
      let frameX;
      let frameW;
      let frameY = rowTop;
      if (airborne) {
        // Use the left sheet's launch, mid-air, and descent poses.
        const jumpFrame = cat.vy < -300 ? 1 : cat.vy < 0 ? 2 : 3;
        frameX = CAT_JUMP_FRAME_X[jumpFrame];
        frameW = CAT_JUMP_FRAME_W[jumpFrame];
        frameY = 94 + sheetRow * CAT_SHEET_ROW_STEP;
      } else {
        // Six-frame run cycle from the right sheet; blocked cats hold its standing pose.
        const runFrame = cat.blocked ? 0 : Math.floor(cat.runPhase * 1.8) % CAT_RUN_FRAME_X.length;
        frameX = CAT_RUN_FRAME_X[runFrame];
        frameW = CAT_RUN_FRAME_W[runFrame];
      }
      const oldSmoothing = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        sprite,
        frameX,
        frameY,
        frameW,
        CAT_SHEET_FRAME_H,
        x,
        y,
        cat.w,
        cat.h
      );
      ctx.imageSmoothingEnabled = oldSmoothing;
    }

    if (shieldTimer > 0) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x + cat.w / 2, y + cat.h / 2, 22, 0, Math.PI * 2);
      ctx.stroke();

      const shieldSprite = POWERUP_SPRITES.shield;
      if (shieldSprite && shieldSprite.loaded) {
        const isLead = cat === cats[0];
        const sw = isLead ? 20 : 14;
        const sh = isLead ? 24 : 17;
        ctx.drawImage(shieldSprite, x + cat.w - 7, y - 7, sw, sh);
      }
    }

    ctx.restore();
  }

  function drawObstacle(obs) {
    ctx.save();
    if (obs.kind === 'trash') {
      const trashSprite = OBSTACLE_SPRITES.trash;
      if (trashSprite && trashSprite.loaded) {
        ctx.drawImage(trashSprite, obs.x, obs.y, obs.w, obs.h);
      }
    } else if (obs.kind === 'cart' || obs.kind === 'yellowCar' || obs.kind === 'pickup20' || obs.kind === 'boxTruck26') {
      const vehicleSprite = OBSTACLE_SPRITES[obs.kind];
      if (vehicleSprite && vehicleSprite.loaded) {
        ctx.drawImage(vehicleSprite, obs.x, obs.y, obs.w, obs.h);
      }
    } else if (obs.kind === 'truck') {
      const redVanSprite = OBSTACLE_SPRITES.truck;
      if (redVanSprite && redVanSprite.loaded) {
        ctx.drawImage(redVanSprite, obs.x, obs.y, obs.w, obs.h);
      }
    }
    ctx.restore();

    // Requirement badge above obstacle
    const ready = cats.length >= obs.requiredCats;
    const badgeColor = ready ? '#34d399' : '#fb7185';
    ctx.save();
    ctx.font = 'bold 16px system-ui, sans-serif';
    const text = obs.label;
    const textWidth = ctx.measureText(text).width;
    const iconWidth = 32;
    const iconHeight = 27;
    const contentGap = 4;
    const badgeHeight = 32;
    const bw = iconWidth + contentGap + textWidth + 18;
    const bx = obs.x + obs.w / 2 - bw / 2;
    const by = obs.y - 40;
    ctx.fillStyle = 'rgba(15, 12, 34, 0.92)';
    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, badgeHeight, 999);
    ctx.fill();
    ctx.stroke();
    const catSprite = CAT_SPRITES.run;
    if (catSprite && catSprite.loaded) {
      const oldSmoothing = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        catSprite,
        CAT_RUN_FRAME_X[0],
        CAT_SHEET_ROW_TOP,
        CAT_RUN_FRAME_W[0],
        CAT_SHEET_FRAME_H,
        bx + 9,
        by + (badgeHeight - iconHeight) / 2,
        iconWidth,
        iconHeight
      );
      ctx.imageSmoothingEnabled = oldSmoothing;
    }
    ctx.fillStyle = badgeColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 9 + iconWidth + contentGap, by + badgeHeight / 2);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(renderScale * dpr, 0, 0, renderScale * dpr, 0, 0);
    ctx.save();
    if (shakeTimer > 0) {
      const m = shakeTimer * 24;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }

    // Scroll the forest and its road with the runner.
    if (BACKGROUND.loaded) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const tileOffset = backgroundOffset % worldW;
      const firstTileIndex = Math.floor(backgroundOffset / worldW);
      for (let tile = 0; tile < 3; tile++) {
        const tileX = -tileOffset + tile * worldW;
        const mirrored = (firstTileIndex + tile) % 2 === 1;
        if (mirrored) {
          ctx.save();
          ctx.translate(tileX * 2 + worldW, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(BACKGROUND, tileX, 0, worldW, worldH);
          ctx.restore();
        } else {
          ctx.drawImage(BACKGROUND, tileX, 0, worldW, worldH);
        }
      }
    } else {
      ctx.fillStyle = '#4aa3df';
      ctx.fillRect(0, 0, worldW, worldH);
    }
    drawTimeOfDayOverlay();

    // Mask the road where platforms break so each pit is visible and dangerous.
    for (let i = 0; i < segments.length - 1; i++) {
      const pitLeft = segments[i].x + segments[i].w;
      const pitRight = segments[i + 1].x;
      if (pitRight <= pitLeft || pitRight < 0 || pitLeft > worldW) continue;
      ctx.fillStyle = '#352f35';
      ctx.fillRect(pitLeft, baseFloorY - 1, pitRight - pitLeft, worldH - baseFloorY + 1);
      ctx.fillStyle = '#201d25';
      ctx.fillRect(pitLeft + 5, baseFloorY + 8, Math.max(0, pitRight - pitLeft - 10), worldH - baseFloorY - 8);
      ctx.fillStyle = '#8a5336';
      ctx.fillRect(pitLeft, baseFloorY - 3, 7, 5);
      ctx.fillRect(pitRight - 7, baseFloorY - 3, 7, 5);
    }

    // Collectibles
    for (const it of items) {
      const y = it.y + Math.sin(it.bob) * 4;
      if (it.type === 'fish') {
        if (FISH_SPRITE && FISH_SPRITE.loaded) {
          const atlasCell = FISH_SPRITE_CELLS[it.spriteIndex ?? 0] ?? 0;
          const sourceX = (atlasCell % FISH_SPRITE_COLUMNS) * FISH_SPRITE_CELL_W;
          const sourceY = Math.floor(atlasCell / FISH_SPRITE_COLUMNS) * FISH_SPRITE_CELL_H;
          const oldSmoothing = ctx.imageSmoothingEnabled;
          const oldQuality = ctx.imageSmoothingQuality;
          const [visibleWidth, visibleHeight] = FISH_SPRITE_VISIBLE_SIZES[atlasCell] || [328, 164];
          const visibleArea = visibleWidth * visibleHeight || FISH_SPRITE_REFERENCE_AREA;
          const scale = Math.sqrt(FISH_SPRITE_REFERENCE_AREA / visibleArea);
          const drawW = 44 * scale;
          const drawH = 29 * scale;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(
            FISH_SPRITE,
            sourceX,
            sourceY,
            FISH_SPRITE_CELL_W,
            FISH_SPRITE_CELL_H,
            it.x - drawW / 2,
            y - drawH / 2,
            drawW,
            drawH
          );
          ctx.imageSmoothingEnabled = oldSmoothing;
          ctx.imageSmoothingQuality = oldQuality;
        }
      } else {
        const sprite = POWERUP_SPRITES[it.type];
        const glowColor =
          it.type === 'catnip' ? '#fbbf24' : it.type === 'magnet' ? '#ef4444' : '#34d399';
        if (sprite && sprite.loaded) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.arc(it.x, y, it.r + 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          const size = 32;
          const aspect = sprite.naturalWidth / Math.max(1, sprite.naturalHeight);
          const drawW = aspect >= 1 ? size : size * aspect;
          const drawH = aspect >= 1 ? size / aspect : size;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sprite, it.x - drawW / 2, y - drawH / 2, drawW, drawH);
          ctx.restore();
        } else {
          const icon = it.type === 'catnip' ? '★' : it.type === 'magnet' ? 'M' : 'S';
          ctx.fillStyle = 'rgba(15, 12, 34, 0.84)';
          ctx.strokeStyle = glowColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(it.x, y, it.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = glowColor;
          ctx.font = 'bold 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(icon, it.x, y + 1);
        }
      }
    }

    // Stray cats waiting to be recruited
    for (const st of strays) {
      const strayX = st.x - CAT_WIDTH / 2;
      const strayY = st.y - CAT_HEIGHT / 2;
      drawCat({ ...createCat(0, strayX, strayY, st.paletteIdx), onGround: true, runPhase: 0 }, strayX, strayY);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MEOW!', st.x, st.y - 16 + Math.sin(st.bob) * 3);
    }

    // Obstacles
    for (const obs of obstacles) {
      drawObstacle(obs);
    }

    // Flying smashed debris
    for (const d of flyingDebris) {
      ctx.save();
      ctx.translate(d.x + d.w / 2, d.y + d.h / 2);
      ctx.rotate(d.angle);
      ctx.globalAlpha = 0.92;
      if (d.sprite && d.sprite.loaded) {
        ctx.drawImage(d.sprite, -d.w / 2, -d.h / 2, d.w, d.h);
      }
      ctx.restore();
    }

    // Swarm Cats (draw back-to-front so lead cat stands out in front)
    for (let i = cats.length - 1; i >= 0; i--) {
      const c = cats[i];
      drawCat(c, c.x, c.y);
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Floating Texts
    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 12, 34, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // One lightweight overlay darkens the night scene without per-sprite filters.
    if (renderedNightAmount > 0.01) {
      ctx.fillStyle = `rgba(8, 12, 30, ${renderedNightAmount * 0.22})`;
      ctx.fillRect(0, 0, worldW, worldH);
    }

    ctx.restore();
  }

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTime) / 1000));
    lastTime = ts;

    if (gameState === 'playing') {
      update(dt);
    }
    render();
    window.requestAnimationFrame(loop);
  }

  // Controls
  window.addEventListener('keydown', (e) => {
    const focusedButton = e.target instanceof Element && e.target.closest('button');
    if (focusedButton && (e.code === 'Space' || e.code === 'Enter')) {
      return;
    }

    if ((e.code === 'Space' || e.code === 'ArrowUp') && gameState === 'playing') {
      e.preventDefault();
    }

    if (gameState === 'menu' || gameState === 'gameover') {
      if (e.code === 'Space' || e.code === 'Enter') {
        startGame();
      }
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      togglePause();
      return;
    }

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (!e.repeat) triggerJump();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      releaseJump();
    }
  });
  window.addEventListener('blur', releaseJump);

  // Mouse & Touch jump on canvas
  canvas.addEventListener('pointerdown', () => {
    if (gameState === 'playing') triggerJump();
  });
  window.addEventListener('pointerup', releaseJump);
  window.addEventListener('pointercancel', releaseJump);

  document.querySelectorAll('button').forEach((button) => {
    button.addEventListener('pointerenter', () => audio.buttonHover());
    button.addEventListener('click', () => audio.buttonClick());
  });

  btnStart.addEventListener('click', startGame);
  btnOptions.addEventListener('click', () => {
    audio.startMusic();
    mainMenuPanel.classList.add('hidden');
    menuOptionsPanel.classList.remove('hidden');
  });
  btnOptionsBack.addEventListener('click', () => {
    menuOptionsPanel.classList.add('hidden');
    mainMenuPanel.classList.remove('hidden');
  });
  btnMusicOn.addEventListener('click', () => setMusicEnabled(true));
  btnMusicOff.addEventListener('click', () => setMusicEnabled(false));
  btnRestart.addEventListener('click', startGame);
  btnQuitPause.addEventListener('click', returnToMenu);
  btnResume.addEventListener('click', togglePause);
  btnPause.addEventListener('click', togglePause);
  btnMenu.addEventListener('click', returnToMenu);

  function syncAudioOption() {
    btnMusicOn.setAttribute('aria-pressed', String(audio.musicEnabled));
    btnMusicOff.setAttribute('aria-pressed', String(!audio.musicEnabled));
  }

  function setMusicEnabled(enabled) {
    audio.setMusicEnabled(enabled);
    try {
      window.localStorage.setItem(MUSIC_PREF_KEY, String(enabled));
    } catch {}
    syncAudioOption();
  }

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', resizeCanvas);

  window.requestAnimationFrame(loop);
})();



