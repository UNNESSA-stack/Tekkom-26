/* fitur/jeda.js — tombol jeda (atau tekan P) */
/* jeda.js — tombol jeda (atau tombol P). Muat setelah main.js */
(function () {
  let before = null;                                       // fase game sebelum dijeda
  const button = document.createElement('button');
  button.className = 'btn btn-small';
  document.querySelector('#screen-play .top').appendChild(button);

  const cover = document.createElement('div');
  cover.textContent = 'Dijeda — klik untuk lanjut';
  cover.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;' +
    'background:rgba(30,25,60,.55);color:#fff;font-size:24px;font-weight:800;cursor:pointer;z-index:4';
  cover.hidden = true;
  document.querySelector('.canvas-wrap').appendChild(cover);

  const show = (paused) => { cover.hidden = !paused; button.textContent = paused ? '▶ Lanjut' : '⏸ Jeda'; };
  function toggle() {
    if (!state.game || state.phase === 'over') return;
    if (state.phase === 'paused') { state.phase = before; show(false); }
    else { before = state.phase; state.phase = 'paused'; show(true); }
    button.blur();                                         // supaya Spasi tidak menekan tombol ini
  }
  button.onclick = cover.onclick = toggle;

  const input = handleInput;
  handleInput = (action) => { if (state.phase !== 'paused') input(action); };
  const start = startGame;
  startGame = (game) => { show(false); start(game); };

  document.addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'p' && !e.repeat) toggle(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state.phase === 'playing') toggle(); });
  show(false);
})();