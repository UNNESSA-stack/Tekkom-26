/* dunia/pasang.js — menyambungkan semua latar & efek ke game lari, game terbang, dan menu */
(function () {
  const NONE = () => {};
  /** Jalankan fn dengan beberapa fungsi latar lama diganti sementara */
  function swap(hooks, fn) {
    const old = { drawSky, drawStars, drawClouds, drawMountFuji, drawLandmarks, drawHills, drawText };
    const set = (f) => ({ drawSky, drawStars, drawClouds, drawMountFuji, drawLandmarks, drawHills, drawText } = f);
    set({ ...old, ...hooks });
    try { fn(); } finally { set(old); }
  }

  const dino = GAMES.find(g => g.id === 'dino');
  if (dino) {                                             // bayangan menempel di tanah di bawah rintangan
    const contact = (fn) => function (o, gy) {
      ctx.fillStyle = 'rgba(30,35,70,.3)'; ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2 + 6, (gy || DINO.GROUND_Y) + 4, o.w * 0.75 + 6, 6, 0, 0, Math.PI * 2); ctx.fill();
      fn.call(this, o, gy);
    };
    for (const name of ['drawLantern', 'drawBush']) dino[name] = contact(dino[name]);
    const flag = dino.drawKoinobori;
    dino.drawKoinobori = function (o) {
      ctx.fillStyle = 'rgba(30,35,70,.16)'; ctx.beginPath(); ctx.ellipse(o.x + 19, DINO.GROUND_Y + 8, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
      flag.call(this, o);
    };
  }
  if (dino) {
    const draw = dino.draw;
    dino.draw = function () {
      const gy = DINO.GROUND_Y, s = this.scroll, text = drawText;
      const sky = this.dayPalette();
      let night = 0;
      swap({
        drawSky: () => { orbit = sky; scene(WIDTH, gy, s * 0.18); orbit = null; },
        drawStars: (o, strength) => { night = strength; },
        drawClouds: NONE, drawMountFuji: NONE, drawLandmarks: NONE, drawHills: NONE,
        drawText: (...a) => {                                    // dipanggil setelah tanah, sebelum rintangan
          ground(WIDTH, gy, s);
          ctx.fillStyle = `rgba(25,25,80,${zone === 0 ? night * 0.5 : 0})`; ctx.fillRect(0, 0, WIDTH, HEIGHT);
          portalDraw(gy, 96);
          lighting();
          if (zone === 0) text(...a);                            // tulisan Pagi/Siang hanya di komplek
        },
      }, () => {
        const pal = this.dayPalette;                           // matahari & bulan sudah digambar di belakang bangunan
        this.dayPalette = () => ({ ...pal.call(this), sunAlpha: 0, moonAlpha: 0 });
        try { draw.call(this); } finally { this.dayPalette = pal; }
      });
      fx();
    };
    withZone(dino, DINO.X + 15);
  }

  const flappy = GAMES.find(g => g.id === 'flappy');
  if (flappy) {
    const draw = flappy.draw;
    flappy.draw = function () {
      swap({
        drawSky: () => { fwScene = true; scene(WIDTH, 344, this.scroll * 0.2); fwScene = false; lighting(); },
        drawClouds: NONE, drawMountFuji: NONE, drawLandmarks: NONE, drawHills: NONE,
      }, () => draw.call(this));
      fwBanner();
    };
    const init = flappy.init, update = flappy.update;
    flappy.init = function () { resetZone(); fwReset(); init.call(this); };     // game terbang selalu suasana komplek
    flappy.update = function (dt) { update.call(this, dt); fwUpdate(dt); };
  }

  drawMenuBackground = function (c, w, h, dpr, time) {
    withContext(c.getContext('2d'), () => {
      const k = Math.min(h / 360, Math.max(w / 640, 1.2));   // skala dibatasi supaya tidak nge-zoom
      ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
      const extra = h / k - 360;                             // layar tinggi: langit diperpanjang
      ctx.fillStyle = '#5fb4ea'; ctx.fillRect(0, 0, w / k, h / k);
      ctx.translate(0, extra);
      scene(w / k, 300, time * 8, 0);
      ground(w / k, 300, time * 8, 0);
    });
  };
})();