// Elemen DOM
const gameWrapper = document.getElementById("game-wrapper");
const bgLayerA = document.getElementById("bg-layer-a");
const bgLayerB = document.getElementById("bg-layer-b");
const entitiesLayer = document.getElementById("entities-layer");
const rudiEl = document.getElementById("rudi");

const hud = document.getElementById("hud");
const scoreValueEl = document.getElementById("scoreValue");
const highScoreValueEl = document.getElementById("highScoreValue");
const coinValueEl = document.getElementById("coinValue");
const muteBtn = document.getElementById("muteBtn");

const startMenu = document.getElementById("startMenu");
const gameOverMenu = document.getElementById("gameOverMenu");
const startBtn = document.getElementById("startBtn");
const retryBtn = document.getElementById("retryBtn");

const finalScoreEl = document.getElementById("finalScore");
const finalCoinsEl = document.getElementById("finalCoins");
const finalBestEl = document.getElementById("finalBest");

// Audio (Web Audio API untuk pemutaran SFX tanpa delay cloneNode)
const SOUND_URLS = {
  coin: "audio/coin.mp3",
  trexDefeat: "audio/dinoMeraung.mp3",
  airDefeat: "audio/dinoTerbang.mp3",
  lose: "audio/lose.mp3",
};

const sounds = {};
const audioBuffers = {};
let isMuted = false;
let audioCtx = null;
let currentGameOverSource = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

async function preloadSounds() {
  const ctx = getAudioContext();
  if (!ctx) return;

  await Promise.all(
    Object.entries(SOUND_URLS).map(async ([key, url]) => {
      // Simpan penanda key agar pemanggilan playSound(sounds.trexDefeat) tetap kompatibel
      sounds[key] = key;
      try {
        const res = await fetch(url);
        const arrBuf = await res.arrayBuffer();
        audioBuffers[key] = await ctx.decodeAudioData(arrBuf);
      } catch (_) {}
    })
  );
}

// Mulai pre-load di awal dan pastikan AudioContext aktif saat interaksi pertama
preloadSounds();
["pointerdown", "keydown", "touchstart"].forEach((evt) => {
  window.addEventListener(
    evt,
    () => {
      const ctx = getAudioContext();
      if (Object.keys(audioBuffers).length === 0) {
        preloadSounds();
      } else if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    },
    { passive: true }
  );
});

function stopGameOverSound() {
  if (currentGameOverSource) {
    try {
      currentGameOverSource.stop();
      currentGameOverSource.disconnect();
    } catch (_) {}
    currentGameOverSource = null;
  }
}

function playSound(soundRef, volume = 0.75) {
  if (isMuted || !soundRef) return;
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const key = typeof soundRef === "string" ? soundRef : null;
  const buffer = key ? audioBuffers[key] : null;
  if (!buffer) return;

  try {
    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    gainNode.gain.value = volume;

    source.buffer = buffer;
    source.connect(gainNode);
    gainNode.connect(ctx.destination);
    source.start(0);
  } catch (_) {}
}

function playGameOverSound(volume = 0.75) {
  stopGameOverSound();
  if (isMuted) return;

  const ctx = getAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const buffer = audioBuffers.lose;
  if (!buffer) return;

  try {
    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    gainNode.gain.value = volume;

    source.buffer = buffer;
    source.connect(gainNode);
    gainNode.connect(ctx.destination);
    currentGameOverSource = source;

    source.onended = () => {
      if (currentGameOverSource === source) {
        currentGameOverSource = null;
      }
    };

    source.start(0);
  } catch (_) {}
}

muteBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? "🔇" : "🔊";
});

// Transisi Background 4 Musim di JS
const BACKGROUNDS = [
    "imgBackgound/salju.jpg",
    "imgBackgound/pasir.jpg",
    "imgBackgound/gur.jpg",
    "imgBackgound/salju.jpg",
];

let activeBgEl = bgLayerA;
let standbyBgEl = bgLayerB;
let currentBgIndex = 0;
let bgScrollX = 0;
let bgWidthEstimate = window.innerWidth;

function initBackgrounds() {
    bgLayerA.style.backgroundImage = `url("${BACKGROUNDS[0]}")`;
    bgLayerB.style.backgroundImage = `url("${BACKGROUNDS[1]}")`;
    activeBgEl = bgLayerA;
    standbyBgEl = bgLayerB;
    currentBgIndex = 0;
    bgScrollX = 0;
}

