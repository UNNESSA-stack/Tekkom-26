# Echo Run - Final Testing (Phase 1 - 10)

Built with HTML, CSS, and Vanilla JS. Open `main.html` directly in a browser. 
URL helpers: `?debug`, `?hitboxes`, `?lowfx`.

## Core Gameplay (Phase 1 - 4)
- **Engine:** Runs on a single `requestAnimationFrame` loop with Delta Time. No duplicate loops.
- **Character:** Aemeath and Phoebe can be selected. Spritesheet animations (run, jump, duck, fail) work.
- **Mechanics:** Auto-run, one jump at a time (no double jump), ducking (lower hitbox), and accurate AABB collision.
- **Obstacles:** 5 types (Xuanfang, Tacet Rift, Echo Drone, Tacetite, Debris) spawn fairly. Tacet Rift (pit) triggers a falling animation instead of an explosion.

## Collectibles & UI (Phase 5 - 7)
- **Echo Shards:** Spawn in arches, lines, or waves. Collecting them plays a sound and adds to the counter.
- **HUD:** Score, Best Score (saved in localStorage), and Shard counter update correctly. 
- **UI Menus:** Main Menu, Character Select, Settings, Pause, and Game Over screens work flawlessly with glassmorphism styling and CSS transitions.
- **Pause/Resume:** Pausing stops the RAF loop and freezes CSS animations. Resuming continues exactly where it left off.

## Audio & Visual Polish (Phase 8)
- **Audio:** BGM autoplays on first click, pauses when tab is hidden or game is paused. Button clicks and landing sounds are implemented.
- **Settings:** Volume slider and Mute toggle work and are saved in localStorage.
- **Juice:** Dust puffs appear on jump/landing. A floating "+1" appears when collecting a shard.

## Finalization & Power-Ups (Phase 9 - 10)
- **Bug Fixes:** Missing audio files do not break the game. Lose sound plays even if explosion `.ogg` fails.
- **Dynamic BGM:** 2 BGM tracks play sequentially in a loop (Track 1 ends -> Track 2 plays -> loops back).
- **Shield Power-up:** 12% spawn chance. Creates a cyan CSS hexagon. Absorbs 1 obstacle hit (breaks with a burst effect and destroys the obstacle). Does not save you from Tacet Rifts.
- **Magnet Power-up:** 12% spawn chance. Creates a spinning purple CSS ring. Pulls Echo Shards within 300px toward the player for 8 seconds. A shrinking purple bar shows the timer.
- **Spawning:** Power-ups and Echo Shards can spawn together from the same ground obstacle.
- **Clean Up:** All temporary DOM elements (dust, text, power-ups) are removed on `animationend` or when the run resets to prevent memory leaks.