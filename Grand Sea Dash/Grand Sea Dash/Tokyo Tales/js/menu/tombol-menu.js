/* menu/tombol-menu.js — nama game, tombol menu, tombol suara, bentuk melengkung */
/* tema.js — tema malam Jepang untuk menu. Muat PALING AKHIR */

(function () {
  // Nama game
  const names = {
    dino: ['Alley Dash', 'Berlari melewati gang dan halaman, lompati semua rintangan!'],
    flappy: ['Bamboo Flight', 'Terbang di antara tiang bambu dan kumpulkan dorayaki!'],
  };
  for (const g of GAMES) if (names[g.id]) [g.name, g.description] = names[g.id];
  document.querySelector('#screen-select h2').textContent = '⭐ Game World';

  // Tombol menu
  const play = document.querySelector('.menu-buttons [data-go="select"]');
  play.textContent = '▶ Main';
  const world = document.createElement('button');
  world.className = 'btn'; world.textContent = '⭐ Game World';
  world.onclick = () => showScreen('select');
  play.after(world);
  document.querySelector('.menu-buttons [data-go="settings"]').textContent = '⚙️ Pengaturan';
  document.querySelector('.menu-buttons [data-go="howto"]').textContent = '📖 Cara Main';

  // Tombol suara & nama pembuat
  document.querySelectorAll('#screen-title p').forEach(p => { if (/lia ananda/i.test(p.textContent)) p.remove(); });
  const sound = document.createElement('button');
  sound.className = 'btn btn-small only-title'; sound.style.cssText = 'position:fixed;top:14px;right:14px;z-index:5';
  const label = () => { sound.textContent = settings.sound ? '🔊' : '🔇'; };
  sound.onclick = () => { settings.sound = !settings.sound; save('settings', settings); label(); };
  label();
  const by = document.createElement('div');
  by.className = 'only-title'; by.textContent = 'Created by Lia Ananda ♡';
  by.style.cssText = 'position:fixed;right:10px;bottom:8px;z-index:5;font-size:12px;opacity:.7';
  document.body.append(sound, by);

  const style = document.createElement('style');
  style.textContent = `
    body:not([data-screen="title"]) .only-title { display: none; }
    body:not([data-screen="play"]) #app { width: min(780px, 100%); max-width: none; margin: 0 auto; }
    .screen.title { align-items: center; text-align: center; min-height: 90vh; justify-content: center; }
    .brand { align-items: center; }
    .brand .b1 { color: #fff; -webkit-text-stroke: 10px #3a2a82; paint-order: stroke fill; text-shadow: 0 7px 0 #ff8fc7; }
    .brand .b2 { color: #3a2a6e; background: #ffd9a0; border: 3px solid #3a2a82; border-radius: 12px;
      padding: 4px 18px; -webkit-text-stroke: 0; text-shadow: none; margin-top: 12px; }
    .btn { color: #fff; background: #5566c9; border: 3px solid #cdd6ff; box-shadow: 0 5px 0 #2b2f73; }
    .btn-play { background: #ef6fae; border-color: #ffd3ea; box-shadow: 0 5px 0 #93386d; }
    #select-grid { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
    .card { background: #fdf0fa !important; color: #2f2766; border: 4px solid #fff; text-align: center; }
    .card:nth-child(2) { background: #eef5ff !important; }
    .card b, .card .desc { text-shadow: none; }
    .card .chips { justify-content: center; color: #fff; }
    .card::after { content: "▶ Play"; align-self: center; color: #fff; background: #ef6fae; border-radius: 12px;
      padding: 6px 28px; font-weight: 900; box-shadow: 0 4px 0 #93386d; }
    .card:nth-child(2)::after { background: #4f8fe0; box-shadow: 0 4px 0 #2c5796; }
    .panel, .modal-panel { background: rgba(35, 30, 95, .9); border-color: #cdd6ff; }
    .pill { background: rgba(40, 35, 105, .85); border-color: #cdd6ff; }
  `;
  document.head.appendChild(style);

  if (typeof DAY_PALETTES !== 'undefined') {                          // langit game senada
    Object.assign(DAY_PALETTES[0], { skyTop: '#7f9cf0', skyBottom: '#e8dcff', hillFar: '#a9a4e6', hillNear: '#8580c9' });
  }
})();

/* ---------- Lebih lembut, serba melengkung, tanpa tombol Game World ---------- */
(function () {
  document.querySelectorAll('.menu-buttons .btn').forEach(b => { if (b.textContent.includes('Game World')) b.remove(); });
  document.querySelector('#screen-select h2').textContent = 'Pilih game';

  const style = document.createElement('style');
  style.textContent = `
    .btn, .tc-btn, .pill, .brand .b2, .card::after { border-radius: 999px !important; }
    .card { border-radius: 32px !important; }
    .preview, #rules-preview { border-radius: 24px; }
    .panel, .modal-panel { border-radius: 32px; }
    #screen-play:not(.is-full) #canvas { border-radius: 28px; }
    .btn { background: #9aa6e8; border: 3px solid #eef0ff; box-shadow: 0 5px 0 #7a82c4, 0 10px 22px rgba(60,50,120,.25); }
    .btn-play, .card::after { background: #f3a6c8 !important; border-color: #fff0f7; box-shadow: 0 5px 0 #cc7fa3 !important; }
    .card:nth-child(2)::after { background: #96bdf0 !important; box-shadow: 0 5px 0 #7197ca !important; }
    .btn.active, .btn.on { background: #8fcbb6; }
    .brand .b1 { -webkit-text-stroke-color: #7b6cb8; text-shadow: 0 6px 0 #f5b5d3; }
    .brand .b2 { background: #ffe8c7; border-color: #a99ad6; color: #5a4c8c; }
    .panel, .modal-panel { background: rgba(86, 78, 150, .88); }
    #menu-bg { filter: saturate(.78) brightness(1.08) contrast(.92); }
  `;
  document.head.appendChild(style);
})();