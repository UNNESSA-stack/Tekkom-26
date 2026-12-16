/* ==========================================================================
   KRABBY PATTY RUSH - Game Logic
   Created by Septian Eko Prasetyo, S.Pd., M.Eng. | Modified by Gilang Ramadhan - 2605110064
   ========================================================================== */

const CONFIG = {
    CANVAS_WIDTH: 900,
    CANVAS_HEIGHT: 450,
    GROUND_Y: 463,
    GRAVITY: 1850,
    JUMP_FORCE: -840,
    INITIAL_SPEED: 340,
    MAX_SPEED: 760,
    SPEED_INCREMENT: 6,
    PLAYER_X: 110,
    PLAYER_WIDTH: 110,
    PLAYER_HEIGHT: 120,
    PLAYER_FOOT_Y: 398,
    SPRITE_FRAMES: 4,
    ANIMATION_FPS: 10,
    OBSTACLE_MIN_GAP: 360,
    OBSTACLE_MAX_GAP: 660,
    COIN_VALUE: 10,
    SCORE_RATE: 12,
    BG_SWITCH_INTERVAL: 500
};

const ASSET_CANDIDATES = {
    backgrounds: [
        ["assets/backgrounds/bg_siang.png"],
        ["assets/backgrounds/bg_sore.png"],
        ["assets/backgrounds/bg_malam.png"]
    ],
    characters: {
        spongebob: ["assets/characters/spongebob.png"],
        patrick: ["assets/characters/patrick.png"],
        mr_krabs: ["assets/characters/mr_krabs.png"],
        squidward: ["assets/characters/squidward.png"]
    },
    obstacles: {
        jellyfish: ["assets/obstacles/jellyfish.png"],
        anchor: ["assets/obstacles/karang.png"],
        chum: ["assets/obstacles/karang.png"]
    },
    coin: [
        "assets/items/krabby_patty.png",
        "assets/items/coin_patty.png",
        "assets/items/coin.png",
        "assets/items/patty.png"
    ]
};

const ZONE_NAMES = [
    "Bikini Bottom",
    "Ladang Ubur-Ubur",
    "Rock Bottom"
];

const CHARACTERS = [
    { id: "spongebob", name: "SpongeBob" },
    { id: "patrick", name: "Patrick" },
    { id: "mr_krabs", name: "Mr. Krabs" },
    { id: "squidward", name: "Squidward" }
];

const State = {
    MENU: "MENU",
    PLAYING: "PLAYING",
    GAME_OVER: "GAME_OVER"
};

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
canvas.width = CONFIG.CANVAS_WIDTH;
canvas.height = CONFIG.CANVAS_HEIGHT;

const el = {
    hud: document.getElementById("hud"),
    scoreValue: document.getElementById("hud-score"),
    coinValue: document.getElementById("hud-coin"),
    zoneToast: document.getElementById("zone-toast"),
    menuOverlay: document.getElementById("menu"),
    gameOverOverlay: document.getElementById("gameover"),
    charList: document.getElementById("char-list"),
    playBtn: document.getElementById("btn-play"),
    restartBtn: document.getElementById("btn-retry"),
    menuBtn: document.getElementById("btn-change"),
    finalScore: document.getElementById("go-score"),
    finalCoins: document.getElementById("go-coin"),
    bestScore: document.getElementById("go-best")
};

const assets = {
    bgs: [],
    chars: {},
    obs: {},
    coin: null
};

const frameBoundsCache = {};
let toastTimer = null;

function readBestScore() {
    try {
        const score = Number(window.localStorage.getItem("kpr_best_score") || 0);
        return Number.isFinite(score) ? score : 0;
    } catch (error) {
        console.warn("Best score storage is unavailable in this browser.", error);
        return 0;
    }
}

function saveBestScore(score) {
    try {
        window.localStorage.setItem("kpr_best_score", String(score));
    } catch (error) {
        console.warn("Best score could not be saved in this browser.", error);
    }
}

const game = {
    state: State.MENU,
    selected: "spongebob",
    speed: CONFIG.INITIAL_SPEED,
    score: 0,
    coins: 0,
    best: readBestScore(),
    bgIndex: 0,
    bgNextIndex: 0,
    bgFade: 1,
    bgScroll: 0,
    animTime: 0,
    dead: false,
    lastTime: 0,
    nextObstacleDist: 420,
    nextCoinDist: 280,
    player: {
        y: CONFIG.GROUND_Y - CONFIG.PLAYER_HEIGHT,
        vy: 0,
        onGround: true
    },
    obstacles: [],
    collectibles: [],
    particles: []
};

