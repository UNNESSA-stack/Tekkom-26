const audio_coin = new Audio("audio/coin.mp3");
const audio_jump = new Audio("audio/jump.mp3");
const audio_lose = new Audio("audio/gameover.mp3");
const audio_explosion = new Audio("audio/explode.mp3");

const area = document.getElementById("area");
const dinoEl = document.getElementById("dino");
const board = document.getElementById("board");
const scoreEl = document.getElementById("score");
const coinEl = document.getElementById("coin");
const finalScoreEl = document.getElementById("final_score");
const highScoreEl = document.getElementById("high_score");
const finalCoinEl = document.getElementById("final_coin");
const gameOverScreen = document.getElementById("game-over");
const startScreen = document.getElementById("start-screen");
const startBtn = document.getElementById("start-btn");
const retryBtn = document.getElementById("retry-button");
let pauseBtn = document.getElementById("pause-button");
const speedEl = document.getElementById("speed");
const challengeToast = document.getElementById("challenge-toast");
const slideBtn = document.getElementById("slide-btn");

const backgrounds = {
    0: 'url("images/background 2.jpg")',
    1: 'url("images/background 3.jpg")',
    2: 'url("images/background 4.jpg")',
    3: 'url("images/background 1.jpg")'
};
const backgroundPaths = [
    "images/background 2.jpg",
    "images/background 3.jpg",
    "images/background 4.jpg",
    "images/background 1.jpg"
];

// Konstanta fisika & tempo
const BASE_OBJECT_SPEED = 265; // px per detik pada speed 1.0x
const BASE_BG_SPEED = 60;      // px per detik pada speed 1.0x
const GROUND_Y = 105;          // posisi dasar karakter (px dari bawah)
const JUMP_VELOCITY = 740;     // kecepatan awal lompat (px/s) — pas melewati rintangan lantai tanpa menyundul rintangan tinggi
const DOUBLE_JUMP_VELOCITY = 710; // kecepatan lompat kedua di udara
const MAX_JUMPS = 2;           // maksimal 2x lompat (double jump)
const GRAVITY = 2250;          // gravitasi normal (px/s^2)
const FAST_FALL_GRAVITY = 5600;// gravitasi saat tekan turun di udara
const MIN_SLIDE_TIME = 0.78;   // durasi slide minimum saat tap cepat

// Hitbox padding [left, top, right, bottom] proporsional terhadap ukuran elemen
const DINO_PAD = [0.30, 0.22, 0.32, 0.18];
const SLIDE_PAD = [0.08, 0.45, 0.45, 0.14];
const COIN_PAD = [0.05, 0.05, 0.05, 0.05];

// Jenis tantangan/rintangan
const OBSTACLE_DEFS = {
    "box": {
        className: "obstacle obs-box",
        y: 113,
        speedMult: 1.0,
        pad: [0.10, 0.10, 0.10, 0.10]
    },
    "double-box": {
        className: "obstacle obs-double-box",
        y: 113,
        speedMult: 1.0,
        pad: [0.08, 0.10, 0.08, 0.10]
    },
    "tall-box": {
        className: "obstacle obs-tall-box",
        y: 113,
        speedMult: 1.0,
        pad: [0.10, 0.08, 0.10, 0.08]
    },
    "spike": {
        className: "obstacle obs-spike",
        y: 107,
        speedMult: 1.0,
        pad: [0.14, 0.18, 0.14, 0.06]
    },
    "flying-mid": {
        className: "obstacle obs-flying",
        y: 182,
        speedMult: 1.08,
        pad: [0.12, 0.14, 0.12, 0.14]
    },
    "flying-high": {
        className: "obstacle obs-flying obs-flying-high",
        y: 360,
        speedMult: 1.10,
        pad: [0.12, 0.14, 0.12, 0.14]
    },
    "flying-sky": {
        className: "obstacle obs-flying obs-flying-sky",
        y: 390,
        speedMult: 1.12,
        pad: [0.12, 0.14, 0.12, 0.14]
    },
    "flying-wave": {
        className: "obstacle obs-flying",
        y: 260,
        speedMult: 1.08,
        pad: [0.12, 0.14, 0.12, 0.14]
    },
    "enemy-golem": {
        className: "obstacle obs-enemy-golem",
        y: 90,
        speedMult: 1.32,
        pad: [0.30, 0.28, 0.30, 0.18]
    },
    "bouncer": {
        className: "obstacle obs-bouncer",
        y: 109,
        speedMult: 1.20,
        pad: [0.12, 0.12, 0.12, 0.12]
    },
    "meteor": {
        className: "obstacle obs-meteor",
        y: 590,
        speedMult: 1.35,
        pad: [0.14, 0.14, 0.14, 0.14]
    }
};

