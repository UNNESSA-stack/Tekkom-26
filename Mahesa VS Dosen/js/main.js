///////////////////////////////////////////////
/////////////////// MAIN.JS ///////////////////
///////////////////////////////////////////////
// main.js - Game loop utama, state machine, resize, dan boot
//
// State: LOADING -> SPLASH -> MENU (+SETTINGS/CHALLENGES/STATS/SHOP/HELP) -> -> COUNTDOWN -> RUNNING <-> PAUSED
//                                           \-> GAMEOVER -> (retry) COUNTDOWN
(function () {
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d', { alpha: false });
    let S = 1;   // skala resolusi internal (1 = 1280x720, 2 = tajam di layar retina)

    ///////////////////////////////////////////////
    /////////////////// RESIZE ////////////////////
    ///////////////////////////////////////////////
    let rebuildTimer = null;
    function resize() {
        const dpr = window.devicePixelRatio || 1;
        const cssW = canvas.clientWidth || window.innerWidth;
        const coarse = window.matchMedia && matchMedia('(pointer:coarse)').matches;
        const cap = coarse ? 1.5 : 2;                    // HP: batasi supaya tetap 60 FPS
        const ns = Math.max(0.75, Math.min(cap, cssW * dpr / CONFIG.W));
        const w = Math.round(CONFIG.W * ns), h = Math.round(CONFIG.H * ns);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        const changed = Math.abs(ns - S) > 0.04;
        S = ns;
        if (Game.assetsReady && (changed || !Object.keys(Layers.tiles).length)) {
            clearTimeout(rebuildTimer);
            rebuildTimer = setTimeout(() => Layers.rebuild(S), 120);   // debounce saat window ditarik
        }
    }

    function toLogical(e) {
        const r = canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left) / r.width * CONFIG.W, y: (e.clientY - r.top) / r.height * CONFIG.H };
    }

    ///////////////////////////////////////////////
    ///////////////// END RESIZE //////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////////// GAME /////////////////////
    ///////////////////////////////////////////////
    const Game = {
        state: 'LOADING',
        assetsReady: false,
        progress: 0,
        player: new Player(),
        score: 0,        // meter
        coins: 0,
        speed: 0,        // px/detik
        dist: 0,         // total jarak scroll dunia (px) -> dipakai parallax
        t: 0,            // waktu berjalan (untuk animasi UI)
        cdT: 0,          // timer countdown
        goT: 0,          // timer teks "LARI!"
        goTimer: 0,      // timer layar game over
        newBest: false,
        prevState: 'RUNNING',
        shakeT: 0, shakeDur: 0.001, shakeMag: 0,
        hitStop: 0,      // jeda sesaat saat tabrakan (terasa lebih "nendang")
        coinPulse: 0,    // animasi angka koin di HUD
        banked: false,   // koin & rekor run ini sudah disimpan?
        hintObj: null,   // petunjuk singkat untuk pemain baru
        helpPage: 0, helpFirst: false, toastObj: null,
        semester: 1,     // 1 semester = 500 m; 8 semester = lulus
        graduated: false,
        bn: null,        // banner tengah layar (teks besar sesaat)
        debug: false,
        fps: 60,

        // kecepatan target sesuai rumus GDD (px/detik)
        // Kecepatan dunia (px/detik) pada skor tertentu - rumus GDD
        speedAt(score) {
            const bonus = Math.min(Math.floor(score / 100) * CONFIG.V_STEP, CONFIG.V_BONUS_MAX);
            return (CONFIG.V_BASE + bonus) * CONFIG.FPS_REF;
        },
        targetSpeed() {
            if (Boss.active) return Boss.speedLock();           // kecepatan lari dikunci stabil saat boss fight
            return this.speedAt(this.score);
        },

        // Tampilkan petunjuk singkat SEKALI seumur profil. Return true kalau sudah/ sedang ditampilkan.
        hint(id, text) {
            if (Store.data.hints[id]) return true;
            if (this.hintObj || this.bn) return false;
            this.hintObj = { text, t: 0, dur: 3.8 };
            Store.data.hints[id] = true; Store.save();
            return true;
        },

    ///////////////////////////////////////////////
    ////////////////// END GAME ///////////////////
    ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        /////////////// PANDUAN BERMAIN ///////////////
        ///////////////////////////////////////////////
        requestStart() {
            if (this.state !== 'MENU') return;
            if (!Store.data.tutorialSeen) this.openHelp(true);   // pemain baru: tampilkan panduan dulu
            else this.start();
        },
        openHelp(first) { if (this.state !== 'MENU') return; this.state = 'HELP'; this.helpPage = 0; this.helpFirst = !!first; },
        toast(text) { this.toastObj = { text, t: 0, dur: 3.2 }; Sound.play('powerup', { vol: 0.4 }); },
        splash() { this.state = 'SPLASH'; this.speed = 0; Sound.music('home'); },
        // buka panel dari menu utama
        panel(st) { if (this.state === 'MENU') { this.state = st; UI.confirmReset = false; if (st === 'SHOP') UI.shopTab = 'char'; } },
        panelClose() { if (['SETTINGS', 'CHALLENGES', 'STATS', 'SHOP'].includes(this.state)) { this.state = 'MENU'; UI.confirmReset = false; } },
        helpAction(id) {
            const a = id.split(':')[1];
            if (a === 'prev') this.helpPage = Math.max(0, this.helpPage - 1);
            else if (a === 'next') { if (this.helpPage < UI.HELP_PAGES.length - 1) this.helpPage++; else this.helpDone(); }
            else if (a === 'done') this.helpDone();
        },
        helpDone() {
            if (this.state !== 'HELP') return;
            Store.data.tutorialSeen = true; Store.save();
            const first = this.helpFirst; this.helpFirst = false; this.state = 'MENU';
            if (first) this.start();
        },

        banner(text, color) { this.bn = { text, color: color || '#fff', t: 0, dur: 1.9 }; },

        shake(dur, mag) { if (!Store.data.settings.shake) return; this.shakeT = this.shakeDur = dur; this.shakeMag = mag; },

        resetWorld() {
            this.score = 0; this.coins = 0; this.newBest = false; this.goTimer = 0; this.goT = 0;
            this.semester = 1; this.graduated = false; this.bn = null; this.hintObj = null; this.banked = false;
            this.player.reset(); Particles.reset(); Obstacles.reset(); Boss.reset(); Power.reset(); Plane.reset(); Gun.reset();
            Sound.stopLoops();
        },

        ///////////////////////////////////////////////
        ///////////// END PANDUAN BERMAIN /////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        /////////////// TRANSISI STATE ////////////////
        ///////////////////////////////////////////////
        menu() {
            if (this.state === 'PAUSED') this.bank();             // keluar lewat pause: koin & rekor tetap tersimpan
            this.resetWorld();
            this.state = 'MENU'; UI.menuT = 0; Missions.ensureToday();
            this.speed = 0;
            Sound.unlock(); Sound.music('home'); Sound.duck(false);
        },
        start() {
            Sound.unlock();
            Layers.startC = Layers.clockC(); this.resetWorld(); Store.data.stats.runs++; Missions.event('runs', 1);
            this.state = 'COUNTDOWN'; this.cdT = 0;
            this.speed = Math.min(this.speed, 170);
            Sound.music('normal'); Sound.duck(false);
        },
        retry() { this.start(); },
        pause() {
            if (this.state !== 'RUNNING' && this.state !== 'COUNTDOWN') return;
            this.prevState = this.state; this.state = 'PAUSED'; Sound.duck(true);
            this.player.jumpRelease(); this.player.slideRelease(); Plane.thrust = false; Plane.dive = false;
        },
        resume() { if (this.state === 'PAUSED') { this.state = this.prevState; Sound.duck(false); } },
        gameOver() {
            if (this.state !== 'RUNNING') return;
            const wasPlane = Plane.active;
            if (wasPlane) Plane.abort(this.player);          // pesawat meledak, karakter jatuh ke tanah
            this.state = 'GAMEOVER'; this.goTimer = 0;
            this.player.kill();
            Sound.stopLoops();
            Sound.play('hit'); Sound.duck(true); this.loseSfx = false;
            this.shake(0.45, 14);
            if (!wasPlane) {
                const h = Obstacles.lastHit;
                Particles.boom(h ? h.x : this.player.x + 8, h ? Math.min(CONFIG.GROUND_Y + 6, h.y + 40) : this.player.y + 6);
            }
            this.hitStop = 0.07;
            this.newBest = this.score > Store.data.best;
            this.bank();
        },

        // Simpan rekor & koin ke LocalStorage (sekali per run)
        bank() {
            if (this.banked) return; this.banked = true;
            if (this.score > Store.data.best) Store.data.best = Math.floor(this.score);
            Store.data.coins += this.coins;
            const S = Store.data.stats; S.dist += Math.floor(this.score); S.coins += this.coins; S.bestCoins = Math.max(S.bestCoins, this.coins);
            Missions.event('run_dist', this.score); Missions.event('run_sem', this.semester);
            Store.save();
        },

        ///////////////////////////////////////////////
        ///////////// END TRANSISI STATE //////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        //////////////// SHOP / PANEL /////////////////
        ///////////////////////////////////////////////
        shop() { this.panel('SHOP'); },
        shopBack() { this.panelClose(); },
        shopAction(id) {
            const [kind, key] = id.split(':'), D = Store.data;
            if (kind === 'buy') {
                const lv = D.powerLevels[key] || 1;
                if (lv >= CONFIG.UPGRADE_MAX) return;
                const cost = CONFIG.UPGRADE_COST[lv - 1];
                if (D.coins < cost) { Sound.play('hit', { vol: 0.3 }); return; }
                D.coins -= cost; D.powerLevels[key] = lv + 1; Store.save(); Sound.play('powerup');
            } else if (kind === 'char') {
                const had = Chars.owned(key);
                if (Chars.buy(key)) { if (!had) Sound.play('powerup'); } else Sound.play('hit', { vol: 0.3 });
            } else if (kind === 'tab') UI.shopTab = key;
            else if (kind === 'claim') { if (Missions.claim(+key)) Sound.play('powerup'); }
            else if (kind === 'set') {
                const S = D.settings;
                if (key === 'reset') UI.confirmReset = true;
                else if (key === 'resetno') UI.confirmReset = false;
                else if (key === 'resetyes') { Store.reset(); location.reload(); }
                else { S[key] = !S[key]; Store.save(); if (key === 'music') Sound.setMusic(S.music); if (key === 'sfx') Sound.setSfx(S.sfx); }
            }
        },

        ///////////////////////////////////////////////
        ////////////// END SHOP / PANEL ///////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        /////////////////// UPDATE ////////////////////
        ///////////////////////////////////////////////
        update(dt) {
            const st = this.state;
            if (st === 'LOADING' || st === 'PAUSED') return;
            if (this.shakeT > 0) this.shakeT -= dt;
            if (this.coinPulse > 0) this.coinPulse -= dt;
            if (this.toastObj) { this.toastObj.t += dt; if (this.toastObj.t > this.toastObj.dur) this.toastObj = null; }
            if (this.bn) { this.bn.t += dt; if (this.bn.t > this.bn.dur) this.bn = null; }
            if (this.hintObj) { this.hintObj.t += dt; if (this.hintObj.t > this.hintObj.dur) this.hintObj = null; }
            if (this.hitStop > 0) { this.hitStop -= dt; return; }

            if (st === 'SPLASH' || st === 'MENU' || st === 'SHOP' || st === 'HELP' || st === 'SETTINGS' || st === 'CHALLENGES' || st === 'STATS') {
                this.speed = 0;                           // latar diam di semua layar menu (tidak ada debu/angin)
                Particles.reset();
            } else if (st === 'COUNTDOWN') {
                this.cdT += dt;
                this.speed += (this.targetSpeed() - this.speed) * Math.min(1, dt * 2.2);
                this.dist += this.speed * dt;
                this.player.update(dt, this.speed);
                if (this.cdT >= 2.1) { this.state = 'RUNNING'; this.goT = 0; }
            } else if (st === 'RUNNING') {
                this.goT += dt;
                this.speed += (this.targetSpeed() - this.speed) * Math.min(1, dt * 3);
                this.dist += this.speed * dt;
                this.score += this.speed * dt / CONFIG.METER_PX;
                Store.data.stats.playSec += dt;

                // tema: tiap 500 m = naik 1 semester; 4000 m = lulus Sarjana
                const sem = Math.min(CONFIG.SEMESTERS, Math.floor(this.score / CONFIG.SEMESTER_M) + 1);
                if (sem > this.semester) { this.semester = sem; this.banner('SEMESTER ' + sem, '#ffffff'); Sound.play('powerup', { vol: 0.5, rate: 1.25 }); }
                if (!this.graduated && this.score >= CONFIG.SEMESTER_M * CONFIG.SEMESTERS) {
                    this.graduated = true; this.banner('SELAMAT! KAMU LULUS SARJANA!', '#ffd84a'); Sound.play('powerup');
                }

                if (Plane.active) {
                    Plane.update(dt, this.speed, this.player);
                } else {
                    this.player.update(dt, this.speed);
                    Obstacles.update(dt, this.speed, this.player, { spawn: true, score: this.score, magnet: Power.magnetT > 0 });
                    if (Obstacles.touchRamp(this.player)) Plane.start(this.player);
                    else if (Obstacles.collides(this.player)) {
                        const o = Obstacles.lastHitObj;
                        if (Power.onHit(this.player)) Obstacles.destroy(o);   // diserap perisai / shuttle
                        else this.gameOver();
                    } else if (Boss.collides(this.player)) {
                        const p = Boss.lastHitObj;
                        if (Power.onHit(this.player)) Boss.destroy(p);
                        else this.gameOver();
                    }
                }
                Power.update(dt, this.player);
                Gun.update(dt, this.player);
                Boss.update(dt, this.speed, this.player);
            } else if (st === 'GAMEOVER') {
                this.goTimer += dt;
                if (!this.loseSfx && this.goTimer > 0.3) { this.loseSfx = true; Sound.play(this.graduated ? 'graduate' : 'lose'); }   // suara kalah
                this.speed *= Math.pow(0.004, dt);          // rem halus sampai berhenti
                if (this.speed < 3) this.speed = 0;
                this.dist += this.speed * dt;
                if (Boss.active) { Boss.zoomK = Math.max(0, Boss.zoomK - dt * 0.8); Boss.dimK = Math.max(0, Boss.dimK - dt * 0.6); }
                this.player.update(dt, this.speed);
                Obstacles.update(dt, this.speed, this.player, { spawn: false });   // rintangan ikut melambat
            }
            Particles.update(dt, this.speed);
        },

        ///////////////////////////////////////////////
        ///////////////// END UPDATE //////////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        //////////////////// DRAW /////////////////////
        ///////////////////////////////////////////////
        draw() {
            ctx.setTransform(S, 0, 0, S, 0, 0);
            ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
            UI.beginFrame();

            if (this.state === 'LOADING') { UI.drawLoading(ctx, this.progress); return; }

            ctx.save();
            if (this.shakeT > 0 && Store.data.settings.shake) {
                const m = this.shakeMag * (this.shakeT / this.shakeDur);
                ctx.translate((Math.random() * 2 - 1) * m, (Math.random() * 2 - 1) * m);
            }
            if (Boss.zoomK > 0.001) {                                   // kamera zoom-in 120% saat boss fight (titik tumpu kiri-bawah)
                const z = 1 + (CONFIG.BOSS_ZOOM - 1) * Boss.zoomK;
                ctx.translate(160, 720); ctx.scale(z, z); ctx.translate(-160, -720);
            }
            Layers.setTime(this.dist, !['COUNTDOWN', 'RUNNING', 'PAUSED', 'GAMEOVER'].includes(this.state));
            Layers.draw(ctx, this.dist, this.t);
            if (Boss.dimK > 0.001) { ctx.fillStyle = 'rgba(14,6,34,' + (Boss.dimK * 0.62).toFixed(3) + ')'; ctx.fillRect(-400, -400, CONFIG.W + 800, CONFIG.H + 800); }   // latar meredup
            Particles.drawLines(ctx);
            Obstacles.draw(ctx);
            Power.draw(ctx);
            Boss.draw(ctx);
            if (Plane.active) Plane.draw(ctx); else if (!['SPLASH','MENU','SHOP','HELP','SETTINGS','CHALLENGES','STATS'].includes(this.state)) this.player.draw(ctx);
            if (this.state === 'RUNNING' || this.state === 'GAMEOVER') Gun.draw(ctx, this.player);
            Particles.draw(ctx);
            Layers.drawGrade(ctx);
            ctx.restore();

            switch (this.state) {
                case 'SPLASH': UI.drawSplash(ctx, this, this.t); break;
                case 'MENU': UI.drawMenu(ctx, this, this.t); break;
                case 'SETTINGS': UI.drawSettings(ctx, this, this.t); break;
                case 'CHALLENGES': UI.drawChallenges(ctx, this, this.t); break;
                case 'STATS': UI.drawStats(ctx, this, this.t); break;
                case 'COUNTDOWN': UI.drawHUD(ctx, this); UI.drawCountdown(ctx, this.cdT); break;
                case 'RUNNING': UI.drawHUD(ctx, this); UI.drawGo(ctx, this.goT); break;
                case 'PAUSED': UI.drawHUD(ctx, this); UI.drawPause(ctx); break;
                case 'GAMEOVER': UI.drawHUD(ctx, this); UI.drawGameOver(ctx, this); break;
                case 'SHOP': UI.drawShop(ctx, this, this.t); break;
                case 'HELP': UI.drawHelp(ctx, this, this.t); break;
            }
            UI.drawToast(ctx, this);
            if (this.debug) { Obstacles.drawDebug(ctx); if (Plane.active) Plane.drawDebug(ctx); UI.drawDebug(ctx, this, this.player); }
        },
    };
    window.Game = Game;   // supaya bisa dicoba di console browser (F12)

        ///////////////////////////////////////////////
        ////////////////// END DRAW ///////////////////
        ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////// INPUT -> GAME ////////////////
    ///////////////////////////////////////////////
    const playing = () => Game.state === 'RUNNING' || Game.state === 'COUNTDOWN';
    Input.on('jumpDown', () => { if (playing()) { if (Plane.active) Plane.thrust = true; else Game.player.jumpPress(); } });
    Input.on('jumpUp', () => { Plane.thrust = false; Game.player.jumpRelease(); });
    Input.on('slideDown', () => { if (playing()) { if (Plane.active) Plane.dive = true; else Game.player.slidePress(); } });
    Input.on('slideUp', () => { Plane.dive = false; Game.player.slideRelease(); });
    Input.on('shuttle', () => { if (Game.state === 'RUNNING') Power.summon(Game.player); });
    Input.on('cheat', n => {                       // hanya aktif kalau mode debug (F3) menyala
        if (!Game.debug || Game.state !== 'RUNNING') return;
        if (n === 1) Power.collect('helm', Game.player.x, Game.player.y - 80);
        if (n === 2) Power.collect('kopi', Game.player.x, Game.player.y - 80);
        if (n === 3) Power.collect('key', Game.player.x, Game.player.y - 80);
        if (n === 4 && !Plane.active) Plane.start(Game.player);
        if (n === 5) Game.score += 500;
        if (n === 6 && !Boss.active) Boss.nextAt = Game.score;     // panggil boss sekarang
    });
    Input.on('confirm', src => {
        if (src === 'pointer' && ['SPLASH', 'MENU', 'SETTINGS', 'CHALLENGES', 'STATS', 'SHOP', 'HELP'].includes(Game.state)) return;   // klik latar tidak boleh memulai game
        if (Game.state === 'SPLASH') Game.menu();
        else if (Game.state === 'MENU') Game.requestStart();
        else if (Game.state === 'HELP') Game.helpAction('help:next');
        else if (Game.state === 'PAUSED') Game.resume();
        else if (Game.state === 'GAMEOVER' && Game.goTimer > 0.5) Game.retry();
    });
    Input.on('pause', () => { if (Game.state === 'HELP') Game.helpDone(); else if (['SHOP', 'SETTINGS', 'CHALLENGES', 'STATS'].includes(Game.state)) Game.panelClose(); else if (Game.state === 'PAUSED') Game.resume(); else Game.pause(); });
    Input.on('mute', () => Sound.toggleMute());
    // Fullscreen: dipakai tombol LAYAR dan tombol F. iPhone tidak mendukung, jadi diberi petunjuk
    const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
    const fsCan = () => { const el = document.documentElement; return !!(el.requestFullscreen || el.webkitRequestFullscreen); };
    const toggleFS = () => {
        const el = document.documentElement;
        if (!fsCan()) { Game.toast('IPHONE: BAGIKAN > TAMBAH KE LAYAR UTAMA'); return; }
        if (!fsOn()) { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (r && r.catch) r.catch(() => { }); }
        else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    };
    // Di HP, sentuhan pertama otomatis masuk fullscreen (browser hanya mengizinkan lewat interaksi pemain)
    if ('ontouchstart' in window) addEventListener('touchend', () => { if (fsCan() && !fsOn()) toggleFS(); }, { once: true });
    Input.on('debug', () => { Game.debug = !Game.debug; });
    Input.on('crash', () => Game.gameOver());                       // tombol K: tes layar game over
    Input.on('restart', () => { if (['RUNNING', 'PAUSED', 'GAMEOVER'].includes(Game.state)) Game.retry(); });
    Input.on('menu', () => { if (Game.state === 'HELP') Game.helpDone(); else if (['SHOP', 'SETTINGS', 'CHALLENGES', 'STATS'].includes(Game.state)) Game.panelClose(); else if (['PAUSED', 'GAMEOVER'].includes(Game.state)) Game.menu(); });
    Input.on('fullscreen', toggleFS);

    Obstacles.onCoin = () => { Game.coins++; Game.coinPulse = 0.25; Missions.event('coins', 1); };

    UI.actions = {
        play: () => Game.requestStart(),
        pause: () => Game.pause(),
        mute: () => Sound.toggleMute(),
        resume: () => Game.resume(),
        retry: () => Game.retry(),
        shuttle: () => { if (Game.state === 'RUNNING') Power.summon(Game.player); },
        shop: () => { if (Game.state === 'GAMEOVER' || Game.state === 'PAUSED') Game.menu(); Game.shop(); },   // dari layar kalah / pause juga bisa ke SHOP
        menu: () => { if (Game.state === 'GAMEOVER' || Game.state === 'PAUSED') Game.menu(); },
        help: () => Game.openHelp(false),
        back: () => Game.shopBack(),
        splash_play: () => Game.menu(),
        settings: () => Game.panel('SETTINGS'),
        challenges: () => Game.panel('CHALLENGES'),
        stats: () => Game.panel('STATS'),
        close: () => { if (Game.state === 'HELP') Game.helpDone(); else Game.panelClose(); },
        fs: () => toggleFS(),
        char_prev: () => Chars.cycle(-1),
        char_next: () => Chars.cycle(1),
    };
    UI.onDynamic = id => { if (id.startsWith('help:')) Game.helpAction(id); else Game.shopAction(id); };

    // buka kunci audio pada interaksi pertama + auto-pause saat pindah tab
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'keydown', 'touchstart', 'touchend'].forEach(ev => addEventListener(ev, () => Sound.unlock(), { passive: true }));
    document.addEventListener('visibilitychange', () => { if (document.hidden) Game.pause(); });
    addEventListener('blur', () => Game.pause());
    addEventListener('resize', resize);
    addEventListener('orientationchange', () => setTimeout(resize, 200));

    ///////////////////////////////////////////////
    ////////////// END INPUT -> GAME //////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////////// LOOP /////////////////////
    ///////////////////////////////////////////////
    let last = performance.now(), fAcc = 0, fN = 0;
    function frame(now) {
        requestAnimationFrame(frame);
        let dt = (now - last) / 1000; last = now;
        if (dt > 0.1) dt = 0.1;                      // setelah balik dari tab lain
        fAcc += dt; fN++;
        if (fAcc >= 0.5) { Game.fps = fN / fAcc; fAcc = 0; fN = 0; }
        Game.t += dt;
        const steps = Math.max(1, Math.ceil(dt / (1 / 120)));   // sub-step supaya fisika stabil
        for (let i = 0; i < steps; i++) Game.update(dt / steps);
        Sound.update(dt);
        Game.draw();
    }

    ///////////////////////////////////////////////
    ////////////////// END LOOP ///////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////////// BOOT /////////////////////
    ///////////////////////////////////////////////
    async function boot() {
        Store.load();
        Sound.init();
        UI.init(canvas);
        Input.init(canvas, toLogical);
        resize();
        Sound.music('home');            // backsound langsung diputar sejak layar poster
        await Assets.loadPoster();      // poster dimuat lebih dulu
        requestAnimationFrame(frame);   // poster langsung tampil

        const fontReady = (document.fonts && document.fonts.load)
            ? Promise.race([document.fonts.load('16px "Press Start 2P"').catch(() => { }), new Promise(r => setTimeout(r, 2500))])
            : Promise.resolve();
        await Promise.all([Assets.load(p => { Game.progress = p; }), fontReady]);

        Game.assetsReady = true;
        Layers.rebuild(S);
        Sound.setMusic(Store.data.settings.music); Sound.setSfx(Store.data.settings.sfx);
        if (Assets.failed.length) console.warn('[Mahesa VS Dosen] Aset gagal dimuat:', Assets.failed);
        Game.splash();
    }
    boot();
})();

    ///////////////////////////////////////////////
    ////////////////// END BOOT ///////////////////
    ///////////////////////////////////////////////
