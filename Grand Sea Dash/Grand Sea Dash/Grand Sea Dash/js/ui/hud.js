/* hud.js — skor, nyawa, Berry, dan tombol skill di layar bermain. */
window.HUD = {
  $: id => document.getElementById(id),

  /* Memperbarui tampilan skor */
  setScore(n) {
    this.$('score').textContent = n;
  },

  /* Memperbarui tampilan jumlah Berry */
  setBerries(n) {
    this.$('berries').textContent = n;
  },

  /* Memperbarui indikator nyawa (hati penuh atau patah saat habis) */
  setLives(n) {
    this.$('lives').textContent = n > 0 ? '❤️'.repeat(n) : '💔';
  },

  /* Memperbarui progres cooldown skill (0..1, dengan 1 = siap digunakan) */
  setSkill(ratio) {
    const b = this.$('skill-btn');
    b.style.setProperty('--p', ratio);
    b.classList.toggle('ready', ratio >= 1);
  },

  /* Memperbarui label nama skill sesuai karakter aktif dan bahasa terpilih */
  refreshSkillName() {
    this.$('skill-name').textContent = '✨ ' + I18n.t('char.' + CharUI.selected() + '.skill');
  }
};