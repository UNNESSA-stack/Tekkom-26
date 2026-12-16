/* storage.js — simpan/baca data (rekor, karakter, pengaturan) di localStorage */
window.Store = {
  /* Membaca nilai dari localStorage dengan awalan gsd_ dan fallback jika kosong/gagal */
  get(key, fallback) {
    try {
      const v = localStorage.getItem('gsd_' + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) {
      return fallback;
    }
  },

  /* Menyimpan nilai ke localStorage dengan awalan gsd_ */
  set(key, value) {
    try {
      localStorage.setItem('gsd_' + key, JSON.stringify(value));
    } catch (e) {
      // Abaikan error penyimpanan (misalnya kuota penuh atau mode privat)
    }
  }
};