/* =========================================================================
 * COSMIC DASH — audio.js
 * Seluruh musik & SFX disintesis dengan Web Audio API (original, bebas lisensi).
 * Untuk memakai file audio sendiri, isi path pada CD.AUDIO_FILES.
 * ========================================================================= */
'use strict';

/* null = pakai synth. Contoh: jump: 'assets/audio/sfx/jump.wav' */
CD.AUDIO_FILES = {
  music: { menu: null, game: null, boss: null, victory: null, gameover: null },
  sfx: {
    jump: null, land: null, slide: null, coin: null, powerup: null, skill: null,
    damage: null, bossAppear: null, bossAttack: null, bossDefeat: null,
    click: null, gameover: null, shield: null, hit: null, combo: null, warning: null,
  },
};

CD.createAudio = function () {
  let ctx = null;
  let master, musicBus, sfxBus, synthBus, noiseBuffer;
  let musicVolume = 0.6;
  let sfxVolume = 0.8;
  let muted = false;
  let wanted = null; // lagu yang seharusnya diputar
  let current = null; // { name, gain, step, nextTime, source }
  let timer = null;
  let ducked = false;
  const buffers = {};

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  /* Definisi lagu: chords = nada MIDI akar + interval, 16 step per akord */
  const minor = [0, 3, 7, 10];
  const major = [0, 4, 7, 11];
  const SONGS = {
    menu: {
      bpm: 82, loop: true,
      chords: [[45, minor], [41, major], [48, major], [43, major]],
      kick: '................', snare: '................', hat: '....x.......x...',
      bass: 'x.......x.......', arp: 'x..x..x..x..x...', pad: true,
      lead: [null, null, null, null, 12, null, null, 10, null, null, 7, null, null, null, null, null],
      arpType: 'sine',
    },
    game: {
      bpm: 126, loop: true,
      chords: [[40, minor], [40, minor], [36, major], [38, major]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xx',
      bass: '.xx..xx..xx..xx.', arp: 'x.x.x.x.x.x.x.x.', pad: true,
      lead: [19, null, null, 15, null, null, 12, null, 14, null, 15, null, null, null, null, null],
      arpType: 'square',
    },
    boss: {
      bpm: 148, loop: true,
      chords: [[38, minor], [39, major], [38, minor], [44, major]],
      kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.xxxx',
      bass: 'xxx.xxx.xx.xx.xx', arp: 'x..x..x.x..x..x.', pad: false,
      lead: [12, null, 12, null, 13, null, null, null, 12, null, 19, null, 18, null, null, null],
      arpType: 'sawtooth',
    },
    victory: {
      bpm: 132, loop: false,
      chords: [[48, major], [53, major], [55, major], [60, major]],
      kick: 'x.......x.......', snare: '............x...', hat: '..x...x...x...x.',
      bass: 'x...x...x...x...', arp: 'xxxxxxxxxxxx....', pad: true, lead: [], arpType: 'triangle',
      bars: 4,
    },
    gameover: {
      bpm: 70, loop: false,
      chords: [[45, minor], [41, major], [40, minor]],
      kick: 'x...............', snare: '................', hat: '................',
      bass: 'x.......x.......', arp: 'x...x...x...x...', pad: true, lead: [], arpType: 'sine',
      bars: 3,
    },
  };

  function tone({ freq, to, type = 'sine', dur = 0.15, vol = 0.3, attack = 0.005, when = 0, bus, filter }) {
    const t = when || ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filter;
      node.connect(f);
      node = f;
    }
    node.connect(gain);
    gain.connect(bus || synthBus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise({ dur = 0.2, vol = 0.3, type = 'lowpass', freq = 2000, to, when = 0, bus }) {
    const t = when || ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(gain);
    gain.connect(bus || synthBus);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  const arpeggio = (notes, gap, opts) =>
    notes.forEach((n, i) => tone({ freq: midi(n), when: ctx.currentTime + i * gap, ...opts }));

  const SFX = {
    jump: () => tone({ freq: 260, to: 620, type: 'square', dur: 0.14, vol: 0.12, filter: 2400 }),
    land: () => {
      tone({ freq: 140, to: 60, dur: 0.1, vol: 0.22 });
      noise({ dur: 0.08, vol: 0.1, freq: 700 });
    },
    slide: () => noise({ dur: 0.28, vol: 0.2, type: 'bandpass', freq: 2600, to: 500 }),
    coin: () => {
      tone({ freq: midi(88), type: 'triangle', dur: 0.08, vol: 0.18 });
      tone({ freq: midi(95), type: 'triangle', dur: 0.16, vol: 0.16, when: ctx.currentTime + 0.06 });
    },
    powerup: () => arpeggio([64, 68, 71, 76, 80, 83], 0.045, { type: 'square', dur: 0.14, vol: 0.12, filter: 3200 }),
    skill: () => {
      tone({ freq: 110, to: 880, type: 'sawtooth', dur: 0.4, vol: 0.18, filter: 2600 });
      noise({ dur: 0.45, vol: 0.14, type: 'highpass', freq: 600, to: 5000 });
    },
    damage: () => {
      tone({ freq: 220, to: 50, type: 'sawtooth', dur: 0.35, vol: 0.3, filter: 1400 });
      noise({ dur: 0.25, vol: 0.3, freq: 1500, to: 200 });
    },
    shield: () => {
      tone({ freq: 900, to: 300, type: 'triangle', dur: 0.3, vol: 0.25 });
      noise({ dur: 0.25, vol: 0.15, type: 'highpass', freq: 3000 });
    },
    hit: () => {
      noise({ dur: 0.18, vol: 0.3, freq: 3000, to: 300 });
      tone({ freq: 180, to: 70, type: 'square', dur: 0.14, vol: 0.18, filter: 900 });
    },
    combo: () => arpeggio([76, 83, 88], 0.05, { type: 'triangle', dur: 0.18, vol: 0.18 }),
    warning: () => {
      tone({ freq: 740, type: 'square', dur: 0.09, vol: 0.09, filter: 2000 });
      tone({ freq: 740, type: 'square', dur: 0.09, vol: 0.09, filter: 2000, when: ctx.currentTime + 0.13 });
    },
    bossAppear: () => {
      tone({ freq: 55, to: 38, type: 'sawtooth', dur: 1.8, vol: 0.35, attack: 0.5, filter: 600 });
      tone({ freq: 58, to: 82, type: 'sawtooth', dur: 1.8, vol: 0.25, attack: 0.7, filter: 900 });
      noise({ dur: 1.6, vol: 0.2, freq: 200, to: 1800 });
    },
    bossAttack: () => {
      tone({ freq: 520, to: 90, type: 'sawtooth', dur: 0.26, vol: 0.16, filter: 1800 });
      noise({ dur: 0.18, vol: 0.1, type: 'bandpass', freq: 900 });
    },
    bossDefeat: () => {
      for (let i = 0; i < 7; i++) {
        noise({ dur: 0.35, vol: 0.28, freq: 2400 - i * 220, to: 90, when: ctx.currentTime + i * 0.17 });
      }
      tone({ freq: 300, to: 30, type: 'sawtooth', dur: 1.5, vol: 0.25, filter: 800 });
    },
    click: () => tone({ freq: 660, to: 990, type: 'triangle', dur: 0.07, vol: 0.18 }),
    gameover: () => arpeggio([64, 60, 57, 52], 0.17, { type: 'sawtooth', dur: 0.35, vol: 0.15, filter: 1500 }),
  };

  /* ---------- Sequencer musik ---------- */
  function scheduleStep(song, track, step, t) {
    const bar = Math.floor(step / 16);
    const i = step % 16;
    const [root, shape] = song.chords[bar % song.chords.length];
    const bus = track.gain;
    const stepLen = 60 / song.bpm / 4;

    if (song.kick[i] === 'x') tone({ freq: 150, to: 42, dur: 0.16, vol: 0.55, when: t, bus });
    if (song.snare[i] === 'x') {
      noise({ dur: 0.14, vol: 0.22, type: 'bandpass', freq: 1900, when: t, bus });
      tone({ freq: 190, to: 120, type: 'triangle', dur: 0.09, vol: 0.18, when: t, bus });
    }
    if (song.hat[i] === 'x') noise({ dur: 0.045, vol: 0.09, type: 'highpass', freq: 7500, when: t, bus });
    if (song.bass[i] === 'x') {
      tone({ freq: midi(root), type: 'sawtooth', dur: stepLen * 1.5, vol: 0.22, filter: 520, when: t, bus });
    }
    if (song.arp[i] === 'x') {
      const note = root + 24 + shape[(i + bar) % shape.length] + (i % 8 >= 4 ? 12 : 0);
      tone({ freq: midi(note), type: song.arpType, dur: stepLen * 1.8, vol: song.arpType === 'sine' ? 0.12 : 0.055, filter: 2800, when: t, bus });
    }
    if (song.pad && i === 0) {
      shape.slice(0, 3).forEach((iv) =>
        tone({ freq: midi(root + 12 + iv), type: 'triangle', dur: stepLen * 15.5, vol: 0.07, attack: stepLen * 4, when: t, bus })
      );
    }
    /* Melodi utama hanya di bar genap agar tidak monoton */
    if (bar % 4 >= 2 && song.lead[i] != null) {
      tone({ freq: midi(song.chords[0][0] + 24 + song.lead[i]), type: 'square', dur: stepLen * 2.6, vol: 0.07, filter: 2200, when: t, bus });
    }
  }

  function scheduler() {
    if (!current || current.source || ctx.state !== 'running') return;
    const song = SONGS[current.name];
    const stepLen = 60 / song.bpm / 4;
    if (current.nextTime < ctx.currentTime) current.nextTime = ctx.currentTime + 0.05;
    while (current.nextTime < ctx.currentTime + 0.2) {
      if (!song.loop && current.step >= song.bars * 16) return;
      scheduleStep(song, current, current.step, current.nextTime);
      current.step++;
      current.nextTime += stepLen;
    }
  }

  function stopCurrent() {
    if (!current) return;
    const old = current;
    current = null;
    const t = ctx.currentTime;
    old.gain.gain.cancelScheduledValues(t);
    old.gain.gain.setValueAtTime(old.gain.gain.value, t);
    old.gain.gain.linearRampToValueAtTime(0.0001, t + 0.25);
    setTimeout(() => {
      if (old.source) old.source.stop();
      old.gain.disconnect();
    }, 320);
  }

  function startSong(name) {
    stopCurrent();
    if (!name) return;
    const gain = ctx.createGain();
    gain.connect(musicBus);
    current = { name, gain, step: 0, nextTime: ctx.currentTime + 0.08, source: null };
    const buffer = buffers['music.' + name];
    if (buffer) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = SONGS[name].loop;
      src.connect(gain);
      src.start();
      current.source = src;
    }
  }

  function applyVolumes() {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(muted ? 0 : 1, t, 0.02);
    musicBus.gain.setTargetAtTime(musicVolume * (ducked ? 0.3 : 0.75), t, 0.05);
    sfxBus.gain.setTargetAtTime(sfxVolume, t, 0.02);
  }

  function loadFiles() {
    Object.entries(CD.AUDIO_FILES).forEach(([group, map]) => {
      Object.entries(map).forEach(([name, src]) => {
        if (!src) return;
        fetch(src)
          .then((r) => {
            if (!r.ok) throw new Error(r.status);
            return r.arrayBuffer();
          })
          .then((data) => ctx.decodeAudioData(data))
          .then((buf) => {
            buffers[group + '.' + name] = buf;
            if (group === 'music' && wanted === name) startSong(name);
          })
          .catch(() => console.warn('[COSMIC DASH] Audio gagal dimuat, memakai synth:', src));
      });
    });
  }

  function init(context) {
    ctx = context;
    master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
    musicBus = ctx.createGain();
    sfxBus = ctx.createGain();
    musicBus.connect(master);
    sfxBus.connect(master);
    synthBus = ctx.createGain(); // penguat SFX synth agar seimbang dengan musik
    synthBus.gain.value = 2.2;
    synthBus.connect(sfxBus);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    applyVolumes();
  }

  return {
    /* Dipanggil dari interaksi pertama pengguna (aturan autoplay browser) */
    unlock() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) {
        init(new AC());
        loadFiles();
        timer = setInterval(scheduler, 40);
        if (wanted) startSong(wanted);
      }
      if (ctx.state === 'suspended') ctx.resume();
    },
    get unlocked() {
      return !!ctx;
    },
    playMusic(name) {
      if (wanted === name && current) return;
      wanted = name;
      if (ctx) startSong(name);
    },
    sfx(name) {
      if (!ctx || muted || ctx.state !== 'running') return;
      const buffer = buffers['sfx.' + name];
      if (buffer) {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(sfxBus);
        src.start();
      } else if (SFX[name]) {
        SFX[name]();
      }
    },
    setVolumes(music, sfx) {
      musicVolume = music;
      sfxVolume = sfx;
      applyVolumes();
    },
    setMuted(value) {
      muted = value;
      applyVolumes();
    },
    duck(value) {
      ducked = value;
      applyVolumes();
    },

    /* Alat bantu developer: render synth ke AudioBuffer (untuk ekspor WAV) */
    async renderOffline(kind, name, seconds) {
      const offline = new OfflineAudioContext(1, Math.ceil(22050 * seconds), 22050);
      init(offline);
      musicBus.gain.value = 1;
      sfxBus.gain.value = 1;
      master.gain.value = 1;
      if (kind === 'sfx') {
        SFX[name]();
      } else {
        const song = SONGS[name];
        const stepLen = 60 / song.bpm / 4;
        const steps = (song.loop ? song.chords.length : song.bars) * 16;
        for (let s = 0; s < steps; s++) scheduleStep(song, { gain: musicBus }, s, s * stepLen + 0.001);
      }
      return offline.startRendering();
    },
    songLength(name) {
      const song = SONGS[name];
      return ((song.loop ? song.chords.length : song.bars) * 16 * 60) / song.bpm / 4;
    },
  };
};

CD.Audio = CD.createAudio();
