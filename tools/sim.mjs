// Simulasi pemain otomatis untuk menyetel keseimbangan.
// Pakai: node tools/sim.mjs [jumlahRun] [skill: santai|biasa|jago] [v] [babak 1-3]
import * as G from '../js/game.js';
import * as D from '../js/data.js';

import { SKILLS, act, morning } from './bot.mjs';

export function run(seed, skill, babak = 1, from = null) {
  const sk = SKILLS[skill];
  const s = from || G.newGame(seed);
  const days = [];
  let guard = 0;
  while (s.phase !== 'tamat' && guard++ < 100) {
    if (s.phase === 'pasar') { morning(s, sk); G.openShop(s); if (s.guide) G.endGuide(s, true); }
    let acc = 0;
    while (s.phase === 'buka' || s.phase === 'tutup') {
      const dt = 0.05; G.update(s, dt); acc += dt;
      if (acc >= sk.react) { acc = 0; if (Math.random() > sk.miss) act(s, sk); }
    }
    if (s.phase === 'ringkas') {
      const L = s.lastSummary; days.push(L);
      if (s.canWin) { G.finishBabak(s); break; }
      G.nextDay(s);
    }
  }
  return { s, days };
}

// Babak 2: mulai dari hasil Babak 1 yang dimenangkan (pemain yang sama)
function runB2(seed, skill) {
  let tries = 0, r;
  do { r = run(seed + tries * 7919, skill); tries++; } while (r.s.ended !== 'menang' && tries < 6);
  if (r.s.ended !== 'menang') return r;
  G.startBabak(r.s, 2);
  return run(seed, skill, 2, r.s);
}
// Babak 3: Babak 1 dan 2 dimenangkan dulu. Pemain santai memakai hasil Babak 2 milik pemain biasa, karena bot santai belum bisa menamatkannya.
function runB3(seed, skill) {
  let tries = 0, r; const pra = skill === 'santai' ? 'biasa' : skill;
  do { r = runB2(seed + tries * 104729, pra); tries++; } while (!(r.s.ended === 'menang' && r.s.babak === 2) && tries < 8);
  if (r.s.ended !== 'menang') return r;
  G.startBabak(r.s, 3);
  return run(seed, skill, 3, r.s);
}
const N = +(process.argv[2] || 6), skill = process.argv[3] || 'biasa', verbose = process.argv[4] === 'v', B = +(process.argv[5] || 1);
let wins = 0, winDays = [], finals = [];
for (let r = 0; r < N; r++) {
  const { s, days } = B === 3 ? runB3(1000 + r, skill) : B === 2 ? runB2(1000 + r, skill) : run(1000 + r, skill);
  if (s.ended === 'menang') { wins++; winDays.push(s.endDay); }
  finals.push(s.saldo);
  if (verbose || r === 0) {
    console.log(`--- run ${r} (${skill}) hasil: ${s.ended} saldo ${G.fmt(s.saldo)} ---`);
    for (const d of days) console.log(`H${d.day} omzet ${G.fmt(d.revenue)} untung ${G.fmt(d.profit)} saldo ${G.fmt(d.saldo)} layani ${d.served} cepat ${d.fast} kabur ${d.angry} hilang ${d.lost}(penuh ${d.lostFull} habis ${d.lostHabis} mahal ${d.lostPrice}) pop ${d.popTo.toFixed(0)} ★${d.ratingTo.toFixed(1)} ojek ${d.ojekDone}/${d.ojekFail} bor ${d.bor?.status || '-'} sisa ${d.waste.join(', ')}`);
    if (B === 3) console.log('larut:', days.map(d => d.larut).join(','), 'capek:', days.map(d => (d.capek || []).length).join(''), 'tenaga:', JSON.stringify(s.tenaga));
    if (B >= 2) console.log('kios:', days.map(d => d.kios).join(','), 'bintang:', days.map(d => d.stars).join(''), 'strategi:', s.rival?.choice);
    console.log('upgrade:', Object.keys(s.upgrades).join(','), 'resep:', Object.keys(s.recipes).join(','));
  }
}
console.log(`\n${skill}: menang ${wins}/${N}, hari menang: ${winDays.join(',')}, saldo akhir: ${finals.map(G.fmt).join(' | ')}`);
