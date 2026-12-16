# Mahesa VS Dosen (UNNES Edition)

**Game endless runner 2D semi-pixel berbasis HTML5 Canvas dan JavaScript murni (tanpa library dan tanpa framework).**
Pemain mengendalikan seorang mahasiswa UNNES yang berlari menuju gelar Sarjana sambil menghindari rintangan kampus
dan menghadapi dosen penguji, yaitu **Prof. Damar**.

Dokumen ini disusun untuk menjelaskan keseluruhan game, mulai dari tujuan, cara menjalankan, mekanisme permainan,
proses pembuatan, struktur kode, hingga pengujian, agar dosen penilai dapat menilai karya ini secara menyeluruh.

---

## 1. Ringkasan Game

| Item | Keterangan |
|---|---|
| Judul | Mahesa VS Dosen (Campus Endless Runner) |
| Genre | Endless runner 2D (side scrolling) |
| Teknologi | HTML5 Canvas, JavaScript (ES6), CSS3, Web Audio, LocalStorage |
| Platform | Browser desktop dan HP (Chrome, Edge, Firefox, Safari) |
| Resolusi logis | 1280 x 720 piksel (otomatis menyesuaikan ukuran layar, termasuk layar retina) |
| Tema | Kehidupan kampus Universitas Negeri Semarang (UNNES) |
| Tujuan | Berlari sejauh mungkin, 500 m = 1 semester, 8 semester (4000 m) = lulus Sarjana |

### Karakter yang dapat dimainkan

| Nama | Harga di Shop | Keterangan |
|---|---|---|
| **Arka** | Gratis | Karakter utama, sudah dimiliki sejak awal |
| **Zia** | 150 koin | Mahasiswi organisasi |
| **Devan** | 250 koin | Anak kos yang santai |
| **Keysa** | 450 koin | Mahasiswi berambut pirang |
| **Prof. Damar** | - | Dosen penguji (boss), bukan karakter pemain |

Setiap karakter memiliki set gambar sendiri: lari, lompat, meluncur (slide), terluka, naik Shuttle, dan naik pesawat.

---

## 2. Cara Menjalankan

1. Ekstrak file ZIP.
2. **Cara termudah:** klik dua kali `index.html` lalu buka dengan Chrome, Edge, atau Firefox.
3. **Cara yang disarankan:** buka folder di Visual Studio Code, pasang ekstensi *Live Server*, lalu pilih *Open with Live Server*.
   Dengan server, efek suara memakai Web Audio sehingga tanpa jeda. Jika dibuka langsung dari file, game otomatis memakai HTMLAudio.
4. **Di HP:** jalankan Live Server di laptop, lalu buka `http://IP-LAPTOP:5500` dari HP yang terhubung ke Wi-Fi yang sama.

Catatan: browser memblokir suara sebelum ada interaksi pengguna. Backsound dicoba diputar sejak layar poster (ikon tab browser memakai gambar judul game)
dan akan langsung berbunyi pada klik, sentuhan, atau tombol pertama.

---

## 3. Kontrol

| Aksi | Keyboard | Mouse / Sentuh |
|---|---|---|
| Lompat | Spasi / W / Panah Atas (tahan = lebih tinggi) | Klik / tap |
| Double jump | Tekan lompat lagi di udara | Tap lagi |
| Slide (meluncur) | S / Panah Bawah | Swipe ke bawah |
| Panggil Shuttle | Q / Shift | Tap ikon kunci di layar |
| Pesawat | Tahan Spasi / W / Atas = naik, S / Bawah = menukik | Tahan layar = naik, swipe bawah = turun |
| Jatuh cepat | Slide saat di udara | Swipe bawah saat di udara |
| Pause | P atau Esc | Tombol pause |
| Mute / Layar penuh | M / F | Tombol di layar |
| Ulangi / Ke menu (saat game over) | R / Q | Tombol di layar |
| Debug (hitbox dan FPS) | F3 | - |

---

## 4. Alur Permainan

1. **Layar poster.** Poster game tampil langsung, backsound mulai diputar, dan tombol **PLAY** muncul setelah semua aset termuat.
2. **Menu utama.** Menampilkan karakter terpilih, koin, serta tombol Play, Settings, Challenges (tantangan harian), Stats, Shop, dan Tutorial.
   Warna langit pada menu mengikuti jam perangkat (pagi, siang, sore, malam).
3. **Hitung mundur** 3-2-1, kemudian permainan berjalan.
4. **Game over** terjadi ketika karakter menabrak rintangan tanpa perlindungan. Layar hasil menampilkan jarak, koin, rekor, dan tombol
   Retry, Shop, serta Menu.
5. **Lulus Sarjana** jika pemain mencapai semester ke-8 (4000 m).

