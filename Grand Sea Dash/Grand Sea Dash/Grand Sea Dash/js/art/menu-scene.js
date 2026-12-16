/* menu-scene.js — latar bergerak di semua menu: kru berlari di dek kapal.
 * MenuScene.start() / MenuScene.stop()
 */
(function () {
  const mod = (a, n) => ((a % n) + n) % n;

  let cv;
  let c;
  let raf = 0;
  let t0 = 0;
  let running = false;
  let W;
  let H;
  let G;

  /* Menyesuaikan ukuran kanvas, skala, dan posisi garis pijakan */
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;

    const k = Math.max(0.8, Math.min((innerHeight / 360) * 0.9, innerWidth / 560));
    W = innerWidth / k;
    H = innerHeight / k;
    G = H - 80;

    c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
  }

  /* Loop animasi per frame */
  function frame(ts) {
    if (!running) return;

    const t = (ts - t0) / 1000;
    const dist = t * 110;

    Scenery.draw(c, W, H, G, t, dist);

    // 4 kru berlari dengan kecepatan berbeda
    Chars.list.forEach((d, i) => {
      const x = mod(t * (110 + i * 22) + i * 230, W + 200) - 100;
      Chars.draw(
        c,
        x,
        G + 26,
        { t: t + i, onGround: true, vy: 0, duck: false, landT: 0, hurt: false },
        d
      );
    });

    // Burung camar melintas di langit
    for (let i = 0; i < 2; i++) {
      const gx = W - mod(t * (50 + i * 20) + i * 300, W + 100) + 50;
      const gy = 50 + i * 40 + Math.sin(t + i) * 10;
      Props.gull(c, gx, gy, t + i);
    }

    raf = requestAnimationFrame(frame);
  }

  window.MenuScene = {
    start() {
      cv = cv || document.getElementById('menu-bg');
      c = c || cv.getContext('2d');
      if (running) return;

      resize();
      addEventListener('resize', resize);
      running = true;
      t0 = performance.now();
      raf = requestAnimationFrame(frame);
    },

    stop() {
      running = false;
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
    }
  };
})();