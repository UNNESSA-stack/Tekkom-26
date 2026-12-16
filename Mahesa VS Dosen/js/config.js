///////////////////////////////////////////////
////////////////// CONFIG.JS //////////////////
///////////////////////////////////////////////
// config.js - Konstanta game + manajemen LocalStorage
// Semua angka "rasa game" (kecepatan, lompat, dsb) ada di sini supaya
// gampang di-tuning tanpa membongkar file lain.
const CONFIG = {
    ///////////////////////////////////////////////
    //////////////////// LAYAR ////////////////////
    ///////////////////////////////////////////////
    W: 1280,
    H: 720,

    ///////////////////////////////////////////////
    ////////////////// END LAYAR //////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////// LAYOUT DUNIA /////////////////
    ///////////////////////////////////////////////
    GROUND_Y: 632,   // garis kaki karakter (di atas aspal)
    PLAYER_X: 250,   // posisi horizontal tengah karakter
    ROAD_H: 235,     // tinggi gambar jalan di layar

    ///////////////////////////////////////////////
    ////////////// END LAYOUT DUNIA ///////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ////////////////// PARALLAX ///////////////////
    ///////////////////////////////////////////////
    PARALLAX: { sky: 0.2, landmark: 0.5, trees: 0.8, road: 1.0 },

    ///////////////////////////////////////////////
    //////////////// END PARALLAX /////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ////////////// KECEPATAN DINAMIS //////////////
    ///////////////////////////////////////////////
    //   v = V_BASE + min( floor(Score/100) * V_STEP , V_BONUS_MAX )
    //   satuan v = piksel per frame pada 60 FPS -> dikali FPS_REF jadi px/detik
    FPS_REF: 60,
    V_BASE: 9.2,        // px/frame pada 60 FPS (9.2 = 552 px/detik)
    V_STEP: 0.20,       // tambahan tiap kelipatan 100 meter
    V_BONUS_MAX: 8.0,   // batas tambahan (v_max) -> maksimal 15.8 px/frame
    METER_PX: 40,       // 1 meter = 40 piksel dunia

    ///////////////////////////////////////////////
    //////////// END KECEPATAN DINAMIS ////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////// FISIKA PEMAIN ////////////////
    ///////////////////////////////////////////////
    GRAVITY: 2900,
    FALL_MULT: 1.22,        // jatuh sedikit lebih cepat dari naik (lebih "snappy")
    MAX_FALL: 1500,
    JUMP_V: -1110,          // lompatan pertama, tombol DITAHAN penuh (tinggi puncak ~210 px)
    JUMP_MIN_H: 167,        // lompatan SEKALI KLIK/TAP setinggi ini (~165 px). Tahan = lebih tinggi lagi
    DOUBLE_JUMP_V: -940,    // lompatan kedua di udara (ditahan penuh)
    DOUBLE_MIN_H: 115,      // tinggi minimal double jump saat hanya di-tap
    JUMP_CUT: 0.45,         // lepas tombol cepat -> sisa kecepatan naik dipotong (tapi tetap >= JUMP_MIN_H)
    JUMP_BUFFER: 0.12,      // tombol lompat ditekan sedikit sebelum mendarat tetap dihitung
    FAST_FALL_V: 1250,      // tekan "bawah" di udara -> jatuh cepat
    SLIDE_MIN: 0.50,        // sekali klik/swipe sudah meluncur selama ini (detik)
    SLIDE_MAX: 1.10,        // tahan = meluncur lebih lama, sampai batas ini
    FLIP_TIME: 0.42,        // durasi putaran saat double jump

    ///////////////////////////////////////////////
    ////////////// END FISIKA PEMAIN //////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    /////////////////// HITBOX ////////////////////
    ///////////////////////////////////////////////
    HIT_STAND: { w: 44, h: 104 },
    HIT_SLIDE: { w: 76, h: 50 },

    ///////////////////////////////////////////////
    ///////////////// END HITBOX //////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ////////////// RINTANGAN & KOIN ///////////////
    ///////////////////////////////////////////////
    HANG_BOTTOM: 74,        // tinggi ujung bawah monyet gantung dari tanah (harus Slide untuk lewat)
    COIN_ARC_PEAK: 105,     // tinggi busur koin di atas rintangan
    TIER_SCORES: [0, 80, 250, 500],   // skor (meter) masuk tingkat kesulitan 1, 2, 3

    ///////////////////////////////////////////////
    //////////// END RINTANGAN & KOIN /////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////// POWER-UP & KENDARAAN /////////////
    ///////////////////////////////////////////////
    MAGNET_TIME: 6,         // detik (GDD)
    MAGNET_RADIUS: 300,     // px, jarak tarik koin
    SHUTTLE_TIME: 12,       // detik (GDD: 10-15)
    PLANE_TIME: 18,         // detik (GDD: 15-20)
    PLANE_EVERY: 1500,      // ramp pesawat muncul tiap kelipatan meter ini
    PLANE_HP: 3,            // "nyawa" saat terbang
    SHIELD_INVULN: 1.2,     // detik kebal setelah perisai/shuttle menyerap tabrakan
    POWER_FIRST: { kopi: 90, helm: 180, key: 320, gun: 230 },        // meter pertama kali power-up muncul
    POWER_EVERY: { kopi: [300, 450], helm: [450, 650], key: [700, 1000], gun: [480, 720] },   // jeda (meter) berikutnya, acak

    ///////////////////////////////////////////////
    ////////// END POWER-UP & KENDARAAN ///////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////// PULPEN LASER /////////////////
    ///////////////////////////////////////////////
    GUN_TIME: 8,            // detik (+1,5 dtk per level upgrade di SHOP)
    GUN_RATE: 0.30,         // jeda antar tembakan (detik)
    GUN_SPEED: 1500,        // kecepatan peluru (px/detik)
    GUN_RANGE: 780,         // target yang lebih jauh dari ini belum ditembak (px di depan moncong)
    GUN_KILL_COINS: 1,      // koin bonus tiap rintangan yang hancur

    ANIMAL_SFX: false,      // suara kucing/monyet saat muncul (dimatikan dulu; ganti true untuk menyalakan)

    ///////////////////////////////////////////////
    ////////////// END PULPEN LASER ///////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ////////////// BOSS DOSEN KILLER //////////////
    ///////////////////////////////////////////////
    BOSS_HP: 5,             // flashdisk yang dibutuhkan untuk mengalahkan boss
    BOSS_SPEED: 640,        // kecepatan lari dikunci stabil selama boss fight (px/detik)
    BOSS_ZOOM: 1.2,         // kamera zoom-in 120%
    BOSS_REWARD: 30,        // koin bonus mengalahkan boss pertama (+10 tiap pertemuan berikutnya)
    BOSS_GAP_SECONDS: 65,   // jeda LARI antar boss dihitung dalam DETIK (bukan meter) supaya tempo tetap pas saat makin cepat
    SHUTTLE_HP: 3,          // Shuttle menahan 3 tabrakan (sama dengan hati pesawat): 2 pertama hanya merusak

    ///////////////////////////////////////////////
    //////////// END BOSS DOSEN KILLER ////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////////// SHOP /////////////////////
    ///////////////////////////////////////////////
    UPGRADE_COST: [120, 200, 320, 480],
    UPGRADE_MAX: 5,
    // 3 karakter utama (sprite: assets/sprites/<id>_*.png). Karakter pertama gratis & dipakai di awal.
    CHARS: [
        { id: 'arka',   name: 'ARKA'  , price: 0,   bio: 'MAHASISWA BARU UNNES. KARAKTER UTAMA GAME, SIAP LARI KE SARJANA.' },
        { id: 'zia',    name: 'ZIA'   , price: 150, bio: 'MAHASISWI ORGANISASI. RAJIN, TAPI SELALU TELAT KELAS PAGI.' },
        { id: 'devan',  name: 'DEVAN' , price: 250, bio: 'ANAK KOS SANTAI. LARINYA KENCANG KALAU PROF. DAMAR MENDEKAT.' },
        { id: 'keysa',  name: 'KEYSA' , price: 450, bio: 'SI RAMBUT PIRANG. SKRIPSI BELUM JALAN, KAKI SUDAH LARI DULUAN.' },
    ],
    POSTER_FILES: ['assets/images/poster.jpg', 'assets/images/poster.png', 'assets/images/poster.webp'],   // taruh poster buatanmu di sini (16:9)

    ///////////////////////////////////////////////
    ////////////////// END SHOP ///////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    /////////////// TEMA PERJALANAN ///////////////
    ///////////////////////////////////////////////
    SEMESTER_M: 500,
    SEMESTERS: 8,

    ///////////////////////////////////////////////
    ///////////// END TEMA PERJALANAN /////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////// DIPAKAI DI SPRINT BERIKUTNYA /////////
    ///////////////////////////////////////////////
    BOSS_EVERY: 1000,
};

