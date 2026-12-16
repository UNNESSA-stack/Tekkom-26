// Menggambar tanah dan air (dipakai menu dan arena).
const Ground = {
  waterPattern: null,

  // Gambar peta untuk kotak pandang yang mulai di (camX, camY) berukuran (w, h) di koordinat dunia.
  // Tanah: petak x -10..9 dan y -6..5 (arena 20 x 12 petak). Petak tepi memakai gambar pinggir.
  draw(ctx, camX, camY, w, h) {
    const T = CONFIG.TILE;
    if (!this.waterPattern) this.waterPattern = ctx.createPattern(Assets.get('water'), 'repeat');
    ctx.fillStyle = this.waterPattern;
    ctx.fillRect(camX - T, camY - T, w + 2 * T, h + 2 * T);

    const minX = -10, maxX = 9, minY = -6, maxY = 5;
    const ground = Assets.get('ground');
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const col = x === minX ? 0 : (x === maxX ? 2 : 1);
        const row = y === minY ? 0 : (y === maxY ? 2 : 1);
        ctx.drawImage(ground, col * T, row * T, T, T, x * T, y * T, T, T);
      }
    }
  }
};
