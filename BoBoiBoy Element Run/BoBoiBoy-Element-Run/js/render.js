import { GAGA_NAZ_FRAME, GOLEM_FRAME, PILLAR_CELL_WIDTH, HALILINTAR_ARMED_FRAME, TWIN_WIND_FRAME } from "./assets.js";
import { Animator } from "./animation.js";
import { ENDLESS } from "./difficulty.js";
import { GROUND, STEP, FORMS, GOLEM_SKILL, PILLAR_STYLES, SWORD_RAIN_SKILL, TWIN_WIND_SKILL, areaIndexAt, areaTransitionAt, skillProfile } from "./level.js";
const C = {
  outline: "#203237",
  skin: "#f3b779",
  shade: "#d38c54",
  grass: "#85b64c",
  soil: "#a2774e",
};
const HALILINTAR_POSES = {
  idle: { first: 0 },
  run: { first: 4 },
  jump: { first: 16 },
  fall: { first: 18, loop: false },
  hit: { first: 24, count: 4, fps: 24 },
  slide: { first: 28, count: 2 },
  victory: { first: 30, count: 1 },
  defeat: { first: 31, count: 1 },
};
const TAUFAN_IDLE_FPS = 3;
const BEAST_SPRITE_SCALE = 1.4;
const ENEMY_FRAME_SIZE = 128;
const ENEMY_FOOT = 120;
const SKY_THROW_WINDUP = [12, 13, 14];
const SKY_THROW_FOLLOW_THROUGH = [15, 32, 33, 34, 35];
const STORM_ARCS = [
  [9, 75], [42, 113], [123, 88], [198, 130], [253, 102],
  [331, 85], [379, 125], [451, 109], [526, 86],
  [587, 129], [654, 78], [712, 113], [786, 87], [859, 129],
  [897, 83],
];
export class Renderer {
  constructor(canvas) {
    this.c = canvas.getContext("2d");
    this.c.imageSmoothingEnabled = false;
    this.particles = [];
    this.shake = 0;
    this.visualTime = 0;
    this.stormStrength = 0;
    this.atlases = null;
    this.debug = false;
    this.animation = new Animator();
  }
  burst(effect) {
    const color = {
      pickup: "#ffdf7e",
      dust: "#d9c091",
      damage: "#ff7474",
      impact: "#fff1b5",
      skill: FORMS[effect.form].color,
      transform: FORMS[effect.form].color,
    };
    for (let i = 0; i < effect.count && this.particles.length < 120; i++) {
      const angle = i * 2.39996,
        speed = 35 + (i % 7) * 22;
      this.particles.push({
        x: effect.x,
        y: effect.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 80,
        life: effect.type === "confetti" ? 2 : 0.5,
        max: effect.type === "confetti" ? 2 : 0.5,
        color: color[effect.type] || ["#ff7474", "#66d4de", "#ffdf7e"][i % 3],
        size: 2 + (i % 3),
      });
    }
  }
  update(dt, game) {
    this.visualTime += dt;
    this.animation.update(dt, game);
    const { startup, active, throwTime, flightTime, cloudBuildTime } = SWORD_RAIN_SKILL;
    const chargingStorm = game.state === "playing" &&
      game.skill?.skyThrow && game.skill.time >= throwTime + flightTime &&
      game.skill.time < startup + active;
    this.stormStrength = chargingStorm
      ? Math.min(1, this.stormStrength + dt / cloudBuildTime)
      : Math.max(0, this.stormStrength - dt / 0.43);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }
  rect(x, y, w, h, color) {
    this.c.fillStyle = color;
    this.c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  poly(points, color) {
    const c = this.c;
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x, y], i) =>
      i
        ? c.lineTo(Math.round(x), Math.round(y))
        : c.moveTo(Math.round(x), Math.round(y)),
    );
    c.closePath();
    c.fill();
  }
  text(t, x, y, size = 12, color = "#f4f1d5") {
    const c = this.c;
    c.fillStyle = color;
    c.font = `bold ${size}px monospace`;
    c.fillText(t, Math.round(x), Math.round(y));
  }
  cloud(x, y) {
    this.rect(x, y, 96, 16, "#e8f2df");
    this.rect(x + 18, y - 12, 54, 18, "#e8f2df");
    this.rect(x + 36, y - 22, 28, 16, "#e8f2df");
    this.rect(x + 8, y + 16, 84, 5, "#cce4d9");
  }
  tree(x, y, scale = 1) {
    const c = this.c;
    c.save();
    c.translate(Math.round(x), y);
    c.scale(scale, scale);
    this.rect(-9, -98, 18, 100, "#75684b");
    this.rect(-3, -98, 6, 100, "#9b8158");
    this.poly(
      [
        [-9, -60],
        [-40, -86],
        [-38, -94],
        [0, -78],
      ],
      "#75684b",
    );
    this.rect(-64, -150, 120, 45, "#52896a");
    this.rect(-47, -173, 82, 35, "#52896a");
    this.rect(-80, -126, 143, 37, "#52896a");
    this.rect(-55, -153, 89, 25, "#71a777");
    this.rect(-67, -123, 111, 21, "#71a777");
    this.rect(-34, -167, 54, 15, "#86b781");
    this.rect(25, -110, 25, 10, "#3e765e");
    c.restore();
  }
  palm(x, y) {
    this.rect(x - 5, y - 105, 10, 105, "#9a8055");
    this.rect(x - 1, y - 102, 4, 102, "#b09a68");
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI + (i * Math.PI) / 4;
      this.poly(
        [
          [x, y - 100],
          [x + Math.cos(a) * 64, y - 115 + Math.sin(a) * 30],
          [x + Math.cos(a) * 75, y - 90 + Math.sin(a) * 25],
          [x + Math.cos(a) * 24, y - 95],
        ],
        i % 2 ? "#51866a" : "#6a9d71",
      );
    }
    this.rect(x - 8, y - 103, 7, 8, "#8c6d4c");
  }
  kiosk(x) {
    const art = this.atlases?.art?.kiosk;
    if (!art) return;
    const height = 230;
    this.image("kiosk", x, GROUND - 5 - height, height * art.width / art.height, height);
  }
  image(name, x, y, w, h) {
    const im = this.atlases?.art?.[name];
    if (im)
      this.c.drawImage(
        im,
        Math.round(x),
        Math.round(y),
        Math.round(w),
        Math.round(h),
      );
  }
  parkScenery(cam, finish) {
    const c = this.c,
      park = this.atlases?.art?.park;
    this.rect(0, 0, 960, 540, "#b4e3dc");
    if (park) {
      const width = 1290,
        offset = cam * 0.15;
      const first = Math.floor(offset / width);
      for (let i = first; i <= first + 1; i++) {
        const x = i * width - offset;
        c.save();
        if (Math.abs(i % 2) === 1) {
          c.translate(Math.round(x + width), 0);
          c.scale(-1, 1);
          c.drawImage(park, 0, 0, width, 430);
        } else c.drawImage(park, Math.round(x), 0, width, 430);
        c.restore();
      }
    }
    for (let i = -1; i < 4; i++) {
      const x = i * 480 - ((cam * 0.55) % 480);
      this.image("bench", x + 70, 362, 105, 64);
      this.image("lamp", x + 265, 271, 64, 155);
    }
    if (cam < 750) this.kiosk(288 - cam);
    if (cam > finish - 1800) this.kiosk(finish + 210 - cam);
  }
  runningSurface(cam) {
    // This layer follows the world at full speed and spans every area.
    this.rect(0, 411, 960, 19, "#bed18a");
    this.rect(0, 423, 960, 7, "#9bb76b");
    this.rect(0, 430, 960, 110, "#654833");
    this.rect(0, 430, 960, 7, "#b9e35b");
    this.rect(0, 437, 960, 8, "#518638");
    this.rect(0, 445, 960, 6, "#382e2a");
    const origin = Math.floor(cam / 32);
    for (let i = -1; i < 34; i++) {
      const world = origin + i;
      const x = Math.round(world * 32 - cam);
      for (let j = 0; j < 3; j++) {
        const yy = 453 + j * 30 + ((world + j) % 2) * 6;
        this.poly(
          [
            [x, yy + 8],
            [x + 7, yy],
            [x + 22, yy + 2],
            [x + 29, yy + 14],
            [x + 20, yy + 25],
            [x + 5, yy + 22],
          ],
          j % 2 ? "#95623e" : "#ab7548",
        );
        this.poly(
          [
            [x + 2, yy + 8],
            [x + 9, yy + 2],
            [x + 20, yy + 4],
            [x + 15, yy + 9],
          ],
          "#c18b52",
        );
      }
      this.rect(x + 4, 436, 5, 9, "#518638");
      this.rect(x + 19, 432, 6, 3, "#e0ed8b");
      if (world % 3 === 0) {
        this.rect(x + 7, 416, 14, 2, "#aec474");
        this.rect(x + 9, 420, 6, 2, "#d0df9d");
      }
    }
  }
  areaScenery(area, cam, finish) {
    const art = this.atlases?.art?.[area.art];
    if (!art || area.art === "park") {
      this.parkScenery(cam, finish);
      return;
    }
    const width = 1120;
    const offset = cam * 0.06;
    const first = Math.floor(offset / width);
    const edge = Math.round(art.height * 0.778);
    const c = this.c;
    for (let tile = first; tile <= first + 1; tile++) {
      const x = Math.round(tile * width - offset);
      const mirror = tile % 2 !== 0;
      c.save();
      c.translate(x + (mirror ? width : 0), 0);
      if (mirror) c.scale(-1, 1);
      c.drawImage(art, 0, 0, art.width, edge, 0, 0, width, GROUND);
      c.restore();
    }
  }
  blendAreas(g, cam, { boundary, blend }) {
    const c = this.c;
    this.areaScenery(g.areas[areaIndexAt(boundary - 1)], cam - boundary + ENDLESS.areaLength, g.finish);
    const next = g.areas[areaIndexAt(boundary)];
    c.save();
    c.globalAlpha = blend;
    if (next.art === "park") {
      // The park has several layers. Blend them together as one image.
      if (!this.parkTransition) {
        const canvas = c.canvas.ownerDocument.createElement("canvas");
        canvas.width = 960;
        canvas.height = GROUND;
        this.parkTransition = canvas.getContext("2d");
        this.parkTransition.imageSmoothingEnabled = false;
      }
      this.c = this.parkTransition;
      try {
        this.parkScenery(cam - boundary, g.finish);
      } finally {
        this.c = c;
      }
      c.drawImage(this.parkTransition.canvas, 0, 0);
    } else this.areaScenery(next, cam - boundary, g.finish);
    c.restore();
  }
  background(g) {
    const c = this.c;
    const cam = g.cameraX;
    c.save();
    c.beginPath();
    c.rect(0, 0, 960, GROUND);
    c.clip();
    if (g.endless) {
      const transition = areaTransitionAt(g.x);
      if (transition) this.blendAreas(g, cam, transition);
      else this.areaScenery(g.areas[g.area], cam - Math.floor(g.x / ENDLESS.areaLength) * ENDLESS.areaLength, g.finish);
    } else this.parkScenery(cam, g.finish);
    c.restore();
    this.runningSurface(cam);
    for (const e of g.timeline) {
      if (e.type !== "gap") continue;
      const x = e.x - cam;
      if (x > -100 && x < 960) {
        this.rect(x, 430, 96, 110, "#23343b");
        this.rect(x + 7, 445, 82, 95, "#172b34");
        this.rect(x, 437, 5, 75, "#503f31");
        this.rect(x + 91, 437, 5, 75, "#503f31");
      }
    }
    const finish = g.finish - cam;
    if (finish < 1050) {
      this.rect(finish, 240, 8, 190, "#f8e4ad");
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
          this.rect(
            finish + 8 + i * 16,
            240 + j * 16,
            16,
            16,
            (i + j) % 2 ? "#f8e4ad" : "#29474b",
          );
      this.text("FINISH", finish - 20, 228, 14, "#29474b");
    }
  }
  gagaNaz(chase, runnerX) {
    if (!chase) return;
    const { width, height, foot } = GAGA_NAZ_FRAME;
    const { time, strike, progress } = chase;
    const { duration, windup, sweep } = ENDLESS.chase;
    const runFrame = Math.floor(time * 12) % 4;
    const frame = strike < 0 ? runFrame
      : progress < -windup * 0.5 ? 4
      : progress < 0 ? 5
      : progress < sweep * 0.72 ? 6 : 7;
    const enter = Math.min(1, time / 0.9, (duration - time) / 0.6);
    const reach = strike >= 0 ? (progress < 0 ? 22 * (1 + progress / windup) : 22) : 0;
    const x = Math.round(runnerX - 190 - 205 * (1 - enter) + reach);
    const y = GROUND - foot;
    const image = this.atlases?.art?.gagaNaz;
    if (image) this.c.drawImage(image, (frame % 4) * width, Math.floor(frame / 4) * height,
      width, height, x, y, width, height);
    if (strike < 0) return;
    if (progress < 0) {
      this.text("!", x + 101, y - 1, 24, "#ffd96c");
      this.c.save();
      this.c.globalAlpha = 0.42 + 0.25 * Math.sin(progress * 30);
      this.rect(runnerX - 26, GROUND - 4, 52, 4, "#ffbb58");
      this.c.restore();
    } else {
      this.c.save();
      this.c.globalAlpha = Math.max(0, 1 - progress / sweep);
      const front = runnerX + progress * 195;
      this.poly([[front - 61, GROUND - 2], [front - 12, GROUND - 5],
        [front + 9, GROUND - 13], [front + 24, GROUND - 2]], "#ffd998");
      this.c.restore();
    }
  }
  character(x, y, form, time, pose = "run", flash = false) {
    const c = this.c,
      f = FORMS[form];
    if (this.atlases) {
      const a = this.atlases[form],
        clip = a.clips[pose] || a.clips.idle;
      const equipped = form === 0 ? HALILINTAR_POSES[pose] : undefined;
      const { count = clip.count, fps = clip.fps, loop = clip.loop } = equipped ?? clip;
      const cadence = form === 2 && pose === "idle" ? TAUFAN_IDLE_FPS : fps;
      const elapsedFrames = Math.max(0, Math.floor(time * cadence));
      const index = loop ? elapsedFrames % count : Math.min(count - 1, elapsedFrames);
      if (equipped) {
        this.halilintarArmed(equipped.first + index, x, y);
        return;
      }
      if (form === 2) {
        this.taufanOnBoard(a.image, clip.row, index, x, y, time, pose, cadence / count);
        return;
      }
      c.drawImage(
        a.image,
        index * 128,
        clip.row * 128,
        128,
        128,
        Math.round(x - 64),
        Math.round(y - 120),
        128,
        128,
      );
      return;
    }
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(2, 2);
    const frame = Math.floor(time * 12) % 8,
      stride = [-6, -4, 0, 4, 6, 4, 0, -4][frame];
    if (pose === "slide") {
      c.translate(Math.floor(time * 10) % 3, 0);
      this.rect(-20, -17, 33, 12, C.outline);
      this.rect(-18, -16, 23, 8, f.color);
      this.rect(3, -22, 17, 14, C.outline);
      this.rect(5, -20, 13, 10, C.skin);
      this.rect(1, -25, 20, 6, form === 2 ? f.dark : C.outline);
      this.rect(-18, -5, 34, 5, C.outline);
      this.rect(17, -17, 2, 3, f.color);
      c.restore();
      return;
    }
    let legs =
      pose === "run" ? stride : pose === "jump" ? 5 : pose === "fall" ? -3 : 0;
    const bob =
      pose === "run" && frame % 4 === 1
        ? -1
        : pose === "idle"
          ? [0, -1, 0, 1][Math.floor(time * 6) % 4]
          : 0;
    if (pose === "defeat") {
      c.rotate(-Math.min(0.7, time * 1.5));
    }
    if (pose === "hit") c.rotate(-0.08 - Math.floor(time * 16) * 0.035);
    if (pose === "victory") {
      c.translate(0, -Math.floor(time * 6) % 4);
      c.rotate((Math.floor(time * 6) % 4) * 0.025);
    }
    if (pose === "skill") {
      c.rotate(form === 0 ? 0.12 : form === 1 ? -0.06 : 0.04);
      legs = form === 1 ? 4 : legs;
    }
    if (pose === "jump") legs = 3 + Math.min(3, Math.floor(time * 12));
    if (pose === "fall") legs = -3 - (Math.floor(time * 8) % 2);
    this.rect(-10 - legs, -14, 8, 11, C.outline);
    this.rect(3 + legs, -14, 8, 11, C.outline);
    this.rect(
      -10 - legs,
      -4 - (pose === "run" && frame > 3 ? 4 : 0),
      12,
      4,
      f.dark,
    );
    this.rect(
      3 + legs,
      -4 - (pose === "run" && frame < 4 ? 4 : 0),
      12,
      4,
      f.dark,
    );
    c.translate(0, bob);
    this.rect(-12, -31, 23, 20, C.outline);
    this.rect(-10, -29, 18, 12, f.dark);
    this.rect(-2, -30, 8, 17, f.color);
    this.rect(-11, -14, 22, 4, "#d3a85b");
    if (form === 0) {
      this.poly(
        [
          [-8, -28],
          [-2, -28],
          [-5, -23],
          [1, -23],
          [-7, -15],
          [-4, -22],
          [-9, -22],
        ],
        "#ffd4ad",
      );
      this.rect(-10, -30, 4, 6, f.color);
    }
    if (form === 1) {
      this.rect(-13, -31, 8, 7, "#cd9954");
      this.rect(7, -31, 7, 7, "#cd9954");
      this.poly(
        [
          [-3, -26],
          [2, -21],
          [-3, -16],
          [-8, -21],
        ],
        "#fbd27e",
      );
    }
    if (form === 2) {
      this.rect(-10, -27, 15, 2, "#bdfff4");
      this.rect(-8, -23, 15, 2, "#bdfff4");
      this.poly(
        [
          [-13, -30],
          [-21, -25],
          [-27, -29],
          [-19, -32],
        ],
        "#78e5ee",
      );
    }
    this.rect(-16 + legs / 2, -29, 7, 15, C.outline);
    this.rect(-15 + legs / 2, -18, 6, 6, C.skin);
    this.rect(10 - legs / 2, -29, 7, 12, f.color);
    this.rect(11 - legs / 2, -19, 6, 6, C.skin);
    if (pose === "skill" || pose === "victory" || pose === "transform") {
      this.rect(11, -35, 8, 8, f.color);
      this.rect(
        15 + (Math.floor(time * 22) % 4),
        -38 - (Math.floor(time * 22) % 3),
        8,
        7,
        C.skin,
      );
    }
    if (pose === "idle") {
      c.translate(0, bob);
    }
    this.rect(-13, -51, 28, 24, C.outline);
    this.rect(-11, -48, 24, 19, C.skin);
    this.rect(-11, -35, 4, 6, C.shade);
    this.rect(-12, -48, 6, 10, "#584134");
    this.rect(9, -41, 5, 5, "#fff2cf");
    this.rect(11, -40, 3, 4, f.color);
    this.rect(4, -44, 10, 2, C.outline);
    this.rect(8, -32, 6, 2, "#9d5b40");
    this.rect(-16, -53, 30, 8, form === 2 ? f.dark : C.outline);
    this.rect(-12, -59, 23, 8, form === 2 ? f.color : C.outline);
    this.rect(9, -50, 12, 4, f.color);
    this.rect(-15, -49, 5, 10, C.outline);
    if (form === 0)
      this.poly(
        [
          [-1, -57],
          [5, -57],
          [1, -53],
          [5, -53],
          [-3, -47],
          [-1, -52],
          [-5, -52],
        ],
        f.color,
      );
    if (form === 1) {
      this.poly(
        [
          [-1, -57],
          [5, -52],
          [-1, -47],
          [-7, -52],
        ],
        f.color,
      );
      this.rect(-3, -54, 4, 4, C.outline);
    }
    if (form === 2) {
      this.rect(-8, -55, 14, 2, "#e8fcf3");
      this.rect(-5, -51, 14, 2, "#e8fcf3");
    }
    if (flash) {
      c.globalAlpha = 0.4;
      this.rect(-16, -59, 35, 59, "#fff");
    }
    c.restore();
  }
  obstacle(e, g) {
    const x = e.x - g.cameraX,
      t = g.time,
      c = this.c;
    if (x < -150 || x > 1000) return;
    const atlas = this.atlases?.enemies?.[e.type];
    if (atlas) {
      const scale = e.type === "beast" ? BEAST_SPRITE_SCALE : 1;
      const size = Math.round(ENEMY_FRAME_SIZE * scale);
      const center = x + e.w / 2;
      const pose = e.dead
          ? "defeated"
          : e.flash > 0
            ? "hit"
            : e.attack >= 0
              ? "attack"
              : "walk",
        clip = atlas.clips[pose] || atlas.clips.walk;
      const time = e.dead
        ? 0.3 - e.deathTime
        : e.attack >= 0
          ? e.attack
          : g.time;
      const frame = clip.loop
        ? Math.floor(time * clip.fps) % clip.count
        : Math.min(clip.count - 1, Math.floor(time * clip.fps));
      c.save();
      if (e.dead) c.globalAlpha = Math.max(0, e.deathTime / 0.3);
      if (e.flash > 0) c.filter = "brightness(1.7)";
      c.drawImage(
        atlas.image,
        frame * ENEMY_FRAME_SIZE,
        clip.row * ENEMY_FRAME_SIZE,
        ENEMY_FRAME_SIZE,
        ENEMY_FRAME_SIZE,
        Math.round(center - size / 2),
        GROUND - Math.round(ENEMY_FOOT * scale),
        size,
        size,
      );
      c.restore();
      if (e.type === "beast" && !e.dead) {
        const barY = GROUND - Math.round(114 * scale);
        this.rect(center - 20, barY, 40, 4, "#493e51");
        this.rect(center - 20, barY, e.hp * 20, 4, "#ed8d7b");
        if (e.attack >= 0 && e.attack < 0.4)
          this.text("!", center - 4, barY - 10, 28, "#fae295");
      }
      return;
    }
    if (this.atlases?.art?.[e.type]) {
      c.save();
      if (e.dead) c.globalAlpha = Math.max(0, e.deathTime / 0.3);
      if (e.type === "can") {
        const y = e.y + Math.sin(t * 5 + e.x) * 4;
        this.image("can", x - 1, y - 4, 26, 34);
        this.text("✦", x + 24, y - 3, 12, "#fff3a9");
      } else if (e.type === "barrier") {
        this.image("barrier", x - 5, 366, 66, 64);
        this.text("↓", x + 19, 352, 24, "#fff4bc");
      } else if (e.type === "rock") {
        c.translate(x + 22, 408);
        c.rotate(-t * 3);
        this.image("rock", -24, -24, 48, 48);
      } else if (e.type === "spike") this.image("spike", x - 3, 403, 58, 27);
      else this.image(e.type, x - 2, e.y - 2, e.w + 4, e.h + 2);
      c.restore();
      return;
    }
    c.save();
    if (e.dead) {
      c.globalAlpha = Math.max(0, e.deathTime / 0.3);
      c.translate(0, -(1 - e.deathTime / 0.3) * 22);
      c.translate(x + e.w / 2, 430);
      c.rotate((1 - e.deathTime / 0.3) * 0.7);
      c.translate(-x - e.w / 2, -430);
    }
    switch (e.type) {
      case "spike":
        for (let i = 0; i < 4; i++) {
          this.poly(
            [
              [x + i * 13 - 3, 430],
              [x + i * 13 + 6, 404],
              [x + i * 13 + 15, 430],
            ],
            "#395558",
          );
          this.poly(
            [
              [x + i * 13, 427],
              [x + i * 13 + 6, 408],
              [x + i * 13 + 7, 427],
            ],
            "#d4e6cd",
          );
        }
        break;
      case "crate":
        this.rect(x - 3, 387, 46, 43, "#654b37");
        this.rect(x, 390, 40, 37, "#c28c53");
        this.rect(x + 5, 395, 30, 27, "#967047");
        this.poly(
          [
            [x + 3, 393],
            [x + 8, 392],
            [x + 37, 422],
            [x + 32, 424],
          ],
          "#e3b675",
        );
        this.poly(
          [
            [x + 32, 392],
            [x + 37, 396],
            [x + 8, 423],
            [x + 3, 421],
          ],
          "#e3b675",
        );
        break;
      case "barrier":
        this.rect(x - 4, 350, 5, 80, "#7b6948");
        this.rect(x + 55, 350, 5, 80, "#7b6948");
        this.rect(x - 7, 366, 70, 26, "#544c38");
        this.rect(x - 5, 368, 66, 21, "#e6b85f");
        for (let i = 0; i < 4; i++)
          this.poly(
            [
              [x + i * 17, 368],
              [x + 8 + i * 17, 368],
              [x + i * 17, 389],
              [x - 8 + i * 17, 389],
            ],
            "#816240",
          );
        this.text("↓", x + 19, 352, 24, "#fff2c7");
        break;
      case "rock":
        c.save();
        c.translate(x + 22, 408);
        c.rotate(-t * 4);
        this.poly(
          [
            [-24, -10],
            [-10, -24],
            [14, -21],
            [25, -3],
            [17, 18],
            [-8, 23],
            [-23, 10],
          ],
          "#6b7975",
        );
        this.poly(
          [
            [-19, -10],
            [-8, -19],
            [13, -16],
            [4, -5],
            [-12, 1],
          ],
          "#a4b0a0",
        );
        this.rect(4, 5, 9, 5, "#4f6463");
        c.restore();
        break;
      case "goblin": {
        const w = Math.sin(t * 12) * 5;
        this.rect(x - 3, 419, 13, 11, "#334b3b");
        this.rect(x + 22, 419 + w / 3, 14, 11, "#334b3b");
        this.rect(x, 400, 32, 22, "#656544");
        this.rect(x - 8 + Math.sin(t * 10) * 3, 402, 8, 13, "#87af5c");
        this.rect(x - 5, 378, 39, 27, "#386150");
        this.rect(x - 3, 378, 33, 22, "#87af5c");
        this.poly(
          [
            [x - 3, 382],
            [x - 14, 375],
            [x - 9, 393],
            [x, 393],
          ],
          "#87af5c",
        );
        this.poly(
          [
            [x + 31, 380],
            [x + 44, 374],
            [x + 36, 394],
            [x + 30, 395],
          ],
          "#87af5c",
        );
        this.rect(x + 1, 387, 9, 5, "#f9eab7");
        this.rect(x + 1, 388, 3, 4, "#c15d42");
        this.rect(x + 15, 387, 9, 5, "#f9eab7");
        this.rect(x + 16, 388, 3, 4, "#c15d42");
        this.rect(x + 7, 398, 15, 3, "#42553d");
        break;
      }
      case "beast": {
        this.rect(x - 6, 371, 84, 48, "#625568");
        for (let i = 0; i < 3; i++) {
          const yy = 353 + (i % 2) * 9 + Math.sin(t * 10 + i) * 2;
          this.rect(x - 10 + i * 27, yy, 34, 34, "#57485e");
          this.rect(x - 7 + i * 27, yy + 4, 27, 23, "#96768b");
          this.poly(
            [
              [x - 8 + i * 27, yy + 5],
              [x - 12 + i * 27, yy - 9],
              [x + 2 + i * 27, yy + 2],
            ],
            "#eedba6",
          );
          this.rect(x - 6 + i * 27, yy + 12, 7, 5, "#f5ca61");
          this.rect(x + 9 + i * 27, yy + 12, 7, 5, "#f5ca61");
          this.rect(x - 4 + i * 27, yy + 24, 20, 4, "#3a3648");
        }
        this.rect(x, 412 + Math.sin(t * 10) * 3, 18, 18, "#483e50");
        this.rect(x + 49, 412, 18, 18, "#483e50");
        this.rect(x + 6, 414, 18, 6, "#b7969e");
        this.rect(x + 50, 414, 18, 6, "#b7969e");
        this.rect(x + 16, 335, 40, 4, "#493e51");
        this.rect(x + 16, 335, e.hp * 20, 4, "#ed8d7b");
        if (e.attack >= 0 && e.attack < 0.4)
          this.text("!", x + 29, 320, 28, "#fae295");
        break;
      }
      case "can": {
        const y = e.y + Math.sin(t * 5 + e.x) * 4;
        this.rect(x + 2, y, 20, 28, "#5d4332");
        this.rect(x + 4, y + 2, 16, 24, "#b9733d");
        this.rect(x + 2, y, 20, 4, "#f1d3a1");
        this.rect(x + 2, y + 24, 20, 4, "#f1d3a1");
        this.rect(x + 5, y + 9, 14, 11, "#efd598");
        this.text("C", x + 8, y + 18, 10, "#774934");
        this.text("✦", x + 24, y - 3, 12, "#fff8bd");
        break;
      }
    }
    if (e.flash > 0) {
      c.globalAlpha = 0.35;
      this.rect(x, e.y, e.w, e.h, "#fff");
    }
    c.restore();
  }
  tornado(p, g) {
    const c = this.c;
    const phase = p.age * 21;
    c.save();
    c.globalAlpha = Math.min(1, p.age * 18, (p.lifetime - p.age) * 10);
    c.translate(p.x - g.cameraX + p.w / 2, GROUND);
    this.poly([
      [-37, -66], [-20, -70], [22, -70], [37, -64],
      [24, -41], [14, -20], [6, -3], [-3, -1], [-8, -19], [-19, -41],
    ], "#57b9db66");
    for (let layer = 0; layer < 3; layer++) {
      c.beginPath();
      for (let step = 0; step <= 70; step++) {
        const t = step / 70;
        const angle = phase + t * Math.PI * 7 + layer * 0.66;
        const width = 5 + t * 31;
        const x = Math.cos(angle) * width + Math.sin(t * 4) * 4;
        const y = -3 - 62 * t + Math.sin(angle) * (1 + t * 5);
        if (step === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.lineWidth = [4, 2.3, 1][layer];
      c.strokeStyle = ["#39aee0b5", "#a1f3ff", "#f2ffff"][layer];
      c.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const angle = phase * 0.55 + i * 2.4;
      const x = Math.cos(angle) * (15 + i * 3), y = -9 - i * 6 + Math.sin(angle) * 4;
      this.poly([[x - 3, y + 2], [x, y - 3], [x + 4, y - 2], [x + 2, y + 1]], "#a8dc78");
    }
    this.poly([[-44, -1], [-20, -4], [0, -3], [-19, 0]], "#caf9ffd0");
    this.poly([[-36, 4], [-14, 1], [-5, 2], [-19, 4]], "#81dcf4b0");
    c.restore();
  }

  airDisc(x, y, rx, ry, phase, launched = false) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    if (launched) {
      this.poly([[-rx * 2.6, 2], [-rx * 0.9, -ry * 0.42], [-rx * 0.38, -ry * 0.26], [-rx, 1]], "#a4eaff75");
      this.poly([[-rx * 1.9, 7], [-rx * 0.7, ry * 0.39], [-rx * 0.47, 2], [-rx, 6]], "#e0ffff9c");
    }
    c.scale(rx, ry);
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fillStyle = "#299ee46b";
    c.fill();
    c.lineWidth = 0.06;
    c.strokeStyle = "#92eaffcf";
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 0.90, 0, Math.PI * 2);
    c.lineWidth = 0.035;
    c.strokeStyle = "#e5ffffde";
    c.stroke();
    c.rotate(phase);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate(i * Math.PI * 2 / 3);
      c.beginPath();
      c.moveTo(0.10, 0.04);
      c.bezierCurveTo(0.31, -0.40, 0.62, -0.55, 0.89, -0.15);
      c.bezierCurveTo(0.83, -0.64, 0.42, -0.94, 0.05, -0.78);
      c.bezierCurveTo(-0.20, -0.65, -0.24, -0.26, 0.10, 0.04);
      c.closePath();
      c.fillStyle = "#81e6ffd9";
      c.fill();
      c.lineWidth = 0.035;
      c.strokeStyle = "#edffff";
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  taufanTwinWind(art, skill, x, y) {
    const c = this.c;
    const { startup, active, discs } = TWIN_WIND_SKILL;
    const { width, height, foot } = TWIN_WIND_FRAME;
    const time = skill.time;
    const frame = skill.fired ? (time < startup + active ? 2 : 3)
      : time < startup * 0.2 ? 0 : time < startup * 0.48 ? 1 : 2;
    if (!skill.fired && frame > 0) {
      const growth = Math.min(1, (time - startup * 0.2) / (startup * 0.55));
      c.save();
      c.globalAlpha = Math.max(0, growth);
      for (const [index, disc] of discs.entries()) {
        const size = 0.42 + growth * 0.58;
        const handY = frame === 1 ? (index === 0 ? 6 : 3) : 0;
        this.airDisc(x + disc.x, y + disc.y + handY, disc.rx * size, disc.ry * size, time * (index === 0 ? -13 : 13));
      }
      c.restore();
    }
    c.drawImage(art, frame * width, 0, width, height, Math.round(x - width / 2), Math.round(y - foot - 8), width, height);
  }

  lightningSword(p, game) {
    const c = this.c;
    c.save();
    c.translate(Math.round(p.x - game.cameraX + 15), Math.round(p.y + p.h / 2 - 5));
    c.rotate(0.12);
    c.scale(1.10, 1.10);
    this.poly([[-32, 1], [-3, -2], [13, 0], [-4, 3]], "#df3454");
    this.poly([[-19, -4], [1, -5], [7, -3], [-2, -2]], "#ff977c");
    this.curvedBlade();
    c.restore();
  }
  pillar(e, game) {
    const art = this.atlases?.art?.pillars;
    if (!art || e.age < -0.045) return;
    const c = this.c;
    const x = Math.round(e.x - game.cameraX);
    const w = e.w;

    c.save();
    if (e.age < 0.22) {
      const glow = 1 - Math.max(0, e.age) / 0.22;
      c.globalAlpha = glow;
      c.beginPath();
      c.moveTo(x + w * 0.05, GROUND + 2);
      c.lineTo(x + w * 0.30, GROUND - 2);
      c.lineTo(x + w * 0.51, GROUND + 3);
      c.lineTo(x + w * 0.77, GROUND - 1);
      c.lineTo(x + w * 0.96, GROUND + 2);
      c.strokeStyle = "#704430";
      c.lineWidth = 5;
      c.stroke();
      c.strokeStyle = "#ffd778";
      c.lineWidth = 2;
      c.stroke();
    }

    if (e.h > 0) {
      const sourceX = e.sprite * PILLAR_CELL_WIDTH;
      const sourceWidth = PILLAR_STYLES[e.sprite].width;
      c.globalAlpha = Math.min(1, (e.lifetime - e.age) / 0.13);
      // Reveal the top of the full-size rock as it rises through ground level.
      c.drawImage(art, sourceX, 0, sourceWidth, e.h, x, e.y, w, e.h);
    }

    if (e.age >= 0 && e.age < 0.26) {
      const t = e.age / 0.26;
      c.globalAlpha = Math.min(1, (1 - t) * 1.6);
      for (let i = 0; i < 5; i++) {
        const vx = (i - 2) * (9 + 3 * (i % 2));
        const px = x + w * (0.16 + i * 0.15) + vx * t;
        const py = GROUND - 2 - (15 + (i % 3) * 9) * 4 * t * (1 - t);
        const size = 3 + (i % 3);
        this.rect(px, py, size + 1, size, "#75482e");
        this.rect(px + 1, py, size - 1, 2, "#dcac72");
      }
    }
    c.restore();
  }

  golem(e, game) {
    const art = this.atlases?.art?.golem;
    if (!art) return;
    const { width, height, foot } = GOLEM_FRAME;
    const c = this.c;
    const camera = game.cameraX;
    const x = Math.round(e.x - camera);
    const rise = Math.min(1, e.age / GOLEM_SKILL.riseTime);
    const stopped = e.x + e.w >= e.limit;
    const still = e.age < GOLEM_SKILL.riseTime + STEP || stopped;
    const frame = e.struckAt !== null ? 3 : still ? 0 : 1 + Math.floor((e.age - GOLEM_SKILL.riseTime) * 13) % 2;
    const visible = rise < 1 ? Math.round(foot * rise) : height;
    c.save();
    if (e.age < 0.27) {
      const start = e.impactX - camera;
      const end = e.summonX - camera + e.w * 0.45;
      const length = end - start;
      c.globalAlpha = 1 - e.age / 0.27;
      c.beginPath();
      c.moveTo(start, GROUND);
      c.lineTo(start + length * 0.26, GROUND + 2);
      c.lineTo(start + length * 0.49, GROUND - 2);
      c.lineTo(start + length * 0.74, GROUND + 2);
      c.lineTo(end, GROUND);
      c.strokeStyle = "#704430";
      c.lineWidth = 5;
      c.stroke();
      c.strokeStyle = "#ffd778";
      c.lineWidth = 2;
      c.stroke();
    }
    c.globalAlpha = Math.min(1, 0.60 + e.age * 7, (e.lifetime - e.age) / 0.11);
    // The full-size sprite moves upward while the ground hides its lower part.
    if (visible > 0)
      c.drawImage(
        art, frame * width, 0, width, visible,
        x - 4, GROUND - Math.min(foot, visible), width, visible,
      );
    if (e.struckAt !== null && e.age - e.struckAt < 0.08) {
      const impact = x + e.w + 1;
      this.poly([
        [impact - 9, GROUND - 64], [impact + 15, GROUND - 76],
        [impact + 10, GROUND - 63], [impact + 26, GROUND - 60],
        [impact + 8, GROUND - 53], [impact + 12, GROUND - 44],
      ], "#ffe48f");
    }
    c.restore();
  }

  taufanOnBoard(image, row, index, x, y, time, pose, cyclesPerSecond) {
    const c = this.c;
    const gliding = pose === "run";
    const balancing = gliding || pose === "idle";
    const phase = time * cyclesPerSecond * Math.PI * 2;
    const shift = balancing ? Math.sin(phase) : 0;
    const bend = balancing ? Math.cos(phase) : 0;
    const deckY = y - 8 + (gliding ? 1.4 : 2.7) * shift;
    c.save();
    c.translate(x, deckY);
    c.rotate((gliding ? 0.019 : 0.027) * bend);
    if (gliding) this.hoverboardWake(0, 0, time);
    // Bend the silhouette above the deck pivot so both feet travel with the board.
    if (!gliding) c.transform(1, 0, -0.025 * shift, 1 - 0.024 * bend, 0, 0);
    c.drawImage(image, index * 128, row * 128, 128, 128, -64, -120, 128, 128);
    c.restore();
  }

  hoverboardWake(x, y, time) {
    const c = this.c;
    const length = 37 + Math.sin(time * 12) * 5;
    c.save();
    c.globalAlpha = 0.65;
    this.poly([
      [x - 44, y - 6], [x - 59, y - 9], [x - 42 - length, y - 7],
      [x - 62, y - 5], [x - 45, y - 3],
    ], "#a2f4f3");
    c.globalAlpha = 0.38;
    this.poly([
      [x - 53, y - 2], [x - 62, y - 1], [x - 27 - length, y + 1],
      [x - 59, y + 2], [x - 48, y + 1],
    ], "#59d8f2");
    c.restore();
  }

  gempaSlam(art, skill, x, y) {
    const { startup, active } = skillProfile(skill);
    const impactTime = skill.time - startup;
    let frame = 0;
    if (skill.fired) {
      if (impactTime < 0.05) frame = 1;
      else if (impactTime < active + 0.05) frame = 2;
      else frame = 3;
    }
    this.c.drawImage(
      art, frame * 128, 0, 128, 128,
      Math.round(x - 64), Math.round(y - 120), 128, 128,
    );
  }

  halilintarArmed(frame, x, y) {
    const { width, height, foot, columns } = HALILINTAR_ARMED_FRAME;
    this.c.drawImage(
      this.atlases.art.halilintarArmed,
      (frame % columns) * width, Math.floor(frame / columns) * height, width, height,
      Math.round(x - width / 2), Math.round(y - foot), width, height,
    );
  }

  halilintarThrow(skill, x, y) {
    const { startup, active } = FORMS[0];
    const frame = !skill.fired
      ? (skill.time < startup * 0.35 ? 0 : 20)
      : skill.time < startup + 0.065 ? 21
        : skill.time < startup + active + 0.05 ? 22 : 23;
    this.halilintarArmed(frame, x, y);
  }

  halilintarSkyThrow(skill, x, y) {
    const { throwTime, flightTime } = SWORD_RAIN_SKILL;
    const followThrough = flightTime + 0.08;
    if (!skill.skyThrow) {
      const index = Math.min(SKY_THROW_WINDUP.length - 1, Math.floor(skill.time / throwTime * SKY_THROW_WINDUP.length));
      this.halilintarArmed(SKY_THROW_WINDUP[index], x, y);
    } else if (skill.time < throwTime + followThrough) {
      const index = Math.min(SKY_THROW_FOLLOW_THROUGH.length - 1,
        Math.floor((skill.time - throwTime) / followThrough * SKY_THROW_FOLLOW_THROUGH.length));
      this.halilintarArmed(SKY_THROW_FOLLOW_THROUGH[index], x, y);
    } else {
      this.character(x, y, 0, this.animation.runTime, "run");
    }
  }

  rainBlade(x, y) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.rotate(2.03);
    c.translate(-82, 24);
    this.curvedBlade();
    c.restore();
  }

  curvedBlade() {
    this.poly([
      [-10, -4], [-1, -7], [1, -2], [13, -5], [22, -11],
      [36, -9], [42, -15], [62, -18], [82, -24], [75, -13],
      [61, -2], [40, 5], [21, 7], [8, 4], [0, 6], [-8, 4],
    ], "#210e22");
    this.poly([
      [-4, -3], [4, 0], [15, -3], [23, -8], [37, -6],
      [45, -13], [63, -15], [78, -21], [69, -10],
      [58, -2], [38, 3], [21, 5], [8, 2], [1, 4],
    ], "#f82e43");
    this.poly([
      [10, 0], [26, -4], [39, -3], [48, -9], [67, -14], [75, -19],
      [64, -8], [51, -3], [36, 0], [26, 3], [18, 2],
    ], "#353242");
    this.poly([
      [0, 2], [22, 4], [40, 1], [62, -5], [76, -18], [67, -6],
      [59, -1], [39, 4], [19, 6],
    ], "#ffa182");
  }

  stormCanopy() {
    const c = this.c;
    const strength = this.stormStrength;
    const ease = strength * strength * (3 - 2 * strength);
    const rise = -32 * (1 - ease);
    c.save();
    const atmosphere = c.createLinearGradient(0, 0, 0, 365);
    atmosphere.addColorStop(0, "rgba(58, 66, 79, 0.55)");
    atmosphere.addColorStop(0.56, "rgba(71, 85, 100, 0.19)");
    atmosphere.addColorStop(1, "rgba(71, 85, 100, 0)");
    c.globalAlpha = ease;
    c.fillStyle = atmosphere;
    c.fillRect(0, 0, c.canvas.width, 365);
    c.imageSmoothingEnabled = true;
    const drift = Math.sin(this.visualTime * 0.8) * 7;
    c.globalAlpha = ease * 0.94;
    this.image("stormCloud", -16 + drift, rise, c.canvas.width + 32, 221);
    c.translate(0, Math.round(rise));
    c.lineJoin = "round";
    c.lineCap = "round";
    for (const [index, [x, y]] of STORM_ARCS.entries()) {
      const pulse = 0.5 + 0.5 * Math.sin(this.visualTime * (8.9 + (index % 3) * 2) + index * 2.39);
      const length = 40 + (index * 17) % 35;
      const direction = index % 3 === 0 ? -1 : 1;
      c.globalAlpha = ease * (0.08 + 0.60 * pulse ** 3);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + length * 0.21, y + direction * 5);
      c.lineTo(x + length * 0.37, y - direction * 1);
      c.lineTo(x + length * 0.56, y + direction * 10);
      c.lineTo(x + length * 0.77, y + direction * 7);
      c.lineTo(x + length, y + direction * 16);
      c.moveTo(x + length * 0.56, y + direction * 10);
      c.lineTo(x + length * 0.51, y + direction * 19);
      c.lineTo(x + length * 0.66, y + direction * 24);
      c.lineWidth = 3;
      c.strokeStyle = "#b83252";
      c.stroke();
      c.lineWidth = 0.9;
      c.strokeStyle = "#ffd1c8";
      c.stroke();
    }
    c.restore();
  }

  swordRain(game) {
    const c = this.c;
    const cast = game.skill;
    const { throwTime, flightTime, fallTime, impactTime } = SWORD_RAIN_SKILL;

    if (cast.skyThrow) {
      const progress = (cast.time - throwTime) / flightTime;
      const { x, travelX } = cast.skyThrow;
      const start = x - game.cameraX;
      if (progress < 1) {
        const bladeX = start + travelX * progress;
        const bladeY = GROUND - 76 - 240 * (progress * (2 - progress));
        c.save();
        c.translate(bladeX, bladeY);
        c.rotate(-0.88 + progress * 0.26);
        c.scale(0.63, 0.63);
        this.poly([[-56, 8], [-18, -1], [6, -4], [-7, 3], [-25, 9]], "#ff4d6ea8");
        this.curvedBlade();
        c.restore();
      } else if (progress < 1.65) {
        // A small flash marks the point where the sword has reached the sky.
        const flash = 1 - (progress - 1) / 0.65;
        const flashX = start + travelX;
        c.save();
        c.globalAlpha = flash * 0.75;
        this.poly([
          [flashX - 27, 99], [flashX - 3, 95], [flashX + 2, 78],
          [flashX + 6, 95], [flashX + 31, 97], [flashX + 7, 101],
          [flashX + 2, 115], [flashX - 3, 102],
        ], "#ffd1c8");
        c.restore();
      }
    }

    for (const blade of cast.blades) {
      const age = cast.time - blade.startsAt;
      if (age < 0) continue;
      if (blade.worldX === null) {
        const progress = Math.min(1, age / fallTime);
        const x = Math.round(blade.screenX + 78 * (1 - progress));
        const y = Math.round(182 + (GROUND - 182) * progress);
        c.save();
        c.globalAlpha = Math.min(1, progress * 8);
        this.poly([
          [x + 22, y - 87], [x + 29, y - 107], [x + 39, y - 115],
          [x + 53, y - 146], [x + 44, y - 114], [x + 34, y - 104],
          [x + 27, y - 87],
        ], "#ff5462");
        this.rainBlade(x, y);
        c.restore();
      } else {
        const impact = age - fallTime;
        const x = Math.round(blade.worldX - game.cameraX);
        if (impact >= impactTime || !game.support(blade.worldX) || blade.worldX < 0 || blade.worldX >= game.finish) continue;
        c.save();
        c.globalAlpha = 1 - impact / impactTime;
        this.poly([
          [x - 40, GROUND], [x - 25, GROUND - 11], [x - 17, GROUND - 7],
          [x - 24, GROUND - 24], [x - 3, GROUND - 10], [x + 9, GROUND - 31],
          [x + 5, GROUND - 10], [x + 28, GROUND - 18], [x + 19, GROUND - 6],
          [x + 40, GROUND],
        ], "#ff374e");
        this.poly([
          [x - 18, GROUND], [x - 5, GROUND - 6], [x + 6, GROUND - 18],
          [x + 5, GROUND - 5], [x + 18, GROUND],
        ], "#fff0b2");
        c.restore();
      }
    }
  }

  draw(g, settings) {
    const c = this.c;
    const camera = g.cameraX;
    const runnerX = g.x - camera;
    c.save();
    if (settings.shake && g.stun > 0)
      c.translate(Math.sin(g.time * 120) * 3, Math.cos(g.time * 110) * 2);
    this.background(g);
    if (this.stormStrength > 0 && g.state !== "menu") this.stormCanopy();
    if ((g.state === "playing" || g.state === "paused") && g.skill?.swordRain) this.swordRain(g);
    for (const e of g.entities) this.obstacle(e, g);
    this.gagaNaz(g.chase, runnerX);
    for (const e of g.earth) {
      if (e.kind === "pillar") this.pillar(e, g);
      else this.golem(e, g);
    }
    const menu = g.state === "menu",
      x = menu ? 720 : runnerX,
      y = menu ? 430 : g.y;
    const pose = menu
      ? "idle"
      : g.state === "over"
        ? "defeat"
        : g.state === "complete"
          ? "victory"
          : g.stun > 0
            ? "hit"
            : g.skill
              ? "skill"
              : g.slide
                ? "slide"
                : !g.grounded
                  ? g.vy < 0
                    ? "jump"
                    : "fall"
                  : "run";
    if (menu) {
      this.character(820, 430, 1, this.visualTime, "idle");
      this.character(625, 430, 2, this.visualTime, "idle");
    }
    if (g.support()) {
      c.save();
      c.globalAlpha = 0.18;
      c.fillStyle = "#172b25";
      c.beginPath();
      c.ellipse(
        x,
        GROUND + 2,
        Math.max(12, 25 - (GROUND - y) * 0.05),
        4,
        0,
        0,
        Math.PI * 2,
      );
      c.fill();
      c.restore();
    }
    for (const p of g.projectiles) {
      if (!p.twinWind) continue;
      c.save();
      c.globalAlpha = Math.min(1, (p.lifetime - p.age) * 9);
      this.airDisc(p.x - camera + p.w / 2, p.y + p.h / 2,
        p.w / 2, p.h / 2, (TWIN_WIND_SKILL.startup + p.age) * p.spin * 13, true);
      c.restore();
    }
    if ((g.form === 0 && pose === "hit") || !(g.invuln > 0 && Math.floor(g.time * 15) % 2)) {
      const art = this.atlases?.art;
      if (art?.halilintarArmed && pose === "skill" && g.skill.form === 0) {
        if (g.skill.swordRain) this.halilintarSkyThrow(g.skill, x, y);
        else this.halilintarThrow(g.skill, x, y);
      } else if (art?.taufanTwinWind && pose === "skill" && g.skill.twinWind)
        this.taufanTwinWind(art.taufanTwinWind, g.skill, x, y);
      else if (art?.gempaSlam && pose === "skill" && g.skill.form === 1)
        this.gempaSlam(art.gempaSlam, g.skill, x, y);
      else
        this.character(
          x,
          y,
          g.form,
          this.animation.time(pose, g),
          pose,
          g.stun > 0,
        );
    }
    if (g.transform > 0) {
      const col = FORMS[g.form].color;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + g.time * 8;
        this.rect(x + Math.cos(a) * 55, y - 50 + Math.sin(a) * 55, 5, 8, col);
      }
    }
    if (g.skill?.form === 0 && !g.skill.swordRain && g.skill.time < FORMS[0].startup) {
      const phase = g.skill.time / FORMS[0].startup;
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4 + g.time * 30;
        this.rect(
          x + 27 + Math.cos(a) * (16 - phase * 8),
          y - 52 + Math.sin(a) * (16 - phase * 8),
          4,
          3,
          "#ff374e",
        );
      }
    }
    for (const p of g.projectiles) {
      if (p.form === 0) this.lightningSword(p, g);
      else if (!p.twinWind) this.tornado(p, g);
    }
    for (const p of this.particles) {
      c.globalAlpha = p.life / p.max;
      this.rect(p.x - camera, p.y, p.size, p.size, p.color);
    }
    c.globalAlpha = 1;
    if (this.debug) {
      c.strokeStyle = "#ff5599";
      const b = g.body();
      c.strokeRect(b.x - camera, b.y, b.w, b.h);
      for (const e of g.entities)
        if (!e.dead) c.strokeRect(e.x - camera, e.y, e.w, e.h);
      this.rect(12, 100, 310, 70, "#102831");
      this.text(`STATE ${g.state} | ${pose}`, 22, 119);
      this.text(
        `FOOT ${g.x.toFixed(1)},${g.y.toFixed(1)} GROUND ${g.grounded}`,
        22,
        138,
      );
      this.text(
        `ENT ${g.entities.length} FX ${this.particles.length}`,
        22,
        157,
      );
    }
    c.restore();
  }
}