let isMoving = false;
let isPaused = false;
let isJumping = false;
let isSliding = false;
let isSlideKeyHeld = false;
let isFastFalling = false;
let jumpCount = 0;
let slideTimer = 0;
let dinoY = GROUND_Y;
let dinoVy = 0;

let lastTempoMilestone = 0;
let unlockedTier = 1;
let totalScore = 0;
let highScore = 0;
let totalCoins = 0;
let gameSpeed = 1.0;
let soundEnabled = true;
let bgPos = 0;
let animationFrameId = null;
let lastFrameTime = null;
let toastTimer = null;

// State generator tantangan acak
let activeObstacles = [];
let skyClouds = [];
let bgLayers = [];
let activeBgIndex = 0;
let currentBgKey = 0;
let spawnCooldownPx = 0;
let lastPatternId = null;
let touchStartY = null;

const savedHighScore = localStorage.getItem("dinoRunHighScore");
if (savedHighScore) highScore = parseInt(savedHighScore, 10);

function randRange(min, max) {
    return min + Math.random() * (max - min);
}

function showChallengeToast(text) {
    if (!challengeToast) return;
    challengeToast.textContent = text;
    challengeToast.classList.add("visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        challengeToast.classList.remove("visible");
    }, 2400);
}

function getTempoScale() {
    return Math.min(1.6, Math.pow(gameSpeed, 0.7));
}

function applyDinoTempo() {
    if (!dinoEl) return;
    const runSec = Math.max(0.14, 0.3 / gameSpeed);
    dinoEl.style.setProperty("--run-duration", runSec.toFixed(2) + "s");
}

function syncDinoVisualState() {
    if (!dinoEl) return;
    dinoEl.style.marginBottom = dinoY.toFixed(1) + "px";
    if (!isMoving) return;
    dinoEl.classList.toggle("jumping", isJumping);
    dinoEl.classList.toggle("sliding", !isJumping && isSliding);
}

function updateGameTempo(currentScore) {
    const scoreMeters = Math.floor(currentScore / 2);
    const milestone = Math.floor(currentScore / 1500);
    if (milestone > lastTempoMilestone) {
        lastTempoMilestone = milestone;
        gameSpeed = Math.min(2.4, 1.0 + (milestone * 0.10));
        applyDinoTempo();
        showChallengeToast("🔥 Tempo Meningkat: " + gameSpeed.toFixed(1) + "x");
    }

    if (scoreMeters >= 150 && unlockedTier < 2) {
        unlockedTier = 2;
        showChallengeToast("⚠️ Tantangan Baru: Dark Golem & Kombo!");
    } else if (scoreMeters >= 350 && unlockedTier < 3) {
        unlockedTier = 3;
        showChallengeToast("🌀 Tantangan Baru: Drone Gelombang & Bola Pantul!");
    } else if (scoreMeters >= 650 && unlockedTier < 4) {
        unlockedTier = 4;
        showChallengeToast("☄️ Bahaya Langit: Meteor Jatuh Aktif!");
    }

    if (speedEl) speedEl.textContent = gameSpeed.toFixed(1) + "x";
}

function preloadBackgrounds() {
    for (const src of backgroundPaths) {
        const img = new Image();
        img.src = src;
    }
}

function initBackgroundLayers() {
    if (!board || bgLayers.length === 2) return;
    const layerA = document.createElement("div");
    layerA.className = "bg-layer active";
    layerA.style.backgroundImage = backgrounds[0];

    const layerB = document.createElement("div");
    layerB.className = "bg-layer";
    layerB.style.backgroundImage = backgrounds[1];

    board.prepend(layerA, layerB);
    bgLayers = [layerA, layerB];
    activeBgIndex = 0;
    currentBgKey = 0;
}

function resetBackgroundLayers() {
    if (bgLayers.length < 2) return;
    currentBgKey = 0;
    activeBgIndex = 0;
    bgLayers.forEach((layer, idx) => {
        layer.style.transition = "none";
        layer.style.backgroundPositionX = "0px";
        layer.classList.toggle("active", idx === 0);
    });
    bgLayers[0].style.backgroundImage = backgrounds[0];
    bgLayers[1].style.backgroundImage = backgrounds[1];

    requestAnimationFrame(() => {
        bgLayers.forEach(layer => { layer.style.transition = ""; });
    });
}

