import { skillProfile } from "./level.js";
import { ANIMATIONS } from "./assets.js";
export class Animator {
  constructor() {
    this.reset();
  }
  reset() {
    this.pose = "idle";
    this.elapsed = 0;
    this.runTime = 0;
  }
  update(dt, game) {
    const pose =
      game.state === "menu"
        ? "idle"
        : game.state === "over"
          ? "defeat"
          : game.state === "complete"
            ? "victory"
            : game.stun > 0
              ? "hit"
              : game.skill
                ? "skill"
                : game.slide
                  ? "slide"
                  : !game.grounded
                    ? game.vy < 0
                      ? "jump"
                      : "fall"
                    : "run";
    if (pose !== this.pose) {
      this.pose = pose;
      this.elapsed = 0;
    } else this.elapsed += dt;
    if (pose === "run" || (pose === "skill" && game.skill.swordRain))
      this.runTime += (dt * game.speed) / 240;
  }
  time(pose, game) {
    if (pose === "run") return this.runTime;
    if (pose === "skill" && game.skill) {
      const f = skillProfile(game.skill);
      return (
        ((game.skill.time / (f.startup + f.active + f.recovery)) *
          (ANIMATIONS.skill.count - 1)) /
        ANIMATIONS.skill.fps
      );
    }
    return this.elapsed;
  }
}
