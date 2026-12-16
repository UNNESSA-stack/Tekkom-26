///////////////////////////////////////////////
////////////////// PLAYER.JS //////////////////
///////////////////////////////////////////////
// player.js - State machine karakter
//   Sprint 1 : RUN, AIR (+double jump), SLIDE, HURT
//   Sprint 3 : mode SHUTTLE (karakter naik Shuttle UNNES), kebal sementara, perisai
// Posisi (x, y) = TITIK KAKI karakter. y = GROUND_Y saat di tanah.
class Player {
    constructor() { this.x = CONFIG.PLAYER_X; this.reset(); }

    reset() {
        this.y = CONFIG.GROUND_Y;
        this.vy = 0;
        this.state = 'RUN';        // RUN | SLIDE | AIR | HURT
        this.onGround = true;
        this.jumpsLeft = 2;        // 2 = bisa lompat + double jump
        this.buffer = 0;           // jump buffer
        this.cutDone = false;
        this.jumpStartY = 0;
        this.jumpMinH = 0;
        this.slideHeld = false;
        this.slideQueued = false;  // slide ditekan di udara -> mulai saat mendarat
        this.slideT = 0;
        this.flipT = 0;            // 0 = tidak flip, 0..1 = progres putaran double jump
        this.landSquash = 0;
        this.animT = 0;
        this.runFrame = 0;
        this.dustT = 0;
        this.dead = false;
        this.invuln = 0;           // detik kebal (berkedip)
        this.shuttle = false;      // sedang naik Shuttle UNNES?
        this.shuttleIn = 1;        // 0..1 animasi shuttle masuk dari kiri
        this.shuttleAnim = 0;
    }

    ///////////////////////////////////////////////
    //////////////////// INPUT ////////////////////
    ///////////////////////////////////////////////
    jumpPress() {
        if (this.dead) return;
        if (this.onGround) this._jump(CONFIG.JUMP_V, false);
        else if (this.jumpsLeft > 0) this._jump(CONFIG.DOUBLE_JUMP_V, true);
        else this.buffer = CONFIG.JUMP_BUFFER;
    }

    /**
     * Lepas tombol saat masih naik -> lompatan dipendekkan, TAPI tidak boleh lebih rendah dari
     * JUMP_MIN_H. Jadi tap sekali sudah cukup tinggi; menahan tombol = lompatan penuh (lebih tinggi).
     */
    jumpRelease() {
        if (!this.onGround && this.vy < 0 && !this.cutDone) {
            const risen = this.jumpStartY - this.y;
            const need = Math.max(0, this.jumpMinH - risen);
            const vMin = need > 0 ? -Math.sqrt(2 * CONFIG.GRAVITY * need) : 0;   // kecepatan naik minimum agar puncak >= JUMP_MIN_H
            this.vy = Math.max(Math.min(this.vy * CONFIG.JUMP_CUT, vMin), this.vy);
            this.cutDone = true;
        }
    }

    slidePress() {
        if (this.dead) return;
        this.slideHeld = true;
        if (!this.onGround) {            // di udara: jatuh cepat, lalu slide begitu mendarat
            this.vy = Math.max(this.vy, CONFIG.FAST_FALL_V);
            this.slideQueued = true;
        } else this._startSlide();                            // shuttle juga bisa menunduk
    }

    slideRelease() { this.slideHeld = false; this.slideQueued = false; }

    kill() {
        this.dead = true; this.state = 'HURT'; this.slideHeld = false; this.slideQueued = false;
        this.flipT = 0; this.shuttle = false; this.invuln = 0;
    }

    ///////////////////////////////////////////////
    ////////////////// END INPUT //////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////// AKSI INTERNAL ////////////////
    ///////////////////////////////////////////////
    _jump(v, dbl) {
        if (this.state === 'SLIDE') this.state = 'RUN';
        const k = this.shuttle ? 1.08 : 1;               // shuttle melompat sedikit lebih tinggi (hitboxnya lebih besar)
        this.vy = v * k;
        this.onGround = false;
        this.state = 'AIR';
        this.jumpsLeft--;
        this.cutDone = false;
        this.buffer = 0;
        this.jumpStartY = this.y;
        this.jumpMinH = (dbl ? CONFIG.DOUBLE_MIN_H : CONFIG.JUMP_MIN_H) * k;
        if (dbl) {
            this.flipT = 0.0001;
            Sound.play('double_jump');
            Particles.dust(this.x, this.y - 50, { vx: -30, vy: 0, scale: 0.5, frames: [1, 2, 3], life: 0.3, alpha: 0.6 });
        } else {
            Sound.play('jump');
            Particles.jumpPuff(this.x, CONFIG.GROUND_Y);
        }
    }

