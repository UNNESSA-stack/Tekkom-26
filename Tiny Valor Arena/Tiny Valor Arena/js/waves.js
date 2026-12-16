// Data gelombang: tiap elemen = satu gelombang, berisi jumlah tiap jenis musuh.
// Gelombang terakhir (8) berisi boss (nama di CONFIG.BOSS_NAME).
const WAVES = [
  { warrior: 3 },
  { warrior: 4 },
  { warrior: 3, archer: 2 },
  { warrior: 4, archer: 2, lancer: 1 },
  { warrior: 3, archer: 3, lancer: 2 },
  { warrior: 5, archer: 3, lancer: 2 },
  { warrior: 6, archer: 3, lancer: 3 },
  { boss: 1, warrior: 2 }
];

// Mengubah data gelombang menjadi antrean jenis musuh yang diacak, boss selalu di depan.
function buildWaveQueue(waveNumber) {
  const data = WAVES[waveNumber - 1];
  const queue = [];
  for (const type in data) {
    for (let i = 0; i < data[type]; i++) queue.push(type);
  }
  // acak urutan (Fisher-Yates), lalu pindahkan boss ke depan
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  queue.sort((a, b) => (a === 'boss' ? -1 : 0) - (b === 'boss' ? -1 : 0));
  return queue;
}
