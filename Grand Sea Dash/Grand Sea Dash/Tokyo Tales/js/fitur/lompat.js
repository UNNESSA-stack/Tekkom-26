/* fitur/lompat.js — lompat 2 kali & tanpa pilih karakter */
/* Tanpa pilih karakter dan lompat 2 kali */
(function () {
  settings.character = 'auto';
  document.querySelectorAll('[data-go="characters"]').forEach(el => el.remove());

  const dino = GAMES.find(g => g.id === 'dino');
  if (dino) {
    dino.onInput = function (action) {
      if (action === 'DOWN') return;                       // nunduk dihapus
      if (this.height === 0) this.jumps = 0;
      if (this.jumps >= 2) return;
      this.jumps++;
      this.velocityY = DINO.JUMP_SPEED * (this.jumps === 2 ? 0.85 : 1);
      sfx('jump');
    };
    dino.onRelease = function () {};
    dino.touch = [{ label: '⬆ Lompat', action: 'ACTION', side: 'right' }];
    const text = {
      controls: 'Lompat: Spasi / ↑ / klik · tekan lagi di udara = lompat kedua',
    };
    for (const [key, value] of Object.entries(text)) {     // ganti juga teks menu yang sudah tampil
      document.querySelectorAll('#select-grid *, #howto-list *').forEach(el => {
        if (!el.children.length && el.textContent === dino[key]) el.textContent = value;
      });
      dino[key] = value;
    }
    dino.rules = ['Lompat: Spasi / ↑ / klik.', 'Tekan sekali lagi di udara untuk lompat kedua.'];
  }

})();