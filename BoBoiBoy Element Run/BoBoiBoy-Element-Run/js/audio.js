export const defaultSettings = {
  master: 0.5,
  music: 0.25,
  sfx: 0.65,
  mute: false,
  shake: true,
};

const MUSIC_STEP = 60 / 124 / 2;
const MUSIC_LOOKAHEAD = 0.04;
const ADVENTURE = [
  { bass: 48, harmony: [60, 64, 67], lead: [72, 76, 79, null, 81, 79, 76, null] },
  { bass: 43, harmony: [59, 62, 67], lead: [74, null, 79, 81, 83, 81, 79, null] },
  { bass: 45, harmony: [60, 64, 69], lead: [76, 81, 84, null, 83, 81, 76, null] },
  { bass: 41, harmony: [60, 65, 69], lead: [77, 76, 72, null, 74, 72, 69, null] },
  { bass: 48, harmony: [60, 64, 67], lead: [72, null, 76, 79, 84, 83, 79, null] },
  { bass: 43, harmony: [59, 62, 67], lead: [79, 74, 71, null, 74, 79, 81, 83] },
  { bass: 41, harmony: [60, 65, 69], lead: [84, null, 81, 77, 79, 77, 76, null] },
  { bass: 43, harmony: [59, 65, 67], lead: [74, 77, 79, null, 83, 81, 79, 74] },
];
const CHASE = [
  { bass: 45, harmony: [57, 60, 64], lead: [69, null, 76, 72, 69, 76, 79, 76] },
  { bass: 41, harmony: [60, 65, 69], lead: [65, 69, 72, null, 77, 76, 72, 69] },
  { bass: 43, harmony: [59, 62, 67], lead: [67, null, 74, 71, 67, 74, 79, 77] },
  { bass: 40, harmony: [56, 59, 64], lead: [68, 71, 74, 76, 80, 79, 76, 71] },
];

const frequency = (note) => 440 * 2 ** ((note - 69) / 12);

// Original sound effects. A layer sweeps an oscillator pitch or filtered noise.
const sweep = (wave, start, end, duration, volume, delay = 0) =>
  ({ wave, start, end, duration, volume, delay });
const noise = (start, end, duration, volume, delay = 0) =>
  sweep("noise", start, end, duration, volume, delay);
const SOUND_EFFECTS = {
  footstep: [sweep("sine", 75, 45, 0.038, 0.055)],
  jump: [sweep("triangle", 330, 705, 0.13, 0.18)],
  land: [sweep("sine", 112, 51, 0.10, 0.13)],
  pickup: [sweep("sine", 985, 1280, 0.16, 0.23), sweep("sine", 1468, 1680, 0.18, 0.16, 0.06)],
  skillCharge: [noise(570, 1600, 0.10, 0.12)],
  damage: [sweep("triangle", 190, 58, 0.22, 0.27), noise(630, 290, 0.15, 0.18)],
  defeat: [sweep("triangle", 500, 110, 0.14, 0.16)],
  over: [sweep("triangle", 220, 55, 0.58, 0.28)],
  complete: [sweep("triangle", 660, 1320, 0.52, 0.27)],
  transformLightning: [
    noise(1400, 3800, 0.18, 0.38), sweep("sawtooth", 360, 1550, 0.15, 0.22),
    sweep("triangle", 988, 1480, 0.23, 0.18, 0.11),
  ],
  transformEarth: [
    sweep("triangle", 58, 147, 0.27, 0.36), noise(300, 530, 0.28, 0.4),
    sweep("sine", 294, 392, 0.20, 0.24, 0.15),
  ],
  transformWind: [
    noise(500, 1700, 0.36, 0.40), sweep("sine", 523, 784, 0.18, 0.22, 0.07),
    sweep("sine", 784, 1175, 0.21, 0.17, 0.17),
  ],
  lightningSword: [
    noise(2500, 940, 0.24, 0.52), sweep("sawtooth", 790, 265, 0.17, 0.25),
    sweep("triangle", 1040, 545, 0.18, 0.14, 0.05),
  ],
  skyThrow: [noise(900, 3200, 0.33, 0.42), sweep("triangle", 360, 1510, 0.30, 0.25)],
  swordRain: [
    sweep("sine", 108, 39, 0.44, 0.49), noise(1400, 410, 0.43, 0.46),
    sweep("sawtooth", 940, 315, 0.09, 0.19, 0.09),
    sweep("sawtooth", 1250, 330, 0.10, 0.15, 0.21),
  ],
  earthPillar: [noise(370, 160, 0.20, 0.35), sweep("sine", 107, 42, 0.20, 0.32)],
  golemRise: [
    noise(210, 580, 0.52, 0.46), sweep("triangle", 50, 85, 0.42, 0.36),
    sweep("triangle", 121, 62, 0.27, 0.23, 0.22),
  ],
  golemStrike: [noise(770, 190, 0.23, 0.42), sweep("sine", 127, 41, 0.28, 0.46)],
  windVortex: [
    noise(450, 1550, 0.54, 0.56), noise(1110, 490, 0.31, 0.32, 0.17),
    sweep("sine", 240, 570, 0.29, 0.16, 0.04),
  ],
  windDiscs: [
    noise(920, 1900, 0.21, 0.53), sweep("sine", 390, 840, 0.18, 0.20),
    noise(1560, 660, 0.25, 0.48, 0.12), sweep("sine", 770, 465, 0.23, 0.22, 0.12),
  ],
  goblinGrowl: [noise(930, 420, 0.23, 0.30), sweep("sawtooth", 172, 102, 0.24, 0.17)],
  goblinDefeat: [sweep("triangle", 238, 72, 0.22, 0.23), noise(840, 350, 0.13, 0.18)],
  beastGrowl: [
    noise(560, 215, 0.38, 0.36), sweep("sawtooth", 95, 55, 0.36, 0.27),
    sweep("triangle", 112, 68, 0.23, 0.23, 0.10),
  ],
  beastLunge: [noise(750, 350, 0.26, 0.40), sweep("triangle", 125, 60, 0.23, 0.29)],
  beastDefeat: [noise(460, 150, 0.33, 0.35), sweep("sawtooth", 84, 36, 0.35, 0.22)],
  gagaArrival: [
    sweep("sawtooth", 111, 63, 0.40, 0.26), noise(800, 270, 0.38, 0.33),
    sweep("triangle", 715, 414, 0.11, 0.22, 0.16),
  ],
  gagaSmash: [noise(1380, 310, 0.25, 0.43), sweep("sine", 126, 35, 0.31, 0.44)],
  danger: [sweep("triangle", 880, 990, 0.12, 0.27), sweep("triangle", 1175, 1175, 0.15, 0.32, 0.13)],
};