function switchBackground(key) {
    if (key === currentBgKey || bgLayers.length < 2) return;
    currentBgKey = key;
    const nextIndex = 1 - activeBgIndex;
    const currentLayer = bgLayers[activeBgIndex];
    const nextLayer = bgLayers[nextIndex];

    nextLayer.style.backgroundImage = backgrounds[key];
    nextLayer.style.backgroundPositionX = bgPos.toFixed(2) + "px";

    requestAnimationFrame(() => {
        nextLayer.classList.add("active");
        currentLayer.classList.remove("active");
        activeBgIndex = nextIndex;
    });
}

function updateBackgroundAndScore(dt) {
    bgPos -= BASE_BG_SPEED * gameSpeed * dt;
    const posStr = bgPos.toFixed(2) + "px";
    for (const layer of bgLayers) {
        layer.style.backgroundPositionX = posStr;
    }

    totalScore += dt * 60;
    const score = Math.floor(totalScore / 2);
    scoreEl.textContent = score;
    updateGameTempo(totalScore);

    const key = Math.floor((totalScore / 2000) % 4);
    switchBackground(key);
}

function updateDinoPhysics(dt) {
    const tempoScale = getTempoScale();

    if (isJumping) {
        const g = (isFastFalling ? FAST_FALL_GRAVITY : GRAVITY) * tempoScale * tempoScale;
        dinoVy -= g * dt;
        dinoY += dinoVy * dt;

        if (dinoY <= GROUND_Y) {
            dinoY = GROUND_Y;
            dinoVy = 0;
            isJumping = false;
            isFastFalling = false;
            jumpCount = 0;
            if (isSlideKeyHeld) {
                isSliding = true;
                slideTimer = MIN_SLIDE_TIME;
            }
        }
    } else if (isSliding) {
        slideTimer -= dt;
        if (!isSlideKeyHeld && slideTimer <= 0) {
            isSliding = false;
        }
    }

    syncDinoVisualState();
}

function gameLoop(timestamp) {
    if (!isMoving || isPaused) {
        animationFrameId = null;
        return;
    }

    if (lastFrameTime === null) {
        lastFrameTime = timestamp;
    }
    const dt = Math.min((timestamp - lastFrameTime) / 1000, 0.08);
    lastFrameTime = timestamp;

    updateBackgroundAndScore(dt);
    updateSkyAtmosphere(dt);
    updateDinoPhysics(dt);
    updateObstacles(dt);
    if (!isMoving || isPaused) {
        animationFrameId = null;
        return;
    }
    updateCoins(dt);

    if (isMoving && !isPaused) {
        animationFrameId = requestAnimationFrame(gameLoop);
    } else {
        animationFrameId = null;
    }
}

function startGameLoop() {
    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
    lastFrameTime = null;
    animationFrameId = requestAnimationFrame(gameLoop);
}

function showExplode(x, y) {
    const explode = document.createElement("div");
    explode.className = "explode";
    explode.style.left = (x - 64) + "px";
    explode.style.bottom = (y + 10) + "px";
    area.appendChild(explode);
    explode.addEventListener("animationend", function () {
        explode.remove();
    });
}

