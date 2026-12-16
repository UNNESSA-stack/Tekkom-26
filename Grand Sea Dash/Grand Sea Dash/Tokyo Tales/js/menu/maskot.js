//gambar doraemon di main menu
(function () {
  const buttons = document.querySelector('#screen-title .menu-buttons');
  if (!buttons) return;
  const view = document.createElement('canvas');
  view.width = 384; view.height = 416;
  view.style.cssText = 'display:block;align-self:center;flex:none;height:clamp(130px,28vh,260px);aspect-ratio:384/416;margin:4px auto';
  buttons.before(view);
  const g = view.getContext('2d');

  const note = document.createElement('p');               // tampil hanya kalau gambar tidak ditemukan
  note.textContent = 'Maskot belum ditemukan: assets/doraemon-runner.webp';
  const sheet = new Image();
  sheet.onerror = () => { view.replaceWith(note); };
  sheet.src = 'assets/doraemon-runner.webp';

  function frame(ms) {
    requestAnimationFrame(frame);
    if (!sheet.naturalWidth || !view.offsetParent) return;  // belum dimuat / menu tersembunyi
    const time = ms / 1000, cw = sheet.width / 8, ch = sheet.height / 9;
    const [row, count] = time % 6 < 1.6 ? [3, 4] : [0, 6];  // sesekali melambai
    g.clearRect(0, 0, 384, 416);
    g.fillStyle = 'rgba(30,40,70,.22)'; g.beginPath(); g.ellipse(192, 400, 100, 12, 0, 0, Math.PI * 2); g.fill();
    g.drawImage(sheet, (Math.floor(time * 7) % count) * cw, row * ch, cw, ch, 24, 20 + Math.sin(time * 2) * 10, 336, 364);
  }
  requestAnimationFrame(frame);

  const style = document.createElement('style');
  style.textContent = `
    .screen.title { justify-content: flex-start; align-items: center; padding-top: 2vh; gap: 4px; }
    html body .screen.title .menu-buttons { margin-top: 0; width: min(260px, 80vw); gap: 12px; }
  `;
  document.head.appendChild(style);
})();