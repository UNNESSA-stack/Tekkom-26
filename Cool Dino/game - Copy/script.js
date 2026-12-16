// State Game
let isMoving = true;
let isJumping = false;
let scoreTicks = 0;
let coins = 0;
let bgPosition = 0;
let gameSpeed = 5;

// Elemen DOM
const area = document.getElementById('area');
const board = document.getElementById('board');
const dino = document.getElementById('dino');
const scoreEl = document.getElementById('score');
const coinEl = document.getElementById('coin');
const gameOverEl = document.getElementById('game-over');
const finalScoreEl = document.getElementById('final_score');
const retryBtn = document.getElementById('retry-button');

// Audio opsional
function loadOptionalAudio(src) {
    const audio = new Audio(src);
    let isReady = false;
    audio.addEventListener('canplaythrough', () => {
        isReady = true;
    });
    audio.addEventListener('error', () => {
        isReady = false;
    });
    return {
        play(resetTime = false) {
            if (!isReady) return;
            if (resetTime) {
                try { audio.currentTime = 0; } catch (e) {}
            }
            audio.play().catch(() => {});
        },
        setOnEnded(cb) {
            audio.onended = isReady ? cb : null;
        }
    };
}

const audio_coin = loadOptionalAudio("assets/audio/coin.wav");
const audio_jump = loadOptionalAudio("assets/audio/jump.wav");
const audio_lose = loadOptionalAudio("assets/audio/lose.wav");
const audio_explosion = loadOptionalAudio("assets/audio/explosion.ogg");

// Background opsional
const fallbackColors = ["#f4d08c", "#cde7f0", "#3a3f58", "#88b08a"];
const backgroundUrls = [
    "assets/background/bg-desert.jpg",
    "assets/background/bg-snow.jpg",
    "assets/background/bg-graveyard.jpg",
    "assets/background/bg-mountain.jpg"
];
let currentBgIndex = 0;

function applyBackground(index) {
    board.style.backgroundColor = fallbackColors[index % fallbackColors.length];
    const testImg = new Image();
    testImg.onload = () => {
        board.style.backgroundImage = `url('${backgroundUrls[index]}')`;
    };
    testImg.onerror = () => {
        board.style.backgroundImage = "none";
    };
    testImg.src = backgroundUrls[index];
}

// Elemen aktif
let activeBoxes = [];
let activeCoins = [];

///////////////////////////////////////////////
///////////////// GAME LOOP ///////////////////
///////////////////////////////////////////////

function gameLoop() {
    if (!isMoving) return;

    bgPosition -= gameSpeed;
    board.style.backgroundPosition = `${bgPosition}px 0px`;

    scoreTicks++;
    const currentScore = Math.floor(scoreTicks / 5);
    scoreEl.innerText = currentScore;

    const bgIndex = Math.floor((currentScore / 2000) % backgroundUrls.length);
    if (bgIndex !== currentBgIndex) {
        currentBgIndex = bgIndex;
        applyBackground(currentBgIndex);
    }

    if (scoreTicks % 1500 === 0 && gameSpeed < 12) {
        gameSpeed += 0.5;
    }

    updateBoxes();
    updateCoins();

    if (activeBoxes.length === 0) {
        createBox();
    } else {
        const lastBox = activeBoxes[activeBoxes.length - 1];
        if (lastBox.x <= window.innerWidth - 500) {
            createBox();
        }
    }

    requestAnimationFrame(gameLoop);
}

///////////////////////////////////////////////
/////////////////// EFFECT ////////////////////
///////////////////////////////////////////////

function showExplode() {
    const explode = document.createElement("div");
    explode.className = "explode";
    explode.style.left = "110px";
    explode.style.bottom = "130px";
    area.appendChild(explode);

    explode.addEventListener('animationend', () => explode.remove());
}

///////////////////////////////////////////////
/////////////////// COIN //////////////////////
///////////////////////////////////////////////

function createCoin(startX, bottomPx) {
    const coin = document.createElement("div");
    coin.className = "coin_sprite";
    coin.style.marginLeft = `${startX}px`;
    coin.style.bottom = `${bottomPx}px`;
    area.appendChild(coin);

    activeCoins.push({ element: coin, x: startX });
}