function createParticle(x, y, color) {
    const p = document.createElement("div");
    p.className = "particle";
    p.style.left = x + "px";
    p.style.bottom = y + "px";
    p.style.backgroundColor = color || "#ffcc00";
    area.appendChild(p);
    const angle = Math.random() * Math.PI * 2;
    const velocity = 2 + Math.random() * 4;
    let life = 1.0;
    function animate() {
        life -= 0.05;
        if (life <= 0) { p.remove(); return; }
        const cl = parseFloat(p.style.left);
        const cb = parseFloat(p.style.bottom);
        p.style.left = (cl + Math.cos(angle) * velocity) + "px";
        p.style.bottom = (cb + Math.sin(angle) * velocity - 1) + "px";
        p.style.opacity = life;
        p.style.transform = "scale(" + life + ")";
        requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
}

//  Sky Atmosphere (Parallax Clouds) 
function initSkyAtmosphere() {
    if (!area) return;
    if (!area.querySelector(".ground-track")) {
        const track = document.createElement("div");
        track.className = "ground-track";
        area.appendChild(track);
    }

    document.querySelectorAll(".sky-cloud").forEach(el => el.remove());
    skyClouds = [];
    const viewW = Math.max(window.innerWidth, 1200);

    for (let i = 0; i < 6; i++) {
        const el = document.createElement("div");
        el.className = "sky-cloud";
        const width = randRange(110, 210);
        const height = width * randRange(0.24, 0.34);
        const topPct = randRange(11, 42);
        const x = (viewW / 6) * i + randRange(0, 120);
        const speedFactor = randRange(0.28, 0.58);

        el.style.width = width.toFixed(0) + "px";
        el.style.height = height.toFixed(0) + "px";
        el.style.top = topPct.toFixed(1) + "%";
        el.style.opacity = randRange(0.35, 0.72).toFixed(2);
        el.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        area.appendChild(el);

        skyClouds.push({ el, x, width, speedFactor });
    }
}

function updateSkyAtmosphere(dt) {
    const viewW = Math.max(window.innerWidth, 1200);
    for (const cloud of skyClouds) {
        cloud.x -= BASE_OBJECT_SPEED * gameSpeed * cloud.speedFactor * dt * 0.45;
        if (cloud.x < -cloud.width - 40) {
            cloud.x = viewW + randRange(40, 180);
            cloud.el.style.top = randRange(11, 42).toFixed(1) + "%";
        }
        cloud.el.style.transform = `translate3d(${cloud.x.toFixed(1)}px, 0, 0)`;
    }
}

// Coins 
function spawnCoinAt(x, y, isSuper = false) {
    const coin = document.createElement("div");
    coin.className = isSuper ? "coin_sprite super-coin" : "coin_sprite";
    coin._posX = x;
    coin._value = isSuper ? 5 : 1;
    coin.style.marginLeft = x + "px";
    coin.style.bottom = y + "px";
    area.appendChild(coin);
}

function spawnCoinPattern(baseX, kind) {
    if (kind === "arc") {
        const offsets = [
            [-95, 145], [-45, 210], [0, 265], [50, 275], [100, 230], [145, 150]
        ];
        for (const [dx, y] of offsets) spawnCoinAt(baseX + dx, y);
    } else if (kind === "low-dash") {
        for (let i = 0; i < 5; i++) {
            spawnCoinAt(baseX + i * 48, 143);
        }
    } else if (kind === "high-trail") {
        for (let i = 0; i < 4; i++) {
            spawnCoinAt(baseX + i * 50, 270);
        }
    } else if (kind === "sky-bonus") {
        spawnCoinAt(baseX - 55, 300);
        spawnCoinAt(baseX, 355);
        spawnCoinAt(baseX + 55, 390, true);
        spawnCoinAt(baseX + 110, 355);
        spawnCoinAt(baseX + 165, 300);
    } else if (kind === "wave") {
        for (let i = 0; i < 6; i++) {
            const y = 200 + Math.sin(i * 1.05) * 68;
            spawnCoinAt(baseX + i * 46, Math.round(y));
        }
    }
}

function updateCoins(dt) {
    const step = BASE_OBJECT_SPEED * gameSpeed * dt;
    const coins = document.querySelectorAll(".coin_sprite");
    for (const coin of coins) {
        const currentLeft = (coin._posX !== undefined ? coin._posX : parseFloat(coin.style.marginLeft) || 0) - step;
        coin._posX = currentLeft;
        coin.style.marginLeft = Math.max(currentLeft, -200) + "px";

        if (currentLeft < -100) {
            coin.remove();
        } else if (checkCollision(dinoEl, coin, COIN_PAD)) {
            const val = coin._value || 1;
            totalCoins += val;
            coinEl.textContent = totalCoins;
            if (soundEnabled) {
                audio_coin.currentTime = 0;
                audio_coin.play();
            }
            const rect = coin.getBoundingClientRect();
            coin.remove();
            const color = val > 1 ? "#00f0ff" : "#ffd700";
            for (let p = 0; p < (val > 1 ? 5 : 1); p++) {
                createParticle(rect.left + p * 4, window.innerHeight - rect.bottom, color);
            }
        }
    }
}

// Obstacles & Random Challenge Director 
function showMeteorWarning() {
    const warn = document.createElement("div");
    warn.className = "meteor-warning";
    warn.textContent = "!";
    area.appendChild(warn);
    setTimeout(() => warn.remove(), 550);
}

function createObstacle(type, offsetX = 0) {
    const def = OBSTACLE_DEFS[type];
    if (!def) return null;

    const el = document.createElement("div");
    el.className = def.className;

    const spawnBaseX = type === "meteor"
        ? Math.min(window.innerWidth * 0.85, 1020)
        : Math.max(window.innerWidth + 80, 1100);
    const startX = spawnBaseX + offsetX;

    const obs = {
        type,
        el,
        x: startX,
        y: def.y,
        baseY: def.y,
        speedMult: def.speedMult,
        pad: def.pad,
        age: 0,
        phase: Math.random() * Math.PI * 2,
        vy: type === "meteor" ? -285 * getTempoScale() : 0
    };

    el.style.marginLeft = startX.toFixed(1) + "px";
    el.style.bottom = def.y.toFixed(1) + "px";
    area.appendChild(el);
    activeObstacles.push(obs);

    if (type === "meteor") {
        showMeteorWarning();
    }

    return obs;
}

// Kumpulan pola tantangan berdasarkan tier kesulitan
function getAvailablePatterns(scoreMeters) {
    const patterns = [
        {
            id: "single-box",
            minScore: 0,
            weight: 22,
            spawn(x) {
                createObstacle("box", 0);
                if (Math.random() < 0.5) spawnCoinPattern(x + 25, "arc");
                return 74;
            }
        },
        {
            id: "spike-trap",
            minScore: 0,
            weight: 22,
            spawn(x) {
                createObstacle("spike", 0);
                if (Math.random() < 0.45) spawnCoinPattern(x + 30, "arc");
                return 94;
            }
        },
        {
            id: "double-box",
            minScore: 0,
            weight: 16,
            spawn(x) {
                createObstacle("double-box", 0);
                if (Math.random() < 0.65) {
                    spawnCoinPattern(x + 40, Math.random() < 0.5 ? "sky-bonus" : "high-trail");
                }
                return 146;
            }
        },
        {
            id: "sky-bonus-run",
            minScore: 40,
            weight: 16,
            spawn(x) {
                createObstacle("spike", 0);
                spawnCoinPattern(x + 15, "sky-bonus");
                return 100;
            }
        },
        {
            id: "flying-mid-slide",
            minScore: 0,
            weight: 20,
            spawn(x) {
                createObstacle("flying-mid", 0);
                if (Math.random() < 0.65) spawnCoinPattern(x - 40, "low-dash");
                return 84;
            }
        },
        {
            id: "high-fakeout",
            minScore: 60,
            weight: 14,
            spawn(x) {
                createObstacle("flying-high", 0);
                spawnCoinPattern(x - 30, "low-dash");
                return 84;
            }
        },
        {
            id: "tall-pillar",
            minScore: 80,
            weight: 16,
            spawn(x) {
                createObstacle("tall-box", 0);
                if (Math.random() < 0.5) spawnCoinPattern(x + 20, "high-trail");
                return 68;
            }
        },
        {
            id: "double-spike-rhythm",
            minScore: 120,
            weight: 10,
            spawn(x) {
                const spacing = Math.round(410 * Math.min(1.4, gameSpeed));
                createObstacle("spike", 0);
                createObstacle("spike", spacing);
                if (Math.random() < 0.5) spawnCoinPattern(x + spacing * 0.5, "wave");
                return spacing + 94;
            }
        },
        {
            id: "enemy-golem-rush",
            minScore: 150,
            weight: 18,
            spawn(x) {
                createObstacle("enemy-golem", 0);
                if (Math.random() < 0.45) spawnCoinPattern(x + 30, "arc");
                return 160;
            }
        },
        {
            id: "jump-then-slide",
            minScore: 180,
            weight: 10,
            spawn(x) {
                const gap = Math.round(470 * Math.min(1.45, gameSpeed));
                createObstacle(Math.random() < 0.5 ? "box" : "spike", 0);
                createObstacle("flying-mid", gap);
                spawnCoinPattern(x + gap - 50, "low-dash");
                return gap + 84;
            }
        },
        {
            id: "slide-then-jump",
            minScore: 240,
            weight: 10,
            spawn(x) {
                const gap = Math.round(470 * Math.min(1.45, gameSpeed));
                createObstacle("flying-mid", 0);
                createObstacle(Math.random() < 0.5 ? "tall-box" : "double-box", gap);
                if (Math.random() < 0.6) spawnCoinPattern(x + gap + 30, "high-trail");
                return gap + 146;
            }
        },
        {
            id: "flying-wave-drone",
            minScore: 350,
            weight: 16,
            spawn(x) {
                createObstacle("flying-wave", 0);
                if (Math.random() < 0.5) spawnCoinPattern(x + 40, "wave");
                return 84;
            }
        },
        {
            id: "bouncer-hazard",
            minScore: 350,
            weight: 16,
            spawn(x) {
                createObstacle("bouncer", 0);
                if (Math.random() < 0.45) spawnCoinPattern(x + 40, "low-dash");
                return 68;
            }
        },
        {
            id: "meteor-strike",
            minScore: 650,
            weight: 15,
            spawn(x) {
                createObstacle("meteor", 0);
                if (Math.random() < 0.5) spawnCoinPattern(x + 120, "wave");
                return 150;
            }
        },
        {
            id: "meteor-combo",
            minScore: 850,
            weight: 8,
            spawn(x) {
                const gap = Math.round(500 * Math.min(1.45, gameSpeed));
                createObstacle("flying-sky", 0);
                createObstacle("meteor", gap);
                spawnCoinPattern(x + 10, "low-dash");
                return gap + 120;
            }
        }
    ];

    return patterns.filter(p => scoreMeters >= p.minScore);
}

function pickWeightedPattern(candidates) {
    const filtered = candidates.length > 1
        ? candidates.filter(p => p.id !== lastPatternId)
        : candidates;
    const totalWeight = filtered.reduce((sum, p) => sum + p.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const pattern of filtered) {
        roll -= pattern.weight;
        if (roll <= 0) return pattern;
    }
    return filtered[filtered.length - 1];
}

function spawnNextChallenge() {
    const scoreMeters = Math.floor(totalScore / 2);
    const candidates = getAvailablePatterns(scoreMeters);
    const pattern = pickWeightedPattern(candidates);
    lastPatternId = pattern.id;

    const spawnBaseX = Math.max(window.innerWidth + 80, 1100);
    const patternWidth = pattern.spawn(spawnBaseX);

    const minSafeGap = 440 * Math.pow(gameSpeed, 0.9);
    const maxExtraGap = Math.max(160, 320 - scoreMeters * 0.08);
    const randomGap = randRange(minSafeGap, minSafeGap + maxExtraGap);

    spawnCooldownPx = patternWidth + randomGap;

    if (randomGap > 460 && Math.random() < 0.45) {
        const r = Math.random();
        const coinKind = r < 0.4 ? "sky-bonus" : (r < 0.7 ? "wave" : "low-dash");
        spawnCoinPattern(spawnBaseX + patternWidth + 140, coinKind);
    }
}

function canSpawnNextChallenge() {
    if (spawnCooldownPx > 0) return false;
    if (activeObstacles.length === 0) return true;

    const spawnBaseX = Math.max(window.innerWidth + 80, 1100);
    const rightmostX = activeObstacles.reduce((max, o) => Math.max(max, o.x), -Infinity);
    const minClearance = 400 * Math.pow(gameSpeed, 0.85);
    return (spawnBaseX - rightmostX) >= minClearance;
}

function updateObstacles(dt) {
    const baseStep = BASE_OBJECT_SPEED * gameSpeed * dt;
    spawnCooldownPx -= baseStep;

    if (canSpawnNextChallenge()) {
        spawnNextChallenge();
    }

    for (let i = activeObstacles.length - 1; i >= 0; i--) {
        const obs = activeObstacles[i];
        obs.age += dt;
        obs.x -= baseStep * obs.speedMult;

        if (obs.type === "flying-wave") {
            obs.y = obs.baseY + Math.sin(obs.age * 4.2 + obs.phase) * 42;
        } else if (obs.type === "bouncer") {
            obs.y = obs.baseY + Math.abs(Math.sin(obs.age * 3.8 + obs.phase)) * 185;
        } else if (obs.type === "meteor") {
            if (obs.y > 111) {
                obs.y += obs.vy * dt;
                if (obs.y <= 111) {
                    obs.y = 111;
                    obs.vy = 0;
                    obs.speedMult = 1.15;
                    const rect = obs.el.getBoundingClientRect();
                    createParticle(rect.left + rect.width / 2, window.innerHeight - rect.bottom, "#ff5500");
                }
            }
        }

        obs.el.style.marginLeft = Math.max(obs.x, -260).toFixed(1) + "px";
        obs.el.style.bottom = obs.y.toFixed(1) + "px";

        if (obs.x < -180) {
            obs.el.remove();
            activeObstacles.splice(i, 1);
            continue;
        }

        if (checkCollision(dinoEl, obs.el, obs.pad)) {
            handleGameOver(obs.el);
            return;
        }
    }
}

function handleGameOver(hitEl) {
    isMoving = false;
    isPaused = false;
    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
    const dinoRect = dinoEl.getBoundingClientRect();
    showExplode(dinoRect.left + dinoRect.width / 2, window.innerHeight - dinoRect.bottom);
    for (let i = 0; i < 8; i++) {
        setTimeout(() => createParticle(dinoRect.left + Math.random() * dinoRect.width, window.innerHeight - dinoRect.bottom + Math.random() * 20, "#ff4444"), i * 60);
    }
    if (soundEnabled) {
        audio_explosion.currentTime = 0;
        audio_explosion.play();
    }
    audio_explosion.onended = function () { if (soundEnabled) audio_lose.play(); };

    dinoEl.classList.remove("jumping", "sliding");
    dinoEl.classList.add("dead");
    dinoEl.style.animationPlayState = "paused";
    document.querySelectorAll(".obstacle").forEach(el => el.classList.add("freeze"));
    if (hitEl) hitEl.classList.add("freeze");

    const finalScore = Math.floor(totalScore / 2);
    finalScoreEl.textContent = finalScore;
    finalCoinEl.textContent = totalCoins;
    if (finalScore > highScore) {
        highScore = finalScore;
        localStorage.setItem("dinoRunHighScore", highScore);
    }
    const highScoreFinalEl = document.getElementById("high_score_final");
    if (highScoreFinalEl) highScoreFinalEl.textContent = highScore;
    if (highScoreEl) highScoreEl.textContent = highScore;
    gameOverScreen.style.display = "block";
}

function getPaddedRect(rect, pad) {
    return {
        left: rect.left + rect.width * pad[0],
        top: rect.top + rect.height * pad[1],
        right: rect.right - rect.width * pad[2],
        bottom: rect.bottom - rect.height * pad[3]
    };
}

function checkCollision(el1, el2, targetPad = [0.10, 0.10, 0.10, 0.10]) {
    const dinoPad = (!isJumping && isSliding) ? SLIDE_PAD : DINO_PAD;
    const h1 = getPaddedRect(el1.getBoundingClientRect(), dinoPad);
    const h2 = getPaddedRect(el2.getBoundingClientRect(), targetPad);

    return !(h1.right <= h2.left ||
             h1.left >= h2.right ||
             h1.bottom <= h2.top ||
             h1.top >= h2.bottom);
}

// Controls: Jump & Slide
function performJump() {
    if (!isMoving || isPaused || jumpCount >= MAX_JUMPS) return;
    jumpCount++;
    isJumping = true;
    isSliding = false;
    isFastFalling = false;
    slideTimer = 0;

    const velocity = jumpCount === 1 ? JUMP_VELOCITY : DOUBLE_JUMP_VELOCITY;
    dinoVy = velocity * getTempoScale();

    if (jumpCount === 2) {
        const rect = dinoEl.getBoundingClientRect();
        for (let i = 0; i < 4; i++) {
            createParticle(rect.left + rect.width * 0.4 + Math.random() * 20, dinoY + 12, "#7ef9ff");
        }
    }

    if (soundEnabled) {
        audio_jump.currentTime = 0;
        audio_jump.play();
    }
    syncDinoVisualState();
}

function startSlide() {
    if (!isMoving || isPaused) return;
    isSlideKeyHeld = true;
    if (isJumping) {
        isFastFalling = true;
    } else {
        isSliding = true;
        slideTimer = MIN_SLIDE_TIME;
        syncDinoVisualState();
    }
    if (slideBtn) slideBtn.classList.add("active");
}

function stopSlide() {
    isSlideKeyHeld = false;
    isFastFalling = false;
    if (slideBtn) slideBtn.classList.remove("active");
}

function resumeGame() {
    isPaused = false;
    const pauseMenu = document.getElementById("pause-menu");
    const pauseSettingsPanel = document.getElementById("pause-settings-panel");
    if (pauseMenu) pauseMenu.style.display = "none";
    if (pauseSettingsPanel) pauseSettingsPanel.style.display = "none";
    if (pauseBtn) pauseBtn.textContent = "Pause";
    dinoEl.style.animationPlayState = "running";
    document.querySelectorAll(".obstacle").forEach(el => el.classList.remove("freeze"));
    startGameLoop();
}

window.addEventListener("keydown", function (e) {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        if (!e.repeat) performJump();
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        startSlide();
    } else if (e.code === "Escape" || e.code === "KeyP") {
        if (!e.repeat) togglePause();
    }
});

