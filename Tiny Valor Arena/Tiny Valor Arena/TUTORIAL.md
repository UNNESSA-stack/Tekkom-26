# Tutorial memasang dan menjalankan Tiny Valor: Arena

Game ini berjalan di browser. Tidak ada instalasi, tidak ada build, dan tidak butuh internet.

## 1. Cara tercepat (tanpa memasang apa pun)
1. Ekstrak `tiny-valor-arena.zip` ke folder biasa (misal `Documents\tiny-valor`). Jangan jalankan dari dalam zip.
2. Buka folder `tiny-valor`, klik dua kali **`index.html`**.
3. Game terbuka di browser (disarankan Chrome atau Edge). Tekan **Enter** untuk mulai.

Kontrol (keyboard dan mouse bisa dipakai bersamaan):
| Aksi | Keyboard | Mouse |
|---|---|---|
| Gerak | WASD atau panah | - |
| Tebas | J atau Spasi | Klik kiri (menebas ke arah kursor) |
| Menghindar (guling, kebal sesaat) | K atau Shift | Klik kanan (ke arah tombol gerak, atau ke kursor jika tidak menekan arah) |
| Jeda | Esc atau P | - |
| Suara | M | tombol "Suara" di menu |
| Cara bermain | H (di menu) | tombol "Cara Bermain" |
| Mode debug | F3 | - |

Semua tombol di layar (menu, jeda, kartu upgrade, layar menang/kalah) bisa diklik.

## 2. Cara untuk mengedit kode (disarankan)
1. Pasang **VS Code**: https://code.visualstudio.com
2. Buka VS Code, pilih **File > Open Folder**, pilih folder `tiny-valor`.
3. Pasang ekstensi **Live Server** (ikon Extensions di kiri, cari "Live Server", klik Install).
4. Klik kanan `index.html`, pilih **Open with Live Server**. Halaman otomatis refresh tiap file disimpan.

Alternatif tanpa ekstensi, lewat terminal di folder proyek:
```
python -m http.server 8000
```
lalu buka `http://localhost:8000` di browser. (Di Windows, jika `python` tidak dikenali, coba `py -m http.server 8000`.)

## 3. Kalau ada masalah
| Gejala | Penyebab dan solusi |
|---|---|
| Layar hanya "Memuat..." atau "Gagal memuat" | Gambar tidak ditemukan. Pastikan folder `assets` ada di samping `index.html` dan zip sudah diekstrak penuh. |
| Tulisan terlihat seperti font biasa, bukan piksel | File `assets/fonts/PixelifySans.ttf` gagal dimuat (browser tertentu membatasi font dari `file://`). Game tetap jalan dengan font cadangan. Buka lewat Live Server/server lokal (bagian 2) agar font piksel muncul. |
| Tidak ada suara | Browser baru mengizinkan suara setelah ada klik atau tombol pertama. Tekan Enter di menu. Cek juga tombol **M** (suara mati/hidup). |
| Layar kosong, tidak ada apa-apa | Tekan F12 lalu buka tab Console, lihat pesan merahnya. Pastikan memakai browser modern (Chrome, Edge, Firefox terbaru). |
| Gerakan terasa patah-patah | Tutup tab lain yang berat. Tekan F3 untuk melihat FPS. |
| Rekor skor hilang | Rekor disimpan di browser (localStorage). Menghapus data browser atau memakai mode incognito akan menghapusnya. |

## 4. Mengubah angka permainan (tanpa perlu paham semua kode)
| Yang ingin diubah | File dan bagian |
|---|---|
| Jumlah dan jenis musuh tiap gelombang | `js/waves.js`, array `WAVES` |
| Kecepatan, nyawa, dan damage pemain | `js/entities/player.js`, bagian atas `constructor` |
| Nyawa, kecepatan, dan damage musuh | `js/entities/enemy.js`, `constructor` tiap kelas (Warrior, Archer, Lancer, Boss) |
| Daftar dan efek upgrade | `js/upgrades.js`, array `pool` |
| Seberapa kuat musuh naik tiap gelombang | `js/levels/arena.js`, fungsi `spawnEnemy` (variabel `mult`) |
| Jumlah gelombang | `js/config.js` (`TOTAL_WAVES`) dan `js/waves.js` |
| Peluang daging jatuh | `js/entities/player.js` (`meatChance`) |

## 5. Membagikan game
- **Online gratis (GitHub Pages):** buat repositori di GitHub, unggah isi folder `tiny-valor`, lalu aktifkan Pages di Settings > Pages (branch `main`, folder root). Alamat game muncul di halaman itu.
- **Dikumpulkan sebagai file:** kirim zip-nya, dosen cukup mengekstrak dan membuka `index.html`.

