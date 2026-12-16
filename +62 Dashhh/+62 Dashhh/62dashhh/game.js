/*
 * +62dashhh
 * Game endless runner menggunakan HTML Canvas.
 * Pemain terus berlari melewati rintangan yang muncul berulang
 * hingga permainan berakhir.
 */
(() => {
  'use strict';

  // ===== PENGATURAN DASAR =====
  // Ukuran arena dan pengaturan waktu simulasi.
  const LEBAR_KANVAS = 960,
    TINGGI_KANVAS = 540,
    POSISI_LANTAI = 442,
    LANGKAH_SIMULASI = 1 / 120;
  const JEDA_PERGANTIAN_LATAR = 30,
    DURASI_TRANSISI_LATAR = 6,
    DURASI_TERBANG = 12;
  const DURASI_KALAH = 1.45;
  const JARAK_ANTAR_RUPIAH = 52,
    JUMLAH_RUPIAH = 5,
    JARAK_KELOMPOK_RUPIAH = 140;
  const GULIRAN_AWAL_DUNIA = 640;
  const POSISI_X_PRATINJAU_MENU = 682,
    DURASI_PRATINJAU_MENU = 0.85;
  const ambilElemen = (id) => document.getElementById(id);
  const kanvas = ambilElemen('game'),
    konteksKanvas = kanvas.getContext('2d', { alpha: false });
  const batasiNilai = (nilai, batasMinimum, batasMaksimum) =>
    Math.max(batasMinimum, Math.min(batasMaksimum, nilai));
  const campurNilai = (nilaiAwal, nilaiAkhir, faktorInterpolasi) =>
    nilaiAwal + (nilaiAkhir - nilaiAwal) * faktorInterpolasi;
  const dekatiNilai = (nilaiAwal, nilaiTujuan, laju, selangWaktu) =>
    campurNilai(nilaiAwal, nilaiTujuan, 1 - Math.exp(-laju * selangWaktu));
  const acakAntara = (nilaiMinimum, nilaiMaksimum) =>
    nilaiMinimum + Math.random() * (nilaiMaksimum - nilaiMinimum);
  const bagianHari = ['siang', 'sore', 'malam'];
  const penyimpananLokal = {
    get(kunci, nilaiCadangan) {
      try {
        const nilai = localStorage.getItem('okydash:' + kunci);
        return nilai ? JSON.parse(nilai) : nilaiCadangan;
      } catch {
        return nilaiCadangan;
      }
    },
    set(kunci, nilai) {
      try {
        localStorage.setItem('okydash:' + kunci, JSON.stringify(nilai));
        return true;
      } catch {
        return false;
      }
    },
  };
  // ===== PENGATURAN AUDIO DAN AKSESIBILITAS =====
  // Preferensi audio dan aksesibilitas disimpan di browser.
  const pengaturanTersimpan = penyimpananLokal.get('settings', {}) || {};
  const pengaturan = {
    sfx: pengaturanTersimpan.sfx !== false,
    music: pengaturanTersimpan.music === true,
    muted: pengaturanTersimpan.muted === true,
    volume: batasiNilai(Number(pengaturanTersimpan.volume ?? 0.25) || 0, 0, 1),
    reduced: !!pengaturanTersimpan.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
  let rekorTerbaik = Number(penyimpananLokal.get('best', 0)) || 0;
  let statusPermainan = 'menu',
    siap = false,
    waktuSimulasi = 0,
    guliranDunia = GULIRAN_AWAL_DUNIA,
    kamera = 0;
  let sesiPermainan,
    pemain,
    aset = {},
    kumpulanSprite = { ground: {}, air: {} },
    temaKota = {},
    lapisanKota;
  let kemunculanObjekAktif = true;
  let daftarRintangan = [],
    daftarBarang = [],
    daftarPartikel = [];
  let tombolDitekan = new Set(),
    penyanggaLompatan = 0,
    hitungMundur = 0,
    waktuNotifikasi = 0,
    pewaktuPemberitahuan,
    waktuPratinjauMenu = 0;
  let waktuDunia = 0,
    suasanaAktif = 'siang',
    campuranTema = 0,
    suasanaBerikutnya = 'siang';
  let bingkaiSebelumnya = 0,
    penumpukWaktu = 0,
    waktuPanelInfo = 0;
  let guliranSebelumnya = GULIRAN_AWAL_DUNIA,
    kameraSebelumnya = 0,
    faktorInterpolasiRender = 1;
  let konteksAudio,
    audioUtama,
    ketukanBerikutnya = 0,
    ketukan = 0;
  let kondisiKalah = null,
    statusSebelumJeda = 'playing';
  // ===== DATA KARAKTER DAN ASET =====
  // Daftar animasi sprite dan katalog aset dimuat dari folder data/.
  const manifestAsli = window.OKYDASH_SPRITES || { ground: {}, air: {}, frameDuration: {} };
  const kumpulanKarakter = {
    oky: { label: 'OKY', manifest: manifestAsli },
    ...(window.OKYDASH_CHARACTERS || {}),
  };
  let idKarakter = penyimpananLokal.get('character', 'oky');
  if (!Object.hasOwn(kumpulanKarakter, idKarakter)) idKarakter = 'oky';
  let manifestAnimasi = kumpulanKarakter[idKarakter].manifest;
  const kumpulanSpriteKarakter = {};
  const katalogAset = window.OKYDASH_CATALOG || { ground: [], air: [], items: {} };
  const dataLampuKota = window.DASH62_LIGHTING || {};
  const cacheGambar = new Map(),
    cacheGambarObjek = new Map();
  const temaRintangan = new Map();
  let lapisanCampuranRintangan;
  const titikJangkarSprite = new WeakMap();
  const asetGagalDimuat = [];

  // ===== PERSIAPAN PERMAINAN =====
  // Inisialisasi permainan dan kondisi awal karakter.
  function aturUlangPermainan() {
    sesiPermainan = {
      time: 0,
      distance: 0,
      speed: 235,
      score: 0,
      money: 0,
      moneyGroup: 0,
      aspirations: 0,
      health: 3,
      energy: 0,
      nextObstacle: 3.1,
      nextAirObstacle: Infinity,
      lastAirLane: -1,
      airSpawnCount: 0,
      nextMoney: 1.2,
      nextAspiration: 6.5,
      nextWing: 4.5,
      milestone: 500,
      boostCount: 0,
      wingsCollected: 0,
      dashTime: 0,
      dustTimer: 0,
    };
    pemain = {
      x: 210,
      y: POSISI_LANTAI - 86,
      prevX: 210,
      prevY: POSISI_LANTAI - 86,
      vx: 0,
      width: 76,
      height: 86,
      vy: 0,
      gaitRate: 1,
      grounded: true,
      hasWings: false,
      flight: 'none',
      flightTime: 0,
      landingY: 0,
      hurt: 0,
      invulnerable: 0,
      animTime: 0,
      prevAnimTime: 0,
      animation: 'idle',
      animationGroup: 'ground',
      prevAnimation: 'idle',
      prevAnimationGroup: 'ground',
    };
    daftarRintangan = [];
    daftarBarang = [];
    daftarPartikel = [];
    tombolDitekan.clear();
    penyanggaLompatan = 0;
    kamera = 0;
    guliranSebelumnya = guliranDunia;
    kameraSebelumnya = 0;
    faktorInterpolasiRender = 1;
    kondisiKalah = null;
    statusSebelumJeda = 'playing';
  }
  aturUlangPermainan();

  // ===== PEMUATAN ASET =====
  // Pemuatan gambar dan sprite.
  function muatGambar(alamatGambar) {
    if (cacheGambar.has(alamatGambar)) return cacheGambar.get(alamatGambar);
    const prosesMuatGambar = new Promise((selesaiMuat) => {
      const gambar = new Image();
      gambar.onload = () => {
        gambar.onload = null;
        gambar.onerror = null;
        const titikJangkar = manifestAsli.anchors?.[alamatGambar];
        if (titikJangkar) titikJangkarSprite.set(gambar, titikJangkar);
        selesaiMuat(gambar);
      };
      gambar.onerror = () => {
        gambar.onload = null;
        gambar.onerror = null;
        asetGagalDimuat.push(alamatGambar);
        selesaiMuat(null);
      };
      // Versi baru membuat browser memuat ulang gambar.
      gambar.src = `${alamatGambar}?v=${katalogAset.version || '1'}`;
    });
    cacheGambar.set(alamatGambar, prosesMuatGambar);
    return prosesMuatGambar;
  }
  async function muatKumpulanSpriteKarakter(id) {
    const konfigurasiAnimasi = kumpulanKarakter[id].manifest,
      kumpulanData = { ground: {}, air: {} };
    for (const kelompok of ['ground', 'air'])
      for (const nama of Object.keys(konfigurasiAnimasi[kelompok] || {})) {
        // Pose OKY dibaca dari folder DARAT dan UDARA.
        const daftarSumber = konfigurasiAnimasi[kelompok][nama];
        kumpulanData[kelompok][nama] = (
          await Promise.all(
            daftarSumber.map(async (sumber) => {
              if (typeof sumber === 'string') return muatGambar(sumber);
              const gambar = await muatGambar(sumber.src);
              return gambar
                ? { image: gambar, rect: sumber.rect, anchor: sumber.anchor, scale: sumber.scale || 1 }
                : null;
            }),
          )
        ).filter(Boolean);
      }
    return kumpulanData;
  }
  async function muatSeluruhAset() {
    const daftarPemuatan = [];
    for (const suasana of bagianHari) {
      daftarPemuatan.push(['skyline_' + suasana, `assets/backgrounds/skyline_${suasana}.png`]);
      daftarPemuatan.push(['road_' + suasana, `assets/backgrounds/jalan_${suasana}.png`]);
      daftarPemuatan.push(['cloud_' + suasana, `assets/clouds/awan_${suasana}.png`]);
      daftarPemuatan.push(['bank_' + suasana, `assets/clouds/lapisan_awan_${suasana}.png`]);
    }
    for (const kawasan of katalogAset.backgrounds) {
      if (kawasan.variants)
        for (const suasana of bagianHari)
          daftarPemuatan.push(['district_' + kawasan.id + '_' + suasana, kawasan.variants[suasana]]);
      else daftarPemuatan.push(['district_' + kawasan.id, kawasan.src]);
    }
    const hasilPemuatan = await Promise.all(
      daftarPemuatan.map(async ([kunci, alamatGambar]) => [kunci, await muatGambar(alamatGambar)]),
    );
    aset = Object.fromEntries(hasilPemuatan);
    siapkanTemaKota();
    const daftarObjek = [...katalogAset.ground, ...katalogAset.air, ...Object.values(katalogAset.items).flat()];
    await Promise.all(
      daftarObjek.map(async (dataObjek) => {
        cacheGambarObjek.set(dataObjek.src, await muatGambar(dataObjek.src));
      }),
    );
    siapkanTemaRintangan();
    await Promise.all(
      Object.keys(kumpulanKarakter).map(async (id) => {
        kumpulanSpriteKarakter[id] = await muatKumpulanSpriteKarakter(id);
      }),
    );
    kumpulanSprite = kumpulanSpriteKarakter[idKarakter];
    siap = true;
    ambilElemen('start-button').disabled = false;
    perbaruiPilihanKarakter();
    if (asetGagalDimuat.length)
      tampilkanPemberitahuan('Beberapa aset gagal dimuat. Periksa kembali isi folder assets.');
  }
  ambilElemen('start-button').disabled = true;

  // ===== LATAR DAN LINGKUNGAN KOTA =====
  // Latar kota, awan, dan pergantian suasana.
  const langit = {
    siang: ['#0587ec', '#8addf5', '#fff4a1'],
    sore: ['#594497', '#ffb467', '#fff2a0'],
    malam: ['#071442', '#143c7f', '#d3efff'],
  };
  const nilaiWarnaRgb = (kodeHeksadesimal) =>
    [1, 3, 5].map((indeksLoop) =>
      parseInt(kodeHeksadesimal.slice(indeksLoop, indeksLoop + 2), 16),
    );
  function campurWarna(warnaAwal, warnaAkhir, faktorInterpolasi) {
    const warnaPertamaRgb = nilaiWarnaRgb(warnaAwal),
      warnaKeduaRgb = nilaiWarnaRgb(warnaAkhir);
    return `rgb(${warnaPertamaRgb
      .map((posisiX, indeksLoop) =>
        Math.round(campurNilai(posisiX, warnaKeduaRgb[indeksLoop], faktorInterpolasi)),
      )
      .join(',')})`;
  }
  // Waktu latar hanya berjalan selama permainan aktif.
  function tentukanFaseHari(waktuBerlalu) {
    const siklusHari = Math.floor(Math.max(0, waktuBerlalu) / JEDA_PERGANTIAN_LATAR);
    const sisaWaktu = Math.max(0, waktuBerlalu) % JEDA_PERGANTIAN_LATAR;
    const suasana = bagianHari[siklusHari % bagianHari.length];
    const sedangMemudar = siklusHari > 0 && sisaWaktu < DURASI_TRANSISI_LATAR;
    const faktorInterpolasi = sedangMemudar ? batasiNilai(sisaWaktu / DURASI_TRANSISI_LATAR, 0, 1) : 0;
    return {
      from: sedangMemudar ? bagianHari[(siklusHari - 1) % bagianHari.length] : suasana,
      to: suasana,
      mix: faktorInterpolasi * faktorInterpolasi * (3 - 2 * faktorInterpolasi),
      mood: suasana,
      remaining: JEDA_PERGANTIAN_LATAR - sisaWaktu,
    };
  }
  function perbaruiTema() {
    const fase = tentukanFaseHari(waktuDunia);
    suasanaAktif = fase.from;
    suasanaBerikutnya = fase.to;
    campuranTema = fase.mix;
    ambilElemen('location-label').textContent = kawasanSaatIni().label;
    ambilElemen('arena').classList.toggle('night', fase.mood === 'malam');
  }
  function gambarLangit() {
    const warnaSaatIni = langit[suasanaAktif],
      paletWarnaBerikutnya = langit[suasanaBerikutnya];
    const gradienWarna = konteksKanvas.createLinearGradient(0, 0, 0, TINGGI_KANVAS);
    gradienWarna.addColorStop(0, campurWarna(warnaSaatIni[0], paletWarnaBerikutnya[0], campuranTema));
    gradienWarna.addColorStop(1, campurWarna(warnaSaatIni[1], paletWarnaBerikutnya[1], campuranTema));
    konteksKanvas.fillStyle = gradienWarna;
    konteksKanvas.fillRect(0, 0, LEBAR_KANVAS, TINGGI_KANVAS);
    const kondisiMalam =
      (suasanaAktif === 'malam' ? 1 - campuranTema : 0) + (suasanaBerikutnya === 'malam' ? campuranTema : 0);
    if (kondisiMalam > 0) {
      konteksKanvas.save();
      konteksKanvas.globalAlpha = kondisiMalam;
      konteksKanvas.fillStyle = '#e5e7c0';
      for (let indeksLoop = 0; indeksLoop < 90; indeksLoop++) {
        const posisiX = (indeksLoop * 157 + 83) % LEBAR_KANVAS,
          posisiY = (indeksLoop * 67 + 27) % 280;
        konteksKanvas.fillRect(posisiX, posisiY, indeksLoop % 4 ? 2 : 3, 2);
        if (indeksLoop % 17 === 0) {
          konteksKanvas.fillRect(posisiX - 3, posisiY + 1, 8, 1);
          konteksKanvas.fillRect(posisiX + 1, posisiY - 3, 1, 8);
        }
      }
      konteksKanvas.restore();
    }
    konteksKanvas.save();
    konteksKanvas.globalAlpha = 0.9;
    konteksKanvas.fillStyle = campurWarna(warnaSaatIni[2], paletWarnaBerikutnya[2], campuranTema);
    const posisiYLangit = campurNilai(
      suasanaAktif === 'sore' ? 136 : 91,
      suasanaBerikutnya === 'sore' ? 136 : 91,
      campuranTema,
    );
    konteksKanvas.fillRect(762, posisiYLangit - 23, 44, 48);
    konteksKanvas.fillRect(754, posisiYLangit - 15, 60, 32);
    konteksKanvas.fillRect(770, posisiYLangit - 29, 28, 60);
    if (kondisiMalam > 0) {
      // Gambar bulan di dalam siluetnya.
      konteksKanvas.globalAlpha = kondisiMalam * 0.45;
      konteksKanvas.fillStyle = '#74a9d0';
      konteksKanvas.fillRect(767, posisiYLangit - 16, 10, 8);
      konteksKanvas.fillRect(762, posisiYLangit - 1, 7, 12);
      konteksKanvas.fillRect(786, posisiYLangit + 9, 11, 7);
      konteksKanvas.fillRect(787, posisiYLangit - 22, 7, 5);
    }
    konteksKanvas.restore();
    // Garis tipis memberi tekstur pada langit tanpa menambah lapisan awan.
    konteksKanvas.fillStyle = '#fff9dc0c';
    for (let posisiY = 180; posisiY < 370; posisiY += 24) konteksKanvas.fillRect(0, posisiY, LEBAR_KANVAS, 2);
  }
  const guliranVisual = () => campurNilai(guliranSebelumnya, guliranDunia, faktorInterpolasiRender);
  const kameraVisual = () => campurNilai(kameraSebelumnya, kamera, faktorInterpolasiRender);
  const posisiXVisual = (objek) => campurNilai(objek.prevX ?? objek.x, objek.x, faktorInterpolasiRender);
  const posisiYVisual = (objek) => campurNilai(objek.prevY ?? objek.y, objek.y, faktorInterpolasiRender);
  const waktuAnimasiVisual = (faktorInterpolasi = faktorInterpolasiRender) =>
    pemain.prevAnimation === pemain.animation && pemain.prevAnimationGroup === pemain.animationGroup
      ? campurNilai(pemain.prevAnimTime, pemain.animTime, faktorInterpolasi)
      : pemain.animTime;
  function simpanPosisiLama() {
    guliranSebelumnya = guliranDunia;
    kameraSebelumnya = kamera;
    pemain.prevAnimTime = pemain.animTime;
    pemain.prevAnimation = pemain.animation;
    pemain.prevAnimationGroup = pemain.animationGroup;
    for (const objek of [pemain, ...daftarRintangan, ...daftarBarang, ...daftarPartikel]) {
      objek.prevX = objek.x;
      objek.prevY = objek.y;
    }
  }
  function aturTransformasiKamera(sedangMenggambar = false) {
    const tingkat = sedangMenggambar ? kameraVisual() : kamera;
    const skala = 1 - tingkat * 0.16;
    return { scale: skala, x: (LEBAR_KANVAS / 2) * (1 - skala), y: TINGGI_KANVAS * (1 - skala) + tingkat * 68 };
  }
  // Hitung tepi ubin bersama agar tidak ada celah.
  function hitungPosisiUbin(lebar, pergeseran, sisiKiri, sisiKanan) {
    const posisiPertama = Math.floor((sisiKiri + pergeseran) / lebar) - 1;
    const posisiTerakhir = Math.ceil((sisiKanan + pergeseran) / lebar) + 1;
    const daftarUbin = [];
    for (let indeksData = posisiPertama; indeksData <= posisiTerakhir; indeksData++) {
      const posisiX = Math.round(indeksData * lebar - pergeseran),
        posisiAkhir = Math.round((indeksData + 1) * lebar - pergeseran);
      daftarUbin.push({ x: posisiX, width: posisiAkhir - posisiX, index: indeksData });
    }
    return daftarUbin;
  }
  function ulangiGambar(gambar, pergeseran, posisiY = 0, tinggi = TINGGI_KANVAS, opasitas = 1) {
    if (!gambar) return;
    const lebar = (tinggi * gambar.width) / gambar.height;
    const transformasi = aturTransformasiKamera(true);
    const sisiKiri = -transformasi.x / transformasi.scale,
      sisiKanan = (LEBAR_KANVAS - transformasi.x) / transformasi.scale;
    konteksKanvas.save();
    konteksKanvas.globalAlpha = opasitas;
    for (const ubin of hitungPosisiUbin(lebar, pergeseran, sisiKiri, sisiKanan))
      konteksKanvas.drawImage(gambar, ubin.x, posisiY, ubin.width, tinggi);
    konteksKanvas.restore();
  }
  function gambarAwan(lapisanDepan = false) {
    const tingkatKamera = kameraVisual();
    if (lapisanDepan && tingkatKamera < 0.02) return;
    const gambar = aset['cloud_' + suasanaAktif];
    const gambarBerikutnya = aset['cloud_' + suasanaBerikutnya];
    if (!gambar) return;
    const kecepatan = lapisanDepan ? 0.76 : 0.11;
    const pergeseran = guliranVisual() * kecepatan + waktuSimulasi * (lapisanDepan ? 15 : 5);
    const periode = lapisanDepan ? 620 : 1050;
    const kumpulanAwan = lapisanDepan
      ? [
          [100, 155, 250],
          [440, 300, 190],
        ]
      : [
          [20, 89, 220],
          [310, 45, 275],
          [680, 135, 190],
          [915, 60, 225],
        ];
    konteksKanvas.save();
    konteksKanvas.globalAlpha = lapisanDepan ? tingkatKamera * 0.48 : 0.8;
    for (const [posisiAsalX, posisiAsalY, lebar] of kumpulanAwan) {
      const posisiY = posisiAsalY + (lapisanDepan ? tingkatKamera * 10 : tingkatKamera * 20),
        tinggi = (lebar * gambar.height) / gambar.width;
      const titikAwal = posisiAsalX - pergeseran;
      const posisiPertama = Math.floor((-lebar - titikAwal) / periode),
        posisiTerakhir = Math.ceil((LEBAR_KANVAS - titikAwal) / periode);
      const opasitas = konteksKanvas.globalAlpha;
      for (let indeksData = posisiPertama; indeksData <= posisiTerakhir; indeksData++) {
        const posisiX = Math.round(titikAwal + indeksData * periode);
        konteksKanvas.globalAlpha = opasitas * (1 - campuranTema);
        konteksKanvas.drawImage(gambar, posisiX, Math.floor(posisiY), lebar, tinggi);
        if (campuranTema > 0 && gambarBerikutnya) {
          konteksKanvas.globalAlpha = opasitas * campuranTema;
          konteksKanvas.drawImage(gambarBerikutnya, posisiX, Math.floor(posisiY), lebar, tinggi);
        }
      }
      konteksKanvas.globalAlpha = opasitas;
    }
    konteksKanvas.restore();
  }
  function aturTransformasiAdegan() {
    const transformasi = aturTransformasiKamera(true);
    konteksKanvas.translate(transformasi.x, transformasi.y);
    konteksKanvas.scale(transformasi.scale, transformasi.scale);
  }
  function gambarLapisanAwan(lapisanDepan = false) {
    const tingkatKamera = kameraVisual();
    if (tingkatKamera < 0.001) return;
    konteksKanvas.save();
    const tinggi = lapisanDepan ? 180 : 142;
    const posisiY = TINGGI_KANVAS - tinggi + (1 - tingkatKamera) * 100;
    const pergeseran = guliranVisual() * (lapisanDepan ? 0.58 : 0.18);
    ulangiGambar(
      aset['bank_' + suasanaAktif],
      pergeseran,
      posisiY,
      tinggi,
      tingkatKamera * (lapisanDepan ? 0.92 : 0.63) * (1 - campuranTema),
    );
    if (campuranTema > 0)
      ulangiGambar(
        aset['bank_' + suasanaBerikutnya],
        pergeseran,
        posisiY,
        tinggi,
        tingkatKamera * campuranTema * (lapisanDepan ? 0.92 : 0.63),
      );
    konteksKanvas.restore();
  }
  function gambarKota() {
    konteksKanvas.save();
    aturTransformasiAdegan();
    ulangiGambar(aset['skyline_' + suasanaAktif], guliranVisual() * 0.11, 0, TINGGI_KANVAS);
    if (campuranTema > 0)
      ulangiGambar(aset['skyline_' + suasanaBerikutnya], guliranVisual() * 0.11, 0, TINGGI_KANVAS, campuranTema);
    konteksKanvas.restore();
    gambarDetailKota();
  }
  function lebarUbinKota() {
    const dataLatar = katalogAset.background;
    return Math.round((dataLatar.bounds[2] * dataLatar.height) / dataLatar.bounds[3]);
  }
  function jarakUbinKota() {
    return lebarUbinKota() - katalogAset.background.blend;
  }
  function tentukanKawasan(indeksData) {
    const nilaiNormal =
      ((indeksData % katalogAset.backgrounds.length) + katalogAset.backgrounds.length) %
      katalogAset.backgrounds.length;
    return { ...katalogAset.backgrounds[nilaiNormal], index: nilaiNormal };
  }
  function kawasanSaatIni() {
    const titikTengahX = statusPermainan === 'menu' ? POSISI_X_PRATINJAU_MENU + 54 : pemain.x + pemain.width / 2;
    return tentukanKawasan(Math.floor((guliranDunia * 0.27 + titikTengahX) / jarakUbinKota()));
  }
  function susunUbinKawasan(pergeseran, sisiKiri, sisiKanan) {
    const jarakLangkah = jarakUbinKota(),
      lebar = lebarUbinKota(),
      daftarUbin = [];
    for (
      let indeksData = Math.floor((sisiKiri + pergeseran) / jarakLangkah) - 2;
      indeksData <= Math.ceil((sisiKanan + pergeseran) / jarakLangkah) + 1;
      indeksData++
    ) {
      daftarUbin.push({
        index: indeksData,
        district: tentukanKawasan(indeksData).id,
        x: Math.round(indeksData * jarakLangkah - pergeseran),
        width: lebar,
      });
    }
    return daftarUbin;
  }
  function buatPermukaanGambar(lebar, tinggi) {
    const permukaanGambar =
      typeof OffscreenCanvas === 'function'
        ? new OffscreenCanvas(lebar, tinggi)
        : document.createElement('canvas');
    permukaanGambar.width = lebar;
    permukaanGambar.height = tinggi;
    return permukaanGambar;
  }
  function gambarLampuKota(konteksGambar, kawasan, suasana, lebar, tinggi) {
    const pencahayaan = dataLampuKota[kawasan.id];
    if (suasana === 'siang' || !pencahayaan) return;
    // Koordinat lampu dibaca dari data/lighting.js.
    const [, , lebarSumber, tinggiSumber] = kawasan.bounds,
      cahaya = buatPermukaanGambar(lebarSumber, tinggiSumber),
      cahayaPendar = cahaya.getContext('2d');
    cahayaPendar.fillStyle = '#ffde93';
    for (const persegiPanjang of pencahayaan.windowPixels) cahayaPendar.fillRect(...persegiPanjang);
    cahayaPendar.fillStyle = '#fff1b3';
    for (const persegiPanjang of pencahayaan.lampPixels) cahayaPendar.fillRect(...persegiPanjang);
    for (const [posisiX, posisiY] of pencahayaan.lampCenters) {
      cahayaPendar.fillStyle = '#ffc85e18';
      cahayaPendar.fillRect(posisiX - 12, posisiY - 11, 24, 24);
      cahayaPendar.fillStyle = '#ffda8540';
      cahayaPendar.fillRect(posisiX - 7, posisiY - 6, 14, 14);
    }
    konteksGambar.save();
    konteksGambar.filter = 'none';
    konteksGambar.globalAlpha = suasana === 'malam' ? 0.88 : 0.32;
    konteksGambar.drawImage(cahaya, 0, 0, lebar, tinggi);
    konteksGambar.restore();
  }
  function siapkanTemaKota() {
    const lebar = lebarUbinKota(),
      tinggi = katalogAset.background.height,
      tepi = katalogAset.background.blend;
    const penyaringWarna = {
      siang: 'none',
      sore: 'sepia(0.32) saturate(1.15) hue-rotate(-12deg) brightness(0.86)',
      malam: 'brightness(0.5) saturate(0.85) hue-rotate(12deg)',
    };
    for (const kawasan of katalogAset.backgrounds)
      for (const suasana of bagianHari) {
        const sumber =
          aset['district_' + kawasan.id + '_' + suasana] || aset['district_' + kawasan.id];
        if (!sumber) continue;
        const permukaanGambar = buatPermukaanGambar(lebar, tinggi);
        const konteksGambar = permukaanGambar.getContext('2d');
        konteksGambar.imageSmoothingEnabled = false;
        konteksGambar.filter = kawasan.variants ? 'none' : penyaringWarna[suasana];
        konteksGambar.drawImage(sumber, ...kawasan.bounds, 0, 0, lebar, tinggi);
        gambarLampuKota(konteksGambar, kawasan, suasana, lebar, tinggi);
        konteksGambar.filter = 'none';
        konteksGambar.globalCompositeOperation = 'destination-in';
        const masker = konteksGambar.createLinearGradient(0, 0, lebar, 0);
        masker.addColorStop(0, '#fff0');
        masker.addColorStop(tepi / lebar, '#ffff');
        masker.addColorStop(1 - tepi / lebar, '#ffff');
        masker.addColorStop(1, '#fff0');
        konteksGambar.fillStyle = masker;
        konteksGambar.fillRect(0, 0, lebar, tinggi);
        temaKota[kawasan.id + ':' + suasana] = permukaanGambar;
      }
    lapisanKota = buatPermukaanGambar(LEBAR_KANVAS, TINGGI_KANVAS);
  }
  function gambarDetailKota() {
    if (!lapisanKota) return;
    const konteksGambar = lapisanKota.getContext('2d'),
      definisi = katalogAset.background;
    const areaTampilan = aturTransformasiKamera(true),
      sisiKiri = -areaTampilan.x / areaTampilan.scale,
      sisiKanan = (LEBAR_KANVAS - areaTampilan.x) / areaTampilan.scale;
    konteksGambar.setTransform(1, 0, 0, 1, 0, 0);
    konteksGambar.clearRect(0, 0, LEBAR_KANVAS, TINGGI_KANVAS);
    konteksGambar.imageSmoothingEnabled = false;
    konteksGambar.save();
    konteksGambar.translate(areaTampilan.x, areaTampilan.y);
    konteksGambar.scale(areaTampilan.scale, areaTampilan.scale);
    // Gabungkan transparansi agar batas antarkawasan tetap halus.
    konteksGambar.globalCompositeOperation = 'lighter';
    for (const ubin of susunUbinKawasan(guliranVisual() * 0.27, sisiKiri, sisiKanan)) {
      const gambarLama = temaKota[ubin.district + ':' + suasanaAktif],
        gambarBerikutnya = temaKota[ubin.district + ':' + suasanaBerikutnya];
      konteksGambar.globalAlpha = 1 - campuranTema;
      if (gambarLama) konteksGambar.drawImage(gambarLama, ubin.x, definisi.baseline - definisi.height);
      if (campuranTema > 0 && gambarBerikutnya) {
        konteksGambar.globalAlpha = campuranTema;
        konteksGambar.drawImage(gambarBerikutnya, ubin.x, definisi.baseline - definisi.height);
      }
    }
    konteksGambar.restore();
    konteksKanvas.drawImage(lapisanKota, 0, 0);
  }
  function gambarJalan() {
    konteksKanvas.save();
    aturTransformasiAdegan();
    ulangiGambar(aset['road_' + suasanaAktif], guliranVisual(), 426, 114);
    if (campuranTema > 0) ulangiGambar(aset['road_' + suasanaBerikutnya], guliranVisual(), 426, 114, campuranTema);
    konteksKanvas.restore();
  }

  //  ANIMASI DAN GAMBAR KARAKTER 
  // Animasi karakter dipilih berdasarkan posisi dan aksi yang sedang dilakukan.
  function aturAnimasiPemain(nama, kelompok = 'ground', mulaiUlang = false) {
    if (!mulaiUlang && pemain.animation === nama && pemain.animationGroup === kelompok) return false;
    pemain.animation = pemain.prevAnimation = nama;
    pemain.animationGroup = pemain.prevAnimationGroup = kelompok;
    pemain.animTime = pemain.prevAnimTime = 0;
    return true;
  }
  // Bingkai animasi mengikuti waktu agar gerak tetap konsisten.
  function indeksBingkaiSprite(kelompok, nama, waktu) {
    const daftarBingkai = kumpulanSprite[kelompok][nama]?.length
      ? kumpulanSprite[kelompok][nama]
      : kumpulanSprite[kelompok].idle || [];
    const durasi = (manifestAnimasi.frameDuration?.[nama] || 120) / 1000;
    const berulang = ['idle', 'run', 'fly', 'up', 'down', 'boost'].includes(nama);
    if (!daftarBingkai.length) return 0;
    const indeksData = Math.floor(Math.max(0, waktu) / durasi);
    return berulang ? indeksData % daftarBingkai.length : Math.min(indeksData, daftarBingkai.length - 1);
  }
  function ambilBingkaiSprite(kelompok, nama, waktu) {
    const daftarBingkai = kumpulanSprite[kelompok][nama]?.length
      ? kumpulanSprite[kelompok][nama]
      : kumpulanSprite[kelompok].idle || [];
    return daftarBingkai[indeksBingkaiSprite(kelompok, nama, waktu)] || null;
  }
  function sesuaikanUkuranGambar(gambar, posisiX, posisiY, lebar, tinggi, batasGambar = null) {
    const batasSumber = batasGambar || [0, 0, gambar.width, gambar.height];
    const skala = Math.min(lebar / batasSumber[2], tinggi / batasSumber[3]);
    const lebarTujuan = batasSumber[2] * skala,
      tinggiTujuan = batasSumber[3] * skala;
    konteksKanvas.drawImage(
      gambar,
      ...batasSumber,
      Math.round(posisiX + (lebar - lebarTujuan) / 2),
      Math.round(posisiY + tinggi - tinggiTujuan),
      Math.round(lebarTujuan),
      Math.round(tinggiTujuan),
    );
  }
  function gambarDataObjek(dataObjek, posisiX, posisiY, lebar, tinggi) {
    const gambar = cacheGambarObjek.get(dataObjek?.src);
    if (gambar) sesuaikanUkuranGambar(gambar, posisiX, posisiY, lebar, tinggi, dataObjek.bounds);
  }
  function siapkanTemaRintangan() {
    for (const dataObjek of [...katalogAset.ground, ...katalogAset.air]) {
      const animasi = dataObjek.animation;
      const sumber = cacheGambarObjek.get(dataObjek.src);
      if (!sumber) continue;
      const daftarBingkai = animasi?.frames || [{ rect: dataObjek.bounds }];
      const lebar = dataObjek.size[0] * 2,
        tinggi = dataObjek.size[1] * 2;
      const penyaringWarna = {
        siang: animasi
          ? 'saturate(0.88) contrast(0.96)'
          : 'saturate(0.68) contrast(0.92) brightness(0.98)',
        sore: 'sepia(0.22) saturate(0.8) brightness(0.91)',
        malam: 'saturate(0.65) brightness(0.72) sepia(0.12) hue-rotate(12deg)',
      };
      const kumpulanData = {};
      for (const suasana of bagianHari)
        kumpulanData[suasana] = daftarBingkai.map((bingkai) => {
          const permukaanGambar = buatPermukaanGambar(lebar, tinggi),
            konteksGambar = permukaanGambar.getContext('2d');
          const persegiSementara = bingkai.rect,
            batasGambar = animasi?.bounds || [0, 0, persegiSementara[2], persegiSementara[3]];
          const skala = Math.min(lebar / batasGambar[2], tinggi / batasGambar[3]);
          const sisiKiri = (lebar - batasGambar[2] * skala) / 2;
          const sisiAtas = animasi ? (tinggi - batasGambar[3] * skala) / 2 : tinggi - batasGambar[3] * skala;
          const geserX = sisiKiri + (animasi ? (animasi.anchor[0] - bingkai.anchor[0]) * skala : 0);
          const geserY = sisiAtas + (animasi ? (animasi.anchor[1] - bingkai.anchor[1]) * skala : 0);
          konteksGambar.imageSmoothingEnabled = false;
          konteksGambar.filter = penyaringWarna[suasana];
          if (dataObjek.flipX) {
            konteksGambar.translate(lebar, 0);
            konteksGambar.scale(-1, 1);
          }
          konteksGambar.drawImage(
            sumber,
            ...persegiSementara,
            Math.round(geserX),
            Math.round(geserY),
            Math.round(persegiSementara[2] * skala),
            Math.round(persegiSementara[3] * skala),
          );
          return permukaanGambar;
        });
      temaRintangan.set(dataObjek.id, kumpulanData);
    }
  }
  function indeksBingkaiRintangan(dataObjek, waktu) {
    const animasi = dataObjek.animation;
    return animasi
      ? Math.floor((Math.max(0, waktu) * 1000) / animasi.frameDuration) % animasi.frames.length
      : 0;
  }
  function gambarRintangan(rintangan) {
    const { record: dataObjek, w: lebarObjek, h: tinggiObjek } = rintangan,
      kumpulanData = temaRintangan.get(dataObjek.id);
    const posisiX = Math.round(posisiXVisual(rintangan)),
      posisiY = Math.round(posisiYVisual(rintangan));
    if (rintangan.layer === 'ground') {
      // Bayangan rintangan mengikuti posisi jalan dan pergerakan kamera.
      konteksKanvas.fillStyle = '#1c342c38';
      konteksKanvas.fillRect(
        posisiX + Math.round(lebarObjek * 0.08),
        Math.round(POSISI_LANTAI),
        Math.round(lebarObjek * 0.84),
        4,
      );
      konteksKanvas.fillStyle = '#203a3040';
      konteksKanvas.fillRect(
        posisiX + Math.round(lebarObjek * 0.22),
        Math.round(POSISI_LANTAI) - 1,
        Math.round(lebarObjek * 0.56),
        3,
      );
    }
    if (!kumpulanData) {
      gambarDataObjek(dataObjek, posisiX, posisiY, lebarObjek, tinggiObjek);
      return;
    }
    const indeksData = indeksBingkaiRintangan(dataObjek, waktuSimulasi + (rintangan.phase || 0));
    const gambarLama = kumpulanData[suasanaAktif][indeksData];
    if (campuranTema <= 0) {
      konteksKanvas.drawImage(gambarLama, posisiX, posisiY, lebarObjek, tinggiObjek);
      return;
    }
    lapisanCampuranRintangan ||= buatPermukaanGambar(192, 192);
    const konteksGambar = lapisanCampuranRintangan.getContext('2d');
    konteksGambar.clearRect(0, 0, 192, 192);
    // Transparansi gambar digabung sekali agar tepi objek tetap halus.
    konteksGambar.globalCompositeOperation = 'lighter';
    konteksGambar.globalAlpha = 1 - campuranTema;
    konteksGambar.drawImage(gambarLama, 0, 0);
    konteksGambar.globalAlpha = campuranTema;
    konteksGambar.drawImage(kumpulanData[suasanaBerikutnya][indeksData], 0, 0);
    konteksGambar.globalAlpha = 1;
    konteksKanvas.drawImage(
      lapisanCampuranRintangan,
      0,
      0,
      gambarLama.width,
      gambarLama.height,
      posisiX,
      posisiY,
      lebarObjek,
      tinggiObjek,
    );
  }
  function gambarBingkaiKarakter(gambar, kelompok, posisiX, posisiY, lebar, tinggi) {
    const bingkaiAtlas = gambar.image ? gambar : null;
    const titikJangkar = bingkaiAtlas ? bingkaiAtlas.anchor : titikJangkarSprite.get(gambar),
      batasGambar = manifestAnimasi.bounds?.[kelompok];
    if (!titikJangkar || !batasGambar) {
      sesuaikanUkuranGambar(gambar, posisiX, posisiY, lebar, tinggi);
      return;
    }
    const skala = Math.min(lebar / batasGambar[2], tinggi / batasGambar[3]) * (bingkaiAtlas?.scale || 1);
    const geserX = posisiX + lebar / 2 - titikJangkar[0] * skala;
    const geserY =
      kelompok === 'ground'
        ? posisiY + tinggi - titikJangkar[2] * skala
        : posisiY + tinggi / 2 - titikJangkar[1] * skala;
    if (bingkaiAtlas) {
      const persegiSementara = bingkaiAtlas.rect;
      konteksKanvas.drawImage(
        bingkaiAtlas.image,
        ...persegiSementara,
        Math.round(geserX),
        Math.round(geserY),
        Math.round(persegiSementara[2] * skala),
        Math.round(persegiSementara[3] * skala),
      );
    } else
      konteksKanvas.drawImage(
        gambar,
        Math.round(geserX),
        Math.round(geserY),
        Math.round(gambar.width * skala),
        Math.round(gambar.height * skala),
      );
  }
  function dataBarang(barang) {
    const daftarObjek = katalogAset.items[barang.kind] || [];
    // Satu desain rupiah membuat pola lima lembar mudah dibaca.
    if (barang.kind === 'money') return daftarObjek[0];
    return daftarObjek[
      barang.kind === 'aspiration'
        ? (barang.variant || 0) % daftarObjek.length
        : Math.floor((waktuSimulasi + barang.phase) * 7) % daftarObjek.length
    ];
  }
  function gambarPemain(menuUtama = false) {
    const sedangKalah =
      !menuUtama &&
      kondisiKalah &&
      (statusPermainan === 'dying' ||
        statusPermainan === 'over' ||
        (statusPermainan === 'paused' && statusSebelumJeda === 'dying'));
    const sedangTerbang = !menuUtama && (sedangKalah ? kondisiKalah.air : pemain.flight !== 'none');
    const kelompok = menuUtama ? 'ground' : pemain.animationGroup;
    const animasi = menuUtama ? (waktuPratinjauMenu > 0 ? 'run' : 'idle') : pemain.animation;
    const waktuAnimasi = menuUtama
      ? waktuPratinjauMenu > 0
        ? DURASI_PRATINJAU_MENU - waktuPratinjauMenu
        : waktuSimulasi
      : waktuAnimasiVisual();
    const gambar = ambilBingkaiSprite(kelompok, animasi, waktuAnimasi);
    const posisiX = menuUtama ? POSISI_X_PRATINJAU_MENU : posisiXVisual(pemain),
      posisiY = menuUtama ? POSISI_LANTAI - 128 : posisiYVisual(pemain);
    const lebar = menuUtama ? 108 : sedangTerbang ? 100 : pemain.width,
      tinggi = menuUtama ? 128 : pemain.height;
    const hanyaAnimasiDiam = !(kumpulanSprite[kelompok][animasi]?.length > 1);
    const ayunan = menuUtama
      ? Math.sin(waktuSimulasi * 2) * 2
      : hanyaAnimasiDiam && pemain.grounded && statusPermainan === 'playing'
        ? Math.sin(waktuSimulasi * 17) * 2
        : 0;
    konteksKanvas.save();
    if (!sedangTerbang || menuUtama) {
      konteksKanvas.fillStyle = '#294f4240';
      konteksKanvas.beginPath();
      konteksKanvas.ellipse(posisiX + lebar / 2, POSISI_LANTAI + 2, lebar * 0.46, menuUtama ? 6 : 4, 0, 0, Math.PI * 2);
      konteksKanvas.fill();
    }
    // Penanda kebal tetap menyala; sprite tidak pernah dibuat berkedip.
    if (pemain.invulnerable > 0 && !menuUtama && !sedangKalah) {
      konteksKanvas.strokeStyle = '#f3d69c';
      konteksKanvas.lineWidth = 2;
      konteksKanvas.beginPath();
      konteksKanvas.ellipse(posisiX + lebar / 2, posisiY + tinggi * 0.54, lebar * 0.57, tinggi * 0.57, 0, 0, Math.PI * 2);
      konteksKanvas.stroke();
    }
    if (sedangTerbang && !sedangKalah) {
      if (!pengaturan.reduced) {
        const cahayaPendar = konteksKanvas.createRadialGradient(
          posisiX + 42, posisiY + 40, 5, posisiX + 42, posisiY + 40, 66,
        );
        cahayaPendar.addColorStop(0, '#e8f8ab55');
        cahayaPendar.addColorStop(1, '#e8f8ab00');
        konteksKanvas.fillStyle = cahayaPendar;
        konteksKanvas.fillRect(posisiX - 30, posisiY - 30, 145, 145);
      }
    }
    // Gambar satu pose utuh, termasuk kaki, sepatu, dan pakaian.
    if (gambar) gambarBingkaiKarakter(gambar, kelompok, posisiX, posisiY + ayunan, lebar, tinggi);
    else {
      konteksKanvas.fillStyle = '#285361';
      konteksKanvas.fillRect(posisiX + 10, posisiY + 20, 40, 60);
      konteksKanvas.fillStyle = '#c5dcad';
      konteksKanvas.fillRect(posisiX + 15, posisiY, 30, 30);
    }
    konteksKanvas.restore();
  }

  // ===== GERAK DAN KONTROL PEMAIN =====
  // Gerakan karakter, lompatan, dan gravitasi.
  function mulaiPermainan() {
    if (!siap || (statusPermainan !== 'menu' && statusPermainan !== 'over')) return;
    aktifkanAudio();
    aturUlangPermainan();
    guliranDunia = guliranSebelumnya = GULIRAN_AWAL_DUNIA;
    waktuDunia = 0;
    statusPermainan = 'countdown';
    hitungMundur = 1.1;
    ambilElemen('arena').classList.add('playing');
    ambilElemen('main-menu').hidden = true;
    ambilElemen('menu-record').hidden = true;
    ambilElemen('game-over').hidden = true;
    ambilElemen('pause-screen').hidden = true;
    ambilElemen('character-picker').hidden = true;
    ambilElemen('hud').hidden = false;
    ambilElemen('pause-button').hidden = false;
    ambilElemen('countdown').hidden = false;
    ambilElemen('countdown').textContent = 'SIAP?';
    ambilElemen('touch-controls').hidden = !matchMedia('(pointer:coarse)').matches && innerWidth > 760;
    perbaruiPanelInfo();
    kanvas.focus({ preventScroll: true });
  }
  function mulaiSesiBermain() {
    statusPermainan = 'playing';
    aturAnimasiPemain('run');
    ambilElemen('countdown').hidden = true;
    tampilkanNotifikasiSingkat('MISI: KUMPULKAN 5 SURAT SUARA', 2.8);
  }
  function jedaPermainan() {
    if (!['playing', 'countdown', 'dying'].includes(statusPermainan)) return;
    statusSebelumJeda = statusPermainan;
    statusPermainan = 'paused';
    tombolDitekan.clear();
    penyanggaLompatan = 0;
    ambilElemen('countdown').hidden = true;
    ambilElemen('pause-screen').hidden = false;
    ambilElemen('pause-button').hidden = true;
    audioUtama?.gain.setTargetAtTime(0, konteksAudio.currentTime, 0.05);
    konteksAudio?.suspend?.().catch(() => {});
  }
  function lanjutkanPermainan() {
    if (statusPermainan !== 'paused') return;
    aktifkanAudio();
    statusPermainan = statusSebelumJeda;
    aturVolumeAudio();
    ambilElemen('pause-screen').hidden = true;
    ambilElemen('pause-button').hidden = false;
    ambilElemen('countdown').hidden = statusPermainan !== 'countdown';
    bingkaiSebelumnya = 0;
    penumpukWaktu = 0;
    kanvas.focus({ preventScroll: true });
  }
  function kembaliKeMenu() {
    statusPermainan = 'menu';
    waktuPratinjauMenu = 0;
    tombolDitekan.clear();
    aturUlangPermainan();
    waktuDunia = 0;
    perbaruiTema();
    for (const id of [
      'game-over',
      'pause-screen',
      'hud',
      'pause-button',
      'countdown',
      'touch-controls',
      'mission-toast',
    ])
      ambilElemen(id).hidden = true;
    ambilElemen('main-menu').hidden = false;
    ambilElemen('menu-record').hidden = false;
    ambilElemen('character-picker').hidden = false;
    ambilElemen('arena').classList.remove('playing');
    hitungMundur = 0;
    waktuNotifikasi = 0;
    perbaruiRekorTerbaik();
    aturVolumeAudio();
  }
  function lompat() {
    if (statusPermainan !== 'playing' || pemain.flight !== 'none') return;
    if (pemain.grounded) {
      pemain.vy = -650;
      pemain.grounded = false;
      if (pemain.hurt <= 0) aturAnimasiPemain('jump');
      penyanggaLompatan = 0;
      mainkanEfekSuara('jump');
      buatLedakanPartikel(pemain.x + 25, POSISI_LANTAI, '#e0d6a8', 6);
    }
  }
  function perbaruiPemain(selangWaktu) {
    pemain.hurt = Math.max(0, pemain.hurt - selangWaktu);
    pemain.invulnerable = Math.max(0, pemain.invulnerable - selangWaktu);
    const arahGerakHorizontal =
      Number(tombolDitekan.has('KeyD') || tombolDitekan.has('ArrowRight')) -
      Number(tombolDitekan.has('KeyA') || tombolDitekan.has('ArrowLeft'));
    const batasMaksimumX = innerWidth <= 760 ? 420 : 540;
    pemain.vx = dekatiNilai(pemain.vx, arahGerakHorizontal * 220, arahGerakHorizontal ? 14 : 20, selangWaktu);
    if (!arahGerakHorizontal && Math.abs(pemain.vx) < 0.1) pemain.vx = 0;
    const posisiXBerikutnya = pemain.x + pemain.vx * selangWaktu;
    pemain.x = batasiNilai(posisiXBerikutnya, 125, batasMaksimumX);
    if (pemain.x !== posisiXBerikutnya) pemain.vx = 0;
    const targetLangkahKaki =
      idKarakter === 'oky'
        ? batasiNilai(sesiPermainan.speed / 235, 1, 1.15)
        : batasiNilai((sesiPermainan.speed + pemain.vx * 0.2) / 235, 0.85, 1.65);
    pemain.gaitRate = dekatiNilai(pemain.gaitRate, targetLangkahKaki, idKarakter === 'oky' ? 6 : 10, selangWaktu);
    penyanggaLompatan = Math.max(0, penyanggaLompatan - selangWaktu);
    if (pemain.flight === 'none') {
      if (penyanggaLompatan > 0 && pemain.grounded) lompat();
      pemain.vy += 1500 * selangWaktu;
      pemain.y += pemain.vy * selangWaktu;
      if (pemain.y >= POSISI_LANTAI - pemain.height) {
        pemain.y = POSISI_LANTAI - pemain.height;
        pemain.vy = 0;
        pemain.grounded = true;
      }
    } else perbaruiModeTerbang(selangWaktu);
    const arahNaik = tombolDitekan.has('KeyW') || tombolDitekan.has('ArrowUp'),
      arahTurun = tombolDitekan.has('KeyS') || tombolDitekan.has('ArrowDown');
    const jenisAnimasi =
      pemain.hurt > 0
        ? 'hurt'
        : pemain.flight === 'rise'
          ? 'up'
          : pemain.flight === 'fly'
            ? sesiPermainan.dashTime > 0
              ? 'boost'
              : arahNaik && !arahTurun
                ? 'up'
                : arahTurun && !arahNaik
                  ? 'down'
                  : 'fly'
            : pemain.flight === 'landing'
              ? 'fall'
              : pemain.grounded
                ? 'run'
                : pemain.vy < 0
                  ? 'jump'
                  : 'fall';
    const kelompok = pemain.flight === 'none' ? 'ground' : 'air';
    if (!aturAnimasiPemain(jenisAnimasi, kelompok))
      pemain.animTime += selangWaktu * (jenisAnimasi === 'run' ? pemain.gaitRate : 1);
    const targetKamera =
      pemain.flight === 'rise' || pemain.flight === 'fly' ? (pengaturan.reduced ? 0.4 : 1) : 0;
    kamera = dekatiNilai(kamera, targetKamera, 4.5, selangWaktu);
    sesiPermainan.dustTimer -= selangWaktu;
    if (pemain.grounded && sesiPermainan.dustTimer <= 0) {
      buatPartikel(pemain.x + 5, POSISI_LANTAI, '#ced2a4', 0.5, -25, -15);
      sesiPermainan.dustTimer = 0.1;
    }
  }

  // ===== RINTANGAN DAN TABRAKAN =====
  // Pembuatan rintangan dan pemeriksaan tabrakan.
  function munculkanRintanganDarat() {
    const kumpulanPilihan = katalogAset.ground.filter((dataObjek) => dataObjek.id.startsWith('rintangan_darat'));
    const dataObjek = kumpulanPilihan[Math.floor(acakAntara(0, kumpulanPilihan.length))];
    const [lebarObjek, tinggiObjek] = dataObjek.size;
    const rintangan = {
      kind: dataObjek.id,
      record: dataObjek,
      layer: 'ground',
      x: LEBAR_KANVAS + 50,
      y: POSISI_LANTAI - tinggiObjek,
      w: lebarObjek,
      h: tinggiObjek,
      hit: false,
    };
    const rintanganSebelumnya = daftarRintangan.filter((rintangan) => rintangan.layer === 'ground').at(-1);
    if (rintanganSebelumnya)
      rintangan.x = Math.max(
        rintangan.x,
        rintanganSebelumnya.x + rintanganSebelumnya.w + sesiPermainan.speed * 1.6 + 80,
      );
    aturRintanganSetelahRupiah(rintangan);
    daftarRintangan.push(rintangan);
    const detikMinimum = Math.max(1.85, 2.55 - sesiPermainan.distance / 2400);
    sesiPermainan.nextObstacle =
      sesiPermainan.time +
      detikMinimum +
      acakAntara(0.1, 0.75) +
      (rintangan.x - LEBAR_KANVAS - 50) / sesiPermainan.speed;
  }
  function munculkanRintanganUdara() {
    const dataObjek = katalogAset.air[Math.floor(acakAntara(0, katalogAset.air.length))];
    const jalur = Math.floor(acakAntara(0, 3)),
      posisiY = [85, 180, 275][jalur];
    const [lebarObjek, tinggiObjek] = dataObjek.size;
    // Setiap gelombang menyisakan jalur yang bisa dilewati pemain.
    const rintangan = {
      kind: dataObjek.id,
      record: dataObjek,
      layer: 'air',
      lane: jalur,
      x: LEBAR_KANVAS + 80,
      y: posisiY,
      baseY: posisiY,
      w: lebarObjek,
      h: tinggiObjek,
      hit: false,
      phase: acakAntara(0, 6),
    };
    aturRintanganSetelahRupiah(rintangan);
    daftarRintangan.push(rintangan);
    sesiPermainan.lastAirLane = jalur;
    sesiPermainan.airSpawnCount++;
    sesiPermainan.nextAirObstacle =
      sesiPermainan.time +
      acakAntara(2.2, 3.1) +
      (rintangan.x - LEBAR_KANVAS - 80) / (sesiPermainan.speed * 1.18);
  }
  function periksaIrisanPersegi(batasPertama, batasKedua) {
    return (
      batasPertama.x < batasKedua.x + batasKedua.w &&
      batasPertama.x + batasPertama.w > batasKedua.x &&
      batasPertama.y < batasKedua.y + batasKedua.h &&
      batasPertama.y + batasPertama.h > batasKedua.y
    );
  }
  function batasPemain() {
    return pemain.flight !== 'none'
      ? { x: pemain.x + 28, y: pemain.y + 19, w: 61, h: 52 }
      : { x: pemain.x + 21, y: pemain.y + 8, w: 34, h: 76 };
  }
  function batasRintangan(rintangan) {
    if (rintangan.layer === 'air') {
      const kotakTabrakan = rintangan.record.hitbox || [0.12, 0.12, 0.76, 0.76];
      return {
        x: rintangan.x + rintangan.w * kotakTabrakan[0],
        y: rintangan.y + rintangan.h * kotakTabrakan[1],
        w: rintangan.w * kotakTabrakan[2],
        h: rintangan.h * kotakTabrakan[3],
      };
    }
    // Pemeriksaan tabrakan memakai koordinat yang sama dengan tampilan kamera.
    const { scale: skala, x: posisiTujuanX, y: posisiTujuanY } = aturTransformasiKamera();
    const posisiX = rintangan.x + rintangan.w * 0.12,
      posisiY = rintangan.y + rintangan.h * 0.08;
    return {
      x: posisiX * skala + posisiTujuanX,
      y: posisiY * skala + posisiTujuanY,
      w: rintangan.w * 0.76 * skala,
      h: rintangan.h * 0.87 * skala,
    };
  }
  function tanganiTabrakanRintangan(rintangan) {
    if (statusPermainan !== 'playing' || pemain.invulnerable > 0 || rintangan.hit) return;
    rintangan.hit = true;
    sesiPermainan.health--;
    pemain.hurt = 0.55;
    pemain.invulnerable = 1.65;
    pemain.x = Math.max(125, pemain.x - 14);
    buatLedakanPartikel(pemain.x + 30, pemain.y + 40, '#efb181', 12);
    mainkanEfekSuara('hurt');
    aturAnimasiPemain('hurt', pemain.flight === 'none' ? 'ground' : 'air', true);
    if (sesiPermainan.health <= 0) mulaiKondisiKalah();
    else
      tampilkanNotifikasiSingkat(
        sesiPermainan.health === 1
          ? 'TINGGAL SATU NYAWA. TETAP SEMANGAT!'
          : rintangan.layer === 'air'
            ? 'AWAS RINTANGAN UDARA! GUNAKAN W / S.'
            : 'HATI-HATI! SPASI UNTUK MELOMPAT.',
        1.9,
      );
  }

  // ===== BARANG, SKOR, DAN EFEK KOLEKSI =====
  // Koin, surat aspirasi, skor, dan efek koleksi.
  function buatPolaRupiah(posisiX, sedangDiUdara, kelompok, posisiDasarY) {
    const lengkungan = sedangDiUdara || kelompok % 3 === 2,
      tinggi = sedangDiUdara ? 18 : 76;
    return Array.from({ length: JUMLAH_RUPIAH }, (tidakDipakai, indeksData) => ({
      kind: 'money',
      layer: sedangDiUdara ? 'air' : 'ground',
      group: kelompok,
      index: indeksData,
      pattern: lengkungan ? 'arc' : 'line',
      x: posisiX + indeksData * JARAK_ANTAR_RUPIAH,
      y: posisiDasarY - (lengkungan ? Math.sin((indeksData / (JUMLAH_RUPIAH - 1)) * Math.PI) * tinggi : 0),
      w: 38,
      h: 21,
      phase: 0,
    }));
  }
  function periksaTumpangTindihRupiahRintangan(uang, rintangan) {
    if (uang.layer !== rintangan.layer) return false;
    // Jarak tambahan memperhitungkan gerakan naik-turun dan kecepatan rintangan udara.
    const batas = 
      rintangan.layer === 'air'
        ? { x: rintangan.x, y: rintangan.baseY ?? rintangan.y, w: rintangan.w, h: rintangan.h }
        : batasRintangan(rintangan);
    return periksaIrisanPersegi(uang, {
      x: batas.x - 100,
      y: batas.y - 22,
      w: batas.w + 200,
      h: batas.h + 44,
    });
  }
  function aturRintanganSetelahRupiah(rintangan) {
    const petaKelompokRupiah = new Map();
    for (const uang of daftarBarang)
      if (uang.kind === 'money' && !uang.collected && uang.layer === rintangan.layer) {
        if (!petaKelompokRupiah.has(uang.group)) petaKelompokRupiah.set(uang.group, []);
        petaKelompokRupiah.get(uang.group).push(uang);
      }
    const daftarKelompokRupiah = [...petaKelompokRupiah.values()].sort(
      (kelompokPertama, kelompokKedua) => kelompokPertama[0].x - kelompokKedua[0].x,
    );
    for (const kelompokRupiah of daftarKelompokRupiah) {
      if (kelompokRupiah.some((uang) => periksaTumpangTindihRupiahRintangan(uang, rintangan)))
        rintangan.x = Math.max(...kelompokRupiah.map((uang) => uang.x + uang.w)) + 120;
    }
  }
  function munculkanRupiah() {
    if (['rise', 'landing'].includes(pemain.flight)) {
      sesiPermainan.nextMoney = sesiPermainan.time + 0.3;
      return false;
    }
    const sedangDiUdara = pemain.flight === 'fly',
      lapisan = sedangDiUdara ? 'air' : 'ground';
    const objekSudahAda = daftarBarang.filter(
      (barang) => barang.kind === 'money' && !barang.collected && barang.layer === lapisan,
    );
    let posisiX = Math.max(
      LEBAR_KANVAS + 40,
      ...objekSudahAda.map((barang) => barang.x + barang.w + JARAK_KELOMPOK_RUPIAH),
    );
    const jalur = sesiPermainan.moneyGroup % 3,
      daftarJalur = sedangDiUdara ? [214, 136, 282] : [POSISI_LANTAI - 48];
    let pola;
    for (let percobaan = 0; percobaan < daftarJalur.length; percobaan++) {
      pola = buatPolaRupiah(
        posisiX,
        sedangDiUdara,
        sesiPermainan.moneyGroup,
        daftarJalur[(jalur + percobaan) % daftarJalur.length],
      );
      if (
        !daftarRintangan.some((rintangan) =>
          pola.some((uang) => periksaTumpangTindihRupiahRintangan(uang, rintangan)),
        )
      )
        break;
      if (percobaan === daftarJalur.length - 1) {
        const rintanganTerurut = [...daftarRintangan].sort(
          (rintanganPertama, rintanganKedua) => rintanganPertama.x - rintanganKedua.x,
        );
        for (const rintangan of rintanganTerurut) {
          if (pola.some((uang) => periksaTumpangTindihRupiahRintangan(uang, rintangan))) {
            posisiX = Math.max(posisiX, rintangan.x + rintangan.w + 140);
            pola = buatPolaRupiah(
              posisiX,
              sedangDiUdara,
              sesiPermainan.moneyGroup,
              daftarJalur[jalur % daftarJalur.length],
            );
          }
        }
      }
    }
    // Tunggu sampai ada ruang sebelum membuat kelompok koin berikutnya.
    if (posisiX > LEBAR_KANVAS + 380) {
      sesiPermainan.nextMoney = sesiPermainan.time + 0.3;
      return false;
    }
    daftarBarang.push(...pola);
    sesiPermainan.moneyGroup++;
    const kecepatan = sesiPermainan.speed * (sedangDiUdara ? 1.18 : 1);
    sesiPermainan.nextMoney =
      sesiPermainan.time +
      (JARAK_ANTAR_RUPIAH * (JUMLAH_RUPIAH - 1) + 38 + JARAK_KELOMPOK_RUPIAH) /
        kecepatan;
    return true;
  }
  function munculkanSuratAspirasi() {
    daftarBarang.push({
      kind: 'aspiration',
      x: LEBAR_KANVAS + 45,
      y: pemain.flight !== 'none' ? 185 : POSISI_LANTAI - 137,
      w: 38,
      h: 32,
      phase: 2,
      variant: 0,
    });
    sesiPermainan.nextAspiration = sesiPermainan.time + acakAntara(5.4, 7.4);
  }
  function munculkanSayap() {
    daftarBarang.push({ kind: 'wing', x: LEBAR_KANVAS + 45, y: POSISI_LANTAI - 91, w: 52, h: 38, phase: 0 });
    sesiPermainan.nextWing = sesiPermainan.time + acakAntara(25, 32);
    tampilkanNotifikasiSingkat('JUBAH MERAH DATANG! AMBIL UNTUK TERBANG.', 2.4);
  }
  function ambilBarang(barang) {
    barang.collected = true;
    if (barang.kind === 'wing') {
      pemain.hasWings = true;
      sesiPermainan.wingsCollected++;
      sesiPermainan.energy = 100;
      aktifkanModeTerbang();
      tampilkanTeksMelayang(barang.x, barang.y, 'JUBAH DIDAPAT!', '#fff0b0');
    } else if (barang.kind === 'money') {
      sesiPermainan.money += 1000;
      sesiPermainan.score += 100;
      sesiPermainan.energy = Math.min(100, sesiPermainan.energy + 1);
      mainkanEfekSuara('money');
      tampilkanTeksMelayang(barang.x, barang.y, '+Rp1.000', '#f6eabb');
    } else {
      sesiPermainan.aspirations++;
      sesiPermainan.score += 250;
      sesiPermainan.energy = Math.min(100, sesiPermainan.energy + 18);
      mainkanEfekSuara('aspiration');
      tampilkanTeksMelayang(barang.x, barang.y, '+1 SURAT SUARA', '#f5edbd');
      if (sesiPermainan.aspirations % 5 === 0) {
        sesiPermainan.score += 1000;
        tampilkanNotifikasiSingkat('5 SURAT SUARA TERKUMPUL! BONUS +1.000 SKOR', 3);
      }
    }
    buatLedakanPartikel(
      barang.x + barang.w / 2,
      barang.y + barang.h / 2,
      barang.kind === 'money' ? '#e3f09e' : '#ffe0a0',
      8,
    );
  }
  function buatPartikel(posisiX, posisiY, warna, masaHidup = 0.6, kecepatanX = 0, kecepatanY = -40) {
    if (pengaturan.reduced || daftarPartikel.length > 180) return;
    daftarPartikel.push({
      x: posisiX,
      y: posisiY,
      vx: kecepatanX,
      vy: kecepatanY,
      color: warna,
      life: masaHidup,
      maxLife: masaHidup,
      size: acakAntara(2, 5),
    });
  }
  function buatLedakanPartikel(posisiX, posisiY, warna, jumlah = 8) {
    for (let indeksLoop = 0; indeksLoop < jumlah; indeksLoop++)
      buatPartikel(
        posisiX,
        posisiY,
        warna,
        acakAntara(0.3, 0.7),
        acakAntara(-65, 65),
        acakAntara(-100, -25),
      );
  }
  function tampilkanTeksMelayang(posisiX, posisiY, teks, warna) {
    daftarPartikel.push({ x: posisiX, y: posisiY, vx: -15, vy: -42, text: teks, color: warna, life: 1, maxLife: 1 });
  }

  // ===== MODE TERBANG DAN BOOST =====
  // Mode terbang, termasuk proses naik dan mendarat kembali.
  function aktifkanModeTerbang() {
    if (statusPermainan !== 'playing' || !pemain.hasWings || pemain.flight !== 'none') return;
    pemain.flight = 'rise';
    aturAnimasiPemain(pemain.hurt > 0 ? 'hurt' : 'up', 'air');
    pemain.flightTime = 0;
    pemain.grounded = false;
    pemain.vy = 0;
    sesiPermainan.boostCount++;
    pemain.invulnerable = Math.max(pemain.invulnerable, 1);
    sesiPermainan.nextAirObstacle = sesiPermainan.time + 1.4;
    daftarBarang = daftarBarang.filter((barang) => barang.kind !== 'money');
    sesiPermainan.nextMoney = sesiPermainan.time + 0.8;
    mainkanEfekSuara('boost');
    buatLedakanPartikel(pemain.x + 35, pemain.y + 35, '#f7f2b8', 20);
    tampilkanNotifikasiSingkat('TERBANG! W / S HINDARI RINTANGAN · SHIFT BOOST', 3);
  }
  function aktifkanDorongan() {
    if (statusPermainan !== 'playing') return;
    if (!pemain.hasWings || !['rise', 'fly'].includes(pemain.flight)) {
      tampilkanNotifikasiSingkat('AMBIL JUBAH MERAH UNTUK TERBANG OTOMATIS.', 2);
      return;
    }
    if (sesiPermainan.dashTime > 0) return;
    if (sesiPermainan.energy < 12) {
      tampilkanNotifikasiSingkat('ENERGI BOOST BELUM CUKUP.', 1.5);
      return;
    }
    sesiPermainan.energy -= 12;
    sesiPermainan.dashTime = 0.7;
    if (pemain.hurt <= 0) aturAnimasiPemain(pemain.flight === 'rise' ? 'up' : 'boost', 'air');
    mainkanEfekSuara('boost');
    buatLedakanPartikel(pemain.x + 15, pemain.y + 42, '#fff0a8', 10);
  }
  function perbaruiModeTerbang(selangWaktu) {
    pemain.flightTime += selangWaktu;
    if (pemain.flight === 'rise' || pemain.flight === 'fly') {
      sesiPermainan.energy = Math.max(0, sesiPermainan.energy - selangWaktu * (100 / DURASI_TERBANG));
      if (pemain.flight === 'rise') {
        pemain.y = dekatiNilai(pemain.y, 195, 4.5, selangWaktu);
        if (pemain.flightTime >= 0.65) pemain.flight = 'fly';
      } else {
        const arahGerakVertikal =
          Number(tombolDitekan.has('KeyS') || tombolDitekan.has('ArrowDown')) -
          Number(tombolDitekan.has('KeyW') || tombolDitekan.has('ArrowUp'));
        pemain.y = batasiNilai(pemain.y + arahGerakVertikal * 195 * selangWaktu, 68, 310);
      }
      if (sesiPermainan.energy <= 0 || pemain.flightTime >= DURASI_TERBANG) {
        pemain.flight = 'landing';
        pemain.flightTime = 0;
        pemain.landingY = pemain.y;
        sesiPermainan.dashTime = 0;
        daftarBarang = daftarBarang.filter((barang) => barang.kind !== 'money' || barang.layer !== 'air');
        sesiPermainan.nextMoney = sesiPermainan.time + 1.4;
        // Beri jeda sebelum rintangan darat muncul lagi setelah mendarat.
        pemain.invulnerable = Math.max(pemain.invulnerable, 1.7);
      }
      if (!pengaturan.reduced && Math.random() < 0.2)
        buatPartikel(pemain.x + 8, pemain.y + 48, '#f5e9a0', 0.4, -100, acakAntara(-20, 20));
    } else if (pemain.flight === 'landing') {
      const faktorInterpolasi = batasiNilai(pemain.flightTime / 1.1, 0, 1),
        nilaiTransisi = faktorInterpolasi * faktorInterpolasi * (3 - 2 * faktorInterpolasi);
      pemain.y = campurNilai(pemain.landingY, POSISI_LANTAI - pemain.height, nilaiTransisi);
      if (faktorInterpolasi >= 1) {
        pemain.flight = 'none';
        pemain.hasWings = false;
        pemain.grounded = true;
        pemain.vy = 0;
        sesiPermainan.energy = 0;
        buatLedakanPartikel(pemain.x + 30, POSISI_LANTAI, '#dbdcb1', 6);
      }
    }
  }

  // ===== KONDISI KALAH DAN HASIL PERMAINAN =====
  // Tampilkan hasil setelah animasi kalah selesai.
  function mulaiKondisiKalah() {
    if (statusPermainan !== 'playing') return;
    kondisiKalah = {
      elapsed: 0,
      duration: DURASI_KALAH,
      air: pemain.flight !== 'none',
      landed: false,
      scrollSpeed: sesiPermainan.speed * 0.45,
    };
    statusPermainan = 'dying';
    tombolDitekan.clear();
    penyanggaLompatan = 0;
    sesiPermainan.health = 0;
    sesiPermainan.dashTime = 0;
    pemain.invulnerable = 0;
    pemain.hurt = 0.55;
    pemain.grounded = false;
    pemain.vx = -35;
    pemain.vy = kondisiKalah.air ? -90 : -160;
    aturAnimasiPemain('hurt', pemain.flight === 'none' ? 'ground' : 'air', true);
    ambilElemen('touch-controls').hidden = true;
    ambilElemen('mission-toast').hidden = true;
    waktuNotifikasi = 0;
    mainkanEfekSuara('defeat');
    perbaruiPanelInfo();
  }
  function perbaruiAnimasiKalah(selangWaktu) {
    if (!kondisiKalah) return;
    kondisiKalah.elapsed += selangWaktu;
    kondisiKalah.scrollSpeed = dekatiNilai(kondisiKalah.scrollSpeed, 0, 8, selangWaktu);
    guliranDunia += kondisiKalah.scrollSpeed * selangWaktu;
    kamera = dekatiNilai(kamera, 0, 5, selangWaktu);
    pemain.vx = dekatiNilai(pemain.vx, 0, 7, selangWaktu);
    pemain.x = Math.max(125, pemain.x + pemain.vx * selangWaktu);
    pemain.vy += 900 * selangWaktu;
    pemain.y += pemain.vy * selangWaktu;
    if (pemain.y >= POSISI_LANTAI - pemain.height) {
      pemain.y = POSISI_LANTAI - pemain.height;
      pemain.vy = 0;
      kondisiKalah.landed = true;
    }
    pemain.hurt = Math.max(0, pemain.hurt - selangWaktu);
    const animasi = kondisiKalah.air && kondisiKalah.elapsed >= 0.35 ? 'fall' : 'hurt';
    if (!aturAnimasiPemain(animasi, kondisiKalah.air ? 'air' : 'ground')) pemain.animTime += selangWaktu;
    for (const partikelSementara of daftarPartikel) {
      partikelSementara.life -= selangWaktu;
      partikelSementara.x += partikelSementara.vx * selangWaktu;
      partikelSementara.y += partikelSementara.vy * selangWaktu;
    }
    daftarPartikel = daftarPartikel.filter((partikelSementara) => partikelSementara.life > 0);
    if (kondisiKalah.elapsed >= kondisiKalah.duration) selesaikanPermainan();
  }
  function selesaikanPermainan() {
    statusPermainan = 'over';
    tombolDitekan.clear();
    const skor = Math.floor(sesiPermainan.score + sesiPermainan.distance),
      dataObjek = skor > rekorTerbaik;
    if (dataObjek) {
      rekorTerbaik = skor;
      penyimpananLokal.set('best', rekorTerbaik);
    }
    ambilElemen('final-score').textContent = String(skor).padStart(6, '0');
    ambilElemen('final-distance').textContent = Math.floor(sesiPermainan.distance) + ' m';
    ambilElemen('final-rupiah').textContent = formatRupiah(sesiPermainan.money);
    ambilElemen('final-aspirasi').textContent = sesiPermainan.aspirations;
    ambilElemen('new-record').hidden = !dataObjek;
    ambilElemen('result-message').textContent = sesiPermainan.aspirations
      ? `${sesiPermainan.aspirations} surat suara berhasil dikumpulkan.`
      : 'Setiap langkah adalah awal yang baru.';
    ambilElemen('game-over').hidden = false;
    ambilElemen('pause-button').hidden = true;
    ambilElemen('touch-controls').hidden = true;
    ambilElemen('character-picker').hidden = true;
    ambilElemen('mission-toast').hidden = true;
    waktuNotifikasi = 0;
    perbaruiRekorTerbaik();
    perbaruiPanelInfo();
    ambilElemen('restart-button').focus({ preventScroll: true });
  }
  const formatRupiah = (nilai) => 'Rp' + Math.floor(nilai).toLocaleString('id-ID');
  function perbaruiRekorTerbaik() {
    ambilElemen('best-score').textContent = String(rekorTerbaik).padStart(6, '0');
  }
  function perbaruiPanelInfo() {
    ambilElemen('score').textContent = String(Math.floor(sesiPermainan.score + sesiPermainan.distance)).padStart(6, '0');
    ambilElemen('rupiah').textContent = formatRupiah(sesiPermainan.money);
    ambilElemen('distance').textContent = Math.floor(sesiPermainan.distance);
    const energi = Math.ceil(sesiPermainan.energy);
    ambilElemen('energy-text').textContent = energi + '%';
    ambilElemen('energy-fill').style.width = energi + '%';
    ambilElemen('energy-fill').style.background =
      pemain.flight !== 'none' ? '#dfa96b' : energi < 30 ? '#c5a37c' : '#8eb163';
    ambilElemen('health').textContent = '♥ '.repeat(sesiPermainan.health) + '♡ '.repeat(3 - sesiPermainan.health);
    ambilElemen('health').setAttribute('aria-label', sesiPermainan.health + ' nyawa');
    ambilElemen('boost-status').textContent = kondisiKalah
      ? 'PERJALANAN SELESAI'
      : pemain.flight === 'landing'
        ? 'KEMBALI KE DARAT'
        : pemain.flight !== 'none'
          ? sesiPermainan.dashTime > 0
            ? 'BOOST AKTIF!'
            : 'TERBANG · SHIFT BOOST'
          : 'AMBIL JUBAH UNTUK TERBANG';
    ambilElemen('touch-boost-button').disabled =
      !!kondisiKalah || !['rise', 'fly'].includes(pemain.flight) || sesiPermainan.energy < 12;
  }
  function tampilkanNotifikasiSingkat(teks, detik = 2.5) {
    ambilElemen('mission-toast').textContent = teks;
    ambilElemen('mission-toast').hidden = false;
    waktuNotifikasi = detik;
  }
  function tampilkanPemberitahuan(teks) {
    clearTimeout(pewaktuPemberitahuan);
    ambilElemen('notification').textContent = teks;
    ambilElemen('notification').hidden = false;
    pewaktuPemberitahuan = setTimeout(() => {
      ambilElemen('notification').hidden = true;
    }, 4200);
  }

  // ===== PEMBARUAN KONDISI PERMAINAN =====
  // Perbarui kondisi permainan tanpa menggambar ke canvas.
  function perbaruiPermainan(selangWaktu) {
    if (statusPermainan === 'paused' || statusPermainan === 'over') return;
    simpanPosisiLama();
    waktuSimulasi += selangWaktu;
    if (statusPermainan === 'dying') {
      perbaruiAnimasiKalah(selangWaktu);
      return;
    }
    if (statusPermainan === 'menu') {
      waktuPratinjauMenu = Math.max(0, waktuPratinjauMenu - selangWaktu);
      guliranDunia += selangWaktu * 28;
      kamera = dekatiNilai(kamera, 0, 5, selangWaktu);
      return;
    }
    if (statusPermainan === 'countdown') {
      hitungMundur -= selangWaktu;
      if (hitungMundur <= 0) {
        hitungMundur = 0;
        mulaiSesiBermain();
      }
      return;
    }
    sesiPermainan.time += selangWaktu;
    waktuDunia += selangWaktu;
    const progresKesulitan = batasiNilai(sesiPermainan.distance / 4000, 0, 1);
    sesiPermainan.speed = 235 + progresKesulitan * 115;
    sesiPermainan.dashTime = Math.max(0, sesiPermainan.dashTime - selangWaktu);
    const kecepatan =
      sesiPermainan.speed *
      (sesiPermainan.dashTime > 0 ? 1.48 : pemain.flight === 'rise' || pemain.flight === 'fly' ? 1.18 : 1);
    sesiPermainan.distance += (kecepatan * selangWaktu) / 9;
    guliranDunia += kecepatan * selangWaktu;
    perbaruiPemain(selangWaktu);
    if (
      kemunculanObjekAktif &&
      sesiPermainan.time >= sesiPermainan.nextObstacle
    )
      munculkanRintanganDarat();
    if (kemunculanObjekAktif) {
      if (sesiPermainan.time >= sesiPermainan.nextMoney) munculkanRupiah();
      if (sesiPermainan.time >= sesiPermainan.nextAspiration) munculkanSuratAspirasi();
    }
    if (
      kemunculanObjekAktif &&
      sesiPermainan.time >= sesiPermainan.nextWing &&
      pemain.flight === 'none'
    )
      munculkanSayap();
    if (
      kemunculanObjekAktif &&
      pemain.flight === 'fly' &&
      sesiPermainan.time >= sesiPermainan.nextAirObstacle
    )
      munculkanRintanganUdara();
    for (const rintangan of daftarRintangan) {
      rintangan.x -= kecepatan * selangWaktu * (rintangan.layer === 'air' ? 1.06 : 1);
      if (rintangan.layer === 'air')
        rintangan.y = rintangan.baseY + (pengaturan.reduced ? 0 : Math.sin(waktuSimulasi * 2 + rintangan.phase) * 5);
      if (rintangan.layer === 'air' && pemain.flight !== 'fly' && pemain.flight !== 'rise') continue;
      if (periksaIrisanPersegi(batasPemain(), batasRintangan(rintangan))) tanganiTabrakanRintangan(rintangan);
      if (statusPermainan !== 'playing') break;
    }
    if (statusPermainan !== 'playing') return;
    for (const barang of daftarBarang) {
      barang.x -= kecepatan * selangWaktu;
      if (
        !barang.collected &&
        periksaIrisanPersegi(batasPemain(), { x: barang.x - 3, y: barang.y - 3, w: barang.w + 6, h: barang.h + 6 })
      )
        ambilBarang(barang);
    }
    daftarRintangan = daftarRintangan.filter(
      (rintangan) => rintangan.x + rintangan.w > -80 && (rintangan.layer !== 'air' || pemain.flight !== 'none'),
    );
    daftarBarang = daftarBarang.filter((barang) => !barang.collected && barang.x + barang.w > -80);
    for (const partikelSementara of daftarPartikel) {
      partikelSementara.life -= selangWaktu;
      partikelSementara.x += partikelSementara.vx * selangWaktu;
      partikelSementara.y += partikelSementara.vy * selangWaktu;
      if (!partikelSementara.text) partikelSementara.vy += 150 * selangWaktu;
    }
    daftarPartikel = daftarPartikel.filter((partikelSementara) => partikelSementara.life > 0);
    if (sesiPermainan.distance >= sesiPermainan.milestone) {
      sesiPermainan.score += 500;
      sesiPermainan.milestone += 500;
    }
    if (waktuNotifikasi > 0) {
      waktuNotifikasi -= selangWaktu;
      if (waktuNotifikasi <= 0) ambilElemen('mission-toast').hidden = true;
    }
  }

  // ===== GAMBAR ADEGAN PERMAINAN =====
  // Gambar kondisi permainan ke canvas.
  function gambarAdeganPermainan(faktorInterpolasi = 1) {
    faktorInterpolasiRender = batasiNilai(faktorInterpolasi, 0, 1);
    konteksKanvas.setTransform(1, 0, 0, 1, 0, 0);
    konteksKanvas.imageSmoothingEnabled = false;
    konteksKanvas.save();
    if (statusPermainan === 'dying' && kondisiKalah.elapsed < 0.24 && !pengaturan.reduced) {
      konteksKanvas.translate(Math.round(Math.sin(kondisiKalah.elapsed * 70) * 2 * (1 - kondisiKalah.elapsed / 0.24)), 0);
    }
    gambarLangit();
    gambarAwan(false);
    gambarKota();
    gambarJalan();
    gambarLapisanAwan(false);
    const menuUtama = statusPermainan === 'menu';
    if (!menuUtama) {
      konteksKanvas.save();
      aturTransformasiAdegan();
      for (const rintangan of daftarRintangan) {
        if (rintangan.layer === 'air') continue;
        konteksKanvas.globalAlpha = rintangan.hit ? 0.5 : 1;
        gambarRintangan(rintangan);
      }
      konteksKanvas.restore();
      for (const rintangan of daftarRintangan) {
        if (rintangan.layer !== 'air') continue;
        konteksKanvas.save();
        konteksKanvas.globalAlpha = (rintangan.hit ? 0.5 : 1) * (pemain.flight === 'landing' ? kamera : 1);
        gambarRintangan(rintangan);
        konteksKanvas.restore();
      }
      for (const barang of daftarBarang) {
        const ayunan =
          pengaturan.reduced || barang.kind === 'money' ? 0 : Math.sin(waktuSimulasi * 4 + barang.phase) * 3;
        gambarDataObjek(
          dataBarang(barang),
          Math.round(posisiXVisual(barang)),
          Math.round(posisiYVisual(barang) + ayunan),
          barang.w,
          barang.h,
        );
        if (barang.kind === 'aspiration' && !pengaturan.reduced) {
          konteksKanvas.fillStyle = '#fff3be';
          konteksKanvas.fillRect(Math.round(posisiXVisual(barang)) - 5, Math.round(posisiYVisual(barang)) + 10, 3, 3);
        }
      }
    } else {
      for (const posisiX of [640, 692, 744]) gambarDataObjek(katalogAset.items.money[0], posisiX, 302, 42, 30);
      gambarDataObjek(katalogAset.items.wing[0], 642, 260 + Math.sin(waktuSimulasi * 2) * 3, 39, 40);
    }
    gambarPemain(menuUtama);
    gambarAwan(true);
    gambarLapisanAwan(true);
    for (const partikelSementara of daftarPartikel) {
      konteksKanvas.save();
      konteksKanvas.globalAlpha = Math.max(0, partikelSementara.life / partikelSementara.maxLife);
      konteksKanvas.fillStyle = partikelSementara.color;
      if (partikelSementara.text) {
        konteksKanvas.font = '10px Silkscreen, monospace';
        konteksKanvas.strokeStyle = '#28514b';
        konteksKanvas.lineWidth = 3;
        konteksKanvas.strokeText(partikelSementara.text, posisiXVisual(partikelSementara), posisiYVisual(partikelSementara));
        konteksKanvas.fillText(partikelSementara.text, posisiXVisual(partikelSementara), posisiYVisual(partikelSementara));
      } else
        konteksKanvas.fillRect(
          Math.round(posisiXVisual(partikelSementara)),
          Math.round(posisiYVisual(partikelSementara)),
          partikelSementara.size,
          partikelSementara.size,
        );
      konteksKanvas.restore();
    }
    konteksKanvas.restore();
    faktorInterpolasiRender = 1;
  }
  // ===== PERULANGAN ANIMASI UTAMA =====
  // Perulangan animasi utama menggunakan requestAnimationFrame.
  function bingkai(capWaktu) {
    if (!bingkaiSebelumnya) bingkaiSebelumnya = capWaktu;
    const selangWaktu = Math.min((capWaktu - bingkaiSebelumnya) / 1000, 0.05);
    bingkaiSebelumnya = capWaktu;
    penumpukWaktu += selangWaktu;
    while (penumpukWaktu >= LANGKAH_SIMULASI) {
      perbaruiPermainan(LANGKAH_SIMULASI);
      penumpukWaktu -= LANGKAH_SIMULASI;
    }
    waktuPanelInfo += selangWaktu;
    if (waktuPanelInfo >= 0.1) {
      waktuPanelInfo = 0;
      perbaruiPanelInfo();
      perbaruiTema();
    }
    gambarAdeganPermainan(
      ['playing', 'menu', 'dying'].includes(statusPermainan)
        ? penumpukWaktu / LANGKAH_SIMULASI
        : 1,
    );
    perbaruiMusik();
    requestAnimationFrame(bingkai);
  }

  // ===== INPUT DAN KONTROL PERMAINAN =====
  // Input keyboard, kontrol sentuh, menu, dan audio.
  function tekanTombol(kodeTombol) {
    const posisiPertama = !tombolDitekan.has(kodeTombol);
    tombolDitekan.add(kodeTombol);
    if (!posisiPertama) return;
    if (kodeTombol === 'Space') {
      if (statusPermainan === 'menu' || statusPermainan === 'over') mulaiPermainan();
      else if (statusPermainan === 'playing') {
        penyanggaLompatan = 0.15;
        lompat();
      }
    }
    if (kodeTombol === 'ShiftLeft' || kodeTombol === 'ShiftRight') aktifkanDorongan();
  }
  document.addEventListener('keydown', (peristiwa) => {
    if (peristiwa.ctrlKey || peristiwa.metaKey || peristiwa.altKey) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(peristiwa.target.tagName)) return;
    if (peristiwa.code === 'Escape' || peristiwa.code === 'KeyP') {
      peristiwa.preventDefault();
      if (peristiwa.repeat) return;
      if (statusPermainan === 'paused') lanjutkanPermainan();
      else jedaPermainan();
      return;
    }
    const sedangDikendalikan = [
      'Space',
      'KeyA',
      'KeyD',
      'KeyW',
      'KeyS',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'ShiftLeft',
      'ShiftRight',
    ];
    if (!sedangDikendalikan.includes(peristiwa.code)) return;
    // Tombol antarmuka tetap memakai perilaku Spasi bawaan browser.
    if (peristiwa.target.tagName === 'BUTTON' && peristiwa.code === 'Space') return;
    if (['playing', 'countdown', 'dying'].includes(statusPermainan) || peristiwa.code === 'Space')
      peristiwa.preventDefault();
    if (!peristiwa.repeat) tekanTombol(peristiwa.code);
  });
  document.addEventListener('keyup', (peristiwa) => tombolDitekan.delete(peristiwa.code));
  window.addEventListener('blur', () => {
    tombolDitekan.clear();
    jedaPermainan();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) jedaPermainan();
    bingkaiSebelumnya = 0;
    penumpukWaktu = 0;
  });
  document.querySelectorAll('[data-key]').forEach((tombol) => {
    const lepaskanTombol = (peristiwa) => {
      peristiwa.preventDefault();
      tombolDitekan.delete(tombol.dataset.key);
      tombol.classList.remove('pressed');
    };
    tombol.addEventListener('pointerdown', (peristiwa) => {
      peristiwa.preventDefault();
      tombol.setPointerCapture(peristiwa.pointerId);
      tombol.classList.add('pressed');
      tekanTombol(tombol.dataset.key);
    });
    tombol.addEventListener('pointerup', lepaskanTombol);
    tombol.addEventListener('pointercancel', lepaskanTombol);
    tombol.addEventListener('lostpointercapture', lepaskanTombol);
  });
  ambilElemen('start-button').addEventListener('click', mulaiPermainan);
  ambilElemen('restart-button').addEventListener('click', mulaiPermainan);
  ambilElemen('pause-button').addEventListener('click', jedaPermainan);
  ambilElemen('resume-button').addEventListener('click', lanjutkanPermainan);
  document
    .querySelectorAll('.return-menu')
    .forEach((tombol) => tombol.addEventListener('click', kembaliKeMenu));
  ambilElemen('fullscreen-button').addEventListener('click', async () => {
    const sasaran = document.documentElement;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (sasaran?.requestFullscreen) await sasaran.requestFullscreen();
      else tampilkanPemberitahuan('Layar penuh tidak tersedia di browser ini.');
    } catch {
      tampilkanPemberitahuan('Layar penuh tidak dapat diaktifkan saat ini.');
    }
  });
  window.addEventListener('resize', () => {
    if (statusPermainan === 'playing' || statusPermainan === 'paused' || statusPermainan === 'countdown')
      ambilElemen('touch-controls').hidden =
        !!kondisiKalah || (!matchMedia('(pointer:coarse)').matches && innerWidth > 760);
  });
  // ===== PENGATURAN AUDIO =====
  function simpanPengaturanAudio() {
    penyimpananLokal.set('settings', pengaturan);
    perbaruiTombolAudio();
  }
  function perbaruiTombolAudio() {
    ambilElemen('sound-toggle')
      .querySelector('use')
      .setAttribute('href', pengaturan.muted ? '#i-mute' : '#i-sound');
    ambilElemen('sound-toggle').setAttribute(
      'aria-label',
      pengaturan.muted ? 'Aktifkan suara' : 'Matikan suara',
    );
    ambilElemen('sound-toggle').setAttribute('aria-pressed', String(!pengaturan.muted));
  }
  ambilElemen('sound-toggle').addEventListener('click', () => {
    pengaturan.muted = !pengaturan.muted;
    if (!pengaturan.muted) pengaturan.sfx = true;
    aktifkanAudio();
    simpanPengaturanAudio();
    aturVolumeAudio();
    if (!pengaturan.muted) mainkanEfekSuara('money');
  });

  // ===== EFEK SUARA DAN MUSIK =====
  // Efek suara dibuat langsung menggunakan Web Audio API browser.
  function aktifkanAudio() {
    try {
      if (!konteksAudio) {
        const KonstruktorAudio = window.AudioContext || window.webkitAudioContext;
        if (!KonstruktorAudio) return;
        konteksAudio = new KonstruktorAudio();
        audioUtama = konteksAudio.createGain();
        audioUtama.connect(konteksAudio.destination);
      }
      if (konteksAudio.state === 'suspended') konteksAudio.resume().catch(() => {});
      aturVolumeAudio();
    } catch {
      /* Permainan tetap dapat dijalankan jika Web Audio tidak tersedia. */
    }
  }
  function aturVolumeAudio() {
    if (audioUtama)
      audioUtama.gain.setTargetAtTime(
        pengaturan.muted || statusPermainan === 'paused' || document.hidden ? 0 : pengaturan.volume * 0.22,
        konteksAudio.currentTime,
        0.035,
      );
  }
  function bunyikanNada(
    frekuensi,
    waktuPemutaran,
    durasi,
    jenisNada = 'square',
    volumeAudio = 0.2,
    frekuensiAkhir = 0,
  ) {
    if (!konteksAudio || !audioUtama) return;
    const osilator = konteksAudio.createOscillator(),
      penguatanAudio = konteksAudio.createGain();
    osilator.type = jenisNada;
    osilator.frequency.setValueAtTime(frekuensi, waktuPemutaran);
    if (frekuensiAkhir)
      osilator.frequency.exponentialRampToValueAtTime(frekuensiAkhir, waktuPemutaran + durasi);
    penguatanAudio.gain.setValueAtTime(0, waktuPemutaran);
    penguatanAudio.gain.linearRampToValueAtTime(volumeAudio, waktuPemutaran + 0.008);
    penguatanAudio.gain.exponentialRampToValueAtTime(0.001, waktuPemutaran + durasi);
    osilator.connect(penguatanAudio);
    penguatanAudio.connect(audioUtama);
    osilator.start(waktuPemutaran);
    osilator.stop(waktuPemutaran + durasi + 0.02);
    osilator.onended = () => {
      osilator.disconnect();
      penguatanAudio.disconnect();
    };
  }
  function mainkanEfekSuara(jenisBarang) {
    if (!pengaturan.sfx || pengaturan.muted || !konteksAudio) return;
    const faktorInterpolasi = konteksAudio.currentTime;
    if (jenisBarang === 'jump') bunyikanNada(240, faktorInterpolasi, 0.14, 'square', 0.27, 600);
    if (jenisBarang === 'money') {
      bunyikanNada(880, faktorInterpolasi, 0.07);
      bunyikanNada(1320, faktorInterpolasi + 0.06, 0.13);
    }
    if (jenisBarang === 'aspiration')
      [523, 659, 784].forEach((frekuensiNada, indeksLoop) =>
        bunyikanNada(frekuensiNada, faktorInterpolasi + indeksLoop * 0.06, 0.16, 'triangle', 0.4),
      );
    if (jenisBarang === 'hurt') bunyikanNada(180, faktorInterpolasi, 0.25, 'sawtooth', 0.25, 65);
    if (jenisBarang === 'defeat') {
      [392, 330, 262, 196].forEach((uang, indeksData) =>
        bunyikanNada(uang, faktorInterpolasi + 0.12 + indeksData * 0.16, 0.23, 'triangle', 0.32),
      );
      bunyikanNada(147, faktorInterpolasi + 0.79, 0.4, 'triangle', 0.22, 98);
    }
    if (jenisBarang === 'boost')
      [330, 440, 660, 880].forEach((frekuensiNada, indeksLoop) =>
        bunyikanNada(frekuensiNada, faktorInterpolasi + indeksLoop * 0.07, 0.3, 'triangle', 0.4),
      );
  }
  function perbaruiMusik() {
    if (
      !konteksAudio ||
      !pengaturan.music ||
      pengaturan.muted ||
      statusPermainan === 'paused' ||
      statusPermainan === 'dying' ||
      statusPermainan === 'over' ||
      document.hidden
    ) {
      ketukanBerikutnya = 0;
      return;
    }
    const faktorInterpolasi = konteksAudio.currentTime;
    if (!ketukanBerikutnya || ketukanBerikutnya < faktorInterpolasi - 0.1) ketukanBerikutnya = faktorInterpolasi + 0.02;
    const melodi = [523, 0, 659, 784, 659, 587, 523, 0, 440, 523, 587, 659, 587, 0, 392, 440];
    while (ketukanBerikutnya < faktorInterpolasi + 0.1) {
      const frekuensiNada = melodi[ketukan % melodi.length];
      if (frekuensiNada) bunyikanNada(frekuensiNada, ketukanBerikutnya, 0.17, 'triangle', 0.12);
      if (ketukan % 2 === 0)
        bunyikanNada([131, 165, 147, 131][Math.floor(ketukan / 4) % 4], ketukanBerikutnya, 0.2, 'triangle', 0.13);
      ketukanBerikutnya += 0.235;
      ketukan++;
    }
  }

  // ===== PEMILIHAN KARAKTER =====
  // Karakter hanya dapat diganti saat berada di menu.
  function perbaruiPilihanKarakter() {
    document.querySelectorAll('[data-character]').forEach((tombol) => {
      const aktif = tombol.dataset.character === idKarakter;
      tombol.setAttribute('aria-pressed', String(aktif));
      tombol.classList.toggle('selected', aktif);
      tombol.disabled = !siap;
      tombol.title = 'Pilih dan lihat gerakan ' + kumpulanKarakter[tombol.dataset.character].label;
    });
    ambilElemen('character-choice-note').textContent = 'Karakter aktif: ' + kumpulanKarakter[idKarakter].label;
  }
  function pilihKarakter(id) {
    if (!siap || !Object.hasOwn(kumpulanKarakter, id) || !['menu', 'over'].includes(statusPermainan))
      return false;
    idKarakter = id;
    manifestAnimasi = kumpulanKarakter[id].manifest;
    kumpulanSprite = kumpulanSpriteKarakter[id];
    penyimpananLokal.set('character', id);
    if (statusPermainan === 'menu') waktuPratinjauMenu = DURASI_PRATINJAU_MENU;
    aturAnimasiPemain(
      statusPermainan === 'menu' ? 'idle' : pemain.animation,
      statusPermainan === 'menu' ? 'ground' : pemain.animationGroup,
      true,
    );
    perbaruiPilihanKarakter();
    return true;
  }
  document
    .querySelectorAll('[data-character]')
    .forEach((tombol) =>
      tombol.addEventListener('click', () => pilihKarakter(tombol.dataset.character)),
    );

  perbaruiTombolAudio();
  perbaruiPilihanKarakter();
  perbaruiRekorTerbaik();
  perbaruiPanelInfo();
  perbaruiTema();
  muatSeluruhAset();
  requestAnimationFrame(bingkai);
})();
