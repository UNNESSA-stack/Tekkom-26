# COSMIC DASH

Endless runner 2D bertema luar angkasa dengan boss battle. Dibuat dengan HTML5, CSS3, JavaScript vanilla, Canvas, Web Audio API, dan LocalStorage. Tanpa framework, tanpa library, tanpa proses build.

## Menjalankan di VS Code (Live Server)

1. Ekstrak `cosmic-dash.zip`.
2. Di VS Code: **File → Open Folder…** lalu pilih folder `cosmic-dash` (folder yang berisi `index.html`).
3. Buka panel **Extensions** (`Ctrl+Shift+X`), cari **Live Server** (Ritwick Dey), klik **Install**.
4. Klik kanan `index.html` → **Open with Live Server** (atau tombol **Go Live** di kanan bawah).
5. Browser terbuka di `http://127.0.0.1:5500`. Klik **PLAY**.

Suara baru aktif setelah klik/tap atau tombol pertama (aturan autoplay browser).

**Main di ponsel:** sambungkan ponsel ke Wi-Fi yang sama, lalu buka `http://<IP-komputer>:5500`. Mode landscape memberi tampilan paling besar.

## Kontrol

| Aksi | Keyboard | Mouse | Sentuh |
|---|---|---|---|
| Lompat (tahan = lebih tinggi) | `Space` / `↑` / `W` | klik kiri | tombol JUMP / tap layar |
| Slide (di udara = turun cepat) | `↓` / `S` | klik kanan | tombol SLIDE |
| Skill | `→` / `D` | klik ikon skill / klik tengah | ikon skill |
| Pause / lanjut | `P` / `Esc` | tombol pause | tombol pause |
| Mute | `M` | tombol speaker | tombol speaker |

## Isi permainan

**Karakter**

| Nama | Harga | Nyawa | Cooldown | Skill |
|---|---|---|---|---|
| NOVA | gratis | 3 | 12 dtk | Cosmic Dash: melesat, kebal, menabrak hancur rintangan; menerjang boss |
| ASTRA | gratis | 4 | 11 dtk | Energy Shield: tahan 1 tabrakan; memantulkan serangan boss |
| ZEN | 250 | 3 | 13 dtk | Magnetic Field: tarik coin & core; tangkap lalu lempar balik proyektil |
| REX | 600 | 3 | 8 dtk | Plasma Blast: hancurkan semua rintangan di depan; damage besar |
| LUNA | 900 | 2 | 11 dtk | Phase Shift: tembus alien, laser, ranjau, energi (batu/puing tetap kena) |

Cooldown mulai dihitung setelah efek skill selesai.

**Power-up:** Coin Magnet, Energy Shield, Speed Boost (jalur warp berisi coin), Double Jump, Invincible.

**Shop:** Hull Plating, Coolant Core, Power Amplifier, Core Cannon, Star Fortune, Starter Shield (sekali pakai), dan 4 trail kosmetik.

**Boss** muncul setiap 1.000 m: VOID TITAN → NEBULA BEAST → GALACTIC OVERLORD (3 fase), lalu berulang dengan HP lebih tinggi dan serangan lebih cepat. Ambil **Energy Core** untuk menembak boss.

**Kesulitan:** kecepatan naik halus dari 360 ke maksimal 760 px/detik; level membuka pola rintangan yang lebih rumit. Jarak antar rintangan dihitung dalam satuan detik, sehingga waktu reaksi tetap adil.

## Mode uji (untuk mencoba fitur dengan cepat)

Tambahkan parameter di URL. Selama mode uji, coin dan rekor **tidak disimpan**.

| URL | Hasil |
|---|---|
| `?start=990` | langsung menuju boss 1 (VOID TITAN) |
| `?start=1990` | boss 2 (NEBULA BEAST) |
| `?start=2990` | boss 3 (GALACTIC OVERLORD) |
| `?char=luna` | paksa karakter (`nova`, `astra`, `zen`, `rex`, `luna`) |
| `?god=1` | kebal |

Gabungkan dengan `&`, contoh: `http://127.0.0.1:5500/?start=2990&char=rex&god=1`

## Struktur folder dan fungsi file

```
cosmic-dash/
├── index.html          Semua layar (menu, karakter, shop, settings, tutorial, HUD, pause, game over)
├── css/style.css       Tampilan, animasi transisi, layout responsif
├── js/
│   ├── effects.js      Fondasi (namespace CD, utilitas), manifest gambar, partikel, shake, parallax
│   ├── audio.js        Musik & SFX synth Web Audio, volume, mute, dukungan file audio
│   ├── characters.js   Data karakter & shop, gambar dan animasi 5 karakter
│   ├── player.js       Fisika, hitbox, nyawa, power-up, mekanik skill
│   ├── obstacles.js    Rintangan, alien, coin, power-up, pola spawn, collision
│   ├── boss.js         3 boss, pola serangan, energy core, desain boss
│   ├── game.js         State machine, game loop (delta time), skor, combo, kesulitan
│   ├── ui.js           Logika menu, HUD, shop, pilih karakter, notifikasi, hasil
│   └── main.js         LocalStorage, mode uji, kontrol input, boot
├── assets/
│   ├── images/         characters, enemies, bosses, backgrounds, obstacles, items, ui
│   ├── audio/          music, sfx
│   └── fonts/          Tektur & Outfit beserta lisensinya
└── README.md
```

