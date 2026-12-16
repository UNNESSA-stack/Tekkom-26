var isMoving = false;
let isJumping = false;
let isPaused = false;
let backgroundInterval;
let boxMovementInterval;
// HIGH SCORE
let highScore = Number(localStorage.getItem('catRunnerHighScore')) || 0;

// Menampilkan High Score
document.getElementById('high-score').textContent = highScore;

// COIN PER GAME
let totalCoin = 0;

// TOTAL COIN PERMANEN
let permanentCoin = Number(localStorage.getItem('catRunnerTotalCoin')) || 0;

// Menampilkan Coin
document.getElementById('coin').textContent = totalCoin;
document.getElementById('total-coin').textContent = permanentCoin;


const audio_coin = new Audio("audio/coin.mp3");
const audio_jump = new Audio("audio/jump.mp3");
const audio_lose = new Audio("audio/gameover.mp3");
const audio_explosion = new Audio("audio/explode.mp3");

// Background Music
const audio_bgm = new Audio("audio/background_music.ogg");
audio_bgm.loop = true;
audio_bgm.volume = 0.4;

// Pengaturan suara dari localStorage
let musicEnabled = localStorage.getItem('catRunnerMusic') !== 'false';
let sfxEnabled = localStorage.getItem('catRunnerSFX') !== 'false';

// Mengatur tombol Background Music
function updateMusicButton() {
    document.getElementById('music-toggle').textContent =
        musicEnabled ? 'ON' : 'OFF';
}

// Mengatur tombol Sound Effects
function updateSFXButton() {
    document.getElementById('sfx-toggle').textContent =
        sfxEnabled ? 'ON' : 'OFF';
}

// Mengaktifkan atau mematikan Background Music
function toggleMusic() {
    musicEnabled = !musicEnabled;

    localStorage.setItem('catRunnerMusic', musicEnabled);

    if (musicEnabled && isMoving && !isPaused) {
        audio_bgm.play();
    } else {
        audio_bgm.pause();
    }

    updateMusicButton();
}

// Mengaktifkan atau mematikan Sound Effects
function toggleSFX() {
    sfxEnabled = !sfxEnabled;

    localStorage.setItem('catRunnerSFX', sfxEnabled);

    updateSFXButton();
}

// Memutar efek suara jika pengaturan ON
function playSFX(audio) {
    if (!sfxEnabled) return;

    audio.currentTime = 0;
    audio.play();
}


const area = document.getElementById('area');
area.addEventListener('click', function () {
    jump();
});

const dinoEl = document.getElementById('dino');

// Mengambil karakter yang dipilih dari Shop
const selectedCharacter = localStorage.getItem(
    'catRunnerSelectedCharacter'
) || 'orange';

// Mengatur variasi warna karakter
if (selectedCharacter === 'black') {
    dinoEl.classList.add('cat-black');
} else if (selectedCharacter === 'white') {
    dinoEl.classList.add('cat-white');
}

// Mengaktifkan tampilan idle
dinoEl.classList.add('idle');

const backgrounds = {
    0: "url('images/background_cat.png')",
    1: "url('images/background_cat.png')",
    2: "url('images/background_cat.png')",
    3: "url('images/background_cat.png')"
};

const BASE_STEP_DELAY = 2.5;
const MIN_STEP_DELAY = 1.5;
const SPEED_STEP_INTERVAL = 500;
let currentStepDelay = BASE_STEP_DELAY;
let lastTempoMilestone = 0;
let totalScore = 0;

