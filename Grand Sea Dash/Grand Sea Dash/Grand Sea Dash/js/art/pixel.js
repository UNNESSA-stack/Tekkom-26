/* pixel.js — mengubah gambar karakter (vektor) menjadi tampilan PIXEL:
 * 1) digambar kecil (1 pixel gambar = ART px layar)
 * 2) tepi dipertegas (tanpa blur)
 * 3) diberi outline gelap 1 pixel
 * 4) dibesarkan tanpa penghalusan.
 * Mau pixel lebih besar/kecil? Ubah ART (2 = halus, 3 = kasar).
 */
window.Pixel = (function () {
  const ART = 2;
  const N = 64;
  const FOOT = 58;
  const OUTLINE = [26, 16, 32];

  const buf = document.createElement('canvas');
  buf.width = N;
  buf.height = N;
  const bc = buf.getContext('2d', { willReadFrequently: true });

  /* x, y = tengah telapak kaki di layar */
  function draw(c, x, y, o, d, vec) {
    bc.setTransform(1, 0, 0, 1, 0, 0);
    bc.clearRect(0, 0, N, N);

    bc.save();
    bc.translate(N / 2, FOOT);
    bc.scale(1 / ART, 1 / ART);
    vec(bc, 0, 0, o, d);
    bc.restore();

    let im;
    try {
      im = bc.getImageData(0, 0, N, N);
    } catch (e) {
      return vec(c, x, y, o, d);
    }

    const px = im.data;
    const solid = new Uint8Array(N * N);

    // Alpha: bulat 0 / 255 (tepi tajam)
    for (let i = 0; i < N * N; i++) {
      if (px[i * 4 + 3] > 110) {
        solid[i] = 1;
        px[i * 4 + 3] = 255;
      } else {
        px[i * 4 + 3] = 0;
      }
    }

    // Outline gelap 1 pixel di sekitar piksel solid
    for (let yy = 0; yy < N; yy++) {
      for (let xx = 0; xx < N; xx++) {
        const i = yy * N + xx;
        if (solid[i]) continue;

        const hasSolidNeighbor =
          (xx > 0 && solid[i - 1]) ||
          (xx < N - 1 && solid[i + 1]) ||
          (yy > 0 && solid[i - N]) ||
          (yy < N - 1 && solid[i + N]);

        if (hasSolidNeighbor) {
          px[i * 4] = OUTLINE[0];
          px[i * 4 + 1] = OUTLINE[1];
          px[i * 4 + 2] = OUTLINE[2];
          px[i * 4 + 3] = 255;
        }
      }
    }

    bc.putImageData(im, 0, 0);

    // Gambar hasil buffer ke kanvas utama tanpa penghalusan
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(
      buf,
      0,
      0,
      N,
      N,
      Math.round(x - (N / 2) * ART),
      Math.round(y - FOOT * ART),
      N * ART,
      N * ART
    );
    c.restore();
  }

  return { draw };
})();