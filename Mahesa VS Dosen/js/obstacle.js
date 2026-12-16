///////////////////////////////////////////////
///////////////// OBSTACLE.JS /////////////////
///////////////////////////////////////////////
// obstacle.js - Rintangan darat, koin, power-up (item), ramp pesawat, tabrakan
//
//  * Pola (pattern) acak berbobot; makin tinggi skor -> makin sulit (tier 0..3)
//  * Jarak antar pola dihitung dari KECEPATAN, panjang deretan rintangan dibatasi
//    fisika lompat TAP (airWindow) -> tidak ada pola mustahil, tap sekali cukup
//  * Hitbox lebih kecil dari gambar (toleransi 10-15% sesuai GDD)
//  * Sprint 3: item Helm/Kopi/Kunci, ramp pesawat tiap 1500 m, magnet koin
const Obstacles = (function () {
    const G = () => CONFIG.GROUND_Y;

    ///////////////////////////////////////////////
    ////////// DEFINISI RINTANGAN DARAT ///////////
    ///////////////////////////////////////////////
    // hit: pecahan lebar/tinggi gambar yang dihitung sebagai hitbox (selalu < 1 = toleransi)
    // variants: beberapa ukuran dari satu jenis (s = skala gambar). Kucing: kecil -> besar.
    const GROUND = {
        cone:    { sprites: ['obs_cone_0', 'obs_cone_1'],    hit: { w: 0.62, h: 0.84 }, tier: 0, small: true,  weight: 3 },
        box:     { sprites: ['obs_box_0'],                   hit: { w: 0.70, h: 0.80 }, tier: 0, small: true,  weight: 3 },
        cat:     { variants: [{ sprite: 'obs_cat_0', s: 0.78 }, { sprite: 'obs_cat_1', s: 0.62 }],   // dikecilkan: yang terbesar paling banyak
                              hit: { w: 0.58, h: 0.72 }, tier: 0, bob: true, weight: 3, sfx: 'meow' },
        barrier: { sprites: ['obs_barrier_0', 'obs_barrier_1'], hit: { w: 0.66, h: 0.80 }, tier: 0,            weight: 3 },
        crate:   { sprites: ['obs_crate_0'],                 hit: { w: 0.70, h: 0.82 }, tier: 1,               weight: 2 },
        monkey:  { anim: ['monkey_0', 'monkey_1'], animT: 0.45, hit: { w: 0.50, h: 0.74 }, tier: 1,            weight: 2, sfx: 'monkey' },
        runner:  { anim: ['monkey_1', 'monkey_2'], animT: 0.11, hit: { w: 0.55, h: 0.70 }, tier: 2, vx: 150, sfx: 'monkey' },   // monyet berlari ke arah pemain
    };
    const SMALL = ['cone', 'box', 'cat'];                 // untuk pasangan (muat dalam 1x lompat)
    const CHUNKY = ['cone', 'box', 'barrier', 'crate'];   // untuk kombinasi lebar (butuh double jump)

    const ITEM_SPRITE = { helm: 'item_helm_0', kopi: 'item_drink_1', key: 'item_key', gun: 'item_gun' };

    ///////////////////////////////////////////////
    //////// END DEFINISI RINTANGAN DARAT /////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    /////////////////// FISIKA ////////////////////
    ///////////////////////////////////////////////
    // Disimulasikan dari CONFIG dengan profil TAP (lepas tombol 0.06 dtk setelah menekan) -> pemain yang
    // cuma mengetuk tombol tetap bisa melewati semua pola. Menahan tombol memberi ruang lebih.
    function airWindow(hObs, dbl) {
        const dt = 1 / 480, g0 = CONFIG.GRAVITY, fm = CONFIG.FALL_MULT, rel = 0.06;
        let h = 0, v = -CONFIG.JUMP_V, t = 0, above = 0, used = false, cut = false, tj = 0, startH = 0, minH = CONFIG.JUMP_MIN_H;
        while (t < 4) {
            if (!cut && v > 0 && t - tj >= rel) {                       // "lepas tombol"
                const need = Math.max(0, minH - (h - startH));
                const vMin = need > 0 ? Math.sqrt(2 * g0 * need) : 0;
                v = Math.min(v, Math.max(v * CONFIG.JUMP_CUT, vMin)); cut = true;
            }
            const g = g0 * (v < 0 ? fm : 1);
            v -= g * dt; h += v * dt; t += dt;
            if (h >= hObs) above += dt;
            if (dbl && !used && v <= 0) { used = true; v = -CONFIG.DOUBLE_JUMP_V; cut = false; tj = t; startH = h; minH = CONFIG.DOUBLE_MIN_H; }
            if (h <= 0 && t > 0.05) break;
        }
        return above;
    }
    // panjang maksimum (px) deretan rintangan yang masih bisa dilompati pada kecepatan tertentu
    function maxSpan(speed, dbl) { return airWindow(90, dbl) * speed - CONFIG.HIT_STAND.w - 12; }

    const tierOf = score => {
        let t = 0; CONFIG.TIER_SCORES.forEach((s, i) => { if (score >= s) t = i; }); return t;
    };

    const O = {
        list: [], coins: [], items: [],
        rand: Math.random,        // bisa diganti (mis. seed tetap untuk pengujian)
        enabled: true,            // Sprint 4: dimatikan saat boss fight
        gapLeft: 0, lastKey: '', repeat: 0, pid: 0,
        combo: 0, comboT: 0,
        onCoin: null,             // diisi main.js
        lastHit: null, lastHitObj: null,
        tier: 0, powerType: null,
        maxSpan, airWindow,

        reset() {
            this.list.length = 0; this.coins.length = 0; this.items.length = 0;
            this.gapLeft = 1.4 * CONFIG.V_BASE * CONFIG.FPS_REF;   // jeda aman sebelum rintangan pertama
            this.lastKey = ''; this.repeat = 0; this.combo = 0; this.comboT = 0;
            this.lastHit = null; this.lastHitObj = null; this.tier = 0; this.powerType = null;
            this.enabled = true;
        },
        // Hapus semua (dipakai saat mulai mode pesawat)
        clearAll() { this.list.length = 0; this.coins.length = 0; this.items.length = 0; },

    ///////////////////////////////////////////////
    ///////////////// END FISIKA //////////////////
    ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        //////////////// PEMBUAT OBJEK ////////////////
        ///////////////////////////////////////////////
        _pick(arr) { return arr[Math.floor(this.rand() * arr.length)]; },

        mkGround(key, leftOff) {
            const def = GROUND[key];
            let sprite, s = 1;
            if (def.variants) { const v = this._pick(def.variants); sprite = v.sprite; s = v.s; }
            else sprite = def.sprites ? this._pick(def.sprites) : def.anim[0];
            const w = Sprites.w(sprite) * s, h = Sprites.h(sprite) * s;
            const hw = w * def.hit.w;
            return { kind: 'ground', key, def, sprite, s, w, h, hw, x: leftOff + hw / 2, vx: def.vx || 0, t: this.rand() * 3, sfx: def.sfx, sfxDone: false };
        },
        mkHang(leftOff) {
            const w = Sprites.w('monkey_hang_0'), hw = w * 0.38;
            return { kind: 'hang', key: 'hang', w, hw, x: leftOff + hw / 2, vx: 0, t: this.rand() * 3, sfx: 'monkey', sfxDone: false };
        },
        mkRamp(leftOff) {
            const w = Sprites.w('ramp'), hw = w * 0.62;
            return { kind: 'ramp', key: 'ramp', w, hw, x: leftOff + hw / 2, vx: 0, t: 0 };
        },
        coin(x, y, sky) { return { x, y, t: this.rand() * 2, sky: !!sky }; },
        arc(cx, n, peak) {
            const out = [];
            for (let i = 0; i < n; i++) {
                const u = n === 1 ? 0 : (i - (n - 1) / 2) / ((n - 1) / 2);
                out.push(this.coin(cx + (i - (n - 1) / 2) * 44, G() - 38 - peak * (1 - u * u)));
            }
            return out;
        },
        line(cx, n, y, sky) {
            const out = [];
            for (let i = 0; i < n; i++) out.push(this.coin(cx + (i - (n - 1) / 2) * 44, y, sky));
            return out;
        },
        spanOf(objs) { return Math.max(...objs.map(o => o.x + o.hw / 2)) - Math.min(...objs.map(o => o.x - o.hw / 2)); },

        ///////////////////////////////////////////////
        ////////////// END PEMBUAT OBJEK //////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        //////////////////// POLA /////////////////////
        ///////////////////////////////////////////////
        // Mengembalikan { objs, coins, items, width, lead } tanpa mengubah state -> bisa dites terpisah.
        makePattern(key, speed, tier) {
            const R = () => this.rand();
            let objs = [], coins = [], items = [], lead = 0;
            const single = (k) => { const g = this.mkGround(k, 0); objs = [g]; return g; };
            const groundKey = () => {
                const pool = Object.keys(GROUND).filter(k => k !== 'runner' && GROUND[k].tier <= tier);
                const tot = pool.reduce((a, k) => a + GROUND[k].weight, 0); let r = R() * tot;
                for (const k of pool) { r -= GROUND[k].weight; if (r <= 0) return k; } return pool[0];
            };

            switch (key) {
                case 'single': {
                    const g = single(groundKey());
                    coins = R() < 0.7 ? this.arc(g.x, g.hw > 80 ? 7 : 5, CONFIG.COIN_ARC_PEAK) : [];
                    break;
                }
                case 'coinrow':
                    coins = this.line(0, 8, G() - 38);
                    return { objs, coins: coins.map(c => (c.x += 160, c)), items, width: 340, lead: 0 };
                case 'power': {                           // item power-up melayang, diapit koin
                    const type = this.powerType || 'kopi';
                    coins = this.line(0, 6, G() - 38).map(c => (c.x += 0, c));
                    items = [{ type, x: 0, y: G() - 84, t: 0 }];
                    coins = coins.filter((c, i) => i !== 2 && i !== 3);
                    return { objs, coins: coins.map(c => (c.x += 130, c)), items: items.map(i => (i.x += 130, i)), width: 260, lead: 0 };
                }
                case 'ramp': {                            // ramp pesawat Eduwisata
                    const r = this.mkRamp(0); objs = [r];
                    coins = this.arc(r.x - 20, 4, 70);
                    return { objs, coins, items, width: r.hw + 90, lead: 0 };
                }
                case 'hang': {
                    const h = this.mkHang(0); objs = [h];
                    coins = this.line(h.x, 5, G() - 34);
                    break;
                }
                case 'pair': {
                    const budget = maxSpan(speed, false) * 0.85;
                    const ka = this._pick(SMALL), kb = this._pick(SMALL);
                    const a = this.mkGround(ka, 0), b = this.mkGround(kb, 0);
                    const gap = Math.min(80, budget - a.hw - b.hw);
                    if (gap < 34) return this.makePattern('single', speed, tier);   // tidak muat -> jadi tunggal
                    a.x = a.hw / 2; b.x = a.hw + gap + b.hw / 2; objs = [a, b];
                    coins = this.arc(this.spanOf(objs) / 2, 7, CONFIG.COIN_ARC_PEAK);
                    break;
                }
                case 'runner': {
                    const r = this.mkGround('runner', 0); objs = [r]; lead = 330;   // monyet berlari: butuh jarak ekstra
                    coins = this.arc(r.x, 5, CONFIG.COIN_ARC_PEAK);
                    break;
                }
                case 'slideJump': {                       // Slide dulu, lalu lompat
                    const h = this.mkHang(0);
                    const g = this.mkGround(this._pick(['cone', 'box', 'barrier']), h.hw + Math.max(speed * 0.62, 270));
                    objs = [h, g];
                    coins = this.line(h.x, 4, G() - 34).concat(this.arc(g.x, 5, CONFIG.COIN_ARC_PEAK));
                    break;
                }
                case 'jumpSlide': {                       // Lompat dulu, lalu slide
                    const g = this.mkGround(this._pick(['cone', 'box', 'barrier']), 0);
                    const h = this.mkHang(g.hw + Math.max(speed * 0.80, 330));
                    objs = [g, h];
                    coins = this.arc(g.x, 5, CONFIG.COIN_ARC_PEAK).concat(this.line(h.x, 4, G() - 34));
                    break;
                }
                case 'wide': {                            // deretan rapat -> JELAS butuh DOUBLE JUMP
                    const single = maxSpan(speed, false), dbl = maxSpan(speed, true);
                    const lo = single * 1.20, hi = dbl * 0.85, gap0 = 30;
                    const sumHw = a => a.reduce((t, o) => t + o.hw, 0);
                    let parts = [], gap = gap0;
                    while (parts.length < 5) {
                        parts.push(this.mkGround(this._pick(CHUNKY), 0));
                        if (parts.length >= 3 && sumHw(parts) + gap0 * (parts.length - 1) >= lo) break;
                    }
                    while (parts.length > 2 && sumHw(parts) + gap0 * (parts.length - 1) > hi) parts.pop();
                    if (sumHw(parts) + gap0 * (parts.length - 1) < lo) gap = Math.min(90, (lo - sumHw(parts)) / (parts.length - 1));
                    let x = 0;
                    parts.forEach(o => { o.x = x + o.hw / 2; x += o.hw + gap; });
                    objs = parts;
                    coins = this.arc(this.spanOf(objs) / 2, 9, 235);   // busur tinggi = hadiah double jump
                    break;
                }
                case 'sky': {                             // koin bonus di langit (opsional, butuh double jump)
                    const g = single(this._pick(SMALL));
                    coins = this.line(g.x, 7, G() - 300, true);
                    break;
                }
            }
            return { objs, coins, items, width: this.spanOf(objs), lead };
        },

        PATTERNS: [
            { key: 'single',    tier: 0, weight: [6, 4, 3, 2] },
            { key: 'coinrow',   tier: 0, weight: [1.2, 1, 0.8, 0.6] },
            { key: 'hang',      tier: 1, weight: [0, 3, 2.5, 2] },
            { key: 'pair',      tier: 1, weight: [0, 2.5, 2.5, 2] },
            { key: 'runner',    tier: 2, weight: [0, 0, 2, 2] },
            { key: 'slideJump', tier: 2, weight: [0, 0, 2, 2] },
            { key: 'sky',       tier: 2, weight: [0, 0, 1.2, 1.5] },
            { key: 'jumpSlide', tier: 3, weight: [0, 0, 0, 2.5] },
            { key: 'wide',      tier: 3, weight: [0, 0, 0, 2.5] },
        ],

        pickPattern(tier) {
            for (let tries = 0; tries < 5; tries++) {
                const pool = this.PATTERNS.filter(p => p.weight[tier] > 0);
                const tot = pool.reduce((a, p) => a + p.weight[tier], 0); let r = this.rand() * tot, pick = pool[0];
                for (const p of pool) { r -= p.weight[tier]; if (r <= 0) { pick = p; break; } }
                if (pick.key === this.lastKey && this.repeat >= 2) continue;   // jangan monoton
                return pick.key;
            }
            return 'single';
        },

        gapPx(speed, score) {
            const d = Math.min(1, score / 2500);
            return speed * (0.82 - 0.28 * d + this.rand() * (0.75 - 0.30 * d));
        },

        spawn(speed, score) {
            const tier = tierOf(score); this.tier = tier;
            let key;
            if (!Plane.active && !Boss.active && score >= Plane.nextAt) { key = 'ramp'; Plane.nextAt += CONFIG.PLANE_EVERY; }
            else {
                const pt = Power.due(score);
                if (pt) { key = 'power'; this.powerType = pt; } else key = this.pickPattern(tier);
            }
            this.repeat = key === this.lastKey ? this.repeat + 1 : 1; this.lastKey = key;
            const p = this.makePattern(key, speed, tier);
            const x0 = CONFIG.W + 140 + p.lead;
            this.pid++;
            p.objs.forEach(o => { o.x += x0; o.pid = this.pid; o.patKey = key; this.list.push(o); });
            p.coins.forEach(c => { c.x += x0; this.coins.push(c); });
            (p.items || []).forEach(i => { i.x += x0; this.items.push(i); });
            this.gapLeft = p.lead + p.width + this.gapPx(speed, score);
        },

        ///////////////////////////////////////////////
        ////////////////// END POLA ///////////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        /////////////////// HITBOX ////////////////////
        ///////////////////////////////////////////////
        hangName(o) { return 'monkey_hang_' + (Math.floor(o.t / 0.38) % 2); },
        hitRect(o) {
            const g = G();
            if (o.kind === 'ground') {
                const hh = o.h * o.def.hit.h;
                return { x: o.x - o.hw / 2, y: g - hh, w: o.hw, h: hh };
            }
            if (o.kind === 'ramp') return { x: o.x - o.hw / 2 + 10, y: 0, w: o.hw * 0.8, h: g };   // area pemicu: setinggi layar
            const n = this.hangName(o), H = Sprites.h(n), W = Sprites.w(n);
            const top = g - CONFIG.HANG_BOTTOM - H, y0 = 0, y1 = g - (CONFIG.HANG_BOTTOM + 6);   // kolom dari atas layar: monyet di dahan TIDAK bisa dilompati, hanya Slide
            return { x: o.x - W * 0.19, y: y0, w: W * 0.38, h: y1 - y0 };
        },
        hitRects() { return this.list.filter(o => o.kind !== 'ramp').map(o => Object.assign(this.hitRect(o), { vx: o.vx, kind: o.kind })); },

        _overlap(p, r) { return p.x < r.x + r.w && p.x + p.w > r.x && p.y < r.y + r.h && p.y + p.h > r.y; },

        collides(player) {
            if (player.dead || player.invuln > 0) return false;
            const p = player.hitbox();
            for (const o of this.list) {
                if (o.kind === 'ramp') continue;
                const r = this.hitRect(o);
                if (this._overlap(p, r)) {
                    this.lastHitObj = o;
                    this.lastHit = { x: Math.max(p.x, r.x) + Math.min(p.w, r.w) / 2, y: Math.max(p.y, r.y) + Math.min(p.h, r.h) / 2 };
                    return true;
                }
            }
            return false;
        },

        // Pemain menyentuh ramp pesawat?
        touchRamp(player) {
            if (player.dead) return false;
            const p = player.hitbox();
            return this.list.some(o => o.kind === 'ramp' && this._overlap(p, this.hitRect(o)));
        },

        // Hancurkan rintangan yang diserap perisai/shuttle (efek ledakan kecil)
        destroy(o) {
            const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1);
            Particles.boom(o.x, G() + 4, 0.55);
        },

        ///////////////////////////////////////////////
        ///////////////// END HITBOX //////////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        /////////////////// UPDATE ////////////////////
        ///////////////////////////////////////////////
        update(dt, speed, player, opt) {
            const spawn = !opt || opt.spawn !== false;
            const score = (opt && opt.score) || 0;
            const dx = speed * dt;
            for (let i = this.list.length - 1; i >= 0; i--) {
                const o = this.list[i]; o.t += dt; o.x -= dx + o.vx * dt;
                // suara halus saat kucing / monyet mulai terlihat di layar
                if (spawn && CONFIG.ANIMAL_SFX && o.sfx && !o.sfxDone && o.x < CONFIG.W - 40) {
                    o.sfxDone = true;
                    Sound.play(o.sfx, { vol: 0.55 + this.rand() * 0.2, rate: 0.92 + this.rand() * 0.2 });
                }
                if (o.x < -260) this.list.splice(i, 1);
            }
            for (let i = this.coins.length - 1; i >= 0; i--) {
                const c = this.coins[i]; c.t += dt; c.x -= dx;
                if (c.x < -60) this.coins.splice(i, 1);
            }
            for (let i = this.items.length - 1; i >= 0; i--) {
                const it = this.items[i]; it.t += dt; it.x -= dx;
                if (it.x < -80) this.items.splice(i, 1);
            }
            if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }

            if (spawn && player && !player.dead) {
                this._hints(player);
                if (opt && opt.magnet) this._magnet(dt, player);
                this._collect(player);
            }
            if (spawn && this.enabled) {
                this.gapLeft -= dx;
                if (this.gapLeft <= 0) this.spawn(speed, score);
            }
        },

        // Petunjuk singkat untuk pemain baru: tiap jenis hanya muncul SEKALI seumur profil (Store.data.hints)
        _hints(player) {
            const px = player.x, ITEM = {
                helm: ['item_helm', 'HELM = PERISAI, MENYERAP 1 TABRAKAN'],
                kopi: ['item_kopi', 'KOPI = MAGNET, MENARIK KOIN BEBERAPA DETIK'],
                key:  ['item_key', 'KUNCI = TEKAN Q / SHIFT UNTUK PANGGIL SHUTTLE'],
                gun:  ['item_gun', 'PULPEN LASER = MENEMBAK RINTANGAN SECARA OTOMATIS'],
            };
            for (const o of this.list) {
                if (o.hinted || o.x - px > 760 || o.x < px) continue;
                let id, text;
                if (o.kind === 'ramp') { id = 'ramp'; text = 'RAMP! LEWATI UNTUK TERBANG DENGAN PESAWAT'; }
                else if (o.kind === 'hang') { id = 'hang'; text = 'MONYET FT GANTUNG! SLIDE: S / SWIPE BAWAH'; }
                else if (o.key === 'runner') { id = 'runner'; text = 'MONYET FT BERLARI! LOMPAT TEPAT WAKTU'; }
                else if (o.patKey === 'wide') { id = 'wide'; text = 'DERETAN PANJANG! DOUBLE JUMP: TEKAN LOMPAT 2X'; }
                else { id = 'ground'; text = 'RINTANGAN! LOMPAT: SPASI / W / TAP'; }
                if (Game.hint(id, text)) o.hinted = true;
            }
            for (const it of this.items) {
                if (it.hinted || it.x - px > 760 || it.x < px) continue;
                const m = ITEM[it.type]; if (Game.hint(m[0], m[1])) it.hinted = true;
            }
            if (!this._coinHint) for (const c of this.coins) {
                if (c.x > px && c.x - px < 700) { if (Game.hint('coin', 'AMBIL KOIN UNTUK UPGRADE & KARAKTER DI SHOP')) this._coinHint = true; break; }
            }
        },

        // Magnet: tarik koin dalam radius d = sqrt(dx^2 + dy^2) ke arah pemain (rumus GDD)
        _magnet(dt, player) {
            const b = player.hitbox(), px = b.x + b.w / 2, py = b.y + b.h / 2, R = CONFIG.MAGNET_RADIUS;
            for (const c of this.coins) {
                const ddx = px - c.x, ddy = py - c.y, d = Math.sqrt(ddx * ddx + ddy * ddy);
                if (d < R && d > 1) {
                    const pull = (1 - d / R) * 1300 + 350;
                    c.x += ddx / d * pull * dt; c.y += ddy / d * pull * dt;
                }
            }
        },

        _collect(player) {
            const r = player.hitbox(), pad = 12, rad = 20;
            const rx = r.x - pad, ry = r.y - pad, rw = r.w + pad * 2, rh = r.h + pad * 2;
            const near = (x, y, rr) => {
                const nx = Math.max(rx, Math.min(x, rx + rw)), ny = Math.max(ry, Math.min(y, ry + rh));
                return (x - nx) * (x - nx) + (y - ny) * (y - ny) <= rr * rr;
            };
            for (let i = this.coins.length - 1; i >= 0; i--) {
                const c = this.coins[i];
                if (near(c.x, c.y, rad)) {
                    this.coins.splice(i, 1);
                    Sound.play('coin', { rate: 1 + 0.06 * Math.min(this.combo, 8) });   // makin banyak berturut-turut, makin tinggi nada
                    this.combo++; this.comboT = 0.9;
                    Particles.spark(c.x, c.y); Particles.popup(c.x, c.y - 22, '+1');
                    if (this.onCoin) this.onCoin(c);
                }
            }
            for (let i = this.items.length - 1; i >= 0; i--) {
                const it = this.items[i];
                if (near(it.x, it.y, 30)) { this.items.splice(i, 1); Power.collect(it.type, it.x, it.y); }
            }
        },

        ///////////////////////////////////////////////
        ///////////////// END UPDATE //////////////////
        ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        //////////////////// DRAW /////////////////////
        ///////////////////////////////////////////////
        draw(ctx) {
            const g = G();
            for (const o of this.list) {
                if (o.kind === 'ground') {
                    let name = o.sprite;
                    if (o.def.anim) name = o.def.anim[Math.floor(o.t / o.def.animT) % o.def.anim.length];
                    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.22)';
                    ctx.beginPath(); ctx.ellipse(o.x, g + 3, o.w * 0.40, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
                    const bob = o.def.bob ? 1 + Math.sin(o.t * 2.2) * 0.012 : 1;   // kucing "bernapas" (halus)
                    Sprites.draw(ctx, name, o.x, g, { sx: o.s, sy: o.s * bob });
                } else if (o.kind === 'ramp') {
                    Sprites.draw(ctx, 'ramp', o.x, g + 4);
                } else {
                    const n = this.hangName(o), top = g - CONFIG.HANG_BOTTOM - Sprites.h(n);
                    Sprites.draw(ctx, n, o.x, top, { rot: Math.sin(o.t * 3.2) * 0.05, pivot: [0, 0] });   // berayun dari dahan
                }
            }
            for (const c of this.coins) {
                const f = Math.floor(c.t * 9) % 4;
                const bob = Math.sin(c.t * 4) * 3;
                Sprites.draw(ctx, 'coin_' + f, c.x, c.y + bob, { s: c.sky ? 1.1 : 1 });
            }
            for (const it of this.items) {
                const bob = Math.sin(it.t * 3.5) * 6, y = it.y + bob;
                ctx.save();   // cahaya keemasan di belakang item
                const gr = ctx.createRadialGradient(it.x, y, 4, it.x, y, 46);
                gr.addColorStop(0, 'rgba(255,240,150,.55)'); gr.addColorStop(1, 'rgba(255,240,150,0)');
                ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(it.x, y, 46, 0, Math.PI * 2); ctx.fill(); ctx.restore();
                Sprites.draw(ctx, ITEM_SPRITE[it.type], it.x, y);
            }
        },

        drawDebug(ctx) {
            ctx.save(); ctx.lineWidth = 2;
            ctx.strokeStyle = '#ff3b3b';
            for (const o of this.list) { const r = this.hitRect(o); if (o.kind === 'ramp') ctx.strokeStyle = '#3bff7a'; ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = '#ff3b3b'; }
            ctx.strokeStyle = '#ffe14a';
            for (const c of this.coins) { ctx.beginPath(); ctx.arc(c.x, c.y, 20, 0, Math.PI * 2); ctx.stroke(); }
            ctx.restore();
        },
    };
    return O;
})();

        ///////////////////////////////////////////////
        ////////////////// END DRAW ///////////////////
        ///////////////////////////////////////////////