function createNoise(context) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.6), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

function playEffect(context, bus, noiseBuffer, name, at) {
  for (const { wave, start, end, duration, volume, delay } of SOUND_EFFECTS[name] ?? []) {
    const time = at + delay;
    if (wave !== "noise") {
      pluck(context, bus, time, start, duration, volume, wave, end);
      continue;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noiseBuffer;
    filter.type = "bandpass";
    filter.Q.value = 0.65;
    filter.frequency.setValueAtTime(start, time);
    filter.frequency.exponentialRampToValueAtTime(end, time + duration);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    source.connect(filter).connect(gain).connect(bus);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    source.start(time);
    source.stop(time + duration);
  }
}

function pluck(context, bus, at, hz, duration, volume, type = "triangle", end = hz) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(hz, at);
  oscillator.frequency.exponentialRampToValueAtTime(end, at + duration);
  envelope.gain.setValueAtTime(0.0001, at);
  envelope.gain.exponentialRampToValueAtTime(volume, at + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(envelope).connect(bus);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
  oscillator.start(at);
  oscillator.stop(at + duration);
}

function playMusicStep(context, bus, beat, chasing, at) {
  const track = chasing ? CHASE : ADVENTURE;
  const step = beat % 8;
  const bar = track[Math.floor(beat / 8) % track.length];
  const lead = bar.lead[step];
  if (lead !== null) {
    pluck(context, bus, at, frequency(lead), 0.27, 0.34);
    pluck(context, bus, at, frequency(lead + 12), 0.10, 0.075, "sine");
  }
  if (chasing ? step % 2 === 0 : step === 0 || step === 3 || step === 4 || step === 6) {
    const fifth = step === 3 || step === 6;
    pluck(context, bus, at, frequency(bar.bass + (fifth ? 7 : 0)), 0.23, 0.35);
  }
  if (step === 0 || step === 4) {
    for (const [i, note] of bar.harmony.entries())
      pluck(context, bus, at + i * 0.016, frequency(note), 0.43, 0.10, "sine");
    pluck(context, bus, at, 113, 0.13, chasing ? 0.41 : 0.26, "sine", 47);
  } else if (step === 2 || step === 6) {
    pluck(context, bus, at, 242, 0.085, chasing ? 0.27 : 0.18, "triangle", 108);
  } else if (chasing || step === 3 || step === 7) {
    pluck(context, bus, at, 1740, 0.039, 0.065, "sine", 976);
  }
}

export function loadSettings() {
  try {
    const p = JSON.parse(localStorage.getItem("element-run-settings")) || {};
    return {
      ...defaultSettings,
      ...Object.fromEntries(
        Object.entries(p).filter(
          ([k, v]) =>
            k in defaultSettings &&
            (typeof defaultSettings[k] === "boolean"
              ? typeof v === "boolean"
              : Number.isFinite(v) && v >= 0 && v <= 1),
        ),
      ),
    };
  } catch {
    return { ...defaultSettings };
  }
}
export class Audio {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.musicBus = null;
    this.effectsBus = null;
    this.lastEffect = new Map();
    this.beat = 0;
    this.nextBeat = 0;
  }
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.musicBus = this.ctx.createGain();
        this.effectsBus = this.ctx.createGain();
        const output = this.ctx.createDynamicsCompressor();
        this.musicBus.connect(output);
        this.effectsBus.connect(output);
        output.connect(this.ctx.destination);
        this.noise = createNoise(this.ctx);
      }
      this.ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional on unsupported browsers. */
    }
  }
  event(name) {
    if (!this.effectsBus || this.ctx.state !== "running" || this.settings.mute || this.settings.sfx === 0) return;
    const at = this.ctx.currentTime;
    if (at - (this.lastEffect.get(name) ?? -Infinity) < 0.048) return;
    this.lastEffect.set(name, at);
    this.effectsBus.gain.value = this.settings.master * this.settings.sfx;
    playEffect(this.ctx, this.effectsBus, this.noise, name, at);
  }
  update(time, chasing = false) {
    if (!this.musicBus || this.ctx.state !== "running") return;
    this.musicBus.gain.value = this.settings.mute ? 0 : this.settings.music * this.settings.master;
    this.effectsBus.gain.value = this.settings.mute ? 0 : this.settings.sfx * this.settings.master;
    if (time + MUSIC_LOOKAHEAD < this.nextBeat) return;
    const wait = Math.max(0, this.nextBeat - time);
    this.nextBeat = time + wait + MUSIC_STEP;
    playMusicStep(this.ctx, this.musicBus, this.beat++, chasing, this.ctx.currentTime + wait);
  }
  suspend() {
    this.ctx?.suspend().catch(() => {});
  }
  reset() {
    this.beat = 0;
    this.nextBeat = 0;
    this.lastEffect.clear();
  }
}