function updateGameTempo (currentScore) {
    const milestone = Math.floor(currentScore / SPEED_STEP_INTERVAL);
    if (milestone > lastTempoMilestone) {
        lastTempoMilestone = milestone;
        currentStepDelay = Math.max(MIN_STEP_DELAY, BASE_STEP_DELAY - milestone * 0.4);
    }

    const speedMultiplier = (BASE_STEP_DELAY / currentStepDelay).toFixed(1);
    const speedEl = document.getElementById('speed');
    if (speedEl) {
        speedEl.textContent = speedMultiplier;
    }

    if (dinoEl) {
        const jumpSec = Math.max(0.65, 0.8 / (BASE_STEP_DELAY / currentStepDelay));
        const runSec = Math.max(0.14, 0.3 / (BASE_STEP_DELAY / currentStepDelay));
        dinoEl.style.setProperty('--jump-duration', `${jumpSec.toFixed(2)}s`);
        dinoEl.style.setProperty('--run-duration', `${runSec.toFixed(2)}s`);
    }
}
///////////////////////////////////////////////
/////////////////// BACKGROUND ////////////////
///////////////////////////////////////////////
function setBackgroundMoving() {
    let score = 0;
    if (isMoving == true) {
        setTimeout(function () { 
            if (!isMoving || isPaused) return; // Jika game over, hentikan background bergerak       

            // Membuat background bergerak ke kiri
            var bg = document.getElementById('board');
            const currentBgPos = parseFloat(bg.style.backgroundPositionX) || 0;
            bg.style.backgroundPositionX = (currentBgPos - 1) + 'px';

            // Menghitung score
            totalScore += 1;
            score = parseInt(document.getElementById('score').innerHTML) + 1;
            document.getElementById('score').innerHTML = score;

            updateGameTempo(totalScore);

            // Ganti background jika score berkelipatan 2000
            const key = Math.floor((totalScore / 2000) %4);            
            if (key == 0) {
                bg.style.backgroundImage = backgrounds[key]                
            } else if (key == 1) {
                bg.style.backgroundImage = backgrounds[key]
            } else if (key == 2) {
                bg.style.backgroundImage = backgrounds[key]
            } else if (key == 3) {
                bg.style.backgroundImage = backgrounds[key]
            }
            
            // PANGGIL FUNGSI
            setBackgroundMoving();
        }, currentStepDelay);
    }
}

///////////////////////////////////////////////
/////////////////// END BACKGROUND ////////////
///////////////////////////////////////////////

///////////////////////////////////////////////
/////////////////// EFFECT ////////////////////
///////////////////////////////////////////////

// Effect explode
function show_explode(box){
    const explode = document.createElement("div");
    explode.className = "explode";
    explode.style.marginLeft = "80px";    
    explode.style.bottom = "7px";
    area.appendChild(explode); 

    // Menghilangkan gambar ketika animasi sudah dijalankan
    explode.addEventListener('animationend', function() {
        explode.style.display = 'none';
    });  
}
///////////////////////////////////////////////
/////////////////// END EFFECT ////////////////
///////////////////////////////////////////////

///////////////////////////////////////////////
/////////////////// COIN //////////////////////
///////////////////////////////////////////////

// Membuat koin
function createCoin(box, bottom, marginLeft) {
    const coin = document.createElement("div");
    coin.className = "coin_sprite"; 
    coin.style.marginLeft = (parseInt(box.style.marginLeft.replace('px', '')) + marginLeft) + "px";    
    coin.style.bottom = (Number(bottom) + 120) + "px";
    // coin.style.border= "solid 1px"
    area.appendChild(coin);
    moveCoin(coin);
}

// Membuat koin bergerak
function moveCoin(coin) {
    function move() {
        if (!isMoving) {
            return;
        }

        // Menghentikan sementara gerakan koin ketika Pause
        if (isPaused) {
            setTimeout(move, currentStepDelay);
            return;
        }

        // Membuat koin bergerak ke kiri
        coin.style.marginLeft = (parseInt(coin.style.marginLeft.replace('px', '')) - 1) + 'px';
        // Check koin melewati screen
        if (parseInt(coin.style.marginLeft.replace('px', '')) < -100) {
            coin.remove(); // Hapus objek koin jika sudah melewati screen
        } else {
            // Check jika koin dilewati dino
            if (dinoEl.offsetTop + 100 >= coin.offsetTop &&
                dinoEl.offsetLeft + 100 >= coin.offsetLeft &&
                dinoEl.offsetTop + 100 <= coin.offsetTop + 100 &&
                dinoEl.offsetLeft <= coin.offsetLeft + 100) {

                // Menambahkan Coin permainan
                totalCoin += 1;
                document.getElementById('coin').textContent = totalCoin;

                // Memperbarui tampilan suara dan menghapus koin
                playSFX(audio_coin);

                coin.remove();       
            } else {            
                setTimeout(move, currentStepDelay); // Kecepatan koin bergerak
            }
        }
    }

    move(); // Start the movement
}

///////////////////////////////////////////////
///////////////// END COIN ////////////////////
///////////////////////////////////////////////

///////////////////////////////////////////////
///////////////// BOX /////////////////////////
///////////////////////////////////////////////


