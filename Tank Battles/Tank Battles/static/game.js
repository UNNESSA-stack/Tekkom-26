const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.height = 600;

function resizeLandscapeCanvas() {
    const landscapeMobile = window.matchMedia('(pointer: coarse) and (orientation: landscape)').matches;
    const bounds = canvas.getBoundingClientRect();
    const width = landscapeMobile ? Math.max(1, Math.round(bounds.width)) : 900;
    const height = landscapeMobile ? Math.max(1, Math.round(bounds.height)) : 600;
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    if (gameState === 'PLAYING' && gameMode !== 'tank1990') updateCamera();
}

window.addEventListener('resize', resizeLandscapeCanvas);
window.addEventListener('orientationchange', resizeLandscapeCanvas);
requestAnimationFrame(resizeLandscapeCanvas);

const assetPath = location.protocol === 'file:' ? 'Asset/' : '/Asset/';
const tankTrackImage = new Image();
tankTrackImage.addEventListener('error', () => console.error('Failed to load tank track sprite.'));
tankTrackImage.src = assetPath + 'Tire_Track_01.png';

const bulletImage = new Image();
bulletImage.addEventListener('error', () => console.error('Failed to load bullet sprite.'));
bulletImage.src = assetPath + 'Medium_Shell.png';

const plasmaImage = new Image();
plasmaImage.addEventListener('error', () => console.error('Failed to load plasma projectile sprite.'));
plasmaImage.src = `${assetPath}Effects/Plasma.png`;

const laserImage = new Image();
laserImage.addEventListener('error', () => console.error('Failed to load boss laser sprite.'));
laserImage.src = `${assetPath}Effects/Laser.png`;

const flameImages = 'ABCDEFGH'.split('').map(frame => {
    const image = new Image();
    image.addEventListener('error', () => console.error(`Failed to load flame frame ${frame}.`));
    image.src = `${assetPath}Effects/Flame_${frame}.png`;
    return image;
});

const wallTilesImage = new Image();
wallTilesImage.addEventListener('load', renderMap);
wallTilesImage.addEventListener('error', () => console.error('Failed to load wall tileset.'));
wallTilesImage.src = assetPath + 'Wall Tiles.png';

const missionMapTileFiles = [
    'HO25-tile01.jpg', 'HO25-tile02.jpg', 'HO25-tile03.jpg', 'HO25-tile04.jpg',
    'HO25-tile05.jpg', 'HO25-tile10.jpg', 'HO25-tile11.jpg', 'HO25-tile12.jpg',
    'HO25-tile13.jpg', 'HO25-tile14.jpg', 'HO25-tile15.jpg', 'HO25-tile20.jpg',
    'HO25-tile21.jpg', 'HO25-tile22.jpg', 'HO25-tile23.jpg', 'HO25-tile24.jpg',
    'HO25-tile25.jpg', 'HO25-tile30.jpg', 'HO25-tile31.jpg', 'HO25-tile32.jpg',
    'HO25-tile33.jpg', 'HO25-tile34.jpg'
];
const missionMapTiles = missionMapTileFiles.map(file => {
    const image = new Image();
    const renderWhenReady = () => {
        if (missionMapTile === image && gameMode === 'mission') {
            renderMap();
        }
    };
    image.addEventListener('load', renderWhenReady);
    image.addEventListener('error', () => {
        console.error(`Failed to load mission map tile: ${file}`);
        renderWhenReady();
    });
    image.src = `${assetPath}Maps/${file}`;
    return image;
});
const stage2MapTileFiles = [
    'UKT6-tile00.jpg', 'UKT6-tile01.jpg',
    'UKT6-tile2.jpg', 'UKT6-tile3.jpg'
];
const stage2MapTiles = stage2MapTileFiles.map(file => {
    const image = new Image();
    const renderWhenReady = () => {
        if (stage2MapTile === image && gameMode === 'mission' && missionStage === 2) {
            renderMap();
        }
    };
    image.addEventListener('load', renderWhenReady);
    image.addEventListener('error', () => {
        console.error(`Failed to load Stage 2 map tile: ${file}`);
        renderWhenReady();
    });
    image.src = `${assetPath}Maps/${file}`;
    return image;
});

const enemyTankColors = ['A', 'B', 'C', 'D'];
const enemyTankPalette = {
    A: '#a87963',
    B: '#9b9b62',
    C: '#57989a',
    D: '#5c80b0'
};
const enemyHullMountY = [0.18, 0.09, 0.12, 0.15, 0.09, 0.08, 0.09, 0.09];
const enemyGunPivotY = [0.78, 0.72, 0.75, 0.74, 0.78, 0.76, 0.76, 0.75];
const enemyGunMuzzles = [
    [[0.5, 0.02]], [[0.5, 0.02]], [[0.5, 0.02]], [[0.5, 0.02]],
    [[0.5, 0.02]], [[0.39, 0.02], [0.62, 0.02]], [[0.5, 0.02]], [[0.5, 0.02]]
];
const enemyTankSprites = enemyTankColors.map(colorCode => {
    const loadEnemySprite = (folder, file) => {
        const image = new Image();
        image.addEventListener('error', () => console.error(`Failed to load enemy sprite: ${folder}/${file}`));
        image.src = `${assetPath}enemy/${folder}/${file}`;
        return image;
    };
    return {
        colorCode,
        hulls: Array.from({ length: 8 }, (_, index) =>
            loadEnemySprite(`Hulls_Color_${colorCode}`, `Hull_${String(index + 1).padStart(2, '0')}.png`)
        ),
        guns: Array.from({ length: 8 }, (_, index) =>
            loadEnemySprite(`Weapon_Color_${colorCode}`, `Gun_${String(index + 1).padStart(2, '0')}.png`)
        )
    };
});
const defaultTankCustomization = { colorCode: 'A', hullIndex: 0, weaponIndex: 0 };
let flamethrowerUnlocked = localStorage.getItem('tank_battle_flamethrower_unlocked') === 'true';
let plasmaCannonUnlocked = localStorage.getItem('tank_battle_plasma_unlocked') === 'true';
let rapidFireCannonUnlocked = localStorage.getItem('tank_battle_rapidfire_unlocked') === 'true';
function loadCheatSettings() {
    const defaults = {
        godMode: false,
        instantRapidFire: false,
        speedMultiplier: 1,
        unlockAll: false,
        character: 'tank'
    };
    const storedSettings = localStorage.getItem('tank_battle_cheats');
    if (!storedSettings) return defaults;
    try {
        const saved = JSON.parse(storedSettings);
        if (!saved || typeof saved !== 'object') return defaults;
        return {
            godMode: typeof saved.godMode === 'boolean' ? saved.godMode : defaults.godMode,
            instantRapidFire: typeof saved.instantRapidFire === 'boolean'
                ? saved.instantRapidFire
                : defaults.instantRapidFire,
            speedMultiplier: [1, 2, 3, 4, 5].includes(saved.speedMultiplier)
                ? saved.speedMultiplier
                : defaults.speedMultiplier,
            unlockAll: typeof saved.unlockAll === 'boolean' ? saved.unlockAll : defaults.unlockAll,
            character: ['tank', 'owo', 'ibnu', 'sonic', 'dino'].includes(saved.character)
                ? saved.character
                : defaults.character
        };
    } catch (error) {
        console.warn('Saved cheat settings are invalid; using defaults.', error);
        return defaults;
    }
}
const cheatSettings = loadCheatSettings();
function isWeaponUnlocked(index) {
    return cheatSettings.unlockAll
        || ((index !== 1 || plasmaCannonUnlocked)
        && (index !== 5 || rapidFireCannonUnlocked)
        && (index !== 7 || flamethrowerUnlocked));
}
const tankCustomization = loadTankCustomization();

const powerUpIconImages = {
    rapidFire: 'rapidfire.png',
    shield: 'shield.png',
    speedBoost: 'speedboost.png',
    flamethrower: 'flamethrower-icon.svg'
};
Object.keys(powerUpIconImages).forEach(type => {
    const image = new Image();
    image.addEventListener('error', () => console.error(`Failed to load ${type} power-up icon.`));
    image.src = assetPath + powerUpIconImages[type];
    powerUpIconImages[type] = image;
});

const muzzleFlashImages = [0, 1, 2, 3].map(frame => {
    const image = new Image();
    image.addEventListener('error', () => console.error(`Failed to load muzzle flash frame ${frame}.`));
    image.src = `${assetPath}Sprite_Fire_Shots_Impact_A_00${frame}.png`;
    return image;
});
const plasmaMuzzleFlashImages = [1, 2, 3].map(frame => {
    const image = new Image();
    image.addEventListener('error', () => console.error(`Failed to load plasma muzzle flash frame ${frame}.`));
    image.src = `${assetPath}Effects/Flash_B_0${frame}.png`;
    return image;
});
const plasmaImpactImages = [4, 5].map(frame => {
    const image = new Image();
    image.addEventListener('error', () => console.error(`Failed to load plasma impact frame ${frame}.`));
    image.src = `${assetPath}Effects/Flash_B_0${frame}.png`;
    return image;
});
const tankExplosionImages = 'ABCDEFGH'.split('').map(frame => {
    const image = new Image();
    image.addEventListener('error', () => console.error(`Failed to load tank explosion frame ${frame}.`));
    image.src = `${assetPath}Effects/Explosion_${frame}.png`;
    return image;
});

function loadMonsterFrames(monsterFolder, animationFolder, frameFiles) {
    if (!animationFolder) return [];
    return frameFiles.map(file => {
        const image = new Image();
        image.addEventListener('error', () => console.error(`Failed to load monster frame: ${monsterFolder}/${animationFolder}/${file}`));
        image.src = `${assetPath}Monsters/${encodeURIComponent(monsterFolder)}/${encodeURIComponent(animationFolder)}/${encodeURIComponent(file)}`;
        return image;
    });
}

const playerCharacterSprites = {
    owo: {
        idle: loadMonsterFrames('KING SLIME', 'idel', ['owodino.png'])[0],
        run: loadMonsterFrames('KING SLIME', 'idel', ['owodino0.png', 'owodino1.png']),
        attack: [],
        death: loadMonsterFrames('KING SLIME', 'idel', ['owodino-dead.png'])[0],
        projectile: loadMonsterFrames('KING SLIME', 'idel', ['bird1.png', 'bird2.png'])
    },
    ibnu: {
        idle: loadMonsterFrames('KING SLIME', 'idel', ['ibnu.png'])[0],
        run: loadMonsterFrames('KING SLIME', 'idel', ['ibnu.png']),
        attack: [],
        death: loadMonsterFrames('KING SLIME', 'idel', ['ibnu.png'])[0],
        projectile: loadMonsterFrames('KING SLIME', 'idel', ['bulletibnu.png'])
    },
    sonic: {
        idle: loadMonsterFrames('KING SLIME', 'idel', ['sonicidle.png'])[0],
        run: loadMonsterFrames('KING SLIME', 'idel', [
            'sonicrun1.png', 'sonicrun2.png', 'sonicrun7.png', 'sonicrun8.png'
        ]),
        attack: [],
        death: loadMonsterFrames('KING SLIME', 'idel', ['sonicidle.png'])[0],
        projectile: loadMonsterFrames('KING SLIME', 'idel', ['redbox.png'])
    },
    dino: {
        idle: loadMonsterFrames('KING SLIME', 'idel', ['dino-idle.png'])[0],
        run: loadMonsterFrames('KING SLIME', 'idel', ['dino-run1.png', 'dino-run2.png']),
        attack: loadMonsterFrames('KING SLIME', 'idel', ['dino-duck1.png', 'dino-duck2.png']),
        death: loadMonsterFrames('KING SLIME', 'idel', ['dino-idle.png'])[0],
        projectile: []
    }
};

const dungeonMonsterTypes = [
    {
        name: 'KING SLIME', folder: 'KING SLIME',
        idleFolder: 'idel', attackFolder: 'attack', deathFolder: 'Dead',
        idleCount: 4, attackCount: 8, deathCount: 8, attackRange: 52, attackHitFrame: 5, attackCooldown: 72, spriteSize: 112, radius: 24, health: 4, speed: 1.15, color: '#60a5fa', horizontalFacing: true
    },
    {
        name: 'ORC', folder: 'ORC',
        idleFolder: 'Idel', runFolder: 'Run', attackFolder: 'ATTACK', deathFolder: 'dead',
        idleCount: 4, runCount: 6, attackCount: 9,
        deathFiles: ['01.png', '02.png', '03.png', '03-copy.png', '05.png', '06.png', '07.png', '08.png', '09.png'],
        attackRange: 58, attackHitFrame: 5, attackCooldown: 78, attackFrameDuration: 4, spriteSize: 140, radius: 30, health: 3, speed: 1.35, color: '#4ade80'
    },
    {
        name: 'ORC2', folder: 'ORC2',
        idleFolder: 'IDEL', runFolder: 'Run', attackFolder: 'attack', deathFolder: 'DEAD',
        idleCount: 6, runCount: 6, attackCount: 8, deathCount: 10, attackRange: 58, attackHitFrame: 4, attackCooldown: 78, spriteSize: 140, radius: 30, health: 4, speed: 1.2, color: '#a3e635'
    },
    {
        name: 'Slime', folder: 'Slime',
        idleFolder: 'Idel and Run', deathFolder: 'Dead',
        idleCount: 4, deathCount: 6, spriteSize: 96, radius: 12, health: 2, speed: 1.05, color: '#a78bfa', horizontalFacing: true
    },
    {
        name: 'Slime 2', folder: 'Slime 2',
        idleFolder: 'Idel walk', deathFolder: 'Dead',
        idleCount: 4, deathCount: 6, spriteSize: 96, radius: 12, health: 2, speed: 1.1, color: '#f472b6', horizontalFacing: true
    }
].map(monster => {
    const files = count => Array.from({ length: count }, (_, index) => `${String(index + 1).padStart(2, '0')}.png`);
    const idle = loadMonsterFrames(monster.folder, monster.idleFolder, files(monster.idleCount));
    return {
        ...monster,
        animations: {
            idle,
            run: loadMonsterFrames(monster.folder, monster.runFolder, files(monster.runCount)),
            attack: loadMonsterFrames(monster.folder, monster.attackFolder, files(monster.attackCount)),
            death: loadMonsterFrames(monster.folder, monster.deathFolder, monster.deathFiles || files(monster.deathCount))
        }
    };
});

const enemyTankSize = 64;
const bossTankSize = 120;
const bossBaseHealth = 160;
const muzzleFlashSize = 48;
const flamethrowerAttackRange = 140;
const bossFlameAttackRange = 280;
const bossFlameAttackDurationTicks = 115;
const bossFlameShotIntervalTicks = 8;
const infernoSweepRange = 1000;
const infernoSweepAngle = Math.PI * 35 / 180;
const infernoSweepTelegraphTicks = 72;
const infernoSweepDurationTicks = 132;
const infernoSweepExtendTicks = 45;
const bossFlameTelegraphTicks = 36;
const novaCannonRange = 980;
const novaCannonBeamWidth = 82;
const novaCannonChargeTicks = 115;
const novaCannonDurationTicks = 78;
const novaCannonExtendTicks = 45;
const novaCannonDamageCooldown = 12;
const novaRadialDurationTicks = 160;
const novaPlasmaScale = 2.5;
const novaPlasmaShotIntervalTicks = 30;
const novaBurstProjectileCount = 18;
const rapidFireBossAttackRange = 760;
const rapidFireBossTelegraphTicks = 54;
const rapidFireBossSweepTicks = 90;
const rapidFireBossShotInterval = 9;
const rapidFireBossSweepAngle = Math.PI * 52 / 180;
const rapidFireBossBulletSpeed = 6.8;
const rapidFireBossBulletRadius = 8;
const rapidFireBossBulletVisualScale = 1.5;
const tankExplosionFrameDuration = 4;
const tankWreckDuration = 180;
const monsterFrameDuration = 8;
const tankTrackStamp = document.createElement('canvas');
tankTrackStamp.width = 32;
tankTrackStamp.height = 32;
const tankTrackStampContext = tankTrackStamp.getContext('2d');
tankTrackImage.addEventListener('load', () => {
    tankTrackStampContext.clearRect(0, 0, tankTrackStamp.width, tankTrackStamp.height);
    tankTrackStampContext.drawImage(tankTrackImage, 0, 0, tankTrackStamp.width, tankTrackStamp.height);
    tankTrackStampContext.globalCompositeOperation = 'source-in';
    tankTrackStampContext.fillStyle = 'rgba(105, 133, 129, 0.8)';
    tankTrackStampContext.fillRect(0, 0, tankTrackStamp.width, tankTrackStamp.height);
    tankTrackStampContext.globalCompositeOperation = 'source-over';
});

// Sound assets and synthesized effects
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const soundAssetFiles = {
    moving: 'moving (1).mp3',
    shoot: 'shoot (1).mp3',
    flamethrower: 'flametrower (1).MP3',
    raygun: 'raygun.mp3',
    charge: 'charge.mp3',
    plasma: 'plasma.mp3',
    explosion1: 'explosion 1 (1).mp3',
    explosion2: 'explosion 2 (1).mp3',
    explosion3: 'explosion 3 (1).mp3'
};
const failedSoundAssets = new Set();
const soundAssetUrls = Object.keys(soundAssetFiles).reduce((urls, type) => {
    urls[type] = `${assetPath}${encodeURIComponent(soundAssetFiles[type])}`;
    return urls;
}, {});
const activeSoundInstances = new Map();
let pausedGameAudio = null;
const defaultMusicVolume = 0.5;
const defaultGameVolume = 0.8;

function readAudioVolumeSetting(key, defaultValue) {
    const storedValue = localStorage.getItem(key);
    if (storedValue === null) return defaultValue;
    const value = Number(storedValue);
    if (Number.isFinite(value) && value >= 0 && value <= 1) return value;
    console.warn(`Invalid saved audio volume for ${key}; using default.`);
    return defaultValue;
}

let musicVolume = readAudioVolumeSetting('tank_battle_music_volume', defaultMusicVolume);
let gameVolume = readAudioVolumeSetting('tank_battle_game_volume', defaultGameVolume);
const menuMusicTracks = [
    { file: 'Hotel.mp3', title: 'Hotel' },
    { file: 'UNDERTALE NO AU - OVER.mp3', title: 'UNDERTALE NO AU - OVER' },
    { file: 'Scooby Doo! Creepy Run theme (HIGH QUALITY).mp3', title: 'Scooby Doo! Creepy Run theme' },
    { file: 'Bite By Night OST Final Slaughter (Hoax Last Man Standing).mp3', title: 'Bite By Night OST Final Slaughter' },
    { file: 'WhatsApp Audio 2026-12-05 at 23.37.27.mpeg', title: 'WhatsApp Audio 2026-12-05 at 23.37.27' },
    { file: 'WELCOME TO THE CITY.mp3', title: 'WELCOME TO THE CITY' },
    { file: 'Death By Glamour.mp3', title: 'Death By Glamour' },
    { file: 'Snowy.mp3', title: 'Snowy' },
    { file: 'Ruins.mp3', title: 'Ruins' },
    { file: 'Snowdin Town.mp3', title: 'Snowdin Town' }
];
const gameplayMusicTracks = [
    { file: 'Sniper Elite V2 Menu Theme.mp3', title: 'Sniper Elite V2 Menu Theme' },
    { file: 'Sniper Elite Soundtrack Tension 8.mp3', title: 'Sniper Elite Soundtrack Tension 8' },
    { file: 'Sniper Elite Soundtrack Tension 7.mp3', title: 'Sniper Elite Soundtrack Tension 7' },
    { file: 'Sniper Elite Soundtrack Tension 1.mp3', title: 'Sniper Elite Soundtrack Tension 1' }
];
const musicPlaylistStates = {
    menu: { tracks: menuMusicTracks, remaining: [], lastTrackFile: null },
    gameplay: { tracks: gameplayMusicTracks, remaining: [], lastTrackFile: null }
};
const backgroundMusicMaxVolume = 0.16;
const playlistAudioListeners = new WeakSet();
const playlistFailures = new WeakSet();
let playlistAudio = null;
let playlistKind = null;
let currentPlaylistTrack = null;
let menuMusicStoppedByUser = false;

function getTankSoundVolume(tank, baseVolume) {
    const listener = gameMode === 'tank1990' && tank1990 ? tank1990.player : player;
    if (!tank || tank === listener || tank === player || tank.retroIsPlayer) return baseVolume;

    const isTank1990 = gameMode === 'tank1990' && tank1990;
    const deltaX = isTank1990 ? tank.x - listener.x : shortestWorldDelta(listener.x, tank.x);
    const deltaY = isTank1990 ? tank.y - listener.y : shortestWorldDelta(listener.y, tank.y);
    const maxDistance = isTank1990 ? 420 : 900;
    const distanceFactor = Math.max(0, 1 - Math.hypot(deltaX, deltaY) / maxDistance);
    return baseVolume * distanceFactor * distanceFactor;
}

function playAudioAsset(type, volume = 0.45, playbackRate = 1) {
    if (!Object.prototype.hasOwnProperty.call(soundAssetFiles, type)) {
        throw new Error(`Unknown sound asset: ${type}`);
    }
    if (failedSoundAssets.has(type) || volume <= 0 || gameVolume <= 0) return;
    const soundUrl = soundAssetUrls[type];
    const audio = new Audio(soundUrl);
    audio.preload = 'auto';
    audio.volume = volume * gameVolume;
    audio.playbackRate = playbackRate;
    const releaseAudio = () => activeSoundInstances.delete(audio);
    activeSoundInstances.set(audio, volume);
    audio.addEventListener('ended', releaseAudio, { once: true });
    audio.addEventListener('error', () => {
        releaseAudio();
        failedSoundAssets.add(type);
        console.error(`Failed to play sound: ${soundAssetFiles[type]}`, audio.error);
    }, { once: true });
    const playback = audio.play();
    if (playback) {
        playback.catch(error => {
            if (error.name === 'AbortError') return;
            releaseAudio();
            console.error(`Failed to play sound: ${soundAssetFiles[type]}`, error);
        });
    }
}

function playTankWeaponSound(tank, type, playbackRate = 1) {
    const now = performance.now();
    const cooldown = type === 'flamethrower' ? 300 : type === 'shoot' ? 80 : 0;
    if (cooldown && now - (tank.lastShotSoundAt || 0) < cooldown) return;
    const baseVolume = {
        flamethrower: 0.4,
        raygun: 0.5,
        charge: 0.5,
        plasma: 0.6
    }[type] || 0.35;
    const volume = getTankSoundVolume(tank, baseVolume);
    if (volume <= 0) return;
    tank.lastShotSoundAt = now;
    playAudioAsset(type, volume, playbackRate);
}

function playCharacterSound(character, action) {
    if (gameVolume <= 0) return;
    if (action === 'attack') {
        const now = performance.now();
        if (now - (player.lastCharacterAttackSoundAt || 0) < 180) return;
        player.lastCharacterAttackSoundAt = now;
    }
    const soundProfiles = {
        owo: { move: [150, 95, 'square'], idle: [82, 58, 'triangle'], attack: [230, 120, 'square'] },
        ibnu: { move: [190, 125, 'triangle'], idle: [105, 78, 'sine'], attack: [320, 170, 'triangle'] },
        sonic: { move: [360, 185, 'sawtooth'], idle: [110, 75, 'triangle'], attack: [520, 220, 'sawtooth'] },
        dino: { move: [110, 58, 'triangle'], idle: [72, 42, 'sine'], attack: [165, 48, 'square'] }
    };
    const profile = soundProfiles[character];
    if (!profile) throw new Error(`Unknown player character sound: ${character}`);
    const [startFrequency, endFrequency, waveform] = profile[action];
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    const duration = action === 'idle' ? 0.18 : action === 'attack' ? 0.14 : 0.09;
    const volume = action === 'idle' ? 0.035 : action === 'attack' ? 0.12 : 0.065;
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    gain.gain.setValueAtTime(volume * gameVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
}

function setTankMovementSound(tank, isMoving) {
    if (tank === player && cheatSettings.character !== 'tank') {
        tank.movementAudioRequested = false;
        if (tank.movementAudio) {
            tank.movementAudio.pause();
            tank.movementAudio.currentTime = 0;
        }
        tank.movementAudioStarting = false;
        if (tank.isDead) return;
        if (isMoving) {
            tank.characterIdleSoundCooldown = 240;
            if (tank.characterSoundCooldown <= 0) {
                playCharacterSound(cheatSettings.character, 'move');
                tank.characterSoundCooldown = 18;
            }
        } else if (tank.characterIdleSoundCooldown <= 0) {
            playCharacterSound(cheatSettings.character, 'idle');
            tank.characterIdleSoundCooldown = 300;
        }
        return;
    }
    if (tank.isDead || !isMoving) {
        tank.movementAudioRequested = false;
        if (tank.movementAudio) {
            tank.movementAudio.pause();
            tank.movementAudio.currentTime = 0;
        }
        tank.movementAudioStarting = false;
        return;
    }
    if (tank.movementAudioFailed || failedSoundAssets.has('moving')) return;
    tank.movementAudioRequested = true;
    if (!tank.movementAudio) {
        const soundUrl = soundAssetUrls.moving;
        tank.movementAudio = new Audio(soundUrl);
        tank.movementAudio.preload = 'auto';
        tank.movementAudio.loop = true;
        tank.movementAudio.addEventListener('error', () => {
            tank.movementAudioFailed = true;
            failedSoundAssets.add('moving');
            console.error(`Failed to load sound: ${soundAssetFiles.moving}`);
        }, { once: true });
    }
    tank.movementAudio.volume =
        getTankSoundVolume(tank, getTankMovementBaseVolume(tank)) * gameVolume;
    if (tank.movementAudio.volume <= 0) {
        tank.movementAudioRequested = false;
        tank.movementAudio.pause();
        tank.movementAudio.currentTime = 0;
        tank.movementAudioStarting = false;
        return;
    }
    if (tank.movementAudio.paused && !tank.movementAudioStarting) {
        tank.movementAudioStarting = true;
        const playback = tank.movementAudio.play();
        if (playback) {
            playback.then(
                () => {
                    tank.movementAudioStarting = false;
                },
                error => {
                    tank.movementAudioStarting = false;
                    if (error.name === 'AbortError') return;
                    tank.movementAudioFailed = true;
                    console.error(`Failed to play sound: ${soundAssetFiles.moving}`, error);
                }
            );
        } else tank.movementAudioStarting = false;
    }
}

function stopTankMovementSound(tank) {
    if (!tank) return;
    tank.movementAudioRequested = false;
    tank.movementAudioStarting = false;
    if (!tank.movementAudio) return;
    tank.movementAudio.pause();
    tank.movementAudio.currentTime = 0;
}

function getTankMovementBaseVolume(tank) {
    return tank === player || tank.retroIsPlayer
        ? 0.22
        : (tank.isBoss ? 0.14 : 0.08);
}

function playExplosionSound(tank = null) {
    const explosionIndex = 1 + Math.floor(Math.random() * 3);
    playAudioAsset(`explosion${explosionIndex}`, getTankSoundVolume(tank, 0.55));
}

function playSound(type) {
    if (type === 'laser') {
        playAudioAsset('shoot', 0.35);
        return;
    }
    if (gameVolume <= 0) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    const now = audioCtx.currentTime;
    if (type === 'laser') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.15 * gameVolume, now);
        gain.gain.linearRampToValueAtTime(0.01 * gameVolume, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'explosion') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(20, now + 0.3);
        gain.gain.setValueAtTime(0.3 * gameVolume, now);
        gain.gain.linearRampToValueAtTime(0.01 * gameVolume, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'powerup') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.2);
        gain.gain.setValueAtTime(0.2 * gameVolume, now);
        gain.gain.linearRampToValueAtTime(0.01 * gameVolume, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    } else if (type === 'bossWarning') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.setValueAtTime(760, now + 0.18);
        osc.frequency.setValueAtTime(520, now + 0.36);
        osc.frequency.setValueAtTime(760, now + 0.54);
        gain.gain.setValueAtTime(0.16 * gameVolume, now);
        gain.gain.linearRampToValueAtTime(0.01 * gameVolume, now + 0.75);
        osc.start(now);
        osc.stop(now + 0.75);
    }
}

const bossMusicThemes = {
    nova: {
        file: 'NO AU - Water. V2.mp3',
        credit: 'NO AU - Water. V2 By Dust',
        showVisual: true
    },
    inferno: {
        file: 'Undertale Last Corridor OST [UNDERSWAP Papyrus - 1 2] SILVER LINING - By Skie.mp3',
        credit: 'Undertale Last Corridor OST [UNDERSWAP Papyrus - 1 2] SILVER LINING - By Skie',
        showVisual: false
    },
    rapidfire: {
        file: 'Pokémon Black _ White - Team Plasma Battle Music (HQ).mp3',
        credit: 'Pokémon Black _ White - Team Plasma Battle Music (HQ)',
        showVisual: false
    }
};
const bossMusicMaxVolume = 0.4;
const bossMusicFadeInDuration = 3000;
const bossMusicFadeOutDuration = 1000;
let bossMusicAudio = null;
let bossMusicFile = null;
let bossMusicFadeFrame = 0;
let bossMusicFadeLevel = 0;

function setBossMusicOverlayVisible(isVisible) {
    const overlay = document.getElementById('boss-music-overlay');
    overlay.classList.toggle('hidden', !isVisible);
    overlay.style.opacity = isVisible ? '0' : '';
    if (!isVisible) {
        document.getElementById('boss-music-visual').classList.add('hidden');
        document.getElementById('boss-music-credit').textContent = '';
    }
}

function stopBossMusic() {
    if (bossMusicFadeFrame) {
        cancelAnimationFrame(bossMusicFadeFrame);
        bossMusicFadeFrame = 0;
    }
    if (bossMusicAudio) {
        bossMusicAudio.pause();
        bossMusicAudio.currentTime = 0;
        bossMusicAudio = null;
    }
    bossMusicFile = null;
    bossMusicFadeLevel = 0;
    setBossMusicOverlayVisible(false);
}

function fadeBossMusicTo(audio, targetLevel, duration, onComplete) {
    if (bossMusicFadeFrame) cancelAnimationFrame(bossMusicFadeFrame);
    const startingLevel = bossMusicFadeLevel;
    const startTime = performance.now();
    const updateFade = now => {
        if (bossMusicAudio !== audio) return;
        const progress = Math.min(1, (now - startTime) / duration);
        bossMusicFadeLevel = startingLevel + (targetLevel - startingLevel) * progress;
        audio.volume = bossMusicMaxVolume * musicVolume * bossMusicFadeLevel;
        document.getElementById('boss-music-overlay').style.opacity = String(bossMusicFadeLevel);
        if (progress >= 1) {
            bossMusicFadeFrame = 0;
            if (onComplete) onComplete();
            return;
        }
        bossMusicFadeFrame = requestAnimationFrame(updateFade);
    };
    bossMusicFadeFrame = requestAnimationFrame(updateFade);
}

function failBossMusic(audio, file, error) {
    if (bossMusicAudio !== audio) return;
    console.error(`Failed to play boss music: ${file}`, error || audio.error);
    stopBossMusic();
}

function startBossMusic(bossType) {
    const theme = bossMusicThemes[bossType];
    if (!theme) throw new Error(`Unknown boss music theme: ${bossType}`);
    stopMusicPlaylist();
    stopBossMusic();

    const audio = new Audio(`${assetPath}${encodeURIComponent(theme.file)}`);
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = 0;
    bossMusicAudio = audio;
    bossMusicFile = theme.file;
    document.getElementById('boss-music-credit').textContent = theme.credit;
    document.getElementById('boss-music-visual').classList.toggle('hidden', !theme.showVisual);
    setBossMusicOverlayVisible(true);
    audio.addEventListener('error', () => failBossMusic(audio, theme.file), { once: true });

    const playback = audio.play();
    if (playback) {
        playback.catch(error => {
            if (error.name === 'AbortError') return;
            failBossMusic(audio, theme.file, error);
        });
    }
    fadeBossMusicTo(audio, 1, bossMusicFadeInDuration);
}

function fadeOutBossMusic(onComplete) {
    const audio = bossMusicAudio;
    if (!audio) {
        if (onComplete) onComplete();
        return;
    }
    fadeBossMusicTo(audio, 0, bossMusicFadeOutDuration, () => {
        if (bossMusicAudio !== audio) return;
        audio.pause();
        audio.currentTime = 0;
        bossMusicAudio = null;
        bossMusicFile = null;
        bossMusicFadeLevel = 0;
        setBossMusicOverlayVisible(false);
        if (onComplete) onComplete();
    });
}

