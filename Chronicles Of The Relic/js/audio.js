/**
 * Gothic Fantasy Procedural Audio Engine (Web Audio API)
 * SFX lengkap + koordinasi dengan YouTube BgmManager.
 */
class AudioManager {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicVolume = 0.7;
    this.sfxVolume = 0.85;
    this.muted = false;
    this.currentTrack = null;
    this.isPaused = false;
    this.stepTimer = null;
    this.stepIndex = 0;

    this.bgm = typeof BgmManager !== 'undefined' ? new BgmManager() : null;
    this.loadSettings();
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem('relic_runner_audio');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.musicVolume === 'number') this.musicVolume = parsed.musicVolume;
        if (typeof parsed.sfxVolume === 'number') this.sfxVolume = parsed.sfxVolume;
        if (typeof parsed.muted === 'boolean') this.muted = parsed.muted;
      }
    } catch (_) {}
  }

  saveSettings() {
    try {
      localStorage.setItem('relic_runner_audio', JSON.stringify({
        musicVolume: this.musicVolume,
        sfxVolume: this.sfxVolume,
        muted: this.muted
      }));
    } catch (_) {}
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.connect(this.ctx.destination);
        this.sfxGain.connect(this.ctx.destination);
        this.applyVolumes();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgm) {
      this.bgm.primeOnUserGesture();
    }
  }

  applyVolumes() {
    if (this.bgm) {
      this.bgm.setVolume(this.musicVolume);
      this.bgm.setMuted(this.muted);
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setValueAtTime(this.muted ? 0 : this.musicVolume * 0.32, now);
    this.sfxGain.gain.setValueAtTime(this.muted ? 0 : this.sfxVolume * 0.55, now);
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.applyVolumes();
    this.saveSettings();
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.applyVolumes();
    this.saveSettings();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.applyVolumes();
    this.saveSettings();
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  playTone(freq, duration, type = 'triangle', target = 'music', gainVal = 0.25, delay = 0) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gainVal), now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(target === 'music' ? this.musicGain : this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playNoise(duration, filterFreq = 800, gainVal = 0.25) {
    if (!this.ctx || this.muted) return;
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  playChaseBGM(fadeInSec = 1.8) {
    this.stopAmbience();
    this.currentTrack = 'dragon_chase';
    this.isPaused = false;
    if (this.bgm) {
      this.bgm.playChaseBGM(fadeInSec);
    }
  }

  stopAmbience() {
    if (this.stepTimer) clearInterval(this.stepTimer);
    this.stepTimer = null;
  }

  playMusic(trackName) {
    if (trackName === 'gameplay' || trackName === 'dragon' || trackName === 'dragon_chase') {
      this.playChaseBGM(1.5);
      return;
    }

    if (this.currentTrack === trackName && !this.isPaused) return;
    this.currentTrack = trackName;
    this.isPaused = false;
    this.stepIndex = 0;
    this.stopAmbience();

    if (trackName === 'dormant' || trackName === 'gameover' || trackName === 'menu' || trackName === 'awakening') {
      if (this.bgm) this.bgm.stop(trackName === 'gameover' ? 1.0 : 0.4);
      if (trackName === 'menu' || trackName === 'awakening' || trackName === 'gameover') return;
    }

    // Ambience misterius untuk Dormant Statue / Artifact Taken
    if (trackName === 'dormant' || trackName === 'ambience') {
      const notes = [146.83, 164.81, 174.61, 130.81];
      const bass = [73.42, 65.41];
      this.stepTimer = setInterval(() => {
        if (this.isPaused || !this.ctx || this.ctx.state !== 'running') return;
        const note = notes[this.stepIndex % notes.length];
        this.playTone(note, 0.85, 'sine', 'music', 0.13);
        if (this.stepIndex % 2 === 0) {
          const b = bass[Math.floor(this.stepIndex / 2) % bass.length];
          this.playTone(b, 1.4, 'triangle', 'music', 0.12);
        }
        this.stepIndex++;
      }, 950);
    }
  }

  pauseMusic() {
    this.isPaused = true;
    if (this.bgm) this.bgm.pause();
  }

  resumeMusic() {
    this.isPaused = false;
    if (this.bgm) this.bgm.resume();
  }

  stopMusic() {
    this.stopAmbience();
    if (this.bgm) this.bgm.stop(0.4);
    this.currentTrack = null;
  }

  playFootstep() {
    this.playNoise(0.045, 360, 0.13);
    this.playTone(130 + Math.random() * 25, 0.04, 'triangle', 'sfx', 0.07);
  }

  playJump() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
    this.playNoise(0.07, 1400, 0.1);
  }

  playSlide() {
    this.playNoise(0.18, 950, 0.2);
    this.playTone(180, 0.12, 'sawtooth', 'sfx', 0.1);
  }

  playHit() {
    this.playNoise(0.24, 520, 0.42);
    this.playTone(110, 0.22, 'sawtooth', 'sfx', 0.32);
    this.playTone(75, 0.28, 'square', 'sfx', 0.25, 0.04);
  }

  playStoneRumble() {
    this.playNoise(0.9, 180, 0.34);
    this.playTone(58, 0.85, 'sine', 'sfx', 0.26);
  }

  playStoneCrack() {
    this.playNoise(0.18, 1250, 0.28);
    this.playTone(210, 0.09, 'square', 'sfx', 0.14);
    this.playTone(145, 0.12, 'sawtooth', 'sfx', 0.12, 0.05);
  }

  playStoneShatter() {
    this.playNoise(0.45, 950, 0.44);
    this.playTone(92, 0.32, 'sawtooth', 'sfx', 0.26);
    this.playTone(175, 0.22, 'triangle', 'sfx', 0.18, 0.06);
  }

  playDragonRoar() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.linearRampToValueAtTime(82, now + 0.55);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.62);
    this.playNoise(0.5, 450, 0.3);
  }

  playLaserTargeting() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.85);
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.98);
    this.playTone(660, 0.2, 'triangle', 'sfx', 0.14, 0.15);
  }

  playAttackImpact() {
    this.playNoise(0.35, 380, 0.45);
    this.playTone(95, 0.35, 'sawtooth', 'sfx', 0.35);
    this.playTone(55, 0.45, 'sine', 'sfx', 0.3, 0.05);
  }

  playFireBreath() {
    this.playNoise(0.55, 1600, 0.36);
    this.playTone(135, 0.35, 'sawtooth', 'sfx', 0.16);
  }

  playArtifactChime() {
    this.playTone(587.33, 0.35, 'sine', 'sfx', 0.25);
    this.playTone(880, 0.45, 'sine', 'sfx', 0.22, 0.09);
    this.playTone(1174.66, 0.55, 'triangle', 'sfx', 0.2, 0.18);
  }
}
