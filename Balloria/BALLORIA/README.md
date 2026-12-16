# BALLORIA — Run Beyond Glory

> **Proyek Akhir Mata Kuliah Pengantar Pemrograman**
>
> - **Nama**: `[Isi Nama Lengkap]`
> - **NIM**: `2605110028`
> - **Mata Kuliah**: Pengantar Pemrograman
> - **Demo Online**: https://balloria.netlify.app/
> - **Versi Offline**: Buka langsung `index.html` di browser modern (tanpa internet)

**BALLORIA** (perpaduan kata *Ball* dan *Gloria*) adalah game **endless runner 2D** bertema sepak bola fantasi berbasis web yang dibangun sepenuhnya dengan **HTML5, CSS3, JavaScript murni (Vanilla JS), dan Canvas 2D** — **100% offline** tanpa *framework*, *bundler*, atau CDN eksternal.

Pemain berlari melintasi tiga stadion ikonik dengan atmosfer **Day ↔ Night**, melompati rintangan dan pemain bertahan lawan, meluncur di bawah banner, mengumpulkan bola untuk membangun **Combo Streak**, serta mengaktifkan skill khas masing-masing dari lima karakter bintang sepak bola.

---

## Fitur Utama

- **3 Stadion Ikonik & Transisi Day ↔ Night**: Pilih antara **Grand Final** (*Championship Bowl*), **Street Metro** (*Urban Nightline*), dan **Nordic Frost** (*Aurora Arena*). Suasana stadion berganti halus antara **Siang (Day)** dan **Malam (Night)** setiap 30 detik, lengkap dengan elemen hidup seperti **Live Jumbotron** (menampilkan skor & combo real-time), **Champion Tifo** (nomor punggung sesuai karakter aktif), menara lampu sorot, papan LED pinggir lapangan, marka jarak rumput (`50M`, `100M`, dst.), kembang api, balon udara (*blimp*), kereta metro, aurora, dan efek salju.
- **5 Karakter Unik dengan Skill & Soundtrack Khusus**: **Mbappé (#9)**, **Ronaldo (#7)**, **Messi (#10)**, **Haaland (#9)**, dan **Lamine Yamal (#19)** — masing-masing dilengkapi ilustrasi 3/4 (termasuk selebrasi *SIUUU* transparan untuk Ronaldo), *sprite atlas* pose lengkap, *soundtrack* dengan transisi *crossfade*, serta sistem biaya energi dan *cooldown* skill yang seimbang.
- **3 Mode Permainan**:
  - **Endless**: Mode klasik dengan **3 hati** tanpa batas waktu.
  - **Time Attack (60s)**: Sprint 60 detik berkecepatan lebih tinggi; berakhir otomatis dengan layar **Time Up!**.
  - **Sudden Death**: Hanya **1 hati**, tempo cepat, tanpa power-up *Extra Heart*, dengan pengali skor **2×**.
- **8 Misi Real-Time & Leaderboard Top-10 Lokal**: Misi dipantau langsung saat bermain (notifikasi *toast* **MISSION COMPLETE!** saat tercapai), sementara **Leaderboard** mencatat hingga 10 skor terbaik per mode lengkap dengan karakter, jarak, jumlah bola, dan *max combo* di `localStorage`.
- **Responsif Desktop & Mobile (Portrait & Landscape)**: Mendukung kontrol keyboard, gestur *swipe*, serta tombol sentuh adaptif baik pada mode ponsel portrait maupun full-viewport landscape.
- **100% Offline Ready**: Seluruh gambar, font lokal, audio, dan 9 modul JavaScript dimuat berurutan melalui `<script defer>`, sehingga dapat dijalankan langsung dengan membuka `index.html`.

---

## Menjalankan Game

### 1. Langsung di Browser (Offline)
1. Buka folder proyek ini.
2. Klik dua kali file **`index.html`** untuk membukanya di browser modern (Chrome, Edge, Firefox, atau Safari).
3. Pilih karakter di panel kiri (**Matchday Squad**), atur **Match Mode**, **Stadium**, dan waktu kickoff (**Day / Night**) di panel kanan, lalu tekan **Play**.

### 2. Melalui Server Lokal (Opsional)
Jika browser membatasi beberapa fitur pada protokol `file://`, jalankan server lokal Python dari folder yang berisi `index.html`:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Lalu buka `http://127.0.0.1:8000` di browser (tekan `Ctrl+C` di terminal untuk menghentikan server).

### 3. Versi Online (Mobile & Desktop)
Game juga dapat langsung dicoba dari perangkat apa pun melalui tautan publik: **https://balloria.netlify.app/**.

---

## Kontrol & Mekanik Permainan

**Play** dan **Retry** diawali hitung mundur **3 → 2 → 1 → GO!** dengan efek nada pendek.

| Input | Aksi |
| --- | --- |
| `Space`, `↑`, tombol **Jump**, atau **Swipe ↑** | Melompati *cone*, peti kayu, balok batu, *Sliding Tackler*, *Marking Defender*, dan *Bouncing Match Ball* |
| `Shift` (kiri/kanan), `↓`, tombol **Slide**, atau **Swipe ↓** | Meluncur di bawah banner gantung. Tahan untuk terus merunduk, atau tekan saat di udara untuk **Fast-Fall** (turun cepat langsung masuk slide) |
| `E` atau tombol **Skill** | Mengaktifkan skill karakter saat energi mencukupi dan *cooldown* selesai |
| `Esc` atau tombol **Pause** | Menjeda atau melanjutkan permainan |
| `Enter` | Memulai atau mengulang permainan |
| `R` / `←` `→` (di menu) | Memilih karakter acak / berpindah karakter di lobi |

### Sistem Skor, Combo, & Energi Skill
- **Progresi & Jarak**: Kecepatan lari meningkat bertahap dari `350` hingga `735 px/detik`. Setiap `32 piksel` Canvas setara dengan **1 meter** dan **1 poin dasar**.
- **Bola & Perfect Sweep**:
  - Bola biasa: **+10 poin** dan **+7 energi**.
  - Bola emas (*Golden Ball*): **+50 poin** dan **+18 energi**.
  - **Perfect Sweep**: Mengambil seluruh 5 bola dalam satu pola memberi bonus **+25 poin** dan **+5 energi**.
- **Combo Streak**: Mengumpulkan bola dan melewati rintangan secara beruntun meningkatkan pengali skor (`1,25×` di 10× combo, `1,5×` di 25× combo, hingga **`2,0×`** di 45× combo). Terkena rintangan mereset combo dan memberi masa kebal `1,5 detik`.
- **Keseimbangan Skill (*Active Charge Lock & Cooldown*)**: Energi **tidak terisi saat skill sedang aktif** (kecuali *refund* presisi **+40%** milik *GOAT Dribble* Messi), dan setiap karakter memiliki **biaya energi (`COST`)** serta **waktu tunggu (`CD`)** sesuai perannya. HUD menampilkan status **E — READY**, durasi aktif, atau hitung mundur **COOLDOWN**.
- **Input Responsif & Adil**: *Jump buffer* `130 ms`, *slide buffer* `150 ms`, durasi slide minimal `0,95 detik`, serta *slide lock* otomatis agar karakter tetap merunduk jika masih berada di bawah banner.
- **Power-Up Lintasan**: **Ball Magnet** (menarik bola di sekitar radius `280 px` selama `6,5 detik`) dan **Extra Heart** (memulihkan `+1` hati saat nyawa berkurang, nonaktif pada mode *Sudden Death*).

---

## Lima Karakter & Keseimbangan Skill

| Karakter | No. | Peran | Skill | Biaya / Cooldown | Efek Skill |
| --- | --- | --- | --- | --- | --- |
| **Mbappé** — *The General* | `#9` | Speedster | **Royal Sprint** | `100` / `7,5 dtk` | Lari **+40% lebih cepat** dan kebal benturan selama **3,5 detik** |
| **Ronaldo** — *The Royal Finisher* | `#7` | Piercing Striker | **Perfect Strike** | `70` / `4,5 dtk` | Menendang bola energi tembus hingga **2 rintangan** (**+80 poin** & **+2 combo** tiap rintangan) |
| **Messi** — *The GOAT* | `#10` | Counter Playmaker | **GOAT Dribble** | `80` / `4,0 dtk` | Menghindari **1 rintangan** otomatis dalam 6 detik: **+115 poin**, **+6 combo**, **refund 40% energi**, & jeda aman **0,35 dtk** |
| **Haaland** — *The Viking* | `#9` | Juggernaut Tank | **Viking Guard** | `110` / `8,5 dtk` | Perisai penuh selama **4,5 detik** yang menghancurkan setiap rintangan yang ditabrak (**+40 poin** & **+1 combo** tiap rintangan) |
| **Lamine Yamal** — *The Street Dancer* | `#19` | Score Hunter | **Rhythm Flow** | `100` / `8,5 dtk` | Pengali skor **1,25×**, tambahan kecepatan **+10%**, dan aura tarik bola jarak dekat (`115 px`) selama **4,0 detik** |

**Pembedaan Peran Messi vs Haaland**:
- **Messi (*Counter Playmaker*)** difokuskan pada *counter* presisi satu rintangan dengan hadiah skor besar (`+115`), lonjakan `+6` combo, pengembalian `40%` energi, dan *cooldown* tersingkat (`4,0 dtk`) untuk rotasi skill paling cepat.
- **Haaland (*Juggernaut Tank*)** difokuskan pada ketahanan penuh selama `4,5 detik` untuk menerobos beberapa rintangan sekaligus sambil menghancurkannya tanpa *refund* energi.

---

## Struktur Folder & Arsitektur Modular

Kode dipisahkan secara modular berdasarkan tanggung jawab (*Separation of Concerns*) dan dimuat berurutan di `index.html`:

| File / Folder | Tanggung Jawab |
| --- | --- |
| `index.html` | Struktur semantik halaman: navigasi atas, lobi 3 kolom, kanvas `1280 × 720`, HUD, panel Pause & Game Over, kontrol sentuh, serta dialog *How to Play* & *Records* |
| `LINK_DEMO.txt` | Ringkasan cepat identitas proyek, tautan demo online (`https://balloria.netlify.app/`), dan panduan buka offline bagi penguji |
| `README.md` | Dokumentasi lengkap proyek, arsitektur modul, panduan presentasi, pemetaan materi Pengantar Pemrograman, dan hasil pengujian |
| `style.css` | Tata letak lobi stadion, kartu karakter, HUD responsif, dialog *Leaderboard & Missions*, serta media query khusus Desktop, Mobile Portrait, dan Mobile Landscape |
| `data/config.js` | Konfigurasi terpusat: dimensi arena, fisika lompat/slide/*fast-fall*, hitbox inti, daftar rintangan, tier combo, power-up, 3 stadion (`VENUES`), 2 fase waktu (`PHASES`), 3 mode (`GAME_MODES`), dan 8 misi (`MISSIONS`) |
| `data/characters.js` | Data 5 karakter, atribut (`PACE / DEF / SCR`), parameter skill, biaya/cooldown, path aset, dan peta frame *sprite atlas* |
| `scene.js` | Pemuatan aset gambar (`loadArt`), transisi fase halus (*smoothstep*), penggambaran pemain, rintangan, bola, power-up, efek skill, partikel, *screen shake*, *toast* notifikasi, dan overlay *debug hitbox* |
| `venues.js` | Renderer khusus 3 stadion (**Grand Final**, **Street Metro**, **Nordic Frost**), efek atmosfer (kembang api, blimp, kereta metro, aurora, salju), landmark berkala (Live Jumbotron, menara lampu, tifo karakter), papan LED, marka jarak, dan foreground parallax |
| `audio.js` | Pemutar soundtrack karakter dengan *crossfade* halus (`140 ms` / `160 ms`) serta synthesizer efek suara Web Audio API (osilator & *filtered noise* tanpa file SFX eksternal) |
| `storage.js` | Persistensi `localStorage` yang aman (*try/catch*): rekor global, rekor per karakter, leaderboard Top-10 per mode, progres 8 misi, serta preferensi audio, mode, stadion, dan karakter |
| `spawner.js` | Algoritma penjadwalan rintangan adil berdasarkan kecepatan dan waktu pemulihan, pola pembuka & progresif, formasi bola, serta pemunculan power-up |
| `ui.js` | Manajemen state tampilan (`MENU`, `PLAYING`, `PAUSED`, `GAME_OVER`), sinkronisasi profil karakter/mode/stadion, pembaruan HUD, hitung mundur, serta rendering dialog Leaderboard & Misi |
| `game.js` | Inti simulasi: inisialisasi sesi (`startGame`), fisika pemain, deteksi tabrakan AABB, sistem combo & skill, *fixed-timestep game loop* `120 Hz`, dan penanganan input keyboard/pointer/swipe |
| `assets/` | Seluruh aset lokal: logo SVG `crest.svg`, 6 panorama stadion (`backgrounds/`), ilustrasi karakter (`champions/`), *sprite atlas* (`characters/`), lawan & rintangan (`obstacles/`), efek (`effects/`), font lokal (`fonts/`), dan soundtrack (`audio/characters/`) |

---

## Panduan Presentasi & Pemetaan Materi Pengantar Pemrograman

Untuk memudahkan penelusuran kode saat presentasi atau penilaian:

1. **Inisialisasi Sesi**: Mulai dari `startGame()` di `game.js` untuk melihat struktur objek `run` yang menyimpan state permainan (mode, stadion, skor, combo, energi, cooldown, posisi pemain, rintangan, bola, dan power-up).
2. **Game Loop 120 Hz**: Ikuti `frame()` dan `updateGame(dt)` di `game.js` — menggunakan *fixed timestep* `1/120 detik` agar fisika konsisten di layar 60 Hz maupun 120 Hz, dengan batas *delta* `120 ms` untuk mencegah lonjakan saat tab tidak aktif.
3. **Fisika & Kontrol**: Lihat `jump()`, `slide()`, dan `updatePlayer()` di `game.js` (gravitasi, *jump/slide buffer*, *fast-fall*, dan *slide lock* di bawah banner).
4. **Penjadwalan Prosedural & Tabrakan**: Lihat `scheduleNextObstacle()` & `spawnObstacle()` di `spawner.js`, lalu `overlaps()`, `hitObstacle()`, dan `collectFootball()` di `game.js`.
5. **Grafis & Multi-Stadion**: Lihat `drawBackground()`, `drawPlayer()`, dan `drawToast()` di `scene.js` serta `drawSingleVenue()` di `venues.js` (parallax berlapis dan *smoothstep* Day ↔ Night).
6. **Penyimpanan & Antarmuka**: Lihat `storage.js` untuk serialisasi JSON di `localStorage` dan `ui.js` untuk transisi `setState()` serta pembaruan HUD.
7. **Audio & Sintesis SFX**: Lihat `playSoundtrack()`, `tone()`, dan `noiseBurst()` di `audio.js`.

| Konsep Pengantar Pemrograman | Implementasi Nyata di BALLORIA |
| --- | --- |
| **Variabel, Tipe Data, & Operator** | Perhitungan `run.score`, `run.speed`, `run.energy` (`Math.min`/`Math.max`), dan pengali skor combo |
| **Struktur Data (Array & Objek)** | `CHARACTERS`, `VENUES`, `GAME_MODES`, `MISSIONS`, serta antrean dinamis `run.obstacles`, `run.footballs`, `run.powerups`, dan `run.particles` |
| **Percabangan (`if / else`)** | `hitObstacle()` mengecek urutan prioritas skill (*Royal Sprint*, *Viking Guard*, *GOAT Dribble*), masa kebal, lalu pengurangan hati; `activateSkill()` memilih efek per karakter |
| **Perulangan (`for`)** | `updateWorld()` menggerakkan seluruh entitas dan mengecek benturan; `drawTiled()` menggambar lapisan latar berulang secara mulus |
| **Fungsi & Modularisasi** | Pemisahan kode ke 9 modul terfokus (`config`, `characters`, `scene`, `venues`, `audio`, `storage`, `spawner`, `ui`, `game`) |
| **Event Handling & State Machine** | Event `keydown`, `pointerdown/up`, dan gestur *swipe*; transisi state `MENU → PLAYING → PAUSED → GAME_OVER` di `ui.js` |
| **Persistensi Data (JSON & Storage)** | `readLeaderboard()`, `readMissions()`, dan `readCharacterBests()` di `storage.js` memakai `JSON.parse` / `JSON.stringify` dengan pengaman `try/catch` |

> **Tip Demo**: Set `debugHitboxes: true` di `data/config.js` bila ingin memperlihatkan kotak hitbox pemain, jangkar kaki, dan batas tabrakan rintangan secara langsung saat presentasi (nilai default: `false`).

---

## Ringkasan Pengujian Final

### 1. Simulasi Keseimbangan 5 Karakter (60 Detik)
Setiap karakter disimulasikan selama 60 detik pada lintasan bola & rintangan terstandar menggunakan aturan energi dan *cooldown* final:

| Karakter | Aktivasi (60 dtk) | Rata-rata Interval | Uptime Skill | Estimasi Skor 60 dtk |
| --- | --- | --- | --- | --- |
| **Messi** (*The GOAT*) | 11× | 5,5 dtk | 21,6% | **6.751** |
| **Ronaldo** (*Royal Finisher*) | 9× | 6,7 dtk | 10,6% | **5.278** |
| **Mbappé** (*The General*) | 5× | 12,0 dtk | 29,2% | **5.215** |
| **Lamine Yamal** (*Street Dancer*) | 5× | 12,0 dtk | 32,5% | **5.185** |
| **Haaland** (*The Viking*) | 5× | 12,0 dtk | 30,5% | **4.359** *(~5.000+ saat menabrak rintangan aktif)* |

### 2. Verifikasi Fungsional, Responsif, & Offline
- **Penjadwalan Spawner**: Diuji pada 150 run (5 karakter × 3 kecepatan × 10 seed) tanpa skill dan 60 run dengan skill kecepatan aktif — seluruh run dapat dilewati dengan aman tanpa pola rintangan mustahil.
- **Lobi & Multi-Stadion**: Diuji untuk semua 3 stadion (**Grand Final**, **Street Metro**, **Nordic Frost**), 2 fase (**Day ↔ Night**), pergantian 5 karakter, mode acak, serta dialog *Records & Missions* tanpa error konsol.
- **Tampilan Desktop & Mobile**: Diverifikasi pada desktop (`1280×720` / `1440×900`), ponsel portrait (`390×844` — termasuk tombol kontrol ergonomis dan panel Pause/Game Over penuh), serta ponsel landscape (`844×390` — lobi 3 kolom muat dalam 1 layar dan gameplay full-viewport dengan tombol sentuh transparan).
- **Performa & Offline**: Berjalan stabil ~60 FPS pada Canvas 2D dengan batas 96 partikel aktif dan nol permintaan jaringan eksternal.

---

## Sumber Aset & Lisensi

- **Identitas Visual & Logo**: Lambang vektor SVG **Kinetic Monogram "B"** (`assets/ui/crest.svg`) dan ikon UI SVG dibuat khusus untuk proyek ini.
- **Ilustrasi, Stadion, & Sprite**: Enam panorama stadion (`copa/metro/nordic` Day & Night di `assets/backgrounds/`), ilustrasi karakter termasuk **Ronaldo SIUUU** (`assets/champions/ronaldo-siuuu.png`), *sprite atlas* 5 karakter (`assets/characters/`), *atlas* lawan (`assets/obstacles/defenders/`), efek *GOAT Spirit* (`assets/effects/goat-spirit.webp`), rintangan, dan bola dibuat khusus untuk proyek tugas ini dengan bantuan generator gambar.
- **Tipografi**: Font lokal **DM Sans** dan **Barlow Condensed** tersimpan di `assets/fonts/` beserta file lisensi OFL masing-masing.
- **Audio**: Efek suara (lompat, slide, bola, combo, skill, benturan, hitung mundur, misi selesai) disintesis secara prosedural via Web Audio API di `audio.js`. Lima soundtrack karakter tersimpan lokal di `assets/audio/characters/` (`mbappe.mp3`, `ronaldo.mp3`, `messi.mp3`, `haaland.mp3`, `yamal.mp3`) dan digunakan khusus untuk keperluan tugas akademik ini.