---

## 5. Mekanisme Permainan

### 5.1 Kecepatan dan skor
Kecepatan lari bertambah seiring jarak sesuai rumus:

```
v = V_BASE + min( floor(Skor / 100) * V_STEP , V_BONUS_MAX )
```

Satuan v adalah piksel per frame pada 60 FPS. Nilai awal 9,2 px/frame, bertambah 0,20 tiap kelipatan 100 m, dan dibatasi
tambahan maksimum 8,0. Skor adalah jarak tempuh dalam meter (1 m = 40 piksel dunia). Setiap 500 m, indikator **semester** naik satu tingkat.

### 5.2 Gerakan karakter
Karakter dikendalikan oleh *state machine* dengan keadaan `RUN`, `AIR`, `SLIDE`, dan `HURT`.

- **Lompat variabel:** sekali tap menghasilkan lompatan pendek (sekitar 165 px), menahan tombol menghasilkan lompatan lebih tinggi (sekitar 210 px).
- **Double jump:** lompatan kedua di udara disertai animasi putaran.
- **Jump buffer:** tombol lompat yang ditekan sesaat sebelum mendarat tetap diterima (0,12 detik), sehingga kontrol terasa responsif.
- **Slide:** sekali tekan meluncur 0,5 detik, ditahan hingga 1,1 detik. Digunakan untuk melewati rintangan gantung.
- **Fast fall:** menekan arah bawah di udara membuat karakter jatuh lebih cepat.
- **Hitbox** dibuat lebih kecil daripada gambar agar tabrakan terasa lebih sesuai.

### 5.3 Rintangan
| Rintangan | Cara menghadapi |
|---|---|
| Kucing FT, kardus, peti, pembatas jalan, kerucut, monyet FT duduk | Lompat |
| Monyet FT berlari (datang dengan kecepatan tambahan) | Lompat |
| Monyet FT bergelantung | Slide (tidak bisa dilompati) |
| Deretan rapat 3-5 rintangan | Double jump |

Pola rintangan dibuat otomatis dari fisika lompat (jangkauan udara dihitung dari `JUMP_V` dan `GRAVITY`), sehingga susunan rintangan
selalu mungkin dilewati. Tingkat kesulitan naik pada 80, 250, dan 500 m (`TIER_SCORES`): rintangan makin rapat dan makin bervariasi.

### 5.4 Koin
Koin tersusun melengkung di atas rintangan sehingga pemain diarahkan untuk melompat. Koin yang diambil berturut-turut menghasilkan nada yang
makin tinggi. Koin disimpan di LocalStorage dan dipakai untuk membeli karakter serta peningkatan di Shop.

### 5.5 Power-up
| Power-up | Efek | Durasi |
|---|---|---|
| **Helm** | Perisai, menyerap 1 tabrakan | Sampai terpakai |
| **Kopi** | Magnet, menarik koin di sekitar | 6 detik |
| **Kunci** | Disimpan lalu dipakai memanggil **Shuttle UNNES** | Shuttle 12 detik |
| **Pulpen Laser** | Menembak rintangan di depan secara otomatis (auto-aim) | 8 detik |

Pulpen Laser memiliki penghitung waktu di layar dan tidak tampil di dekat karakter. Setiap rintangan yang hancur memberi 1 koin bonus.

### 5.6 Shuttle UNNES
Shuttle menahan **3 tabrakan** (jumlah yang sama dengan hati pesawat). Tabrakan pertama dan kedua hanya merusak dan membuat shuttle berasap
(roda tetap berputar), tabrakan ketiga menghancurkan shuttle tetapi pemain selamat. Saat naik Shuttle pemain tetap dapat double jump dan slide.

### 5.7 Pesawat Eduwisata
Ramp pesawat muncul setiap 1500 m. Pesawat terbang selama 18 detik, memiliki **3 hati**, dan pemain harus menghindari awan petir, elang,
serta drone sambil mengambil formasi koin. **Drone menembakkan peluru laser satu per satu:** moncong drone menyala sebentar, lalu satu peluru merah meluncur ke arah posisi pesawat; rentetan terdiri dari 3 tembakan berjeda sekitar 0,5 detik, kemudian drone berhenti sejenak. Pesawat harus berpindah ketinggian untuk menghindari tiap peluru; perisai menyerap satu tembakan. Penerbangan yang selesai memberi bonus koin.

### 5.8 Boss: Prof. Damar
Prof. Damar muncul berkala berdasarkan **waktu lari** (jeda 65 detik), bukan jarak, agar tempo tetap seimbang ketika kecepatan meningkat.

