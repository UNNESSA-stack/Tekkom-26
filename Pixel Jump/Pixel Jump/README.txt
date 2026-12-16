PIXEL QUEST — Platformer 2D
================================

CARA MENJALANKAN:
1. Ekstrak pixel-quest.zip
2. Buka folder source-code/
3. Double-click index.html -> game langsung jalan di browser

STRUKTUR:
pixel-quest/
├── source-code/
│   ├── index.html
│   ├── style.css
│   └── js/
│       ├── assets.js
│       ├── audio.js
│       ├── level.js
│       ├── player.js
│       ├── enemy.js
│       ├── ui.js
│       └── main.js
└── assets/
    ├── player/    (8 SVG)
    ├── enemy/     (3 SVG)
    ├── background/(8 SVG)
    ├── powerup/   (4 SVG)
    ├── ui/        (4 SVG)
    └── audio/     (README — isi file audio manual jika mau)

KONTROL:
- Panah Kiri/ Kanan atau A/D : gerak
- Panah Atas / W / Space : lompat
- Esc : pause
- Enter (di menu) : mulai

FITUR:
- 3 level, naik level otomatis saat sentuh flag
- Lives 3, skor, highscore (localStorage)
- Musuh patroli, spike, powerup (coin, heal, star)
- Kamera follow, parallax background
- SFX procedural via Web Audio API

CATATAN:
- Semua SVG di-inline oleh build-project.html ke dalam assets.js
  (window.__SVG_INLINE__). Jadi game TIDAK butuh fetch file SVG.
- Folder assets/ tetap disertakan sebagai sumber daya referensi.