/* ==========================================================================
   WEB AUDIO API SOUND EFFECTS
   ========================================================================== */
const Sound = (() => {
    let audioCtx = null;

    function getCtx() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) audioCtx = new AudioContext();
        }
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playTone(freqStart, freqEnd, duration, type = "sine", vol = 0.14) {
        const ac = getCtx();
        if (!ac) return;
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + duration);
    }

    return {
        jump() {
            playTone(260, 620, 0.16, "triangle", 0.16);
        },
        coin() {
            playTone(740, 1180, 0.12, "sine", 0.15);
            setTimeout(() => playTone(980, 1480, 0.14, "sine", 0.12), 55);
        },
        hit() {
            playTone(210, 55, 0.34, "sawtooth", 0.18);
        },
        click() {
            playTone(520, 680, 0.07, "sine", 0.1);
        }
    };
})();

/* ==========================================================================
   ASSET LOADER & SPRITE ISOLATION
   ========================================================================== */
function loadSingleImage(src) {
    return new Promise((resolve) => {
        let settled = false;
        const img = new Image();
        const timeout = setTimeout(() => {
            console.warn(`Timed out loading image asset: ${src}`);
            finish(null);
        }, 10000);
        const finish = (result) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            resolve(result);
        };
        img.onload = () => finish(img);
        img.onerror = () => finish(null);
        img.src = src;
    });
}

async function loadImageFromList(candidates) {
    for (const src of candidates) {
        const img = await loadSingleImage(src);
        if (img) return img;
    }
    console.warn("Could not load any image asset candidate:", candidates);
    return null;
}

async function loadAllAssets() {
    const charKeys = Object.keys(ASSET_CANDIDATES.characters);
    const obsKeys = Object.keys(ASSET_CANDIDATES.obstacles);
    const [backgrounds, charImgs, obsImgs, coin] = await Promise.all([
        Promise.all(ASSET_CANDIDATES.backgrounds.map(loadImageFromList)),
        Promise.all(charKeys.map((k) => loadImageFromList(ASSET_CANDIDATES.characters[k]))),
        Promise.all(obsKeys.map((k) => loadImageFromList(ASSET_CANDIDATES.obstacles[k]))),
        loadImageFromList(ASSET_CANDIDATES.coin)
    ]);

    assets.bgs = backgrounds;
    charKeys.forEach((k, i) => { assets.chars[k] = charImgs[i]; });
    obsKeys.forEach((k, i) => { assets.obs[k] = obsImgs[i]; });
    assets.coin = coin;
}

