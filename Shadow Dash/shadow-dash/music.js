// Musik latar Shadow Dash.
// Urutan sumber: (1) assets/music/bgm.mp3 bila ada, (2) video YouTube di bawah (hanya bila game dibuka lewat http/https),
// (3) musik buatan sendiri (WebAudio) yang selalu bisa jalan, tanpa internet. Musik berhenti saat game over.
(() => {
'use strict';
const YT_ID = 'yBjkxuiqvdw';                    // https://youtu.be/yBjkxuiqvdw
const MP3 = 'assets/music/bgm.mp3';
const BASE = { mp3: .75, yt: .6, gen: .8 };      // volume dasar tiap sumber
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

// =====================================================================
// 3) Musik buatan sendiri: tangga nada Jepang, koto/shamisen (Karplus-Strong), taiko, seruling
// =====================================================================
const Gen = (() => {
  let ac = null, out = null, rev = null, noise = null, timer = null, nextT = 0, step = 0, running = false;
  let scaleI = 0, pend = null, spd = 330, phrase = [], cache = {}, pan = false;
  // siang: ryo (ceria) | senja: in (tegang) | malam: miyako-bushi (kelam, lebih lambat)
  const SC = [{ root: 62, s: [0, 2, 4, 7, 9], bpm: 112 }, { root: 64, s: [0, 1, 5, 7, 10], bpm: 122 }, { root: 57, s: [0, 1, 5, 7, 8], bpm: 104 }];
  const PROG = [0, 0, 3, 2];                              // akar per birama (derajat tangga nada)
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const note = (sc, deg, oct = 0) => sc.root + sc.s[((deg % 5) + 5) % 5] + 12 * (Math.floor(deg / 5) + oct);

  function init(ctxOverride) {
    if (ac) return;
    ac = ctxOverride || new (window.AudioContext || window.webkitAudioContext)();
    pan = !!ac.createStereoPanner;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 3.5; comp.attack.value = .006; comp.release.value = .2;
    out = ac.createGain(); out.gain.value = 0; out.connect(comp); comp.connect(ac.destination);
    const len = ac.sampleRate * 2.6 | 0, imp = ac.createBuffer(2, len, ac.sampleRate);          // reverb ruangan kayu / kuil
    for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    const conv = ac.createConvolver(); conv.buffer = imp; rev = ac.createGain(); rev.gain.value = .55; rev.connect(conv); conv.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  // senar petik (Karplus-Strong)
  function ks(freq, dur = 1.7) {
    const sr = ac.sampleRate, n = Math.floor(sr * dur), buf = ac.createBuffer(1, n, sr), d = buf.getChannelData(0), p = Math.max(2, Math.round(sr / freq)), ring = new Float32Array(p);
    let prev = 0; for (let i = 0; i < p; i++) { const v = Math.random() * 2 - 1; ring[i] = (v + prev) * .5; prev = v; }
    const decay = freq > 500 ? .991 : .9965; let idx = 0;
    for (let i = 0; i < n; i++) { const a = ring[idx], b = ring[(idx + 1) % p]; ring[idx] = (a + b) * .5 * decay; d[i] = a; idx = (idx + 1) % p; }
    return buf;
  }
  function send(node, wet, p = 0) {
    let last = node;
    if (pan && p) { const pn = ac.createStereoPanner(); pn.pan.value = p; node.connect(pn); last = pn; }
    last.connect(out);
    if (wet > 0) { const w = ac.createGain(); w.gain.value = wet; last.connect(w); w.connect(rev); }
  }
  function pluck(t, m, vel = .5, wet = .35, p = 0, life = 1.5) {
    let b = cache[m]; if (!b) b = cache[m] = ks(mtof(m));
    const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain();
    g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.0001, t + life);
    s.connect(g); send(g, wet, p); s.start(t); s.stop(t + life + .05);
  }
  function taiko(t, vel = 1, pitch = 1) {
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150 * pitch, t); o.frequency.exponentialRampToValueAtTime(48 * pitch, t + .2);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .95, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .6);
    o.connect(g); send(g, .22); o.start(t); o.stop(t + .65);
    const n = ac.createBufferSource(); n.buffer = noise; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const ng = ac.createGain(); ng.gain.setValueAtTime(vel * .5, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .07);
    n.connect(lp); lp.connect(ng); send(ng, .1); n.start(t); n.stop(t + .1);
  }
  function rim(t, vel = .4) {                                // "ka" pinggir drum
    const n = ac.createBufferSource(); n.buffer = noise; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 1.4;
    const g = ac.createGain(); g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.0001, t + .08);
    n.connect(bp); bp.connect(g); send(g, .2, .2); n.start(t, Math.random() * .5); n.stop(t + .1);
  }
  function shaker(t, vel = .1) {
    const n = ac.createBufferSource(); n.buffer = noise; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6500;
    const g = ac.createGain(); g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05);
    n.connect(hp); hp.connect(g); send(g, .05, rnd(-.4, .4)); n.start(t, Math.random() * .5); n.stop(t + .06);
  }
  function tok(t, vel = .22, f = 880) {                      // blok kayu
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .06);
    const g = ac.createGain(); g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
    o.connect(g); send(g, .3, .3); o.start(t); o.stop(t + .1);
  }
  function bass(t, m, dur, vel = .38) {
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m);
    const o2 = ac.createOscillator(); o2.type = 'triangle'; o2.frequency.value = mtof(m) * 2; const g2 = ac.createGain(); g2.gain.value = .12;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); o2.connect(g2); g2.connect(g); send(g, .08); o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
  }
  function drone(t, m, dur) {                                // alas panjang yang bernapas
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + dur * .35); g.gain.linearRampToValueAtTime(0, t + dur + .3);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
    for (const [mm, ty, v] of [[m, 'sawtooth', .5], [m + 7, 'triangle', .35]]) { const o = ac.createOscillator(); o.type = ty; o.frequency.value = mtof(mm); o.detune.value = rnd(-6, 6); const vg = ac.createGain(); vg.gain.value = v; o.connect(vg); vg.connect(lp); o.start(t); o.stop(t + dur + .35); }
    lp.connect(g); send(g, .5);
  }
  function flute(t, m, dur, vel = .22) {                     // shakuhachi: napas + vibrato
    const f = mtof(m), o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.setValueAtTime(-70, t); o.detune.linearRampToValueAtTime(0, t + .14);
    const lfo = ac.createOscillator(); lfo.frequency.value = rnd(4.6, 5.6); const lg = ac.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(16, t + dur * .7); lfo.connect(lg); lg.connect(o.detune);
    const o2 = ac.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2; const g2 = ac.createGain(); g2.gain.value = .12; o2.connect(g2);
    const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2.2; bp.Q.value = 2.5; const ng = ac.createGain(); ng.gain.value = .09; n.connect(bp); bp.connect(ng);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .16); g.gain.setValueAtTime(vel * .9, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g2.connect(g); ng.connect(g); send(g, .65, .15);
    for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + dur + .05); } n.start(t); n.stop(t + dur + .05);
  }

  // melodi: motif 8 langkah -> frasa 4 birama (A, A', A, penutup ke nada akar)
  function makePhrase() {
    const stepP = () => pick([-2, -1, -1, 0, 1, 1, 2]), motif = []; let d = 3 + (Math.random() * 3 | 0);
    for (let i = 0; i < 8; i++) { if (i === 0 || Math.random() < .62) { d = clamp(d + stepP(), 0, 9); motif.push(d); } else motif.push(null); }
    const v1 = motif.map(x => x == null ? null : clamp(x + (Math.random() < .3 ? pick([-1, 1]) : 0), 0, 9));
    const end = motif.map((x, i) => x == null ? null : clamp(x - 1, 0, 9)); end[6] = 2; end[7] = 0;
    return [...motif, ...v1, ...motif, ...end];
  }
  const stepDur = () => 60 / (SC[scaleI].bpm + clamp((spd - 330) / 430) * 28) / 2;

  function play(st, t) {
    let i = st % 8; const barI = Math.floor(st / 8), b4 = barI % 4;
    if (i === 0) { if (pend != null) { scaleI = pend; pend = null; } if (barI % 16 === 0) phrase = makePhrase(); }
    const sc = SC[scaleI], it = clamp((spd - 330) / 430), sd = stepDur(), root = PROG[b4];
    // ---- awal birama: drone, strum koto, bass
    if (i === 0) {
      drone(t, sc.root - 12 + sc.s[root % 5], sd * 8);
      [0, 2, 4].forEach((k, j) => pluck(t + j * .028, note(sc, root + k, -1), .3, .4, -.2 + j * .2, 2));
    }
    if (i === 0 || i === 4) bass(t, note(sc, root, -2), sd * 3.4, i === 0 ? .42 : .3);
    // ---- taiko
    const fill = b4 === 3, pat = fill ? [1, 0, 1, 0, 1, .7, 1, .8] : it > .4 ? [1, 0, .5, 0, 1, 0, .4, .7] : [1, 0, 0, 0, .85, 0, 0, .55];
    if (pat[i]) taiko(t, pat[i] * (scaleI === 1 ? 1.1 : 1), fill && i > 3 ? 1 + (i - 4) * .12 : 1);
    if (it > .15 && (i === 2 || i === 6)) rim(t, .35 + it * .2);
    if (it > .3 && i % 2 === 1) shaker(t, .07 + it * .08);
    if (it > .6 && i % 2 === 0) shaker(t, .05);
    if (scaleI === 0 && (i === 3 || (i === 7 && b4 % 2))) tok(t, .18, i === 3 ? 900 : 700);     // siang: lebih riang
    // ---- melodi petik
    const deg = phrase[st % 32];
    if (deg != null) {
      const tt = t + rnd(-.008, .008), m = note(sc, deg, 0);
      pluck(tt, m, .42 + Math.random() * .16, .38, rnd(-.35, .35));
      if (it > .55 && (i === 0 || i === 4)) pluck(tt + .004, m + 12, .16, .5, .3);              // oktaf atas saat ngebut
    }
    if (scaleI === 2 && i === 6 && b4 % 2) pluck(t, note(sc, pick([4, 5, 7]), 2), .16, .85, rnd(-.5, .5), 2.2);  // lonceng malam
    // ---- seruling di bagian tenang
    if (it < .7 && i === 0 && b4 === 2 && Math.random() < .85) flute(t + .02, note(sc, pick([2, 3, 4]), 0), sd * 9);
    if (it < .7 && i === 4 && b4 === 3 && Math.random() < .6) flute(t, note(sc, 0, 0), sd * 5, .18);
  }
  function schedule() { if (!running) return; while (nextT < ac.currentTime + .16) { play(step, nextT); nextT += stepDur(); step++; } }

  return {
    ready: () => true,
    start() {
      init(); if (ac.state === 'suspended') ac.resume();
      if (!running) { running = true; step = 0; phrase = makePhrase(); nextT = ac.currentTime + .1; timer = setInterval(schedule, 30); schedule(); }
    },
    stop() { running = false; clearInterval(timer); timer = null; },
    pause() { if (ac && ac.state === 'running') ac.suspend(); },
    resume() { if (ac && ac.state === 'suspended') ac.resume(); },
    setVol(v) { if (out) out.gain.setTargetAtTime(v, ac.currentTime, .06); },
    update(speed, biome) { spd = speed; if (biome !== scaleI && biome !== pend) pend = biome; },
    // uji: render offline N detik -> [kiri, kanan]
    async renderTest(sec, biome, speed) {
      ac = null; cache = {}; const sr = 32000, oc = new OfflineAudioContext(2, sr * sec, sr); init(oc); out.gain.value = BASE.gen;
      scaleI = biome; pend = null; spd = speed; step = 0; phrase = makePhrase(); nextT = .05; running = true;
      while (nextT < sec - .5) { play(step, nextT); nextT += stepDur(); step++; }
      const buf = await oc.startRendering(); running = false; ac = null; cache = {};
      return [Array.from(buf.getChannelData(0)), Array.from(buf.getChannelData(1)), sr];
    }
  };
})();

