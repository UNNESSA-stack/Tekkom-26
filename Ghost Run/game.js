/**
 * ============================================================================
 * 1. ASSET MANAGER & GHOST RUN PNG SPRITE CONFIGURATION
 * ============================================================================
 */
const ASSET_MANIFEST = {
  skins: {
    ghost_classic: { folder: 'karakter1', prefix: '1_hantu_putih_pose' },
    ghost_purple:  { folder: 'karakter2', prefix: '2_hantu_api_ungu_pose' },
    ghost_cat:     { folder: 'karakter3', prefix: '3_hantu_kucing_api_merah_pose' },
    ghost_clown:   { folder: 'karakter4', prefix: '4_hantu_badut_pose' },
    ghost_king:    { folder: 'karakter5', prefix: '5_hantu_raja_pose' },
    ghost_ice:     { folder: 'karakter6', prefix: '6_hantu_es_pose' }
  },
  backgrounds: {
    1: 'assets/backgrounds/01_pemakaman_berhantu.png',
    2: 'assets/backgrounds/02_kastil_bulan_merah.png',
    3: 'assets/backgrounds/03_desa_kuil_malam.png',
    4: 'assets/backgrounds/04_kapal_hantu.png',
    5: 'assets/backgrounds/05_reruntuhan_lava.png',
    6: 'assets/backgrounds/06_dunia_es_hantu.png'
  },
  worldBosses: {
    1: { folder: 'bos1', prefix: '1_bajak_laut_hantu_pose', poses: [3, 4, 3, 4] },
    2: { folder: 'bos2', prefix: '2_vampir_pose', poses: [1, 2, 3, 2] },
    3: { folder: 'bos3', prefix: '3_iblis_merah_pose', poses: [1, 2, 3, 2] },
    4: { folder: 'bos4', prefix: '4_raja_ungu_pose', poses: [1, 2, 1, 2] },
    5: { folder: 'bos5', prefix: '5_golem_lava_pose', poses: [1, 2, 1, 2] },
    6: { folder: 'bos6', prefix: '6_penyihir_es_pose', poses: [1, 2, 1, 2] }
  },
  boss: {
    idle: 'assets/boss/overlord_idle.png',
    attack: 'assets/boss/overlord_attack.png',
    skill: 'assets/boss/overlord_skill.png',
    hurt: 'assets/boss/overlord_hurt.png'
  },
  effects: {
    slash: 'assets/effects/slash.png',
    explosion: 'assets/effects/explosion.png',
    shield: 'assets/effects/shield.png'
  },
  extras: {
    coin: 'assets/extras/koin.png',
    chest1: 'assets/extras/peti1.png',
    chest2: 'assets/extras/peti2.png',
    obstacle1: 'assets/extras/rintangan1.png',
    obstacle2: 'assets/extras/rintangan2.png',
    enemy1: 'assets/extras/musuh1.png',
    enemy2: 'assets/extras/musuh2.png',
    enemy3: 'assets/extras/musuh3.png',
    enemy4: 'assets/extras/musuh4.png',
    enemy5: 'assets/extras/musuh5.png',
    relic_wisp: 'assets/extras/buah1.png',
    relic_hellfire: 'assets/extras/buah2.png',
    relic_void: 'assets/extras/buah3.png',
    relic_frost: 'assets/extras/buah4.png',
    relic_storm: 'assets/extras/buah5.png'
  }
};

/**
 * ============================================================================
 * KONFIGURASI KESEIMBANGAN PERTARUNGAN & BOSS (TERPUSAT & MUDAH DIATUR)
 * ============================================================================
 */
const COMBAT_BALANCE_CONFIG = {
  normalAttackMult: 1.0,
  skillTotalMult: 2.35,             // Damage Skill sedang (lebih kuat dari serangan biasa)
  ultimateTotalMult: 4.8,           // Damage Ultimate jauh lebih besar dari Skill
  bossSkillSingleHitCapPct: 0.14,   // 1x Skill maksimal mengurangi 14% Max HP Boss
  bossUltimateTotalCapPct: 0.26,    // 1x Ultimate penuh maksimal mengurangi 26% Max HP Boss (tidak 1-hit kill)
  worldBossHpByWorld: {
    1: 540,
    2: 760,
    3: 1020,
    4: 1320,
    5: 1680,
    6: 2250
  }
};

class AssetManager {
  constructor() {
    this.images = {};
    this.status = {};
  }

  loadImage(key, src, fallbackSrc = null) {
    this.status[key] = 'loading';
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        this.images[key] = img;
        this.status[key] = 'loaded';
      } else {
        this.status[key] = 'fallback';
      }
    };
    img.onerror = () => {
      if (fallbackSrc) {
        this.loadImage(key, fallbackSrc, null);
      } else {
        this.status[key] = 'fallback';
      }
    };
    img.src = src;
  }

  init() {
    Object.entries(ASSET_MANIFEST.skins).forEach(([skinId, cfg]) => {
      for (let pose = 1; pose <= 6; pose++) {
        this.loadImage(
          `skin_${skinId}_pose${pose}`,
          `assets/characters/${cfg.folder}/${cfg.prefix}${pose}.png`
        );
      }
    });

    Object.entries(ASSET_MANIFEST.backgrounds).forEach(([worldId, path]) => {
      const fileName = path.split('/').pop();
      this.loadImage(`bg_${worldId}`, path, fileName);
    });

    Object.entries(ASSET_MANIFEST.worldBosses).forEach(([worldId, cfg]) => {
      const uniquePoses = [...new Set(cfg.poses)];
      uniquePoses.forEach((p) => {
        this.loadImage(
          `wboss_${worldId}_pose${p}`,
          `assets/boss/${cfg.folder}/${cfg.prefix}${p}.png`
        );
      });
    });

    Object.entries(ASSET_MANIFEST.boss).forEach(([state, path]) => {
      this.loadImage(`boss_${state}`, path);
    });

    Object.entries(ASSET_MANIFEST.effects).forEach(([fx, path]) => {
      this.loadImage(`fx_${fx}`, path);
    });

    Object.entries(ASSET_MANIFEST.extras).forEach(([key, path]) => {
      this.loadImage(`extra_${key}`, path);
    });
  }

  getSprite(key) {
    return this.status[key] === 'loaded' ? this.images[key] : null;
  }
}

const assets = new AssetManager();
assets.init();

/**
 * ============================================================================
 * 2. PROCEDURAL WEB AUDIO SYNTHESIZER
 * ============================================================================
 */
class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type, duration, vol = 0.14, slideFreq = null) {
    if (!this.enabled) return;
    try {
      this.initContext();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      if (slideFreq) {
        osc.frequency.exponentialRampToValueAtTime(slideFreq, this.ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {}
  }

  jump() { this.playTone(300, 'sine', 0.18, 0.12, 640); }
  dash() { this.playTone(460, 'sine', 0.18, 0.13, 190); }
  attack() { this.playTone(210, 'sawtooth', 0.14, 0.13, 85); }
  skill() {
    this.playTone(165, 'sawtooth', 0.42, 0.18, 560);
    setTimeout(() => this.playTone(340, 'square', 0.32, 0.16, 110), 80);
  }
  ultimate() {
    this.playTone(120, 'sawtooth', 0.72, 0.24, 680);
    setTimeout(() => this.playTone(240, 'square', 0.62, 0.22, 920), 140);
    setTimeout(() => this.playTone(480, 'triangle', 0.55, 0.2, 130), 300);
  }
  coin() {
    this.playTone(987, 'sine', 0.08, 0.12);
    setTimeout(() => this.playTone(1318, 'sine', 0.14, 0.12), 60);
  }
  powerup() {
    this.playTone(440, 'triangle', 0.12, 0.15);
    setTimeout(() => this.playTone(660, 'triangle', 0.12, 0.15), 85);
    setTimeout(() => this.playTone(880, 'triangle', 0.2, 0.16), 170);
  }
  chest() {
    [523, 659, 784, 1046, 1318].forEach((n, i) => {
      setTimeout(() => this.playTone(n, 'triangle', 0.18, 0.16), i * 70);
    });
  }
  hurt() { this.playTone(150, 'sawtooth', 0.26, 0.2, 55); }
  bossRoar() {
    this.playTone(95, 'sawtooth', 0.6, 0.22, 42);
    setTimeout(() => this.playTone(75, 'square', 0.45, 0.18, 35), 140);
  }
  victory() {
    [523, 659, 784, 1046].forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 'triangle', 0.26, 0.18), idx * 130);
    });
  }
}

const sfx = new SoundManager();

/**
 * ============================================================================
 * 3. GHOST SKINS, UPGRADES, SPECTRAL RELICS & HAUNTED WORLDS DEFINITIONS
 * ============================================================================
 */
const GHOST_SKINS = {
  ghost_classic: {
    id: 'ghost_classic',
    name: 'Hantu Putih (White Wisp)',
    shortName: 'PUTIH',
    tag: 'Starter Spirit',
    price: 0,
    unlockType: 'free',
    baseHp: 115,
    baseDmg: 46,
    speedBonus: 1.0,
    skillName: 'Ectoplasm Barrage',
    ultName: 'Phantom Soul Nova',
    skillCooldown: 4.8,
    primaryColor: '#38bdf8',
    secondaryColor: '#bae6fd',
    glowColor: 'rgba(56, 189, 248, 0.45)',
    cloakColor: null,
    eyeColor: '#0f172a',
    desc: 'Classic mischievous white graveyard ghost with glowing cyan ectoplasm aura.'
  },
  ghost_purple: {
    id: 'ghost_purple',
    name: 'Hantu Api Ungu',
    shortName: 'API UNGU',
    tag: 'Mystic Flame',
    price: 180,
    unlockType: 'coins',
    baseHp: 120,
    baseDmg: 52,
    speedBonus: 1.04,
    skillName: 'Amethyst Soul Eruption',
    ultName: 'Violet Void Cataclysm',
    skillCooldown: 4.7,
    primaryColor: '#a855f7',
    secondaryColor: '#e9d5ff',
    glowColor: 'rgba(168, 85, 247, 0.5)',
    cloakColor: '#581c87',
    eyeColor: '#facc15',
    desc: 'Wraith engulfed in cursed purple spirit flames!'
  },
  ghost_cat: {
    id: 'ghost_cat',
    name: 'Hantu Kucing Api Merah',
    shortName: 'NEKO API',
    tag: 'Crimson Spirit',
    price: 300,
    unlockType: 'coins',
    baseHp: 125,
    baseDmg: 58,
    speedBonus: 1.08,
    skillName: 'Scarlet Claw Wave',
    ultName: 'Hellcat Pyre Frenzy',
    skillCooldown: 4.6,
    primaryColor: '#ef4444',
    secondaryColor: '#fecaca',
    glowColor: 'rgba(239, 68, 68, 0.5)',
    cloakColor: '#991b1b',
    eyeColor: '#fef08a',
    desc: 'Agile crimson-flamed spirit cat slashing through dark realms!'
  },
  ghost_clown: {
    id: 'ghost_clown',
    name: 'Hantu Badut (Phantom Jester)',
    shortName: 'BADUT',
    tag: 'Chaos Haunt',
    price: 420,
    unlockType: 'coins',
    baseHp: 130,
    baseDmg: 62,
    speedBonus: 1.09,
    skillName: 'Jester Trick Sphere',
    ultName: 'Midnight Carnival Meteor',
    skillCooldown: 4.5,
    primaryColor: '#ec4899',
    secondaryColor: '#fbcfe8',
    glowColor: 'rgba(236, 72, 153, 0.5)',
    cloakColor: '#be185d',
    eyeColor: '#38bdf8',
    desc: 'Mischievous phantom clown unleashing chaotic magenta carnival magic!'
  },
  ghost_king: {
    id: 'ghost_king',
    name: 'Hantu Raja (Ghost King)',
    shortName: 'RAJA',
    tag: 'Royal Phantom',
    price: 0,
    unlockType: 'achievement',
    reqAch: 'monster_hunter',
    baseHp: 135,
    baseDmg: 66,
    speedBonus: 1.10,
    skillName: 'Royal Decree Shockwave',
    ultName: 'Sovereign Golden Judgment',
    skillCooldown: 4.5,
    primaryColor: '#facc15',
    secondaryColor: '#fef9c3',
    glowColor: 'rgba(250, 204, 21, 0.5)',
    cloakColor: '#ca8a04',
    eyeColor: '#0f172a',
    desc: 'Unlocked by banishing 100 monsters! Crowned Monarch of the Spirit Realm.'
  },
  ghost_ice: {
    id: 'ghost_ice',
    name: 'Hantu Es (Frost Specter)',
    shortName: 'HANTU ES',
    tag: 'Legend Skin',
    price: 0,
    unlockType: 'achievement',
    reqAch: 'boss_slayer',
    baseHp: 145,
    baseDmg: 70,
    speedBonus: 1.12,
    skillName: 'Glacial Shard Rain',
    ultName: 'Absolute Zero Oblivion',
    skillCooldown: 4.4,
    primaryColor: '#22d3ee',
    secondaryColor: '#cffafe',
    glowColor: 'rgba(34, 211, 238, 0.5)',
    cloakColor: '#0369a1',
    eyeColor: '#38bdf8',
    desc: 'Unlocked by defeating the Frost Sorcerer! Radiates freezing spectral frost.'
  }
};

const UPGRADE_DEFS = [
  { id: 'damage', name: 'Spirit Power', icon: '🔮', baseCost: 80, stepCost: 70, maxLvl: 5, perLvlText: '+15% Damage' },
  { id: 'maxHp', name: 'Maximum Soul HP', icon: '💜', baseCost: 75, stepCost: 65, maxLvl: 5, perLvlText: '+20 Max HP' },
  { id: 'shieldDur', name: 'Barrier Duration', icon: '🛡️', baseCost: 70, stepCost: 60, maxLvl: 5, perLvlText: '+1.5s Shield' },
  { id: 'cooldown', name: 'Haunt Cooldown', icon: '⏳', baseCost: 85, stepCost: 75, maxLvl: 5, perLvlText: '-8% Cooldown' },
  { id: 'coinBonus', name: 'Soul Coin Greed', icon: '🪙', baseCost: 90, stepCost: 80, maxLvl: 5, perLvlText: '+12% Soul Coins' },
  { id: 'ultGain', name: 'Ectoplasm Charge', icon: '⚡', baseCost: 95, stepCost: 85, maxLvl: 5, perLvlText: '+15% Ult Charge' }
];

const SHOP_ITEMS = [
  { id: 'reviveStone', name: 'Soul Resurrection Lantern', icon: '🕯️', price: 120, desc: 'Revive once during a run without spending coins!' },
  { id: 'ultPotion', name: 'Ectoplasm Elixir', icon: '🧪', price: 80, desc: 'Start your next run with +50% Ultimate Energy!' },
  { id: 'magnetCharm', name: 'Cursed Coin Magnet', icon: '🧲', price: 90, desc: 'Start your next run with 15s Coin Magnet active!' }
];

const SPECTRAL_RELICS = {
  wisp: { id: 'wisp', name: 'Giant Ectoplasm Orb', color: '#a855f7', icon: '🔮', desc: 'Long-Range Giant Spectral Blasts!' },
  hellfire: { id: 'hellfire', name: 'Will-O-Wisp Hellfire', color: '#f97316', icon: '🔥', desc: 'Blazing Ghost Fireballs (+35% DMG)!' },
  void: { id: 'void', name: 'Void Rift Orb', color: '#38bdf8', icon: '🌀', desc: 'Piercing Spatial Rifts Slice All Foes!' },
  frost: { id: 'frost', name: 'Banshee Frost Chill', color: '#67e8f9', icon: '❄️', desc: 'Freezes & Slows All Monsters by 50%!' },
  storm: { id: 'storm', name: 'Phantom Lightning', color: '#facc15', icon: '⚡', desc: 'Auto-Lightning Strikes Nearby Monsters!' }
};

const WORLDS = [
  {
    id: 1,
    name: 'W1: Haunted Graveyard',
    shortName: 'Pemakaman Berhantu',
    startDist: 0,
    endDist: 500,
    difficulty: '★☆☆☆☆',
    weather: 'mist',
    weatherLabel: 'Moonlit Graveyard Mist',
    skyTop: '#0f172a',
    skyBottom: '#312e81',
    groundTop: '#475569',
    groundDirt: '#1e293b',
    groundTrim: '#38bdf8',
    enemyType: 'zombie',
    enemyName: 'Grave Ghoul',
    miniBossName: 'Bajak Laut Hantu',
    speedMult: 1.0,
    desc: 'Ancient moonlit cemetery illuminated by purple spirit lanterns and wandering wisps.'
  },
  {
    id: 2,
    name: 'W2: Blood Moon Castle',
    shortName: 'Kastil Bulan Merah',
    startDist: 500,
    endDist: 1000,
    difficulty: '★★☆☆☆',
    weather: 'bats',
    weatherLabel: 'Crimson Eclipse',
    skyTop: '#3b0764',
    skyBottom: '#9f1239',
    groundTop: '#581c87',
    groundDirt: '#2e1065',
    groundTrim: '#f43f5e',
    enemyType: 'vampire',
    enemyName: 'Vampire Bat Knight',
    miniBossName: 'Count Vampir',
    speedMult: 1.12,
    desc: 'Gothic fortress under a giant crimson blood moon swarmed by nocturnal bats.'
  },
  {
    id: 3,
    name: 'W3: Midnight Shrine Village',
    shortName: 'Desa Kuil Malam',
    startDist: 1000,
    endDist: 1500,
    difficulty: '★★★☆☆',
    weather: 'sakura_mist',
    weatherLabel: 'Lantern Sakura Breeze',
    skyTop: '#1e1b4b',
    skyBottom: '#6d28d9',
    groundTop: '#475569',
    groundDirt: '#1e293b',
    groundTrim: '#c084fc',
    enemyType: 'yokai',
    enemyName: 'Yokai Lantern Spirit',
    miniBossName: 'Iblis Merah',
    speedMult: 1.24,
    desc: 'Mystical moonlit shrine village adorned with glowing torii lanterns and sakura trees.'
  },
  {
    id: 4,
    name: 'W4: Ghost Galleon Sea',
    shortName: 'Kapal Hantu',
    startDist: 1500,
    endDist: 2000,
    difficulty: '★★★★☆',
    weather: 'rain',
    weatherLabel: 'Ectoplasm Sea Fog',
    skyTop: '#042f2e',
    skyBottom: '#0f766e',
    groundTop: '#334155',
    groundDirt: '#0f172a',
    groundTrim: '#2dd4bf',
    enemyType: 'skeleton',
    enemyName: 'Cursed Skeleton',
    miniBossName: 'Raja Ungu',
    speedMult: 1.35,
    desc: 'Haunted pier overlooking a ghostly galleon glowing with eerie cyan soul flames.'
  },
  {
    id: 5,
    name: 'W5: Lava Catacombs',
    shortName: 'Reruntuhan Lava',
    startDist: 2000,
    endDist: 2600,
    difficulty: '★★★★★',
    weather: 'embers',
    weatherLabel: 'Hellfire Ash Storm',
    skyTop: '#450a0a',
    skyBottom: '#b91c1c',
    groundTop: '#57534e',
    groundDirt: '#1c1917',
    groundTrim: '#fb923c',
    enemyType: 'demon',
    enemyName: 'Hellfire Wraith',
    miniBossName: 'Golem Lava',
    speedMult: 1.42,
    desc: 'Shattered volcanic ruins chained above rivers of molten lava beneath a scarlet moon.'
  },
  {
    id: 6,
    name: 'W6: Haunted Frost Realm',
    shortName: 'Dunia Es Hantu',
    startDist: 2600,
    endDist: 3400,
    difficulty: '★★★★★★',
    weather: 'snow',
    weatherLabel: 'Soul Frost Blizzard',
    skyTop: '#172554',
    skyBottom: '#0284c7',
    groundTop: '#60a5fa',
    groundDirt: '#1e3a8a',
    groundTrim: '#bae6fd',
    enemyType: 'frost_lich',
    enemyName: 'Frost Specter',
    miniBossName: 'Penyihir Es',
    speedMult: 1.48,
    desc: 'Frozen spirit sanctuary lit by azure soul braziers—face the Penyihir Es Overlord!'
  }
];

