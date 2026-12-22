// Simulasi pemain otomatis untuk menyetel keseimbangan.
// Pakai: node tools/sim.mjs [jumlahRun] [skill: santai|biasa|jago]
import * as G from '../js/game.js';
import * as D from '../js/data.js';

import { SKILLS, act, morning } from './bot.mjs';

function run(seed, skill) {
  const sk = SKILLS[skill];
  const s = G.newGame(seed);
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
      if (s.canWin) { G.rentKiosk(s); break; }
      G.nextDay(s);
    }
  }
  return { s, days };
}

const N = +(process.argv[2] || 6), skill = process.argv[3] || 'biasa', verbose = process.argv[4] === 'v';
let wins = 0, winDays = [], finals = [];
for (let r = 0; r < N; r++) {
  const { s, days } = run(1000 + r, skill);
  if (s.ended === 'menang') { wins++; winDays.push(s.endDay); }
  finals.push(s.saldo);
  if (verbose || r === 0) {
    console.log(`--- run ${r} (${skill}) hasil: ${s.ended} saldo ${G.fmt(s.saldo)} ---`);
    for (const d of days) console.log(`H${d.day} omzet ${G.fmt(d.revenue)} untung ${G.fmt(d.profit)} saldo ${G.fmt(d.saldo)} layani ${d.served} cepat ${d.fast} kabur ${d.angry} hilang ${d.lost}(penuh ${d.lostFull} habis ${d.lostHabis} mahal ${d.lostPrice}) pop ${d.popTo.toFixed(0)} ★${d.ratingTo.toFixed(1)} ojek ${d.ojekDone}/${d.ojekFail} bor ${d.bor?.status || '-'} sisa ${d.waste.join(', ')}`);
    console.log('upgrade:', Object.keys(s.upgrades).join(','), 'resep:', Object.keys(s.recipes).join(','));
  }
}
console.log(`\n${skill}: menang ${wins}/${N}, hari menang: ${winDays.join(',')}, saldo akhir: ${finals.map(G.fmt).join(' | ')}`);
