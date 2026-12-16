// Suara: efek dan musik dibuat langsung oleh kode lewat Web Audio, tanpa berkas .wav.
// Keuntungan: musik berulang tanpa jeda, tiap efek sedikit berbeda, angka mudah diubah.
// Browser baru mengizinkan suara setelah pemain klik/tekan tombol, lihat unlock().
const Sound = {
  ctx: null,                          // AudioContext (dibuat saat unlock)
  master: null, comp: null, sfxBus: null, musicBus: null, duckBus: null, muffle: null,
  noiseBuf: null,                     // sebuah detik lebih derau putih, bahan efek berderau
  muted: false,
  muffled: false,
  vol: { music: 0.4, sfx: 0.9 },      // ubah angka ini untuk volume bawaan
  player: null,                       // musik yang sedang diputar
  currentMusic: '',
  pendingMusic: '',                   // musik yang diminta sebelum suara boleh menyala
  alias: { calm: 'menu' },            // nama lama -> nama baru

  // ---------------------------------------------------------------- pengaturan dasar
  init() {
    try {
      this.muted = localStorage.getItem('tinyValorMuted') === '1';
      const v = JSON.parse(localStorage.getItem('tinyValorVol') || 'null');
      if (v) { this.vol.music = v.music; this.vol.sfx = v.sfx; }
    } catch (e) { /* localStorage bisa tidak tersedia, abaikan */ }
  },

  // Membangun rantai suara: efek & musik -> kompresor (cegah pecah) -> master -> speaker
  attach(ctx) {
    this.ctx = ctx;
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14;
    this.comp.ratio.value = 6;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.vol.sfx;
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.vol.music;
    this.duckBus = ctx.createGain();            // turun sebentar saat ada dentuman keras
    this.muffle = ctx.createBiquadFilter();     // penyaring: musik teredam saat jeda
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = 18000;
    this.duckBus.connect(this.musicBus);
    this.musicBus.connect(this.muffle);
    this.muffle.connect(this.comp);
    this.sfxBus.connect(this.comp);
    this.comp.connect(this.master);
    this.master.connect(ctx.destination);
    this.noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.5), ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.player = null;
  },

  // Dipanggil dari input.js tiap ada klik/tombol: baru di sinilah suara boleh menyala
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.attach(new AC());
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.pendingMusic) {
      const m = this.pendingMusic;
      this.pendingMusic = '';
      this.playMusic(m);
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    try { localStorage.setItem('tinyValorMuted', this.muted ? '1' : '0'); } catch (e) { /* abaikan */ }
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.05);
  },

  // kind = 'music' atau 'sfx', v = 0..1. Contoh: Sound.setVolume('music', 0.3)
  setVolume(kind, v) {
    this.vol[kind] = Math.max(0, Math.min(1, v));
    if (this.ctx) (kind === 'music' ? this.musicBus : this.sfxBus).gain.setTargetAtTime(this.vol[kind], this.ctx.currentTime, 0.05);
    try { localStorage.setItem('tinyValorVol', JSON.stringify(this.vol)); } catch (e) { /* abaikan */ }
  },

  // Musik teredam (jeda, pilih upgrade) agar terasa "di latar"
  setMuffled(on) {
    this.muffled = on;
    if (this.muffle) this.muffle.frequency.setTargetAtTime(on ? 650 : 18000, this.ctx.currentTime, 0.08);
  },

  // Musik menurun sesaat saat ada dentuman, lalu pulih
  duck(amount = 0.5, dur = 0.4) {
    if (!this.ctx) return;
    const g = this.duckBus.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(amount, t, 0.015);
    g.setTargetAtTime(1, t + 0.12, dur / 3);
  },

  // ---------------------------------------------------------------- bahan dasar suara
  // Satu nada: osilator + selubung volume. o = {f, f2, dur, type, vol, attack, sustain, vib, bus}
  tone(t, o) {
    const c = this.ctx;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + o.dur);
    const a = o.attack || 0.004;
    const v = o.vol === undefined ? 0.5 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    if (o.sustain !== undefined) {              // nada panjang: bertahan lalu dilepas
      g.gain.linearRampToValueAtTime(Math.max(0.0001, v * o.sustain), t + o.dur * 0.7);
      g.gain.linearRampToValueAtTime(0.0001, t + o.dur);
    } else {                                    // nada pendek: langsung meluruh
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    }
    if (o.vib) {                                // getaran halus (vibrato) pada nada panjang
      const lfo = c.createOscillator();
      const depth = c.createGain();
      lfo.frequency.value = 5.5;
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(o.f * o.vib, t + 0.18);
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + o.dur + 0.05);
    }
    osc.connect(g);
    g.connect(o.bus || this.sfxBus);
    osc.start(t);
    osc.stop(t + o.dur + 0.05);
  },

  // Derau yang disaring (desis, ledakan, drum). o = {dur, vol, type, f, f2, q, bus}
  noise(t, o) {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = c.createBiquadFilter();
    filt.type = o.type || 'lowpass';
    filt.frequency.setValueAtTime(o.f, t);
    if (o.f2) filt.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + o.dur);
    filt.Q.value = o.q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.vol === undefined ? 0.5 : o.vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(o.bus || this.sfxBus);
    src.start(t, Math.random() * 0.4);
    src.stop(t + o.dur + 0.02);
  },

  // ---------------------------------------------------------------- efek suara
  // Tiap efek: (t = waktu mulai, v = volume, p = variasi nada acak 0.92..1.08)
  sfx: {
    sword(t, v, p) {
      this.noise(t, { dur: 0.13, vol: 1.3 * v, type: 'bandpass', f: 800 * p, f2: 3200 * p, q: 1.2 });
      this.tone(t, { f: 260 * p, f2: 620 * p, dur: 0.09, type: 'sine', vol: 0.6 * v });
    },
    hit(t, v, p) {
      this.tone(t, { f: 240 * p, f2: 55, dur: 0.15, type: 'sine', vol: 0.95 * v });
      this.noise(t, { dur: 0.1, vol: 0.7 * v, type: 'lowpass', f: 2200, f2: 300 });
      this.tone(t, { f: 150 * p, f2: 60, dur: 0.07, type: 'square', vol: 0.3 * v });
    },
    hurt(t, v, p) {
      this.tone(t, { f: 440 * p, f2: 120, dur: 0.3, type: 'square', vol: 0.5 * v });
      this.tone(t, { f: 220 * p, f2: 70, dur: 0.3, type: 'sawtooth', vol: 0.35 * v });
      this.noise(t, { dur: 0.18, vol: 0.5 * v, type: 'lowpass', f: 1400, f2: 250 });
    },
    roll(t, v, p) {
      this.noise(t, { dur: 0.2, vol: 2.4 * v, type: 'bandpass', f: 350 * p, f2: 1500 * p, q: 0.8 });
    },
    pickup(t, v, p) {
      [784, 988, 1319].forEach((f, i) => {
        this.tone(t + i * 0.06, { f: f * p, dur: i === 2 ? 0.18 : 0.09, type: 'triangle', vol: 0.7 * v });
      });
    },
    ui(t, v, p) {
      this.tone(t, { f: 1000 * p, f2: 1500 * p, dur: 0.05, type: 'square', vol: 0.55 * v });
    },
    slam(t, v) {                                  // hantaman berat: gada ogre, palu boss
      this.tone(t, { f: 120, f2: 32, dur: 0.5, type: 'sine', vol: 1.2 * v });
      this.noise(t, { dur: 0.45, vol: 0.9 * v, type: 'lowpass', f: 1000, f2: 100 });
      this.noise(t, { dur: 0.05, vol: 0.5 * v, type: 'highpass', f: 2500 });
      Sound.duck(0.5, 0.4);
    },
    shoot(t, v, p) {                              // bola sihir / anak panah
      this.tone(t, { f: 380 * p, f2: 1100 * p, dur: 0.16, type: 'sine', vol: 0.9 * v });
      this.tone(t + 0.03, { f: 1500, f2: 2300, dur: 0.1, type: 'triangle', vol: 0.35 * v });
    },
    die(t, v, p) {
      this.noise(t, { dur: 0.32, vol: 0.75 * v, type: 'lowpass', f: 3000, f2: 200 });
      this.tone(t, { f: 330 * p, f2: 55, dur: 0.3, type: 'square', vol: 0.45 * v });
    },
    wave(t, v) {                                  // awal gelombang: "da-DUM"
      this.tone(t, { f: 196, dur: 0.22, type: 'sawtooth', vol: 0.5 * v });
      this.tone(t, { f: 196, dur: 0.22, type: 'triangle', vol: 0.5 * v });
      this.tone(t + 0.2, { f: 262, dur: 0.5, type: 'sawtooth', vol: 0.55 * v });
      this.tone(t + 0.2, { f: 262, dur: 0.5, type: 'triangle', vol: 0.55 * v });
    },
    clear(t, v) {                                 // gelombang selesai
      [523, 659, 784, 1047].forEach((f, i) => {
        const last = i === 3;
        this.tone(t + i * 0.08, { f, dur: last ? 0.4 : 0.12, type: 'triangle', vol: 0.7 * v });
        this.tone(t + i * 0.08, { f: f / 2, dur: last ? 0.4 : 0.12, type: 'square', vol: 0.17 * v });
      });
    },
    upgrade(t, v) {                               // memilih upgrade: kerlip
      [1047, 1319, 1568, 2093].forEach((f, i) => {
        this.tone(t + i * 0.06, { f, dur: 0.18, type: 'sine', vol: 0.35 * v });
      });
      this.noise(t, { dur: 0.25, vol: 0.1 * v, type: 'highpass', f: 6000 });
    },
    warn(t, v) {                                  // peringatan serangan besar
      this.tone(t, { f: 880, dur: 0.07, type: 'square', vol: 0.6 * v });
      this.tone(t + 0.11, { f: 880, dur: 0.07, type: 'square', vol: 0.6 * v });
    },
    charge(t, v) {                                // ogre mulai menyerbu
      this.noise(t, { dur: 0.4, vol: 1.6 * v, type: 'bandpass', f: 200, f2: 800, q: 0.7 });
      this.tone(t, { f: 70, f2: 120, dur: 0.4, type: 'sawtooth', vol: 0.55 * v });
    },
    roar(t, v) {                                  // boss muncul
      this.tone(t, { f: 95, f2: 60, dur: 0.9, type: 'sawtooth', vol: 0.55 * v, sustain: 0.8, vib: 0.03 });
      this.tone(t, { f: 47, dur: 0.9, type: 'square', vol: 0.3 * v, sustain: 0.8 });
      this.noise(t, { dur: 0.8, vol: 0.6 * v, type: 'lowpass', f: 500, f2: 150 });
      Sound.duck(0.4, 0.9);
    },
    bossdie(t, v) {                               // boss tumbang
      this.noise(t, { dur: 1.2, vol: 0.9 * v, type: 'lowpass', f: 3500, f2: 80 });
      this.tone(t, { f: 200, f2: 30, dur: 1.1, type: 'sawtooth', vol: 0.5 * v });
      this.tone(t, { f: 100, f2: 30, dur: 0.8, type: 'sine', vol: 1.0 * v });
      Sound.duck(0.35, 1.2);
    }
  },

  // Memutar efek. when = waktu tertentu (dipakai hanya saat pengujian/render)
  play(name, volume = 1, when) {
    name = name === 'door' ? 'slam' : name;       // nama lama
    if (!this.ctx || !this.sfx[name]) return;
    if (when === undefined && this.ctx.state !== 'running') return;
    const t = when === undefined ? this.ctx.currentTime : when;
    this.sfx[name].call(this, t, volume, 0.92 + Math.random() * 0.16);
  },

  // ---------------------------------------------------------------- musik
  NOTE: { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11 },
  midi(name) {                                    // 'A4' -> 69
    const m = /^([A-G][#b]?)(\d)$/.exec(name);
    return 12 * (Number(m[2]) + 1) + this.NOTE[m[1]];
  },
  freq(m) { return 440 * Math.pow(2, (m - 69) / 12); },

  // Susunan lagu. Satu birama = 16 langkah (nada 1/16). Aturan penulisannya:
  //   chords : akor tiap birama     bass/arp : pola 16 huruf (r=nada dasar, o=oktaf, 5=kelima, angka=nada akor)
  //   lead   : melodi tiap birama [langkah, nada, panjang]     drums : pola 16 huruf
  tracks: {
    // Menu: tenang dan megah (tangga nada C mayor), 16 birama
    menu: {
      bpm: 88, bars: 16, fade: 1.5,
      chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'],
      inst: { lead: ['triangle', 0.3, 0.008], arp: ['square', 0.05], bass: ['triangle', 0.4], pad: ['sine', 0.1] },
      bass: 'r.......r.......', arp: '0.1.2.3.2.1.0.1.',
      drums: { hat: '..h...h...h...h.', kick: '', snare: '' },
      lead: [
        [[0, 'E5', 4], [4, 'G5', 2], [6, 'E5', 2], [8, 'D5', 4], [12, 'C5', 4]],
        [[0, 'D5', 4], [4, 'B4', 4], [8, 'G4', 4], [12, 'B4', 4]],
        [[0, 'C5', 4], [4, 'E5', 4], [8, 'A5', 4], [12, 'G5', 4]],
        [[0, 'F5', 6], [6, 'E5', 2], [8, 'D5', 4], [12, 'C5', 4]],
        [[0, 'G5', 4], [4, 'E5', 2], [6, 'G5', 2], [8, 'C6', 6], [14, 'B5', 2]],
        [[0, 'A5', 4], [4, 'G5', 4], [8, 'D5', 4], [12, 'G5', 4]],
        [[0, 'A5', 4], [4, 'C6', 4], [8, 'A5', 4], [12, 'F5', 4]],
        [[0, 'D5', 4], [4, 'F5', 2], [6, 'D5', 2], [8, 'B4', 8]],
        [[0, 'G5', 4], [4, 'E5', 4], [8, 'C5', 4], [12, 'E5', 4]],
        [[0, 'D5', 4], [4, 'G5', 4], [8, 'B5', 4], [12, 'G5', 4]],
        [[0, 'E5', 4], [4, 'A5', 4], [8, 'C6', 4], [12, 'B5', 2], [14, 'A5', 2]],
        [[0, 'A5', 4], [4, 'F5', 4], [8, 'C5', 8]],
        [[0, 'E5', 4], [4, 'G5', 4], [8, 'C6', 4], [12, 'G5', 4]],
        [[0, 'B5', 4], [4, 'A5', 2], [6, 'G5', 2], [8, 'D5', 8]],
        [[0, 'C6', 4], [4, 'A5', 4], [8, 'F5', 4], [12, 'A5', 4]],
        [[0, 'G5', 4], [4, 'F5', 4], [8, 'D5', 8]]
      ]
    },
    // Pertempuran biasa: tegas dan cepat (A minor, lalu D minor), 16 birama
    battle: {
      bpm: 136, bars: 16, fade: 0.8,
      chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'G', 'Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'E', 'E'],
      inst: { lead: ['square', 0.17, 0.006], arp: ['square', 0.06], bass: ['sawtooth', 0.22], pad: ['triangle', 0.07] },
      bass: 'r.r.o.r.r.r.o.r.', arp: '0120123212010121',
      drums: { kick: 'k...k...k...k...', snare: '....s.......s...', hat: 'h.h.h.h.h.h.h.h.', open: '..............o.' },
      fills: [7, 15],
      lead: [
        [[0, 'A4', 2], [2, 'C5', 2], [4, 'E5', 4], [8, 'D5', 2], [10, 'C5', 2], [12, 'E5', 4]],
        [[0, 'F5', 4], [4, 'E5', 2], [6, 'C5', 2], [8, 'A4', 4], [12, 'C5', 4]],
        [[0, 'E5', 2], [2, 'G5', 2], [4, 'C6', 4], [8, 'B5', 2], [10, 'G5', 2], [12, 'E5', 4]],
        [[0, 'D5', 4], [4, 'G5', 4], [8, 'B5', 4], [12, 'A5', 2], [14, 'G5', 2]],
        [[0, 'A5', 4], [4, 'E5', 2], [6, 'A5', 2], [8, 'C6', 4], [12, 'B5', 2], [14, 'A5', 2]],
        [[0, 'A5', 4], [4, 'F5', 2], [6, 'A5', 2], [8, 'C6', 6], [14, 'A5', 2]],
        [[0, 'B5', 4], [4, 'G5', 4], [8, 'D5', 4], [12, 'G5', 4]],
        [[0, 'A5', 2], [2, 'B5', 2], [4, 'D6', 8], [12, 'B5', 4]],
        [[0, 'D5', 2], [2, 'F5', 2], [4, 'A5', 4], [8, 'G5', 2], [10, 'F5', 2], [12, 'A5', 4]],
        [[0, 'F5', 4], [4, 'D5', 2], [6, 'F5', 2], [8, 'Bb4', 4], [12, 'D5', 4]],
        [[0, 'C5', 2], [2, 'F5', 2], [4, 'A5', 4], [8, 'G5', 2], [10, 'F5', 2], [12, 'C5', 4]],
        [[0, 'E5', 4], [4, 'G5', 4], [8, 'C6', 4], [12, 'G5', 4]],
        [[0, 'F5', 4], [4, 'A5', 2], [6, 'D6', 2], [8, 'C6', 4], [12, 'A5', 4]],
        [[0, 'D6', 4], [4, 'C6', 2], [6, 'Bb5', 2], [8, 'F5', 4], [12, 'Bb5', 4]],
        [[0, 'G#5', 2], [2, 'B5', 2], [4, 'E6', 4], [8, 'D6', 2], [10, 'B5', 2], [12, 'G#5', 4]],
        [[0, 'E5', 4], [4, 'G#5', 4], [8, 'B5', 8]]
      ]
    },
    // Boss: berat dan mendesak (D minor), 16 birama
    boss: {
      bpm: 152, bars: 16, fade: 0.6,
      chords: ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'Bb', 'A', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'Gm', 'A', 'A'],
      inst: { lead: ['sawtooth', 0.2, 0.01], arp: ['square', 0.06], bass: ['sawtooth', 0.2], pad: ['sawtooth', 0.05] },
      bass: 'r.rrr.rrr.rrr.rr', arp: '0.2.1.3.0.2.1.3.',
      drums: { kick: 'k.k.k.k.k.k.k.k.', snare: '....s.......s...', hat: 'hhhhhhhhhhhhhhhh', open: '' },
      fills: [3, 7, 11, 15],
      lead: [
        [[0, 'D5', 3], [3, 'D5', 1], [4, 'F5', 4], [8, 'A5', 4], [12, 'G5', 2], [14, 'F5', 2]],
        [[0, 'E5', 4], [4, 'D5', 4], [8, 'F5', 8]],
        [[0, 'D5', 3], [3, 'D5', 1], [4, 'F5', 4], [8, 'Bb5', 4], [12, 'A5', 2], [14, 'F5', 2]],
        [[0, 'E5', 4], [4, 'A5', 4], [8, 'C#6', 8]],
        [[0, 'A5', 4], [4, 'D6', 4], [8, 'C6', 2], [10, 'A5', 2], [12, 'F5', 4]],
        [[0, 'G5', 4], [4, 'Bb5', 4], [8, 'D6', 4], [12, 'C6', 2], [14, 'Bb5', 2]],
        [[0, 'F5', 4], [4, 'Bb5', 4], [8, 'A5', 2], [10, 'F5', 2], [12, 'D5', 4]],
        [[0, 'E5', 2], [2, 'F5', 2], [4, 'A5', 4], [8, 'C#6', 4], [12, 'E6', 4]],
        [[0, 'D5', 3], [3, 'D5', 1], [4, 'F5', 4], [8, 'A5', 4], [12, 'G5', 2], [14, 'F5', 2]],
        [[0, 'D5', 4], [4, 'F5', 4], [8, 'Bb5', 8]],
        [[0, 'G5', 4], [4, 'D5', 4], [8, 'Bb5', 4], [12, 'G5', 4]],
        [[0, 'A5', 4], [4, 'E5', 4], [8, 'C#6', 8]],
        [[0, 'D6', 4], [4, 'A5', 4], [8, 'F5', 4], [12, 'A5', 4]],
        [[0, 'Bb5', 4], [4, 'G5', 4], [8, 'D5', 4], [12, 'G5', 4]],
        [[0, 'C#6', 2], [2, 'E6', 2], [4, 'A5', 4], [8, 'E5', 4], [12, 'C#6', 4]],
        [[0, 'E6', 8], [8, 'D6', 4], [12, 'C#6', 4]]
      ]
    },
    // Jingle menang: sekali putar
    victory: {
      bpm: 116, bars: 4, loop: false, fade: 0.05,
      chords: ['C', 'F', 'G', 'C'],
      inst: { lead: ['square', 0.18, 0.006], arp: ['square', 0.05], bass: ['triangle', 0.4], pad: ['triangle', 0.1] },
      bass: 'r.......r.......', arp: '0.1.2.3.0.1.2.3.',
      drums: { kick: 'k.......k.......', snare: '....s.......s...', hat: '', open: '' },
      lead: [
        [[0, 'C5', 2], [2, 'E5', 2], [4, 'G5', 2], [6, 'C6', 6], [12, 'G5', 2], [14, 'C6', 2]],
        [[0, 'A5', 4], [4, 'C6', 4], [8, 'F6', 8]],
        [[0, 'G5', 2], [2, 'B5', 2], [4, 'D6', 4], [8, 'G6', 8]],
        [[0, 'C6', 16]]
      ]
    },
    // Jingle kalah: pelan dan murung
    defeat: {
      bpm: 72, bars: 3, loop: false, fade: 0.05,
      chords: ['Am', 'F', 'Am'],
      inst: { lead: ['triangle', 0.32, 0.01], arp: ['sine', 0.05], bass: ['sine', 0.4], pad: ['sine', 0.12] },
      bass: 'r...............', arp: '................',
      drums: { kick: '', snare: '', hat: '', open: '' },
      lead: [
        [[0, 'E5', 4], [4, 'D5', 4], [8, 'C5', 4], [12, 'B4', 4]],
        [[0, 'C5', 6], [6, 'B4', 2], [8, 'A4', 8]],
        [[0, 'A4', 16]]
      ]
    }
  },

  // Mengubah susunan lagu menjadi daftar peristiwa per langkah (dihitung sekali lalu disimpan)
  build(def) {
    if (def._built) return def._built;
    const steps = def.bars * 16;
    const ev = [];
    for (let i = 0; i < steps; i++) ev.push([]);
    const add = (s, e) => { if (s < steps) ev[s].push(e); };
    for (let bar = 0; bar < def.bars; bar++) {
      const name = def.chords[bar % def.chords.length];
      const pc = this.NOTE[name.replace('m', '')];
      const third = name.endsWith('m') ? 3 : 4;
      const tones = [pc + 60, pc + 60 + third, pc + 67, pc + 72];     // akor di oktaf tengah
      const base = bar * 16;
      const bassRoot = pc + 36 < 40 ? pc + 48 : pc + 36;   // nada dasar bas di antara E2 dan D#3
      for (const n of def.lead[bar % def.lead.length]) add(base + n[0], { k: 'lead', m: this.midi(n[1]), len: n[2] });
      for (let s = 0; s < 16; s++) {
        const b = def.bass[s];
        if (b && b !== '.') add(base + s, { k: 'bass', m: bassRoot + (b === 'o' ? 12 : b === '5' ? 7 : 0), len: 1.8 });
        const a = def.arp[s];
        if (a && a !== '.') add(base + s, { k: 'arp', m: tones[Number(a)], len: 1 });
        for (const d of ['kick', 'snare', 'hat', 'open']) {
          const pat = def.drums[d];
          if (pat && pat[s] && pat[s] !== '.') add(base + s, { k: d });
        }
      }
      if (def.fills && def.fills.includes(bar)) for (let s = 12; s < 16; s++) add(base + s, { k: 'snare' });   // isian drum
      if (def.inst.pad) for (const m of [pc + 48, pc + 48 + third, pc + 55]) add(base, { k: 'pad', m, len: 16 });
    }
    def._built = { steps, stepDur: 60 / def.bpm / 4, ev };
    return def._built;
  },

  // Membunyikan semua peristiwa pada satu langkah
  scheduleStep(p, step, t) {
    const sd = p.b.stepDur, inst = p.def.inst, bus = p.bus;
    for (const e of p.b.ev[step]) {
      switch (e.k) {
        case 'lead': {
          const i = inst.lead;
          this.tone(t, { f: this.freq(e.m), dur: e.len * sd * 0.95, type: i[0], vol: i[1], attack: 0.01, sustain: 0.6, vib: e.len >= 4 ? i[2] : 0, bus });
          break;
        }
        case 'bass': {
          const i = inst.bass;
          this.tone(t, { f: this.freq(e.m), dur: e.len * sd, type: i[0], vol: i[1], bus });
          break;
        }
        case 'arp': {
          const i = inst.arp;
          this.tone(t, { f: this.freq(e.m), dur: sd * 1.6, type: i[0], vol: i[1], bus });
          break;
        }
        case 'pad': {
          const i = inst.pad;
          this.tone(t, { f: this.freq(e.m), dur: e.len * sd, type: i[0], vol: i[1], attack: 0.15, sustain: 0.8, bus });
          break;
        }
        case 'kick':
          this.tone(t, { f: 150, f2: 45, dur: 0.13, type: 'sine', vol: 0.7, bus });
          this.noise(t, { dur: 0.012, vol: 0.25, type: 'highpass', f: 3000, bus });   // klik agar terdengar di speaker kecil
          break;
        case 'snare':
          this.noise(t, { dur: 0.13, vol: 0.45, type: 'highpass', f: 1800, bus });
          this.tone(t, { f: 200, f2: 120, dur: 0.09, type: 'triangle', vol: 0.3, bus });
          break;
        case 'hat':
          this.noise(t, { dur: 0.035, vol: 0.2, type: 'highpass', f: 8000, bus });
          break;
        case 'open':
          this.noise(t, { dur: 0.14, vol: 0.22, type: 'highpass', f: 7000, bus });
          break;
      }
    }
  },

  makePlayer(name) {
    const def = this.tracks[name];
    const bus = this.ctx.createGain();
    const now = this.ctx.currentTime;
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(1, now + (def.fade || 1));
    bus.connect(this.duckBus);
    return { name, def, b: this.build(def), bus, step: 0, next: now + 0.08, timer: null };
  },

  // Penjadwal: tiap 25 ms membunyikan langkah yang jatuh dalam 0,14 detik ke depan
  pump(p) {
    const c = this.ctx;
    if (c.state !== 'running') { p.next = c.currentTime + 0.1; return; }
    if (p.next < c.currentTime - 0.2) p.next = c.currentTime + 0.05;   // tab sempat tertidur
    while (p.next < c.currentTime + 0.14) {
      this.scheduleStep(p, p.step, p.next);
      p.next += p.b.stepDur;
      p.step++;
      if (p.step >= p.b.steps) {
        if (p.def.loop === false) { clearInterval(p.timer); return; }
        p.step = 0;                                                    // ulang dari awal, tanpa jeda
      }
    }
  },

  playMusic(name) {
    name = this.alias[name] || name;
    if (!this.tracks[name]) return;
    if (!this.ctx) { this.pendingMusic = name; return; }
    if (this.currentMusic === name && this.player) return;
    this.stopMusic(0.9);
    this.currentMusic = name;
    this.player = this.makePlayer(name);
    this.player.timer = setInterval(() => this.pump(this.player), 25);
  },

  // Jingle sekali putar (menang/kalah), musik lama memudar dulu
  jingle(name) {
    if (!this.ctx) return;
    this.stopMusic(0.4);
    this.currentMusic = name;
    const p = this.makePlayer(name);
    this.player = p;
    p.timer = setInterval(() => this.pump(p), 25);
  },

  stopMusic(fade = 0.7) {
    const p = this.player;
    if (!p) { this.currentMusic = ''; return; }
    clearInterval(p.timer);
    const t = this.ctx.currentTime;
    p.bus.gain.cancelScheduledValues(t);
    p.bus.gain.setValueAtTime(Math.max(0.0001, p.bus.gain.value), t);
    p.bus.gain.linearRampToValueAtTime(0.0001, t + fade);
    setTimeout(() => p.bus.disconnect(), (fade + 0.3) * 1000);
    this.player = null;
    this.currentMusic = '';
  },

  // Khusus pengujian: menjadwalkan seluruh lagu sekaligus (dipakai render offline)
  renderTrack(name, start, loops = 1) {
    const p = this.makePlayer(name);
    p.bus.gain.cancelScheduledValues(0);
    p.bus.gain.setValueAtTime(1, 0);
    let t = start;
    for (let l = 0; l < loops; l++) {
      for (let s = 0; s < p.b.steps; s++) { this.scheduleStep(p, s, t); t += p.b.stepDur; }
    }
    return t;
  }
};