window.addEventListener("keyup", function (e) {
    if (e.code === "ArrowDown" || e.code === "KeyS") {
        stopSlide();
    }
});

document.body.addEventListener("mousedown", function (e) {
    if (e.target.closest("#retry-button, #start-btn, #pause-button, #slide-btn, #pause-menu, #game-over, #start-screen")) {
        return;
    }
    performJump();
});

document.body.addEventListener("touchstart", function (e) {
    if (e.target.closest("#retry-button, #start-btn, #pause-button, #slide-btn, #pause-menu, #game-over, #start-screen")) {
        return;
    }
    e.preventDefault();
    touchStartY = e.touches[0].clientY;
    performJump();
}, { passive: false });

document.body.addEventListener("touchmove", function (e) {
    if (touchStartY === null) return;
    const dy = e.touches[0].clientY - touchStartY;
    if (dy > 35) {
        startSlide();
    }
}, { passive: true });

document.body.addEventListener("touchend", function () {
    touchStartY = null;
    stopSlide();
});

if (slideBtn) {
    slideBtn.addEventListener("mousedown", function (e) {
        e.stopPropagation();
        startSlide();
    });
    slideBtn.addEventListener("mouseup", stopSlide);
    slideBtn.addEventListener("mouseleave", stopSlide);
    slideBtn.addEventListener("touchstart", function (e) {
        e.preventDefault();
        e.stopPropagation();
        startSlide();
    }, { passive: false });
    slideBtn.addEventListener("touchend", function (e) {
        e.stopPropagation();
        stopSlide();
    });
}