// =====================================================================
// 1) File mp3 sendiri
// =====================================================================
const Mp3 = (() => {
  const XF = 3;                                       // detik crossfade di ujung lagu -> loop tanpa jeda
  let els = [], cur = 0, ok = false, tried = false, vol = 0, fade = null, tmr = null;
  const mk = () => { const a = new Audio(); a.preload = 'auto'; a.volume = 0; a.src = MP3; return a; };
  function gains() {
    const e = els[cur], o = els[1 - cur]; if (!e) return;
    if (fade) { const p = clamp((performance.now() - fade) / (XF * 1000)); e.volume = clamp(vol * Math.cos(p * Math.PI / 2)); o.volume = clamp(vol * Math.sin(p * Math.PI / 2)); if (p >= 1) { e.pause(); cur = 1 - cur; fade = null; } }
    else { e.volume = clamp(vol); if (o) o.volume = 0; }
  }
  function tick() {
    const e = els[cur]; if (!e || e.paused) { gains(); return; }
    if (!fade && e.duration && e.duration - e.currentTime < XF + .2) {          // sudah dekat akhir: mulai dari awal di elemen satunya
      const o = els[1 - cur]; try { o.currentTime = 0; } catch (x) {}
      const p = o.play(); if (p && p.catch) p.catch(() => {}); fade = performance.now();
    }
    gains();
  }
  return {
    probe(cb) {
      if (tried) return; tried = true;
      const a = mk(); els = [a]; 
      a.addEventListener('canplay', () => { ok = true; els.push(mk()); cb(true); }, { once: true });
      a.addEventListener('error', () => { ok = false; cb(false); }, { once: true });
    },
    ready: () => ok,
    start() {
      fade = null; cur = 0; els.forEach(e => { e.pause(); try { e.currentTime = 0; } catch (x) {} e.volume = 0; });
      const p = els[0].play(); if (p && p.catch) p.catch(() => {}); clearInterval(tmr); tmr = setInterval(tick, 100);
    },
    stop() { clearInterval(tmr); els.forEach(e => e.pause()); fade = null; },
    pause() { els.forEach(e => e.pause()); },
    resume() { const p = els[cur].play(); if (p && p.catch) p.catch(() => {}); if (fade) { const q = els[1 - cur].play(); if (q && q.catch) q.catch(() => {}); } },
    setVol(v) { vol = v; gains(); },
    update() {},
    dbg() { return { cur, fade: !!fade, e: els.map(e => [+e.currentTime.toFixed(1), e.paused, +e.volume.toFixed(2)]) }; },
    seekNearEnd() { const e = els[cur]; e.currentTime = e.duration - 4; }
  };
})();

