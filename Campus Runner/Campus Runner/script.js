const audio = {
    clickStart: new Audio("audio/click.mp3"),
    clickRetry: new Audio("audio/click.mp3"),
    jump: new Audio("audio/loncat.mp3"),
    coinA: new Audio("audio/coin A.mp3"),
    hit: new Audio("audio/coin D.mp3"),
    bgmStart: new Audio("audio/open.mp3"),
    bgmRun: new Audio("audio/main.mp3"),
    win: new Audio("audio/win.mp3"),
    lose: new Audio("audio/nangis.mp3")
};

audio.bgmStart.loop = true;
audio.bgmRun.loop = true;
audio.lose.loop = true;

audio.bgmStart.volume = 0.6;
audio.bgmRun.volume = 0.5;
audio.win.volume = 0.6;
audio.lose.volume = 0.6;

function playSound(soundObj) {
    if (!soundObj) return;
    soundObj.currentTime = 0;
    soundObj.play().catch(() => {});
}

function stopAllBGM() {
    [audio.bgmStart, audio.bgmRun, audio.win, audio.lose].forEach(bgm => {
        if (bgm) {
            bgm.pause();
            bgm.currentTime = 0;
        }
    });
}

const boardEl = document.getElementById('board');
const dino = document.getElementById('dino');
const area = document.getElementById('area');
const groundLayer = document.getElementById('ground-layer');
const bushLayer = document.getElementById('bush-layer');
const bgTrack = document.getElementById('background-track');

if (boardEl && !document.getElementById('building-ground-bg')) {
    const buildingBg = document.createElement('div');
    buildingBg.id = 'building-ground-bg';
    boardEl.insertBefore(buildingBg, document.getElementById('sky-container'));
}

const scoreEl = document.getElementById('score');
const coinAEl = document.getElementById('coin-a');
const speedLevelEl = document.getElementById('speed-level');
const heartEls = document.querySelectorAll('.heart');

const startOverlay = document.getElementById('start-overlay');
const winOverlay = document.getElementById('win-overlay');
const loseOverlay = document.getElementById('lose-overlay');

let gameState = 'START';
let isJumping = false;
let isInvincible = false;
let isFalling = false;

let rawScore = 0;
let displayScore = 0;
let coinACount = 0;
let lives = 4;

let baseSpeed = 1.50;
let currentSpeed = 4.8;

const bushAssets = [
    {
        src: "images/attribut/semak/pgr1.png",
        width: 220,
        bottomOffset: 0,
        overlap: 15
    },
    {
        src: "images/attribut/semak/pgr2.png",
        width: 210,
        bottomOffset: -2,
        overlap: 15
    },
    {
        src: "images/attribut/semak/pgr3.png",
        width: 125,
        bottomOffset: -5,
        overlap: 20
    },
    {
        src: "images/attribut/semak/pgr4.png",
        width: 125,
        bottomOffset: -5,
        overlap: 20
    }
];

let groundSegments = [];
let holeSegments = [];
let bushItems = [];
let obstacles = [];
let spawnCooldown = 0;
let coinASpawnCounter = 0;

const GROUND_BASE_BOTTOM = "calc(25vh - 12px)";

let jumpOffset = 0;
let velocityY = 0;
const JUMP_FORCE = 10;
const GRAVITY = 0.20;

function initEnvironment() {
    groundLayer.innerHTML = '';
    bushLayer.innerHTML = '';
    groundSegments = [];
    holeSegments = [];
    bushItems = [];

    const initialLandWidth = window.innerWidth + 400;
    addGroundSegment(0, initialLandWidth);
    fillBushesOnGround(0, initialLandWidth);
}

function addGroundSegment(x, width) {
    const el = document.createElement('div');
    el.className = 'ground-segment';
    el.style.left = '0px';
    el.style.width = (width + 1) + 'px';
    el.style.transform = `translate3d(${x}px, 0, 0)`;
    groundLayer.appendChild(el);
    groundSegments.push({ el, x, width });
}

