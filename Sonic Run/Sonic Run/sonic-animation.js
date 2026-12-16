// Animasi sprite Sonic berdasarkan status permainan.
(() => {
  const sonic = document.getElementById('dino');
  if (!sonic) return;
  const seq = n => [...Array(n).keys()];
  const frames = {
    run:   seq(6).map(i => `images/sonic/run/run_${i}.png`),
    jump:  seq(4).map(i => `images/sonic/jump/jump_${i}.png`),
    idle:  seq(4).map(i => `images/sonic/idle/idle_${i}.png`),
    dead:  seq(1).map(i => `images/sonic/dead/dead_${i}.png`),
    slide: seq(5).map(i => `images/sonic/slide/slide_${i}.png`)   // berguling (spin ball)
  };
  Object.values(frames).forEach(list => list.forEach(src => { const img = new Image(); img.src = src; }));

  let frame = 0, lastState = '', lastTick = 0;
  function show(state, index) {
    sonic.style.backgroundImage = `url("${frames[state][index]}")`;
  }
  function animate(now) {
    // Saat pause: animasi dibekukan pada frame terakhir
    if (typeof gameState !== 'undefined' && gameState === 'paused') { requestAnimationFrame(animate); return; }
    const factor = window.gameSpeedFactor || 1;
    const state = sonic.classList.contains('dead') ? 'dead'
      : (typeof isSliding !== 'undefined' && isSliding) ? 'slide'
      : (typeof isJumping !== 'undefined' && isJumping) ? 'jump'
      : (typeof gameState !== 'undefined' && gameState === 'ready') ? 'idle' : 'run';
    const delay = state === 'run'   ? Math.max(35, 85 / factor)
                : state === 'slide' ? Math.max(25, 45 / Math.sqrt(factor))
                : state === 'jump'  ? 115
                : state === 'dead'  ? 150 : 180;
    if (state !== lastState) { frame = 0; lastState = state; lastTick = now; show(state, frame); }
    else if (now - lastTick >= delay) {
      frame = state === 'dead' ? Math.min(frame + 1, frames.dead.length - 1) : (frame + 1) % frames[state].length;
      lastTick = now;
      show(state, frame);
    }
    requestAnimationFrame(animate);
  }
  show('idle', 0);
  requestAnimationFrame(animate);
})();