// =====================================================================
// 2) YouTube (pemutar tersembunyi, hanya jalan lewat http/https)
// =====================================================================
const Yt = (() => {
  let p = null, ready = false, failed = false, onFail = null, started = false;
  function load() {
    if (started || !/^https?:$/.test(location.protocol)) { failed = true; return; }
    started = true;
    const box = document.createElement('div'); box.id = 'ytp'; box.style.cssText = 'position:fixed;left:-400px;bottom:0;width:220px;height:220px;opacity:0;pointer-events:none';
    const inner = document.createElement('div'); box.appendChild(inner); document.body.appendChild(box);
    window.onYouTubeIframeAPIReady = () => {
      p = new window.YT.Player(inner, {
        width: 220, height: 220, videoId: YT_ID,
        playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, loop: 1, playlist: YT_ID, modestbranding: 1, playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () => { ready = true; p.setVolume(0); },
          onError: () => { failed = true; if (onFail) onFail(); },
          onStateChange: e => { if (e.data === 0) { p.seekTo(0); p.playVideo(); } }       // ulang terus
        }
      });
    };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { failed = true; }; document.head.appendChild(s);
    setTimeout(() => { if (!ready) failed = true; }, 9000);
  }
  return {
    load, ready: () => ready && !failed,
    setFail(f) { onFail = f; },
    start() {
      p.seekTo(0); p.setVolume(0); p.playVideo();
      setTimeout(() => { if (onFail && p && [1, 3].indexOf(p.getPlayerState()) < 0) { failed = true; onFail(); } }, 4500);   // autoplay diblokir / video tidak boleh di-embed
    },
    stop() { if (p) p.pauseVideo(); }, pause() { if (p) p.pauseVideo(); }, resume() { if (p) p.playVideo(); },
    setVol(v) { if (p) p.setVolume(Math.round(clamp(v) * 100)); },
    update() {}
  };
})();