// Membuat box baru
function createBox() {
    // Pilihan variasi obstacle
    const obstacles = [
        { image: "images/1.png", height: 40 },
        { image: "images/2.png", height: 50 },
        { image: "images/3.png", height: 60 }
    ];

    // Memilih obstacle secara acak
    const randomObstacle = obstacles[
        Math.floor(Math.random() * obstacles.length)
    ];

    const box = document.createElement("div");
    box.className = "box";

    // Mengatur gambar dan ukuran obstacle
    box.style.backgroundImage = `url('${randomObstacle.image}')`;
    box.style.width = "60px";
    box.style.height = randomObstacle.height + "px";
    box.style.backgroundSize = "contain";
    box.style.backgroundRepeat = "no-repeat";

    box.style.marginLeft = "1400px";
    box.style.bottom = "15px";

    area.appendChild(box);
    moveBox(box);

    // Menambahkan koin dengan kemungkinan 40%
    if (Math.random() < 0.4) {
        createCoin(box, 10, -170);
        createCoin(box, 10, -120);
        createCoin(box, 10, -70);
        createCoin(box, 80, -30);
        createCoin(box, 120, 30);
        createCoin(box, 80, 90);
        createCoin(box, 10, 120);
        createCoin(box, 10, 170);
        createCoin(box, 10, 220);
    }
}



// Membuat box bergerak
function moveBox(box) {
    function move() {
        if (!isMoving) {
            return;
        }

        // menunggu saat pause
        if(isPaused){
            setTimeout(move, currentStepDelay);
            return;
        }

        // Menggerakkan box ke kiri
        box.style.marginLeft =
            (parseInt(box.style.marginLeft) - 1) + 'px';

        // Menghapus box jika sudah melewati layar
        if (parseInt(box.style.marginLeft) < -100) {
            box.remove();
        } else {

            // Mengambil posisi dan ukuran kucing
            const catRect = dinoEl.getBoundingClientRect();

            // Mengambil posisi dan ukuran box
            const boxRect = box.getBoundingClientRect();

            // Pengaturan area tabrakan
            const catInsetX = 30;
            const catInsetY = 45;

            // Hitbox obstacle menyesuaikan tinggi box
            const boxInset = box.offsetHeight <= 40 ? 5 : 12;

            // Memeriksa tabrakan
            const isColliding =
                catRect.right - catInsetX > boxRect.left + boxInset &&
                catRect.left + catInsetX < boxRect.right - boxInset &&
                catRect.bottom - catInsetY > boxRect.top + boxInset &&
                catRect.top + catInsetY < boxRect.bottom - boxInset;

            
                if (isColliding) {

                    // Langsung menghentikan permainan agar tidak diproses berulang
                    if (!isMoving) return;
                    isMoving = false;

                    // Menghentikan interval pembuatan obstacle
                    clearInterval(boxMovementInterval);

                    // Menampilkan Game Over
                    document.getElementById('game-over').style.display = 'block';

                    // Menghitung skor akhir
                    let currentScore =
                        parseInt(document.getElementById('score').innerHTML) + 1;

                    document.getElementById('final_score').innerHTML = currentScore;

                    // Memperbarui High Score
                    if (currentScore > highScore) {
                        highScore = currentScore;

                        localStorage.setItem('catRunnerHighScore', highScore);

                        document.getElementById('high-score').textContent = highScore;
                    }

                    // Menambahkan Coin ke Total Coin
                    permanentCoin += totalCoin;

                    localStorage.setItem('catRunnerTotalCoin', permanentCoin);

                    document.getElementById('total-coin').textContent = permanentCoin;

                    // Efek ledakan
                    show_explode(box.style.marginLeft);

                    // Animasi kucing mati
                    dinoEl.classList.remove('idle');
                    dinoEl.style.marginBottom = "125px";
                    dinoEl.classList.add('dead');

                    // Menghentikan obstacle yang bertabrakan
                    box.classList.add('freeze');

                    // Memainkan suara ledakan dan Game Over
                    audio_explosion.onended = function () {
                        playSFX(audio_lose);
                    };

                    playSFX(audio_explosion);

                } else {
                    // Melanjutkan pergerakan box
                    setTimeout(move, currentStepDelay);
                }
        }
    }
    move();
}


// Mulai menjalankan Box
function startBoxMovement() {
    // Membuat Box
    createBox();

    // Check posisi box dengan posisi box terakgir
    boxMovementInterval = setInterval(() => { 
        if (!isMoving || isPaused) return;

        const boxes = document.querySelectorAll('.box');
        if (boxes.length > 0) {

            // Menghitung jarak posisi box terakhir
            const lastBox = boxes[boxes.length - 1];
            const lastBoxPosition = parseInt(lastBox.style.marginLeft.replace('px', ''));

            const speedFactor = BASE_STEP_DELAY / currentStepDelay; 
            const spawnThreshold = Math.min(window.innerWidth - 250, 500 * speedFactor);

            // Membuat box jika posisi box terakhir berada pada 500px di sebelah kanan edge atau margin left = 500px
            if (lastBoxPosition <= (window.innerWidth - spawnThreshold)) {
                createBox();
            }
        }
    }, 1);
}


