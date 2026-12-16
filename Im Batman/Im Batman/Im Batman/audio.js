'use strict';
/* =====================================================================
   audio.js  -  BACKGROUND MUSIC + SOUND EFFECT LOADER
   ---------------------------------------------------------------------
   CARA PAKAI:
   1. Taruh file audio Anda di folder  audio/  (di sebelah index.html).
   2. Isi nama file di AUDIO_CONFIG di bawah ini (format mp3 / ogg / wav).
   3. Selesai. Nama yang dikosongkan ('') atau file yang tidak ada akan
      otomatis memakai suara sintetis bawaan game (tidak error).

   Berjalan juga saat index.html dibuka langsung (file://), karena
   memakai elemen <audio>, bukan fetch().
   ===================================================================== */
window.AUDIO_CONFIG = {
  basePath: 'audio/',

  // Volume 0.0 - 1.0
  masterVolume: 1.0,
  musicVolume: 1.0,
  sfxVolume: 0.5,

  // ---------------- BACKGROUND MUSIC (otomatis loop) ----------------
  music: {
    menu:     'bgm_menu_game.mp3',      // layar judul / menu
    game:     'bgm_menu_game.mp3',      // saat bermain
    boss:     'sfx_joker.mp3',     // saat Joker muncul
    gameover: 'bgm_gameover.mp3'   // saat kalah (tidak di-loop)
  },
  musicLoop:      { menu: true, game: true, boss: true, gameover: false },
  musicFadeMs:    700,             // lama fade antar lagu
  resumeTracks:   ['game'],        // lagu yang dilanjutkan (bukan diulang dari awal) setelah boss

  // ---------------- SOUND EFFECTS ----------------
  // Kiri = nama event di game (jangan diubah), kanan = nama file Anda.
  sfx: {
    jump:        'sfx_jump.wav',
    land:        'sfx_land.mp3',
    slide:       'sfx_slide.wav',
    throw:       'sfx_batarang.wav',     // Batman lempar batarang
    hit:         'sfx_hit.wav',          // Batman kena / musuh kena
    boom:        'sfx_explosion.wav',
    pickup:      'sfx_coin.wav',
    power:       'sfx_powerup.wav',
    stumble:     'sfx_stumble.wav',
    alarm:       'sfx_alarm.wav',
    glide:       'sfx_glide.wav',
    zap:         'sfx_zap.wav',          // kabel listrik / amunisi habis
    gameover:    'sfx_gameover.mp3',
    laugh:       'sfx_joker.mp3',
    // --- Joker (baru) ---
    jRocket:     'sfx_joker_rocket.mp3',
    jBomb:       'sfx_joker_bomb.mp3',
    jCard:       'sfx_joker_card.mp3',
    jGas:        'sfx_joker_gas.mp3',
    jTeeth:      'sfx_joker_teeth.wav',
    jHeli:       'sfx_joker_heli.wav'
  },

  // (opsional) volume per efek, mengalikan sfxVolume. Contoh: { glide: 0.3 }
  sfxVolumes: { glide: 0.35, alarm: 0.6 },
  // (opsional) variasi nada acak supaya efek tidak terdengar monoton (0 = mati)
  pitchJitter: 0.06,
  // jumlah salinan per efek supaya bisa bunyi tumpang tindih
  poolSize: 4
};