## 6. Menjadikan aplikasi desktop (exe) dengan Electron
Catatan: langkah ini belum diuji di lingkungan pembuatan game ini, jalankan di laptop lo dan laporkan kalau ada error. Butuh **Node.js** (https://nodejs.org).
1. Di folder `tiny-valor`, jalankan: `npm init -y`
2. Pasang alatnya: `npm install --save-dev electron @electron/packager`
3. Buat file `main.js` di folder yang sama:
```js
const { app, BrowserWindow } = require('electron');
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1280, height: 720, autoHideMenuBar: true });
  win.loadFile('index.html');
});
app.on('window-all-closed', () => app.quit());
```
4. Di `package.json`, tambahkan `"main": "main.js"`.
5. Uji dulu: `npx electron .`
6. Bungkus jadi exe Windows: `npx @electron/packager . TinyValor --platform=win32 --arch=x64 --out=dist`
   Hasilnya ada di `dist/TinyValor-win32-x64/TinyValor.exe`.

## 7. Android (nanti)
Kontrol sentuh belum dibuat, jadi game belum nyaman dimainkan di HP. Rencananya: tambah joystick virtual dan tombol layar, lalu dibungkus dengan Capacitor (butuh Android Studio). Itu dikerjakan setelah game versi laptop selesai.

## 7b. Mengganti gambar musuh (tanpa mengubah kode game)
Musuh memakai gambar dari `assets/enemies_raw/` yang diproses skrip. Butuh **Python** dan **Pillow** (sekali saja: `pip install pillow numpy scipy`).
1. Taruh gambar baru di `assets/enemies_raw/` (latar putih polos). Gambar diam bernama `nama.png`. Jika punya sheet animasi: `nama_walk.png` (grid 3 kolom x 2 baris) dan `nama_attack.png` (grid 2 x 2). Prompt pembuat sheet ada di `PROMPT_ASET_MUSUH.md`.
2. Jalankan dari folder proyek: `python tools/prepare_enemies.py`. Skrip menghapus latar putih, memotong, menyeragamkan ukuran (lewat "massa" piksel karakter, supaya badan tidak berubah besar antara animasi jalan dan serang), mengunci posisi badan antar frame, dan menulis ulang `js/enemy_art.js` (jangan diedit manual).
3. Atur musuh mana memakai gambar mana di **`js/enemy_skins.js`**:
```js
warrior: { art: 'skeleton', height: 92, footY: 6, attackTime: 0.64 },
```
   - `art`: nama gambar (nama berkas tanpa `.png`). Isi `null` untuk kembali ke sprite Tiny Swords bawaan.
   - `height`: tinggi di layar (piksel). Mau lebih besar/kecil, ubah angka ini.
   - `radius`: radius tabrakan (dipakai saat tebasan mengenai).
   - `footY`: geser ke bawah (positif) atau atas (negatif) jika kaki tampak melayang/tenggelam.
4. Refresh browser (Ctrl+F5).
Jika hanya ada gambar diam, gerakannya dibuat lewat kode (naik-turun saat jalan, mencondong saat serang). Jika ada sheet `_walk`/`_attack`, animasi sheet dipakai otomatis.
Nama boss diubah di `js/config.js` (`BOSS_NAME`, `BOSS_TITLE`).

## 8. Struktur folder
```
tiny-valor/
  index.html        halaman utama (memuat semua skrip berurutan)
  style.css         tampilan kanvas
  js/
    config.js       konstanta global
    assets.js       daftar dan pemuat gambar
    audio.js        suara dan musik
    input.js        keyboard dan mouse
    physics.js      tabrakan lingkaran vs persegi/lingkaran
    camera.js       kamera yang mengikuti pemain
    sprite.js       animasi dari sprite sheet
    effects.js      getar layar, jeda, angka damage, asap/ledakan
    upgrades.js     daftar upgrade
    waves.js        data gelombang musuh
    enemy_art.js    daftar gambar musuh (dibuat otomatis oleh tools/prepare_enemies.py)
    enemy_skins.js  musuh mana memakai gambar mana + sprite untuk gambar kustom
    save.js         rekor skor (localStorage)
    entities/       player, musuh (4 jenis), anak panah, daging
    levels/         ground (tanah), arena (inti permainan)
    ui/             perkakas UI (teks, panel, tombol, hati) dan menu utama
    game.js         game loop dan pengatur scene
    main.js         titik masuk
  assets/           gambar (Tiny Swords Free Pack), suara, font (Pixelify Sans, SIL OFL),
                    enemies_raw (gambar musuh mentah) dan sprites/custom (hasil proses)
  tools/            prepare_enemies.py (olah gambar musuh), browser-test.js (uji, opsional)
```

## 9. Peta konsep kuliah ke kode (untuk menjawab dosen)
| Konsep | Contoh di kode |
|---|---|
| Variabel dan tipe data | `this.hp`, `this.speed`, `CONFIG.TILE`, `Sound.muted` (angka, teks, boolean) |
| Percabangan (if / switch) | state musuh di `enemy.js` (`if (this.state === 'chase')`), state arena di `arena.js` (`switch (this.state)`) |
| Perulangan (for / while) | `for (const e of this.enemies)` di `arena.js`; menggambar tanah di `ground.js` (dua `for` bersarang) |
| Fungsi | `heal()`, `hurt()`, `spawnEnemy()`, `buildWaveQueue()` |
| Array | `WAVES`, `this.enemies`, `this.queue`, `Upgrades.pool` (memakai `filter`, `sort`, `push`, `shift`) |
| Objek | `CONFIG`, `Input`, `Effects`, tiap upgrade `{id, name, desc, apply}` |
| Class dan pewarisan | `class Warrior extends Enemy` di `enemy.js` |
| Event | `window.addEventListener('keydown', ...)` dan `canvas.addEventListener('pointerdown', ...)` di `input.js` (klik kiri = tebas, klik kanan = menghindar) |
| Penyimpanan data | `localStorage` di `save.js` (data bertahan walau browser ditutup) |
| Animasi (loop game) | `requestAnimationFrame` dan langkah waktu tetap di `game.js` |
