///////////////////////////////////////////////
///////////////// POWERUP.JS //////////////////
///////////////////////////////////////////////
// powerup.js - SPRINT 3: Helm (perisai), Kopi (magnet), Kunci -> Shuttle UNNES
//
//  Helm Cadangan : menyerap 1x tabrakan (gelembung biru di sekitar karakter)
//  Kopi/Boba     : magnet koin selama CONFIG.MAGNET_TIME detik
//  Kunci Shuttle : disimpan di inventori; tekan Q / Shift (atau ikon kunci) untuk
//                  memanggil Shuttle UNNES. Shuttle = nyawa cadangan selama
//                  CONFIG.SHUTTLE_TIME detik; kalau menabrak, shuttle rusak tapi pemain selamat.
// Level power-up (Store.data.powerLevels) akan dipakai SHOP di Sprint 4 untuk memperpanjang durasi.
const Power = {
    shield: false,
    magnetT: 0, magnetMax: 1,
    hasKey: false,
    gunT: 0, gunMax: 1,       // Pulpen Laser (Sprint 5)
    shuttleT: 0, shuttleMax: 1, shuttleHp: 0,
    debris: [],        // puing shuttle yang rusak
    nextAt: { kopi: 0, helm: 0, key: 0 },

    reset() {
        this.shield = false; this.magnetT = 0; this.gunT = 0; this.hasKey = false; this.shuttleT = 0; this.shuttleHp = 0; this.debris.length = 0;
        this.nextAt = Object.assign({}, CONFIG.POWER_FIRST);
    },

    // durasi dengan bonus per level (+1.5 detik tiap level di atas 1)
    magnetDur() { return CONFIG.MAGNET_TIME + 1.5 * ((Store.data.powerLevels.magnet || 1) - 1); },
    planeDur() { return CONFIG.PLANE_TIME + 1.5 * ((Store.data.powerLevels.plane || 1) - 1); },
    gunDur() { return CONFIG.GUN_TIME + 1.5 * ((Store.data.powerLevels.gun || 1) - 1); },
    shuttleDur() { return CONFIG.SHUTTLE_TIME + 1.5 * ((Store.data.powerLevels.shuttle || 1) - 1); },

    // Item mana yang waktunya muncul? (dipanggil spawner). Mengembalikan 'kopi' | 'helm' | 'key' | null
    due(score) {
        const p = Game.player, rnd = Obstacles.rand;
        const ok = {
            kopi: this.magnetT <= 0,
            helm: !this.shield,
            key: !this.hasKey && !(p && p.shuttle),
            gun: this.gunT <= 0,
        };
        for (const type of ['kopi', 'helm', 'key', 'gun']) {
            if (score >= this.nextAt[type]) {
                const [a, b] = CONFIG.POWER_EVERY[type];
                this.nextAt[type] = score + a + rnd() * (b - a);
                if (ok[type]) return type;
            }
        }
        return null;
    },

    collect(type, x, y) {
        Sound.play('powerup'); Missions.event('powers', 1);
        Particles.spark(x, y); Particles.spark(x + 14, y - 10);
        if (type === 'helm') { this.shield = true; Particles.popup(x, y - 30, 'PERISAI!'); }
        else if (type === 'kopi') { this.magnetMax = this.magnetT = this.magnetDur(); Particles.popup(x, y - 30, 'MAGNET!'); }
        else if (type === 'key') { this.hasKey = true; Particles.popup(x, y - 30, 'KUNCI SHUTTLE!'); }
        else if (type === 'gun') { this.gunMax = this.gunT = this.gunDur(); Gun.cd = 0.1; Particles.popup(x, y - 30, 'PULPEN LASER!'); Game.banner('PULPEN LASER! TEMBAK OTOMATIS', '#c8a0ff'); }
    },

    // Panggil Shuttle UNNES (tombol Q / Shift / ikon kunci)
    summon(player) {
        if (!this.hasKey || player.shuttle || player.dead || Plane.active) return;
        this.hasKey = false; Missions.event('shuttles', 1);
        player.shuttle = true; player.shuttleIn = 0; player.shuttleAnim = 0;
        if (player.state === 'SLIDE') player.state = 'RUN';
        this.shuttleMax = this.shuttleT = this.shuttleDur(); this.shuttleHp = CONFIG.SHUTTLE_HP;
        Sound.play('powerup'); Sound.loop('shuttle', 0.22);
        Game.banner('SHUTTLE UNNES!', '#ffd84a');
    },

    // Shuttle habis waktu / selesai
    endShuttle(player) {
        player.shuttle = false; this.shuttleT = 0; player.invuln = Math.max(player.invuln, 0.6);
        Sound.stopLoop('shuttle');
        Particles.dust(player.x, CONFIG.GROUND_Y, { vx: -60, scale: 1, frames: [0, 1, 2, 3], life: 0.45 });
    },

    /**
     * Tabrakan! Return true kalau diserap (shuttle / perisai) -> game lanjut. false -> game over.
     */
    onHit(player) {
        const inv = CONFIG.SHIELD_INVULN;
        if (player.shuttle) {
            this.shuttleHp--;
            if (this.shuttleHp > 0) {                   // tabrakan pertama: shuttle rusak ringan & berasap, masih bisa jalan
                player.invuln = inv + 0.4; Sound.play('hit', { vol: 0.7 });
                Particles.boom(player.x + 30, CONFIG.GROUND_Y + 4, 0.7); Particles.popup(player.x, player.y - 150, this.shuttleHp <= 1 ? 'HAMPIR HANCUR!' : 'SHUTTLE RUSAK!');
                Game.shake(0.25, 8);
                return true;
            }
            player.shuttle = false; this.shuttleT = 0; player.invuln = inv + 0.3;   // tabrakan kedua: shuttle hancur, pemain selamat
            Sound.stopLoop('shuttle'); Sound.play('hit', { vol: 0.8 });
            Particles.boom(player.x + 20, CONFIG.GROUND_Y + 4, 0.9);
            this.debris.push({ x: player.x, y: CONFIG.GROUND_Y, t: 0, vx: -60 });
            Game.shake(0.3, 10);
            return true;
        }
        if (this.shield) {                            // perisai pecah
            this.shield = false; player.invuln = inv;
            Sound.play('hit', { vol: 0.5 }); Sound.play('catch', { vol: 0.6, rate: 0.7 });
            Particles.spark(player.x, player.y - 60); Particles.spark(player.x + 20, player.y - 80);
            Particles.popup(player.x, player.y - 110, 'PERISAI PECAH!');
            Game.shake(0.2, 6);
            return true;
        }
        return false;
    },

    update(dt, player) {
        if (this.magnetT > 0) this.magnetT = Math.max(0, this.magnetT - dt);
        if (this.gunT > 0) this.gunT = Math.max(0, this.gunT - dt);
        if (player.shuttle && !Plane.active) {
            this.shuttleT -= dt;
            if (this.shuttleT <= 0) this.endShuttle(player);
        }
        for (let i = this.debris.length - 1; i >= 0; i--) {
            const d = this.debris[i]; d.t += dt; d.x += (d.vx - Game.speed) * dt;
            if (d.t > 1.6) this.debris.splice(i, 1);
        }
    },

    draw(ctx) {
        for (const d of this.debris) {
            Sprites.draw(ctx, Chars.spr('shuttle_broken'), d.x, d.y, { alpha: 1 - Math.max(0, d.t - 1.0) / 0.6 });
            if (Math.random() < 0.25) Particles.dust(d.x + 60, d.y - 90, { vx: -10, vy: -50, scale: 0.5, frames: [1, 2, 3], life: 0.5, alpha: 0.6 });
        }
    },
};