function getIsolatedFrame(charId, img, frame) {
    const key = `${charId}_${frame}`;
    if (frameBoundsCache[key]) return frameBoundsCache[key];

    const fw = img.width / CONFIG.SPRITE_FRAMES;
    const padLeft = fw * 0.02;
    const padRight = fw * 0.14;
    const scanStart = Math.max(0, Math.floor(frame * fw - padLeft));
    const scanEnd = Math.min(img.width, Math.ceil((frame + 1) * fw + padRight));
    const sw = scanEnd - scanStart;
    const sh = img.height;

    const temp = document.createElement("canvas");
    temp.width = sw;
    temp.height = sh;
    const tctx = temp.getContext("2d");
    tctx.drawImage(img, scanStart, 0, sw, sh, 0, 0, sw, sh);

    let imgData;
    try {
        imgData = tctx.getImageData(0, 0, sw, sh);
    } catch (error) {
        if (error.name !== "SecurityError") throw error;
        const fallback = { canvas: img, x: frame * fw, y: 0, w: fw, h: sh };
        frameBoundsCache[key] = fallback;
        return fallback;
    }
    const data = imgData.data;

    const cx = Math.floor((frame * fw + fw * 0.5) - scanStart);
    const cy = Math.floor(sh * 0.55);
    let seedX = -1, seedY = -1;

    searchSeed:
    for (let r = 0; r < 60; r++) {
        for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
                const nx = cx + dx, ny = cy + dy;
                if (nx >= 0 && nx < sw && ny >= 0 && ny < sh) {
                    if (data[(ny * sw + nx) * 4 + 3] > 20) {
                        seedX = nx;
                        seedY = ny;
                        break searchSeed;
                    }
                }
            }
        }
    }

    if (seedX === -1) {
        const fallback = { canvas: temp, x: 0, y: 0, w: sw, h: sh };
        frameBoundsCache[key] = fallback;
        return fallback;
    }

    const visited = new Uint8Array(sw * sh);
    const queueX = new Int32Array(sw * sh);
    const queueY = new Int32Array(sw * sh);
    let head = 0, tail = 0;

    visited[seedY * sw + seedX] = 1;
    queueX[tail] = seedX;
    queueY[tail] = seedY;
    tail++;

    let minX = seedX, maxX = seedX;
    let minY = seedY, maxY = seedY;

    while (head < tail) {
        const x = queueX[head];
        const y = queueY[head];
        head++;

        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        for (let ny = y - 1; ny <= y + 1; ny++) {
            if (ny < 0 || ny >= sh) continue;
            for (let nx = x - 1; nx <= x + 1; nx++) {
                if (nx < 0 || nx >= sw) continue;
                const idx = ny * sw + nx;
                if (!visited[idx] && data[idx * 4 + 3] > 20) {
                    visited[idx] = 1;
                    queueX[tail] = nx;
                    queueY[tail] = ny;
                    tail++;
                }
            }
        }
    }

    for (let i = 0; i < sw * sh; i++) {
        if (!visited[i]) {
            data[i * 4 + 3] = 0;
        }
    }
    tctx.putImageData(imgData, 0, 0);

    const bounds = {
        canvas: temp,
        x: minX,
        y: minY,
        w: maxX - minX + 1,
        h: maxY - minY + 1
    };
    frameBoundsCache[key] = bounds;
    return bounds;
}

/* ==========================================================================
   CHARACTER MENU CARDS & UI
   ========================================================================== */
function buildCharacterCards() {
    el.charList.innerHTML = "";
    CHARACTERS.forEach((c) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "char-card" + (c.id === game.selected ? " active" : "");
        btn.dataset.id = c.id;

        const mini = document.createElement("canvas");
        mini.width = 140;
        mini.height = 148;
        const mctx = mini.getContext("2d");
        mctx.imageSmoothingEnabled = true;
        mctx.imageSmoothingQuality = "high";

        const img = assets.chars[c.id];
        if (img) {
            const b = getIsolatedFrame(c.id, img, 0);
            const pad = 12;
            const scale = Math.min((mini.width - pad * 2) / b.w, (mini.height - pad * 2) / b.h);
            const dw = b.w * scale;
            const dh = b.h * scale;
            const dx = (mini.width - dw) / 2;
            const dy = (mini.height - dh) / 2;
            mctx.drawImage(b.canvas, b.x, b.y, b.w, b.h, dx, dy, dw, dh);
        } else {
            mctx.fillStyle = "#FFD93D";
            mctx.fillRect(20, 20, 100, 108);
        }

        const label = document.createElement("span");
        label.textContent = c.name;
        btn.append(mini, label);

        btn.addEventListener("click", () => {
            Sound.click();
            game.selected = c.id;
            document.querySelectorAll(".char-card").forEach((card) => {
                card.classList.toggle("active", card.dataset.id === c.id);
            });
        });

        el.charList.appendChild(btn);
    });
}

function showZoneToast(text) {
    if (!el.zoneToast) return;
    el.zoneToast.textContent = text;
    el.zoneToast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        el.zoneToast.classList.add("hidden");
    }, 2200);
}

function updateHUD() {
    el.hud.style.display = game.state === State.MENU ? "none" : "flex";
    el.scoreValue.textContent = `Score : ${Math.floor(game.score)} m`;
    el.coinValue.textContent = `Coin : ${game.coins}`;
}

function showMenu() {
    game.state = State.MENU;
    game.dead = false;
    game.bgIndex = 0;
    game.bgNextIndex = 0;
    game.bgFade = 1;
    el.menuOverlay.classList.remove("hidden");
    el.gameOverOverlay.classList.add("hidden");
    updateHUD();
}

