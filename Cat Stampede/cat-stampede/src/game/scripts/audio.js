/**
 * Procedural Web Audio synthesizer for Cat Stampede (no external audio files needed).
 */
class CatAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = false;
    this.musicTimer = null;
    this.musicGain = null;
    this.musicStep = 0;
    this.musicNextTime = 0;
    this.musicPaused = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (enabled) {
      this.musicPaused = false;
      this.startMusic();
    } else {
      this.musicStep = 0;
      this.stopMusic();
    }
  }

  startMusic() {
    if (!this.musicEnabled || this.musicPaused || this.musicTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.musicGain = ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.musicGain.gain.linearRampToValueAtTime(0.65, ctx.currentTime + 0.3);
    this.musicGain.connect(ctx.destination);
    this.musicNextTime = ctx.currentTime + 0.06;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 25);
    this.scheduleMusic();
  }

  pauseMusic() {
    if (!this.musicEnabled) return;
    this.musicPaused = true;
    this.stopMusic();
  }

  resumeMusic() {
    this.musicPaused = false;
    this.startMusic();
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicGain && this.ctx) {
      const gain = this.musicGain;
      const now = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.035);
      window.setTimeout(() => gain.disconnect(), 250);
      this.musicGain = null;
    }
  }

  scheduleMusic() {
    if (!this.musicEnabled || !this.musicGain || !this.ctx) return;
    const eighth = 60 / 128 / 2;
    const melody = [
      659.25, 783.99, 1046.5, 783.99, 659.25, 783.99, 1046.5, 1174.66,
      1046.5, 987.77, 880, 783.99, 880, 987.77, 1046.5, 0,
      698.46, 880, 1046.5, 1318.51, 1174.66, 1046.5, 880, 783.99,
      659.25, 783.99, 880, 1046.5, 783.99, 659.25, 523.25, 0,
    ];
    const roots = [130.81, 98, 110, 87.31];
    const horizon = this.ctx.currentTime + 0.12;

    while (this.musicNextTime < horizon) {
      const step = this.musicStep % melody.length;
      const barRoot = roots[Math.floor(step / 8) % roots.length];
      const melodyHz = melody[step];
      if (melodyHz) this.playMusicTone(melodyHz, this.musicNextTime, eighth * 0.78, 'square', 0.075);
      if (step % 8 === 0) this.playMusicTone(barRoot, this.musicNextTime, eighth * 1.8, 'triangle', 0.15);
      if (step % 8 === 4) this.playMusicTone(barRoot * 1.5, this.musicNextTime, eighth * 1.3, 'triangle', 0.105);
      this.musicStep++;
      this.musicNextTime += eighth;
    }
  }

  playMusicTone(frequency, time, duration, type, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  buttonHover() {
    this.tone({ f1: 560, f2: 760, duration: 0.07, type: 'sine', volume: 0.12 });
  }

  buttonClick() {
    this.tone({ f1: 760, f2: 480, duration: 0.1, type: 'triangle', volume: 0.16 });
  }

  tone({ f1, f2, duration = 0.12, type = 'sine', volume = 0.12, delay = 0 }) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(f1, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), start + duration);

    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  }

  jump() {
    this.tone({ f1: 310, f2: 640, duration: 0.11, type: 'triangle', volume: 0.13 });
  }

  meow() {
    const pitch = 520 + Math.random() * 180;
    this.tone({ f1: pitch, f2: pitch * 1.32, duration: 0.08, type: 'triangle', volume: 0.12 });
    this.tone({ f1: pitch * 1.32, f2: pitch * 0.82, duration: 0.13, type: 'triangle', volume: 0.11, delay: 0.07 });
  }

  fish() {
    this.tone({ f1: 820, f2: 1240, duration: 0.09, type: 'sine', volume: 0.11 });
  }

  smash() {
    this.tone({ f1: 210, f2: 65, duration: 0.16, type: 'sawtooth', volume: 0.14 });
    this.tone({ f1: 420, f2: 720, duration: 0.1, type: 'triangle', volume: 0.09, delay: 0.03 });
  }

  powerup() {
    this.tone({ f1: 480, f2: 720, duration: 0.12, type: 'triangle', volume: 0.13 });
    this.tone({ f1: 720, f2: 1180, duration: 0.18, type: 'triangle', volume: 0.13, delay: 0.09 });
  }

  ouch() {
    this.tone({ f1: 460, f2: 180, duration: 0.18, type: 'sawtooth', volume: 0.13 });
  }

  gameOver() {
    this.tone({ f1: 360, f2: 160, duration: 0.22, type: 'sawtooth', volume: 0.14 });
    this.tone({ f1: 220, f2: 85, duration: 0.34, type: 'triangle', volume: 0.14, delay: 0.16 });
  }
}

window.CatAudio = CatAudio;
