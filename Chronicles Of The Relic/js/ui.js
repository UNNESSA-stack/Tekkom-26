/**
 * UI Manager untuk Main Menu, HUD, Pause, Game Over, Cutscene, Settings, How To Play, & Credits
 */
class UIManager {
  constructor(audio) {
    this.audio = audio;
    this.settingsReturnTo = 'menu'; // 'menu' | 'pause'

    this.el = {
      hud: document.getElementById('hud'),
      mainMenu: document.getElementById('main-menu'),
      pauseMenu: document.getElementById('pause-menu'),
      gameoverMenu: document.getElementById('gameover-menu'),
      settingsMenu: document.getElementById('settings-menu'),
      howtoMenu: document.getElementById('howto-menu'),
      creditsMenu: document.getElementById('credits-menu'),
      cutsceneUi: document.getElementById('cutscene-ui'),

      hudDist: document.getElementById('hud-distance'),
      hudScore: document.getElementById('hud-score'),
      hudHigh: document.getElementById('hud-highscore'),
      hudSpeed: document.getElementById('hud-speed'),
      hudHearts: document.getElementById('hud-hearts'),
      hudBiome: document.getElementById('hud-biome'),
      btnMuteHud: document.getElementById('btn-mute-hud'),
      btnToggleAudio: document.getElementById('btn-toggle-audio'),

      dragonWarn: document.getElementById('dragon-warning'),
      dragonWarnText: document.getElementById('dragon-warning-text'),

      cutsceneSpeaker: document.getElementById('cutscene-speaker'),
      cutsceneText: document.getElementById('cutscene-text'),

      menuHigh: document.getElementById('menu-highscore'),
      menuBestDist: document.getElementById('menu-best-dist'),

      goDist: document.getElementById('go-distance'),
      goScore: document.getElementById('go-score'),
      goHigh: document.getElementById('go-highscore'),
      goReason: document.getElementById('gameover-reason'),
      newRecord: document.getElementById('new-record-badge'),

      sliderMusic: document.getElementById('slider-music'),
      sliderSfx: document.getElementById('slider-sfx'),
      valMusic: document.getElementById('val-music'),
      valSfx: document.getElementById('val-sfx'),
      bgmFileStatus: document.getElementById('bgm-file-status')
    };

    this.syncAudioSliders();
  }

  syncAudioSliders() {
    const m = Math.round(this.audio.musicVolume * 100);
    const s = Math.round(this.audio.sfxVolume * 100);
    this.el.sliderMusic.value = m;
    this.el.sliderSfx.value = s;
    this.el.valMusic.textContent = `${m}%`;
    this.el.valSfx.textContent = `${s}%`;
    this.el.btnMuteHud.textContent = this.audio.muted ? '🔇' : '🔊';
    if (this.el.btnToggleAudio) {
      this.el.btnToggleAudio.textContent = this.audio.muted ? '🔇 Audio: OFF' : '🔊 Audio: ON';
    }
  }

  setBgmFileStatus(text, isError = false) {
    if (this.el.bgmFileStatus) {
      this.el.bgmFileStatus.textContent = text;
      this.el.bgmFileStatus.style.color = isError ? '#fb7185' : '#34d399';
    }
  }

  hideAll() {
    [
      this.el.hud,
      this.el.mainMenu,
      this.el.pauseMenu,
      this.el.gameoverMenu,
      this.el.settingsMenu,
      this.el.howtoMenu,
      this.el.creditsMenu,
      this.el.cutsceneUi
    ].forEach((node) => node.classList.add('hidden'));
  }

  showMainMenu(highScore, bestDistance) {
    this.hideAll();
    this.el.menuHigh.textContent = highScore;
    this.el.menuBestDist.textContent = `${bestDistance} m`;
    this.el.mainMenu.classList.remove('hidden');
  }

  showCutscene(visible) {
    if (visible) {
      this.hideAll();
      this.el.cutsceneUi.classList.remove('hidden');
    } else {
      this.el.cutsceneUi.classList.add('hidden');
    }
  }

  setCutsceneText(speaker, text) {
    this.el.cutsceneSpeaker.textContent = speaker;
    this.el.cutsceneText.textContent = text;
  }

  showHUD() {
    this.hideAll();
    this.el.hud.classList.remove('hidden');
    this.hideDragonWarning();
  }

  updateHUD(distance, score, highScore, speedMult, hp, maxHp, biomeName) {
    this.el.hudDist.textContent = `${Math.floor(distance)} m`;
    this.el.hudScore.textContent = Math.floor(score);
    this.el.hudHigh.textContent = Math.floor(highScore);
    this.el.hudSpeed.textContent = `${speedMult.toFixed(1)}x`;
    this.el.hudBiome.textContent = biomeName;

    let hearts = '';
    for (let i = 0; i < maxHp; i++) {
      hearts += i < hp ? '❤️' : '🖤';
    }
    this.el.hudHearts.textContent = hearts;
  }

  showDragonWarning(text) {
    this.el.dragonWarnText.textContent = text;
    this.el.dragonWarn.classList.remove('hidden');
  }

  hideDragonWarning() {
    this.el.dragonWarn.classList.add('hidden');
  }

  showPause(visible) {
    if (visible) {
      this.el.pauseMenu.classList.remove('hidden');
    } else {
      this.el.pauseMenu.classList.add('hidden');
    }
  }

  showGameOver(distance, score, highScore, isNewRecord, reason) {
    this.el.hud.classList.add('hidden');
    this.el.pauseMenu.classList.add('hidden');
    this.el.goDist.textContent = `${Math.floor(distance)} m`;
    this.el.goScore.textContent = Math.floor(score);
    this.el.goHigh.textContent = Math.floor(highScore);
    this.el.goReason.textContent = reason;
    if (isNewRecord) this.el.newRecord.classList.remove('hidden');
    else this.el.newRecord.classList.add('hidden');
    this.el.gameoverMenu.classList.remove('hidden');
  }

  openSettings(returnTo) {
    this.settingsReturnTo = returnTo;
    this.syncAudioSliders();
    if (returnTo === 'menu') this.el.mainMenu.classList.add('hidden');
    if (returnTo === 'pause') this.el.pauseMenu.classList.add('hidden');
    this.el.settingsMenu.classList.remove('hidden');
  }

  closeSettings() {
    this.el.settingsMenu.classList.add('hidden');
    if (this.settingsReturnTo === 'menu') this.el.mainMenu.classList.remove('hidden');
    if (this.settingsReturnTo === 'pause') this.el.pauseMenu.classList.remove('hidden');
  }

  openHowTo() {
    this.el.mainMenu.classList.add('hidden');
    this.el.howtoMenu.classList.remove('hidden');
  }

  closeHowTo() {
    this.el.howtoMenu.classList.add('hidden');
    this.el.mainMenu.classList.remove('hidden');
  }

  openCredits() {
    this.el.mainMenu.classList.add('hidden');
    this.el.creditsMenu.classList.remove('hidden');
  }

  closeCredits() {
    this.el.creditsMenu.classList.add('hidden');
    this.el.mainMenu.classList.remove('hidden');
  }
}