1. Sirine berbunyi, layar meredup, Prof. Damar masuk dari kanan, kamera zoom-in 120%, musik berganti ke musik boss.
2. Prof. Damar melempar **Tugas Dadakan** (di tanah, hindari dengan Lompat) dan **Berkas Revisi** (setinggi kepala, hindari dengan Slide).
3. **Flashdisk** muncul di jalur lari. Jika diambil, flashdisk otomatis dilempar balik ke Prof. Damar (*counter attack*).
4. Setelah HP boss habis, Prof. Damar kalah, pemain mendapat koin bonus, dan kamera serta musik kembali normal.

**Kesulitan boss meningkat di setiap pertemuan** (fungsi `Boss.diff()`):

| Aspek | Perubahan tiap pertemuan |
|---|---|
| HP boss | +1 (maksimum 10) |
| Jeda lemparan | Makin singkat (minimal 0,8 detik) |
| Kecepatan proyektil | Bertambah (maksimal +200) |
| Pola serangan | Lemparan beruntun, lalu tiga sekaligus mulai pertemuan ke-3 |
| Flashdisk | Makin sering berada di udara (perlu lompat) |
| Gerakan boss | Mulai bergoyang sejak pertemuan ke-2 |
| Kecepatan lari | Naik 30 px/detik (maksimum 780) |
| Hadiah koin | Bertambah 10 koin |

### 5.9 Langit dan waktu
Langit berganti **pagi, siang, sore, dan malam**. Di dalam game satu fase berlangsung tiap 500 m, di menu mengikuti jam perangkat.
Pada malam hari, **bulan dan bintang digambar pada lapisan yang sama dengan awan** sehingga bergeser bersama (parallax 0,2x).
Pewarnaan memakai lapisan transparan biasa tanpa *blend mode* agar ringan.

### 5.10 Shop, Tantangan Harian, dan Statistik
- **Shop:** membeli karakter dan meningkatkan level durasi Magnet, Shuttle, Pesawat, dan Pulpen (level 1-5; biaya 120, 200, 320, 480 koin).
- **Tantangan harian:** 3 tantangan baru setiap hari (mudah, sedang, sulit) yang dipilih dari tanggal perangkat menggunakan pembangkit angka acak
  berbenih (*seeded random*), sehingga setiap pemain mendapat tantangan yang sama pada hari yang sama. Hadiah berupa koin.
- **Statistik:** jumlah permainan, total jarak, total koin, boss dikalahkan, dan lainnya.
- **Settings:** musik, efek suara, getar layar, petunjuk, layar penuh, dan reset data.
- Seluruh data tersimpan di **LocalStorage** (kunci `kampusRush.v1`). Data lama otomatis dimigrasi ke nama karakter yang baru.

### 5.11 Audio
- Musik latar: `bgm_home` (poster dan menu), `bgm_normal` (permainan), `bgm_boss` (melawan Prof. Damar), dengan perpindahan halus (*crossfade*).
- Efek suara: lompat, double jump, mendarat, slide, koin, power-up, tabrakan, shuttle, pesawat, lemparan, peringatan, kemenangan, dan kekalahan.
- Musik mengecil saat pause atau game over.

---

## 6. Proses Pembuatan

Game dikembangkan secara bertahap dalam beberapa *sprint*:

| Sprint | Fokus |
|---|---|
| 1 | Mesin game (*game loop*), kontrol, fisika lompat dan slide, parallax 4 lapis |
| 2 | Rintangan, pola otomatis, koin, skor, tingkat kesulitan |
| 3 | Power-up, Shuttle UNNES, Pesawat Eduwisata |
| 4 | Boss dosen, flashdisk counter attack, Shop |
| 5 | Antarmuka baru (poster, menu, pengaturan), 4 karakter, Pulpen Laser, tantangan harian, statistik |
| 6 | Perbaikan: backsound sejak poster, poster baru, suara kalah baru, bulan dan bintang ikut parallax, pengubahan nama karakter, optimasi performa, penyeragaman gaya penulisan kode |

Langkah teknis yang diterapkan:

1. **Perancangan.** Menentukan tema, tujuan, rumus kecepatan, dan alur layar.
2. **Aset.** Gambar karakter, rintangan, latar, dan ikon dibuat dalam gaya pixel art, kemudian dipotong, dibersihkan latarnya, dan diberi nama
   sesuai konvensi `<karakter>_<aksi>_<nomor>` (misalnya `arka_run_0`). Daftar seluruh gambar dicatat pada `js/manifest.js`.
3. **Mesin game.** Satu *game loop* berbasis `requestAnimationFrame` dengan langkah waktu (*delta time*) sehingga kecepatan sama di semua perangkat.
4. **Antarmuka.** Seluruh tombol dan panel digambar langsung pada canvas. Posisi tombol dicatat setiap frame untuk deteksi klik dan sentuhan.
5. **Pengujian.** Diuji berulang pada browser dengan skenario otomatis (layar poster, menu, shop, bermain, boss, shuttle, malam hari, game over)
   dan diperiksa tidak ada galat JavaScript serta kecepatan sekitar 60 FPS.

