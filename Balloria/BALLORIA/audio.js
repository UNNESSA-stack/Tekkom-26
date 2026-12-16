// Satu elemen HTML Audio berganti sumber untuk seluruh soundtrack.
const soundtrack = document.querySelector("#soundtrack");
let soundLevel = 0.65;
let soundMuted = false;
let fadeLevel = 1;
let fadeTimer = 0;
let requestedTrack = "";
let musicPlaying = false;

// Web Audio menghasilkan efek pendek tanpa menambah player musik.
let audioContext;
let audioVolume;
let noiseBuffer;

const effects = {
  tick: [[440, 440, 0, 0.08, 0.07]],
  go: [[660, 880, 0, 0.17, 0.09]],
  click: [[455, 545, 0, 0.065, 0.075]],
  jump: [[290, 560, 0, 0.14, 0.12]],
  land: [[140, 74, 0, 0.07, 0.09, "sine"]],
  fastfall: [[460, 195, 0, 0.11, 0.09, "sine"]],
  slide: [{ noise: true, delay: 0, length: 0.15, intensity: 0.085, cutoff: 1100 }, [220, 125, 0, 0.11, 0.06, "sine"]],
  pickup: [[660, 880, 0, 0.1, 0.13], [990, 1110, 0.06, 0.09, 0.09]],
  gold: [[523, 659, 0, 0.15, 0.13], [784, 1047, 0.09, 0.24, 0.14]],
  skill: [[330, 660, 0, 0.17, 0.15], [494, 880, 0.12, 0.23, 0.12], [659, 1047, 0.22, 0.26, 0.10]],
  guard: [[520, 780, 0, 0.085, 0.13, "triangle"], [1040, 1280, 0.03, 0.15, 0.10, "sine"]],
  dodge: [[420, 960, 0, 0.12, 0.12, "sine"], [740, 1340, 0.045, 0.14, 0.10, "triangle"]],
  strike: [
    { noise: true, delay: 0, length: 0.13, intensity: 0.15, cutoff: 950 },
    [250, 68, 0, 0.19, 0.17, "sawtooth"],
    [520, 880, 0.02, 0.14, 0.10, "triangle"],
  ],
  combo: [[587, 784, 0, 0.09, 0.10, "sine"], [880, 1175, 0.065, 0.15, 0.11, "triangle"]],
  powerup: [
    [523, 659, 0, 0.10, 0.11, "sine"],
    [659, 784, 0.07, 0.10, 0.11, "sine"],
    [784, 1047, 0.14, 0.19, 0.13, "triangle"],
  ],
  milestone: [
    [440, 440, 0, 0.11, 0.09, "triangle"],
    [554, 554, 0.07, 0.11, 0.09, "triangle"],
    [659, 880, 0.14, 0.24, 0.12, "triangle"],
  ],
  mission: [
    [523, 659, 0, 0.10, 0.10, "triangle"],
    [659, 784, 0.08, 0.10, 0.10, "triangle"],
    [1047, 1047, 0.16, 0.25, 0.13, "sine"],
  ],
  hurt: [{ noise: true, delay: 0, length: 0.11, intensity: 0.13, cutoff: 700 }, [185, 66, 0, 0.24, 0.19]],
  over: [[392, 330, 0, 0.25, 0.12], [293, 262, 0.16, 0.21, 0.11], [196, 165, 0.31, 0.38, 0.09]],
};

function applyAudioVolume() {
  soundtrack.volume = soundLevel * fadeLevel;
  soundtrack.muted = soundMuted;
  if (audioVolume) audioVolume.gain.value = soundMuted ? 0 : soundLevel * 0.62;
}

function setAudioPreferences(muted, volume) {
  soundMuted = muted;
  soundLevel = volume;
  applyAudioVolume();
}

function enableAudio(muted) {
  if (muted || !window.AudioContext) return;
  if (!audioContext) {
    audioContext = new AudioContext();
    audioVolume = audioContext.createGain();
    audioVolume.connect(audioContext.destination);
    applyAudioVolume();
  }
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
}