// =====================================================================
// Pengelola: fade, ducking, mute
// =====================================================================
let src = null, srcName = null, level = 0, target = 0, fadeT = 1, duckV = 1, holdUntil = 0, stopCb = null, active = false, muted = false, onMute = null;
try { muted = localStorage.getItem('shadowdash-mute') === '1'; } catch (e) {}
const apply = () => { if (src) src.setVol(level * duckV * (muted ? 0 : 1) * BASE[srcName]); };
setInterval(() => {
  const dt = .04; let ch = false;
  if (level !== target) { const r = dt / fadeT; level = Math.abs(target - level) <= r ? target : level + Math.sign(target - level) * r; ch = true; if (level === target && target === 0 && stopCb) { const cb = stopCb; stopCb = null; cb(); } }
  if (duckV < 1 && performance.now() > holdUntil) { duckV = Math.min(1, duckV + dt / .9); ch = true; }
  if (ch) apply();
}, 40);
function choose() {
  if (Mp3.ready()) return ['mp3', Mp3];
  if (Yt.ready()) return ['yt', Yt];
  return ['gen', Gen];
}
function fallbackToGen() { if (!active || srcName === 'gen') return; try { src.stop(); } catch (e) {} srcName = 'gen'; src = Gen; Gen.start(); apply(); }

