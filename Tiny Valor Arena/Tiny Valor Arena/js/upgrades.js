// Daftar upgrade yang bisa dipilih di antara gelombang. Tiap upgrade = objek berisi nama, deskripsi,
// dan fungsi apply(player) yang mengubah statistik pemain.
const Upgrades = {
  pool: [
    { id: 'damage', name: 'Pedang Tajam', desc: '+1 damage tebasan', apply(p) { p.damage += 1; } },
    { id: 'speed', name: 'Kaki Ringan', desc: 'Lari 12% lebih cepat', apply(p) { p.speed *= 1.12; } },
    { id: 'hp', name: 'Hati Tambahan', desc: '+1 hati penuh dan pulih 1 hati', apply(p) { p.maxHp += 4; p.heal(4); } },
    { id: 'rate', name: 'Tebasan Cepat', desc: 'Menebas 20% lebih cepat', apply(p) { p.attackSpeed *= 1.2; } },
    { id: 'reach', name: 'Tebasan Lebar', desc: 'Jangkauan tebasan +14', apply(p) { p.reach += 14; } },
    { id: 'roll', name: 'Guling Lincah', desc: 'Jeda guling 25% lebih singkat', apply(p) { p.rollCdMult *= 0.75; } },
    { id: 'armor', name: 'Perisai Kayu', desc: 'Damage yang diterima -1', apply(p) { p.armor += 1; } },
    { id: 'drain', name: 'Haus Darah', desc: 'Tiap 4 musuh kalah, pulih setengah hati', apply(p) { p.drainEvery = p.drainEvery ? Math.max(2, p.drainEvery - 1) : 4; } },
    { id: 'meat', name: 'Pemburu Daging', desc: '+12% peluang daging jatuh', apply(p) { p.meatChance += 0.12; } },
    { id: 'heal', name: 'Istirahat Singkat', desc: 'Pulihkan seluruh hati sekarang', apply(p) { p.heal(p.maxHp); } }
  ],

  // Ambil `count` upgrade acak yang belum mencapai batas tumpukan
  pick(player, count = 3) {
    const available = this.pool.filter((u) => (player.upgrades[u.id] || 0) < CONFIG.MAX_UPGRADE_STACK);
    const choices = [];
    while (choices.length < count && available.length > 0) {
      const i = Math.floor(Math.random() * available.length);
      choices.push(available.splice(i, 1)[0]);
    }
    return choices;
  },

  take(player, upgrade) {
    upgrade.apply(player);
    player.upgrades[upgrade.id] = (player.upgrades[upgrade.id] || 0) + 1;
  }
};
