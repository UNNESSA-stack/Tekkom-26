///////////////////////////////////////////////
////////////////// WORLD.JS ///////////////////
///////////////////////////////////////////////
// world.js - Parallax background (4 layer sesuai GDD)
//   sky (0.2x) -> landmark UNNES (0.5x) -> pepohonan (0.8x) -> jalan (1.0x)
// Tiap layer di-render ulang SEKALI ke canvas offscreen sesuai ukuran layar,
// jadi per frame cuma drawImage 1:1 (ringan, tajam, cocok untuk HP).
const Layers = {
    S: 1,
    tiles: {},

    // h/scale = ukuran tampil (px logis); bottom/top = posisi vertikal.
    DEFS: [
        { key: 'sky',      f: CONFIG.PARALLAX.sky,      h: 540, top: 0 },
        { key: 'landmark', f: CONFIG.PARALLAX.landmark, h: 262, bottom: 452 },
        { key: 'trees',    f: CONFIG.PARALLAX.trees,    h: 235, bottom: 508 },
        { key: 'road',     f: CONFIG.PARALLAX.road,     h: CONFIG.ROAD_H, bottom: CONFIG.H },
    ],

    rebuild(S) {
        this.S = S;
        this.tiles = {};
        for (const d of this.DEFS) {
            const img = Assets.img['bg_' + d.key];
            if (!img) continue;                      // aset hilang -> game tetap jalan (pakai warna cadangan)
            const sc = d.scale || (d.h / img.height);
            const w = img.width * sc, h = img.height * sc;
            const cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.round(w * S));
            cv.height = Math.max(1, Math.round(h * S));
            const c = cv.getContext('2d');
            c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
            c.drawImage(img, 0, 0, cv.width, cv.height);
            this.tiles[d.key] = { cv, w: cv.width / S, h: cv.height / S, y: d.top !== undefined ? d.top : d.bottom - h, f: d.f };
            if (d.key === 'sky') this.starCv = this._buildStars(cv.width / S, cv.height / S, S);
        }
    },

    ///////////////////////////////////////////////
    //////////////////// WAKTU ////////////////////
    ///////////////////////////////////////////////
    // c = 0 pagi, 1 siang, 2 sore, 3 malam (siklus). Dalam game maju 1 fase tiap METERS_PER_PHASE meter;
    // di menu mengikuti jam perangkat. Warna langit dan warna adegan memakai lapisan transparan biasa
    // (tanpa blend mode) supaya ringan di semua browser.
    METERS_PER_PHASE: 500,
    KEYS: [
        { top: '#7cc4ff', bot: '#ffc79a', a: 0.40, ov: [255, 200, 150, 0.10], stars: 0 },     // pagi
        { top: '#2f9bff', bot: '#7fd0ff', a: 0.00, ov: [0, 0, 0, 0],         stars: 0 },     // siang
        { top: '#b45fd0', bot: '#ff9440', a: 0.55, ov: [255, 120, 60, 0.20], stars: 0 },     // sore
        { top: '#070d2e', bot: '#1f3578', a: 0.85, ov: [10, 16, 60, 0.42],   stars: 1 },     // malam
    ],
    startC: 1,
    // fase awal dari jam perangkat (pagi 06.30, siang 12.00, sore 17.30, malam 21.30)
    clockC() {
        const d = new Date(), h = d.getHours() + d.getMinutes() / 60, A = [6.5, 12, 17.5, 21.5, 30.5];
        const x = h < A[0] ? h + 24 : h;
        for (let i = 0; i < 4; i++) if (x >= A[i] && x < A[i + 1]) return i + (x - A[i]) / (A[i + 1] - A[i]);
        return 1;
    },
    // nilai fase c -> keyframe hasil interpolasi (tiap fase "bertahan" dulu, baru berganti halus)
    grade(c) {
        c = ((c % 4) + 4) % 4; const i = Math.floor(c), f = c - i, K = this.KEYS, A = K[i], B = K[(i + 1) % 4];
        let k = Math.max(0, Math.min(1, (f - 0.35) / 0.55)); k = k * k * (3 - 2 * k);
        const mix = (x, y) => x + (y - x) * k, hex = h => [1, 3, 5].map(j => parseInt(h.substr(j, 2), 16));
        const mc = (a, b) => a.map((v, j) => Math.round(mix(v, b[j])));
        return { top: mc(hex(A.top), hex(B.top)), bot: mc(hex(A.bot), hex(B.bot)), a: mix(A.a, B.a), ov: A.ov.map((v, j) => mix(v, B.ov[j])), stars: mix(A.stars, B.stars) };
    },
    cur: null,
    setTime(dist, clockMode) {
        const c = clockMode ? this.clockC() : this.startC + dist / (this.METERS_PER_PHASE * CONFIG.METER_PX);
        this.cur = this.grade(c);
    },
    _rgb(a) { return 'rgb(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ')'; },

    // Membuat satu kanvas berisi bintang + bulan selebar tile langit, supaya ikut bergeser bersama awan
    _buildStars(w, h, S) {
        const cv = document.createElement('canvas');
        cv.width = Math.round(w * S); cv.height = Math.round(h * S);
        const c = cv.getContext('2d'); c.scale(S, S);
        const n = Math.round(w / 18);
        for (let i = 0; i < n; i++) {
                const x = (i * 197 + 61) % Math.round(w), y = ((i * 89 + 23) % 330) + 8, r = i % 7 === 0 ? 3 : 2;
                c.fillStyle = 'rgba(255,250,220,' + (0.55 + 0.4 * ((i * 37) % 10) / 10).toFixed(2) + ')'; c.fillRect(x, y, r, r);
        }
        const mx = w * 0.62, my = 120, gl = c.createRadialGradient(mx, my, 20, mx, my, 120);
        gl.addColorStop(0, 'rgba(255,248,200,.45)'); gl.addColorStop(1, 'rgba(255,248,200,0)');
        c.fillStyle = gl; c.beginPath(); c.arc(mx, my, 120, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff6cf'; c.beginPath(); c.arc(mx, my, 40, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(210,200,160,.55)';
        [[-12, -8, 8], [10, 8, 6], [-4, 16, 5]].forEach(q => { c.beginPath(); c.arc(mx + q[0], my + q[1], q[2], 0, Math.PI * 2); c.fill(); });
        return cv;
    },

    // Mewarnai langit dengan gradasi transparan biasa
    _tintSky(ctx) {
        const g = this.cur; if (!g || g.a < 0.01) return;
        const W = CONFIG.W, H = this.skyH || 540;
        const gr = ctx.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, this._rgb(g.top)); gr.addColorStop(1, this._rgb(g.bot));
        ctx.save(); ctx.globalAlpha = g.a; ctx.fillStyle = gr; ctx.fillRect(-20, 0, W + 40, H); ctx.restore();
    },

    // Menggambar bintang dan bulan dengan geseran yang sama seperti langit (parallax 0.2x)
    _drawStars(ctx, dist, time) {
        const g = this.cur, t = this.tiles.sky; if (!g || g.stars < 0.02 || !this.starCv || !t) return;
        const S = this.S, off = (dist * t.f) % t.w;
        ctx.save(); ctx.globalAlpha = g.stars * (0.88 + 0.12 * Math.sin(time * 2));
        for (let x = -off; x < CONFIG.W + 20; x += t.w) ctx.drawImage(this.starCv, Math.round(x * S) / S, t.y, t.w, t.h);
        ctx.restore();
    },

    // warna adegan (dipanggil setelah semua objek dunia digambar, sebelum UI)
    drawGrade(ctx) {
        const g = this.cur; if (!g || g.ov[3] < 0.01) return;
        ctx.save(); ctx.globalAlpha = g.ov[3]; ctx.fillStyle = this._rgb(g.ov); ctx.fillRect(-400, -400, CONFIG.W + 800, CONFIG.H + 800); ctx.restore();
    },

    // dist = jarak tempuh dunia (px). Tiap layer bergeser dist * faktor-parallax.
    draw(ctx, dist, time) {
        const S = this.S, W = CONFIG.W;
        // warna cadangan (kalau gambar gagal dimuat)
        ctx.fillStyle = '#7fcdf5'; ctx.fillRect(-20, -20, W + 40, CONFIG.H + 40);

        for (const d of this.DEFS) {
            const t = this.tiles[d.key];
            if (!t) {
                if (d.key === 'road') { ctx.fillStyle = '#6b6f78'; ctx.fillRect(0, CONFIG.H - CONFIG.ROAD_H, W, CONFIG.ROAD_H); }
                continue;
            }
            const off = (dist * t.f) % t.w;
            const y = Math.round(t.y * S) / S;
            for (let x = -off; x < W + 20; x += t.w) {
                // +1/S: tumpang tindih 1 piksel layar supaya tidak ada garis tipis di sambungan
                ctx.drawImage(t.cv, Math.round(x * S) / S, y, t.w + 1 / S, t.h);
            }
            if (d.key === 'sky') { this.skyH = t.h; this._tintSky(ctx); this._drawStars(ctx, dist, time || 0); }
        }
    },
};

    ///////////////////////////////////////////////
    ////////////////// END WAKTU //////////////////
    ///////////////////////////////////////////////
