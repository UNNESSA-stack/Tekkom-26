///////////////////////////////////////////////
//////////////// UI_SCREENS.JS ////////////////
///////////////////////////////////////////////
// ui_screens.js - SPRINT 5: Splash (poster), Menu utama, Settings, Challenges,
// Stats, Shop (karakter + upgrade), Tutorial. Memakai kit di ui.js (gbtn, window, icon, ...).
Object.assign(UI, {
    menuT: 0, shopTab: 'char', confirmReset: false, shopPick: null,

    ease(k) { k = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - k, 3); },

    // gambar karakter lari/diam di posisi tertentu
    hero(ctx, id, cx, feetY, k, t, o = {}) {
        ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)';
        ctx.beginPath(); ctx.ellipse(cx, feetY + 4, 62 * k, 12 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        const part = o.still ? 'run_0' : 'run_' + (Math.floor(t * 10) % 4);
        Sprites.draw(ctx, Chars.spr(part, id), cx, feetY + (o.still ? 0 : -Math.abs(Math.sin(t * 10 * Math.PI / 2)) * 5 * k), { s: k, alpha: o.alpha });
    },

    ///////////////////////////////////////////////
    /////////////////// SPLASH ////////////////////
    ///////////////////////////////////////////////
    // Menggambar poster satu layar penuh (dipakai layar awal dan saat memuat aset)
    drawPoster(ctx) {
        const poster = Assets.poster;
        if (poster) {
            const s = Math.max(CONFIG.W / poster.width, CONFIG.H / poster.height), w = poster.width * s, h = poster.height * s;
            ctx.drawImage(poster, (CONFIG.W - w) / 2, (CONFIG.H - h) / 2, w, h);
        } else {
            ctx.fillStyle = '#0a1230'; ctx.fillRect(0, 0, CONFIG.W, CONFIG.H);
        }
    },

    drawSplash(ctx, game, t) {
        this.drawPoster(ctx);
        const g = ctx.createLinearGradient(0, 500, 0, 720); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
        ctx.fillStyle = g; ctx.fillRect(0, 500, CONFIG.W, 220);
        this.gbtn(ctx, 'splash_play', 640, 628, 420, 104, { label: 'PLAY', icon: 'play', layout: 'row', color: 'green', size: 38, pulse: true, glow: true });
        this.text(ctx, 'TEKAN SPASI / ENTER ATAU KLIK', 640, 696, { size: 9, color: '#fff', stroke: '#0b1030', strokeW: 4 });
    },

    ///////////////////////////////////////////////
    ///////////////// END SPLASH //////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ///////////////// MENU UTAMA //////////////////
    ///////////////////////////////////////////////
    drawMenu(ctx, game, t) {
        this.menuT += 1 / 60; const e = this.ease(this.menuT * 2.2), e2 = this.ease(this.menuT * 2.2 - 0.25);
        const D = Store.data, c = Chars.get(D.char);
        // judul
        ctx.save(); ctx.globalAlpha = e; ctx.translate(0, -(1 - e) * 60);
        this.text(ctx, 'MAHESA VS DOSEN', 640, 84, { size: 50, color: '#ffe14a', stroke: '#0b1030', strokeW: 12, shadow: '#d0481a', sd: 5 });
        ctx.restore();
        // karakter di tengah
        ctx.save(); ctx.globalAlpha = e; this.hero(ctx, c.id, 640, 520, 1.9 * (0.9 + 0.1 * e), t, { still: true }); ctx.restore();
        const plate = ctx.createLinearGradient(0, 536, 0, 580); plate.addColorStop(0, '#2a46a0'); plate.addColorStop(1, '#0d1a47');
        ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = plate; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.5; this.roundRect(ctx, 540, 540, 200, 40, 14); ctx.fill(); ctx.stroke();
        this.text(ctx, c.name, 640, 561, { size: 17, color: '#fff', stroke: '#0b1030', strokeW: 5 }); ctx.restore();
        if (Chars.ownedList().length > 1) {
            this.gbtn(ctx, 'char_prev', 470, 440, 64, 64, { icon: 'left', layout: 'solo', color: 'gold', iconK: 0.6 });
            this.gbtn(ctx, 'char_next', 810, 440, 64, 64, { icon: 'play', layout: 'solo', color: 'gold', iconK: 0.6 });
        }
        // kiri / kanan
        const cl = Missions.claimable();
        this.gbtn(ctx, 'challenges', 150 - (1 - e2) * 260, 270, 200, 150, { label: 'TANTANGAN', icon: 'trophy', color: 'orange', badge: cl || null, size: 12 });
        this.gbtn(ctx, 'stats', 150 - (1 - e2) * 260, 450, 200, 150, { label: 'STATS', icon: 'chart', color: 'teal', size: 14 });
        this.gbtn(ctx, 'shop', 1130 + (1 - e2) * 260, 270, 200, 150, { label: 'SHOP', icon: 'bag', color: 'gold', size: 15 });
        this.gbtn(ctx, 'help', 1130 + (1 - e2) * 260, 450, 200, 150, { label: 'TUTORIAL', icon: 'help', color: 'purple', size: 13 });
        // atas
        ctx.save(); ctx.translate(-(1 - e) * 300, 0); this.coinChip(ctx, 24, 20, 240, 56, D.coins); ctx.restore();
        this.gbtn(ctx, 'settings', 1236 + (1 - e) * 200, 50, 66, 66, { icon: 'gear', layout: 'solo', color: 'blue', iconK: 0.64 });
        this.gbtn(ctx, 'mute', 1156 + (1 - e) * 200, 50, 66, 66, { icon: Sound.muted ? 'close' : 'sound', layout: 'solo', color: Sound.muted ? 'gray' : 'blue', iconK: 0.6 });
        // PLAY
        this.gbtn(ctx, 'play', 640, 640 + (1 - e2) * 160, 420, 100, { label: 'PLAY', icon: 'play', layout: 'row', color: 'green', size: 36, pulse: true, glow: true });
        this.text(ctx, 'REKOR ' + D.best + ' M', 640, 702, { size: 10, color: '#ffe14a', stroke: '#0b1030', strokeW: 5 });
    },

    ///////////////////////////////////////////////
    /////////////// END MENU UTAMA ////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ////////////////// SETTINGS ///////////////////
    ///////////////////////////////////////////////
    drawSettings(ctx, game, t) {
        this.dim(ctx);
        const r = this.window(ctx, 340, 120, 600, 520, 'PENGATURAN'), S = Store.data.settings;
        const rows = [['music', 'music', 'MUSIK', S.music], ['sound', 'sfx', 'EFEK SUARA', S.sfx], ['flag', 'shake', 'GETAR LAYAR', S.shake], ['help', 'hints', 'PETUNJUK', S.hints]];
        rows.forEach((q, i) => {
            const y = 230 + i * 78;
            ctx.fillStyle = 'rgba(0,0,0,.28)'; this.roundRect(ctx, 380, y - 31, 520, 62, 16); ctx.fill();
            this.icon(ctx, q[0], 420, y, 40); this.text(ctx, q[2], 460, y + 1, { size: 15, align: 'left', stroke: '#0b1030', strokeW: 5 });
            this.toggle(ctx, 'set:' + q[1], 836, y, q[3]);
        });
        if (!this.confirmReset) {
            this.gbtn(ctx, 'fs', 520, 570, 220, 62, { label: 'LAYAR', icon: 'fullscreen', layout: 'row', color: 'blue', size: 13 });
            this.gbtn(ctx, 'set:reset', 760, 570, 220, 62, { label: 'RESET', icon: 'trash', layout: 'row', color: 'red', size: 13 });
        } else {
            this.text(ctx, 'HAPUS SEMUA PROGRES?', 640, 540, { size: 14, color: '#ff9a8a', stroke: '#0b1030', strokeW: 5 });
            this.gbtn(ctx, 'set:resetyes', 520, 590, 220, 56, { label: 'YA, HAPUS', color: 'red', size: 12 });
            this.gbtn(ctx, 'set:resetno', 760, 590, 220, 56, { label: 'BATAL', color: 'gray', size: 12 });
        }
    },

    ///////////////////////////////////////////////
    //////////////// END SETTINGS /////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ///////////////// CHALLENGES //////////////////
    ///////////////////////////////////////////////
    drawChallenges(ctx, game, t) {
        this.dim(ctx);
        this.window(ctx, 270, 100, 740, 540, 'TANTANGAN HARIAN');
        const daily = Missions.ensureToday(), COL = ['green', 'orange', 'red'], DN = ['MUDAH', 'SEDANG', 'SULIT'];
        daily.items.forEach((it, i) => {
            const y = 200 + i * 124, d = Missions.def(it.id), done = it.progress >= it.target;
            ctx.fillStyle = 'rgba(0,0,0,.3)'; this.roundRect(ctx, 306, y - 52, 668, 108, 18); ctx.fill();
            const s = this.SCHEME[COL[i]]; ctx.fillStyle = s[1]; this.roundRect(ctx, 306, y - 52, 14, 108, 7); ctx.fill();
            this.icon(ctx, d.icon, 366, y - 4, 56);
            this.text(ctx, DN[i], 410, y - 34, { size: 9, align: 'left', color: s[0] });
            this.text(ctx, Missions.textOf(it), 410, y - 8, { size: 12, align: 'left', stroke: '#0b1030', strokeW: 4 });
            this.pbar(ctx, 410, y + 12, 330, 22, it.progress / it.target, s[0], s[1]);
            this.text(ctx, it.progress + '/' + it.target, 575, y + 24, { size: 10, stroke: '#0b1030', strokeW: 4 });
            if (it.claimed) { this.icon(ctx, 'check', 880, y - 4, 52); }
            else if (done) this.gbtn(ctx, 'claim:' + i, 880, y - 2, 170, 70, { label: '+' + it.reward, icon: 'coin', layout: 'row', color: 'gold', size: 15, pulse: true });
            else { this.icon(ctx, 'coin', 850, y - 2, 34); this.text(ctx, '+' + it.reward, 876, y - 1, { size: 15, align: 'left', color: '#ffe14a', stroke: '#3a2400', strokeW: 5 }); }
        });
        this.icon(ctx, 'clock', 520, 592, 28);
        this.text(ctx, 'RESET DALAM ' + Missions.untilReset(), 548, 592, { size: 11, align: 'left', color: '#cfe0ff', stroke: '#0b1030', strokeW: 4 });
    },

    ///////////////////////////////////////////////
    /////////////// END CHALLENGES ////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////////// STATS ////////////////////
    ///////////////////////////////////////////////
    drawStats(ctx, game, t) {
        this.dim(ctx);
        this.window(ctx, 250, 100, 780, 540, 'STATISTIK');
        const S = Store.data.stats, D = Store.data, m = Math.round(S.playSec / 60);
        const cards = [['flag', 'LARI', S.runs, 'green'], ['trophy', 'REKOR (M)', D.best, 'gold'], ['run', 'TOTAL JARAK (M)', Math.floor(S.dist), 'blue'], ['coin', 'TOTAL KOIN', S.coins, 'gold'],
            ['coin', 'KOIN TERBANYAK', S.bestCoins, 'orange'], ['boss', 'BOSS KALAH', S.bosses, 'purple'], ['plane', 'PENERBANGAN', S.flights, 'teal'], ['bus', 'NAIK SHUTTLE', S.shuttles, 'orange'],
            ['bolt', 'RINTANGAN DITEMBAK', S.kills, 'red'], ['clock', 'WAKTU MAIN (MNT)', m, 'blue']];
        cards.forEach((q, i) => {
            const col = i % 2, row = Math.floor(i / 2), x = 286 + col * 366, y = 190 + row * 86, s = this.SCHEME[q[3]];
            ctx.fillStyle = 'rgba(0,0,0,.3)'; this.roundRect(ctx, x, y - 36, 350, 72, 16); ctx.fill();
            ctx.fillStyle = s[1]; this.roundRect(ctx, x, y - 36, 10, 72, 5); ctx.fill();
            this.icon(ctx, q[0], x + 48, y, 40);
            this.text(ctx, q[1], x + 84, y - 14, { size: 9, align: 'left', color: s[0] });
            this.text(ctx, String(q[2]), x + 84, y + 14, { size: 18, align: 'left', stroke: '#0b1030', strokeW: 5 });
        });
    },

    ///////////////////////////////////////////////
    ////////////////// END STATS //////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////////// SHOP /////////////////////
    ///////////////////////////////////////////////
    drawShop(ctx, game, t) {
        this.dim(ctx);
        const D = Store.data;
        this.window(ctx, 190, 96, 900, 560, 'SHOP');
        this.coinChip(ctx, 226, 120, 220, 50, D.coins);
        this.gbtn(ctx, 'tab:char', 640, 150, 190, 54, { label: 'KARAKTER', color: this.shopTab === 'char' ? 'green' : 'gray', size: 12, enabled: true });
        this.gbtn(ctx, 'tab:up', 850, 150, 190, 54, { label: 'UPGRADE', color: this.shopTab === 'up' ? 'green' : 'gray', size: 12 });
        if (this.shopTab === 'char') {
            CONFIG.CHARS.forEach((c, i) => {
                const cx = 303 + i * 225, owned = Chars.owned(c.id), cur = D.char === c.id;
                ctx.fillStyle = cur ? 'rgba(125,255,106,.18)' : 'rgba(0,0,0,.3)'; ctx.strokeStyle = cur ? '#7dff6a' : '#0b1030'; ctx.lineWidth = 3.5;
                this.roundRect(ctx, cx - 105, 200, 210, 432, 20); ctx.fill(); ctx.stroke();
                this.hero(ctx, c.id, cx, 440, 1.25, t, { still: true, alpha: owned ? 1 : 0.9 });
                this.text(ctx, c.name, cx, 232, { size: 18, stroke: '#0b1030', strokeW: 6 });
                this.wrap(ctx, c.bio, cx, 476, 180, 17, { size: 8, color: '#cfe0ff' });
                if (cur) this.gbtn(ctx, 'noop', cx, 590, 170, 56, { label: 'DIPAKAI', icon: 'check', layout: 'row', color: 'gray', size: 12, enabled: false });
                else if (owned) this.gbtn(ctx, 'char:' + c.id, cx, 590, 170, 56, { label: 'PAKAI', color: 'blue', size: 14 });
                else this.gbtn(ctx, 'char:' + c.id, cx, 590, 170, 56, { label: String(c.price), icon: 'coin', layout: 'row', color: D.coins >= c.price ? 'gold' : 'gray', size: 14, pulse: D.coins >= c.price });
            });
        } else {
            const U = [['gun', 'PULPEN TEMBAK', 'DURASI TEMBAK LEBIH LAMA', 'bolt'], ['magnet', 'MAGNET KOIN', 'DURASI MAGNET LEBIH LAMA', 'coin'], ['shuttle', 'SHUTTLE UNNES', 'DURASI NAIK SHUTTLE', 'bus'], ['plane', 'PESAWAT', 'DURASI TERBANG LEBIH LAMA', 'plane']];
            U.forEach((q, i) => {
                const y = 250 + i * 98, lv = D.powerLevels[q[0]] || 1, max = lv >= CONFIG.UPGRADE_MAX, cost = CONFIG.UPGRADE_COST[lv - 1];
                ctx.fillStyle = 'rgba(0,0,0,.3)'; this.roundRect(ctx, 226, y - 40, 828, 84, 18); ctx.fill();
                if (q[0] === 'gun' && SPRITE_DEFS.icon_gun) Sprites.draw(ctx, 'icon_gun', 280, y + 22, { s: 0.62 }); else this.icon(ctx, q[3], 280, y, 54);
                this.text(ctx, q[1], 330, y - 18, { size: 14, align: 'left', stroke: '#0b1030', strokeW: 5 });
                this.text(ctx, q[2], 330, y + 6, { size: 8, align: 'left', color: '#cfe0ff' });
                for (let k = 0; k < CONFIG.UPGRADE_MAX; k++) { ctx.fillStyle = k < lv ? '#ffd23f' : '#0a1230'; ctx.strokeStyle = '#0b1030'; ctx.lineWidth = 2.5; this.roundRect(ctx, 330 + k * 40, y + 20, 32, 14, 6); ctx.fill(); ctx.stroke(); }
                if (max) this.text(ctx, 'MAKS', 940, y, { size: 16, color: '#7dff6a', stroke: '#0b1030', strokeW: 5 });
                else this.gbtn(ctx, 'buy:' + q[0], 940, y, 200, 62, { label: String(cost), icon: 'coin', layout: 'row', color: D.coins >= cost ? 'gold' : 'gray', size: 15 });
            });
        }
    },

    ///////////////////////////////////////////////
    ////////////////// END SHOP ///////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ////////////////// TUTORIAL ///////////////////
    ///////////////////////////////////////////////
    HELP_PAGES: [
        { t: 'LOMPAT & GESER', ic: 'flag', l: ['TAP / SPASI / PANAH ATAS: LOMPAT', 'TAHAN UNTUK LOMPAT LEBIH TINGGI', 'SWIPE BAWAH / PANAH BAWAH: GESER', 'LEWATI BOX, KERA, DAN PALANG'] },
        { t: 'POWER-UP', ic: 'bolt', l: ['HELM: PERISAI SATU TABRAKAN', 'KOPI: LARI SUPER CEPAT', 'KUNCI: PANGGIL SHUTTLE UNNES', 'MAGNET: KOIN TERTARIK KE KAMU'] },
        { t: 'PULPEN TEMBAK', ic: 'laser', l: ['AMBIL ITEM PULPEN', 'KARAKTER MENEMBAK OTOMATIS', 'KERA & BOX HANCUR, DAPAT KOIN', 'DURASI TERBATAS, BISA DI-UPGRADE'] },
        { t: 'TUJUAN', ic: 'cap', l: ['500 M = 1 SEMESTER', '8 SEMESTER = LULUS SARJANA', 'KALAHKAN PROF. DAMAR', 'BELI KARAKTER & UPGRADE DI SHOP'] },
    ],
    drawHelp(ctx, game, t) {
        this.dim(ctx, 0.7);
        const p = this.HELP_PAGES[game.helpPage] || this.HELP_PAGES[0], n = this.HELP_PAGES.length, last = game.helpPage >= n - 1;
        this.window(ctx, 290, 110, 700, 520, 'CARA MAIN', { noClose: game.helpFirst });
        this.icon(ctx, p.ic, 640, 232, 92);
        this.text(ctx, p.t, 640, 306, { size: 24, color: '#ffe14a', stroke: '#0b1030', strokeW: 8 });
        p.l.forEach((s, i) => this.text(ctx, s, 640, 360 + i * 38, { size: 12, stroke: '#0b1030', strokeW: 4 }));
        for (let i = 0; i < n; i++) { ctx.fillStyle = i === game.helpPage ? '#ffd23f' : 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(640 + (i - (n - 1) / 2) * 26, 520, 7, 0, 7); ctx.fill(); }
        if (game.helpPage > 0) this.gbtn(ctx, 'help:prev', 420, 575, 170, 60, { label: 'KEMBALI', color: 'gray', size: 11 });
        this.gbtn(ctx, last ? 'help:done' : 'help:next', 860, 575, 230, 60, { label: last ? (game.helpFirst ? 'MULAI!' : 'OKE') : 'LANJUT', color: 'green', size: 15, pulse: true });
    },

    ///////////////////////////////////////////////
    //////////////// END TUTORIAL /////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////////// TOAST ////////////////////
    ///////////////////////////////////////////////
    drawToast(ctx, game) {
        const q = game.toastObj; if (!q) return;
        const a = Math.min(1, q.t / 0.25, (q.dur - q.t) / 0.3), y = 24 + (1 - this.ease(q.t / 0.3)) * -80;
        ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.font = '12px ' + this.FONT;
        const w = Math.min(1000, ctx.measureText(q.text).width + 110);
        ctx.fillStyle = 'rgba(8,16,48,.92)'; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.5; this.roundRect(ctx, 640 - w / 2, y + 100, w, 52, 18); ctx.fill(); ctx.stroke();
        this.icon(ctx, 'trophy', 640 - w / 2 + 34, y + 126, 36);
        this.text(ctx, q.text, 640 + 22, y + 127, { size: 12, stroke: '#0b1030', strokeW: 4 });
        ctx.restore();
    },
});

    ///////////////////////////////////////////////
    ////////////////// END TOAST //////////////////
    ///////////////////////////////////////////////