function updateCoins() {
    const dinoRect = dino.getBoundingClientRect();

    for (let i = activeCoins.length - 1; i >= 0; i--) {
        const coinObj = activeCoins[i];
        coinObj.x -= gameSpeed;
        coinObj.element.style.marginLeft = `${coinObj.x}px`;

        if (coinObj.x < -100) {
            coinObj.element.remove();
            activeCoins.splice(i, 1);
            continue;
        }

        const coinRect = coinObj.element.getBoundingClientRect();
        if (isColliding(dinoRect, coinRect, 5)) {
            coins++;
            coinEl.innerText = coins;
            audio_coin.play(true);

            coinObj.element.remove();
            activeCoins.splice(i, 1);
        }
    }
}

///////////////////////////////////////////////
///////////////// BOX /////////////////////////
///////////////////////////////////////////////

function createBox() {
    const startX = window.innerWidth + 100;
    const box = document.createElement("div");
    box.className = "box";
    box.style.marginLeft = `${startX}px`;
    box.style.bottom = "0px";
    area.appendChild(box);

    activeBoxes.push({ element: box, x: startX });

    if (Math.random() < 0.4) {
        const coinPattern = [
            { offsetX: -170, bottom: 115 },
            { offsetX: -120, bottom: 115 },
            { offsetX: -70,  bottom: 115 },
            { offsetX: -30,  bottom: 185 },
            { offsetX: 30,   bottom: 225 },
            { offsetX: 90,   bottom: 185 },
            { offsetX: 120,  bottom: 115 },
            { offsetX: 170,  bottom: 115 },
            { offsetX: 220,  bottom: 115 }
        ];

        coinPattern.forEach(pos => {
            createCoin(startX + pos.offsetX, pos.bottom);
        });
    }
}

function updateBoxes() {
    const dinoRect = dino.getBoundingClientRect();

    for (let i = activeBoxes.length - 1; i >= 0; i--) {
        const boxObj = activeBoxes[i];
        boxObj.x -= gameSpeed;
        boxObj.element.style.marginLeft = `${boxObj.x}px`;

        if (boxObj.x < -100) {
            boxObj.element.remove();
            activeBoxes.splice(i, 1);
            continue;
        }

        const boxRect = boxObj.element.getBoundingClientRect();
        if (isColliding(dinoRect, boxRect, 15)) {
            triggerGameOver(boxObj.element);
            break;
        }
    }
}

function isColliding(rect1, rect2, padding = 0) {
    return !(
        rect1.top + padding > rect2.bottom - padding ||
        rect1.bottom - padding < rect2.top + padding ||
        rect1.left + padding > rect2.right - padding ||
        rect1.right - padding < rect2.left + padding
    );
}

///////////////////////////////////////////////
/////////////// KONTROL LOMPAT ////////////////
///////////////////////////////////////////////

function jump() {
    if (isJumping || !isMoving) return;

    isJumping = true;
    audio_jump.play(true);

    dino.style.marginBottom = "250px";
    dino.classList.add('freeze');
}

dino.addEventListener('transitionend', function (e) {
    if (e.propertyName !== 'margin-bottom' || !isMoving) return;

    if (dino.style.marginBottom === "250px") {
        dino.style.marginBottom = "110px";
    } else if (dino.style.marginBottom === "110px") {
        isJumping = false;
        dino.classList.remove('freeze');
    }
});

window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        jump();
    }
});

board.addEventListener('pointerdown', function (e) {
    if (e.target === retryBtn) return;
    jump();
});

///////////////////////////////////////////////
///////////////// GAME OVER ///////////////////
///////////////////////////////////////////////

function triggerGameOver(hitBox) {
    isMoving = false;

    gameOverEl.style.display = 'block';
    finalScoreEl.innerText = scoreEl.innerText;

    showExplode();
    audio_explosion.play(false);

    dino.classList.add('freeze');
    hitBox.classList.add('freeze');

    audio_explosion.setOnEnded(() => {
        audio_lose.play(false);
    });
}

function retryGame() {
    location.reload();
}

// Mulai game
applyBackground(0);
requestAnimationFrame(gameLoop);