function getNextMusicTrack(kind) {
    const playlist = musicPlaylistStates[kind];
    if (!playlist) throw new Error(`Unknown music playlist: ${kind}`);
    if (playlist.remaining.length === 0) {
        playlist.remaining = playlist.tracks.slice();
        for (let index = playlist.remaining.length - 1; index > 0; index--) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [playlist.remaining[index], playlist.remaining[swapIndex]] =
                [playlist.remaining[swapIndex], playlist.remaining[index]];
        }
        const lastIndex = playlist.remaining.length - 1;
        if (playlist.remaining.length > 1
            && playlist.remaining[lastIndex].file === playlist.lastTrackFile) {
            [playlist.remaining[0], playlist.remaining[lastIndex]] =
                [playlist.remaining[lastIndex], playlist.remaining[0]];
        }
    }
    const track = playlist.remaining.pop();
    playlist.lastTrackFile = track.file;
    return track;
}

function updateMusicPlayerVisibility() {
    const isMenuScreen = gameState === 'MENU' || gameState === 'GAMEOVER';
    const showPlayer = playlistKind === 'menu' && isMenuScreen;
    document.getElementById('music-player').classList.toggle('hidden', !showPlayer);
}

function setMusicPlayerTrack(track) {
    document.getElementById('music-player-track').textContent = track.title;
    updateMusicPlayerVisibility();
}

function setMusicPlayerPlaying(isPlaying) {
    document.getElementById('music-player').classList.toggle('is-playing', isPlaying);
}

function setMenuMusicButtonStopped(isStopped) {
    const button = document.getElementById('music-stop-btn');
    const label = isStopped ? 'Lanjutkan musik' : 'Hentikan musik';
    button.textContent = isStopped ? 'RESUME' : 'STOP';
    button.setAttribute('aria-label', label);
    button.title = label;
}

function playPlaylistAudio(audio, track, kind) {
    const reportFailure = error => {
        if (playlistFailures.has(audio) || playlistAudio !== audio) return;
        playlistFailures.add(audio);
        setMusicPlayerPlaying(false);
        console.error(`Failed to play background music: ${track.file}`, error || audio.error);
    };
    if (!playlistAudioListeners.has(audio)) {
        playlistAudioListeners.add(audio);
        audio.addEventListener('ended', () => {
            if (playlistAudio === audio
                && playlistKind === kind
                && !playlistFailures.has(audio)
                && !audio.error) {
                startMusicPlaylist(kind, true);
            }
        }, { once: true });
        audio.addEventListener('error', () => reportFailure(audio.error), { once: true });
    }

    let playback;
    try {
        playback = audio.play();
    } catch (error) {
        reportFailure(error);
        return;
    }
    if (playback) {
        playback.then(
            () => {
                if (playlistAudio === audio) setMusicPlayerPlaying(true);
            },
            error => {
                if (error.name === 'AbortError') return;
                if (error.name === 'NotAllowedError') {
                    setMusicPlayerPlaying(false);
                    return;
                }
                reportFailure(error);
            }
        );
    } else {
        setMusicPlayerPlaying(true);
    }
}

function startMusicPlaylist(kind, playNext = false) {
    if (!musicPlaylistStates[kind]) throw new Error(`Unknown music playlist: ${kind}`);
    if (!playNext && playlistKind === kind) {
        if (playlistAudio && !menuMusicStoppedByUser && !playlistAudio.error && playlistAudio.paused) {
            playPlaylistAudio(playlistAudio, currentPlaylistTrack, kind);
        }
        updateMusicPlayerVisibility();
        return;
    }

    stopMusicPlaylist();
    const track = getNextMusicTrack(kind);
    const audio = new Audio(`${assetPath}${encodeURIComponent(track.file)}`);
    audio.preload = 'auto';
    audio.loop = false;
    audio.volume = backgroundMusicMaxVolume * musicVolume;
    playlistAudio = audio;
    playlistKind = kind;
    currentPlaylistTrack = track;
    menuMusicStoppedByUser = false;
    setMenuMusicButtonStopped(false);
    setMusicPlayerTrack(track);
    playPlaylistAudio(audio, track, kind);
}

function stopMusicPlaylist() {
    if (playlistAudio) {
        playlistAudio.pause();
        playlistAudio.currentTime = 0;
        playlistAudio = null;
    }
    playlistKind = null;
    menuMusicStoppedByUser = false;
    setMenuMusicButtonStopped(false);
    setMusicPlayerPlaying(false);
    updateMusicPlayerVisibility();
}

function toggleMenuMusicFromPlayer() {
    if (playlistKind !== 'menu') return;

    if (menuMusicStoppedByUser) {
        if (!playlistAudio || playlistAudio.error) return;
        menuMusicStoppedByUser = false;
        setMenuMusicButtonStopped(false);
        playPlaylistAudio(playlistAudio, currentPlaylistTrack, 'menu');
        return;
    }

    if (!playlistAudio || playlistAudio.error) return;
    menuMusicStoppedByUser = true;
    playlistAudio.pause();
    setMenuMusicButtonStopped(true);
    setMusicPlayerPlaying(false);
}

function resumeMusicAfterUserGesture() {
    if (playlistAudio && !menuMusicStoppedByUser && !playlistAudio.error && playlistAudio.paused) {
        playPlaylistAudio(playlistAudio, currentPlaylistTrack, playlistKind);
    } else if (!playlistKind && (gameState === 'MENU' || gameState === 'GAMEOVER')) {
        startMusicPlaylist('menu');
    }
}

function updateMusicVolume() {
    if (playlistAudio) playlistAudio.volume = backgroundMusicMaxVolume * musicVolume;
    if (bossMusicAudio) {
        bossMusicAudio.volume = bossMusicMaxVolume * musicVolume * bossMusicFadeLevel;
    }
}

function updateGameVolume() {
    for (const [audio, baseVolume] of activeSoundInstances) {
        audio.volume = baseVolume * gameVolume;
    }
    const tanks = [player, ...enemies];
    if (tank1990) tanks.push(tank1990.player, ...tank1990.enemies);
    for (const tank of tanks) {
        if (!tank || !tank.movementAudio) continue;
        tank.movementAudio.volume =
            getTankSoundVolume(tank, getTankMovementBaseVolume(tank)) * gameVolume;
        if (tank.movementAudio.volume <= 0) {
            tank.movementAudio.pause();
            tank.movementAudio.currentTime = 0;
        } else if (tank.movementAudioRequested && tank.movementAudio.paused) {
            setTankMovementSound(tank, true);
        }
    }
}

function initializeAudioSettings() {
    const musicSlider = document.getElementById('music-volume');
    const musicOutput = document.getElementById('music-volume-value');
    const gameSlider = document.getElementById('game-volume');
    const gameOutput = document.getElementById('game-volume-value');
    musicSlider.value = String(Math.round(musicVolume * 100));
    musicOutput.value = `${musicSlider.value}%`;
    gameSlider.value = String(Math.round(gameVolume * 100));
    gameOutput.value = `${gameSlider.value}%`;

    musicSlider.addEventListener('input', () => {
        musicVolume = Number(musicSlider.value) / 100;
        musicOutput.value = `${musicSlider.value}%`;
        localStorage.setItem('tank_battle_music_volume', String(musicVolume));
        updateMusicVolume();
    });
    gameSlider.addEventListener('input', () => {
        gameVolume = Number(gameSlider.value) / 100;
        gameOutput.value = `${gameSlider.value}%`;
        localStorage.setItem('tank_battle_game_volume', String(gameVolume));
        updateGameVolume();
    });
}

function resetAudioSettings() {
    musicVolume = defaultMusicVolume;
    gameVolume = defaultGameVolume;
    localStorage.setItem('tank_battle_music_volume', String(musicVolume));
    localStorage.setItem('tank_battle_game_volume', String(gameVolume));
    document.getElementById('music-volume').value = String(Math.round(musicVolume * 100));
    document.getElementById('music-volume-value').value =
        `${Math.round(musicVolume * 100)}%`;
    document.getElementById('game-volume').value = String(Math.round(gameVolume * 100));
    document.getElementById('game-volume-value').value =
        `${Math.round(gameVolume * 100)}%`;
    updateMusicVolume();
    updateGameVolume();
}

let gameState = 'MENU';
let gameMode = 'mission';
let missionStage = 1;
let stageTransitionTicks = 0;
const stageTransitionFadeTicks = 48;
const stageTransitionBlackTicks = 18;
let score = 0;
let nextBossScore = 10000;
let bossWarningTicks = 0;
let highScore = localStorage.getItem('cyber_shooter_highscore') || 0;
let multiplier = 1.0;
let shakeTimer = 0;
const tileSize = 16;
const mapColumns = 192;
const mapRows = 192;
const mapWidth = mapColumns * tileSize;
const mapHeight = mapRows * tileSize;
const missionMapSize = 1152;
const stage2MapSize = 2048;
let worldWidth = mapWidth;
let worldHeight = mapHeight;
const mapSections = { columns: 4, rows: 4 };
const sectionWidth = Math.floor(mapColumns / mapSections.columns);
const sectionHeight = Math.floor(mapRows / mapSections.rows);
let missionMapTile = null;
const mapTiles = new Uint8Array(mapColumns * mapRows);
const floorVariation = new Uint8Array(mapColumns * mapRows);
const mapCanvas = document.createElement('canvas');
const mapContext = mapCanvas.getContext('2d');
const camera = { x: 0, y: 0 };
let mapSpawn = { x: mapWidth / 2, y: mapHeight / 2 };
let dungeonRooms = [];
let stage2MapTile = null;

let player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 22,
    speed: 2.8,
    health: 100,
    maxHealth: 100,
    bodyAngle: -Math.PI / 2,
    targetBodyAngle: -Math.PI / 2,
    gunAngle: 0,
    plasmaSkillCooldown: 0,
    plasmaSkillChargeTicks: 0,
    plasmaSkillBeamTicks: 0,
    plasmaSkillAngle: 0,
    plasmaSkillHitTargets: new Set(),
    rapidFireSkillCooldown: 0,
    rapidFireSkillTicks: 0,
    characterMode: cheatSettings.character,
    characterAnimationTicks: 0,
    characterSoundCooldown: 0,
    characterIdleSoundCooldown: 90,
    dinoChargeTicks: 0,
    dinoAttackCooldown: 0,
    dinoChargeAngle: 0,
    dinoChargeHitTargets: new Set(),
    powerUps: {
        rapidFire: 0,
        spreadShot: 0,
        shield: 0,
        speedBoost: 0,
        flamethrower: 0
    },
    shootCooldown: 0,
    colorCode: null,
    hullImage: null,
    gunImage: null,
    hullIndex: 0,
    gunIndex: 0
};

let keys = {};
let mouse = { x: 0, y: 0, down: false };
const defaultControlSettings = {
    bindings: {
        up: 'KeyW',
        left: 'KeyA',
        down: 'KeyS',
        right: 'KeyD',
        plasma: 'KeyZ',
        rapidFire: 'KeyX'
    },
    showMobileControls: true,
    mobileControlSize: 100,
    mobilePositions: {
        move: { x: 0.04, y: 0.66 },
        aim: { x: 0.82, y: 0.66 },
        plasma: { x: 0.96, y: 0.18 },
        rapidFire: { x: 0.96, y: 0.75 }
    }
};
const controlSettings = loadControlSettings();
let pendingControlBinding = null;
let mobileLayoutEditing = false;
const mobileSticks = {
    move: { x: 0, y: 0, active: false, pointerId: null },
    aim: { x: 0, y: 0, active: false, pointerId: null }
};
let bullets = [];
let enemyBullets = [];
let muzzleFlashes = [];
let enemies = [];
let tank1990 = null;
let particles = [];
let plasmaImpacts = [];
let tankTracks = [];
let lastTrackPosition = { x: player.x, y: player.y };
let powerUps = [];
let supplyDrops = [];
let supplyDropCooldown = 0;
let supplyDropWarningTicks = 0;
let weaponUnlockNoticeTimer = null;
let supplyDropPosition = null;
let spawnTimer = 0;
let powerUpNoticeTicks = 0;
const powerUpNames = {
    rapidFire: 'Rapid Fire',
    spreadShot: 'Spread Shot',
    shield: 'Shield',
    speedBoost: 'Speed Boost',
    reinforcements: 'Reinforcements',
    flamethrower: 'Flamethrower',
    health: 'Hull Repair'
};
const powerUpDropWeights = [
    { type: 'health', weight: 4 },
    { type: 'rapidFire', weight: 3 },
    { type: 'spreadShot', weight: 3 },
    { type: 'shield', weight: 3 },
    { type: 'speedBoost', weight: 3 },
    { type: 'reinforcements', weight: 2, missionOnly: true },
    { type: 'flamethrower', weight: 1, missionOnly: true }
];

function choosePowerUpDropType(includeMissionDrops) {
    const availableDrops = powerUpDropWeights.filter(drop =>
        includeMissionDrops || !drop.missionOnly
    );
    const totalWeight = availableDrops.reduce((total, drop) => total + drop.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const drop of availableDrops) {
        roll -= drop.weight;
        if (roll < 0) return drop.type;
    }
    return availableDrops[availableDrops.length - 1].type;
}

window.addEventListener('keydown', e => {
    if (pendingControlBinding) {
        e.preventDefault();
        if (e.code === 'Escape') {
            pendingControlBinding = null;
            updateBindingButtons();
            document.getElementById('binding-status').innerText = 'Pengaturan tombol dibatalkan.';
            return;
        }
        if (e.code.startsWith('Control') || e.code.startsWith('Shift')
            || e.code.startsWith('Alt') || e.code.startsWith('Meta')) return;
        const duplicateBinding = Object.keys(controlSettings.bindings).find(binding =>
            binding !== pendingControlBinding && controlSettings.bindings[binding] === e.code
        );
        if (duplicateBinding) {
            document.getElementById('binding-status').innerText =
                `Tombol ${formatKeyCode(e.code)} sudah dipakai untuk ${getBindingLabel(duplicateBinding)}.`;
            return;
        }
        controlSettings.bindings[pendingControlBinding] = e.code;
        pendingControlBinding = null;
        saveControlSettings();
        updateBindingButtons();
        updateMenuControlHints();
        document.getElementById('binding-status').innerText = 'Pengaturan tombol tersimpan.';
        return;
    }
    if (e.code === 'Escape' && mobileLayoutEditing) {
        e.preventDefault();
        finishMobileLayoutEditing();
        return;
    }
    if (e.code === 'Escape'
        && !document.getElementById('tank-customization-overlay').classList.contains('hidden')) {
        e.preventDefault();
        closeTankCustomization();
        return;
    }
    if (e.code === 'Escape'
        && (!document.getElementById('cheat-access-overlay').classList.contains('hidden')
            || !document.getElementById('cheat-menu-overlay').classList.contains('hidden'))) {
        e.preventDefault();
        closeCheatOverlays();
        return;
    }
    if (e.code === 'Escape' && !document.getElementById('settings-overlay').classList.contains('hidden')) {
        e.preventDefault();
        closeSettings();
        return;
    }
    if (!document.getElementById('tutorial-overlay').classList.contains('hidden')) {
        if (e.code === 'Escape') {
            e.preventDefault();
            closeTutorial();
            return;
        }
        if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
            e.preventDefault();
            if (!e.repeat) changeTutorialPage(e.code === 'ArrowRight' ? 1 : -1);
            return;
        }
        return;
    }
    keys[e.code] = true;
    if (e.code === 'Escape') {
        e.preventDefault();
        if (gameState === 'PLAYING') {
            pauseGame();
        } else if (gameState === 'PAUSED') {
            resumeGame();
        }
        return;
    }
    if (e.code === controlSettings.bindings.plasma) {
        e.preventDefault();
        if (!e.repeat) activatePlayerPlasmaSkill();
    }
    if (e.code === controlSettings.bindings.rapidFire) {
        e.preventDefault();
        if (!e.repeat) activatePlayerRapidFireSkill();
    }
    if (gameMode === 'tank1990' && gameState === 'PLAYING'
        && [...Object.values(controlSettings.bindings), 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
});
window.addEventListener('keyup', e => keys[e.code] = false);
canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
});
canvas.addEventListener('mousedown', () => mouse.down = true);
canvas.addEventListener('mouseup', () => mouse.down = false);

document.getElementById('start-btn').addEventListener('click', () =>
    startGame(gameState === 'GAMEOVER' ? gameMode : 'mission')
);
function resetModeButtons() {
    const dungeonButton = document.getElementById('dungeon-mode-btn');
    const tank1990Button = document.getElementById('tank-1990-mode-btn');
    dungeonButton.innerText = 'Dungeon Mode';
    dungeonButton.dataset.mode = 'dungeon';
    tank1990Button.innerText = 'Tank 1990 Mode';
    tank1990Button.dataset.mode = 'tank1990';
}

function configureGameOverModeButtons() {
    resetModeButtons();
    const dungeonButton = document.getElementById('dungeon-mode-btn');
    const tank1990Button = document.getElementById('tank-1990-mode-btn');

    if (gameMode === 'dungeon') {
        dungeonButton.innerText = 'Story Mode';
        dungeonButton.dataset.mode = 'mission';
    } else if (gameMode === 'tank1990') {
        tank1990Button.innerText = 'Story Mode';
        tank1990Button.dataset.mode = 'mission';
    }
}

function updateMenuControlHints() {
    const isMobile = window.matchMedia('(pointer: coarse)').matches;
    document.getElementById('menu-move-hint').innerHTML = isMobile
        ? 'Gerak: <span class="text-cyan-400 font-semibold">JOYSTICK KIRI</span>'
        : `Gerak: <span class="text-cyan-400 font-semibold">[${formatKeyCode(controlSettings.bindings.up)}][${formatKeyCode(controlSettings.bindings.left)}][${formatKeyCode(controlSettings.bindings.down)}][${formatKeyCode(controlSettings.bindings.right)}] / [ARROWS]</span>`;
    document.getElementById('menu-action-hint').innerHTML = isMobile
        ? 'Bidik & Tembak: <span class="text-pink-400 font-semibold">JOYSTICK KANAN</span>'
        : gameMode === 'tank1990'
        ? 'Menembak: <span class="text-pink-400 font-semibold">[SPACE]</span>'
        : 'Membidik & Menembak: <span class="text-pink-400 font-semibold">[MOUSE / KLIK KIRI]</span>';
}

updateMenuControlHints();

const tutorialPages = [
    {
        title: 'KAMU TIDAK SENDIRIAN',
        description: 'Kamu memulai misi bersama lima tank teman. Bergerak, bidik, dan tembak bersama mereka untuk mengalahkan musuh.',
        image: 'Asset/Tutorial/friends.png',
        alt: 'Tank pemain ditemani tank-tank teman di medan perang'
    },
    {
        title: 'KALAHKAN MUSUH, AMBIL POWER-UP',
        description: 'Musuh dapat menjatuhkan power-up. Dekati ikon yang muncul untuk mengambil bantuan dan memperkuat tankmu.',
        image: 'Asset/Tutorial/power-up.png',
        alt: 'Ikon power-up bintang muncul di dekat tank'
    },
    {
        title: 'HADAPI BOSS DAN BUKA SENJATANYA',
        description: 'Boss muncul setiap kali skor mencapai kelipatan 10.000. Kalahkan boss untuk membuka senjatanya di menu Customize Tank.',
        image: 'Asset/Tutorial/boss-warning.png',
        alt: 'Peringatan boss mendekat dan bar kesehatan boss'
    },
    {
        title: 'WASPADAI AIRDROP',
        description: 'Saat melawan boss, perhatikan peringatan airdrop. Power-up bisa dijatuhkan dari udara untuk membantumu bertahan.',
        image: 'Asset/Tutorial/airdrop.png',
        alt: 'Peti bantuan turun menggunakan parasut'
    },
    {
        title: 'MISI INI TERUS BERKEMBANG',
        description: 'Masih banyak fitur yang akan ditambahkan. Dungeon Mode dan Tank 1990 Mode masih dalam pengembangan, dan game ini mendukung perangkat mobile.',
        image: null,
        alt: ''
    }
];
let tutorialPageIndex = 0;

function renderTutorialPage() {
    const page = tutorialPages[tutorialPageIndex];
    const image = document.getElementById('tutorial-image');
    const finalVisual = document.getElementById('tutorial-final-visual');
    const pageNumber = tutorialPageIndex + 1;
    const isLastPage = pageNumber === tutorialPages.length;

    document.getElementById('tutorial-page-label').innerText =
        `HALAMAN ${pageNumber} / ${tutorialPages.length}`;
    document.getElementById('tutorial-page-count').innerText =
        `${pageNumber} / ${tutorialPages.length}`;
    document.getElementById('tutorial-slide-kicker').innerText =
        `BRIEFING ${String(pageNumber).padStart(2, '0')}`;
    document.getElementById('tutorial-slide-title').innerText = page.title;
    document.getElementById('tutorial-slide-description').innerText = page.description;
    image.classList.toggle('hidden', !page.image);
    finalVisual.classList.toggle('hidden', Boolean(page.image));
    if (page.image) {
        image.src = page.image;
        image.alt = page.alt;
    }
    document.getElementById('tutorial-previous-btn').disabled = tutorialPageIndex === 0;
    document.getElementById('tutorial-next-btn').innerText = isLastPage ? 'TUTUP' : 'LANJUT';
    Array.from(document.getElementById('tutorial-page-dots').children).forEach((dot, index) => {
        const isCurrentPage = index === tutorialPageIndex;
        dot.classList.toggle('is-active', isCurrentPage);
        dot.setAttribute('aria-current', isCurrentPage ? 'page' : 'false');
    });
}

function changeTutorialPage(offset) {
    const nextPage = tutorialPageIndex + offset;
    if (nextPage < 0) return;
    if (nextPage >= tutorialPages.length) {
        closeTutorial();
        return;
    }
    tutorialPageIndex = nextPage;
    renderTutorialPage();
}

function openTutorial() {
    tutorialPageIndex = 0;
    renderTutorialPage();
    const overlay = document.getElementById('tutorial-overlay');
    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
    document.getElementById('tutorial-close-btn').focus();
}

function closeTutorial() {
    const overlay = document.getElementById('tutorial-overlay');
    if (overlay.classList.contains('hidden')) return;
    overlay.classList.add('hidden');
    overlay.setAttribute('aria-hidden', 'true');
    document.getElementById('menu-tutorial-btn').focus();
}

const tutorialDots = document.getElementById('tutorial-page-dots');
tutorialPages.forEach((_, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'tutorial-page-dot';
    dot.setAttribute('aria-label', `Buka halaman tutorial ${index + 1}`);
    dot.addEventListener('click', () => {
        tutorialPageIndex = index;
        renderTutorialPage();
    });
    tutorialDots.appendChild(dot);
});
document.getElementById('menu-tutorial-btn').addEventListener('click', openTutorial);
document.getElementById('tutorial-close-btn').addEventListener('click', closeTutorial);
document.getElementById('tutorial-previous-btn').addEventListener('click', () => changeTutorialPage(-1));
document.getElementById('tutorial-next-btn').addEventListener('click', () => changeTutorialPage(1));
document.getElementById('tutorial-overlay').addEventListener('click', event => {
    if (event.target === event.currentTarget) closeTutorial();
});

document.getElementById('dungeon-mode-btn').addEventListener('click', event =>
    startGame(event.currentTarget.dataset.mode)
);
document.getElementById('tank-1990-mode-btn').addEventListener('click', event =>
    startGame(event.currentTarget.dataset.mode)
);
document.getElementById('pause-btn').addEventListener('click', pauseGame);
document.getElementById('menu-customize-tank-btn').addEventListener('click', openTankCustomization);
document.getElementById('close-tank-customization-btn').addEventListener('click', closeTankCustomization);
document.getElementById('finish-tank-customization-btn').addEventListener('click', closeTankCustomization);
document.getElementById('menu-settings-btn').addEventListener('click', openSettings);
document.getElementById('pause-settings-btn').addEventListener('click', openSettings);
document.getElementById('close-settings-btn').addEventListener('click', closeSettings);
document.getElementById('cheat-code-btn').addEventListener('click', openCheatAccess);
document.getElementById('cheat-access-form').addEventListener('submit', event => {
    event.preventDefault();
    const code = document.getElementById('cheat-code-input').value.trim().toUpperCase();
    if (code !== 'IBNU') {
        const status = document.getElementById('cheat-code-status');
        status.innerText = 'Kode Salah';
        status.classList.add('is-error');
        return;
    }
    openCheatMenu();
});
document.querySelector('#cheat-access-overlay .cheat-cancel-btn').addEventListener('click', closeCheatOverlays);
document.querySelectorAll('#cheat-access-overlay .cheat-close-btn, #cheat-menu-overlay .cheat-close-btn')
    .forEach(button => button.addEventListener('click', closeCheatOverlays));
document.getElementById('cheat-access-overlay').addEventListener('click', event => {
    if (event.target === event.currentTarget) closeCheatOverlays();
});
document.getElementById('cheat-menu-overlay').addEventListener('click', event => {
    if (event.target === event.currentTarget) closeCheatOverlays();
});
for (const input of document.querySelectorAll('[data-cheat]')) {
    input.addEventListener('change', event => {
        const name = event.currentTarget.dataset.cheat;
        cheatSettings[name] = event.currentTarget.checked;
        saveCheatSettings();
        if (name === 'unlockAll') {
            updateTankCustomizationUI();
            if (!isWeaponUnlocked(tankCustomization.weaponIndex)) applyTankCustomization(player);
        }
        document.getElementById('cheat-menu-status').innerText = 'Perubahan cheat tersimpan.';
    });
}
document.getElementById('cheat-speed-select').addEventListener('change', event => {
    cheatSettings.speedMultiplier = Number(event.currentTarget.value);
    saveCheatSettings();
    document.getElementById('cheat-menu-status').innerText = 'Kecepatan pemain diperbarui.';
});
for (const input of document.querySelectorAll('[name="cheat-character"]')) {
    input.addEventListener('change', event => {
        if (!event.currentTarget.checked) return;
        cheatSettings.character = event.currentTarget.value;
        applyPlayerCharacterMode();
        saveCheatSettings();
        document.getElementById('cheat-menu-status').innerText =
            `Character Mode aktif: ${event.currentTarget.parentElement.innerText.trim()}.`;
    });
}
document.getElementById('music-stop-btn').addEventListener('click', toggleMenuMusicFromPlayer);
document.getElementById('music-skip-btn').addEventListener('click', () => {
    if (playlistKind === 'menu') startMusicPlaylist('menu', true);
});
document.addEventListener('pointerdown', resumeMusicAfterUserGesture, true);
document.addEventListener('keydown', resumeMusicAfterUserGesture, true);
document.getElementById('show-mobile-controls').addEventListener('change', event => {
    controlSettings.showMobileControls = event.currentTarget.checked;
    saveControlSettings();
    updateMobileControlsVisibility();
});
document.getElementById('mobile-control-size').addEventListener('input', event => {
    controlSettings.mobileControlSize = Number(event.currentTarget.value);
    applyMobileControlSettings();
    saveControlSettings();
});
document.getElementById('adjust-mobile-controls-btn').addEventListener('click', beginMobileLayoutEditing);
document.getElementById('finish-mobile-layout-btn').addEventListener('click', finishMobileLayoutEditing);
document.getElementById('reset-settings-btn').addEventListener('click', resetControlSettings);
for (const button of document.querySelectorAll('.binding-btn')) {
    button.addEventListener('click', event => {
        pendingControlBinding = event.currentTarget.dataset.binding;
        updateBindingButtons();
        document.getElementById('binding-status').innerText = 'Tekan tombol keyboard baru (Esc untuk batal).';
    });
}
document.getElementById('plasma-skill-mobile-btn').addEventListener('pointerdown', event => {
    if (mobileLayoutEditing) return;
    event.preventDefault();
    activatePlayerPlasmaSkill();
});
document.getElementById('rapid-fire-skill-mobile-btn').addEventListener('pointerdown', event => {
    if (mobileLayoutEditing) return;
    event.preventDefault();
    activatePlayerRapidFireSkill();
});
document.getElementById('resume-btn').addEventListener('click', resumeGame);
document.getElementById('restart-btn').addEventListener('click', () => startGame(gameMode));
document.getElementById('exit-btn').addEventListener('click', returnToMainMenu);
document.getElementById('rotate-btn').addEventListener('click', rotateToLandscape);
initializeControlSettings();
initializeAudioSettings();
initializeTankCustomization();
applyPlayerCharacterMode();

function showGameplayControls() {
    document.getElementById('pause-btn').classList.remove('hidden');
    document.getElementById('pause-overlay').classList.add('hidden');
    updateMobileControlsVisibility();
}

function hideGameplayControls() {
    document.getElementById('pause-btn').classList.add('hidden');
    document.getElementById('pause-overlay').classList.add('hidden');
    document.getElementById('mobile-controls').classList.remove('visible');
    document.getElementById('mobile-controls').classList.remove('manual-layout');
    clearMobileSticks();
}

function getGameAudioTanks() {
    const tanks = [player, ...enemies];
    if (tank1990) tanks.push(tank1990.player, ...tank1990.enemies);
    return tanks.filter(Boolean);
}

function getManagedGameAudio() {
    const audioElements = new Set(activeSoundInstances.keys());
    for (const tank of getGameAudioTanks()) {
        if (tank.movementAudio) audioElements.add(tank.movementAudio);
    }
    if (playlistAudio) audioElements.add(playlistAudio);
    if (bossMusicAudio) audioElements.add(bossMusicAudio);
    return [...audioElements];
}

function pauseGameAudio() {
    const audioElements = getManagedGameAudio();
    pausedGameAudio = {
        playing: new Set(audioElements.filter(audio => !audio.paused)),
        audioContextWasRunning: audioCtx.state === 'running'
    };
    for (const audio of audioElements) audio.pause();
    for (const tank of getGameAudioTanks()) tank.movementAudioStarting = false;
    if (audioCtx.state === 'running') {
        audioCtx.suspend().catch(error => {
            console.error('Failed to suspend game audio:', error);
        });
    }
}

function resumeGameAudio() {
    const pausedState = pausedGameAudio;
    pausedGameAudio = null;
    if (!pausedState) return;

    if (pausedState.audioContextWasRunning && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(error => {
            console.error('Failed to resume game audio:', error);
        });
    }

    if (playlistAudio && pausedState.playing.has(playlistAudio) && !playlistAudio.error) {
        playPlaylistAudio(playlistAudio, currentPlaylistTrack, playlistKind);
    }
    if (bossMusicAudio && pausedState.playing.has(bossMusicAudio) && !bossMusicAudio.error) {
        const audio = bossMusicAudio;
        const file = bossMusicFile;
        const playback = audio.play();
        if (playback) {
            playback.catch(error => {
                if (error.name === 'AbortError') return;
                if (file) failBossMusic(audio, file, error);
            });
        }
    }
    for (const audio of activeSoundInstances.keys()) {
        if (!pausedState.playing.has(audio)) continue;
        const playback = audio.play();
        if (playback) {
            playback.catch(error => {
                if (error.name === 'AbortError') return;
                console.error('Failed to resume game sound:', error);
            });
        }
    }

    const bossAlive = enemies.some(enemy => enemy.isBoss && !enemy.isDead);
    const musicAvailable = (playlistAudio && !playlistAudio.error)
        || (bossMusicAudio && !bossMusicAudio.error);
    if (gameMode !== 'tank1990' && !musicAvailable && !bossAlive) {
        startMusicPlaylist('gameplay', true);
    }
}

function pauseGame() {
    if (gameState !== 'PLAYING') return;
    gameState = 'PAUSED';
    pauseGameAudio();
    updateModeWorkInProgress();
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
    clearMobileSticks();
    document.getElementById('pause-overlay').classList.remove('hidden');
    updateMobileControlsVisibility();
}

function resumeGame() {
    if (gameState !== 'PAUSED') return;
    gameState = 'PLAYING';
    resumeGameAudio();
    updateModeWorkInProgress();
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
    clearMobileSticks();
    document.getElementById('pause-overlay').classList.add('hidden');
    updateMobileControlsVisibility();
}

function returnToMainMenu() {
    stopBossMusic();
    stopMusicPlaylist();
    gameState = 'MENU';
    stageTransitionTicks = 0;
    document.getElementById('stage-transition-overlay').classList.add('hidden');
    updateModeWorkInProgress();
    closeTankCustomization();
    closeSettings();
    if (mobileLayoutEditing) finishMobileLayoutEditing();
    hideGameplayControls();
    stopTankMovementSound(player);
    enemies.forEach(stopTankMovementSound);
    if (tank1990) {
        stopTankMovementSound(tank1990.player);
        tank1990.enemies.forEach(stopTankMovementSound);
    }
    gameMode = 'mission';
    resetModeButtons();
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
    document.getElementById('menu-title').innerText = 'TANK BATTLE';
    document.getElementById('menu-subtitle').innerText =
        'Anda bisa mengakses game ini di browser HP anda dengan masuk ke link ini https://tank-battles.netlify.app , Game ini di buat oleh Ibnu Yusuf Saputra 2605110013 sebagai tugas akhir untuk mata kuliah Pemrograman Kuliah Dasar dengan dosen pengampu : Septian Eko Prasetyo S.Pd M.eng';
    document.getElementById('start-btn').innerText = 'MULAI MISI';
    updateMenuControlHints();
    document.getElementById('final-stats').classList.add('hidden');
    document.getElementById('menu-overlay').classList.remove('hidden');
    startMusicPlaylist('menu', true);
}

