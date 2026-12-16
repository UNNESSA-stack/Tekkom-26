"""Menyiapkan gambar musuh buatan sendiri untuk game (versi 2: mendukung sheet animasi).

Cara pakai (dari folder tiny-valor):
    pip install pillow numpy scipy      # sekali saja
    python tools/prepare_enemies.py

Masukan: gambar di assets/enemies_raw/ dengan latar putih polos.
  nama.png          satu gambar diam (opsional, dipakai sebagai cadangan)
  nama_walk.png     sheet animasi jalan, grid 3 kolom x 2 baris (6 frame)
  nama_attack.png   sheet animasi serang, grid 2 kolom x 2 baris (4 frame)
Keluaran: assets/sprites/custom/*.png (latar transparan)
          js/enemy_art.js (dibuat otomatis: daftar gambar + jumlah frame)

Dua masalah umum pada sheet dari generator gambar, dan cara skrip ini mengatasinya:
  1. Skala tiap sheet berbeda (karakter di sheet serang lebih besar dari sheet jalan).
     Solusi: ukuran disamakan lewat "massa" (jumlah piksel berwarna) karakter, bukan tingginya,
     karena tinggi berubah-ubah mengikuti pose (gada diangkat vs di bahu), sedangkan massa hampir tetap.
  2. Posisi karakter di tiap frame bergeser (efek tebasan melebarkan kotak potong).
     Solusi: semua frame dalam satu sheet dipotong dengan jendela yang SAMA, berpusat di titik tengah
     badan (median pusat kotak tiap frame), sehingga badan tidak "melompat" antar frame.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

RAW = 'assets/enemies_raw'
OUT = 'assets/sprites/custom'
JS_FILE = 'js/enemy_art.js'
TARGET_H = 192                              # tinggi badan karakter pada sheet jalan (piksel)
GRID = {'walk': (3, 2), 'attack': (2, 2)}   # (kolom, baris) sheet dari generator gambar
REF_FRAMES = {'walk': None, 'attack': [0, 3]}   # frame "bersih" (tanpa efek tebasan) untuk ukuran badan; None = semua


def remove_background(im, tol=24, min_pocket=40):
    """Hapus latar putih. Putih yang tersambung ke tepi gambar selalu dihapus; kantong putih tertutup
    (celah di antara tangan dan badan) ikut dihapus jika cukup besar, supaya tidak ada kotak putih."""
    arr = np.array(im.convert('RGBA'))
    white = (arr[:, :, 0] >= 255 - tol) & (arr[:, :, 1] >= 255 - tol) & (arr[:, :, 2] >= 255 - tol)
    labels, count = ndimage.label(white)
    sizes = ndimage.sum(white, labels, index=np.arange(1, count + 1))
    border = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])))
    remove = np.zeros(count + 1, dtype=bool)
    for i in range(1, count + 1):
        if i in border or sizes[i - 1] >= min_pocket:
            remove[i] = True
    arr[remove[labels], 3] = 0
    return Image.fromarray(arr)


def split_cells(im, cols, rows):
    cw, ch = im.width // cols, im.height // rows
    return [im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)) for r in range(rows) for c in range(cols)]


def bbox(im):
    return im.getchannel('A').getbbox()


def mass(im):
    return int((np.array(im.getchannel('A')) > 0).sum())


def median(values):
    s = sorted(values)
    return s[len(s) // 2] if len(s) % 2 else (s[len(s) // 2 - 1] + s[len(s) // 2]) / 2


def sheet_stats(cells, kind):
    """Ukuran badan sheet ini: median tinggi (untuk sheet jalan) dan massa frame acuan."""
    boxes = [bbox(c) for c in cells]
    heights = [b[3] - b[1] for b in boxes]
    ref = REF_FRAMES[kind] or list(range(len(cells)))
    ref_mass = median([mass(cells[i]) for i in ref])
    return boxes, median(heights), ref_mass


def build_sheet(cells, boxes, k):
    """Potong semua frame dengan jendela yang sama (berpusat di badan), skala k, lalu rangkai jadi strip."""
    centers = [(b[0] + b[2]) / 2 for b in boxes]
    anchor = median(centers)
    half = max(max(anchor - b[0], b[2] - anchor) for b in boxes)
    top = min(b[1] for b in boxes)
    bottom = max(b[3] for b in boxes)
    win = (int(anchor - half), int(top), int(anchor + half) + 1, int(bottom))
    frames = []
    for c in cells:
        fr = c.crop(win)                    # crop di luar tepi sel mengisi transparan
        frames.append(fr.resize((max(1, round(fr.width * k)), max(1, round(fr.height * k))), Image.NEAREST))
    cw, ch = frames[0].size
    sheet = Image.new('RGBA', (cw * len(frames), ch), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        sheet.alpha_composite(fr, (i * cw, 0))
    return sheet, cw, ch


def main():
    os.makedirs(OUT, exist_ok=True)
    files = sorted(glob.glob(os.path.join(RAW, '*.png')))
    if not files:
        print('Tidak ada gambar di', RAW)
        sys.exit(1)

    chars = {}
    for f in files:
        base = os.path.splitext(os.path.basename(f))[0]
        kind = 'static'
        for suffix in ('walk', 'attack'):
            if base.endswith('_' + suffix):
                kind, base = suffix, base[: -(len(suffix) + 1)]
        chars.setdefault(base, {})[kind] = f

    art = {}
    for name, parts in chars.items():
        entry = {}
        k_walk = None
        walk_mass_scaled = None

        if 'static' in parts:
            im = remove_background(Image.open(parts['static']))
            box = bbox(im)
            im = im.crop(box)
            k = TARGET_H / im.height
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.NEAREST)
            im.save(os.path.join(OUT, name + '.png'))
            entry['static'] = {'file': 'assets/sprites/custom/%s.png' % name, 'w': im.width, 'h': im.height, 'frames': 1}

        # sheet jalan dulu: menentukan skala acuan
        for kind in ('walk', 'attack'):
            if kind not in parts:
                continue
            cols, rows = GRID[kind]
            cells = split_cells(remove_background(Image.open(parts[kind])), cols, rows)
            boxes, med_h, ref_mass = sheet_stats(cells, kind)
            if kind == 'walk':
                k = TARGET_H / med_h
                k_walk = k
                walk_mass_scaled = ref_mass * k * k
            elif walk_mass_scaled:
                k = (walk_mass_scaled / ref_mass) ** 0.5     # massa badan setelah skala = massa sheet jalan
            else:
                k = TARGET_H / med_h
            sheet, cw, ch = build_sheet(cells, boxes, k)
            fname = '%s_%s' % (name, kind)
            sheet.save(os.path.join(OUT, fname + '.png'))
            entry[kind] = {'file': 'assets/sprites/custom/%s.png' % fname, 'w': cw, 'h': ch, 'frames': len(cells)}
            print('%-9s %-7s %d frame, sel %dx%d, skala %.3f' % (name, kind, len(cells), cw, ch, k))
        art[name] = entry

    lines = ['// File ini DIBUAT OTOMATIS oleh tools/prepare_enemies.py. Jangan diedit manual.',
             'const ENEMY_REF_H = %d;   // tinggi badan karakter pada semua gambar hasil' % TARGET_H,
             'const ENEMY_ART = {']
    for name, entry in art.items():
        parts = ["%s: { file: '%s', w: %d, h: %d, frames: %d }" % (kind, e['file'], e['w'], e['h'], e['frames'])
                 for kind, e in entry.items()]
        lines.append('  %s: { %s },' % (name, ', '.join(parts)))
    lines.append('};')
    with open(JS_FILE, 'w') as fh:
        fh.write('\n'.join(lines) + '\n')
    print('Selesai. Tulis', JS_FILE)


if __name__ == '__main__':
    main()
