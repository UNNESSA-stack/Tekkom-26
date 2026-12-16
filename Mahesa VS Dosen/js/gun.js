///////////////////////////////////////////////
/////////////////// GUN.JS ////////////////////
///////////////////////////////////////////////
// gun.js - SPRINT 5: Pulpen Laser. Selama power-up aktif karakter MENEMBAK OTOMATIS rintangan di depannya
// (monyet, kardus, kucing, kerucut, dll), juga lemparan dosen. Berlaku saat berlari, naik Shuttle, maupun
// terbang dengan Pesawat (elang & drone; awan petir tidak bisa ditembak).
const Gun = (function () {
    const G = () => CONFIG.GROUND_Y;
    const G_ = {
        bullets: [], cd: 0.15, flash: 0, bob: 0,

        reset() { this.bullets.length = 0; this.cd = 0.15; this.flash = 0; },
        active() { return Power.gunT > 0; },

        // Posisi moncong sesuai mode: lari / shuttle / pesawat
        muzzle(player) {
            if (Plane.active) return { x: Plane.x + 96, y: Plane.y + 2 };
            if (player.shuttle) return { x: player.x + 118, y: player.y - 76 + (player.state === 'SLIDE' ? 8 : 0) };
            return { x: player.x + 30, y: player.y - (player.state === 'SLIDE' ? 34 : 84) };
        },

        // Semua benda yang boleh ditembak: { ref, kind, x, y (titik bidik), rect }
        targets() {
            const out = [], g = G();
            for (const o of Obstacles.list) {
                if (o.kind === 'ramp') continue;
                if (o.kind === 'hang') {
                    const n = Obstacles.hangName(o), H = Sprites.h(n), W = Sprites.w(n), top = g - CONFIG.HANG_BOTTOM - H;
                    out.push({ ref: o, kind: 'obs', x: o.x, y: top + H * 0.55, rect: { x: o.x - W * 0.26, y: top, w: W * 0.52, h: H } });
                } else {
                    const r = Obstacles.hitRect(o);
                    out.push({ ref: o, kind: 'obs', x: r.x + r.w / 2, y: r.y + r.h / 2, rect: { x: r.x - 8, y: r.y - 10, w: r.w + 16, h: r.h + 14 } });
                }
            }
            if (Boss.active) for (const p of Boss.projs) {
                const r = Boss.projRect(p);
                out.push({ ref: p, kind: 'boss', x: r.x + r.w / 2, y: r.y + r.h / 2, rect: { x: r.x - 8, y: r.y - 8, w: r.w + 16, h: r.h + 16 } });
            }
            if (Plane.active) for (const o of Plane.obs) {
                if (o.type === 'cloud') continue;
                const r = Plane.obsRect(o);
                out.push({ ref: o, kind: 'sky', x: o.x, y: o.y, rect: { x: r.x - 10, y: r.y - 10, w: r.w + 20, h: r.h + 20 } });
            }
            return out;
        },

        fire(m, t) {
            const dx = t.x - m.x, dy = t.y - m.y, d = Math.max(1, Math.hypot(dx, dy)), sp = CONFIG.GUN_SPEED;
            // bidik sedikit ke depan karena target ikut bergerak ke kiri (kecepatan dunia)
            const lead = d / sp, tx = t.x - (Game.speed + (t.ref.vx || 0)) * lead, ty = t.y;
            const ex = tx - m.x, ey = ty - m.y, ed = Math.max(1, Math.hypot(ex, ey));
            this.bullets.push({ x: m.x, y: m.y, vx: ex / ed * sp, vy: ey / ed * sp, t: 0, trail: [] });
            this.flash = 0.07;
            Sound.play('throw', { vol: 0.35, rate: 1.9 });
        },

        update(dt, player) {
            this.bob += dt;
            if (this.flash > 0) this.flash -= dt;
            const on = this.active() && !player.dead && Game.state === 'RUNNING';
            if (on) {
                this.cd -= dt;
                if (this.cd <= 0) {
                    const m = this.muzzle(player), all = this.targets();
                    let best = null;
                    for (const t of all) {                         // target terdekat di depan moncong dan masih dalam jangkauan
                        const ahead = t.x - m.x;
                        if (ahead < 24 || ahead > CONFIG.GUN_RANGE || t.x > CONFIG.W + 10) continue;
                        if (this.bullets.some(b => b.target === t.ref)) continue;     // sudah ada peluru menuju target ini
                        if (!best || ahead < best.x - m.x) best = t;
                    }
                    if (best) { this.fire(m, best); this.bullets[this.bullets.length - 1].target = best.ref; this.cd = CONFIG.GUN_RATE; }
                    else this.cd = 0.05;
                }
            }
            // gerakkan peluru + tabrakan
            if (!this.bullets.length) return;
            const all = this.targets();
            for (let i = this.bullets.length - 1; i >= 0; i--) {
                const b = this.bullets[i];
                b.t += dt; b.trail.push(b.x, b.y); if (b.trail.length > 12) b.trail.splice(0, 2);
                b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.x > CONFIG.W + 60 || b.x < -60 || b.y < -60 || b.y > CONFIG.H + 60 || b.t > 1.4) { this.bullets.splice(i, 1); continue; }
                for (const t of all) {
                    const r = t.rect;
                    if (b.x > r.x && b.x < r.x + r.w && b.y > r.y && b.y < r.y + r.h) { this.hit(t); this.bullets.splice(i, 1); break; }
                }
            }
        },

        hit(t) {
            const ref = t.ref;
            Sound.play('boss_hit', { vol: 0.5, rate: 1.5 });
            Particles.spark(t.x, t.y);
            if (t.kind === 'obs') {
                const i = Obstacles.list.indexOf(ref); if (i < 0) return;
                Obstacles.list.splice(i, 1);
                Particles.boom(t.x, Math.min(G() + 4, t.y + 30), 0.6);
            } else if (t.kind === 'boss') {
                Boss.destroy(ref);
            } else {
                const i = Plane.obs.indexOf(ref); if (i < 0) return;
                Plane.obs.splice(i, 1); Particles.boom(t.x, t.y, 0.6);
            }
            const c = CONFIG.GUN_KILL_COINS;
            if (c > 0) { Game.coins += c; Game.coinPulse = 0.25; Particles.popup(t.x, t.y - 28, '+' + c); Missions.event('coins', c); }
            Missions.event('kills', 1);
        },

        draw(ctx, player) {
            // peluru: kapsul bercahaya + jejak
            for (const b of this.bullets) {
                const ang = Math.atan2(b.vy, b.vx);
                ctx.save();
                for (let k = 0; k < b.trail.length; k += 2) {
                    const a = k / b.trail.length;
                    ctx.fillStyle = 'rgba(160,110,255,' + (0.35 * a).toFixed(3) + ')';
                    ctx.beginPath(); ctx.arc(b.trail[k], b.trail[k + 1], 3 + 6 * a, 0, Math.PI * 2); ctx.fill();
                }
                ctx.translate(b.x, b.y); ctx.rotate(ang);
                const gl = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
                gl.addColorStop(0, 'rgba(210,170,255,.95)'); gl.addColorStop(1, 'rgba(120,70,255,0)');
                ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fff'; UI.roundRect(ctx, -16, -4, 32, 8, 4); ctx.fill();
                ctx.fillStyle = '#b57bff'; UI.roundRect(ctx, -12, -2.5, 24, 5, 2.5); ctx.fill();
                ctx.restore();
            }
            // pulpen laser melayang di depan karakter + kilatan moncong
            if (this.active() && player && !player.dead) {
                const m = this.muzzle(player), bob = Math.sin(this.bob * 7) * 3;
                const low = Power.gunT < 2 && Math.floor(Power.gunT * 6) % 2 === 0;
                if (this.flash > 0) {
                    ctx.save(); const k = this.flash / 0.07;
                    const gl = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 30);
                    gl.addColorStop(0, 'rgba(255,255,255,' + k.toFixed(2) + ')'); gl.addColorStop(1, 'rgba(160,110,255,0)');
                    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(m.x, m.y, 30, 0, Math.PI * 2); ctx.fill(); ctx.restore();
                }
            }
        },
    };
    return G_;
})();