function clearMobileSticks() {
    for (const name of ['move', 'aim']) {
        const stick = mobileSticks[name];
        stick.x = 0;
        stick.y = 0;
        stick.active = false;
        stick.pointerId = null;
        document.querySelector(`#${name}-stick .stick-thumb`).style.transform = 'translate(0, 0)';
    }
    mouse.down = false;
    keys.Space = false;
    if (tank1990 && tank1990.player) tank1990.player.retroAimAngle = null;
    keys = {};
}

function loadControlSettings() {
    let saved = {};
    const storedSettings = localStorage.getItem('tank_battle_controls');
    if (storedSettings) {
        try {
            const parsed = JSON.parse(storedSettings);
            if (parsed && typeof parsed === 'object') saved = parsed;
        } catch (error) {
            console.warn('Saved control settings are invalid; using defaults.', error);
        }
    }
    const settings = {
        bindings: { ...defaultControlSettings.bindings },
        showMobileControls: defaultControlSettings.showMobileControls,
        mobileControlSize: defaultControlSettings.mobileControlSize,
        mobilePositions: {
            move: { ...defaultControlSettings.mobilePositions.move },
            aim: { ...defaultControlSettings.mobilePositions.aim },
            plasma: { ...defaultControlSettings.mobilePositions.plasma },
            rapidFire: { ...defaultControlSettings.mobilePositions.rapidFire }
        }
    };
    if (saved.bindings && typeof saved.bindings === 'object') {
        for (const direction of Object.keys(settings.bindings)) {
            if (typeof saved.bindings[direction] === 'string'
                && /^[A-Za-z][A-Za-z0-9]*$/.test(saved.bindings[direction])) {
                settings.bindings[direction] = saved.bindings[direction];
            }
        }
    }
    if (typeof saved.showMobileControls === 'boolean') {
        settings.showMobileControls = saved.showMobileControls;
    }
    if (Number.isFinite(saved.mobileControlSize)) {
        settings.mobileControlSize = Math.max(0, Math.min(100, saved.mobileControlSize));
    }
    if (saved.mobilePositions && typeof saved.mobilePositions === 'object') {
        for (const name of ['move', 'aim', 'plasma', 'rapidFire']) {
            const position = saved.mobilePositions[name];
            if (position && Number.isFinite(position.x) && Number.isFinite(position.y)) {
                settings.mobilePositions[name] = {
                    x: Math.max(0, Math.min(1, position.x)),
                    y: Math.max(0, Math.min(1, position.y))
                };
            }
        }
    }
    return settings;
}

function saveControlSettings() {
    localStorage.setItem('tank_battle_controls', JSON.stringify(controlSettings));
}

function getBindingLabel(binding) {
    return {
        up: 'atas',
        left: 'kiri',
        down: 'bawah',
        right: 'kanan',
        plasma: 'skill Plasma Cannon',
        rapidFire: 'skill Rapid Fire'
    }[binding];
}

function formatKeyCode(code) {
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    const labels = {
        ArrowUp: '↑', ArrowLeft: '←', ArrowDown: '↓', ArrowRight: '→',
        Space: 'SPACE', Enter: 'ENTER', Tab: 'TAB', Backspace: 'BACKSPACE'
    };
    return labels[code] || code.toUpperCase();
}

function initializeControlSettings() {
    document.getElementById('show-mobile-controls').checked = controlSettings.showMobileControls;
    document.getElementById('mobile-control-size').value = controlSettings.mobileControlSize;
    updateBindingButtons();
    applyMobileControlSettings();
    updateMobileControlsVisibility();
    window.addEventListener('resize', applyMobileControlSettings);
}

function loadTankCustomization() {
    let saved = {};
    const storedCustomization = localStorage.getItem('tank_battle_customization');
    if (storedCustomization) {
        try {
            const parsed = JSON.parse(storedCustomization);
            if (parsed && typeof parsed === 'object') saved = parsed;
        } catch (error) {
            console.warn('Saved tank customization is invalid; using defaults.', error);
        }
    }
    return {
        colorCode: enemyTankColors.includes(saved.colorCode)
            ? saved.colorCode
            : defaultTankCustomization.colorCode,
        hullIndex: Number.isInteger(saved.hullIndex) && saved.hullIndex >= 0 && saved.hullIndex < 8
            ? saved.hullIndex
            : defaultTankCustomization.hullIndex,
        weaponIndex: Number.isInteger(saved.weaponIndex)
            && saved.weaponIndex >= 0
            && saved.weaponIndex < 8
            && isWeaponUnlocked(saved.weaponIndex)
            ? saved.weaponIndex
            : defaultTankCustomization.weaponIndex
    };
}

function saveTankCustomization() {
    localStorage.setItem('tank_battle_customization', JSON.stringify(tankCustomization));
}

function applyTankCustomization(tank) {
    if (!isWeaponUnlocked(tankCustomization.weaponIndex)) {
        tankCustomization.weaponIndex = defaultTankCustomization.weaponIndex;
    }
    const colorSet = enemyTankSprites.find(group => group.colorCode === tankCustomization.colorCode);
    if (!colorSet) throw new Error(`Unknown tank color code: ${tankCustomization.colorCode}`);
    tank.colorCode = tankCustomization.colorCode;
    tank.color = enemyTankPalette[tankCustomization.colorCode];
    tank.hullIndex = tankCustomization.hullIndex;
    tank.gunIndex = tankCustomization.weaponIndex;
    tank.defaultGunIndex = tankCustomization.weaponIndex;
    tank.hullImage = colorSet.hulls[tank.hullIndex];
    tank.gunImage = colorSet.guns[tank.gunIndex];
}

function updateTankCustomizationUI() {
    const hullOptions = document.getElementById('tank-hull-options');
    hullOptions.replaceChildren();
    for (let index = 0; index < 8; index++) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tank-hull-option';
        button.innerText = `HULL ${index + 1}`;
        button.setAttribute('aria-pressed', String(tankCustomization.hullIndex === index));
        if (tankCustomization.hullIndex === index) button.classList.add('is-selected');
        button.addEventListener('click', () => {
            tankCustomization.hullIndex = index;
            saveTankCustomization();
            updateTankCustomizationUI();
            renderTankCustomizationPreview();
        });
        hullOptions.appendChild(button);
    }

    const colorOptions = document.getElementById('tank-color-options');
    colorOptions.replaceChildren();
    for (const colorCode of enemyTankColors) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tank-color-option';
        button.style.backgroundColor = enemyTankPalette[colorCode];
        button.title = `Warna ${colorCode}`;
        button.setAttribute('aria-label', `Warna tank ${colorCode}`);
        button.setAttribute('aria-pressed', String(tankCustomization.colorCode === colorCode));
        if (tankCustomization.colorCode === colorCode) button.classList.add('is-selected');
        button.addEventListener('click', () => {
            tankCustomization.colorCode = colorCode;
            saveTankCustomization();
            updateTankCustomizationUI();
            renderTankCustomizationPreview();
        });
        colorOptions.appendChild(button);
    }

    const weaponOptions = document.getElementById('tank-weapon-options');
    weaponOptions.replaceChildren();
    const colorSet = enemyTankSprites.find(group => group.colorCode === tankCustomization.colorCode);
    for (let index = 0; index < 8; index++) {
        const locked = !isWeaponUnlocked(index);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tank-weapon-option';
        button.disabled = locked;
        button.setAttribute('aria-pressed', String(tankCustomization.weaponIndex === index));
        if (tankCustomization.weaponIndex === index) button.classList.add('is-selected');

        const image = document.createElement('img');
        image.src = colorSet.guns[index].src;
        image.alt = '';
        image.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.innerText = index === 1
            ? 'Plasma Cannon'
            : index === 5 ? 'Rapid Fire Cannon'
            : index === 7 ? 'Flamethrower' : `Weapon ${index + 1}`;
        button.append(image, label);
        if (locked) {
            const lockTag = document.createElement('span');
            lockTag.className = 'weapon-lock-tag';
            lockTag.innerText = 'LOCKED';
            button.appendChild(lockTag);
        }
        button.addEventListener('click', () => {
            if (!isWeaponUnlocked(index)) return;
            tankCustomization.weaponIndex = index;
            saveTankCustomization();
            updateTankCustomizationUI();
            renderTankCustomizationPreview();
        });
        weaponOptions.appendChild(button);
    }

    const weaponLockMessages = [];
    if (!plasmaCannonUnlocked) {
        weaponLockMessages.push('Kalahkan Boss Nova untuk membuka Plasma Cannon dan skill Raygun.');
    }
    if (!rapidFireCannonUnlocked) {
        weaponLockMessages.push('Kalahkan Boss Tempest untuk membuka Rapid Fire Cannon.');
    }
    if (!flamethrowerUnlocked) {
        weaponLockMessages.push('Kalahkan Boss Inferno untuk membuka Flamethrower.');
    }
    document.getElementById('weapon-lock-message').innerText = weaponLockMessages.join(' ');
    document.getElementById('customization-summary').innerText =
        `HULL ${tankCustomization.hullIndex + 1}  |  WARNA ${tankCustomization.colorCode}  |  ${
            tankCustomization.weaponIndex === 1
                ? 'PLASMA CANNON'
                : tankCustomization.weaponIndex === 5
                ? 'RAPID FIRE CANNON'
                : tankCustomization.weaponIndex === 7
                ? 'FLAMETHROWER'
                : `WEAPON ${tankCustomization.weaponIndex + 1}`
        }`;
}

function renderTankCustomizationPreview() {
    const preview = document.getElementById('tank-custom-preview');
    const bounds = preview.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const pixelRatio = window.devicePixelRatio || 1;
    const width = Math.round(bounds.width * pixelRatio);
    const height = Math.round(bounds.height * pixelRatio);
    if (preview.width !== width || preview.height !== height) {
        preview.width = width;
        preview.height = height;
    }

    const previewContext = preview.getContext('2d');
    previewContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    previewContext.clearRect(0, 0, bounds.width, bounds.height);
    const groundGlow = previewContext.createRadialGradient(
        bounds.width / 2, bounds.height * 0.72, 4,
        bounds.width / 2, bounds.height * 0.72, bounds.width * 0.38
    );
    groundGlow.addColorStop(0, 'rgba(34, 211, 238, 0.2)');
    groundGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    previewContext.fillStyle = groundGlow;
    previewContext.fillRect(0, 0, bounds.width, bounds.height);

    const size = Math.min(bounds.height * 0.72, bounds.width * 0.52);
    const centerX = bounds.width / 2;
    const centerY = bounds.height * 0.54;
    const colorSet = enemyTankSprites.find(group => group.colorCode === tankCustomization.colorCode);
    const hullImage = colorSet.hulls[tankCustomization.hullIndex];
    const gunImage = colorSet.guns[tankCustomization.weaponIndex];

    previewContext.save();
    previewContext.translate(centerX, centerY);
    previewContext.fillStyle = 'rgba(0, 0, 0, 0.42)';
    previewContext.beginPath();
    previewContext.ellipse(0, size * 0.36, size * 0.38, size * 0.12, 0, 0, Math.PI * 2);
    previewContext.fill();
    previewContext.fillStyle = '#111827';
    previewContext.fillRect(-size * 0.42, -size * 0.38, size * 0.16, size * 0.78);
    previewContext.fillRect(size * 0.26, -size * 0.38, size * 0.16, size * 0.78);
    if (hullImage.complete && hullImage.naturalWidth > 0) {
        previewContext.shadowColor = enemyTankPalette[tankCustomization.colorCode];
        previewContext.shadowBlur = 12;
        previewContext.drawImage(hullImage, -size / 2, -size / 2, size, size);
        previewContext.shadowBlur = 0;
    } else {
        previewContext.fillStyle = enemyTankPalette[tankCustomization.colorCode];
        previewContext.fillRect(-size * 0.34, -size * 0.48, size * 0.68, size * 0.96);
    }

    previewContext.translate(0, enemyHullMountY[tankCustomization.hullIndex] * size);
    if (gunImage.complete && gunImage.naturalWidth > 0) {
        const imageScale = size / 256;
        const gunWidth = gunImage.naturalWidth * imageScale;
        const gunHeight = gunImage.naturalHeight * imageScale;
        const pivotY = enemyGunPivotY[tankCustomization.weaponIndex] * gunHeight;
        previewContext.drawImage(gunImage, -gunWidth / 2, -pivotY, gunWidth, gunHeight);
    } else {
        previewContext.fillStyle = '#cbd5e1';
        previewContext.fillRect(-size * 0.035, -size * 0.55, size * 0.07, size * 0.5);
    }
    previewContext.restore();
}

function openTankCustomization() {
    updateTankCustomizationUI();
    document.getElementById('tank-customization-overlay').classList.remove('hidden');
    renderTankCustomizationPreview();
}

function closeTankCustomization() {
    document.getElementById('tank-customization-overlay').classList.add('hidden');
}

function initializeTankCustomization() {
    updateTankCustomizationUI();
    document.getElementById('randomize-tank-btn').addEventListener('click', randomizeTankCustomization);
    for (const colorSet of enemyTankSprites) {
        for (const image of [...colorSet.hulls, ...colorSet.guns]) {
            image.addEventListener('load', renderTankCustomizationPreview);
        }
    }
    window.addEventListener('resize', renderTankCustomizationPreview);
}

function randomizeTankCustomization() {
    const randomDifferentChoice = (currentIndex, optionCount) => {
        const nextIndex = Math.floor(Math.random() * (optionCount - 1));
        return nextIndex >= currentIndex ? nextIndex + 1 : nextIndex;
    };
    const colorIndex = enemyTankColors.indexOf(tankCustomization.colorCode);
    const availableWeapons = Array.from({ length: 8 }, (_, index) => index)
        .filter(isWeaponUnlocked);
    const alternativeWeapons = availableWeapons.filter(index =>
        index !== tankCustomization.weaponIndex
    );
    tankCustomization.hullIndex = randomDifferentChoice(tankCustomization.hullIndex, 8);
    tankCustomization.colorCode = enemyTankColors[
        randomDifferentChoice(colorIndex, enemyTankColors.length)
    ];
    tankCustomization.weaponIndex = alternativeWeapons[
        Math.floor(Math.random() * alternativeWeapons.length)
    ];
    saveTankCustomization();
    updateTankCustomizationUI();
    renderTankCustomizationPreview();
}

function unlockFlamethrower() {
    if (flamethrowerUnlocked) return;
    flamethrowerUnlocked = true;
    localStorage.setItem('tank_battle_flamethrower_unlocked', 'true');
    updateTankCustomizationUI();
    showWeaponUnlockNotice('FLAMETHROWER TERBUKA! Anda telah mengalahkan Boss Inferno.');
}

function unlockPlasmaCannon() {
    if (plasmaCannonUnlocked) return;
    plasmaCannonUnlocked = true;
    localStorage.setItem('tank_battle_plasma_unlocked', 'true');
    updateTankCustomizationUI();
    showWeaponUnlockNotice('PLASMA CANNON TERBUKA! Anda telah mengalahkan Boss Nova.');
}

function unlockRapidFireCannon() {
    if (rapidFireCannonUnlocked) return;
    rapidFireCannonUnlocked = true;
    localStorage.setItem('tank_battle_rapidfire_unlocked', 'true');
    updateTankCustomizationUI();
    showWeaponUnlockNotice('RAPID FIRE CANNON TERBUKA! Anda telah mengalahkan Boss Tempest.');
}

function showWeaponUnlockNotice(message) {
    const notice = document.getElementById('weapon-unlock-notice');
    notice.innerText = message;
    notice.classList.remove('hidden');
    window.clearTimeout(weaponUnlockNoticeTimer);
    weaponUnlockNoticeTimer = window.setTimeout(() => {
        notice.classList.add('hidden');
    }, 5000);
}

function updateBindingButtons() {
    for (const button of document.querySelectorAll('.binding-btn')) {
        const direction = button.dataset.binding;
        button.innerText = pendingControlBinding === direction
            ? 'Tekan tombol...'
            : formatKeyCode(controlSettings.bindings[direction]);
        button.classList.toggle('is-listening', pendingControlBinding === direction);
    }
}

function saveCheatSettings() {
    localStorage.setItem('tank_battle_cheats', JSON.stringify(cheatSettings));
}

function applyPlayerCharacterMode() {
    player.characterMode = cheatSettings.character;
    player.characterAnimationTicks = 0;
    player.characterSoundCooldown = 0;
    player.characterIdleSoundCooldown = 90;
    player.dinoChargeTicks = 0;
    player.dinoAttackCooldown = 0;
    player.dinoChargeHitTargets.clear();
    player.maxHealth = cheatSettings.character === 'dino' ? bossBaseHealth : 100;
    player.health = cheatSettings.character === 'dino'
        ? player.maxHealth
        : Math.min(player.maxHealth, player.health);
    player.radius = cheatSettings.character === 'dino'
        ? bossTankSize * 0.42
        : enemyTankSize * 0.39;
}

function updateCheatMenuControls() {
    for (const input of document.querySelectorAll('[data-cheat]')) {
        input.checked = Boolean(cheatSettings[input.dataset.cheat]);
    }
    document.getElementById('cheat-speed-select').value = String(cheatSettings.speedMultiplier);
    for (const input of document.querySelectorAll('[name="cheat-character"]')) {
        input.checked = input.value === cheatSettings.character;
    }
}

function openCheatAccess() {
    document.getElementById('cheat-code-status').innerText = '';
    document.getElementById('cheat-code-status').classList.remove('is-error');
    document.getElementById('cheat-code-input').value = '';
    document.getElementById('cheat-access-overlay').classList.remove('hidden');
    document.getElementById('cheat-code-input').focus();
}

function closeCheatOverlays() {
    document.getElementById('cheat-access-overlay').classList.add('hidden');
    document.getElementById('cheat-menu-overlay').classList.add('hidden');
    document.getElementById('cheat-code-btn').focus();
}

function openCheatMenu() {
    updateCheatMenuControls();
    document.getElementById('cheat-access-overlay').classList.add('hidden');
    document.getElementById('cheat-menu-overlay').classList.remove('hidden');
    document.querySelector('#cheat-menu-overlay .cheat-close-btn').focus();
}

function applyMobileControlSettings() {
    const controls = document.getElementById('mobile-controls');
    controls.style.setProperty('--mobile-control-scale', controlSettings.mobileControlSize / 100);
    document.getElementById('mobile-control-size').value = controlSettings.mobileControlSize;
    document.getElementById('mobile-control-size-value').value = `${controlSettings.mobileControlSize}%`;
    const controlElements = {
        move: document.querySelector('#move-stick').parentElement,
        aim: document.querySelector('#aim-stick').parentElement,
        plasma: document.getElementById('plasma-skill-mobile-btn'),
        rapidFire: document.getElementById('rapid-fire-skill-mobile-btn')
    };
    for (const [name, element] of Object.entries(controlElements)) {
        const position = controlSettings.mobilePositions[name];
        const bounds = document.getElementById('game-container').getBoundingClientRect();
        const scale = controlSettings.mobileControlSize / 100;
        const fallbackSize = name === 'plasma' || name === 'rapidFire' ? 76 : 0;
        const width = element.offsetWidth || fallbackSize;
        const height = element.offsetHeight || fallbackSize;
        const maxX = Math.max(0, bounds.width - width * scale);
        const maxY = Math.max(0, bounds.height - height * scale);
        element.style.setProperty('--control-left', `${position.x * maxX}px`);
        element.style.setProperty('--control-top', `${position.y * maxY}px`);
    }
}

function updateMobileControlsVisibility() {
    const controls = document.getElementById('mobile-controls');
    const mobileViewport = window.matchMedia('(pointer: coarse)').matches
        || window.innerWidth <= 1200;
    const shouldShow = mobileLayoutEditing
        || ((gameState === 'PLAYING' || gameState === 'PAUSED')
            && controlSettings.showMobileControls
            && mobileViewport);
    controls.classList.toggle('visible', shouldShow);
    if (shouldShow) applyMobileControlSettings();
}

function hasPlayerPlasmaSkill() {
    return !player.isDead
        && (gameState === 'PLAYING' || gameState === 'PAUSED' || gameState === 'TRANSITIONING')
        && gameMode === 'mission'
        && plasmaCannonUnlocked
        && player.defaultGunIndex === 1
        && player.gunIndex === 1;
}

function hasPlayerRapidFireSkill() {
    return !player.isDead
        && (gameState === 'PLAYING' || gameState === 'PAUSED' || gameState === 'TRANSITIONING')
        && gameMode === 'mission'
        && isWeaponUnlocked(5)
        && player.defaultGunIndex === 5
        && player.gunIndex === 5;
}

function updatePlasmaSkillUi() {
    const available = hasPlayerPlasmaSkill();
    const chargeTicks = player.plasmaSkillChargeTicks;
    const beamTicks = player.plasmaSkillBeamTicks;
    const cooldownTicks = player.plasmaSkillCooldown;
    const keyLabel = formatKeyCode(controlSettings.bindings.plasma);
    const status = chargeTicks > 0
        ? `CHARGING ${Math.ceil(chargeTicks / 60)}s`
        : beamTicks > 0
            ? 'FIRING'
            : cooldownTicks > 0
                ? `COOLDOWN ${Math.ceil(cooldownTicks / 60)}s`
                : `READY [${keyLabel}]`;
    document.getElementById('plasma-skill-hud').classList.toggle('hidden', !available);
    document.getElementById('plasma-skill-status').innerText = status;
    const mobileButton = document.getElementById('plasma-skill-mobile-btn');
    const shouldHideMobileButton = !available && !mobileLayoutEditing;
    const wasHidden = mobileButton.classList.contains('hidden');
    mobileButton.classList.toggle('hidden', shouldHideMobileButton);
    if (wasHidden !== shouldHideMobileButton) applyMobileControlSettings();
    mobileButton.disabled = !mobileLayoutEditing && (
        !available
        || gameState !== 'PLAYING'
        || chargeTicks > 0
        || beamTicks > 0
        || cooldownTicks > 0
    );
    mobileButton.title = `Plasma Raygun: ${status}`;
    document.getElementById('plasma-skill-mobile-status').innerText = status
        .replace(/^COOLDOWN /, '');
    if (mobileLayoutEditing) document.getElementById('plasma-skill-mobile-status').innerText = 'GESER';
}

function updateRapidFireSkillUi() {
    const available = hasPlayerRapidFireSkill();
    const status = player.rapidFireSkillTicks > 0
        ? `ACTIVE ${Math.ceil(player.rapidFireSkillTicks / 60)}s`
        : player.rapidFireSkillCooldown > 0
            ? `COOLDOWN ${Math.ceil(player.rapidFireSkillCooldown / 60)}s`
            : `READY [${formatKeyCode(controlSettings.bindings.rapidFire)}]`;
    document.getElementById('rapid-fire-skill-hud').classList.toggle('hidden', !available);
    document.getElementById('rapid-fire-skill-status').innerText = status;
    const mobileButton = document.getElementById('rapid-fire-skill-mobile-btn');
    const shouldHideMobileButton = !available && !mobileLayoutEditing;
    const wasHidden = mobileButton.classList.contains('hidden');
    mobileButton.classList.toggle('hidden', shouldHideMobileButton);
    if (wasHidden !== shouldHideMobileButton) applyMobileControlSettings();
    mobileButton.disabled = !mobileLayoutEditing && (
        !available
        || gameState !== 'PLAYING'
        || player.rapidFireSkillTicks > 0
        || player.rapidFireSkillCooldown > 0
    );
    mobileButton.title = `Rapid Fire: ${status}`;
    document.getElementById('rapid-fire-skill-mobile-status').innerText = status
        .replace(/^COOLDOWN /, '')
        .replace(/^ACTIVE /, '');
    if (mobileLayoutEditing) document.getElementById('rapid-fire-skill-mobile-status').innerText = 'GESER';
}

function activatePlayerPlasmaSkill() {
    if (gameState !== 'PLAYING'
        || !hasPlayerPlasmaSkill()
        || player.isDead
        || player.plasmaSkillCooldown > 0
        || player.plasmaSkillChargeTicks > 0
        || player.plasmaSkillBeamTicks > 0) return;
    player.plasmaSkillCooldown = 420;
    player.plasmaSkillChargeTicks = novaCannonChargeTicks;
    player.plasmaSkillAngle = player.gunAngle;
    player.plasmaSkillHitTargets = new Set();
    playTankWeaponSound(player, 'charge');
    updatePlasmaSkillUi();
}

function activatePlayerRapidFireSkill() {
    if (gameState !== 'PLAYING'
        || !hasPlayerRapidFireSkill()
        || player.rapidFireSkillCooldown > 0
        || player.rapidFireSkillTicks > 0) return;
    player.rapidFireSkillTicks = 600;
    if (cheatSettings.character === 'tank') {
        playTankWeaponSound(player, 'charge');
    } else {
        playCharacterSound(cheatSettings.character, 'attack');
    }
    updateRapidFireSkillUi();
}

function updatePlayerRapidFireSkill() {
    if (player.rapidFireSkillTicks > 0) {
        player.rapidFireSkillTicks--;
        if (player.rapidFireSkillTicks === 0) player.rapidFireSkillCooldown = 420;
    } else if (player.rapidFireSkillCooldown > 0) {
        player.rapidFireSkillCooldown--;
    }
}

function damagePlayerPlasmaCannonTargets() {
    const directionX = Math.cos(player.plasmaSkillAngle);
    const directionY = Math.sin(player.plasmaSkillAngle);
    for (const target of enemies) {
        if (target.isDead || target.isFriendly || player.plasmaSkillHitTargets.has(target)) continue;
        const deltaX = shortestWorldDelta(player.x, target.x);
        const deltaY = shortestWorldDelta(player.y, target.y);
        const alongBeam = deltaX * directionX + deltaY * directionY;
        const acrossBeam = Math.abs(deltaX * -directionY + deltaY * directionX);
        if (alongBeam <= 0
            || alongBeam > novaCannonRange
            || acrossBeam > target.radius + novaCannonBeamWidth / 2) continue;

        player.plasmaSkillHitTargets.add(target);
        target.health -= 55;
        particles.push({
            x: target.x,
            y: target.y,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            life: 15,
            color: '#67e8f9'
        });
        if (target.health <= 0) {
            rewardEnemyKill(target);
            beginTankDeath(target);
            if (gameState !== 'PLAYING') return;
        }
    }
}

function updatePlayerPlasmaSkill() {
    if (player.plasmaSkillCooldown > 0) player.plasmaSkillCooldown--;
    if (player.plasmaSkillChargeTicks > 0) {
        player.plasmaSkillAngle = player.gunAngle;
        player.plasmaSkillChargeTicks--;
        if (player.plasmaSkillChargeTicks === 0) {
            player.plasmaSkillBeamTicks = novaCannonDurationTicks;
            playTankWeaponSound(player, 'plasma', 0.5);
        }
    }
    if (player.plasmaSkillBeamTicks > 0) {
        damagePlayerPlasmaCannonTargets();
        if (gameState !== 'PLAYING') return;
        player.plasmaSkillBeamTicks--;
    }
}

function drawPlayerPlasmaCannonSkill() {
    const isCharging = player.plasmaSkillChargeTicks > 0;
    const isFiring = player.plasmaSkillBeamTicks > 0;
    if (!isCharging && !isFiring) return;

    ctx.save();
    ctx.rotate(player.plasmaSkillAngle);
    ctx.globalCompositeOperation = 'lighter';
    if (isCharging) {
        const progress = 1 - player.plasmaSkillChargeTicks / novaCannonChargeTicks;
        ctx.globalAlpha = 0.55 + Math.sin(player.plasmaSkillChargeTicks * 0.35) * 0.12;
        ctx.shadowBlur = 16 + progress * 30;
        ctx.shadowColor = '#22d3ee';
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 8 + progress * 20;
        ctx.setLineDash([24, 14]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(novaCannonRange, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        const chargeGlow = ctx.createRadialGradient(0, 0, 5, 0, 0, 20 + progress * 26);
        chargeGlow.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        chargeGlow.addColorStop(0.35, 'rgba(103, 232, 249, 0.86)');
        chargeGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = chargeGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 20 + progress * 26, 0, Math.PI * 2);
        ctx.fill();
    } else {
        const beamGradient = ctx.createLinearGradient(0, 0, novaCannonRange, 0);
        beamGradient.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        beamGradient.addColorStop(0.12, 'rgba(103, 232, 249, 0.96)');
        beamGradient.addColorStop(0.72, 'rgba(34, 211, 238, 0.76)');
        beamGradient.addColorStop(1, 'rgba(8, 145, 178, 0.12)');
        ctx.globalAlpha = Math.min(0.9, player.plasmaSkillBeamTicks / 12);
        ctx.shadowBlur = 42;
        ctx.shadowColor = '#22d3ee';
        ctx.strokeStyle = beamGradient;
        ctx.lineWidth = novaCannonBeamWidth;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(novaCannonRange, 0);
        ctx.stroke();
        ctx.shadowBlur = 24;
        ctx.shadowColor = '#cffafe';
        ctx.strokeStyle = '#cffafe';
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(novaCannonRange * 0.9, 0);
        ctx.stroke();
    }
    ctx.restore();
}

function openSettings() {
    document.getElementById('settings-overlay').classList.remove('hidden');
    document.getElementById('binding-status').innerText =
        'Tombol panah tetap bisa digunakan sebagai kontrol alternatif.';
    pendingControlBinding = null;
    updateBindingButtons();
}

function closeSettings() {
    document.getElementById('settings-overlay').classList.add('hidden');
    pendingControlBinding = null;
    updateBindingButtons();
}

function resetControlSettings() {
    Object.assign(controlSettings, {
        bindings: { ...defaultControlSettings.bindings },
        showMobileControls: defaultControlSettings.showMobileControls,
        mobileControlSize: defaultControlSettings.mobileControlSize,
        mobilePositions: {
            move: { ...defaultControlSettings.mobilePositions.move },
            aim: { ...defaultControlSettings.mobilePositions.aim },
            plasma: { ...defaultControlSettings.mobilePositions.plasma },
            rapidFire: { ...defaultControlSettings.mobilePositions.rapidFire }
        }
    });
    resetAudioSettings();
    document.getElementById('show-mobile-controls').checked = controlSettings.showMobileControls;
    document.getElementById('binding-status').innerText = 'Pengaturan dikembalikan ke default.';
    saveControlSettings();
    updateBindingButtons();
    updateMenuControlHints();
    applyMobileControlSettings();
    updateMobileControlsVisibility();
}

function beginMobileLayoutEditing() {
    closeSettings();
    mobileLayoutEditing = true;
    const controls = document.getElementById('mobile-controls');
    controls.classList.add('manual-layout');
    document.getElementById('mobile-layout-editor').classList.remove('hidden');
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
    applyMobileControlSettings();
    updateMobileControlsVisibility();
}

function finishMobileLayoutEditing() {
    if (!mobileLayoutEditing) return;
    mobileLayoutEditing = false;
    document.getElementById('mobile-controls').classList.remove('manual-layout');
    document.getElementById('mobile-layout-editor').classList.add('hidden');
    applyMobileControlSettings();
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
    saveControlSettings();
    updateMobileControlsVisibility();
}

function isMovementKeyPressed(direction) {
    const arrowKeys = { up: 'ArrowUp', left: 'ArrowLeft', down: 'ArrowDown', right: 'ArrowRight' };
    return Boolean(keys[controlSettings.bindings[direction]] || keys[arrowKeys[direction]]);
}

function updateAimFromStick() {
    const aim = mobileSticks.aim;
    if (!aim.active || Math.hypot(aim.x, aim.y) < 0.18) {
        mouse.down = false;
        keys.Space = false;
        if (tank1990 && tank1990.player) tank1990.player.retroAimAngle = null;
        return;
    }

    const angle = Math.atan2(aim.y, aim.x);
    if (gameMode === 'tank1990' && tank1990) {
        tank1990.player.retroAimAngle = angle;
        keys.Space = true;
        return;
    }

    const aimDistance = Math.max(canvas.width, canvas.height);
    mouse.x = player.x + Math.cos(angle) * aimDistance - camera.x;
    mouse.y = player.y + Math.sin(angle) * aimDistance - camera.y;
    mouse.down = true;
}

function updateStickFromPointer(name, event) {
    const stick = mobileSticks[name];
    const ring = document.querySelector(`#${name}-stick .stick-ring`);
    const rect = ring.getBoundingClientRect();
    const maxTravel = rect.width * 0.28;
    const deltaX = event.clientX - (rect.left + rect.width / 2);
    const deltaY = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(deltaX, deltaY);
    const scale = distance > maxTravel ? maxTravel / distance : 1;
    const thumbX = deltaX * scale;
    const thumbY = deltaY * scale;
    stick.x = thumbX / maxTravel;
    stick.y = thumbY / maxTravel;
    stick.active = true;
    ring.querySelector('.stick-thumb').style.transform = `translate(${thumbX}px, ${thumbY}px)`;

    if (name === 'aim') {
        updateAimFromStick();
    } else if (gameMode === 'tank1990') {
        keys.ArrowUp = stick.y < -0.25 && Math.abs(stick.y) >= Math.abs(stick.x);
        keys.ArrowDown = stick.y > 0.25 && Math.abs(stick.y) >= Math.abs(stick.x);
        keys.ArrowLeft = stick.x < -0.25 && Math.abs(stick.x) > Math.abs(stick.y);
        keys.ArrowRight = stick.x > 0.25 && Math.abs(stick.x) > Math.abs(stick.y);
    }
}

function releaseStick(name) {
    const stick = mobileSticks[name];
    stick.x = 0;
    stick.y = 0;
    stick.active = false;
    stick.pointerId = null;
    document.querySelector(`#${name}-stick .stick-thumb`).style.transform = 'translate(0, 0)';
    if (name === 'aim') updateAimFromStick();
    if (name === 'move' && gameMode === 'tank1990') {
        keys.ArrowUp = false;
        keys.ArrowDown = false;
        keys.ArrowLeft = false;
        keys.ArrowRight = false;
    }
}

function registerMobileControlDrag(name, element) {
    element.addEventListener('pointerdown', event => {
        if (!mobileLayoutEditing) return;
        event.preventDefault();
        element.setPointerCapture(event.pointerId);
        element.dataset.dragX = event.clientX;
        element.dataset.dragY = event.clientY;
        element.dataset.startX = controlSettings.mobilePositions[name].x;
        element.dataset.startY = controlSettings.mobilePositions[name].y;
    });
    element.addEventListener('pointermove', event => {
        if (!mobileLayoutEditing || !element.hasPointerCapture(event.pointerId)) return;
        event.preventDefault();
        const bounds = document.getElementById('game-container').getBoundingClientRect();
        const scale = controlSettings.mobileControlSize / 100;
        const width = element.offsetWidth || 76;
        const height = element.offsetHeight || 76;
        const availableWidth = Math.max(1, bounds.width - width * scale);
        const availableHeight = Math.max(1, bounds.height - height * scale);
        const x = Number(element.dataset.startX)
            + (event.clientX - Number(element.dataset.dragX)) / availableWidth;
        const y = Number(element.dataset.startY)
            + (event.clientY - Number(element.dataset.dragY)) / availableHeight;
        controlSettings.mobilePositions[name] = {
            x: Math.max(0, Math.min(1, x)),
            y: Math.max(0, Math.min(1, y))
        };
        applyMobileControlSettings();
    });
}

for (const name of ['move', 'aim']) {
    const wrap = document.querySelector(`#${name}-stick`).parentElement;
    registerMobileControlDrag(name, wrap);
    const stickElement = document.querySelector(`#${name}-stick .stick-ring`);
    stickElement.addEventListener('pointerdown', event => {
        if (mobileLayoutEditing || gameState !== 'PLAYING') return;
        event.preventDefault();
        mobileSticks[name].pointerId = event.pointerId;
        stickElement.setPointerCapture(event.pointerId);
        updateStickFromPointer(name, event);
    });
    stickElement.addEventListener('pointermove', event => {
        if (mobileSticks[name].pointerId !== event.pointerId) return;
        event.preventDefault();
        updateStickFromPointer(name, event);
    });
    const endStick = event => {
        if (mobileSticks[name].pointerId !== event.pointerId) return;
        event.preventDefault();
        releaseStick(name);
    };
    stickElement.addEventListener('pointerup', endStick);
    stickElement.addEventListener('pointercancel', endStick);
    stickElement.addEventListener('lostpointercapture', endStick);
}

registerMobileControlDrag('plasma', document.getElementById('plasma-skill-mobile-btn'));
registerMobileControlDrag('rapidFire', document.getElementById('rapid-fire-skill-mobile-btn'));

let rotateStatusTimer = null;

function showRotateStatus(message) {
    const status = document.getElementById('rotate-status');
    status.innerText = message;
    window.clearTimeout(rotateStatusTimer);
    rotateStatusTimer = window.setTimeout(() => {
        status.innerText = '';
    }, 5000);
}

async function rotateToLandscape() {
    const status = document.getElementById('rotate-status');
    try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
        }
        if (!screen.orientation || !screen.orientation.lock) {
            showRotateStatus('Putar perangkat ke posisi landscape.');
            return;
        }
        await screen.orientation.lock('landscape');
        window.clearTimeout(rotateStatusTimer);
        status.innerText = '';
    } catch (error) {
        console.warn('Automatic landscape rotation is unavailable.', error);
        showRotateStatus('Browser belum mendukung rotasi otomatis. Putar perangkat ke landscape.');
    }
}

