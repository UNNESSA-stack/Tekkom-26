/* tampilan/font-tulisan.js — font, ukuran tombol seragam, tulisan di dalam game */
/* ---------- Hapus tulisan di bawah judul & ganti ke font yang mudah dibaca ---------- */
(function () {
  document.querySelectorAll('.tagline').forEach(el => el.remove());

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Mochiy+Pop+One&family=Zen+Maru+Gothic:wght@500;700;900&display=swap';
  document.head.appendChild(link);

  const FONT = '"Zen Maru Gothic", "Segoe UI", system-ui, sans-serif';
  const style = document.createElement('style');
  style.textContent = `
    :root { --font: ${FONT}; }
    body, body * { font-family: ${FONT} !important; letter-spacing: normal !important; }
    body { font-weight: 600; line-height: 1.45; }
    .brand .b1 { font-size: clamp(40px, 8vw, 80px) !important; font-weight: 900; }
    .brand .b2 { font-size: clamp(28px, 5vw, 50px) !important; font-weight: 900; }
    .btn, .tc-btn { font-size: 18px !important; font-weight: 800; }
    .btn-play { font-size: 26px !important; }
    h2 { font-size: 28px !important; font-weight: 900; }
    .pill { font-size: 18px !important; font-weight: 800; }
    .row, .goal, #rules-list, .note, #howto-list { font-size: 17px !important; }
    .card b { font-size: 22px !important; }
    .card .desc, .how span { font-size: 15px !important; }
    .chip, .hint { font-size: 14px !important; }
    #screen-play.is-full .pill { font-size: 15px !important; }
    #screen-play.is-full .top .btn { font-size: 13px !important; }
  `;
  document.head.appendChild(style);
  const judul = document.createElement('style');
  judul.textContent = `
    .brand span { font-family: "Mochiy Pop One", sans-serif !important; }
    .brand .b1 { font-size: clamp(36px, 7.5vw, 76px) !important; }
    .brand .b2 { font-size: clamp(16px, 2.8vw, 28px) !important; }
  `;
  document.head.appendChild(judul);

  drawText = function (text, x, y, size, align, color) {
    ctx.save();
    ctx.font = '800 ' + size + 'px ' + FONT;
    ctx.textAlign = align;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, size / 6);
    ctx.strokeStyle = 'rgba(30,25,55,.75)';      // garis tepi supaya terbaca di latar terang
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  };
})();

/* ---------- Font Fredoka, ukuran tombol seragam, bulan ikut berputar ---------- */
(function () {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap';
  document.head.appendChild(link);
  const FONT = '"Fredoka", "Segoe UI", system-ui, sans-serif';

  const style = document.createElement('style');
  style.textContent = `
    :root { --font: ${FONT}; }
    html body, html body *, html body .brand span { font-family: ${FONT} !important; }
    html body { font-weight: 500; }
    /* semua tombol berdampingan memakai ukuran yang sama */
    html body .btn, html body .btn.btn-play, html body .btn.btn-small {
      font-size: 18px !important; font-weight: 600; line-height: 1.2; padding: 10px 22px; min-height: 46px; }
    html body .menu-buttons .btn { font-size: 20px !important; min-height: 52px; }
    html body .over-buttons .btn, html body .modal-buttons .btn { min-width: 140px; }
    html body #screen-play.is-full .top .btn { font-size: 13px !important; min-height: 30px; padding: 4px 12px; }
    html body .card::after { font-size: 18px; font-weight: 600; }
    html body .pill { font-size: 18px !important; font-weight: 600; }
    html body #screen-play.is-full .pill { font-size: 15px !important; }
    @media (max-width: 520px) {
      html body .btn, html body .btn.btn-play, html body .btn.btn-small { font-size: 15px !important; padding: 8px 14px; min-height: 40px; }
      html body .over-buttons .btn, html body .modal-buttons .btn { min-width: 110px; }
      html body .pill { font-size: 14px !important; }
    }
  `;
  document.head.appendChild(style);

  const text = drawText;                                      // tulisan di dalam game ikut Fredoka
  drawText = function (str, x, y, size, align, color) {
    ctx.save();
    ctx.font = '600 ' + size + 'px ' + FONT;
    ctx.textAlign = align; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, size / 6); ctx.strokeStyle = 'rgba(50,40,90,.65)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.restore();
  };
})();