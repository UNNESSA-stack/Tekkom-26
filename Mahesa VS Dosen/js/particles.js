///////////////////////////////////////////////
//////////////// PARTICLES.JS /////////////////
///////////////////////////////////////////////
// particles.js - Efek visual ringan: debu langkah, debu mendarat,
// ledakan, dan garis kecepatan.
const Particles = {
    list: [],
    lines: [],
    MAX: 80,

    reset() { this.list.length = 0; this.lines.length = 0; },

    // Debu. frames = urutan frame fx_dust_N yang dipakai selama hidup partikel.
    dust(x, y, o = {}) {
        if (this.list.length >= this.MAX) return;
        this.list.push({
            kind: 'dust', x, y,
            vx: o.vx !== undefined ? o.vx : -40, vy: o.vy || -10,
            t: 0, life: o.life || 0.38, scale: o.scale || 0.8,
            frames: o.frames || [0, 1, 2, 3], alpha: o.alpha || 0.9, followWorld: true,
        });
    },

    // Debu mendarat: dua kepulan ke kiri & kanan
    landPuff(x, y) {
        this.dust(x - 10, y, { vx: -120, scale: 0.9, frames: [1, 2, 3], life: 0.42 });
        this.dust(x + 10, y, { vx: 90, scale: 0.7, frames: [1, 2, 3], life: 0.36 });
    },

    // Kepulan kecil saat lompat / mulai slide
    jumpPuff(x, y) { this.dust(x, y, { vx: -60, scale: 0.8, frames: [0, 1, 2], life: 0.34 }); },

    // Ledakan (dipakai saat nabrak / game over)
    boom(x, y, scale = 0.9) {
        this.list.push({ kind: 'boom', x, y, vx: 0, vy: 0, t: 0, life: 0.55, scale, followWorld: true, alpha: 1 });
    },

    // Kilau kecil saat koin diambil
    spark(x, y) {
        this.list.push({ kind: 'spark', x, y, vx: 0, vy: 0, t: 0, life: 0.22, scale: 0.55, followWorld: false, alpha: 1 });
    },

    // Teks melayang naik (mis. "+1")
    popup(x, y, text) {
        this.list.push({ kind: 'text', x, y, vx: 0, vy: -90, t: 0, life: 0.6, text, followWorld: false, alpha: 1 });
    },

    update(dt, worldSpeed) {
        for (let i = this.list.length - 1; i >= 0; i--) {
            const p = this.list[i];
            p.t += dt;
            p.x += (p.vx - (p.followWorld ? worldSpeed : 0)) * dt;
            p.y += p.vy * dt;
            if (p.t >= p.life) this.list.splice(i, 1);
        }
        // garis kecepatan: muncul makin banyak saat ngebut
        const intensity = Math.max(0, (worldSpeed - 520) / 300);
        if (intensity > 0 && this.lines.length < 22 && Math.random() < intensity * dt * 30) {
            this.lines.push({
                x: CONFIG.W + 20, y: 90 + Math.random() * 380,
                len: 90 + Math.random() * 150, v: 1.5 + Math.random() * 0.9, a: 0.14 + Math.random() * 0.14,
            });
        }
        for (let i = this.lines.length - 1; i >= 0; i--) {
            const l = this.lines[i];
            l.x -= worldSpeed * l.v * dt;
            if (l.x + l.len < 0) this.lines.splice(i, 1);
        }
    },

    drawLines(ctx) {
        if (!this.lines.length) return;
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineWidth = 3;
        for (const l of this.lines) {
            ctx.strokeStyle = 'rgba(255,255,255,' + l.a + ')';
            ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x + l.len, l.y); ctx.stroke();
        }
        ctx.restore();
    },

    draw(ctx) {
        for (const p of this.list) {
            const k = p.t / p.life;
            if (p.kind === 'dust') {
                const f = p.frames[Math.min(p.frames.length - 1, Math.floor(k * p.frames.length))];
                Sprites.draw(ctx, 'fx_dust_' + f, p.x, p.y, { s: p.scale, alpha: p.alpha * (1 - k * k) });
            } else if (p.kind === 'spark') {
                Sprites.draw(ctx, 'fx_spark', p.x, p.y, { s: p.scale * (0.8 + k * 0.8), alpha: 1 - k, rot: k * 1.2 });
            } else if (p.kind === 'text') {
                ctx.save(); ctx.globalAlpha = 1 - k * k;
                UI.text(ctx, p.text, p.x, p.y, { size: 16, color: '#ffe14a', stroke: '#5a3300', strokeW: 5 });
                ctx.restore();
            } else if (p.kind === 'boom') {
                const f = Math.min(3, Math.floor(k * 4));
                Sprites.draw(ctx, 'fx_boom_' + f, p.x, p.y, { s: p.scale * (0.9 + k * 0.3), alpha: 1 - Math.max(0, k - 0.7) / 0.3 });
            }
        }
    },
};
