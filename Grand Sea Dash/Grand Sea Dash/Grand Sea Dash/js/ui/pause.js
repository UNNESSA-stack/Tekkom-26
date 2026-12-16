/* pause.js — tombol "Jeda" di dalam game + layar jeda (Lanjut / Menu Utama).
 * Berdiri sendiri: tidak mengubah game.js. Harus dimuat PALING AWAL di index.html,
 * karena membungkus requestAnimationFrame & performance.now agar game bisa dibekukan.
 * Untuk menghapus fitur ini: hapus <script> pause.js dan kembalikan tombol #back-btn.
 */
(function () {
  'use strict';

  /* ---------- 1. Pembeku waktu: loop game berhenti saat jeda ---------- */
  const realRAF = window.requestAnimationFrame.bind(window);
  const realCancel = window.cancelAnimationFrame.bind(window);
  const realNow = performance.now.bind(performance);

  let paused = false;
  let offset = 0;      // total waktu yang dihabiskan dalam jeda
  let pausedAt = 0;
  let seq = 0;
  const queue = new Map(); // callback yang tertahan saat jeda
  const alias = new Map(); // id palsu -> id asli

  function schedule(cb, key) {
    const id = realRAF(function (ts) {
      if (paused) {
        queue.set(key, cb);
      } else {
        alias.delete(key);
        cb(ts - offset);
      }
    });
    alias.set(key, id);
  }

  window.requestAnimationFrame = function (cb) {
    const key = ++seq;
    schedule(cb, key);
    return key;
  };
  window.cancelAnimationFrame = function (key) {
    queue.delete(key);
    const id = alias.get(key);
    alias.delete(key);
    if (id !== undefined) realCancel(id);
  };
  performance.now = function () {
    return (paused ? pausedAt : realNow()) - offset;
  };

  function freeze() {
    if (paused) return;
    pausedAt = realNow();
    paused = true;
  }
  function unfreeze() {
    if (!paused) return;
    offset += realNow() - pausedAt;
    paused = false;
    const pending = Array.from(queue.entries());
    queue.clear();
    pending.forEach(function (p) { schedule(p[1], p[0]); });
  }

  /* ---------- 2. Teks (ID / EN) + kata-kata ala One Piece ---------- */
  const TEXT = {
    id: {
      btn: '⏸ Jeda',
      title: '⚓ Istirahat dulu, Bos?',
      resume: '▶ Lanjut Berlayar',
      menu: '🏠 Balik ke Menu Utama',
      quotes: [
        'Calon Raja Bajak Laut juga perlu napas, Bos!',
        'Jangkar diturunkan. Kru lagi ngaso sebentar!',
        'Grand Line nggak ke mana-mana, Bos. Santai dulu.',
        'Isi tenaga dulu. Daging dulu, baru petualangan!',
        'Topi jerami aman. Mimpimu juga masih menunggu.',
        'Mau lanjut berlayar, atau pulang ke pelabuhan?'
      ]
    },
    en: {
      btn: '⏸ Pause',
      title: '⚓ Take a breather, Captain?',
      resume: '▶ Set Sail Again',
      menu: '🏠 Back to Main Menu',
      quotes: [
        'Even the future Pirate King needs a breather!',
        'Anchor down! The crew is catching their breath.',
        'The Grand Line isn\'t going anywhere. Relax a bit.',
        'Meat first, adventure after!',
        'Your straw hat is safe. Your dream is still waiting.',
        'Keep sailing, or head back to port?'
      ]
    }
  };

  function lang() {
    const p = document.querySelector('[data-go="play"]');
    if (p && /play/i.test(p.textContent)) return 'en';
    return 'id';
  }

  /* ---------- 3. Elemen layar jeda ---------- */
  const overlay = document.createElement('div');
  overlay.id = 'pause-overlay';
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'pause-title');
  overlay.innerHTML =
    '<div class="pause-card">' +
    '<h2 id="pause-title"></h2>' +
    '<p id="pause-quote"></p>' +
    '<div class="pause-buttons">' +
    '<button type="button" id="pause-resume" class="btn btn-play"></button>' +
    '<button type="button" id="pause-menu" class="btn"></button>' +
    '</div></div>';
  document.body.appendChild(overlay);

  const $ = function (id) { return document.getElementById(id); };
  const backBtn = $('back-btn');
  const screenPlay = $('screen-play');
  const gameOver = $('game-over');

  function refreshLabel() {
    if (backBtn) backBtn.textContent = TEXT[lang()].btn;
  }

  function canPause() {
    return screenPlay && !screenPlay.hidden && gameOver && gameOver.hidden;
  }

  function openPause() {
    const t = TEXT[lang()];
    $('pause-title').textContent = t.title;
    $('pause-quote').textContent = t.quotes[Math.floor(Math.random() * t.quotes.length)];
    $('pause-resume').textContent = t.resume;
    $('pause-menu').textContent = t.menu;
    freeze();
    overlay.hidden = false;
    $('pause-resume').focus();
  }

  function closePause() {
    overlay.hidden = true;
    unfreeze();
  }

  /* ---------- 4. Hubungkan tombol ---------- */
  let allowBack = false;

  // Tombol lama "Menu" dicegat di fase capture → buka layar jeda.
  document.addEventListener('click', function (e) {
    const b = e.target.closest && e.target.closest('#back-btn');
    if (b && !allowBack && canPause()) {
      e.stopImmediatePropagation();
      e.preventDefault();
      openPause();
    }
  }, true);

  $('pause-resume').addEventListener('click', closePause);

  $('pause-menu').addEventListener('click', function () {
    closePause();           // lepas pembekuan dulu agar game bisa berhenti bersih
    allowBack = true;
    backBtn.click();        // jalankan fungsi "kembali ke menu" milik game
    allowBack = false;
  });

  // Keyboard: Esc / P membuka-menutup jeda; tombol lain diblok saat jeda.
  window.addEventListener('keydown', function (e) {
    const k = e.key;
    const isToggle = k === 'Escape' || k === 'p' || k === 'P';
    if (isToggle && (canPause() || !overlay.hidden)) {
      e.preventDefault();
      e.stopPropagation();
      if (overlay.hidden) openPause(); else closePause();
      return;
    }
    if (!overlay.hidden) e.stopPropagation();
  }, true);
  window.addEventListener('keyup', function (e) {
    if (!overlay.hidden) e.stopPropagation();
  }, true);

  // Tab disembunyikan saat bermain → jeda otomatis.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && canPause() && overlay.hidden) openPause();
  });

  // Label tombol mengikuti bahasa setiap layar bermain dibuka.
  if (screenPlay) {
    new MutationObserver(function () {
      if (!screenPlay.hidden) refreshLabel();
      if (screenPlay.hidden && !overlay.hidden) closePause();
    }).observe(screenPlay, { attributes: true, attributeFilter: ['hidden'] });
  }
  refreshLabel();
})();