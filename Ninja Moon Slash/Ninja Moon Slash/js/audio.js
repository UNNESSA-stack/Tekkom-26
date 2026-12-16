'use strict';

/**
 * ============================================================================
 * CINEMATIC JAPANESE SHINOBI AUDIO & SEIYUU VOICE ENGINE
 * - Traditional Feudal Japanese BGM: Shamisen Pluck, Shakuhachi Flute & Taiko
 * - Temple Stereo Reverb & Warm Saturation
 * - Japanese Seiyuu Jutsu Voice-Lines + Dark Anime Vocal Formant Kiai Synth
 * - Supports custom voice cover .mp3 files in ./assets/voice/ (auto-fallback)
 * ============================================================================
 */
class SoundFX {
  constructor() {
    this.ctx = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.reverbNode = null;
    this.bgmReverbSend = null;
    this.sfxReverbSend = null;
    this.noiseBuffer = null;

    this.bgmVolume = 0.55;
    this.sfxVolume = 0.75;
    this.bgmMuted = false;

    this.jpVoice = null;
    this.voiceReady = false;
    this.customVoiceCache = {};

    // D Hirajoshi Japanese Pentatonic Scale (D, E, F, A, Bb)
    this.scale = [
      146.83, 164.81, 174.61, 220.00, 233.08,
      293.66, 329.63, 349.23, 440.00, 466.16,
      587.33, 659.25, 698.46, 880.00, 932.33
    ];

    // Shamisen & Shakuhachi Melodic Patterns
    this.leadPattern = [
      10, -1, 12, 13, 12, 10, 9, -1,
      8, 9, 10, -1, 7, -1, 5, -1,
      10, 12, 13, 14, 13, 12, 10, 9,
      12, -1, 9, -1, 10, -1, -1, -1
    ];

    this.bossLeadPattern = [
      14, 13, 12, 13, 10, -1, 12, 13,
      14, 12, 10, 9, 8, 9, 10, 12,
      13, 12, 10, 9, 7, 8, 9, 10,
      12, 10, 9, 7, 5, -1, 7, 9
    ];

    // Shakuhachi haunting long notes (every 8 steps)
    this.flutePattern = {
      0: 10,
      8: 8,
      16: 13,
      24: 12
    };

    this.bassPattern = [
      0, -1, 5, -1, 0, -1, 5, -1,
      3, -1, 8, -1, 4, -1, 9, -1,
      0, -1, 5, -1, 2, -1, 7, -1,
      3, -1, 4, -1, 0, 5, 0, -1
    ];

    this.stepIndex = 0;
    this.stepTimer = 0;
    this.stepInterval = 0.115;

    this._initJapaneseVoice();
  }

  _initJapaneseVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      if (voices.length === 0) return;

      // Prioritize deep/natural Japanese voices (Seiyuu-like cadence)
      const jpVoices = voices.filter((v) =>
        (v.lang || '').toLowerCase().startsWith('ja')
      );

