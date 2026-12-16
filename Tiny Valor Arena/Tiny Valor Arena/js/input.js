// Input keyboard dan mouse. Game membaca "aksi" (misal 'attack'), bukan tombol fisik,
// jadi nanti kontrol sentuh tinggal memakai aksi yang sama.
const Input = {
  // aksi -> daftar tombol (kode KeyboardEvent.code)
  map: {
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    attack: ['KeyJ', 'Space'],
    roll: ['KeyK', 'ShiftLeft', 'ShiftRight'],
    pause: ['Escape', 'KeyP'],
    confirm: ['Enter', 'NumpadEnter'],
    mute: ['KeyM'],
    help: ['KeyH'],
    pick1: ['Digit1', 'Numpad1'],
    pick2: ['Digit2', 'Numpad2'],
    pick3: ['Digit3', 'Numpad3']
  },

  down: {},        // aksi yang sedang ditahan
  pressed: {},     // aksi yang baru ditekan sejak update terakhir
  keyDown: {},     // tombol fisik yang sedang ditahan
  mouse: { x: -1, y: -1 },   // posisi mouse dalam koordinat layar logis
  clicked: false,            // true sampai akhir frame setelah klik kiri (dibaca tombol UI)
  attackByMouse: false,      // tebasan ini dipicu klik kiri (arah ke kursor)
  rollByMouse: false,        // guling ini dipicu klik kanan
  cursor: 'default',         // bentuk kursor frame ini (diatur UI/scene, dipasang Game)

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'F3') { CONFIG.DEBUG = !CONFIG.DEBUG; }
      const action = this.actionOf(e.code);
      if (action) e.preventDefault();       // cegah halaman bergulir saat Spasi/panah
      if (e.repeat) return;
      Sound.unlock();
      this.keyDown[e.code] = true;
      if (action) {
        this.down[action] = true;
        this.pressed[action] = true;
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keyDown[e.code] = false;
      const action = this.actionOf(e.code);
      if (action) {
        // aksi dianggap lepas hanya jika tidak ada tombol lain untuk aksi yang sama masih ditahan
        this.down[action] = this.map[action].some((k) => this.keyDown[k]);
      }
    });
    // Jendela kehilangan fokus: anggap semua tombol dilepas supaya karakter tidak jalan sendiri
    window.addEventListener('blur', () => {
      this.keyDown = {};
      this.down = {};
    });

    // Mouse: ubah posisi layar (piksel jendela) menjadi koordinat layar logis 960x540
    const toGame = (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * CONFIG.WIDTH / rect.width;
      this.mouse.y = (e.clientY - rect.top) * CONFIG.HEIGHT / rect.height;
    };
    canvas.addEventListener('pointermove', toGame);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());   // klik kanan tidak membuka menu browser
    canvas.addEventListener('pointerdown', (e) => {
      toGame(e);
      Sound.unlock();
      if (e.button === 0) {          // klik kiri = tebas (dan klik tombol UI)
        this.clicked = true;
        this.pressed.attack = true;
        this.attackByMouse = true;
      } else if (e.button === 2) {   // klik kanan = menghindar (guling)
        this.pressed.roll = true;
        this.rollByMouse = true;
      }
    });
  },

  actionOf(code) {
    for (const action in this.map) {
      if (this.map[action].includes(code)) return action;
    }
    return null;
  },

  isDown(action) {
    return !!this.down[action];
  },

  // true sekali saja tepat setelah aksi ditekan
  wasPressed(action) {
    return !!this.pressed[action];
  },

  // Arah gerak: x dan y bernilai -1, 0, atau 1, lalu dinormalkan agar diagonal tidak lebih cepat
  axis() {
    let x = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    let y = (this.isDown('down') ? 1 : 0) - (this.isDown('up') ? 1 : 0);
    const len = Math.hypot(x, y);
    if (len > 0) { x /= len; y /= len; }
    return { x, y };
  },

  // Tombol UI memanggil ini setelah menangani klik, supaya klik yang sama tidak ikut menebas
  consumeClick() {
    this.clicked = false;
    if (this.attackByMouse) {
      this.pressed.attack = false;
      this.attackByMouse = false;
    }
  },

  // Dipanggil game loop setelah setiap update: hapus catatan "baru ditekan"
  endStep() {
    this.pressed = {};
    this.attackByMouse = false;
    this.rollByMouse = false;
  },

  // Dipanggil sekali per frame setelah draw: klik baru dianggap selesai di sini
  endFrame() {
    this.clicked = false;
  }
};
