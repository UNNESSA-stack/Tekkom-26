/* sprite-config.js — sprite sheet Luffy & Chopper (sheet RGBA transparan, sel 192x208).
 * src    : gambar sheet
 * height : tinggi karakter di game (px) — ubah kalau terlalu besar/kecil
 * foot   : geser ke bawah (px) kalau kaki terlihat melayang
 * anims  : tiap animasi = daftar frame [x, y, lebar, tinggi, anchorX, skala, angkat] di dalam sheet + fps
 *   anchorX : jarak dari tepi kiri frame ke pusat badan (supaya karakter tidak bergeser-geser)
 *   angkat : berapa piksel sheet kaki terangkat dari tanah (gerak naik-turun alami)
 *   (poro = pet pengikut; height-nya kecil)
 *   skala : koreksi ukuran frame (kepala dibuat sama besar di semua frame)
 *   flip : true = cerminkan frame (opsional)
 *   spin : true = frame diputar salto selama di udara (dipakai lompat kedua)
 *   jump : frame 1 = naik, frame 2 = turun
 */
window.SPRITE_CONFIG = {
  luffy: {
    src: 'assets/sprites/luffy.png',
    height: 84,
    foot: 0,
    anims: {
      idle: { fps: 4, frames: [[34, 5, 123, 198, 62, 1.0], [226, 5, 123, 198, 61, 1.0], [418, 5, 123, 198, 62, 1.0], [226, 5, 123, 198, 61, 1.0]] },
      run: { fps: 12, frames: [[21, 213, 149, 198, 74, 0.992], [213, 213, 149, 198, 74, 0.969], [402, 213, 155, 198, 81, 1.008], [601, 213, 142, 198, 69, 1.008], [797, 213, 133, 198, 61, 1.0], [978, 213, 155, 198, 79, 0.992], [1175, 213, 146, 198, 73, 1.0], [1374, 213, 132, 198, 58, 1.0]] },
      jump: { fps: 8, frames: [[402, 213, 155, 198, 81, 1.008], [978, 213, 155, 198, 79, 0.992]] },
      djump: { spin: true, fps: 8, frames: [[402, 213, 155, 198, 81, 1.0]] },
      hurt: { fps: 8, frames: [[784, 1045, 159, 198, 82, 1.0]] },
      skill: { fps: 10, frames: [[21, 837, 149, 198, 74, 1.011], [787, 837, 153, 198, 76, 0.989]] }
    }
  },
  chopper: {
    src: 'assets/sprites/chopper.png',
    height: 84,
    foot: 0,
    anims: {
      idle: { fps: 4, frames: [[5, 5, 182, 197, 90, 0.973], [199, 5, 177, 198, 88, 1.0], [392, 5, 176, 198, 87, 1.006], [199, 5, 177, 198, 88, 1.0]] },
      run: { fps: 12, frames: [[22, 213, 148, 198, 75, 1.007], [213, 213, 150, 198, 76, 0.993], [400, 213, 159, 198, 81, 0.937], [597, 213, 149, 198, 75, 1.0], [788, 213, 151, 198, 77, 0.987], [981, 213, 149, 198, 76, 1.0], [1174, 213, 147, 198, 74, 1.014], [1365, 213, 149, 198, 76, 1.0]] },
      jump: { fps: 8, frames: [[400, 213, 159, 198, 81, 0.969], [981, 213, 149, 198, 76, 1.034]] },
      djump: { spin: true, fps: 8, frames: [[400, 213, 159, 198, 81, 1.0]] },
      hurt: { fps: 8, frames: [[773, 1047, 182, 194, 89, 1.0]] },
      skill: { fps: 10, frames: [[398, 837, 164, 198, 80, 1.021], [586, 837, 171, 198, 84, 0.98]] }
    }
  },
  luffy5: {
    src: 'assets/sprites/luffy5.png',
    height: 84,
    foot: 0,
    anims: {
      idle: { fps: 4, frames: [[0, 0, 120, 198, 60, 0.991, 0], [124, 0, 119, 198, 59, 1.0, 0], [247, 0, 118, 198, 59, 1.0, 0], [369, 0, 119, 198, 59, 1.0, 0]] },
      run: { fps: 12, frames: [[492, 0, 144, 198, 77, 0.982, 0], [640, 0, 137, 198, 68, 1.0, 0], [781, 0, 129, 198, 63, 1.037, 0], [914, 0, 148, 198, 76, 0.974, 0], [1066, 0, 126, 198, 60, 1.0, 0], [1196, 0, 140, 198, 72, 1.0, 0], [1340, 0, 133, 198, 66, 1.0, 0], [1477, 0, 147, 198, 77, 0.974, 0]] },
      jump: { fps: 8, frames: [[1628, 0, 129, 198, 63, 1.019, 0], [1761, 0, 140, 198, 72, 0.982, 0]] },
      djump: { spin: true, fps: 8, frames: [[1905, 0, 129, 198, 63, 1.0, 0]] },
      hurt: { fps: 8, frames: [[0, 202, 165, 198, 91, 1.0, 0]] },
      skill: { fps: 10, frames: [[169, 202, 152, 198, 73, 0.992, 0], [325, 202, 144, 198, 69, 1.008, 0]] }
    }
  },
  poro: {
    src: 'assets/sprites/poro.png',
    height: 34,
    foot: 0,
    anims: {
      idle: { fps: 4, frames: [[550, 0, 182, 191, 90, 1.0, 0], [0, 0, 178, 198, 88, 1.0, 0], [364, 0, 182, 194, 90, 1.0, 0], [182, 0, 178, 198, 88, 1.0, 0]] },
      run: { fps: 12, frames: [[1108, 0, 182, 181, 89, 1.0, 0], [0, 202, 182, 160, 96, 1.0, 0], [1666, 0, 182, 167, 87, 1.0, 0], [558, 202, 182, 124, 91, 1.0, 0], [186, 202, 182, 159, 93, 1.0, 0], [1852, 0, 182, 163, 94, 1.0, 0], [1480, 0, 182, 168, 88, 1.0, 0], [372, 202, 182, 138, 97, 1.0, 0]] },
      jump: { fps: 8, frames: [[1294, 0, 182, 176, 90, 1.0, 0], [736, 0, 182, 183, 90, 1.0, 0]] },
      hurt: { fps: 8, frames: [[922, 0, 182, 183, 90, 1.0, 0]] }
    }
  }
};