### Optimasi performa
- Setiap lapisan latar digambar ulang **sekali** ke canvas luar layar (*offscreen*), sehingga tiap frame hanya `drawImage` satu banding satu.
- Bintang dan bulan dibuat sekali pada canvas tersendiri, bukan digambar ulang tiap frame.
- Pewarnaan siang, sore, dan malam memakai lapisan transparan biasa, bukan *blend mode* `color` atau `multiply` yang berat pada sebagian browser.
- Objek (partikel, peluru, rintangan) yang keluar layar langsung dibuang.

---

## 7. Struktur Proyek

```
kampus-rush/
|- index.html
|- README.md
|- css/style.css
|- assets/
|   |- sprites/   gambar karakter, rintangan, item, efek (PNG)
|   |- images/    latar (langit, gedung, pohon, jalan) dan poster.jpg
|   `- audio/     musik latar dan efek suara
`- js/
    |- manifest.js    daftar sprite dan latar (dibuat otomatis)
    |- config.js      konstanta game dan penyimpanan LocalStorage (Store)
    |- chars.js       data dan pemilihan karakter
    |- missions.js    tantangan harian dan statistik
    |- assets.js      pemuat gambar dan fungsi menggambar sprite
    |- audio.js       efek suara dan musik (Sound)
    |- input.js       keyboard, mouse, sentuhan, swipe
    |- particles.js   debu, ledakan, kilau koin, teks melayang
    |- player.js      state machine karakter
    |- world.js       parallax 4 lapis, siklus waktu, bulan dan bintang
    |- obstacle.js    pola rintangan, koin, hitbox, tabrakan
    |- powerup.js     helm, magnet, kunci, Shuttle
    |- plane.js       Pesawat Eduwisata dan rintangan langit
    |- boss.js        Prof. Damar, proyektil, flashdisk
    |- gun.js         Pulpen Laser (tembak otomatis)
    |- procart.js     ikon yang digambar lewat kode
    |- ui.js          komponen antarmuka, HUD, pause, game over
    |- ui_screens.js  poster, menu, settings, tantangan, stats, shop, tutorial
    `- main.js        game loop, state machine, input ke game, boot
```

### Gaya penulisan kode
Penulisan kode dan komentar mengikuti contoh dari dosen: indentasi 4 spasi, fungsi sederhana bergaya prosedural,
pembagian bagian dengan banner `///////` beserta penutup `END`, dan komentar singkat berbahasa Indonesia.

### Urutan pemuatan skrip
Skrip dimuat berurutan dari `index.html` tanpa ES module sehingga game dapat dibuka langsung dari file (`file://`).

---

## 8. Pengaturan Cepat (js/config.js)

| Konstanta | Fungsi |
|---|---|
| `V_BASE`, `V_STEP`, `V_BONUS_MAX` | Kecepatan lari |
| `JUMP_V`, `JUMP_MIN_H`, `DOUBLE_JUMP_V`, `GRAVITY` | Tinggi dan rasa lompat |
| `SLIDE_MIN`, `SLIDE_MAX` | Lama meluncur |
| `TIER_SCORES` | Batas skor naik tingkat kesulitan |
| `MAGNET_TIME`, `SHUTTLE_TIME`, `PLANE_TIME`, `GUN_TIME` | Durasi power-up |
| `SHUTTLE_HP`, `PLANE_HP` | Daya tahan kendaraan |
| `BOSS_HP`, `BOSS_SPEED`, `BOSS_GAP_SECONDS`, `BOSS_REWARD` | Pengaturan boss |
| `UPGRADE_COST`, `CHARS` | Harga Shop dan daftar karakter |

---

## 9. Kredit dan Catatan

- Seluruh gambar, musik, dan efek suara merupakan aset yang disiapkan khusus untuk tugas ini. Aset diperoleh melalui situs *OpenGameArt* serta
  beberapa di antaranya dibuat dan diolah menggunakan AI generatif oleh pengembang.
- Kode program ditulis dalam JavaScript murni tanpa pustaka luar. Font yang digunakan adalah *Press Start 2P*, tersimpan di folder aset.
- Pengembangan dilakukan oleh pengembang (Rega) sebagai perancang konsep & pengambil keputusan, dibantu oleh Claude (Anthropic)
  sebagai asisten pemrograman utama, Antigravity (Google) sebagai asisten pemrograman pendukung, dan Gemini (Google) dengan teknologi
  pembuatan gambar Nano Banana 2 & Nano Banana 3 untuk asset gambar. 
