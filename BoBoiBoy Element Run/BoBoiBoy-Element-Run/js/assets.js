// Ten animation states, 45 frames per form, matching PRD section 7.
export const ANIMATIONS = {
  idle: { row: 0, count: 4, fps: 6, loop: true },
  run: { row: 1, count: 8, fps: 12, loop: true },
  jump: { row: 2, count: 3, fps: 16, loop: false },
  fall: { row: 3, count: 2, fps: 8, loop: true },
  slide: { row: 4, count: 3, fps: 10, loop: true },
  hit: { row: 5, count: 3, fps: 16, loop: false },
  skill: { row: 6, count: 8, fps: 22, loop: false },
  transform: { row: 7, count: 6, fps: 24, loop: false },
  victory: { row: 8, count: 4, fps: 6, loop: false },
  defeat: { row: 9, count: 4, fps: 8, loop: false },
};
export const TAUFAN_ANIMATIONS = {
  ...ANIMATIONS,
  run: { ...ANIMATIONS.run, count: 12, fps: 10 },
};
export const ENEMY_ANIMATIONS = {
  goblin: {
    idle: { row: 0, count: 4, fps: 6, loop: true },
    walk: { row: 1, count: 8, fps: 9, loop: true },
    hit: { row: 2, count: 2, fps: 16, loop: false },
    defeated: { row: 3, count: 4, fps: 12, loop: false },
  },
  beast: {
    idle: { row: 0, count: 4, fps: 6, loop: true },
    walk: { row: 1, count: 6, fps: 10, loop: true },
    attack: { row: 2, count: 6, fps: 12, loop: false },
    hit: { row: 3, count: 3, fps: 20, loop: false },
    defeated: { row: 4, count: 5, fps: 16, loop: false },
  },
};
export const ART_FILES = {
  park: "assets/backgrounds/tok-aba-park.png",
  temple: "assets/backgrounds/reruntuhan-candi.png",
  sunset: "assets/backgrounds/rimba-senja.png",
  bamboo: "assets/backgrounds/jalur-bambu.png",
  gagaNaz: "assets/enemies/gaga-naz.png",
  kiosk: "assets/props/kiosk.png",
  bench: "assets/props/bench.png",
  lamp: "assets/props/lamp.png",
  can: "assets/props/can.png",
  crate: "assets/props/crate.png",
  spike: "assets/props/spike.png",
  barrier: "assets/props/barrier.png",
  rock: "assets/props/rock.png",
  golem: "assets/characters/golem.png",
  pillars: "assets/props/pillars.png",
  gempaSlam: "assets/characters/gempa-slam.png",
  halilintarArmed: "assets/characters/halilintar-armed.png",
  stormCloud: "assets/props/storm-cloud.png",
  taufanTwinWind: "assets/characters/taufan-twin-wind.png",
};
export const GOLEM_FRAME = { width: 160, height: 136, foot: 128 };
export const GAGA_NAZ_FRAME = { width: 220, height: 176, foot: 172 };
export const PILLAR_CELL_WIDTH = 96;
export const TWIN_WIND_FRAME = { width: 152, height: 128, foot: 120, count: 4 };
export const HALILINTAR_ARMED_FRAME = { width: 176, height: 140, foot: 132, columns: 4, rows: 9 };

export class AssetLoader {
  async load() {
    const names = ["halilintar", "gempa", "taufan", "goblin", "beast"];
    const results = await Promise.allSettled(
      names.map(
        (name) =>
          new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () =>
              resolve({
                image,
                clips: name === "taufan" ? TAUFAN_ANIMATIONS : ENEMY_ANIMATIONS[name] || ANIMATIONS,
              });
            image.onerror = () => reject(new Error(`Karakter ${name}`));
            image.src =
              globalThis.ELEMENT_RUN_EMBEDDED_ASSETS?.[name] ||
              `assets/${ENEMY_ANIMATIONS[name] ? "enemies" : "characters"}/${name}.png`;
          }),
      ),
    );
    const errors = results.filter((r) => r.status === "rejected");
    if (errors.length)
      throw new Error(errors.map((r) => r.reason.message).join(", "));
    const loaded = results.map((r) => r.value);
    loaded.enemies = { goblin: loaded[3], beast: loaded[4] };
    loaded.art = {};
    await Promise.all(
      Object.entries(ART_FILES).map(
        ([name, path]) =>
          new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => {
              loaded.art[name] = image;
              resolve();
            };
            image.onerror = () => reject(new Error("Aset taman: " + name));
            image.src = globalThis.ELEMENT_RUN_EMBEDDED_ASSETS?.[name] || path;
          }),
      ),
    );
    return loaded;
  }
}
