///////////////////////////////////////////////
///////////////// MISSIONS.JS /////////////////
///////////////////////////////////////////////
// missions.js - SPRINT 5: Tantangan harian + pelacak statistik
// 3 tantangan baru tiap hari (tanggal lokal). Dipilih deterministik dari tanggal (tiap pemain hari itu sama).
// Game memanggil Missions.event('nama', jumlah) di titik-titik yang relevan.
const Missions = {
    // metric -> cara menghitung: 'sum' (menjumlah) atau 'max' (nilai tertinggi yang pernah dicapai hari itu)
    POOL: [
        { id: 'dist',    metric: 'run_dist', mode: 'max', icon: 'run',   text: 'CAPAI {n} M DALAM 1 LARI',        t: [500, 900, 1500],  r: [25, 45, 80] },
        { id: 'coins',   metric: 'coins',    mode: 'sum', icon: 'coin',  text: 'KUMPULKAN {n} KOIN',              t: [60, 120, 220],    r: [20, 40, 70] },
        { id: 'kills',   metric: 'kills',    mode: 'sum', icon: 'laser', text: 'TEMBAK {n} RINTANGAN',            t: [4, 8, 14],        r: [25, 45, 75] },
        { id: 'boss',    metric: 'boss',     mode: 'sum', icon: 'boss',  text: 'KALAHKAN {n} PROF. DAMAR',       t: [1, 1, 2],         r: [40, 40, 90] },
        { id: 'plane',   metric: 'flights',  mode: 'sum', icon: 'plane', text: 'TERBANG DENGAN PESAWAT {n}X',     t: [1, 2, 3],         r: [30, 50, 80] },
        { id: 'shuttle', metric: 'shuttles', mode: 'sum', icon: 'bus',   text: 'NAIK SHUTTLE UNNES {n}X',         t: [1, 2, 3],         r: [25, 45, 70] },
        { id: 'runs',    metric: 'runs',     mode: 'sum', icon: 'flag',  text: 'MAIN {n} KALI',                   t: [2, 4, 6],         r: [15, 30, 55] },
        { id: 'powers',  metric: 'powers',   mode: 'sum', icon: 'bolt',  text: 'AMBIL {n} POWER-UP',              t: [3, 5, 8],         r: [20, 35, 60] },
        { id: 'sem',     metric: 'run_sem',  mode: 'max', icon: 'cap',   text: 'CAPAI SEMESTER {n}',              t: [2, 3, 4],         r: [25, 45, 80] },
    ],

    dateKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },

    _rng(seedStr) {                                   // mulberry32 dari hash teks
        let h = 1779033703 ^ seedStr.length;
        for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
        let a = h >>> 0;
        return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    },

    // Pastikan tantangan hari ini sudah ada (dipanggil saat buka menu / sebelum event)
    ensureToday() {
        const D = Store.data, key = this.dateKey();
        if (D.daily && D.daily.date === key && D.daily.items.length === 3) return D.daily;
        const rnd = this._rng('kampus-rush-' + key), pool = this.POOL.slice(), items = [];
        for (let diff = 0; diff < 3; diff++) {          // 1 mudah, 1 sedang, 1 sulit
            const m = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
            items.push({ id: m.id, diff, target: m.t[diff], reward: m.r[diff], progress: 0, claimed: false });
        }
        D.daily = { date: key, items }; Store.save();
        return D.daily;
    },

    def(id) { return this.POOL.find(p => p.id === id); },
    textOf(it) { return this.def(it.id).text.replace('{n}', it.target); },

    // Laporkan kejadian di game. metric sum -> n ditambahkan; metric max -> n dibandingkan.
    event(metric, n) {
        if (n === undefined) n = 1;
        const S = Store.data.stats;
        if (metric === 'kills') S.kills += n; else if (metric === 'boss') S.bosses += n;
        else if (metric === 'flights') S.flights += n; else if (metric === 'shuttles') S.shuttles += n;
        else if (metric === 'powers') S.powers += n;
        const daily = this.ensureToday();
        for (const it of daily.items) {
            const d = this.def(it.id);
            if (d.metric !== metric || it.progress >= it.target) continue;
            it.progress = d.mode === 'sum' ? Math.min(it.target, it.progress + n) : Math.min(it.target, Math.max(it.progress, Math.floor(n)));
            if (it.progress >= it.target && window.Game) Game.toast('TANTANGAN SELESAI! ' + this.textOf(it));
        }
    },

    // Tantangan yang sudah selesai tapi hadiahnya belum diambil
    claimable() { const d = this.ensureToday(); return d.items.filter(i => i.progress >= i.target && !i.claimed).length; },
    claim(i) {
        const it = this.ensureToday().items[i];
        if (!it || it.progress < it.target || it.claimed) return false;
        it.claimed = true; Store.data.coins += it.reward; Store.save();
        return true;
    },
    // sisa waktu sampai tengah malam -> 'HH:MM:SS'
    untilReset() {
        const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.max(0, Math.floor((m - n) / 1000));
        const p = x => String(x).padStart(2, '0');
        return p(Math.floor(s / 3600)) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
    },
};