/**
 * ============================================================================
 * 4. PERSISTENT STORAGE, DAILY QUESTS & ACHIEVEMENTS
 * ============================================================================
 */
const STORAGE_KEY = 'ghost_run_save_v1';

const DAILY_MISSION_TEMPLATES = [
  { id: 'm_coins', title: 'Soul Coin Collector', desc: 'Collect 100 Soul Coins in runs', key: 'coins', target: 100, rewardCoins: 120 },
  { id: 'm_enemies', title: 'Ghost Buster', desc: 'Banish 20 haunted monsters', key: 'enemies', target: 20, rewardCoins: 150 },
  { id: 'm_dist', title: 'Midnight Marathon', desc: 'Float a total of 2,500 meters', key: 'distance', target: 2500, rewardCoins: 180 },
  { id: 'm_skills', title: 'Haunt Master', desc: 'Use Special Skills 10 times', key: 'skills', target: 10, rewardCoins: 130 },
  { id: 'm_miniboss', title: 'Warden Banisher', desc: 'Defeat 1 Realm Mini-Boss', key: 'miniBoss', target: 1, rewardCoins: 220 },
  { id: 'm_powerups', title: 'Relic & Boost Hunter', desc: 'Collect 5 Power-Ups or Relics', key: 'powerups', target: 5, rewardCoins: 140 }
];

const ACHIEVEMENT_DEFS = [
  { id: 'first_adventure', icon: '👻', name: 'First Haunting', desc: 'Begin your first midnight run.', target: 1, statKey: 'runsPlayed', rewardCoins: 50 },
  { id: 'coin_collector', icon: '🪙', name: 'Soul Hoarder', desc: 'Collect 1,000 cumulative Soul Coins.', target: 1000, statKey: 'totalCoinsEarned', rewardCoins: 250 },
  { id: 'monster_hunter', icon: '👑', name: 'Spirit Exorcist', desc: 'Banish 100 haunted monsters.', target: 100, statKey: 'totalEnemiesDefeated', rewardCoins: 300, unlockSkin: 'ghost_king' },
  { id: 'skill_master', icon: '🔥', name: 'Ectoplasm Master', desc: 'Unleash Special Skills 50 times.', target: 50, statKey: 'totalSkillsUsed', rewardCoins: 250 },
  { id: 'boss_slayer', icon: '❄️', name: 'Frost Vanquisher', desc: 'Defeat Penyihir Es in Haunted Frost Realm!', target: 1, statKey: 'overlordDefeated', rewardCoins: 500, unlockSkin: 'ghost_ice' },
  { id: 'grand_champion', icon: '🗺️', name: 'Realm Sovereign', desc: 'Unlock all 6 Haunted Realms.', target: 6, statKey: 'unlockedWorldCount', rewardCoins: 400 },
  { id: 'treasure_hunter', icon: '🧰', name: 'Cursed Chest Seeker', desc: 'Open 10 Haunted Chests.', target: 10, statKey: 'chestsOpened', rewardCoins: 250 },
  { id: 'ultimate_warrior', icon: '⚡', name: 'Phantom Legend', desc: 'Activate Ultimate Awakenings 15 times.', target: 15, statKey: 'ultimatesUsed', rewardCoins: 350 }
];

function getTodayDateKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function createFreshDailyMissions() {
  const progress = {};
  const claimed = {};
  DAILY_MISSION_TEMPLATES.forEach((m) => {
    progress[m.id] = 0;
    claimed[m.id] = false;
  });
  return { dateKey: getTodayDateKey(), progress, claimed };
}

const DEFAULT_SAVE = {
  saveVersion: 1,
  coins: 0,
  bestScore: 0,
  totalDistance: 0,
  unlockedSkins: ['ghost_classic'],
  equippedSkin: 'ghost_classic',
  upgrades: { damage: 0, maxHp: 0, shieldDur: 0, cooldown: 0, coinBonus: 0, ultGain: 0 },
  items: { reviveStone: 1, ultPotion: 0, magnetCharm: 0 },
  unlockedWorlds: [1],
  selectedStartWorld: 1,
  defeatedBosses: [],
  stats: {
    runsPlayed: 0,
    totalCoinsEarned: 0,
    totalEnemiesDefeated: 0,
    totalSkillsUsed: 0,
    overlordDefeated: 0,
    unlockedWorldCount: 1,
    chestsOpened: 0,
    ultimatesUsed: 0
  },
  unlockedAchievements: [],
  dailyMissions: createFreshDailyMissions(),
  soundEnabled: true
};

let saveData = JSON.parse(JSON.stringify(DEFAULT_SAVE));

function loadSaveData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      saveData = {
        ...JSON.parse(JSON.stringify(DEFAULT_SAVE)),
        ...parsed,
        saveVersion: 1,
        coins: Math.max(0, Number(parsed.coins) || 0),
        bestScore: Math.max(0, Number(parsed.bestScore) || 0),
        totalDistance: Math.max(0, Number(parsed.totalDistance) || 0),
        unlockedSkins: Array.isArray(parsed.unlockedSkins)
          ? [...new Set(['ghost_classic', ...parsed.unlockedSkins])].filter((id) => Boolean(GHOST_SKINS[id]))
          : ['ghost_classic'],
        upgrades: { ...DEFAULT_SAVE.upgrades, ...(parsed.upgrades || {}) },
        items: { ...DEFAULT_SAVE.items, ...(parsed.items || {}) },
        unlockedWorlds: Array.isArray(parsed.unlockedWorlds) ? [...new Set([1, ...parsed.unlockedWorlds])] : [1],
        defeatedBosses: Array.isArray(parsed.defeatedBosses) ? [...new Set(parsed.defeatedBosses)] : [],
        stats: { ...DEFAULT_SAVE.stats, ...(parsed.stats || {}) },
        unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? [...new Set(parsed.unlockedAchievements)] : []
      };
      if (!GHOST_SKINS[saveData.equippedSkin] || !saveData.unlockedSkins.includes(saveData.equippedSkin)) {
        saveData.equippedSkin = 'ghost_classic';
      }
      if (!saveData.dailyMissions || saveData.dailyMissions.dateKey !== getTodayDateKey()) {
        saveData.dailyMissions = createFreshDailyMissions();
      }
    }
  } catch (err) {
    console.warn('Save data load fallback:', err);
  }
  sfx.enabled = saveData.soundEnabled;
}

function persistSaveData() {
  try {
    saveData.stats.unlockedWorldCount = saveData.unlockedWorlds.length;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
  } catch (err) {
    console.warn('Save data write error:', err);
  }
}

function incrementProgressStat(statName, amount = 1) {
  saveData.stats[statName] = (saveData.stats[statName] || 0) + amount;

  const missionMap = {
    totalCoinsEarned: 'm_coins',
    totalEnemiesDefeated: 'm_enemies',
    totalSkillsUsed: 'm_skills',
    miniBossDefeated: 'm_miniboss',
    powerupsCollected: 'm_powerups'
  };
  if (missionMap[statName]) {
    const mId = missionMap[statName];
    saveData.dailyMissions.progress[mId] = (saveData.dailyMissions.progress[mId] || 0) + amount;
  }
  if (statName === 'runDistanceAdded') {
    saveData.dailyMissions.progress.m_dist = (saveData.dailyMissions.progress.m_dist || 0) + amount;
  }

  checkAchievements();
}

function checkAchievements() {
  let newlyUnlocked = false;
  ACHIEVEMENT_DEFS.forEach((ach) => {
    if (saveData.unlockedAchievements.includes(ach.id)) return;
    const val = saveData.stats[ach.statKey] || 0;
    if (val >= ach.target) {
      saveData.unlockedAchievements.push(ach.id);
      saveData.coins += ach.rewardCoins;
      if (ach.unlockSkin && !saveData.unlockedSkins.includes(ach.unlockSkin)) {
        saveData.unlockedSkins.push(ach.unlockSkin);
      }
      newlyUnlocked = true;
      showToast(`Achievement Unlocked: ${ach.name} (+${ach.rewardCoins} 🪙)!`, ach.icon);
    }
  });
  if (newlyUnlocked) persistSaveData();
}

function getActiveSkinComputedStats() {
  const skin = GHOST_SKINS[saveData.equippedSkin] || GHOST_SKINS.ghost_classic;
  const upg = saveData.upgrades || { damage: 0, maxHp: 0, shieldDur: 0, cooldown: 0, coinBonus: 0, ultGain: 0 };
  return {
    skin,
    maxHp: skin.baseHp + upg.maxHp * 20,
    damageMult: 1 + upg.damage * 0.15,
    shieldDuration: 9.0 + upg.shieldDur * 1.5,
    cooldownMult: Math.max(0.55, 1 - upg.cooldown * 0.08),
    coinMult: 1 + upg.coinBonus * 0.12,
    ultGainMult: 1 + upg.ultGain * 0.15
  };
}

loadSaveData();

/**
 * ============================================================================
 * 5. CENTRALIZED PAGE / MODAL NAVIGATION MANAGER
 * ============================================================================
 */
const ui = {
  hudOverlay: document.getElementById('hudOverlay'),
  mainMenuOverlay: document.getElementById('mainMenuOverlay'),
  shopModal: document.getElementById('shopModal'),
  worldMapModal: document.getElementById('worldMapModal'),
  missionsModal: document.getElementById('missionsModal'),
  achievementsModal: document.getElementById('achievementsModal'),
  settingsModal: document.getElementById('settingsModal'),
  pauseOverlay: document.getElementById('pauseOverlay'),
  reviveModal: document.getElementById('reviveModal'),
  endGameModal: document.getElementById('endGameModal'),
  toastBanner: document.getElementById('toastBanner'),
  toastIcon: document.getElementById('toastIcon'),
  toastText: document.getElementById('toastText')
};

const SCREEN_ELEMENTS = {
  menu: ui.mainMenuOverlay,
  shop: ui.shopModal,
  worldMap: ui.worldMapModal,
  missions: ui.missionsModal,
  achievements: ui.achievementsModal,
  settings: ui.settingsModal
};

let activeScreen = 'menu';
let screenHistory = [];
let activeShopTab = 'skins';

function hideAllMenuScreens() {
  Object.values(SCREEN_ELEMENTS).forEach((el) => {
    if (el) el.classList.add('hidden');
  });
}

function navigateToScreen(screenName, options = {}) {
  const { pushHistory = true, shopTab = null } = options;

  if (pushHistory && activeScreen && activeScreen !== screenName) {
    screenHistory.push({ screen: activeScreen, shopTab: activeShopTab });
  }

  hideAllMenuScreens();
  activeScreen = screenName;

  if (screenName === 'menu') {
    screenHistory = [];
    ui.mainMenuOverlay.classList.remove('hidden');
    refreshMenuUI();
    return;
  }

  if (screenName === 'shop') {
    const targetTab = shopTab || activeShopTab || 'skins';
    renderShopTab(targetTab);
    ui.shopModal.classList.remove('hidden');
    return;
  }

  if (screenName === 'worldMap') {
    renderWorldMapModal();
    ui.worldMapModal.classList.remove('hidden');
    return;
  }

  if (screenName === 'missions') {
    renderMissionsModal();
    ui.missionsModal.classList.remove('hidden');
    return;
  }

  if (screenName === 'achievements') {
    renderAchievementsModal();
    ui.achievementsModal.classList.remove('hidden');
    return;
  }

  if (screenName === 'settings') {
    const confirmBox = document.getElementById('resetConfirmBox');
    if (confirmBox) confirmBox.classList.add('hidden');
    refreshMenuUI();
    ui.settingsModal.classList.remove('hidden');
  }
}

function navigateBack() {
  if (screenHistory.length > 0) {
    const prev = screenHistory.pop();
    navigateToScreen(prev.screen, { pushHistory: false, shopTab: prev.shopTab });
  } else {
    navigateToScreen('menu', { pushHistory: false });
  }
}

let toastTimeout = null;
function showToast(msg, icon = '👻', isError = false) {
  if (!ui.toastText || !ui.toastIcon || !ui.toastBanner) return;
  ui.toastText.textContent = msg;
  ui.toastIcon.textContent = icon;
  const box = document.getElementById('toastContent');
  if (box) {
    box.className = isError
      ? 'px-6 py-2.5 rounded-full font-bold text-sm sm:text-base shadow-2xl border-2 bg-rose-950/95 border-rose-400 text-rose-200 flex items-center gap-2'
      : 'px-6 py-2.5 rounded-full font-bold text-sm sm:text-base shadow-2xl border-2 bg-slate-950/95 border-cyan-400 text-cyan-300 flex items-center gap-2';
  }
  ui.toastBanner.classList.remove('opacity-0', '-translate-y-4');
  ui.toastBanner.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    ui.toastBanner.classList.add('opacity-0', '-translate-y-4');
    ui.toastBanner.classList.remove('opacity-100', 'translate-y-0');
  }, 2400);
}

function refreshMenuUI() {
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setText('menuCoinsDisplay', saveData.coins.toLocaleString());
  setText('shopCoinsDisplay', saveData.coins.toLocaleString());
  setText('menuBestDisplay', saveData.bestScore.toLocaleString());
  setText('menuTotalDistDisplay', `${Math.floor(saveData.totalDistance).toLocaleString()}m`);
  setText('menuWorldProgressBadge', `${saveData.unlockedWorlds.length} / ${WORLDS.length}`);

  const activeSkin = GHOST_SKINS[saveData.equippedSkin] || GHOST_SKINS.ghost_classic;
  setText('previewCharTitle', activeSkin.name);
  setText('previewSkinBadge', activeSkin.tag);
  setText('previewCharSkill', `Skill [K]: ${activeSkin.skillName}`);
  setText('previewCharUlt', `Ult [L]: ${activeSkin.ultName}`);

  const startWorld = WORLDS[(saveData.selectedStartWorld || 1) - 1] || WORLDS[0];
  setText('menuStartWorldLabel', startWorld.name);

  setText('btnMenuQuickSound', saveData.soundEnabled ? '🔊' : '🔇');
  const toggleBtn = document.getElementById('btnToggleSound');
  if (toggleBtn) {
    toggleBtn.textContent = saveData.soundEnabled ? 'SOUND: ON' : 'SOUND: OFF';
    toggleBtn.className = saveData.soundEnabled
      ? 'px-4 py-2 rounded-xl font-black text-sm bg-emerald-500 text-slate-950 transition cursor-pointer'
      : 'px-4 py-2 rounded-xl font-black text-sm bg-rose-600 text-white transition cursor-pointer';
  }

  const hasClaimable = DAILY_MISSION_TEMPLATES.some((m) => {
    const prog = saveData.dailyMissions.progress[m.id] || 0;
    return prog >= m.target && !saveData.dailyMissions.claimed[m.id];
  });
  const dot = document.getElementById('missionBadgeDot');
  if (dot) {
    if (hasClaimable) dot.classList.remove('hidden');
    else dot.classList.add('hidden');
  }
}

/**
 * ============================================================================
 * 6. SKIN SELECTION & SHOP TABS RENDERER
 * ============================================================================
 */
