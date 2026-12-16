(() => {
    'use strict';

    // ---------- Elemen ----------
    const $ = (id) => document.getElementById(id);
    const board = $('board');
    const area = $('area');
    const dino = $('dino');
    const chaserDog = $('chaser-dog');
    const fence = $('fence');
    const hillsFar = $('hills-far');
    const hillsNear = $('hills-near');
    const barn = $('barn');
    const scoreEl = $('score');
    const coinEl = $('coin');
    const bestEl = $('best');
    const finalScoreEl = $('final_score');
    const finalCoinEl = $('final_coin');
    const newRecordEl = $('new-record');
    const startScreen = $('start-screen');
    const pauseScreen = $('pause-screen');
    const gameOverScreen = $('game-over');
    const btnPause = $('btn-pause');
    const btnSound = $('btn-sound');
    const normalEyes = document.querySelector('.normal-eyes');
    const deadEyes = document.querySelector('.dead-eyes');

    // ---------- State ----------
    const READY = 0, PLAY = 1, OVER = 2, PAUSE = 3;
    let state = READY;
    let prevState = READY;

    let s = 1;               // skala layar
    let W = 800;             // lebar papan
    let dinoLeft = 100, dinoW = 80, dinoH = 72;

    let y = 0, vy = 0;       // tinggi & kecepatan vertikal (px)
    let grounded = true;

    let distance = 0, coins = 0, meters = 0;
    let spawnTimer = 1;
    let entities = [];
    let overAt = 0;

    let fenceX = 0, farX = 0, nearX = 0, barnX = 0;

    // Fisika dasar (dikali skala s)
    const JUMP_HEIGHT = 165;     // px puncak lompatan pada s = 1
    const GRAVITY = 2600;        // px/s^2 pada s = 1
    const BASE_SPEED = 340;      // px/s pada s = 1

    // ---------- Penyimpanan rekor (aman bila diblokir) ----------
    let best = 0;
    let muted = false;
    try {
        best = parseInt(localStorage.getItem('shaun-best') || '0', 10) || 0;
        muted = localStorage.getItem('shaun-muted') === '1';
    } catch (e) { /* abaikan */ }
    if (bestEl) bestEl.textContent = best;
    if (btnSound) btnSound.classList.toggle('muted', muted);

    // ---------- Suara (diaktifkan saat interaksi pertama) ----------
    let audioCtx = null;
    function ensureAudio() {
        if (audioCtx) {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            return;
        }
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) { audioCtx = null; }
    }

    function playSound(type) {
        if (muted || !audioCtx) return;
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const now = audioCtx.currentTime;

        if (type === 'jump') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(280, now);
            osc.frequency.exponentialRampToValueAtTime(560, now + 0.15);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
            osc.start(now); osc.stop(now + 0.15);
        } else if (type === 'coin') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.setValueAtTime(1174, now + 0.07);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
            osc.start(now); osc.stop(now + 0.2);
        } else if (type === 'hit') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(180, now);
            osc.frequency.exponentialRampToValueAtTime(60, now + 0.3);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now); osc.stop(now + 0.3);
        }
    }

    function vibrate(ms) {
        try { if (!muted && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* abaikan */ }
    }

    // ---------- Ukuran layar ----------
    function resize() {
        const w = board.clientWidth;
        const h = board.clientHeight;
        W = w;
        s = Math.max(0.6, Math.min(1.3, Math.min(h / 520, w / 600)));
        board.style.setProperty('--s', s.toFixed(3));
        dinoLeft = dino.offsetLeft;
        dinoW = dino.offsetWidth;
        dinoH = dino.offsetHeight;
        if (barnX === 0 && barn) barnX = W * 0.62;
    }
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 150));

    // ---------- Aksi ----------
    function jump() {
        if (state !== PLAY || !grounded) return;
        const v0 = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT) * s;
        vy = v0;
        grounded = false;
        playSound('jump');
    }

    function action() {
        ensureAudio();
        if (state === PLAY) {
            jump();
        } else if (state === READY) {
            startGame();
        } else if (state === OVER && performance.now() - overAt > 500) {
            startGame();
        }
    }

    // Pointer (mouse + sentuh) — satu pintu untuk semua perangkat
    board.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        e.preventDefault();
        action();
    });

    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') {
            e.preventDefault();
            if (!e.repeat) {
                if (state === PAUSE) togglePause(); else action();
            }
        } else if (e.code === 'KeyP' || e.code === 'Escape') {
            togglePause();
        } else if (e.code === 'KeyM') {
            toggleMute();
        }
    });

    // Cegah gestur bawaan browser (scroll, zoom, pull-to-refresh)
    ['touchmove', 'gesturestart'].forEach((t) =>
        document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
    document.addEventListener('contextmenu', (e) => e.preventDefault());

    if ($('btn-start')) $('btn-start').addEventListener('click', () => { ensureAudio(); startGame(); });
    if ($('retry-button')) $('retry-button').addEventListener('click', () => { ensureAudio(); startGame(); });
    if ($('btn-resume')) $('btn-resume').addEventListener('click', () => togglePause());
    if (btnPause) btnPause.addEventListener('click', () => togglePause());
    if (btnSound) btnSound.addEventListener('click', () => { ensureAudio(); toggleMute(); });

    function toggleMute() {
        muted = !muted;
        if (btnSound) btnSound.classList.toggle('muted', muted);
        try { localStorage.setItem('shaun-muted', muted ? '1' : '0'); } catch (e) { /* abaikan */ }
    }

    function togglePause() {
        if (state === PLAY) {
            prevState = state;
            state = PAUSE;
            if (pauseScreen) pauseScreen.classList.add('show');
            if (chaserDog) chaserDog.classList.remove('chasing');
        } else if (state === PAUSE) {
            state = prevState;
            if (pauseScreen) pauseScreen.classList.remove('show');
            if (chaserDog && (state === PLAY || state === READY)) {
                chaserDog.classList.add('chasing');
            }
        }
    }

    // Otomatis jeda saat tab/aplikasi disembunyikan
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && state === PLAY) togglePause();
    });
    window.addEventListener('blur', () => { if (state === PLAY) togglePause(); });

    // ---------- Spawn ----------
    function addEntity(el, x, bottom, isCoin) {
        el.style.bottom = bottom + 'px';
        el.style.transform = `translate3d(${x}px,0,0)`;
        area.appendChild(el);
        entities.push({
            el, x, b: bottom, isCoin,
            w: el.offsetWidth, h: el.offsetHeight
        });
    }

    function spawn() {
        const x0 = W + 40 * s;
        if (Math.random() < 0.38) {
            // Barisan koin (1-3)
            const n = 1 + Math.floor(Math.random() * 3);
            const bottom = (Math.random() < 0.5 ? 85 : 135) * s;
            for (let i = 0; i < n; i++) {
                const el = document.createElement('div');
                el.className = 'coin-item';
                addEntity(el, x0 + i * 44 * s, bottom, true);
            }
        } else {
            const el = document.createElement('div');
            const r = Math.random();
            if (r < 0.4) {
                el.className = 'obstacle hay-bale';
                addEntity(el, x0, 0, false);
            } else if (r < 0.72) {
                el.className = 'obstacle milk-can';
                addEntity(el, x0, 0, false);
            } else {
                // Rintangan lubang di permukaan tanah
                el.className = 'obstacle pit-hole';
                addEntity(el, x0, -6 * s, false);
            }
        }
    }

    function clearEntities() {
        entities.forEach((e) => e.el.remove());
        entities = [];
        area.querySelectorAll('.coin-popup').forEach((p) => p.remove());
    }

    function coinPopup(x, bottom) {
        const p = document.createElement('div');
        p.className = 'coin-popup';
        p.textContent = '+1';
        p.style.left = x + 'px';
        p.style.bottom = bottom + 'px';
        area.appendChild(p);
        p.addEventListener('animationend', () => p.remove());
    }

    // ---------- Alur permainan ----------
    function startGame() {
        state = PLAY;
        distance = 0; coins = 0; meters = 0;
        y = 0; vy = 0; grounded = true;
        spawnTimer = 1.1;
        scoreEl.textContent = '0';
        coinEl.textContent = '0';

        if (startScreen) startScreen.classList.remove('show');
        if (gameOverScreen) gameOverScreen.classList.remove('show');
        if (pauseScreen) pauseScreen.classList.remove('show');
        board.classList.remove('is-over', 'game-over-bg');
        dino.classList.remove('dead-shaun');
        dino.classList.add('running');
        if (chaserDog) {
            chaserDog.classList.remove('caught');
            chaserDog.classList.add('chasing');
        }
        if (normalEyes) normalEyes.style.display = 'block';
        if (deadEyes) deadEyes.style.display = 'none';
        clearEntities();
        applyDino();
    }

    function endGame() {
        state = OVER;
        overAt = performance.now();
        playSound('hit');
        vibrate(90);

        board.classList.add('is-over', 'game-over-bg');
        dino.classList.remove('running', 'airborne');
        dino.classList.add('dead-shaun');
        if (chaserDog) {
            chaserDog.classList.remove('chasing');
            chaserDog.classList.add('caught');
        }
        ['--y', '--sx', '--sy', '--rot'].forEach((v) => dino.style.removeProperty(v));
        if (normalEyes) normalEyes.style.display = 'none';
        if (deadEyes) deadEyes.style.display = 'block';

        const isRecord = meters > best;
        if (isRecord) {
            best = meters;
            if (bestEl) bestEl.textContent = best;
            try { localStorage.setItem('shaun-best', String(best)); } catch (e) { /* abaikan */ }
        }
        if (newRecordEl) newRecordEl.classList.toggle('show', isRecord && meters > 0);
        if (finalScoreEl) finalScoreEl.textContent = meters;
        if (finalCoinEl) finalCoinEl.textContent = coins;
        setTimeout(() => {
            if (state === OVER && gameOverScreen) gameOverScreen.classList.add('show');
        }, 350);
    }

    // ---------- Render karakter ----------
    function applyDino() {
        dino.style.setProperty('--y', y.toFixed(1));
        if (state === PLAY && !grounded) {
            const v0 = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT) * s;
            const k = Math.max(-1, Math.min(1, vy / v0));
            const sy = 1 + k * 0.1;
            dino.style.setProperty('--sy', sy.toFixed(3));
            dino.style.setProperty('--sx', (1 / sy).toFixed(3));
            dino.style.setProperty('--rot', (-k * 8).toFixed(1) + 'deg');
            dino.classList.add('airborne');
        } else if (state !== OVER) {
            dino.style.setProperty('--sy', '1');
            dino.style.setProperty('--sx', '1');
            dino.style.setProperty('--rot', '0deg');
            dino.classList.remove('airborne');
        }
    }

    // ---------- Loop utama (requestAnimationFrame + delta time) ----------
    let last = performance.now();

    function update(dt) {
        // Kecepatan latar
        let speed;
        if (state === PLAY) {
            speed = (BASE_SPEED + Math.min(meters * 0.8, 360)) * s;
        } else if (state === READY) {
            speed = 140 * s;
        } else {
            speed = 0;
        }

        // Parallax
        if (speed > 0) {
            const dx = speed * dt;
            fenceX = (fenceX - dx) % (65 * s);
            if (fence) fence.style.backgroundPositionX = fenceX.toFixed(1) + 'px';

            if (hillsFar) {
                farX = (farX - dx * 0.12) % (700 * s);
                hillsFar.style.backgroundPositionX = farX.toFixed(1) + 'px';
            }
            if (hillsNear) {
                nearX = (nearX - dx * 0.3) % (520 * s);
                hillsNear.style.backgroundPositionX = nearX.toFixed(1) + 'px';
            }
            if (barn) {
                barnX -= dx * 0.3;
                const bw = 140 * s;
                if (barnX < -bw) barnX = W + bw * (0.5 + Math.random());
                barn.style.transform = `translate3d(${barnX.toFixed(1)}px,0,0)`;
            }
        }

        if (state !== PLAY) return;

        // Skor
        distance += speed * dt;
        const m = Math.floor(distance / (35 * s));
        if (m !== meters) {
            meters = m;
            scoreEl.textContent = m;
        }

        // Fisika lompat
        if (!grounded) {
            vy -= GRAVITY * s * dt;
            y += vy * dt;
            if (y <= 0) {
                y = 0; vy = 0; grounded = true;
            }
        }
        applyDino();

        // Spawn
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            spawn();
            spawnTimer = 0.95 + Math.random() * 0.75;
        }

        // Hitbox karakter (koordinat dunia: x dari kiri, bawah dari garis tanah)
        const dl = dinoLeft + dinoW * 0.24;
        const dr = dinoLeft + dinoW * 0.78;
        const db = y + dinoH * 0.08;
        const dt_ = y + dinoH * 0.82;

        for (let i = entities.length - 1; i >= 0; i--) {
            const e = entities[i];
            e.x -= speed * dt;
            e.el.style.transform = `translate3d(${e.x.toFixed(1)}px,0,0)`;

            const isPit = e.el.classList.contains('pit-hole');
            const pad = e.isCoin ? -4 * s : 5 * s; // koin: area ambil lebih luas, rintangan: lebih ramah

            // Lubang hanya mengenai Shaun jika ia berada di atas lubang dan tidak melompat tinggi
            const hit = isPit
                ? (dr > e.x + 12 * s && dl < e.x + e.w - 12 * s && (grounded || y <= 8 * s))
                : (dr > e.x + pad && dl < e.x + e.w - pad &&
                   dt_ > e.b + pad && db < e.b + e.h - pad);

            if (hit) {
                if (e.isCoin) {
                    coins++;
                    coinEl.textContent = coins;
                    playSound('coin');
                    coinPopup(e.x, e.b + e.h + 6 * s);
                    e.el.remove();
                    entities.splice(i, 1);
                    continue;
                }
                endGame();
                return;
            }

            if (e.x < -100 * s) {
                e.el.remove();
                entities.splice(i, 1);
            }
        }
    }

    function frame(t) {
        requestAnimationFrame(frame);
        let dt = (t - last) / 1000;
        last = t;
        if (dt > 0.05) dt = 0.05; // hindari lompatan besar setelah tab lama tidak aktif
        if (state === PAUSE) return;
        update(dt);
    }

    // ---------- Mulai ----------
    resize();
    dino.classList.add('running'); // Shaun berlari di layar judul
    if (chaserDog) chaserDog.classList.add('chasing');
    applyDino();
    requestAnimationFrame((t) => { last = t; frame(t); });
})();