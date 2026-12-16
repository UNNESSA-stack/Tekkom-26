///////////////////////////////////////////////
///////////////// PROCART.JS //////////////////
///////////////////////////////////////////////
// procart.js - SPRINT 5: sprite buatan kode (piksel-art) untuk Pulpen Laser: 'item_gun' (item di jalan)
// dan 'icon_gun' (ikon HUD berlatar lingkaran). Didaftarkan ke SPRITE_DEFS / Assets.img supaya dipakai
// persis seperti sprite lain. Mau diganti gambar sendiri? Taruh assets/sprites/item_gun.png & icon_gun.png
// lalu tambahkan ke manifest.js -> entri buatan kode ini otomatis tidak dipakai (lihat ProcArt.init).
const ProcArt = {
    // gambar vektor kecil -> ambang alpha -> garis tepi gelap -> perbesar x4 tanpa smoothing (tampak piksel-art)
    _pixelate(grid, drawFn, outline) {
        const cv = document.createElement('canvas'); cv.width = cv.height = grid;
        const c = cv.getContext('2d'); drawFn(c, grid);
        const id = c.getImageData(0, 0, grid, grid), d = id.data, n = grid * grid;
        const solid = new Uint8Array(n);
        for (let i = 0; i < n; i++) { solid[i] = d[i * 4 + 3] > 120 ? 1 : 0; d[i * 4 + 3] = solid[i] ? 255 : 0; }
        const o = outline || [28, 18, 64];
        for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) {
            const i = y * grid + x; if (solid[i]) continue;
            let near = false;
            for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
                const xx = x + dx, yy = y + dy;
                if (xx >= 0 && yy >= 0 && xx < grid && yy < grid && solid[yy * grid + xx]) { near = true; break; }
            }
            if (near) { d[i * 4] = o[0]; d[i * 4 + 1] = o[1]; d[i * 4 + 2] = o[2]; d[i * 4 + 3] = 255; }
        }
        c.putImageData(id, 0, 0);
        const out = document.createElement('canvas'); out.width = out.height = grid * 4;
        const oc = out.getContext('2d'); oc.imageSmoothingEnabled = false; oc.drawImage(cv, 0, 0, grid * 4, grid * 4);
        return out;
    },

    _pen(c, g, k, ox, oy) {            // pulpen miring (ujung ke kanan-atas), k = skala, (ox, oy) = geser
        c.save(); c.translate(ox, oy); c.scale(k, k);
        const seg = (x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
        seg(5, 23, 20, 8, 5.2, '#7a42f0');                // badan
        seg(6.2, 21.8, 18.6, 9.4, 1.6, '#b58cff');        // kilau badan
        seg(4.4, 23.6, 8.6, 19.4, 5.8, '#ffd23f');        // ring emas
        seg(9.5, 18.5, 11, 17, 5.6, '#d9c8ff');           // ring tipis
        seg(11.4, 12.6, 15.4, 8.6, 1.4, '#c8d0dc');       // klip perak
        seg(20, 8, 23.2, 4.8, 3.8, '#3b3550');            // moncong
        c.fillStyle = '#7ff4ff'; c.beginPath(); c.arc(24.6, 3.6, 2.7, 0, Math.PI * 2); c.fill();     // bola laser
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(24.2, 3.2, 1.2, 0, Math.PI * 2); c.fill();
        c.restore();
    },

    _make(name, w, h, cv) {
        SPRITE_DEFS[name] = { file: '', w, h, ax: Math.round(w / 2), ay: Math.round(h / 2), proc: true };
        Assets.img[name] = cv;
    },

    init() {
        if (!SPRITE_DEFS.item_gun || SPRITE_DEFS.item_gun.proc) {
            this._make('item_gun', 112, 112, this._pixelate(28, (c, g) => this._pen(c, g, 1, 0, 0)));
            this._make('icon_gun', 116, 116, this._pixelate(29, (c, g) => {
                const r = g / 2;                              // lencana bulat navy berbingkai perak, seperti ikon power-up lain
                c.fillStyle = '#c9d6ec'; c.beginPath(); c.arc(r, r, r - 0.6, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#17285a'; c.beginPath(); c.arc(r, r, r - 2.4, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#26418a'; c.beginPath(); c.arc(r, r - 1.2, r - 4.6, Math.PI, Math.PI * 2); c.fill();
                this._pen(c, g, 0.62, 5.6, 5.8);
            }, [20, 30, 70]));
        }
    },
};
