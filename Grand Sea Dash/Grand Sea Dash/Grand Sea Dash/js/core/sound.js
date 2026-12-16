/* sound.js — efek suara & musik sederhana (disintesis, tanpa file).
 * Sound.init() harus dipanggil dari klik pertama (aturan browser).
 * Sound.setEnabled(true/false) → nyala/mati semua audio.
 */
window.Sound = (function () {
  let ctx = null;
  let master = null;
  let enabled = true;
  let timer = 0;
  let step = 0;

  /* Inisialisasi dan lanjutkan AudioContext saat interaksi pengguna */
  function init() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
      } catch (e) {
        return;
      }
    }

    if (ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  /* Memainkan nada tunggal dengan envelope pendek dan opsional slide frekuensi */
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx || !enabled) return;

    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();

    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) {
      o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    }

    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /* Kumpulan efek suara (SFX) */
  const SFX = {
    click: () => tone(660, 0.05, 'square', 0.08),
    jump: () => tone(320, 0.18, 'square', 0.12, 640),
    berry: () => {
      tone(880, 0.08, 'sine', 0.18);
      tone(1320, 0.12, 'sine', 0.18, null, 0.07);
    },
    hit: () => tone(180, 0.3, 'sawtooth', 0.2, 50),
    skill: () => tone(300, 0.35, 'triangle', 0.22, 1200),
    life: () => [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'triangle', 0.2, null, i * 0.09)),
    over: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.2, null, i * 0.2))
  };

  // Musik: pola pendek bernuansa lagu pelaut (A minor pentatonic)
  const MEL = [220, 262, 330, 262, 294, 262, 220, 196, 220, 262, 330, 392, 330, 294, 262, 294];
  const BASS = [110, 110, 147, 147, 110, 110, 98, 98];

  /* Langkah sequencer musik latar */
  function tick() {
    const i = step++ % 16;
    tone(MEL[i], 0.22, 'triangle', 0.07);
    if (i % 2 === 0) {
      tone(BASS[i >> 1], 0.35, 'sine', 0.09);
    }
  }

  return {
    init,
    sfx(name) {
      if (SFX[name]) SFX[name]();
    },
    music(on) {
      clearInterval(timer);
      if (on) {
        timer = setInterval(tick, 240);
      }
    },
    setEnabled(v) {
      enabled = !!v;
    },
    isEnabled() {
      return enabled;
    }
  };
})();