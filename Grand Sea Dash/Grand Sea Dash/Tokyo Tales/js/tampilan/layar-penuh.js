/* tampilan/layar-penuh.js — ketajaman canvas & layar penuh sungguhan */
/* hd.js — membuat canvas game setajam layar. Muat SETELAH js/main.js */
(function () {
  function sharpen() {
    const cssWidth = canvas.clientWidth;
    if (!cssWidth) return;                          // layar game sedang tersembunyi
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const k = Math.max(40, Math.round(cssWidth * dpr / 16));   // jaga rasio tepat 16:9
    if (canvas.width !== k * 16) {
      canvas.width = k * 16;
      canvas.height = k * 9;
    }
    const gameCtx = canvas.getContext('2d');
    gameCtx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    gameCtx.imageSmoothingEnabled = true;           // ganti ke false kalau gambarmu pixel art
    gameCtx.imageSmoothingQuality = 'high';
  }
  new ResizeObserver(sharpen).observe(canvas);
  window.addEventListener('resize', sharpen);       // juga saat zoom / pindah monitor
  sharpen();
})();

/* ---------- Layar penuh sungguhan: canvas sebesar layar, tombol & skor menumpang di atasnya ---------- */
(function () {
  const style = document.createElement('style');
  style.textContent = `
    #screen-play.is-full { padding: 0; gap: 0; background: #000; }
    #screen-play.is-full .stage { position: absolute; inset: 0; gap: 0; align-items: center; justify-content: center; }
    #screen-play.is-full .canvas-wrap { width: min(100vw, calc(100vh * 16 / 9)); width: min(100vw, calc(100dvh * 16 / 9)); }
    #screen-play.is-full #canvas { border: 0; border-radius: 0; box-shadow: none; }
    #screen-play.is-full #game-over { border-radius: 0; }
    #screen-play.is-full #hud, #screen-play.is-full .top {
      position: absolute; left: 50%; transform: translateX(-50%); z-index: 5; white-space: nowrap; }
    #screen-play.is-full #hud { bottom: max(6px, env(safe-area-inset-bottom)); gap: 8px; }
    #screen-play.is-full .top { bottom: calc(46px + env(safe-area-inset-bottom, 0px)); opacity: .75; }
    #screen-play.is-full .hint { display: none; }
    #screen-play.is-full .pill { font-size: 15px; padding: 1px 10px; }
    #screen-play.is-full .top .btn { font-size: 12px; padding: 4px 10px; }
  `;
  document.head.appendChild(style);
})();