function togglePause() {
    if (!isMoving) return;
    isPaused = !isPaused;
    const pauseMenu = document.getElementById("pause-menu");
    const pauseSettingsPanel = document.getElementById("pause-settings-panel");

    if (isPaused) {
        pauseMenu.style.display = "block";
        pauseSettingsPanel.style.display = "none";
        if (pauseBtn) pauseBtn.textContent = "Resume";
        dinoEl.style.animationPlayState = "paused";
        document.querySelectorAll(".obstacle").forEach(el => el.classList.add("freeze"));
    } else {
        resumeGame();
    }
}

function startGame() {
    isMoving = true;
    isPaused = false;
    isJumping = false;
    isSliding = false;
    isSlideKeyHeld = false;
    isFastFalling = false;
    jumpCount = 0;
    slideTimer = 0;
    dinoY = GROUND_Y;
    dinoVy = 0;

    totalScore = 0;
    totalCoins = 0;
    bgPos = 0;
    gameSpeed = 1.0;
    lastTempoMilestone = 0;
    unlockedTier = 1;
    lastPatternId = null;
    spawnCooldownPx = 220;
    activeObstacles = [];

    scoreEl.textContent = "0";
    coinEl.textContent = "0";
    if (speedEl) speedEl.textContent = "1.0x";
    if (highScoreEl) highScoreEl.textContent = highScore;
    resetBackgroundLayers();
    applyDinoTempo();

    dinoEl.style.marginBottom = GROUND_Y + "px";
    dinoEl.style.animationPlayState = "running";
    dinoEl.classList.remove("dead", "freeze", "jumping", "sliding");
    if (challengeToast) challengeToast.classList.remove("visible");

    startScreen.style.display = "none";
    gameOverScreen.style.display = "none";
    audio_explosion.onended = null;
    audio_explosion.pause();
    audio_explosion.currentTime = 0;
    audio_lose.pause();
    audio_lose.currentTime = 0;
    document.querySelectorAll(".obstacle, .box, .coin_sprite, .particle, .explode, .meteor-warning").forEach(el => el.remove());

    initSkyAtmosphere();
    spawnNextChallenge();
    startGameLoop();
}

