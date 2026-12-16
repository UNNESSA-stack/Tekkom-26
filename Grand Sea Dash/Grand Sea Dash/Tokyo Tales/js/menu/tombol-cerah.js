/* menu/tombol-cerah.js — warna tombol, panel, dan kotak skor yang cerah */
(function () {
  const style = document.createElement('style');
  style.textContent = `
    #menu-bg { filter: none; }
    html body .brand .b1 { color: #4fb2f0; -webkit-text-stroke: 10px #fff; text-shadow: 0 6px 0 #2566a8; }
    html body .brand .b2 { color: #6b4300; background: #ffd24d; border: 4px solid #fff; box-shadow: 0 5px 0 #c98a12; }
    html body .btn { color: #fff; border: 3px solid rgba(255,255,255,.85); text-shadow: 0 2px 2px rgba(0,0,0,.25);
      background: linear-gradient(#6cc4f7, #2f8fda); box-shadow: 0 5px 0 #1f649c, 0 10px 18px rgba(0,0,0,.2); }
    html body .btn.btn-play, html body .card::after { background: linear-gradient(#8fdc5a, #4cab2b) !important; box-shadow: 0 5px 0 #327a1a !important; }
    html body .menu-buttons .btn:nth-last-child(2) { background: linear-gradient(#ffd25e, #f0a019); box-shadow: 0 5px 0 #ad6d0a; }
    html body .menu-buttons .btn:last-child { background: linear-gradient(#bd8cf0, #8a52cc); box-shadow: 0 5px 0 #5f348f; }
    html body .btn.active, html body .btn.on { background: linear-gradient(#8fdc5a, #4cab2b); }
    html body .panel, html body .modal-panel { background: rgba(35, 95, 150, .9); border-color: #fff; }
    html body .pill { background: rgba(30, 80, 130, .8); border-color: #fff; }
    .top h2 { text-shadow: 0 3px 6px rgba(0,0,0,.5); }
  `;
  document.head.appendChild(style);
})();