function transitionBackgroundTo(nextIndex) {
    const normalizedIdx = ((nextIndex % BACKGROUNDS.length) + BACKGROUNDS.length) % BACKGROUNDS.length;
    if (normalizedIdx === currentBgIndex) return;

    currentBgIndex = normalizedIdx;
    standbyBgEl.style.backgroundImage = `url("${BACKGROUNDS[currentBgIndex]}")`;
    standbyBgEl.style.backgroundPosition = `${-bgScrollX}px bottom`;

  // Crossfade halus antara layer aktif dan layer cadangan
    standbyBgEl.classList.remove("bg-hidden");
    activeBgEl.classList.add("bg-hidden");

    const prevActive = activeBgEl;
    activeBgEl = standbyBgEl;
    standbyBgEl = prevActive;
}

function updateBackgroundScroll(speedPxPerSec, dt) {
  bgScrollX += speedPxPerSec * dt;
  const posStr = `${-bgScrollX}px bottom`;
  activeBgEl.style.backgroundPosition = posStr;
  standbyBgEl.style.backgroundPosition = posStr;
}

// Dimensi Layar & Garis Tanah
let viewWidth = window.innerWidth;
let viewHeight = window.innerHeight;
let groundY = Math.round(viewHeight * 0.76);

function updateLayoutMetrics() {
  viewWidth = window.innerWidth;
  viewHeight = window.innerHeight;
  bgWidthEstimate = viewWidth;
  groundY = Math.round(viewHeight * 0.76);

  const groundBottomCss = `${Math.round(viewHeight - groundY)}px`;
  gameWrapper.style.setProperty("--ground-bottom", groundBottomCss);

  if (rudi && !rudi.isJumping) {
    rudi.y = groundY;
  }
}

window.addEventListener("resize", updateLayoutMetrics);

// Status Game
const STATE = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  GAMEOVER: "GAMEOVER",
};

let gameState = STATE.MENU;
let score = 0;
let coins = 0;
let highScore = Number(localStorage.getItem("rudiHighScore") || 0);
let gameSpeed = 430;
let obstacles = [];
let coinItems = [];
let obstacleTimer = 1.15;
let coinTimer = 0.75;

// Controller Karakter Rudi (visual sprite dianimasikan CSS @keyframes)
const rudi = {
  x: Math.round(viewWidth * 0.12) + 62,
  y: groundY,
  vy: 0,
  gravity: 2400,
  jumpForce: -850,
  isJumping: false,
  isDucking: false,
  isAttacking: false,
  attackTimer: 0,
  attackDuration: 0.32,

  reset() {
    this.x = Math.round(viewWidth * 0.12) + 62;
    this.y = groundY;
    this.vy = 0;
    this.isJumping = false;
    this.isDucking = false;
    this.isAttacking = false;
    this.attackTimer = 0;
    this.syncCssState();
  },

  syncCssState() {
    rudiEl.style.left = `${Math.round(this.x - 62)}px`;

    const jumpOffset = Math.max(0, Math.round(groundY - this.y));
    rudiEl.style.transform = `translateY(${-jumpOffset}px)`;

    rudiEl.classList.remove("rudi-run", "rudi-jump", "rudi-duck", "rudi-attack");

    if (this.isAttacking) {
      rudiEl.classList.add("rudi-attack");
    } else if (this.isJumping) {
      rudiEl.classList.add("rudi-jump");
    } else if (this.isDucking) {
      rudiEl.classList.add("rudi-duck");
    } else {
      rudiEl.classList.add("rudi-run");
    }
  },

  jump() {
    if (gameState !== STATE.PLAYING) return;
    if (!this.isJumping) {
      this.isJumping = true;
      this.isDucking = false;
      this.vy = this.jumpForce;

      // Restart animasi lompat CSS
      rudiEl.classList.remove("rudi-jump");
      void rudiEl.offsetWidth;
      rudiEl.classList.add("rudi-jump");
    }
  },

  setDuck(ducking) {
    if (gameState !== STATE.PLAYING) return;
    if (!this.isJumping) {
      this.isDucking = ducking;
    } else if (ducking) {
      this.vy = Math.max(this.vy, 680);
    }
  },

  attack() {
    if (gameState !== STATE.PLAYING) return;
    if (!this.isAttacking) {
      this.isAttacking = true;
      this.attackTimer = this.attackDuration;

      // Restart animasi serang CSS
      rudiEl.classList.remove("rudi-attack");
      void rudiEl.offsetWidth;
      rudiEl.classList.add("rudi-attack");

      // Spawn efek visual tebasan di arena
      const slashEl = document.createElement("div");
      slashEl.className = "slash-fx";
      slashEl.style.left = `${Math.round(this.x + 28)}px`;
      slashEl.style.top = `${Math.round(this.y - 60)}px`;
      entitiesLayer.appendChild(slashEl);
      setTimeout(() => slashEl.remove(), 260);
    }
  },

  getHitbox() {
    if (this.isDucking && !this.isJumping) {
      return {
        x: this.x - 36,
        y: this.y - 54,
        w: 78,
        h: 50,
      };
    }
    return {
      x: this.x - 28,
      y: this.y - 98,
      w: 58,
      h: 94,
    };
  },

  getAttackHitbox() {
    return {
      x: this.x + 8,
      y: this.y - 112,
      w: 124,
      h: 108,
    };
  },

  update(dt) {
    this.x = Math.round(viewWidth * 0.12) + 62;

    if (this.isAttacking) {
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.isAttacking = false;
      }
    }

    if (this.isJumping) {
      this.vy += this.gravity * dt;
      this.y += this.vy * dt;

      if (this.y >= groundY) {
        this.y = groundY;
        this.vy = 0;
        this.isJumping = false;
      }
    } else {
      this.y = groundY;
    }

    this.syncCssState();
  },
};

