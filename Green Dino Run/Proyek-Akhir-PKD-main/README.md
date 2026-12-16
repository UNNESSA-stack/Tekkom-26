# Dino Run

Dino Run adalah game endless runner berbasis HTML, CSS, dan JavaScript. Game
dapat dimainkan di desktop maupun perangkat mobile, dengan dukungan leaderboard
harian dan Progressive Web App (PWA).

Akses live demo nya di link ini: https://dino.plj.my.id

## Fitur

- Gameplay responsif dengan kontrol keyboard dan layar sentuh.
- Tutorial pemain baru yang dapat dibuka kembali dari menu.
- Nama pemain dan rekor lokal tersimpan di perangkat.
- Pengaturan volume master, musik, dan efek suara.
- Leaderboard harian bersama melalui Firebase; skor lokal tetap tersedia saat
  offline dan dapat disinkronkan kembali saat online.
- PWA yang menyimpan aset game untuk permainan offline. Pada browser yang
  mendukung, PWA dibuka dalam fullscreen dengan orientasi landscape.

## Kontrol

| Aksi | Desktop | Mobile |
| --- | --- | --- |
| Melompat | `Spasi`, `↑`, atau `W` | Ketuk area tengah atau atas |
| Melompat lebih tinggi | Tahan tombol lompat | Tahan area lompat |
| Merunduk | `↓` atau `S` | Tahan area bawah |
| Jeda | `P` atau `Esc` | Buka menu |
| Mengulang setelah game over | `Enter` atau `R` | Mulai ulang dari layar game over |

## Menjalankan secara lokal

Jalankan server statis dari folder proyek, misalnya dengan Python:

```sh
python -m http.server 8000
```

Buka `http://localhost:8000` di browser. Tidak diperlukan proses build.