window.addEventListener('orientationchange', () => {
    if ((screen.orientation && screen.orientation.type.startsWith('landscape'))
        || window.matchMedia('(orientation: landscape)').matches) {
        window.clearTimeout(rotateStatusTimer);
        document.getElementById('rotate-status').innerText = '';
    }
});

document.addEventListener('visibilitychange', () => {
    if (document.hidden && gameState === 'PLAYING') pauseGame();
});

function mapIndex(column, row) {
    return row * mapColumns + column;
}

function mapCellSize() {
    return gameMode === 'mission' ? worldWidth / mapColumns : tileSize;
}

function isWall(column, row) {
    if (gameMode === 'mission') {
        return column < 0 || row < 0 || column >= mapColumns || row >= mapRows;
    }
    return column < 0 || row < 0 || column >= mapColumns || row >= mapRows
        || mapTiles[mapIndex(column, row)] !== 0;
}

function carveRoom(room) {
    const side = Math.floor(Math.random() * 4);
    const doorWidth = 6;
    const secondDoor = (side + 2) % 4;
    const doorways = [];
    const clearDoorway = (currentSide, start) => {
        for (let depth = 0; depth <= 5; depth++) {
            for (let offset = -1; offset <= doorWidth; offset++) {
                if (currentSide === 0 || currentSide === 2) {
                    const column = start + offset;
                    const row = currentSide === 0 ? room.top + depth : room.bottom - 1 - depth;
                    if (column > room.left && column < room.right - 1
                        && row >= room.top && row < room.bottom - 1) {
                        mapTiles[mapIndex(column, row)] = 0;
                    }
                } else {
                    const column = currentSide === 1 ? room.right - 1 - depth : room.left + depth;
                    const row = start + offset;
                    if (row > room.top && row < room.bottom - 1
                        && column >= room.left && column < room.right - 1) {
                        mapTiles[mapIndex(column, row)] = 0;
                    }
                }
            }
        }
    };
    const openDoor = (currentSide, position) => {
        const start = Math.floor(position - doorWidth / 2);
        doorways.push({ side: currentSide, start, position });
        clearDoorway(currentSide, start);
    };

    for (let row = room.top; row < room.bottom; row++) {
        for (let column = room.left; column < room.right; column++) {
            if (row !== room.top && row !== room.bottom - 1
                && column !== room.left && column !== room.right - 1) continue;
            mapTiles[mapIndex(column, row)] = 1;
        }
    }

    const horizontalDoor = room.left + 4 + Math.floor(Math.random() * (room.width - 8));
    const verticalDoor = room.top + 4 + Math.floor(Math.random() * (room.height - 8));
    openDoor(side, side === 0 || side === 2 ? horizontalDoor : verticalDoor);
    if (secondDoor !== -1) {
        openDoor(secondDoor,
            secondDoor === 0 || secondDoor === 2 ? horizontalDoor : verticalDoor);
    }

    const interiorLeft = room.left + 3;
    const interiorRight = room.right - 3;
    const interiorTop = room.top + 3;
    const interiorBottom = room.bottom - 3;
    const placePillar = (centerX, centerY) => {
        const width = Math.random() < 0.35 ? 3 : 2;
        const height = Math.random() < 0.35 ? 3 : 2;
        const left = Math.round(centerX - width / 2);
        const top = Math.round(centerY - height / 2);
        for (let row = top; row < top + height; row++) {
            for (let column = left; column < left + width; column++) {
                if (column >= interiorLeft && column < interiorRight
                    && row >= interiorTop && row < interiorBottom) {
                    mapTiles[mapIndex(column, row)] = 1;
                }
            }
        }
    };

    const structure = Math.random();
    if (structure < 0.38) {
        const horizontal = Math.random() < 0.5;
        const length = Math.floor((horizontal ? room.width : room.height)
            * (0.58 + Math.random() * 0.20));
        const gapWidth = 6 + Math.floor(Math.random() * 2);
        const start = horizontal
            ? room.centerX - Math.floor(length / 2)
            : room.centerY - Math.floor(length / 2);
        const gapStart = start + Math.floor(Math.random() * Math.max(1, length - gapWidth));
        const lineOffset = Math.floor(Math.random() * 9) - 4;
        const line = horizontal
            ? Math.max(interiorTop, Math.min(interiorBottom - 1, room.centerY + lineOffset))
            : Math.max(interiorLeft, Math.min(interiorRight - 1, room.centerX + lineOffset));
        for (let offset = 0; offset < length; offset++) {
            if (offset >= gapStart - start && offset < gapStart - start + gapWidth) continue;
            const column = horizontal ? start + offset : line;
            const row = horizontal ? line : start + offset;
            if (column >= interiorLeft && column < interiorRight
                && row >= interiorTop && row < interiorBottom) {
                mapTiles[mapIndex(column, row)] = 1;
            }
        }
    } else {
        const pillarCount = structure < 0.76 ? 3 : 4;
        const pillars = [];
        for (let pillar = 0; pillar < pillarCount; pillar++) {
            let centerX;
            let centerY;
            let attempts = 0;
            do {
                centerX = interiorLeft + 2 + Math.floor(Math.random()
                    * Math.max(1, interiorRight - interiorLeft - 4));
                centerY = interiorTop + 2 + Math.floor(Math.random()
                    * Math.max(1, interiorBottom - interiorTop - 4));
                attempts++;
            } while (attempts < 12 && pillars.some(position =>
                Math.hypot(position.x - centerX, position.y - centerY) < 6));
            pillars.push({ x: centerX, y: centerY });
            placePillar(centerX, centerY);
        }
    }

    for (const doorway of doorways) {
        clearDoorway(doorway.side, doorway.start);
    }
}

function deterministicNoise(column, row) {
    const value = Math.sin(column * 127.1 + row * 311.7) * 43758.5453;
    return value - Math.floor(value);
}

function smoothNoise(x, y) {
    const left = Math.floor(x);
    const top = Math.floor(y);
    const blendX = x - left;
    const blendY = y - top;
    const topNoise = deterministicNoise(left, top) * (1 - blendX)
        + deterministicNoise(left + 1, top) * blendX;
    const bottomNoise = deterministicNoise(left, top + 1) * (1 - blendX)
        + deterministicNoise(left + 1, top + 1) * blendX;
    return topNoise * (1 - blendY) + bottomNoise * blendY;
}

function generateMap(mode = gameMode) {
    gameMode = mode;
    const missionMapWidth = missionStage === 2 ? stage2MapSize : missionMapSize;
    worldWidth = mode === 'mission' ? missionMapWidth : mapWidth;
    worldHeight = mode === 'mission' ? missionMapWidth : mapHeight;
    if (mode === 'mission') {
        mapTiles.fill(0);
        missionMapTile = missionStage === 1
            ? missionMapTiles[Math.floor(Math.random() * missionMapTiles.length)]
            : null;
        stage2MapTile = missionStage === 2
            ? stage2MapTiles[Math.floor(Math.random() * stage2MapTiles.length)]
            : null;
        mapSpawn = {
            x: worldWidth / 2,
            y: worldHeight / 2
        };
        renderMap();
        return;
    }
    generateDungeonMap();
}

function generateDungeonMap() {
    mapTiles.fill(0);
    for (let column = 0; column < mapColumns; column++) {
        mapTiles[mapIndex(column, 0)] = 1;
        mapTiles[mapIndex(column, mapRows - 1)] = 1;
    }
    for (let row = 0; row < mapRows; row++) {
        mapTiles[mapIndex(0, row)] = 1;
        mapTiles[mapIndex(mapColumns - 1, row)] = 1;
    }

    const rooms = [];
    const smallChance = 0.12;
    const mediumChance = 0.43;

    for (let sectionY = 0; sectionY < mapSections.rows; sectionY++) {
        for (let sectionX = 0; sectionX < mapSections.columns; sectionX++) {
            const sectionLeft = sectionX * sectionWidth;
            const sectionTop = sectionY * sectionHeight;
            const sizeRoll = Math.random();
            const size = sizeRoll < smallChance ? 'small'
                : sizeRoll < smallChance + mediumChance ? 'medium' : 'large';
            const dimensions = size === 'large'
                ? { width: 30 + Math.floor(Math.random() * 4), height: 27 + Math.floor(Math.random() * 5) }
                : size === 'medium'
                    ? { width: 23 + Math.floor(Math.random() * 7), height: 19 + Math.floor(Math.random() * 8) }
                    : { width: 15 + Math.floor(Math.random() * 8), height: 13 + Math.floor(Math.random() * 8) };
            const maxLeft = sectionLeft + sectionWidth - dimensions.width - 1;
            const maxTop = sectionTop + sectionHeight - dimensions.height - 1;
            const room = {
                size,
                left: Math.max(sectionLeft + 1, Math.min(maxLeft,
                    sectionLeft + Math.floor((sectionWidth - dimensions.width) / 2)
                        + Math.floor(Math.random() * 5) - 2)),
                top: Math.max(sectionTop + 1, Math.min(maxTop,
                    sectionTop + Math.floor((sectionHeight - dimensions.height) / 2)
                        + Math.floor(Math.random() * 5) - 2)),
                width: dimensions.width,
                height: dimensions.height
            };
            room.right = room.left + room.width;
            room.bottom = room.top + room.height;
            room.centerX = Math.floor((room.left + room.right) / 2);
            room.centerY = Math.floor((room.top + room.bottom) / 2);
            rooms.push(room);
        }
    }

    dungeonRooms = rooms;
    rooms.forEach(carveRoom);

    const spawnRoom = rooms[Math.floor(mapSections.rows / 2) * mapSections.columns
        + Math.floor(mapSections.columns / 2)];
    mapSpawn = {
        x: spawnRoom.centerX * tileSize + tileSize / 2,
        y: spawnRoom.centerY * tileSize + tileSize / 2
    };
    for (let row = spawnRoom.centerY - 4; row <= spawnRoom.centerY + 4; row++) {
        for (let column = spawnRoom.centerX - 4; column <= spawnRoom.centerX + 4; column++) {
            if (column > spawnRoom.left && row > spawnRoom.top
                && column < spawnRoom.right - 1 && row < spawnRoom.bottom - 1) {
                mapTiles[mapIndex(column, row)] = 0;
            }
        }
    }

    renderMap();
}

function renderMissionMap() {
    mapContext.fillStyle = '#294c30';
    mapContext.fillRect(0, 0, worldWidth, worldHeight);
    if (missionStage === 2) {
        if (stage2MapTile && stage2MapTile.complete && stage2MapTile.naturalWidth > 0) {
            mapContext.drawImage(stage2MapTile, 0, 0, worldWidth, worldHeight);
        }
        return;
    }
    if (missionMapTile && missionMapTile.complete && missionMapTile.naturalWidth > 0) {
        mapContext.drawImage(missionMapTile, 0, 0, worldWidth, worldHeight);
    }
}

function renderMap() {
    mapCanvas.width = gameMode === 'mission' ? worldWidth : mapWidth;
    mapCanvas.height = gameMode === 'mission' ? worldHeight : mapHeight;
    mapContext.imageSmoothingEnabled = false;
    if (gameMode === 'mission') {
        renderMissionMap();
        return;
    }
    const floorTiles = [
        { x: 96, y: 544 },
        { x: 80, y: 544 },
        { x: 112, y: 544 },
        { x: 96, y: 560 },
        { x: 112, y: 560 }
    ];
    for (let row = 0; row < mapRows; row++) {
        for (let column = 0; column < mapColumns; column++) {
            const patch = smoothNoise(column / 9, row / 9);
            const detail = deterministicNoise(column, row);
            const terrain = patch * 0.45 + detail * 0.55;
            floorVariation[mapIndex(column, row)] = terrain < 0.80 ? 0
                : terrain < 0.87 ? 1
                    : terrain < 0.93 ? 2
                        : terrain < 0.97 ? 3 : 4;
        }
    }

    for (let row = 0; row < mapRows; row++) {
        for (let column = 0; column < mapColumns; column++) {
            const x = column * tileSize;
            const y = row * tileSize;
            const tileType = mapTiles[mapIndex(column, row)];
            if (tileType === 0) {
                if (wallTilesImage.complete && wallTilesImage.naturalWidth > 0) {
                    const variation = floorVariation[mapIndex(column, row)];
                    const tile = floorTiles[variation];
                    mapContext.drawImage(wallTilesImage, 96, 544, tileSize, tileSize,
                        x, y, tileSize, tileSize);
                    if (variation !== 0) {
                        mapContext.save();
                        mapContext.globalAlpha = 0.38;
                        mapContext.drawImage(wallTilesImage, tile.x, tile.y, tileSize, tileSize,
                            x, y, tileSize, tileSize);
                        mapContext.restore();
                    }
                    const stain = smoothNoise(column / 6, row / 6);
                    if (stain > 0.50) {
                        mapContext.fillStyle = `rgba(40, 29, 27, ${(stain - 0.50) * 0.42})`;
                        mapContext.fillRect(x, y, tileSize, tileSize);
                    }
                    const debris = deterministicNoise(column + 43, row + 17);
                    if (debris > 0.86) {
                        const chip = deterministicNoise(column + 109, row + 53);
                        mapContext.fillStyle = chip > 0.5
                            ? 'rgba(30, 23, 23, 0.28)'
                            : 'rgba(119, 75, 49, 0.24)';
                        mapContext.fillRect(x + 2 + debris * 7, y + 3 + chip * 8,
                            1 + Math.floor(chip * 2), 1);
                    }
                } else {
                    mapContext.fillStyle = '#252833';
                    mapContext.fillRect(x, y, tileSize, tileSize);
                }
                continue;
            }

            if (wallTilesImage.complete && wallTilesImage.naturalWidth > 0) {
                mapContext.fillStyle = '#100f19';
                mapContext.fillRect(x, y, tileSize, tileSize);
                const wallAbove = !isWall(column, row - 1);
                const wallBelow = !isWall(column, row + 1);
                const wallLeft = !isWall(column - 1, row);
                const wallRight = !isWall(column + 1, row);
                if (wallAbove && wallLeft) {
                    mapContext.drawImage(wallTilesImage, 0, 0, tileSize, tileSize,
                        x, y, tileSize, tileSize);
                } else if (wallAbove && wallRight) {
                    mapContext.drawImage(wallTilesImage, 128, 0, tileSize, tileSize,
                        x, y, tileSize, tileSize);
                } else if (wallBelow && wallLeft) {
                    mapContext.drawImage(wallTilesImage, 0, 96, tileSize, tileSize,
                        x, y, tileSize, tileSize);
                } else if (wallBelow && wallRight) {
                    mapContext.drawImage(wallTilesImage, 128, 96, tileSize, tileSize,
                        x, y, tileSize, tileSize);
                } else if (wallAbove) {
                    mapContext.drawImage(wallTilesImage, 16, 0, tileSize, tileSize,
                        x, y, tileSize, tileSize);
                } else if (wallBelow) {
                    mapContext.drawImage(wallTilesImage, 16, 96, tileSize, tileSize,
                        x, y, tileSize, tileSize);
                } else if (wallLeft) {
                    mapContext.drawImage(wallTilesImage, 0, 16, tileSize, tileSize,
                        x, y, tileSize, tileSize);
                } else if (wallRight) {
                    mapContext.drawImage(wallTilesImage, 128, 16, tileSize, tileSize,
                        x, y, tileSize, tileSize);
                }
            } else {
                mapContext.fillStyle = '#252833';
                mapContext.fillRect(x, y, tileSize, tileSize);
            }
        }
    }

}

function collidesWithMap(x, y, radius) {
    const cellSize = mapCellSize();
    const left = Math.floor((x - radius) / cellSize);
    const right = Math.floor((x + radius) / cellSize);
    const top = Math.floor((y - radius) / cellSize);
    const bottom = Math.floor((y + radius) / cellSize);

    for (let row = top; row <= bottom; row++) {
        for (let column = left; column <= right; column++) {
            if (!isWall(column, row)) continue;
            const nearestX = Math.max(column * cellSize, Math.min(x, (column + 1) * cellSize));
            const nearestY = Math.max(row * cellSize, Math.min(y, (row + 1) * cellSize));
            if (Math.hypot(x - nearestX, y - nearestY) < radius) return true;
        }
    }
    return false;
}

function resolveTankCollisions() {
    const tanks = [
        ...(player.isDead ? [] : [player]),
        ...enemies.filter(enemy => !enemy.isDead)
    ];
    const wrecks = [
        ...(player.isDead ? [player] : []),
        ...enemies.filter(enemy => enemy.isDead && !enemy.monster)
    ];
    for (let pass = 0; pass < 3; pass++) {
        const bodies = [...tanks, ...wrecks];
        for (let firstIndex = 0; firstIndex < bodies.length; firstIndex++) {
            const first = bodies[firstIndex];
            for (let secondIndex = firstIndex + 1; secondIndex < bodies.length; secondIndex++) {
                const second = bodies[secondIndex];
                const firstIsWreck = firstIndex >= tanks.length;
                const secondIsWreck = secondIndex >= tanks.length;
                if (firstIsWreck && secondIsWreck) continue;

                let deltaX = shortestWorldDelta(first.x, second.x);
                let deltaY = shortestWorldDelta(first.y, second.y);
                let distance = Math.hypot(deltaX, deltaY);
                const minimumDistance = first.radius + second.radius;
                if (distance >= minimumDistance) continue;
                if (distance < 0.001) {
                    deltaX = firstIndex % 2 === 0 ? 1 : -1;
                    deltaY = 0;
                    distance = 1;
                }

                const pushDistance = minimumDistance - distance + 0.1;
                const pushX = deltaX / distance * pushDistance;
                const pushY = deltaY / distance * pushDistance;
                const firstShare = firstIsWreck ? 0 : (first === player ? 0.15 : 0.5);
                const secondShare = secondIsWreck ? 0 : (second === player ? 0.15 : 0.5);
                const totalShare = firstShare + secondShare;
                const firstX = -pushX * firstShare / totalShare;
                const firstY = -pushY * firstShare / totalShare;
                const secondX = pushX * secondShare / totalShare;
                const secondY = pushY * secondShare / totalShare;

                if (!firstIsWreck) {
                    if (!collidesWithMap(first.x + firstX, first.y, first.radius)) first.x += firstX;
                    if (!collidesWithMap(first.x, first.y + firstY, first.radius)) first.y += firstY;
                }
                if (!secondIsWreck) {
                    if (!collidesWithMap(second.x + secondX, second.y, second.radius)) second.x += secondX;
                    if (!collidesWithMap(second.x, second.y + secondY, second.radius)) second.y += secondY;
                }
            }
        }
    }
}

function collidesWithTankWreck(x, y, radius) {
    const wrecks = [
        ...(player.isDead ? [player] : []),
        ...enemies.filter(enemy => enemy.isDead && !enemy.monster)
    ];
    return wrecks.some(wreck =>
        Math.hypot(
            shortestWorldDelta(wreck.x, x),
            shortestWorldDelta(wreck.y, y)
        ) < wreck.radius + radius
    );
}

function hasLineOfSight(fromX, fromY, toX, toY) {
    const deltaX = shortestWorldDelta(fromX, toX);
    const deltaY = shortestWorldDelta(fromY, toY);
    const distance = Math.hypot(deltaX, deltaY);
    const cellSize = mapCellSize();
    const steps = Math.ceil(distance / (cellSize / 4));
    for (let step = 1; step <= steps; step++) {
        const x = fromX + deltaX * step / steps;
        const y = fromY + deltaY * step / steps;
        if (isWall(Math.floor(x / cellSize), Math.floor(y / cellSize))) return false;
    }
    return true;
}

function findNextPathStep(startX, startY, targetX, targetY, radius) {
    const startColumn = Math.floor(startX / tileSize);
    const startRow = Math.floor(startY / tileSize);
    const targetColumn = Math.floor(targetX / tileSize);
    const targetRow = Math.floor(targetY / tileSize);
    const startIndex = mapIndex(startColumn, startRow);
    if (startColumn === targetColumn && startRow === targetRow) return null;

    const visited = new Uint8Array(mapColumns * mapRows);
    const parents = new Int32Array(mapColumns * mapRows);
    const queue = new Int32Array(mapColumns * mapRows);
    parents.fill(-1);
    let head = 0;
    let tail = 0;
    queue[tail++] = startIndex;
    visited[startIndex] = 1;
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let found = false;
    let foundIndex = -1;

    while (head < tail) {
        const current = queue[head++];
        const currentColumn = current % mapColumns;
        const currentRow = Math.floor(current / mapColumns);
        if (Math.abs(currentColumn - targetColumn) <= 1
            && Math.abs(currentRow - targetRow) <= 1) {
            found = true;
            foundIndex = current;
            break;
        }
        for (const [offsetX, offsetY] of directions) {
            const nextColumn = currentColumn + offsetX;
            const nextRow = currentRow + offsetY;
            if (nextColumn <= 0 || nextRow <= 0
                || nextColumn >= mapColumns - 1 || nextRow >= mapRows - 1) continue;
            const nextIndex = mapIndex(nextColumn, nextRow);
            if (visited[nextIndex]) continue;
            const centerX = nextColumn * tileSize + tileSize / 2;
            const centerY = nextRow * tileSize + tileSize / 2;
            if (collidesWithMap(centerX, centerY, radius)) continue;
            visited[nextIndex] = 1;
            parents[nextIndex] = current;
            queue[tail++] = nextIndex;
        }
    }
    if (!found) return null;

    let nextIndex = foundIndex;
    while (parents[nextIndex] !== startIndex && parents[nextIndex] !== -1) {
        nextIndex = parents[nextIndex];
    }
    if (parents[nextIndex] === -1) return null;
    return {
        x: (nextIndex % mapColumns) * tileSize + tileSize / 2,
        y: Math.floor(nextIndex / mapColumns) * tileSize + tileSize / 2
    };
}

function shortestWorldDelta(from, to) {
    return to - from;
}

function drawWorldCopies(x, y, margin, drawAt) {
    drawAt(x, y);
}

function assignTankAssets(tank, colorCode, allowFlamethrower = true) {
    const colorSet = enemyTankSprites.find(group => group.colorCode === colorCode);
    if (!colorSet) throw new Error(`Unknown tank color code: ${colorCode}`);
    tank.colorCode = colorCode;
    tank.color = enemyTankPalette[colorCode];
    tank.hullIndex = Math.floor(Math.random() * colorSet.hulls.length);
    tank.gunIndex = Math.floor(Math.random() * (allowFlamethrower
        ? colorSet.guns.length
        : colorSet.guns.length - 1));
    tank.defaultGunIndex = tank.gunIndex;
    tank.hullImage = colorSet.hulls[tank.hullIndex];
    tank.gunImage = colorSet.guns[tank.gunIndex];
}

function tankMountOffset(tank, size) {
    const localY = enemyHullMountY[tank.hullIndex] * size;
    const hullCanvasAngle = (tank.bodyAngle ?? tank.facingAngle) + Math.PI / 2;
    return {
        x: -Math.sin(hullCanvasAngle) * localY,
        y: Math.cos(hullCanvasAngle) * localY
    };
}

function tankGunMuzzles(tank, size) {
    if (!tank.gunImage || !tank.gunImage.complete || tank.gunImage.naturalWidth === 0) return [];
    const image = tank.gunImage;
    const scale = size / 256;
    const pivotY = enemyGunPivotY[tank.gunIndex] * image.naturalHeight * scale;
    const mount = tankMountOffset(tank, size);
    const gunCanvasAngle = tank.gunAngle + Math.PI / 2;
    return enemyGunMuzzles[tank.gunIndex].map(([x, y]) => {
        const localX = (x - 0.5) * image.naturalWidth * scale;
        const localY = y * image.naturalHeight * scale - pivotY;
        return {
            x: tank.x + mount.x
                + Math.cos(gunCanvasAngle) * localX
                - Math.sin(gunCanvasAngle) * localY,
            y: tank.y + mount.y
                + Math.sin(gunCanvasAngle) * localX
                + Math.cos(gunCanvasAngle) * localY
        };
    });
}

function addPlasmaImpact(x, y, sizeScale = 1) {
    plasmaImpacts.push({
        x,
        y,
        frame: 0,
        ticks: 0,
        size: 48 * sizeScale
    });
}

function findTankSpawnPosition(radius, center, minDistance, maxDistance, sightTarget = center, requireSight = true) {
    const cellSize = mapCellSize();
    for (let attempt = 0; attempt < 120; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = minDistance + Math.random() * (maxDistance - minDistance);
        const x = center.x + Math.cos(angle) * distance;
        const y = center.y + Math.sin(angle) * distance;
        if (x < cellSize || y < cellSize || x > worldWidth - cellSize || y > worldHeight - cellSize) continue;
        if (collidesWithMap(x, y, radius)) continue;
        if (requireSight && !hasLineOfSight(x, y, sightTarget.x, sightTarget.y)) continue;
        return { x, y };
    }
    return null;
}

function createTank(colorCode, x, y, isFriendly = false) {
    const tank = {
        x,
        y,
        type: isFriendly ? 'ally' : 'tank',
        radius: enemyTankSize * 0.38,
        health: isFriendly ? 5 : 4,
        maxHealth: isFriendly ? 5 : 4,
        speed: isFriendly ? 1.25 : 1.05 + Math.random() * 0.35,
        isFriendly,
        aiState: isFriendly ? 'idle' : 'chase',
        followStopRadius: 145,
        gunAngle: Math.atan2(player.y - y, player.x - x),
        facingAngle: Math.random() * Math.PI * 2,
        shootCooldown: 45 + Math.floor(Math.random() * 45),
        lastTrackPosition: { x, y },
        fleeTarget: null,
        wanderTicks: 0,
        wanderTarget: null,
        wanderDirection: Math.random() < 0.5 ? -1 : 1,
        contactCooldown: 0,
        attackCooldown: 0,
        pathTimer: 0,
        pathTargetIndex: -1,
        pathWaypoint: null,
        stuckTicks: 0,
        isDead: false
    };
    assignTankAssets(tank, colorCode);
    return tank;
}

function addFriendlyTanks(count) {
    if (gameMode !== 'mission' || !player.colorCode) return;
    for (let index = 0; index < count; index++) {
        let position = findTankSpawnPosition(
            enemyTankSize * 0.38,
            player,
            54 + index * 4,
            120 + index * 8
        );
        if (!position) {
            position = findTankSpawnPosition(
                enemyTankSize * 0.38,
                player,
                54,
                230,
                player,
                false
            );
        }
        if (!position) position = { x: player.x, y: player.y };
        enemies.push(createTank(player.colorCode, position.x, position.y, true));
    }
}

function chooseTankWaypoint(tank, orbitTarget, sightTarget, minRange, maxRange) {
    let bestPosition = null;
    let bestScore = -Infinity;
    const nowHasSight = hasLineOfSight(tank.x, tank.y, sightTarget.x, sightTarget.y);
    for (let attempt = 0; attempt < 36; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = minRange + Math.random() * (maxRange - minRange);
        const x = orbitTarget.x + Math.cos(angle) * distance;
        const y = orbitTarget.y + Math.sin(angle) * distance;
        if (x < tank.radius || y < tank.radius || x > worldWidth - tank.radius || y > worldHeight - tank.radius) continue;
        if (collidesWithMap(x, y, tank.radius)) continue;
        const hasSight = hasLineOfSight(x, y, sightTarget.x, sightTarget.y);
        const score = (hasSight ? 1000 : 0) - Math.hypot(x - tank.x, y - tank.y)
            + (nowHasSight && hasSight ? 30 : 0);
        if (score > bestScore) {
            bestScore = score;
            bestPosition = { x, y };
        }
    }
    return bestPosition;
}