function renderShopTab(tabName) {
  activeShopTab = tabName;
  refreshMenuUI();

  const titleEl = document.getElementById('shopModalTitle');
  if (titleEl) {
    if (tabName === 'skins') titleEl.textContent = '👻 GHOST SKINS COLLECTION';
    else if (tabName === 'upgrades') titleEl.textContent = '⬆️ SPIRIT POWER UPGRADES';
    else titleEl.textContent = '🧪 SPECTRAL RELICS & ITEMS';
  }

  document.querySelectorAll('.shop-tab-btn').forEach((btn) => {
    const isCurrent = btn.getAttribute('data-shop-tab') === tabName;
    btn.className = isCurrent
      ? 'shop-tab-btn px-4 py-2 rounded-xl font-black text-xs uppercase bg-cyan-400 text-slate-950 cursor-pointer'
      : 'shop-tab-btn px-4 py-2 rounded-xl font-black text-xs uppercase bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer';
  });

  const container = document.getElementById('shopTabContent');
  if (!container) return;
  container.innerHTML = '';

  if (tabName === 'skins') {
    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';

    Object.values(GHOST_SKINS).forEach((skin) => {
      const isOwned = saveData.unlockedSkins.includes(skin.id);
      const isEquipped = saveData.equippedSkin === skin.id;
      const canAfford = saveData.coins >= skin.price;
      const canvasId = `shop_skin_${skin.id}`;

      let btnHtml = '';
      if (isEquipped) {
        btnHtml = `<button type="button" disabled class="w-full py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs uppercase">✔ EQUIPPED</button>`;
      } else if (isOwned) {
        btnHtml = `<button type="button" data-skin-action="equip" data-id="${skin.id}" class="w-full py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-xs uppercase cursor-pointer">SELECT SKIN</button>`;
      } else if (skin.unlockType === 'achievement') {
        const ach = ACHIEVEMENT_DEFS.find((a) => a.id === skin.reqAch);
        btnHtml = `<button type="button" disabled class="w-full py-2.5 rounded-xl bg-slate-800 border border-amber-500/40 text-amber-300 font-bold text-[11px]">🔒 Unlock via: ${ach ? ach.name : 'Achievement'}</button>`;
      } else {
        btnHtml = `<button type="button" ${!canAfford ? 'disabled' : ''} data-skin-action="buy" data-id="${skin.id}" class="w-full py-2.5 rounded-xl ${canAfford ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} font-black text-xs uppercase">
          🪙 BUY SKIN (${skin.price})
        </button>`;
      }

      const card = document.createElement('div');
      card.className = `rounded-2xl p-4 flex flex-col justify-between border-2 ${
        isEquipped ? 'bg-cyan-500/15 border-cyan-400' : !isOwned ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-900/90 border-slate-700'
      }`;

      card.innerHTML = `
        <div>
          <div class="flex justify-between items-center mb-2">
            <span class="px-2 py-0.5 rounded text-[10px] font-black bg-slate-800" style="color:${skin.primaryColor}">${skin.tag}</span>
            <span class="text-[10px] font-bold ${isOwned ? 'text-emerald-300' : 'text-amber-300'}">
              ${isOwned ? (isEquipped ? 'ACTIVE' : 'OWNED') : skin.unlockType === 'achievement' ? '🔒 LOCKED' : `🔒 ${skin.price} COINS`}
            </span>
          </div>
          <div class="relative w-full h-32 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center justify-center mb-2.5 overflow-hidden">
            <canvas id="${canvasId}" width="140" height="120" class="w-36 h-28 ${!isOwned ? 'opacity-65' : ''}"></canvas>
            ${!isOwned ? '<span class="absolute top-2 right-2 px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-[10px] font-black text-slate-300">🔒 LOCKED</span>' : ''}
          </div>
          <h3 class="font-pirate text-2xl text-white">${skin.name}</h3>
          <div class="text-[11px] font-bold text-rose-300 mb-1">Soul HP: ${skin.baseHp} • Power: ${skin.baseDmg}</div>
          <p class="text-xs text-slate-400 mb-2.5">${skin.desc}</p>
          <div class="text-[10px] bg-slate-950/75 p-2 rounded-lg border border-slate-800 mb-3 space-y-0.5">
            <div><span class="text-slate-400">Skill [K]:</span> <span style="color:${skin.primaryColor}" class="font-semibold">${skin.skillName}</span></div>
            <div><span class="text-slate-400">Ult [L]:</span> <span style="color:${skin.secondaryColor}" class="font-semibold">${skin.ultName}</span></div>
          </div>
        </div>
        <div>${btnHtml}</div>
      `;
      grid.appendChild(card);

      const c = card.querySelector(`#${canvasId}`);
      if (c) {
        drawGhostCharacter(c.getContext('2d'), skin.id, 'idle', 70, 108, 1.0, 0, false, false, null, true);
      }
    });
    container.appendChild(grid);

    grid.querySelectorAll('button[data-skin-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skinId = btn.getAttribute('data-id');
        const act = btn.getAttribute('data-skin-action');
        const skin = GHOST_SKINS[skinId];
        if (!skin) return;

        if (act === 'equip') {
          if (!saveData.unlockedSkins.includes(skinId)) {
            sfx.hurt();
            showToast('SKIN MASIH TERKUNCI!', '🔒', true);
            return;
          }
          saveData.equippedSkin = skinId;
          persistSaveData();
          refreshMenuUI();
          renderShopTab('skins');
          sfx.coin();
          showToast(`${skin.name} selected!`, '👻');
        } else if (act === 'buy' && !saveData.unlockedSkins.includes(skinId)) {
          if (saveData.coins >= skin.price) {
            saveData.coins -= skin.price;
            saveData.unlockedSkins.push(skinId);
            saveData.equippedSkin = skinId;
            persistSaveData();
            refreshMenuUI();
            renderShopTab('skins');
            sfx.powerup();
            showToast(`Unlocked & Equipped ${skin.name}!`, '✨');
          } else {
            sfx.hurt();
            showToast('NOT ENOUGH COINS!', '🪙', true);
          }
        }
      });
    });
  } else if (tabName === 'upgrades') {
    const upgState = saveData.upgrades;
    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';

    UPGRADE_DEFS.forEach((u) => {
      const curLvl = upgState[u.id] || 0;
      const isMax = curLvl >= u.maxLvl;
      const cost = u.baseCost + curLvl * u.stepCost;
      const canAfford = saveData.coins >= cost;

      const card = document.createElement('div');
      card.className = 'p-4 rounded-2xl bg-slate-900/90 border border-slate-700 flex flex-col justify-between gap-3';
      card.innerHTML = `
        <div>
          <div class="flex items-center justify-between mb-1">
            <span class="text-2xl">${u.icon}</span>
            <span class="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-xs font-black">
              LVL ${curLvl} / ${u.maxLvl}
            </span>
          </div>
          <h4 class="font-bold text-white text-base">${u.name}</h4>
          <div class="text-xs text-emerald-300 font-semibold mt-0.5">Bonus: ${u.perLvlText} per level</div>
          <div class="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800 mt-2.5">
            <div class="h-full bg-cyan-400" style="width: ${(curLvl / u.maxLvl) * 100}%"></div>
          </div>
        </div>
        <div>
          ${isMax
            ? `<button type="button" disabled class="w-full py-2 rounded-xl bg-emerald-600/30 border border-emerald-400/50 text-emerald-300 font-black text-xs">MAX LEVEL REACHED</button>`
            : `<button type="button" ${!canAfford ? 'disabled' : ''} data-upg-id="${u.id}" class="w-full py-2.5 rounded-xl ${canAfford ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} font-black text-xs uppercase">
                UPGRADE TO LVL ${curLvl + 1} (🪙 ${cost})
              </button>`
          }
        </div>
      `;
      grid.appendChild(card);
    });
    container.appendChild(grid);

    grid.querySelectorAll('button[data-upg-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uId = btn.getAttribute('data-upg-id');
        const def = UPGRADE_DEFS.find((d) => d.id === uId);
        const curLvl = saveData.upgrades[uId] || 0;
        if (!def || curLvl >= def.maxLvl) return;
        const cost = def.baseCost + curLvl * def.stepCost;
        if (saveData.coins >= cost) {
          saveData.coins -= cost;
          saveData.upgrades[uId] = curLvl + 1;
          persistSaveData();
          refreshMenuUI();
          renderShopTab('upgrades');
          sfx.powerup();
          showToast(`${def.name} upgraded to Lv.${curLvl + 1}!`, '⬆️');
        } else {
          sfx.hurt();
          showToast('NOT ENOUGH COINS!', '🪙', true);
        }
      });
    });
  } else if (tabName === 'items') {
    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-1 sm:grid-cols-3 gap-4';
    SHOP_ITEMS.forEach((it) => {
      const count = saveData.items[it.id] || 0;
      const canAfford = saveData.coins >= it.price;
      const card = document.createElement('div');
      card.className = 'p-4 rounded-2xl bg-slate-900/90 border border-slate-700 flex flex-col justify-between gap-3';
      card.innerHTML = `
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="text-3xl">${it.icon}</span>
            <span class="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/50 text-purple-200 text-xs font-black">OWNED: ${count}</span>
          </div>
          <h4 class="font-bold text-white text-base">${it.name}</h4>
          <p class="text-xs text-slate-400 mt-1">${it.desc}</p>
        </div>
        <button type="button" ${!canAfford ? 'disabled' : ''} data-item-buy="${it.id}" class="w-full py-2.5 rounded-xl ${canAfford ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} font-black text-xs uppercase">
          🪙 BUY ITEM (${it.price})
        </button>
      `;
      grid.appendChild(card);
    });
    container.appendChild(grid);

    grid.querySelectorAll('button[data-item-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-item-buy');
        const def = SHOP_ITEMS.find((i) => i.id === itemId);
        if (!def) return;
        if (saveData.coins >= def.price) {
          saveData.coins -= def.price;
          saveData.items[itemId] = (saveData.items[itemId] || 0) + 1;
          persistSaveData();
          refreshMenuUI();
          renderShopTab('items');
          sfx.coin();
          showToast(`Purchased ${def.name}!`, def.icon);
        } else {
          sfx.hurt();
          showToast('NOT ENOUGH COINS!', '🪙', true);
        }
      });
    });
  }
}

/**
 * ============================================================================
 * 7. REALM MAP, DAILY QUESTS & ACHIEVEMENTS MODAL RENDERERS
 * ============================================================================
 */
function renderWorldMapModal() {
  const grid = document.getElementById('worldMapGrid');
  if (!grid) return;
  grid.innerHTML = '';

  WORLDS.forEach((w) => {
    const isUnlocked = saveData.unlockedWorlds.includes(w.id);
    const isSelected = saveData.selectedStartWorld === w.id;
    const bossDefeated = saveData.defeatedBosses.includes(w.id);
    const thumbId = `world_thumb_${w.id}`;

    const card = document.createElement('div');
    card.className = `rounded-2xl p-4 border-2 flex flex-col justify-between ${
      isSelected ? 'bg-cyan-500/15 border-cyan-400' : isUnlocked ? 'bg-slate-900/90 border-slate-700' : 'bg-slate-950/90 border-slate-800 opacity-75'
    }`;

    card.innerHTML = `
      <div>
        <div class="flex justify-between items-center mb-2">
          <span class="text-xs font-black text-amber-300">${w.difficulty}</span>
          <span class="px-2 py-0.5 rounded text-[10px] font-black ${isUnlocked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}">
            ${isUnlocked ? 'UNLOCKED' : `REACH ${w.startDist}m`}
          </span>
        </div>
        <div class="w-full h-24 rounded-xl overflow-hidden border border-slate-700 mb-2.5 relative">
          <canvas id="${thumbId}" width="260" height="110" class="w-full h-full"></canvas>
          ${bossDefeated ? '<span class="absolute top-1.5 right-1.5 px-2 py-0.5 rounded bg-purple-600 text-white text-[10px] font-black">💀 CLEARED</span>' : ''}
        </div>
        <h3 class="font-pirate text-2xl text-white">${w.name}</h3>
        <div class="text-[11px] font-semibold text-cyan-300 mb-1">${w.weatherLabel} • Boss: ${w.miniBossName}</div>
        <p class="text-xs text-slate-400 mb-3">${w.desc}</p>
      </div>
      <div>
        ${isUnlocked
          ? `<button type="button" data-select-world="${w.id}" class="w-full py-2.5 rounded-xl ${isSelected ? 'bg-cyan-400 text-slate-950' : 'bg-purple-500 hover:bg-purple-400 text-white'} font-black text-xs uppercase cursor-pointer">
              ${isSelected ? '✔ SELECTED START REALM' : '👻 HAUNT THIS REALM'}
            </button>`
          : `<button type="button" disabled class="w-full py-2.5 rounded-xl bg-slate-800 text-slate-500 font-black text-xs uppercase">🔒 LOCKED</button>`
        }
      </div>
    `;
    grid.appendChild(card);

    const c = card.querySelector(`#${thumbId}`);
    if (c) {
      const tctx = c.getContext('2d');
      const bgImg = assets.getSprite(`bg_${w.id}`);
      if (bgImg) {
        tctx.drawImage(bgImg, 0, 0, 260, 110);
      } else {
        const g = tctx.createLinearGradient(0, 0, 0, 110);
        g.addColorStop(0, w.skyTop);
        g.addColorStop(1, w.skyBottom);
        tctx.fillStyle = g;
        tctx.fillRect(0, 0, 260, 110);
        tctx.fillStyle = w.groundTop;
        tctx.fillRect(0, 90, 260, 20);
      }
    }
  });

  grid.querySelectorAll('button[data-select-world]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wId = Number(btn.getAttribute('data-select-world'));
      saveData.selectedStartWorld = wId;
      persistSaveData();
      refreshMenuUI();
      renderWorldMapModal();
      sfx.coin();
      showToast(`Starting realm set to ${WORLDS[wId - 1].name}!`, '🗺️');
    });
  });
}

function renderMissionsModal() {
  const list = document.getElementById('missionsList');
  if (!list) return;
  list.innerHTML = '';

  DAILY_MISSION_TEMPLATES.forEach((m) => {
    const cur = Math.min(m.target, Math.floor(saveData.dailyMissions.progress[m.id] || 0));
    const isDone = cur >= m.target;
    const isClaimed = Boolean(saveData.dailyMissions.claimed[m.id]);
    const pct = Math.min(100, (cur / m.target) * 100);

    const row = document.createElement('div');
    row.className = `p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
      isClaimed ? 'bg-slate-950/60 border-slate-800 opacity-65' : isDone ? 'bg-cyan-500/15 border-cyan-400' : 'bg-slate-900/90 border-slate-700'
    }`;

    row.innerHTML = `
      <div class="flex-1 min-w-[200px]">
        <div class="flex items-center gap-2">
          <h4 class="font-bold text-white text-sm sm:text-base">${m.title}</h4>
          <span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-xs font-black">+${m.rewardCoins} 🪙</span>
        </div>
        <p class="text-xs text-slate-400">${m.desc}</p>
        <div class="mt-2 flex items-center gap-2">
          <div class="flex-1 h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div class="h-full bg-gradient-to-r from-cyan-400 to-purple-500" style="width: ${pct}%"></div>
          </div>
          <span class="text-xs font-mono font-bold text-slate-200">${cur} / ${m.target}</span>
        </div>
      </div>
      <div>
        ${isClaimed
          ? `<button type="button" disabled class="px-4 py-2 rounded-xl bg-slate-800 text-emerald-400 font-black text-xs">✔ CLAIMED</button>`
          : isDone
            ? `<button type="button" data-claim-mission="${m.id}" class="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer">CLAIM REWARD</button>`
            : `<button type="button" disabled class="px-4 py-2 rounded-xl bg-slate-800 text-slate-400 font-bold text-xs">IN PROGRESS</button>`
        }
      </div>
    `;
    list.appendChild(row);
  });

  list.querySelectorAll('button[data-claim-mission]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mId = btn.getAttribute('data-claim-mission');
      const m = DAILY_MISSION_TEMPLATES.find((x) => x.id === mId);
      if (!m || saveData.dailyMissions.claimed[mId]) return;
      if ((saveData.dailyMissions.progress[mId] || 0) >= m.target) {
        saveData.dailyMissions.claimed[mId] = true;
        saveData.coins += m.rewardCoins;
        persistSaveData();
        refreshMenuUI();
        renderMissionsModal();
        sfx.powerup();
        showToast(`Quest Reward Claimed: +${m.rewardCoins} Soul Coins!`, '🎉');
      }
    });
  });
}