if (startBtn) startBtn.addEventListener("click", startGame);

function retryGame() {
    gameOverScreen.style.display = "none";
    startGame();
}
if (retryBtn) retryBtn.addEventListener("click", retryGame);

function initUI() {
    const pauseResumeBtn = document.getElementById("pause-resume");
    const pauseSettingsBtn = document.getElementById("pause-settings");
    const pauseExitBtn = document.getElementById("pause-exit");
    const settingsBackBtn = document.getElementById("settings-back");
    const soundToggle = document.getElementById("sound-toggle");
    const pauseMenu = document.getElementById("pause-menu");
    const pauseSettingsPanel = document.getElementById("pause-settings-panel");

    if (pauseResumeBtn) pauseResumeBtn.addEventListener("click", resumeGame);

    if (pauseSettingsBtn) pauseSettingsBtn.addEventListener("click", function () {
        pauseSettingsPanel.style.display = "block";
    });

    if (pauseExitBtn) pauseExitBtn.addEventListener("click", function () {
        pauseMenu.style.display = "none";
        pauseSettingsPanel.style.display = "none";
        startGame();
    });

    if (settingsBackBtn) settingsBackBtn.addEventListener("click", function () {
        pauseSettingsPanel.style.display = "none";
    });

    if (soundToggle) {
        soundToggle.addEventListener("change", function () {
            soundEnabled = soundToggle.checked;
        });
    }

    if (!pauseBtn) {
        const btn = document.createElement("button");
        btn.id = "pause-button";
        btn.textContent = "Pause";
        btn.style.cssText = "position: fixed; top: 15px; right: 15px; padding: 8px 16px; font-size: 14px; background: rgba(0,0,0,0.6); color: white; border: none; border-radius: 5px; cursor: pointer; z-index: 1000;";
        document.body.appendChild(btn);
        pauseBtn = btn;
        btn.addEventListener("click", togglePause);
    }
    preloadBackgrounds();
    initBackgroundLayers();
    initSkyAtmosphere();
}
initUI();
