// ui.js
const UI = (() => {
  function show(id) { document.getElementById(id).classList.remove('hidden'); }
  function hide(id) { document.getElementById(id).classList.add('hidden'); }
  function setText(id, v) { const el = document.getElementById(id); if (el) el.textContent = v; }
  return { show, hide, setText };
})();