function renderAchievementsModal() {
  const grid = document.getElementById('achievementsGrid');
  if (!grid) return;
  grid.innerHTML = '';

  ACHIEVEMENT_DEFS.forEach((ach) => {
    const unlocked = saveData.unlockedAchievements.includes(ach.id);
    const cur = Math.min(ach.target, Math.floor(saveData.stats[ach.statKey] || 0));
    const pct = Math.min(100, (cur / ach.target) * 100);

    const card = document.createElement('div');
    card.className = `p-4 rounded-2xl border-2 flex items-start gap-3 ${
      unlocked ? 'bg-cyan-500/15 border-cyan-400' : 'bg-slate-900/90 border-slate-700'
    }`;

    card.innerHTML = `
      <div class="text-3xl p-2 rounded-xl bg-slate-950 border border-slate-800">${ach.icon}</div>
      <div class="flex-1">
        <div class="flex items-center justify-between gap-2">
          <h4 class="font-bold text-white text-sm">${ach.name}</h4>
          <span class="px-2 py-0.5 rounded text-[10px] font-black ${unlocked ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}">
            ${unlocked ? 'UNLOCKED' : `${cur}/${ach.target}`}
          </span>
        </div>
        <p class="text-xs text-slate-400 mt-0.5">${ach.desc}</p>
        <div class="text-[11px] font-bold text-amber-300 mt-1">
          Reward: +${ach.rewardCoins} 🪙 ${ach.unlockSkin ? `• Ghost Skin: ${GHOST_SKINS[ach.unlockSkin].name}` : ''}
        </div>
        <div class="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800 mt-2">
          <div class="h-full ${unlocked ? 'bg-emerald-400' : 'bg-cyan-400'}" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

/**
 * ============================================================================
 * 8. GHOST CHARACTER RENDERER
 * ============================================================================
 */
function resolveGhostPoseSprite(skinId, state, animTime, isMenuIdle = false) {
  let poseNum = 1;
  if (isMenuIdle) {
    const idleCycle = [1, 2, 1, 3];
    poseNum = idleCycle[Math.floor(animTime * 2.4) % idleCycle.length];
  } else if (state === 'skill' || state === 'hurt') {
    poseNum = 6;
  } else if (state === 'attack') {
    poseNum = 5;
  } else if (state === 'jump') {
    poseNum = 4;
  } else {
    const cycle = [1, 2, 3, 2];
    poseNum = cycle[Math.floor(animTime * 8) % cycle.length];
  }

  return assets.getSprite(`skin_${skinId}_pose${poseNum}`)
    || assets.getSprite(`skin_${skinId}_pose1`);
}

function drawGhostCharacter(ctx, skinId, state, x, groundY, scale = 1, animTime = 0, hasShield = false, isInvincible = false, relicId = null, isMenuIdle = false) {
  if (!ctx) return;
  const skin = GHOST_SKINS[skinId] || GHOST_SKINS.ghost_classic;
  ctx.save();
  ctx.translate(x, groundY);

  const floatWave = isMenuIdle ? Math.sin(animTime * 2.6) : Math.sin(animTime * 5.2);
  const baseHoverHeight = (isMenuIdle ? 14 : 8) * scale;
  const floatOffsetY = (state === 'jump' && !isMenuIdle)
    ? -baseHoverHeight
    : -baseHoverHeight + floatWave * (isMenuIdle ? 5.0 : 5.5) * scale;
  const floatSwayX = isMenuIdle ? 0 : Math.cos(animTime * 2.6) * 2.0 * scale;

  const shadowScale = 1 - (Math.abs(floatOffsetY) / (36 * scale)) * 0.2;
  ctx.fillStyle = 'rgba(7, 5, 20, 0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 28 * scale * shadowScale, 7 * scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(floatSwayX, floatOffsetY);

  // Spectral Aura mengikuti warna skin
  if (isInvincible || skin.id === 'ghost_ice') {
    const pulse = isMenuIdle ? 1.0 : (1 + Math.sin(animTime * 12) * 0.12);
    const grad = ctx.createRadialGradient(0, -45 * scale, 8, 0, -45 * scale, 76 * scale * pulse);
    grad.addColorStop(0, skin.glowColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -45 * scale, 76 * scale * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!isMenuIdle && relicId && SPECTRAL_RELICS[relicId]) {
    ctx.strokeStyle = SPECTRAL_RELICS[relicId].color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, -45 * scale, 52 * scale, animTime * 4, animTime * 4 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  ctx.globalAlpha = isMenuIdle ? 0.18 : (0.24 + Math.sin(animTime * 8) * 0.08);
  ctx.fillStyle = skin.primaryColor;
  ctx.beginPath();
  ctx.ellipse((isMenuIdle ? 0 : -14) * scale, -40 * scale, 24 * scale, 18 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const spriteImg = resolveGhostPoseSprite(skin.id, state, animTime, isMenuIdle);
  if (spriteImg) {
    const targetHeight = 94 * scale;
    const targetWidth = targetHeight * (spriteImg.naturalWidth / spriteImg.naturalHeight);
    ctx.drawImage(spriteImg, -targetWidth / 2, -targetHeight, targetWidth, targetHeight);
  } else {
    ctx.scale(scale, scale);
    const tilt = isMenuIdle ? 0 : (state === 'forward' ? 0.16 : state === 'backward' ? -0.14 : (state === 'attack' || state === 'skill') ? 0.22 : 0.05);
    ctx.rotate(tilt);

    if (!isMenuIdle && state === 'hurt' && Math.floor(animTime * 20) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    if (skin.cloakColor) {
      const capeWave = Math.sin(animTime * (isMenuIdle ? 3 : 10)) * 4;
      ctx.fillStyle = skin.cloakColor;
      ctx.beginPath();
      ctx.moveTo(-8, -58);
      ctx.quadraticCurveTo(-36, -44 + capeWave, -46, -22 - capeWave);
      ctx.quadraticCurveTo(-24, -16, -4, -28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const tailWave = Math.sin(animTime * (isMenuIdle ? 3.2 : 11)) * 4.5;
    ctx.fillStyle = skin.id === 'ghost_ice' ? '#bae6fd' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -50, 26, Math.PI, 0, false);
    ctx.quadraticCurveTo(27, -24, 19, -12 + tailWave * 0.4);
    ctx.quadraticCurveTo(6, -18, -4, -8 - tailWave * 0.5);
    ctx.quadraticCurveTo(-18, -16, -30, -10 + tailWave);
    ctx.quadraticCurveTo(-26, -30, -26, -50);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = skin.eyeColor;
    ctx.beginPath();
    ctx.ellipse(4, -50, 4.0, 6.5, -0.15, 0, Math.PI * 2);
    ctx.ellipse(16, -50, 3.8, 6.2, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hasShield) {
    const shieldImg = assets.getSprite('fx_shield');
    if (shieldImg) {
      ctx.drawImage(shieldImg, -66 * scale, -108 * scale, 132 * scale, 120 * scale);
    } else {
      ctx.strokeStyle = skin.primaryColor;
      ctx.fillStyle = skin.glowColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -46 * scale, 58 * scale + Math.sin(animTime * 10) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * ============================================================================
 * 9. CORE GAME ENGINE (COMBAT STYLES, BALANCED BOSS DAMAGE & HITBOXES)
 * ============================================================================
 */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const previewCanvas = document.getElementById('previewCanvas');
const previewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;

function resizeCanvas() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const GAME_STATE = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  REVIVE_PROMPT: 'REVIVE_PROMPT',
  GAMEOVER: 'GAMEOVER',
  VICTORY: 'VICTORY'
};

let currentState = GAME_STATE.MENU;
let lastTimestamp = 0;
let gameTime = 0;
let menuIdleTime = 0;

let score = 0;
let distance = 0;
let runCoins = 0;
let currentWorldIdx = 0;
let prevWorldIdx = 0;
let worldTransitionAlpha = 0;
let baseScrollSpeed = 340;
let currentScrollSpeed = 340;
let bgScrollX = 0;
let screenShake = 0;
let revivesUsedThisRun = 0;

const keys = { left: false, right: false };

const player = {
  x: 160,
  y: 0,
  vy: 0,
  hp: 115,
  maxHp: 115,
  jumpsUsed: 0,
  maxJumps: 2,
  state: 'run',
  stateTimer: 0,
  invulnTimer: 0,
  skillCooldownTimer: 0,
  ultimateEnergy: 0,
  dashCooldownTimer: 0,
  dashActiveTimer: 0,
  shieldTimer: 0,
  invincibleTimer: 0,
  speedPowerupTimer: 0,
  magnetTimer: 0,
  devilFruit: null,
  devilFruitTimer: 0,
  goroBoltTimer: 0
};

let enemies = [];
let obstacles = [];
let coins = [];
let powerups = [];
let chests = [];
let projectiles = [];
let particles = [];
let afterimages = [];
let floatingTexts = [];
let weatherParticles = [];
let ultimateSequence = null;
let ultimateFlash = { alpha: 0, color: '#38bdf8' };

let enemySpawnTimer = 1.6;
let obstacleSpawnTimer = 2.4;
let coinSpawnTimer = 1.0;
let powerupSpawnTimer = 6.5;
let chestSpawnTimer = 11.0;
let eventTriggerTimer = 18.0;

let activeEvent = null;

const boss = {
  active: false,
  worldId: 1,
  isMiniBoss: false,
  defeated: false,
  entering: false,
  name: 'Penyihir Es',
  x: 0,
  y: 0,
  hp: 1250,
  maxHp: 1250,
  state: 'idle',
  stateTimer: 0,
  attackTimer: 2.2,
  patternIndex: 0
};
let miniBossSpawnedForWorld = {};

function getGroundY() {
  return Math.round(canvas.height - Math.max(84, canvas.height * 0.13));
}

function initWeatherParticles() {
  weatherParticles = [];
  for (let i = 0; i < 65; i++) {
    weatherParticles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      speed: 240 + Math.random() * 340,
      len: 8 + Math.random() * 12
    });
  }
}
initWeatherParticles();

function resetGameSession() {
  const stats = getActiveSkinComputedStats();
  const skinDef = stats.skin;
  const startWIdx = Math.max(0, (saveData.selectedStartWorld || 1) - 1);

  score = 0;
  distance = WORLDS[startWIdx].startDist;
  runCoins = 0;
  currentWorldIdx = startWIdx;
  prevWorldIdx = startWIdx;
  worldTransitionAlpha = 0;
  baseScrollSpeed = 340 * skinDef.speedBonus;
  currentScrollSpeed = baseScrollSpeed;
  bgScrollX = 0;
  screenShake = 0;
  revivesUsedThisRun = 0;
  miniBossSpawnedForWorld = {};
  activeEvent = null;
  ultimateSequence = null;
  ultimateFlash = { alpha: 0, color: skinDef.primaryColor };

  player.x = Math.min(190, canvas.width * 0.21);
  player.y = getGroundY();
  player.vy = 0;
  player.maxHp = stats.maxHp;
  player.hp = stats.maxHp;
  player.jumpsUsed = 0;
  player.state = 'run';
  player.stateTimer = 0;
  player.invulnTimer = 0;
  player.skillCooldownTimer = 0;
  player.ultimateEnergy = 0;
  player.dashCooldownTimer = 0;
  player.dashActiveTimer = 0;
  player.shieldTimer = 0;
  player.invincibleTimer = 0;
  player.speedPowerupTimer = 0;
  player.magnetTimer = 0;
  player.devilFruit = null;
  player.devilFruitTimer = 0;
  player.goroBoltTimer = 0;

  if ((saveData.items.ultPotion || 0) > 0) {
    saveData.items.ultPotion -= 1;
    player.ultimateEnergy = 50;
    showToast('Ectoplasm Elixir Activated: +50% Ultimate!', '🧪');
  }
  if ((saveData.items.magnetCharm || 0) > 0) {
    saveData.items.magnetCharm -= 1;
    player.magnetTimer = 15.0;
    showToast('Cursed Coin Magnet Activated (15s)!', '🧲');
  }

  enemies = [];
  obstacles = [];
  coins = [];
  powerups = [];
  chests = [];
  projectiles = [];
  particles = [];
  afterimages = [];
  floatingTexts = [];

  enemySpawnTimer = 1.4;
  obstacleSpawnTimer = 2.4;
  coinSpawnTimer = 0.8;
  powerupSpawnTimer = 5.5;
  chestSpawnTimer = 10.0;
  eventTriggerTimer = 16.0;

  boss.active = false;
  boss.defeated = false;
  boss.entering = false;

  if (startWIdx === WORLDS.length - 1) {
    const w6 = WORLDS[startWIdx];
    spawnWorldBoss(false, w6.miniBossName, COMBAT_BALANCE_CONFIG.worldBossHpByWorld[w6.id], w6.id);
  }

  const eventBanner = document.getElementById('eventHudBanner');
  if (eventBanner) eventBanner.classList.add('hidden');
  const bossContainer = document.getElementById('bossHudContainer');
  if (!boss.active && bossContainer) bossContainer.classList.add('hidden');
  updateHUD(1.0);
}

function startGame() {
  sfx.initContext();
  incrementProgressStat('runsPlayed', 1);
  persistSaveData();
  resetGameSession();

  currentState = GAME_STATE.PLAYING;
  activeScreen = 'game';
  screenHistory = [];
  keys.left = false;
  keys.right = false;

  hideAllMenuScreens();
  ui.pauseOverlay.classList.add('hidden');
  ui.reviveModal.classList.add('hidden');
  ui.endGameModal.classList.add('hidden');
  ui.hudOverlay.classList.remove('hidden');
}

function spawnWorldBoss(isMiniBoss, name, maxHp, worldId = 1) {
  boss.active = true;
  boss.worldId = worldId;
  boss.isMiniBoss = isMiniBoss;
  boss.defeated = false;
  boss.entering = true;
  boss.name = name;
  boss.x = canvas.width + 160;
  boss.y = getGroundY();
  boss.hp = maxHp;
  boss.maxHp = maxHp;
  boss.state = 'idle';
  boss.attackTimer = 2.0;

  activeEvent = null;
  document.getElementById('eventHudBanner').classList.add('hidden');
  document.getElementById('bossHudName').textContent = isMiniBoss ? `⚠️ REALM GUARDIAN: ${name.toUpperCase()}` : `💀 ${name.toUpperCase()} – FINAL OVERLORD`;
  document.getElementById('bossHudContainer').classList.remove('hidden');
  sfx.bossRoar();
  screenShake = 15;
  showToast(isMiniBoss ? `GUARDIAN APPEARED: ${name}!` : `FINAL BOSS: ${name} AWAKENS!`, '💀', true);
}

function addUltimateEnergy(baseAmount) {
  const stats = getActiveSkinComputedStats();
  player.ultimateEnergy = Math.min(100, player.ultimateEnergy + baseAmount * stats.ultGainMult);
}

function triggerJump() {
  if (currentState !== GAME_STATE.PLAYING) return;
  const skinDef = getActiveSkinComputedStats().skin;
  if (player.jumpsUsed < player.maxJumps) {
    const isDouble = player.jumpsUsed === 1;
    player.vy = isDouble ? -690 : -770;
    player.jumpsUsed++;
    player.state = 'jump';
    sfx.jump();
    spawnParticles(player.x, player.y, isDouble ? skinDef.primaryColor : skinDef.secondaryColor, isDouble ? 14 : 8);
    if (isDouble) addFloatingText(player.x, player.y - 80, 'AIR FLOAT!', skinDef.primaryColor);
  }
}

function triggerDash() {
  if (currentState !== GAME_STATE.PLAYING) return;
  if (player.dashCooldownTimer > 0) return;
  const skinDef = getActiveSkinComputedStats().skin;
  player.dashCooldownTimer = 2.2;
  player.dashActiveTimer = 0.28;
  player.invulnTimer = Math.max(player.invulnTimer, 0.35);
  sfx.dash();
  spawnParticles(player.x, player.y - 45, skinDef.primaryColor, 14);
  addFloatingText(player.x, player.y - 90, 'PHASE SHIFT!', skinDef.primaryColor);
}

/**
 * SERANGAN BIASA [J]: Warna proyektil, inti cahaya & partikel 100% mengikuti warna skin
 */
function triggerNormalAttack() {
  if (currentState !== GAME_STATE.PLAYING) return;
  if (player.state === 'attack' || player.state === 'skill') return;

  const stats = getActiveSkinComputedStats();
  const skinDef = stats.skin;
  const relic = player.devilFruit;

  player.state = 'attack';
  player.stateTimer = 0.26;
  sfx.attack();

  const dmg = Math.round(
    skinDef.baseDmg *
    COMBAT_BALANCE_CONFIG.normalAttackMult *
    stats.damageMult *
    (relic === 'hellfire' ? 1.35 : 1.0)
  );
  const radius = relic === 'wisp' ? 42 : 26;
  const speed = relic === 'wisp' ? 920 : 840;

  // Warna mengikuti skin aktif (kecuali jika Relic aktif mengubah elemen)
  const attackColor = relic === 'hellfire'
    ? '#f97316'
    : relic === 'void'
      ? '#38bdf8'
      : skinDef.primaryColor;
  const coreColor = relic ? '#fef08a' : skinDef.secondaryColor;

  projectiles.push({
    fromPlayer: true,
    attackCategory: 'normal',
    skinId: skinDef.id,
    type: `${skinDef.id}_attack`,
    x: player.x + 42,
    y: player.y - 52,
    vx: speed,
    vy: 0,
    radius,
    damage: dmg,
    piercing: relic === 'void',
    life: relic === 'wisp' ? 0.65 : 0.48,
    color: attackColor,
    coreColor
  });
}

/**
 * SKILL KHUSUS [K]: Animasi & pola serangan berbeda untuk tiap skin + warna sesuai skin
 */
function triggerSpecialSkill() {
  if (currentState !== GAME_STATE.PLAYING) return;
  if (player.skillCooldownTimer > 0) {
    showToast(`Skill recharging (${player.skillCooldownTimer.toFixed(1)}s)`, '⏳');
    return;
  }

  const stats = getActiveSkinComputedStats();
  const skinDef = stats.skin;
  const primary = skinDef.primaryColor;
  const secondary = skinDef.secondaryColor;

  player.skillCooldownTimer = skinDef.skillCooldown * stats.cooldownMult;
  player.state = 'skill';
  player.stateTimer = 0.55;
  screenShake = 10;
  sfx.skill();
  incrementProgressStat('totalSkillsUsed', 1);
  addFloatingText(player.x, player.y - 110, `${skinDef.skillName}!`, primary);
  spawnParticles(player.x + 20, player.y - 50, primary, 18);

  const totalSkillDmg = Math.round(
    skinDef.baseDmg * COMBAT_BALANCE_CONFIG.skillTotalMult * stats.damageMult
  );
  const bossSkillCap = boss.active
    ? Math.max(25, Math.round(boss.maxHp * COMBAT_BALANCE_CONFIG.bossSkillSingleHitCapPct))
    : Infinity;

  if (skinDef.id === 'ghost_classic') {
    // 1. HANTU PUTIH (Biru): Rentetan proyektil ektoplasma bergelombang ke depan
    const count = 5;
    const perHit = Math.round(totalSkillDmg / count);
    const bossCapPerHit = Math.round(bossSkillCap / count);
    for (let i = 0; i < count; i++) {
      projectiles.push({
        fromPlayer: true,
        attackCategory: 'skill',
        skinId: skinDef.id,
        type: 'ectoplasm_volley',
        x: player.x + 36 + i * 24,
        y: player.y - 34 - (i % 3) * 24,
        vx: 950,
        vy: 0,
        waveAmp: 55,
        waveFreq: 12,
        wavePhase: i * 0.9,
        radius: 26,
        damage: perHit,
        bossMaxDamage: bossCapPerHit,
        life: 0.82,
        color: primary,
        coreColor: secondary
      });
    }
  } else if (skinDef.id === 'ghost_purple') {
    // 2. HANTU API UNGU (Ungu): Ledakan energi pilar ungu langsung di sekitar musuh/boss
    const targetX = boss.active ? boss.x : (enemies[0] ? enemies[0].x : player.x + 280);
    const groundY = getGroundY();
    const count = 3;
    const perHit = Math.round(totalSkillDmg / count);
    const bossCapPerHit = Math.round(bossSkillCap / count);
    for (let i = 0; i < count; i++) {
      projectiles.push({
        fromPlayer: true,
        attackCategory: 'skill',
        skinId: skinDef.id,
        type: 'energy_eruption',
        x: targetX - 55 + i * 55,
        y: groundY - 58,
        vx: 0,
        vy: 0,
        radius: 52,
        damage: perHit,
        bossMaxDamage: bossCapPerHit,
        piercing: true,
        hitCooldown: 0.25,
        life: 0.55,
        color: primary,
        coreColor: secondary
      });
    }
  } else if (skinDef.id === 'ghost_cat') {
    // 3. HANTU KUCING API MERAH (Merah): Tebasan gelombang sabit cakar merah cepat
    projectiles.push({
      fromPlayer: true,
      attackCategory: 'skill',
      skinId: skinDef.id,
      type: 'reaper_slash',
      x: player.x + 56,
      y: player.y - 56,
      vx: 1020,
      vy: 0,
      radius: 74,
      damage: totalSkillDmg,
      bossMaxDamage: bossSkillCap,
      piercing: true,
      hitCooldown: 0.35,
      life: 0.88,
      color: primary,
      coreColor: secondary
    });
  } else if (skinDef.id === 'ghost_clown') {
    // 4. HANTU BADUT (Pink/Magenta): Bola energi besar yang memantul & meledak di udara
    projectiles.push({
      fromPlayer: true,
      attackCategory: 'skill',
      skinId: skinDef.id,
      type: 'chaos_orb',
      x: player.x + 48,
      y: player.y - 68,
      vx: 720,
      vy: -240,
      gravity: 980,
      bounceFloor: getGroundY() - 28,
      radius: 44,
      damage: totalSkillDmg,
      bossMaxDamage: bossSkillCap,
      piercing: true,
      hitCooldown: 0.3,
      life: 1.05,
      color: primary,
      coreColor: secondary
    });
  } else if (skinDef.id === 'ghost_king') {
    // 5. HANTU RAJA (Emas): Gelombang energi mahkota kerajaan menyapu arena
    projectiles.push({
      fromPlayer: true,
      attackCategory: 'skill',
      skinId: skinDef.id,
      type: 'royal_shockwave',
      x: player.x + 62,
      y: getGroundY() - 56,
      vx: 880,
      vy: 0,
      radius: 82,
      damage: totalSkillDmg,
      bossMaxDamage: bossSkillCap,
      piercing: true,
      hitCooldown: 0.35,
      life: 0.92,
      color: primary,
      coreColor: secondary
    });
  } else if (skinDef.id === 'ghost_ice') {
    // 6. HANTU ES (Cyan Es): Serangan hujan kristal es dari atas layar
    const count = 4;
    const perHit = Math.round(totalSkillDmg / count);
    const bossCapPerHit = Math.round(bossSkillCap / count);
    const anchorX = boss.active ? boss.x - 130 : player.x + 140;
    for (let i = 0; i < count; i++) {
      projectiles.push({
        fromPlayer: true,
        attackCategory: 'skill',
        skinId: skinDef.id,
        type: 'frost_meteor',
        x: anchorX + i * 75,
        y: 30 - i * 35,
        vx: 90,
        vy: 820,
        radius: 40,
        damage: perHit,
        bossMaxDamage: bossCapPerHit,
        piercing: true,
        hitCooldown: 0.3,
        life: 0.95,
        color: primary,
        coreColor: secondary
      });
    }
  }
}

/**
 * ULTIMATE [L]: Animasi bertahap, unik per skin, durasi lebih panjang, warna skin, & damage boss seimbang
 */
function triggerUltimateSkill() {
  if (currentState !== GAME_STATE.PLAYING) return;
  if (player.ultimateEnergy < 100) {
    showToast(`Ultimate Energy at ${Math.floor(player.ultimateEnergy)}% (Needs 100%)!`, '⚡');
    return;
  }

  const stats = getActiveSkinComputedStats();
  const skinDef = stats.skin;
  const primary = skinDef.primaryColor;
  const secondary = skinDef.secondaryColor;

  player.ultimateEnergy = 0;
  player.state = 'skill';
  player.stateTimer = 0.85;
  player.invulnTimer = Math.max(player.invulnTimer, 1.8);
  screenShake = 22;
  sfx.ultimate();
  incrementProgressStat('ultimatesUsed', 1);

  // Kilatan aura singkat berwarna sesuai skin (tidak menutupi layar terlalu lama)
  ultimateFlash = { alpha: 0.34, color: primary };

  // Cut-in Banner dengan warna mengikuti skin
  const cutIn = document.getElementById('ultimateCutIn');
  const cutInSub = document.getElementById('ultimateCutInSub');
  const cutInTitle = document.getElementById('ultimateCutInTitle');
  const bar = document.getElementById('ultimateCutInBar');
  cutInSub.textContent = `${skinDef.name.toUpperCase()} • SPECTRAL AWAKENING`;
  cutInSub.style.color = secondary;
  cutInTitle.textContent = `${skinDef.ultName.toUpperCase()}!`;
  cutInTitle.style.color = primary;
  bar.style.borderColor = primary;
  cutIn.classList.remove('hidden');
  bar.classList.remove('cut-in-anim');
  void bar.offsetWidth;
  bar.classList.add('cut-in-anim');
  setTimeout(() => cutIn.classList.add('hidden'), 1450);

  // Hitung total damage Ultimate yang seimbang (maksimal 26% Max HP Boss agar tidak 1-hit kill)
  const rawTotalUltDmg = Math.round(
    skinDef.baseDmg * COMBAT_BALANCE_CONFIG.ultimateTotalMult * stats.damageMult
  );
  const bossUltCap = boss.active
    ? Math.max(60, Math.round(boss.maxHp * COMBAT_BALANCE_CONFIG.bossUltimateTotalCapPct))
    : Infinity;

  // Jalankan tahapan animasi Ultimate bertubi-tubi sesuai skin aktif
  ultimateSequence = {
    skinId: skinDef.id,
    primary,
    secondary,
    elapsed: 0,
    duration: 1.35,
    waveIndex: 0,
    totalWaves: 5,
    totalUltDmg: rawTotalUltDmg,
    bossUltCap,
    bossDamageDealtSoFar: 0
  };

  spawnParticles(player.x + 50, player.y - 60, primary, 34);
  spawnParticles(player.x + 50, player.y - 60, secondary, 20);
}

function executeUltimateWaveStep(seq) {
  const { skinId, primary, secondary, waveIndex, totalWaves, totalUltDmg, bossUltCap } = seq;
  const groundY = getGroundY();
  const perWaveDmg = Math.max(15, Math.round(totalUltDmg / totalWaves));
  const perWaveBossCap = boss.active ? Math.max(12, Math.round(bossUltCap / totalWaves)) : Infinity;

  screenShake = Math.max(screenShake, 12);

  if (skinId === 'ghost_classic') {
    // ULTIMATE HANTU PUTIH (Biru): Gelombang Energi Raksasa + 3 Bola Ektoplasma Bercahaya
    if (waveIndex === 0) {
      projectiles.push({
        fromPlayer: true,
        attackCategory: 'ultimate',
        ultSeq: seq,
        skinId,
        type: 'ultimate_wave',
        x: player.x + 65,
        y: groundY - 88,
        vx: 960,
        vy: 0,
        radius: 125,
        damage: perWaveDmg * 2,
        bossMaxDamage: perWaveBossCap * 2,
        piercing: true,
        hitCooldown: 0.4,
        life: 1.25,
        color: primary,
        coreColor: secondary
      });
    } else {
      for (let k = -1; k <= 1; k++) {
        projectiles.push({
          fromPlayer: true,
          attackCategory: 'ultimate',
          ultSeq: seq,
          skinId,
          type: 'ectoplasm_volley',
          x: player.x + 55,
          y: player.y - 58 + k * 28,
          vx: 1020,
          vy: k * 65,
          radius: 34,
          damage: Math.round(perWaveDmg * 0.45),
          bossMaxDamage: Math.round(perWaveBossCap * 0.45),
          piercing: true,
          hitCooldown: 0.35,
          life: 0.95,
          color: primary,
          coreColor: secondary
        });
      }
    }
  } else if (skinId === 'ghost_purple') {
    // ULTIMATE HANTU API UNGU (Ungu): Tembakan Berkas Energi Ungu Beruntun + Ledakan Void
    projectiles.push({
      fromPlayer: true,
      attackCategory: 'ultimate',
      ultSeq: seq,
      skinId,
      type: 'amethyst_beam_orb',
      x: player.x + 60,
      y: player.y - 54 - (waveIndex % 2) * 20,
      vx: 1120,
      vy: 0,
      radius: 56,
      damage: perWaveDmg,
      bossMaxDamage: perWaveBossCap,
      piercing: true,
      hitCooldown: 0.35,
      life: 0.95,
      color: primary,
      coreColor: secondary
    });
  } else if (skinId === 'ghost_cat') {
    // ULTIMATE HANTU KUCING API MERAH (Merah): Serangan Cakar Api Merah Bertubi-tubi + Ledakan Area
    const targetX = boss.active ? boss.x - 30 : player.x + 260;
    projectiles.push({
      fromPlayer: true,
      attackCategory: 'ultimate',
      ultSeq: seq,
      skinId,
      type: 'reaper_slash',
      x: player.x + 60,
      y: groundY - 50 - (waveIndex % 3) * 26,
      vx: 1080,
      vy: 0,
      radius: 88,
      damage: perWaveDmg,
      bossMaxDamage: perWaveBossCap,
      piercing: true,
      hitCooldown: 0.35,
      life: 0.9,
      color: primary,
      coreColor: secondary
    });
    spawnParticles(targetX, groundY - 70, primary, 14);
  } else if (skinId === 'ghost_clown') {
    // ULTIMATE HANTU BADUT (Pink/Magenta): Hujan 15 Proyektil Energi Karnaval dari Atas Layar
    const baseTargetX = boss.active ? boss.x - 160 : player.x + 150;
    for (let k = 0; k < 3; k++) {
      projectiles.push({
        fromPlayer: true,
        attackCategory: 'ultimate',
        ultSeq: seq,
        skinId,
        type: 'chaos_orb',
        x: baseTargetX + k * 95 + (waveIndex % 2) * 35,
        y: 25,
        vx: -40 + k * 25,
        vy: 760,
        radius: 42,
        damage: Math.round(perWaveDmg * 0.45),
        bossMaxDamage: Math.round(perWaveBossCap * 0.45),
        piercing: true,
        hitCooldown: 0.35,
        life: 0.95,
        color: primary,
        coreColor: secondary
      });
    }
  } else if (skinId === 'ghost_king') {
    // ULTIMATE HANTU RAJA (Emas): Pilar Cahaya Penghakiman Emas dari Langit + Gelombang Raja
    const strikeX = boss.active
      ? boss.x - 120 + waveIndex * 45
      : player.x + 150 + waveIndex * 90;
    projectiles.push({
      fromPlayer: true,
      attackCategory: 'ultimate',
      ultSeq: seq,
      skinId,
      type: 'royal_pillar',
      x: strikeX,
      y: groundY - 120,
      vx: 0,
      vy: 0,
      radius: 68,
      damage: perWaveDmg,
      bossMaxDamage: perWaveBossCap,
      piercing: true,
      hitCooldown: 0.4,
      life: 0.65,
      color: primary,
      coreColor: secondary
    });
    spawnParticles(strikeX, groundY - 40, primary, 18);
  } else if (skinId === 'ghost_ice') {
    // ULTIMATE HANTU ES (Cyan Es): Badai Tombak Es + Ledakan Pembeku Area Luas di Sekitar Boss
    const anchorX = boss.active ? boss.x - 140 : player.x + 160;
    for (let k = 0; k < 2; k++) {
      projectiles.push({
        fromPlayer: true,
        attackCategory: 'ultimate',
        ultSeq: seq,
        skinId,
        type: 'frost_meteor',
        x: anchorX + k * 110 + (waveIndex % 2) * 40,
        y: 20,
        vx: 60,
        vy: 860,
        radius: 46,
        damage: Math.round(perWaveDmg * 0.55),
        bossMaxDamage: Math.round(perWaveBossCap * 0.55),
        piercing: true,
        hitCooldown: 0.35,
        life: 0.95,
        color: primary,
        coreColor: secondary
      });
    }
    if (waveIndex === totalWaves - 1) {
      projectiles.push({
        fromPlayer: true,
        attackCategory: 'ultimate',
        ultSeq: seq,
        skinId,
        type: 'energy_eruption',
        x: boss.active ? boss.x : player.x + 300,
        y: groundY - 80,
        vx: 0,
        vy: 0,
        radius: 120,
        damage: perWaveDmg,
        bossMaxDamage: perWaveBossCap,
        piercing: true,
        hitCooldown: 0.45,
        life: 0.7,
        color: primary,
        coreColor: secondary
      });
    }
  }
}

function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 340,
      vy: (Math.random() - 0.8) * 300,
      size: 3.5 + Math.random() * 5.5,
      color,
      life: 0.35 + Math.random() * 0.32
    });
  }
}

function addFloatingText(x, y, text, color = '#38bdf8') {
  floatingTexts.push({ x, y, text, color, life: 1.0 });
}

function damagePlayer(amount) {
  if (player.invulnTimer > 0 || player.invincibleTimer > 0 || player.dashActiveTimer > 0) return;

  if (player.shieldTimer > 0) {
    player.shieldTimer = 0;
    player.invulnTimer = 1.0;
    sfx.powerup();
    spawnParticles(player.x, player.y - 48, '#38bdf8', 20);
    addFloatingText(player.x, player.y - 95, 'BARRIER BLOCKED!', '#38bdf8');
    return;
  }

  player.hp = Math.max(0, player.hp - amount);
  player.invulnTimer = 1.1;
  player.state = 'hurt';
  player.stateTimer = 0.35;
  screenShake = 12;
  sfx.hurt();
  spawnParticles(player.x, player.y - 48, '#ef4444', 16);
  addFloatingText(player.x, player.y - 90, `-${amount} HP`, '#ef4444');

  if (player.hp <= 0) {
    if (revivesUsedThisRun < 2) {
      promptRevive();
    } else {
      endGame(false);
    }
  }
}

function promptRevive() {
  currentState = GAME_STATE.REVIVE_PROMPT;
  ui.reviveModal.classList.remove('hidden');
  const remaining = 2 - revivesUsedThisRun;
  const coinCost = (revivesUsedThisRun + 1) * 100;
  const itemCount = saveData.items.reviveStone || 0;

  document.getElementById('reviveRemainingText').textContent = remaining;
  document.getElementById('reviveCoinCost').textContent = coinCost;
  document.getElementById('reviveCoinBal').textContent = (saveData.coins + runCoins).toLocaleString();

  const itemBtn = document.getElementById('btnReviveWithItem');
  if (itemCount > 0) {
    itemBtn.classList.remove('hidden');
    document.getElementById('reviveItemCount').textContent = itemCount;
  } else {
    itemBtn.classList.add('hidden');
  }
}

function executeRevive() {
  revivesUsedThisRun++;
  const stats = getActiveSkinComputedStats();
  player.hp = Math.round(player.maxHp * 0.6);
  player.shieldTimer = stats.shieldDuration;
  player.invulnTimer = 2.0;
  player.state = 'run';
  ui.reviveModal.classList.add('hidden');
  currentState = GAME_STATE.PLAYING;
  sfx.powerup();
  spawnParticles(player.x, player.y - 48, '#38bdf8', 28);
  addFloatingText(player.x, player.y - 95, 'SPIRIT RESURRECTED!', '#38bdf8');
}

function endGame(isVictory) {
  currentState = isVictory ? GAME_STATE.VICTORY : GAME_STATE.GAMEOVER;
  ui.hudOverlay.classList.add('hidden');
  ui.pauseOverlay.classList.add('hidden');
  ui.reviveModal.classList.add('hidden');
  ui.endGameModal.classList.remove('hidden');

  const finalScore = Math.floor(score);
  if (finalScore > saveData.bestScore) saveData.bestScore = finalScore;
  saveData.coins += runCoins;
  if (isVictory && !saveData.defeatedBosses.includes(WORLDS.length)) {
    saveData.defeatedBosses.push(WORLDS.length);
  }
  persistSaveData();
  refreshMenuUI();

  const card = document.getElementById('endGameCard');
  const badge = document.getElementById('endBadge');
  const title = document.getElementById('endTitle');
  const subtitle = document.getElementById('endSubtitle');
  const activeSkin = GHOST_SKINS[saveData.equippedSkin] || GHOST_SKINS.ghost_classic;

  if (isVictory) {
    sfx.victory();
    card.className = 'hud-glass rounded-3xl max-w-md w-full p-6 sm:p-8 text-center border-2 border-cyan-400 shadow-2xl space-y-5';
    badge.className = 'inline-block px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest bg-cyan-500/20 text-cyan-300 border border-cyan-400/50';
    badge.textContent = 'FROST REALM VANQUISHED';
    title.className = 'font-pirate text-5xl sm:text-6xl text-cyan-300 tracking-wider drop-shadow';
    title.textContent = 'VICTORY!';
    subtitle.textContent = `You conquered all Haunted Realms with ${activeSkin.name}!`;
  } else {
    card.className = 'hud-glass rounded-3xl max-w-md w-full p-6 sm:p-8 text-center border-2 border-rose-500 shadow-2xl space-y-5';
    badge.className = 'inline-block px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest bg-rose-500/20 text-rose-300 border border-rose-500/40';
    badge.textContent = 'RUN ENDED';
    title.className = 'font-pirate text-5xl sm:text-6xl text-rose-500 tracking-wider drop-shadow';
    title.textContent = 'GAME OVER';
    subtitle.textContent = 'Your ghost spirit faded into the night! Upgrade your powers or switch skins and haunt again!';
  }

  document.getElementById('endScore').textContent = finalScore.toLocaleString();
  document.getElementById('endBestScore').textContent = saveData.bestScore.toLocaleString();
  document.getElementById('endCoinsEarned').textContent = `+${runCoins}`;
}

/**
 * ============================================================================
 * 10. UPDATE LOOP
 * ============================================================================
 */
function triggerRandomEvent() {
  if (boss.active) return;
  const pool = [
    { id: 'coin_rain', title: 'SOUL COIN RAIN!', icon: '🪙', duration: 10 },
    { id: 'enemy_rush', title: 'PHANTOM HORDE RUSH!', icon: '👻', duration: 10 },
    { id: 'treasure_event', title: 'CURSED TREASURE APPEARED!', icon: '🧰', duration: 9 },
    { id: 'speed_challenge', title: 'MIDNIGHT WIND SURGE!', icon: '💨', duration: 9 },
    { id: 'double_coin', title: '2X DOUBLE SOUL COINS!', icon: '💰', duration: 12 },
    { id: 'bounty_enemy', title: 'GOLDEN WRAITH APPEARED!', icon: '👑', duration: 11 }
  ];
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  activeEvent = { ...chosen, timer: chosen.duration };
  sfx.powerup();
  showToast(`HAUNTED EVENT: ${chosen.title}`, chosen.icon);

  if (chosen.id === 'treasure_event') {
    chests.push({ x: canvas.width + 90, y: getGroundY(), isGolden: true, bounce: 0 });
  } else if (chosen.id === 'bounty_enemy') {
    const w = WORLDS[currentWorldIdx];
    enemies.push({
      x: canvas.width + 100,
      y: getGroundY(),
      hp: 150 + currentWorldIdx * 40,
      maxHp: 150 + currentWorldIdx * 40,
      type: w.enemyType,
      isBounty: true,
      vx: currentScrollSpeed * 0.9,
      hurtTimer: 0,
      shootTimer: 2.0
    });
  }
}

function openTreasureChest(chest) {
  sfx.chest();
  incrementProgressStat('chestsOpened', 1);
  spawnParticles(chest.x, chest.y - 32, chest.isGolden ? '#facc15' : '#38bdf8', 26);

  const stats = getActiveSkinComputedStats();
  const roll = Math.random();
  if (chest.isGolden || roll < 0.35) {
    const bonus = Math.round((chest.isGolden ? 80 : 40) * stats.coinMult);
    runCoins += bonus;
    incrementProgressStat('totalCoinsEarned', bonus);
    addFloatingText(chest.x, chest.y - 72, `TREASURE: +${bonus} 🪙!`, '#facc15');
  } else if (roll < 0.6) {
    const relicKeys = Object.keys(SPECTRAL_RELICS);
    const fKey = relicKeys[Math.floor(Math.random() * relicKeys.length)];
    player.devilFruit = fKey;
    player.devilFruitTimer = 12.0;
    addFloatingText(chest.x, chest.y - 72, `FOUND ${SPECTRAL_RELICS[fKey].name.toUpperCase()}!`, '#c084fc');
  } else if (roll < 0.85) {
    addUltimateEnergy(50);
    player.shieldTimer = stats.shieldDuration;
    addFloatingText(chest.x, chest.y - 72, 'BARRIER + 50% ULTIMATE!', '#38bdf8');
  } else {
    saveData.items.reviveStone = (saveData.items.reviveStone || 0) + 1;
    persistSaveData();
    addFloatingText(chest.x, chest.y - 72, 'SOUL LANTERN +1!', '#34d399');
  }
}

function isSpawnAreaClear(spawnX, minSpacing = 185) {
  for (const e of enemies) {
    if (Math.abs(e.x - spawnX) < minSpacing) return false;
  }
  for (const ob of obstacles) {
    if (Math.abs(ob.x - spawnX) < minSpacing) return false;
  }
  for (const ch of chests) {
    if (Math.abs(ch.x - spawnX) < minSpacing) return false;
  }
  return true;
}

function updateGame(dt) {
  gameTime += dt;
  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 35);
  if (ultimateFlash.alpha > 0) ultimateFlash.alpha = Math.max(0, ultimateFlash.alpha - dt * 0.65);

  const groundY = getGroundY();
  const charStats = getActiveSkinComputedStats();

  // Proses tahapan animasi Ultimate bertubi-tubi
  if (ultimateSequence) {
    ultimateSequence.elapsed += dt;
    const stepInterval = ultimateSequence.duration / ultimateSequence.totalWaves;
    const targetWave = Math.min(
      ultimateSequence.totalWaves,
      Math.floor(ultimateSequence.elapsed / stepInterval) + 1
    );
    while (ultimateSequence.waveIndex < targetWave) {
      executeUltimateWaveStep(ultimateSequence);
      ultimateSequence.waveIndex++;
    }
    if (ultimateSequence.elapsed >= ultimateSequence.duration) {
      ultimateSequence = null;
    }
  }

  let newWorldIdx = 0;
  for (let i = WORLDS.length - 1; i >= 0; i--) {
    if (distance >= WORLDS[i].startDist) {
      newWorldIdx = i;
      break;
    }
  }
  if (newWorldIdx !== currentWorldIdx) {
    prevWorldIdx = currentWorldIdx;
    currentWorldIdx = newWorldIdx;
    worldTransitionAlpha = 1.0;

    const worldId = WORLDS[currentWorldIdx].id;
    if (!saveData.unlockedWorlds.includes(worldId)) {
      saveData.unlockedWorlds.push(worldId);
      persistSaveData();
      checkAchievements();
    }
    showToast(`Entered ${WORLDS[currentWorldIdx].name}!`, '👻');

    if (currentWorldIdx === WORLDS.length - 1 && !boss.active && !boss.defeated) {
      const w6 = WORLDS[currentWorldIdx];
      spawnWorldBoss(false, w6.miniBossName, COMBAT_BALANCE_CONFIG.worldBossHpByWorld[w6.id], w6.id);
    }
  }
  if (worldTransitionAlpha > 0) {
    worldTransitionAlpha = Math.max(0, worldTransitionAlpha - dt * 0.75);
  }

  const curWorld = WORLDS[currentWorldIdx];
  const worldMidDist = (curWorld.startDist + curWorld.endDist) * 0.52;
  if (currentWorldIdx < WORLDS.length - 1 && !boss.active && !miniBossSpawnedForWorld[curWorld.id] && distance >= worldMidDist) {
    miniBossSpawnedForWorld[curWorld.id] = true;
    const bossMaxHp = COMBAT_BALANCE_CONFIG.worldBossHpByWorld[curWorld.id] || (540 + currentWorldIdx * 240);
    spawnWorldBoss(true, curWorld.miniBossName, bossMaxHp, curWorld.id);
  }

  const distBonus = Math.min(0.45, distance / 4500);
  let speedMultiplier = curWorld.speedMult + distBonus;
  if (player.speedPowerupTimer > 0) speedMultiplier *= 1.26;
  if (player.dashActiveTimer > 0) speedMultiplier *= 1.65;
  if (activeEvent && activeEvent.id === 'speed_challenge') speedMultiplier *= 1.25;
  speedMultiplier = Math.min(2.2, speedMultiplier);

  currentScrollSpeed = baseScrollSpeed * speedMultiplier;
  const effectiveScroll = boss.active ? currentScrollSpeed * 0.42 : currentScrollSpeed;

  const deltaDist = (effectiveScroll * dt) / 28;
  bgScrollX += effectiveScroll * dt;
  distance += deltaDist;
  score += (effectiveScroll * dt) * 0.12;
  saveData.totalDistance += deltaDist;
  incrementProgressStat('runDistanceAdded', deltaDist);

  if (player.skillCooldownTimer > 0) player.skillCooldownTimer = Math.max(0, player.skillCooldownTimer - dt);
  if (player.dashCooldownTimer > 0) player.dashCooldownTimer = Math.max(0, player.dashCooldownTimer - dt);
  if (player.dashActiveTimer > 0) {
    player.dashActiveTimer = Math.max(0, player.dashActiveTimer - dt);
    afterimages.push({ x: player.x, y: player.y, life: 0.22 });
  }
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (player.shieldTimer > 0) player.shieldTimer = Math.max(0, player.shieldTimer - dt);
  if (player.invincibleTimer > 0) player.invincibleTimer = Math.max(0, player.invincibleTimer - dt);
  if (player.speedPowerupTimer > 0) player.speedPowerupTimer = Math.max(0, player.speedPowerupTimer - dt);
  if (player.magnetTimer > 0) player.magnetTimer = Math.max(0, player.magnetTimer - dt);

  if (player.devilFruitTimer > 0) {
    player.devilFruitTimer = Math.max(0, player.devilFruitTimer - dt);
    if (player.devilFruit === 'storm') {
      player.goroBoltTimer -= dt;
      if (player.goroBoltTimer <= 0 && enemies.length > 0) {
        player.goroBoltTimer = 1.4;
        const target = enemies[0];
        projectiles.push({
          fromPlayer: true,
          attackCategory: 'normal',
          type: 'storm_lightning',
          x: target.x,
          y: target.y - 52,
          vx: 0,
          vy: 0,
          radius: 54,
          damage: 70,
          life: 0.25,
          color: '#facc15',
          coreColor: '#fef9c3'
        });
      }
    }
    if (player.devilFruitTimer <= 0) player.devilFruit = null;
  }

  if (activeEvent) {
    activeEvent.timer -= dt;
    const banner = document.getElementById('eventHudBanner');
    banner.classList.remove('hidden');
    document.getElementById('eventHudIcon').textContent = activeEvent.icon;
    document.getElementById('eventHudTitle').textContent = activeEvent.title;
    document.getElementById('eventHudTimer').textContent = `${Math.max(0, activeEvent.timer).toFixed(1)}s`;
    if (activeEvent.timer <= 0) {
      activeEvent = null;
      banner.classList.add('hidden');
    }
  } else if (!boss.active) {
    eventTriggerTimer -= dt;
    if (eventTriggerTimer <= 0) {
      eventTriggerTimer = 24.0 + Math.random() * 8.0;
      triggerRandomEvent();
    }
  }

  const moveSpeed = 350 * (player.dashActiveTimer > 0 ? 1.8 : 1.0);
  const minX = Math.max(70, canvas.width * 0.08);
  const maxX = boss.active ? canvas.width * 0.56 : canvas.width * 0.68;

  if (keys.left) {
    player.x = Math.max(minX, player.x - moveSpeed * dt);
    if (player.y >= groundY && player.state !== 'attack' && player.state !== 'skill') player.state = 'backward';
  } else if (keys.right) {
    player.x = Math.min(maxX, player.x + moveSpeed * dt);
    if (player.y >= groundY && player.state !== 'attack' && player.state !== 'skill') player.state = 'forward';
  } else if (player.y >= groundY && player.state !== 'attack' && player.state !== 'skill' && player.state !== 'hurt') {
    player.state = 'run';
  }

  player.vy += 1850 * dt;
  player.y += player.vy * dt;
  if (player.y >= groundY) {
    player.y = groundY;
    player.vy = 0;
    player.jumpsUsed = 0;
  }

  if (player.stateTimer > 0) {
    player.stateTimer -= dt;
    if (player.stateTimer <= 0 && player.y >= groundY) player.state = 'run';
  }

  // Spawn Musuh & Rintangan (Rintangan diperbesar sedikit secara proporsional: 80x88px)
  if (!boss.active) {
    enemySpawnTimer -= dt;
    if (enemySpawnTimer <= 0) {
      const spawnX = canvas.width + 80;
      if (isSpawnAreaClear(spawnX, 195)) {
        const isRush = activeEvent && activeEvent.id === 'enemy_rush';
        enemySpawnTimer = Math.max(1.25, (isRush ? 1.45 : 2.6 - currentWorldIdx * 0.18) / speedMultiplier);
        const maxHp = 45 + currentWorldIdx * 22;
        enemies.push({
          x: spawnX,
          y: groundY,
          hp: maxHp,
          maxHp,
          type: curWorld.enemyType,
          vx: effectiveScroll + 75 + currentWorldIdx * 18,
          hurtTimer: 0,
          shootTimer: 1.8 + Math.random() * 1.2
        });
      } else {
        enemySpawnTimer = 0.4;
      }
    }

    obstacleSpawnTimer -= dt;
    if (obstacleSpawnTimer <= 0) {
      const spawnX = canvas.width + 115;
      if (isSpawnAreaClear(spawnX, 210)) {
        obstacleSpawnTimer = Math.max(1.8, (3.25 - currentWorldIdx * 0.15) / speedMultiplier);
        const isAerial = currentWorldIdx >= 1 && Math.random() < 0.35;
        obstacles.push({
          x: spawnX,
          y: isAerial ? groundY - 122 : groundY,
          w: isAerial ? 82 : 80,
          h: isAerial ? 68 : 88,
          isAerial,
          variant: isAerial ? 2 : 1
        });
      } else {
        obstacleSpawnTimer = 0.45;
      }
    }
  }

  coinSpawnTimer -= dt;
  if (coinSpawnTimer <= 0) {
    const isCoinRain = activeEvent && activeEvent.id === 'coin_rain';
    coinSpawnTimer = isCoinRain ? 0.65 : 1.95 + Math.random() * 1.0;
    const arcCount = isCoinRain ? 6 : 4 + Math.floor(Math.random() * 3);
    const highArc = Math.random() < 0.52;
    for (let i = 0; i < arcCount; i++) {
      const arcOffset = highArc ? Math.sin((i / (arcCount - 1)) * Math.PI) * 105 : 0;
      coins.push({
        x: canvas.width + 60 + i * 46,
        y: groundY - 44 - arcOffset,
        radius: 20
      });
    }
  }

  powerupSpawnTimer -= dt;
  if (powerupSpawnTimer <= 0) {
    powerupSpawnTimer = 7.5 + Math.random() * 4.0;
    const roll = Math.random();
    if (roll < 0.32) {
      const rKeys = Object.keys(SPECTRAL_RELICS);
      const rId = rKeys[Math.floor(Math.random() * rKeys.length)];
      powerups.push({
        x: canvas.width + 70,
        y: groundY - 82 - Math.random() * 48,
        kind: 'spectral_relic',
        fruitId: rId,
        radius: 30
      });
    } else {
      const types = ['shield', 'invincible', 'speed', 'magnet', 'energy'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      powerups.push({
        x: canvas.width + 70,
        y: groundY - 78 - Math.random() * 48,
        kind: 'boost',
        type: chosen,
        radius: 28
      });
    }
  }

  chestSpawnTimer -= dt;
  if (chestSpawnTimer <= 0 && !boss.active) {
    const spawnX = canvas.width + 90;
    if (isSpawnAreaClear(spawnX, 185)) {
      chestSpawnTimer = 14.0 + Math.random() * 7.0;
      chests.push({
        x: spawnX,
        y: groundY,
        isGolden: Math.random() < 0.28,
        bounce: 0
      });
    } else {
      chestSpawnTimer = 0.5;
    }
  }

  // Update Projectiles & Seimbangkan Damage terhadap Boss
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.waveAmp) {
      p.y += Math.cos(gameTime * p.waveFreq + (p.wavePhase || 0)) * p.waveAmp * dt * 4;
    }
    if (p.gravity) {
      p.vy += p.gravity * dt;
      if (p.bounceFloor && p.y >= p.bounceFloor) {
        p.y = p.bounceFloor;
        p.vy = -Math.abs(p.vy) * 0.78;
        spawnParticles(p.x, p.y, p.color, 8);
      }
    }
    if (p.bossHitTimer > 0) p.bossHitTimer -= dt;
    p.life -= dt;

    if (p.fromPlayer) {
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        const enemyHitRadius = e.isBounty ? 60 : 48;
        const enemyCenterY = e.y - (e.isBounty ? 64 : 52);
        if (Math.hypot(p.x - e.x, p.y - enemyCenterY) < p.radius + enemyHitRadius) {
          e.hp -= p.damage;
          e.hurtTimer = 0.18;
          spawnParticles(e.x, enemyCenterY, p.color, 10);
          if (!p.piercing) p.life = 0;

          if (e.hp <= 0) {
            score += (e.isBounty ? 450 : 120) * (currentWorldIdx + 1);
            const rawReward = (e.isBounty ? 25 : 3 + currentWorldIdx * 2);
            const reward = Math.round(rawReward * charStats.coinMult);
            runCoins += reward;
            addUltimateEnergy(14);
            incrementProgressStat('totalEnemiesDefeated', 1);
            incrementProgressStat('totalCoinsEarned', reward);
            addFloatingText(e.x, e.y - 95, `+${reward} 🪙`, '#facc15');
            spawnParticles(e.x, enemyCenterY, p.color, 16);
            enemies.splice(j, 1);
          }
          break;
        }
      }

      // Collision ke Boss (Hitbox disesuaikan dengan ukuran boss yang lebih besar: radius 92)
      if (boss.active && !boss.defeated && p.life > 0 && !(p.bossHitTimer > 0)) {
        const bossCenterY = boss.y - (boss.isMiniBoss ? 96 : 112);
        const bossHitRadius = boss.isMiniBoss ? 88 : 98;
        if (Math.hypot(p.x - boss.x, p.y - bossCenterY) < p.radius + bossHitRadius) {
          let dealtDmg = p.damage;

          // Terapkan batas seimbang untuk Skill & Ultimate terhadap Boss
          if (typeof p.bossMaxDamage === 'number') {
            dealtDmg = Math.min(dealtDmg, p.bossMaxDamage);
          }
          if (p.ultSeq) {
            const remCap = Math.max(0, p.ultSeq.bossUltCap - p.ultSeq.bossDamageDealtSoFar);
            dealtDmg = Math.min(dealtDmg, remCap);
            p.ultSeq.bossDamageDealtSoFar += dealtDmg;
          }

          if (dealtDmg > 0) {
            boss.hp = Math.max(0, boss.hp - dealtDmg);
            boss.state = 'hurt';
            boss.stateTimer = 0.22;
            score += dealtDmg * 2;
            if (p.attackCategory !== 'ultimate') addUltimateEnergy(4.5);
            spawnParticles(boss.x - 24, bossCenterY, p.color, 15);
            addFloatingText(boss.x - 20, bossCenterY - 68, `-${dealtDmg}`, p.color);
          }

          if (!p.piercing) {
            p.life = 0;
          } else {
            p.bossHitTimer = p.hitCooldown || 0.35;
          }

          if (boss.hp <= 0) {
            boss.defeated = true;
            screenShake = 20;
            spawnParticles(boss.x, bossCenterY, charStats.skin.primaryColor, 48);

            if (!saveData.defeatedBosses.includes(boss.worldId)) {
              saveData.defeatedBosses.push(boss.worldId);
              persistSaveData();
            }

            if (boss.isMiniBoss) {
              boss.active = false;
              document.getElementById('bossHudContainer').classList.add('hidden');
              const reward = Math.round((45 + currentWorldIdx * 20) * charStats.coinMult);
              runCoins += reward;
              addUltimateEnergy(35);
              incrementProgressStat('miniBossDefeated', 1);
              incrementProgressStat('totalCoinsEarned', reward);
              showToast(`BANISHED ${boss.name}! +${reward} Soul Coins!`, '🏆');
            } else {
              score += 3000;
              runCoins += 150;
              player.state = 'victory';
              incrementProgressStat('overlordDefeated', 1);
              incrementProgressStat('totalCoinsEarned', 150);
              setTimeout(() => endGame(true), 1200);
            }
          }
        }
      }
    } else {
      if (Math.hypot(p.x - player.x, p.y - (player.y - 48)) < p.radius + 26) {
        damagePlayer(p.damage || 18);
        p.life = 0;
      }
    }

    if (p.life <= 0 || p.x > canvas.width + 260 || p.x < -260) {
      projectiles.splice(i, 1);
    }
  }

  // Update Enemies
  const enemySlowMult = player.devilFruit === 'frost' ? 0.5 : 1.0;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.y = groundY;
    e.x -= e.vx * enemySlowMult * dt;
    if (e.hurtTimer > 0) e.hurtTimer -= dt;

    if (currentWorldIdx >= 1) {
      e.shootTimer -= dt * enemySlowMult;
      if (e.shootTimer <= 0 && e.x > player.x + 170 && e.x < canvas.width - 40) {
        e.shootTimer = 2.7;
        projectiles.push({
          fromPlayer: false,
          type: 'enemy_shot',
          x: e.x - 28,
          y: e.y - 54,
          vx: -430 * enemySlowMult,
          vy: 0,
          radius: 13,
          damage: 14,
          life: 2.5,
          color: '#f43f5e'
        });
      }
    }

    const enemyCenterY = e.y - (e.isBounty ? 62 : 50);
    const contactDist = e.isBounty ? 64 : 54;
    if (Math.hypot(e.x - player.x, enemyCenterY - (player.y - 48)) < contactDist) {
      if (player.invincibleTimer > 0 || player.dashActiveTimer > 0) {
        score += 120;
        runCoins += 3;
        incrementProgressStat('totalEnemiesDefeated', 1);
        spawnParticles(e.x, enemyCenterY, charStats.skin.primaryColor, 14);
        enemies.splice(i, 1);
        continue;
      } else {
        damagePlayer(16 + currentWorldIdx * 3);
        enemies.splice(i, 1);
        continue;
      }
    }

    if (e.x < -120) enemies.splice(i, 1);
  }

  // Update Obstacles & Hitbox proporsional (80x88 darat / 82x68 udara)
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const ob = obstacles[i];
    ob.y = ob.isAerial ? groundY - 122 : groundY;
    ob.x -= effectiveScroll * dt;

    const px1 = player.x - 22, px2 = player.x + 22;
    const py1 = player.y - 84, py2 = player.y - 8;
    const ox1 = ob.x - ob.w * 0.42, ox2 = ob.x + ob.w * 0.42;
    const oy1 = ob.y - ob.h * 0.88, oy2 = ob.y - 4;

    if (px1 < ox2 && px2 > ox1 && py1 < oy2 && py2 > oy1) {
      if (player.invincibleTimer > 0 || player.dashActiveTimer > 0) {
        spawnParticles(ob.x, ob.y - ob.h * 0.45, charStats.skin.primaryColor, 14);
        obstacles.splice(i, 1);
        continue;
      } else {
        damagePlayer(20);
        obstacles.splice(i, 1);
        continue;
      }
    }
    if (ob.x < -120) obstacles.splice(i, 1);
  }

  // Update Coins
  const doubleCoinMult = (activeEvent && activeEvent.id === 'double_coin') ? 2 : 1;
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    c.x -= effectiveScroll * dt;

    if (player.magnetTimer > 0) {
      const distToP = Math.hypot(player.x - c.x, (player.y - 48) - c.y);
      if (distToP < 360) {
        c.x += ((player.x - c.x) / distToP) * 700 * dt;
        c.y += (((player.y - 48) - c.y) / distToP) * 700 * dt;
      }
    }

    if (Math.hypot(c.x - player.x, c.y - (player.y - 48)) < 52) {
      const gained = Math.max(1, Math.round(1 * charStats.coinMult * doubleCoinMult));
      runCoins += gained;
      score += 25 * doubleCoinMult;
      addUltimateEnergy(2.5);
      incrementProgressStat('totalCoinsEarned', gained);
      sfx.coin();
      spawnParticles(c.x, c.y, '#fde047', 6);
      coins.splice(i, 1);
      continue;
    }
    if (c.x < -70) coins.splice(i, 1);
  }

  // Update Powerups & Relics
  for (let i = powerups.length - 1; i >= 0; i--) {
    const pu = powerups[i];
    pu.x -= effectiveScroll * dt;
    if (Math.hypot(pu.x - player.x, pu.y - (player.y - 48)) < 58) {
      sfx.powerup();
      score += 150;
      incrementProgressStat('powerupsCollected', 1);

      if (pu.kind === 'spectral_relic') {
        player.devilFruit = pu.fruitId;
        player.devilFruitTimer = 12.0;
        const df = SPECTRAL_RELICS[pu.fruitId];
        addFloatingText(player.x, player.y - 100, `${df.name.toUpperCase()}!`, df.color);
        showToast(`${df.name}: ${df.desc}`, df.icon);
      } else {
        if (pu.type === 'shield') {
          player.shieldTimer = charStats.shieldDuration;
          addFloatingText(player.x, player.y - 100, 'SPECTRAL BARRIER!', '#38bdf8');
        } else if (pu.type === 'invincible') {
          player.invincibleTimer = 7.0;
          addFloatingText(player.x, player.y - 100, 'PHANTOM OVERDRIVE!', '#facc15');
        } else if (pu.type === 'speed') {
          player.speedPowerupTimer = 7.0;
          addFloatingText(player.x, player.y - 100, 'SPIRIT SURGE!', '#34d399');
        } else if (pu.type === 'magnet') {
          player.magnetTimer = 12.0;
          addFloatingText(player.x, player.y - 100, 'SOUL MAGNET!', '#f472b6');
        } else if (pu.type === 'energy') {
          addUltimateEnergy(40);
          addFloatingText(player.x, player.y - 100, '+40% ULTIMATE ENERGY!', '#c084fc');
        }
      }
      spawnParticles(pu.x, pu.y, charStats.skin.primaryColor, 16);
      powerups.splice(i, 1);
      continue;
    }
    if (pu.x < -70) powerups.splice(i, 1);
  }

  // Update Chests
  for (let i = chests.length - 1; i >= 0; i--) {
    const ch = chests[i];
    ch.y = groundY;
    ch.x -= effectiveScroll * dt;
    ch.bounce += dt * 6;
    if (Math.hypot(ch.x - player.x, (ch.y - 34) - (player.y - 48)) < 62) {
      openTreasureChest(ch);
      chests.splice(i, 1);
      continue;
    }
    if (ch.x < -90) chests.splice(i, 1);
  }

  // Update Boss
  if (boss.active && !boss.defeated) {
    boss.y = groundY;
    const targetX = canvas.width - Math.max(155, canvas.width * 0.19);
    if (boss.entering) {
      boss.x -= 220 * dt;
      if (boss.x <= targetX) {
        boss.x = targetX;
        boss.entering = false;
      }
    } else {
      boss.x = targetX + Math.sin(gameTime * 2.2) * 32;
      if (boss.stateTimer > 0) {
        boss.stateTimer -= dt;
        if (boss.stateTimer <= 0) boss.state = 'idle';
      }

      boss.attackTimer -= dt;
      if (boss.attackTimer <= 0) {
        boss.attackTimer = boss.isMiniBoss ? 2.4 : 2.0;
        boss.patternIndex = (boss.patternIndex + 1) % 3;

        if (boss.patternIndex === 0) {
          boss.state = 'attack';
          boss.stateTimer = 0.5;
          sfx.bossRoar();
          projectiles.push({
            fromPlayer: false,
            type: 'boss_fireball',
            x: boss.x - 68,
            y: boss.y - 96,
            vx: -540,
            vy: 45,
            radius: 28,
            damage: boss.isMiniBoss ? 16 : 22,
            life: 3.0,
            color: '#a855f7'
          });
        } else if (boss.patternIndex === 1) {
          boss.state = 'skill';
          boss.stateTimer = 0.6;
          screenShake = 10;
          projectiles.push({
            fromPlayer: false,
            type: 'boss_shockwave',
            x: boss.x - 56,
            y: groundY - 28,
            vx: -620,
            vy: 0,
            radius: 30,
            damage: boss.isMiniBoss ? 18 : 25,
            life: 3.0,
            color: '#38bdf8'
          });
        } else {
          boss.state = 'skill';
          boss.stateTimer = 0.6;
          for (let k = 0; k < 2; k++) {
            projectiles.push({
              fromPlayer: false,
              type: 'boss_meteor',
              x: player.x + 80 + k * 140,
              y: 40,
              vx: -90,
              vy: 460,
              radius: 24,
              damage: boss.isMiniBoss ? 15 : 20,
              life: 2.5,
              color: '#ef4444'
            });
          }
        }
      }
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 450 * dt;
    pt.life -= dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  for (let i = afterimages.length - 1; i >= 0; i--) {
    afterimages[i].life -= dt;
    if (afterimages[i].life <= 0) afterimages.splice(i, 1);
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 45 * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  updateHUD(speedMultiplier);
}

function updateHUD(speedMult = 1.0) {
  const stats = getActiveSkinComputedStats();
  const skinDef = stats.skin;
  document.getElementById('hudCharBadge').textContent = skinDef.shortName;
  document.getElementById('hudWorldLabel').textContent = WORLDS[currentWorldIdx].name;
  document.getElementById('hudHpText').textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
  document.getElementById('hudHpBar').style.width = `${(player.hp / player.maxHp) * 100}%`;

  const maxCd = skinDef.skillCooldown * stats.cooldownMult;
  const skillRatio = 1 - (player.skillCooldownTimer / maxCd);
  document.getElementById('hudSkillBar').style.width = `${Math.max(0, Math.min(100, skillRatio * 100))}%`;
  document.getElementById('hudSkillText').textContent = player.skillCooldownTimer <= 0 ? 'RDY' : `${player.skillCooldownTimer.toFixed(1)}s`;

  document.getElementById('hudUltBar').style.width = `${player.ultimateEnergy}%`;
  document.getElementById('hudUltText').textContent = player.ultimateEnergy >= 100 ? 'MAX!' : `${Math.floor(player.ultimateEnergy)}%`;

  const dashRatio = 1 - (player.dashCooldownTimer / 2.2);
  document.getElementById('hudDashBar').style.width = `${Math.max(0, Math.min(100, dashRatio * 100))}%`;
  document.getElementById('hudDashText').textContent = player.dashCooldownTimer <= 0 ? 'RDY' : `${player.dashCooldownTimer.toFixed(1)}s`;

  const totalGoal = WORLDS[WORLDS.length - 1].startDist;
  const pct = Math.min(100, (distance / totalGoal) * 100);
  document.getElementById('hudWorldBar').style.width = `${pct}%`;
  document.getElementById('hudSpeedBadge').textContent = `SPEED ${speedMult.toFixed(1)}x`;

  document.getElementById('hudCoinsText').textContent = (saveData.coins + runCoins).toLocaleString();
  document.getElementById('hudScoreText').textContent = Math.floor(score).toLocaleString();
  document.getElementById('hudDistText').textContent = `${Math.floor(distance)}m`;

  const puBox = document.getElementById('hudPowerups');
  puBox.innerHTML = '';
  if (player.devilFruit && SPECTRAL_RELICS[player.devilFruit]) {
    const df = SPECTRAL_RELICS[player.devilFruit];
    puBox.innerHTML += `<span class="px-2 py-0.5 rounded bg-purple-600/40 border border-purple-400 text-purple-100 text-[10px] font-bold">${df.icon} ${df.name} ${player.devilFruitTimer.toFixed(1)}s</span>`;
  }
  if (player.shieldTimer > 0) {
    puBox.innerHTML += `<span class="px-2 py-0.5 rounded bg-sky-500/30 border border-sky-400 text-sky-200 text-[10px] font-bold">🛡️ Barrier ${player.shieldTimer.toFixed(1)}s</span>`;
  }
  if (player.invincibleTimer > 0) {
    puBox.innerHTML += `<span class="px-2 py-0.5 rounded bg-amber-500/30 border border-amber-400 text-amber-200 text-[10px] font-bold">👑 Overdrive ${player.invincibleTimer.toFixed(1)}s</span>`;
  }
  if (player.speedPowerupTimer > 0) {
    puBox.innerHTML += `<span class="px-2 py-0.5 rounded bg-emerald-500/30 border border-emerald-400 text-emerald-200 text-[10px] font-bold">⚡ Surge ${player.speedPowerupTimer.toFixed(1)}s</span>`;
  }
  if (player.magnetTimer > 0) {
    puBox.innerHTML += `<span class="px-2 py-0.5 rounded bg-pink-500/30 border border-pink-400 text-pink-200 text-[10px] font-bold">🧲 Magnet ${player.magnetTimer.toFixed(1)}s</span>`;
  }

  if (boss.active) {
    document.getElementById('bossHpText').textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;
    document.getElementById('bossHpBar').style.width = `${(boss.hp / boss.maxHp) * 100}%`;
  }
}

/**
 * ============================================================================
 * 11. SEAMLESS MIRROR-TILED BACKGROUND, BOSS SPRITES & CUSTOM PROJECTILE FX
 * ============================================================================
 */
function drawUniformGroundStrip(world, groundY, scrollX) {
  const groundHeight = canvas.height - groundY;
  if (groundHeight <= 0) return;

  const dirtGrad = ctx.createLinearGradient(0, groundY, 0, canvas.height);
  dirtGrad.addColorStop(0, world.groundTop);
  dirtGrad.addColorStop(0.22, world.groundDirt);
  dirtGrad.addColorStop(1, '#070514');
  ctx.fillStyle = dirtGrad;
  ctx.fillRect(0, groundY, canvas.width, groundHeight);

  const tileW = 96;
  const startTileX = -((scrollX) % tileW);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1.5;

  for (let tx = startTileX; tx < canvas.width + tileW; tx += tileW) {
    ctx.beginPath();
    ctx.roundRect(tx + 3, groundY + 6, tileW - 6, 18, 4);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = world.groundTrim || '#38bdf8';
  ctx.fillRect(0, groundY - 2, canvas.width, 4);

  const rimGrad = ctx.createLinearGradient(0, groundY - 14, 0, groundY);
  rimGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  rimGrad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, groundY - 14, canvas.width, 14);
}

function drawWorldLayer(world, scrollX, alpha = 1.0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const groundY = getGroundY();

  const bgImg = assets.getSprite(`bg_${world.id}`);
  if (bgImg) {
    const scale = canvas.height / bgImg.naturalHeight;
    const drawW = Math.ceil(bgImg.naturalWidth * scale);
    const totalScroll = scrollX * 0.45;
    const firstTileIndex = Math.floor(totalScroll / drawW);
    const offset = -(totalScroll % drawW);

    const numTiles = Math.ceil(canvas.width / drawW) + 3;
    for (let i = -1; i < numTiles; i++) {
      const tileIndex = firstTileIndex + i;
      const drawX = Math.floor(offset + i * drawW);
      const isMirrored = Math.abs(tileIndex) % 2 === 1;

      ctx.save();
      if (isMirrored) {
        ctx.translate(drawX + drawW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(bgImg, -1, 0, drawW + 2, canvas.height);
      } else {
        ctx.drawImage(bgImg, drawX - 1, 0, drawW + 2, canvas.height);
      }
      ctx.restore();
    }
  } else {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, world.skyTop);
    skyGrad.addColorStop(1, world.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, groundY);
  }

  drawUniformGroundStrip(world, groundY, scrollX);

  if (world.weather === 'rain' || world.weather === 'snow') {
    ctx.strokeStyle = world.weather === 'snow' ? 'rgba(224, 242, 254, 0.55)' : 'rgba(186, 230, 253, 0.38)';
    ctx.lineWidth = world.weather === 'snow' ? 2.2 : 1.5;
    ctx.beginPath();
    weatherParticles.forEach((wp) => {
      wp.x -= 140 * 0.016;
      wp.y += wp.speed * 0.016;
      if (wp.y > groundY) { wp.y = 0; wp.x = Math.random() * canvas.width; }
      if (wp.x < 0) wp.x = canvas.width;
      ctx.moveTo(wp.x, wp.y);
      ctx.lineTo(wp.x - 4, wp.y + (world.weather === 'snow' ? 4 : wp.len));
    });
    ctx.stroke();
  } else if (world.weather === 'embers') {
    ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
    weatherParticles.forEach((wp) => {
      wp.x -= wp.speed * 0.02;
      wp.y -= 65 * 0.016;
      if (wp.x < 0) wp.x = canvas.width;
      if (wp.y < 0) wp.y = groundY;
      ctx.fillRect(wp.x, wp.y, 4, 4);
    });
  } else {
    ctx.fillStyle = 'rgba(103, 232, 249, 0.25)';
    weatherParticles.slice(0, 25).forEach((wp, idx) => {
      wp.x -= 60 * 0.016;
      if (wp.x < 0) wp.x = canvas.width;
      const wy = wp.y + Math.sin(gameTime * 2 + idx) * 8;
      if (wy < groundY - 10) {
        ctx.beginPath();
        ctx.arc(wp.x, wy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  ctx.restore();
}

function resolveWorldBossSprite(worldId, state) {
  const cfg = ASSET_MANIFEST.worldBosses[worldId];
  if (cfg) {
    const poseIdx = state === 'attack' ? 1 : state === 'skill' ? 2 : state === 'hurt' ? 3 : 0;
    const poseNum = cfg.poses[poseIdx] || cfg.poses[0];
    const sprite = assets.getSprite(`wboss_${worldId}_pose${poseNum}`)
      || assets.getSprite(`wboss_${worldId}_pose${cfg.poses[0]}`);
    if (sprite) return sprite;
  }
  return assets.getSprite(`boss_${state}`) || assets.getSprite('boss_idle');
}

function drawBoss(x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);

  // Bayangan Boss di lantai
  const shadowRx = boss.isMiniBoss ? 68 : 78;
  ctx.fillStyle = 'rgba(7, 5, 20, 0.62)';
  ctx.beginPath();
  ctx.ellipse(0, 0, shadowRx, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  const hoverOffset = Math.sin(gameTime * 3.4) * 5 - 4;
  ctx.translate(0, hoverOffset);

  // Balik arah horizontal agar boss menghadap ke kiri (ke arah karakter pemain)
  ctx.scale(-1, 1);

  if (boss.state === 'hurt' && Math.floor(gameTime * 24) % 2 === 0) {
    ctx.globalAlpha = 0.7;
  }

  // Ukuran Boss diperbesar secara proporsional tanpa gepeng atau terpotong
  const bossImg = resolveWorldBossSprite(boss.worldId || (currentWorldIdx + 1), boss.state);
  if (bossImg) {
    const targetHeight = boss.isMiniBoss ? 215 : 245;
    const targetWidth = targetHeight * (bossImg.naturalWidth / bossImg.naturalHeight);
    ctx.drawImage(bossImg, -targetWidth / 2, -targetHeight, targetWidth, targetHeight);
  } else {
    const scale = boss.isMiniBoss ? 1.0 : 1.18;
    ctx.scale(scale, scale);

    ctx.strokeStyle = boss.isMiniBoss ? 'rgba(56, 189, 248, 0.65)' : 'rgba(168, 85, 247, 0.75)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -95, 102 + Math.sin(gameTime * 12) * 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = boss.isMiniBoss ? '#312e81' : '#3b0764';
    ctx.beginPath();
    ctx.ellipse(10, -92, 72, 84, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function renderProjectile(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const mainColor = p.color || '#38bdf8';
  const coreColor = p.coreColor || '#e0f2fe';
  ctx.shadowColor = mainColor;
  ctx.shadowBlur = 20;

  if (p.type === 'reaper_slash') {
    // Tebasan Cakar Sabit Berlapis (Hantu Kucing Api Merah)
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(-18, 0, p.radius, -1.15, 1.15);
    ctx.stroke();

    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-8, 0, p.radius * 0.78, -0.95, 0.95);
    ctx.stroke();
  } else if (p.type === 'royal_shockwave' || p.type === 'ultimate_wave') {
    // Gelombang Energi Besar Berlapis (Hantu Raja / Hantu Putih Ult)
    const grad = ctx.createRadialGradient(0, 0, p.radius * 0.15, 0, 0, p.radius);
    grad.addColorStop(0, coreColor);
    grad.addColorStop(0.55, mainColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.85, -1.2, 1.2);
    ctx.stroke();
  } else if (p.type === 'energy_eruption' || p.type === 'royal_pillar') {
    // Pilar Ledakan Energi Vertikal di Sekitar Musuh/Boss (Hantu Api Ungu / Hantu Raja Ult)
    const pillarW = p.radius * 1.1;
    const pillarH = p.type === 'royal_pillar' ? 260 : 165;
    const grad = ctx.createLinearGradient(0, -pillarH / 2, 0, pillarH / 2);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.3, mainColor);
    grad.addColorStop(0.5, coreColor);
    grad.addColorStop(0.7, mainColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.fillRect(-pillarW / 2, -pillarH / 2, pillarW, pillarH);

    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, pillarH * 0.36, p.radius, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.type === 'frost_meteor') {
    // Kristal / Tombak Es Berujung Tajam (Hantu Es)
    ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.moveTo(p.radius * 1.3, 0);
    ctx.lineTo(-p.radius, -p.radius * 0.55);
    ctx.lineTo(-p.radius * 0.65, 0);
    ctx.lineTo(-p.radius, p.radius * 0.55);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.type === 'chaos_orb') {
    // Bola Energi Karnaval Berputar (Hantu Badut)
    ctx.rotate(gameTime * 10);
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(-p.radius * 0.62, -p.radius * 0.62, p.radius * 1.24, p.radius * 1.24);
  } else if (p.type === 'amethyst_beam_orb') {
    // Berkas Energi Ungu Memanjang (Hantu Api Ungu Ult)
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.65, p.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.15, p.radius * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Bola Energi Standar & Proyektil (Warna 100% mengikuti skin)
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function renderGame() {
  ctx.save();
  if (screenShake > 0) {
    ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
  }

  drawWorldLayer(WORLDS[currentWorldIdx], bgScrollX, 1.0);
  if (worldTransitionAlpha > 0) {
    drawWorldLayer(WORLDS[prevWorldIdx], bgScrollX, worldTransitionAlpha);
  }

  // Kilatan aura layar singkat berwarna sesuai skin saat Ultimate aktif
  if (ultimateFlash.alpha > 0) {
    ctx.save();
    ctx.globalAlpha = ultimateFlash.alpha;
    ctx.fillStyle = ultimateFlash.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  // Render Koin
  coins.forEach((c) => {
    const coinImg = assets.getSprite('extra_coin');
    const spinScale = Math.abs(Math.cos(gameTime * 7 + c.x * 0.02));
    ctx.save();
    ctx.translate(c.x, c.y);

    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, c.radius + 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(Math.max(0.28, spinScale), 1);
    if (coinImg) {
      ctx.drawImage(coinImg, -c.radius, -c.radius, c.radius * 2, c.radius * 2);
    } else {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  });

  // Render Peti Harta Karun
  chests.forEach((ch) => {
    ctx.save();
    ctx.translate(ch.x, ch.y - Math.abs(Math.sin(ch.bounce)) * 6);
    const chestImg = assets.getSprite(ch.isGolden ? 'extra_chest2' : 'extra_chest1');
    if (chestImg) {
      const h = 66;
      const w = h * (chestImg.naturalWidth / chestImg.naturalHeight);
      ctx.drawImage(chestImg, -w / 2, -h, w, h);
    } else {
      ctx.fillStyle = ch.isGolden ? '#facc15' : '#4c1d95';
      ctx.beginPath();
      ctx.roundRect(-28, -46, 56, 46, 8);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  });

  // Render Power-Up & Spectral Relics
  powerups.forEach((pu) => {
    ctx.save();
    ctx.translate(pu.x, pu.y + Math.sin(gameTime * 6) * 6);
    if (pu.kind === 'spectral_relic') {
      const df = SPECTRAL_RELICS[pu.fruitId];
      const relicImg = assets.getSprite(`extra_relic_${pu.fruitId}`);
      ctx.fillStyle = df.color;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, pu.radius + 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (relicImg) {
        const h = pu.radius * 2.1;
        const w = h * (relicImg.naturalWidth / relicImg.naturalHeight);
        ctx.drawImage(relicImg, -w / 2, -h / 2, w, h);
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, pu.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = df.color;
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.font = '24px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(df.icon, 0, 1);
      }
    } else {
      const color = pu.type === 'shield' ? '#38bdf8' : pu.type === 'invincible' ? '#facc15' : pu.type === 'magnet' ? '#f472b6' : pu.type === 'energy' ? '#c084fc' : '#34d399';
      const icon = pu.type === 'shield' ? '🛡️' : pu.type === 'invincible' ? '👑' : pu.type === 'magnet' ? '🧲' : pu.type === 'energy' ? '🔋' : '⚡';
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.arc(0, 0, pu.radius + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, pu.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.font = '22px Inter';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, 0, 1);
    }
    ctx.restore();
  });

  // Render Rintangan (Diperbesar sedikit secara proporsional: 80x88 darat / 82x68 udara)
  obstacles.forEach((ob) => {
    ctx.save();
    ctx.translate(ob.x, ob.y);

    if (!ob.isAerial) {
      ctx.fillStyle = 'rgba(7, 5, 20, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, ob.w * 0.54, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const obsImg = assets.getSprite(`extra_obstacle${ob.variant || 1}`);
    if (obsImg) {
      const h = ob.h + 10;
      const w = h * (obsImg.naturalWidth / obsImg.naturalHeight);
      ctx.drawImage(obsImg, -w / 2, -h, w, h);
    } else if (ob.isAerial) {
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(0, -ob.h / 2, ob.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-ob.w / 2, -ob.h, ob.w, ob.h, [18, 18, 4, 4]);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  });

  // Render Musuh
  enemies.forEach((e) => {
    ctx.save();
    ctx.translate(e.x, e.y);

    ctx.fillStyle = 'rgba(7, 5, 20, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 0, e.isBounty ? 38 : 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (e.hurtTimer > 0) ctx.globalAlpha = 0.6;
    if (e.isBounty) {
      ctx.scale(1.25, 1.25);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -54, 54, 0, Math.PI * 2);
      ctx.stroke();
    }

    const enemyAssetKey = `extra_enemy${Math.min(5, currentWorldIdx + 1)}`;
    const enemyImg = assets.getSprite(enemyAssetKey);
    if (enemyImg) {
      const h = 106;
      const w = h * (enemyImg.naturalWidth / enemyImg.naturalHeight);
      ctx.drawImage(enemyImg, -w / 2, -h, w, h);
    } else {
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.roundRect(-22, -88, 44, 64, 10);
      ctx.fill();
    }

    if (player.devilFruit === 'frost') {
      ctx.fillStyle = 'rgba(103, 232, 249, 0.45)';
      ctx.fillRect(-26, -110, 52, 108);
    }

    const hpPct = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-26, -118, 52, 7);
    ctx.fillStyle = e.isBounty ? '#facc15' : '#ef4444';
    ctx.fillRect(-25, -117, 50 * hpPct, 5);
    ctx.restore();
  });

  if (boss.active && !boss.defeated) {
    drawBoss(boss.x, boss.y);
  }

  const activeSkin = getActiveSkinComputedStats().skin;
  afterimages.forEach((ai) => {
    ctx.save();
    ctx.globalAlpha = ai.life * 1.6;
    ctx.fillStyle = activeSkin.primaryColor;
    ctx.beginPath();
    ctx.roundRect(ai.x - 18, ai.y - 84, 36, 80, 12);
    ctx.fill();
    ctx.restore();
  });

  drawGhostCharacter(
    ctx,
    saveData.equippedSkin,
    player.state,
    player.x,
    player.y,
    1.08,
    gameTime,
    player.shieldTimer > 0,
    player.invincibleTimer > 0,
    player.devilFruit,
    false
  );

  projectiles.forEach((p) => renderProjectile(p));

  particles.forEach((pt) => {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life * 2);
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  });
  ctx.globalAlpha = 1;

  floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.font = '900 17px Inter';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });

  ctx.restore();
}

/**
 * ============================================================================
 * 12. UNIFIED SINGLE ANIMATION LOOP
 * ============================================================================
 */
function renderMenuPreviewShowcase() {
  if (!previewCanvas || !previewCtx) return;
  previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

  const skin = getActiveSkinComputedStats().skin;
  const grad = previewCtx.createRadialGradient(110, 120, 10, 110, 120, 88);
  grad.addColorStop(0, skin.glowColor);
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  previewCtx.fillStyle = grad;
  previewCtx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);

  previewCtx.fillStyle = 'rgba(51, 65, 85, 0.75)';
  previewCtx.fillRect(24, previewCanvas.height - 20, previewCanvas.width - 48, 8);

  drawGhostCharacter(
    previewCtx,
    saveData.equippedSkin,
    'idle',
    previewCanvas.width / 2,
    previewCanvas.height - 20,
    1.35,
    menuIdleTime,
    false,
    false,
    null,
    true
  );
}

function mainLoop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;

  if (currentState === GAME_STATE.PLAYING) {
    updateGame(dt);
    renderGame();
  } else if (currentState === GAME_STATE.MENU) {
    bgScrollX += 75 * dt;
    const previewWorld = WORLDS[(saveData.selectedStartWorld || 1) - 1] || WORLDS[0];
    drawWorldLayer(previewWorld, bgScrollX, 1.0);

    if (activeScreen === 'menu') {
      menuIdleTime += dt;
      renderMenuPreviewShowcase();
    }
  }

  requestAnimationFrame(mainLoop);
}

/**
 * ============================================================================
 * 13. INPUT HANDLERS & ALL MENU BUTTON BINDINGS
 * ============================================================================
 */
let uiInitialized = false;

function initUIEventListeners() {
  if (uiInitialized) return;
  uiInitialized = true;

  const onClick = (id, handler) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        handler(e);
      });
    }
  };

  const bindHoldButton = (btnId, onDown, onUp) => {
    const el = document.getElementById(btnId);
    if (!el) return;
    el.addEventListener('touchstart', (e) => { e.preventDefault(); onDown(); });
    el.addEventListener('touchend', (e) => { e.preventDefault(); onUp(); });
    el.addEventListener('mousedown', onDown);
    el.addEventListener('mouseup', onUp);
    el.addEventListener('mouseleave', onUp);
  };

  bindHoldButton('btnTouchLeft', () => { keys.left = true; }, () => { keys.left = false; });
  bindHoldButton('btnTouchRight', () => { keys.right = true; }, () => { keys.right = false; });
  onClick('btnTouchJump', triggerJump);
  onClick('btnTouchAttack', triggerNormalAttack);
  onClick('btnTouchSkill', triggerSpecialSkill);
  onClick('btnTouchUlt', triggerUltimateSkill);
  onClick('btnTouchDash', triggerDash);

  onClick('btnPlayGame', startGame);
  onClick('btnOpenSkins', () => navigateToScreen('shop', { shopTab: 'skins' }));
  onClick('btnOpenShop', () => navigateToScreen('shop', { shopTab: 'skins' }));
  onClick('btnOpenUpgrade', () => navigateToScreen('shop', { shopTab: 'upgrades' }));
  onClick('btnOpenItems', () => navigateToScreen('shop', { shopTab: 'items' }));
  onClick('btnQuickSwitchSkin', () => navigateToScreen('shop', { shopTab: 'skins' }));
  onClick('btnQuickUpgrade', () => navigateToScreen('shop', { shopTab: 'upgrades' }));

  onClick('btnOpenWorldMap', () => navigateToScreen('worldMap'));
  onClick('btnOpenMissions', () => navigateToScreen('missions'));
  onClick('btnOpenAchievements', () => navigateToScreen('achievements'));
  onClick('btnOpenSettings', () => navigateToScreen('settings'));

  document.querySelectorAll('.shop-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-shop-tab');
      if (tab) renderShopTab(tab);
    });
  });

  onClick('btnBackShop', navigateBack);
  onClick('btnHomeShop', () => navigateToScreen('menu', { pushHistory: false }));

  onClick('btnBackWorldMap', navigateBack);
  onClick('btnHomeWorldMap', () => navigateToScreen('menu', { pushHistory: false }));

  onClick('btnBackMissions', navigateBack);
  onClick('btnHomeMissions', () => navigateToScreen('menu', { pushHistory: false }));

  onClick('btnBackAchievements', navigateBack);
  onClick('btnHomeAchievements', () => navigateToScreen('menu', { pushHistory: false }));

  onClick('btnBackSettings', navigateBack);
  onClick('btnHomeSettings', () => navigateToScreen('menu', { pushHistory: false }));

  function toggleSoundSetting() {
    saveData.soundEnabled = !saveData.soundEnabled;
    sfx.enabled = saveData.soundEnabled;
    persistSaveData();
    refreshMenuUI();
    if (sfx.enabled) sfx.coin();
    showToast(saveData.soundEnabled ? 'Sound Effects: ON' : 'Sound Effects: OFF', saveData.soundEnabled ? '🔊' : '🔇');
  }
  onClick('btnToggleSound', toggleSoundSetting);
  onClick('btnMenuQuickSound', toggleSoundSetting);

  onClick('btnResetDataPrompt', () => {
    const box = document.getElementById('resetConfirmBox');
    if (box) box.classList.remove('hidden');
  });
  onClick('btnConfirmResetNo', () => {
    const box = document.getElementById('resetConfirmBox');
    if (box) box.classList.add('hidden');
  });
  onClick('btnConfirmResetYes', () => {
    saveData = JSON.parse(JSON.stringify(DEFAULT_SAVE));
    persistSaveData();
    refreshMenuUI();
    const box = document.getElementById('resetConfirmBox');
    if (box) box.classList.add('hidden');
    showToast('All saved progress has been reset!', '🗑️');
  });

  onClick('hudPauseBtn', () => {
    if (currentState === GAME_STATE.PLAYING) {
      currentState = GAME_STATE.PAUSED;
      ui.pauseOverlay.classList.remove('hidden');
    }
  });
  onClick('btnResumeGame', () => {
    if (currentState === GAME_STATE.PAUSED) {
      currentState = GAME_STATE.PLAYING;
      ui.pauseOverlay.classList.add('hidden');
    }
  });
  onClick('btnPauseRestart', startGame);
  onClick('btnEndRestart', startGame);

  function returnToMainMenu() {
    currentState = GAME_STATE.MENU;
    keys.left = false;
    keys.right = false;
    menuIdleTime = 0;
    ui.hudOverlay.classList.add('hidden');
    ui.pauseOverlay.classList.add('hidden');
    ui.reviveModal.classList.add('hidden');
    ui.endGameModal.classList.add('hidden');
    navigateToScreen('menu', { pushHistory: false });
  }
  onClick('btnPauseMenu', returnToMainMenu);
  onClick('btnEndMainMenu', returnToMainMenu);

  onClick('btnReviveWithItem', () => {
    if ((saveData.items.reviveStone || 0) > 0) {
      saveData.items.reviveStone -= 1;
      persistSaveData();
      executeRevive();
    }
  });
  onClick('btnReviveWithCoins', () => {
    const cost = (revivesUsedThisRun + 1) * 100;
    const totalAvailable = saveData.coins + runCoins;
    if (totalAvailable >= cost) {
      if (runCoins >= cost) {
        runCoins -= cost;
      } else {
        const rem = cost - runCoins;
        runCoins = 0;
        saveData.coins -= rem;
      }
      persistSaveData();
      executeRevive();
    } else {
      sfx.hurt();
      showToast('Not enough coins to revive!', '🪙', true);
    }
  });
  onClick('btnDeclineRevive', () => endGame(false));
}

window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (code === 'KeyA' || code === 'ArrowLeft') keys.left = true;
  if (code === 'KeyD' || code === 'ArrowRight') keys.right = true;
  if (code === 'KeyW' || code === 'Space' || code === 'ArrowUp') {
    if (currentState === GAME_STATE.PLAYING) e.preventDefault();
    triggerJump();
  }
  if (code === 'KeyJ' || code === 'KeyZ') triggerNormalAttack();
  if (code === 'KeyK' || code === 'KeyX') triggerSpecialSkill();
  if (code === 'KeyL') triggerUltimateSkill();
  if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyC') triggerDash();
  if (code === 'KeyP' || code === 'Escape') {
    if (currentState === GAME_STATE.PLAYING) {
      currentState = GAME_STATE.PAUSED;
      ui.pauseOverlay.classList.remove('hidden');
    } else if (currentState === GAME_STATE.PAUSED) {
      currentState = GAME_STATE.PLAYING;
      ui.pauseOverlay.classList.add('hidden');
    } else if (currentState === GAME_STATE.MENU && activeScreen !== 'menu') {
      navigateBack();
    }
  }
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (code === 'KeyA' || code === 'ArrowLeft') keys.left = false;
  if (code === 'KeyD' || code === 'ArrowRight') keys.right = false;
});

function bootGame() {
  initUIEventListeners();
  navigateToScreen('menu', { pushHistory: false });
  requestAnimationFrame(mainLoop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootGame);
} else {
  bootGame();
}