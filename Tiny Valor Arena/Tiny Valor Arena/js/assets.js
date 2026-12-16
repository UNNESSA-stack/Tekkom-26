// Pemuat gambar. Semua gambar didaftarkan di manifest: nama -> alamat berkas.
// Setelah Assets.load() selesai, ambil gambar dengan Assets.get('nama').
const Assets = {
  images: {},

  manifest: {
    // peta
    water: 'assets/sprites/terrain/Water_Background_color.png',
    ground: 'assets/sprites/terrain/Tilemap_color1.png',
    rock1: 'assets/sprites/terrain/Rock1.png',
    bush1: 'assets/sprites/terrain/Bushe1.png',
    tree1: 'assets/sprites/resources/Tree1.png',
    // pemain (Leo)
    warriorIdle: 'assets/sprites/player/Warrior_Idle.png',
    warriorRun: 'assets/sprites/player/Warrior_Run.png',
    warriorAttack: 'assets/sprites/player/Warrior_Attack1.png',
    // musuh: prajurit
    redWarIdle: 'assets/sprites/enemies/red_warrior_Warrior_Idle.png',
    redWarRun: 'assets/sprites/enemies/red_warrior_Warrior_Run.png',
    redWarAtk: 'assets/sprites/enemies/red_warrior_Warrior_Attack1.png',
    // musuh: pemanah
    redArIdle: 'assets/sprites/enemies/red_archer_Archer_Idle.png',
    redArRun: 'assets/sprites/enemies/red_archer_Archer_Run.png',
    redArShoot: 'assets/sprites/enemies/red_archer_Archer_Shoot.png',
    arrow: 'assets/sprites/enemies/red_archer_Arrow.png',
    // musuh: tombak
    redLanIdle: 'assets/sprites/enemies/red_lancer_Lancer_Idle.png',
    redLanRun: 'assets/sprites/enemies/red_lancer_Lancer_Run.png',
    redLanAtk: 'assets/sprites/enemies/red_lancer_Lancer_Right_Attack.png',
    // boss (gambar bawaan, dipakai jika skin kustom dimatikan)
    bossIdle: 'assets/sprites/enemies/black_warrior_Warrior_Idle.png',
    bossRun: 'assets/sprites/enemies/black_warrior_Warrior_Run.png',
    bossAtk: 'assets/sprites/enemies/black_warrior_Warrior_Attack2.png',
    // efek dan item
    dust: 'assets/sprites/fx/Dust_01.png',
    explosion: 'assets/sprites/fx/Explosion_01.png',
    meat: 'assets/sprites/resources/Meat_Resource.png',
    ribbon: 'assets/sprites/ui/RibbonBlue.png',
    banner: 'assets/sprites/ui/Banner.png',
    icon5: 'assets/sprites/ui/Icon_05.png',
    icon6: 'assets/sprites/ui/Icon_06.png',
    cloud1: 'assets/sprites/terrain/Clouds_01.png',
    cloud2: 'assets/sprites/terrain/Clouds_03.png',
    cloud3: 'assets/sprites/terrain/Clouds_05.png',
    blueCastle: 'assets/sprites/buildings/blue_Castle.png',
    redCastle: 'assets/sprites/buildings/red_Castle.png',
    blueTower: 'assets/sprites/buildings/blue_Tower.png',
    redTower: 'assets/sprites/buildings/red_Tower.png',
    blueHouse: 'assets/sprites/buildings/blue_House1.png',
    redHouse: 'assets/sprites/buildings/red_House1.png',
    leoAvatar: 'assets/sprites/ui/Avatars_01.png',
    bossAvatar: 'assets/sprites/ui/Avatars_21.png'
  },

  // Memuat semua gambar. onProgress(jumlahSelesai, total) dipanggil tiap satu gambar selesai.
  load(onProgress) {
    // gambar musuh kustom (daftar dibuat otomatis di js/enemy_art.js) ikut dimuat
    const files = Object.assign({}, this.manifest);
    if (typeof ENEMY_ART !== 'undefined') {
      for (const art in ENEMY_ART) {
        for (const kind in ENEMY_ART[art]) files['art:' + art + ':' + kind] = ENEMY_ART[art][kind].file;
      }
    }
    const names = Object.keys(files);
    let done = 0;
    const jobs = names.map((name) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images[name] = img;
        done++;
        if (onProgress) onProgress(done, names.length);
        resolve();
      };
      img.onerror = () => reject(new Error('Gagal memuat gambar: ' + files[name]));
      img.src = files[name];
    }));
    return Promise.all(jobs);
  },

  get(name) {
    return this.images[name];
  }
};
