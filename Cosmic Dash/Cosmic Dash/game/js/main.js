/* =========================================================================
 * COSMIC DASH — main.js
 * Penyimpanan LocalStorage, mode uji, boot, dan seluruh kontrol input.
 * Dimuat TERAKHIR.
 * ========================================================================= */
'use strict';

/* ---------- Penyimpanan ---------- */
CD.Save = {
  KEY: 'cosmicDash.save.v1',
  data: null,
  available: true,

  defaults() {
    return {
      coins: 0,
      highScore: 0,
      bestDistance: 0,
      bossesTotal: 0,
      selected: 'nova',
      unlocked: ['nova', 'astra'],
      upgrades: {},
      items: { headstart: 0 },
      trails: ['none'],
      trail: 'none',
      settings: { music: 0.6, sfx: 0.8, muted: false, shake: true },
    };
  },

  /* Data lama/rusak digabung dengan default agar game tidak pernah crash */
  load() {
    const base = this.defaults();
    let stored = {};
    try {
      stored = JSON.parse(window.localStorage.getItem(this.KEY)) || {};
    } catch (err) {
      console.warn('[COSMIC DASH] Save tidak terbaca, memakai default.', err);
    }
    const num = (v, d) => (Number.isFinite(v) && v >= 0 ? v : d);
    const list = (v, d) => Array.from(new Set([...d, ...(Array.isArray(v) ? v : [])]));
    const obj = (v, d) => ({ ...d, ...(v && typeof v === 'object' ? v : {}) });
    const data = {
      coins: num(stored.coins, 0),
      highScore: num(stored.highScore, 0),
      bestDistance: num(stored.bestDistance, 0),
      bossesTotal: num(stored.bossesTotal, 0),
      selected: stored.selected || base.selected,
      unlocked: list(stored.unlocked, base.unlocked),
      upgrades: obj(stored.upgrades, base.upgrades),
      items: obj(stored.items, base.items),
      trails: list(stored.trails, base.trails),
      trail: stored.trail || base.trail,
      settings: obj(stored.settings, base.settings),
    };
    if (!data.unlocked.includes(data.selected)) data.selected = base.selected;
    if (!data.trails.includes(data.trail)) data.trail = base.trail;
    this.data = data;
  },

  persist() {
    try {
      window.localStorage.setItem(this.KEY, JSON.stringify(this.data));
      this.available = true;
    } catch (err) {
      if (this.available) console.warn('[COSMIC DASH] LocalStorage tidak tersedia.', err);
      this.available = false;
    }
  },

  reset() {
    const settings = this.data.settings;
    this.data = this.defaults();
    this.data.settings = settings;
    this.persist();
  },
};

/* ---------- Mode uji lewat URL ----------
 * ?start=980  mulai dari meter tertentu (boss pertama di 1000)
 * ?char=rex   paksa karakter     ?god=1  kebal
 * Progres TIDAK disimpan selama mode uji aktif. */
CD.Debug = (function () {
  const q = new URLSearchParams(window.location.search);
  const start = Math.max(0, parseInt(q.get('start'), 10) || 0);
  const char = ['nova', 'astra', 'zen', 'rex', 'luna'].includes(q.get('char')) ? q.get('char') : null;
  const god = q.get('god') === '1';
  return { start, char, god, active: !!(start || char || god) };
})();

/* ---------- Kontrol ---------- */
CD.bindControls = function (game, ui) {
  const KEYS = {
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
    ArrowDown: 'slide', KeyS: 'slide',
    ArrowRight: 'skill', KeyD: 'skill',
  };

  window.addEventListener('keydown', (e) => {
    CD.Audio.unlock();
    if (e.code === 'KeyM' && !e.repeat) {
      ui.toggleMute();
      return;
    }
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      if (game.state === 'playing') game.pause();
      else if (game.state === 'paused') ui.current === 'pause' ? game.resume() : ui.show('pause');
      else if (game.state === 'menu' && ui.current !== 'menu') ui.show('menu');
      return;
    }
    const action = KEYS[e.code];
    if (action && game.state === 'playing') {
      e.preventDefault();
      if (!e.repeat) game.input(action, true);
    }
  });

  window.addEventListener('keyup', (e) => {
    const action = KEYS[e.code];
    if (action) game.input(action, false);
  });

  /* Mouse / sentuh pada area permainan: kiri/tap = lompat, kanan = slide */
  const stage = document.getElementById('stage');
  const held = new Map();
  stage.addEventListener('pointerdown', (e) => {
    const action = e.button === 2 ? 'slide' : e.button === 1 ? 'skill' : 'jump';
    e.preventDefault();
    held.set(e.pointerId, action);
    game.input(action, true);
  });
  const release = (e) => {
    const action = held.get(e.pointerId);
    if (!action) return;
    held.delete(e.pointerId);
    game.input(action, false);
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  /* Tombol layar (mobile) & tombol skill */
  document.querySelectorAll('[data-control]').forEach((btn) => {
    const action = btn.dataset.control;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
      btn.classList.add('pressed');
      game.input(action, true);
    });
    const up = () => {
      btn.classList.remove('pressed');
      game.input(action, false);
    };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
  });

  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('pointerdown', () => CD.Audio.unlock(), true);
  /* iOS hanya mengizinkan audio setelah touchend/click */
  document.addEventListener('click', () => CD.Audio.unlock(), true);

  /* Auto-pause & simpan saat tab ditinggalkan */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      game.pause();
      CD.Save.persist();
    }
    game.lastFrame = 0;
  });
  window.addEventListener('blur', () => game.pause());
  window.addEventListener('pagehide', () => {
    if (game.player && game.state !== 'menu') game.commitRecords();
    CD.Save.persist();
  });
};

/* ---------- Boot ---------- */
CD.boot = async function () {
  CD.Save.load();
  const fonts = document.fonts
    ? Promise.all([document.fonts.load('500 20px Tektur'), document.fonts.load('400 16px Outfit')]).catch(() => {})
    : Promise.resolve();
  await Promise.all([CD.Assets.load(), fonts]);

  const canvas = document.getElementById('game-canvas');
  const game = new CD.Game(canvas);
  const ui = new CD.UI(game);
  game.ui = ui;
  CD.instance = { game, ui }; // memudahkan debugging dari console

  game.resize();
  CD.Background.init();
  CD.Background.prewarm();
  window.addEventListener('resize', () => game.resize());
  window.addEventListener('orientationchange', () => setTimeout(() => game.resize(), 150));
  CD.bindControls(game, ui);
  CD.Audio.playMusic('menu'); // mulai berbunyi setelah interaksi pertama

  if (window.matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  ui.show('menu');
  document.getElementById('loading').classList.add('done');
  requestAnimationFrame((t) => game.frame(t));
};

window.addEventListener('DOMContentLoaded', () => CD.boot());
