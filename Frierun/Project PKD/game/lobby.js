////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: i18n.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
////////////////// BAHASA (i18n) //////////////////
///////////////////////////////////////////////
// Dimuat PALING AWAL (sebelum inventory.js dan lobby.js). Menyediakan 3 bahasa: English, Indonesia, 日本語.
//
//   I18n.t('kunci', { n: 5 })   -> teks sesuai bahasa aktif ({n} diganti nilai)
//   I18n.set('ja')              -> ganti bahasa; semua elemen ber-atribut data-i18n langsung ikut berubah
//   I18n.apply(elemen)          -> terapkan terjemahan ke elemen dan isinya
//   I18n.onChange(fn)           -> jalankan fn setiap bahasa berganti (untuk teks yang dibuat lewat JS)
//
// Atribut HTML yang didukung:
//   data-i18n="kunci"        -> mengisi textContent
//   data-i18n-html="kunci"   -> mengisi innerHTML (untuk teks tebal <b>)
//   data-i18n-aria="kunci"   -> mengisi aria-label
//   data-i18n-title="kunci"  -> mengisi title
//
// Tambah bahasa baru: tambahkan objek baru di DICT dan satu baris di LANGS.

const I18n = (function () {
    const KEY = 'dinoRunnerLang';
    const DEFAULT = 'id';
    const LANGS = [
        { code: 'en', label: 'English' },
        { code: 'id', label: 'Indonesia' },
        { code: 'ja', label: '日本語' }
    ];

    const DICT = {
        en: {
            'menu.play': 'Play', 'menu.settings': 'Settings', 'menu.shop': 'Shop', 'menu.help': 'Help',
            'menu.hint': 'Click anywhere to start the music', 'menu.fullscreen': 'Fullscreen (F)',
            'stat.best': 'Best score', 'stat.coins': 'Coins',
            'load.loading': 'LOADING', 'load.ready': 'READY!', 'load.tip': 'Tip:',
            'mode.title': 'Select Mode', 'mode.sub': 'How do you want to play?',
            'mode.run': 'Run Mode', 'mode.runDesc': 'Jump and double jump (1)',
            'mode.fly': 'Fly Mode', 'mode.flyDesc': 'Hold to rise, release to descend (2)', 'mode.back': 'Back',
            'help.title': 'How to Play', 'help.sub': 'Run as far as you can and collect coins',
            'help.close': 'Close',
            'shop.title': 'Shop', 'shop.wallet': 'Your coins', 'shop.own': 'Owned: {n}',
            'shop.buy': 'Buy x{n} ({p})', 'shop.dropOnly': 'Only from drops in the game',
            'shop.full': 'Blue Potion is full', 'shop.noCoins': 'Not enough coins', 'shop.got': 'Got {n} Blue Potion',
            'potion.red.name': 'Red Potion', 'potion.blue.name': 'Blue Potion', 'potion.purple.name': 'Purple Potion',
            'potion.red.tip': 'Restore 2 HP', 'potion.blue.tip': 'Fire Zoltrak', 'potion.purple.tip': 'Invincible for 3 seconds',
            'set.title': 'Settings', 'set.sub': 'Customize your game',
            'set.lang': 'Language', 'set.diff': 'Difficulty',
            'diff.easy': 'Easy', 'diff.medium': 'Medium', 'diff.hard': 'Hard',
            'diff.easy.desc': 'Relaxed: slower pace, fewer obstacles, less damage.',
            'diff.medium.desc': 'Balanced: the standard game settings.',
            'diff.hard.desc': 'Challenging: fast pace, tight obstacles, frequent birds, shorter invincibility.',
            'set.char': 'Character', 'set.charNote': 'The character can’t be changed while playing.',
            'char.n': 'Character {n}', 'char.soon': 'Coming soon',
            'set.sound': 'Sound', 'set.soundOn': 'Sound: On', 'set.soundOff': 'Sound: Off', 'set.soundHint': 'Tap to toggle',
            'set.music': 'Music volume', 'set.sfx': 'SFX volume', 'set.close': 'Close',
            'pause.title': 'Paused', 'pause.continue': 'Continue', 'pause.setting': 'Settings', 'pause.quit': 'Quit',
            'hud.score': 'Score', 'go.title': 'Game Over', 'go.score': 'Score', 'go.coins': 'Coins', 'go.retry': 'Retry',
            'go.record': 'New record!', 'go.menu': 'Main menu',
            'pt.jumpFirst': 'Jump first to attack the boss!', 'pt.out': '{name} is out', 'pt.hpFull': 'HP is already full',
            'beast.stun': 'STUNNED!', 'pt.stillImmune': 'Still invincible', 'pt.immune': 'INVINCIBLE!', 'pt.full': '{name} is full',
            'boss.name': 'DRAGON', 'beast.name': 'NAMELESS BEAST',
            "help.tab.ctl": "Controls",
            "help.tab.item": "Items",
            "help.tab.obs": "Obstacles",
            "help.tab.boss": "Bosses",
            "help.sub": "Run as far as you can, collect coins and beat the bosses",
            "help.jump": "<b>Space</b> / <b>&uarr;</b> / click: jump. Press again in mid-air for a double jump.",
            "help.fly": "Fly Mode: hold <b>Space</b> / <b>&uarr;</b> / click to rise, release to descend.",
            "help.down": "<b>&darr;</b> fall faster (Run Mode).",
            "help.battle": "Boss fights: <b>W</b> <b>A</b> <b>S</b> <b>D</b> or the <b>Arrow keys</b> to move up, left, down (crouch) and right.",
            "help.potkeys": "<b>{r}</b> Red Potion &middot; <b>{t}</b> Zoltrak (Blue Potion) &middot; <b>{y}</b> Purple Potion.",
            "help.parrykey": "In Miniboss and Boss fights, hold <b>{p}</b> to Parry. Release to stop. No cooldown, but you can’t fire Zoltrak while parrying. Not available while running.",
            "help.pause": "<b>Esc</b> pause the game.",
            "help.fs": "<b>F</b> fullscreen.",
            "help.rebind": "Change the potion and Parry keys in <b>Settings &rarr; Keys</b>.",
            "hp.coin.n": "Coin",
            "hp.coin.d": "Collect them while you run. Spend them in the Shop on Blue Potions and new characters. Beating the Nameless Beast and the Dragon pays out big rewards.",
            "hp.heart.n": "Heart",
            "hp.heart.d": "Rare drop. Restores 1 HP the moment you touch it. Every hit you take costs hearts.",
            "hp.red.n": "Red Potion ({r})",
            "hp.red.d": "Restores 2 HP. Drops from obstacles. It is not used if your HP is already full.",
            "hp.blue.n": "Blue Potion ({t})",
            "hp.blue.d": "Fires <b>Zoltrak</b>: a piercing laser that destroys every obstacle in its path. 1 potion = 1 shot, 1.5 s cooldown. Buy it in the Shop or pick up drops. Can’t be used while parrying.",
            "hp.purple.n": "Purple Potion ({y})",
            "hp.purple.d": "Invincible to all damage for 3 seconds. Very rare drop. Also protects you from the Beast’s stun.",
            "hp.parry.n": "Parry ({p}, hold) – boss fights only",
            "hp.parry.d": "An ability with <b>no cooldown</b>, available <b>only in Miniboss and Boss fights</b>. Hold the key to raise a golden shield that blocks fireballs and roars without taking damage. Press it right before a fireball arrives for a <b>PERFECT PARRY</b> that reflects it back at the Dragon (1 damage). You move slower and can’t use Zoltrak while parrying.",
            "hp.barrel1.n": "Single barrel",
            "hp.barrel1.d": "Jump over it. Touching it costs 1 HP.",
            "hp.barrel2.n": "Double barrels",
            "hp.barrel2.d": "Wider than a single barrel, so jump earlier. A double jump makes it easy.",
            "hp.barrel3.n": "Barrel stack",
            "hp.barrel3.d": "A tall pyramid. Use a double jump, or blast it away with Zoltrak.",
            "hp.bird.n": "Bird",
            "hp.bird.d": "Flies faster than the world and at head height. Time your jump or stay low; Zoltrak destroys it.",
            "hp.beast.n": "Nameless Beast (Miniboss)",
            "hp.beast.d": "Appears at random and freezes the world into an arena. Its <b>Roar Shockwave</b> destroys obstacles and stuns you for 0.5 s (and costs 1 HP). Dodge the ring, Parry it or drink a Purple Potion. Defeat it with 3 Zoltrak hits.",
            "hp.boss.n": "Dragon (Boss)",
            "hp.boss.d": "Arrives after 2 minutes of play. Its fireballs are <b>fast, accurate and follow where you are heading</b>, and it fires faster once it is hurt. Zoltrak only counts when you are <b>in the air</b>. 8 hits to bring it down. Parry its fireballs, ideally with perfect timing, to hit it back.",
            "hp.reward": "+{n} coins",
            "hp.dmg": "-{n} HP",
            "parry.name": "Parry",
            "parry.tip": "Hold to block (no cooldown)",
            "parry.hold": "HOLD",
            "parry.holdShort": "hold",
            "parry.block": "PARRY!",
            "parry.perfect": "PERFECT!",
            "parry.reflect": "REFLECTED!",
            "pt.parryLock": "Can’t use Zoltrak while parrying",
            "reward.beast": "NAMELESS BEAST DEFEATED!",
            "reward.boss": "DRAGON DEFEATED!",
            "reward.coins": "+{n} coins",
            "battle.hint": "<b>WASD</b> / <b>Arrows</b> move &middot; <b>S</b> / <b>&darr;</b> crouch &middot; <b>{t}</b> Zoltrak &middot; <b>{p}</b> Parry (hold)",
            "set.charHint": "Buy more characters in the Shop.",
            "set.keys": "Keys",
            "set.keysHint": "Click a key, then press the new keyboard key.",
            "set.keysReset": "Reset keys to default",
            "set.keysDone": "Keys reset to default.",
            "set.keyPress": "Press...",
            "set.keyWait": "Press a new key for {n} (Esc to cancel)",
            "set.keyReserved": "{k} is already used by the game. Pick another key.",
            "set.keySwapped": "{k} was used by {n}, so the two keys were swapped.",
            "set.keySet": "{n} is now {k}.",
            "shop.potions": "Potions",
            "shop.chars": "Characters",
            "shop.owned": "Owned",
            "shop.equipped": "In use",
            "shop.equip": "Equip",
            "shop.unlock": "Unlock",
            "shop.charDesc": "Skills: Zoltrak, Parry and potions. Same gameplay as Frieren.",
            "shop.charGot": "{name} unlocked!",
            "shop.charEquip": "{name} equipped",
            "potion.red.desc": "Restores 2 HP. Press {r}.",
            "potion.blue.desc": "Zoltrak energy. 1 potion = 1 shot. Press {t}. Can also be found in the game.",
            "potion.purple.desc": "Invincible to all damage for 3 seconds. Press {y}."
        },
        id: {
            'menu.play': 'Main', 'menu.settings': 'Setelan', 'menu.shop': 'Toko', 'menu.help': 'Bantuan',
            'menu.hint': 'Klik di mana saja untuk memulai musik', 'menu.fullscreen': 'Layar penuh (F)',
            'stat.best': 'Skor terbaik', 'stat.coins': 'Koin',
            'load.loading': 'MEMUAT', 'load.ready': 'SIAP!', 'load.tip': 'Tips:',
            'mode.title': 'Pilih Mode', 'mode.sub': 'Bagaimana kamu ingin bermain?',
            'mode.run': 'Mode Lari', 'mode.runDesc': 'Lompat dan double jump (1)',
            'mode.fly': 'Mode Terbang', 'mode.flyDesc': 'Tahan untuk naik, lepas untuk turun (2)', 'mode.back': 'Kembali',
            'help.title': 'Cara Bermain', 'help.sub': 'Lari sejauh mungkin dan kumpulkan koin',
            'help.close': 'Tutup',
            'shop.title': 'Toko', 'shop.wallet': 'Koin kamu', 'shop.own': 'Dimiliki: {n}',
            'shop.buy': 'Beli x{n} ({p})', 'shop.dropOnly': 'Hanya dari drop di game',
            'shop.full': 'Blue Potion sudah penuh', 'shop.noCoins': 'Koin tidak cukup', 'shop.got': 'Dapat {n} Blue Potion',
            'potion.red.name': 'Red Potion', 'potion.blue.name': 'Blue Potion', 'potion.purple.name': 'Purple Potion',
            'potion.red.tip': 'Pulihkan 2 HP', 'potion.blue.tip': 'Tembakkan Zoltrak', 'potion.purple.tip': 'Kebal 3 detik',
            'set.title': 'Pengaturan', 'set.sub': 'Atur permainanmu',
            'set.lang': 'Bahasa', 'set.diff': 'Tingkat kesulitan',
            'diff.easy': 'Mudah', 'diff.medium': 'Sedang', 'diff.hard': 'Sulit',
            'diff.easy.desc': 'Santai: laju lebih lambat, rintangan jarang, kerusakan lebih kecil.',
            'diff.medium.desc': 'Seimbang: pengaturan standar game.',
            'diff.hard.desc': 'Menantang: laju cepat, rintangan rapat, burung sering, jeda kebal lebih singkat.',
            'set.char': 'Karakter', 'set.charNote': 'Karakter tidak bisa diganti saat bermain.',
            'char.n': 'Karakter {n}', 'char.soon': 'Segera hadir',
            'set.sound': 'Suara', 'set.soundOn': 'Suara: Nyala', 'set.soundOff': 'Suara: Mati', 'set.soundHint': 'Ketuk untuk mengubah',
            'set.music': 'Volume musik', 'set.sfx': 'Volume SFX', 'set.close': 'Tutup',
            'pause.title': 'Dijeda', 'pause.continue': 'Lanjut', 'pause.setting': 'Setelan', 'pause.quit': 'Keluar',
            'hud.score': 'Skor', 'go.title': 'Game Over', 'go.score': 'Skor', 'go.coins': 'Koin', 'go.retry': 'Ulangi',
            'go.record': 'Rekor baru!', 'go.menu': 'Menu utama',
            'pt.jumpFirst': 'Lompat dulu untuk menyerang boss!', 'pt.out': '{name} habis', 'pt.hpFull': 'HP sudah penuh',
            'beast.stun': 'PINGSAN!', 'pt.stillImmune': 'Masih kebal', 'pt.immune': 'KEBAL!', 'pt.full': '{name} penuh',
            'boss.name': 'NAGA', 'beast.name': 'NAMELESS BEAST',
            "help.tab.ctl": "Kontrol",
            "help.tab.item": "Item",
            "help.tab.obs": "Rintangan",
            "help.tab.boss": "Boss",
            "help.sub": "Lari sejauh mungkin, kumpulkan koin, dan kalahkan boss",
            "help.jump": "<b>Space</b> / <b>&uarr;</b> / klik: lompat. Tekan lagi di udara untuk double jump.",
            "help.fly": "Mode Terbang: tahan <b>Space</b> / <b>&uarr;</b> / klik untuk naik, lepas untuk turun.",
            "help.down": "<b>&darr;</b> jatuh lebih cepat (Mode Lari).",
            "help.battle": "Saat melawan boss: <b>W</b> <b>A</b> <b>S</b> <b>D</b> atau <b>Panah</b> untuk gerak naik, kiri, nunduk, dan kanan.",
            "help.potkeys": "<b>{r}</b> Red Potion &middot; <b>{t}</b> Zoltrak (Blue Potion) &middot; <b>{y}</b> Purple Potion.",
            "help.parrykey": "Saat melawan Miniboss dan Boss, tahan <b>{p}</b> untuk Parry. Lepas untuk berhenti. Tanpa cooldown, tapi Zoltrak tidak bisa dipakai saat parry. Tidak tersedia saat berlari.",
            "help.pause": "<b>Esc</b> jeda game.",
            "help.fs": "<b>F</b> layar penuh.",
            "help.rebind": "Ubah tombol potion dan Parry di <b>Pengaturan &rarr; Tombol</b>.",
            "hp.coin.n": "Koin",
            "hp.coin.d": "Kumpulkan saat berlari. Belanjakan di Toko untuk Blue Potion dan karakter baru. Mengalahkan Nameless Beast dan Naga memberi hadiah koin besar.",
            "hp.heart.n": "Hati",
            "hp.heart.d": "Drop langka. Memulihkan 1 HP saat disentuh. Setiap serangan yang kena mengurangi hati.",
            "hp.red.n": "Red Potion ({r})",
            "hp.red.d": "Pulihkan 2 HP. Didapat dari drop rintangan. Tidak terpakai jika HP sudah penuh.",
            "hp.blue.n": "Blue Potion ({t})",
            "hp.blue.d": "Menembakkan <b>Zoltrak</b>: laser tembus yang menghancurkan semua rintangan di jalurnya. 1 potion = 1 tembakan, cooldown 1,5 detik. Beli di Toko atau ambil dari drop. Tidak bisa dipakai saat parry.",
            "hp.purple.n": "Purple Potion ({y})",
            "hp.purple.d": "Kebal semua damage 3 detik. Drop sangat langka. Juga melindungi dari stun Beast.",
            "hp.parry.n": "Parry ({p}, tahan) – hanya saat boss",
            "hp.parry.d": "Kemampuan <b>tanpa cooldown</b> yang <b>hanya ada saat melawan Miniboss dan Boss</b>. Tahan tombolnya untuk memunculkan perisai emas yang menangkis bola api dan raungan tanpa damage. Tekan tepat sebelum bola api tiba untuk <b>PERFECT PARRY</b> yang memantulkannya ke Naga (1 damage). Kamu bergerak lebih lambat dan tidak bisa memakai Zoltrak saat parry.",
            "hp.barrel1.n": "Tong tunggal",
            "hp.barrel1.d": "Lompati. Menyentuhnya mengurangi 1 HP.",
            "hp.barrel2.n": "Tong ganda",
            "hp.barrel2.d": "Lebih lebar dari tong tunggal, jadi lompat lebih awal. Double jump membuatnya mudah.",
            "hp.barrel3.n": "Tumpukan tong",
            "hp.barrel3.d": "Piramida tinggi. Pakai double jump, atau hancurkan dengan Zoltrak.",
            "hp.bird.n": "Burung",
            "hp.bird.d": "Terbang lebih cepat dari dunia dan setinggi kepala. Atur waktu lompatmu atau tetap rendah; Zoltrak bisa menghancurkannya.",
            "hp.beast.n": "Nameless Beast (Miniboss)",
            "hp.beast.d": "Muncul acak dan mengubah dunia jadi arena. <b>Roar Shockwave</b>-nya menghancurkan rintangan dan membuatmu pingsan 0,5 detik (dan -1 HP). Hindari cincinnya, Parry, atau minum Purple Potion. Kalahkan dengan 3 tembakan Zoltrak.",
            "hp.boss.n": "Naga (Boss)",
            "hp.boss.d": "Datang setelah 2 menit bermain. Bola apinya <b>cepat, akurat, dan mengikuti arah gerakmu</b>, dan makin cepat menembak saat terluka. Zoltrak hanya dihitung saat kamu <b>di udara</b>. Butuh 8 hit untuk menjatuhkannya. Tangkis bola apinya, idealnya dengan timing perfect, untuk membalasnya.",
            "hp.reward": "+{n} koin",
            "hp.dmg": "-{n} HP",
            "parry.name": "Parry",
            "parry.tip": "Tahan untuk menangkis (tanpa cooldown)",
            "parry.hold": "TAHAN",
            "parry.holdShort": "tahan",
            "parry.block": "TANGKIS!",
            "parry.perfect": "PERFECT!",
            "parry.reflect": "DIPANTULKAN!",
            "pt.parryLock": "Zoltrak tidak bisa dipakai saat parry",
            "reward.beast": "NAMELESS BEAST KALAH!",
            "reward.boss": "NAGA KALAH!",
            "reward.coins": "+{n} koin",
            "battle.hint": "<b>WASD</b> / <b>Panah</b> bergerak &middot; <b>S</b> / <b>&darr;</b> nunduk &middot; <b>{t}</b> Zoltrak &middot; <b>{p}</b> Parry (tahan)",
            "set.charHint": "Beli karakter lain di Toko.",
            "set.keys": "Tombol",
            "set.keysHint": "Klik sebuah tombol, lalu tekan tombol keyboard yang baru.",
            "set.keysReset": "Kembalikan tombol ke bawaan",
            "set.keysDone": "Tombol dikembalikan ke bawaan.",
            "set.keyPress": "Tekan...",
            "set.keyWait": "Tekan tombol baru untuk {n} (Esc untuk batal)",
            "set.keyReserved": "{k} sudah dipakai game. Pilih tombol lain.",
            "set.keySwapped": "{k} dipakai oleh {n}, jadi kedua tombol ditukar.",
            "set.keySet": "{n} sekarang {k}.",
            "shop.potions": "Potion",
            "shop.chars": "Karakter",
            "shop.owned": "Dimiliki",
            "shop.equipped": "Dipakai",
            "shop.equip": "Pakai",
            "shop.unlock": "Buka",
            "shop.charDesc": "Skill: Zoltrak, Parry, dan potion. Gameplay sama seperti Frieren.",
            "shop.charGot": "{name} terbuka!",
            "shop.charEquip": "{name} dipakai",
            "potion.red.desc": "Pulihkan 2 HP. Tekan {r}.",
            "potion.blue.desc": "Energi Zoltrak. 1 potion = 1 tembakan. Tekan {t}. Bisa juga ditemukan di game.",
            "potion.purple.desc": "Kebal semua damage 3 detik. Tekan {y}."
        },
        ja: {
            'menu.play': 'プレイ', 'menu.settings': '設定', 'menu.shop': 'ショップ', 'menu.help': 'ヘルプ',
            'menu.hint': 'クリックして音楽をスタート', 'menu.fullscreen': 'フルスクリーン (F)',
            'stat.best': 'ベストスコア', 'stat.coins': 'コイン',
            'load.loading': 'ロード中', 'load.ready': '準備完了!', 'load.tip': 'ヒント:',
            'mode.title': 'モード選択', 'mode.sub': 'どうやって遊ぶ?',
            'mode.run': 'ランモード', 'mode.runDesc': 'ジャンプと二段ジャンプ (1)',
            'mode.fly': 'フライモード', 'mode.flyDesc': '押して上昇、離して下降 (2)', 'mode.back': '戻る',
            'help.title': '遊び方', 'help.sub': 'できるだけ遠くまで走って、コインを集めよう',
            'help.close': '閉じる',
            'shop.title': 'ショップ', 'shop.wallet': '所持コイン', 'shop.own': '所持数: {n}',
            'shop.buy': '{n}個購入 ({p})', 'shop.dropOnly': 'ゲーム内のドロップのみ',
            'shop.full': 'ブルーポーションはいっぱいです', 'shop.noCoins': 'コインが足りません', 'shop.got': 'ブルーポーションを{n}個入手',
            'potion.red.name': 'レッドポーション', 'potion.blue.name': 'ブルーポーション', 'potion.purple.name': 'パープルポーション',
            'potion.red.tip': 'HPを2回復', 'potion.blue.tip': 'ゾルトラークを発射', 'potion.purple.tip': '3秒間無敵',
            'set.title': '設定', 'set.sub': 'ゲームをカスタマイズ',
            'set.lang': '言語', 'set.diff': '難易度',
            'diff.easy': 'かんたん', 'diff.medium': 'ふつう', 'diff.hard': 'むずかしい',
            'diff.easy.desc': 'のんびり: 速度が遅く、障害物が少なく、ダメージも小さい。',
            'diff.medium.desc': 'バランス型: 標準の設定。',
            'diff.hard.desc': '挑戦的: 速くて障害物が密集し、鳥も多く、無敵時間も短い。',
            'set.char': 'キャラクター', 'set.charNote': 'プレイ中はキャラクターを変更できません。',
            'char.n': 'キャラクター{n}', 'char.soon': '近日公開',
            'set.sound': 'サウンド', 'set.soundOn': 'サウンド: オン', 'set.soundOff': 'サウンド: オフ', 'set.soundHint': 'タップで切り替え',
            'set.music': '音楽の音量', 'set.sfx': '効果音の音量', 'set.close': '閉じる',
            'pause.title': '一時停止', 'pause.continue': '再開', 'pause.setting': '設定', 'pause.quit': '終了',
            'hud.score': 'スコア', 'go.title': 'ゲームオーバー', 'go.score': 'スコア', 'go.coins': 'コイン', 'go.retry': 'リトライ',
            'go.record': '新記録!', 'go.menu': 'メインメニュー',
            'pt.jumpFirst': 'ボスを攻撃するには先にジャンプしよう!', 'pt.out': '{name}がありません', 'pt.hpFull': 'HPは満タンです',
            'beast.stun': 'スタン!', 'pt.stillImmune': 'まだ無敵中', 'pt.immune': '無敵!', 'pt.full': '{name}はいっぱい',
            'boss.name': 'ドラゴン', 'beast.name': 'ネームレス・ビースト',
            "help.tab.ctl": "操作",
            "help.tab.item": "アイテム",
            "help.tab.obs": "障害物",
            "help.tab.boss": "ボス",
            "help.sub": "できるだけ遠くまで走り、コインを集めてボスを倒そう",
            "help.jump": "<b>Space</b> / <b>&uarr;</b> / クリック: ジャンプ。空中でもう一度押すと二段ジャンプ。",
            "help.fly": "フライモード: <b>Space</b> / <b>&uarr;</b> / クリックを押し続けると上昇、離すと下降。",
            "help.down": "<b>&darr;</b> 速く落下 (ランモード)。",
            "help.battle": "ボス戦: <b>W</b> <b>A</b> <b>S</b> <b>D</b> または<b>矢印キー</b>で 上・左・しゃがみ・右 に移動。",
            "help.potkeys": "<b>{r}</b> レッドポーション &middot; <b>{t}</b> ゾルトラーク (ブルーポーション) &middot; <b>{y}</b> パープルポーション。",
            "help.parrykey": "ミニボス戦とボス戦では <b>{p}</b> を押し続けるとパリィ。離すと止まります。クールダウンなし、ただしパリィ中はゾルトラークを撃てません。通常の走行中は使えません。",
            "help.pause": "<b>Esc</b> ゲームを一時停止。",
            "help.fs": "<b>F</b> フルスクリーン。",
            "help.rebind": "ポーションとパリィのキーは <b>設定 &rarr; キー</b> で変更できます。",
            "hp.coin.n": "コイン",
            "hp.coin.d": "走りながら集めよう。ショップでブルーポーションや新キャラクターを買える。ネームレスビーストとドラゴンを倒すと大きな報酬がもらえる。",
            "hp.heart.n": "ハート",
            "hp.heart.d": "レアドロップ。触れるとHPを1回復。攻撃を受けるとハートが減る。",
            "hp.red.n": "レッドポーション ({r})",
            "hp.red.d": "HPを2回復。障害物からドロップ。HPが満タンなら使われない。",
            "hp.blue.n": "ブルーポーション ({t})",
            "hp.blue.d": "<b>ゾルトラーク</b>を発射: 進路上の障害物をすべて貫通して破壊するレーザー。1本で1発、クールダウン1.5秒。ショップで購入、またはドロップで入手。パリィ中は使えない。",
            "hp.purple.n": "パープルポーション ({y})",
            "hp.purple.d": "3秒間すべてのダメージを無効化。非常にレアなドロップ。ビーストのスタンも防ぐ。",
            "hp.parry.n": "パリィ ({p}・長押し) – ボス戦のみ",
            "hp.parry.d": "<b>クールダウンなし</b>の能力で、<b>ミニボス戦とボス戦でのみ</b>使えます。キーを押し続けると金色のシールドが出て、火の玉と咆哮をダメージなしで防ぎます。火の玉が届く直前に押すと<b>パーフェクトパリィ</b>になり、ドラゴンへ跳ね返します(1ダメージ)。パリィ中は移動が遅くなり、ゾルトラークも使えません。",
            "hp.barrel1.n": "樽 (1個)",
            "hp.barrel1.d": "ジャンプで飛び越えよう。触れるとHP-1。",
            "hp.barrel2.n": "樽 (2個)",
            "hp.barrel2.d": "1個より幅が広いので、早めにジャンプ。二段ジャンプなら楽に越えられる。",
            "hp.barrel3.n": "樽の山",
            "hp.barrel3.d": "高いピラミッド。二段ジャンプか、ゾルトラークで破壊しよう。",
            "hp.bird.n": "鳥",
            "hp.bird.d": "世界より速く、頭の高さを飛んでくる。タイミングよくジャンプするか低く構えよう。ゾルトラークで破壊できる。",
            "hp.beast.n": "ネームレス・ビースト (ミニボス)",
            "hp.beast.d": "ランダムに出現し、世界がアリーナに変わる。<b>咆哮の衝撃波</b>は障害物を壊し、あなたを0.5秒スタンさせる(HP-1)。リングをかわすか、パリィ、またはパープルポーションで防ごう。ゾルトラーク3発で撃破。",
            "hp.boss.n": "ドラゴン (ボス)",
            "hp.boss.d": "プレイ2分後に登場。火の玉は<b>速く、正確で、あなたの進む方向を追ってくる</b>。ダメージを受けるとさらに速く撃つ。ゾルトラークは<b>空中にいる時</b>だけ有効。8ヒットで撃破。火の玉をパリィ(できればパーフェクト)で跳ね返そう。",
            "hp.reward": "+{n}コイン",
            "hp.dmg": "HP -{n}",
            "parry.name": "パリィ",
            "parry.tip": "長押しで防御 (クールダウンなし)",
            "parry.hold": "長押し",
            "parry.holdShort": "長押し",
            "parry.block": "パリィ!",
            "parry.perfect": "パーフェクト!",
            "parry.reflect": "反射!",
            "pt.parryLock": "パリィ中はゾルトラークを使えません",
            "reward.beast": "ネームレス・ビースト撃破!",
            "reward.boss": "ドラゴン撃破!",
            "reward.coins": "+{n}コイン",
            "battle.hint": "<b>WASD</b> / <b>矢印</b> 移動 &middot; <b>S</b> / <b>&darr;</b> しゃがむ &middot; <b>{t}</b> ゾルトラーク &middot; <b>{p}</b> パリィ (長押し)",
            "set.charHint": "ほかのキャラクターはショップで購入できます。",
            "set.keys": "キー",
            "set.keysHint": "キーをクリックして、新しいキーボードのキーを押してください。",
            "set.keysReset": "キーを初期設定に戻す",
            "set.keysDone": "キーを初期設定に戻しました。",
            "set.keyPress": "押して...",
            "set.keyWait": "{n}の新しいキーを押してください (Escでキャンセル)",
            "set.keyReserved": "{k}はゲームで使用中です。別のキーを選んでください。",
            "set.keySwapped": "{k}は{n}が使っていたため、2つのキーを入れ替えました。",
            "set.keySet": "{n}を{k}に設定しました。",
            "shop.potions": "ポーション",
            "shop.chars": "キャラクター",
            "shop.owned": "所持済み",
            "shop.equipped": "使用中",
            "shop.equip": "使う",
            "shop.unlock": "解放",
            "shop.charDesc": "スキル: ゾルトラーク・パリィ・ポーション。フリーレンと同じゲームプレイ。",
            "shop.charGot": "{name}を解放しました!",
            "shop.charEquip": "{name}を使用中",
            "potion.red.desc": "HPを2回復。{r}キーで使用。",
            "potion.blue.desc": "ゾルトラークのエネルギー。1本で1発。{t}キーで使用。ゲーム内でも見つかるよ。",
            "potion.purple.desc": "3秒間すべてのダメージを無効化。{y}キーで使用。"
        }
    };

    const TIPS = {
        en: {
            all: ['Explore the world, meet new friends, and uncover the truth of this journey.',
                  'Coins buy Blue Potions in the Shop. The Nameless Beast roars: kill it with Zoltrak or drink a Purple Potion.',
                  'Birds fly faster than the world around you. Watch their height.',
                  'Press Esc at any time to pause the game.',
                  'Hold your Parry key to block almost anything, but you can’t fire Zoltrak while doing it. A perfectly timed tap reflects fireballs.'],
            run: ['Press jump again in mid-air for a double jump.', 'Release the jump button early for a short hop.'],
            fly: ['Hold to rise, release to glide down.', 'Stay low to slip under high birds, or soar over the low ones.']
        },
        id: {
            all: ['Jelajahi dunia, temui teman baru, dan ungkap kebenaran perjalanan ini.',
                  'Koin dipakai beli Blue Potion di Shop. Nameless Beast mengaum: kalahkan dengan Zoltrak atau minum Purple Potion.',
                  'Burung terbang lebih cepat dari dunia di sekitarmu. Perhatikan ketinggiannya.',
                  'Tekan Esc kapan saja untuk menjeda game.',
                  'Tahan tombol Parry untuk menangkis hampir semuanya, tapi Zoltrak tidak bisa dipakai saat itu. Tap tepat waktu memantulkan bola api.'],
            run: ['Tekan lompat lagi di udara untuk double jump.', 'Lepas tombol lompat lebih awal untuk lompatan pendek.'],
            fly: ['Tahan untuk naik, lepas untuk meluncur turun.', 'Terbang rendah untuk lolos dari burung yang tinggi, atau melesat di atas burung yang rendah.']
        },
        ja: {
            all: ['世界を旅して、新しい仲間と出会い、この旅の真実を見つけ出そう。',
                  'コインはショップでブルーポーションを買うのに使うよ。ネームレスビーストの咆哮はゾルトラークかパープルポーションで防ごう。',
                  '鳥は周りの世界よりも速く飛ぶ。高さに気をつけて。',
                  'Escキーでいつでもゲームを一時停止できるよ。',
                  'パリィキーを押し続けるとほとんどの攻撃を防げるけど、その間ゾルトラークは撃てない。ぴったりのタイミングなら火の玉を跳ね返せるよ。'],
            run: ['空中でもう一度ジャンプすると二段ジャンプができるよ。', 'ジャンプボタンを早めに離すと、小さくジャンプできる。'],
            fly: ['押し続けると上昇、離すと滑るように下降するよ。', '低く飛べば高い鳥の下をくぐれて、高く飛べば低い鳥を越えられる。']
        }
    };

    function valid(c) { return LANGS.some(function (l) { return l.code === c; }); }
    function load() {
        try { const c = localStorage.getItem(KEY); if (valid(c)) return c; } catch (e) {}
        return DEFAULT;
    }
    let cur = load();
    const listeners = [];
    document.documentElement.lang = cur;

    function lang() { return cur; }
    function t(key, vars) {
        let s = (DICT[cur] && DICT[cur][key]) || DICT.en[key] || key;
        if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
        return s;
    }
    function tips() { return TIPS[cur] || TIPS.en; }

    function apply(root) {
        root = root || document;
        const each = function (sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), fn); };
        if (root.nodeType === 1) {      // elemen akar ikut diproses
            ['i18n', 'i18nHtml', 'i18nAria', 'i18nTitle'].forEach(function (d) {
                if (root.dataset && root.dataset[d]) fill(root, d);
            });
        }
        each('[data-i18n]', function (e) { fill(e, 'i18n'); });
        each('[data-i18n-html]', function (e) { fill(e, 'i18nHtml'); });
        each('[data-i18n-aria]', function (e) { fill(e, 'i18nAria'); });
        each('[data-i18n-title]', function (e) { fill(e, 'i18nTitle'); });
    }
    function fill(e, kind) {
        const text = t(e.dataset[kind]);
        if (kind === 'i18n') e.textContent = text;
        else if (kind === 'i18nHtml') e.innerHTML = text;
        else if (kind === 'i18nAria') e.setAttribute('aria-label', text);
        else if (kind === 'i18nTitle') e.title = text;
    }

    function set(code) {
        if (!valid(code) || code === cur) return;
        cur = code;
        try { localStorage.setItem(KEY, cur); } catch (e) {}
        document.documentElement.lang = cur;
        apply(document);
        listeners.forEach(function (fn) { try { fn(cur); } catch (e) { console.error(e); } });
    }
    function onChange(fn) { listeners.push(fn); }

    apply(document);        // isi teks awal untuk elemen yang sudah ada di index.html

    return { t: t, tips: tips, lang: lang, set: set, apply: apply, onChange: onChange, LANGS: LANGS };
})();