// Penyimpanan lokal (High Score, koin, skin, level power-up, mute)
const Store = {
    KEY: 'kampusRush.v1',
    data: {
        best: 0,
        coins: 0,
        muted: false,
        chars: ['arka'],      // karakter yang sudah dibeli
        char: 'arka',           // karakter yang dipakai
        tutorialSeen: false,   // panduan layar penuh sudah pernah dilihat?
        hints: {},             // petunjuk singkat yang sudah ditampilkan (sekali seumur profil)
        powerLevels: { magnet: 1, shuttle: 1, plane: 1, gun: 1 },
        settings: { music: true, sfx: true, shake: true, hints: true },
        stats: { runs: 0, dist: 0, coins: 0, bestCoins: 0, bosses: 0, flights: 0, shuttles: 0, kills: 0, powers: 0, playSec: 0 },
        daily: { date: '', items: [] },   // tantangan harian (lihat missions.js)
    },
    load() {
        try {
            const raw = localStorage.getItem(this.KEY);
            if (!raw) return;
            const d = JSON.parse(raw), D = this.data;
            for (const k of Object.keys(d)) {
                if (D[k] && typeof D[k] === 'object' && !Array.isArray(D[k]) && d[k] && typeof d[k] === 'object') Object.assign(D[k], d[k]);   // gabung objek bertingkat (power level baru tidak hilang)
                else D[k] = d[k];
            }
            const lama = { player: 'arka', salma: 'zia', raka: 'devan', nadia: 'keysa' };   // id lama -> id baru
            if (Array.isArray(D.chars)) D.chars = D.chars.map(c => lama[c] || c);
            if (lama[D.char]) D.char = lama[D.char];
            if (!Array.isArray(D.chars) || !D.chars.length) D.chars = ['arka'];
            if (!D.chars.includes('arka')) D.chars.unshift('arka');   // karakter asli selalu dimiliki
            if (!CONFIG.CHARS.some(c => c.id === D.char) || !D.chars.includes(D.char)) D.char = D.chars[0];
            delete D.skins; delete D.skin;                    // sistem skin lama (Sprint 4) diganti karakter
        } catch (e) { /* mode privat / diblokir: abaikan saja */ }
    },
    save() {
        try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { }
    },
    reset() {
        try { localStorage.removeItem(this.KEY); } catch (e) { }
    },
};

    ///////////////////////////////////////////////
    ////// END DIPAKAI DI SPRINT BERIKUTNYA ///////
    ///////////////////////////////////////////////
