/* dunia/matahari-bulan.js — matahari & bulan berputar (terbit kiri, tenggelam kanan) */
(function () {
  // Matahari berputar searah: terbit kiri bawah → atas → tenggelam kanan → lewat bawah → terbit lagi
  const dino = GAMES.find(g => g.id === 'dino');
  if (!dino) return;
  const ANGLE = [30, 90, 150, 270, 390];                    // Pagi, Siang, Sore, Malam, Pagi
  const original = dino.dayPalette;
  dino.dayPalette = function () {
    const sky = original.call(this);
    const p = (state.score / DINO.PHASE_METERS + DINO.START_PHASE) % 4;
    const i = Math.floor(p);
    const a = lerp(ANGLE[i], ANGLE[i + 1], p - i) * Math.PI / 180;
    sky.sunX = WIDTH / 2 - 250 * Math.cos(a);
    sky.sunY = 260 - 200 * Math.sin(a);
    sky.sunAlpha = 1;                                       // saat malam ia berada di bawah tanah
    return sky;
  };
})();

(function () {
  // Bulan berada di seberang matahari, jadi terbit dan tenggelam dengan arah yang sama
  const dino = GAMES.find(g => g.id === 'dino');
  if (!dino) return;
  let moon = null;
  const palette = dino.dayPalette;
  dino.dayPalette = function () {
    const sky = palette.call(this);
    moon = { x: WIDTH - sky.sunX, y: 520 - sky.sunY };        // dicerminkan terhadap pusat putaran
    sky.moonAlpha = 0;                                        // sembunyikan bulan lama yang diam di kanan
    return sky;
  };
  const clouds = drawClouds;
  drawClouds = function (...args) {                           // bulan digambar tepat di belakang awan
    if (moon) {
      circle(moon.x, moon.y, 32, 'rgba(255,248,220,.2)');
      circle(moon.x, moon.y, 24, '#fffbe0');
      circle(moon.x - 8, moon.y - 5, 5, '#f0e8c4'); circle(moon.x + 7, moon.y + 8, 3.5, '#f0e8c4');
      moon = null;
    }
    clouds(...args);
  };
})();