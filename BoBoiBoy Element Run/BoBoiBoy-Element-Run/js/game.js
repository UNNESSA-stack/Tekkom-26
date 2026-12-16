import { DIFFICULTY, ENDLESS, MOTION, runSpeedAt } from "./difficulty.js";
import {
  GROUND,
  LENGTH,
  STEP,
  GOLEM_SKILL,
  RUNNER_SCREEN_X,
  SWORD_RAIN_SKILL,
  TWIN_WIND_SKILL,
  PILLAR_CAST,
  PILLAR_STYLES,
  AREAS,
  ENDLESS_AREAS,
  SHAPES,
  areaIndexAt,
  smoothstep,
  chaseWindow,
  createTimeline,
  createEndlessTimeline,
  entity,
  skillProfile,
} from "./level.js";
export { STEP };
const TRANSFORM_SOUNDS = ["transformLightning", "transformEarth", "transformWind"];
export const overlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
// Relative swept AABB: compare entry/exit times, avoiding false hits from a
// diagonal bounding rectangle while still detecting fast crossings.
export function sweepContact(a, next, b, bNext = b) {
  if (overlap(a, b) || overlap(next, bNext)) return true;
  const dx = next.x - a.x - (bNext.x - b.x),
    dy = next.y - a.y - (bNext.y - b.y);
  let entry = -Infinity,
    exit = Infinity;
  for (const [pos, size, other, otherSize, delta] of [
    [a.x, a.w, b.x, b.w, dx],
    [a.y, a.h, b.y, b.h, dy],
  ]) {
    if (delta === 0) {
      if (pos + size <= other || pos >= other + otherSize) return false;
      continue;
    }
    const t1 = (other - pos - size) / delta,
      t2 = (other + otherSize - pos) / delta;
    entry = Math.max(entry, Math.min(t1, t2));
    exit = Math.min(exit, Math.max(t1, t2));
  }
  return entry < exit && exit > 0 && entry < 1;
}
export class Game {
  constructor(timeline, { endless = timeline === undefined, seed } = {}) {
    this.fixedTimeline = timeline;
    this.endless = endless;
    this.seed = seed;
    this.reset();
  }
  reset() {
    this.timeline = this.fixedTimeline ?? [];
    this.route = null;
    this.chase = null;
    this.lastChaseStart = -1;
    this.fallGap = null;
    this.state = "menu";
    this.time = 0;
    this.x = 0;
    this.y = GROUND;
    this.vy = 0;
    this.hp = 3;
    this.energy = 50;
    this.form = 0;
    this.grounded = true;
    this.slide = false;
    this.invuln = 0;
    this.stun = 0;
    this.cooldown = 0;
    this.transform = 0;
    this.queuedForm = null;
    this.coyote = 0.08;
    this.buffer = 0;
    this.skill = null;
    this.projectiles = [];
    this.earth = [];
    this.entities = [];
    this.cursor = 0;
    this.events = [];
    this.footTimer = 0;
    this.effects = [];
    this.endTime = 0;
    this.skillCount = 0;
    this.cans = 0;
    this.kills = { goblin: 0, beast: 0 };
    this.area = 0;
    this.speed = runSpeedAt(0);
    this.notice = "";
    this.noticeTime = 0;
    this.reason = "";
    this.castID = 0;
  }
  start() {
    this.reset();
    if (!this.fixedTimeline) {
      if (this.endless) this.route = createEndlessTimeline(this.seed);
      else this.timeline = createTimeline(this.seed);
    }
    this.state = "playing";
  }
  get finish() {
    return this.endless ? Infinity : LENGTH;
  }
  get areas() {
    return this.endless ? ENDLESS_AREAS : AREAS;
  }
  get cameraX() {
    if (!this.endless) return this.x - RUNNER_SCREEN_X;
    // Let the runner advance over a wide part of the screen, then ease the
    // camera forward so obstacles are visible well before they reach him.
    const phase = this.time % 7;
    const lead = 150 * smoothstep(phase / 4.8) * (1 - smoothstep((phase - 4.8) / 2.2));
    const opening = 48 * (1 - Math.exp(-this.x / 180));
    return this.x - (132 + opening + lead);
  }
  get areaDistance() {
    return this.endless ? this.x % ENDLESS.areaLength : this.x - AREAS[this.area].at;
  }
  get score() {
    return (
      Math.floor(this.x / ENDLESS.pixelsPerMeter) +
      this.cans * 25 +
      this.kills.goblin * 100 +
      this.kills.beast * 250 +
      (this.state === "complete" ? 500 + this.hp * 100 : 0)
    );
  }
  body(standing = false) {
    const { w, h } = this.slide && !standing ? MOTION.slide : MOTION.body;
    return {
      x: this.x - w / 2,
      y: this.y - h,
      w,
      h,
    };
  }
  support(x = this.x) {
    return !this.timeline.some(
      (e) => e.type === "gap" && x >= e.x && x < e.x + SHAPES.gap[0],
    );
  }
  extendTimeline() {
    if (!this.route) return;
    const lookAhead = this.x + ENDLESS.lookAhead;
    while (!this.timeline.length || this.timeline.at(-1).x < lookAhead)
      this.timeline.push(this.route.next().value);
    let expired = 0;
    while (expired < this.cursor && this.timeline[expired].x < this.x - 400) expired++;
    if (expired) {
      this.timeline.splice(0, expired);
      this.cursor -= expired;
    }
  }
  updateChase(dt) {
    if (!this.endless) return;
    const { start } = chaseWindow(this.x);
    if (!this.chase && this.area === ENDLESS.chase.area && this.x >= start && this.lastChaseStart < start) {
      this.chase = { type: "gagaNaz", time: 0, strike: -1, progress: 0, used: false };
      this.lastChaseStart = start;
      this.say("Gaga Naz mengejar! Lompat saat capitnya menghantam.");
      this.events.push("gagaArrival");
    }
    const chase = this.chase;
    if (!chase) return;
    const { duration, strikes, windup, sweep } = ENDLESS.chase;
    chase.time += dt;
    if (chase.time >= duration) {
      this.chase = null;
      return;
    }
    const strike = strikes.findIndex((at) => chase.time >= at - windup && chase.time < at + sweep);
    if (strike !== chase.strike) {
      chase.used = false;
      if (strike >= 0) this.events.push("danger");
    }
    const previousProgress = chase.progress;
    chase.strike = strike;
    chase.progress = strike < 0 ? 0 : chase.time - strikes[strike];
    if (strike >= 0 && previousProgress < 0 && chase.progress >= 0)
      this.events.push("gagaSmash");
    if (strike >= 0 && chase.progress >= 0 && GROUND - this.y < 38) {
      this.damage(chase);
    }
  }
  say(text) {
    this.notice = text;
    this.noticeTime = 1.5;
  }
  changeForm(form) {
    if (form === this.form) return;
    if (this.skill) {
      this.queuedForm = form;
      return;
    }
    if (this.transform > 0) return;
    this.form = form;
    this.transform = 0.25;
    this.events.push(TRANSFORM_SOUNDS[this.form]);
    this.effect("transform", this.x, this.y - 45, 24);
  }
  cast(variant) {
    const golem = variant === "golem";
    const swordRain = variant === "swordRain";
    const twinWind = variant === "twinWind";
    if (twinWind && this.form !== 2) {
      this.say("Pilih Taufan untuk memakai Lempar Cakram Udara.");
      return;
    }
    if (golem && this.form !== 1) {
      this.say("Pilih Gempa untuk memanggil Golem Tanah.");
      return;
    }
    if (swordRain && this.form !== 0) {
      this.say("Pilih Halilintar untuk memakai Hujan Pedang Petir.");
      return;
    }
    if (this.energy < 50) {
      this.say("Energi kurang — kumpulkan kaleng coklat!");
      return;
    }
    if (
      !this.grounded ||
      this.slide ||
      this.stun > 0 ||
      this.cooldown > 0 ||
      this.skill
    ) {
      this.say("Skill belum siap — berdiri di tanah dahulu.");
      return;
    }
    if (this.form === 1) {
      const { startup, skill } = skillProfile({ form: this.form, golem });
      const launchX = this.x + this.speed * (startup + STEP);
      const front = golem
        ? this.summonStart(launchX, GOLEM_SKILL.riseTime) + GOLEM_SKILL.width
        : this.summonStart(launchX, PILLAR_CAST.riseTime) + PILLAR_CAST.minimumWidth;
      if (this.groundLimit(this.x, front) < front) {
        this.say(skill + " perlu ruang di depan sebelum celah.");
        return;
      }
    }
    this.skillCount++;
    this.energy -= 50;
    const { startup, active, recovery } = skillProfile({ form: this.form, golem, swordRain, twinWind });
    this.cooldown = Math.max(0.8, startup + active + recovery);
    this.skill = {
      id: ++this.castID,
      form: this.form,
      golem,
      swordRain,
      twinWind,
      time: 0,
      hit: new Set(),
      fired: false,
    };
    if (swordRain) {
      const { lanes, interval, waveInterval } = SWORD_RAIN_SKILL;
      this.skill.blades = [0, waveInterval].flatMap((delay, wave) =>
        lanes.map((_, i) => ({
          screenX: lanes[(i + wave * 4) % lanes.length],
          startsAt: startup + delay + i * interval,
          worldX: null,
        })),
      );
    }
    this.events.push("skillCharge");
  }
  hop() {
    this.vy = -MOTION.jumpVelocity;
    this.grounded = false;
    this.coyote = 0;
    this.buffer = 0;
    this.slide = false;
    this.events.push("jump");
    this.effect("dust", this.x, this.y, 6);
  }
  damage(e, force = false) {
    if (e.used || (!force && this.invuln > 0)) return;
    e.used = true;
    this.hp = Math.max(0, this.hp - 1);
    this.invuln = 1.2;
    this.stun = 0.18;
    this.skill = null;
    this.events.push("damage");
    this.effect("damage", this.x, this.y - 35, 14);
    this.reason =
      "Terkena " +
      ({
        spike: "duri",
        crate: "peti",
        barrier: "palang",
        rock: "batu",
        goblin: "Goblin",
        beast: "Beast",
        gap: "celah",
        gagaNaz: "Gaga Naz",
      }[e.type] || "rintangan");
  }
  effect(type, x, y, count = 10) {
    this.effects.push({ type, x, y, count, form: this.form });
  }
  attack(box, skill, previousBox, singleTarget = false) {
    for (const e of this.entities) {
      if (
        e.dead ||
        skill.hit.has(e.id) ||
        !["crate", "rock", "goblin", "beast"].includes(e.type)
      )
        continue;
      if (skill.form === 2 && e.type === "rock") continue;
      // A newly released projectile starts after the target's movement this tick.
      const previousTarget = previousBox?.age > 0 ? (e.prev ?? e) : e;
      const hit = previousBox
        ? sweepContact(previousBox, box, previousTarget, e)
        : overlap(box, e);
      if (!hit) continue;
      skill.hit.add(e.id);
      e.hp -= skillProfile(skill).damage;
      e.flash = 0.08;
      this.effect("impact", e.x + e.w / 2, e.y + e.h / 2);
      if (skill.form === 2 && e.type === "goblin") e.knockback = 200;
      if (e.type === "beast") {
        e.attack = 0.4;
        e.attackCooldown = 1.8;
      }
      if (e.hp <= 0) {
        e.dead = true;
        e.deathTime = 0.3;
        if (e.type in this.kills) this.kills[e.type]++;
        this.events.push(e.type === "goblin" ? "goblinDefeat" : e.type === "beast" ? "beastDefeat" : "defeat");
      }
      if (singleTarget) return e;
    }
  }
  groundLimit(x, end = this.finish) {
    const max = Math.min(end, this.finish);
    return this.timeline.find((e) => e.type === "gap" && e.x >= x && e.x < max)?.x ?? max;
  }
  summonStart(x, riseTime) {
    const { fistReach, clearance } = PILLAR_CAST;
    // Leave room for the runner's forward movement during the rise.
    return x + fistReach + clearance + this.speed * (riseTime + STEP);
  }
  releaseEarth(cast) {
    const limit = this.groundLimit(this.x);
    if (cast.golem) {
      const { width: w, height: h, riseTime } = GOLEM_SKILL;
      const x = this.summonStart(this.x, riseTime);
      if (x + w > limit) return;
      this.earth.push({
        kind: "golem", x, y: GROUND - h, w, h, limit, cast,
        impactX: this.x + PILLAR_CAST.fistReach, summonX: x,
        age: 0, lifetime: riseTime + 0.72, speed: this.speed + 190, struckAt: null,
      });
      this.effect("dust", x + w / 2, GROUND - 5, 15);
      return;
    }
    const start = this.summonStart(this.x, PILLAR_CAST.riseTime);
    for (const [i, { offset, width, height: maxHeight }] of PILLAR_STYLES.entries()) {
      const x = start + offset;
      const w = Math.min(width, limit - x);
      if (w < PILLAR_CAST.minimumWidth) break;
      this.earth.push({
        kind: "pillar", sprite: i, x, w, y: GROUND, h: 0, maxHeight, cast,
        age: -i * 0.065, lifetime: 0.48,
      });
    }
  }
  updateEarth(dt) {
    for (const e of this.earth) {
      const before = { x: e.x, y: e.y, w: e.w, h: e.h, age: e.age };
      e.age += dt;
      if (e.age < 0 || e.age >= e.lifetime) continue;
      if (e.kind === "pillar") {
        if (before.age <= 0) {
          if (e.age > 0) this.events.push("earthPillar");
          this.effect("dust", e.x + e.w / 2, GROUND - 3, 11);
        }
        e.h = Math.round(e.maxHeight * Math.min(1, e.age / PILLAR_CAST.riseTime));
        e.y = GROUND - e.h;
        if (e.h > 0 && e.age <= 0.31) this.attack(e, e.cast);
      } else if (e.struckAt === null && e.age >= GOLEM_SKILL.riseTime) {
        const justEmerged = before.age < GOLEM_SKILL.riseTime;
        if (justEmerged) {
          this.events.push("golemRise");
          this.effect("dust", e.x + e.w / 2, GROUND - 3, 12);
        } else
          e.x = Math.min(e.limit - e.w, e.x + e.speed * dt);
        const target = this.attack(e, e.cast, justEmerged ? undefined : before, true);
        if (target) {
          e.struckAt = e.age;
          e.lifetime = e.age + 0.22;
          this.events.push("golemStrike");
          this.effect("dust", target.x, GROUND - 8, 17);
        }
      }
    }
    this.earth = this.earth.filter((e) => e.age < e.lifetime);
  }
  updateSwordRain(cast) {
    const { throwTime, flightTime, fallTime, strikeWidth, lanes } = SWORD_RAIN_SKILL;
    if (!cast.skyThrow && cast.time >= throwTime) {
      cast.skyThrow = {
        x: this.x + 36,
        travelX: this.speed * flightTime + 58,
      };
      this.events.push("skyThrow");
    }
    for (const [i, blade] of cast.blades.entries()) {
      if (blade.worldX !== null || cast.time < blade.startsAt + fallTime) continue;
      // The weather follows the camera. Each impact then stays where it hit the ground.
      const x = this.cameraX + blade.screenX;
      blade.worldX = x;
      if (i % lanes.length === 0) this.events.push("swordRain");
      if (x < 0 || x >= this.finish || !this.support(x)) continue;
      this.attack({ x: x - strikeWidth / 2, y: GROUND - 100, w: strikeWidth, h: 100 }, cast);
      this.effect("impact", x, GROUND - 4, 5);
    }
  }
  tick(input = {}, dt = STEP) {
    if (this.state !== "playing") return;
    this.time += dt;
    if (this.grounded && !this.slide && !this.skill) {
      this.footTimer += dt;
      if (this.footTimer >= 0.32) {
        this.footTimer -= 0.32;
        this.events.push("footstep");
        this.effect("dust", this.x - 12, this.y, 2);
      }
    }
    for (const k of [
      "invuln",
      "stun",
      "cooldown",
      "transform",
      "buffer",
      "noticeTime",
    ])
      this[k] = Math.max(0, this[k] - dt);
    if (input.form !== undefined) this.changeForm(input.form);
    if (!this.skill && this.queuedForm !== null && this.transform === 0) {
      this.changeForm(this.queuedForm);
      this.queuedForm = null;
    }
    this.extendTimeline();
    while (
      this.cursor < this.timeline.length &&
      this.timeline[this.cursor].x <= this.x + DIFFICULTY.spawnAhead
    )
      this.entities.push(entity(this.timeline[this.cursor++]));
    this.speed = runSpeedAt(this.x, this.endless);
    const blocked = this.entities.some(
      (e) => e.type === "barrier" && !e.dead && overlap(this.body(true), e),
    );
    this.slide = this.grounded && !this.skill?.swordRain && (!!input.down || (this.slide && blocked));
    if (input.jump) this.buffer = 0.1;
    if (this.grounded) this.coyote = 0.08;
    else this.coyote = Math.max(0, this.coyote - dt);
    if (
      this.buffer > 0 &&
      this.coyote > 0 &&
      !this.skill &&
      !blocked &&
      this.stun === 0
    ) this.hop();
    if (input.skill) this.cast();
    else if (input.alternate) {
      if (this.form === 0) this.cast("swordRain");
      if (this.form === 1) this.cast("golem");
      if (this.form === 2) this.cast("twinWind");
    } else if (input.golem) this.cast("golem");
    let active = false;
    if (this.skill) {
      const f = skillProfile(this.skill),
        previous = this.skill.time;
      this.skill.time += dt;
      active =
        Math.min(this.skill.time, f.startup + f.active) -
          Math.max(previous, f.startup) > 0;
      if (active && !this.skill.activated) {
        this.skill.activated = true;
        if (!this.skill.swordRain && !this.skill.twinWind)
          this.effect("skill", this.x + 40, this.y - 15, 20);
      }
    }
    const oldBody = this.body(), oldY = this.y;
    this.x = Math.min(this.finish, this.x + this.speed * dt);
    if (this.endless) {
      this.area = areaIndexAt(this.x);
    } else {
      for (let i = 1; i < AREAS.length; i++)
        if (this.x >= AREAS[i].at) this.area = i;
    }
    if (!this.support()) {
      if (this.endless)
        this.fallGap = this.timeline.find((e) => e.type === "gap" && this.x >= e.x && this.x < e.x + SHAPES.gap[0]);
      this.grounded = false;
      this.slide = false;
      this.skill = null;
      active = false;
    }
    if (!this.grounded) {
      this.y += this.vy * dt + (MOTION.gravity / 2) * dt * dt;
      this.vy = Math.min(1000, this.vy + MOTION.gravity * dt);
      if (
        this.vy >= 0 &&
        oldY <= GROUND &&
        this.y >= GROUND &&
        this.support()
      ) {
        this.y = GROUND;
        this.vy = 0;
        this.grounded = true;
        this.events.push("land");
        this.effect("dust", this.x, this.y, 8);
      }
    }
    for (const e of this.entities) {
      e.prev = { x: e.x, y: e.y, w: e.w, h: e.h };
      e.flash = Math.max(0, (e.flash || 0) - dt);
      if (e.dead) {
        e.deathTime -= dt;
        e.x += (e.knockback || 0) * dt;
        continue;
      }
      if (e.type === "goblin") {
        e.x -= MOTION.goblinSpeed * dt;
        const distance = e.x - this.x;
        if (!e.approachSound && distance > 0 && distance <= 300) {
          e.approachSound = true;
          this.events.push("goblinGrowl");
        }
      }
      if (e.type === "rock") e.x -= MOTION.rockSpeed * dt;
      if (e.type === "beast") {
        e.attackCooldown = Math.max(0, e.attackCooldown - dt);
        if (
          e.attack < 0 &&
          e.attackCooldown === 0 &&
          e.x - this.x < 240 &&
          e.x > this.x
        ) {
          e.attack = 0;
          e.attackCooldown = 1.8;
          this.events.push("danger", "beastGrowl");
        }
        if (e.attack >= 0) {
          const previousAttack = e.attack;
          e.attack += dt;
          if (previousAttack < 0.4 && e.attack >= 0.4)
            this.events.push("beastLunge");
          if (e.attack >= 0.4 && e.attack < 0.4 + MOTION.beastLungeTime)
            e.x -= (MOTION.beastLungeDistance / MOTION.beastLungeTime) * dt;
          if (e.attack >= 1.05) e.attack = -1;
        } else e.x -= MOTION.beastWalkSpeed * dt;
      }
    }
    if (this.skill?.swordRain) {
      this.updateSwordRain(this.skill);
    } else if (active && this.skill) {
      const s = this.skill;
      if (s.form === 0 && !s.fired) {
        s.fired = true;
        this.events.push("lightningSword");
        this.projectiles.push({
          id: s.id,
          x: this.x + 24,
          y: GROUND - 64,
          w: 108,
          h: 48,
          age: 0,
          lifetime: 0.9,
          speed: this.speed + 720,
          form: 0,
          hit: new Set(),
        });
      }
      if (s.form === 1 && !s.fired) {
        s.fired = true;
        this.releaseEarth(s);
      }
      if (s.twinWind && !s.fired) {
        s.fired = true;
        this.events.push("windDiscs");
        for (const [index, { x, y, rx, ry, speed }] of TWIN_WIND_SKILL.discs.entries()) {
          this.projectiles.push({
            x: this.x + x - rx,
            y: this.y + y - ry,
            w: 2 * rx,
            h: 2 * ry,
            age: 0,
            lifetime: TWIN_WIND_SKILL.lifetime,
            speed: this.speed + speed,
            form: 2,
            twinWind: true,
            spin: index === 0 ? -1 : 1,
            hit: s.hit,
          });
        }
      } else if (s.form === 2 && !s.twinWind && !s.fired) {
        s.fired = true;
        this.events.push("windVortex");
        this.projectiles.push({
          x: this.x + 16,
          y: GROUND - 64,
          w: 64,
          h: 64,
          age: 0,
          lifetime: 0.6,
          speed: this.speed + 400,
          form: 2,
          hit: new Set(),
        });
      }
    }
    for (const p of this.projectiles) {
      const before = { ...p };
      p.x += p.speed * dt;
      p.age += dt;
      this.attack(p, p, before);
    }
    this.projectiles = this.projectiles.filter((p) => p.age < p.lifetime);
    this.updateEarth(dt);
    if (this.skill) {
      const f = skillProfile(this.skill);
      if (this.skill.time >= f.startup + f.active + f.recovery)
        this.skill = null;
    }
    const body = this.body();
    for (const e of this.entities) {
      if (e.dead || e.type === "gap") continue;
      if (!sweepContact(oldBody, body, e.prev, e)) continue;
      if (e.type === "can") {
        e.dead = true;
        e.deathTime = 0;
        this.energy = Math.min(100, this.energy + 25);
        this.cans++;
        this.events.push("pickup");
        this.effect("pickup", e.x, e.y, 10);
      } else this.damage(e);
    }
    this.updateChase(dt);
    if (this.endless && this.y > GROUND + 48 && this.fallGap) {
      this.damage(this.fallGap, true);
      if (this.hp > 0) {
        this.x = Math.max(this.x, this.fallGap.x + SHAPES.gap[0] + 1);
        this.y = GROUND;
        this.vy = 0;
        this.grounded = true;
        this.events.push("land");
      }
      this.fallGap = null;
    } else if (this.grounded) this.fallGap = null;
    if (this.hp === 0 || (!this.endless && this.y - 56 > 540)) {
      this.state = "over";
      if (this.y > GROUND + 48) this.reason = "Jatuh ke celah";
      this.projectiles = [];
      this.earth = [];
      this.events.push("over");
    } else if (this.x >= this.finish) {
      this.speed = runSpeedAt(LENGTH);
      this.state = "complete";
      this.projectiles = [];
      this.earth = [];
      this.events.push("complete");
      this.effect("confetti", this.x + 160, 220, 80);
    }
    this.entities = this.entities.filter(
      (e) => e.x + e.w > this.x - 220 && (!e.dead || e.deathTime > 0),
    );
  }
}