    _startSlide() {
        this.state = 'SLIDE'; this.slideT = 0; this.dustT = 0;
        Sound.play('slide');
        Particles.jumpPuff(this.x - 20, CONFIG.GROUND_Y);
    }

    _land() {
        this.y = CONFIG.GROUND_Y; this.vy = 0;
        this.onGround = true; this.jumpsLeft = 2; this.flipT = 0;
        if (this.dead) return;
        this.state = 'RUN';
        this.landSquash = 0.12;
        Sound.play('land');
        Particles.landPuff(this.x, CONFIG.GROUND_Y);
        if (this.slideQueued && this.slideHeld) { this.slideQueued = false; this._startSlide(); }
        else if (this.buffer > 0) { this.buffer = 0; this._jump(CONFIG.JUMP_V, false); }
    }

    ///////////////////////////////////////////////
    ////////////// END AKSI INTERNAL //////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    /////////////////// UPDATE ////////////////////
    ///////////////////////////////////////////////
    update(dt, speed) {
        if (this.buffer > 0) this.buffer -= dt;
        if (this.landSquash > 0) this.landSquash -= dt;
        if (this.invuln > 0) this.invuln -= dt;
        if (this.flipT > 0) { this.flipT += dt / CONFIG.FLIP_TIME; if (this.flipT >= 1) this.flipT = 0; }
        if (this.shuttle) {
            this.shuttleAnim += dt; if (this.shuttleIn < 1) this.shuttleIn = Math.min(1, this.shuttleIn + dt / 0.45);
            if (Power.shuttleHp < CONFIG.SHUTTLE_HP && Math.random() < dt * (Power.shuttleHp <= 1 ? 30 : 14))   // asap dari shuttle yang rusak
                Particles.dust(this.x + 95, this.y - (this.state === 'SLIDE' ? 70 : 120), { vx: -30, vy: -60, scale: 0.5, frames: [1, 2, 3], life: 0.5, alpha: 0.6 });
        }

        if (this.state === 'SLIDE') {
            this.slideT += dt;
            this.dustT -= dt;
            if (this.dustT <= 0 && speed > 80) {
                this.dustT = 0.09;
                Particles.dust(this.x - (this.shuttle ? 100 : 30), CONFIG.GROUND_Y, { vx: -30, scale: this.shuttle ? 0.7 : 0.45, frames: [0, 1, 2], life: 0.28, alpha: 0.6 });
                if (this.shuttle) Particles.spark(this.x - 96, CONFIG.GROUND_Y - 6);
            }
            if ((!this.slideHeld && this.slideT >= CONFIG.SLIDE_MIN) || this.slideT >= CONFIG.SLIDE_MAX) this.state = 'RUN';
        }

        if (!this.onGround) {
            const g = CONFIG.GRAVITY * (this.vy > 0 ? CONFIG.FALL_MULT : 1);
            this.vy = Math.min(this.vy + g * dt, CONFIG.MAX_FALL);
            this.y += this.vy * dt;
            if (this.y >= CONFIG.GROUND_Y) this._land();
        } else if (this.state === 'RUN' && !this.dead) {
            // animasi lari: makin cepat dunia, makin cepat langkahnya
            this.animT += dt;
            const interval = Math.min(0.16, Math.max(0.05, 0.12 * (CONFIG.V_BASE * CONFIG.FPS_REF) / Math.max(speed, 120)));
            if (this.animT >= interval) {
                this.animT -= interval;
                this.runFrame = (this.runFrame + 1) % 4;
                if ((this.runFrame === 0 || this.runFrame === 2) && speed > 100) {
                    Particles.dust(this.x - (this.shuttle ? 120 : 24), CONFIG.GROUND_Y, { vx: -20, scale: 0.5, frames: [0, 1], life: 0.3, alpha: 0.55 });
                }
            }
        }
    }