function startGame() {
    Sound.click();
    game.state = State.PLAYING;
    game.speed = CONFIG.INITIAL_SPEED;
    game.score = 0;
    game.coins = 0;
    game.bgIndex = 0;
    game.bgNextIndex = 0;
    game.bgFade = 1;
    game.bgScroll = 0;
    game.animTime = 0;
    game.dead = false;
    game.nextObstacleDist = 420;
    game.nextCoinDist = 260;

    game.player.y = CONFIG.GROUND_Y - CONFIG.PLAYER_HEIGHT;
    game.player.vy = 0;
    game.player.onGround = true;

    game.obstacles = [];
    game.collectibles = [];
    game.particles = [];

    el.menuOverlay.classList.add("hidden");
    el.gameOverOverlay.classList.add("hidden");
    updateHUD();
}

function triggerGameOver() {
    if (game.dead) return;
    game.dead = true;
    game.state = State.GAME_OVER;
    Sound.hit();

    const finalM = Math.floor(game.score);
    if (finalM > game.best) {
        game.best = finalM;
        saveBestScore(game.best);
    }

    el.finalScore.textContent = String(finalM);
    el.finalCoins.textContent = String(game.coins);
    el.bestScore.textContent = String(game.best);
    el.gameOverOverlay.classList.remove("hidden");
}

function jump() {
    if (game.state !== State.PLAYING) return;
    if (game.player.onGround) {
        game.player.vy = CONFIG.JUMP_FORCE;
        game.player.onGround = false;
        Sound.jump();
        spawnDust(CONFIG.PLAYER_X + CONFIG.PLAYER_WIDTH * 0.4, CONFIG.GROUND_Y - 12);
    }
}

/* ==========================================================================
   SPAWNERS & PARTICLES
   ========================================================================== */
function spawnObstacle() {
    const spawnX = CONFIG.CANVAS_WIDTH + 30;

    // Cek apakah ada koin rendah yang sedang berada di area kemunculan rintangan
    const coinInWay = game.collectibles.some(
        (c) => c.y > CONFIG.GROUND_Y - 130 && c.x + c.w > spawnX - 130 && c.x < spawnX + 190
    );
    if (coinInWay) {
        game.nextObstacleDist = 140; // Tunda kemunculan rintangan sampai deretan koin lewat
        return;
    }

    const types = [
        { key: "jellyfish", w: 72, h: 56, yOffset: 80, floatAmp: 10 },
        { key: "anchor", w: 82, h: 64, yOffset: 54, floatAmp: 0 }
    ];
    const t = types[Math.floor(Math.random() * types.length)];
    const baseY = CONFIG.GROUND_Y - t.h - t.yOffset;
    game.obstacles.push({
        key: t.key,
        x: spawnX,
        y: baseY,
        baseY,
        w: t.w,
        h: t.h,
        floatAmp: t.floatAmp,
        phase: Math.random() * Math.PI * 2
    });
}

function spawnCoins() {
    const count = 3 + Math.floor(Math.random() * 3);
    const totalCoinWidth = count * 52;
    const spawnX = CONFIG.CANVAS_WIDTH + 30;

    // Cek apakah ada rintangan di dekat area munculnya koin
    const nearObstacle = game.obstacles.some(
        (o) => o.x + o.w > spawnX - 130 && o.x < spawnX + totalCoinWidth + 130
    );

    const high = nearObstacle ? true : Math.random() > 0.45;
    const y = high ? CONFIG.GROUND_Y - 195 : CONFIG.GROUND_Y - 112;

    for (let i = 0; i < count; i++) {
        game.collectibles.push({
            x: spawnX + i * 52,
            y,
            w: 40,
            h: 40,
            phase: i * 0.6
        });
    }
}

function spawnDust(x, y) {
    for (let i = 0; i < 6; i++) {
        game.particles.push({
            x: x + (Math.random() - 0.5) * 16,
            y: 394,
            vx: -50 - Math.random() * 80,
            vy: -35 - Math.random() * 75,
            size: 3 + Math.random() * 4,
            alpha: 0.75,
            color: "#AEEBFF"
        });
    }
}

function spawnCoinSparkle(x, y) {
    for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        game.particles.push({
            x,
            y,
            vx: Math.cos(ang) * 110,
            vy: Math.sin(ang) * 110,
            size: 4,
            alpha: 1,
            color: "#FFD93D"
        });
    }
}

/* ==========================================================================
   UPDATE LOOP
   ========================================================================== */
