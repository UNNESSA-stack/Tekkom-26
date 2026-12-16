// Efek suara 8-bit Shadow Dash, dibuat langsung dengan WebAudio (tanpa file audio). Ikut mute (tombol musik / tombol M).
(() => {
'use strict';
let ac = null, master = null, noiseBuf = null; const last = {};
function init(override) {
  if (ac) return ac;
  const C = window.AudioContext || window.webkitAudioContext; if (!override && !C) return null;
  ac = override || new C();
  master = ac.createGain(); master.gain.value = 4;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -6; comp.knee.value = 4; comp.ratio.value = 8; comp.attack.value = .002; comp.release.value = .08; master.connect(comp); comp.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ac;
}
function tone(type, f0, f1, dur, vol = .2, delay = 0) {
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, vol, f0, f1, delay = 0, type = 'bandpass', Q = 1.2) {
  const t = ac.currentTime + delay, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  n.buffer = noiseBuf; f.type = type; f.Q.value = Q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  n.connect(f); f.connect(g); g.connect(master); n.start(t, Math.random() * .5); n.stop(t + dur + .02);
}
function arp(type, freqs, step, vol, dur = .09) { freqs.forEach((f, i) => tone(type, f, f, dur, vol, i * step)); }

const S = {
  jump()   { tone('square', 280, 620, .11, .15); },
  djump()  { tone('square', 480, 1100, .13, .14); tone('triangle', 960, 1900, .1, .08, .02); },
  land()   { noise(.07, .16, 300, 120, 0, 'lowpass'); tone('sine', 110, 50, .09, .2); },
  slash(mv = 0) {
    const f = [1, .75, 1.15, .6][mv % 4];
    noise(mv === 3 ? .3 : .17, .3, 800 * f, 3800 * f, 0, 'bandpass', 2); tone('sawtooth', 900 * f, 300 * f, .12, .07); tone('square', 1500 * f, 700 * f, .05, .05, .06);
    if (mv === 2) { noise(.15, .25, 900, 3500, .11, 'bandpass', 2); tone('sawtooth', 1000, 350, .1, .06, .11); }
  },
  throw()  { tone('square', 1100, 500, .06, .12); noise(.05, .1, 3000, 1500); },
  hit()    { tone('square', 330, 180, .07, .17); noise(.05, .15, 2000, 800); },
  break()  { noise(.2, .3, 1800, 300, 0, 'bandpass', .9); tone('square', 420, 70, .18, .16); tone('triangle', 200, 60, .2, .15); },
  ting()   { tone('sine', 2400, 2200, .12, .14); tone('square', 3200, 3000, .05, .04); },
  rock()   { noise(.32, .4, 600, 60, 0, 'lowpass'); tone('sine', 90, 35, .3, .35); },
  hurt()   { tone('sawtooth', 420, 70, .3, .26); noise(.2, .25, 1200, 200); },
  shieldBreak() { tone('triangle', 1400, 300, .25, .2); noise(.15, .2, 5000, 1000, 0, 'highpass'); },
  heart()  { arp('square', [523, 659, 784, 1047], .06, .13); },
  shield() { arp('triangle', [392, 587, 784, 1175], .06, .2); },
  coin(i = 0) { const m = Math.pow(2, Math.min(i, 8) / 12); tone('square', 988 * m, 988 * m, .05, .09); tone('square', 1319 * m, 1319 * m, .13, .09, .05); },
  comboUp(l = 2) { const m = Math.pow(2, (l - 2) * 2 / 12); arp('square', [392 * m, 494 * m, 587 * m, 784 * m], .05, .12, .08); },
  comboLost() { tone('square', 400, 120, .22, .11); },
  empty()  { tone('square', 160, 140, .06, .1); },
  over()   { arp('sawtooth', [392, 330, 262, 196], .16, .17, .2); tone('square', 98, 70, .6, .1, .5); },
  buy()    { arp('square', [659, 880, 1175, 1568], .05, .12); },
  deny()   { tone('square', 150, 110, .16, .15); tone('square', 120, 90, .16, .12, .09); },
  click()  { tone('square', 700, 700, .03, .09); },
  bossRoar() { noise(.9, .38, 500, 90, 0, 'lowpass', .8); tone('sawtooth', 130, 45, .8, .22); tone('square', 90, 40, .9, .12, .05); },
  bossHit() { tone('square', 240, 110, .08, .17); noise(.07, .2, 1500, 400); },
  bossDie() { noise(1.2, .45, 1400, 60, 0, 'lowpass', .7); tone('sawtooth', 200, 30, 1.1, .25); arp('square', [392, 294, 220, 147, 98], .18, .12, .3); },
  boom() { noise(.25, .3, 900, 80, 0, 'lowpass'); tone('sine', 120, 40, .22, .25); },
  warn() { for (let i = 0; i < 4; i++) { tone('square', 880, 880, .16, .13, i * .5); tone('square', 660, 660, .16, .13, i * .5 + .2); } },
  warn2() { tone('triangle', 1400, 500, .5, .12); tone('square', 700, 300, .4, .06, .05); },
  orb() { tone('sine', 300, 900, .18, .15); tone('triangle', 600, 1500, .15, .08, .02); },
  quake() { noise(.35, .35, 400, 50, 0, 'lowpass'); tone('sine', 80, 35, .35, .3); },
  rumble() { noise(.7, .22, 300, 60, 0, 'lowpass'); tone('sine', 55, 40, .7, .2); },
  spikeUp() { noise(.15, .28, 2500, 500, 0, 'bandpass', 1.5); tone('sawtooth', 300, 700, .1, .1); },
  blade() { noise(.3, .25, 600, 3000, 0, 'bandpass', 2.5); tone('sawtooth', 1200, 400, .25, .08); },
  dash() { noise(.25, .25, 400, 2600, 0, 'bandpass', 1.5); },
  rage() { tone('sawtooth', 110, 220, .6, .2); tone('square', 80, 160, .6, .12); noise(.5, .25, 300, 1800); },
  victory() { arp('square', [523, 659, 784, 1047, 784, 1047, 1319], .1, .14, .16); }
};

window.SFX = {
  unlock() { if (!init()) return; if (ac.state === 'suspended') ac.resume(); },
  play(name, arg) {
    if (window.Music && Music.muted) return;
    if (!ac && !init()) return;
    if (ac.state === 'suspended') ac.resume();
    const now = performance.now(); if (last[name] && now - last[name] < 22) return; last[name] = now;
    try { S[name](arg); } catch (e) { console.error('sfx', name, e); }
  },
  names: Object.keys(S),
  // uji: render satu suara secara offline
  async renderTest(name, arg) {
    const keep = [ac, master, noiseBuf]; ac = null; const sr = 32000, oc = new OfflineAudioContext(1, sr * 1.6, sr); init(oc);
    S[name](arg); const buf = await oc.startRendering(); [ac, master, noiseBuf] = keep; return Array.from(buf.getChannelData(0));
  }
};
})();
