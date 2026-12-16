FRAME GOBLIN (hasil pemisahan sprite sheet 06_idle_duduk.png)
=============================================================

Ekstrak zip ini di folder game Anda (sejajar dengan index.html, game.js, style.css)
sehingga terbentuk folder:  images/goblin/

ISI
  goblin01.png ... goblin08.png   8 frame goblin di glider, latar transparan,
                                  sudah menghadap KIRI (arah datangnya rintangan),
                                  semua berukuran sama (87 x 102 px) dan titik tumpunya
                                  (glider) sejajar sehingga animasinya tidak bergeser.
  glider_only.png                 glider tanpa goblin (frame pertama pada sprite sheet),
                                  tidak dipakai di game, disimpan kalau Anda butuh.

CATATAN
-------
- Game sudah memuat gambar goblin yang tersemat di game.js, jadi folder ini OPSIONAL.
  Kalau folder images/goblin/ ada, game memakai frame dari folder (bisa Anda edit);
  kalau tidak ada, memakai gambar tersemat.
- Jumlah frame dideteksi otomatis (goblin01, goblin02, ... berurutan tanpa loncat).
- Kalau Anda mengganti ukuran gambar, sesuaikan birdWidth dan birdHeight di CONFIG game.js.
