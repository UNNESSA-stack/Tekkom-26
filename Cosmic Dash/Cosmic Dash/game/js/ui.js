/* =========================================================================
 * COSMIC DASH — ui.js
 * Semua antarmuka berbasis DOM: menu, pilih karakter, shop, settings,
 * tutorial, HUD, notifikasi, pause, dan layar hasil.
 * ========================================================================= */
'use strict';

CD.UI = class UI {
  constructor(game) {
    this.game = game;
    this.current = 'menu';
    this.returnTo = 'menu';
    this.hud = {}; // cache nilai agar DOM hanya diubah saat perlu
    this.preview = { id: CD.Save.data.selected, state: 'idle', auto: false };
    this.shopTab = 'upgrades';
    this.bannerTimer = 0;
    this.$ = (id) => document.getElementById(id);
    this.bind();
    this.applySettings();
    this.refreshWallet();
  }

  /* ---------- Navigasi layar ---------- */
  show(name) {
    this.current = name;
    document.querySelectorAll('.screen').forEach((el) => {
      const active = el.id === 'screen-' + name;
      el.classList.toggle('active', active);
      el.inert = !active;
    });
    const inGame = !!this.game.player && this.game.state !== 'menu';
    this.$('hud').classList.toggle('visible', inGame && this.game.state !== 'over');
    document.body.classList.toggle('playing', this.game.state === 'playing' && !name);
    if (name === 'characters') this.buildCharacters();
    if (name === 'shop') this.buildShop();
    if (name === 'menu') this.refreshWallet();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  bind() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.disabled) return;
      CD.Audio.sfx('click');
      this.action(btn.dataset.action, btn);
      btn.blur();
    });

    const slider = (id, key) => {
      this.$(id).addEventListener('input', (e) => {
        CD.Save.data.settings[key] = e.target.value / 100;
        if (CD.Save.data.settings.muted) CD.Save.data.settings.muted = false;
        this.applySettings();
        CD.Save.persist();
      });
    };
    slider('opt-music', 'music');
    slider('opt-sfx', 'sfx');
    this.$('opt-sfx').addEventListener('change', () => CD.Audio.sfx('coin'));
    this.$('opt-shake').addEventListener('change', (e) => {
      CD.Save.data.settings.shake = e.target.checked;
      this.applySettings();
      CD.Save.persist();
    });
  }

  action(name, btn) {
    const game = this.game;
    switch (name) {
      case 'play':
      case 'retry':
      case 'restart':
        if (game.player && name === 'restart') game.commitRecords();
        this.wipe(() => game.startRun());
        break;
      case 'menu':
        this.wipe(() => game.quitToMenu());
        break;
      case 'open':
        this.returnTo = this.current === 'pause' ? 'pause' : 'menu';
        this.show(btn.dataset.screen);
        break;
      case 'back':
        this.show(this.returnTo);
        break;
      case 'pause': game.pause(); break;
      case 'resume': game.resume(); break;
      case 'mute': this.toggleMute(); break;
      case 'fullscreen': this.toggleFullscreen(); break;
      case 'reset':
        if (window.confirm('Hapus semua coin, karakter, upgrade, dan high score?')) {
          CD.Save.reset();
          this.preview.id = CD.Save.data.selected;
          this.applySettings();
          this.refreshWallet();
        }
        break;
      case 'pick': this.pickCharacter(btn.dataset.id); break;
      case 'select': this.confirmCharacter(); break;
      case 'anim':
        this.preview.state = btn.dataset.state;
        this.preview.auto = false;
        this.markAnim();
        break;
      case 'tab':
        this.shopTab = btn.dataset.tab;
        this.buildShop();
        break;
      case 'buy': this.buy(btn.dataset.kind, btn.dataset.id); break;
    }
  }

  /* Transisi "hyperspace" antara menu dan gameplay */
  wipe(callback) {
    if (this.wiping) return;
    this.wiping = true;
    const el = this.$('wipe');
    el.classList.add('in');
    setTimeout(() => {
      callback();
      el.classList.remove('in');
      el.classList.add('out');
      setTimeout(() => {
        el.classList.remove('out');
        this.wiping = false;
      }, 340);
    }, 300);
  }

  /* ---------- Settings ---------- */
  applySettings() {
    const s = CD.Save.data.settings;
    CD.Audio.setVolumes(s.music, s.sfx);
    CD.Audio.setMuted(s.muted);
    CD.Effects.shakeEnabled = s.shake;
    this.$('opt-music').value = Math.round(s.music * 100);
    this.$('opt-sfx').value = Math.round(s.sfx * 100);
    this.$('val-music').textContent = Math.round(s.music * 100) + '%';
    this.$('val-sfx').textContent = Math.round(s.sfx * 100) + '%';
    this.$('opt-shake').checked = s.shake;
    document.body.classList.toggle('muted', s.muted);
    this.$('btn-mute').setAttribute('aria-label', s.muted ? 'Unmute' : 'Mute');
  }

  toggleMute() {
    CD.Save.data.settings.muted = !CD.Save.data.settings.muted;
    this.applySettings();
    CD.Save.persist();
  }

  toggleFullscreen() {
    const doc = document;
    const el = doc.documentElement;
    const active = doc.fullscreenElement || doc.webkitFullscreenElement;
    const request = active ? doc.exitFullscreen || doc.webkitExitFullscreen : el.requestFullscreen || el.webkitRequestFullscreen;
    if (!request) {
      this.banner('FULLSCREEN TIDAK DIDUKUNG', 'warn');
      return;
    }
    const result = request.call(active ? doc : el);
    if (result && result.catch) result.catch(() => this.banner('FULLSCREEN DITOLAK BROWSER', 'warn'));
  }

  /* ---------- Menu ---------- */
  refreshWallet() {
    const save = CD.Save.data;
    document.querySelectorAll('[data-coins]').forEach((el) => (el.textContent = save.coins.toLocaleString('id-ID')));
    this.$('menu-highscore').textContent = save.highScore.toLocaleString('id-ID');
    this.$('menu-distance').textContent = save.bestDistance.toLocaleString('id-ID') + ' m';
    const char = CD.getCharacter(save.selected);
    this.$('menu-pilot').textContent = `${char.name} · ${char.skill.name}`;
  }

  onMenu() {
    this.hideBoss();
    this.clearBanner();
    this.show('menu');
  }

  /* ---------- Pilih karakter ---------- */
  buildCharacters() {
    const save = CD.Save.data;
    if (!this.preview.id) this.preview.id = save.selected;
    this.$('char-list').innerHTML = CD.CHARACTERS.map((c) => {
      const owned = save.unlocked.includes(c.id);
      const status = save.selected === c.id ? 'DIPAKAI' : owned ? 'TERBUKA' : `<i class="coin"></i>${c.price}`;
      return `<button class="char-card ${this.preview.id === c.id ? 'active' : ''} ${owned ? '' : 'locked'}"
        data-action="pick" data-id="${c.id}" style="--tone:${c.color}">
        <canvas width="150" height="130" data-card="${c.id}"></canvas>
        <strong>${c.name}</strong><span>${status}</span></button>`;
    }).join('');
    this.cards = Array.from(document.querySelectorAll('[data-card]'));
    this.showDetail();
    this.refreshWallet();
  }

  showDetail() {
    const save = CD.Save.data;
    const c = CD.getCharacter(this.preview.id);
    const owned = save.unlocked.includes(c.id);
    const bar = (label, v) =>
      `<div class="stat"><span>${label}</span><div class="pips">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= v ? 'on' : ''}"></i>`).join('')}</div></div>`;
    this.$('char-detail').style.setProperty('--tone', c.color);
    this.$('char-name').textContent = c.name;
    this.$('char-title').textContent = c.title;
    this.$('char-desc').textContent = c.desc;
    this.$('char-stats').innerHTML = bar('Kecepatan', c.stats.speed) + bar('Pertahanan', c.stats.defense) + bar('Daya serang', c.stats.power) +
      `<div class="stat"><span>Nyawa</span><b>${c.hp + (save.upgrades.hull || 0)}</b></div>`;
    const cd = c.skill.cooldown * (1 - 0.1 * (save.upgrades.coolant || 0));
    this.$('char-skill').innerHTML = `<h3>${c.skill.name} <em>cooldown ${cd.toFixed(1)} dtk</em></h3><p>${c.skill.desc}</p>`;
    const btn = this.$('char-select');
    if (save.selected === c.id) {
      btn.textContent = 'SEDANG DIPAKAI';
      btn.disabled = true;
    } else if (owned) {
      btn.textContent = 'PILIH ' + c.name;
      btn.disabled = false;
    } else {
      btn.innerHTML = `BUKA · <i class="coin"></i> ${c.price}`;
      btn.disabled = save.coins < c.price;
    }
    this.markAnim();
  }

  markAnim() {
    document.querySelectorAll('[data-action="anim"]').forEach((b) => b.classList.toggle('active', b.dataset.state === this.preview.state));
  }

  pickCharacter(id) {
    this.preview.id = id;
    this.preview.state = 'idle';
    this.buildCharacters();
  }

  confirmCharacter() {
    const save = CD.Save.data;
    const c = CD.getCharacter(this.preview.id);
    if (!save.unlocked.includes(c.id)) {
      if (save.coins < c.price) return;
      save.coins -= c.price;
      save.unlocked.push(c.id);
      CD.Audio.sfx('powerup');
    }
    save.selected = c.id;
    CD.Save.persist();
    this.buildCharacters();
  }

  /* Animasi kanvas di layar karakter */
  animate(time) {
    if (this.current !== 'characters' || !this.cards) return;
    for (const canvas of this.cards) {
      const g = canvas.getContext('2d');
      g.clearRect(0, 0, canvas.width, canvas.height);
      CD.drawCharacter(g, canvas.dataset.card, 75, 118, { state: 'idle', t: time }, 1.15);
    }
    const stage = this.$('char-preview');
    const g = stage.getContext('2d');
    g.clearRect(0, 0, stage.width, stage.height);
    const c = CD.getCharacter(this.preview.id);
    const state = this.preview.state;
    CD.glow(g, 150, 150, 130, c.color, 0.28);
    g.fillStyle = c.color + '55';
    g.beginPath();
    g.ellipse(150, 252, 84, 12, 0, 0, CD.U.TAU);
    g.fill();
    const jump = state === 'jump' ? Math.abs(Math.sin(time * 3)) : 0;
    CD.drawCharacter(g, c.id, 150, 250 - jump * 60, { state, t: time, vy: state === 'jump' ? -Math.cos(time * 3) * 700 : 0 }, 2.2);
    if (state === 'skill') {
      g.strokeStyle = c.color;
      g.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const k = (time * 1.4 + i / 3) % 1;
        g.globalAlpha = 1 - k;
        g.beginPath();
        g.arc(150, 170, 40 + k * 100, 0, CD.U.TAU);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }

  /* ---------- Shop ---------- */
  buildShop() {
    const save = CD.Save.data;
    const price = (p, kind, id) =>
      `<button class="btn small" data-action="buy" data-kind="${kind}" data-id="${id}" ${save.coins < p ? 'disabled' : ''}><i class="coin"></i> ${p}</button>`;
    let html = '';

    if (this.shopTab === 'upgrades') {
      html = CD.UPGRADES.map((u) => {
        const lv = save.upgrades[u.id] || 0;
        const maxed = lv >= u.prices.length;
        return `<article class="shop-card"><h3>${u.name}</h3><p>${u.desc}</p>
          <div class="pips">${u.prices.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>
          ${maxed ? '<span class="tag">MAKS</span>' : price(u.prices[lv], 'upgrade', u.id)}</article>`;
      }).join('') + CD.CONSUMABLES.map((c) =>
        `<article class="shop-card"><h3>${c.name}</h3><p>${c.desc}</p><div class="owned">Dimiliki: ${save.items[c.id] || 0}</div>${price(c.price, 'item', c.id)}</article>`
      ).join('');
    } else {
      html = CD.TRAILS.map((t) => {
        const owned = save.trails.includes(t.id);
        const swatch = t.colors.length ? `linear-gradient(90deg, transparent, ${t.colors.join(',')}${t.colors.length < 2 ? ',' + t.colors[0] : ''})` : 'linear-gradient(90deg, transparent, #a9a2e8)';
        let button;
        if (save.trail === t.id) button = '<span class="tag">DIPAKAI</span>';
        else if (owned) button = `<button class="btn small" data-action="buy" data-kind="equip" data-id="${t.id}">PAKAI</button>`;
        else button = price(t.price, 'trail', t.id);
        return `<article class="shop-card"><h3>${t.name} Trail</h3><p>${t.desc}</p><div class="swatch" style="background:${swatch}"></div>${button}</article>`;
      }).join('');
    }
    this.$('shop-list').innerHTML = html;
    document.querySelectorAll('[data-action="tab"]').forEach((b) => b.classList.toggle('active', b.dataset.tab === this.shopTab));
    this.refreshWallet();
  }

  buy(kind, id) {
    const save = CD.Save.data;
    const pay = (cost) => {
      if (save.coins < cost) return false;
      save.coins -= cost;
      return true;
    };
    if (kind === 'upgrade') {
      const u = CD.UPGRADES.find((x) => x.id === id);
      const lv = save.upgrades[id] || 0;
      if (lv < u.prices.length && pay(u.prices[lv])) save.upgrades[id] = lv + 1;
    } else if (kind === 'item') {
      const item = CD.CONSUMABLES.find((x) => x.id === id);
      if (pay(item.price)) save.items[id] = (save.items[id] || 0) + 1;
    } else if (kind === 'trail') {
      const trail = CD.TRAILS.find((x) => x.id === id);
      if (!save.trails.includes(id) && pay(trail.price)) {
        save.trails.push(id);
        save.trail = id;
      }
    } else if (kind === 'equip') {
      save.trail = id;
    }
    CD.Audio.sfx('coin');
    CD.Save.persist();
    this.buildShop();
  }

  /* ---------- HUD ---------- */
  onRunStart() {
    this.hud = {};
    this.hideBoss();
    this.clearBanner();
    const p = this.game.player;
    this.$('skill-name').textContent = p.data.skill.name;
    this.$('skill-btn').style.setProperty('--tone', p.data.color);
    this.$('skill-letter').innerHTML = CD.SKILL_ICONS[p.data.skill.id];
    this.$('powerups').innerHTML = '';
    this.show(null);
    this.updateHUD(this.game);
    this.banner('RUN!', 'milestone', CD.Debug.active ? 'Mode uji — progres tidak disimpan' : CD.Background.biomeName());
  }

  set(key, value, apply) {
    if (this.hud[key] === value) return;
    this.hud[key] = value;
    apply(value);
  }

  updateHUD(game) {
    const p = game.player;
    if (!p) return;
    this.set('score', Math.floor(game.score), (v) => (this.$('hud-score').textContent = v.toLocaleString('id-ID')));
    this.set('dist', Math.floor(game.distance), (v) => (this.$('hud-distance').textContent = v.toLocaleString('id-ID') + ' m'));
    this.set('coins', game.runCoins, (v) => (this.$('hud-coins').textContent = v));
    this.set('level', game.level, (v) => (this.$('hud-level').textContent = 'LV ' + v));
    this.set('combo', game.combo >= 5 ? game.combo : 0, (v) => {
      this.$('hud-combo').textContent = v ? `COMBO ${v} · ×${game.multiplier}` : '';
    });
    this.set('hp', `${p.hp}/${p.maxHp}/${p.shielded}`, () => {
      this.$('hud-hp').innerHTML =
        Array.from({ length: p.maxHp }, (_, i) => `<i class="hp ${i < p.hp ? 'on' : ''}"></i>`).join('') +
        (p.shielded ? '<i class="hp shield on" title="Shield aktif"></i>' : '');
    });

    const active = Object.keys(p.effects).filter((k) => p.effects[k] > 0);
    this.set('chips', active.join(), () => {
      this.$('powerups').innerHTML = active
        .map((k) => `<div class="chip" style="--tone:${CD.POWERUPS[k].color}"><img src="${CD.ASSET_MANIFEST[CD.POWERUPS[k].icon]}" alt="${CD.POWERUPS[k].name}"><b data-timer="${k}"></b></div>`)
        .join('');
    });
    for (const k of active) {
      this.set('t_' + k + active.join(), Math.ceil(p.effects[k]), (v) => {
        const el = document.querySelector(`[data-timer="${k}"]`);
        if (el) el.textContent = v + 's';
      });
    }

    let ratio = 1;
    let label = 'SIAP';
    if (p.skillTime > 0) {
      ratio = p.skillTime / p.data.skill.duration;
      label = 'AKTIF';
    } else if (p.skillCooldown > 0) {
      ratio = 1 - p.skillCooldown / p.skillCooldownMax;
      label = Math.ceil(p.skillCooldown) + 's';
    }
    this.set('skillRatio', Math.round(ratio * 100), (v) => this.$('skill-btn').style.setProperty('--fill', v + '%'));
    this.set('skillLabel', label, (v) => {
      this.$('skill-state').textContent = v;
      this.$('skill-btn').classList.toggle('ready', v === 'SIAP');
      this.$('skill-btn').classList.toggle('casting', v === 'AKTIF');
    });

    if (game.boss) {
      this.set('bossHp', Math.ceil(game.boss.hp), (v) => {
        this.$('boss-fill').style.width = (v / game.boss.maxHp) * 100 + '%';
        this.$('boss-hp').textContent = `${v} / ${game.boss.maxHp}`;
      });
    }
  }

  restartClass(id, cls) {
    const el = this.$(id);
    el.classList.remove(cls);
    void el.offsetWidth; // paksa reflow agar animasi CSS terulang
    el.classList.add(cls);
  }

  bumpCoins() {
    this.restartClass('hud-coin-box', 'bump');
  }
  pulseCombo() {
    this.restartClass('hud-combo', 'bump');
  }
  hurt() {
    this.restartClass('hurt-vignette', 'show');
  }

  showBoss(boss) {
    this.$('boss-name').textContent = boss.data.name + (boss.tier ? ` +${boss.tier}` : '');
    this.$('boss-bar').style.setProperty('--tone', boss.data.color);
    this.$('boss-bar').classList.toggle('phased', boss.data.id === 'overlord');
    this.$('boss-bar').classList.add('visible');
    delete this.hud.bossHp;
    this.banner(boss.data.name, 'boss', `${boss.data.title} — ambil Energy Core untuk menyerang`);
  }

  hideBoss() {
    this.$('boss-bar').classList.remove('visible');
  }

  victory(name, coins, points, bonus) {
    this.banner('BOSS DIKALAHKAN!', 'victory', `${name} tumbang · +${coins} coin · +${points} poin · ${bonus}`);
  }

  banner(title, kind = 'milestone', sub = '') {
    const el = this.$('banner');
    el.className = '';
    el.innerHTML = '';
    const h = document.createElement('strong');
    h.textContent = title;
    el.appendChild(h);
    if (sub) {
      const s = document.createElement('span');
      s.textContent = sub;
      el.appendChild(s);
    }
    void el.offsetWidth;
    el.className = 'show ' + kind;
  }

  clearBanner() {
    this.$('banner').className = '';
  }

  /* ---------- Hasil ---------- */
  showResults(r) {
    this.hideBoss();
    this.clearBanner();
    this.show('over');
    this.$('over-record').classList.toggle('visible', r.newRecord);
    this.$('over-note').textContent = r.testMode ? 'Mode uji: hasil run ini tidak disimpan.' : '';
    const countUp = (id, value, suffix = '') => {
      const el = this.$(id);
      const start = performance.now();
      const tick = (now) => {
        const k = CD.U.clamp((now - start) / 900, 0, 1);
        el.textContent = Math.round(value * CD.U.ease(k)).toLocaleString('id-ID') + suffix;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    countUp('over-score', r.score);
    countUp('over-distance', r.distance, ' m');
    countUp('over-coins', r.coins);
    countUp('over-bosses', r.bosses);
    countUp('over-combo', r.combo);
    countUp('over-high', r.highScore);
  }
};

/* Ikon skill (SVG inline) */
CD.SKILL_ICONS = {
  dash: '<svg viewBox="0 0 32 32"><path d="M17 4l12 12-12 12-3-3 6-7H12v-4h8l-6-7zM3 10h8v3H3zm0 9h8v3H3z"/></svg>',
  shield: '<svg viewBox="0 0 32 32"><path d="M16 3l11 4v9c0 7-5 11-11 13C10 27 5 23 5 16V7zm0 5l-6 2.3V16c0 4 2.4 6.4 6 8z"/></svg>',
  magnet: '<svg viewBox="0 0 32 32"><path d="M5 4h7v13a4 4 0 008 0V4h7v13a11 11 0 01-22 0zm0 3.5h7V10H5zm15 0h7V10h-7z" fill-rule="evenodd"/></svg>',
  blast: '<svg viewBox="0 0 32 32"><path d="M20 8a8 8 0 110 16 8 8 0 010-16zM2 9l11 3-1 2zm0 14l11-3-1-2zm0-8h8v2H2z"/></svg>',
  phase: '<svg viewBox="0 0 32 32"><path d="M19 3a13 13 0 100 26A16 16 0 0119 3zm6 8l2 4 4 1-4 2-2 4-2-4-4-2 4-1z"/></svg>',
};
