// Konstanta global game. Ubah di sini kalau mau menyetel ukuran atau nilai dasar.
const CONFIG = {
  TILE: 64,          // ukuran satu petak peta (piksel)
  WIDTH: 960,        // lebar layar logis
  HEIGHT: 540,       // tinggi layar logis
  STEP: 1 / 60,      // langkah waktu tetap untuk update (60 kali per detik)
  DEBUG: false,      // tekan F3 saat bermain untuk menyalakan/mematikan

  // Arena: persegi 20 x 12 petak, titik (0, 0) di tengah
  ARENA: { x: -640, y: -384, w: 1280, h: 768 },

  BOSS_NAME: 'Gromak',            // nama boss (tampil di HUD dan teks)
  BOSS_TITLE: 'sang Minotaur',
  TOTAL_WAVES: 8,        // gelombang terakhir adalah boss
  MAX_UPGRADE_STACK: 5   // satu jenis upgrade maksimal diambil 5 kali
};
