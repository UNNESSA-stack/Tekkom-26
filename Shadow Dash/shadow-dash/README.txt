Shadow Dash (versi aset ninja baru)

CARA MAIN
  Paling mudah: buka shadow-dash-standalone.html (satu file, semua gambar sudah di dalamnya).
  Atau ekstrak zip lalu buka index.html (jangan dibuka dari dalam zip).

ISI
  boss-sprites.js               - atlas animasi 3 bos (WebP transparan) dipotong dari sprite sheet Anda
  index.html / style.css        - kerangka halaman & tampilan
  game.js                       - logika game + semua efek
  sprite.js                     - atlas sprite (base64) + peta frame
  backgrounds.js                - 3 background, overlay cahaya, varian tanpa matahari/bulan (base64)
  assets/sprites.png            - atlas: ninja (jalan, lari, lompat, kalah), platform, jebakan, dekorasi
  assets/bg_*.jpg, fx_*.png     - background & overlay cahaya
  assets/sumber-aset-asli.jpeg  - gambar aset asli

PEMETAAN ASET
  Background 1/2/3  -> biome Hutan (siang), Kastil (senja), Kota (malam), berganti tiap 1500 poin
  Ninja             -> lari (6 frame), lompat/jatuh, merunduk/mendarat, jalan (layar awal), kalah (5 frame)
  Platform          -> tanah (rumput/batu), blok & tanjakan sebagai rintangan, platform melayang di latar
  Jebakan           -> paku, gergaji, api, lava, bola berduri, mace gantung, batu jatuh, dinding paku
  Dekorasi          -> sakura, bonsai, papan, pagar, lentera, spanduk (latar); peti, tong, batu (rintangan)

EFEK TAMBAHAN
  Background: jendela/lentera berkedip, halo matahari & bulan, kilau air terjun, kabut, berkas cahaya,
              kelopak sakura, bara api, kunang-kunang, bintang jatuh
  Ninja     : bayangan merah saat ngebut, asap & cincin saat lompat ganda, debu & percikan, kilat saat terkena,
              animasi kalah dengan asap dan perlambatan dunia
  Jebakan   : kilau paku, percikan gergaji, api menari + cahaya, gelembung lava, rantai mace berayun,
              penanda & puing batu jatuh
  Dekorasi  : pohon bergoyang, spanduk berkibar, lentera berkedip, kelopak jatuh dari sakura

Kontrol: Spasi/Panah Atas = lompat (tekan lagi = lompat ganda), Panah Bawah = menunduk.
Mobile: ketuk layar atau pakai tombol Jump/Duck.

SENJATA
  Z / L  = Katana   - 4 gerakan bergantian tiap tebasan: tebas depan, tebas belakang, silang (X), putar 360.
                      Damage 4. Isi ulang (cooldown) 3 detik.
  X / J  = Shuriken - lempar lurus, damage 1, isi 5. Tiap peluru terisi ulang dalam 3 detik.
  C / K  = Kunai    - lempar cepat, damage 2, menembus rintangan yang hancur, isi 3 (isi ulang 2,8 dtk)
  Mobile: tombol Slash / Shuriken / Kunai di bawah layar. Bar kecil di tiap slot = progres isi ulang.
  Tinggi lemparan mengikuti posisi ninja: berdiri, menunduk (rendah), atau saat lompat.
  Lava tidak bisa dihancurkan (harus dilompati). Hancurkan rintangan = bonus poin (+5 s/d +25).
  Ketahanan rintangan: paku, peti, tong, bola berduri, batu jatuh = 1; api, mace, puing = 2;
  gergaji, batu, blok, dinding paku = 3.

IKON
  Hati (pixel art) dan perisai dari gambar Anda dipakai sebagai pickup (berputar) dan di HUD.
  Perisai aktif juga muncul berputar kecil di atas kepala ninja.

