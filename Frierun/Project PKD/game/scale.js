///////////////////////////////////////////////
/////////// SKALA DUNIA (resolusi virtual) ////
///////////////////////////////////////////////
// Seluruh game dihitung dalam "piksel virtual" setinggi REF_H. Layar yang lebih besar
// tinggal memperbesar dunia (karakter, rintangan, koin, boss, dll ikut membesar), jadi
// proporsinya sama di semua ukuran layar. Dimuat PALING AWAL (sebelum script.js).
//
//   - REF_H    : tinggi dunia virtual. Makin KECIL = semua objek tampil makin BESAR di layar.
//   - MIN_VW   : lebar dunia virtual minimum (supaya layar sempit/portrait tidak kepotong).
//   - MAX_ZOOM : batas pembesaran.
const REF_H = 800;
const MIN_VW = 980;
const MAX_ZOOM = 3;

let Z = 1;                         // faktor pembesaran dunia
let VW = window.innerWidth;        // lebar dunia virtual (px)
let VH = window.innerHeight;       // tinggi dunia virtual (px)

(function setupWorldScale() {
    const board = document.getElementById('board');
    const root = document.documentElement;

    function apply() {
        const rw = window.innerWidth, rh = window.innerHeight;
        Z = Math.max(0.4, Math.min(MAX_ZOOM, rh / REF_H, rw / MIN_VW));
        VW = rw / Z;
        VH = rh / Z;
        board.style.width = VW + 'px';
        board.style.height = VH + 'px';
        board.style.transformOrigin = '0 0';
        board.style.transform = 'scale(' + Z + ')';
        root.style.setProperty('--z', Z);
    }
    apply();
    window.addEventListener('resize', apply);   // terdaftar lebih dulu dari listener resize lain, jadi ukuran sudah benar saat mereka jalan

    // Semua kode game membandingkan posisi lewat getBoundingClientRect. Karena #board diskalakan,
    // hasil untuk elemen di dalamnya dikembalikan dalam piksel virtual (asal #board = 0,0)
    // supaya cocok dengan lebar/tinggi/jarak yang ditulis di kode.
    const native = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
        const r = native.call(this);
        if (this !== board && !board.contains(this)) return r;
        const b = native.call(board), k = 1 / Z;
        const left = (r.left - b.left) * k, top = (r.top - b.top) * k;
        return new DOMRect(left, top, r.width * k, r.height * k);
    };
})();
