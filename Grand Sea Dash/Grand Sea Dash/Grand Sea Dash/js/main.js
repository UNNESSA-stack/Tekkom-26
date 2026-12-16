/* main.js — penghubung: menyambungkan menu, pengaturan, karakter, HUD, dan game. */
(function () {
  const $ = id => document.getElementById(id);
  const num = k => Store.get(k, 0);

  let best = num('best');
  let total = num('total');
  let audioStarted = false;

  function refreshTitle() {
    $('best-title').textContent = best;
    $('total-title').textContent = total;
  }

  Screens.on('title', () => {
    DashGame.stop();
    MenuScene.start();
    CharUI.stop();
    refreshTitle();
  });

  Screens.on('settings', () => {
    DashGame.stop();
    MenuScene.start();
    CharUI.stop();
  });

  Screens.on('howto', () => {
    DashGame.stop();
    MenuScene.start();
    CharUI.stop();
  });

  Screens.on('characters', () => {
    DashGame.stop();
    MenuScene.start();
    CharUI.render();
    CharUI.start();
  });

  Screens.on('play', () => {
    MenuScene.stop();
    CharUI.stop();
  });

  ['title', 'characters', 'settings', 'howto'].forEach(n => {
    Screens.on(n, () => Fullscreen.exit());
  });

  $('full-btn').onclick = () => Fullscreen.toggle();

  function startGame() {
    if (SettingsUI.data.fullscreen) {
      Fullscreen.enter();
    }

    const chosenId = CharUI.selected();
    $('game-over').hidden = true;
    DashGame.setCharacter(chosenId);
    HUD.refreshSkillName();
    Screens.show('play');
    DashGame.start();
  }

  document.querySelectorAll('[data-go]').forEach(b => {
    b.addEventListener('click', () => {
      Sound.sfx('click');
      if (b.dataset.go === 'play') {
        startGame();
      } else {
        Screens.show(b.dataset.go);
      }
    });
  });

  $('back-btn').onclick = $('menu-btn').onclick = () => Screens.show('title');
  $('retry-btn').onclick = startGame;

  window.addEventListener('pointerdown', () => {
    if (audioStarted) return;
    audioStarted = true;
    Sound.init();
    Sound.music(true);
  });

  DashGame.mount($('canvas'), {
    onScore: n => HUD.setScore(n),
    onBerries: n => HUD.setBerries(n),
    onLives: n => HUD.setLives(n),
    onSkill: r => HUD.setSkill(r),
    onOver: (score, berries) => {
      $('final-score').textContent = score;
      $('final-berries').textContent = berries;

      const isBest = score > best;
      if (isBest) {
        best = score;
        Store.set('best', best);
      }

      total += berries;
      Store.set('total', total);

      $('new-best').hidden = !isBest;
      $('game-over').hidden = false;
    }
  });

  $('t-jump').addEventListener('pointerdown', e => {
    e.preventDefault();
    DashGame.jump();
  });

  $('skill-btn').addEventListener('pointerdown', e => {
    e.preventDefault();
    DashGame.useSkill();
  });

  $('canvas').addEventListener('pointerdown', () => DashGame.jump());

  I18n.onChange = () => {
    SettingsUI.render();
    CharUI.render();
    HUD.refreshSkillName();
  };

  CharUI.render();
  DashGame.setCharacter(CharUI.selected());
  SettingsUI.init();
  Screens.show('title');
})();