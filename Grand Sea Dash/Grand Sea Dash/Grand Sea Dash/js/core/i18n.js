/* i18n.js — terjemahan. Kamus ada di js/lang/id.js dan en.js.
 * Pakai: elemen HTML dengan data-i18n="kunci", atau I18n.t('kunci')
 */
window.I18n = {
  dict: {},
  lang: 'id',
  onChange: null,

  /* Mengambil teks terjemahan berdasarkan kunci, dengan fallback ke bahasa Inggris lalu kunci asli */
  t(key) {
    return (this.dict[this.lang] || {})[key] || (this.dict.en || {})[key] || key;
  },

  /* Mengganti bahasa aktif dan memperbarui elemen ber-atribut data-i18n serta judul halaman */
  set(lang) {
    this.lang = lang;
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = this.t(el.dataset.i18n);
    });

    document.title = this.t('title.full');

    if (this.onChange) {
      this.onChange();
    }
  }
};