///////////////////////////////////////////////
////////////////// CHARS.JS ///////////////////
///////////////////////////////////////////////
// chars.js - SPRINT 5: 3 karakter utama (dibeli di SHOP)
// Tiap karakter punya set sprite sendiri: <id>_run_0..3, _jump_up, _jump_down, _slide, _hurt,
// <id>_shuttle_0/1/broken, <id>_plane_0/1/tilt  (dari aset gambar tambahan).
const Chars = {
    list() { return CONFIG.CHARS; },
    get(id) { return CONFIG.CHARS.find(c => c.id === id) || CONFIG.CHARS[0]; },
    curId() { return this.get(Store.data.char).id; },
    // nama sprite untuk karakter terpilih, mis. Chars.spr('run_0') -> 'zia_run_0'
    spr(part, id) {
        id = id || this.curId();
        return id + '_' + part;
    },
    owned(id) { return Store.data.chars.includes(id); },
    ownedList() { return CONFIG.CHARS.filter(c => this.owned(c.id)); },
    pick(id) { if (this.owned(id)) { Store.data.char = id; Store.save(); return true; } return false; },
    // beli (kalau koin cukup) lalu langsung dipakai. return true kalau berhasil
    buy(id) {
        const c = this.get(id), D = Store.data;
        if (this.owned(id)) return this.pick(id);
        if (D.coins < c.price) return false;
        D.coins -= c.price; D.chars.push(id); D.char = id; Store.save();
        return true;
    },
    // ganti karakter ke yang berikutnya/sebelumnya di antara yang sudah dimiliki
    cycle(dir) {
        const o = this.ownedList(); if (o.length < 2) return;
        const i = o.findIndex(c => c.id === Store.data.char);
        this.pick(o[(i + dir + o.length) % o.length].id);
    },
};