function tankSeparation(tank) {
    let forceX = 0;
    let forceY = 0;
    for (const other of enemies) {
        if (other === tank || other.isDead || !Number.isFinite(other.x) || !Number.isFinite(other.y)) continue;
        const deltaX = shortestWorldDelta(other.x, tank.x);
        const deltaY = shortestWorldDelta(other.y, tank.y);
        const distance = Math.hypot(deltaX, deltaY);
        const separationDistance = tank.radius + (other.radius || 0) + 24;
        if (distance === 0 || distance >= separationDistance) continue;
        const strength = (separationDistance - distance) / separationDistance;
        forceX += deltaX / distance * strength;
        forceY += deltaY / distance * strength;
    }
    return { x: forceX, y: forceY };
}

function addTankTrack(tank, lastPosition, spacing) {
    const deltaX = shortestWorldDelta(lastPosition.x, tank.x);
    const deltaY = shortestWorldDelta(lastPosition.y, tank.y);
    if (Math.hypot(deltaX, deltaY) < spacing) return lastPosition;

    tankTracks.push({
        x: tank.x,
        y: tank.y,
        angle: Math.atan2(deltaY, deltaX) + Math.PI / 2,
        life: 700
    });
    if (tankTracks.length > 750) tankTracks.shift();
    return { x: tank.x, y: tank.y };
}

function chooseFleeWaypoint(tank, threat) {
    let awayAngle = Math.atan2(tank.y - threat.y, tank.x - threat.x);
    if (tank.x === threat.x && tank.y === threat.y) {
        awayAngle = Math.random() * Math.PI * 2;
    }
    const angleOffsets = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8, -1.8];
    for (const offset of angleOffsets) {
        const angle = awayAngle + offset;
        const x = Math.max(tank.radius, Math.min(worldWidth - tank.radius, tank.x + Math.cos(angle) * 240));
        const y = Math.max(tank.radius, Math.min(worldHeight - tank.radius, tank.y + Math.sin(angle) * 240));
        if (Math.hypot(x - tank.x, y - tank.y) > 2
            && !collidesWithMap(x, y, tank.radius)) {
            return { x, y };
        }
    }
    return { x: tank.x, y: tank.y };
}

function followLeader(tank, leader) {
    const deltaX = shortestWorldDelta(tank.x, leader.x);
    const deltaY = shortestWorldDelta(tank.y, leader.y);
    const distance = Math.hypot(deltaX, deltaY);
    if (distance <= tank.followStopRadius) return null;
    return { x: leader.x, y: leader.y, stopRadius: tank.followStopRadius };
}

function transitionTankState(tank, target, distance, hasLineOfSight, hasHostileTarget, attackRange) {
    const healthRatio = tank.health / tank.maxHealth;
    if (healthRatio <= (tank.isFriendly ? 0.3 : 0.25)
        && (!tank.isFriendly || hasHostileTarget)) {
        return 'flee';
    }
    if (tank.isFriendly && !hasHostileTarget) {
        return distance <= tank.followStopRadius ? 'idle' : 'chase';
    }
    if (target && hasLineOfSight
        && distance <= (attackRange || (tank.isFriendly ? 360 : 340))) {
        return 'attack';
    }
    return target ? 'chase' : 'idle';
}

function isOutsideCameraView(x, y, margin) {
    return x < camera.x - margin
        || x > camera.x + canvas.width + margin
        || y < camera.y - margin
        || y > camera.y + canvas.height + margin;
}

function findNearestHostile(tank) {
    let nearest = null;
    let nearestDistance = Infinity;
    for (const candidate of enemies) {
        if (candidate.isFriendly || candidate.monster || candidate.isDead) continue;
        const distance = Math.hypot(
            shortestWorldDelta(tank.x, candidate.x),
            shortestWorldDelta(tank.y, candidate.y)
        );
        if (distance < nearestDistance) {
            nearest = candidate;
            nearestDistance = distance;
        }
    }
    return nearest;
}

function findNearestFriendlyTarget(tank) {
    let nearest = player;
    let nearestDistance = Math.hypot(
        shortestWorldDelta(tank.x, player.x),
        shortestWorldDelta(tank.y, player.y)
    );
    for (const candidate of enemies) {
        if (!candidate.isFriendly || candidate.isDead) continue;
        const distance = Math.hypot(
            shortestWorldDelta(tank.x, candidate.x),
            shortestWorldDelta(tank.y, candidate.y)
        );
        if (distance < nearestDistance) {
            nearest = candidate;
            nearestDistance = distance;
        }
    }
    return nearest;
}

function findNearestBossTarget(boss) {
    const targets = enemies.filter(enemy => enemy.isFriendly && !enemy.isDead);
    if (!player.isDead) targets.push(player);
    return targets.reduce((nearest, target) => {
        if (!nearest) return target;
        const targetDistance = Math.hypot(
            shortestWorldDelta(boss.x, target.x),
            shortestWorldDelta(boss.y, target.y)
        );
        const nearestDistance = Math.hypot(
            shortestWorldDelta(boss.x, nearest.x),
            shortestWorldDelta(boss.y, nearest.y)
        );
        return targetDistance < nearestDistance ? target : nearest;
    }, targets[0] || player);
}

function updateCamera() {
    camera.x = Math.max(0, Math.min(worldWidth - canvas.width, player.x - canvas.width / 2));
    camera.y = Math.max(0, Math.min(worldHeight - canvas.height, player.y - canvas.height / 2));
}

function updateModeWorkInProgress() {
    const isGameplay = gameState === 'PLAYING' || gameState === 'PAUSED';
    const isWorkInProgressMode = gameMode === 'dungeon' || gameMode === 'tank1990';
    document.getElementById('mode-work-in-progress').classList.toggle(
        'hidden',
        !isGameplay || !isWorkInProgressMode
    );
}

function updateMissionStageDisplay() {
    const stageDisplay = document.getElementById('stage-display');
    stageDisplay.innerText = `STAGE ${missionStage}`;
    stageDisplay.classList.toggle('hidden', gameMode !== 'mission');
}

function beginStageTransition() {
    if (gameMode !== 'mission' || gameState !== 'PLAYING' || player.isDead) return;
    gameState = 'TRANSITIONING';
    stageTransitionTicks = 0;
    stopTankMovementSound(player);
    enemies.forEach(stopTankMovementSound);
    const overlay = document.getElementById('stage-transition-overlay');
    overlay.style.opacity = '0';
    overlay.classList.remove('hidden');
    updateMobileControlsVisibility();
}

function advanceMissionStage() {
    stopBossMusic();
    enemies.forEach(stopTankMovementSound);
    enemies = [];
    bullets = [];
    enemyBullets = [];
    muzzleFlashes = [];
    plasmaImpacts = [];
    particles = [];
    tankTracks = [];
    powerUps = [];
    supplyDrops = [];
    supplyDropWarningTicks = 0;
    supplyDropPosition = null;
    supplyDropCooldown = 0;
    spawnTimer = 0;
    bossWarningTicks = 0;
    powerUpNoticeTicks = 0;
    document.getElementById('power-up-notice').classList.add('hidden');
    document.getElementById('boss-hud').classList.add('hidden');
    document.getElementById('boss-warning').classList.add('hidden');
    document.getElementById('supply-drop-warning').classList.add('hidden');

    missionStage = missionStage === 1 ? 2 : 1;
    generateMap('mission');
    clearMobileSticks();
    player.x = mapSpawn.x;
    player.y = mapSpawn.y;
    player.bodyAngle = -Math.PI / 2;
    player.targetBodyAngle = -Math.PI / 2;
    player.gunAngle = 0;
    player.shootCooldown = 0;
    player.plasmaSkillChargeTicks = 0;
    player.plasmaSkillBeamTicks = 0;
    player.plasmaSkillHitTargets.clear();
    lastTrackPosition = { x: player.x, y: player.y };
    updateCamera();
    addFriendlyTanks(5);
    updateMissionStageDisplay();
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
}

function updateStageTransition() {
    const overlay = document.getElementById('stage-transition-overlay');
    const tick = stageTransitionTicks++;
    if (tick < stageTransitionFadeTicks) {
        overlay.style.opacity = String((tick + 1) / stageTransitionFadeTicks);
        return;
    }
    if (tick === stageTransitionFadeTicks) {
        overlay.style.opacity = '1';
        advanceMissionStage();
        return;
    }
    if (tick < stageTransitionFadeTicks + stageTransitionBlackTicks) {
        overlay.style.opacity = '1';
        return;
    }

    const fadeOutTick = tick - stageTransitionFadeTicks - stageTransitionBlackTicks;
    if (fadeOutTick < stageTransitionFadeTicks) {
        overlay.style.opacity = String(1 - (fadeOutTick + 1) / stageTransitionFadeTicks);
        return;
    }

    overlay.style.opacity = '0';
    overlay.classList.add('hidden');
    stageTransitionTicks = 0;
    gameState = 'PLAYING';
    startMusicPlaylist('gameplay', true);
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
    updateMobileControlsVisibility();
}

function startGame(mode = 'mission') {
    stopMusicPlaylist();
    stopBossMusic();
    resetModeButtons();
    if (mode === 'tank1990') {
        startTank1990Mode();
        return;
    }
    if (mode === 'mission') missionStage = 1;
    stageTransitionTicks = 0;
    const transitionOverlay = document.getElementById('stage-transition-overlay');
    transitionOverlay.style.opacity = '0';
    transitionOverlay.classList.add('hidden');
    gameMode = mode;
    tank1990 = null;
    keys = {};
    mouse.down = false;
    stopTankMovementSound(player);
    enemies.forEach(stopTankMovementSound);
    player.movementAudio = null;
    player.movementAudioFailed = false;
    generateMap(mode);
    gameState = 'PLAYING';
    updateMusicPlayerVisibility();
    updateModeWorkInProgress();
    updateMissionStageDisplay();
    score = 0;
    nextBossScore = 10000;
    bossWarningTicks = 0;
    multiplier = 1.0;
    applyTankCustomization(player);
    player.characterMode = cheatSettings.character;
    player.maxHealth = cheatSettings.character === 'dino' ? bossBaseHealth : 100;
    player.radius = cheatSettings.character === 'dino'
        ? bossTankSize * 0.42
        : enemyTankSize * 0.39;
    player.health = player.maxHealth;
    player.isDead = false;
    player.deathTicks = 0;
    player.x = mapSpawn.x;
    player.y = mapSpawn.y;
    player.shootCooldown = 0;
    player.bodyAngle = -Math.PI / 2;
    player.targetBodyAngle = -Math.PI / 2;
    player.plasmaSkillCooldown = 0;
    player.plasmaSkillChargeTicks = 0;
    player.plasmaSkillBeamTicks = 0;
    player.plasmaSkillAngle = 0;
    player.plasmaSkillHitTargets = new Set();
    player.rapidFireSkillCooldown = 0;
    player.rapidFireSkillTicks = 0;
    player.characterAnimationTicks = 0;
    player.characterSoundCooldown = 0;
    player.characterIdleSoundCooldown = 90;
    player.dinoChargeTicks = 0;
    player.dinoAttackCooldown = 0;
    player.dinoChargeAngle = 0;
    player.dinoChargeHitTargets = new Set();
    player.powerUps = { rapidFire: 0, spreadShot: 0, shield: 0, speedBoost: 0, flamethrower: 0 };
    bullets = [];
    enemyBullets = [];
    muzzleFlashes = [];
    plasmaImpacts = [];
    enemies = [];
    particles = [];
    tankTracks = [];
    lastTrackPosition = { x: player.x, y: player.y };
    powerUps = [];
    supplyDrops = [];
    supplyDropCooldown = 0;
    supplyDropWarningTicks = 0;
    supplyDropPosition = null;
    spawnTimer = 0;
    powerUpNoticeTicks = 0;
    document.getElementById('power-up-notice').classList.add('hidden');
    document.getElementById('boss-hud').classList.add('hidden');
    document.getElementById('boss-warning').classList.add('hidden');
    document.getElementById('supply-drop-warning').classList.add('hidden');
    document.getElementById('health-bar').parentElement.classList.remove('hidden');
    document.getElementById('health-bar').parentElement.previousElementSibling.innerText = 'Hull Integrity';
    document.getElementById('multiplier-display').parentElement.querySelector('span').innerText = 'Multiplier';
    updateMenuControlHints();
    document.getElementById('final-stats').classList.add('hidden');
    updateCamera();
    if (mode === 'mission') addFriendlyTanks(5);
    document.getElementById('menu-overlay').classList.add('hidden');
    showGameplayControls();
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
    if (mode === 'mission' || mode === 'dungeon') {
        startMusicPlaylist('gameplay', true);
    }
}

function gameOver() {
    stopMusicPlaylist();
    gameState = 'GAMEOVER';
    if (bossMusicAudio) {
        fadeOutBossMusic(() => {
            if (gameState === 'GAMEOVER') startMusicPlaylist('menu', true);
        });
    } else {
        startMusicPlaylist('menu', true);
    }
    updateModeWorkInProgress();
    hideGameplayControls();
    stopTankMovementSound(player);
    enemies.forEach(stopTankMovementSound);
    if (tank1990) {
        stopTankMovementSound(tank1990.player);
        tank1990.enemies.forEach(stopTankMovementSound);
    }
    document.getElementById('boss-hud').classList.add('hidden');
    document.getElementById('boss-warning').classList.add('hidden');
    document.getElementById('supply-drop-warning').classList.add('hidden');
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('cyber_shooter_highscore', highScore);
    }
    document.getElementById('menu-title').innerText = gameMode === 'tank1990' ? 'GAME OVER' : 'MISI GAGAL';
    document.getElementById('menu-subtitle').innerText = gameMode === 'tank1990'
        ? 'Tank 1990 Mode berakhir. Skor akhir Anda tercatat.'
        : gameMode === 'dungeon'
        ? 'Tank Anda hancur di Dungeon Mode.'
        : 'Tank Anda hancur saat menjalankan misi.';
    updateMenuControlHints();
    document.getElementById('final-score').innerText = score;
    document.getElementById('high-score').innerText = highScore;
    document.getElementById('final-stats').classList.remove('hidden');
    document.getElementById('start-btn').innerText = gameMode === 'tank1990' ? 'ULANGI TANK 1990' : 'COBA LAGI';
    configureGameOverModeButtons();
    document.getElementById('menu-overlay').classList.remove('hidden');
}

function beginEnemyDeath(enemy) {
    if (gameMode !== 'dungeon' || !enemy.monster) return false;
    enemy.isDead = true;
    enemy.animationState = 'death';
    enemy.animationFrame = 0;
    enemy.animationTick = 0;
    stopTankMovementSound(enemy);
    playExplosionSound(enemy);
    return true;
}

function beginTankDeath(tank, playDeathSound = true) {
    if (tank === player && cheatSettings.godMode) return;
    if (tank.isDead) return;
    tank.isDead = true;
    tank.deathTicks = 0;
    tank.shootCooldown = 0;
    tank.wanderTarget = null;
    stopTankMovementSound(tank);
    if (tank.isBoss) {
        fadeOutBossMusic(() => {
            if (gameMode === 'dungeon' && gameState === 'PLAYING' && !player.isDead) {
                startMusicPlaylist('gameplay', true);
            }
        });
        bossWarningTicks = 0;
        document.getElementById('boss-warning').classList.add('hidden');
    }
    shakeTimer = 10;
    if (playDeathSound) playExplosionSound(tank);
    if (tank === player) {
        mouse.down = false;
        player.plasmaSkillChargeTicks = 0;
        player.plasmaSkillBeamTicks = 0;
        player.plasmaSkillHitTargets.clear();
        player.rapidFireSkillTicks = 0;
        player.dinoChargeTicks = 0;
        updatePlasmaSkillUi();
        updateRapidFireSkillUi();
    } else if (tank.isBoss && gameMode === 'mission' && !player.isDead) {
        beginStageTransition();
    }
}

function applyPlayerDamage(amount) {
    if (cheatSettings.godMode || player.isDead) return;
    player.health -= amount;
    if (player.health <= 0) beginTankDeath(player);
}

function startDinoCharge() {
    player.dinoChargeTicks = 26;
    player.dinoAttackCooldown = 55;
    player.dinoChargeAngle = player.gunAngle;
    player.dinoChargeHitTargets.clear();
    player.bodyAngle = player.dinoChargeAngle;
    playCharacterSound('dino', 'attack');
}

function damageDinoChargeTargets() {
    if (player.dinoChargeTicks <= 0) return;
    const directionX = Math.cos(player.dinoChargeAngle);
    const directionY = Math.sin(player.dinoChargeAngle);
    for (const target of enemies) {
        if (target.isDead || target.isFriendly || player.dinoChargeHitTargets.has(target)) continue;
        const deltaX = shortestWorldDelta(player.x, target.x);
        const deltaY = shortestWorldDelta(player.y, target.y);
        const alongCharge = deltaX * directionX + deltaY * directionY;
        const acrossCharge = Math.abs(deltaX * -directionY + deltaY * directionX);
        if (alongCharge < -player.radius / 2
            || alongCharge > player.radius + target.radius + 22
            || acrossCharge > target.radius + 28) continue;

        player.dinoChargeHitTargets.add(target);
        target.health -= 40;
        shakeTimer = 8;
        playCharacterSound('dino', 'attack');
        if (target.health <= 0) {
            rewardEnemyKill(target);
            beginTankDeath(target);
            if (gameState !== 'PLAYING') return;
        }
    }
}

function rewardEnemyKill(enemy) {
    shakeTimer = 5;
    const points = enemy.isBoss ? 1000 * multiplier : enemy.maxHealth * 25 * multiplier;
    score += Math.floor(points);
    multiplier = Math.min(4.0, multiplier + 0.1);
    if (enemy.bossType === 'inferno') unlockFlamethrower();
    if (enemy.bossType === 'nova') unlockPlasmaCannon();
    if (enemy.bossType === 'rapidfire') unlockRapidFireCannon();

    if (Math.random() < 0.2) {
        const chosenType = choosePowerUpDropType(gameMode === 'mission');
        powerUps.push({ x: enemy.x, y: enemy.y, type: chosenType, radius: 32, life: 900 });
    }
}

function getDynamicDifficulty() {
    const progress = Math.min(1, Math.max(0, score) / 15000);
    return {
        progress,
        movementMultiplier: 1 + progress * 0.3,
        fireRateMultiplier: 1 + progress * 0.5,
        turretTurnRate: 0.14 + progress * 0.07,
        spawnInterval: 100 - Math.floor(progress * 30),
        maxActiveEnemies: 5 + Math.floor(progress * 3)
    };
}

function createBossFlame(boss) {
    const angle = boss.gunAngle;
    const muzzles = tankGunMuzzles(boss, bossTankSize);
    const speed = 6.5;
    playTankWeaponSound(boss, 'flamethrower');
    const fallbackMuzzle = {
        x: boss.x + Math.cos(angle) * boss.radius,
        y: boss.y + Math.sin(angle) * boss.radius
    };
    (muzzles.length ? muzzles : [fallbackMuzzle]).forEach(muzzle => {
        enemyBullets.push({
            x: muzzle.x,
            y: muzzle.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            angle,
            radius: 18,
            life: Math.ceil(bossFlameAttackRange / speed),
            damage: 12,
            isFlame: true,
            flameScale: 1.5,
            justSpawned: true,
            canHitFriendly: true,
            animationFrame: 0,
            animationTick: 0,
            colorCode: boss.colorCode
        });
        muzzleFlashes.push({ x: muzzle.x, y: muzzle.y, angle, frame: -1, size: 34 });
    });
}

function getBossMuzzle(boss, angle = boss.gunAngle) {
    return tankGunMuzzles(boss, bossTankSize)[0] || {
        x: boss.x + Math.cos(angle) * boss.radius,
        y: boss.y + Math.sin(angle) * boss.radius
    };
}

function fireNovaPlasma(boss, angle) {
    boss.gunAngle = angle;
    const muzzle = getBossMuzzle(boss, angle);
    const speed = 6.2;
    enemyBullets.push({
        x: muzzle.x,
        y: muzzle.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        angle,
        radius: 15,
        life: 150,
        damage: 12,
        isPlasma: true,
        sizeScale: novaPlasmaScale,
        justSpawned: true,
        canHitFriendly: true,
        colorCode: boss.colorCode
    });
    muzzleFlashes.push({
        x: muzzle.x,
        y: muzzle.y,
        angle,
        frame: -1,
        size: 58,
        effectType: 'plasma'
    });
    playTankWeaponSound(boss, 'plasma');
}

function fireRapidFireBossVolley(boss, angle) {
    boss.gunAngle = angle;
    const muzzles = tankGunMuzzles(boss, bossTankSize);
    const fallbackMuzzle = {
        x: boss.x + Math.cos(angle) * boss.radius,
        y: boss.y + Math.sin(angle) * boss.radius
    };
    (muzzles.length ? muzzles : [fallbackMuzzle]).forEach(muzzle => {
        enemyBullets.push({
            x: muzzle.x,
            y: muzzle.y,
            vx: Math.cos(angle) * rapidFireBossBulletSpeed,
            vy: Math.sin(angle) * rapidFireBossBulletSpeed,
            angle,
            radius: rapidFireBossBulletRadius,
            life: 170,
            damage: 8,
            tankDamage: 1,
            sizeScale: rapidFireBossBulletVisualScale,
            justSpawned: true,
            canHitFriendly: true,
            colorCode: boss.colorCode
        });
        muzzleFlashes.push({
            x: muzzle.x,
            y: muzzle.y,
            angle,
            frame: -1,
            size: 34
        });
    });
    boss.bossRapidFireShotsFired++;
    if (boss.bossRapidFireShotsFired % 2 === 1) {
        playTankWeaponSound(boss, 'shoot');
    }
}

function createNovaBurst(boss) {
    const projectileCount = novaBurstProjectileCount;
    const speed = 4.8;
    for (let index = 0; index < projectileCount; index++) {
        const angle = boss.gunAngle + Math.PI * 2 * index / projectileCount;
        const x = boss.x + Math.cos(angle) * (boss.radius + 10);
        const y = boss.y + Math.sin(angle) * (boss.radius + 10);
        enemyBullets.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            angle,
            radius: 15,
            life: Infinity,
            damage: 10,
            isPlasma: true,
            sizeScale: novaPlasmaScale,
            justSpawned: true,
            persistUntilOutsideMap: true,
            canHitFriendly: true,
            colorCode: boss.colorCode
        });
    }
    playTankWeaponSound(boss, 'raygun');
}

function damageNovaCannonTargets(boss) {
    const angle = boss.bossCannonAngle;
    const muzzle = getBossMuzzle(boss, angle);
    const beamRange = Number.isFinite(boss.bossCannonRange)
        ? boss.bossCannonRange
        : novaCannonRange;
    const targets = [player, ...enemies.filter(enemy => enemy.isFriendly && !enemy.isDead)];
    for (const target of targets) {
        if (target.isDead) continue;
        const deltaX = shortestWorldDelta(muzzle.x, target.x);
        const deltaY = shortestWorldDelta(muzzle.y, target.y);
        const alongBeam = deltaX * Math.cos(angle) + deltaY * Math.sin(angle);
        const acrossBeam = Math.abs(
            -deltaX * Math.sin(angle) + deltaY * Math.cos(angle)
        );
        if (alongBeam < 0
            || alongBeam > beamRange
            || acrossBeam > target.radius + novaCannonBeamWidth / 2
            || !hasLineOfSight(muzzle.x, muzzle.y, target.x, target.y)) continue;

        if (target === player) {
            if (player.powerUps.shield <= 0) {
                applyPlayerDamage(6);
                shakeTimer = 8;
            }
        } else {
            target.health--;
            if (target.health <= 0) beginTankDeath(target);
        }
    }
}

function damageInfernoSweepTargets(boss) {
    const angle = boss.bossSweepAngle;
    const muzzle = getBossMuzzle(boss, angle);
    const targets = [player, ...enemies.filter(enemy => enemy.isFriendly && !enemy.isDead)];
    for (const target of targets) {
        if (target.isDead) continue;
        const cooldown = boss.bossSweepHitCooldowns.get(target) || 0;
        if (cooldown > 0) {
            boss.bossSweepHitCooldowns.set(target, cooldown - 1);
            continue;
        }

        const deltaX = target.x - muzzle.x;
        const deltaY = target.y - muzzle.y;
        const alongBeam = deltaX * Math.cos(angle) + deltaY * Math.sin(angle);
        const acrossBeam = Math.abs(-deltaX * Math.sin(angle) + deltaY * Math.cos(angle));
        if (alongBeam < 0
            || alongBeam > boss.bossSweepRange
            || acrossBeam > target.radius + 38
            || !hasLineOfSight(muzzle.x, muzzle.y, target.x, target.y)) continue;

        boss.bossSweepHitCooldowns.set(target, 20);
        if (target === player) {
            if (player.powerUps.shield <= 0) {
                applyPlayerDamage(7);
                shakeTimer = 8;
            }
        } else {
            target.health--;
            if (target.health <= 0) beginTankDeath(target);
        }
    }
}

function updateNovaBossBehavior(boss, movementSpeed, target, angleToTarget) {
    const cannonTarget = player.isDead ? target : player;
    const cannonAngleToTarget = Math.atan2(
        shortestWorldDelta(boss.y, cannonTarget.y),
        shortestWorldDelta(boss.x, cannonTarget.x)
    );
    const turnTowardTarget = () => {
        const delta = Math.atan2(
            Math.sin(angleToTarget - boss.facingAngle),
            Math.cos(angleToTarget - boss.facingAngle)
        );
        boss.facingAngle += delta * 0.08;
        boss.bodyAngle = boss.facingAngle;
        boss.gunAngle = angleToTarget;
    };

    if (boss.bossAttackState === 'plasmaCannonCharge') {
        boss.gunAngle = boss.bossCannonAngle;
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'plasmaCannonExtend';
            boss.bossAttackTimer = novaCannonExtendTicks;
            boss.bossCannonRange = 0;
            boss.bossCannonDamageCooldown = 0;
            playTankWeaponSound(boss, 'plasma', 0.5);
        }
        return;
    }

    if (boss.bossAttackState === 'plasmaCannonExtend') {
        boss.gunAngle = boss.bossCannonAngle;
        const progress = 1 - boss.bossAttackTimer / novaCannonExtendTicks;
        boss.bossCannonRange = novaCannonRange * progress;
        if (boss.bossCannonDamageCooldown <= 0) {
            damageNovaCannonTargets(boss);
            boss.bossCannonDamageCooldown = novaCannonDamageCooldown;
        }
        boss.bossCannonDamageCooldown--;
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'plasmaCannon';
            boss.bossAttackTimer = novaCannonDurationTicks;
            boss.bossCannonRange = novaCannonRange;
        }
        return;
    }

    if (boss.bossAttackState === 'plasmaCannon') {
        boss.gunAngle = boss.bossCannonAngle;
        boss.bossCannonRange = novaCannonRange;
        if (boss.bossCannonDamageCooldown <= 0) {
            damageNovaCannonTargets(boss);
            boss.bossCannonDamageCooldown = novaCannonDamageCooldown;
        }
        boss.bossCannonDamageCooldown--;
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'recover';
            boss.bossAttackTimer = 60;
            boss.bossCannonRange = 0;
        }
        return;
    }

    if (boss.bossAttackState === 'novaBurstTelegraph') {
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            createNovaBurst(boss);
            boss.bossAttackState = 'recover';
            boss.bossAttackTimer = novaRadialDurationTicks;
        }
        return;
    }

    if (boss.bossAttackState === 'recover') {
        turnTowardTarget();
        const targetDistance = Math.hypot(
            shortestWorldDelta(boss.x, target.x),
            shortestWorldDelta(boss.y, target.y)
        );
        const approachSpeed = movementSpeed * (
            boss.bossEntering || targetDistance > novaCannonRange - 50 ? 2 : 0.7
        );
        const nextX = boss.x + Math.cos(angleToTarget) * approachSpeed;
        const nextY = boss.y + Math.sin(angleToTarget) * approachSpeed;
        if (!collidesWithMap(nextX, boss.y, boss.radius)) boss.x = nextX;
        if (!collidesWithMap(boss.x, nextY, boss.radius)) boss.y = nextY;

        boss.bossPlasmaCooldown--;
        if (boss.bossPlasmaCooldown <= 0 && targetDistance <= novaCannonRange + 100) {
            fireNovaPlasma(boss, angleToTarget);
            boss.bossPlasmaCooldown = novaPlasmaShotIntervalTicks;
        }

        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            const distanceAfterMoving = Math.hypot(
                shortestWorldDelta(boss.x, target.x),
                shortestWorldDelta(boss.y, target.y)
            );
            if (boss.bossNextAttack === 'plasmaCannon'
                && distanceAfterMoving > novaCannonRange - 50) {
                boss.bossAttackTimer = 30;
                return;
            }
            boss.bossEntering = false;
            if (boss.bossNextAttack === 'plasmaCannon') {
                boss.bossCannonAngle = cannonAngleToTarget;
                boss.gunAngle = boss.bossCannonAngle;
                boss.bossCannonRange = 0;
                boss.bossAttackState = 'plasmaCannonCharge';
                boss.bossAttackTimer = novaCannonChargeTicks;
                boss.bossNextAttack = 'novaBurst';
                playTankWeaponSound(boss, 'charge');
            } else {
                boss.bossAttackState = 'novaBurstTelegraph';
                boss.bossAttackTimer = 42;
                boss.bossNextAttack = 'plasmaCannon';
            }
        }
        return;
    }

    turnTowardTarget();
}

function updateRapidFireBossBehavior(boss, movementSpeed, target, angleToTarget) {
    const targetDistance = Math.hypot(
        shortestWorldDelta(boss.x, target.x),
        shortestWorldDelta(boss.y, target.y)
    );
    const turnTowardTarget = () => {
        const delta = Math.atan2(
            Math.sin(angleToTarget - boss.facingAngle),
            Math.cos(angleToTarget - boss.facingAngle)
        );
        boss.facingAngle += delta * 0.08;
        boss.bodyAngle = boss.facingAngle;
    };

    if (boss.bossAttackState === 'twinBarrageTelegraph') {
        turnTowardTarget();
        boss.gunAngle = boss.bossRapidFireCenterAngle;
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'twinBarrage';
            boss.bossAttackTimer = rapidFireBossSweepTicks;
            boss.bossRapidFireShotTimer = 0;
            boss.bossRapidFireShotsFired = 0;
        }
        return;
    }

    if (boss.bossAttackState === 'twinBarrage') {
        const progress = 1 - boss.bossAttackTimer / rapidFireBossSweepTicks;
        boss.bossRapidFireAngle = boss.bossRapidFireStartAngle
            + rapidFireBossSweepAngle * progress;
        boss.gunAngle = boss.bossRapidFireAngle;
        boss.bossRapidFireShotTimer--;
        if (boss.bossRapidFireShotTimer <= 0) {
            fireRapidFireBossVolley(boss, boss.bossRapidFireAngle);
            boss.bossRapidFireShotTimer = rapidFireBossShotInterval;
        }
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'recover';
            boss.bossAttackTimer = 75;
        }
        return;
    }

    if (boss.bossAttackState === 'recover') {
        turnTowardTarget();
        const approachSpeed = movementSpeed * (
            boss.bossEntering || targetDistance > rapidFireBossAttackRange ? 1.8 : 0.65
        );
        const nextX = boss.x + Math.cos(angleToTarget) * approachSpeed;
        const nextY = boss.y + Math.sin(angleToTarget) * approachSpeed;
        if (!collidesWithMap(nextX, boss.y, boss.radius)) boss.x = nextX;
        if (!collidesWithMap(boss.x, nextY, boss.radius)) boss.y = nextY;
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            const distanceAfterMoving = Math.hypot(
                shortestWorldDelta(boss.x, target.x),
                shortestWorldDelta(boss.y, target.y)
            );
            if (distanceAfterMoving > rapidFireBossAttackRange + 120) {
                boss.bossAttackTimer = 30;
                return;
            }
            boss.bossEntering = false;
            boss.bossRapidFireCenterAngle = angleToTarget;
            boss.bossRapidFireStartAngle =
                angleToTarget - rapidFireBossSweepAngle / 2;
            boss.bossRapidFireAngle = boss.bossRapidFireStartAngle;
            boss.gunAngle = angleToTarget;
            boss.bossAttackState = 'twinBarrageTelegraph';
            boss.bossAttackTimer = rapidFireBossTelegraphTicks;
            boss.bossNextAttack = 'twinBarrage';
            playTankWeaponSound(boss, 'charge');
        }
    }
}