      if (jpVoices.length > 0) {
        const preferred =
          jpVoices.find((v) => /keita|ichiro|otoya|daichi|naoki|google/i.test(v.name)) ||
          jpVoices[0];
        this.jpVoice = preferred;
        this.voiceReady = true;
      }
    };

    pickVoice();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = pickVoice;
    }
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmMuted ? 0 : this.bgmVolume * 0.50;
      this.bgmGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume * 0.65;
      this.sfxGain.connect(this.ctx.destination);

      this._buildNoiseBuffer();
      this._buildTempleReverb();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.voiceReady) {
      this._initJapaneseVoice();
    }
  }

  _buildNoiseBuffer() {
    const length = this.ctx.sampleRate * 1.5;
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  _buildTempleReverb() {
    try {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * 0.95);
      const impulse = this.ctx.createBuffer(2, length, rate);

      for (let ch = 0; ch < 2; ch++) {
        const channelData = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const decay = Math.pow(1 - i / length, 2.6);
          channelData[i] = (Math.random() * 2 - 1) * decay;
        }
      }

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = impulse;

      this.bgmReverbSend = this.ctx.createGain();
      this.bgmReverbSend.gain.value = 0.28;
      this.bgmReverbSend.connect(this.reverbNode);

      this.sfxReverbSend = this.ctx.createGain();
      this.sfxReverbSend.gain.value = 0.24;
      this.sfxReverbSend.connect(this.reverbNode);

      const masterWet = this.ctx.createGain();
      masterWet.gain.value = 0.55;
      this.reverbNode.connect(masterWet);
      masterWet.connect(this.ctx.destination);
    } catch (_err) {
      this.reverbNode = null;
    }
  }

  setBgmVolume(val0to1) {
    this.bgmVolume = Math.max(0, Math.min(1, val0to1));
    if (this.bgmGain && this.ctx) {
      const target = this.bgmMuted ? 0 : this.bgmVolume * 0.50;
      this.bgmGain.gain.setValueAtTime(target, this.ctx.currentTime);
    }
    if (this.bgmReverbSend && this.ctx) {
      const wet = this.bgmMuted ? 0 : this.bgmVolume * 0.28;
      this.bgmReverbSend.gain.setValueAtTime(wet, this.ctx.currentTime);
    }
  }

  setBgmMuted(muted) {
    this.bgmMuted = Boolean(muted);
    this.setBgmVolume(this.bgmVolume);
  }

  setSfxVolume(val0to1) {
    this.sfxVolume = Math.max(0, Math.min(1, val0to1));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume * 0.65, this.ctx.currentTime);
    }
    if (this.sfxReverbSend && this.ctx) {
      this.sfxReverbSend.gain.setValueAtTime(this.sfxVolume * 0.24, this.ctx.currentTime);
    }
  }

  /**
   * ==========================================================================
   * BADASS JAPANESE SHINOBI VOICE COVER ENGINE
   * Maps jutsu triggers to authentic Japanese anime incantations + Kiai synth
   * ==========================================================================
   */
  _mapToJapaneseShinobiPhrase(rawText) {
    const key = (rawText || '').toLowerCase();
    if (key.includes('crescent')) {
      return {
        jp: '月牙斬！',
        file: './assets/voice/crescent.mp3',
        kiaiType: 'heavy',
        pitch: 0.78,
        rate: 1.15
      };
    }
    if (key.includes('mirage')) {
      return {
        jp: '影分身・瞬殺！',
        file: './assets/voice/mirage.mp3',
        kiaiType: 'swift',
        pitch: 0.82,
        rate: 1.18
      };
    }
    if (key.includes('eclipse') || key.includes('chain')) {
      return {
        jp: '影鎖・束縛！',
        file: './assets/voice/chains.mp3',
        kiaiType: 'swift',
        pitch: 0.80,
        rate: 1.16
      };
    }
    if (key.includes('crimson') || key.includes('domain') || key.includes('tsukikage')) {
      return {
        jp: '奥義・月影紅蓮陣！',
        file: './assets/voice/domain.mp3',
        kiaiType: 'ultimate',
        pitch: 0.72,
        rate: 1.02
      };
    }
    return {
      jp: rawText,
      file: null,
      kiaiType: 'swift',
      pitch: 0.80,
      rate: 1.12
    };
  }

  /**
   * Dark Anime Shinobi Vocal Formant + Sub-Bass Echo (Non-robotic Kiai layer)
   */
  playShinobiKiai(intensity = 'swift') {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01) return;

    const now = this.ctx.currentTime;
    const isUlt = intensity === 'ultimate';
    const isHeavy = intensity === 'heavy' || isUlt;
    const dur = isUlt ? 0.52 : isHeavy ? 0.30 : 0.19;

    // Deep chest vocal cord pulse (sawtooth passed through vocal tract formants)
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const basePitch = isUlt ? 98 : isHeavy ? 114 : 132;
    osc.frequency.setValueAtTime(basePitch * 1.16, now);
    osc.frequency.exponentialRampToValueAtTime(basePitch, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(basePitch * 0.76, now + dur);

    // Vocal Formant Filters ("AH / OH" Japanese samurai shout resonance)
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(isUlt ? 640 : 730, now);
    f1.Q.value = 4.5;

    const f2 = this.ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(isUlt ? 1080 : 1220, now);
    f2.Q.value = 5.5;

    const vocalEnv = this.ctx.createGain();
    vocalEnv.gain.setValueAtTime(0.001, now);
    vocalEnv.gain.linearRampToValueAtTime(isUlt ? 0.36 : 0.25, now + 0.025);
    vocalEnv.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(f1);
    osc.connect(f2);
    f1.connect(vocalEnv);
    f2.connect(vocalEnv);

    vocalEnv.connect(this.sfxGain);
    if (this.sfxReverbSend) vocalEnv.connect(this.sfxReverbSend);

    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Sub-bass anime aura boom behind the voice
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isUlt ? 110 : 92, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + dur + 0.15);
    subGain.gain.setValueAtTime(isUlt ? 0.42 : 0.26, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.16);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + dur + 0.18);
  }

  speakVoiceLine(text, { pitch = 0.80, rate = 1.12 } = {}) {
    if (this.sfxVolume <= 0.01) return;
    const mapped = this._mapToJapaneseShinobiPhrase(text);

    // Always trigger dark shinobi kiai + sub-bass aura so voice feels cinematic
    this.playShinobiKiai(mapped.kiaiType);

    // 1. Optional custom voice-cover .mp3 if user places files in ./assets/voice/
    if (mapped.file && this.customVoiceCache[mapped.file] !== 'missing') {
      try {
        const audio = new Audio(mapped.file);
        audio.volume = Math.max(0, Math.min(1, this.sfxVolume));
        audio.play().catch(() => {
          this.customVoiceCache[mapped.file] = 'missing';
        });
        return;
      } catch (_e) {
        this.customVoiceCache[mapped.file] = 'missing';
      }
    }

    // 2. Speak Japanese phrase ONLY if a real Japanese (ja-JP) voice is available
    // (Never fallback to robotic English voice!)
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!this.voiceReady || !this.jpVoice) {
      this._initJapaneseVoice();
    }
    if (!this.jpVoice) return;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(mapped.jp);
      utter.voice = this.jpVoice;
      utter.lang = 'ja-JP';
      utter.volume = Math.max(0, Math.min(1, this.sfxVolume));
      utter.pitch = mapped.pitch || pitch;
      utter.rate = mapped.rate || rate;
      window.speechSynthesis.speak(utter);
    } catch (_err) {
      // Safe fallback
    }
  }

  /**
   * ==========================================================================
   * FEUDAL JAPANESE BGM (SHAMISEN + SHAKUHACHI + WAR TAIKO)
   * ==========================================================================
   */
  updateBGM(dt, isActive, isBossFight = false) {
    if (!isActive || this.bgmMuted || this.bgmVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const tempoMultiplier = isBossFight ? 0.85 : 1.0;
    this.stepTimer += dt;
    if (this.stepTimer >= this.stepInterval * tempoMultiplier) {
      this.stepTimer -= this.stepInterval * tempoMultiplier;
      this._playBgmStep(this.stepIndex, isBossFight);
      this.stepIndex = (this.stepIndex + 1) % 32;
    }
  }

  _playShamisenNote(freq, now, isBossFight) {
    const dur = 0.24;
    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    // Rich string harmonics + sawari buzz
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 1.018, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.022);

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq, now);

    // String pluck brightness decay (eliminates robotic harshness)
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isBossFight ? 3400 : 2600, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + dur);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.20, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + dur + 0.01);
    subOsc.stop(now + dur + 0.01);
  }

  _playShakuhachiNote(freq, now) {
    const dur = 0.78;
    const osc = this.ctx.createOscillator();
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.96, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.09);

    // Expressive bamboo flute pitch vibrato
    vib.type = 'sine';
    vib.frequency.value = 5.4;
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.014, now + 0.25);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    filter.type = 'bandpass';
    filter.frequency.value = freq * 1.3;
    filter.Q.value = 1.6;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    if (this.bgmReverbSend) gain.connect(this.bgmReverbSend);

    osc.start(now);
    vib.start(now);
    osc.stop(now + dur + 0.02);
    vib.stop(now + dur + 0.02);
  }

  _playTaikoDrum(now, isHeavy = true) {
    const dur = isHeavy ? 0.28 : 0.14;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isHeavy ? 128 : 175, now);
    osc.frequency.exponentialRampToValueAtTime(isHeavy ? 36 : 68, now + dur);

    gain.gain.setValueAtTime(isHeavy ? 0.42 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this.bgmGain);
    if (isHeavy && this.bgmReverbSend) gain.connect(this.bgmReverbSend);

    osc.start(now);
    osc.stop(now + dur + 0.01);

    // Taiko wooden bachi stick transient
    if (this.noiseBuffer) {
      const slap = this.ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = isHeavy ? 950 : 1850;
      filter.Q.value = 2.5;
      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(isHeavy ? 0.16 : 0.12, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      slap.connect(filter);
      filter.connect(sGain);
      sGain.connect(this.bgmGain);
      slap.start(now);
      slap.stop(now + 0.05);
    }
  }

  _playBgmStep(step, isBossFight) {
    const now = this.ctx.currentTime;
    const pattern = isBossFight ? this.bossLeadPattern : this.leadPattern;
    const noteIdx = pattern[step];

    // 1. Plucked Shamisen Lead
    if (noteIdx >= 0 && noteIdx < this.scale.length) {
      this._playShamisenNote(this.scale[noteIdx], now, isBossFight);
    }

    // 2. Haunting Shakuhachi Flute Phrase
    const fluteIdx = this.flutePattern[step];
    if (fluteIdx !== undefined && fluteIdx < this.scale.length) {
      this._playShakuhachiNote(this.scale[fluteIdx], now);
    }

    // 3. Deep Koto / Shamisen Bass
    const bassIdx = this.bassPattern[step];
    if (bassIdx >= 0 && bassIdx < this.scale.length) {
      const freq = this.scale[bassIdx] * 0.5;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.value = 320;

      gain.gain.setValueAtTime(0.30, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    // 4. War Taiko Drums & Hyoshigi Clack
    if (step % 4 === 0 || (isBossFight && step % 8 === 6)) {
      this._playTaikoDrum(now, true);
    } else if (step % 4 === 2) {
      this._playTaikoDrum(now, false);
    }
  }

  /**
   * ==========================================================================
   * LOW-LEVEL SFX HELPERS (FILTERED & NON-ROBOTIC)
   * ==========================================================================
   */
  _playSfxTone(type, startFreq, endFreq, duration, volume, delay = 0, useReverb = false) {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.001) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    // Soften harsh square/sawtooth automatically
    osc.type = type === 'square' ? 'triangle' : type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(900, startFreq * 2.5), now);
    filter.frequency.exponentialRampToValueAtTime(450, now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    if (useReverb && this.sfxReverbSend) {
      gain.connect(this.sfxReverbSend);
    }

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  _playSfxNoise(duration, filterType, startFreq, endFreq, volume, delay = 0, qVal = 1.8, useReverb = false) {
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.sfxVolume <= 0.001) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = qVal;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    if (useReverb && this.sfxReverbSend) {
      gain.connect(this.sfxReverbSend);
    }

    src.start(now);
    src.stop(now + duration + 0.01);
  }

  /**
   * Razor-Sharp Katana Steel Ring ("SHING!")
   */
  _playKatanaSteelRing(baseFreq = 3200, duration = 0.24, volume = 0.16, delay = 0) {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.001) return;
    const now = this.ctx.currentTime + delay;

    const ratios = [1.0, 1.414, 1.732];
    ratios.forEach((r, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * r, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * r * 0.985, now + duration);

      gain.gain.setValueAtTime(volume / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      if (this.sfxReverbSend) gain.connect(this.sfxReverbSend);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    });
  }

  /**
   * ==========================================================================
   * GAMEPLAY & TSUKIKAGE JUTSU SOUND EFFECTS
   * ==========================================================================
   */
  playMenuClick() {
    // Hyoshigi wooden clack
    this._playSfxNoise(0.035, 'bandpass', 1650, 1200, 0.24, 0, 5.0);
    this._playSfxTone('triangle', 880, 620, 0.04, 0.16);
  }

  playMenuConfirm() {
    // Katana unsheath chime + taiko thump
    this._playKatanaSteelRing(2950, 0.28, 0.18, 0);
    this._playSfxTone('sine', 146.83, 48, 0.22, 0.32, 0, true);
  }

  playFootstep() {
    this._playSfxNoise(0.045, 'bandpass', 640, 280, 0.12, 0, 1.4);
  }

  playSkid() {
    this._playSfxNoise(0.13, 'bandpass', 1750, 480, 0.26, 0, 2.2);
    this._playSfxTone('triangle', 220, 95, 0.10, 0.18);
  }

  playSlash() {
    // Wind-cutting blade swoosh + metallic katana edge + short shinobi breath
    this._playSfxNoise(0.15, 'bandpass', 2600, 420, 0.48, 0, 1.6, true);
    this._playKatanaSteelRing(3400, 0.16, 0.11, 0.01);
    this._playSfxTone('sawtooth', 380, 95, 0.12, 0.22);
  }

  playHit() {
    // Heavy steel clash + visceral impact thud (no 8-bit beep)
    this._playSfxNoise(0.14, 'lowpass', 1800, 160, 0.56, 0, 1.2, true);
    this._playKatanaSteelRing(2600, 0.19, 0.17, 0);
    this._playSfxTone('sine', 165, 42, 0.15, 0.42);
  }

  playKunai() {
    // High-speed whistling steel throw
    this._playSfxNoise(0.09, 'bandpass', 4200, 1600, 0.28, 0, 3.5);
    this._playKatanaSteelRing(3900, 0.10, 0.10, 0);
  }

  playChargeTick(ratio = 0.5) {
    const freq = 587.33 + ratio * 880;
    this._playSfxTone('sine', freq, freq * 1.08, 0.08, 0.15, 0, true);
  }

  playCrescentFang() {
    // Giant crescent vacuum wave + katana resonance + sub boom
    this._playSfxNoise(0.28, 'bandpass', 3000, 360, 0.58, 0, 1.5, true);
    this._playKatanaSteelRing(3100, 0.34, 0.22, 0.02);
    this._playSfxTone('sine', 150, 38, 0.26, 0.44, 0, true);
  }

  playBloodMirage() {
    // Kawarimi spatial shadow warp + critical assassination slash
    this._playKatanaSteelRing(3600, 0.25, 0.20, 0);
    this._playSfxNoise(0.19, 'bandpass', 520, 3400, 0.48, 0, 2.0, true);
    this._playSfxNoise(0.16, 'bandpass', 2800, 580, 0.52, 0.07, 1.8, true);
    this._playSfxTone('sine', 180, 44, 0.20, 0.38, 0.07);
  }

  playEclipseChain(isLockOn = false) {
    if (isLockOn) {
      // Heavy kusarigama chain lock + high-speed zip
      this._playKatanaSteelRing(3800, 0.22, 0.24, 0);
      this._playSfxNoise(0.22, 'bandpass', 1400, 3600, 0.42, 0.02, 2.4, true);
      this._playSfxTone('sine', 240, 620, 0.18, 0.26, 0.03);
    } else {
      // Triple chain-kunai rattling launch
      this._playKatanaSteelRing(3500, 0.16, 0.16, 0);
      this._playKatanaSteelRing(4100, 0.16, 0.14, 0.03);
      this._playSfxNoise(0.12, 'bandpass', 3600, 1400, 0.30, 0, 2.8);
    }
  }

  playMeteorImpact() {
    // Earthquake shockwave + war taiko slam
    this._playSfxNoise(0.36, 'lowpass', 1350, 65, 0.62, 0, 1.1, true);
    this._playSfxTone('sine', 155, 30, 0.34, 0.54, 0, true);
    this._playKatanaSteelRing(2200, 0.25, 0.16, 0);
  }

  playCrimsonDomain() {
    // Deep Temple Bronze Gong + 7 Lightning Katana Slashes
    this._playSfxTone('sine', 146.83, 73.42, 0.85, 0.54, 0, true);
    this._playSfxTone('triangle', 293.66, 146.83, 0.70, 0.32, 0, true);
    this._playKatanaSteelRing(2400, 0.65, 0.24, 0);

    for (let i = 0; i < 7; i++) {
      const delay = 0.07 + i * 0.065;
      this._playSfxNoise(0.09, 'bandpass', 3200, 750, 0.42, delay, 2.0, true);
      this._playKatanaSteelRing(3400 + i * 180, 0.12, 0.14, delay);
    }
  }

  playFireDragon() {
    // Roaring crimson dragon flame + deep wind
    this._playSfxNoise(0.60, 'lowpass', 1950, 140, 0.62, 0, 1.3, true);
    this._playSfxTone('sawtooth', 130, 293.66, 0.32, 0.30, 0, true);
    this._playSfxTone('sine', 110, 38, 0.45, 0.44, 0.05, true);
  }

  playJump(isDouble = false) {
    if (isDouble) {
      // Mid-air somersault wind burst
      this._playSfxNoise(0.12, 'bandpass', 1800, 650, 0.28, 0, 2.0);
      this._playSfxTone('sine', 260, 540, 0.12, 0.20);
    } else {
      this._playSfxNoise(0.08, 'bandpass', 1100, 480, 0.20, 0, 1.6);
      this._playSfxTone('sine', 180, 390, 0.10, 0.20);
    }
  }

  playWallJump() {
    this._playSfxNoise(0.08, 'bandpass', 1400, 560, 0.26, 0, 2.0);
    this._playSfxTone('sine', 220, 490, 0.10, 0.24);
  }

  playDash() {
    // Shunpo shadow-step sonic air snap
    this._playSfxNoise(0.17, 'bandpass', 900, 3100, 0.46, 0, 1.9, true);
    this._playSfxTone('sine', 240, 75, 0.15, 0.28);
  }

  playPickup(isScroll = false) {
    if (isScroll) {
      // Sacred Shinobi Scroll harmonic koto arpeggio
      const notes = [587.33, 698.46, 880.00, 1174.66];
      notes.forEach((f, i) => {
        this._playSfxTone('triangle', f, f, 0.22, 0.24, i * 0.055, true);
      });
    } else {
      this._playSfxTone('sine', 587.33, 880.00, 0.14, 0.24, 0, true);
    }
  }

  playEnemyDeath() {
    // Shadow dissipation whoosh + low taiko thud
    this._playSfxNoise(0.28, 'lowpass', 1300, 90, 0.54, 0, 1.4, true);
    this._playSfxTone('sine', 145, 36, 0.26, 0.42, 0, true);
  }

  playPlayerHurt() {
    this._playSfxTone('sawtooth', 165, 46, 0.24, 0.40);
    this._playSfxNoise(0.18, 'lowpass', 950, 130, 0.44);
  }

  playBossRoar() {
    // Demon Shogun war-horn + thunderous O-Taiko
    this._playSfxNoise(0.45, 'lowpass', 720, 55, 0.62, 0, 1.2, true);
    this._playSfxTone('sawtooth', 98, 32, 0.48, 0.46, 0, true);
    this._playSfxTone('sine', 130, 28, 0.52, 0.52, 0, true);
  }

  playGameOver() {
    // Somber Shakuhachi & Temple Bell
    this._playSfxTone('triangle', 440.00, 415.30, 0.34, 0.28, 0, true);
    this._playSfxTone('triangle', 349.23, 329.63, 0.34, 0.28, 0.28, true);
    this._playSfxTone('sine', 293.66, 146.83, 0.65, 0.36, 0.56, true);
  }

  playVictory() {
    // Heroic Japanese Hirajoshi Shamisen Fanfare + Taiko Finale
    const notes = [587.33, 698.46, 880.00, 932.33, 1174.66];
    notes.forEach((f, idx) => {
      this._playSfxTone('triangle', f, f, idx === 4 ? 0.55 : 0.16, 0.30, idx * 0.11, true);
    });
    this._playSfxTone('sine', 146.83, 36, 0.45, 0.46, 0.44, true);
  }
}