function checkAABB(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function getPlayerFootY() {
    const groundedY = CONFIG.GROUND_Y - CONFIG.PLAYER_HEIGHT;
    return CONFIG.PLAYER_FOOT_Y + game.player.y - groundedY;
}

function update(dt) {
    game.animTime += dt;

    if (game.bgFade < 1) {
        game.bgFade = Math.min(1, game.bgFade + dt * 1.4);
        if (game.bgFade === 1) {
            game.bgIndex = game.bgNextIndex;
        }
    }

    if (game.state === State.MENU) {
        game.bgScroll = (game.bgScroll + 50 * dt) % (CONFIG.CANVAS_WIDTH * 2);
        return;
    }

    if (game.state !== State.PLAYING) return;

    game.speed = Math.min(CONFIG.MAX_SPEED, game.speed + CONFIG.SPEED_INCREMENT * dt);
    const dx = game.speed * dt;
    game.bgScroll = (game.bgScroll + dx * 0.55) % (CONFIG.CANVAS_WIDTH * 2);

    game.score += (game.speed / CONFIG.INITIAL_SPEED) * CONFIG.SCORE_RATE * dt;

    const validBgs = assets.bgs.filter(Boolean);
    if (validBgs.length > 0) {
        const targetBg = Math.floor(game.score / CONFIG.BG_SWITCH_INTERVAL) % validBgs.length;
        if (targetBg !== game.bgNextIndex && game.bgFade === 1) {
            game.bgNextIndex = targetBg;
            game.bgFade = 0;
            showZoneToast(ZONE_NAMES[targetBg] || "Zona Baru");
        }
    }

    const p = game.player;
    p.vy += CONFIG.GRAVITY * dt;
    p.y += p.vy * dt;
    const floorY = CONFIG.GROUND_Y - CONFIG.PLAYER_HEIGHT;
    if (p.y >= floorY) {
        p.y = floorY;
        p.vy = 0;
        p.onGround = true;
    }

    game.nextObstacleDist -= dx;
    if (game.nextObstacleDist <= 0) {
        spawnObstacle();
        game.nextObstacleDist =
            CONFIG.OBSTACLE_MIN_GAP +
            Math.random() * (CONFIG.OBSTACLE_MAX_GAP - CONFIG.OBSTACLE_MIN_GAP);
    }

    game.nextCoinDist -= dx;
    if (game.nextCoinDist <= 0) {
        spawnCoins();
        game.nextCoinDist = 520 + Math.random() * 340;
    }

    const playerFootY = getPlayerFootY();
    const hazardBox = {
        x: CONFIG.PLAYER_X + 14,
        y: playerFootY - CONFIG.PLAYER_HEIGHT + 18,
        w: CONFIG.PLAYER_WIDTH - 28,
        h: CONFIG.PLAYER_HEIGHT - 18
    };

    const collectBox = {
        x: CONFIG.PLAYER_X + 8,
        y: playerFootY - CONFIG.PLAYER_HEIGHT + 8,
        w: CONFIG.PLAYER_WIDTH - 16,
        h: CONFIG.PLAYER_HEIGHT - 8
    };

    for (let i = game.obstacles.length - 1; i >= 0; i--) {
        const o = game.obstacles[i];
        o.x -= dx;
        if (o.floatAmp > 0) {
            o.phase += dt * 4;
            o.y = o.baseY + Math.sin(o.phase) * o.floatAmp;
        }

        const obsBox = {
            x: o.x + 14,
            y: o.y + 12,
            w: o.w - 28,
            h: o.h - 20
        };

        if (checkAABB(hazardBox, obsBox)) {
            triggerGameOver();
            return;
        }
        if (o.x + o.w < -40) game.obstacles.splice(i, 1);
    }

    for (let i = game.collectibles.length - 1; i >= 0; i--) {
        const c = game.collectibles[i];
        c.x -= dx;
        c.phase += dt * 5;

        const coinBox = { x: c.x + 4, y: c.y + 4, w: c.w - 8, h: c.h - 8 };
        if (checkAABB(collectBox, coinBox)) {
            game.coins += 1;
            game.score += CONFIG.COIN_VALUE;
            Sound.coin();
            spawnCoinSparkle(c.x + c.w / 2, c.y + c.h / 2);
            game.collectibles.splice(i, 1);
            continue;
        }
        if (c.x + c.w < -40) game.collectibles.splice(i, 1);
    }

    for (let i = game.particles.length - 1; i >= 0; i--) {
        const pt = game.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.alpha -= dt * 2.2;
        if (pt.alpha <= 0) game.particles.splice(i, 1);
    }

    updateHUD();
}

/* ==========================================================================
   RENDERING
   ========================================================================== */
function drawMirroredBackground(img, scrollX) {
    const w = CONFIG.CANVAS_WIDTH;
    const h = CONFIG.CANVAS_HEIGHT;
    const period = w * 2;
    const offset = scrollX % period;

    for (let k = -1; k <= 1; k++) {
        const base = k * period - offset;

        ctx.drawImage(img, base, 0, w, h);

        ctx.save();
        ctx.translate(base + w * 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, w, h);
        ctx.restore();
    }
}

function drawBackground() {
    const validBgs = assets.bgs.filter(Boolean);
    const curImg = validBgs[game.bgIndex];
    const nextImg = validBgs[game.bgNextIndex];

    if (curImg) {
        drawMirroredBackground(curImg, game.bgScroll);
    } else {
        ctx.fillStyle = "#1B76B8";
        ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    }

    if (game.bgFade < 1 && nextImg) {
        ctx.save();
        ctx.globalAlpha = game.bgFade;
        drawMirroredBackground(nextImg, game.bgScroll);
        ctx.restore();
    }
}

function drawPlayer() {
    const img = assets.chars[game.selected];
    const p = game.player;
    if (game.dead || game.state === State.MENU) return;
    const footY = getPlayerFootY();

    if (img) {
        const airborne = game.state === State.PLAYING && !p.onGround;
        const frame = airborne ? 1 : Math.floor(game.animTime * CONFIG.ANIMATION_FPS) % CONFIG.SPRITE_FRAMES;
        const b = getIsolatedFrame(game.selected, img, frame);

        const scale = CONFIG.PLAYER_HEIGHT / b.h;
        const drawW = b.w * scale;
        const drawH = CONFIG.PLAYER_HEIGHT;
        const drawX = CONFIG.PLAYER_X + (CONFIG.PLAYER_WIDTH - drawW) / 2;

        const drawY = footY - drawH;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(
            b.canvas,
            b.x, b.y, b.w, b.h,
            drawX, drawY, drawW, drawH
        );
    } else {
        ctx.fillStyle = "#FFD93D";
        ctx.fillRect(CONFIG.PLAYER_X, footY - CONFIG.PLAYER_HEIGHT, CONFIG.PLAYER_WIDTH, CONFIG.PLAYER_HEIGHT);
    }
}

function drawObstacles() {
    game.obstacles.forEach((o) => {
        const img = assets.obs[o.key];
        if (img) {
            ctx.drawImage(img, o.x, o.y, o.w, o.h);
        } else {
            ctx.fillStyle = "#FF595E";
            ctx.fillRect(o.x, o.y, o.w, o.h);
        }
    });
}

function drawCoins() {
    game.collectibles.forEach((c) => {
        const bob = Math.sin(c.phase) * 4;
        if (assets.coin) {
            ctx.drawImage(assets.coin, c.x, c.y + bob, c.w, c.h);
        } else {
            ctx.fillStyle = "#FFD93D";
            ctx.beginPath();
            ctx.arc(c.x + c.w / 2, c.y + c.h / 2 + bob, 14, 0, Math.PI * 2);
            ctx.fill();
        }
    });
}

function drawParticles() {
    game.particles.forEach((pt) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.alpha);
        ctx.fillStyle = "rgba(174, 235, 255, 0.3)";
        ctx.strokeStyle = "#E0F8FF";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    });
}

function render() {
    ctx.clearRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    drawBackground();
    drawCoins();
    drawObstacles();
    drawPlayer();
    drawParticles();
}

function loop(timestamp) {
    if (!game.lastTime) game.lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - game.lastTime) / 1000);
    game.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
}

/* ==========================================================================
   EVENTS & INIT
   ========================================================================== */
window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        if (game.state === State.PLAYING) jump();
    }
});

canvas.addEventListener("pointerdown", () => {
    if (game.state === State.PLAYING) jump();
});

el.playBtn.addEventListener("click", startGame);
el.restartBtn.addEventListener("click", startGame);
el.menuBtn.addEventListener("click", () => {
    Sound.click();
    showMenu();
});

(async function init() {
    try {
        await loadAllAssets();
        buildCharacterCards();
        el.playBtn.disabled = false;
        el.playBtn.textContent = "PLAY";
        showMenu();
        requestAnimationFrame(loop);
    } catch (error) {
        console.error("Game startup failed.", error);
        el.playBtn.textContent = "Gagal memuat game - periksa Console";
    }
})();