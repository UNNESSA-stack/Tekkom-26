///////////////////////////////////////////////
////////////////// INPUT.JS ///////////////////
///////////////////////////////////////////////
// input.js - Keyboard, mouse, dan sentuhan (tap / swipe)
// Input tidak tahu apa-apa soal game; dia cuma memancarkan event:
//   jumpDown, jumpUp, slideDown, slideUp, confirm, pause, mute,
//   fullscreen, debug, crash, restart, menu
// Game yang mendengarkan dengan Input.on('nama', fungsi).
const Input = {
    handlers: {},
    onPointer: null,   // diisi UI: (type, x, y) => true kalau tombol UI "memakan" input
    SWIPE_PX: 26,      // geser ke bawah sejauh ini = slide
    TAP_DELAY: 50,     // ms menunggu untuk membedakan tap vs swipe (hanya sentuhan)

    on(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); },
    emit(ev, ...a) { (this.handlers[ev] || []).forEach(fn => fn(...a)); },

    init(canvas, toLogical) {
        const JUMP = ['Space', 'ArrowUp', 'KeyW'];
        const SLIDE = ['ArrowDown', 'KeyS'];
        const held = { jump: new Set(), slide: new Set() };

        addEventListener('keydown', e => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const c = e.code;
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F3'].includes(c)) e.preventDefault();
            if (e.repeat) return;
            if (JUMP.includes(c)) {
                if (!held.jump.size) this.emit('jumpDown');
                held.jump.add(c);
                if (c === 'Space') this.emit('confirm');
            } else if (SLIDE.includes(c)) {
                if (!held.slide.size) this.emit('slideDown');
                held.slide.add(c);
            } else if (c === 'Enter') this.emit('confirm');
            else if (c === 'KeyP' || c === 'Escape') this.emit('pause');
            else if (c === 'KeyM') this.emit('mute');
            else if (c === 'KeyF') this.emit('fullscreen');
            else if (c === 'F3' || c === 'Backquote') this.emit('debug');
            else if (c === 'KeyK') this.emit('crash');
            else if (c === 'KeyR') this.emit('restart');
            else if (c === 'KeyQ') { this.emit('menu'); this.emit('shuttle'); }
            else if (c === 'ShiftLeft' || c === 'ShiftRight') this.emit('shuttle');
            else if (/^Digit[1-6]$/.test(c)) this.emit('cheat', +c.slice(5));
        });
        addEventListener('keyup', e => {
            const c = e.code;
            if (JUMP.includes(c)) { held.jump.delete(c); if (!held.jump.size) this.emit('jumpUp'); }
            else if (SLIDE.includes(c)) { held.slide.delete(c); if (!held.slide.size) this.emit('slideUp'); }
        });
        // lepas semua tombol kalau jendela kehilangan fokus (hindari "tombol nyangkut")
        addEventListener('blur', () => {
            if (held.jump.size) { held.jump.clear(); this.emit('jumpUp'); }
            if (held.slide.size) { held.slide.clear(); this.emit('slideUp'); }
        });

        ///////////////////////////////////////////////
        /////////////////// POINTER ///////////////////
        ///////////////////////////////////////////////
        let g = null;   // gesture sentuhan yang sedang berjalan
        canvas.addEventListener('pointerdown', e => {
            e.preventDefault();
            try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
            const p = toLogical(e);
            if (this.onPointer && this.onPointer('down', p.x, p.y)) { g = { ui: true, id: e.pointerId }; return; }
            if (e.pointerType === 'mouse') {
                g = { mouse: true, id: e.pointerId };
                this.emit('jumpDown'); this.emit('confirm', 'pointer');
                return;
            }
            g = { id: e.pointerId, x0: p.x, y0: p.y, decided: false, jumped: false, slid: false };
            g.timer = setTimeout(() => {
                if (g && !g.decided) { g.decided = true; g.jumped = true; this.emit('jumpDown'); this.emit('confirm', 'pointer'); }
            }, this.TAP_DELAY);
        });

        canvas.addEventListener('pointermove', e => {
            const p = toLogical(e);
            if (!g) { if (this.onPointer) this.onPointer('move', p.x, p.y); return; }
            if (g.ui || g.mouse || e.pointerId !== g.id) return;
            const dy = p.y - g.y0;
            if (dy > this.SWIPE_PX && !g.slid) {
                g.slid = true;
                if (!g.decided) { g.decided = true; clearTimeout(g.timer); }
                this.emit('slideDown');
            }
        });

        const end = e => {
            if (!g || e.pointerId !== g.id) return;
            const p = toLogical(e);
            if (g.ui) { if (this.onPointer) this.onPointer('up', p.x, p.y); g = null; return; }
            if (g.mouse) { this.emit('jumpUp'); g = null; return; }
            clearTimeout(g.timer);
            if (!g.decided) { this.emit('jumpDown'); this.emit('confirm', 'pointer'); this.emit('jumpUp'); }   // tap singkat
            else if (g.jumped) this.emit('jumpUp');
            if (g.slid) this.emit('slideUp');
            g = null;
        };
        canvas.addEventListener('pointerup', end);
        canvas.addEventListener('pointercancel', end);
        canvas.addEventListener('contextmenu', e => e.preventDefault());
    },
};

        ///////////////////////////////////////////////
        ///////////////// END POINTER /////////////////
        ///////////////////////////////////////////////
