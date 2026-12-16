/* menu/cara-main.js — halaman Cara Main bernomor */
/* cara-main.js — halaman Cara Main bernomor. Muat PALING AKHIR */
(function () {
  const guide = [
    ['Alley Dash', [
      'Tekan <b>Spasi</b>, <b>↑</b>, klik, atau tombol <b>Lompat</b> untuk melompat.',
      'Tekan sekali lagi di udara untuk <b>lompat kedua</b>.',
      '<b>Lompati semua rintangan</b>, termasuk bendera ikan.',
      'Kumpulkan <b>dorayaki</b> sambil berlari sejauh mungkin.',
    ]],
    ['Bamboo Flight', [
      'Tekan <b>Spasi</b>, <b>↑</b>, klik, atau tombol <b>Terbang</b> untuk naik.',
      'Lepaskan sebentar, tokohmu akan <b>turun sendiri</b>.',
      'Lewati celah dan <b>jangan sentuh bambu, tanah, atau langit</b>.',
      'Ambil <b>dorayaki</b> yang ada di jalur terbang.',
    ]],
    ['Aturan umum', [
      'Kamu punya <b>3 nyawa</b>. Kalau habis, permainan selesai.',
      'Setelah terkena rintangan, tokoh <b>berkedip dan kebal sebentar</b>.',
      'Tekan <b>P</b> atau tombol <b>Jeda</b> untuk berhenti sejenak.',
    ]],
  ];

  const old = document.getElementById('howto-list');
  const box = document.createElement('div');
  box.className = 'howto-new';
  box.innerHTML = guide.map(([title, steps]) =>
    `<div class="panel"><h3>${title}</h3><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol></div>`).join('');
  old.after(box);
  old.hidden = true;

  // Daftar peraturan sebelum main ikut bernomor, dengan kata penting ditebalkan
  const list = document.getElementById('rules-list');
  const bold = () => list.querySelectorAll('li').forEach(li => {
    li.innerHTML = li.textContent.replace(/(Spasi|↑|klik|lompat kedua|Jangan sentuh)/gi, '<b>$1</b>');
  });
  new MutationObserver(bold).observe(list, { childList: true });

  const style = document.createElement('style');
  style.textContent = `
    .howto-new { display: flex; flex-direction: column; gap: 14px; }
    .howto-new .panel { padding: 16px 22px; }
    .howto-new h3 { margin: 0 0 8px; font-size: 21px; font-weight: 600; color: #ffe3a8; }
    .howto-new ol, #rules-list { list-style: decimal; margin: 0; padding-left: 24px; }
    .howto-new li, #rules-list li { font-size: 17px; line-height: 1.5; margin-bottom: 6px; padding-left: 4px; }
    html body .howto-new b, html body #rules-list b { font-weight: 700; color: #ffd6ea; }
  `;
  document.head.appendChild(style);
})();