////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: keys.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
/////////////// KEYBIND (TOMBOL) //////////////
///////////////////////////////////////////////
// Dimuat setelah i18n.js, SEBELUM lobby.js. Menyimpan tombol untuk 4 aksi di localStorage:
//   red    : Red Potion (heal)          default R
//   blue   : Blue Potion (Zoltrak)      default T
//   purple : Purple Potion (kebal)      default Y
//   parry  : Parry (tahan = terus parry) default E
// Dipakai oleh: lobby.js (menu Pengaturan > Tombol), potion.js, parry.js, battle.js, help.
//
//   Keys.get('blue')            -> 'KeyT'  (kode tombol, event.code)
//   Keys.label('KeyT')          -> 'T'     (teks yang ditampilkan)
//   Keys.set('blue', 'KeyG')    -> { ok:true, swapped:'red' | null }  atau { ok:false, reason:'reserved' }
//   Keys.reset()                -> kembali ke bawaan
//   Keys.onChange(fn)           -> dipanggil tiap tombol berubah

const Keys = (function () {
    const KEY = 'dinoRunnerKeys';
    const ACTIONS = ['red', 'blue', 'purple', 'parry'];
    const DEFAULTS = { red: 'KeyR', blue: 'KeyT', purple: 'KeyY', parry: 'KeyE' };
    // Tombol ini sudah dipakai game (lompat, gerak, pause, layar penuh) sehingga tidak boleh dipakai ulang
    const RESERVED = ['Escape', 'Space', 'Enter', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
                      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF'];
    const BLOCKED = ['ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight', 'ContextMenu', 'CapsLock'];

    const listeners = [];
    let map = load();

    function valid(code) { return typeof code === 'string' && code.length > 0 && code.length < 24; }

    function load() {
        const m = Object.assign({}, DEFAULTS);
        try {
            const o = JSON.parse(localStorage.getItem(KEY));
            if (o) ACTIONS.forEach(function (a) {
                if (valid(o[a]) && RESERVED.indexOf(o[a]) < 0 && BLOCKED.indexOf(o[a]) < 0) m[a] = o[a];
            });
        } catch (e) {}
        // pastikan tidak ada dua aksi yang memakai tombol sama
        const seen = {};
        ACTIONS.forEach(function (a) { if (seen[m[a]]) m[a] = DEFAULTS[a]; seen[m[a]] = 1; });
        return m;
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(map)); } catch (e) {} }
    function emit() { listeners.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }

    function get(action) { return map[action] || DEFAULTS[action]; }

    function label(code) {
        if (!code) return '?';
        if (/^Key[A-Z]$/.test(code)) return code.slice(3);
        if (/^Digit[0-9]$/.test(code)) return code.slice(5);
        if (/^Numpad[0-9]$/.test(code)) return 'Num' + code.slice(6);
        const names = {
            ShiftLeft: 'Shift', ShiftRight: 'Shift', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
            Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backspace: 'Bksp',
            NumpadAdd: 'Num+', NumpadSubtract: 'Num-', NumpadMultiply: 'Num*', NumpadDivide: 'Num/', NumpadDecimal: 'Num.', NumpadEnter: 'NumEnter',
            Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn'
        };
        return names[code] || code;
    }

    function check(code) {
        if (!valid(code)) return 'invalid';
        if (RESERVED.indexOf(code) >= 0 || BLOCKED.indexOf(code) >= 0) return 'reserved';
        return null;
    }

    function set(action, code) {
        if (ACTIONS.indexOf(action) < 0) return { ok: false, reason: 'invalid' };
        const bad = check(code);
        if (bad) return { ok: false, reason: bad };
        let swapped = null;
        ACTIONS.forEach(function (a) {
            if (a !== action && map[a] === code) { swapped = a; map[a] = map[action]; }   // tombol sudah dipakai aksi lain: tukar
        });
        map[action] = code;
        save(); emit();
        return { ok: true, swapped: swapped };
    }

    function reset() { map = Object.assign({}, DEFAULTS); save(); emit(); }
    function onChange(fn) { listeners.push(fn); }
    function matches(e, action) { return e.code === get(action); }
    function all() { return Object.assign({}, map); }

    return { get: get, set: set, reset: reset, label: label, onChange: onChange, matches: matches, all: all, ACTIONS: ACTIONS, DEFAULTS: DEFAULTS };
})();

