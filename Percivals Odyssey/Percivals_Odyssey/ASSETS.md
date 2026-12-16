# Daftar Aset Percival's Odyssey

Sprite kesatria berupa PNG (strip), dibuat dari 7 sheet gambar yang disediakan. Batu, burung, dan efek senjata/ledakan juga dari gambar yang disediakan. Bola api, pisau emas, dan bos masih berupa SVG sederhana (placeholder) dan bebas diganti.

## Berapa banyak yang perlu disiapkan?
| Kelompok | Jumlah file | Rinci |
|---|---|---|
| Background | 5 | `bg1_kastil`, `bg2_salju`, `bg3_malam`, `bg4_gurun` (berganti tiap 1000 skor, lalu berulang) + `bg_hell` (hanya saat bos ada) |
| Kesatria | 7 strip (35 frame) | lari 6, lompat 5, slide 4, mati 5, serang Pedang 5, Busur 5, Scepter 5. Berkedip saat kena dan lingkaran Parry diatur CSS |
| Musuh | 9 file | 6 jenis batu, burung biasa (strip 5 frame), burung peralihan (strip 5 frame), bola api (SVG) |
| Bos | 1 | `boss_dark_knight.svg` |
| Efek & proyektil | 10 file | tebasan, panah, bola sihir (masing-masing strip terbang + strip benturan), ledakan api, batu pecah, pisau emas (SVG), koin (spritesheet) |
| Audio | lihat bawah | |

## Gambar (`images/`)
| File | Dipakai untuk | Ukuran tampil |
|---|---|---|
| `knight/run.png` | Lari, 6 frame | 162 x 162 per frame |
| `knight/jump.png` | Lompat, 5 frame (dipilih dari kecepatan naik/turun) | 162 x 162 per frame |
| `knight/slide.png` | Slide, 4 frame | 162 x 162 per frame |
| `knight/death.png` | Mati, 5 frame (diputar sekali, berhenti di frame terakhir) | 162 x 162 per frame |
| `knight/attack_sword.png` | Serang Pedang, 5 frame | 162 x 162 per frame |
| `knight/attack_bow.png` | Serang Busur, 5 frame (frame 2-3 = menarik tali, 4-5 = melepas) | 162 x 162 per frame |
| `knight/attack_scepter.png` | Serang Scepter, 5 frame | 162 x 162 per frame |
| `enemy/rock_small.png`, `rock_slab.png`, `rock_spire.png`, `rock_big.png`, `rock_wide.png`, `rock_tall.png` | 6 jenis batu (satu gambar per jenis, latar transparan, dasar batu rata di bawah gambar). `rock_big` juga dipakai batu elit | lihat `ROCK_VARIANTS` |
| `enemy/bird_normal.png` | Burung biasa (gagak gelap), strip 5 frame, kepala di tengah sel, menghadap kiri. Dipakai juga oleh burung elit (diperbesar + pendar merah di CSS) | sel 98 x 132 |
| `enemy/bird_swoop.png` | Burung peralihan (burung biru), strip 5 frame | sel 98 x 132 |
| `enemy/fireball.svg` | Bola api bos | 56 x 56 |
| `boss/boss_dark_knight.svg` | Bos | 150 x 170 |
| `effect/slash_fly.png` (3 frame), `slash_hit.png` (2) | Tebasan Pedang: melesat / buyar saat mengenai | 155 x 168 / 102 x 145 |
| `effect/arrow_fly.png` (2), `arrow_hit.png` (3) | Anak panah Busur: melesat / patah saat mengenai | 108 x 47 / 140 x 124 |
| `effect/magic_fly.png` (3), `magic_hit.png` (3) | Bola sihir Scepter: melesat / meledak saat mengenai (juga percikan Double Jump) | 113 x 68 / 130 x 128 |
| `effect/golden_knife.svg` | Pisau Emas | 60 x 22 |
| `effect/explosion_fire.png` | Ledakan api untuk musuh/bos yang kalah dan kesatria mati (6 frame) | 134 x 135 per frame |
| `effect/explosion_stone.png` | Batu pecah untuk rintangan batu (5 frame) | 122 x 134 per frame |
| `coin/coin.png` | Koin: 5 frame berjajar (total 80 x 16) | 15 x 20 (di-scale 2x) |
| `background/bg1_kastil.jpg` ... `bg4_gurun.jpg`, `bg_hell.jpg` | Latar (3168 x 672: gambar asli + cerminnya, lihat bawah) | layar penuh |
| `background/asli/*.jpg` | Gambar asli (1584 x 672) sebelum dicerminkan, hanya arsip | - |

## Audio (`audio/`)
`jump.wav`, `coin.wav`, `lose.wav`, `explosion.ogg` dari template. Lainnya: `backsound.ogg` (musik latar), `click.wav`, `attack.wav` (Pedang),
`bow.wav` (Busur), `magic.wav` (Scepter), `parry.wav`, `hit.wav`, `hurt.wav`, `heal.wav`, `shield.wav` (Jimat),
`shockwave.wav`, `boss.wav`, `warn.wav` (peringatan burung peralihan).

