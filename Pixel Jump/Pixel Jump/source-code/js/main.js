// main.js — game loop & wiring
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const BASE_W = 960, BASE_H = 540;
  let VW = BASE_W, VH = BASE_H;

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const scale = Math.min(w / BASE_W, h / BASE_H);
    canvas.width = BASE_W; canvas.height = BASE_H;
    canvas.style.width = Math.floor(BASE_W * scale) + 'px';
    canvas.style.height = Math.floor(BASE_H * scale) + 'px';
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  resize();

  const STATE = { MENU:'menu', PLAY:'play', PAUSE:'pause', OVER:'over', WIN:'win' };
  let state = STATE.MENU;
  let player=null, level=null, enemies=[], camX=0, camY=0, score=0, levelIndex=0;
  let highscore = parseInt(localStorage.getItem('pq_highscore')||'0',10);
  UI.setText('menu-highscore', highscore);

  const input = { left:false, right:false, jump:false, jumpPressed:false };

  function startLevel(index) {
    levelIndex = index;
    level = new Level(levelIndex);
    enemies = level.enemySpawns.map(s => new Enemy(s.x, s.y-4, 100));
    camX = 0; camY = 0;
    if (!player) { player = new Player(level.playerStart.x, level.playerStart.y); score = 0; }
    else {
      player.x = level.playerStart.x; player.y = level.playerStart.y;
      player.vx = player.vy = 0; player.invincible = 0;
    }
  }
  function resetGame() { player=null; score=0; levelIndex=0; startLevel(0); }

  function onCollide(kind) {
    switch (kind) {
      case 'coin': score += 50; break;
      case 'heal':
        if (player.lives < player.maxLives) { player.lives++; AudioEngine.play('powerup'); }
        else score += 100; break;
      case 'star': player.invincible = 6; AudioEngine.play('powerup'); score += 100; break;
      case 'hazard':
        if (player.hit()) {
          player.lives--;
          player.x = level.playerStart.x; player.y = level.playerStart.y;
          player.vx = player.vy = 0;
          if (player.lives <= 0) gameOver();
        }
        break;
    }
  }
  function checkWin() {
    if (!level.flag) return;
    if (player.intersects({ x:level.flag.x, y:level.flag.y, w:level.flag.w, h:level.flag.h })) {
      AudioEngine.play('win');
      score += 200 + levelIndex*100;
      if (levelIndex+1 < LEVEL_MAP.length) startLevel(levelIndex+1);
      else winGame();
    }
  }
  function saveHigh() {
    if (score > highscore) { highscore = score; localStorage.setItem('pq_highscore', highscore); }
    UI.setText('menu-highscore', highscore);
  }
  function gameOver() {
    state = STATE.OVER; saveHigh();
    UI.setText('go-score', score); UI.setText('go-highscore', highscore);
    UI.show('gameover');
  }
  function winGame() {
    state = STATE.WIN; saveHigh();
    UI.setText('win-score', score); UI.show('win');
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k==='arrowleft'||k==='a') input.left = true;
    if (k==='arrowright'||k==='d') input.right = true;
    if (k==='arrowup'||k==='w'||k===' ') {
      if (!input.jump) input.jumpPressed = true;
      input.jump = true; e.preventDefault();
    }
    if (k==='escape' && state===STATE.PLAY) { state=STATE.PAUSE; UI.show('pause'); }
    else if (k==='escape' && state===STATE.PAUSE) { state=STATE.PLAY; UI.hide('pause'); }
    if (k==='enter' && state===STATE.MENU) startGame();
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k==='arrowleft'||k==='a') input.left = false;
    if (k==='arrowright'||k==='d') input.right = false;
    if (k==='arrowup'||k==='w'||k===' ') input.jump = false;
  });

  function startGame() {
    AudioEngine.init();
    ['menu','gameover','win','pause'].forEach(id => UI.hide(id));
    resetGame(); state = STATE.PLAY;
  }
  function quitToMenu() {
    state = STATE.MENU;
    ['pause','gameover','win'].forEach(id=>UI.hide(id));
    UI.show('menu');
  }
  document.getElementById('btn-play').onclick = startGame;
  document.getElementById('btn-resume').onclick = () => { state=STATE.PLAY; UI.hide('pause'); };
  document.getElementById('btn-quit').onclick = quitToMenu;
  document.getElementById('btn-restart-go').onclick = startGame;
  document.getElementById('btn-menu-go').onclick = quitToMenu;
  document.getElementById('btn-restart-win').onclick = startGame;
  document.getElementById('btn-menu-win').onclick = quitToMenu;

  function drawBackground() {
    const sky = staticImg(ASSET_DEFS.bg.sky);
    if (sky) { const pat = ctx.createPattern(sky,'repeat'); ctx.fillStyle = pat; ctx.fillRect(0,0,VW,VH); }
    else { ctx.fillStyle='#5b8fd6'; ctx.fillRect(0,0,VW,VH); }
    const cloud = staticImg(ASSET_DEFS.bg.cloud);
    if (cloud) {
      const off = (camX*0.25) % 300;
      for (let i=-1;i<Math.ceil(VW/300)+1;i++) ctx.drawImage(cloud, i*300-off, 60, 120, 60);
    }
    const hill = staticImg(ASSET_DEFS.bg.hill);
    if (hill) {
      const off = (camX*0.5) % 256;
      for (let i=-1;i<Math.ceil(VW/256)+1;i++) ctx.drawImage(hill, i*256-off, VH-260, 256, 128);
    }
  }
  function drawLevel() {
    for (const t of level.decorTiles) {
      let img;
      if (t.type==='ground') img = IMG[ASSET_DEFS.bg.ground[t.variant]];
      else img = IMG[ASSET_DEFS.bg.platform];
      if (img) ctx.drawImage(img, t.x-camX, t.y-camY, 32, 32);
    }
    const spike = IMG[ASSET_DEFS.bg.spike];
    if (spike) for (const h of level.hazards) ctx.drawImage(spike, h.x-4-camX, h.y-16-camY, 32, 32);
    const coinImg = frameImg(ASSET_DEFS.powerup.coin, Math.floor(performance.now()/150));
    if (coinImg) for (const c of level.coins) if (!c.taken) ctx.drawImage(coinImg, c.x-camX, c.y-camY, 24, 24);
    for (const p of level.powerups) {
      if (p.taken) continue;
      const img = p.kind==='heal' ? IMG[ASSET_DEFS.powerup.heal] : IMG[ASSET_DEFS.powerup.star];
      if (img) ctx.drawImage(img, p.x-camX, p.y-camY, 24, 24);
    }
    const flag = IMG[ASSET_DEFS.bg.flag];
    if (flag && level.flag) ctx.drawImage(flag, level.flag.x-camX, level.flag.y-camY, 32, 64);
  }
  function drawHUD() {
    for (let i=0;i<player.maxLives;i++) {
      const img = i<player.lives ? IMG[ASSET_DEFS.ui.heartFull] : IMG[ASSET_DEFS.ui.heartEmpty];
      if (img) ctx.drawImage(img, 12+i*28, 12, 24, 24);
    }
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(VW-260, 8, 252, 32);
    ctx.fillStyle = '#ffd23f';
    ctx.textAlign = 'right';
    ctx.fillText('SCORE ' + String(score).padStart(6,'0'), VW-20, 32);
    ctx.fillStyle = '#e8ecf5';
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.fillText('LEVEL ' + (levelIndex+1), VW-20, 56);
    ctx.fillStyle = '#8a94a6';
    ctx.fillText('HI ' + String(highscore).padStart(6,'0'), VW-20, 74);
    ctx.textAlign = 'left';
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min((now-last)/1000, 0.05);
    last = now;
    if (state===STATE.PLAY) {
      player.update(dt, input, level, onCollide);
      input.jumpPressed = false;
      for (const e of enemies) {
        e.update(dt, level);
        if (e.intersects(player) && player.invincible<=0) {
          if (player.hit()) {
            player.lives--;
            player.x = level.playerStart.x; player.y = level.playerStart.y;
            player.vx = player.vy = 0;
            if (player.lives<=0) gameOver();
          }
        }
      }
      checkWin();
      const tx = player.x + player.w/2 - VW/2;
      const ty = player.y + player.h/2 - VH/2;
      camX += (tx-camX)*Math.min(1, dt*8);
      camY += (ty-camY)*Math.min(1, dt*8);
      camX = Math.max(0, Math.min(camX, Math.max(0, level.pixelWidth - VW)));
      camY = Math.max(0, Math.min(camY, Math.max(0, level.pixelHeight - VH)));
    }
    drawBackground();
    if (level) {
      drawLevel();
      for (const e of enemies) e.draw(ctx, camX, camY);
      if (player) player.draw(ctx, camX, camY);
      drawHUD();
    }
    requestAnimationFrame(loop);
  }

  (async () => {
    ctx.fillStyle = '#0d0f1a'; ctx.fillRect(0,0,VW,VH);
    ctx.fillStyle = '#ffd23f'; ctx.font='bold 24px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOADING...', VW/2, VH/2);
    await loadAllAssets();
    requestAnimationFrame(loop);
  })();
})();
