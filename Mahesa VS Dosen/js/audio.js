///////////////////////////////////////////////
////////////////// AUDIO.JS ///////////////////
///////////////////////////////////////////////
// audio.js - SFX + BGM
//  * Jika dijalankan lewat server (Live Server / http): SFX pakai WebAudio
//    (tanpa delay, paling enak di HP).
//  * Jika index.html dibuka langsung (file://): otomatis pakai HTMLAudio.
//  * Browser memblokir suara sebelum ada klik/tap -> Sound.unlock() dipanggil
//    saat pemain menekan PLAY.
const Sound = {
    SFX: {
        jump: 'sfx_jump.wav', double_jump: 'sfx_double_jump.wav', slide: 'sfx_slide.wav',
        land: 'sfx_land.wav', click: 'sfx_click.wav', coin: 'sfx_coin.wav',
        powerup: 'sfx_powerup.wav', catch: 'sfx_catch.wav', hit: 'sfx_hit.wav',
        boss_hit: 'sfx_boss_hit.wav', throw: 'sfx_throw.wav', warning: 'sfx_warning.wav',
        shuttle: 'sfx_shuttle_engine.wav', plane: 'sfx_plane_propeller.mp3',
        meow: 'sfx_meow.wav', monkey: 'sfx_monkey.wav', lose: 'sfx_lose.mp3', graduate: 'sfx_graduate.wav',
    },
    BGM: { normal: 'bgm_normal.mp3', boss: 'bgm_boss.mp3', home: 'bgm_home.mp3' },
    VOL: { jump: 0.8, double_jump: 0.8, slide: 0.7, land: 0.6, click: 0.7, coin: 0.6, powerup: 0.8,
                  catch: 0.8, hit: 1, boss_hit: 1, throw: 0.8, warning: 0.9, shuttle: 0.5, plane: 0.5, meow: 0.5, monkey: 0.5, lose: 1, graduate: 1 },

    PATH: 'assets/audio/',
    muted: false, musicOff: false, sfxOff: false, sfxVol: 0.85, musicVol: 0.5, duckMul: 1, duckTarget: 1,
    ctx: null, buffers: {}, pools: {}, loops: {}, bgm: {}, cur: null, unlocked: false, failed: [],
    mode: 'html', _last: {},

    init() {
        this.muted = !!Store.data.muted;
        this.musicOff = Store.data.settings.music === false; this.sfxOff = Store.data.settings.sfx === false;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (location.protocol !== 'file:' && AC) {
            this.mode = 'webaudio';
            try { this.ctx = new AC(); } catch (e) { this.mode = 'html'; }
        }
        for (const [k, f] of Object.entries(this.SFX)) this._loadSfx(k, this.PATH + f);
        for (const [k, f] of Object.entries(this.BGM)) {
            const a = new Audio(this.PATH + f);
            a.loop = true; a.preload = 'auto'; a.volume = 0; a.muted = this.muted || this.musicOff;
            a.addEventListener('error', () => this.failed.push(f));
            this.bgm[k] = { el: a, vol: 0, target: 0 };
        }
    },

    _loadSfx(key, src) {
        const makePool = () => {
            const pool = [];
            for (let i = 0; i < 4; i++) {
                const a = new Audio(src); a.preload = 'auto';
                a.addEventListener('error', () => { if (i === 0) this.failed.push(src); });
                pool.push(a);
            }
            this.pools[key] = { items: pool, i: 0 };
        };
        if (this.mode !== 'webaudio') return makePool();
        fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
            .then(b => new Promise((res, rej) => this.ctx.decodeAudioData(b, res, rej)))
            .then(buf => { this.buffers[key] = buf; })
            .catch(() => makePool());
    },

    unlock() {
        // Dipanggil berulang pada setiap interaksi pemain sampai musik benar-benar terputar
        this.unlocked = true;
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
        if (this.cur) this._startBgm(this.cur);
    },

    // Mainkan efek suara. opts: vol, rate.
    play(name, opts = {}) {
        if (this.muted || this.sfxOff || !this.unlocked) return;
        const now = performance.now();
        if (now - (this._last[name] || 0) < 35) return;   // cegah menumpuk
        this._last[name] = now;
        const vol = Math.min(1, this.sfxVol * (this.VOL[name] || 1) * (opts.vol || 1));
        if (this.buffers[name]) {
            const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
            src.buffer = this.buffers[name]; src.playbackRate.value = opts.rate || 1;
            g.gain.value = vol; src.connect(g); g.connect(this.ctx.destination); src.start();
        } else if (this.pools[name]) {
            const p = this.pools[name], a = p.items[p.i++ % p.items.length];
            try { a.currentTime = 0; } catch (e) { }
            a.volume = vol; a.playbackRate = opts.rate || 1;
            a.play().catch(() => { });
        }
    },

    // Musik latar. Pindah lagu dengan crossfade halus.
    music(name) {
        if (this.cur === name) return;
        this.cur = name;
        for (const [k, b] of Object.entries(this.bgm)) b.target = (k === name) ? 1 : 0;
        if (name) this._startBgm(name);   // coba langsung (autoplay); jika diblokir browser, diputar saat klik pertama
    },
    _startBgm(name) {
        const b = this.bgm[name]; if (!b) return;
        if (b.el.paused) { b.el.play().catch(() => { }); }
    },
    stopMusic() { this.cur = null; for (const b of Object.values(this.bgm)) b.target = 0; },

    // Kecilkan musik (saat pause / game over).
    duck(on) { this.duckTarget = on ? 0.25 : 1; },

    // Suara berulang (mesin shuttle, baling-baling pesawat).
    loop(name, vol = 0.3) {
        this.stopLoop(name);
        const f = this.SFX[name]; if (!f || !this.unlocked) return;
        const a = new Audio(this.PATH + f);
        a.loop = true; a._base = Math.min(1, vol * this.sfxVol); a.volume = a._base; a.muted = this.muted || this.sfxOff;
        a.play().catch(() => { });
        this.loops[name] = a;
    },
    stopLoop(name) { const a = this.loops[name]; if (a) { a.pause(); delete this.loops[name]; } },
    stopLoops() { Object.keys(this.loops).forEach(n => this.stopLoop(n)); },

    setMuted(m) {
        this.muted = m; Store.data.muted = m; Store.save();
        this.applyMute();
    },
    applyMute() {
        for (const b of Object.values(this.bgm)) b.el.muted = this.muted || this.musicOff;
        for (const a of Object.values(this.loops)) a.muted = this.muted || this.sfxOff;
    },
    // Pengaturan terpisah musik / efek suara (menu Settings)
    setMusic(on) { this.musicOff = !on; Store.data.settings.music = on; Store.save(); this.applyMute(); },
    setSfx(on) { this.sfxOff = !on; Store.data.settings.sfx = on; Store.save(); this.applyMute(); if (on) this.play('click'); },
    toggleMute() { this.setMuted(!this.muted); return this.muted; },

    // Dipanggil tiap frame: crossfade + ducking.
    update(dt) {
        this.duckMul += (this.duckTarget - this.duckMul) * Math.min(1, dt * 6);
        for (const b of Object.values(this.bgm)) {
            const step = dt / 0.7;
            if (b.vol < b.target) b.vol = Math.min(b.target, b.vol + step);
            else if (b.vol > b.target) b.vol = Math.max(b.target, b.vol - step);
            b.el.volume = Math.max(0, Math.min(1, b.vol * this.musicVol * this.duckMul));
            if (b.vol === 0 && b.target === 0 && !b.el.paused) b.el.pause();
        }
        for (const a of Object.values(this.loops)) a.volume = Math.max(0, Math.min(1, a._base * this.duckMul));
    },
};