function addHoleSegment(x, width) {
    const el = document.createElement('div');
    el.className = 'hole-segment';
    el.style.left = '0px';
    el.style.width = (width + 1) + 'px';
    el.style.transform = `translate3d(${x}px, 0, 0)`;
    groundLayer.appendChild(el);
    holeSegments.push({ el, x, width });
}

function fillBushesOnGround(startX, landWidth) {
    let currentX = startX + 250;
    const maxEndX = startX + landWidth - 15;

    while (currentX < maxEndX) {
        const asset = bushAssets[Math.floor(Math.random() * bushAssets.length)];
        if (currentX + asset.width > maxEndX) break;

        addBushItem(currentX, asset);
        currentX += (asset.width - asset.overlap);
    }
}

function addBushItem(x, asset) {
    const img = document.createElement('img');
    img.src = asset.src;
    img.className = 'bush-item';
    img.style.width = asset.width + 'px';
    img.style.left = '0px';
    img.style.bottom = asset.bottomOffset + 'px';
    img.style.transform = `translate3d(${x}px, 0, 0)`;
    bushLayer.appendChild(img);
    bushItems.push({ el: img, x, width: asset.width });
}

document.getElementById('start-button').addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
});

function startGame() {
    if (gameState !== 'START') return;
    gameState = 'PLAYING';
    startOverlay.classList.add('hidden');

    playSound(audio.clickStart);
    stopAllBGM();
    playSound(audio.bgmRun);

    dino.className = 'lari';
    bgTrack.style.animationPlayState = 'running';

    requestAnimationFrame(gameLoop);
}

window.jump = function() {
    if (gameState !== 'PLAYING' || isJumping || isFalling) return;

    isJumping = true;
    velocityY = JUMP_FORCE;
    playSound(audio.jump);

    dino.classList.remove('lari');
    dino.classList.add('loncat');
};

if (boardEl) {
    boardEl.addEventListener('pointerdown', (e) => {
        if (e.target.tagName === 'BUTTON') return;
        if (gameState === 'PLAYING') {
            window.jump();
        }
    });
}

window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.keyCode === 32) {
        e.preventDefault();
        if (gameState === 'START') {
            startGame();
        } else {
            window.jump();
        }
    }
});

function updateSpeedByScore(score) {
    let level = 1;
    let multiplier = 1.50;

    if (score >= 900) {
        level = 4;
        multiplier = 2.50;
    } else if (score >= 500) {
        level = 3;
        multiplier = 2;
    } else if (score >= 200) {
        level = 2;
        multiplier = 1.75;
    }

    currentSpeed = baseSpeed * multiplier;
    speedLevelEl.innerText = level;
}

function spawnObjects() {
    const lastGround = groundSegments[groundSegments.length - 1];
    if (lastGround && (lastGround.x + lastGround.width) < window.innerWidth + 300) {
        const nextStartX = lastGround.x + lastGround.width;
        const createHole = displayScore > 40 && Math.random() < 0.30;

        if (createHole) {
            const holeWidth = 135;
            const nextLandWidth = Math.floor(Math.random() * 350) + 550;

            addHoleSegment(nextStartX, holeWidth);

            const newGroundStart = nextStartX + holeWidth;
            addGroundSegment(newGroundStart, nextLandWidth);
            fillBushesOnGround(newGroundStart, nextLandWidth);
        } else {
            const nextLandWidth = 650;
            addGroundSegment(nextStartX, nextLandWidth);
            fillBushesOnGround(nextStartX, nextLandWidth);
        }
    }

    if (spawnCooldown > 0) {
        spawnCooldown -= currentSpeed;
        return;
    }

    const spawnX = window.innerWidth + 80;
    const isOverGround = groundSegments.some(seg => spawnX >= seg.x + 120 && spawnX <= seg.x + seg.width - 160);
    if (!isOverGround) return;

    coinASpawnCounter++;

    if (coinASpawnCounter >= 2) {
        coinASpawnCounter = 0;
        const heightOffset = Math.random() < 0.5 ? 25 : 115;
        createCollectibleOrObstacle('A', spawnX, heightOffset);
        spawnCooldown = 360;
    } else {
        const pattern = Math.random();
        if (pattern < 0.55) {
            createCollectibleOrObstacle('D', spawnX, 15);
            spawnCooldown = 360;
        } else {
            createCollectibleOrObstacle('D', spawnX, 15);
            createCollectibleOrObstacle('D', spawnX + 52, 15);
            spawnCooldown = 440;
        }
    }
}

