# Percival's Odyssey - Endless Runner Medieval

Cara menjalankan: **ekstrak ZIP dulu**, lalu buka `index.html` dari folder hasil ekstrak (jangan dari dalam jendela ZIP).
Font bertema medieval (Cinzel, EB Garamond) dimuat dari Google Fonts, butuh internet; jika offline otomatis pakai font serif cadangan.

## Kontrol (tetap, tidak bisa diganti; juga tertulis di menu Setting)
| Tombol | Fungsi |
|---|---|
| Klik kiri / Spasi / Panah atas / W | Lompat. Tekan lagi di udara = Double Jump (skill, cooldown 2 detik) |
| Klik kanan / F | Serang dengan senjata yang dipakai. Busur: **tahan lalu lepas** |
| S | Slide di tanah, atau turun cepat lalu slide di udara (skill, cooldown 1 detik) |
| E | Parry (skill, cooldown 2 detik) |
| C | Jimat: kebal 1 serangan |
| V | Gelombang Kejut: hancurkan semua rintangan dan bola api di depan (bos tidak terpengaruh) |
| B | Pisau Emas: lempar pisau, 5 damage |
| N | Roti: pulihkan 1 darah |
| Esc | Pause: Lanjutkan atau Kembali ke Menu |
| R | Main lagi saat Game Over |

## Senjata (tab Senjata di Shop)
| Senjata | Harga | Cara kerja |
|---|---|---|
| Pedang | gratis | Proyektil tebasan yang tinggi, 1 damage, cooldown 1,5 detik |
| Busur | 250 | Tahan tombol serang: 1 detik = 2 damage, 2 detik = 3 damage. Tap cepat = 1 damage. Cooldown 2 detik. Anak panah lurus (burung tinggi perlu lompat dulu) |
| Scepter | 400 (angka sementara) | Proyektil sihir 1 damage, cooldown 1,5 detik, 5% peluang memulihkan 1 HP tiap mengenai musuh |

## Shop
| Tab | Item | Harga |
|---|---|---|
| Power Up | Nyawa (HP) level 1-3, +1 HP maksimum tiap level (3 sampai 6) | 100 / 200 / 300 |
| Skill | Slide / Turun Cepat | 150 (angka sementara) |
| Skill | Double Jump | 500 |
| Skill | Parry | 750 |
| Senjata | Busur / Scepter | 250 / 400 |
| Perk | Jimat 60, Pisau Emas 75, Roti 50, Gelombang Kejut 80 (angka sementara) | stok sekali pakai |

## Cooldown
Pedang/Scepter 1,5 detik, Busur 2 detik, slide 1 detik, double jump 2 detik, parry 2 detik (parry berhasil = cooldown langsung ulang), tiap perk 5 detik (dihitung sendiri-sendiri).
Semua angka ada di `CONFIG` pada `script.js`. Sisa cooldown tampil di tombol atas layar.

## Aturan singkat
- Darah awal 3 (maksimum 6). Tabrakan = -1 darah, lalu kebal sebentar. Darah habis = Game Over.
- Musuh biasa 1 darah; musuh elit (berpendar merah, ada bar kecil) 3 darah.
- Kecepatan naik pelan-pelan dari 380 sampai 900 px/detik (`START_SPEED`, `MAX_SPEED`, `SPEED_ACCEL`).
- Burung peralihan (biru, setelah skor 400): pindah jalur atas<->bawah setelah tanda `!`.
- Bos tiap kelipatan skor 10.000, bertahan 2.000 skor, 7 darah, berdiri di kanan layar dan bisa ditembak dari jauh. Menyerang dengan batu/burung acak dan bola api (kebal serangan senjata & Pisau Emas; hancur oleh Gelombang Kejut atau ditangkis Parry). Dikalahkan = +50 coin.
- Coin muncul dalam pola (lurus, lengkung, tinggi, tangga, zigzag).
- Background berganti tiap 1000 skor: kastil, salju, malam, gurun, lalu mengulang. Background **hell** hanya muncul selama bos ada; setelah bos kalah atau pergi, latar kembali ke rangkaian biasa.
- Tulisan credit di atas layar tetap `Created by PCVL ft Claude` dan tidak bisa diganti dari dalam game. Untuk mengubahnya, edit teks di `#credit-text` pada `index.html`.
- Sprite kesatria berupa 7 strip PNG di `images/knight` (lari 6 frame, lompat 5, slide 4, mati 5, serang Pedang 5, Busur 5, Scepter 5). Detail format ada di `ASSETS.md`.
- Perpindahan antar background memakai fade (transisi) mulus; background hell juga muncul dan hilang dengan fade.

## Rintangan
- **Batu** (menggantikan kotak/tong) muncul acak dalam 6 ukuran. Bobot kemunculan dan ukuran diatur di `ROCK_VARIANTS` (`script.js`):
  | Batu | Ukuran tampil | Bobot | Catatan |
  |---|---|---|---|
  | kecil | 48 x 47 | 3 | paling sering, mudah dilompati |
  | pipih | 82 x 57 | 2 | rendah tapi agak panjang |
  | runcing | 69 x 93 | 2 | hitbox menyempit di puncak |
  | besar | 97 x 83 | 2 | |
  | lebar | 112 x 68 | 2 | perlu lompatan yang lebih panjang; jarak ke rintangan berikutnya otomatis ditambah |
  | tinggi | 69 x 109 | 2 | tertinggi; lompatan biasa tetap cukup (puncak lompat sekitar 164 px) |
- **Burung biasa** = gagak gelap bertanduk. **Burung peralihan** = burung biru (pindah jalur setelah tanda `!`). Burung elit = gagak gelap yang lebih besar dan berpendar merah.
- **Efek**: tiap senjata punya efek terbang dan efek benturan sendiri (tebasan biru, anak panah, bola sihir). Musuh yang kalah meledak api; batu pecah berkeping-keping.

## Struktur file
- `index.html` : kerangka halaman (HUD, menu, setting, shop, pause, game over)
- `style.css`  : tampilan (warna dan font tema ada di blok `:root` paling atas)
- `script.js`  : logika game, bernomor dan berkomentar
- `images/`, `audio/` : aset (lihat `ASSETS.md`)

## Uji cepat bos
Saat bermain, buka Console browser (F12) lalu ketik `distance = 9950 * 6`.
Data tersimpan di browser (kunci `knightRunSave`); hapus lewat DevTools > Application > Local Storage.
