(function (global) {
  "use strict";

  const MUTE_STORAGE_KEY = "efr_muted";

  /**
   * Self-contained Web Audio API fantasy sound & music engine.
   * Unlocks safely on user interaction with persistent mute preference.
   */
  class AudioManager {
    constructor() {
      this.ctx = null;
      this.muted = this._loadMutePreference();
      this.bgmPlaying = false;
      this.music = new Audio("assets/audio/lost-woods.mp3");
      this.music.loop = true;
      this.music.preload = "auto";
      this.music.volume = 0.42;
    }

    _loadMutePreference() {
      try {
        return global.localStorage.getItem(MUTE_STORAGE_KEY) === "1";
      } catch (_err) {
        return false;
      }
    }

    _saveMutePreference() {
      try {
        global.localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? "1" : "0");
      } catch (_err) {
        // Ignore storage restrictions
      }
    }

    _ensureContext() {
      if (this.muted) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    isMuted() {
      return this.muted;
    }

    toggleMute() {
      this.muted = !this.muted;
      this._saveMutePreference();
      if (this.muted) {
        this.stopBgm();
      } else {
        this._ensureContext();
        this.playClick();
      }
      return this.muted;
    }

    _playTone(freqStart, freqEnd, duration, type, volume, delay) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const start = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freqStart, start);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume || 0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    playClick() {
      this._playTone(520, 680, 0.06, "triangle", 0.09, 0);
    }

    playJump() {
      this._playTone(260, 560, 0.16, "sine", 0.13, 0);
      this._playTone(520, 740, 0.1, "triangle", 0.07, 0.04);
    }

    playSlide() {
      this._playTone(280, 140, 0.13, "triangle", 0.09, 0);
    }

    playCollect(kind, combo) {
      if (kind === "coin" && combo > 1) {
        // Nada naik mengikuti tangga nada pentatonik tiap koin beruntun
        const pent = [0, 2, 4, 7, 9];
        const step = Math.min(combo - 1, 14);
        const semi = pent[step % 5] + 12 * Math.floor(step / 5);
        const f = 783.99 * Math.pow(2, semi / 12);
        this._playTone(f, f, 0.07, "sine", 0.11, 0);
        this._playTone(f * 1.5, f * 1.5, 0.12, "triangle", 0.08, 0.045);
        return;
      }
      if (kind === "crystal") {
        this._playTone(659.25, 659.25, 0.09, "sine", 0.12, 0);
        this._playTone(987.77, 1318.51, 0.17, "triangle", 0.11, 0.06);
        this._playTone(1567.98, 1760.0, 0.15, "sine", 0.08, 0.11);
      } else if (kind === "gem") {
        this._playTone(587.33, 880, 0.11, "sine", 0.12, 0);
        this._playTone(1174.66, 1396.91, 0.16, "triangle", 0.1, 0.06);
      } else {
        this._playTone(783.99, 783.99, 0.07, "sine", 0.11, 0);
        this._playTone(1046.5, 1046.5, 0.12, "triangle", 0.1, 0.055);
      }
    }

    playBiomeShift() {
      this._playTone(392.0, 523.25, 0.22, "sine", 0.09, 0);
      this._playTone(587.33, 783.99, 0.28, "triangle", 0.08, 0.1);
      // Sapuan naik dan akor penutup agar pergantian area terasa megah
      this._playTone(110, 330, 0.8, "sine", 0.04, 0);
      this._playTone(523.25, 523.25, 0.6, "sine", 0.05, 0.35);
      this._playTone(659.25, 659.25, 0.6, "sine", 0.05, 0.35);
      this._playTone(783.99, 783.99, 0.65, "sine", 0.05, 0.35);
    }

    playLand(strength) {
      const k = strength || 0.5;
      this._playTone(150 + 40 * (1 - k), 70, 0.1, "sine", 0.03 + 0.05 * k, 0);
    }

    playComboBreak() {
      this._playTone(440, 260, 0.2, "sine", 0.05, 0);
    }

    playCollision() {
      this._playTone(190, 58, 0.28, "sawtooth", 0.15, 0);
      this._playTone(130, 48, 0.34, "triangle", 0.13, 0.05);
    }

    startBgm() {
      if (this.muted || this.bgmPlaying) return;
      // HTMLAudio playback does not depend on Web Audio being available.
      // Browsers may still require a user gesture before allowing playback.
      this._ensureContext();
      this.bgmPlaying = true;
      const playback = this.music.play();
      if (playback && typeof playback.catch === "function") {
        playback.catch(() => {
          // Browser autoplay restrictions may delay playback until the next user interaction.
          this.bgmPlaying = false;
        });
      }
    }

    stopBgm(reset) {
      this.bgmPlaying = false;
      this.music.pause();
      if (reset) {
        try {
          this.music.currentTime = 0;
        } catch (_err) {
          // Abaikan jika browser belum siap mengatur posisi lagu
        }
      }
    }
  }

  global.AudioManager = AudioManager;
})(window);
