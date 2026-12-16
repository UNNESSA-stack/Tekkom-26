// Titik masuk: siapkan game, muat aset dan font, lalu tampilkan menu.
// Jika ada error, pesannya ditampilkan di layar (bukan layar kosong) supaya mudah dilaporkan.
function showFatal(msg) {
  let box = document.getElementById('fatal');
  if (!box) {
    box = document.createElement('pre');
    box.id = 'fatal';
    box.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;margin:0;padding:10px;background:#300;color:#ffd;font:13px monospace;white-space:pre-wrap;z-index:9;max-height:80vh;overflow:auto';
    document.body.appendChild(box);
  }
  box.textContent += msg + '\n';
}
window.addEventListener('error', (e) => showFatal('ERROR: ' + e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')'));
window.addEventListener('unhandledrejection', (e) => showFatal('ERROR: ' + (e.reason && e.reason.message || e.reason)));

window.addEventListener('load', () => {
  try {
    Game.init();
    Game.drawMessage('TINY VALOR', 'Memuat...');
    Save.load();
    try { Sound.init(); } catch (e) { console.warn('Suara dimatikan:', e); }
  } catch (e) { showFatal('Gagal mulai: ' + e.message); return; }

  // font gagal atau lama dimuat (mis. dibuka lewat file:// di sebagian browser) -> jangan menahan game
  const fontReady = Promise.race([
    document.fonts.load('bold 20px "Pixelify Sans"').catch(() => {}),
    new Promise((r) => setTimeout(r, 2500))
  ]);
  Promise.all([
    Assets.load((done, total) => Game.drawMessage('TINY VALOR', 'Memuat ' + done + '/' + total)),
    fontReady
  ])
    .then(() => Game.start(new MenuScene()))
    .catch((err) => { Game.drawMessage('Gagal memuat', err.message); showFatal(err.message); });
});