function updateBossBehavior(boss, movementSpeed) {
    const target = findNearestBossTarget(boss);
    const getTargetDistance = () => Math.hypot(
        shortestWorldDelta(boss.x, target.x),
        shortestWorldDelta(boss.y, target.y)
    );
    const angleToTarget = Math.atan2(
        shortestWorldDelta(boss.y, target.y),
        shortestWorldDelta(boss.x, target.x)
    );
    if (boss.bossType === 'rapidfire') {
        updateRapidFireBossBehavior(boss, movementSpeed, target, angleToTarget);
        return;
    }
    if (boss.bossType === 'nova') {
        updateNovaBossBehavior(boss, movementSpeed, target, angleToTarget);
        return;
    }
    const turnTowardTarget = () => {
        const delta = Math.atan2(
            Math.sin(angleToTarget - boss.facingAngle),
            Math.cos(angleToTarget - boss.facingAngle)
        );
        boss.facingAngle += delta * 0.08;
        boss.bodyAngle = boss.facingAngle;
        boss.gunAngle = angleToTarget;
    };

    if (boss.bossAttackState === 'flameTelegraph') {
        boss.facingAngle = boss.bossFlameAngle;
        boss.bodyAngle = boss.bossFlameAngle;
        boss.gunAngle = boss.bossFlameAngle;
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'flame';
            boss.bossAttackTimer = bossFlameAttackDurationTicks;
            boss.bossFlameCooldown = 0;
            playTankWeaponSound(boss, 'flamethrower');
        }
        return;
    }

    if (boss.bossAttackState === 'flame') {
        boss.facingAngle = boss.bossFlameAngle;
        boss.bodyAngle = boss.bossFlameAngle;
        boss.gunAngle = boss.bossFlameAngle;
        boss.bossAttackTimer--;
        boss.bossFlameCooldown--;
        if (boss.bossFlameCooldown <= 0) {
            createBossFlame(boss);
            boss.bossFlameCooldown = bossFlameShotIntervalTicks;
        }
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'recover';
            boss.bossAttackTimer = 40;
        }
        return;
    }

    if (boss.bossAttackState === 'telegraph') {
        boss.bodyAngle = boss.bossChargeAngle;
        boss.facingAngle = boss.bossChargeAngle;
        boss.gunAngle = boss.bossChargeAngle;
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'charge';
            boss.bossAttackTimer = 36;
            boss.bossChargeHit = false;
        }
        return;
    }

    if (boss.bossAttackState === 'infernoSweepTelegraph') {
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'infernoSweep';
            boss.bossAttackTimer = infernoSweepDurationTicks;
            boss.bossSweepHitCooldowns = new Map();
            playTankWeaponSound(boss, 'flamethrower');
        }
        return;
    }

    if (boss.bossAttackState === 'infernoSweep') {
        const progress = 1 - boss.bossAttackTimer / infernoSweepDurationTicks;
        const extensionProgress = Math.min(
            1,
            progress * infernoSweepDurationTicks / infernoSweepExtendTicks
        );
        boss.bossSweepRange = infernoSweepRange * extensionProgress;
        boss.bossSweepAngle = boss.bossSweepStartAngle
            + (boss.bossSweepEndAngle - boss.bossSweepStartAngle) * progress;
        boss.gunAngle = boss.bossSweepAngle;
        damageInfernoSweepTargets(boss);
        if (boss.bossAttackTimer % 18 === 0) {
            playTankWeaponSound(boss, 'flamethrower');
        }
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'recover';
            boss.bossAttackTimer = 45;
        }
        return;
    }

    if (boss.bossAttackState === 'charge') {
        boss.bodyAngle = boss.bossChargeAngle;
        boss.facingAngle = boss.bossChargeAngle;
        boss.gunAngle = boss.bossChargeAngle;
        const chargeSpeed = 7.5;
        const nextX = boss.x + Math.cos(boss.bossChargeAngle) * chargeSpeed;
        const nextY = boss.y + Math.sin(boss.bossChargeAngle) * chargeSpeed;
        if (collidesWithMap(nextX, nextY, boss.radius)) {
            boss.bossAttackTimer = 0;
        } else {
            boss.x = nextX;
            boss.y = nextY;
        }

        const chargeTargets = [player, ...enemies.filter(enemy => enemy.isFriendly && !enemy.isDead)];
        if (!boss.bossChargeHit) {
            for (const chargeTarget of chargeTargets) {
                if (chargeTarget.isDead) continue;
                const distance = Math.hypot(chargeTarget.x - boss.x, chargeTarget.y - boss.y);
                if (distance >= boss.radius + chargeTarget.radius) continue;
                boss.bossChargeHit = true;
                boss.contactCooldown = 60;
                if (chargeTarget === player) {
                    if (player.powerUps.shield <= 0) {
                        applyPlayerDamage(30);
                        shakeTimer = 14;
                        playSound('explosion');
                    }
                } else {
                    chargeTarget.health -= 3;
                    shakeTimer = 10;
                    playExplosionSound(chargeTarget);
                    if (chargeTarget.health <= 0) beginTankDeath(chargeTarget);
                }
                break;
            }
        }
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            boss.bossAttackState = 'recover';
            boss.bossAttackTimer = 45;
        }
        return;
    }

    if (boss.bossAttackState === 'recover') {
        turnTowardTarget();
        const approachSpeed = movementSpeed * (
            boss.bossEntering || getTargetDistance() > bossFlameAttackRange ? 2 : 0.7
        );
        const nextX = boss.x + Math.cos(angleToTarget) * approachSpeed;
        const nextY = boss.y + Math.sin(angleToTarget) * approachSpeed;
        if (!collidesWithMap(nextX, boss.y, boss.radius)) boss.x = nextX;
        if (!collidesWithMap(boss.x, nextY, boss.radius)) boss.y = nextY;
        boss.bossAttackTimer--;
        if (boss.bossAttackTimer <= 0) {
            if (boss.bossNextAttack === 'flame'
                && getTargetDistance() > bossFlameAttackRange) {
                boss.bossAttackTimer = 30;
                return;
            }
            boss.bossEntering = false;
            if (boss.bossNextAttack === 'charge') {
                boss.bossAttackState = 'telegraph';
                boss.bossAttackTimer = 45;
                boss.bossChargeAngle = angleToTarget;
                boss.bossNextAttack = 'flame';
            } else if (boss.bossNextAttack === 'infernoSweep') {
                boss.bossSweepStartAngle = angleToTarget - infernoSweepAngle / 2;
                boss.bossSweepEndAngle = angleToTarget + infernoSweepAngle / 2;
                boss.bossSweepAngle = boss.bossSweepStartAngle;
                boss.bossSweepRange = 0;
                boss.gunAngle = angleToTarget;
                boss.bossAttackState = 'infernoSweepTelegraph';
                boss.bossAttackTimer = infernoSweepTelegraphTicks;
                boss.bossNextAttack = 'charge';
            } else {
                boss.bossFlameAngle = angleToTarget;
                boss.facingAngle = angleToTarget;
                boss.bodyAngle = angleToTarget;
                boss.gunAngle = angleToTarget;
                boss.bossAttackState = 'flameTelegraph';
                boss.bossAttackTimer = bossFlameTelegraphTicks;
                boss.bossNextAttack = 'infernoSweep';
                playTankWeaponSound(boss, 'charge');
            }
        }
        return;
    }

    turnTowardTarget();
}

function findBossSpawnPosition(radius) {
    const cellSize = mapCellSize();
    let nearestPosition = null;
    let nearestDistance = Infinity;
    for (let attempt = 0; attempt < 240; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = 650 + Math.random() * 600;
        const x = player.x + Math.cos(angle) * distance;
        const y = player.y + Math.sin(angle) * distance;
        if (x < radius + cellSize || y < radius + cellSize
            || x > worldWidth - radius - cellSize || y > worldHeight - radius - cellSize) continue;
        if (collidesWithMap(x, y, radius)
            || !isOutsideCameraView(x, y, radius + 16)) continue;
        if (distance < nearestDistance) {
            nearestPosition = { x, y };
            nearestDistance = distance;
        }
    }
    return nearestPosition;
}

function spawnBoss() {
    const bossRadius = bossTankSize * 0.42;
    const position = findBossSpawnPosition(bossRadius);
    if (!position) return false;

    const colorCode = enemyTankColors.find(color => color !== player.colorCode) || enemyTankColors[0];
    const colorSet = enemyTankSprites.find(group => group.colorCode === colorCode);
    const bossNumber = Math.floor(nextBossScore / 10000);
    const bossTypeCycle = ['inferno', 'nova', 'rapidfire'];
    const bossType = bossTypeCycle[(bossNumber - 1) % bossTypeCycle.length];
    const boss = createTank(colorCode, position.x, position.y);
    boss.isBoss = true;
    boss.bossType = bossType;
    boss.type = bossType;
    boss.radius = bossRadius;
    boss.health = bossBaseHealth + (bossNumber - 1) * 40;
    boss.maxHealth = boss.health;
    boss.speed = 0.85;
    boss.hullIndex = bossType === 'nova' ? 1 : bossType === 'rapidfire' ? 5 : 7;
    boss.hullImage = colorSet.hulls[boss.hullIndex];
    boss.gunIndex = bossType === 'nova' ? 1 : bossType === 'rapidfire' ? 5 : 7;
    boss.gunImage = colorSet.guns[boss.gunIndex];
    boss.bossAttackState = 'recover';
    boss.bossAttackTimer = 180;
    boss.bossFlameCooldown = 0;
    boss.bossPlasmaCooldown = 30;
    boss.bossNextAttack = bossType === 'nova'
        ? 'plasmaCannon'
        : bossType === 'rapidfire' ? 'twinBarrage' : 'flame';
    boss.bossEntering = true;
    boss.bossChargeAngle = 0;
    boss.bossChargeHit = false;
    boss.bossCannonAngle = 0;
    boss.bossCannonRange = 0;
    boss.bossCannonDamageCooldown = 0;
    boss.bossSweepStartAngle = 0;
    boss.bossSweepEndAngle = 0;
    boss.bossSweepAngle = 0;
    boss.bossSweepRange = 0;
    boss.bossSweepHitCooldowns = new Map();
    boss.bossFlameAngle = 0;
    boss.bossRapidFireCenterAngle = 0;
    boss.bossRapidFireStartAngle = 0;
    boss.bossRapidFireAngle = 0;
    boss.bossRapidFireShotTimer = 0;
    boss.bossRapidFireShotsFired = 0;
    enemies.push(boss);
    startBossMusic(bossType);
    supplyDropCooldown = 300;
    supplyDropWarningTicks = 0;
    supplyDrops = [];

    bossWarningTicks = 180;
    document.getElementById('boss-name').innerText = {
        inferno: 'BOSS: INFERNO',
        nova: 'BOSS: NOVA',
        rapidfire: 'BOSS: TEMPEST'
    }[bossType];
    document.getElementById('boss-warning').classList.remove('hidden');
    document.getElementById('boss-hud').classList.remove('hidden');
    playSound('bossWarning');
    const activeEnemies = enemies
        .filter(enemy => !enemy.isFriendly && !enemy.isBoss && !enemy.isDead)
        .sort((first, second) => {
            const firstDistance = Math.hypot(first.x - player.x, first.y - player.y);
            const secondDistance = Math.hypot(second.x - player.x, second.y - player.y);
            return firstDistance - secondDistance;
        });
    activeEnemies.slice(2).forEach(enemy => beginTankDeath(enemy, false));
    return true;
}

function findSupplyDropPosition() {
    const cellSize = mapCellSize();
    for (let attempt = 0; attempt < 80; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = 180 + Math.random() * 300;
        const x = Math.max(cellSize * 2, Math.min(worldWidth - cellSize * 2,
            player.x + Math.cos(angle) * distance));
        const y = Math.max(cellSize * 2, Math.min(worldHeight - cellSize * 2,
            player.y + Math.sin(angle) * distance));
        if (!collidesWithMap(x, y, 28)) return { x, y };
    }
    return { x: player.x, y: player.y };
}

function updateSupplyDrops(activeBoss) {
    const warningElement = document.getElementById('supply-drop-warning');
    if (!activeBoss || gameMode !== 'mission') {
        supplyDropWarningTicks = 0;
        supplyDropPosition = null;
        supplyDrops = [];
        warningElement.classList.add('hidden');
        return;
    }

    if (supplyDropWarningTicks > 0) {
        supplyDropWarningTicks--;
        warningElement.innerText =
            `SUPPLY DROP INCOMING ${Math.ceil(supplyDropWarningTicks / 60)}`;
        if (supplyDropWarningTicks === 0) {
            if (!supplyDropPosition) supplyDropPosition = findSupplyDropPosition();
            const dropType = choosePowerUpDropType(true);
            supplyDrops.push({
                x: supplyDropPosition.x,
                y: supplyDropPosition.y,
                dropY: supplyDropPosition.y - 300,
                ticks: 180,
                maxTicks: 180,
                type: dropType
            });
            supplyDropPosition = null;
            supplyDropCooldown = 900;
            warningElement.classList.add('hidden');
        }
    } else if (supplyDropCooldown > 0) {
        supplyDropCooldown--;
    } else if (supplyDrops.length === 0) {
        supplyDropPosition = findSupplyDropPosition();
        supplyDropWarningTicks = 180;
        warningElement.classList.remove('hidden');
    }

    for (let index = supplyDrops.length - 1; index >= 0; index--) {
        const drop = supplyDrops[index];
        drop.ticks--;
        const progress = 1 - drop.ticks / drop.maxTicks;
        drop.dropY = drop.y - 300 * (1 - progress);
        if (drop.ticks <= 0) {
            powerUps.push({
                x: drop.x,
                y: drop.y,
                type: drop.type,
                radius: 32,
                life: 1200
            });
            supplyDrops.splice(index, 1);
        }
    }
}

function updateEnemies() {
    if (player.isDead) return;
    if (gameMode === 'mission'
        && score >= nextBossScore
        && !enemies.some(enemy => enemy.isBoss)) {
        if (spawnBoss()) nextBossScore += 10000;
    }
    const difficulty = getDynamicDifficulty();
    const bossActive = enemies.some(enemy => enemy.isBoss && !enemy.isDead);
    const activeEnemyCount = enemies.filter(enemy => !enemy.isFriendly && !enemy.isDead && !enemy.isBoss).length;
    const maxActiveEnemies = bossActive ? 2 : difficulty.maxActiveEnemies;
    if (activeEnemyCount >= maxActiveEnemies) return;
    spawnTimer++;
    const spawnInterval = bossActive ? difficulty.spawnInterval * 2 : difficulty.spawnInterval;
    if (spawnTimer < spawnInterval) return;
    spawnTimer = 0;
    let typeRand = Math.random();
    let type = 'chaser';
    if (score > 300 && typeRand > 0.5) type = 'turret';
    if (score > 700 && typeRand > 0.85) type = 'tank';

    const monster = gameMode === 'dungeon'
        ? dungeonMonsterTypes[Math.floor(Math.random() * dungeonMonsterTypes.length)]
        : null;
    const enemyColor = monster
        ? null
        : enemyTankSprites.filter(group => group.colorCode !== player.colorCode)[
            Math.floor(Math.random() * enemyTankColors.filter(color => color !== player.colorCode).length)
        ];
    const enemyRadius = monster ? monster.radius : (enemyTankSize * 0.38);
    let spawnPosition = null;
    const cellSize = mapCellSize();
    for (let attempt = 0; attempt < 80; attempt++) {
        const room = gameMode === 'dungeon' && dungeonRooms.length
            ? dungeonRooms[Math.floor(Math.random() * dungeonRooms.length)]
            : null;
        const column = room
            ? room.left + 3 + Math.floor(Math.random() * Math.max(1, room.width - 6))
            : 1 + Math.floor(Math.random() * (mapColumns - 2));
        const row = room
            ? room.top + 3 + Math.floor(Math.random() * Math.max(1, room.height - 6))
            : 1 + Math.floor(Math.random() * (mapRows - 2));
        const candidateX = column * cellSize + cellSize / 2;
        const candidateY = row * cellSize + cellSize / 2;
        if (collidesWithMap(candidateX, candidateY, enemyRadius)) continue;
        const distance = Math.hypot(
            shortestWorldDelta(player.x, candidateX),
            shortestWorldDelta(player.y, candidateY)
        );
        const outsideView = isOutsideCameraView(candidateX, candidateY, enemyRadius + 16);
        const acceptableDistance = outsideView && (gameMode === 'dungeon'
            ? distance > 350 && distance < 1500
            : distance > 240 && distance < 950);
        if (acceptableDistance) {
            spawnPosition = { x: candidateX, y: candidateY };
            break;
        }
    }

    if (!spawnPosition) {
        const safePositions = [];
        const spawnRegions = gameMode === 'dungeon' ? dungeonRooms : [{
            left: 1, top: 1, width: mapColumns - 2, height: mapRows - 2
        }];
        for (const room of spawnRegions) {
            const margin = Math.ceil(enemyRadius / cellSize) + 1;
            for (let row = room.top + margin; row < room.top + room.height - margin; row++) {
                for (let column = room.left + margin; column < room.left + room.width - margin; column++) {
                    const candidateX = column * cellSize + cellSize / 2;
                    const candidateY = row * cellSize + cellSize / 2;
                    const distance = Math.hypot(
                        shortestWorldDelta(player.x, candidateX),
                        shortestWorldDelta(player.y, candidateY)
                    );
                    if (!collidesWithMap(candidateX, candidateY, enemyRadius)
                        && isOutsideCameraView(candidateX, candidateY, enemyRadius + 16)
                        && distance > 240 && distance < 1500) {
                        safePositions.push({ x: candidateX, y: candidateY });
                    }
                }
            }
        }
        if (safePositions.length > 0) {
            spawnPosition = safePositions[Math.floor(Math.random() * safePositions.length)];
        }
    }
    if (!spawnPosition) return;
    if (!monster) {
        const enemy = createTank(enemyColor.colorCode, spawnPosition.x, spawnPosition.y);
        enemy.type = type;
        enemy.health = type === 'tank' ? 8 : (type === 'turret' ? 4 : 2);
        enemy.maxHealth = enemy.health;
        enemy.speed = type === 'tank' ? 0.7 : (type === 'turret' ? 1.0 : 1.4);
        enemies.push(enemy);
        return;
    }
    enemies.push({
        x: spawnPosition.x, y: spawnPosition.y,
        type: type,
        radius: enemyRadius,
        health: monster ? monster.health : (type === 'tank' ? 8 : (type === 'turret' ? 4 : 2)),
        maxHealth: monster ? monster.health : (type === 'tank' ? 8 : (type === 'turret' ? 4 : 2)),
        speed: monster ? monster.speed : (type === 'tank' ? 0.7 : (type === 'turret' ? 1.0 : 1.4)),
        color: monster.color,
        monster,
        animationState: 'idle',
        animationFrame: 0,
        animationTick: 0,
        facingAngle: Math.PI / 2,
        facingRight: false,
        attackCooldown: 0,
        attackHasHit: false,
        pathTimer: 0,
        pathTargetIndex: -1,
        pathWaypoint: null,
        stuckTicks: 0,
        contactCooldown: 0,
        isDead: false,
        deathTicks: 0
    });
}

const tank1990TileSize = 20;
const tank1990MapLayout = [
    "..........................",
    "..........................",
    "..BB..BB..BB....BB..BB..BB",
    "..BB..BB..BB....BB..BB..BB",
    "..BB..BB..BB....BB..BB..BB",
    "..BB..BB..BB....BB..BB..BB",
    "..BB..BB..BB....BB..BB..BB",
    "..BB..BB..BB....BB..BB..BB",
    "......BB............BB....",
    "......BB............BB....",
    "..BB......BB....BB......BB",
    "..BB......BB....BB......BB",
    "..BB..BB..BB....BB..BB..BB",
    "..BB..BB..BB....BB..BB..BB",
    "......BB............BB....",
    "......BB............BB....",
    "..BB..BB..BB....BB..BB..BB",
    "..BB..BB..BB....BB..BB..BB",
    "..BB..BB..BB....BB..BB..BB",
    "..BB..BB..BB....BB..BB..BB",
    "..........................",
    "..........................",
    "...........BBBB...........",
    "...........BXXB...........",
    "...........BXXB...........",
    "...........BXXB..........."
];
const tank1990Directions = [
    { x: 0, y: -1, angle: -Math.PI / 2 },
    { x: 1, y: 0, angle: 0 },
    { x: 0, y: 1, angle: Math.PI / 2 },
    { x: -1, y: 0, angle: Math.PI }
];

function createTank1990Tank(x, y, colorCode, isPlayer) {
    const tank = createTank(colorCode, x, y, false);
    if (isPlayer) applyTankCustomization(tank);
    tank.radius = 18;
    tank.bodyAngle = -Math.PI / 2;
    tank.gunAngle = -Math.PI / 2;
    tank.retroDirection = 0;
    tank.retroSpeed = isPlayer ? 2.2 : 1.5 + Math.random() * 0.5;
    tank.retroIsPlayer = isPlayer;
    tank.retroCooldown = isPlayer ? 0 : 35 + Math.floor(Math.random() * 45);
    tank.retroInvulnerable = isPlayer ? 120 : 0;
    tank.retroTurnTimer = 0;
    tank.active = true;
    tank.isDead = false;
    return tank;
}

function startTank1990Mode() {
    stopTankMovementSound(player);
    enemies.forEach(stopTankMovementSound);
    if (tank1990) {
        stopTankMovementSound(tank1990.player);
        tank1990.enemies.forEach(stopTankMovementSound);
    }
    gameMode = 'tank1990';
    gameState = 'PLAYING';
    updateModeWorkInProgress();
    updateMissionStageDisplay();
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
    document.getElementById('stage-transition-overlay').classList.add('hidden');
    document.getElementById('boss-hud').classList.add('hidden');
    document.getElementById('boss-warning').classList.add('hidden');
    keys = {};
    mouse.down = false;
    score = 0;
    multiplier = 1;
    const playerColor = enemyTankColors[0];
    const enemyColors = enemyTankColors.slice(1);
    tank1990 = {
        map: tank1990MapLayout.map(row => row.split('')),
        player: createTank1990Tank(178, 498, playerColor, true),
        enemies: [],
        bullets: [],
        lives: 3,
        enemiesLeft: 20,
        spawnTimer: 0,
        wave: 1,
        baseDestroyed: false,
        enemyColors
    };
    supplyDrops = [];
    supplyDropCooldown = 0;
    supplyDropWarningTicks = 0;
    supplyDropPosition = null;
    document.getElementById('supply-drop-warning').classList.add('hidden');
    enemies = [];
    bullets = [];
    enemyBullets = [];
    particles = [];
    powerUps = [];
    muzzleFlashes = [];
    tankTracks = [];
    document.getElementById('power-up-notice').classList.add('hidden');
    document.getElementById('health-bar').parentElement.classList.add('hidden');
    document.getElementById('health-bar').parentElement.previousElementSibling.innerText = `Lives: ${tank1990.lives}`;
    document.getElementById('multiplier-display').parentElement.querySelector('span').innerText = 'Wave';
    document.getElementById('menu-title').innerText = 'TANK 1990';
    document.getElementById('menu-subtitle').innerText = 'Battle City mode: hancurkan tank musuh dan lindungi markas!';
    updateMenuControlHints();
    document.getElementById('final-stats').classList.add('hidden');
    document.getElementById('menu-overlay').classList.add('hidden');
    updateTank1990Hud();
    showGameplayControls();
}

function updateTank1990Hud() {
    if (!tank1990) return;
    document.getElementById('score-display').innerText = score;
    document.getElementById('health-bar').parentElement.previousElementSibling.innerText = `Lives: ${tank1990.lives}`;
    document.getElementById('multiplier-display').innerText = tank1990.wave;
}

function tank1990Bounds(tank) {
    return {
        left: tank.x - 18,
        right: tank.x + 18,
        top: tank.y - 18,
        bottom: tank.y + 18
    };
}

function tank1990Overlaps(first, second) {
    const a = tank1990Bounds(first);
    const b = tank1990Bounds(second);
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function tank1990MapCollision(tank, nextX = tank.x, nextY = tank.y) {
    const left = Math.floor((nextX - 18) / tank1990TileSize);
    const right = Math.floor((nextX + 17) / tank1990TileSize);
    const top = Math.floor((nextY - 18) / tank1990TileSize);
    const bottom = Math.floor((nextY + 17) / tank1990TileSize);
    for (let row = top; row <= bottom; row++) {
        for (let column = left; column <= right; column++) {
            if (row < 0 || column < 0 || row >= 26 || column >= 26) return true;
            if ('BSWXZ'.includes(tank1990.map[row][column])) return true;
        }
    }
    return false;
}

function moveTank1990Tank(tank, directionIndex) {
    const direction = tank1990Directions[directionIndex];
    const previousX = tank.x;
    const previousY = tank.y;
    tank.retroDirection = directionIndex;
    tank.bodyAngle = direction.angle;
    tank.gunAngle = tank.retroAimAngle == null ? direction.angle : tank.retroAimAngle;
    const nextX = tank.x + direction.x * tank.retroSpeed;
    const nextY = tank.y + direction.y * tank.retroSpeed;
    if (!tank1990MapCollision(tank, nextX, nextY)) {
        tank.x = nextX;
        tank.y = nextY;
    }
    if (tank1990Overlaps(tank, tank1990.player) && tank !== tank1990.player) {
        tank.x = previousX;
        tank.y = previousY;
    }
    for (const other of tank1990.enemies) {
        if (other !== tank && other.active && tank1990Overlaps(tank, other)) {
            tank.x = previousX;
            tank.y = previousY;
            break;
        }
    }
    return tank.x !== previousX || tank.y !== previousY;
}

function shootTank1990(tank) {
    if (tank.retroCooldown > 0) return;
    if (tank1990.bullets.some(bullet => bullet.isPlayer === tank.retroIsPlayer)) return;
    const direction = tank.retroAimAngle == null
        ? tank1990Directions[tank.retroDirection]
        : { x: Math.cos(tank.retroAimAngle), y: Math.sin(tank.retroAimAngle) };
    tank1990.bullets.push({
        x: tank.x + direction.x * 22,
        y: tank.y + direction.y * 22,
        dx: direction.x * 6,
        dy: direction.y * 6,
        isPlayer: tank.retroIsPlayer,
        active: true
    });
    tank.retroCooldown = tank.retroIsPlayer ? 18 : 65;
    playTankWeaponSound(tank, 'shoot');
}

function spawnTank1990Enemy() {
    if (tank1990.enemiesLeft <= 0 || tank1990.enemies.length >= 4) return;
    const spawns = [18, 258, 498];
    for (let attempt = 0; attempt < spawns.length; attempt++) {
        const x = spawns[Math.floor(Math.random() * spawns.length)];
        const enemy = createTank1990Tank(
            x,
            18,
            tank1990.enemyColors[Math.floor(Math.random() * tank1990.enemyColors.length)],
            false
        );
        enemy.retroDirection = 2;
        enemy.bodyAngle = Math.PI / 2;
        enemy.gunAngle = Math.PI / 2;
        if (tank1990MapCollision(enemy)
            || tank1990Overlaps(enemy, tank1990.player)
            || tank1990.enemies.some(other => tank1990Overlaps(enemy, other))) continue;
        tank1990.enemies.push(enemy);
        tank1990.enemiesLeft--;
        return;
    }
}

function destroyTank1990Base() {
    if (tank1990.baseDestroyed) return;
    tank1990.baseDestroyed = true;
    for (const row of [23, 24]) {
        for (const column of [12, 13]) tank1990.map[row][column] = 'Z';
    }
    gameOver();
}

function updateTank1990Mode() {
    if (!tank1990 || gameState !== 'PLAYING') return;
    const playerTank = tank1990.player;
    if (playerTank.retroCooldown > 0) playerTank.retroCooldown--;
    if (playerTank.retroInvulnerable > 0) playerTank.retroInvulnerable--;
    let playerDirection = -1;
    if (isMovementKeyPressed('up')) playerDirection = 0;
    else if (isMovementKeyPressed('right')) playerDirection = 1;
    else if (isMovementKeyPressed('down')) playerDirection = 2;
    else if (isMovementKeyPressed('left')) playerDirection = 3;
    const playerIsMoving = playerDirection >= 0 && moveTank1990Tank(playerTank, playerDirection);
    setTankMovementSound(playerTank, playerIsMoving);
    if (keys.Space) shootTank1990(playerTank);

    tank1990.spawnTimer++;
    if (tank1990.spawnTimer >= 120) {
        spawnTank1990Enemy();
        tank1990.spawnTimer = 0;
    }
    if (tank1990.enemiesLeft === 0 && tank1990.enemies.length === 0) {
        tank1990.enemiesLeft = 20;
        tank1990.wave++;
    }

    for (const enemy of tank1990.enemies) {
        if (enemy.retroCooldown > 0) enemy.retroCooldown--;
        if (enemy.retroTurnTimer > 0) enemy.retroTurnTimer--;
        const canMove = moveTank1990Tank(enemy, enemy.retroDirection);
        setTankMovementSound(enemy, canMove);
        if (!canMove || enemy.retroTurnTimer === 0) {
            enemy.retroDirection = Math.floor(Math.random() * 4);
            enemy.retroTurnTimer = 30 + Math.floor(Math.random() * 60);
        }
        if (Math.random() < 0.025) shootTank1990(enemy);
    }

    for (const bullet of tank1990.bullets) {
        if (!bullet.active) continue;
        bullet.x += bullet.dx;
        bullet.y += bullet.dy;
        const column = Math.floor(bullet.x / tank1990TileSize);
        const row = Math.floor(bullet.y / tank1990TileSize);
        if (column < 0 || row < 0 || column >= 26 || row >= 26) {
            bullet.active = false;
            continue;
        }
        const block = tank1990.map[row][column];
        if (block === 'B') {
            tank1990.map[row][column] = '.';
            bullet.active = false;
            continue;
        }
        if (block === 'S' || block === 'Z') {
            bullet.active = false;
            continue;
        }
        if (block === 'X') {
            bullet.active = false;
            destroyTank1990Base();
            return;
        }
        if (bullet.isPlayer) {
            const target = tank1990.enemies.find(enemy =>
                enemy.active && Math.abs(enemy.x - bullet.x) < 20 && Math.abs(enemy.y - bullet.y) < 20
            );
            if (target) {
                target.active = false;
                stopTankMovementSound(target);
                playExplosionSound(target);
                bullet.active = false;
                score += 100;
                updateTank1990Hud();
            }
        } else if (playerTank.retroInvulnerable <= 0
            && Math.abs(playerTank.x - bullet.x) < 20
            && Math.abs(playerTank.y - bullet.y) < 20) {
            bullet.active = false;
            tank1990.lives--;
            stopTankMovementSound(playerTank);
            playExplosionSound(playerTank);
            if (tank1990.lives <= 0) {
                updateTank1990Hud();
                gameOver();
                return;
            }
            tank1990.player = createTank1990Tank(178, 498, enemyTankColors[0], true);
            tank1990.player.retroInvulnerable = 120;
            updateTank1990Hud();
        }
    }
    for (let firstIndex = 0; firstIndex < tank1990.bullets.length; firstIndex++) {
        const first = tank1990.bullets[firstIndex];
        if (!first.active) continue;
        for (let secondIndex = firstIndex + 1; secondIndex < tank1990.bullets.length; secondIndex++) {
            const second = tank1990.bullets[secondIndex];
            if (second.active && first.isPlayer !== second.isPlayer
                && Math.abs(first.x - second.x) < 5
                && Math.abs(first.y - second.y) < 5) {
                first.active = false;
                second.active = false;
                break;
            }
        }
    }
    tank1990.bullets = tank1990.bullets.filter(bullet => bullet.active);
    tank1990.enemies = tank1990.enemies.filter(enemy => enemy.active);
    updateTank1990Hud();
}

function drawTank1990Mode() {
    const size = tank1990TileSize;
    const boardSize = 26 * size;
    const scale = Math.min(1, canvas.width / boardSize, canvas.height / boardSize);
    const offsetX = Math.floor((canvas.width - boardSize * scale) / 2);
    const offsetY = Math.floor((canvas.height - boardSize * scale) / 2);
    ctx.fillStyle = '#05070a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, boardSize, boardSize);
    for (let row = 0; row < 26; row++) {
        for (let column = 0; column < 26; column++) {
            const block = tank1990.map[row][column];
            const x = column * size;
            const y = row * size;
            if (block === 'B') {
                ctx.fillStyle = '#a9362b';
                ctx.fillRect(x, y, size, size);
                ctx.fillStyle = '#e07a57';
                ctx.fillRect(x + 1, y + 2, 8, 2);
                ctx.fillRect(x + 11, y + 2, 8, 2);
                ctx.fillRect(x + 5, y + 10, 9, 2);
                ctx.fillRect(x + 1, y + 17, 7, 2);
                ctx.fillRect(x + 12, y + 17, 7, 2);
                ctx.fillStyle = '#62231f';
                ctx.fillRect(x + 9, y, 2, 9);
                ctx.fillRect(x + 3, y + 11, 2, 6);
                ctx.fillRect(x + 15, y + 12, 2, 5);
            } else if (block === 'S') {
                ctx.fillStyle = '#64748b';
                ctx.fillRect(x, y, size, size);
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(x + 3, y + 3, 14, 14);
                ctx.fillStyle = '#475569';
                ctx.fillRect(x + 6, y + 6, 8, 8);
            } else if (block === 'W') {
                ctx.fillStyle = '#1d4ed8';
                ctx.fillRect(x, y, size, size);
                ctx.fillStyle = '#60a5fa';
                ctx.fillRect(x + 2, y + 5, 7, 2);
                ctx.fillRect(x + 11, y + 13, 7, 2);
            } else if (block === 'G') {
                ctx.fillStyle = '#166534';
                ctx.fillRect(x, y, size, size);
            } else if (block === 'X' || block === 'Z') {
                if (column === 12 && row === 23) {
                    ctx.fillStyle = '#020617';
                    ctx.fillRect(x, y, size * 2, size * 2);
                    ctx.fillStyle = block === 'X' ? '#f8fafc' : '#78350f';
                    ctx.fillRect(x + 4, y + 10, 32, 9);
                    ctx.fillRect(x + 14, y + 5, 12, 21);
                    if (block === 'X') {
                        ctx.fillStyle = '#facc15';
                        ctx.fillRect(x + 26, y + 7, 7, 4);
                    } else {
                        ctx.fillStyle = '#ef4444';
                        ctx.fillRect(x + 19, y + 5, 14, 9);
                    }
                }
            }
        }
    }

    const drawTank = tank => {
        if (!tank.active && tank !== tank1990.player) return;
        if (tank.retroInvulnerable > 0 && Math.floor(Date.now() / 100) % 2 === 0) return;
        ctx.save();
        ctx.translate(tank.x, tank.y);
        drawTankSprites(tank, 38);
        ctx.restore();
    };
    drawTank(tank1990.player);
    tank1990.enemies.forEach(drawTank);

    for (const bullet of tank1990.bullets) {
        if (!bullet.active) continue;
        const angle = Math.atan2(bullet.dy, bullet.dx);
        ctx.save();
        ctx.translate(bullet.x, bullet.y);
        ctx.rotate(angle + Math.PI / 2);
        if (bulletImage.complete && bulletImage.naturalWidth > 0) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(bulletImage, -5, -12, 10, 24);
        } else {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-2, -4, 4, 8);
        }
        ctx.restore();
    }

    for (let row = 0; row < 26; row++) {
        for (let column = 0; column < 26; column++) {
            if (tank1990.map[row][column] !== 'G') continue;
            const x = column * size;
            const y = row * size;
            ctx.fillStyle = '#15803d';
            ctx.fillRect(x, y, size, size);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(x + 2, y + 3, 4, 4);
            ctx.fillRect(x + 12, y + 11, 5, 5);
        }
    }
    ctx.restore();
}

