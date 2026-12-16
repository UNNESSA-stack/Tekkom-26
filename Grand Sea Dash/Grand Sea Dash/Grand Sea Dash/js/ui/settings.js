/* settings.js — pengaturan suara, layar penuh, bahasa (tersimpan di Store). */
window.SettingsUI = {
  data: {
    sound: true,
    fullscreen: true,
    lang: 'id'
  },

  /* Memuat pengaturan tersimpan, menerapkan audio/bahasa, dan memasang event listener tombol */
  init() {
    this.data = Object.assign(this.data, Store.get('settings', {}));
    Sound.setEnabled(this.data.sound);
    I18n.set(this.data.lang);

    document.getElementById('sound-btn').onclick = () => {
      this.data.sound = !this.data.sound;
      Sound.setEnabled(this.data.sound);
      this.save();
      this.render();
      Sound.sfx('click');
    };

    document.getElementById('fullscreen-btn').onclick = () => {
      this.data.fullscreen = !this.data.fullscreen;
      this.save();
      this.render();
      Sound.sfx('click');
    };

    document.querySelectorAll('[data-lang]').forEach(b => {
      b.onclick = () => {
        this.data.lang = b.dataset.lang;
        I18n.set(this.data.lang);
        this.save();
        Sound.sfx('click');
      };
    });

    this.render();
  },

  /* Menyimpan konfigurasi pengaturan ke Store */
  save() {
    Store.set('settings', this.data);
  },

  /* Memperbarui label tombol & status aktif bahasa (dipanggil juga saat bahasa berganti) */
  render() {
    const t = on => I18n.t(on ? 'settings.on' : 'settings.off');

    document.getElementById('sound-btn').textContent = t(this.data.sound);
    // Ikon layar penuh (⛶), bukan ikon speaker
    document.getElementById('fullscreen-btn').textContent =
      I18n.t(this.data.fullscreen ? 'settings.fs.on' : 'settings.fs.off');

    document.querySelectorAll('[data-lang]').forEach(b => {
      b.classList.toggle('active', b.dataset.lang === this.data.lang);
    });
  }
};