Script dimuat berurutan di `index.html`: `effects → audio → characters → player → obstacles → boss → game → ui → main`. Jangan diubah urutannya.

## Daftar aset

### Gambar yang dipakai langsung

| File | Dipakai untuk |
|---|---|
| `ui/logo.svg`, `ui/favicon.svg` | logo menu, ikon tab |
| `items/coin.svg`, `items/energy-core.svg` | coin, core boss |
| `items/powerup-{magnet,shield,boost,doublejump,invincible}.svg` | 5 power-up |
| `obstacles/asteroid-a.svg`, `asteroid-b.svg`, `space-mine.svg`, `floating-debris.svg`, `meteor.svg`, `laser-emitter.svg` | rintangan |
| `backgrounds/planet-ringed.svg`, `planet-moon.svg`, `planet-gas.svg` | planet parallax |

### Sprite sheet (opsional, nonaktif secara default)

Karakter, alien, dan boss digambar serta dianimasikan langsung oleh kode (tajam di resolusi apa pun). File PNG berikut adalah hasil ekspor gambar tersebut, siap dijadikan template untuk artist.

| File | Ukuran frame | Susunan | Titik jangkar |
|---|---|---|---|
| `characters/{nova,astra,zen,rex,luna}-sheet.png` | 160×160 | 8 kolom × 6 baris: idle, run, jump, slide, skill, hurt | kaki di (80, 140) |
| `enemies/{gloop,hopper,ray}-sheet.png` | 128×128 | 8 kolom × 1 baris | (64, 96) |
| `bosses/{void-titan,nebula-beast,galactic-overlord}-sheet.png` | 360×360 | 8 kolom × 1 baris | tengah (180, 180) |

Karakter menghadap **kanan**; alien dan boss menghadap **kiri**.

### Audio

Secara default semua suara disintesis langsung (original, bebas lisensi). File WAV berikut adalah render dari synth yang sama dan siap diganti.

- `audio/music/`: `menu`, `game`, `boss`, `victory`, `gameover`
- `audio/sfx/`: `jump`, `land`, `slide`, `coin`, `powerup`, `skill`, `damage`, `shield`, `hit`, `combo`, `warning`, `boss-appear`, `boss-attack`, `boss-defeat`, `click`, `gameover`

## Cara mengganti aset

### Gambar

- **Cara termudah:** timpa file SVG dengan nama yang sama, lalu refresh.
- **Format lain (PNG/WebP):** ubah path di `CD.ASSET_MANIFEST` (`js/effects.js`). Gunakan gambar persegi.
- **Karakter / alien / boss:** buat sprite sheet sesuai tabel di atas, lalu ganti `null` dengan path-nya:

```js
char_nova: 'assets/images/characters/nova-sheet.png',
```

### Audio

Isi path di `CD.AUDIO_FILES` (`js/audio.js`). Format yang didukung: WAV, MP3, OGG.

```js
music: { menu: 'assets/audio/music/menu.wav', game: 'assets/audio/music/lagu-saya.mp3', ... },
sfx:   { jump: 'assets/audio/sfx/jump.wav', ... },
```

Menimpa file WAV saja **belum cukup**; path-nya harus diisi dulu. File audio eksternal dimuat dengan `fetch`, jadi harus lewat Live Server. Jika gagal dimuat, game otomatis kembali ke synth. Pastikan aset yang kamu tambahkan memang boleh dipakai (cek lisensinya).

### Menambah konten

- Karakter, upgrade, trail: array di `js/characters.js`.
- Pola rintangan baru: `CD.PATTERNS` di `js/obstacles.js`.
- Angka kecepatan dan jarak boss: `CD.CONFIG` di `js/game.js`.

## Data tersimpan

LocalStorage dengan kunci `cosmicDash.save.v1`: coin, high score, jarak terjauh, karakter terbuka dan terpilih, upgrade, item, trail, dan pengaturan suara. Coin disimpan berkala selama bermain. Tombol **Settings → Reset Data** menghapus progres.

Data terikat pada alamat. Jika port Live Server berubah (misalnya 5500 ke 5501) atau game dibuka lewat `file://`, progresnya dianggap terpisah.

## Lisensi aset

- Grafis dan audio: dibuat khusus untuk project ini.
- Font **Tektur** dan **Outfit**: SIL Open Font License (lihat `assets/fonts/*-OFL.txt`).
