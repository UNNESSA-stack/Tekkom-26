/* tampilan/warna.js — warna pagi/siang yang terang & hitung mundur 3-2-1 */
settings.soft = false;
document.body.classList.remove('soft');
/* ---------- Pagi & siang terang, hitung mundur tidak menggelapkan layar ---------- */
if (typeof DAY_PALETTES !== 'undefined') {
  Object.assign(DAY_PALETTES[0], {
    skyTop: '#c9f2ff', skyBottom: '#fffdf5', hillFar: '#ffdcec', hillNear: '#bfe8b0',
    ground: '#f6e3b4', groundEdge: '#d9bd80', cloud: '#ffffff', stars: 0, moonAlpha: 0,
  });
  Object.assign(DAY_PALETTES[1], {
    skyTop: '#8fd8ff', skyBottom: '#eefbff', hillFar: '#b9e6c4', hillNear: '#93d39f',
    ground: '#ecdcb0', groundEdge: '#c9ae76',
  });
}
drawCountdown = function () {
  if (state.phase === 'countdown') {
    const n = clamp(Math.ceil(state.countdown / (COUNTDOWN_SECONDS / 3)), 1, 3);
    circle(WIDTH / 2, HEIGHT / 2, 66, 'rgba(20,40,80,.6)');     // gelap hanya di belakang angka
    drawText(String(n), WIDTH / 2, HEIGHT / 2 + 32, 90, 'center', '#fff');
  } else if (state.goBanner > 0) {
    drawText('GO!', WIDTH / 2, HEIGHT / 2 + 20, 80, 'center', '#7dffb5');
  }
};