MUSIK LATAR
  - Lagu: assets/music/bgm.mp3 (potongan 3 lagu pertama dari "8-bit Ninja Game Music" yang Anda lampirkan, 7:49).
  - Mulai saat tombol Start ditekan, loop tanpa jeda (crossfade 3 dtk), memudar lalu BERHENTI saat game over,
    mulai lagi saat main ulang.
  - Tombol musik di pojok kanan bawah layar game, atau tekan M, untuk mute/unmute (tersimpan).
  - Volume turun sebentar saat ninja terkena serangan, lalu naik lagi.
  - Ganti lagu: timpa assets/music/bgm.mp3. Kalau file dihapus, game mencoba YouTube (lewat http/https)
    lalu memakai musik buatan bawaan (koto/taiko/shakuhachi).
  - Catatan: shadow-dash-standalone.html memuat lagu dari assets/music/bgm.mp3, jadi biarkan tetap satu folder dengan assets.


EFEK SUARA, COMBO, KOIN & TOKO (BARU)
  Efek suara 8-bit (sfx.js, dibuat langsung di browser, ikut tombol mute/M): lompat, lompat ganda, mendarat, tebasan
  (beda tiap gerakan), lempar, kena/hancur, tangkis, batu jatuh, terkena serangan, perisai pecah, ambil hati/perisai,
  koin (nadanya naik bila beruntun), combo naik/hilang, peluru habis, game over, toko.

  COMBO: hancurkan rintangan berturut-turut tanpa terkena serangan. Pengali skor: 3 kill = x2, 6 = x3, 9 = x4, 12 = x5.
         Combo hilang bila terkena serangan atau 7 detik tanpa menghancurkan apa pun. Pengali juga menambah koin yang jatuh.

  KOIN: jalur koin (garis, busur, atau tinggi) muncul tiap beberapa detik. Rintangan yang dihancurkan menjatuhkan koin
        yang langsung tertarik ke ninja. Koin tersimpan permanen (localStorage).

  TOKO UPGRADE (tombol "Toko" di layar awal & game over, Esc untuk menutup):
        Katana Kilat   - cooldown -0,4 dtk per level (maks 5)
        Tas Shuriken   - isi +1 per level (maks 5)
        Tas Kunai      - isi +1 per level (maks 5)
        Perisai Tahan  - +3 dtk per level (maks 5)
        Magnet Koin    - tarik koin dari +45 px per level (maks 5)
        Nyawa Ekstra   - +1 nyawa (maks 2 level)


BOS
  Bos muncul di AKHIR setiap biome (tiap 1500 poin). Muncul WARNING!, rintangan biasa berhenti, bos masuk.
  Setelah bos kalah, dunia berpindah ke biome berikutnya dengan fade halus (~3 detik).
    Hutan  -> Stone Golem   (GAMPANG: serangan jarang & lambat, 2 duri)
    Kastil -> Dark Warlord  (SEDANG: lebih cepat, 3 duri)
    Kota   -> Blood Empress (SULIT: paling cepat, 4 duri, hujan tombak, drain)
  Putaran berikutnya semua bos 10% lebih cepat dan HP +50%. Serbuan jarak dekat baru dipakai saat HP bos < 75-80%.
  Bos masuk RAGE saat HP <= 30%. Selama bos, isi ulang senjata ~2x lebih cepat.
  Shuriken/kunai menembak bos & bisa menghancurkan batu/bola darah; katana kena saat bos mendekat dan bisa PARRY peluru.
  Bos kalah = +400 poin, koin, +1 nyawa, slow-motion.
  Uji cepat: index.html#boss0 / #boss1 / #boss2 lalu Start.

TOKO: semua harga mulai dari 100 koin. Teks layar awal & toko berbahasa Inggris.


UPDATE: BOS DENGAN GAMBAR RESOLUSI TINGGI
  boss-sprites.js berisi 16 pose per bos (dipotong dari gambar Hanzo / Alice / Golem), resolusi penuh.
  Gerakan dibuat dari pose lewat keyframe di game.js (objek AN): pose dicampur halus + badan miring/gepeng/melompat,
  jadi satu gambar tetap terlihat hidup. Mau ganti pose? Edit angka pose (0-15) di AN. Mau tambah serangan? Tambah di ATK.
  Kanvas kini mengikuti ukuran layar & DPI (tajam di layar besar / HP).
  Pause: P / Esc / tombol || (otomatis saat tab ditinggal). Layar game over menampilkan statistik.
  Bos pertama punya petunjuk JUMP / DUCK (hanya sekali, tersimpan di localStorage).
