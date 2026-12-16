/* dunia/bayangan.js — bayangan lembut & bayangan tokoh di tanah */
(function () {
  const dino = GAMES.find(g => g.id === 'dino');
  /** Bungkus fungsi gambar supaya hasilnya punya bayangan lembut */
  const shadowed = (fn, blur = 6, dy = 4) => function (...args) {
    const k = ctx.canvas.width / WIDTH;
    ctx.save();
    ctx.shadowColor = 'rgba(40,30,70,.32)';
    ctx.shadowBlur = blur * k; ctx.shadowOffsetX = 2 * k; ctx.shadowOffsetY = dy * k;
    fn.apply(this, args);
    ctx.restore();
  };
  drawTorii = shadowed(drawTorii); drawPagoda = shadowed(drawPagoda);
  drawSakuraTree = shadowed(drawSakuraTree);
  drawCloud = shadowed(drawCloud, 10, 6);
  drawCoin = shadowed(drawCoin, 5, 3);
  if (dino) for (const name of ['drawLantern', 'drawBush', 'drawKoinobori']) dino[name] = shadowed(dino[name]);
  const flappy = GAMES.find(g => g.id === 'flappy');
  if (flappy) flappy.drawBambooSegment = shadowed(flappy.drawBambooSegment, 10, 2);

  // Bayangan di tanah: mengecil saat melompat makin tinggi
  const original = drawCharacter;
  drawCharacter = function (id, x, y, opts) {
    if (dino && state.game === dino && ctx.canvas === canvas) {
      const size = Math.max(0.45, 1 - dino.height / 260);
      ctx.fillStyle = 'rgba(40,30,70,.16)';
      ctx.beginPath(); ctx.ellipse(x, DINO.GROUND_Y + 4, 28 * size, 8 * size, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(40,30,70,.3)';
      ctx.beginPath(); ctx.ellipse(x, DINO.GROUND_Y + 3, 18 * size, 5 * size, 0, 0, Math.PI * 2); ctx.fill();
    }
    original(id, x, y, opts);
  };

  const style = document.createElement('style');
  style.textContent = `
    #screen-play:not(.is-full) #canvas { box-shadow: 0 18px 40px rgba(20,15,50,.45); }
    .card, .panel, .modal-panel { box-shadow: 0 14px 30px rgba(20,15,50,.35); }
  `;
  document.head.appendChild(style);
})();