## Boleh pakai PNG / WebP / JPG?
Boleh. Browser membaca SVG, PNG, WebP, JPG, dan GIF lewat `url(...)` yang sama. Syaratnya, **nama file di kode ikut diganti**:
- Gambar kesatria, musuh, bos, dan efek dipanggil di `style.css` (cari `url('images/...`).
- Daftar background ada di `BACKGROUNDS` dan daftar pemuatan awal di `PRELOAD_IMAGES`, keduanya di `script.js`.
- Tips: ganti nama dengan fitur Find & Replace di VS Code (contoh: `fireball.svg` menjadi `fireball.png`).

Saran format: karakter/musuh/efek = **PNG atau WebP transparan** (latar transparan wajib, agar tidak muncul kotak putih);
background = **JPG atau WebP** (jauh lebih kecil dari PNG).
Gambar karakter sebaiknya menghadap **kanan** (musuh dan bos menghadap **kiri**), dan dibuat 2x ukuran tampil (misal kesatria 220 x 220) agar tajam.

**Hitbox (area tabrakan) diatur di `script.js`, bukan dari gambar** (`HIT_STAND`, `HIT_SLIDE`, `ENEMY_TYPES`, `PROJECTILE_TYPES`).
Jika gambar baru punya proporsi/ruang kosong yang berbeda, sesuaikan angka hitbox itu agar tabrakan terasa adil.

## Background: kenapa gambarnya dicerminkan?
Gambar background bergeser terus ke kiri dan diulang. Gambar biasa tidak menyambung ujung kanan ke ujung kiri, sehingga muncul garis sambungan.
Karena itu file di `images/background/` dibuat dari **gambar asli + salinan cerminnya di sebelah kanan** (lebar 2x). Ujungnya jadi bertemu mulus.
Kalau mau mengganti background: buat gambar baru dengan cara yang sama (tempel gambar asli, lalu tempel versi "Flip Horizontal"-nya di sebelahnya, simpan sebagai satu gambar),
atau pakai gambar yang memang sudah dirancang menyambung (seamless/tileable). Lalu ganti nama file di `BACKGROUNDS` (`script.js`) dan `#bg-hell` (`style.css`).
Rasio gambar sebaiknya lebar (sekitar 2,3:1 seperti aslinya). Tanah tempat kesatria berlari berada sekitar 55 px dari dasar layar (`GROUND` di `CONFIG`).

## Font
Judul memakai **Cinzel Decorative**, tombol dan angka **Cinzel**, teks bacaan **EB Garamond**. Ketiganya dimuat dari Google Fonts (butuh internet).
Tanpa internet, otomatis dipakai font serif bawaan komputer (Palatino/Georgia) sehingga tetap terbaca, hanya kurang bergaya.
Agar font ikut tanpa internet: unduh ketiga font dari fonts.google.com, taruh di folder `fonts/`, lalu tambahkan aturan `@font-face` di bagian atas `style.css`.
Ganti font di blok `:root` (`--font-title`, `--font-ui`, `--font-body`).

## Format strip sprite kesatria
Tiap file di `images/knight/` adalah **satu baris frame berjajar ke kanan** (strip), PNG transparan.
- Setiap frame berukuran **324 x 324 px** (ditampilkan 162 x 162 px, jadi tajam di layar HiDPI). Contoh: `run.png` = 6 frame = 1944 x 324 px.
- Kesatria menghadap **kanan**, berada di **tengah** sel, dengan **telapak kaki sekitar 12 px dari tepi bawah** sel. Tinggi kesatria berdiri sekitar 224 px (pada sel 324).
  Semua frame memakai skala yang sama agar ukuran tidak berubah-ubah saat animasi berganti.
- Jumlah frame tiap strip dicatat di `SPRITE_FRAMES` pada `script.js`. Jika jumlah frame berubah, ubah angkanya di situ.
- Ukuran tampil diatur `SPRITE_SIZE` di `CONFIG` (`script.js`). Area tabrakan kesatria tetap kotak 110 x 110 (`HIT_STAND`, `HIT_SLIDE`) dan tidak ikut berubah.
- Mengganti sprite: buat strip baru dengan format yang sama dan timpa file berikutnya. Kalau sheet-nya masih berupa gambar terpisah-pisah, kirim saja dan bisa dirapikan menjadi strip.

## Format strip burung dan efek
Sama seperti strip kesatria: satu baris frame berjajar ke kanan, PNG transparan, ukuran tiap frame sama.
- **Burung** (`bird_*.png`): sel 196 x 264 px (tampil 98 x 132), 5 frame. **Ujung paruh berada di kiri**, dan tinggi kepala di dalam sel selalu sama di semua frame (hanya sayap yang bergerak).
  Posisi kepala dipakai untuk menyesuaikan tinggi hitbox (`yShift` dan `hit` di `ENEMY_TYPES`).
- **Efek terbang** (`*_fly.png`): bagian **depan** proyektil berada di sisi kanan sel (posisinya dicatat di `ax` pada `PROJECTILE_TYPES`).
- **Efek benturan dan ledakan** (`*_hit.png`, `explosion_*.png`): pusat efek di tengah sel (dicatat di `FX_DEFS`). Dimainkan sekali lalu hilang.
- Jumlah frame dan ukuran tiap efek tercatat di `PROJECTILE_TYPES` dan `FX_DEFS` (`script.js`); jika gambar diganti dengan jumlah frame lain, ubah angkanya di sana dan di `@keyframes fx2/fx3/fx5/fx6` yang sesuai (`style.css`).
- **Batu** (`rock_*.png`): satu gambar utuh per jenis, dasar batu menempel di tepi bawah gambar.