////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: sfx.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
///////////// SFX UI (TOMBOL & MENU) //////////
///////////////////////////////////////////////
// Dimuat PALING AWAL setelah keys.js. Memberi suara pada SEMUA tombol (lobby, shop, pengaturan, pause,
// game over, dll.) lewat 1 listener di document, jadi tombol baru otomatis ikut bersuara.
//
//   Sfx.play('click' | 'back' | 'hover' | 'buy' | 'error' | 'reward' | 'parry_start' | 'parry_block')
//   Atribut data-sfx="buy" / "back" / "none" pada elemen mengganti suara klik bawaannya.
//
// Volume mengikuti slider "Volume SFX" dan tombol Suara (mute) di Pengaturan (dibaca langsung dari localStorage).

const Sfx = (function () {
    const FILES = {
        click: 'audio/ui_click.wav', back: 'audio/ui_back.wav', hover: 'audio/ui_hover.wav',
        buy: 'audio/ui_buy.wav', error: 'audio/ui_error.wav', reward: 'audio/reward.wav',
        parry_start: 'audio/parry_start.wav', parry_block: 'audio/parry_block.wav'
    };
    const GAIN = { hover: 0.35, click: 0.9, back: 0.9, buy: 1, error: 0.9, reward: 1, parry_start: 0.8, parry_block: 1 };
    const cache = {};

    function muted() { try { return localStorage.getItem('dinoRunnerMute') === '1'; } catch (e) { return false; } }
    function level() {
        try {
            const v = localStorage.getItem('dinoRunnerSfxVol');
            if (v !== null && !isNaN(+v)) return Math.min(100, Math.max(0, +v)) / 100;
        } catch (e) {}
        return 0.8;
    }

    function preload() {
        Object.keys(FILES).forEach(function (k) {
            const a = new Audio(FILES[k]);
            a.preload = 'auto';
            cache[k] = a;
        });
    }

    function play(name) {
        if (muted() || !FILES[name]) return;
        const v = level() * (GAIN[name] || 1);
        if (v <= 0) return;
        try {
            const base = cache[name] || (cache[name] = new Audio(FILES[name]));
            const a = base.cloneNode(true);             // klon: suara bisa tumpang tindih saat diklik cepat
            a.volume = Math.min(1, v);
            const p = a.play();
            if (p && p.catch) p.catch(function () {});
        } catch (e) {}
    }

    const SELECTOR = 'button, .px-btn, .lb-hit, .lb-char, a[href]';
    function target(e) {
        const el = e.target && e.target.closest ? e.target.closest(SELECTOR) : null;
        return el && !el.disabled ? el : null;
    }
    function kind(el) {
        const forced = el.closest('[data-sfx]');
        if (forced) return forced.getAttribute('data-sfx');
        if (el.classList.contains('ghost') || /close|back|quit|continue/.test(el.id || '')) return 'back';
        return 'click';
    }

    document.addEventListener('click', function (e) {
        const el = target(e);
        if (!el) return;
        const k = kind(el);
        if (k !== 'none') play(k);
    }, true);

    let lastHover = null, lastHoverT = 0;
    document.addEventListener('pointerover', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const el = target(e);
        if (!el || el === lastHover) return;
        lastHover = el;
        const now = performance.now();
        if (now - lastHoverT < 60) return;
        lastHoverT = now;
        play('hover');
    }, true);
    document.addEventListener('pointerout', function (e) { if (!e.relatedTarget || !lastHover || !lastHover.contains(e.relatedTarget)) lastHover = null; }, true);

    preload();
    return { play: play };
})();

////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: inventory.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
/////////////// INVENTORY: POTION /////////////
///////////////////////////////////////////////
// Dimuat PALING AWAL (sebelum lobby.js). Menyimpan jumlah potion di localStorage
// supaya tetap ada setelah Retry / Quit / tutup browser. Dipakai oleh:
//   - lobby.js  : Shop (beli Blue Potion)
//   - potion.js : HUD, pemakaian potion, pickup drop
//
// Jumlah selalu dibaca ulang dari localStorage, jadi tidak pernah "basi".

const Inventory = (function () {
    const KEY = 'dinoRunnerPotions';
    const MAX_STACK = 99;                       // batas tumpukan tiap jenis potion
    const TYPES = ['red', 'blue', 'purple'];
    const BLUE_PRICE = 30;                      // harga 1 Blue Potion di Shop (koin)

    function read() {
        const out = { red: 0, blue: 15, purple: 0 };
        try {
            const o = JSON.parse(localStorage.getItem(KEY));
            if (o) TYPES.forEach(function (t) {
                const n = Math.floor(Number(o[t]));
                out[t] = (n > 0) ? Math.min(MAX_STACK, n) : 0;
            });
        } catch (e) {}
        return out;
    }
    function write(o) {
        try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
    }

    function get(type) { return read()[type] || 0; }

    // Tambah n potion. Mengembalikan jumlah yang benar-benar bertambah (tertahan oleh MAX_STACK)
    function add(type, n) {
        if (TYPES.indexOf(type) < 0) return 0;
        const o = read();
        const before = o[type];
        o[type] = Math.max(0, Math.min(MAX_STACK, before + Math.floor(n)));
        write(o);
        return o[type] - before;
    }

    // Pakai 1 potion. false jika stok kosong (jumlah tidak berubah)
    function use(type) {
        if (TYPES.indexOf(type) < 0) return false;
        const o = read();
        if (o[type] <= 0) return false;
        o[type]--;
        write(o);
        return true;
    }

    return { get: get, add: add, use: use, all: read, MAX_STACK: MAX_STACK, BLUE_PRICE: BLUE_PRICE, TYPES: TYPES };
})();

////////////////////////////////////////////////////////////////////////////////
// ===== BAGIAN: lobby.js (digabung) =====
////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////
/////////////////// LOBBY /////////////////////
///////////////////////////////////////////////
// Layar menu awal, loading, pengaturan, dan menu pause bergaya pixel "Frierun".
// Muat file ini SEBELUM script.js:
//   <script src="lobby.js"></script>
//   <script src="script.js"></script>
// Komponen pixel dasar (.px-panel, .px-btn, .px-coin) ada di style.css.
// Gambar menu  : images/lobby/menu.jpg    (1672x941; tombol Play/Settings/Shop/? adalah area klik transparan di atasnya)
// Gambar loading: images/lobby/loading.jpg (1672x941; bar & teks loading digambar ulang oleh kode ini)

