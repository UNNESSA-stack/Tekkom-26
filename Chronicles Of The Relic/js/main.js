/**
 * Entry Point: Auto-Run Controls (Hanya JUMP & SLIDE + Pause)
 * 100% Pure Procedural Canvas + YouTube IFrame Player API BGM.
 */
window.onload = function () {
  const canvas = document.getElementById('gameCanvas');
  const audio = new AudioManager();
  const ui = new UIManager(audio);

  if (audio.bgm) {
    audio.bgm.setStatusCallback((msg, isError) => {
      ui.setBgmFileStatus(msg, isError);
    });
  }

  const game = new Game(canvas, audio, ui);

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    game.resize(w, h);
  }
  window.addEventListener('resize', handleResize);
  handleResize();

  const unlockOnce = () => {
    audio.unlock();
    if (game.state === 'MENU' && !audio.currentTrack) {
      audio.playMusic('menu');
    }
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);

  document.getElementById('btn-play').addEventListener('click', () => {
    audio.unlock();
    game.startWithCutscene();
  });
  document.getElementById('btn-play-skip').addEventListener('click', () => {
    audio.unlock();
    game.startGameplay();
  });
  document.getElementById('btn-skip-cutscene').addEventListener('click', () => {
    audio.unlock();
    game.cutscene.skip();
  });

  document.getElementById('btn-pause').addEventListener('click', () => {
    if (game.state === 'PLAYING') game.pause();
    else if (game.state === 'PAUSED') game.resume();
  });

  document.getElementById('btn-mute-hud').addEventListener('click', () => {
    audio.unlock();
    audio.toggleMute();
    ui.syncAudioSliders();
  });

  if (ui.el.btnToggleAudio) {
    ui.el.btnToggleAudio.addEventListener('click', () => {
      audio.unlock();
      audio.toggleMute();
      ui.syncAudioSliders();
    });
  }

  document.getElementById('btn-resume').addEventListener('click', () => game.resume());
  document.getElementById('btn-restart-pause').addEventListener('click', () => game.startGameplay());
  document.getElementById('btn-mainmenu-pause').addEventListener('click', () => game.goToMainMenu());

  document.getElementById('btn-restart-go').addEventListener('click', () => game.startGameplay());
  document.getElementById('btn-mainmenu-go').addEventListener('click', () => game.goToMainMenu());

  document.getElementById('btn-settings').addEventListener('click', () => ui.openSettings('menu'));
  document.getElementById('btn-settings-pause').addEventListener('click', () => ui.openSettings('pause'));
  document.getElementById('btn-close-settings').addEventListener('click', () => ui.closeSettings());

  document.getElementById('btn-howto').addEventListener('click', () => ui.openHowTo());
  document.getElementById('btn-close-howto').addEventListener('click', () => ui.closeHowTo());

  document.getElementById('btn-credits').addEventListener('click', () => ui.openCredits());
  document.getElementById('btn-close-credits').addEventListener('click', () => ui.closeCredits());

  ui.el.sliderMusic.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    ui.el.valMusic.textContent = `${val}%`;
    audio.setMusicVolume(val / 100);
  });

  ui.el.sliderSfx.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    ui.el.valSfx.textContent = `${val}%`;
    audio.setSfxVolume(val / 100);
  });

  // --- Hanya 2 Kontrol Utama: JUMP (Space / ArrowUp) & SLIDE (ArrowDown / S) + Pause ---
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      if (game.state === 'PLAYING') {
        e.preventDefault();
        game.player.jump();
      }
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      if (game.state === 'PLAYING') {
        e.preventDefault();
        game.player.slide();
      }
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      if (game.state === 'PLAYING') game.pause();
      else if (game.state === 'PAUSED') game.resume();
    }
  });

  // --- Mobile Touch Controls (Hanya SLIDE & JUMP + Swipe) ---
  document.getElementById('btn-touch-jump').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (game.state === 'PLAYING') game.player.jump();
  });

  document.getElementById('btn-touch-slide').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (game.state === 'PLAYING') game.player.slide();
  });

  let touchStartY = null;
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length > 0) touchStartY = e.touches[0].clientY;
  }, { passive: true });

  canvas.addEventListener('touchend', (e) => {
    if (touchStartY === null || game.state !== 'PLAYING') return;
    const endY = e.changedTouches[0].clientY;
    const dy = endY - touchStartY;
    if (dy > 30) game.player.slide();
    else game.player.jump();
    touchStartY = null;
  }, { passive: true });

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    game.update(dt);
    game.render();

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
};
