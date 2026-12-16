/* characters-ui.js — layar pilih karakter (kartu + pratinjau yang berlari). */
window.CharUI = (function () {
  // Pakai Luffy kalau karakter tersimpan sudah tidak ada (misalnya dari versi lama)
  let selected = Store.get('char', 'luffy');
  if (!Chars.list.some(c => c.id === selected)) selected = 'luffy';
  let raf = 0;
  let active = false;

  const grid = () => document.getElementById('char-grid');

  /* Terjemahan; kalau kunci belum ada di js/lang/*.js, pakai teks cadangan dari characters.js */
  function tr(key, fallback) {
    let v;
    try { v = I18n.t(key); } catch (e) { v = null; }
    return v && v !== key ? v : fallback;
  }

  /* Bangun ulang kartu karakter (dipanggil juga saat ganti bahasa) */
  function render() {
    const g = grid();
    g.innerHTML = '';

    Chars.list.forEach(d => {
      const card = document.createElement('button');
      card.className = 'char-card' + (d.id === selected ? ' selected' : '');
      card.dataset.id = d.id;
      card.innerHTML =
        '<i class="tag"></i>' +
        '<canvas width="120" height="150"></canvas>' +
        '<b></b>' +
        '<small></small>' +
        '<span class="c-about"></span>' +
        '<span class="c-skill">' +
          '<span class="c-skill-label"></span>' +
          '<span class="c-skill-name"></span>' +
          '<span class="c-skill-desc"></span>' +
        '</span>' +
        '<span class="c-atk">' +
          '<span class="c-skill-label"></span>' +
          '<span class="c-skill-name"></span>' +
          '<span class="c-skill-desc"></span>' +
        '</span>';

      card.querySelector('.tag').textContent = I18n.t('chars.selected');
      card.querySelector('b').textContent = tr('char.' + d.id + '.name', d.name || d.id);
      card.querySelector('small').textContent = tr('char.' + d.id + '.title', d.title || '');
      card.querySelector('.c-about').textContent = tr('char.' + d.id + '.about', d.about || '');
      card.querySelector('.c-skill-label').textContent = tr('chars.skill', 'Skill');
      card.querySelector('.c-skill-name').textContent = tr('char.' + d.id + '.skill', d.skillName || d.skill);
      card.querySelector('.c-skill-desc').textContent = tr('char.' + d.id + '.desc', d.desc || '');

      // Serangan melawan bos (kotak terpisah di bawah skill)
      const atk = card.querySelector('.c-atk');
      atk.querySelector('.c-skill-label').textContent = tr('chars.atk', 'Serang Bos');
      atk.querySelector('.c-skill-name').textContent = tr('char.' + d.id + '.atk', '');
      atk.querySelector('.c-skill-desc').textContent = tr('char.' + d.id + '.atkdesc', '');

      card.onclick = () => pick(d.id);
      g.appendChild(card);
    });
  }

  /* Pilih karakter aktif, simpan ke storage, dan perbarui status terpilih di UI */
  function pick(id) {
    selected = id;
    Store.set('char', id);
    DashGame.setCharacter(id);
    Sound.sfx('click');

    grid().querySelectorAll('.char-card').forEach(c => {
      c.classList.toggle('selected', c.dataset.id === id);
    });
  }

  /* Loop pratinjau animasi karakter di tiap kartu */
  function frame(ts) {
    if (!active) return;

    const t = ts / 1000;
    grid().querySelectorAll('.char-card').forEach(card => {
      const c = card.querySelector('canvas').getContext('2d');
      const d = Chars.byId(card.dataset.id);

      c.clearRect(0, 0, 120, 150);
      c.save();
      c.translate(60, 138);
      c.scale(1.6, 1.6);
      Chars.draw(
        c,
        0,
        0,
        {
          t,
          onGround: true,
          vy: 0,
          duck: false,
          landT: 0,
          hurt: false,
          idle: true,
          still: true   // pratinjau diam (tidak beranimasi)
        },
        d
      );
      c.restore();
    });

    raf = requestAnimationFrame(frame);
  }

  return {
    selected: () => selected,
    render,
    start() {
      active = true;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    stop() {
      active = false;
      cancelAnimationFrame(raf);
    }
  };
})();