    ///////////////////////////////////////////////
    ///////////////// END UPDATE //////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    /////////////////// HITBOX ////////////////////
    ///////////////////////////////////////////////
    hitbox() {
        if (this.shuttle) {                                // hitbox shuttle jauh lebih kecil dari gambarnya (ramah)
            return this.state === 'SLIDE' ? { x: this.x - 42, y: this.y - 52, w: 84, h: 52 }
                                                                        : { x: this.x - 38, y: this.y - 84, w: 76, h: 84 };
        }
        const h = this.state === 'SLIDE' ? CONFIG.HIT_SLIDE : CONFIG.HIT_STAND;
        return { x: this.x - h.w / 2, y: this.y - h.h, w: h.w, h: h.h };
    }

    ///////////////////////////////////////////////
    ///////////////// END HITBOX //////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////////// DRAW /////////////////////
    ///////////////////////////////////////////////
    draw(ctx) {
        const gy = CONFIG.GROUND_Y, air = Math.max(0, gy - this.y);
        const k = 1 - Math.min(air, 300) / 340;
        const blink = this.invuln > 0 && Math.floor(this.invuln * 14) % 2 === 0;
        const alpha = blink ? 0.4 : 1;
        const t = performance.now() / 1000;

        // bayangan: mengecil & memudar saat melompat
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,' + (0.30 * k).toFixed(3) + ')';
        const sw = this.shuttle ? 120 : (this.state === 'SLIDE' ? 50 : 36);
        ctx.beginPath(); ctx.ellipse(this.x - (this.state === 'SLIDE' ? 6 : 0), gy + 3, sw * k, 9 * k, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        if (this.shuttle && !this.dead) {
            // Shuttle UNNES: masuk dari kiri, berkedip di 2 detik terakhir
            const e = 1 - Math.pow(1 - this.shuttleIn, 3);
            let a = alpha;
            if (Power.shuttleT > 0 && Power.shuttleT < 2 && Math.floor(Power.shuttleT * 6) % 2 === 0) a = 0.45;
            const name = Chars.spr('shuttle_' + (Math.floor(this.shuttleAnim / 0.1) % 2));   // ban tetap berputar walau rusak (dulu pakai sprite diam)
            // Slide di Shuttle = "rem tangan": hidung merunduk & sedikit turun + percikan rem. TIDAK ada skala (dulu digepengkan -> bug).
            const duck = this.state === 'SLIDE', k = duck ? Math.min(1, this.slideT / 0.12) : 0;
            const rot = duck ? 0.075 * k : Math.max(-0.08, Math.min(0.08, this.vy / 9000));
            Sprites.draw(ctx, name, this.x - (1 - e) * 320, this.y + 5 * k, { alpha: a, rot: rot, pivot: [-70, -6] });
            this._bubble(ctx, this.x, this.y - 70, 150, 98, t);
            return;
        }

        let name, o = { alpha };
        if (this.dead) name = 'hurt';
        else if (this.state === 'SLIDE') name = 'slide';
        else if (!this.onGround) {
            name = this.vy < 0 ? 'jump_up' : 'jump_down';
            if (this.flipT > 0) {
                name = 'jump_up';
                const e = 1 - Math.pow(1 - this.flipT, 2);       // ease-out
                o.rot = e * Math.PI * 2; o.pivot = [0, -58];
            }
        } else name = 'run_' + this.runFrame;

        if (this.landSquash > 0) { const s = this.landSquash / 0.12; o.sx = 1 + 0.10 * s; o.sy = 1 - 0.12 * s; }
        Sprites.draw(ctx, Chars.spr(name), this.x, this.y, o);
        if (!this.dead) this._bubble(ctx, this.x, this.y - (this.state === 'SLIDE' ? 38 : 62), 62, this.state === 'SLIDE' ? 50 : 78, t);
    }

    // Gelembung perisai (Helm Cadangan)
    _bubble(ctx, cx, cy, rx, ry, t) {
        if (!Power.shield) return;
        ctx.save();
        const g = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.3, cx, cy, Math.max(rx, ry));
        g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(1, 'rgba(120,200,255,' + (0.30 + 0.08 * Math.sin(t * 6)).toFixed(3) + ')');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(190,235,255,' + (0.75 + 0.2 * Math.sin(t * 6)).toFixed(3) + ')'; ctx.stroke();
        ctx.restore();
    }
}

    ///////////////////////////////////////////////
    ////////////////// END DRAW ///////////////////
    ///////////////////////////////////////////////