// Spawn Obstacle (Dino Darat / Dino Terbang)
function spawnObstacle() {
  const isAir = Math.random() < 0.42;
  const el = document.createElement("div");

  if (isAir) {
    // Obstacle terbang selalu di area atas (di atas tinggi lari normal Rudi)
    const highTier = Math.random() < 0.55;
    const obsY = highTier ? groundY - 152 : groundY - 124;
    const width = 118;
    const height = 86;

    el.className = "sprite dino-air is-flying";
    el.style.left = `${viewWidth + 80}px`;
    el.style.top = `${Math.round(obsY - height * 0.5)}px`;
    entitiesLayer.appendChild(el);

    obstacles.push({
      type: "air",
      el,
      x: viewWidth + 80,
      y: obsY,
      width,
      height,
      speedMultiplier: 1.15,
      defeated: false,
      defeatTimer: 0,
    });
  } else {
    const width = 136;
    const height = 96;

    el.className = "sprite dino-ground is-running";
    el.style.left = `${viewWidth + 80}px`;
    entitiesLayer.appendChild(el);

    obstacles.push({
      type: "ground",
      el,
      x: viewWidth + 80,
      y: groundY,
      width,
      height,
      speedMultiplier: 1.05,
      defeated: false,
      defeatTimer: 0,
    });
  }
}

// Spawn Koin
function spawnCoin() {
  const patternHigh = Math.random() < 0.5;
  const baseCoinY = patternHigh ? groundY - 135 : groundY - 42;
  const count = Math.random() < 0.45 ? 3 : 1;

  for (let i = 0; i < count; i++) {
    const cx = viewWidth + 60 + i * 48;
    const cy = baseCoinY - (count === 3 && i === 1 ? 22 : 0);

    const el = document.createElement("div");
    el.className = "coin-item";
    el.style.left = `${Math.round(cx - 19)}px`;
    el.style.top = `${Math.round(cy - 19)}px`;
    entitiesLayer.appendChild(el);

    coinItems.push({
      el,
      x: cx,
      y: cy,
      size: 38,
      collected: false,
    });
  }
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function updateHUD() {
  scoreValueEl.textContent = String(Math.floor(score)).padStart(5, "0");
  highScoreValueEl.textContent = String(Math.floor(highScore)).padStart(5, "0");
  coinValueEl.textContent = String(coins);
}

function clearEntities() {
  obstacles.forEach((o) => o.el.remove());
  coinItems.forEach((c) => c.el.remove());
  obstacles = [];
  coinItems = [];
}

function triggerGameOver() {
  if (gameState === STATE.GAMEOVER) return;
  gameState = STATE.GAMEOVER;

  playGameOverSound();

  if (Math.floor(score) > highScore) {
    highScore = Math.floor(score);
    localStorage.setItem("rudiHighScore", String(highScore));
  }

  updateHUD();
  finalScoreEl.textContent = String(Math.floor(score));
  finalCoinsEl.textContent = String(coins);
  finalBestEl.textContent = String(highScore);

  hud.classList.add("hidden");
  gameOverMenu.classList.remove("hidden");
}

function startGame() {
  stopGameOverSound();

  clearEntities();
  score = 0;
  coins = 0;
  gameSpeed = 430;
  obstacleTimer = 1.1;
  coinTimer = 0.7;

  initBackgrounds();
  rudi.reset();
  updateHUD();

  startMenu.classList.add("hidden");
  gameOverMenu.classList.add("hidden");
  hud.classList.remove("hidden");
  gameState = STATE.PLAYING;
}

startBtn.addEventListener("click", startGame);
retryBtn.addEventListener("click", startGame);

// Kontrol Keyboard & Mouse
window.addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) {
    e.preventDefault();
  }

  if (gameState === STATE.MENU && e.code === "Space") {
    startGame();
    return;
  }

  if (gameState === STATE.GAMEOVER && (e.code === "Space" || e.code === "Enter")) {
    startGame();
    return;
  }

  if (gameState !== STATE.PLAYING) return;

  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    rudi.jump();
  } else if (e.code === "ArrowDown" || e.code === "KeyS") {
    rudi.setDuck(true);
  } else if (e.code === "KeyJ" || e.code === "KeyF") {
    rudi.attack();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "ArrowDown" || e.code === "KeyS") {
    rudi.setDuck(false);
  }
});

