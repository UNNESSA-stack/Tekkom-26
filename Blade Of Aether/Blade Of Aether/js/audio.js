/**
 * Clair Obscur: Expedition 33 — Orchestral Waltz Synth & Parry/QTE SFX Engine
 */
class SoundManager {
  constructor() {
    this.enabled = true;
    this.bgmEnabled = true;
    this.bgmAudio = null;
    this.currentTrackKey = null;
    this.synthInterval = null;
    this.synthStep = 0;
    this.ctx = null;
  }

  initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  stopAllBgm() {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio.currentTime = 0;
    }
    if (this.synthInterval) {
      clearInterval(this.synthInterval);
      this.synthInterval = null;
    }
  }

  playBgm(onSuccess, trackPath = null, synthTrackIndex = 0) {
    const customAudio = GAME_CONFIG?.assets?.customAudio;
    const targetPath = trackPath || customAudio?.bgm || "assets/audio/bgm_boss1.mp3";
    const trackKey = `${targetPath}::${synthTrackIndex}`;

    if (!this.bgmEnabled) {
      this.currentTrackKey = trackKey;
      return;
    }

    if (this.currentTrackKey !== trackKey) {
      this.stopAllBgm();
      this.currentTrackKey = trackKey;
      this.bgmAudio = new Audio(targetPath);
      this.bgmAudio.loop = true;
      this.bgmAudio.volume = customAudio?.bgmVolume ?? 0.35;

      this.bgmAudio.addEventListener("error", () => {
        this.startSynthBgm(synthTrackIndex);
        if (onSuccess) onSuccess();
      });
    }

    if (this.bgmAudio && this.bgmAudio.paused) {
      this.bgmAudio
        .play()
        .then(() => {
          if (onSuccess) onSuccess();
        })
        .catch(() => {});
    }
  }

  startSynthBgm(trackIndex = 0) {
    if (!this.bgmEnabled || this.synthInterval) return;
    this.initContext();
    if (!this.ctx) return;

    // 3 Melodi Belle Époque / Chiaroscuro Minor-Key Waltz untuk tiap Bos
    const tracks = [
      {
        // Act I: Spring Meadows (Melancholic French Waltz in A Minor)
        tempoMs: 240,
        wave: "triangle",
        notes: [220, 330, 392, 440, 392, 330, 246.94, 329.63, 392, 493.88, 392, 329.63],
      },
      {
        // Act II: Flying Waters (Ethereal Harp Arpeggio in D Minor)
        tempoMs: 205,
        wave: "sine",
        notes: [293.66, 349.23, 440, 523.25, 440, 349.23, 261.63, 329.63, 392, 493.88, 392, 329.63],
      },
      {
        // Act III: The Monolith (Dramatic Paintress Requiem in E Minor)
        tempoMs: 175,
        wave: "triangle",
        notes: [164.81, 246.94, 329.63, 392, 493.88, 523.25, 493.88, 392, 329.63, 293.66, 246.94, 196],
      },
    ];

    const track = tracks[trackIndex % tracks.length];
    this.synthStep = 0;

    this.synthInterval = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== "running") return;
      const freq = track.notes[this.synthStep % track.notes.length];
      this.synthStep++;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = track.wave;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.036, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + (track.tempoMs / 1000) * 1.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + (track.tempoMs / 1000) * 1.18);
    }, track.tempoMs);
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (!this.bgmEnabled) {
      this.stopAllBgm();
    } else if (this.currentTrackKey) {
      const [path, idxStr] = this.currentTrackKey.split("::");
      this.currentTrackKey = null;
      this.playBgm(null, path, parseInt(idxStr || "0", 10));
    } else {
      this.playBgm();
    }
    return this.bgmEnabled;
  }

  // SFX: Metallic Parry Clang (Clair Obscur signature deflection)
  playParry() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const freqs = [1180, 1760, 2640];
    freqs.forEach((f, idx) => {
      const now = this.ctx.currentTime + idx * 0.015;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.24);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }

  // SFX: Airy Dodge Whoosh
  playDodge() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  // SFX: QTE Ring Perfect Chime
  playQtePerfect() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const notes = [880, 1318.5];
    notes.forEach((f, i) => {
      const now = this.ctx.currentTime + i * 0.04;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);

      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    });
  }

  playStep() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playHover() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.04);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playStance() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.12);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playFire() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.24);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playThunder() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.18);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playHoly() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const start = this.ctx.currentTime + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.1, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  }

  playHit(heavy = false) {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = heavy ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(heavy ? 180 : 250, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);

    gain.gain.setValueAtTime(heavy ? 0.22 : 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }
}

const SFX = new SoundManager();