/* menu/judul.js — judul TOKYO TALES (ganti nama di baris TITLE) */
/* Judul: huruf bulat dua warna bertepi putih, bintang emas menggantung di huruf V */
(function () {
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Lilita+One&display=swap';
  document.head.appendChild(font);

  const TITLE = ['TOKYO', 'TALES'];                     // ganti nama judul di sini (dua kata)
  const word = document.querySelector('#screen-title .brand .b1');
  if (word) word.innerHTML = `<i class="kata1">${TITLE[0]}</i><i class="kata2"><em>${TITLE[1][0]}</em>${TITLE[1].slice(1)}</i>`;
  document.title = TITLE.join(' ');

  const style = document.createElement('style');
  style.textContent = `
    #screen-title .brand { align-self: center; align-items: center; gap: 0; padding: 14px 10px 0; }
    #screen-title .brand span { font-family: "Lilita One", "Fredoka", sans-serif !important; text-align: center; }
    #screen-title .brand .b1 {
      display: block; font-size: clamp(40px, 9.5vw, 92px) !important; line-height: 1; letter-spacing: 1px; white-space: nowrap;
      -webkit-text-stroke: 0; text-shadow: none; filter: drop-shadow(0 6px 0 #1d4f94) drop-shadow(0 12px 10px rgba(20,40,90,.35));
    }
    #screen-title .brand i { font-style: normal; paint-order: stroke fill; -webkit-text-stroke: 11px #fff; }
    #screen-title .brand .kata1 { color: #3aa0ee; }
    #screen-title .brand .kata2 { color: #ffbf2e; }
    #screen-title .brand em { font-style: normal; position: relative; display: inline-block; }
    #screen-title .brand em::after {                       /* bintang emas menggantung di V */
      content: ""; position: absolute; left: 50%; bottom: -0.34em; width: .42em; height: .42em; margin-left: -.21em;
      background: radial-gradient(circle at 35% 30%, #fff6b0, #ffc83a 55%, #e08a00);
      clip-path: polygon(50% 0, 62% 35%, 98% 38%, 69% 59%, 79% 95%, 50% 74%, 21% 95%, 31% 59%, 2% 38%, 38% 35%);
      filter: drop-shadow(0 2px 0 #9c5a00); animation: ayun 2.4s ease-in-out infinite alternate; transform-origin: 50% -10%;
    }
    @keyframes ayun { from { rotate: -9deg; } to { rotate: 9deg; } }
    #screen-title .brand .b2 {
      font-size: clamp(14px, 2.6vw, 25px) !important; color: #7a4a00; background: linear-gradient(#ffe9a8, #ffd166);
      margin-top: 30px; padding: 3px 22px; border: 4px solid #fff; border-radius: 999px !important;
      -webkit-text-stroke: 0; text-shadow: none; box-shadow: 0 5px 0 #d49a1f, 0 10px 14px rgba(20,40,90,.25);
    }
    @media (prefers-reduced-motion: reduce) { #screen-title .brand em::after { animation: none; } }
  `;
  document.head.appendChild(style);
})();