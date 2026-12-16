"use strict";

// Paths are relative to the assets folder beside index.html.
const arenaImages = {
  "yuno": "karakter/yuno/animasi.webp",
  "yami": "karakter/yami/animasi.webp",
  "lucius": "karakter/lucius/animasi.webp",
  "idle": "karakter/asta/idle.webp",
  "jump": "karakter/asta/jump.webp",
  "strike": "karakter/asta/strike.webp",
  "run-0": "karakter/asta/run-0.webp",
  "run-1": "karakter/asta/run-1.webp",
  "run-2": "karakter/asta/run-2.webp",
  "run-3": "karakter/asta/run-3.webp",
  "run-4": "karakter/asta/run-4.webp",
  "run-5": "karakter/asta/run-5.webp",
  "asta-combat": "karakter/asta/combat.webp",
  "world-0": "latar/permukaan/desa-semanggi.webp",
  "world-1": "latar/permukaan/hutan-rembulan.webp",
  "world-2": "latar/permukaan/reruntuhan-senja.webp",
  "underpass": "latar/bawah-tanah/underpass.webp",
  "depth-ember": "latar/bawah-tanah/depth-ember.webp",
  "depth-obsidian": "latar/bawah-tanah/depth-obsidian.webp",
  "stone-terrace": "arena/platform/stone-terrace.webp",
  "traps-regions": "arena/jebakan/traps-regions.webp",
  "guardian-monster": "musuh/penjaga-rune.webp"
};

function loadArenaImages(images) {
  return Promise.all(Object.entries(arenaImages).map(([name, path]) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      images[name] = image;
      resolve();
    };
    image.onerror = () => reject(new Error("Gagal memuat " + path));
    image.src = "assets/" + path;
  })));
}