window.Music = {
  init() { Mp3.probe(ok => { if (!ok) Yt.load(); }); Yt.setFail(fallbackToGen); },
  start() {
    if (active) { target = 1; fadeT = .8; return; }
    [srcName, src] = choose(); active = true; level = 0; target = 1; fadeT = 1.4; duckV = 1; stopCb = null;
    try { src.start(); } catch (e) { srcName = 'gen'; src = Gen; Gen.start(); }
    apply();
  },
  stop(sec = 1) {                                              // game over: musik memudar lalu berhenti total
    if (!active) return; target = 0; fadeT = sec;
    stopCb = () => { try { src.stop(); } catch (e) {} active = false; };
  },
  pause() { if (active && src) { try { src.pause(); } catch (e) {} } },
  resume() { if (active && src) { try { src.resume(); } catch (e) {} } },
  duck() { duckV = .32; holdUntil = performance.now() + 260; apply(); },
  update(speed, biome) { if (active && src === Gen) Gen.update(speed, biome); },
  toggleMute() { muted = !muted; try { localStorage.setItem('shadowdash-mute', muted ? '1' : '0'); } catch (e) {} apply(); if (onMute) onMute(muted); return muted; },
  get muted() { return muted; },
  set onMute(f) { onMute = f; f(muted); },
  get source() { return srcName; },
  get playing() { return active; },
  get level() { return level; },
  _gen: Gen, _mp3: Mp3
};
document.addEventListener('visibilitychange', () => { if (!active || !src) return; if (document.hidden) src.pause(); else src.resume(); });
window.Music.init();
})();
