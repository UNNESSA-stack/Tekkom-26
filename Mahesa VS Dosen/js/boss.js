///////////////////////////////////////////////
/////////////////// BOSS.JS ///////////////////
///////////////////////////////////////////////
// boss.js - SPRINT 4: "Dosen Killer Encounter"
//
// Muncul setiap kelipatan CONFIG.BOSS_EVERY (1000 m). Urutan fase:
//   warning (3.2 dtk)  sirine + layar meredup + peringatan
//   enter   (1.2 dtk)  dosen masuk dari kanan, kamera zoom-in 120%
//   fight              dosen melempar "Tugas Dadakan" (bawah -> LOMPAT) dan
//                      "Berkas Revisi" (atas -> SLIDE). Kumpulkan FLASHDISK SKRIPSI di jalur:
//                      otomatis dilempar balik ke dosen (counter attack). 5 HP.
//   defeat  (2.4 dtk)  dosen kalah, kabur; koin bonus; musik & kamera kembali normal
// Kecepatan lari dikunci stabil (CONFIG.BOSS_SPEED) selama pertarungan.
const Boss = (function () {
    const G = () => CONFIG.GROUND_Y;
    const ease = p => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
    const BOSS_X = 960;

    const B = {
        nextAt: CONFIG.BOSS_EVERY, encounter: 0,
        active: false, phase: '', t: 0,
        hp: 5, maxHp: 5, x: 1500, flash: 0, animT: 0,
        zoomK: 0, dimK: 0,                 // 0..1 -> dipakai main.js untuk zoom kamera & redup latar
        projs: [], disks: [], thrown: [],
        throwT: 0, pending: null, releaseT: 0, queue: null, lastKinds: [],
        diskT: 0, fleeing: false, boomT: 0, hurtFlash: 0, lastHitObj: null,
        cfg: null,

        /**
         * Kesulitan naik bertahap tiap kali bertemu (encounter 1, 2, 3, ...):
         *  HP +1 (maks 8), lemparan makin sering & makin cepat, lemparan beruntun makin sering (3x mulai ke-4),
         *  flashdisk makin sering di udara (butuh lompat), dosen mulai bergoyang (ke-3+), kecepatan lari naik pelan, hadiah naik.
         */
        diff(e) {
            e = e || this.encounter || 1;
            return {
                hp: CONFIG.BOSS_HP + Math.min(5, e - 1),                          // nyawa +1 tiap pertemuan (maks 10)
                interval: Math.max(0.8, 1.7 - 0.15 * (e - 1)),                    // jeda lemparan makin pendek
                projExtra: Math.min(200, 30 * (e - 1)),                           // proyektil makin cepat
                burstP: e >= 2 ? Math.min(0.65, 0.25 + 0.1 * (e - 2)) : 0,        // lemparan beruntun makin sering
                triple: e >= 3,
                highDisk: Math.min(0.75, 0.4 + 0.07 * (e - 1)),                   // flashdisk makin sering di udara
                sway: e >= 2 ? Math.min(70, 20 * (e - 1)) : 0,                    // dosen bergoyang
                reward: CONFIG.BOSS_REWARD + 10 * (e - 1),
                speed: Math.min(780, CONFIG.BOSS_SPEED + 30 * (e - 1)),           // kecepatan lari naik (dulu terkunci di batas)
            };
        },
        speedLock() { return (this.cfg || this.diff(1)).speed; },

        reset() {
            this.nextAt = CONFIG.BOSS_EVERY; this.encounter = 0; this.active = false; this.phase = ''; this.cfg = null;
            this.projs.length = 0; this.disks.length = 0; this.thrown.length = 0;
            this.zoomK = 0; this.dimK = 0; this.flash = 0; this.pending = null; this.queue = null; this.fleeing = false;
        },

        ///////////////////////////////////////////////
        /////////////// MULAI / SELESAI ///////////////
        ///////////////////////////////////////////////
        canStart(player) {
            return Game.state === 'RUNNING' && Game.score >= this.nextAt && !Plane.active && !player.dead &&
                          !Obstacles.list.some(o => o.kind === 'ramp');
        },

        start() {
            this.active = true; this.phase = 'warning'; this.t = 0; this.encounter++;
            this.cfg = this.diff(); this.maxHp = this.hp = this.cfg.hp;
            this.x = 1500; this.flash = 0; this.fleeing = false; this.boomT = 0;
            this.projs.length = 0; this.disks.length = 0; this.thrown.length = 0; this.pending = null; this.queue = null;
            this.throwT = 1.3; this.diskT = 1.0; this.lastKinds = [];
            Obstacles.enabled = false;
            Sound.music('boss'); Sound.loop('warning', 0.7);
        },

        finish() {
            this.active = false; this.phase = ''; this.zoomK = 0; this.dimK = 0;
            this.projs.length = 0; this.disks.length = 0; this.thrown.length = 0;
            Obstacles.enabled = true; Obstacles.gapLeft = Game.speed * 1.8;
            // jeda ke boss berikutnya = BOSS_GAP_SECONDS detik berlari (bukan meter tetap) -> tempo pas walau makin cepat
            const mps = Game.speedAt(Game.score) / CONFIG.METER_PX;
            this.nextAt = Game.score + Math.max(CONFIG.BOSS_EVERY, mps * CONFIG.BOSS_GAP_SECONDS);
            Plane.nextAt = Math.max(Plane.nextAt, Game.score + mps * 35);       // pesawat juga diberi jeda setelah boss
        },

        ///////////////////////////////////////////////
        ///////////// END MULAI / SELESAI /////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        ////////////////// LEMPARAN ///////////////////
        ///////////////////////////////////////////////
        _interval() {
            return this.cfg.interval * (0.55 + 0.45 * this.hp / this.maxHp);        // makin sekarat, makin cepat
        },
        _pickKind() {
            let k = Obstacles.rand() < 0.5 ? 'low' : 'high';
            const L = this.lastKinds;
            if (L.length >= 2 && L[L.length - 1] === k && L[L.length - 2] === k) k = k === 'low' ? 'high' : 'low';
            return k;
        },
        _diskArrival(px, speed) {            // detik sampai flashdisk terdekat melewati pemain
            const d = this.disks[0]; return d ? (d.x - px) / speed : 99;
        },
        _spawnProj(kind, speed) {
            const p = { kind, x: this.x - 40, vx: speed + this._pv(kind), t: 0, rot: 0 };
            this.projs.push(p); this.lastKinds.push(kind); if (this.lastKinds.length > 4) this.lastKinds.shift();
            Sound.play('throw');
        },
        _pv(kind) { return (kind === 'low' ? 250 : 300) + this.cfg.projExtra; },   // kecepatan tambahan proyektil
        projRect(p) {
            return p.kind === 'low' ? { x: p.x - 30, y: G() - 58, w: 60, h: 58 }
                                                            : { x: p.x - 34, y: G() - 136, w: 68, h: 64 };   // bawah di 72 px: harus Slide (atau lompat tinggi)
        },

        ///////////////////////////////////////////////
        //////////////// END LEMPARAN /////////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        ///////// FLASHDISK & COUNTER ATTACK //////////
        ///////////////////////////////////////////////
        _spawnDisk() {
            const high = Obstacles.rand() < this.cfg.highDisk;
            this.disks.push({ x: 1130, y: G() - (high ? 170 : 72), t: 0 });
        },
        hurt() {
            if (this.phase !== 'fight') return;
            this.hp--; this.flash = 0.4;
            Sound.play('boss_hit'); Game.shake(0.25, 10);
            Particles.boom(this.x - 10, G() - 40, 0.55); Particles.spark(this.x - 20, G() - 110);
            Particles.popup(this.x - 10, G() - 190, '-1');
            if (this.hp <= 0) this._defeat();
        },
        _defeat() {
            this.phase = 'defeat'; this.t = 0; this.boomT = 0; this.pending = null; this.queue = null;
            this.projs.forEach(p => Particles.boom(p.x, G() - (p.kind === 'low' ? 0 : 100), 0.5));
            this.projs.length = 0; this.disks.length = 0;
            Sound.music('normal'); Sound.play('powerup');
            Game.coins += this.cfg.reward; Game.coinPulse = 0.5; Missions.event('boss', 1);
            Game.banner('PROF. DAMAR KALAH!  +' + this.cfg.reward + ' KOIN', '#7dff6a');
            Particles.popup(this.x, G() - 200, '+' + this.cfg.reward);
        },

        ///////////////////////////////////////////////
        /////// END FLASHDISK & COUNTER ATTACK ////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        /////////////////// UPDATE ////////////////////
        ///////////////////////////////////////////////
        update(dt, speed, player) {
            if (!this.active) { if (this.canStart(player)) this.start(); return; }
            this.t += dt; this.animT += dt;
            if (this.flash > 0) this.flash -= dt;

            if (this.phase === 'warning') {
                this.dimK = Math.min(0.6, this.t / 1.5 * 0.6);
                if (Game.shakeT < 0.05) Game.shake(0.12, 3);
                if (this.t >= 3.2) { Sound.stopLoop('warning'); this.phase = 'enter'; this.t = 0; }
            } else if (this.phase === 'enter') {
                const p = this.t / 1.2;
                this.x = 1500 + (BOSS_X - 1500) * ease(p); this.zoomK = ease(p); this.dimK = 0.6;
                if (Game.shakeT < 0.05) Game.shake(0.12, 4);
                if (p >= 1) { this.phase = 'fight'; this.t = 0; Game.banner('KUMPULKAN FLASHDISK!  PROF. DAMAR LV.' + this.encounter, '#ffd84a'); }
            } else if (this.phase === 'fight') {
                if (this.cfg.sway) this.x = BOSS_X + Math.sin(this.t * 1.5) * this.cfg.sway;
                this._fight(dt, speed, player);
            } else if (this.phase === 'defeat') {
                this.boomT -= dt;
                if (this.t < 0.9 && this.boomT <= 0) { this.boomT = 0.3; Particles.boom(this.x + (Math.random() - 0.5) * 60, G() - 20 - Math.random() * 90, 0.7); Game.shake(0.2, 8); Sound.play('boss_hit', { vol: 0.6 }); }
                if (this.t > 0.9) { this.fleeing = true; this.x += 650 * dt; }
                const k = Math.max(0, 1 - (this.t - 0.4) / 1.4);
                this.zoomK = k; this.dimK = 0.6 * k;
                if (this.t >= 2.4) this.finish();
            }

            // proyektil & lemparan balik bergerak di semua fase
            for (let i = this.projs.length - 1; i >= 0; i--) {
                const p = this.projs[i]; p.t += dt; p.x -= p.vx * dt; p.rot += (p.kind === 'low' ? -9 : 12) * dt;
                if (p.x < -160) this.projs.splice(i, 1);
            }
            for (let i = this.thrown.length - 1; i >= 0; i--) {
                const th = this.thrown[i]; th.t += dt;
                const k = Math.min(1, th.t / th.dur);
                th.x = th.sx + (this.x - 30 - th.sx) * k; th.y = th.sy + (G() - 90 - th.sy) * k - Math.sin(Math.PI * k) * 90; th.rot += 16 * dt;
                if (k >= 1) { this.thrown.splice(i, 1); this.hurt(); }
            }
        },

        _fight(dt, speed, player) {
        ///////////////////////////////////////////////
        ///////////////// END UPDATE //////////////////
        ///////////////////////////////////////////////

            ///////////////////////////////////////////////
            /////////// FLASHDISK DI JALUR LARI ///////////
            ///////////////////////////////////////////////
            for (let i = this.disks.length - 1; i >= 0; i--) {
                const d = this.disks[i]; d.t += dt; d.x -= speed * dt;
                if (Power.magnetT > 0) {                                       // magnet menarik flashdisk juga
                    const b = player.hitbox(), px = b.x + b.w / 2, py = b.y + b.h / 2, dx = px - d.x, dy = py - d.y, dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < CONFIG.MAGNET_RADIUS && dist > 1) { const pull = (1 - dist / CONFIG.MAGNET_RADIUS) * 1300 + 350; d.x += dx / dist * pull * dt; d.y += dy / dist * pull * dt; }
                }
                const r = player.hitbox(), pad = 14;
                const nx = Math.max(r.x - pad, Math.min(d.x, r.x + r.w + pad)), ny = Math.max(r.y - pad, Math.min(d.y, r.y + r.h + pad));
                if ((d.x - nx) * (d.x - nx) + (d.y - ny) * (d.y - ny) <= 30 * 30) {
                    this.disks.splice(i, 1);
                    this.thrown.push({ sx: player.x + 10, sy: player.y - 60, x: player.x, y: player.y - 60, t: 0, dur: 0.5, rot: 0 });
                    Sound.play('catch'); Sound.play('throw', { rate: 1.2 });
                    Particles.spark(d.x, d.y); Particles.popup(d.x, d.y - 36, 'COUNTER!');
                    this.diskT = 2.6;
                } else if (d.x < -60) { this.disks.splice(i, 1); this.diskT = 0.7; }
            }
            if (!this.disks.length && !this.thrown.length) {
                this.diskT -= dt;
                if (this.diskT <= 0 && this.hp > 0) this._spawnDisk();
            }

            ///////////////////////////////////////////////
            ///////// END FLASHDISK DI JALUR LARI /////////
            ///////////////////////////////////////////////

            ///////////////////////////////////////////////
            /////////////// SERANGAN DOSEN ////////////////
            ///////////////////////////////////////////////
            if (this.pending) {
                this.pending.t -= dt;
                if (this.pending.t <= 0) { this._spawnProj(this.pending.kind, speed); this.pending = null; this.releaseT = 0.28; }
            } else if (this.releaseT > 0) this.releaseT -= dt;
            this.throwT -= dt;
            if (!this.pending && this.throwT <= 0) {
                const fromQueue = !!(this.queue && this.queue.length);
                const kind = fromQueue ? this.queue.shift() : this._pickKind();
                const arrive = 0.22 + (this.x - 40 - player.x) / (speed + this._pv(kind));
                if (Math.abs(arrive - this._diskArrival(player.x, speed)) < 0.7) { if (fromQueue) this.queue.unshift(kind); this.throwT = 0.25; return; }   // jangan bentrok dengan flashdisk
                this.pending = { kind, t: 0.22 };
                const gap = Math.max(0.8, 0.95 - 0.03 * (this.encounter - 1));
                if (this.queue && this.queue.length) this.throwT = gap;                              // lanjutan lemparan beruntun
                else if (!fromQueue && Obstacles.rand() < this.cfg.burstP) {                                       // lemparan beruntun selang-seling
                    const o2 = kind === 'low' ? 'high' : 'low';
                    this.queue = this.cfg.triple && Obstacles.rand() < 0.5 ? [o2, kind] : [o2];
                    this.throwT = gap;
                } else this.throwT = this._interval();
            }
        },

            ///////////////////////////////////////////////
            ///////////// END SERANGAN DOSEN //////////////
            ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        ////////// TABRAKAN DENGAN PROYEKTIL //////////
        ///////////////////////////////////////////////
        collides(player) {
            if (this.phase !== 'fight' || player.dead || player.invuln > 0) return false;
            const b = player.hitbox();
            for (const p of this.projs) {
                const r = this.projRect(p);
                if (b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y) { this.lastHitObj = p; return true; }
            }
            return false;
        },
        destroy(p) {
            const i = this.projs.indexOf(p); if (i >= 0) this.projs.splice(i, 1);
            Particles.boom(p.x, G() - (p.kind === 'low' ? 0 : 100), 0.5);
        },

        ///////////////////////////////////////////////
        //////// END TABRAKAN DENGAN PROYEKTIL ////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        //////////////////// DRAW /////////////////////
        ///////////////////////////////////////////////
        draw(ctx) {
            if (!this.active) return;
            // flashdisk di jalur
            for (const d of this.disks) {
                const y = d.y + Math.sin(d.t * 4) * 6;
                const gr = ctx.createRadialGradient(d.x, y, 4, d.x, y, 44);
                gr.addColorStop(0, 'rgba(120,220,255,.6)'); gr.addColorStop(1, 'rgba(120,220,255,0)');
                ctx.save(); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(d.x, y, 44, 0, Math.PI * 2); ctx.fill(); ctx.restore();
                Sprites.draw(ctx, 'item_flashdisk', d.x, y, { rot: Math.sin(d.t * 3) * 0.2 });
            }
            for (const th of this.thrown) Sprites.draw(ctx, 'item_flashdisk', th.x, th.y, { rot: th.rot, s: 1.1 });

            if (this.phase !== 'warning') this._drawBoss(ctx);

            // proyektil
            for (const p of this.projs) {
                if (p.kind === 'low') Sprites.draw(ctx, 'proj_tugas', p.x, G() - 32, { s: 1.7, rot: p.rot });
                else Sprites.draw(ctx, 'proj_berkas', p.x, G() - 104, { s: 1.45, rot: p.rot });
            }
        },

        _drawBoss(ctx) {
            const g = G();
            ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)';
            ctx.beginPath(); ctx.ellipse(this.x, g + 3, 62, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
            let name = 'damar_walk_' + (Math.floor(this.animT / 0.16) % 2);
            if (this.phase === 'fight') {
                if (this.pending) name = 'damar_throw_0'; else if (this.releaseT > 0) name = 'damar_throw_1';
                else name = 'damar_walk_' + (Math.floor(this.animT / 0.3) % 2);
            }
            let x = this.x, a = 1;
            if (this.flash > 0 && Math.floor(this.flash * 20) % 2 === 0) a = 0.4;
            if (this.phase === 'defeat' && !this.fleeing) x += (Math.random() - 0.5) * 8;
            Sprites.draw(ctx, name, x, g, { flip: !this.fleeing, alpha: a });
        },
    };
    return B;
})();

        ///////////////////////////////////////////////
        ////////////////// END DRAW ///////////////////
        ///////////////////////////////////////////////