function update() {
    if (gameState === 'TRANSITIONING') {
        updateStageTransition();
        updatePlasmaSkillUi();
        updateRapidFireSkillUi();
        return;
    }
    if (gameState !== 'PLAYING') return;
    if (gameMode === 'tank1990') {
        updateTank1990Mode();
        return;
    }
    if (player.isDead) {
        player.deathTicks++;
        if (player.deathTicks >= tankWreckDuration) {
            gameOver();
            return;
        }
    }

    for (let key in player.powerUps) {
        if (player.powerUps[key] > 0) {
            player.powerUps[key]--;
            if (key === 'flamethrower' && player.powerUps[key] === 0) {
                player.gunIndex = player.defaultGunIndex;
                const colorSet = enemyTankSprites.find(group => group.colorCode === player.colorCode);
                if (!colorSet) throw new Error(`Unknown tank color code: ${player.colorCode}`);
                player.gunImage = colorSet.guns[player.defaultGunIndex];
            }
        }
    }

    if (player.characterSoundCooldown > 0) player.characterSoundCooldown--;
    if (player.characterIdleSoundCooldown > 0) player.characterIdleSoundCooldown--;
    if (player.dinoAttackCooldown > 0) player.dinoAttackCooldown--;
    player.characterAnimationTicks++;
    const isDinoMode = cheatSettings.character === 'dino';
    if (!player.isDead && isDinoMode && mouse.down
        && player.dinoAttackCooldown <= 0 && player.dinoChargeTicks <= 0) {
        startDinoCharge();
    }

    const speedBoostMultiplier = player.powerUps.speedBoost > 0 ? 1.4 : 1.0;
    let currentSpeed = player.speed * speedBoostMultiplier * cheatSettings.speedMultiplier;
    let dx = 0, dy = 0;
    if (!player.isDead) {
        if (isMovementKeyPressed('up')) dy -= 1;
        if (isMovementKeyPressed('down')) dy += 1;
        if (isMovementKeyPressed('left')) dx -= 1;
        if (isMovementKeyPressed('right')) dx += 1;
        if (mobileSticks.move.active) {
            const stickLength = Math.hypot(mobileSticks.move.x, mobileSticks.move.y);
            if (stickLength > 0.12) {
                const strength = (stickLength - 0.12) / (stickLength * 0.88);
                dx += mobileSticks.move.x * strength;
                dy += mobileSticks.move.y * strength;
            }
        }
    }

    if (isDinoMode && player.dinoChargeTicks > 0) {
        dx = Math.cos(player.dinoChargeAngle);
        dy = Math.sin(player.dinoChargeAngle);
        currentSpeed = 8.5 * cheatSettings.speedMultiplier;
    }

    const movementLength = Math.hypot(dx, dy);
    if (movementLength > 1) {
        dx /= movementLength;
        dy /= movementLength;
    }
    if (dx !== 0 || dy !== 0) {
        player.targetBodyAngle = Math.atan2(dy, dx);
    }
    const turnDelta = Math.atan2(
        Math.sin(player.targetBodyAngle - player.bodyAngle),
        Math.cos(player.targetBodyAngle - player.bodyAngle)
    );
    player.bodyAngle = Math.abs(turnDelta) < 0.001
        ? player.targetBodyAngle
        : player.bodyAngle + turnDelta * 0.18;
    const previousPlayerX = player.x;
    const previousPlayerY = player.y;
    const nextX = player.x + dx * currentSpeed;
    const nextY = player.y + dy * currentSpeed;
    if (!collidesWithMap(nextX, player.y, player.radius)) player.x = nextX;
    if (!collidesWithMap(player.x, nextY, player.radius)) player.y = nextY;
    const tankMotionX = shortestWorldDelta(previousPlayerX, player.x);
    const tankMotionY = shortestWorldDelta(previousPlayerY, player.y);
    player.characterMoving = Math.hypot(tankMotionX, tankMotionY) > 0.1;
    updateCamera();
    setTankMovementSound(player, player.characterMoving);

    lastTrackPosition = addTankTrack(player, lastTrackPosition, 8);

    if (!player.isDead) {
        if (mobileSticks.aim.active) updateAimFromStick();
        player.gunAngle = Math.atan2(
            mouse.y + camera.y - player.y,
            mouse.x + camera.x - player.x
        );
    }

    updatePlayerPlasmaSkill();
    updatePlayerRapidFireSkill();
    updatePlasmaSkillUi();
    updateRapidFireSkillUi();
    if (gameState !== 'PLAYING') return;

    if (player.shootCooldown > 0) player.shootCooldown--;
    if (!player.isDead && !isDinoMode && mouse.down && player.shootCooldown === 0) {
        const hasCharacterProjectile = cheatSettings.character !== 'tank';
        const isFlamethrower = !hasCharacterProjectile
            && (player.powerUps.flamethrower > 0 || player.defaultGunIndex === 7);
        if (isFlamethrower && player.gunIndex !== 7) {
            const colorSet = enemyTankSprites.find(group => group.colorCode === player.colorCode);
            if (!colorSet) throw new Error(`Unknown tank color code: ${player.colorCode}`);
            player.gunIndex = 7;
            player.gunImage = colorSet.guns[7];
        }
        const isPlasma = !hasCharacterProjectile && player.gunIndex === 1;
        let fireRate = isFlamethrower
            ? (player.powerUps.rapidFire > 0 ? 3 : 5)
            : (player.powerUps.rapidFire > 0 ? 6 : 14);
        if (player.rapidFireSkillTicks > 0) fireRate = Math.max(1, Math.floor(fireRate / 2));
        if (cheatSettings.instantRapidFire) fireRate = 1;
        player.shootCooldown = fireRate;
        if (hasCharacterProjectile) {
            playCharacterSound(cheatSettings.character, 'attack');
        } else {
            playTankWeaponSound(
                player,
                isFlamethrower ? 'flamethrower' : isPlasma ? 'plasma' : 'shoot'
            );
        }

        let spread = player.powerUps.spreadShot > 0 ? 0.25 : 0;
        let angles = [player.gunAngle];
        if (spread > 0) {
            angles.push(player.gunAngle - spread, player.gunAngle + spread);
        }

        const muzzles = tankGunMuzzles(player, enemyTankSize);
        angles.forEach(ang => {
            muzzles.forEach(muzzle => {
                const characterProjectileSettings = {
                    owo: { speed: 9, radius: 8, damage: 2, size: 44 },
                    ibnu: { speed: 10, radius: 9, damage: 3, size: 42 },
                    sonic: { speed: 12, radius: 10, damage: 2, size: 38 }
                }[cheatSettings.character];
                const projectileSpeed = hasCharacterProjectile
                    ? characterProjectileSettings.speed
                    : isFlamethrower ? 7 : 10;
                bullets.push({
                    x: muzzle.x,
                    y: muzzle.y,
                    vx: Math.cos(ang) * projectileSpeed,
                    vy: Math.sin(ang) * projectileSpeed,
                    angle: ang,
                    radius: hasCharacterProjectile
                        ? characterProjectileSettings.radius
                        : isFlamethrower ? 12 : isPlasma ? 6 : 4,
                    life: isFlamethrower
                        ? Math.ceil(flamethrowerAttackRange / projectileSpeed)
                        : 90,
                    damage: hasCharacterProjectile ? characterProjectileSettings.damage : 1,
                    characterProjectile: hasCharacterProjectile ? cheatSettings.character : null,
                    characterProjectileSize: hasCharacterProjectile
                        ? characterProjectileSettings.size
                        : 0,
                    isFlame: isFlamethrower,
                    isPlasma,
                    justSpawned: isFlamethrower || isPlasma,
                    animationFrame: 0,
                    animationTick: 0,
                    colorCode: player.colorCode
                });
                muzzleFlashes.push({
                    x: muzzle.x,
                    y: muzzle.y,
                    angle: ang,
                    frame: -1,
                    effectType: isPlasma ? 'plasma' : 'default'
                });
            });
        });
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
        let b = bullets[i];
        b.life--;
        if (b.justSpawned) {
            b.justSpawned = false;
        } else {
            b.x += b.vx;
            b.y += b.vy;
        }
        if (b.characterProjectile) {
            b.animationTick++;
            const frames = playerCharacterSprites[b.characterProjectile].projectile;
            if (frames.length > 1 && b.animationTick >= 8) {
                b.animationTick = 0;
                b.animationFrame = (b.animationFrame + 1) % frames.length;
            }
        }
        if (b.isFlame) {
            b.animationTick++;
            if (b.animationTick >= 3) {
                b.animationTick = 0;
                b.animationFrame = (b.animationFrame + 1) % flameImages.length;
            }
        }
        if (b.life <= 0
            || collidesWithMap(b.x, b.y, b.radius)
            || collidesWithTankWreck(b.x, b.y, b.radius)) {
            bullets.splice(i, 1);
        }
    }

    updateEnemies();
    const difficulty = getDynamicDifficulty();
    for (let i = enemies.length - 1; i >= 0; i--) {
        let e = enemies[i];
        if (e.isDead) {
            if (e.monster) {
                e.animationTick++;
                if (e.animationTick >= monsterFrameDuration) {
                    e.animationTick = 0;
                    e.animationFrame++;
                    if (e.animationFrame >= e.monster.animations.death.length) {
                        enemies.splice(i, 1);
                    }
                }
            } else {
                e.deathTicks++;
                if (e.deathTicks >= tankWreckDuration) {
                    enemies.splice(i, 1);
                }
            }
            continue;
        }
        const movementSpeed = e.speed * (e.isFriendly ? 1 : difficulty.movementMultiplier);
        if (e.contactCooldown > 0) e.contactCooldown--;
        if (e.attackCooldown > 0) e.attackCooldown--;

        const towardPlayerX = shortestWorldDelta(e.x, player.x);
        const towardPlayerY = shortestWorldDelta(e.y, player.y);
        const distanceBeforeMove = Math.hypot(towardPlayerX, towardPlayerY);
        const nearestHostile = e.isFriendly ? findNearestHostile(e) : null;
        const nearestHostileDistance = nearestHostile
            ? Math.hypot(
                shortestWorldDelta(e.x, nearestHostile.x),
                shortestWorldDelta(e.y, nearestHostile.y)
            )
            : Infinity;
        const visibleHostile = nearestHostileDistance <= 560 ? nearestHostile : null;
        const nearestFriendlyTarget = !e.isFriendly && !e.monster && !e.isBoss
            ? findNearestFriendlyTarget(e)
            : null;
        const aimTarget = e.isBoss
            ? player
            : e.isFriendly
            ? (visibleHostile || player)
            : (nearestFriendlyTarget || player);
        const towardAimX = shortestWorldDelta(e.x, aimTarget.x);
        const towardAimY = shortestWorldDelta(e.y, aimTarget.y);
        const previousEnemyX = e.x;
        const previousEnemyY = e.y;
        const hasPlayerSight = hasLineOfSight(e.x, e.y, player.x, player.y);
        const hasAimSight = hasLineOfSight(e.x, e.y, aimTarget.x, aimTarget.y);
        const holdsAttackRange = e.monster
            && e.monster.attackRange
            && e.monster.animations.attack.length
            && hasPlayerSight
            && distanceBeforeMove <= e.monster.attackRange;
        if (e.isBoss) {
            updateBossBehavior(e, movementSpeed);
        } else if (!e.monster) {
            const hasHostileTarget = !e.isFriendly || Boolean(visibleHostile);
            const tankTarget = e.isFriendly ? (visibleHostile || player) : aimTarget;
            const targetDeltaX = shortestWorldDelta(e.x, tankTarget.x);
            const targetDeltaY = shortestWorldDelta(e.y, tankTarget.y);
            const targetDistance = Math.hypot(targetDeltaX, targetDeltaY);
            const targetHasSight = hasLineOfSight(e.x, e.y, tankTarget.x, tankTarget.y);
            e.aiState = transitionTankState(
                e,
                tankTarget,
                targetDistance,
                targetHasSight,
                hasHostileTarget,
                e.gunIndex === 7 ? flamethrowerAttackRange : undefined
            );
            const shouldFlee = e.aiState === 'flee';
            let moveTarget = null;
            let stopRadius = 0;

            if (shouldFlee) {
                if (!e.fleeTarget
                    || Math.hypot(e.fleeTarget.x - e.x, e.fleeTarget.y - e.y) < movementSpeed * 2
                    || e.stuckTicks > 12) {
                    e.fleeTarget = chooseFleeWaypoint(e, tankTarget);
                    e.stuckTicks = 0;
                }
                moveTarget = e.fleeTarget;
            } else if (e.isFriendly && !visibleHostile) {
                e.fleeTarget = null;
                moveTarget = followLeader(e, player);
                if (moveTarget) stopRadius = moveTarget.stopRadius;
            } else if (e.aiState === 'attack') {
                e.fleeTarget = null;
                e.wanderTarget = null;
            } else {
                e.fleeTarget = null;
                if (!targetHasSight || e.stuckTicks > 12) {
                    e.wanderTicks--;
                    const currentWaypointDistance = e.wanderTarget
                        ? Math.hypot(
                            e.wanderTarget.x - e.x,
                            e.wanderTarget.y - e.y
                        )
                        : 0;
                    if (!e.wanderTarget || e.wanderTicks <= 0
                        || currentWaypointDistance < movementSpeed + 5 || e.stuckTicks > 12) {
                        e.wanderTarget = chooseTankWaypoint(
                            e,
                            tankTarget,
                            tankTarget,
                            e.isFriendly ? 190 : 250,
                            e.isFriendly ? 430 : 500
                        );
                        e.wanderTicks = 70 + Math.floor(Math.random() * 70);
                    }
                    moveTarget = e.wanderTarget;
                } else {
                    e.wanderTarget = null;
                    moveTarget = tankTarget;
                }
            }

            let steerX = 0;
            let steerY = 0;
            if (moveTarget) {
                const moveX = shortestWorldDelta(e.x, moveTarget.x);
                const moveY = shortestWorldDelta(e.y, moveTarget.y);
                const moveDistance = Math.hypot(moveX, moveY);
                if (moveDistance > stopRadius) {
                    steerX = moveX / moveDistance;
                    steerY = moveY / moveDistance;
                    if (stopRadius > 0) {
                        const approachSpeed = Math.min(movementSpeed, moveDistance - stopRadius);
                        steerX *= approachSpeed / movementSpeed;
                        steerY *= approachSpeed / movementSpeed;
                    }
                }
            }
            const separation = tankSeparation(e);
            const separationWeight = shouldFlee ? 0.35 : 1.6;
            steerX += separation.x * separationWeight;
            steerY += separation.y * separationWeight;
            const steerLength = Math.hypot(steerX, steerY);
            if (steerLength > 0.001) {
                const speed = shouldFlee ? movementSpeed * 1.15 : movementSpeed;
                const nextEnemyX = e.x + steerX / Math.max(1, steerLength) * speed;
                const nextEnemyY = e.y + steerY / Math.max(1, steerLength) * speed;
                if (!collidesWithMap(nextEnemyX, e.y, e.radius)) e.x = nextEnemyX;
                if (!collidesWithMap(e.x, nextEnemyY, e.radius)) e.y = nextEnemyY;
            }
        } else if (!holdsAttackRange) {
            let moveTargetX = player.x;
            let moveTargetY = player.y;
            if (gameMode === 'dungeon' && e.monster) {
                const targetIndex = mapIndex(
                    Math.floor(player.x / tileSize),
                    Math.floor(player.y / tileSize)
                );
                const directX = e.x + towardPlayerX / Math.max(1, distanceBeforeMove) * movementSpeed;
                const directY = e.y + towardPlayerY / Math.max(1, distanceBeforeMove) * movementSpeed;
                const directBlocked = collidesWithMap(directX, e.y, e.radius)
                    && collidesWithMap(e.x, directY, e.radius);
                if (!hasPlayerSight || directBlocked || e.stuckTicks > 12) {
                    e.pathTimer--;
                    if (!e.pathWaypoint || e.pathTargetIndex !== targetIndex
                        || e.pathTimer <= 0 || e.stuckTicks > 12) {
                        e.pathWaypoint = findNextPathStep(
                            e.x, e.y, player.x, player.y, e.radius
                        );
                        e.pathTargetIndex = targetIndex;
                        e.pathTimer = 20;
                        e.stuckTicks = 0;
                    }
                    if (e.pathWaypoint) {
                        moveTargetX = e.pathWaypoint.x;
                        moveTargetY = e.pathWaypoint.y;
                        const waypointDistance = Math.hypot(moveTargetX - e.x, moveTargetY - e.y);
                        if (waypointDistance < movementSpeed + 2) {
                            e.pathWaypoint = null;
                        }
                    }
                } else {
                    e.pathWaypoint = null;
                    e.pathTargetIndex = targetIndex;
                }
            }
            const moveDeltaX = shortestWorldDelta(e.x, moveTargetX);
            const moveDeltaY = shortestWorldDelta(e.y, moveTargetY);
            const moveDistance = Math.hypot(moveDeltaX, moveDeltaY);
            const nextEnemyX = e.x + moveDeltaX / Math.max(1, moveDistance) * movementSpeed;
            const nextEnemyY = e.y + moveDeltaY / Math.max(1, moveDistance) * movementSpeed;
            if (!collidesWithMap(nextEnemyX, e.y, e.radius)) e.x = nextEnemyX;
            if (!collidesWithMap(e.x, nextEnemyY, e.radius)) e.y = nextEnemyY;
        }
        const enemyMotionX = shortestWorldDelta(previousEnemyX, e.x);
        const enemyMotionY = shortestWorldDelta(previousEnemyY, e.y);
        const actualEnemyMotion = Math.hypot(enemyMotionX, enemyMotionY);
        setTankMovementSound(e, actualEnemyMotion > 0.1);
        if (!e.monster) {
            e.lastTrackPosition = addTankTrack(e, e.lastTrackPosition, 12);
        }
        e.stuckTicks = actualEnemyMotion < 0.05 && !holdsAttackRange
            ? e.stuckTicks + 1
            : 0;
        if (e.monster && e.monster.horizontalFacing && Math.abs(enemyMotionX) > 0.35) {
            e.facingRight = enemyMotionX > 0;
        } else if (e.monster && actualEnemyMotion > 0.35) {
            const targetFacingAngle = Math.atan2(enemyMotionY, enemyMotionX);
            const facingDelta = Math.atan2(
                Math.sin(targetFacingAngle - e.facingAngle),
                Math.cos(targetFacingAngle - e.facingAngle)
            );
            e.facingAngle += facingDelta * 0.18;
        } else if (!e.monster && !e.isBoss) {
            if (actualEnemyMotion > 0.15) {
                const targetFacingAngle = Math.atan2(enemyMotionY, enemyMotionX);
                const facingDelta = Math.atan2(
                    Math.sin(targetFacingAngle - e.facingAngle),
                    Math.cos(targetFacingAngle - e.facingAngle)
                );
                e.facingAngle += facingDelta * 0.2;
            }
            e.bodyAngle = e.facingAngle;
            const targetGunAngle = Math.atan2(towardAimY, towardAimX);
            const gunDelta = Math.atan2(
                Math.sin(targetGunAngle - e.gunAngle),
                Math.cos(targetGunAngle - e.gunAngle)
            );
            const turretTurnRate = e.isFriendly ? 0.14 : difficulty.turretTurnRate;
            e.gunAngle += gunDelta * turretTurnRate;
        }

        let distToPlayer = Math.hypot(
            shortestWorldDelta(e.x, player.x),
            shortestWorldDelta(e.y, player.y)
        );
        if (e.monster) {
            const desiredAnimation = e.monster.attackRange
                && e.monster.animations.attack.length
                && hasPlayerSight
                && distToPlayer <= e.monster.attackRange
                ? 'attack'
                : (e.monster.animations.run.length ? 'run' : 'idle');
            if (e.animationState !== desiredAnimation) {
                e.animationState = desiredAnimation;
                e.animationFrame = 0;
                e.animationTick = 0;
                e.attackHasHit = false;
            }
            e.animationTick++;
            const animation = e.monster.animations[e.animationState];
            const frameDuration = e.animationState === 'attack'
                ? (e.monster.attackFrameDuration || monsterFrameDuration)
                : monsterFrameDuration;
            if (e.animationTick >= frameDuration) {
                e.animationTick = 0;
                e.animationFrame = (e.animationFrame + 1) % animation.length;
                if (e.animationState === 'attack' && e.animationFrame === 0) {
                    e.attackHasHit = false;
                }
            }
            if (e.animationState === 'attack'
                && e.animationFrame === e.monster.attackHitFrame
                && !e.attackHasHit) {
                e.attackHasHit = true;
                if (e.attackCooldown === 0
                    && !player.isDead
                    && hasPlayerSight
                    && distToPlayer <= e.monster.attackRange
                    && player.powerUps.shield <= 0) {
                    applyPlayerDamage(15);
                    shakeTimer = 10;
                    e.attackCooldown = e.monster.attackCooldown;
                    playSound('explosion');
                }
            }
        }

        if (!e.isFriendly && !player.isDead && distToPlayer < player.radius + e.radius) {
            if (gameMode === 'dungeon' && e.monster) {
                if (!e.monster.attackRange
                    && player.powerUps.shield <= 0
                    && e.contactCooldown === 0) {
                    applyPlayerDamage(15);
                    shakeTimer = 10;
                    e.contactCooldown = 45;
                }
            } else {
                if (player.powerUps.shield <= 0 && e.contactCooldown === 0) {
                    applyPlayerDamage(15);
                    shakeTimer = 10;
                    e.contactCooldown = 45;
                }
            }
        }

        if (!e.isFriendly && !e.monster && e.contactCooldown === 0) {
            for (let friendlyIndex = enemies.length - 1; friendlyIndex >= 0; friendlyIndex--) {
                const friendly = enemies[friendlyIndex];
                if (!friendly.isFriendly || friendly.isDead) continue;
                const distance = Math.hypot(
                    shortestWorldDelta(e.x, friendly.x),
                    shortestWorldDelta(e.y, friendly.y)
                );
                if (distance >= e.radius + friendly.radius) continue;

                friendly.health--;
                e.contactCooldown = 45;
                particles.push({
                    x: friendly.x,
                    y: friendly.y,
                    vx: (Math.random() - 0.5) * 4,
                    vy: (Math.random() - 0.5) * 4,
                    life: 15,
                    color: friendly.color
                });
                if (friendly.health <= 0) {
                    beginTankDeath(friendly);
                }
                break;
            }
        }

        if (!e.monster && !e.isBoss && gameMode === 'mission') {
            e.shootCooldown -= e.isFriendly ? 1 : difficulty.fireRateMultiplier;
            if (e.shootCooldown <= 0
                && e.aiState === 'attack'
                && hasAimSight
                && (!e.isFriendly || visibleHostile)
                && Math.abs(Math.atan2(
                    Math.sin(Math.atan2(towardAimY, towardAimX) - e.gunAngle),
                    Math.cos(Math.atan2(towardAimY, towardAimX) - e.gunAngle)
                )) < 0.14
                && e.gunImage.complete
                && e.gunImage.naturalWidth > 0) {
                tankGunMuzzles(e, enemyTankSize).forEach(muzzle => {
                    const isFlamethrower = e.gunIndex === 7;
                    const isPlasma = e.gunIndex === 1;
                    const projectileSpeed = isFlamethrower ? 5.5 : 4.5;
                    enemyBullets.push({
                        x: muzzle.x,
                        y: muzzle.y,
                        vx: Math.cos(e.gunAngle) * projectileSpeed,
                        vy: Math.sin(e.gunAngle) * projectileSpeed,
                        angle: e.gunAngle,
                        radius: isFlamethrower ? 12 : isPlasma ? 6 : 4,
                        life: isFlamethrower
                            ? Math.ceil(flamethrowerAttackRange / projectileSpeed)
                            : 130,
                        isFlame: isFlamethrower,
                        isPlasma,
                        damage: 8,
                        justSpawned: isFlamethrower || isPlasma,
                        animationFrame: 0,
                        animationTick: 0,
                        colorCode: e.colorCode
                    });
                    muzzleFlashes.push({
                        x: muzzle.x,
                        y: muzzle.y,
                        angle: e.gunAngle,
                        frame: -1,
                        size: isPlasma ? 30 : 22,
                        effectType: isPlasma ? 'plasma' : 'default'
                    });
                });
                e.shootCooldown = e.gunIndex === 7
                    ? 7 + Math.floor(Math.random() * 5)
                    : 90 + Math.floor(Math.random() * 50);
                playTankWeaponSound(
                    e,
                    e.gunIndex === 7
                        ? 'flamethrower'
                        : e.gunIndex === 1 ? 'plasma' : 'shoot'
                );
            }
        }

        for (let j = bullets.length - 1; j >= 0; j--) {
            let b = bullets[j];
            if (b.colorCode === e.colorCode) continue;
            let dist = Math.hypot(
                shortestWorldDelta(e.x, b.x),
                shortestWorldDelta(e.y, b.y)
            );
            if (dist < b.radius + e.radius) {
                e.health -= b.damage || 1;
                if (b.isPlasma) addPlasmaImpact(b.x, b.y, b.sizeScale || 1);
                bullets.splice(j, 1);
                
                particles.push({ x: b.x, y: b.y, vx: (Math.random()-0.5)*4, vy: (Math.random()-0.5)*4, life: 15, color: e.color });

                if (e.health <= 0) {
                    if (!e.isFriendly) rewardEnemyKill(e);
                    if (!beginEnemyDeath(e)) beginTankDeath(e);
                    if (gameState !== 'PLAYING') return;
                    break;
                }
            }
        }
    }

    if (isDinoMode && player.dinoChargeTicks > 0) {
        damageDinoChargeTargets();
        player.dinoChargeTicks--;
    }

    resolveTankCollisions();

    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const bullet = enemyBullets[i];
        if (!bullet.persistUntilOutsideMap) bullet.life--;
        if (bullet.justSpawned) {
            bullet.justSpawned = false;
        } else {
            bullet.x += bullet.vx;
            bullet.y += bullet.vy;
        }
        if (bullet.isFlame) {
            bullet.animationTick++;
            if (bullet.animationTick >= 3) {
                bullet.animationTick = 0;
                bullet.animationFrame = (bullet.animationFrame + 1) % flameImages.length;
            }
        }
        const outsideMap = bullet.x < 0 || bullet.y < 0
            || bullet.x > worldWidth || bullet.y > worldHeight;
        const safelyInsideMap = bullet.x >= bullet.radius
            && bullet.y >= bullet.radius
            && bullet.x <= worldWidth - bullet.radius
            && bullet.y <= worldHeight - bullet.radius;
        const hitsMap = bullet.persistUntilOutsideMap
            ? safelyInsideMap && collidesWithMap(bullet.x, bullet.y, bullet.radius)
            : collidesWithMap(bullet.x, bullet.y, bullet.radius);
        if ((!bullet.persistUntilOutsideMap && bullet.life <= 0)
            || outsideMap
            || hitsMap
            || collidesWithTankWreck(bullet.x, bullet.y, bullet.radius)) {
            enemyBullets.splice(i, 1);
            continue;
        }
        let hitTank = false;
        for (let tankIndex = enemies.length - 1; tankIndex >= 0; tankIndex--) {
            const target = enemies[tankIndex];
            if (target.isDead
                || (target.colorCode === bullet.colorCode
                    && !(bullet.canHitFriendly && target.isFriendly))) continue;
            const tankDistance = Math.hypot(
                shortestWorldDelta(target.x, bullet.x),
                shortestWorldDelta(target.y, bullet.y)
            );
            if (tankDistance >= target.radius + bullet.radius) continue;
            target.health -= bullet.tankDamage || 1;
            if (bullet.isPlasma) {
                addPlasmaImpact(bullet.x, bullet.y, bullet.sizeScale || 1);
            }
            particles.push({
                x: bullet.x, y: bullet.y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                life: 15,
                color: target.color
            });
            if (target.health <= 0) {
                if (!target.isFriendly) rewardEnemyKill(target);
                if (!beginEnemyDeath(target)) beginTankDeath(target);
                if (gameState !== 'PLAYING') return;
            }
            enemyBullets.splice(i, 1);
            hitTank = true;
            break;
        }
        if (hitTank) continue;
        const distance = Math.hypot(
            shortestWorldDelta(player.x, bullet.x),
            shortestWorldDelta(player.y, bullet.y)
        );
        if (!player.isDead
            && bullet.colorCode !== player.colorCode
            && distance < player.radius + bullet.radius) {
            enemyBullets.splice(i, 1);
            if (bullet.isPlasma) {
                addPlasmaImpact(bullet.x, bullet.y, bullet.sizeScale || 1);
            }
            if (player.powerUps.shield <= 0) {
                applyPlayerDamage(bullet.damage || 8);
                shakeTimer = 5;
            }
        }
    }

    const activeBoss = enemies.find(enemy => enemy.isBoss && !enemy.isDead);
    updateSupplyDrops(activeBoss);

    for (let i = powerUps.length - 1; i >= 0; i--) {
        let p = powerUps[i];
        p.life--;
        if (p.life <= 0) {
            powerUps.splice(i, 1);
            continue;
        }
        let dist = Math.hypot(
            shortestWorldDelta(p.x, player.x),
            shortestWorldDelta(p.y, player.y)
        );
        if (!player.isDead && dist < player.radius + p.radius) {
            playSound('powerup');
            let pickupMessage = powerUpNames[p.type] || p.type;
            if (p.type === 'health') {
                const healed = Math.min(35, player.maxHealth - player.health);
                if (healed > 0) {
                    player.health += healed;
                    document.getElementById('power-up-duration').innerText = `+${healed} Hull`;
                } else {
                    pickupMessage = 'Darahmu Masih Penuh';
                    document.getElementById('power-up-duration').innerText = '';
                }
            } else if (p.type === 'reinforcements') {
                addFriendlyTanks(5);
                document.getElementById('power-up-duration').innerText = '5 tank kawan';
            } else {
                player.powerUps[p.type] = 400;
                if (p.type === 'flamethrower') {
                    const colorSet = enemyTankSprites.find(group => group.colorCode === player.colorCode);
                    if (!colorSet) throw new Error(`Unknown tank color code: ${player.colorCode}`);
                    player.gunIndex = 7;
                    player.gunImage = colorSet.guns[7];
                }
                document.getElementById('power-up-duration').innerText = `${Math.ceil(player.powerUps[p.type] / 60)} detik`;
            }
            const powerUpName = document.getElementById('power-up-name');
            powerUpName.innerText = pickupMessage;
            powerUpName.classList.toggle('uppercase', pickupMessage !== 'Darahmu Masih Penuh');
            document.getElementById('power-up-notice').classList.remove('hidden');
            powerUpNoticeTicks = 180;
            powerUps.splice(i, 1);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        let pt = particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life--;
        if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = plasmaImpacts.length - 1; i >= 0; i--) {
        const impact = plasmaImpacts[i];
        impact.ticks++;
        impact.frame = Math.floor(impact.ticks / 4);
        if (impact.frame >= plasmaImpactImages.length) plasmaImpacts.splice(i, 1);
    }

    for (let i = muzzleFlashes.length - 1; i >= 0; i--) {
        const flash = muzzleFlashes[i];
        flash.frame++;
        const frames = flash.effectType === 'plasma'
            ? plasmaMuzzleFlashImages
            : muzzleFlashImages;
        if (flash.frame >= frames.length) muzzleFlashes.splice(i, 1);
    }

    for (let i = tankTracks.length - 1; i >= 0; i--) {
        tankTracks[i].life--;
        if (tankTracks[i].life <= 0) tankTracks.splice(i, 1);
    }

    if (powerUpNoticeTicks > 0) {
        powerUpNoticeTicks--;
        if (powerUpNoticeTicks === 0) {
            document.getElementById('power-up-notice').classList.add('hidden');
        }
    }
    if (bossWarningTicks > 0) {
        bossWarningTicks--;
        if (bossWarningTicks === 0) {
            document.getElementById('boss-warning').classList.add('hidden');
        }
    }
    if (activeBoss) {
        document.getElementById('boss-hud').classList.remove('hidden');
        document.getElementById('boss-health-bar').style.width =
            `${Math.max(0, activeBoss.health / activeBoss.maxHealth * 100)}%`;
    } else {
        document.getElementById('boss-hud').classList.add('hidden');
    }

    document.getElementById('health-bar').style.width = Math.max(0, (player.health / player.maxHealth) * 100) + '%';
    document.getElementById('score-display').innerText = score;
    document.getElementById('multiplier-display').innerText = multiplier.toFixed(1) + 'x';
}

