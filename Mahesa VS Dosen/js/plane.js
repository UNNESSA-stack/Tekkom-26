///////////////////////////////////////////////
////////////////// PLANE.JS ///////////////////
///////////////////////////////////////////////
// plane.js - SPRINT 3: Pesawat Eduwisata (mode terbang side-scrolling)
//
//  Pemicu : melewati Ramp (muncul tiap kelipatan CONFIG.PLANE_EVERY meter)
//  Fase   : takeoff (1 dtk) -> fly (CONFIG.PLANE_TIME dtk) -> land (1.4 dtk) -> lari lagi
//  Kontrol: TAHAN lompat (Spasi / W / Panah Atas / tahan layar) = naik, lepas = turun,
//           Slide (S / Panah Bawah / swipe bawah) = menukik
//  Rintangan udara: awan petir, elang, drone. Punya 3 "nyawa" (hati); perisai menyerap dulu.
//  Selesai terbang tanpa mati: bonus koin.
const Plane = (function () {
    const G = () => CONFIG.GROUND_Y;
    const AIR = {
        cloud: { hit: { w: 0.72, h: 0.55 }, vx: 0,   bob: 0,  sprite: 'cloud_0' },
        eagle: { hit: { w: 0.60, h: 0.48 }, vx: 140, bob: 22, sprite: 'eagle_0' },
        drone: { hit: { w: 0.72, h: 0.60 }, vx: 0,   bob: 14, sprite: 'drone_0' },
    };
    const FLY_Y = 330, CEIL = 125, FLOOR = 440, PLANE_X = 300;
    // Drone menembak satu per satu: jumlah peluru per rentetan, jeda antar tembakan, jeda setelah rentetan, kecepatan peluru (px/detik)
    const SHOTS = 3, SHOT_GAP = 0.55, SHOT_WARN = 0.35, BURST_COOL = 1.8, BOLT_SPEED = 780;
    const ease = p => 1 - Math.pow(1 - p, 3);

    const P = {
        nextAt: CONFIG.PLANE_EVERY,
        active: false, phase: '', t: 0, left: 0, maxLeft: 1,
        x: PLANE_X, y: FLY_Y, vy: 0, startX: 0, startY: 0,
        hp: 3, invuln: 0, thrust: false, dive: false, hintT: 0, trailT: 0,
        obs: [], bolts: [], coins: [], gapLeft: 0, lastKey: '',

        reset() {
            this.nextAt = CONFIG.PLANE_EVERY; this.active = false; this.phase = '';
            this.obs.length = 0; this.bolts.length = 0; this.coins.length = 0; this.thrust = false; this.dive = false; this.invuln = 0;
        },

        ///////////////////////////////////////////////
        //////////////// MULAI TERBANG ////////////////
        ///////////////////////////////////////////////
        start(player) {
            if (this.active || player.dead) return;
            Obstacles.clearAll(); this.obs.length = 0; this.bolts.length = 0; this.coins.length = 0;
            this.active = true; this.phase = 'takeoff'; this.t = 0;
            this.hp = CONFIG.PLANE_HP; this.invuln = 1.0; this.hintT = 6;
            this.startX = player.x; this.startY = Math.min(player.y - 70, G() - 70);
            this.x = this.startX; this.y = this.startY; this.vy = 0;
            this.thrust = false; this.dive = false; this.lastKey = '';
            player.slideHeld = false; player.slideQueued = false;
            Sound.stopLoop('shuttle'); Sound.loop('plane', 0.3); Sound.play('powerup');
            Particles.landPuff(player.x, G());
            Game.banner('EDUWISATA UNNES!', '#7dff6a'); Missions.event('flights', 1);
            Game.shake(0.25, 6);
        },

        ///////////////////////////////////////////////
        ////////////// END MULAI TERBANG //////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        /////// SELESAI TERBANG -> KEMBALI LARI ///////
        ///////////////////////////////////////////////
        finish(player, bonus) {
            this.active = false; this.phase = ''; this.thrust = false; this.dive = false;
            this.obs.length = 0; this.bolts.length = 0; this.coins.length = 0;
            Sound.stopLoop('plane');
            if (player.shuttle) Sound.loop('shuttle', 0.22);
            player.y = G(); player.vy = 0; player.onGround = true; player.state = 'RUN'; player.jumpsLeft = 2;
            player.invuln = 1.2; player.landSquash = 0.12;
            Obstacles.gapLeft = Game.speed * 1.7; Obstacles.enabled = true;
            Boss.nextAt = Math.max(Boss.nextAt, Game.score + Game.speedAt(Game.score) / CONFIG.METER_PX * 35);   // beri jeda sebelum boss
            Sound.play('land'); Particles.landPuff(player.x, G());
            if (bonus) {
                Game.coins += 10; Game.coinPulse = 0.4;
                Particles.popup(player.x + 40, G() - 150, 'BONUS +10');
                Game.banner('MENDARAT! BONUS +10 KOIN', '#ffd84a');
            }
        },

        // Game over saat terbang: pesawat meledak, karakter jatuh ke tanah
        abort(player) {
            Particles.boom(this.x, this.y + 10, 1.1);
            this.active = false; this.phase = ''; this.obs.length = 0; this.bolts.length = 0; this.coins.length = 0;
            Sound.stopLoop('plane');
            player.y = G(); player.vy = 0; player.onGround = true;
        },

        ///////////////////////////////////////////////
        ///// END SELESAI TERBANG -> KEMBALI LARI /////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        ///////////////// POLA LANGIT /////////////////
        ///////////////////////////////////////////////
        _rand() { return Obstacles.rand(); },
        mkObs(type, x, y) {
            const d = AIR[type], w = Sprites.w(d.sprite), h = Sprites.h(d.sprite);
            return { type, d, x, y, y0: y, w, h, hw: w * d.hit.w, hh: h * d.hit.h, vx: d.vx, t: this._rand() * 3 };
        },
        coin(x, y) { return { x, y, t: this._rand() * 2, sky: false }; },
        spawn(speed) {
            const R = () => this._rand(), f = Math.min(1, 1 - this.left / this.maxLeft);
            const keys = [['single', 3], ['gate', 3], ['wave', 2], ['ring', 1.5], ['line', 1.5]];
            let key, tries = 0;
            do {
                let r = R() * keys.reduce((a, k) => a + k[1], 0); key = keys[0][0];
                for (const [k, w] of keys) { r -= w; if (r <= 0) { key = k; break; } }
            } while (key === this.lastKey && R() < 0.6 && ++tries < 4);
            this.lastKey = key;
            const x0 = CONFIG.W + 150;
            let width = 0;
            if (key === 'single') {
                const type = ['cloud', 'eagle', 'drone'][Math.floor(R() * 3)], y = 170 + R() * 260;
                this.obs.push(this.mkObs(type, x0, y));
                const cy = y < 300 ? y + 150 : y - 150;           // koin di sisi yang aman
                for (let i = 0; i < 5; i++) this.coins.push(this.coin(x0 - 120 + i * 50, Math.max(150, Math.min(440, cy))));
                width = 120;
            } else if (key === 'gate') {                          // celah sempit di antara dua awan -> lewati, ambil koin di tengah
                const gap = 250 - 45 * f, gy = 240 + R() * 140;
                const a = this.mkObs('cloud', x0, 0), b = this.mkObs('cloud', x0, 0);
                a.y = a.y0 = gy - gap / 2 - a.hh / 2; b.y = b.y0 = gy + gap / 2 + b.hh / 2;
                this.obs.push(a, b);
                for (let i = 0; i < 5; i++) this.coins.push(this.coin(x0 - 100 + i * 50, gy));
                width = 120;
            } else if (key === 'wave') {
                const cy = 220 + R() * 160;
                for (let i = 0; i < 11; i++) this.coins.push(this.coin(x0 + i * 48, cy + 95 * Math.sin(i * 0.65)));
                width = 520;
            } else if (key === 'ring') {
                const cy = 230 + R() * 150, rad = 78;
                for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; this.coins.push(this.coin(x0 + 80 + Math.cos(a) * rad, cy + Math.sin(a) * rad)); }
                width = 200;
            } else {                                              // line
                const y = 180 + R() * 240;
                for (let i = 0; i < 8; i++) this.coins.push(this.coin(x0 + i * 48, y));
                width = 380;
            }
            this.gapLeft = width + speed * (0.95 + R() * 0.6);
        },

        ///////////////////////////////////////////////
        /////////////// END POLA LANGIT ///////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        /////////////////// HITBOX ////////////////////
        ///////////////////////////////////////////////
        hitbox() { return { x: this.x - 50, y: this.y - 18, w: 100, h: 36 }; },
        obsRect(o) { return { x: o.x - o.hw / 2, y: o.y - o.hh / 2, w: o.hw, h: o.hh }; },

        hit(o) {
            const px = this.x, py = this.y;
            if (Power.shield) {                                   // perisai menyerap dulu
                Power.shield = false; this.invuln = CONFIG.SHIELD_INVULN;
                Sound.play('hit', { vol: 0.5 }); Particles.spark(px, py); Particles.popup(px, py - 50, 'PERISAI PECAH!');
                return;
            }
            this.hp--; this.invuln = 1.6;
            Sound.play('hit', { vol: 0.8 }); Game.shake(0.3, 10); Particles.boom(o.x, o.y + 20, 0.5);
            if (this.hp <= 0) Game.gameOver();
        },

        ///////////////////////////////////////////////
        ///////////////// END HITBOX //////////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        /////////////////// UPDATE ////////////////////
        ///////////////////////////////////////////////
        update(dt, speed, player) {
            this.t += dt;
            if (this.invuln > 0) this.invuln -= dt;
            if (this.hintT > 0) this.hintT -= dt;
            const dx = speed * dt;

            if (this.phase === 'takeoff') {
                const p = Math.min(1, this.t / 1.0), e = ease(p);
                this.x = this.startX + (PLANE_X - this.startX) * e;
                this.y = this.startY + (FLY_Y - this.startY) * e; this.vy = -240 * (1 - p);
                if (p >= 1) { this.phase = 'fly'; this.t = 0; this.left = this.maxLeft = Power.planeDur(); this.gapLeft = speed * 0.9; }
            } else if (this.phase === 'fly') {
                let ay = this.thrust ? -1750 : 1050;
                if (this.dive) ay += 1500;
                this.vy = Math.max(-400, Math.min(480, this.vy + ay * dt));
                this.y += this.vy * dt;
                if (this.y < CEIL) { this.y = CEIL; if (this.vy < 0) this.vy = 0; }
                if (this.y > FLOOR) { this.y = FLOOR; if (this.vy > 0) this.vy = 0; }
                this.left -= dt;
                this.gapLeft -= dx;
                if (this.gapLeft <= 0 && this.left > 2.2) this.spawn(speed);
                if (this.left <= 0) { this.phase = 'land'; this.t = 0; this.startY = this.y; this.startX = this.x; this.invuln = Math.max(this.invuln, 2); }
            } else if (this.phase === 'land') {
                const p = Math.min(1, this.t / 1.4), e = ease(p);
                this.y = this.startY + (G() - 40 - this.startY) * e; this.vy = 200 * (1 - p);
                this.x = this.startX + (player.x - this.startX) * e;
                if (p >= 1) { this.finish(player, true); return; }
            }

            // gerakkan rintangan & koin langit
            for (let i = this.obs.length - 1; i >= 0; i--) {
                const o = this.obs[i]; o.t += dt; o.x -= dx + o.vx * dt;
                if (o.d.bob && o.ls !== 'warn') o.y = o.y0 + Math.sin(o.t * 2.4) * o.d.bob;   // drone diam saat akan menembak
                if (o.x < -200) this.obs.splice(i, 1);
            }
            for (let i = this.coins.length - 1; i >= 0; i--) {
                const c = this.coins[i]; c.t += dt; c.x -= dx;
                if (c.x < -60) this.coins.splice(i, 1);
            }
            if (Obstacles.comboT > 0) { Obstacles.comboT -= dt; if (Obstacles.comboT <= 0) Obstacles.combo = 0; }

            const hb = this.hitbox();
            if (Power.magnetT > 0) {
                const px = this.x, py = this.y, R = CONFIG.MAGNET_RADIUS;
                for (const c of this.coins) {
                    const ddx = px - c.x, ddy = py - c.y, d = Math.sqrt(ddx * ddx + ddy * ddy);
                    if (d < R && d > 1) { const pull = (1 - d / R) * 1300 + 350; c.x += ddx / d * pull * dt; c.y += ddy / d * pull * dt; }
                }
            }
            // koin
            for (let i = this.coins.length - 1; i >= 0; i--) {
                const c = this.coins[i];
                const nx = Math.max(hb.x - 14, Math.min(c.x, hb.x + hb.w + 14)), ny = Math.max(hb.y - 14, Math.min(c.y, hb.y + hb.h + 14));
                if ((c.x - nx) * (c.x - nx) + (c.y - ny) * (c.y - ny) <= 22 * 22) {
                    this.coins.splice(i, 1);
                    Sound.play('coin', { rate: 1 + 0.06 * Math.min(Obstacles.combo, 8) });
                    Obstacles.combo++; Obstacles.comboT = 0.9;
                    Particles.spark(c.x, c.y); Particles.popup(c.x, c.y - 22, '+1');
                    if (Obstacles.onCoin) Obstacles.onCoin(c);
                }
            }
            // Drone menembakkan peluru laser satu per satu (rentetan 3 tembakan), tiap tembakan dibidik ke ketinggian pesawat
            if (this.phase === 'fly' && Game.state === 'RUNNING') {
                for (const o of this.obs) {
                    if (o.type !== 'drone') continue;
                    o.ls = o.ls || 'idle';
                    o.lt = (o.lt || 0) + dt;
                    const inRange = o.x < CONFIG.W - 120 && o.x > this.x + 280;
                    if (o.ls === 'idle') {
                        if (inRange) { o.ls = 'warn'; o.lt = 0; o.shots = 0; }
                    } else if (o.ls === 'warn') {                                       // moncong menyala sebelum menembak
                        if (o.x <= this.x + 220) { o.ls = 'cool'; o.lt = 0; }
                        else if (o.lt >= SHOT_WARN) {
                            const bx = o.x - 30, by = o.y + 6, tt = Math.max(0.3, (bx - this.x) / (BOLT_SPEED + speed));   // waktu tempuh ke pesawat
                            this.bolts.push({ x: bx, y: by, vy: (this.y - by) / tt, t: 0 });                                   // membidik posisi pesawat saat ini
                            Sound.play('throw', { vol: 0.5, rate: 1.9 });
                            o.shots++; o.ls = o.shots >= SHOTS ? 'cool' : 'wait'; o.lt = 0;
                        }
                    } else if (o.ls === 'wait') {
                        if (o.lt >= SHOT_GAP - SHOT_WARN) { o.ls = 'warn'; o.lt = 0; }
                    } else if (o.ls === 'cool') {
                        if (o.lt >= BURST_COOL) o.ls = 'idle';
                    }
                }
            }
            // gerakkan peluru laser & cek tabrakan dengan pesawat
            for (let i = this.bolts.length - 1; i >= 0; i--) {
                const q = this.bolts[i]; q.t += dt; q.x -= BOLT_SPEED * dt + dx; q.y += q.vy * dt;
                if (q.x < -60 || q.y < -40 || q.y > CONFIG.H + 40) { this.bolts.splice(i, 1); continue; }
                if (this.phase === 'fly' && this.invuln <= 0 && Game.state === 'RUNNING' &&
                    hb.x < q.x + 4 && hb.x + hb.w > q.x - 34 && hb.y < q.y + 6 && hb.y + hb.h > q.y - 6) {
                    this.bolts.splice(i, 1); Particles.spark(q.x, q.y); this.hit({ x: this.x, y: q.y });
                }
            }
            // tabrakan (hanya saat terbang & tidak kebal)
            if (this.phase === 'fly' && this.invuln <= 0 && Game.state === 'RUNNING') {
                for (const o of this.obs) {
                    const r = this.obsRect(o);
                    if (hb.x < r.x + r.w && hb.x + hb.w > r.x && hb.y < r.y + r.h && hb.y + hb.h > r.y) { this.hit(o); break; }
                }
            }
            // jejak asap tipis di belakang pesawat
            this.trailT -= dt;
            if (this.trailT <= 0) { this.trailT = 0.09; Particles.dust(this.x - 100, this.y + 8, { vx: -40, vy: -6, scale: 0.35, frames: [0, 1, 2], life: 0.4, alpha: 0.45 }); }
        },

        ///////////////////////////////////////////////
        ///////////////// END UPDATE //////////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        //////////////////// DRAW /////////////////////
        ///////////////////////////////////////////////
        draw(ctx) {
            // rintangan & koin langit
            for (const o of this.obs) {
                let name;
                if (o.type === 'cloud') name = 'cloud_' + (Math.floor(o.t * 1.5) % 3 === 0 ? 1 : 0);      // sesekali menyambar
                else if (o.type === 'eagle') name = 'eagle_' + (Math.floor(o.t / 0.14) % 2);
                else name = 'drone_' + (Math.floor(o.t / 0.3) % 2);
                Sprites.draw(ctx, name, o.x, o.y);
                if (o.type === 'drone') this.drawLaser(ctx, o);
            }
            for (const c of this.coins) Sprites.draw(ctx, 'coin_' + (Math.floor(c.t * 9) % 4), c.x, c.y + Math.sin(c.t * 4) * 3);
            this.drawBolts(ctx);

            // bayangan di jalan
            const alt = Math.max(0, G() - this.y), k = Math.max(0.25, 1 - alt / 520);
            ctx.save(); ctx.fillStyle = 'rgba(0,0,0,' + (0.28 * k).toFixed(3) + ')';
            ctx.beginPath(); ctx.ellipse(this.x, G() + 4, 90 * k, 10 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

            // pesawat
            const blink = this.invuln > 0 && Math.floor(this.invuln * 14) % 2 === 0;
            const climbing = this.vy < -140;
            const name = Chars.spr(climbing ? 'plane_tilt' : 'plane_' + (Math.floor(this.t / 0.06) % 2));
            Sprites.draw(ctx, name, this.x, this.y, { rot: Math.max(-0.30, Math.min(0.30, this.vy / 1500)), alpha: blink ? 0.4 : 1 });
            if (Power.shield) {
                const t = performance.now() / 1000;
                ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(190,235,255,' + (0.7 + 0.2 * Math.sin(t * 6)).toFixed(3) + ')';
                ctx.fillStyle = 'rgba(120,200,255,.18)'; ctx.beginPath(); ctx.ellipse(this.x, this.y, 138, 78, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
            }
        },

        // Menggambar kilatan di moncong drone saat akan menembak
        drawLaser(ctx, o) {
            if (o.ls !== 'warn') return;
            const p = Math.min(1, o.lt / SHOT_WARN), mx = o.x - 28, my = o.y + 6, r = 6 + 14 * p;
            ctx.save();
            const g = ctx.createRadialGradient(mx, my, 0, mx, my, r);
            g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.4, 'rgba(255,90,90,.8)'); g.addColorStop(1, 'rgba(255,40,40,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        },

        // Menggambar peluru laser (batang merah dengan inti putih dan ekor)
        drawBolts(ctx) {
            for (const q of this.bolts) {
                ctx.save();
                ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(-q.vy, BOLT_SPEED));      // peluru menghadap arah geraknya
                const g = ctx.createLinearGradient(-34, 0, 4, 0);
                g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(0.7, 'rgba(255,70,70,.9)'); g.addColorStop(1, 'rgba(255,255,255,1)');
                ctx.fillStyle = g; ctx.fillRect(-34, -4, 38, 8);
                ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(-10, -1.5, 14, 3);
                const h = ctx.createRadialGradient(0, 0, 0, 0, 0, 14);
                h.addColorStop(0, 'rgba(255,120,120,.6)'); h.addColorStop(1, 'rgba(255,40,40,0)');
                ctx.fillStyle = h; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        },

        drawDebug(ctx) {
            ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = '#3bd1ff';
            const h = this.hitbox(); ctx.strokeRect(h.x, h.y, h.w, h.h);
            ctx.strokeStyle = '#ff3b3b';
            for (const o of this.obs) { const r = this.obsRect(o); ctx.strokeRect(r.x, r.y, r.w, r.h); }
            ctx.restore();
        },
    };
    return P;
})();

        ///////////////////////////////////////////////
        ////////////////// END DRAW ///////////////////
        ///////////////////////////////////////////////
