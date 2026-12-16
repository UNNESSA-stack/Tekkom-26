/* screens.js — berpindah antar layar. Screens.show('title'|'characters'|'settings'|'howto'|'play')
 * Screens.on('play', fn) → jalankan fn saat layar itu muncul.
 */
window.Screens = (function () {
  const NAMES = ['title', 'characters', 'settings', 'howto', 'play'];
  const hooks = {};

  return {
    current: 'title',

    /* Mendaftarkan callback yang dijalankan setiap kali layar tertentu ditampilkan */
    on(name, fn) {
      (hooks[name] = hooks[name] || []).push(fn);
    },

    /* Menampilkan layar yang dipilih, menyembunyikan layar lain, dan memicu hook terkait */
    show(name) {
      NAMES.forEach(n => {
        document.getElementById('screen-' + n).hidden = (n !== name);
      });

      this.current = name;
      (hooks[name] || []).forEach(fn => fn());
    }
  };
})();