///////////////////////////////////////////////
////////////////// ASSETS.JS //////////////////
///////////////////////////////////////////////
// assets.js - Loader gambar + helper menggambar sprite
// SPRITE_DEFS & BG_DEFS berasal dari manifest.js (dibuat otomatis oleh
// proses pembuatan aset (di luar proyek)).
const Assets = {
    img: {},
    failed: [],   // daftar file gambar yang gagal dimuat (ditampilkan di layar loading)
    total: 0,
    done: 0,

    load(onProgress) {
        const jobs = [];
        for (const [k, d] of Object.entries(SPRITE_DEFS)) jobs.push([k, d.file]);
        for (const [k, d] of Object.entries(BG_DEFS)) jobs.push(['bg_' + k, d.file]);
        this.total = jobs.length;
        const procReady = () => { if (typeof ProcArt !== 'undefined') ProcArt.init(); return this.loadPoster(); };

        return Promise.all(jobs.map(([key, src]) => new Promise(resolve => {
            const im = new Image();
            const finish = () => { this.done++; if (onProgress) onProgress(this.done / this.total); resolve(); };
            im.onload = () => { this.img[key] = im; finish(); };
            im.onerror = () => { this.failed.push(src); finish(); };
            im.src = src;
        }))).then(procReady);
    },

    poster: null,
    // poster opsional buatan pemain (assets/images/poster.jpg/.png/.webp) - tidak dianggap error kalau tidak ada
    loadPoster() {
        if (this.poster) return Promise.resolve(true);
        const files = CONFIG.POSTER_FILES || [];
        return files.reduce((p, f) => p.then(ok => ok ? ok : new Promise(res => {
            const im = new Image(); im.onload = () => { this.poster = im; res(true); }; im.onerror = () => res(false); im.src = f;
        })), Promise.resolve(false));
    },
};

const Sprites = {
    /**
     * Gambar sprite dengan titik anchor (kaki / tengah) tepat di (x, y).
     * opts: sx, sy (skala), flip, rot (radian), pivot [px,py] (titik putar relatif anchor),
     *       alpha
     */
    draw(ctx, name, x, y, o = {}) {
        const d = SPRITE_DEFS[name], im = Assets.img[name];
        if (!d) return;
        const E = EXPORT_SCALE;
        const sx = (o.sx !== undefined ? o.sx : (o.s !== undefined ? o.s : 1));
        const sy = (o.sy !== undefined ? o.sy : (o.s !== undefined ? o.s : 1));
        ctx.save();
        if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
        ctx.translate(x, y);
        if (o.rot) {
            const p = o.pivot || [0, 0];
            ctx.translate(p[0], p[1]); ctx.rotate(o.rot); ctx.translate(-p[0], -p[1]);
        }
        ctx.scale(sx * (o.flip ? -1 : 1), sy);
        if (im) {
            ctx.drawImage(im, -d.ax / E, -d.ay / E, d.w / E, d.h / E);
        } else {
            // aset hilang -> kotak magenta + nama, supaya gampang ketahuan
            ctx.fillStyle = 'rgba(255,0,255,.6)';
            ctx.fillRect(-d.ax / E, -d.ay / E, d.w / E, d.h / E);
            ctx.fillStyle = '#fff'; ctx.font = '10px monospace'; ctx.fillText(name, -d.ax / E, -d.ay / E + 12);
        }
        ctx.restore();
    },

    // ukuran tampil (px logis)
    w(name) { return SPRITE_DEFS[name].w / EXPORT_SCALE; },
    h(name) { return SPRITE_DEFS[name].h / EXPORT_SCALE; },
};
