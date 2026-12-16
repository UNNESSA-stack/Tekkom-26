// Game loop dan pengatur scene. Scene = objek yang punya update(dt) dan draw(ctx).
// Update berjalan dengan langkah waktu tetap (60x per detik) agar gerak konsisten di semua perangkat.
const Game = {
  canvas: null,
  ctx: null,
  scene: null,
  lastTime: 0,
  accumulator: 0,

  init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;   // pixel art tetap tajam
    Input.init(this.canvas);
  },

  start(scene) {
    this.scene = scene;
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  },

  changeScene(scene) {
    this.scene = scene;
  },

  loop(now) {
    // dt dibatasi supaya tidak "loncat" saat tab sempat tidak aktif
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    this.accumulator += dt;

    try {
      while (this.accumulator >= CONFIG.STEP) {
        this.scene.update(CONFIG.STEP);
        Input.endStep();
        this.accumulator -= CONFIG.STEP;
      }
      this.scene.draw(this.ctx);
      Input.endFrame();
    } catch (e) {
      this.accumulator = 0;
      if (typeof showFatal === 'function' && !this.failed) showFatal('Error saat berjalan: ' + e.message + '\n' + (e.stack || ''));
      this.failed = true;
    }
    this.canvas.style.cursor = Input.cursor;   // bentuk kursor ditentukan saat draw
    Input.cursor = 'default';
    requestAnimationFrame((t) => this.loop(t));
  },

  // Layar sederhana saat aset dimuat
  drawMessage(text, sub) {
    const ctx = this.ctx;
    ctx.fillStyle = '#10151c';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    ctx.fillStyle = '#f4e9c8';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2);
    if (sub) {
      ctx.font = '18px sans-serif';
      ctx.fillStyle = '#9fb0c0';
      ctx.fillText(sub, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 36);
    }
    ctx.textAlign = 'left';
  }
};