function createCollectibleOrObstacle(type, x, bottomOffset) {
    const el = document.createElement('div');
    el.className = type === 'A' ? 'coin-a' : 'coin-d';
    el.style.left = Math.round(x) + 'px';
    el.style.bottom = `calc(25vh + ${bottomOffset}px)`;
    area.appendChild(el);

    obstacles.push({ el, x, type, collected: false });
}

function checkCollisionsAndHoles() {
    const dinoRect = dino.getBoundingClientRect();
    const dinoCenterX = dinoRect.left + dinoRect.width / 2;

    if (!isJumping && !isFalling) {
        const onSolidGround = groundSegments.some(seg => {
            return dinoCenterX >= seg.x && dinoCenterX <= (seg.x + seg.width);
        });

        if (!onSolidGround) {
            handleFallIntoHole();
            return;
        }
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const item = obstacles[i];
        if (item.collected) continue;

        const itemRect = item.el.getBoundingClientRect();
        const padX = item.type === 'A' ? 12 : 28;
        const padY = item.type === 'A' ? 12 : 24;

        const isHit =
            dinoRect.left + padX < itemRect.right - 10 &&
            dinoRect.right - padX > itemRect.left + 10 &&
            dinoRect.top + padY < itemRect.bottom - 10 &&
            dinoRect.bottom - padY > itemRect.top + 10;

        if (isHit) {
            if (item.type === 'A') {
                item.collected = true;
                item.el.remove();
                obstacles.splice(i, 1);

                coinACount++;
                coinAEl.innerText = coinACount;
                playSound(audio.coinA);

                if (coinACount >= 12) {
                    triggerWin();
                    return;
                }
            } else if (item.type === 'D' && !isInvincible && !isFalling) {
                item.collected = true;
                item.el.remove();
                obstacles.splice(i, 1);

                takeDamage();
            }
        }
    }
}

function handleFallIntoHole() {
    isFalling = true;
    playSound(audio.hit);

    dino.style.transition = 'bottom 0.28s ease-in';
    dino.style.bottom = "-140px";

    setTimeout(() => {
        if (gameState !== 'PLAYING') return;

        lives--;
        updateHeartsUI();

        if (lives <= 0) {
            triggerLose();
            return;
        }

        const dinoX = dino.getBoundingClientRect().left + 55;
        const safeSegment = groundSegments.find(seg => (seg.x + seg.width) > dinoX + 80);
        if (safeSegment && safeSegment.x > dinoX) {
            const shiftAmount = (safeSegment.x - dinoX) + 30;
            groundSegments.forEach(s => {
                s.x -= shiftAmount;
                s.el.style.transform = `translate3d(${s.x}px, 0, 0)`;
            });
            holeSegments.forEach(h => {
                h.x -= shiftAmount;
                h.el.style.transform = `translate3d(${h.x}px, 0, 0)`;
            });
            bushItems.forEach(b => {
                b.x -= shiftAmount;
                b.el.style.transform = `translate3d(${b.x}px, 0, 0)`;
            });
            obstacles.forEach(o => {
                o.x -= shiftAmount;
                o.el.style.left = o.x + 'px';
            });
        }

        isFalling = false;
        isJumping = false;
        jumpOffset = 0;
        velocityY = 0;
        dino.style.transition = 'none';
        dino.style.bottom = GROUND_BASE_BOTTOM;

        activateInvincibility();
    }, 300);
}

function takeDamage() {
    playSound(audio.hit);
    lives--;
    updateHeartsUI();

    if (lives <= 0) {
        triggerLose();
    } else {
        activateInvincibility();
    }
}