gameWrapper.addEventListener("mousedown", (e) => {
  if (
    gameState === STATE.PLAYING &&
    e.button === 0 &&
    !e.target.closest("button")
  ) {
    rudi.attack();
  }
});

// Game Loop Utama
let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (gameState === STATE.PLAYING) {
    gameSpeed = Math.min(920, gameSpeed + dt * 11);
    score += dt * 14;
    updateHUD();

    // Transisi background otomatis tiap 250 skor di JS
    const targetBgIndex = Math.floor(score / 250) % BACKGROUNDS.length;
    transitionBackgroundTo(targetBgIndex);
    updateBackgroundScroll(gameSpeed * 0.35, dt);

    rudi.update(dt);

    // Spawn obstacle
    obstacleTimer -= dt;
    if (obstacleTimer <= 0) {
      spawnObstacle();
      const minGap = Math.max(0.75, 1.45 - (gameSpeed - 430) / 900);
      const maxGap = Math.max(1.3, 2.35 - (gameSpeed - 430) / 800);
      obstacleTimer = minGap + Math.random() * (maxGap - minGap);
    }

    // Spawn koin
    coinTimer -= dt;
    if (coinTimer <= 0) {
      spawnCoin();
      coinTimer = 1.1 + Math.random() * 1.3;
    }

    const rudiBox = rudi.getHitbox();
    const atkBox = rudi.getAttackHitbox();

    // Update obstacle
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];

      if (!obs.defeated) {
        obs.x -= gameSpeed * obs.speedMultiplier * dt;
        obs.el.style.left = `${Math.round(obs.x - obs.width * 0.5)}px`;

        const obsBox =
        obs.type === "air"
        ? {
            x: obs.x - obs.width * 0.36,
            y: obs.y - obs.height * 0.35,
            w: obs.width * 0.7,
            h: obs.height * 0.65,
        }
        : {
            x: obs.x - obs.width * 0.38,
            y: obs.y - obs.height * 0.85,
            w: obs.width * 0.75,
            h: obs.height * 0.82,
        };

        if (rudi.isAttacking && rectsOverlap(atkBox, obsBox)) {
          obs.defeated = true;
          obs.defeatTimer = 0.65;
          score += 25;

        if (obs.type === "air") {
            obs.el.classList.remove("is-flying");
            obs.el.classList.add("is-hurt");
            playSound(sounds.airDefeat);
          } else {
            obs.el.classList.remove("is-running");
            obs.el.classList.add("is-defeated");
            playSound(sounds.trexDefeat);
          }
        } else if (rectsOverlap(rudiBox, obsBox)) {
          triggerGameOver();
          break;
        }
      } else {
        obs.x -= gameSpeed * 0.25 * dt;
        obs.defeatTimer -= dt;
        obs.el.style.left = `${Math.round(obs.x - obs.width * 0.5)}px`;

        if (obs.type === "air") {
          obs.y += 220 * dt;
          obs.el.style.top = `${Math.round(obs.y - obs.height * 0.5)}px`;
        }

        if (obs.defeatTimer <= 0 || obs.x < -220) {
          obs.el.remove();
          obstacles.splice(i, 1);
          continue;
        }
      }

      if (obs.x < -220) {
        obs.el.remove();
        obstacles.splice(i, 1);
      }
    }

    // Update koin
    for (let i = coinItems.length - 1; i >= 0; i--) {
      const c = coinItems[i];
      c.x -= gameSpeed * dt;
      c.el.style.left = `${Math.round(c.x - c.size * 0.5)}px`;

      const coinBox = {
        x: c.x - c.size * 0.5,
        y: c.y - c.size * 0.5,
        w: c.size,
        h: c.size,
      };

      if (!c.collected && rectsOverlap(rudiBox, coinBox)) {
        c.collected = true;
        coins += 1;
        score += 10;
        playSound(sounds.coin);
        updateHUD();
        c.el.remove();
        coinItems.splice(i, 1);
        continue;
      }

      if (c.x < -100) {
        c.el.remove();
        coinItems.splice(i, 1);
      }
    }
  } else if (gameState === STATE.MENU) {
    updateBackgroundScroll(80, dt);
    rudi.update(dt);
  }

  requestAnimationFrame(gameLoop);
}

updateLayoutMetrics();
initBackgrounds();
updateHUD();
requestAnimationFrame(gameLoop);