// Satu transisi aktif. Mengganti pilihan atau menjeda membatalkan callback sebelumnya.
function fadeMusicTo(target, duration, complete) {
  clearInterval(fadeTimer);
  const from = fadeLevel;
  const start = performance.now();
  fadeTimer = setInterval(() => {
    const progress = Math.min(1, (performance.now() - start) / duration);
    fadeLevel = from + (target - from) * progress;
    applyAudioVolume();
    if (progress === 1) {
      clearInterval(fadeTimer);
      fadeTimer = 0;
      if (complete) complete();
    }
  }, 16);
}

function pauseSoundtrack() {
  clearInterval(fadeTimer);
  fadeTimer = 0;
  requestedTrack = "";
  musicPlaying = false;
  soundtrack.pause();
}

function playSoundtrack(character, restart = false) {
  const track = "assets/audio/characters/" + character.id + ".mp3";
  if (!restart && requestedTrack === track && !soundtrack.paused) return;
  clearInterval(fadeTimer);
  requestedTrack = track;
  const changing = soundtrack.getAttribute("src") !== track;

  function begin() {
    if (changing) {
      soundtrack.pause();
      soundtrack.src = track;
    } else if (restart) {
      soundtrack.currentTime = 0;
    }
    if (soundtrack.paused || changing) {
      musicPlaying = false;
      fadeLevel = 0;
      applyAudioVolume();
    }
    soundtrack.play().then(() => {
      if (requestedTrack === track) fadeMusicTo(1, 160);
    }).catch(() => {
      // Pemutar menunggu interaksi berikutnya jika autoplay dibatasi.
    });
  }

  if (changing && !soundtrack.paused && !soundMuted && soundLevel > 0) fadeMusicTo(0, 140, begin);
  else begin();
}

function stopSoundtrack() {
  pauseSoundtrack();
  if (soundtrack.hasAttribute("src")) soundtrack.currentTime = 0;
  fadeLevel = 1;
  applyAudioVolume();
}

function fadeSoundtrack() {
  requestedTrack = "";
  if (!soundtrack.paused) fadeMusicTo(0, 650, stopSoundtrack);
}

function tone(start, end, delay, length, intensity, type = "triangle") {
  if (!audioContext || audioContext.state !== "running" || !audioVolume.gain.value) return;
  const when = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(start, when);
  oscillator.frequency.exponentialRampToValueAtTime(end, when + length);
  envelope.gain.setValueAtTime(0.0001, when);
  envelope.gain.exponentialRampToValueAtTime(intensity, when + 0.022);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + length);
  oscillator.connect(envelope).connect(audioVolume);
  oscillator.start(when);
  oscillator.stop(when + length);
}

function noiseBurst(delay, length, intensity, cutoff = 1000) {
  if (!audioContext || audioContext.state !== "running" || !audioVolume.gain.value) return;
  if (!noiseBuffer) {
    const sampleCount = Math.floor(audioContext.sampleRate * 0.25);
    noiseBuffer = audioContext.createBuffer(1, sampleCount, audioContext.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) data[i] = Math.random() * 2 - 1;
  }
  const when = audioContext.currentTime + delay;
  const source = audioContext.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(cutoff, when);
  filter.Q.setValueAtTime(0.9, when);
  const envelope = audioContext.createGain();
  envelope.gain.setValueAtTime(0.0001, when);
  envelope.gain.exponentialRampToValueAtTime(intensity, when + 0.015);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + length);
  source.connect(filter).connect(envelope).connect(audioVolume);
  source.start(when);
  source.stop(when + length);
}

function sound(effect) {
  const recipe = effects[effect];
  if (!recipe) return;
  for (const note of recipe) {
    if (Array.isArray(note)) tone(...note);
    else if (note.noise) noiseBurst(note.delay, note.length, note.intensity, note.cutoff);
  }
}