const Lobby = (function () {
    const LOBBY_IMAGE = 'images/lobby/menu.jpg';
    const LOAD_IMAGE = 'images/lobby/loading.jpg';
    const LOAD_MIN_MS = 3200;       // loading 0 -> 100% minimal selama ini agar terlihat berjalan (ms)
    const KEY = 'dinoRunnerBest';
    const SKIP = 'dinoRunnerSkipLobby';
    const MODE = 'dinoRunnerMode';
    const MUTE = 'dinoRunnerMute';
    const COUNTDOWN_FROM = 3;
    const MUSIC_SRC = 'audio/lobby.mp3';       // lagu lobby
    const GAME_MUSIC_SRC = 'audio/ingame.mp3'; // lagu di dalam game (bukan lobby)
    const MUSIC_VOL = 'dinoRunnerMusicVol';    // volume lagu (0-100)
    const MUSIC_DEFAULT = 60;
    // Teks mengikuti bahasa pilihan pemain (lihat i18n.js)
    const T = function (k, v) { return I18n.t(k, v); };
    const langHooks = [];                       // fungsi yang dijalankan setiap bahasa berganti
    I18n.onChange(function () { langHooks.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); });
    const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.5 L21 12 L5 21.5Z" fill="#1f2a55"/></svg>';
    const ICON_GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="none" stroke="#1f2a55" stroke-width="3.4"/><circle cx="12" cy="12" r="9" fill="none" stroke="#1f2a55" stroke-width="3.6" stroke-dasharray="3.2 3.9"/></svg>';
    const ICON_SHOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 9 4.5 3h15l2 6v2h-19z" fill="#1f2a55"/><path d="M5 12.5v8h14v-8" fill="none" stroke="#1f2a55" stroke-width="2.6"/><rect x="9.5" y="14.5" width="5" height="6" fill="#1f2a55"/></svg>';
    function pickTip(mode) {
        const tp = I18n.tips();
        const list = tp.all.concat(tp[mode] || []);
        return list[Math.floor(Math.random() * list.length)];
    }
    const $ = function (id) { return document.getElementById(id); };

    // ---------- Data tersimpan ----------
    function read() {
        try { return JSON.parse(localStorage.getItem(KEY)) || { score: 0, coins: 0 }; }
        catch (e) { return { score: 0, coins: 0 }; }
    }
    function write(data) {
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    }
    function isMuted() {
        try { return localStorage.getItem(MUTE) === '1'; } catch (e) { return false; }
    }
    function getMusicVol() {
        try {
            const v = localStorage.getItem(MUSIC_VOL);
            if (v !== null && !isNaN(+v)) return Math.min(100, Math.max(0, +v));
        } catch (e) {}
        return MUSIC_DEFAULT;
    }
    function setMusicVol(v) { try { localStorage.setItem(MUSIC_VOL, String(v)); } catch (e) {} }

    // ---------- Volume SFX (terpisah dari musik) ----------
    const SFX_VOL = 'dinoRunnerSfxVol';
    const SFX_DEFAULT = 80;
    function getSfxVol() {
        try {
            const v = localStorage.getItem(SFX_VOL);
            if (v !== null && !isNaN(+v)) return Math.min(100, Math.max(0, +v));
        } catch (e) {}
        return SFX_DEFAULT;
    }
    function setSfxVol(v) { try { localStorage.setItem(SFX_VOL, String(v)); } catch (e) {} }

    // ---------- Tingkat kesulitan ----------
    // speed/maxSpeed/gain  : kecepatan awal, kecepatan maksimum, dan tambahan kecepatan per skor (pengali)
    // gap                  : pengali jarak acak antar rintangan (kecil = lebih rapat)
    // jumpGap              : faktor jarak minimum antar rintangan (kecil = lebih rapat, tetap bisa dilompati)
    // birdChance/birdStart : pengali peluang burung / pengali skor awal munculnya burung
    // damageBox/damageBird : hati yang hilang saat kena barrel (selalu 1) / burung
    // invuln: detik kebal setelah terkena
    const DIFF_KEY = 'dinoRunnerDifficulty';
    const DIFFICULTIES = {
        easy:   { desc: 'Santai: laju lebih lambat, rintangan jarang, kerusakan lebih kecil.',
                  speed: 0.85, maxSpeed: 0.85, gain: 0.7, gap: 1.3, jumpGap: 1.5, birdChance: 0.6, birdStart: 1.6,
                  damageBox: 1, damageBird: 1, invuln: 2 },
        medium: { desc: 'Seimbang: pengaturan standar game.',
                  speed: 1, maxSpeed: 1, gain: 1, gap: 1, jumpGap: 1.35, birdChance: 1, birdStart: 1,
                  damageBox: 1, damageBird: 1, invuln: 1.5 },
        hard:   { desc: 'Menantang: laju cepat, rintangan rapat, burung sering, jeda kebal lebih singkat.',
                  speed: 1.15, maxSpeed: 1.2, gain: 1.3, gap: 0.8, jumpGap: 1.2, birdChance: 1.5, birdStart: 0.5,
                  damageBox: 1, damageBird: 1, invuln: 1 }
    };
    function getDifficultyKey() {
        try { const k = localStorage.getItem(DIFF_KEY); if (DIFFICULTIES[k]) return k; } catch (e) {}
        return 'medium';
    }
    function getDifficulty() { return DIFFICULTIES[getDifficultyKey()]; }

    // ---------- Karakter ----------
    // Tiap folder berisi idle.webp, run.webp, jump.webp, down.webp (format sama seperti images/dino/default/).
    // Semua karakter memakai skill & gameplay yang sama dengan Frieren (Zoltrak, Parry, potion, hitbox, ukuran).
    // price = harga di Shop (koin). 0 = dimiliki dari awal. Karakter yang dibeli disimpan di localStorage.
    const CHAR_KEY = 'dinoRunnerChar';
    const OWN_KEY = 'dinoRunnerOwnedChars';
    const CHARS = [
        { id: 'frieren', name: 'Frieren',      folder: 'images/dino/default/', price: 0 },
        { id: 'gojo',    name: 'Gojo Satoru',  folder: 'images/dino/gojo/',    price: 500 },
        { id: 'kanna',   name: 'Kanna',        folder: 'images/dino/kanna/',   price: 10000 }
    ];
    const SPRITE_FILES = ['idle.webp', 'run.webp', 'jump.webp', 'down.webp'];
    function ownedIds() {
        try { const a = JSON.parse(localStorage.getItem(OWN_KEY)); if (Array.isArray(a)) return a; } catch (e) {}
        return [];
    }
    function isOwned(i) { const c = CHARS[i]; return !!c && (c.price <= 0 || ownedIds().indexOf(c.id) >= 0); }
    function getCharIndex() {
        try { const i = parseInt(localStorage.getItem(CHAR_KEY), 10); if (i >= 0 && i < CHARS.length && isOwned(i)) return i; } catch (e) {}
        return 0;
    }
    function getCharFolder() { return CHARS[getCharIndex()].folder; }
    function setChar(i) {
        if (!isOwned(i)) return false;
        try { localStorage.setItem(CHAR_KEY, String(i)); } catch (e) {}
        if (typeof applyCharacter === 'function') applyCharacter();
        if (sEl) sEl._sync();
        return true;
    }
    // Beli karakter dengan koin total (disimpan di data lobby). Mengembalikan 'ok' | 'owned' | 'noCoins'
    function buyChar(i) {
        const c = CHARS[i];
        if (!c) return 'noCoins';
        if (isOwned(i)) return 'owned';
        const d = read();
        if (d.coins < c.price) return 'noCoins';
        write({ score: d.score, coins: d.coins - c.price });          // potong koin dulu, baru buka karakter
        const list = ownedIds();
        list.push(c.id);
        try { localStorage.setItem(OWN_KEY, JSON.stringify(list)); } catch (e) {}
        return 'ok';
    }
    function checkChar(c, cb) {
        let left = SPRITE_FILES.length, ok = true;
        SPRITE_FILES.forEach(function (f) {
            const im = new Image();
            im.onload = function () { if (!--left) cb(ok); };
            im.onerror = function () { ok = false; if (!--left) cb(ok); };
            im.src = c.folder + f;
        });
    }

    // ---------- Musik lobby ----------
    let music = null;
    function musicLevel() { return isMuted() ? 0 : getMusicVol() / 100; }
    function applyMusicVolume() { if (music) music.volume = musicLevel(); }
    function startMusic(src) {
        music = new Audio(src || MUSIC_SRC);
        music.loop = true;
        music.preload = 'auto';
        music.volume = musicLevel();
        const tryPlay = function () {
            const p = music.play();
            return p && p.catch ? p.then(function () { return true; }, function () { return false; }) : Promise.resolve(true);
        };
        // Browser memblokir suara otomatis; jika ditolak, mulai pada klik/tombol pertama pemain
        // ("Click Anywhere to Start the Music" pada gambar menu)
        tryPlay().then(function (ok) {
            if (ok) return;
            const unlock = function () {
                if (!music) return;
                tryPlay().then(function (done) {
                    if (done) ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { window.removeEventListener(t, unlock, true); });
                });
            };
            ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { window.addEventListener(t, unlock, true); });
        });
    }
    function stopMusic() {                       // fade out lalu berhenti
        const m = music;
        if (!m) return;
        music = null;
        const v0 = m.volume;
        let n = 0;
        const t = setInterval(function () {
            n++;
            m.volume = Math.max(0, v0 * (1 - n / 12));
            if (n >= 12) { clearInterval(t); m.pause(); m.src = ''; }
        }, 50);
    }
    // Musik di dalam game: mulai saat game dimulai, jeda saat pause, memudar saat game over
    function startGameMusic() { stopMusic(); startMusic(GAME_MUSIC_SRC); }
    function pauseMusic() { if (music) { try { music.pause(); } catch (e) {} } }
    function resumeMusic() {
        if (!music) return;
        try { const p = music.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
    function applyMute() {                     // setMuted() ada di script.js
        if (typeof setMuted === 'function') setMuted(isMuted());
    }

    // Dipanggil dari gameOver(): simpan skor terbaik dan tambah total koin
    function saveRun(score, coins) {
        const old = read();
        const s = Math.floor(score);
        write({ score: Math.max(old.score, s), coins: old.coins + coins });
        return s > old.score;
    }
    function onGameOver(score, coins) {
        const record = saveRun(score, coins);
        const box = document.getElementById('game-over');
        if (!box) return;
        if (record && !box.querySelector('.lb-record')) {
            const p = document.createElement('p');
            p.className = 'lb-record';
            p.textContent = T('go.record');
            p.dataset.i18n = 'go.record';
            const h = box.querySelector('h2');
            if (h) h.after(p); else box.prepend(p);
        }
        if (!box.querySelector('.lb-menu')) {
            const b = document.createElement('button');
            b.className = 'lb-menu px-btn';
            b.type = 'button';
            b.textContent = T('go.menu');
            b.dataset.i18n = 'go.menu';
            b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
            b.addEventListener('touchstart', function (e) { e.stopPropagation(); });
            b.addEventListener('click', quit);
            box.appendChild(b);
        }
    }

    // Dipanggil dari retryGame(): ulang langsung tanpa lewat lobby
    function skipNext() {
        try { sessionStorage.setItem(SKIP, '1'); } catch (e) {}
    }

    // Kembali ke lobby (dipakai tombol Quit di menu pause dan "Menu utama" di Game Over)
    function quit() {
        try { sessionStorage.removeItem(SKIP); } catch (e) {}
        location.reload();
    }

    // ---------- Layar penuh ----------
    // Satu-satunya cara agar gambar 16:9 memenuhi layar TANPA zoom/crop/mirror: fullscreen browser
    // (di monitor 16:9 hasilnya pas). Tombol di lobby, tombol F, dan otomatis saat Play ditekan.
    const FS_KEY = 'dinoRunnerFullscreen';
    let leaving = false;
    window.addEventListener('beforeunload', function () { leaving = true; });
    function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
    function enterFs() {
        const el = document.documentElement;
        const rq = el.requestFullscreen || el.webkitRequestFullscreen;
        if (!rq || isFs()) return;
        const lock = function () {          // Esc tetap bisa dipakai untuk pause (tahan Esc untuk keluar)
            try { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(function () {}); } catch (e) {}
        };
        try {
            const r = rq.call(el);
            if (r && r.then) r.then(lock, function () {}); else lock();
        } catch (e) {}
    }
    function exitFs() {
        const ex = document.exitFullscreen || document.webkitExitFullscreen;
        if (ex && isFs()) { try { ex.call(document); } catch (e) {} }
    }
    function toggleFs() { if (isFs()) exitFs(); else enterFs(); }
    function onFsChange() {
        if (leaving) return;                // reload (Retry / Menu utama) tidak dihitung sebagai keluar fullscreen
        try { sessionStorage.setItem(FS_KEY, isFs() ? '1' : '0'); } catch (e) {}
        const b = document.getElementById('lb-fs');
        if (b) b.classList.toggle('on', isFs());
    }
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    window.addEventListener('keydown', function (e) {
        if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggleFs();
    });
    // Halaman dimuat ulang (Retry): browser keluar dari fullscreen, masuk lagi pada input pertama
    (function resumeFs() {
        let was = false;
        try { was = sessionStorage.getItem(FS_KEY) === '1'; } catch (e) {}
        if (!was) return;
        const evs = ['pointerdown', 'keydown', 'touchstart'];
        const go = function (e) {
            if (e.type === 'keydown' && e.code === 'Escape') return;
            evs.forEach(function (t) { window.removeEventListener(t, go, true); });
            enterFs();
        };
        evs.forEach(function (t) { window.addEventListener(t, go, true); });
    })();

    // ---------- Tampilan (CSS) ----------
    // Posisi tombol pada gambar menu 1672x941, dalam persen: --L kiri, --T atas.
    // --ir = tinggi/lebar gambar (941/1672), dipakai untuk mengubah persen tinggi ke satuan cqw.
    function injectCSS() {
        if ($('lb-css')) return;
        const font = document.createElement('link');
        font.rel = 'stylesheet';
        font.href = 'https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400..700&family=DotGothic16&display=swap';
        document.head.appendChild(font);

        const s = document.createElement('style');
        s.id = 'lb-css';
        s.textContent = `
#lobby{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;overflow:hidden;
  background:#10205a;font-family:var(--px-font);color:var(--px-ink);
  -webkit-user-select:none;user-select:none;transition:opacity .4s,background-color .5s}
#lobby.out{opacity:0;pointer-events:none}
/* Sisi kosong (letterbox) diisi warna polos, BUKAN gambar yang di-zoom/blur/mirror */
#lobby::before{content:"";position:absolute;inset:0;background:radial-gradient(120% 120% at 50% 50%,#1b2f7a 0%,#10205a 55%,#0a1238 100%);transition:opacity .5s}
.lb-stage,.lb-loadui{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
  width:min(100vw,calc(var(--ar)*100vh));aspect-ratio:var(--ar);container-type:inline-size}
.lb-stage,.lb-loadui{--ar:16/9;--ir:.5625}
.lb-stage{background:linear-gradient(160deg,#3566c9,#10205a);transition:opacity .45s}
.lb-art{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;-webkit-user-drag:none}
#lobby.noart .lb-menu-stage .lb-art{display:none}
.lb-ui{position:absolute;inset:0;transition:opacity .3s}
#lobby.counting .lb-ui{opacity:0;pointer-events:none}

/* ===== Tombol pada gambar menu: area klik transparan + salinan gambar tombol yang membesar & menyala saat disentuh ===== */
.lb-hit{position:absolute;margin:0;padding:0;border:0;border-radius:1.1cqw;background:transparent;color:inherit;font:inherit;cursor:pointer}
#lb-play{left:38.64%;top:54.41%;width:22.73%;height:9.03%;--L:38.64;--T:54.41}
#lb-setting{left:37.56%;top:65.36%;width:12.32%;height:7.97%;--L:37.56;--T:65.36}
#lb-shop{left:51.14%;top:65.36%;width:11.24%;height:7.97%;--L:51.14;--T:65.36}
#lb-help{left:92.34%;top:3.4%;width:5.38%;height:8.93%;--L:92.34;--T:3.4}
.lb-hit::after{content:"";position:absolute;inset:-.5cqw;border-radius:1.4cqw;opacity:0;pointer-events:none;
  box-shadow:0 0 0 .3cqw #fff1b8,0 0 0 .6cqw rgba(224,176,74,.9),0 0 2.2cqw .8cqw rgba(255,221,120,.65);transition:opacity .1s steps(2)}
.lb-hit:hover:not(:disabled)::after,.lb-hit:focus-visible::after{opacity:1}
.lb-skin{position:absolute;left:-.6cqw;right:-.6cqw;top:-.5cqw;bottom:-.7cqw;pointer-events:none;opacity:0;
  background-image:var(--lb-menu);background-repeat:no-repeat;image-rendering:pixelated;
  background-size:100cqw auto;
  background-position:calc(var(--L) * -1cqw + .6cqw) calc(var(--T) * var(--ir) * -1cqw + .5cqw);
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 .5cqw,#000 calc(100% - .5cqw),transparent),linear-gradient(180deg,transparent,#000 .5cqw,#000 calc(100% - .5cqw),transparent);
  -webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 .5cqw,#000 calc(100% - .5cqw),transparent),linear-gradient(180deg,transparent,#000 .5cqw,#000 calc(100% - .5cqw),transparent);
  mask-composite:intersect;
  transition:transform .08s steps(2),opacity .08s,filter .1s}
.lb-hit:hover:not(:disabled) .lb-skin,.lb-hit:focus-visible .lb-skin{opacity:1;transform:scale(1.07) translateY(-.25cqw);filter:brightness(1.14) saturate(1.1)}
.lb-hit:active:not(:disabled) .lb-skin{opacity:1;transform:scale(1.02) translateY(.3cqw);filter:brightness(.92)}
#lobby.noart .lb-skin{display:none}
.lb-hit:focus-visible{outline:none}
.lb-hit span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* label tombol menu digambar oleh kode (bukan di gambar) supaya bisa berganti bahasa */
.lb-hit .lb-lbl{position:absolute;left:0;top:0;right:0;bottom:0;width:auto;height:auto;overflow:visible;clip:auto;display:flex;align-items:center;justify-content:center;gap:var(--g,.8cqw);pointer-events:none;white-space:nowrap;color:#1f2a55;font-family:var(--px-font);font-weight:700;line-height:1;font-size:calc(var(--fs,1.8) * 1cqw * var(--fit,1));transition:transform .12s}
.lb-lbl svg{width:1.3em;height:1.3em;flex:none}
.lb-lbl em{font-style:normal}
.lbl-play{--fs:2.7;--g:1.7cqw}
.lb-hit:hover:not(:disabled) .lb-lbl,.lb-hit:focus-visible .lb-lbl{transform:scale(1.07) translateY(-.25cqw)}
.lb-hit:active:not(:disabled) .lb-lbl{transform:scale(1.02) translateY(.3cqw)}
.lb-hint{position:absolute;left:50%;top:90.3%;width:31cqw;height:4.8%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;border-radius:999px;background:rgba(18,28,72,.55);pointer-events:none;overflow:hidden}
.lb-hint span{font-family:var(--px-font);font-weight:700;white-space:nowrap;color:#fff;line-height:1;font-size:calc(1.6 * 1cqw * var(--fit,1));text-shadow:0 .14cqw 0 #1b2a5c,.14cqw 0 0 #1b2a5c,-.14cqw 0 0 #1b2a5c,0 -.14cqw 0 #1b2a5c}
#lb-play.ready::before{content:"";position:absolute;inset:-.4cqw;border-radius:1.3cqw;pointer-events:none;
  box-shadow:0 0 1.8cqw .3cqw rgba(255,221,120,.55);animation:lb-breathe 2.4s steps(6) infinite}
@keyframes lb-breathe{0%,100%{opacity:.2}50%{opacity:1}}

/* Lapisan UI (skor terbaik dll.) dibatasi seukuran panggung 16:9, jadi tetap di dalam gambar */
.lb-fixed{position:absolute;inset:0;margin:auto;width:min(100vw,calc(100vh*16/9));height:min(100vh,calc(100vw*9/16));pointer-events:none;transition:opacity .3s}
#lobby.loading .lb-fixed,#lobby.counting .lb-fixed{opacity:0}

/* Papan skor terbaik & total koin (kanan bawah menu) */
.lb-stats{position:absolute;right:26px;bottom:26px;display:flex;align-items:center;gap:18px;padding:10px 18px;
  font-weight:700;font-size:clamp(12px,1.25vw,19px);white-space:nowrap}
.lb-stats .lb-stat{display:flex;align-items:center;gap:8px}
.lb-stats .lb-stat+.lb-stat{padding-left:18px;border-left:4px solid var(--px-cream-lo)}
.lb-stats b{font-size:1.2em;color:var(--px-navy)}
.lb-stats .lb-gem{color:var(--px-gold-d)}
@media (max-width:560px){.lb-stats{display:none}}

/* Jika gambar menu tidak ditemukan: tombol dan judul tampil sebagai teks */
.lb-fallback-title{display:none;position:absolute;left:0;right:0;top:22%;text-align:center;color:#fff6dc;
  font-size:clamp(48px,11vw,150px);font-weight:700;text-shadow:0 6px 0 #1b2a6b}
#lobby.noart .lb-menu-stage .lb-fallback-title{display:block}
#lobby.noload .lb-load .lb-fallback-title{display:block}
#lobby.noload .lb-load .lb-art{display:none}
#lobby.noart .lb-hit{display:flex;align-items:center;justify-content:center;font-weight:700;font-size:clamp(14px,2.4vw,30px);
  background:var(--px-cream);box-shadow:0 0 0 3px var(--px-navy)}
#lobby.noart .lb-hit span{position:static;width:auto;height:auto;overflow:visible;clip:auto}

/* ===== Panel / modal ===== */
.lb-modal{position:fixed;inset:0;z-index:10020;display:none;align-items:center;justify-content:center;background:rgba(10,18,56,.58)}
.lb-modal.on{display:flex;pointer-events:auto}
#lb-modes,#lb-help-modal,#lb-shop-modal{z-index:10}
.lb-panel{width:min(86vw,460px);box-sizing:border-box;padding:clamp(18px,2.6vw,32px);text-align:center}
.lb-panel h2{margin:0 0 4px;font-size:clamp(24px,3.8vw,36px);letter-spacing:.06em;color:var(--px-navy);text-shadow:3px 3px 0 var(--px-cream-lo)}
.lb-panel p{margin:0 0 6px;font-size:clamp(13px,2vw,18px);font-weight:500;color:var(--px-ink-soft)}
.lb-opt{display:block;width:calc(100% - 8px);margin:18px 4px 0;padding:.5em 1em;font-size:clamp(17px,2.8vw,26px)}
.lb-opt small{display:block;margin-top:2px;font-size:.58em;font-weight:500;opacity:.72}
.lb-opt.ghost{background:var(--px-cream-hi);font-weight:600;font-size:clamp(15px,2.3vw,21px)}
.lb-sec{margin:14px 0 8px;text-align:left;font-weight:700;font-size:clamp(13px,2vw,17px);letter-spacing:.12em;text-transform:uppercase;color:var(--px-blue)}
.lb-seg{display:flex;gap:16px;padding:0 4px}
.lb-seg button{flex:1;padding:.4em .2em;font-size:clamp(15px,2.4vw,22px)}
.lb-sub{margin-top:12px;min-height:1.2em;font-size:clamp(12px,1.8vw,16px);font-weight:500;color:var(--px-ink-soft);text-align:left}
.lb-note{display:none;margin-top:10px}
.ingame .lb-note{display:block}
.lb-chars{display:flex;gap:14px;padding:0 4px}
.lb-char{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px 8px;border:0;border-radius:0;background:var(--px-cream-hi);color:inherit;font:inherit;cursor:pointer;
  box-shadow:0 -3px 0 0 var(--px-cream-lo),0 3px 0 0 var(--px-cream-lo),-3px 0 0 0 var(--px-cream-lo),3px 0 0 0 var(--px-cream-lo);transition:transform .06s steps(2)}
.lb-char.on{background:#ffeeaa;box-shadow:0 -3px 0 0 var(--px-navy),0 3px 0 0 var(--px-navy),-3px 0 0 0 var(--px-navy),3px 0 0 0 var(--px-navy),inset 0 0 0 3px var(--px-gold)}
.lb-char:hover:not(:disabled){transform:translateY(-2px);background:#fff3c4}
.lb-char-img{display:block;width:65px;height:70px;background-repeat:no-repeat;background-size:390px 70px;background-position:0 0;image-rendering:pixelated}
.lb-char-name{font-weight:700;font-size:clamp(13px,2vw,17px)}
.lb-char small{display:none;font-size:.72em;font-weight:500;opacity:.7}
.lb-char.locked{cursor:not-allowed;opacity:.6;filter:grayscale(.7)}
.lb-char.locked small{display:block}
.lb-char.locked .lb-char-img{display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:700;opacity:.5}
.lb-char.locked .lb-char-img::after{content:'?'}
@keyframes lb-idle{to{background-position:-390px 0}}
.lb-char.on .lb-char-img{animation:lb-idle 1s steps(6) infinite}
.ingame .lb-chars{pointer-events:none}
.ingame .lb-char:not(.on){opacity:.4}
.lb-vol{margin:12px 0 0;text-align:left;font-weight:700;font-size:clamp(14px,2.2vw,19px)}
.lb-vol label{display:flex;justify-content:space-between;margin-bottom:8px}
.lb-vol input[type=range]{-webkit-appearance:none;appearance:none;display:block;width:calc(100% - 8px);margin:0 4px;height:14px;border-radius:0;cursor:pointer;
  background:linear-gradient(90deg,var(--px-gold) var(--p,60%),var(--px-cream-hi) var(--p,60%));
  box-shadow:0 -3px 0 0 var(--px-navy),0 3px 0 0 var(--px-navy),-3px 0 0 0 var(--px-navy),3px 0 0 0 var(--px-navy)}
.lb-vol input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:28px;border-radius:0;background:var(--px-cream);
  box-shadow:0 0 0 3px var(--px-navy),inset 0 -4px 0 0 var(--px-cream-lo)}
.lb-vol input[type=range]::-moz-range-thumb{width:12px;height:22px;border-radius:0;border:3px solid var(--px-navy);background:var(--px-cream)}
.lb-vol input[type=range]:focus-visible{outline:4px solid var(--px-gold);outline-offset:8px}
#lb-settings .lb-panel{width:min(92vw,520px);max-height:94vh;overflow-y:auto;overflow-x:hidden;padding:clamp(14px,2vw,24px) clamp(16px,2.4vw,30px) clamp(18px,2.4vw,28px)}
#lb-settings .lb-panel p{margin:0}
#lb-settings .lb-opt{padding:.35em 1em}
#lb-settings .lb-opt.ghost{margin-top:20px}
.lb-help-list{margin:14px 0 0;padding:0;list-style:none;text-align:left;font-size:clamp(14px,2.1vw,19px);font-weight:500;line-height:1.7}
.lb-help-list b{display:inline-block;min-width:5.6em;color:var(--px-navy)}

/* ===== Toko (Shop) ===== */
#lb-shop-modal .lb-panel{width:min(92vw,520px);max-height:94vh;overflow-y:auto;overflow-x:hidden}
.sh-wallet{display:flex;align-items:center;justify-content:center;gap:10px;margin:8px 0 4px;font-weight:700;font-size:clamp(15px,2.3vw,21px)}
.sh-wallet b{font-size:1.25em;color:var(--px-navy);font-variant-numeric:tabular-nums}
.sh-list{display:flex;flex-direction:column;gap:14px;margin-top:14px;padding:0 4px}
.sh-row{display:flex;align-items:center;gap:12px;padding:10px 12px;text-align:left;background:var(--px-cream-hi);
  box-shadow:0 -3px 0 0 var(--px-cream-lo),0 3px 0 0 var(--px-cream-lo),-3px 0 0 0 var(--px-cream-lo),3px 0 0 0 var(--px-cream-lo)}
.sh-ico{flex:none;width:46px;height:56px;display:flex;align-items:center;justify-content:center}
.sh-ico img{max-width:100%;max-height:100%;display:block;filter:drop-shadow(0 2px 0 rgba(15,25,70,.35))}
.sh-info{flex:1;min-width:0}
.sh-name{font-weight:700;font-size:clamp(15px,2.2vw,19px);color:var(--px-navy)}
.sh-desc{font-weight:500;font-size:clamp(11px,1.6vw,14px);color:var(--px-ink-soft);line-height:1.3}
.sh-own{font-weight:700;font-size:clamp(11px,1.6vw,14px);color:var(--px-blue)}
.sh-buy{display:flex;flex-direction:column;gap:12px;flex:none}
.sh-buy .px-btn{padding:.25em .7em;font-size:clamp(12px,1.8vw,16px);white-space:nowrap}
.sh-buy .px-btn:disabled{opacity:.5;filter:grayscale(.6)}
.sh-drop{flex:none;font-weight:700;font-size:clamp(11px,1.6vw,14px);color:var(--px-gold-d);text-align:right;max-width:7em;line-height:1.25}

.lb-toast{position:fixed;left:50%;top:5vh;transform:translateX(-50%);padding:.5em 1.4em;opacity:0;z-index:10030;
  pointer-events:none;font-weight:700;font-size:clamp(13px,1.4vw,20px);color:var(--px-cream-hi);background:var(--px-navy);
  box-shadow:0 -4px 0 0 var(--px-navy-d),0 4px 0 0 var(--px-navy-d),-4px 0 0 0 var(--px-navy-d),4px 0 0 0 var(--px-navy-d);transition:opacity .15s steps(3);white-space:nowrap}
.lb-toast.on{opacity:1}

#lb-count{position:absolute;inset:0;display:none;align-items:center;justify-content:center;font-weight:700;
  font-size:clamp(90px,20vw,260px);color:#fff6dc;
  text-shadow:6px 0 0 var(--px-navy),-6px 0 0 var(--px-navy),0 6px 0 var(--px-navy),0 -6px 0 var(--px-navy),8px 10px 0 rgba(10,18,56,.6);pointer-events:none}
#lobby.counting #lb-count{display:flex}
#lb-count.pop{animation:lb-pop .8s steps(8)}
@keyframes lb-pop{from{transform:scale(1.6);opacity:0}25%{opacity:1}to{transform:scale(.9);opacity:.2}}

/* Tombol layar penuh (kiri atas panggung) */
.lb-fs{position:absolute;left:2.2cqw;top:2.2cqw;pointer-events:auto;padding:.45em .55em;line-height:0;font-size:clamp(14px,1.6vw,24px)}
.lb-fs svg{display:block;width:1.5em;height:1.5em;fill:none;stroke:var(--px-navy);stroke-width:2.4;stroke-linecap:square}
.lb-fs.on svg .out{display:none}.lb-fs:not(.on) svg .in{display:none}
@media (max-width:560px){.lb-fs{display:none}}

/* ===== Layar loading: gambar penuh + panel loading baru (menutup bar/teks bawaan gambar) ===== */
.lb-load{opacity:0;visibility:hidden;pointer-events:none}
#lobby.loading .lb-load{opacity:1;visibility:visible}
#lobby.loading .lb-menu-stage{opacity:0;pointer-events:none}
#lobby.counting{background-color:transparent}
#lobby.counting::before{opacity:0}
#lobby.counting .lb-load,#lobby.counting .lb-menu-stage{opacity:0;visibility:hidden}
.lb-loadui{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .45s}
#lobby.loading .lb-loadui{opacity:1;visibility:visible}
.lb-lpanel{--b:max(3px,.3cqw);position:absolute;left:24.4%;top:79.49%;width:51.32%;height:19.13%;box-sizing:border-box;
  display:flex;flex-direction:column;justify-content:center;gap:.7cqw;padding:0 2.2cqw;color:var(--px-cream-hi);background:var(--px-navy);
  box-shadow:0 calc(var(--b)*-1) 0 0 var(--px-cream),0 var(--b) 0 0 var(--px-cream),calc(var(--b)*-1) 0 0 0 var(--px-cream),var(--b) 0 0 0 var(--px-cream),
    0 0 0 calc(var(--b)*2) var(--px-navy-d),inset 0 0 0 var(--b) var(--px-navy-d),.6cqw .6cqw 0 .3cqw rgba(10,18,56,.4)}
.lb-lhead{display:flex;justify-content:space-between;align-items:baseline;font-weight:700;font-size:max(12px,2cqw);line-height:1.1;letter-spacing:.06em;text-shadow:.2cqw .2cqw 0 var(--px-navy-d)}
.lb-pct{font-variant-numeric:tabular-nums;color:#ffe9a0}
.lb-bar{position:relative;height:2.6cqw;background:var(--px-navy-d);
  box-shadow:0 calc(var(--b)*-1) 0 0 var(--px-cream-lo),0 var(--b) 0 0 var(--px-cream-lo),calc(var(--b)*-1) 0 0 0 var(--px-cream-lo),var(--b) 0 0 0 var(--px-cream-lo);overflow:hidden}
.lb-bar-fill{position:absolute;left:0;top:0;bottom:0;width:0;
  background:linear-gradient(var(--px-cream-hi) 0 30%,var(--px-gold) 30% 100%)}
.lb-bar-fill::after{content:"";position:absolute;inset:0;
  background:repeating-linear-gradient(90deg,transparent 0 .62cqw,rgba(15,25,70,.45) .62cqw .8cqw)}
.lb-lpanel.full .lb-bar-fill{background:linear-gradient(#fff 0 30%,#ffe9a0 30% 100%);animation:lb-flash .3s steps(2) 3}
@keyframes lb-flash{50%{filter:brightness(1.4)}}
.lb-tip{font-weight:500;font-size:max(10px,1.3cqw);line-height:1.25;text-align:center;color:#d8e4ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lb-tip-ico{color:#ffe9a0}
@media (prefers-reduced-motion:reduce){#lb-play.ready::before,#lb-count.pop,.px-coin,.lb-record{animation:none}#lobby,.lb-ui,.px-btn{transition:none}}

/* ===== Menu pause ===== */
#lb-pause{position:fixed;inset:0;z-index:10010;display:none;align-items:center;justify-content:center;background:rgba(10,18,56,.58);
  font-family:var(--px-font)}
#lb-pause.on{display:flex}
#lb-pause .lb-panel{width:min(80vw,340px)}
#lb-pause .lb-opt{margin-top:22px}
#lb-pause h2{margin-bottom:8px}

/* ===== Karakter: dimiliki / belum dibeli ===== */
.lb-char.unowned{cursor:not-allowed;opacity:.92}
.lb-char.unowned .lb-char-img{filter:brightness(.16) contrast(1.15)}
.lb-char.unowned small{display:flex;align-items:center;gap:4px;font-weight:700;opacity:1;color:var(--px-gold-d)}
.lb-char-img{image-rendering:auto}

/* ===== Pengaturan tombol (keybind) ===== */
.lb-keys{display:grid;grid-template-columns:1fr 1fr;gap:14px 14px;padding:0 4px}
.lb-krow{display:flex;align-items:center;gap:8px;padding:6px 8px;background:var(--px-cream-hi);
  box-shadow:0 -3px 0 0 var(--px-cream-lo),0 3px 0 0 var(--px-cream-lo),-3px 0 0 0 var(--px-cream-lo),3px 0 0 0 var(--px-cream-lo)}
.lb-kico{flex:none;width:30px;height:34px;display:flex;align-items:center;justify-content:center}
.lb-kico img,.lb-kico svg{max-width:100%;max-height:100%;display:block}
.lb-kname{flex:1;min-width:0;font-weight:700;font-size:clamp(11px,1.6vw,14px);color:var(--px-navy);text-align:left;line-height:1.15}
.lb-kbtn{flex:none;min-width:3.4em;padding:.2em .5em;font-size:clamp(13px,2vw,17px)}
.lb-kbtn.listening{background:#ffeeaa;animation:lb-breathe .9s steps(2) infinite}
.lb-keymsg{min-height:1.4em;margin-top:8px;color:var(--px-blue);font-weight:700}
#lb-settings .lb-opt.lb-kreset{margin-top:12px;font-size:clamp(13px,2vw,17px)}
@media (max-width:520px){.lb-keys{grid-template-columns:1fr}}

/* ===== Shop: karakter ===== */
.sh-sec{margin:6px 0 -6px;text-align:left;font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-size:clamp(12px,1.8vw,15px);color:var(--px-blue)}
.sh-ico.char{width:65px;height:70px}
.sh-char-img{display:block;width:65px;height:70px;background-repeat:no-repeat;background-size:390px 70px;animation:lb-idle 1s steps(6) infinite}
.sh-price{display:flex;align-items:center;gap:6px;margin-top:2px;font-weight:700;font-size:clamp(12px,1.7vw,15px);color:var(--px-gold-d)}
.sh-row.equipped{background:#ffeeaa}
.sh-state{font-weight:700;font-size:clamp(11px,1.6vw,14px);color:var(--px-navy)}

/* ===== Cara Bermain (Help) ===== */
#lb-help-modal .lb-panel{width:min(94vw,700px);max-height:92vh;overflow-y:auto;overflow-x:hidden;padding:clamp(14px,2vw,26px)}
.hp-tabs{display:flex;gap:10px;margin:14px 4px 2px;flex-wrap:wrap}
.hp-tabs button{flex:1;min-width:5.4em;padding:.3em .4em;font-size:clamp(12px,1.9vw,17px)}
.hp-tabs button.on{background:var(--px-navy);color:var(--px-cream-hi)}
.hp-list{margin:14px 0 0;padding:0 4px;list-style:none;display:flex;flex-direction:column;gap:14px;text-align:left}
.hp-item{display:flex;gap:14px;align-items:center;padding:10px 12px;background:var(--px-cream-hi);
  box-shadow:0 -3px 0 0 var(--px-cream-lo),0 3px 0 0 var(--px-cream-lo),-3px 0 0 0 var(--px-cream-lo),3px 0 0 0 var(--px-cream-lo)}
.hp-ico{flex:none;width:92px;height:92px;display:flex;align-items:center;justify-content:center;overflow:hidden;
  background:radial-gradient(circle at 50% 40%,#fff 0,var(--px-cream) 75%);box-shadow:inset 0 0 0 3px var(--px-cream-lo)}
.hp-ico.wide{width:140px}
.hp-ico img{max-width:76%;max-height:76%;object-fit:contain;filter:drop-shadow(0 2px 0 rgba(15,25,70,.3))}
.hp-ico svg{width:58%;height:58%;filter:drop-shadow(0 2px 0 rgba(15,25,70,.3))}
.hp-ico .hp-anim{height:80%;max-width:94%}
.hp-anim{position:relative;display:block;overflow:hidden;aspect-ratio:var(--ar)}
.hp-anim i{position:absolute;left:0;top:0;height:100%;width:calc(var(--n) * 100%);background-size:100% 100%;background-repeat:no-repeat;
  animation:hp-play var(--d,.8s) steps(var(--n)) infinite}
@keyframes hp-play{to{transform:translateX(-100%)}}
.hp-txt{min-width:0;flex:1}
.hp-name{font-weight:700;font-size:clamp(15px,2.3vw,20px);color:var(--px-navy);line-height:1.15}
.hp-desc{margin-top:3px;font-weight:500;font-size:clamp(12px,1.8vw,15.5px);line-height:1.4;color:var(--px-ink-soft)}
.hp-desc b{color:var(--px-navy)}
.hp-tags{display:flex;gap:8px;margin-top:7px;flex-wrap:wrap}
.hp-tag{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;font-weight:700;font-size:clamp(11px,1.6vw,14px);color:var(--px-cream-hi);background:var(--px-navy)}
.hp-tag.gold{color:var(--px-navy-d);background:#ffe27a}
.hp-tag.red{background:#b83a55}
.hp-ctl{margin:14px 0 0;padding:0 4px;list-style:none;text-align:left;font-size:clamp(13px,2vw,18px);font-weight:500;line-height:1.5}
.hp-ctl li{padding:8px 4px;border-bottom:3px dashed var(--px-cream-lo)}
.hp-ctl li:last-child{border-bottom:0}
.hp-ctl b{display:inline-block;margin:0 .15em;padding:0 .45em;color:var(--px-cream-hi);background:var(--px-navy);box-shadow:0 2px 0 0 var(--px-navy-d)}
@media (max-width:520px){.hp-ico{width:68px;height:68px}.hp-ico.wide{width:100px}.hp-item{gap:10px}}
`;
        document.head.appendChild(s);
    }

    // ---------- Pengaturan (dipakai lobby dan menu pause) ----------
    let sEl = null, sOnClose = null, sCharBtns = [], keyCap = null, keyCapStop = null;

    function isSettingsOpen() { return !!sEl && sEl.classList.contains('on'); }

    function buildSettings() {
        sEl = document.createElement('div');
        sEl.id = 'lb-settings';
        sEl.className = 'lb-modal';
        sEl.innerHTML =
            '<div class="px-panel lb-panel" role="dialog" data-i18n-aria="set.title" aria-label="Pengaturan">' +
              '<h2 data-i18n="set.title"></h2><p data-i18n="set.sub"></p>' +
              '<div class="lb-sec" data-i18n="set.lang"></div>' +
              '<div class="lb-seg" id="lb-lang">' + I18n.LANGS.map(function (l) { return '<button class="px-btn" type="button" data-l="' + l.code + '">' + l.label + '</button>'; }).join('') + '</div>' +
              '<div class="lb-sec" data-i18n="set.diff"></div>' +
              '<div class="lb-seg" id="lb-diff"><button class="px-btn" type="button" data-d="easy" data-i18n="diff.easy"></button><button class="px-btn" type="button" data-d="medium" data-i18n="diff.medium"></button><button class="px-btn" type="button" data-d="hard" data-i18n="diff.hard"></button></div>' +
              '<div class="lb-sub" id="lb-diff-desc"></div>' +
              '<div class="lb-sec" data-i18n="set.char"></div><div class="lb-chars" id="lb-chars"></div>' +
              '<div class="lb-sub" data-i18n="set.charHint"></div>' +
              '<div class="lb-sub lb-note" data-i18n="set.charNote"></div>' +
              '<div class="lb-sec" data-i18n="set.keys"></div>' +
              '<div class="lb-sub" style="margin-top:0" data-i18n="set.keysHint"></div>' +
              '<div class="lb-keys" id="lb-keys"></div>' +
              '<div class="lb-sub lb-keymsg" id="lb-key-msg"></div>' +
              '<button class="px-btn lb-opt lb-kreset" id="lb-keys-reset" type="button" data-i18n="set.keysReset"></button>' +
              '<div class="lb-sec" data-i18n="set.sound"></div>' +
              '<button class="px-btn lb-opt" id="lb-sound" type="button" style="margin-top:0"></button>' +
              '<div class="lb-vol lb-music-row"><label for="lb-vol-range"><span data-i18n="set.music"></span> <b id="lb-vol-val"></b></label>' +
              '<input id="lb-vol-range" type="range" min="0" max="100" step="1"></div>' +
              '<div class="lb-vol"><label for="lb-sfx-range"><span data-i18n="set.sfx"></span> <b id="lb-sfx-val"></b></label>' +
              '<input id="lb-sfx-range" type="range" min="0" max="100" step="1"></div>' +
              '<button class="px-btn lb-opt ghost" id="lb-settings-close" type="button" data-i18n="set.close"></button>' +
            '</div>';
        I18n.apply(sEl);
        document.body.appendChild(sEl);

        const q = function (id) { return sEl.querySelector('#' + id); };

        function renderSound() { q('lb-sound').innerHTML = T(isMuted() ? 'set.soundOff' : 'set.soundOn') + '<small>' + T('set.soundHint') + '</small>'; }
        renderSound();
        q('lb-sound').addEventListener('click', function () {
            try { localStorage.setItem(MUTE, isMuted() ? '0' : '1'); } catch (e) {}
            applyMute();
            applyMusicVolume();
            renderSound();
        });

        const vol = q('lb-vol-range'), volVal = q('lb-vol-val');
        function renderVol() { volVal.textContent = vol.value + '%'; vol.style.setProperty('--p', vol.value + '%'); }
        vol.value = getMusicVol();
        renderVol();
        vol.addEventListener('input', function () { setMusicVol(vol.value); applyMusicVolume(); renderVol(); });

        const sfx = q('lb-sfx-range'), sfxVal = q('lb-sfx-val');
        function renderSfx() { sfxVal.textContent = sfx.value + '%'; sfx.style.setProperty('--p', sfx.value + '%'); }
        sfx.value = getSfxVol();
        renderSfx();
        sfx.addEventListener('input', function () {
            setSfxVol(sfx.value);
            if (typeof applySfxVolume === 'function') applySfxVolume();
            renderSfx();
        });
        sfx.addEventListener('change', function () {            // contoh suara saat slider dilepas
            if (typeof audio_coin !== 'undefined' && !isMuted()) { audio_coin.currentTime = 0; audio_coin.play(); }
        });

        // Tingkat kesulitan
        const diffBtns = sEl.querySelectorAll('#lb-diff button'), diffDesc = q('lb-diff-desc');
        function renderDiff() {
            const k = getDifficultyKey();
            diffBtns.forEach(function (b) { b.classList.toggle('on', b.dataset.d === k); });
            diffDesc.textContent = T('diff.' + k + '.desc');
        }
        diffBtns.forEach(function (b) {
            b.addEventListener('click', function () {
                try { localStorage.setItem(DIFF_KEY, b.dataset.d); } catch (e) {}
                if (typeof applyDifficulty === 'function') applyDifficulty();
                renderDiff();
            });
        });
        renderDiff();

        // Pilih karakter (dikunci saat di dalam game lewat CSS .ingame). Karakter yang belum dibeli dikunci: beli di Shop.
        const charWrap = q('lb-chars');
        function renderChars() {
            sCharBtns.forEach(function (b, i) {
                const c = CHARS[i], owned = isOwned(i), ok = !!b._ok;
                b.classList.toggle('on', ok && owned && i === getCharIndex());
                b.classList.toggle('unowned', ok && !owned);
                b.classList.toggle('locked', !ok);
                b.disabled = !(ok && owned);
                b.querySelector('.lb-char-name').textContent = c.name;
                b.querySelector('small').innerHTML = !ok ? T('char.soon') : (owned ? '' : '<i class="px-coin"></i> ' + c.price);
            });
        }
        CHARS.forEach(function (c, i) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'lb-char locked';
            b.disabled = true;
            b.innerHTML = '<span class="lb-char-img"></span><span class="lb-char-name"></span><small></small>';
            charWrap.appendChild(b);
            sCharBtns.push(b);
            checkChar(c, function (ok) {
                b._ok = ok;
                if (ok) b.querySelector('.lb-char-img').style.backgroundImage = 'url("' + c.folder + 'idle.webp")';
                else if (i === getCharIndex() && i !== 0) setChar(0);   // file karakter terpilih hilang: kembali ke Frieren
                renderChars();
            });
            b.addEventListener('click', function () { setChar(i); });
        });
        renderChars();

        // Tombol (keybind): Red / Blue / Purple Potion dan Parry. Klik tombolnya, lalu tekan tombol keyboard baru.
        const keyWrap = q('lb-keys'), keyMsg = q('lb-key-msg');
        const SHIELD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2 20 5v6.2c0 5-3.3 8.6-8 10.6-4.7-2-8-5.6-8-10.6V5z" fill="#ffe27a" stroke="#1b2a6b" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 5.2 17.2 7v4.3c0 3.5-2.2 6-5.2 7.6-3-1.6-5.2-4.1-5.2-7.6V7z" fill="#fff8e2" stroke="#e0b04a" stroke-width="1"/></svg>';
        const KEY_ICONS = { red: '<img src="images/potion/red.webp" alt="">', blue: '<img src="images/potion/blue.webp" alt="">', purple: '<img src="images/potion/purple.webp" alt="">', parry: SHIELD };
        function actName(a) { return T(a === 'parry' ? 'parry.name' : 'potion.' + a + '.name'); }
        function setMsg(t) { keyMsg.textContent = t || ''; }
        Keys.ACTIONS.forEach(function (a) {
            const row = document.createElement('div');
            row.className = 'lb-krow';
            row.innerHTML = '<span class="lb-kico">' + KEY_ICONS[a] + '</span><span class="lb-kname"></span><button class="px-btn lb-kbtn" type="button" data-a="' + a + '"></button>';
            row.querySelector('.lb-kbtn').addEventListener('click', function () { startCapture(a); });
            keyWrap.appendChild(row);
        });
        function renderKeys() {
            keyWrap.querySelectorAll('.lb-krow').forEach(function (row) {
                const btn = row.querySelector('.lb-kbtn'), a = btn.dataset.a;
                row.querySelector('.lb-kname').textContent = actName(a) + (a === 'parry' ? ' (' + T('parry.holdShort') + ')' : '');
                btn.classList.toggle('listening', keyCap === a);
                btn.textContent = keyCap === a ? T('set.keyPress') : Keys.label(Keys.get(a));
            });
        }
        function capKey(e) {
            e.preventDefault();
            e.stopImmediatePropagation();          // tombol ini hanya untuk memilih keybind, jangan menembus ke game / menu
            if (e.repeat || !keyCap) return;
            if (e.code === 'Escape') { stopCapture(); setMsg(''); return; }
            const r = Keys.set(keyCap, e.code);
            if (!r.ok) { setMsg(T('set.keyReserved', { k: Keys.label(e.code) })); Sfx.play('error'); return; }   // tetap menunggu tombol lain
            setMsg(r.swapped ? T('set.keySwapped', { k: Keys.label(e.code), n: actName(r.swapped) }) : T('set.keySet', { n: actName(keyCap), k: Keys.label(e.code) }));
            stopCapture();
        }
        function startCapture(a) {
            stopCapture();
            keyCap = a;
            setMsg(T('set.keyWait', { n: actName(a) }));
            window.addEventListener('keydown', capKey, true);
            renderKeys();
        }
        function stopCapture() {
            if (keyCap) window.removeEventListener('keydown', capKey, true);
            keyCap = null;
            renderKeys();
        }
        keyCapStop = function () { stopCapture(); setMsg(''); };
        q('lb-keys-reset').addEventListener('click', function () { stopCapture(); Keys.reset(); setMsg(T('set.keysDone')); });
        Keys.onChange(renderKeys);
        renderKeys();

        // Bahasa (menu paling atas di Setting): menu langsung berganti saat dipilih
        const langBtns = sEl.querySelectorAll('#lb-lang button');
        function renderLang() { langBtns.forEach(function (b) { b.classList.toggle('on', b.dataset.l === I18n.lang()); }); }
        langBtns.forEach(function (b) { b.addEventListener('click', function () { I18n.set(b.dataset.l); }); });
        renderLang();
        langHooks.push(function () { sEl._sync(); });

        q('lb-settings-close').addEventListener('click', closeSettings);
        sEl._sync = function () { renderLang(); renderSound(); renderDiff(); renderChars(); renderKeys(); vol.value = getMusicVol(); renderVol(); sfx.value = getSfxVol(); renderSfx(); };
    }

    // Esc menutup pengaturan saja (tidak menembus ke lobby / pause di bawahnya)
    function settingsKey(e) {
        if (keyCap) return;                                   // sedang memilih keybind: Esc hanya membatalkan pilihan (lihat capKey)
        if (e.code === 'Escape') {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!e.repeat) closeSettings();
        }
    }

    // opts: { inGame: true  -> karakter dikunci & slider musik disembunyikan, onClose: fungsi }
    function openSettings(opts) {
        opts = opts || {};
        if (!sEl) buildSettings();
        sEl._sync();
        sEl.classList.toggle('ingame', !!opts.inGame);
        sOnClose = opts.onClose || null;
        sEl.classList.add('on');
        window.addEventListener('keydown', settingsKey, true);
        const f = sEl.querySelector('#lb-sound');
        if (f) f.focus();
    }
    function closeSettings() {
        if (!isSettingsOpen()) return;
        if (keyCapStop) keyCapStop();
        sEl.classList.remove('on');
        window.removeEventListener('keydown', settingsKey, true);
        const cb = sOnClose;
        sOnClose = null;
        if (cb) cb();
    }

    // ---------- Menu pause ----------
    let pEl = null, pCb = null;

    function pauseKey(e) {
        if (isSettingsOpen()) return;
        if (e.code !== 'ArrowDown' && e.code !== 'ArrowUp') return;
        e.preventDefault();
        const btns = Array.prototype.slice.call(pEl.querySelectorAll('button'));
        let i = btns.indexOf(document.activeElement);
        i = (i + (e.code === 'ArrowDown' ? 1 : btns.length - 1)) % btns.length;
        btns[i].focus();
    }

    function buildPause() {
        pEl = document.createElement('div');
        pEl.id = 'lb-pause';
        pEl.innerHTML =
            '<div class="px-panel lb-panel" role="dialog" data-i18n-aria="pause.title" aria-label="Pause">' +
              '<h2 data-i18n="pause.title"></h2>' +
              '<button class="px-btn lb-opt" id="pz-continue" type="button" data-i18n="pause.continue"></button>' +
              '<button class="px-btn lb-opt" id="pz-setting" type="button" data-i18n="pause.setting"></button>' +
              '<button class="px-btn lb-opt" id="pz-quit" type="button" data-i18n="pause.quit"></button>' +
            '</div>';
        I18n.apply(pEl);
        document.body.appendChild(pEl);
        // klik di menu pause tidak boleh dihitung sebagai lompatan
        ['mousedown', 'touchstart'].forEach(function (t) { pEl.addEventListener(t, function (e) { e.stopPropagation(); }); });
        $('pz-continue').addEventListener('click', function () { if (pCb && pCb.onContinue) pCb.onContinue(); });
        $('pz-quit').addEventListener('click', function () { if (pCb && pCb.onQuit) pCb.onQuit(); });
        $('pz-setting').addEventListener('click', function () {
            openSettings({ inGame: true, onClose: function () { $('pz-setting').focus(); } });
        });
    }

    // cb: { onContinue, onQuit }
    function showPause(cb) {
        injectCSS();
        pCb = cb;
        if (!pEl) buildPause();
        pEl.classList.add('on');
        window.addEventListener('keydown', pauseKey, true);
        $('pz-continue').focus();
    }
    function hidePause() {
        if (!pEl) return;
        closeSettings();
        pEl.classList.remove('on');
        window.removeEventListener('keydown', pauseKey, true);
    }
    function isPauseOpen() { return !!pEl && pEl.classList.contains('on'); }

    // ---------- Cara Bermain (Help): tab Kontrol / Item / Rintangan / Boss, tiap entri punya gambar ----------
    const HELP_TABS = ['ctl', 'item', 'obs', 'boss'];
    let helpTab = 'ctl';
    function hSpr(src, n, w, h, d) {   // sprite sheet beranimasi: n frame, tiap frame berukuran w x h, d detik per siklus
        return '<span class="hp-anim" style="--ar:' + w + '/' + h + ';--n:' + n + ';--d:' + d + 's"><i style="background-image:url(\'' + src + '\')"></i></span>';
    }
    function hImg(src) { return '<img src="' + src + '" alt="" draggable="false">'; }
    const HEART_ROWS = ['..oo.oo..', '.oRRoRRo.', 'oRhRRRRRo', 'oRhRRRRRo', 'oRRRRRRRo', '.oRRRRRo.', '..oRRRo..', '...oRo...', '....o....'];
    function hHeart() {
        let r = '';
        HEART_ROWS.forEach(function (row, y) {
            for (let x = 0; x < row.length; x++) {
                const c = row[x];
                if (c !== '.') r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + (c === 'o' ? '#7d1736' : (c === 'h' ? '#ffc2d0' : '#ff5a7a')) + '"/>';
            }
        });
        return '<svg viewBox="0 0 9 9" shape-rendering="crispEdges">' + r + '</svg>';
    }
    const H_SHIELD = '<svg viewBox="0 0 24 24"><path d="M12 2.2 20 5v6.2c0 5-3.3 8.6-8 10.6-4.7-2-8-5.6-8-10.6V5z" fill="#ffe27a" stroke="#1b2a6b" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 5.2 17.2 7v4.3c0 3.5-2.2 6-5.2 7.6-3-1.6-5.2-4.1-5.2-7.6V7z" fill="#fff8e2" stroke="#e0b04a" stroke-width="1"/></svg>';
    // id -> teks 'hp.<id>.n' (nama) dan 'hp.<id>.d' (penjelasan) di i18n.js
    const HELP_ENTRIES = {
        item: [
            { id: 'coin',   icon: hSpr('images/coin/coin_spin.webp', 6, 84, 84, 0.75) },
            { id: 'heart',  icon: hHeart() },
            { id: 'red',    icon: hImg('images/potion/red.webp') },
            { id: 'blue',   icon: hImg('images/potion/blue.webp') },
            { id: 'purple', icon: hImg('images/potion/purple.webp') },
            { id: 'parry',  icon: H_SHIELD }
        ],
        obs: [
            { id: 'barrel1', icon: hImg('images/obstacle/barrel_single.webp'), dmg: 1 },
            { id: 'barrel2', icon: hImg('images/obstacle/barrel_pair.webp'), dmg: 1 },
            { id: 'barrel3', icon: hImg('images/obstacle/barrel_stack.webp'), dmg: 1 },
            { id: 'bird',    icon: hSpr('images/bird/bird_fly.webp', 8, 232, 256, 0.64), dmg: 1 }
        ],
        boss: [
            { id: 'beast', icon: hSpr('images/beast/beast_move.webp', 9, 373, 258, 0.75), wide: true, hp: 3, reward: 100 },
            { id: 'boss',  icon: hSpr('images/boss/boss_fly.webp', 17, 283, 211, 1.2), wide: true, hp: 8, reward: 1000 }
        ]
    };
    function keyVars() {
        const k = function (a) { return Keys.label(Keys.get(a)); };
        return { r: k('red'), t: k('blue'), y: k('purple'), p: k('parry') };
    }
    function helpEntry(e) {
        const v = keyVars();
        let tags = '';
        if (e.hp) tags += '<span class="hp-tag">HP ' + e.hp + '</span>';
        if (e.dmg) tags += '<span class="hp-tag red">' + T('hp.dmg', { n: e.dmg }) + '</span>';
        if (e.reward) tags += '<span class="hp-tag gold"><i class="px-coin"></i> ' + T('hp.reward', { n: e.reward }) + '</span>';
        return '<li class="hp-item"><div class="hp-ico' + (e.wide ? ' wide' : '') + '">' + e.icon + '</div><div class="hp-txt">' +
               '<div class="hp-name">' + T('hp.' + e.id + '.n', v) + '</div><div class="hp-desc">' + T('hp.' + e.id + '.d', v) + '</div>' +
               (tags ? '<div class="hp-tags">' + tags + '</div>' : '') + '</div></li>';
    }
    function renderHelp() {
        const body = $('hp-body');
        if (!body) return;
        const v = keyVars();
        document.querySelectorAll('#hp-tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === helpTab); });
        if (helpTab === 'ctl') {
            body.innerHTML = '<ul class="hp-ctl">' + ['jump', 'fly', 'down', 'battle', 'potkeys', 'parrykey', 'pause', 'fs', 'rebind'].map(function (k) {
                return '<li>' + T('help.' + k, v) + '</li>';
            }).join('') + '</ul>';
        } else {
            body.innerHTML = '<ul class="hp-list">' + HELP_ENTRIES[helpTab].map(helpEntry).join('') + '</ul>';
        }
    }
    Keys.onChange(renderHelp);
    I18n.onChange(renderHelp);

    // ---------- Lobby ----------
    function build() {
        const best = read();
        const el = document.createElement('div');
        el.id = 'lobby';
        el.style.setProperty('--lb-img', 'url("' + LOBBY_IMAGE + '")');
        el.style.setProperty('--lb-menu', 'url("' + LOBBY_IMAGE + '")');
        el.innerHTML =
            '<div class="lb-stage lb-menu-stage">' +
              '<img class="lb-art" alt="Frierun" draggable="false">' +
              '<div class="lb-fallback-title">Frierun</div>' +
              '<div class="lb-ui">' +
                '<button class="lb-hit" id="lb-play" type="button" data-i18n-aria="menu.play" aria-label="Play"><i class="lb-skin"></i><span class="lb-lbl lbl-play">' + ICON_PLAY + '<em data-i18n="menu.play"></em></span></button>' +
                '<button class="lb-hit" id="lb-setting" type="button" data-i18n-aria="menu.settings" aria-label="Settings"><i class="lb-skin"></i><span class="lb-lbl">' + ICON_GEAR + '<em data-i18n="menu.settings"></em></span></button>' +
                '<button class="lb-hit" id="lb-shop" type="button" data-i18n-aria="menu.shop" aria-label="Shop"><i class="lb-skin"></i><span class="lb-lbl">' + ICON_SHOP + '<em data-i18n="menu.shop"></em></span></button>' +
                '<button class="lb-hit" id="lb-help" type="button" data-i18n-aria="menu.help" aria-label="Help"><i class="lb-skin"></i><span>?</span></button>' +
                '<div class="lb-hint"><span data-i18n="menu.hint"></span></div>' +
              '</div>' +
            '</div>' +
            '<div class="lb-stage lb-load">' +
              '<img class="lb-art" id="lb-loadart" alt="" draggable="false">' +
              '<div class="lb-fallback-title">Frierun</div>' +
            '</div>' +
            '<div class="lb-loadui">' +
              '<div class="lb-lpanel" id="lb-track">' +
                '<div class="lb-lhead"><span id="lb-ltitle">LOADING.</span><span class="lb-pct" id="lb-pct">0%</span></div>' +
                '<div class="lb-bar"><div class="lb-bar-fill" id="lb-bar-fill"></div></div>' +
                '<div class="lb-tip"><span class="lb-tip-ico">&#9670;</span> <span data-i18n="load.tip"></span> <span id="lb-tip-text"></span></div>' +
              '</div>' +
            '</div>' +
            '<div class="lb-fixed">' +
              '<button class="px-btn lb-fs" id="lb-fs" type="button" data-i18n-aria="menu.fullscreen" data-i18n-title="menu.fullscreen" aria-label="Fullscreen (F)" title="Fullscreen (F)">' +
                '<svg viewBox="0 0 24 24"><g class="out"><path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/></g><g class="in"><path d="M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6"/></g></svg>' +
              '</button>' +
              '<div class="px-panel lb-stats">' +
                '<span class="lb-stat"><span class="lb-gem">&#9670;</span> <span data-i18n="stat.best"></span> <b>' + best.score + '</b></span>' +
                '<span class="lb-stat"><i class="px-coin"></i> <span data-i18n="stat.coins"></span> <b id="lb-stat-coins">' + best.coins + '</b></span>' +
              '</div>' +
              '<div class="lb-modal" id="lb-modes"><div class="px-panel lb-panel" role="dialog" data-i18n-aria="mode.title" aria-label="Pilih mode">' +
                '<h2 data-i18n="mode.title"></h2><p data-i18n="mode.sub"></p>' +
                '<button class="px-btn lb-opt" id="lb-run" type="button"><span data-i18n="mode.run"></span><small data-i18n="mode.runDesc"></small></button>' +
                '<button class="px-btn lb-opt" id="lb-fly" type="button"><span data-i18n="mode.fly"></span><small data-i18n="mode.flyDesc"></small></button>' +
                '<button class="px-btn lb-opt ghost" id="lb-modes-close" type="button" data-i18n="mode.back"></button>' +
              '</div></div>' +
              '<div class="lb-modal" id="lb-help-modal"><div class="px-panel lb-panel" role="dialog" data-i18n-aria="help.title" aria-label="Cara bermain">' +
                '<h2 data-i18n="help.title"></h2><p data-i18n="help.sub"></p>' +
                '<div class="hp-tabs" id="hp-tabs">' + HELP_TABS.map(function (t) { return '<button class="px-btn" type="button" data-t="' + t + '" data-i18n="help.tab.' + t + '"></button>'; }).join('') + '</div>' +
                '<div id="hp-body"></div>' +
                '<button class="px-btn lb-opt ghost" id="lb-help-close" type="button" data-i18n="help.close"></button>' +
              '</div></div>' +
              '<div class="lb-modal" id="lb-shop-modal"><div class="px-panel lb-panel" role="dialog" data-i18n-aria="shop.title" aria-label="Toko">' +
                '<h2 data-i18n="shop.title"></h2>' +
                '<div class="sh-wallet"><i class="px-coin"></i> <span data-i18n="shop.wallet"></span> <b id="sh-coins">0</b></div>' +
                '<div class="sh-list" id="sh-list"></div>' +
                '<button class="px-btn lb-opt ghost" id="lb-shop-close" type="button" data-i18n="help.close"></button>' +
              '</div></div>' +
            '</div>' +
            '<div id="lb-count"></div>';
        document.body.appendChild(el);
        return el;
    }

    // Beri tahu dengan jelas jika file gambar lobby tidak ditemukan (log di Console + pesan di layar)
    const reported = {};
    function reportMissing(path) {
        if (reported[path]) return;
        reported[path] = true;
        console.error('Gambar lobby tidak ditemukan: ' + path +
                      '\nPastikan file ada di folder images/lobby/ (sejajar dengan folder audio dan images lain).');
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:10px;top:10px;z-index:99999;background:#b00020;color:#fff;' +
            'padding:8px 12px;border-radius:6px;font:13px/1.4 sans-serif;max-width:90vw;word-break:break-all;pointer-events:none;';
        box.textContent = 'Gambar lobby tidak ditemukan: ' + path + ' (cek folder images/lobby/)';
        document.body.appendChild(box);
        setTimeout(function () { box.remove(); }, 15000);
    }

    // ---------- Alur utama ----------
    // ready  : Promise yang selesai saat semua gambar game siap
    // onStart: fungsi yang memulai game (startGame), menerima 'run' atau 'fly'
    function show(ready, onStart) {
        injectCSS();                                          // juga dipakai menu pause & pengaturan saat Retry
        const realDino = document.getElementById('dino');
        if (realDino) realDino.style.visibility = 'hidden';   // dino asli disembunyikan selama lobby

        function launch(mode) {
            if (realDino) realDino.style.visibility = '';
            applyMute();
            onStart(mode);
            startGameMusic();                         // musik di dalam game (bukan lagu lobby)
        }

        // Setelah "Retry": langsung main di mode yang sama
        let skip = false;
        try { skip = !!sessionStorage.getItem(SKIP); sessionStorage.removeItem(SKIP); } catch (e) {}
        if (skip) {
            let m = 'run';
            try { m = sessionStorage.getItem(MODE) || 'run'; } catch (e) {}
            ready.then(function () { launch(m); });
            return;
        }

        const lobby = build();
        I18n.apply(lobby);
        function fitLabels() {          // kecilkan label yang kepanjangan supaya tetap muat di tombol
            lobby.querySelectorAll('.lb-lbl, .lb-hint span').forEach(function (e) {
                e.style.setProperty('--fit', 1);
                const host = e.closest('.lb-hit') || e.parentNode;
                const avail = host.clientWidth * (e.classList.contains('lb-lbl') ? 0.86 : 0.94);
                const r = document.createRange(); r.selectNodeContents(e);
                const w = r.getBoundingClientRect().width;
                if (avail > 0 && w > avail) e.style.setProperty('--fit', (avail / w).toFixed(3));
            });
        }
        fitLabels();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLabels);
        window.addEventListener('resize', fitLabels);
        langHooks.push(function () { fitLabels(); renderShop(); });
        const art = lobby.querySelector('.lb-art');
        art.onerror = function () { lobby.classList.add('noart'); reportMissing(LOBBY_IMAGE); };
        art.src = LOBBY_IMAGE;

        const play = $('lb-play'), modes = $('lb-modes'), helpModal = $('lb-help-modal');
        const count = $('lb-count');
        let started = false, chosen = 'run';

        // toast pixel ("Toko segera hadir")
        const toast = document.createElement('div');
        toast.className = 'lb-toast';
        document.body.appendChild(toast);
        let toastTimer = null;
        function showToast(msg) {
            toast.textContent = msg;
            toast.classList.add('on');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(function () { toast.classList.remove('on'); }, 1800);
        }

        applyMute();
        startMusic();

        // ---------- Toko: beli Blue Potion dengan koin ----------
        const shopModal = $('lb-shop-modal');
        const SHOP_ITEMS = [
            { type: 'blue',   buy: true },
            { type: 'red' },
            { type: 'purple' }
        ];
        function renderShop() {
            const coins = read().coins;
            const inv = Inventory.all();
            $('sh-coins').textContent = coins;
            const stat = $('lb-stat-coins');
            if (stat) stat.textContent = coins;
            const list = $('sh-list');
            list.innerHTML = '';
            const section = function (key) { const h = document.createElement('div'); h.className = 'sh-sec'; h.textContent = T(key); list.appendChild(h); };
            section('shop.potions');
            SHOP_ITEMS.forEach(function (it) {
                const row = document.createElement('div');
                row.className = 'sh-row';
                row.innerHTML =
                    '<div class="sh-ico"><img src="images/potion/' + it.type + '.webp" alt="" draggable="false"></div>' +
                    '<div class="sh-info"><div class="sh-name">' + T('potion.' + it.type + '.name') + '</div>' +
                    '<div class="sh-desc">' + T('potion.' + it.type + '.desc', keyVars()) + '</div>' +
                    '<div class="sh-own">' + T('shop.own', { n: inv[it.type] }) + '</div></div>';
                if (it.buy) {
                    const box = document.createElement('div');
                    box.className = 'sh-buy';
                    [1, 5].forEach(function (n) {
                        const b = document.createElement('button');
                        b.type = 'button';
                        b.className = 'px-btn';
                        b.dataset.n = n;
                        b.setAttribute('data-sfx', 'buy');
                        b.innerHTML = T('shop.buy', { n: n, p: Inventory.BLUE_PRICE * n });
                        b.disabled = coins < Inventory.BLUE_PRICE * n || inv.blue >= Inventory.MAX_STACK;
                        b.addEventListener('click', function () { buyBlue(n); });
                        box.appendChild(b);
                    });
                    row.appendChild(box);
                } else {
                    const d = document.createElement('div');
                    d.className = 'sh-drop';
                    d.textContent = T('shop.dropOnly');
                    row.appendChild(d);
                }
                list.appendChild(row);
            });

            section('shop.chars');
            CHARS.forEach(function (c, i) {
                const owned = isOwned(i), eq = owned && getCharIndex() === i;
                const row = document.createElement('div');
                row.className = 'sh-row' + (eq ? ' equipped' : '');
                row.innerHTML =
                    '<div class="sh-ico char"><span class="sh-char-img" style="background-image:url(\'' + c.folder + 'idle.webp\')"></span></div>' +
                    '<div class="sh-info"><div class="sh-name">' + c.name + '</div><div class="sh-desc">' + T('shop.charDesc') + '</div>' +
                    (owned ? '<div class="sh-own">' + T('shop.owned') + '</div>' : '<div class="sh-price"><i class="px-coin"></i> ' + c.price + '</div>') + '</div>';
                const box = document.createElement('div');
                box.className = 'sh-buy';
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'px-btn';
                if (eq) {
                    b.disabled = true;
                    b.textContent = T('shop.equipped');
                } else if (owned) {
                    b.textContent = T('shop.equip');
                    b.addEventListener('click', function () { setChar(i); showToast(T('shop.charEquip', { name: c.name })); renderShop(); });
                } else {
                    b.textContent = T('shop.unlock');
                    b.setAttribute('data-sfx', 'buy');
                    b.disabled = coins < c.price;
                    b.addEventListener('click', function () {
                        if (buyChar(i) === 'ok') showToast(T('shop.charGot', { name: c.name }));
                        else { showToast(T('shop.noCoins')); Sfx.play('error'); }
                        renderShop();
                    });
                }
                box.appendChild(b);
                row.appendChild(box);
                list.appendChild(row);
            });
        }
        function buyBlue(n) {
            const room = Inventory.MAX_STACK - Inventory.get('blue');
            if (room <= 0) { showToast(T('shop.full')); Sfx.play('error'); return; }
            n = Math.min(n, room);
            const cost = Inventory.BLUE_PRICE * n;
            const d = read();
            if (d.coins < cost) { showToast(T('shop.noCoins')); Sfx.play('error'); renderShop(); return; }
            write({ score: d.score, coins: d.coins - cost });     // potong koin dulu, baru tambah potion
            Inventory.add('blue', n);
            showToast(T('shop.got', { n: n }));
            renderShop();
        }
        function openShop() {
            renderShop();
            shopModal.classList.add('on');
            const first = shopModal.querySelector('.sh-buy .px-btn:not(:disabled)') || $('lb-shop-close');
            first.focus();
        }

        function closeModals() { modes.classList.remove('on'); helpModal.classList.remove('on'); shopModal.classList.remove('on'); }

        // Menu langsung bisa dipakai; loading sebenarnya baru ditampilkan setelah pemain menekan Play
        play.classList.add('ready');
        play.focus();

        const loadArt = $('lb-loadart');
        loadArt.onerror = function () { lobby.classList.add('noload'); reportMissing(LOAD_IMAGE); };
        loadArt.src = LOAD_IMAGE;

        // Animasi loading: bar naik dari 0% ke 100% mengikuti progres asli (getLoadProgress di script.js),
        // tetapi tidak selesai lebih cepat dari LOAD_MIN_MS. Jika aset lambat, bar menunggu.
        function runLoading(done) {
            const fill = $('lb-bar-fill'), pct = $('lb-pct'), track = $('lb-track'), title = $('lb-ltitle');
            fill.style.width = '0%';
            pct.textContent = '0%';
            const t0 = performance.now();
            let last = t0, shown = 0, readyDone = false, finished = false;
            ready.then(function () { readyDone = true; });

            function loop(now) {
                const dt = Math.min((now - last) / 1000, 0.1);
                last = now;
                const real = readyDone ? 1 : Math.min(0.97, typeof getLoadProgress === 'function' ? getLoadProgress() : 0);
                const cap = Math.min(1, (now - t0) / LOAD_MIN_MS);
                const target = Math.min(real, cap);
                shown += (target - shown) * Math.min(1, dt * 6);
                if (target >= 1 && shown > 0.995) shown = 1;

                fill.style.width = (shown * 100) + '%';
                pct.textContent = Math.round(shown * 100) + '%';
                title.textContent = shown >= 1 ? T('load.ready') : T('load.loading') + '...'.slice(0, 1 + Math.floor((now - t0) / 350) % 3);

                if (shown >= 1) {
                    if (!finished) {
                        finished = true;
                        track.classList.add('full');                     // bar berkedip saat 100%
                        setTimeout(done, 900);
                    }
                    return;
                }
                requestAnimationFrame(loop);
            }
            requestAnimationFrame(loop);
        }

        function tick(n) {
            if (n === 0) {
                lobby.classList.add('out');
                setTimeout(function () { lobby.remove(); }, 450);
                launch(chosen);
                return;
            }
            count.textContent = n;
            count.classList.remove('pop');
            void count.offsetWidth;                // restart animasi
            count.classList.add('pop');
            setTimeout(function () { tick(n - 1); }, 800);
        }

        function begin(mode) {
            if (started) return;
            started = true;
            enterFs();
            chosen = mode || 'run';
            try { sessionStorage.setItem(MODE, chosen); } catch (e) {}
            window.removeEventListener('keydown', onKey);
            closeModals();
            closeSettings();
            lobby.style.setProperty('--lb-img', 'url("' + LOAD_IMAGE + '")');
            $('lb-tip-text').textContent = pickTip(chosen);
            lobby.classList.add('loading');
            runLoading(function () {
                lobby.classList.remove('loading');
                lobby.classList.add('counting');
                stopMusic();                           // layar loading memudar, adegan game terlihat
                if (realDino) realDino.style.visibility = '';
                tick(COUNTDOWN_FROM);
            });
        }

        function onKey(e) {
            if (isSettingsOpen()) return;                         // Esc & tombol ditangani panel pengaturan
            if (e.code === 'Escape') { closeModals(); return; }
            if (modes.classList.contains('on')) {
                if (e.code === 'Digit1' || e.code === 'Numpad1') begin('run');
                else if (e.code === 'Digit2' || e.code === 'Numpad2') begin('fly');
                return;
            }
            if (helpModal.classList.contains('on') || shopModal.classList.contains('on')) return;
            if (e.code === 'Enter' || e.code === 'Space') {
                const id = document.activeElement && document.activeElement.id;
                if (id === 'lb-setting' || id === 'lb-shop' || id === 'lb-help') return;   // biarkan tombol bekerja sendiri
                e.preventDefault();
                modes.classList.add('on');
                $('lb-run').focus();
            }
        }

        play.addEventListener('click', function () { enterFs(); modes.classList.add('on'); $('lb-run').focus(); });
        $('lb-fs').addEventListener('click', toggleFs);
        $('lb-setting').addEventListener('click', function () {
            openSettings({ inGame: false, onClose: function () { $('lb-setting').focus(); } });
        });
        $('lb-shop').addEventListener('click', openShop);
        $('lb-shop-close').addEventListener('click', function () { closeModals(); $('lb-shop').focus(); });
        $('hp-tabs').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b) { helpTab = b.dataset.t; renderHelp(); } });
        $('lb-help').addEventListener('click', function () { renderHelp(); helpModal.classList.add('on'); $('lb-help-close').focus(); });
        $('lb-help-close').addEventListener('click', closeModals);
        $('lb-run').addEventListener('click', function () { begin('run'); });
        $('lb-fly').addEventListener('click', function () { begin('fly'); });
        $('lb-modes-close').addEventListener('click', closeModals);
        window.addEventListener('keydown', onKey);
    }

    return { show: show, onGameOver: onGameOver, startGameMusic: startGameMusic, pauseMusic: pauseMusic, resumeMusic: resumeMusic, stopMusic: stopMusic,
             getCharIndex: getCharIndex, isOwned: isOwned, skipNext: skipNext, quit: quit, saveRun: saveRun,
             getDifficulty: getDifficulty, getCharFolder: getCharFolder, getSfxVol: getSfxVol,
             showPause: showPause, hidePause: hidePause, isPauseOpen: isPauseOpen,
             openSettings: openSettings, closeSettings: closeSettings, isSettingsOpen: isSettingsOpen };
})();
