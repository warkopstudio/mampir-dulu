// Pemain otomatis (dipakai simulasi Node & uji di peramban)
import * as G from '../js/game.js';
import * as D from '../js/data.js';

export const SKILLS = {
  santai: { react: 0.95, miss: 0.25, upgrades: 0.5, lab: false, buyMul: 0.9 },
  biasa:  { react: 0.6,  miss: 0.12, upgrades: 1,   lab: true,  buyMul: 1.0 },
  jago:   { react: 0.38, miss: 0.04, upgrades: 1,   lab: true,  buyMul: 1.1 },
};

function need(s) {
  const n = {};
  for (const c of s.customers) if (['order', 'walk', 'queue'].includes(c.st)) for (const o of c.order) if (!o.done) n[o.k] = (n[o.k] || 0) + 1;
  const b = s.borongan; if (b && b.status === 'aktif') for (const k in b.need) { const l = b.need[k] - (b.got[k] || 0); if (l > 0) n[k] = (n[k] || 0) + l; }
  return n;
}

export function act(s, sk) {
  const k = s.kitchen;
  for (const c of s.customers) if (c.st === 'ask') { G.answerAsk(s, c.id, c.ask === 'nawar' || Math.random() < 0.5); return; }
  for (const o of s.ojek.offers) if (G.ojekSlotsFree(s) > 0) { G.acceptOjek(s, o.id, true); return; }
  if (s.cat && !s.cat.fed && k.rack.length > 2) { G.feedCat(s); return; }
  const n = need(s);
  const nk = (key) => n[key] || 0;
  // sajikan
  for (let i = 0; i < k.glasses.length; i++) { const g = k.glasses[i]; if (g && g.t >= D.COOK.pour && nk(g.addon ? `dr:${g.base}:${g.addon}` : `dr:${g.base}`)) { if (G.serveGlass(s, i).ok) return; } }
  for (let i = 0; i < k.bowls.length; i++) { const b = k.bowls[i]; if (b && nk(G.miKey(b.style, b.telur, b.cabai, b.kornet))) { if (G.serveBowl(s, i).ok) return; } }
  for (let i = 0; i < k.rack.length; i++) { if (nk('gr:' + k.rack[i].type) || (s.borongan?.status === 'aktif' && nk('gr:any'))) { if (G.serveRack(s, i).ok) return; } }
  // tiriskan
  for (let i = 0; i < k.pots.length; i++) {
    const p = k.pots[i]; const st = G.potState(p);
    if (st === 'gosong') { G.trashPot(s, i); return; }
    if (st === 'pas' || st === 'lembek') {
      const keys = Object.keys(n).filter(x => x.startsWith('mi:')).map(G.parseKey).filter(d => d.telur === p.telur);
      const style = keys.length ? keys[0].style : 'goreng';
      if (G.drainPot(s, i, style).ok) return;
    }
  }
  for (let i = 0; i < k.wok.length; i++) { const st = G.wokState(k.wok[i]); if (st === 'gosong') { G.trashWok(s, i); return; } if (st === 'pas' || st === 'coklat') { if (G.liftWok(s, i).ok) return; } }
  // topping
  for (const b of k.bowls) if (b) {
    const want = Object.keys(n).filter(x => x.startsWith('mi:')).map(G.parseKey).find(d => d.style === b.style && d.telur === b.telur && d.cabai > b.cabai);
    if (want) { G.addCabai(s); return; }
    const wk = Object.keys(n).filter(x => x.startsWith('mi:')).map(G.parseKey).find(d => d.style === b.style && d.telur === b.telur && d.kornet && !b.kornet);
    if (wk) { G.addKornet(s); return; }
  }
  for (const g of k.glasses) if (g && !g.addon) {
    for (const [ad, base] of [['jahe', 'kopiHitam'], ['aren', 'kopiSusu'], ['susu', 'esTeh']]) if (g.base === base && nk(`dr:${base}:${ad}`) > k.glasses.filter(x => x && x.addon === ad).length) { G.addDrinkAddon(s, ad); return; }
  }
  // buang mangkuk tak terpakai
  for (let i = 0; i < k.bowls.length; i++) { const b = k.bowls[i]; if (b && !nk(G.miKey(b.style, b.telur, b.cabai, b.kornet)) && s.clock - b.born > 15) { G.trashBowl(s, i); return; } }
  // masak
  const miNeed = Object.entries(n).filter(([x]) => x.startsWith('mi:')).reduce((a, [, v]) => a + v, 0);
  const miIn = k.pots.filter(Boolean).length + k.bowls.filter(Boolean).length;
  const telurNeed = Object.entries(n).filter(([x]) => x.startsWith('mi:') && x.includes(':t1')).reduce((a, [, v]) => a + v, 0);
  const telurIn = k.pots.filter(p => p && p.telur).length + k.bowls.filter(b => b && b.telur).length;
  if (telurNeed > telurIn && k.pots.some(p => p && !p.telur)) { G.addTelur(s); return; }
  if (miNeed > miIn && G.startMi(s).ok) return;
  for (const base of ['kopiHitam', 'kopiSusu', 'esTeh']) {
    const want = Object.entries(n).filter(([x]) => x.startsWith('dr:' + base)).reduce((a, [, v]) => a + v, 0);
    const have = k.glasses.filter(g => g && g.base === base).length;
    if (want > have && G.startDrink(s, base).ok) return;
  }
  const ph = G.currentPhase(s);
  for (const t of ['bakwan', 'tempe', 'pisang', 'bakwanKeju']) {
    const want = nk('gr:' + t) + (ph?.rush && t !== 'bakwanKeju' ? 1 : 0);
    const have = k.rack.filter(r => r.type === t).length + k.wok.filter(w => w && w.type === t).length;
    if (want > have && G.startGorengan(s, t).ok) return;
  }
  if (nk('gr:any') && G.startGorengan(s, 'tempe').ok) return;
}

export function morning(s, sk) {
  // belanja
  const scale = (0.7 + s.pop / 60) * sk.buyMul * (G.isTanggalTua(s.day) ? 1 : 1.25);
  const target = { mi: 22, telur: 14, cabai: 12, tepung: 16, tempe: 12, pisang: 10, minyak: 40, kopi: 16, susu: 8, teh: 16, es: 14, gas: 110 };
  for (const k in target) {
    let guard = 0;
    while (s.inv[k] < target[k] * scale && guard++ < 6 && s.saldo > 30000) { if (!G.buy(s, k, 1).ok) break; }
  }
  if (s.market.rare && s.saldo > 60000) G.buy(s, s.market.rare.k, 1);
  // upgrade
  if (Math.random() < sk.upgrades) {
    const u = G.nextUpgrade(s);
    const pri = ['panci2', 'termos', 'wajan', 'bangku', 'etalase', 'speaker', 'terpal', 'helper', 'papan', 'colokan', 'cooler', 'bangku3'];
    const want = pri.find(id => !s.upgrades[id] && D.UPGRADES.find(x => x.id === id).day <= s.day);
    if (want) { const up = D.UPGRADES.find(x => x.id === want); if (s.saldo - up.cost > 110000 && s.day < 13) G.buyUpgrade(s, want); }
  }
  // lab
  if (sk.lab) for (const id in D.RECIPES) { const R = D.RECIPES[id]; if (R.find === 'coba' && !s.recipes[id]) G.labTry(s, R.combo[0], R.combo.slice(1)); }
}

