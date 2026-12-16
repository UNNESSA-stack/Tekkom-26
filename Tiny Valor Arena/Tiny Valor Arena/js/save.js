// Skor tertinggi disimpan di localStorage (tersimpan di browser walau halaman ditutup).
const Save = {
  best: { score: 0, wave: 0 },

  load() {
    try {
      const raw = localStorage.getItem('tinyValorBest');
      if (raw) this.best = JSON.parse(raw);
    } catch (e) { /* localStorage tidak tersedia: abaikan */ }
  },

  // Perbarui rekor jika skor/gelombang kali ini lebih tinggi. Mengembalikan true jika skor rekor baru.
  update(score, wave) {
    let newRecord = false;
    if (score > this.best.score) { this.best.score = score; newRecord = true; }
    if (wave > this.best.wave) this.best.wave = wave;
    try {
      localStorage.setItem('tinyValorBest', JSON.stringify(this.best));
    } catch (e) { /* abaikan */ }
    return newRecord;
  }
};
