// audio.js — SFX procedural
const AudioEngine = (() => {
  let ctx = null;
  function init() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); }
  function beep(freq, dur, type='square', vol=0.15, slideTo=null) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(); const g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  }
  function noise(dur=0.15, vol=0.2) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const size = ctx.sampleRate * dur;
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < size; i++) d[i] = (Math.random()*2-1)*(1-i/size);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g).connect(ctx.destination); src.start(t);
  }
  return {
    init,
    play(name) {
      init();
      switch (name) {
        case 'jump': beep(500, 0.12, 'square', 0.15, 900); break;
        case 'coin': beep(880, 0.08, 'triangle', 0.15); setTimeout(()=>beep(1320,0.08,'triangle',0.15),60); break;
        case 'hit': noise(0.2, 0.25); beep(220, 0.2, 'sawtooth', 0.12, 80); break;
        case 'powerup': beep(660,0.1,'square',0.15); setTimeout(()=>beep(990,0.12,'square',0.15),90); setTimeout(()=>beep(1320,0.14,'square',0.15),180); break;
        case 'win': [523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,0.18,'square',0.16),i*130)); break;
      }
    }
  };
})();