///////////////////////////////////////////////
///////////////// END BOX /////////////////////
///////////////////////////////////////////////

///////////////////////////////////////////////
/////////////// EVENT /////////////////////////
///////////////////////////////////////////////

const dino = document.getElementById('dino');

// Fungsi utama untuk melompat
function jump() {
    // Tidak bisa melompat jika game belum berjalan
    // atau kucing masih berada di udara
    if (!isMoving || isPaused || isJumping) return;

    isJumping = true;

    playSFX(audio_jump);

    // Fungsi untuk mengatur proses naik dan turun
    function onTransitionEnd(event) {
        if (event.propertyName !== "margin-bottom") return;

        if (!isMoving) {
            dino.removeEventListener('transitionend', onTransitionEnd);
            return;
        }

        if (dino.style.marginBottom === "200px") {
            // Kucing mulai turun
            dino.style.marginBottom = "125px";
        } else {
            // Kucing sudah mendarat
            isJumping = false;
            dino.classList.remove('freeze');

            dino.removeEventListener('transitionend', onTransitionEnd);
        }
    }

    dino.addEventListener('transitionend', onTransitionEnd);

    // Kucing mulai melompat
    dino.style.marginBottom = "200px";
    dino.classList.add('freeze');
}

// Lompat menggunakan tombol Space
window.addEventListener('keydown', function (e) {
    if (e.code === "Space") {
        e.preventDefault();
        jump();
    }
});


///////////////////////////////////////////////
///////////////// END EVENT ///////////////////
///////////////////////////////////////////////

///////////////////////////////////////////////
///////////////// GAME OVER ///////////////////
///////////////////////////////////////////////

function retryGame() {
    document.getElementById('game-over').style.display = 'none';    
    location.reload();
}

// Memulai permainan
function startGame() {
    if (isMoving) return;

    totalCoin = 0;
    document.getElementById('coin').textContent = totalCoin;

    document.getElementById('start-screen').style.display = 'none';

    dinoEl.classList.remove('idle');

    isMoving = true;

    if (musicEnabled) {
        audio_bgm.play();
    }

    setBackgroundMoving();
    startBoxMovement();
}



function pauseGame() {
    if (!isMoving) return;

    // Jika sedang Pause, lanjutkan permainan
    if (isPaused) {
        resumeGame();
        return;
    }

    // Jika belum Pause, hentikan permainan
    isPaused = true;

    audio_bgm.pause();

    document.getElementById('pause-button').textContent = 'RESUME';
}



function resumeGame() {
    if (!isMoving || !isPaused) return;

    isPaused = false;

    if (musicEnabled) {
        audio_bgm.play();
    }

    document.getElementById('pause-button').textContent = 'PAUSE';

    // Melanjutkan pergerakan background dan score
    setBackgroundMoving();
}

// Membuka dan menutup Sound Settings
function toggleSoundSettings() {
    const settings = document.getElementById('sound-settings');

    if (settings.style.display === 'none') {
        settings.style.display = 'block';
    } else {
        settings.style.display = 'none';
    }
}

updateMusicButton();
updateSFXButton();


///////////////////////////////////////////////
/////////////// END GAME OVER /////////////////
///////////////////////////////////////////////


// Preload sprite kucing agar tidak berkedip/hilang saat animasi berubah di hosting online
(function preloadCatSprites() {
    const spriteGroups = [
        { folder: '01_Idle', prefix: 'Cat_Idle_', count: 12 },
        { folder: '02_Run', prefix: 'Cat_Run_', count: 10 },
        { folder: '03_Jump/01_Up', prefix: 'Cat_JumpUp_', count: 5 },
        { folder: '03_Jump/02_Fall', prefix: 'Cat_JumpFall_', count: 5 },
        { folder: '05_Dead', prefix: 'Cat_Dead_', count: 8 }
    ];
    spriteGroups.forEach(group => {
        for (let i = 0; i < group.count; i++) {
            const num = String(i).padStart(3, '0');
            const img = new Image();
            img.src = `models/TINY_CAT_SPRITE/${group.folder}/${group.prefix}${num}.png`;
        }
    });
})();
