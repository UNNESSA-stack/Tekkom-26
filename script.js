/**
   * =========================================================================
   * DAFTAR GAME TEKKOM UNNES 2026
   * Setiap game memuat pembuat, tautan game, artwork, dan video gameplay.
   *
   * Properti tiap game:
   * - slug      : nama pendek tanpa spasi (otomatis mencari file di assets/bg/<slug>.jpg,
   *               assets/logos/<slug>.png, dan assets/videos/<slug>.mp4 jika path tidak diisi manual)
   * - title     : Judul Game yang tampil di layar
   * - year      : Tahun rilis
   * - developer : Developer / Genre / Platform
   * - desc      : Deskripsi singkat game
   * - gameUrl   : Path file HTML game atau URL game tujuan saat klik PLAY NOW
   * =========================================================================
   */
  const GAMES = [];
  const MUSIC_TRACKS = [
    '3dnes', '3do', '3ds', 'amiga', 'amiga1000', 'amiga1200', 'amiga500', 'amiga600',
    'amigacd32', 'amigacdtv', 'amstradcpc', 'apple2', 'apple2gs', 'arcade', 'atari2600',
    'atari5200', 'atari7800', 'atari800', 'atarist', 'atomiswave', 'auto-at2players',
    'auto-at4players', 'auto-favorites', 'auto-lastplayed', 'c64', 'cavestory', 'channelf',
    'colecovision', 'cps2', 'cps3', 'custom-collections', 'daphne', 'dos', 'dreamcast',
    'famicom', 'favorites', 'fba', 'fba_libretro', 'fbn', 'fbneo', 'fds', 'gameandwatch',
    'gamecube', 'gamegear', 'gb', 'gbc', 'gc', 'gw', 'gx4000', 'imageviewer', 'intellivision',
    'jaguar', 'lcdgames', 'lutro', 'lynx', 'mame', 'mastersystem', 'megadrive-japan',
    'megadrive', 'moonlight', 'msx', 'msx1', 'msx2+', 'msx2', 'msx2plus', 'msxturbor',
    'multivision', 'n64', 'naomi', 'nds', 'neogeo', 'neogeocd', 'neogeomini', 'nes', 'nes3d',
    'ngp', 'ngpc', 'o2em', 'odyssey', 'odyssey2', 'openbor', 'oric', 'oricatmos', 'palm',
    'pc', 'pc88', 'pc98', 'pce-cd', 'pcengine', 'pcenginecd', 'pcfx', 'pokemini', 'ports',
    'prboom', 'ps2', 'ps3', 'psp', 'pspminis', 'psx', 'psxmini', 'samcoupe', 'satellaview',
    'saturn', 'screenshots', 'scroll', 'scummvm', 'sega', 'sega32x', 'segacd', 'setup',
    'sg1000', 'singe', 'snes', 'snescd', 'solarus', 'spectravideo', 'sufami', 'supergrafx',
    'switch', 'thomson', 'tic80', 'to8', 'triforce', 'uzebox', 'vectrex', 'vic20', 'virtualboy',
    'wii', 'windows', 'wonderswan', 'wonderswancolor', 'x1', 'x68000', 'xbox', 'zinc', 'zx81',
    'zxspectrum'
  ];

  function buildVideoCandidates({ slug, title, imageName, videoName }) {
    const rawNames = [
      videoName,
      videoName === 'Futal Manager.mp4' ? 'Futsal Manager.mp4' : null,
      `${title}.mp4`,
      `${imageName}.mp4`,
      `${slug}.mp4`
    ].filter(Boolean);

    const expandedNames = [];
    rawNames.forEach((name) => {
      expandedNames.push(name);
      const base = name.replace(/\.[^.]+$/, '');
      ['.mp4', '.webm', '.mov'].forEach((ext) => {
        expandedNames.push(`${base}${ext}`);
      });
    });

    const uniquePaths = [];
    const seen = new Set();
    ['Asset/Video', 'Asset/video'].forEach((dir) => {
      expandedNames.forEach((fileName) => {
        const encoded = `${dir}/${encodeURIComponent(fileName)}`;
        if (!seen.has(encoded)) {
          seen.add(encoded);
          uniquePaths.push(encoded);
        }
      });
    });
    return uniquePaths;
  }

  function addGame({ slug, title, year, developer, desc, gameUrl, bg, video, videoCandidates, color = '#e50914' }) {
    const fallbackVideos = videoCandidates && videoCandidates.length
      ? videoCandidates
      : [video || `Asset/Video/${slug}.mp4`];
    GAMES.push({
      slug,
      title,
      year,
      developer,
      desc,
      gameUrl: gameUrl || `games/${slug}/index.html`,
      bgImage: bg || `Asset/image/${slug}.jpg`,
      videoSrc: fallbackVideos[0],
      videoCandidates: fallbackVideos,
      logoColor: color,
      fallbackGradient: `radial-gradient(circle at 68% 45%, ${color}44 0%, #14141c 55%, #09090b 100%)`
    });
  }

  const PROJECT_GAMES = [
    ['Dino-Run','Dino-Run','Muhammad Nabil El Hakim Al Iqbaly','Lari tanpa henti, lompat rintangan, dan raih skor setinggi mungkin.','Dino-Run/index.html','Dino-Run.mp4','#f59e0b'],
    ['cat-stampede','Cat Stampede','Nafiisa Ulhaq Nimas Khaizuraa','Gerakkan kawanan kucing, hindari halangan, dan kumpulkan poin dalam permainan lari cepat.','Cat Stampede/cat-stampede/src/game/index.html','cat-stampede.mp4','#f97316'],
    ['Cool-Dino','Cool Dino','Dewa Setya','Bermain sebagai dinosaurus keren dengan aksi melompat dan menghindari rintangan.','Cool Dino/game - Copy/index.html','Cool Dino.mp4','#22c55e'],
    ['pixel-jump','Pixel Jump','Asyrof Abdillah','Platformer pixel klasik yang menguji ketepatan lompatan dan reaksi.','Pixel Jump/Pixel Jump/source-code/pixel-jump.html','pixel-jump.mp4','#38bdf8'],
    ['Mahesa VS Dosen','Mahesa VS Dosen','Aditya Rega Safi_i','Aksi lucu Mahesa melawan tantangan dosen dan berbagai rintangan kampus.','Mahesa VS Dosen/index.html','Mahesa VS Dosen.mp4','#ef4444'],
    ['Hani Pixel Run','Hani Pixel Run','Kinanty Diandra Fierly','Hani berlari melewati lintasan penuh rintangan dalam gaya pixel.','Hani Pixel Run/Hani Pixel Run/index.html','Hani Pixel Run.mp4','#ec4899'],
    ['WNI Run','WNI Run','Helmi Lutfiansyah','Berjalan cepat sebagai karakter WNI sambil menghindari hambatan dan mengumpulkan prestasi.','WNI Run/WNI Run/index.html','WNI Run.mp4','#dc2626'],
    ['shadow-dash','Shadow Dash','Muhammad Zaki Al-Farizi','Karakter bayangan berlari sangat cepat; atur waktu lompatan dan hindari rintangan.','Shadow Dash/shadow-dash/index.html','shadow-dash.mp4','#8b5cf6'],
    ['Rudi Adventure','Rudi Adventure','Rashel Ilham Fauzi','Ikuti Rudi menjelajah dunia platformer, mengumpulkan item, dan menghindari bahaya.','Rudi Adventure/Rudi Adventure/rudi.html','Rudi Adventure.mp4','#fb923c'],
    ['Percivals Odyssey','Percivals Odyssey','Rizal Rizki Aditya','Petualangan Percival dengan aksi, musuh, dan tantangan sepanjang perjalanannya.','Percivals Odyssey/Percivals_Odyssey/index.html','Percivals Odyssey.mp4','#3b82f6'],
    ['Subway Runner','Subway Runner','Aditya Reswara Jiwani','Lari sepanjang jalur kereta, hindari hambatan, dan kumpulkan skor.','Subway Runner/game-menu/game/index4ac1.html','Subway Runner.mp4','#06b6d4'],
    ['Cosmic Dash','Cosmic Dash','Nidayl Nur Kh','Pacuan antariksa melawan gravitasi dan rintangan dengan tempo cepat.','Cosmic Dash/Cosmic Dash/game/index.html','Cosmic Dash.mp4','#6366f1'],
    ['Red Cowboy Redemption','Red Cowboy Redemption','Aji Prasetyo','Petualangan koboi bertema Barat dengan tantangan lari dan penghindaran.','Red Cowboy Redemption/tugas game dino/index.html','Red Cowboy Redemption.mp4','#b91c1c'],
    ['Blade Of Aether','Blade Of Aether','MuhammadRizqiKurniawan','Aksi pedang, musuh, dan serangan cepat dalam dunia fantasi aether.','Blade Of Aether/Blade Of Aether/index.html','Blade Of Aether.mp4','#60a5fa'],
    ['Lari dan Belajar','Lari dan Belajar','Ferlita Anastasya Hapsari','Gabungan aktivitas lari dan permainan edukatif untuk latihan sambil bermain.','Lari dan Belajar/Lari dan Belajar/index.html','Lari dan Belajar.mp4','#10b981'],
    ['Robot Run','Robot Run','JazilatulKamila','Hidupkan robot dan selamatkan lintasan dari rintangan mekanik.','Robot Run/index.html','Robot Run.mp4','#64748b'],
    ['Robot Run 4 Seasons','Robot Run: 4 Seasons','Agis Maulana Malik Ibrahim','Robot berlari melalui empat musim dengan tantangan cuaca dan rintangan berbeda.','Robot Run - 4 Seasons/Robot Run - 4 Seasons/Robo-Run/index.html','Robot Run 4 Seasons.mp4','#0ea5e9'],
    ['Shaun Run','Shaun Run','Desvita Zulfa marinda','Ikuti Shaun melewati lintasan, lompat hambatan, dan raih skor tertinggi.','Shaun Run/Shaun Run PKD mobile/project PKD/index.html','Shaun Run.mp4','#84cc16'],
    ['Cat Runner','Cat Runner','Iqbal Ibrahim','Kucing cepat berlari mengumpulkan koin sambil menghindari berbagai bahaya.','Cat Runner/Cat Runner/index.html','Cat Runner.mp4','#f43f5e'],
    ['Golem Run','Golem Run','Muhammad Rifky Dwiandra Putra','Hancurkan atau hindari rintangan dengan kekuatan golem dalam lari bertahan.','Golem Run/Project Akhir Game/index.html','Golem Run.mp4','#78716c'],
    ['Kucing Oren Run','Kucing Oren Run','Christian Gabriel.H','Bantu kucing oren berlari, melompat, dan mengumpulkan item dalam petualangan lucu.','Kucing Oren Run/2605110056_Christian Gabriel.H.html','Kucing Oren Run.mp4','#f97316'],
    ['Cyber Run','Cyber Run','Syafiq Hilmy Ahmad','Beraksi di kota futuristik dengan musuh, rintangan, dan ritme high-tech.','Cyber Run/Cyber Run/index.html','Cyber Run.mp4','#22d3ee'],
    ['Im Batman','Im Batman','Nemo Alfarez Putuwijaya','Kendalikan pahlawan bertopeng melintasi rintangan kota dalam mode runner aksi.','Im Batman/Im Batman/Im Batman/index.html','Im Batman.mp4','#334155'],
    ['WNI Run Perjuangan Rakyat','WNI Run: Perjuangan Rakyat','Danu Arya Mahardika','Lari melawan rintangan sambil membawa semangat perjuangan rakyat Indonesia.','WNI Run - Perjuangan Rakyat/WNI Run - Perjuangan Rakyat/index.html','WNI Run Perjuangan Rakyat.mp4','#dc2626'],
    ['Black Clover','Black Clover','Jauharulqirom','Gaya aksi berbasis sihir dan petualangan; lawan musuh sambil bergerak cepat.','Black Clover/index.html','Black Clover.mp4','#16a34a'],
    ['Grand Sea Dash','Grand Sea Dash','Lia Ananda Wahyu Saputri','Berlayar dan berlari melintasi tantangan laut di petualangan penuh kecepatan.','Grand Sea Dash/Grand Sea Dash/Grand Sea Dash/index.html','Grand Sea Dash.mp4','#0ea5e9'],
    ['Tokyo Tales','Tokyo Tales','Lia Ananda Wahyu Saputri','Jelajahi suasana kota Tokyo dan selesaikan tantangan dalam kisah interaktif.','Grand Sea Dash/Grand Sea Dash/Tokyo Tales/index.html','Tokyo Tales.mp4','#ec4899'],
    ['Tiny Valor Arena','Tiny Valor Arena','Khalid Akbar Jalom','Arena aksi karakter kecil dengan pertarungan, musuh, dan survival cepat.','Tiny Valor Arena/Tiny Valor Arena/index.html','Tiny Valor Arena.mp4','#a855f7'],
    ['Chronicles Of The Relic','Chronicles Of The Relic','BimaRadityaHarmanto','Cari artefak dan atasi musuh dalam petualangan bertema relic dan misteri.','Chronicles Of The Relic/index.html','Chronicles Of The Relic.mp4','#eab308'],
    ['Goku Runner','Goku Runner','Ahmad Khoirul Walid','Aksi lari bertema Goku, menghindari musuh, dan melaju secepat karakter anime.','Goku Runner/Goku_Runner/index.html','Goku Runner.mp4','#f97316'],
    ['Sonic Run','Sonic Run','Arkan yumna Muntazhar','Lari secepat Sonic, loncati rintangan, dan kumpulkan koin sepanjang lintasan.','Sonic Run/Sonic Run/index.html','Sonic Run.mp4','#2563eb'],
    ['BoBoiBoy Element Run','BoBoiBoy Element Run','Muhammad Irvan Albani Setiawan','Gunakan kekuatan elemen BoBoiBoy untuk melewati rintangan dan musuh.','BoBoiBoy Element Run/BoBoiBoy-Element-Run/index.html','BoBoiBoy Element Run.mp4','#ef4444'],
    ['Onion Adventure','Onion Adventure','Mukhamad Rizki Bagus Attaqin','Petualangan platformer unik bersama bawang yang menghadapi musuh dan jebakan.','Onion Adventure/onion-adventure/index.html','Onion Adventure.mp4','#a855f7'],
    ['Ninja Moon Slash','Ninja Moon Slash','Julfahri Duwila','Ninja bertarung di bawah cahaya bulan melalui aksi tebas dan gerakan cepat.','Ninja Moon Slash/Ninja Moon Slash/index.html','Ninja Moon Slash.mp4','#312e81'],
    ['monchichi run','monchichi run','Vania Fidelya Nareswari','Bantu Monchichi berlari dan melompat melalui lintasan penuh tantangan.','monchichi run/monchichi run by niaa/monchichi run by vania.html','monchichi run.mp4','#f472b6'],
    ['Kalcer Run','Kalcer Run','Razza Nahawand Abdillah','Game runner bertema gaya kekinian dengan aksi lari, lompat, dan koleksi.','Kalcer Run/index.html','Kalcer Run.mp4','#fb7185'],
    ['Ninja Run','Ninja Run','Ibrani Yosditian','Lari sebagai ninja, hindari serangan, dan kuasai lintasan dengan gerakan gesit.','Ninja Run/index.html','Ninja Run.mp4','#0f172a'],
    ['Attack On Titan Run','Attack On Titan Run','Enricko Yusuf Febrian','Lari dalam dunia Attack on Titan sambil menghindari bahaya dan musuh besar.','Attack On Titan Run/index.html','Attack On Titan Run.mp4','#92400e'],
    ['Runbound','Runbound','Akifah Zalfa Qurrotu_aini','Bertahan dalam lintasan tanpa batas, hindari rintangan, dan kerahkan refleks tercepat.','Runbound/RUNBOUND_Project/index.html','Runbound.mp4','#facc15'],
    ['Krabby Patty Rush','Krabby Patty Rush','Gilang Ramadhan','Kumpulkan atau antar Krabby Patty sambil menghindari hambatan di bawah laut.','Krabby Patty Rush/Krabby Patty Rush/index.html','Krabby Patty Rush.mp4','#fbbf24'],
    ['Knight Runner','Knight Runner','Dani Junianto','Ksatria berlari melewati medan tempur dan menghadapi bahaya di sepanjang jalan.','Knight Runner/GamesFIx/index.html','Knight Runner.mp4','#94a3b8'],
    ['Tank Battles','Tank Battles','Ibnu Yusuf Saputra','Atur tank, bergerak, dan tembak musuh dalam pertempuran arena.','Tank Battles/Tank Battles/index.html','Tank Battles.mp4','#84cc16'],
    ['Campus Runner','Campus Runner','Ahmad Sabiilul Mu_min','Jelajahi lingkungan kampus sambil menghindari hambatan dan menyelesaikan tantangan.','Campus Runner/Campus Runner/index.html','Campus Runner.mp4','#14b8a6'],
    ['Lariii Gilang Is Chasing Me','Lariii: Gilang Is Chasing Me','Ferbyan Manuel Taga','Lari secepat mungkin sambil menghindari pengejar dalam situasi yang menegangkan.','Lariii - Gilang Is Chasing Me/Lariii - Gilang Is Chasing Me/index.html','Lariii Gilang Is Chasing Me.mp4','#ef4444'],
    ['Green Dino Run','Green Dino Run','Bayu Stevanus Gerard Simamora','Dinosaurus hijau berlari melompati rintangan dengan gameplay cepat dan sederhana.','Green Dino Run/Proyek-Akhir-PKD-main/index.html','Green Dino Run.mp4','#22c55e'],
    ['Wuthering Waves Echo Run','Wuthering Waves Echo Run','Muhammad Wisnu Pradanazip','Lari cepat melalui dunia bertema Wuthering Waves sambil mengumpulkan Echo.','Wuthering Waves Echo Run/main.html','Wuthering Waves Echo Run.mp4','#a78bfa'],
    ['+62 Dashhh','+62 Dashhh','Hilmy Aulia Amaly','Runner bergaya Indonesia dengan aksi lari cepat, lompat, dan pencapaian skor.','+62 Dashhh/+62 Dashhh/62dashhh/index.html','+62 Dashhh.mp4','#dc2626'],
    ['Lost Woods','Lost Woods','Pujonggo Mulyo','Jelajahi hutan misterius, hindari bahaya, dan temukan jalan keluar.','Lost Woods/Lost Woods/index.html','Lost Woods.mp4','#15803d'],
    ['Kagura Water Lily Run','Kagura Water Lily Run','Antony Dwi Nugroho','Berjalan cepat dalam arena bertema bunga dan elemen air dengan musuh yang aktif.','Kagura Water Lily Run/Kagura-Water-Lily-Run/index.html','Kagura Water Lily Run.mp4','#e879f9'],
    ['Spiderman Jump','Spiderman Jump','Darren Priantoni','Lompat dan bergerak sebagai Spider-Man melewati rintangan dalam gaya arcade.','Spiderman Jump/Games/index.html','Spiderman Jump.mp4','#ef4444'],
    ['Ghost Run','Ghost Run','Raditya Norinda Saputra','Hantu melintasi dunia menyeramkan sambil menghindari musuh dan jebakan.','Ghost Run/index.html','Ghost Run.mp4','#8b5cf6'],
    ['Futsal Manager','Futsal Manager','Panji Fakhri W','Kelola tim futsal, susun strategi, pilih pertandingan, dan bawa klub meraih kemenangan.','Futsal Manager/futsal_godot/index.html','Futal Manager.mp4','#22c55e'],
    ['Balloria','Balloria','Mohamad Sayyid Farhan Davin','Kendalikan bola, taklukkan tantangan arena, dan raih skor melalui gerakan presisi.','Balloria/BALLORIA/index.html','Balloria.mp4','#38bdf8'],
    ['Superhero Run','Superhero Run','Hati Imbang Sukma','Pilih pahlawan dan lari melalui lintasan penuh musuh serta rintangan.','Superhero Run/Superhero Run/index.html','Superhero Run.mp4','#3b82f6'],
    ['Kingdom Runner','Kingdom Runner','Muhammad Rava Al Ghifary','Berlari di kerajaan fantasi sambil menghindari bahaya dan mengumpulkan sumber daya.','Kingdom Runner/kingdom-runner/index.html','Kingdom Runner.mp4','#eab308'],
    ['NJZ Freeverse','NJZ Freeverse','Rayhan Fathurrahman Rabbani','Eksplorasi ruang bebas bertema NJZ dengan pengalaman visual dan interaksi mini-game.','NJZ Freeverse/NJZ Freeverse/index.html','NJZ Freeverse.mp4','#f472b6'],
    ['Frierun','Frierun','Muhammad Irfan Hakim','Runner bertema karakter fantasi dengan aksi melompat, menghindar, dan bertahan.','Frierun/Project PKD/game/index.html','Frierun.mp4','#a855f7']
  ];

  PROJECT_GAMES.forEach(([imageName, title, author, desc, url, videoName, color], index) => {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `game-${index + 1}`;
    const jpgImages = new Set(['Cool-Dino', 'Mahesa VS Dosen', 'Superhero Run']);
    const imagePath = encodeURI(`Asset/image/${imageName}.${jpgImages.has(imageName) ? 'jpg' : 'png'}`);
    const videoCandidates = buildVideoCandidates({ slug, title, imageName, videoName });
    addGame({
      slug,
      title,
      year: '2026',
      developer: author,
      desc,
      gameUrl: url,
      bg: imagePath,
      video: videoCandidates[0],
      videoCandidates,
      color
    });
  });

  // =========================================================================
  // ENGINE TAMPILAN & NAVIGASI
  // =========================================================================
  let activeIndex = 0;
  let isScrolling = false;
  let hasRealVideo = false;
  let videoLoadId = 0;
  let theaterLoadId = 0;
  let showcaseTimer = null;
  let previewMutedBeforeTheater = true;
  let previousMusicTrack = '';
  let musicFadeTimer = null;
  let transitionTimer = null;
  const bgLayer = document.getElementById('bgLayer');
  const infoBlock = document.getElementById('infoBlock');
  const gameTitle = document.getElementById('gameTitle');
  const gameYear = document.getElementById('gameYear');
  const gameDev = document.getElementById('gameDev');
  const gameDesc = document.getElementById('gameDesc');
  const gameCounter = document.getElementById('gameCounter');
  const wheelTrack = document.getElementById('wheelTrack');
  const previewVideo = document.getElementById('previewVideo');
  previewVideo.preload = 'none';
  const previewPoster = document.getElementById('previewPoster');
  const gamePlayer = document.getElementById('gamePlayer');
  const gameFrame = document.getElementById('gameFrame');
  const gameMenuToggle = document.getElementById('gameMenuToggle');
  const theaterVideo = document.getElementById('theaterVideo');
  theaterVideo.preload = 'none';
  const backgroundMusic = document.getElementById('backgroundMusic');
  const screenTransition = document.getElementById('screenTransition');

  function syncVideoMuteButton() {
    btnMuteToggle.textContent = previewVideo.muted ? 'SOUND' : 'MUTE';
    btnMuteToggle.setAttribute('aria-label', previewVideo.muted ? 'Aktifkan suara video' : 'Bisukan video');
  }

  function syncAudioMix() {
    const theaterOpen = document.getElementById('theaterModal').classList.contains('open');
    const activeVideo = theaterOpen ? theaterVideo : previewVideo;
    const videoIsAudible = activeVideo.readyState >= 2 &&
      !activeVideo.paused &&
      !activeVideo.muted &&
      activeVideo.volume > 0;
    const targetVolume = gamePlayer.classList.contains('open') || videoIsAudible ? 0 : 0.24;

    if (musicFadeTimer !== null) clearInterval(musicFadeTimer);
    musicFadeTimer = setInterval(() => {
      const difference = targetVolume - backgroundMusic.volume;
      if (Math.abs(difference) <= 0.015) {
        backgroundMusic.volume = targetVolume;
        clearInterval(musicFadeTimer);
        musicFadeTimer = null;
        return;
      }
      backgroundMusic.volume += Math.sign(difference) * Math.min(0.04, Math.abs(difference));
    }, 40);
  }

  function chooseRandomMusic() {
    let track = MUSIC_TRACKS[Math.floor(Math.random() * MUSIC_TRACKS.length)];
    while (MUSIC_TRACKS.length > 1 && track === previousMusicTrack) {
      track = MUSIC_TRACKS[Math.floor(Math.random() * MUSIC_TRACKS.length)];
    }
    previousMusicTrack = track;
    backgroundMusic.src = `Asset/sounds/${encodeURIComponent(track)}.ogg`;
    backgroundMusic.load();
  }

  function startBackgroundMusic() {
    if (gamePlayer.classList.contains('open')) return;
    backgroundMusic.play().then(syncAudioMix).catch((error) => {
      if (error.name !== 'NotAllowedError') {
        console.error('Background music could not be played.', error);
      }
    });
  }

  function wrapIndex(idx) {
    const len = GAMES.length;
    return ((idx % len) + len) % len;
  }

  function renderWheel() {
    wheelTrack.innerHTML = '';
    const offsets = [-2, -1, 0, 1, 2];

    offsets.forEach((offset) => {
      const itemIdx = wrapIndex(activeIndex + offset);
      const item = GAMES[itemIdx];

      const slot = document.createElement('div');
      slot.className = 'wheel-slot';
      slot.dataset.offset = offset;
      slot.style.setProperty('--game-accent', item.logoColor);

      const card = document.createElement('div');
      card.className = 'wheel-card';

      const number = document.createElement('span');
      number.className = 'wheel-card-number';
      number.textContent = `GAME ${String(itemIdx + 1).padStart(2, '0')}`;

      const title = document.createElement('span');
      title.className = 'wheel-card-title';
      title.textContent = item.title;

      card.append(number, title);
      slot.appendChild(card);
      slot.addEventListener('click', () => {
        if (offset !== 0) {
          goToIndex(itemIdx);
        } else {
          launchSelectedGame();
        }
      });

      wheelTrack.appendChild(slot);
    });
  }

  function updateShowcase(animate = true) {
    gameCounter.textContent = `${activeIndex + 1} / ${GAMES.length}`;
    previewVideo.pause();
    previewVideo.onloadeddata = null;
    previewVideo.onerror = null;
    videoLoadId++;
    hasRealVideo = false;
    document.getElementById('btnMuteToggle').disabled = true;
    syncVideoMuteButton();
    syncAudioMix();

    if (animate) {
      infoBlock.classList.add('switching');
      bgLayer.classList.remove('fade-in');
      bgLayer.classList.add('fade-out');
    }

    if (showcaseTimer !== null) clearTimeout(showcaseTimer);
    showcaseTimer = setTimeout(() => {
      showcaseTimer = null;
      const item = GAMES[activeIndex];
      gameTitle.textContent = item.title;
      gameYear.textContent = item.year;
      gameDev.textContent = item.developer;
      gameDesc.textContent = item.desc;

      const testBg = new Image();
      testBg.onload = () => {
        bgLayer.style.backgroundImage = `url('${item.bgImage}')`;
        bgLayer.classList.remove('fade-out');
        bgLayer.classList.add('fade-in');
      };
      testBg.onerror = () => {
        bgLayer.style.backgroundImage = item.fallbackGradient;
        bgLayer.classList.remove('fade-out');
        bgLayer.classList.add('fade-in');
      };
      testBg.src = item.bgImage;

      loadPreviewVideo(item);
      infoBlock.classList.remove('switching');
    }, animate ? 140 : 0);

    renderWheel();
  }

  function loadPreviewVideo(gameItem) {
    const item = gameItem || GAMES[activeIndex];
    const candidates = item.videoCandidates && item.videoCandidates.length
      ? item.videoCandidates
      : [item.videoSrc];
    const loadId = ++videoLoadId;
    let candidateIdx = 0;

    previewVideo.pause();
    previewVideo.playsInline = true;
    hasRealVideo = false;
    syncVideoMuteButton();
    syncAudioMix();

    previewPoster.src = item.bgImage;
    previewPoster.style.display = 'block';
    previewVideo.style.display = 'none';
    document.getElementById('previewStatus').textContent = 'MENYIAPKAN VIDEO';
    document.getElementById('videoBox').title = 'Video gameplay sedang dimuat';
    document.getElementById('btnMuteToggle').disabled = true;

    const markVideoReady = () => {
      if (loadId !== videoLoadId) return;
      hasRealVideo = true;
      item.resolvedVideoSrc = previewVideo.currentSrc || candidates[candidateIdx];
      previewPoster.style.display = 'none';
      previewVideo.style.display = 'block';
      document.getElementById('previewStatus').textContent = 'VIDEO GAMEPLAY';
      document.getElementById('videoBox').title = 'Klik untuk memperbesar video gameplay';
      document.getElementById('btnMuteToggle').disabled = false;
      if (document.getElementById('theaterModal').classList.contains('open')) {
        previewVideo.pause();
      } else {
        previewVideo.play().catch(() => {});
      }
      syncAudioMix();
    };

    const tryNextCandidate = () => {
      if (loadId !== videoLoadId) return;
      if (candidateIdx >= candidates.length) {
        hasRealVideo = false;
        previewVideo.style.display = 'none';
        previewPoster.style.display = 'block';
        document.getElementById('previewStatus').textContent = 'ARTWORK GAME';
        document.getElementById('videoBox').title = 'Video gameplay tidak ditemukan atau format tidak didukung browser';
        document.getElementById('btnMuteToggle').disabled = true;
        syncAudioMix();
        return;
      }
      const nextSrc = candidates[candidateIdx++];
      previewVideo.src = nextSrc;
      previewVideo.load();
    };

    previewVideo.onloadeddata = markVideoReady;
    previewVideo.oncanplay = () => {
      if (!hasRealVideo) markVideoReady();
    };
    previewVideo.onerror = () => {
      if (loadId !== videoLoadId) return;
      tryNextCandidate();
    };

    tryNextCandidate();
  }

  previewVideo.addEventListener('volumechange', () => {
    syncVideoMuteButton();
    syncAudioMix();
  });
  previewVideo.addEventListener('play', () => {
    if (
      document.getElementById('theaterModal').classList.contains('open') ||
      gamePlayer.classList.contains('open')
    ) {
      previewVideo.pause();
      previewVideo.muted = true;
      syncVideoMuteButton();
    }
    syncAudioMix();
  });
  previewVideo.addEventListener('pause', syncAudioMix);
  theaterVideo.addEventListener('volumechange', () => {
    syncAudioMix();
  });
  theaterVideo.addEventListener('play', () => {
    if (!document.getElementById('theaterModal').classList.contains('open')) {
      theaterVideo.pause();
    }
    syncAudioMix();
  });
  theaterVideo.addEventListener('pause', syncAudioMix);

  function stepCarousel(delta) {
    if (isScrolling) return;
    isScrolling = true;
    activeIndex = wrapIndex(activeIndex + delta);
    updateShowcase(true);
    setTimeout(() => { isScrolling = false; }, 160);
  }

  function goToIndex(targetIdx) {
    activeIndex = wrapIndex(targetIdx);
    updateShowcase(true);
  }

  /* ================= LANGSUNG MASUK KE GAME SAAT PLAY NOW ================= */
  function launchSelectedGame() {
    const item = GAMES[activeIndex];
    if (item.gameUrl && item.gameUrl.trim() !== '') {
      openGame(item.gameUrl);
    } else {
      window.alert(`Halaman game untuk ${item.title} belum tersedia.`);
    }
  }

  document.getElementById('btnPlayNow').addEventListener('click', launchSelectedGame);
  document.getElementById('promptSelect').addEventListener('click', launchSelectedGame);

  /* ================= KONTROL GESER ATAS / BAWAH ================= */
  window.addEventListener('wheel', (e) => {
    if (document.querySelector('.modal-backdrop.open')) return;
    if (Math.abs(e.deltaY) > 12) {
      stepCarousel(e.deltaY > 0 ? 1 : -1);
    }
  }, { passive: true });

  let touchStartY = 0;
  window.addEventListener('touchstart', (e) => {
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (document.querySelector('.modal-backdrop.open')) return;
    const diffY = touchStartY - e.changedTouches[0].clientY;
    if (Math.abs(diffY) > 35) {
      stepCarousel(diffY > 0 ? 1 : -1);
    }
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    const openModal = document.querySelector('.modal-backdrop.open');
    if (e.key === 'Escape' && openModal) {
      if (openModal.id === 'theaterModal') {
        closeVideoPreviewModal();
      } else {
        openModal.classList.remove('open');
      }
      return;
    }
    if (openModal) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      stepCarousel(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      stepCarousel(-1);
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      stepCarousel(5);
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      stepCarousel(-5);
    } else if (e.key === 'Enter') {
      launchSelectedGame();
    } else if (e.key.toLowerCase() === 'r') {
      triggerRandom();
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      openSearch();
    }
  });

  document.getElementById('btnPrev').addEventListener('click', () => stepCarousel(-1));
  document.getElementById('btnNext').addEventListener('click', () => stepCarousel(1));

  /* ================= VIDEO PREVIEW CONTROLS ================= */
  const btnMuteToggle = document.getElementById('btnMuteToggle');
  btnMuteToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    previewVideo.muted = !previewVideo.muted;
    syncVideoMuteButton();
    syncAudioMix();
  });

  function openVideoPreviewModal() {
    const item = GAMES[activeIndex];
    const modal = document.getElementById('theaterModal');
    const tPoster = document.getElementById('theaterPoster');
    const title = document.getElementById('theaterTitle');
    const loadId = ++theaterLoadId;
    previewMutedBeforeTheater = previewVideo.muted;
    previewVideo.pause();
    previewVideo.muted = true;
    theaterVideo.pause();
    theaterVideo.muted = previewMutedBeforeTheater;
    theaterVideo.style.display = 'none';
    tPoster.src = item.bgImage;
    tPoster.style.display = 'block';
    title.textContent = `Gameplay Preview - ${item.title} (${item.year})`;
    modal.classList.add('open');

    const theaterCandidates = item.resolvedVideoSrc
      ? [item.resolvedVideoSrc, ...(item.videoCandidates || [])]
      : (item.videoCandidates && item.videoCandidates.length ? item.videoCandidates : [item.videoSrc]);
    let theaterIdx = 0;

    theaterVideo.onloadeddata = () => {
      if (loadId !== theaterLoadId) return;
      tPoster.style.display = 'none';
      theaterVideo.style.display = 'block';
      theaterVideo.play().catch(() => {});
      syncAudioMix();
    };
    theaterVideo.onerror = () => {
      if (loadId !== theaterLoadId) return;
      if (theaterIdx < theaterCandidates.length) {
        theaterVideo.src = theaterCandidates[theaterIdx++];
        theaterVideo.load();
        return;
      }
      theaterVideo.pause();
      theaterVideo.style.display = 'none';
      tPoster.style.display = 'block';
      title.textContent = `Game Artwork - ${item.title} (${item.year})`;
      syncAudioMix();
    };
    theaterVideo.src = theaterCandidates[theaterIdx++];
    theaterVideo.load();
    syncAudioMix();
  }

  function closeVideoPreviewModal() {
    document.getElementById('theaterModal').classList.remove('open');
    theaterLoadId++;
    theaterVideo.pause();
    if (hasRealVideo && !gamePlayer.classList.contains('open')) {
      previewVideo.muted = theaterVideo.muted;
      syncVideoMuteButton();
      previewVideo.play().catch(() => {});
    } else {
      previewVideo.muted = previewMutedBeforeTheater;
      syncVideoMuteButton();
    }
    syncAudioMix();
  }

  document.getElementById('videoBox').addEventListener('click', openVideoPreviewModal);

  /* ================= RANDOM & SEARCH ================= */
  function triggerRandom() {
    let next;
    do {
      next = Math.floor(Math.random() * GAMES.length);
    } while (next === activeIndex && GAMES.length > 1);
    goToIndex(next);
  }

  document.getElementById('promptRandom').addEventListener('click', triggerRandom);

  function openSearch() {
    const modal = document.getElementById('searchModal');
    const input = document.getElementById('searchInput');
    document.getElementById('searchTotalLabel').textContent = GAMES.length;
    modal.classList.add('open');
    input.value = '';
    renderSearchList('');
    setTimeout(() => input.focus(), 50);
  }

  function renderSearchList(query) {
    const list = document.getElementById('searchList');
    list.innerHTML = '';
    const q = query.toLowerCase();

    GAMES.forEach((item, idx) => {
      if (
        item.title.toLowerCase().includes(q) ||
        item.developer.toLowerCase().includes(q) ||
        String(item.year).includes(q)
      ) {
        const row = document.createElement('div');
        row.className = 'search-item';
        row.innerHTML = `
          <span><strong class="search-index">#${String(idx + 1).padStart(2, '0')}</strong> <strong>${item.title}</strong></span>
          <span class="search-meta">${item.year} | ${item.developer}</span>
        `;
        row.addEventListener('click', () => {
          goToIndex(idx);
          document.getElementById('searchModal').classList.remove('open');
        });
        list.appendChild(row);
      }
    });
  }

  document.getElementById('searchInput').addEventListener('input', (e) => renderSearchList(e.target.value));
  document.getElementById('promptSearch').addEventListener('click', openSearch);
  document.getElementById('promptMenu').addEventListener('click', () => {
    document.getElementById('menuModal').classList.add('open');
  });
  document.getElementById('promptSkipMusic').addEventListener('click', () => {
    chooseRandomMusic();
    startBackgroundMusic();
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.close;
      if (id === 'theaterModal') {
        closeVideoPreviewModal();
      } else {
        document.getElementById(id).classList.remove('open');
      }
    });
  });

  const gameSidebar = document.getElementById('gameSidebar');
  const sidebarScrim = document.getElementById('sidebarScrim');

  // Atur tombol MENU agar ringkas di tengah atas, semi-transparan, dan bisa digeser (drag)
  const menuToggleStyle = document.createElement('style');
  menuToggleStyle.textContent = `
    #gameMenuToggle {
      top: 8px !important;
      left: 50% !important;
      right: auto !important;
      bottom: auto !important;
      transform: translateX(-50%) !important;
      padding: 4px 10px !important;
      font-size: 10px !important;
      letter-spacing: 0.04em;
      border-radius: 999px !important;
      background: rgba(15, 15, 20, 0.14) !important;
      border: 1px solid rgba(255, 255, 255, 0.18) !important;
      backdrop-filter: none !important;
      box-shadow: none !important;
      opacity: 0;
      transition: opacity 0.2s ease, background 0.2s ease;
      touch-action: none;
      user-select: none;
      cursor: grab;
    }
    #gameMenuToggle.custom-pos {
      transform: none !important;
    }
    #gameMenuToggle.visible {
      opacity: 0.18;
    }
    #gameMenuToggle.visible:hover,
    #gameMenuToggle.visible:active,
    #gameMenuToggle.visible.dragging {
      opacity: 0.95;
      background: rgba(20, 20, 28, 0.88) !important;
      border-color: rgba(255, 255, 255, 0.35) !important;
    }
    #gameMenuToggle.dragging {
      cursor: grabbing;
    }
  `;
  document.head.appendChild(menuToggleStyle);

  let dragActive = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let btnStartLeft = 0;
  let btnStartTop = 0;

  gameMenuToggle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const rect = gameMenuToggle.getBoundingClientRect();
    dragActive = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    btnStartLeft = rect.left;
    btnStartTop = rect.top;
    gameMenuToggle.setPointerCapture(e.pointerId);
  });

  gameMenuToggle.addEventListener('pointermove', (e) => {
    if (!dragActive) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (!dragMoved && Math.hypot(dx, dy) > 5) {
      dragMoved = true;
      gameMenuToggle.classList.add('custom-pos', 'dragging');
    }
    if (dragMoved) {
      const maxX = window.innerWidth - gameMenuToggle.offsetWidth - 8;
      const maxY = window.innerHeight - gameMenuToggle.offsetHeight - 8;
      const nextLeft = Math.max(8, Math.min(maxX, btnStartLeft + dx));
      const nextTop = Math.max(8, Math.min(maxY, btnStartTop + dy));
      gameMenuToggle.style.left = `${nextLeft}px`;
      gameMenuToggle.style.top = `${nextTop}px`;
    }
  });

  function endMenuDrag(e) {
    if (!dragActive) return;
    dragActive = false;
    gameMenuToggle.classList.remove('dragging');
    if (gameMenuToggle.hasPointerCapture(e.pointerId)) {
      gameMenuToggle.releasePointerCapture(e.pointerId);
    }
  }

  gameMenuToggle.addEventListener('pointerup', endMenuDrag);
  gameMenuToggle.addEventListener('pointercancel', endMenuDrag);

  window.addEventListener('resize', () => {
    if (!gameMenuToggle.classList.contains('custom-pos')) return;
    const maxX = Math.max(8, window.innerWidth - gameMenuToggle.offsetWidth - 8);
    const maxY = Math.max(8, window.innerHeight - gameMenuToggle.offsetHeight - 8);
    const curLeft = parseFloat(gameMenuToggle.style.left) || 8;
    const curTop = parseFloat(gameMenuToggle.style.top) || 8;
    gameMenuToggle.style.left = `${Math.max(8, Math.min(maxX, curLeft))}px`;
    gameMenuToggle.style.top = `${Math.max(8, Math.min(maxY, curTop))}px`;
  });

  function openSidebar() {
    gameSidebar.classList.add('open');
    sidebarScrim.classList.add('open');
    gameMenuToggle.classList.remove('visible');
    gameMenuToggle.setAttribute('aria-hidden', 'true');
  }

  function toggleSidebar() {
    if (gameSidebar.classList.contains('open')) {
      closeSidebar();
    } else {
      openSidebar();
    }
  }

  function closeSidebar() {
    gameSidebar.classList.remove('open');
    sidebarScrim.classList.remove('open');
    if (gamePlayer.classList.contains('open')) {
      gameMenuToggle.classList.add('visible');
      gameMenuToggle.setAttribute('aria-hidden', 'false');
    }
  }

  function openGame(url) {
    previewVideo.pause();
    theaterVideo.pause();
    screenTransition.classList.add('active');
    gamePlayer.classList.add('open');
    gamePlayer.setAttribute('aria-hidden', 'false');
    closeSidebar();
    gameFrame.onload = () => {
      if (transitionTimer !== null) clearTimeout(transitionTimer);
      transitionTimer = setTimeout(() => {
        screenTransition.classList.remove('active');
        transitionTimer = null;
      }, 180);
    };
    gameFrame.src = url;
    if (transitionTimer !== null) clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => {
      screenTransition.classList.remove('active');
      transitionTimer = null;
    }, 5000);
    syncAudioMix();
  }

  function returnToLauncher() {
    screenTransition.classList.add('active');
    gamePlayer.classList.remove('open');
    gamePlayer.setAttribute('aria-hidden', 'true');
    closeSidebar();
    gameFrame.onload = null;
    gameFrame.src = 'about:blank';
    gameMenuToggle.classList.remove('visible');
    gameMenuToggle.setAttribute('aria-hidden', 'true');
    if (transitionTimer !== null) clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => {
      screenTransition.classList.remove('active');
      transitionTimer = null;
    }, 260);
    if (hasRealVideo) previewVideo.play().catch(() => {});
    syncAudioMix();
  }

  gameMenuToggle.addEventListener('click', (e) => {
    if (dragMoved) {
      e.preventDefault();
      dragMoved = false;
      return;
    }
    toggleSidebar();
  });
  document.getElementById('sidebarClose').addEventListener('click', closeSidebar);
  sidebarScrim.addEventListener('click', closeSidebar);
  document.getElementById('sidebarHome').addEventListener('click', returnToLauncher);

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    document.getElementById('clockDisplay').textContent = `${hh}:${mm}`;
  }
  setInterval(updateClock, 1000);
  updateClock();

  previewVideo.muted = false;
  theaterVideo.muted = true;
  backgroundMusic.volume = 0;
  backgroundMusic.loop = true;
  backgroundMusic.addEventListener('error', () => {
    console.error(`Background music failed to load: ${backgroundMusic.currentSrc}`);
  });
  chooseRandomMusic();
  document.addEventListener('pointerdown', startBackgroundMusic, { once: true });
  document.addEventListener('keydown', startBackgroundMusic, { once: true });

  updateShowcase(false);
  startBackgroundMusic();