(function () {
  const C = window.AUDIO_CONFIG;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  const GA = window.GameAudio = {
    unlocked: false, muted: false, paused: false,
    current: null,        // nama lagu yang sedang jalan
    want: null,           // lagu yang diminta (dimulai setelah ada interaksi pertama)
    tracks: {}, pools: {}, failed: {}, _timers: {},

    /** Dipanggil otomatis pada interaksi pertama (browser mewajibkan ini). */
    unlock() {
      if (this.unlocked) return;
      this.unlocked = true;
      if (this.want) this.music(this.want);
    },

    setMuted(m) {
      this.muted = !!m;
      for (const k in this.tracks) this.tracks[k].muted = this.muted;
    },

    /* ----------------------- MUSIC ----------------------- */
    _track(name) {
      if (this.tracks[name]) return this.tracks[name];
      const file = C.music && C.music[name];
      if (!file) return null;
      const a = new Audio(C.basePath + file);
      a.preload = 'auto';
      a.loop = C.musicLoop ? C.musicLoop[name] !== false : true;
      a.volume = 0;
      a.muted = this.muted;
      a.addEventListener('error', () => { this.failed['music:' + name] = true; });
      this.tracks[name] = a;
      return a;
    },
    _targetVol() { return clamp01(C.masterVolume * C.musicVolume); },
    _fade(a, to, ms, done) {
      clearInterval(a._fx);
      const from = a.volume, t0 = performance.now();
      a._fx = setInterval(() => {
        const u = ms <= 0 ? 1 : Math.min(1, (performance.now() - t0) / ms);
        a.volume = clamp01(from + (to - from) * u);
        if (u >= 1) { clearInterval(a._fx); if (done) done(); }
      }, 40);
    },

    /** Ganti lagu latar. Contoh: GameAudio.music('game') */
    music(name) {
      this.want = name;
      if (!this.unlocked) return;
      if (this.current === name && !this.paused) return;
      const prev = this.current && this.tracks[this.current];
      if (prev) this._fade(prev, 0, C.musicFadeMs, () => prev.pause());
      this.current = name; this.paused = false;
      const a = this._track(name);
      if (!a || this.failed['music:' + name]) return;      // tidak ada file -> hening
      const resume = (C.resumeTracks || []).includes(name) && !a.ended;
      if (!resume) { try { a.currentTime = 0; } catch (e) { /* ignore */ } }
      a.muted = this.muted;
      const p = a.play();
      if (p && p.catch) p.catch(() => { /* diblokir browser; akan dicoba lagi pada interaksi berikut */ this.unlocked = false; });
      this._fade(a, this._targetVol(), C.musicFadeMs);
    },
    stopMusic(ms) {
      const a = this.current && this.tracks[this.current];
      this.want = null; this.current = null;
      if (a) this._fade(a, 0, ms === undefined ? C.musicFadeMs : ms, () => a.pause());
    },
    pauseMusic() {
      const a = this.current && this.tracks[this.current];
      if (!a) return;
      this.paused = true;
      this._fade(a, 0, 150, () => a.pause());
    },
    resumeMusic() {
      const a = this.current && this.tracks[this.current];
      if (!a || !this.paused) return;
      this.paused = false;
      const p = a.play(); if (p && p.catch) p.catch(() => {});
      this._fade(a, this._targetVol(), 250);
    },

    /* ----------------------- SFX ----------------------- */
    _pool(name) {
      if (this.pools[name]) return this.pools[name];
      const file = C.sfx && C.sfx[name];
      if (!file) return null;
      const list = [];
      for (let i = 0; i < (C.poolSize || 4); i++) {
        const a = new Audio(C.basePath + file);
        a.preload = 'auto';
        a.addEventListener('error', () => { this.failed['sfx:' + name] = true; });
        list.push(a);
      }
      return (this.pools[name] = { list, i: 0 });
    },
    /** Mainkan efek dari file. Return true bila berhasil (false -> pakai suara sintetis). */
    sfx(name) {
      if (this.muted) return !!(C.sfx && C.sfx[name] && !this.failed['sfx:' + name]);
      const pool = this._pool(name);
      if (!pool || this.failed['sfx:' + name]) return false;
      const a = pool.list[pool.i++ % pool.list.length];
      try {
        a.currentTime = 0;
        a.volume = clamp01(C.masterVolume * C.sfxVolume * ((C.sfxVolumes && C.sfxVolumes[name]) || 1));
        a.playbackRate = 1 + (Math.random() * 2 - 1) * (C.pitchJitter || 0);
        const p = a.play(); if (p && p.catch) p.catch(() => {});
      } catch (e) { return false; }
      return true;
    },
    /** Muat semua file lebih awal (opsional). */
    preload() {
      Object.keys(C.sfx || {}).forEach((n) => this._pool(n));
      Object.keys(C.music || {}).forEach((n) => this._track(n));
    }
  };
  GA.preload();
})();
