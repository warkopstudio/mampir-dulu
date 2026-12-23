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
  if (s.babak >= 2 && kios(s, k, n, nk)) return;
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
    for (const [ad, base] of [['jahe', 'kopiHitam'], ['jahe', 'kopiSusu'], ['aren', 'kopiSusu'], ['susu', 'esTeh']]) if (g.base === base && nk(`dr:${base}:${ad}`) > k.glasses.filter(x => x && x.addon === ad && x.base === base).length) { G.addDrinkAddon(s, ad); return; }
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

// dapur kios (Babak 2)
function kios(s, k, n, nk) {
  for (let i = 0; i < k.plates.length; i++) { const p = k.plates[i]; if (p && nk(G.ntKey(p.cabai, p.kornet))) { if (G.servePlate(s, i).ok) return true; } }
  for (let i = 0; i < k.grill.length; i++) { const r = k.grill[i]; if (r && r.top && G.rotiState(r) === 'matang' && nk(G.rbKey(r.top))) { if (G.serveRoti(s, i).ok) return true; } }
  for (let i = 0; i < k.ec.length; i++) { const e = k.ec[i]; if (e && e.sirup && nk(G.ecKey(e))) { if (G.serveEc(s, i).ok) return true; } }
  for (let i = 0; i < k.teflon.length; i++) { const st = G.teflonState(k.teflon[i]); if (st === 'gosong') { G.trashTeflon(s, i); return true; } if ((st === 'pas' || st === 'coklat') && G.liftTeflon(s, i).ok) return true; }
  for (let i = 0; i < k.grill.length; i++) { const st = G.rotiState(k.grill[i]); if (st === 'gosong') { G.trashRoti(s, i); return true; } if (st === 'balik') { G.flipRoti(s, i); return true; } }
  if (nk('nt:c0:k1') > k.plates.filter(p => p && p.kornet).length && k.plates.some(p => p && !p.cabai && !p.kornet) && G.addKornetNasi(s).ok) return true;
  const plWant1 = nk('nt:c1'), plHave1 = k.plates.filter(p => p && p.cabai).length;
  if (plWant1 > plHave1 && k.plates.some(p => p && !p.cabai && !p.kornet) && G.addSambal(s).ok) return true;
  for (const r of k.grill) if (r && G.rotiState(r) === 'matang' && !r.top) {
    const wc = nk('rb:coklat') + nk('rb:ck') - k.grill.filter(x => x && (x.top === 'coklat' || x.top === 'ck')).length;
    const top = wc > 0 ? 'coklat' : 'keju';
    if (G.addTopping(s, top).ok) return true;
  }
  if (nk('rb:ck') > k.grill.filter(x => x && x.top === 'ck').length && k.grill.some(x => x && x.top === 'coklat') && G.addTopping(s, 'keju').ok) return true;
  if (k.ec.some(e => e && !e.sirup && e.t >= D.COOK.serut) && G.addSirup(s).ok) return true;
  if (nk('ec:susu') > k.ec.filter(e => e && e.susu).length && k.ec.some(e => e && e.sirup && !e.susu) && G.addSusuEc(s).ok) return true;
  // buang yang tak terpakai lama
  for (let i = 0; i < k.plates.length; i++) { const p = k.plates[i]; if (p && !nk(G.ntKey(p.cabai, p.kornet)) && s.clock - p.born > 18) { G.trashPlate(s, i); return true; } }
  // mulai
  const ntWant = nk('nt:c0') + nk('nt:c1') + nk('nt:c0:k1'), ntHave = k.teflon.filter(Boolean).length + k.plates.filter(Boolean).length;
  if (ntWant > ntHave && G.startNasiTelur(s).ok) return true;
  const rbWant = nk('rb:coklat') + nk('rb:keju') + nk('rb:ck'), rbHave = k.grill.filter(Boolean).length;
  if (rbWant > rbHave && G.startRoti(s).ok) return true;
  const ecWant = nk('ec') + nk('ec:susu'), ecHave = k.ec.filter(Boolean).length;
  if (ecWant > ecHave && G.startEsCampur(s).ok) return true;
  return false;
}

export function morning(s, sk) {
  // belanja
  const scale = (0.7 + s.pop / 60) * sk.buyMul * (G.isTanggalTua(s.day) ? 1 : 1.25);
  const target = s.babak >= 3
    ? { mi: 26, telur: 34, cabai: 18, tepung: 16, tempe: 12, pisang: 10, minyak: 50, kopi: 34, susu: 18, teh: 18, es: 22, gas: 190, nasi: 22, roti: 14, cokelat: 12, keju: 9, buah: 9, sirup: 9, kornet: s.recipes.nasiKornet ? 7 : 1, jahe: s.recipes.kopiJahe || s.recipes.kopiSubuh ? 10 : 1 }
    : s.babak >= 2
    ? { mi: 18, telur: 22, cabai: 14, tepung: 14, tempe: 10, pisang: 8, minyak: 40, kopi: 18, susu: 10, teh: 16, es: 20, gas: 130, nasi: 14, roti: 12, cokelat: 10, keju: 8, buah: 10, sirup: 10 }
    : { mi: 22, telur: 14, cabai: 12, tepung: 16, tempe: 12, pisang: 10, minyak: 40, kopi: 16, susu: 8, teh: 16, es: 14, gas: 110 };
  for (const k in target) {
    let guard = 0;
    while (s.inv[k] < target[k] * scale && guard++ < 6 && s.saldo > 30000) { if (!G.buy(s, k, 1).ok) break; }
  }
  if (s.market.rare && s.saldo > 60000) G.buy(s, s.market.rare.k, 1);
  if (s.rival && s.rival.open && !s.rival.choice) G.chooseRival(s, sk.rival || 'klasik');
  if (s.babak >= 3 && sk.upgrades >= 1) G.jadwalOtomatis(s);
  // upgrade
  if (Math.random() < sk.upgrades) {
    const u = G.nextUpgrade(s);
    const pri = s.babak >= 3
      ? ['jali', 'panci2', 'termos', 'sari', 'helper', 'teflon2', 'mesinKopi', 'cctv', 'grill3', 'wajan', 'proyektor', 'genset', 'kulkas', 'neon', 'speaker', 'tvKios', 'etalase', 'colokan', 'terpal', 'papan']
      : s.babak >= 2
      ? ['panci2', 'termos', 'teflon2', 'sari', 'grill3', 'wajan', 'kulkas', 'neon', 'helper', 'speaker', 'tvKios', 'etalase', 'terpal', 'papan', 'colokan']
      : ['panci2', 'termos', 'wajan', 'bangku', 'etalase', 'speaker', 'terpal', 'helper', 'papan', 'colokan', 'cooler', 'bangku3'];
    const want = pri.find(id => !s.upgrades[id] && G.upgradeOpen(s, D.UPGRADES.find(x => x.id === id)));
    const keep = s.babak >= 3 ? 330000 : s.babak >= 2 ? 250000 : 110000;
    if (want) { const up = D.UPGRADES.find(x => x.id === want); if (s.saldo - up.cost > keep && s.day < 13) G.buyUpgrade(s, want); }
  }
  // lab
  if (sk.lab) for (const id in D.RECIPES) { const R = D.RECIPES[id]; if (R.find === 'coba' && !s.recipes[id] && (R.babak || 1) <= s.babak) G.labTry(s, R.combo[0], R.combo.slice(1)); }
}

