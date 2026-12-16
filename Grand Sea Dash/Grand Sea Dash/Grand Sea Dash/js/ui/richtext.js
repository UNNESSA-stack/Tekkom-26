/* richtext.js — mengubah **teks** pada daftar Cara Main menjadi huruf tebal.
 * Berjalan otomatis, termasuk saat bahasa diganti. Tidak mengubah sistem bahasa (i18n). */
(function () {
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  function format() {
    document.querySelectorAll('#screen-howto .howto li').forEach(li => {
      const t = li.textContent;
      if (t.indexOf('**') < 0) return;
      li.innerHTML = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    });
  }

  function init() {
    const list = document.querySelector('#screen-howto .howto');
    if (!list) return;
    format();
    new MutationObserver(format).observe(list, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();