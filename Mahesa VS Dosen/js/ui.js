///////////////////////////////////////////////
//////////////////// UI.JS ////////////////////
///////////////////////////////////////////////
// ui.js - Semua tampilan antarmuka digambar di canvas (ikut ter-scale
// bersama game, jadi aman di HP maupun laptop). Tombol memakai sprite
// asli: btn_play, btn_retry, btn_pause, btn_mute, papan ui_board, dll.
const UI = {
    buttons: [],     // diisi ulang tiap frame oleh drawButton()
    actions: {},     // id tombol -> fungsi (diisi main.js)
    pressed: null,
    hover: null,
    canvas: null,
    FONT: '"Press Start 2P", monospace',

    init(canvas) {
        this.canvas = canvas;
        Input.onPointer = (type, x, y) => this._pointer(type, x, y);
    },

    beginFrame() { this.buttons.length = 0; },

    ///////////////////////////////////////////////
    ///////////////// HIT TESTING /////////////////
    ///////////////////////////////////////////////
    _hit(x, y) {
        for (let i = this.buttons.length - 1; i >= 0; i--) {
            const b = this.buttons[i];
            if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
        }
        return null;
    },
    _pointer(type, x, y) {
        const b = this._hit(x, y);
        if (type === 'move') {
            this.hover = b ? b.id : null;
            this.canvas.style.cursor = b ? 'pointer' : 'default';
            return false;
        }
        if (type === 'down') { if (b) { this.pressed = b.id; return true; } return false; }
        if (type === 'up') {
            const p = this.pressed; this.pressed = null;
            if (p && b && b.id === p) { Sound.play('click'); if (this.actions[p]) this.actions[p](); else if (this.onDynamic) this.onDynamic(p); }
            return true;
        }
        return false;
    },

    ///////////////////////////////////////////////
    /////////////// END HIT TESTING ///////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////// HELPER GAMBAR ////////////////
    ///////////////////////////////////////////////
    text(ctx, str, x, y, o = {}) {
        ctx.save();
        ctx.font = (o.size || 16) + 'px ' + this.FONT;
        ctx.textAlign = o.align || 'center';
        ctx.textBaseline = o.baseline || 'middle';
        ctx.lineJoin = 'round';
        if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(str, x + (o.sd || 3), y + (o.sd || 3)); }
        if (o.stroke) { ctx.lineWidth = o.strokeW || 4; ctx.strokeStyle = o.stroke; ctx.strokeText(str, x, y); }
        ctx.fillStyle = o.color || '#fff';
        ctx.fillText(str, x, y);
        ctx.restore();
    },

    roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    },

    panel(ctx, x, y, w, h) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.32)'; this.roundRect(ctx, x + 3, y + 6, w, h, 16); ctx.fill();
        const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#2a46a0'); g.addColorStop(1, '#0d1a47');
        ctx.fillStyle = g; ctx.strokeStyle = '#0b1030'; ctx.lineWidth = 6; this.roundRect(ctx, x, y, w, h, 16); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; this.roundRect(ctx, x, y, w, h, 16); ctx.stroke();
        ctx.restore();
    },


    dim(ctx, a) { ctx.save(); ctx.fillStyle = 'rgba(8,12,30,' + a + ')'; ctx.fillRect(-20, -20, CONFIG.W + 40, CONFIG.H + 40); ctx.restore(); },

    // Tombol bergambar. Mendaftarkan area klik + efek hover/tekan.
    button(ctx, id, sprite, cx, cy, o = {}) {
        const sc = (o.scale || 1) * (this.pressed === id ? 0.92 : (this.hover === id ? 1.05 : 1));
        const w = Sprites.w(sprite) * (o.scale || 1), h = Sprites.h(sprite) * (o.scale || 1);
        this.buttons.push({ id, x: cx - w / 2, y: cy - h / 2, w, h });
        Sprites.draw(ctx, sprite, cx, cy, { s: sc, alpha: o.alpha });
    },


    ///////////////////////////////////////////////
    ////////////// END HELPER GAMBAR //////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ////////////////// SPRINT 5 ///////////////////
    ///////////////////////////////////////////////
    SCHEME: {
        green:  ['#8cf070', '#2fa83f', '#0f4a1a'], blue:   ['#7cc0ff', '#2a6fe0', '#0f2a70'], red:    ['#ff9a8a', '#e03b2f', '#6e1010'],
        purple: ['#c9a6ff', '#7a4cff', '#321580'], gold:   ['#ffe98a', '#f2b01e', '#7a4c04'], gray:   ['#c4cad6', '#808899', '#363d4c'],
        teal:   ['#7cf5e6', '#1fb5a5', '#0a4f48'], orange: ['#ffc77a', '#ee7d1b', '#6e3004'], navy:   ['#4a6cc0', '#273f88', '#0c1636'],
    },

    /**
     * Tombol kaca 3D. o: { label, icon, color, layout:'col'|'row'|'solo', size, badge, enabled, pulse, r }
     * Tombol yang enabled:false digambar abu-abu dan tidak bisa diklik.
     */
    gbtn(ctx, id, cx, cy, w, h, o = {}) {
        const on = o.enabled !== false, pr = on && this.pressed === id, hv = on && this.hover === id;
        if (on) this.buttons.push({ id, x: cx - w / 2, y: cy - h / 2, w, h });
        const t = performance.now() / 1000;
        let sc = pr ? 0.94 : hv ? 1.05 : 1; if (o.pulse && on) sc *= 1 + 0.035 * Math.sin(t * 5);
        const c = this.SCHEME[on ? (o.color || 'blue') : 'gray'];
        const r = Math.min(o.r || 16, h * 0.32), d = Math.max(4, Math.round(h * 0.075));
        ctx.save(); ctx.translate(cx, cy + (pr ? d * 0.4 : 0)); ctx.scale(sc, sc);
        const x = -w / 2, y = -h / 2 - d / 2;
        if (o.glow && on) {   // cahaya lonjong: gradien radial di-skala, berhenti 0 jauh sebelum tepi kotak -> tidak ada tepi persegi
            const R = w * 0.78; ctx.save(); ctx.scale(1, h * 1.05 / R);
            const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
            [[0, .42], [.25, .30], [.5, .15], [.75, .05], [1, 0]].forEach(q => gl.addColorStop(q[0], 'rgba(255,240,150,' + q[1] + ')'));
            ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        ctx.fillStyle = 'rgba(0,0,0,.35)'; this.roundRect(ctx, x + 3, y + d + 6, w, h, r); ctx.fill();
        ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = '#0b1030';
        ctx.fillStyle = c[2]; this.roundRect(ctx, x, y + d, w, h, r); ctx.fill(); ctx.stroke();
        const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
        ctx.fillStyle = g; this.roundRect(ctx, x, y, w, h, r); ctx.fill(); ctx.stroke();
        const gl2 = ctx.createLinearGradient(0, y, 0, y + h * 0.5); gl2.addColorStop(0, 'rgba(255,255,255,.55)'); gl2.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gl2; this.roundRect(ctx, x + 5, y + 4, w - 10, h * 0.46, r * 0.7); ctx.fill();
        const txt = on ? '#ffffff' : '#e8ebf2', lay = o.layout || (o.icon && o.label ? 'col' : o.icon ? 'solo' : 'text');
        const lab = (str, px, py, sz) => this.text(ctx, str, px, py, { size: sz, color: txt, stroke: c[2], strokeW: Math.max(4, sz * 0.4) });
        if (lay === 'col') { this.icon(ctx, o.icon, 0, y + h * 0.36, h * 0.46); lab(o.label, 0, y + h * 0.80, o.size || Math.max(9, Math.round(h * 0.135))); }
        else if (lay === 'row') { const is = h * 0.5; this.icon(ctx, o.icon, x + h * 0.55, y + h / 2, is); lab(o.label, h * 0.3, y + h / 2 + 1, o.size || Math.round(h * 0.28)); }
        else if (lay === 'solo') this.icon(ctx, o.icon, 0, y + h / 2, h * (o.iconK || 0.56));
        else lab(o.label, 0, y + h / 2 + 1, o.size || Math.round(h * 0.3));
        if (o.badge && on) {
            const bx = w / 2 - 8, by = y + 8, bp = 1 + 0.12 * Math.sin(t * 6);
            ctx.save(); ctx.translate(bx, by); ctx.scale(bp, bp);
            ctx.fillStyle = '#ff3b3b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
            this.text(ctx, String(o.badge), bx, by + 1, { size: 12, color: '#fff' });
        }
        ctx.restore();
    },

    // Ikon vektor. name: play gear trophy chart bag help back close coin check lock sound music fullscreen trash flag bolt book cap plane bus clock star heart
    icon(ctx, name, cx, cy, s, col) {
        const ALIAS = { run: 'flag', laser: 'bolt', boss: 'book' };
        name = ALIAS[name] || name; col = col || '#ffffff';
        ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#10183a'; ctx.lineWidth = 0.11;
        const F = (fill, rule) => { ctx.fillStyle = fill || col; ctx.fill(rule); ctx.stroke(); };
        const P = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };
        const RR = (x, y, w, h, r) => this.roundRect(ctx, x, y, w, h, r);
        switch (name) {
            case 'play': P([[-.26, -.4], [.4, 0], [-.26, .4]]); F(); break;
            case 'gear': {
                ctx.beginPath();
                for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; [[-.3, .34], [-.17, .47], [.17, .47], [.3, .34]].forEach((q, i) => { const px = Math.cos(a + q[0]) * q[1], py = Math.sin(a + q[0]) * q[1]; (k === 0 && i === 0) ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }); }
                ctx.closePath(); ctx.moveTo(.17, 0); ctx.arc(0, 0, .17, 0, Math.PI * 2, true); F(col, 'evenodd'); break;
            }
            case 'trophy':
                ctx.beginPath(); ctx.arc(-.3, -.12, .13, Math.PI * .5, Math.PI * 1.5); ctx.moveTo(.3, -.25); ctx.arc(.3, -.12, .13, -Math.PI * .5, Math.PI * .5); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-.28, -.4); ctx.lineTo(.28, -.4); ctx.lineTo(.28, -.1); ctx.quadraticCurveTo(.28, .16, 0, .2); ctx.quadraticCurveTo(-.28, .16, -.28, -.1); ctx.closePath(); F('#ffd23f');
                ctx.beginPath(); RR(-.06, .18, .12, .14, .02); F('#e8a81c'); ctx.beginPath(); RR(-.22, .32, .44, .12, .04); F('#ffd23f'); break;
            case 'chart':
                ctx.beginPath(); RR(-.4, .0, .22, .44, .03); F('#7cc0ff'); ctx.beginPath(); RR(-.11, -.22, .22, .66, .03); F('#7dff6a'); ctx.beginPath(); RR(.18, -.44, .22, .88, .03); F('#ffd23f'); break;
            case 'bag':
                ctx.beginPath(); ctx.arc(0, -.12, .17, Math.PI, 0); ctx.lineWidth = 0.09; ctx.stroke(); ctx.lineWidth = 0.11;
                P([[-.36, -.1], [.36, -.1], [.42, .42], [-.42, .42]]); F('#ff9a3c'); ctx.beginPath(); ctx.arc(-.14, 0, .04, 0, 7); ctx.arc(.14, 0, .04, 0, 7); ctx.fillStyle = '#10183a'; ctx.fill(); break;
            case 'help': ctx.beginPath(); ctx.arc(0, 0, .45, 0, Math.PI * 2); F('#ffd23f'); this.text(ctx, '?', 0, 0.03, { size: 0.62, color: '#10183a' }); break;
            case 'pause': ctx.beginPath(); RR(-.3, -.36, .22, .72, .05); F(); ctx.beginPath(); RR(.08, -.36, .22, .72, .05); F(); break;
            case 'left': P([[.26, -.4], [-.4, 0], [.26, .4]]); F(); break;
            case 'back': P([[-.42, 0], [-.02, -.38], [-.02, -.16], [.4, -.16], [.4, .16], [-.02, .16], [-.02, .38]]); F(); break;
            case 'close': ctx.lineWidth = 0.2; ctx.strokeStyle = '#10183a'; ctx.beginPath(); ctx.moveTo(-.28, -.28); ctx.lineTo(.28, .28); ctx.moveTo(.28, -.28); ctx.lineTo(-.28, .28); ctx.stroke();
                ctx.lineWidth = 0.1; ctx.strokeStyle = col; ctx.stroke(); break;
            case 'coin': ctx.beginPath(); ctx.arc(0, 0, .44, 0, Math.PI * 2); F('#ffc928'); ctx.beginPath(); ctx.arc(0, 0, .28, 0, Math.PI * 2); ctx.lineWidth = 0.07; ctx.stroke(); this.text(ctx, 'C', 0, 0.02, { size: 0.36, color: '#a5650a' }); break;
            case 'check': ctx.lineWidth = 0.2; ctx.beginPath(); ctx.moveTo(-.32, 0); ctx.lineTo(-.08, .26); ctx.lineTo(.36, -.28); ctx.stroke(); ctx.lineWidth = 0.1; ctx.strokeStyle = '#7dff6a'; ctx.stroke(); break;
            case 'lock': ctx.beginPath(); ctx.arc(0, -.08, .2, Math.PI, 0); ctx.lineWidth = 0.09; ctx.stroke(); ctx.lineWidth = 0.11; ctx.beginPath(); RR(-.3, -.08, .6, .5, .07); F('#c4cad6'); break;
            case 'sound': P([[-.4, -.14], [-.2, -.14], [.05, -.38], [.05, .38], [-.2, .14], [-.4, .14]]); F(); ctx.beginPath(); ctx.arc(.05, 0, .22, -.9, .9); ctx.arc(.05, 0, .38, .9, -.9, true); ctx.lineWidth = .07; ctx.stroke(); break;
            case 'music': ctx.beginPath(); ctx.arc(-.18, .28, .16, 0, 7); F(); ctx.beginPath(); RR(-.04, -.42, .09, .7, .02); F(); P([[.05, -.42], [.38, -.3], [.38, -.1], [.05, -.2]]); F(); break;
            case 'fullscreen': ctx.lineWidth = .14; ctx.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(q => { ctx.moveTo(q[0] * .38, q[1] * .16); ctx.lineTo(q[0] * .38, q[1] * .38); ctx.lineTo(q[0] * .16, q[1] * .38); }); ctx.strokeStyle = '#10183a'; ctx.lineWidth = .24; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = .12; ctx.stroke(); break;
            case 'trash': ctx.beginPath(); RR(-.3, -.22, .6, .66, .06); F(); ctx.beginPath(); RR(-.38, -.36, .76, .1, .03); F(); ctx.beginPath(); RR(-.1, -.46, .2, .1, .03); F(); break;
            case 'flag': ctx.beginPath(); RR(-.34, -.44, .08, .9, .03); F('#e8e8f0'); P([[-.26, -.42], [.4, -.22], [-.26, .0]]); F('#ff4a4a'); break;
            case 'bolt': P([[.12, -.46], [-.28, .06], [-.02, .06], [-.12, .46], [.3, -.1], [.04, -.1]]); F('#ffd23f'); break;
            case 'book': ctx.beginPath(); RR(-.38, -.36, .76, .72, .06); F('#4a8cff'); ctx.beginPath(); RR(-.28, -.26, .5, .52, .03); F('#fff'); ctx.beginPath(); ctx.moveTo(-.18, -.1); ctx.lineTo(.12, -.1); ctx.moveTo(-.18, .06); ctx.lineTo(.12, .06); ctx.lineWidth = .06; ctx.stroke(); break;
            case 'cap': P([[0, -.3], [.46, -.08], [0, .14], [-.46, -.08]]); F('#3a3a55'); ctx.beginPath(); RR(-.24, .06, .48, .22, .06); F('#3a3a55'); ctx.lineWidth = .07; ctx.beginPath(); ctx.moveTo(.4, -.04); ctx.lineTo(.4, .26); ctx.strokeStyle = '#ffd23f'; ctx.stroke(); break;
            case 'plane': P([[.46, 0], [.1, -.1], [-.05, -.42], [-.2, -.42], [-.12, -.08], [-.34, -.08], [-.42, -.24], [-.5, -.24], [-.42, 0], [-.5, .24], [-.42, .24], [-.34, .08], [-.12, .08], [-.2, .42], [-.05, .42], [.1, .1]]); F(); break;
            case 'bus': ctx.beginPath(); RR(-.46, -.28, .92, .52, .08); F('#ffd23f'); ctx.beginPath(); RR(-.38, -.2, .3, .2, .03); F('#bfe4ff'); ctx.beginPath(); RR(-.04, -.2, .3, .2, .03); F('#bfe4ff'); ctx.beginPath(); ctx.arc(-.26, .26, .1, 0, 7); F('#333'); ctx.beginPath(); ctx.arc(.26, .26, .1, 0, 7); F('#333'); break;
            case 'clock': ctx.beginPath(); ctx.arc(0, 0, .44, 0, 7); F('#fff'); ctx.lineWidth = .09; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -.26); ctx.moveTo(0, 0); ctx.lineTo(.2, .1); ctx.stroke(); break;
            case 'star': ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .2 : .46; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); F('#ffd23f'); break;
            case 'heart': ctx.beginPath(); ctx.moveTo(0, .4); ctx.bezierCurveTo(-.6, -.05, -.3, -.5, 0, -.18); ctx.bezierCurveTo(.3, -.5, .6, -.05, 0, .4); F('#ff4a5a'); break;
        }
        ctx.restore();
    },

    // Jendela modal. Mengembalikan area isi {x,y,w,h}. Tombol X (id 'close') kecuali o.noClose.
    window(ctx, x, y, w, h, title, o = {}) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.45)'; this.roundRect(ctx, x + 6, y + 12, w, h, 28); ctx.fill();
        const gb = ctx.createLinearGradient(0, y, 0, y + h); gb.addColorStop(0, '#ffe27a'); gb.addColorStop(1, '#d08a14');
        ctx.fillStyle = gb; ctx.strokeStyle = '#0b1030'; ctx.lineWidth = 4; this.roundRect(ctx, x, y, w, h, 28); ctx.fill(); ctx.stroke();
        const gn = ctx.createLinearGradient(0, y, 0, y + h); gn.addColorStop(0, '#2a46a0'); gn.addColorStop(1, '#0d1a47');
        ctx.fillStyle = gn; this.roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 21); ctx.fill(); ctx.stroke();
        ctx.save(); this.roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 21); ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,.045)'; for (let i = -h; i < w; i += 46) { ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + 22, y + h); ctx.lineTo(x + i + 22 + h, y); ctx.lineTo(x + i + h, y); ctx.fill(); }
        ctx.restore();
        // pita judul
        const tw = Math.max(280, title.length * 26 + 90), tx = x + w / 2 - tw / 2, ty = y - 30;
        ctx.fillStyle = '#0b1030'; this.roundRect(ctx, tx - 3, ty + 7, tw + 6, 66, 18); ctx.fill();
        const gt = ctx.createLinearGradient(0, ty, 0, ty + 62); gt.addColorStop(0, '#5b8dff'); gt.addColorStop(1, '#2150c8');
        ctx.fillStyle = gt; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; this.roundRect(ctx, tx, ty, tw, 62, 16); ctx.fill(); ctx.stroke();
        this.text(ctx, title, x + w / 2, ty + 33, { size: o.titleSize || 26, color: '#fff', stroke: '#0b1030', strokeW: 8 });
        ctx.restore();
        if (!o.noClose) this.gbtn(ctx, 'close', x + w - 30, y + 14, 56, 56, { icon: 'close', color: 'red', layout: 'solo', iconK: 0.7 });
        return { x: x + 24, y: y + 54, w: w - 48, h: h - 78 };
    },

    // Saklar on/off
    toggle(ctx, id, cx, cy, on) {
        const w = 96, h = 46, t = performance.now() / 1000;
        this.buttons.push({ id, x: cx - w / 2, y: cy - h / 2, w, h });
        ctx.save(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#0b1030';
        ctx.fillStyle = on ? '#2fa83f' : '#6b7388'; this.roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + (on ? w / 2 - h / 2 : -w / 2 + h / 2), cy, h / 2 - 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        this.text(ctx, on ? 'ON' : 'OFF', cx + (on ? -14 : 14), cy + 1, { size: 12, color: '#fff', stroke: '#0b1030', strokeW: 4 });
    },

    // Bar progres bulat
    pbar(ctx, x, y, w, h, frac, c1, c2) {
        frac = Math.max(0, Math.min(1, frac));
        ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b1030';
        ctx.fillStyle = '#0a1230'; this.roundRect(ctx, x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
        if (frac > 0.01) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1 || '#9bff7a'); g.addColorStop(1, c2 || '#2fa83f'); ctx.fillStyle = g; this.roundRect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * frac), h - 4, (h - 4) / 2); ctx.fill(); }
        ctx.restore();
    },

    // Kapsul koin: ikon + angka
    coinChip(ctx, x, y, w, h, val) {
        ctx.save(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#0b1030';
        ctx.fillStyle = 'rgba(8,16,48,.88)'; this.roundRect(ctx, x, y, w, h, h / 2); ctx.fill(); ctx.stroke(); ctx.restore();
        this.icon(ctx, 'coin', x + h / 2 + 2, y + h / 2, h * 0.82);
        this.text(ctx, String(val), x + w - 16, y + h / 2 + 1, { size: Math.round(h * 0.42), align: 'right', color: '#ffe14a', stroke: '#3a2400', strokeW: 5 });
    },

    // Teks dibungkus per baris (return jumlah baris)
    wrap(ctx, str, x, y, maxW, lh, o) {
        ctx.save(); ctx.font = ((o && o.size) || 10) + 'px ' + this.FONT;
        const words = str.split(' '); let line = '', n = 0;
        for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { this.text(ctx, line, x, y + n * lh, o); line = w; n++; } else line = test; }
        if (line) { this.text(ctx, line, x, y + n * lh, o); n++; }
        ctx.restore(); return n;
    },

    dim(ctx, a) { ctx.fillStyle = 'rgba(4,8,28,' + (a === undefined ? 0.62 : a) + ')'; ctx.fillRect(0, 0, CONFIG.W, CONFIG.H); },
    ///////////////////////////////////////////////
    //////////////// END SPRINT 5 /////////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////// LAYAR POSTER SAAT ASET DIMUAT ////////
    ///////////////////////////////////////////////
    drawLoading(ctx, progress) {
        this.drawPoster(ctx);
        // garis kemajuan tipis di bagian bawah layar
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, CONFIG.H - 8, CONFIG.W, 8);
        ctx.fillStyle = '#5bd14e'; ctx.fillRect(0, CONFIG.H - 8, CONFIG.W * progress, 8);
    },

    // Petunjuk singkat di atas jalan (muncul sekali per jenis rintangan/item)
    drawHint(ctx, h) {
        const a = Math.max(0, Math.min(1, h.t / 0.25, (h.dur - h.t) / 0.4));
        ctx.save(); ctx.globalAlpha = a;
        ctx.font = '14px ' + this.FONT; const w = ctx.measureText(h.text).width + 48, x = 640 - w / 2, y = 252;
        this.panel(ctx, x, y, w, 46);
        this.text(ctx, h.text, 640, y + 24, { size: 14, color: '#ffe9a0', stroke: '#14213d', strokeW: 5 });
        ctx.restore();
    },

    ///////////////////////////////////////////////
    ////// END LAYAR POSTER SAAT ASET DIMUAT //////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ////////////// HUD SAAT BERMAIN ///////////////
    ///////////////////////////////////////////////
    drawHUD(ctx, game) {
        this.panel(ctx, 24, 18, 300, 74);
        this.text(ctx, 'SEMESTER ' + game.semester, 42, 38, { size: 11, color: '#f2c230', align: 'left' });
        this.text(ctx, 'REKOR ' + Math.floor(Math.max(Store.data.best, game.score)), 306, 38, { size: 10, color: '#9fb4e6', align: 'right' });
        const dstr = String(Math.floor(game.score));
        this.text(ctx, dstr, 42, 68, { size: 28, color: '#fff', align: 'left', stroke: '#000', strokeW: 5 });
        ctx.save(); ctx.font = '28px ' + this.FONT; const w = ctx.measureText(dstr).width; ctx.restore();
        this.text(ctx, 'm', 42 + w + 10, 72, { size: 16, color: '#f2c230', align: 'left' });

        const cp = 1 + Math.max(0, game.coinPulse) * 1.2;
        ctx.save(); ctx.translate(112, 126); ctx.scale(cp, cp); ctx.translate(-112, -126);
        this.coinChip(ctx, 24, 104, 176, 44, game.coins); ctx.restore();

    ///////////////////////////////////////////////
    //////////// END HUD SAAT BERMAIN /////////////
    ///////////////////////////////////////////////

        ///////////////////////////////////////////////
        ////////////////// SPRINT 3 ///////////////////
        ///////////////////////////////////////////////
        let ix = 52; const iy = 204;
        if (Power.shield) { Sprites.draw(ctx, 'icon_shield', ix, iy, { s: 0.85 }); ix += 62; }
        if (Power.magnetT > 0) {
            Sprites.draw(ctx, 'icon_magnet', ix, iy, { s: 0.85 });
            this.miniBar(ctx, ix - 22, iy + 28, 44, Power.magnetT / Power.magnetMax);
            ix += 62;
        }
        if (Power.gunT > 0) {
            Sprites.draw(ctx, 'icon_gun', ix, iy, { s: 0.85 });
            this.miniBar(ctx, ix - 22, iy + 28, 44, Power.gunT / Power.gunMax, '#b57bff');
            ix += 62;
        }
        if (Power.hasKey && !game.player.shuttle && !Plane.active) {
            this.button(ctx, 'shuttle', 'icon_key', ix, iy, { scale: 0.85 * (1 + 0.06 * Math.sin(game.t * 8)) });
            this.text(ctx, 'Q', ix, iy + 38, { size: 10, color: '#fff', stroke: '#000', strokeW: 4 });
            ix += 62;
        }
        // hati "nyawa" saat terbang
        if (Plane.active) {
            for (let i = 0; i < CONFIG.PLANE_HP; i++) Sprites.draw(ctx, 'hud_heart', 214 + i * 42, 112, { alpha: i < Plane.hp ? 1 : 0.2 });
        } else if (game.player.shuttle) {                       // nyawa Shuttle
            for (let i = 0; i < CONFIG.SHUTTLE_HP; i++) Sprites.draw(ctx, 'hud_heart', 214 + i * 42, 112, { alpha: i < Power.shuttleHp ? 1 : 0.2 });
        }
        // bar durasi utama: pesawat > shuttle > magnet
        let frac = null;
        if (Plane.active && Plane.phase === 'fly') frac = Plane.left / Plane.maxLeft;
        else if (game.player.shuttle && !Plane.active) frac = Power.shuttleT / Power.shuttleMax;
        else if (Power.gunT > 0) frac = Power.gunT / Power.gunMax;
        else if (Power.magnetT > 0) frac = Power.magnetT / Power.magnetMax;
        const bossUi = Boss.active && Boss.phase !== 'warning';
        let kind = 'cyan';
        if (Plane.active && Plane.phase === 'fly') kind = 'green';
        else if (game.player.shuttle && !Plane.active) kind = 'yellow';
        else if (Power.gunT > 0) kind = 'violet';
        if (frac !== null) this.powerBar(ctx, frac, game.t, kind, bossUi ? 112 : 0);
        if (bossUi) this.bossBar(ctx, Boss.hp, Boss.maxHp, game.t, Math.max(0, Boss.flash));
        if (Boss.active && Boss.phase === 'warning') this.drawBossWarning(ctx, game.t, Boss.t);
        if (Plane.active && Plane.hintT > 0) this.text(ctx, 'TAHAN SPASI / TAP = NAIK     S / SWIPE = TURUN', 640, 690, { size: 13, color: '#fff', stroke: '#000', strokeW: 5 });
        if (game.bn) this.drawBanner(ctx, game.bn);
        if (game.hintObj) this.drawHint(ctx, game.hintObj);

        this.gbtn(ctx, 'pause', 1236, 50, 66, 66, { icon: 'pause', layout: 'solo', color: 'gold', iconK: 0.6 });
        this.gbtn(ctx, 'mute', 1156, 50, 66, 66, { icon: Sound.muted ? 'close' : 'sound', layout: 'solo', color: Sound.muted ? 'gray' : 'blue', iconK: 0.6 });
    },

    // Area "palung" bar pada sprite (px sprite diekspor, hasil pengukuran gambar hud_power / hud_boss)
    BAR: {
        power: { x0: 90, y0: 33, x1: 460, y1: 67, clock: [48, 52.5, 19], segs: 20, gap: 1.5 },
        boss:  { x0: 168, y0: 54, x1: 698, y1: 128, face: [97, 92, 58], segs: 5, gap: 5 },
    },
    COLORS: {
        cyan:   ['#a8f4ff', '#3ec8ff', '#1678d0'],
        yellow: ['#fff4a8', '#ffd23e', '#d98a16'],
        violet: ['#e6c8ff', '#a45cff', '#5b2bb8'],
        green:  ['#c4ffb8', '#5be85b', '#1f9d3a'],
        red:    ['#ff9a9a', '#e8222e', '#9a0f1c'],
        warn:   ['#ffd0a0', '#ff7a2a', '#b02a0a'],
    },

    // Menggambar isi bar: palung gelap, segmen bergradasi, kilau berjalan, ujung isi berdenyut
    _fillBar(ctx, T, x, y, frac, t, colors, flashIdx, flash) {
        const E = EXPORT_SCALE;
        const x0 = x + T.x0 / E, y0 = y + T.y0 / E, w = (T.x1 - T.x0) / E, h = (T.y1 - T.y0) / E;
        frac = Math.max(0, Math.min(1, frac));
        ctx.save();
        ctx.fillStyle = '#070d22'; ctx.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);       // tutup isi bawaan gambar -> palung kosong
        const sw = w / T.segs, filled = frac * T.segs;
        for (let i = 0; i < T.segs; i++) {
            const f = Math.max(0, Math.min(1, filled - i)), sx = x0 + i * sw + T.gap / 2, wd = sw - T.gap;
            ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(sx, y0 + 2, wd, h - 4);   // slot kosong
            if (i === flashIdx && flash > 0) {                                           // segmen yang baru hilang berkedip putih
                ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, flash * 2.2).toFixed(2) + ')'; ctx.fillRect(sx, y0 + 2, wd, h - 4);
            }
            if (f <= 0) continue;
            const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
            g.addColorStop(0, colors[0]); g.addColorStop(0.5, colors[1]); g.addColorStop(1, colors[2]);
            ctx.fillStyle = g; ctx.fillRect(sx, y0 + 2, wd * f, h - 4);
            const a = 0.32 * Math.max(0, Math.sin(t * 6 - i * (T.segs > 8 ? 0.6 : 1.4)));   // kilau merambat antar segmen
            if (a > 0.01) { ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')'; ctx.fillRect(sx, y0 + 2, wd * f, (h - 4) * 0.45); }
        }
        if (frac > 0.001) {                                                            // ujung isi: garis terang berdenyut
            const ex = x0 + w * frac;
            ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(t * 12)).toFixed(3) + ')'; ctx.fillRect(ex - 1.5, y0, 2, h);
        }
        ctx.restore();
    },

    // Bar durasi power-up / shuttle / pesawat. kind: cyan (magnet) | yellow (shuttle) | green (pesawat)
    powerBar(ctx, frac, t, kind, yOff) {
        const d = SPRITE_DEFS.hud_power, E = EXPORT_SCALE, T = this.BAR.power;
        const x = 640 - d.w / E / 2, y = 10 + (yOff || 0);
        const low = frac < 0.25;
        let colors = this.COLORS[kind || 'cyan'];
        if (low) colors = Math.floor(t * 6) % 2 === 0 ? this.COLORS.warn : this.COLORS.red;
        Sprites.draw(ctx, 'hud_power', x, y);
        this._fillBar(ctx, T, x, y, frac, t, colors, -1, 0);
        // jam: jarum detik berdetak, jarum jam pelan
        const [cx, cy, r] = T.clock, X = x + cx / E, Y = y + cy / E, R = r / E;
        ctx.save();
        ctx.fillStyle = '#f6ecd6'; ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1c2a4a'; ctx.lineCap = 'round';
        ctx.lineWidth = 1.5; const a1 = Math.floor(t * (low ? 16 : 10)) * Math.PI / 6 - Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(a1) * R * 0.85, Y + Math.sin(a1) * R * 0.85); ctx.stroke();
        ctx.lineWidth = 2; const a2 = t * 0.4 - Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(a2) * R * 0.5, Y + Math.sin(a2) * R * 0.5); ctx.stroke();
        ctx.restore();
        if (low) {                                                                     // waktu hampir habis: bingkai berpendar merah
            ctx.save(); ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 12); ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 3;
            this.roundRect(ctx, x + 1, y + 1, d.w / E - 2, d.h / E - 2, 12); ctx.stroke(); ctx.restore();
        }
    },

    // Bar HP Boss "Professor's Tenure" (5 segmen besar)
    bossBar(ctx, hp, maxHp, t, flash) {
        const d = SPRITE_DEFS.hud_boss, E = EXPORT_SCALE, T = this.BAR.boss;
        const x = 640 - d.w / E / 2 + (flash > 0 ? (Math.random() * 2 - 1) * 5 * flash : 0), y = 8;
        const T2 = Object.assign({}, T, { segs: maxHp });
        Sprites.draw(ctx, 'hud_boss', x, y);
        const low = hp <= 2;
        this._fillBar(ctx, T2, x, y, hp / maxHp, t, low && Math.floor(t * 5) % 2 === 0 ? this.COLORS.warn : this.COLORS.red, hp, flash);
        if (flash > 0) {                                                               // wajah dosen memerah saat kena
            const [fx, fy, fr] = T.face;
            ctx.save(); ctx.fillStyle = 'rgba(255,40,40,' + Math.min(0.6, flash * 1.6).toFixed(2) + ')';
            ctx.beginPath(); ctx.arc(x + fx / E, y + fy / E, fr / E, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
    },

    miniBar(ctx, x, y, w, frac, col) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 1, y - 1, w + 2, 8);
        ctx.fillStyle = frac < 0.25 ? '#ff7a4a' : (col || '#5bd1ff'); ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), 6);
        ctx.restore();
    },

    // Teks besar di tengah atas (semester baru, shuttle, eduwisata, dll)
    drawBanner(ctx, b) {
        const a = Math.max(0, Math.min(1, b.t / 0.2, (b.dur - b.t) / 0.4));
        const s = 1 + (1 - Math.min(1, b.t / 0.25)) * 0.35;
        ctx.save(); ctx.globalAlpha = a; ctx.translate(640, 215); ctx.scale(s, s);
        this.text(ctx, b.text, 0, 0, { size: 28, color: b.color, stroke: '#14213d', strokeW: 8 });
        ctx.restore();
    },

    // Peringatan boss: tepi layar berpendar merah + teks berkedip
    drawBossWarning(ctx, t, bt) {
        const a = Math.min(1, bt / 0.6) * (0.35 + 0.2 * Math.sin(t * 8));
        ctx.save();
        const g = ctx.createRadialGradient(640, 360, 220, 640, 360, 720);
        g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, 'rgba(255,20,20,' + a.toFixed(3) + ')');
        ctx.fillStyle = g; ctx.fillRect(0, 0, CONFIG.W, CONFIG.H);
        if (Math.floor(t * 4) % 2 === 0) this.text(ctx, 'PERINGATAN!', 640, 300, { size: 54, color: '#ff4a3a', stroke: '#2a0600', strokeW: 10 });
        this.text(ctx, 'PROF. DAMAR LV.' + Boss.encounter + ' MENDEKAT', 640, 360, { size: 18, color: '#fff', stroke: '#2a0600', strokeW: 6 });
        ctx.restore();
    },

        ///////////////////////////////////////////////
        //////////////// END SPRINT 3 /////////////////
        ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////// HITUNG MUNDUR ////////////////
    ///////////////////////////////////////////////
    drawCountdown(ctx, t) {
        // t = detik sejak mulai. 0-0.7: 3, 0.7-1.4: 2, 1.4-2.1: 1
        const step = Math.floor(t / 0.7), local = (t % 0.7) / 0.7;
        const label = ['3', '2', '1'][step];
        if (!label) return;
        const s = 1.5 - 0.5 * Math.min(1, local * 3);
        ctx.save(); ctx.globalAlpha = 1 - Math.max(0, local - 0.7) / 0.3;
        ctx.translate(640, 260); ctx.scale(s, s);
        this.text(ctx, label, 0, 0, { size: 120, color: '#f2c230', stroke: '#3a2205', strokeW: 14 });
        ctx.restore();
        this.text(ctx, 'SIAP MENEMPUH SEMESTER BARU...', 640, 360, { size: 14, color: '#fff', stroke: '#000', strokeW: 5 });
    },
    drawGo(ctx, t) {   // "LARI!" tepat setelah countdown
        if (t > 0.7) return;
        const s = 1 + t * 0.6;
        ctx.save(); ctx.globalAlpha = 1 - t / 0.7;
        ctx.translate(640, 260); ctx.scale(s, s);
        this.text(ctx, 'MULAI!', 0, 0, { size: 84, color: '#7dff6a', stroke: '#0e3a0a', strokeW: 12 });
        ctx.restore();
    },


    ///////////////////////////////////////////////
    ////////////// END HITUNG MUNDUR //////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    ////////////// PAUSE & GAME OVER //////////////
    ///////////////////////////////////////////////
    drawPause(ctx) {
        this.dim(ctx, 0.55);
        const x = 430, y = 150;
        this.window(ctx, x, y, 420, 420, 'PAUSE', { noClose: true });
        this.gbtn(ctx, 'resume', 640, y + 140, 320, 90, { label: 'LANJUT', icon: 'play', color: 'green', layout: 'row', pulse: true });
        this.gbtn(ctx, 'retry', 640, y + 245, 320, 66, { label: 'ULANGI', color: 'blue' });
        this.gbtn(ctx, 'menu', 640, y + 330, 320, 66, { label: 'MENU UTAMA', color: 'purple', size: 17 });
    },

    drawGameOver(ctx, game) {
        const a = Math.max(0, Math.min(1, (game.goTimer - 0.55) / 0.3));
        if (a <= 0) return;
        ctx.save(); ctx.globalAlpha = a; this.dim(ctx, 0.6);
        const x = 320, y = 100 + (1 - a) * 40;
        this.window(ctx, x, y, 640, 540, game.graduated ? 'LULUS SARJANA!' : 'BELUM LULUS...', { noClose: true });
        const dist = Math.floor(game.score);
        this.text(ctx, 'JARAK TEMPUH', 640, y + 105, { size: 13, color: '#9fc4ff' });
        this.text(ctx, dist + ' M', 640, y + 160, { size: 52, color: '#fff', stroke: '#0b1030', strokeW: 10 });
        if (game.newBest) { const p = 1 + 0.06 * Math.sin(game.t * 9); ctx.save(); ctx.translate(640, y + 214); ctx.scale(p, p); this.text(ctx, 'REKOR BARU!', 0, 0, { size: 18, color: '#ffe14a', stroke: '#5a3300', strokeW: 7 }); ctx.restore(); }
        else this.text(ctx, 'REKOR ' + Store.data.best + ' M', 640, y + 214, { size: 13, color: '#ffd23f' });
        const row = (ic, label, val, yy) => {
            ctx.fillStyle = 'rgba(0,0,0,.28)'; this.roundRect(ctx, x + 70, yy - 24, 500, 48, 14); ctx.fill();
            this.icon(ctx, ic, x + 106, yy, 36); this.text(ctx, label, x + 140, yy + 1, { size: 13, align: 'left', color: '#cfe0ff' });
            this.text(ctx, val, x + 548, yy + 1, { size: 17, align: 'right', color: '#fff', stroke: '#0b1030', strokeW: 5 });
        };
        row('cap', 'SEMESTER', game.semester + ' / ' + CONFIG.SEMESTERS, y + 265);
        row('coin', 'KOIN DIDAPAT', '+' + game.coins, y + 320);
        const cl = Missions.claimable();
        if (cl > 0) this.text(ctx, cl + ' HADIAH TANTANGAN BISA DIKLAIM DI MENU', 640, y + 362, { size: 10, color: '#7dff6a' });
        if (game.goTimer > 0.6) {
            this.gbtn(ctx, 'retry', 640, y + 420, 340, 84, { label: 'ULANGI', icon: 'play', layout: 'row', color: 'green', pulse: true });
            this.gbtn(ctx, 'shop', 505, y + 500, 250, 58, { label: 'SHOP', icon: 'bag', layout: 'row', color: 'gold', size: 15 });
            this.gbtn(ctx, 'menu', 775, y + 500, 250, 58, { label: 'MENU', icon: 'flag', layout: 'row', color: 'purple', size: 15 });
        }
        ctx.restore();
    },
    ///////////////////////////////////////////////
    //////////// END PAUSE & GAME OVER ////////////
    ///////////////////////////////////////////////

    ///////////////////////////////////////////////
    //////////////////// DEBUG ////////////////////
    ///////////////////////////////////////////////
    drawDebug(ctx, game, player) {
        const lines = [
            'FPS ' + game.fps.toFixed(0) + '   S=' + Layers.S.toFixed(2) + '   audio:' + Sound.mode + (Sound.unlocked ? '' : ' (terkunci)'),
            'state ' + game.state + '/' + player.state + '  onGround ' + player.onGround + '  jumpsLeft ' + player.jumpsLeft,
            'speed ' + game.speed.toFixed(0) + ' px/s  (' + (game.speed / CONFIG.FPS_REF).toFixed(2) + ' px/frame)',
            'skor ' + game.score.toFixed(1) + ' m   vy ' + player.vy.toFixed(0),
            'F3: debug   K: tes tabrakan (game over)',
        ];
        ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(10, 160, 470, 112); ctx.restore();
        lines.forEach((l, i) => this.text(ctx, l, 18, 174 + i * 20, { size: 10, color: '#7dff6a', align: 'left' }));
        // hitbox karakter
        const h = player.hitbox();
        ctx.save(); ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 2; ctx.strokeRect(h.x, h.y, h.w, h.h);
        ctx.strokeStyle = '#3bd1ff'; ctx.beginPath(); ctx.moveTo(player.x - 60, CONFIG.GROUND_Y); ctx.lineTo(player.x + 60, CONFIG.GROUND_Y); ctx.stroke();
        ctx.restore();
    },
};

    ///////////////////////////////////////////////
    ////////////////// END DEBUG //////////////////
    ///////////////////////////////////////////////
