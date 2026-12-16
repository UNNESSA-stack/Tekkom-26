/*
 * Daftar latar, rintangan, dan item beserta ukuran serta posisi gambarnya.
 */
window.OKYDASH_CATALOG = {
  version: '1.21',
  ground: [
    {
      id: 'rintangan_darat_02',
      src: 'assets/obstacles/rintangan_darat/rintangan_darat_02.png',
      bounds: [60, 43, 79, 113],
      size: [45, 65],
    },
    {
      id: 'rintangan_darat_03',
      src: 'assets/obstacles/rintangan_darat/rintangan_darat_03.png',
      bounds: [36, 52, 128, 95],
      size: [78, 58],
    },
    {
      id: 'rintangan_darat_04',
      src: 'assets/obstacles/rintangan_darat/rintangan_darat_04.png',
      bounds: [28, 52, 143, 95],
      size: [86, 57],
    },
    {
      id: 'rintangan_darat_05',
      src: 'assets/obstacles/rintangan_darat/rintangan_darat_05.png',
      bounds: [49, 55, 101, 90],
      size: [76, 68],
    },
    {
      id: 'rintangan_darat_06',
      src: 'assets/obstacles/rintangan_darat/rintangan_darat_06.png',
      bounds: [47, 48, 105, 103],
      size: [63, 62],
    },
    {
      id: 'rintangan_darat_07',
      src: 'assets/obstacles/rintangan_darat/rintangan_darat_07.png',
      bounds: [27, 54, 145, 92],
      size: [86, 59],
    },
    {
      id: 'rintangan_darat_08',
      src: 'assets/obstacles/rintangan_darat/rintangan_darat_08.png',
      bounds: [16, 53, 167, 93],
      size: [86, 61],
    },
    {
      id: 'rintangan_darat_10',
      src: 'assets/obstacles/rintangan_darat/rintangan_darat_10.png',
      bounds: [18, 59, 163, 82],
      size: [86, 48],
    },
    {
      id: 'rintangan_darat_11',
      src: 'assets/obstacles/rintangan_darat/rintangan_darat_11.png',
      bounds: [46, 65, 108, 69],
      size: [70, 45],
    },
  ],
  air: [
    {
      id: 'rintangan_udara_03',
      src: 'assets/obstacles/rintangan_udara/rintangan_udara_03.png',
      bounds: [58, 42, 83, 116],
      label: 'BALON UDARA',
      size: [47, 66],
    },
    {
      id: 'rintangan_udara_05',
      src: 'assets/obstacles/rintangan_udara/rintangan_udara_05.png',
      bounds: [57, 44, 85, 112],
      label: 'BALON',
      size: [47, 62],
    },
    {
      id: 'rintangan_udara_07',
      src: 'assets/obstacles/rintangan_udara/rintangan_udara_07.png',
      bounds: [48, 47, 103, 106],
      label: 'AWAN HUJAN',
      size: [56, 58],
    },
    {
      id: 'rintangan_udara_08',
      src: 'assets/obstacles/rintangan_udara/rintangan_udara_08.png',
      bounds: [49, 46, 101, 108],
      label: 'AWAN PETIR',
      size: [62, 66],
    },
    {
      id: 'rintangan_udara_09',
      src: 'assets/obstacles/rintangan_udara/burung_terbang.png',
      bounds: [51, 12, 301, 283],
      label: 'ELANG',
      size: [88, 86],
      animation: {
        frameDuration: 105,
        frames: [
          {
            rect: [51, 12, 301, 283],
            anchor: [27.404545454545456, 198.3121212121212],
          },
          {
            rect: [414, 68, 301, 227],
            anchor: [27.409482758620683, 142.63793103448276],
          },
          {
            rect: [775, 134, 294, 161],
            anchor: [30.503410641200546, 73.21145975443383],
          },
          {
            rect: [1138, 169, 281, 170],
            anchor: [26.945987654320987, 40.93672839506172],
          },
          {
            rect: [1500, 169, 282, 187],
            anchor: [28.495890410958907, 41.94794520547944],
          },
          {
            rect: [1862, 158, 282, 131],
            anchor: [26.69303797468355, 52.08069620253164],
          },
        ],
        bounds: [0, 0, 305, 345],
        anchor: [31, 199],
        facing: 'left',
      },
      hitbox: [0.1162, 0.4957, 0.743, 0.2841],
    },
    {
      id: 'rintangan_udara_10',
      src: 'assets/obstacles/rintangan_udara/burung_terbang.png',
      bounds: [58, 383, 263, 265],
      label: 'BURUNG',
      size: [78, 78],
      animation: {
        frameDuration: 90,
        frames: [
          {
            rect: [58, 383, 263, 265],
            anchor: [16.798449612403104, 179.07751937984497],
          },
          {
            rect: [420, 419, 269, 229],
            anchor: [17.185483870967744, 142.84677419354838],
          },
          {
            rect: [782, 509, 273, 134],
            anchor: [17.212598425196845, 52.700787401574814],
          },
          {
            rect: [1143, 526, 267, 177],
            anchor: [17.055555555555557, 36.12698412698413],
          },
          {
            rect: [1507, 526, 264, 183],
            anchor: [16.173228346456696, 35.8031496062992],
          },
          {
            rect: [1868, 518, 271, 125],
            anchor: [17.97872340425532, 43.801418439716315],
          },
        ],
        bounds: [0, 0, 274, 328],
        anchor: [18, 180],
        facing: 'left',
      },
      hitbox: [0.0945, 0.4634, 0.7184, 0.2988],
    },
    {
      id: 'rintangan_udara_12',
      src: 'assets/obstacles/rintangan_udara/rintangan_udara_12.png',
      bounds: [47, 62, 105, 75],
      label: 'DRONE',
      size: [70, 50],
    },
  ],
  items: {
    money: [
      {
        id: 'uang_rupiah_powerup_03',
        src: 'assets/obstacles/uang_rupiah_powerup/uang_rupiah_powerup_03.png',
        bounds: [49, 53, 102, 93],
      },
    ],
    wing: [
      {
        id: 'uang_rupiah_powerup_08',
        src: 'assets/obstacles/uang_rupiah_powerup/uang_rupiah_powerup_08.png',
        bounds: [45, 49, 110, 101],
      },
      {
        id: 'uang_rupiah_powerup_09',
        src: 'assets/obstacles/uang_rupiah_powerup/uang_rupiah_powerup_09.png',
        bounds: [45, 52, 109, 96],
      },
      {
        id: 'uang_rupiah_powerup_11',
        src: 'assets/obstacles/uang_rupiah_powerup/uang_rupiah_powerup_11.png',
        bounds: [46, 47, 107, 106],
      },
    ],
    aspiration: [
      {
        id: 'surat_suara_pemilu',
        label: 'SURAT SUARA',
        src: 'assets/collectibles/surat_suara_pemilu.png',
        bounds: [69, 130, 1257, 944],
      },
    ],
  },
  background: {
    src: 'assets/backgrounds/jakarta_atlas.png',
    bounds: [0, 0, 1536, 340],
    height: 272,
    baseline: 426,
    blend: 128,
  },
  backgrounds: [
    {
      id: 'dpr',
      label: 'GEDUNG DPR',
      src: 'assets/backgrounds/jakarta_atlas.png',
      bounds: [0, 0, 1536, 340],
    },
    {
      id: 'monas',
      label: 'MONAS',
      src: 'assets/backgrounds/jakarta_atlas.png',
      bounds: [0, 342, 1536, 340],
    },
    {
      id: 'bundaran_hi',
      label: 'BUNDARAN HI',
      src: 'assets/backgrounds/jakarta_atlas.png',
      bounds: [0, 684, 1536, 340],
    },
    {
      id: 'bukit_nusantara',
      label: 'BUKIT NUSANTARA',
      src: 'assets/backgrounds/bukit_nusantara.png',
      bounds: [0, 242, 2174, 481],
    },
  ],
};