function activateInvincibility() {
    isInvincible = true;
    dino.className = 'lari kebal';

    setTimeout(() => {
        isInvincible = false;
        if (gameState === 'PLAYING') {
            dino.classList.remove('kebal');
        }
    }, 1800);
}

function updateHeartsUI() {
    heartEls.forEach((heart, idx) => {
        if (idx >= lives) {
            heart.classList.add('lost');
        } else {
            heart.classList.remove('lost');
        }
    });
}

function gameLoop() {
    if (gameState !== 'PLAYING') return;

    rawScore += currentSpeed * 0.04;
    displayScore = Math.floor(rawScore);
    scoreEl.innerText = displayScore;
    updateSpeedByScore(displayScore);

    if (isJumping && !isFalling) {
        jumpOffset += velocityY;
        velocityY -= GRAVITY;

        if (jumpOffset <= 0) {
            jumpOffset = 0;
            velocityY = 0;
            isJumping = false;
            dino.classList.remove('loncat');
            dino.classList.add('lari');
            if (isInvincible) dino.classList.add('kebal');
        }

        dino.style.bottom = `calc(25vh - 12px + ${jumpOffset}px)`;
    }

    for (let i = groundSegments.length - 1; i >= 0; i--) {
        const seg = groundSegments[i];
        seg.x -= currentSpeed;
        seg.el.style.transform = `translate3d(${seg.x}px, 0, 0)`;
        if (seg.x + seg.width < -200) {
            seg.el.remove();
            groundSegments.splice(i, 1);
        }
    }

    for (let i = holeSegments.length - 1; i >= 0; i--) {
        const hole = holeSegments[i];
        hole.x -= currentSpeed;
        hole.el.style.transform = `translate3d(${hole.x}px, 0, 0)`;
        if (hole.x + hole.width < -200) {
            hole.el.remove();
            holeSegments.splice(i, 1);
        }
    }

    for (let i = bushItems.length - 1; i >= 0; i--) {
        const bush = bushItems[i];
        bush.x -= currentSpeed;
        bush.el.style.transform = `translate3d(${bush.x}px, 0, 0)`;
        if (bush.x + bush.width < -200) {
            bush.el.remove();
            bushItems.splice(i, 1);
        }
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const item = obstacles[i];
        item.x -= currentSpeed;
        item.el.style.left = item.x + 'px';
        if (item.x < -120) {
            item.el.remove();
            obstacles.splice(i, 1);
        }
    }

    spawnObjects();
    checkCollisionsAndHoles();

    requestAnimationFrame(gameLoop);
}

function triggerWin() {
    gameState = 'WIN';
    bgTrack.style.animationPlayState = 'paused';
    dino.className = 'diam-awal';

    stopAllBGM();
    playSound(audio.win);

    document.getElementById('win-score').innerText = displayScore;
    winOverlay.classList.remove('hidden');
}

function triggerLose() {
    gameState = 'LOSE';
    bgTrack.style.animationPlayState = 'paused';

    stopAllBGM();
    playSound(audio.lose);

    document.getElementById('lose-score').innerText = displayScore;
    document.getElementById('lose-coin').innerText = coinACount;
    loseOverlay.classList.remove('hidden');
}

function retryGame() {
    stopAllBGM();
    playSound(audio.clickRetry);

    sessionStorage.setItem('playStartBGM', 'true');

    setTimeout(() => {
        location.reload();
    }, 300);
}

initEnvironment();

if (sessionStorage.getItem('playStartBGM') === 'true') {
    sessionStorage.removeItem('playStartBGM');
    playSound(audio.bgmStart);
}

function tryPlayStartBGM() {
    if (gameState === 'START' && audio.bgmStart.paused) {
        audio.bgmStart.play().then(() => {
            ['pointerdown', 'keydown', 'click'].forEach(evt =>
                window.removeEventListener(evt, tryPlayStartBGM)
            );
        }).catch(() => {});
    }
}

tryPlayStartBGM();

['pointerdown', 'keydown', 'click'].forEach(evt =>
    window.addEventListener(evt, tryPlayStartBGM)
);