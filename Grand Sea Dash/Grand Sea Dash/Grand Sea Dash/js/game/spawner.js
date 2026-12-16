/* spawner.js — memunculkan rintangan di kanan layar. Spawner.spawn(state)
 * Koin, daging, & buah diatur oleh placeItems() di game.js.
 */
window.Spawner = {
  spawn(S) {
    const G = CFG.GROUND;
    const x = CFG.W + 40;
    const d = S.dist;

    const barrel = ox => S.obs.push({ type: 'barrel', x: ox, w: 28, h: 34, y: G - 34 });

    // Pilih rintangan (makin jauh makin banyak jenis)
    const pool = ['barrel', 'barrel2', 'cannon'];
    if (d > CFG.gullAfter) pool.push('gull', 'gull');
    if (d > CFG.ballAfter) pool.push('ball', 'ball');
    const kind = pool[Math.floor(Math.random() * pool.length)];

    if (kind === 'barrel') {
      // 1 peti harta
      barrel(x);
    } else if (kind === 'barrel2') {
      // 2 peti harta
      barrel(x);
      barrel(x + 32);
    } else if (kind === 'cannon') {
      // Den Den Mushi
      S.obs.push({ type: 'cannon', x, w: 46, h: 32, y: G - 32 });
    } else if (kind === 'gull') {
      // Bendera melayang (tingginya diatur lagi di game.js)
      S.obs.push({ type: 'gull', x, w: 36, h: 30, y: 216 });
    } else {
      // Peluru meriam jatuh (geraknya diatur di game.js)
      S.obs.push({ type: 'ball', x, w: 20, h: 20, y: G - 60, vx: -230 });
    }

    // Jarak sampai rintangan berikutnya
    S.nextAt = d + S.speed * (0.9 + Math.random() * 0.8) + 80;
  }
};