function drawTankSprites(tank, size, charred = false) {
    if (tank === player && cheatSettings.character !== 'tank') {
        const character = playerCharacterSprites[cheatSettings.character];
        const isCharging = cheatSettings.character === 'dino'
            && tank.dinoChargeTicks > 0;
        const animationFrames = charred
            ? []
            : isCharging
                ? character.attack
                : tank.characterMoving
                    ? character.run
                    : [];
        const image = charred
            ? character.death
            : animationFrames.length
                ? animationFrames[Math.floor(tank.characterAnimationTicks / 8) % animationFrames.length]
                : character.idle;
        if (image.complete && image.naturalWidth > 0) {
            const maxSize = size * (cheatSettings.character === 'dino' ? 1.65 : 1.5);
            const scale = Math.min(maxSize / image.naturalWidth, maxSize / image.naturalHeight);
            const width = image.naturalWidth * scale;
            const height = image.naturalHeight * scale;
            ctx.save();
            ctx.rotate(tank.bodyAngle || 0);
            ctx.imageSmoothingEnabled = false;
            ctx.filter = charred ? 'grayscale(1) brightness(0.55)' : 'none';
            ctx.shadowBlur = charred ? 0 : 7;
            ctx.shadowColor = '#f9a8d4';
            ctx.drawImage(image, -width / 2, -height / 2, width, height);
            ctx.restore();
            return;
        }
    }

    const hullCanvasAngle = tank.bodyAngle + Math.PI / 2;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.filter = charred ? 'grayscale(1) brightness(0.3) sepia(0.2)' : 'none';
    ctx.shadowBlur = charred ? 0 : 8;
    ctx.shadowColor = charred ? '#111' : tank.color;
    ctx.save();
    ctx.rotate(hullCanvasAngle);
    if (tank.isBoss) {
        const isNova = tank.bossType === 'nova';
        const isRapidFire = tank.bossType === 'rapidfire';
        ctx.fillStyle = isNova ? '#10263b' : isRapidFire ? '#1a2e05' : '#351311';
        ctx.strokeStyle = isNova ? '#22d3ee' : isRapidFire ? '#a3e635' : '#fb6a24';
        ctx.lineWidth = size * 0.045;
        ctx.beginPath();
        ctx.moveTo(-size * 0.42, -size * 0.22);
        ctx.lineTo(-size * 0.32, -size * 0.44);
        ctx.lineTo(-size * 0.12, -size * 0.36);
        ctx.lineTo(0, -size * 0.5);
        ctx.lineTo(size * 0.12, -size * 0.36);
        ctx.lineTo(size * 0.32, -size * 0.44);
        ctx.lineTo(size * 0.42, -size * 0.22);
        ctx.lineTo(size * 0.34, size * 0.34);
        ctx.lineTo(size * 0.12, size * 0.46);
        ctx.lineTo(0, size * 0.32);
        ctx.lineTo(-size * 0.12, size * 0.46);
        ctx.lineTo(-size * 0.34, size * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isNova ? '#155e75' : isRapidFire ? '#3f6212' : '#8f2515';
        ctx.beginPath();
        ctx.moveTo(0, -size * 0.3);
        ctx.lineTo(size * 0.2, -size * 0.04);
        ctx.lineTo(size * 0.12, size * 0.22);
        ctx.lineTo(0, size * 0.3);
        ctx.lineTo(-size * 0.12, size * 0.22);
        ctx.lineTo(-size * 0.2, -size * 0.04);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isNova ? '#cffafe' : isRapidFire ? '#ecfccb' : '#ffd166';
        ctx.lineWidth = size * 0.025;
        ctx.beginPath();
        ctx.moveTo(0, -size * 0.22);
        ctx.lineTo(0, size * 0.2);
        ctx.moveTo(-size * 0.28, -size * 0.18);
        ctx.lineTo(-size * 0.2, size * 0.18);
        ctx.moveTo(size * 0.28, -size * 0.18);
        ctx.lineTo(size * 0.2, size * 0.18);
        ctx.stroke();
        ctx.fillStyle = isNova ? '#67e8f9' : isRapidFire ? '#bef264' : '#ffcc33';
        ctx.fillRect(-size * 0.34, -size * 0.08, size * 0.08, size * 0.12);
        ctx.fillRect(size * 0.26, -size * 0.08, size * 0.08, size * 0.12);
    } else if (tank.hullImage && tank.hullImage.complete && tank.hullImage.naturalWidth > 0) {
        ctx.drawImage(tank.hullImage, -size / 2, -size / 2, size, size);
    } else {
        ctx.fillStyle = tank.color;
        ctx.fillRect(-size * 0.34, -size * 0.48, size * 0.68, size * 0.96);
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(0, enemyHullMountY[tank.hullIndex] * size, size * 0.1, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    const mount = tankMountOffset(tank, size);
    ctx.translate(mount.x, mount.y);
    ctx.rotate(tank.gunAngle + Math.PI / 2);
    if (tank.gunImage && tank.gunImage.complete && tank.gunImage.naturalWidth > 0) {
        const scale = size / 256;
        const gunWidth = tank.gunImage.naturalWidth * scale;
        const gunHeight = tank.gunImage.naturalHeight * scale;
        const pivotY = enemyGunPivotY[tank.gunIndex] * gunHeight;
        ctx.drawImage(tank.gunImage, -gunWidth / 2, -pivotY, gunWidth, gunHeight);
    } else {
        ctx.fillStyle = '#aeb8b0';
        ctx.fillRect(-3, -size * 0.45, 6, size * 0.5);
    }
    ctx.restore();

    if (tank.isFriendly && !charred) {
        ctx.save();
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ecfeff';
        ctx.strokeStyle = '#083344';
        ctx.lineWidth = 3;
        ctx.strokeText('FRIENDLY', 0, -size * 0.58);
        ctx.fillText('FRIENDLY', 0, -size * 0.58);
        ctx.restore();
    }
}

function drawTankExplosion(tank, size) {
    const frameIndex = Math.floor(tank.deathTicks / tankExplosionFrameDuration);
    if (frameIndex >= tankExplosionImages.length) return;
    const image = tankExplosionImages[frameIndex];
    if (!image.complete || image.naturalWidth === 0) return;
    const explosionSize = size * 2.4;
    ctx.save();
    ctx.globalAlpha = 1 - frameIndex / (tankExplosionImages.length * 1.4);
    ctx.imageSmoothingEnabled = false;
    const blastRadius = size * 0.9;
    const blastGlow = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, blastRadius);
    blastGlow.addColorStop(0, 'rgba(255, 242, 173, 0.98)');
    blastGlow.addColorStop(0.35, 'rgba(255, 133, 34, 0.92)');
    blastGlow.addColorStop(0.72, 'rgba(196, 55, 19, 0.64)');
    blastGlow.addColorStop(1, 'rgba(120, 25, 10, 0)');
    ctx.fillStyle = blastGlow;
    ctx.beginPath();
    ctx.arc(0, 0, blastRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(image, -explosionSize / 2, -explosionSize / 2, explosionSize, explosionSize);
    ctx.restore();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (gameMode === 'tank1990' && tank1990) {
        drawTank1990Mode();
        return;
    }

    ctx.save();
    if (shakeTimer > 0) {
        shakeTimer--;
        let ox = (Math.random() - 0.5) * 6;
        let oy = (Math.random() - 0.5) * 6;
        ctx.translate(ox, oy);
    }
    ctx.translate(-camera.x, -camera.y);
    ctx.drawImage(mapCanvas, 0, 0);

    tankTracks.forEach(track => {
        if (tankTrackImage.complete && tankTrackImage.naturalWidth > 0) {
            drawWorldCopies(track.x, track.y, 38, (x, y) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(track.angle);
                ctx.globalAlpha = (track.life / 700) * 0.65;
                ctx.drawImage(tankTrackStamp, -36, -18, 36, 36);
                ctx.drawImage(tankTrackStamp, 0, -18, 36, 36);
                ctx.restore();
            });
        }
    });

    bullets.forEach(b => {
        drawWorldCopies(b.x, b.y, 24, (x, y) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(b.angle + Math.PI / 2);
            if (b.characterProjectile) {
                const frames = playerCharacterSprites[b.characterProjectile].projectile;
                const image = frames[b.animationFrame % frames.length];
                if (image.complete && image.naturalWidth > 0) {
                    const maxSize = b.characterProjectileSize;
                    const scale = Math.min(maxSize / image.naturalWidth, maxSize / image.naturalHeight);
                    const width = image.naturalWidth * scale;
                    const height = image.naturalHeight * scale;
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(image, -width / 2, -height / 2, width, height);
                }
            } else if (b.isFlame) {
                const image = flameImages[b.animationFrame];
                if (image.complete && image.naturalWidth > 0) {
                    ctx.imageSmoothingEnabled = false;
                    const scale = b.flameScale || 1;
                    ctx.drawImage(image, -40 * scale, -74 * scale, 80 * scale, 96 * scale);
                }
            } else if (b.isPlasma) {
                const scale = b.sizeScale || 1;
                if (plasmaImage.complete && plasmaImage.naturalWidth > 0) {
                    ctx.shadowBlur = 12 * scale;
                    ctx.shadowColor = '#67e8f9';
                    ctx.drawImage(plasmaImage, -14 * scale, -25 * scale, 28 * scale, 50 * scale);
                } else {
                    ctx.fillStyle = '#a5f3fc';
                    ctx.shadowBlur = 12 * scale;
                    ctx.shadowColor = '#22d3ee';
                    ctx.beginPath();
                    ctx.ellipse(0, 0, 6 * scale, 12 * scale, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else if (bulletImage.complete && bulletImage.naturalWidth > 0) {
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(bulletImage, -9, -21, 18, 42);
            } else {
                ctx.fillStyle = '#d1d5db';
                ctx.shadowBlur = 6;
                ctx.shadowColor = '#f8fafc';
                ctx.beginPath();
                ctx.ellipse(0, 0, b.radius, b.radius * 1.8, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        });
    });

    enemyBullets.forEach(b => {
        drawWorldCopies(b.x, b.y, 24, (x, y) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(b.angle + Math.PI / 2);
            if (b.isFlame) {
                const image = flameImages[b.animationFrame];
                if (image.complete && image.naturalWidth > 0) {
                    ctx.imageSmoothingEnabled = false;
                    const scale = b.flameScale || 1;
                    ctx.drawImage(image, -40 * scale, -74 * scale, 80 * scale, 96 * scale);
                }
            } else if (b.isPlasma) {
                const scale = b.sizeScale || 1;
                if (plasmaImage.complete && plasmaImage.naturalWidth > 0) {
                    ctx.shadowBlur = 12 * scale;
                    ctx.shadowColor = '#67e8f9';
                    ctx.drawImage(plasmaImage, -14 * scale, -25 * scale, 28 * scale, 50 * scale);
                } else {
                    ctx.fillStyle = '#a5f3fc';
                    ctx.shadowBlur = 12 * scale;
                    ctx.shadowColor = '#22d3ee';
                    ctx.beginPath();
                    ctx.ellipse(0, 0, 6 * scale, 12 * scale, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else if (bulletImage.complete && bulletImage.naturalWidth > 0) {
                ctx.imageSmoothingEnabled = false;
                const scale = b.sizeScale || 1;
                ctx.drawImage(bulletImage, -7 * scale, -17 * scale, 14 * scale, 34 * scale);
            } else {
                ctx.fillStyle = enemyTankPalette[b.colorCode] || '#fb923c';
                ctx.shadowBlur = 6;
                ctx.shadowColor = ctx.fillStyle;
                ctx.beginPath();
                ctx.ellipse(0, 0, b.radius, b.radius * 1.8, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        });
    });

    enemies.forEach(e => {
        const tankSize = e.isBoss ? bossTankSize : enemyTankSize;
        const spriteSize = e.monster ? e.monster.spriteSize : tankSize;
        drawWorldCopies(e.x, e.y, Math.max(e.radius + 12, spriteSize / 2), (x, y) => {
            ctx.save();
            ctx.translate(x, y);
            if (e.isDead && !e.monster) {
                drawTankSprites(e, tankSize, true);
                drawTankExplosion(e, tankSize);
                ctx.restore();
                return;
            }
            if (gameMode === 'dungeon' && e.monster) {
                const frames = e.isDead
                    ? e.monster.animations.death
                    : e.monster.animations[e.animationState];
                const frame = frames[e.animationFrame % frames.length];
                if (e.monster.horizontalFacing) {
                    if (e.facingRight) ctx.scale(-1, 1);
                } else {
                    ctx.rotate(e.facingAngle - Math.PI / 2);
                }
                ctx.imageSmoothingEnabled = false;
                ctx.shadowBlur = 10;
                ctx.shadowColor = e.monster.color;
                if (frame.complete && frame.naturalWidth > 0) {
                    ctx.drawImage(frame, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
                } else {
                    ctx.fillStyle = e.monster.color;
                    ctx.beginPath();
                    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
                return;
                }

                if (e.isBoss && e.bossAttackState === 'telegraph') {
                    ctx.save();
                    ctx.globalAlpha = 0.35 + Math.sin(e.bossAttackTimer * 0.35) * 0.2;
                    ctx.strokeStyle = '#fb453a';
                    ctx.lineWidth = e.radius * 0.8;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(
                        Math.cos(e.bossChargeAngle) * 420,
                        Math.sin(e.bossChargeAngle) * 420
                    );
                    ctx.stroke();
                    ctx.restore();
                }
                if (e.isBoss
                    && e.bossType === 'rapidfire'
                    && e.bossAttackState === 'twinBarrageTelegraph') {
                    ctx.save();
                    ctx.globalAlpha = 0.18 + Math.sin(e.bossAttackTimer * 0.32) * 0.08;
                    ctx.fillStyle = '#fb7185';
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(
                        Math.cos(e.bossRapidFireStartAngle) * rapidFireBossAttackRange,
                        Math.sin(e.bossRapidFireStartAngle) * rapidFireBossAttackRange
                    );
                    ctx.arc(
                        0,
                        0,
                        rapidFireBossAttackRange,
                        e.bossRapidFireStartAngle,
                        e.bossRapidFireStartAngle + rapidFireBossSweepAngle
                    );
                    ctx.closePath();
                    ctx.fill();
                    ctx.globalAlpha = 0.85;
                    ctx.strokeStyle = '#fda4af';
                    ctx.lineWidth = 3;
                    ctx.setLineDash([14, 10]);
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(
                        Math.cos(e.bossRapidFireStartAngle) * rapidFireBossAttackRange,
                        Math.sin(e.bossRapidFireStartAngle) * rapidFireBossAttackRange
                    );
                    ctx.moveTo(0, 0);
                    ctx.lineTo(
                        Math.cos(e.bossRapidFireStartAngle + rapidFireBossSweepAngle) * rapidFireBossAttackRange,
                        Math.sin(e.bossRapidFireStartAngle + rapidFireBossSweepAngle) * rapidFireBossAttackRange
                    );
                    ctx.stroke();
                    ctx.restore();
                }
                if (e.isBoss
                    && e.bossType === 'rapidfire'
                    && e.bossAttackState === 'twinBarrage') {
                    ctx.save();
                    ctx.globalAlpha = 0.28;
                    ctx.strokeStyle = '#fb7185';
                    ctx.lineWidth = 10;
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = '#fb7185';
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(
                        Math.cos(e.bossRapidFireAngle) * rapidFireBossAttackRange,
                        Math.sin(e.bossRapidFireAngle) * rapidFireBossAttackRange
                    );
                    ctx.stroke();
                    ctx.restore();
                }
                if (e.isBoss && e.bossAttackState === 'flameTelegraph') {
                    const muzzle = getBossMuzzle(e, e.bossFlameAngle);
                    const progress = 1 - e.bossAttackTimer / bossFlameTelegraphTicks;
                    const flameRange = bossFlameAttackRange * progress;
                    ctx.save();
                    ctx.translate(muzzle.x - e.x, muzzle.y - e.y);
                    ctx.rotate(e.bossFlameAngle);
                    ctx.globalAlpha = 0.3 + Math.sin(e.bossAttackTimer * 0.35) * 0.12;
                    ctx.fillStyle = '#fb923c';
                    ctx.beginPath();
                    ctx.moveTo(0, -8);
                    ctx.lineTo(flameRange, -38);
                    ctx.lineTo(flameRange, 38);
                    ctx.lineTo(0, 8);
                    ctx.closePath();
                    ctx.fill();
                    ctx.globalAlpha = 0.9;
                    ctx.strokeStyle = '#fde68a';
                    ctx.lineWidth = 4;
                    ctx.setLineDash([12, 8]);
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(flameRange, 0);
                    ctx.stroke();
                    ctx.restore();
                }
                if (e.isBoss && e.bossAttackState === 'infernoSweepTelegraph') {
                    ctx.save();
                    ctx.globalAlpha = 0.18 + Math.sin(e.bossAttackTimer * 0.28) * 0.08;
                    ctx.fillStyle = '#fb6a24';
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(
                        Math.cos(e.bossSweepStartAngle) * infernoSweepRange,
                        Math.sin(e.bossSweepStartAngle) * infernoSweepRange
                    );
                    ctx.arc(0, 0, infernoSweepRange, e.bossSweepStartAngle, e.bossSweepEndAngle);
                    ctx.fill();
                    ctx.globalAlpha = 0.8;
                    ctx.strokeStyle = '#ffd166';
                    ctx.lineWidth = 4;
                    ctx.setLineDash([18, 12]);
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(
                        Math.cos(e.bossSweepStartAngle) * infernoSweepRange,
                        Math.sin(e.bossSweepStartAngle) * infernoSweepRange
                    );
                    ctx.moveTo(0, 0);
                    ctx.lineTo(
                        Math.cos(e.bossSweepEndAngle) * infernoSweepRange,
                        Math.sin(e.bossSweepEndAngle) * infernoSweepRange
                    );
                    ctx.stroke();
                    ctx.restore();
                }
                if (e.isBoss && e.bossAttackState === 'infernoSweep') {
                    const muzzle = getBossMuzzle(e, e.bossSweepAngle);
                    const beamRange = Math.max(1, e.bossSweepRange || 0);
                    ctx.save();
                    ctx.translate(muzzle.x - e.x, muzzle.y - e.y);
                    ctx.rotate(e.bossSweepAngle);
                    ctx.globalCompositeOperation = 'lighter';
                    const flicker = Math.sin(e.bossAttackTimer * 0.9) * 8;
                    const flameGradient = ctx.createLinearGradient(0, 0, beamRange, 0);
                    flameGradient.addColorStop(0, 'rgba(255, 253, 210, 0.96)');
                    flameGradient.addColorStop(0.12, 'rgba(255, 194, 66, 0.94)');
                    flameGradient.addColorStop(0.52, 'rgba(249, 115, 22, 0.76)');
                    flameGradient.addColorStop(1, 'rgba(239, 68, 68, 0.04)');
                    ctx.strokeStyle = flameGradient;
                    ctx.lineCap = 'round';
                    ctx.shadowBlur = 34;
                    ctx.shadowColor = '#fb6a24';
                    ctx.lineWidth = 88 + flicker;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(beamRange, 0);
                    ctx.stroke();
                    ctx.shadowBlur = 22;
                    ctx.strokeStyle = 'rgba(255, 215, 106, 0.9)';
                    ctx.lineWidth = 34 + flicker / 2;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(beamRange * 0.82, 0);
                    ctx.stroke();
                    ctx.shadowBlur = 12;
                    ctx.strokeStyle = 'rgba(255, 250, 220, 0.9)';
                    ctx.lineWidth = 10;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(beamRange * 0.55, 0);
                    ctx.stroke();
                    ctx.restore();
                }
                if (e.isBoss
                    && e.bossType === 'nova'
                    && e.bossAttackState === 'novaBurstTelegraph') {
                    ctx.save();
                    ctx.globalAlpha = 0.22 + Math.sin(e.bossAttackTimer * 0.4) * 0.08;
                    ctx.strokeStyle = '#67e8f9';
                    ctx.lineWidth = 5;
                    ctx.beginPath();
                    ctx.arc(0, 0, e.radius + 78, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.globalAlpha = 0.55;
                    ctx.lineWidth = 3;
                    for (let index = 0; index < 12; index++) {
                        const angle = Math.PI * 2 * index / 12;
                        ctx.beginPath();
                        ctx.moveTo(
                            Math.cos(angle) * (e.radius + 12),
                            Math.sin(angle) * (e.radius + 12)
                        );
                        ctx.lineTo(
                            Math.cos(angle) * (e.radius + 64),
                            Math.sin(angle) * (e.radius + 64)
                        );
                        ctx.stroke();
                    }
                    ctx.restore();
                }
                if (e.isBoss
                    && e.bossType === 'nova'
                    && (e.bossAttackState === 'plasmaCannonCharge'
                        || e.bossAttackState === 'plasmaCannonExtend'
                        || e.bossAttackState === 'plasmaCannon')) {
                    const isCharging = e.bossAttackState === 'plasmaCannonCharge';
                    const isExtending = e.bossAttackState === 'plasmaCannonExtend';
                    const beamProgress = isCharging
                        ? Math.max(0, Math.min(1, 1 - e.bossAttackTimer / novaCannonChargeTicks))
                        : isExtending
                            ? Math.max(0, Math.min(1, 1 - e.bossAttackTimer / novaCannonExtendTicks))
                            : 1;
                    const beamRange = Math.max(1, novaCannonRange * beamProgress);
                    const muzzle = getBossMuzzle(e, e.bossCannonAngle);
                    ctx.save();
                    ctx.translate(muzzle.x - e.x, muzzle.y - e.y);
                    ctx.rotate(e.bossCannonAngle + Math.PI / 2);
                    ctx.globalCompositeOperation = 'lighter';
                    if (isCharging) {
                        const chargeProgress = beamProgress;
                        ctx.globalAlpha = 0.55 + Math.sin(e.bossAttackTimer * 0.35) * 0.12;
                        ctx.shadowBlur = 16 + chargeProgress * 30;
                        ctx.shadowColor = '#22d3ee';
                        ctx.strokeStyle = '#67e8f9';
                        ctx.lineWidth = 8 + chargeProgress * 20;
                        ctx.setLineDash([24, 14]);
                        ctx.beginPath();
                        ctx.moveTo(0, 0);
                        ctx.lineTo(0, -beamRange);
                        ctx.stroke();
                        ctx.setLineDash([]);
                        const chargeGlow = ctx.createRadialGradient(0, 0, 5, 0, 0, 20 + chargeProgress * 26);
                        chargeGlow.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
                        chargeGlow.addColorStop(0.35, 'rgba(103, 232, 249, 0.86)');
                        chargeGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
                        ctx.fillStyle = chargeGlow;
                        ctx.beginPath();
                        ctx.arc(0, 0, 20 + chargeProgress * 26, 0, Math.PI * 2);
                        ctx.fill();
                    } else {
                        const beamGradient = ctx.createLinearGradient(0, 0, 0, -beamRange);
                        beamGradient.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
                        beamGradient.addColorStop(0.12, 'rgba(103, 232, 249, 0.96)');
                        beamGradient.addColorStop(0.72, 'rgba(34, 211, 238, 0.76)');
                        beamGradient.addColorStop(1, 'rgba(8, 145, 178, 0.12)');
                        ctx.globalAlpha = 0.9;
                        ctx.shadowBlur = 42;
                        ctx.shadowColor = '#22d3ee';
                        ctx.strokeStyle = beamGradient;
                        ctx.lineWidth = novaCannonBeamWidth;
                        ctx.lineCap = 'round';
                        ctx.beginPath();
                        ctx.moveTo(0, 0);
                        ctx.lineTo(0, -beamRange);
                        ctx.stroke();
                        ctx.globalAlpha = 0.75;
                        if (laserImage.complete && laserImage.naturalWidth > 0) {
                            ctx.drawImage(laserImage, -38, -beamRange, 76, beamRange);
                        }
                        ctx.shadowBlur = 24;
                        ctx.shadowColor = '#cffafe';
                        ctx.strokeStyle = '#cffafe';
                        ctx.lineWidth = 20;
                        ctx.beginPath();
                        ctx.moveTo(0, 0);
                        ctx.lineTo(0, -beamRange * 0.9);
                        ctx.stroke();
                    }
                    ctx.restore();
                }
                drawTankSprites(e, tankSize);
                ctx.restore();
        });
    });

    plasmaImpacts.forEach(impact => {
        const image = plasmaImpactImages[impact.frame];
        if (!image.complete || image.naturalWidth === 0) return;
        drawWorldCopies(impact.x, impact.y, impact.size, (x, y) => {
            ctx.save();
            ctx.globalAlpha = 1 - impact.ticks / (plasmaImpactImages.length * 4);
            ctx.drawImage(
                image,
                x - impact.size / 2,
                y - impact.size / 2,
                impact.size,
                impact.size
            );
            ctx.restore();
        });
    });

    particles.forEach(pt => {
        drawWorldCopies(pt.x, pt.y, 4, (x, y) => {
            ctx.save();
            ctx.fillStyle = pt.color;
            ctx.globalAlpha = pt.life / 15;
            ctx.fillRect(x, y, 3, 3);
            ctx.restore();
        });
    });

    if ((gameState === 'PLAYING' || gameState === 'TRANSITIONING') && !player.isDead) {
        drawWorldCopies(player.x, player.y, player.radius + 45, (playerX, playerY) => {
        ctx.save();
        ctx.translate(playerX, playerY);

        if (player.powerUps.shield > 0) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#38bdf8';
            ctx.beginPath();
            ctx.arc(0, 0, player.radius + 8, 0, Math.PI * 2);
            ctx.stroke();
        }

        drawPlayerPlasmaCannonSkill();
        drawTankSprites(player, enemyTankSize);
        ctx.restore();
        });
    }

    if (player.isDead) {
        drawWorldCopies(player.x, player.y, enemyTankSize * 1.7, (playerX, playerY) => {
            ctx.save();
            ctx.translate(playerX, playerY);
            drawTankSprites(player, enemyTankSize, true);
            drawTankExplosion(player, enemyTankSize);
            ctx.restore();
        });
    }

    supplyDrops.forEach(drop => {
        const progress = 1 - drop.ticks / drop.maxTicks;
        drawWorldCopies(drop.x, drop.y, 48, (x, y) => {
            ctx.save();
            ctx.globalAlpha = 0.18 + progress * 0.28;
            ctx.fillStyle = '#020617';
            ctx.beginPath();
            ctx.ellipse(x, y, 25 + progress * 9, 10 + progress * 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
        drawWorldCopies(drop.x, drop.dropY, 62, (x, y) => {
            ctx.save();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x - 15, y + 4);
            ctx.lineTo(x - 7, y + 20);
            ctx.moveTo(x + 15, y + 4);
            ctx.lineTo(x + 7, y + 20);
            ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(x, y, 22, Math.PI, 0);
            ctx.lineTo(x + 22, y);
            ctx.quadraticCurveTo(x + 11, y + 10, x, y);
            ctx.quadraticCurveTo(x - 11, y + 10, x - 22, y);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.moveTo(x - 6, y + 19);
            ctx.lineTo(x + 6, y + 19);
            ctx.lineTo(x + 8, y + 31);
            ctx.lineTo(x - 8, y + 31);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#475569';
            ctx.strokeRect(x - 8, y + 19, 16, 12);
            ctx.restore();
        });
    });

    powerUps.forEach(p => {
        drawWorldCopies(p.x, p.y, 44, (x, y) => {
            ctx.save();
            ctx.translate(x, y);
            const colors = {
                rapidFire: '#fb7185',
                spreadShot: '#c084fc',
                shield: '#38bdf8',
                speedBoost: '#facc15',
                reinforcements: '#4ade80',
                flamethrower: '#fb923c',
                health: '#ef4444'
            };
            const color = colors[p.type] || '#34d399';
            ctx.shadowBlur = 16;
            ctx.shadowColor = color;
            ctx.fillStyle = '#101827';
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = color;
            ctx.stroke();
            ctx.shadowBlur = 0;
            const icon = powerUpIconImages[p.type];
            if (icon && icon.complete && icon.naturalWidth > 0) {
                ctx.drawImage(icon, -22, -22, 44, 44);
            } else if (p.type === 'health') {
                ctx.fillStyle = '#fff';
                ctx.fillRect(-5, -15, 10, 30);
                ctx.fillRect(-15, -5, 30, 10);
            } else if (p.type === 'spreadShot') {
                ctx.strokeStyle = color;
                ctx.lineWidth = 4;
                ctx.lineCap = 'round';
                [-1, 0, 1].forEach(direction => {
                    ctx.beginPath();
                    ctx.moveTo(-10, direction * 7);
                    ctx.lineTo(10, direction * 14);
                    ctx.stroke();
                    ctx.fillStyle = '#fff';
                    ctx.beginPath();
                    ctx.arc(11, direction * 14, 3, 0, Math.PI * 2);
                    ctx.fill();
                });
            } else if (p.type === 'reinforcements') {
                ctx.fillStyle = '#bbf7d0';
                [-9, 0, 9].forEach(offset => {
                    ctx.fillRect(offset - 3, -7, 6, 14);
                    ctx.fillRect(offset - 4, -6, 1, 12);
                    ctx.fillRect(offset + 3, -6, 1, 12);
                    ctx.beginPath();
                    ctx.arc(offset, 0, 2, 0, Math.PI * 2);
                    ctx.fillStyle = '#14532d';
                    ctx.fill();
                    ctx.fillStyle = '#bbf7d0';
                });
            }
            ctx.restore();
        });
    });

    muzzleFlashes.forEach(flash => {
        const frames = flash.effectType === 'plasma'
            ? plasmaMuzzleFlashImages
            : muzzleFlashImages;
        const image = frames[flash.frame];
        if (!image || !image.complete || image.naturalWidth === 0) return;

        drawWorldCopies(flash.x, flash.y, muzzleFlashSize, (x, y) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(flash.angle + Math.PI / 2);
            ctx.drawImage(
                image,
                -(flash.size || muzzleFlashSize) / 2,
                -(145 / 256) * (flash.size || muzzleFlashSize),
                flash.size || muzzleFlashSize,
                flash.size || muzzleFlashSize
            );
            ctx.restore();
        });
    });

    ctx.restore();
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

generateMap();
startMusicPlaylist('menu');
loop();
