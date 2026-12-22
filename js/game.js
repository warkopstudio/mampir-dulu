// ============================================================
//  MAMPIR DULU! — LOGIKA PERMAINAN (tanpa gambar, bisa diuji di Node)
//  State sepenuhnya JSON, jadi bisa disimpan kapan saja.
// ============================================================
import * as D from './data.js';

// ---------- RNG ber-seed (mulberry32) ----------
export function rng(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (s, a, b) => a + Math.floor(rng(s) * (b - a + 1));
const pick = (s, arr) => arr[Math.floor(rng(s) * arr.length)];
function wpick(s, pairs) { // [[val, w],...]
  let tot = 0; for (const p of pairs) tot += Math.max(0, p[1]);
  let r = rng(s) * tot;
  for (const p of pairs) { r -= Math.max(0, p[1]); if (r <= 0) return p[0]; }
  return pairs[pairs.length - 1][0];
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// efek sementara untuk tampilan (tidak disimpan)
export const fx = [];
function emit(e) { fx.push(e); if (fx.length > 200) fx.shift(); }

// ---------- Kunci hidangan ----------
export const miKey = (style, telur, cabai, kornet) => `mi:${style}:t${telur ? 1 : 0}:c${cabai | 0}:k${kornet ? 1 : 0}`;
export function parseKey(k) {
  const p = k.split(':');
  if (p[0] === 'mi') return { st: 'mi', style: p[1], telur: p[2] === 't1', cabai: +p[3].slice(1), kornet: p[4] === 'k1' };
  if (p[0] === 'gr') return { st: 'wok', type: p[1] };
  return { st: 'bar', base: p[1], addon: p[2] || null };
}
export function recipeOfKey(k) {
  for (const id in D.RECIPES) if (D.RECIPES[id].dish === k) return id;
  return null;
}
export function dishName(k) {
  const r = recipeOfKey(k);
  if (r) return D.RECIPES[r].name;
  const d = parseKey(k);
  if (d.st === 'mi') {
    let n = { goreng: 'Mi Goreng', rebus: 'Mi Rebus', nyemek: 'Mi Nyemek' }[d.style];
    if (d.telur) n += d.style === 'goreng' ? ' + Telur Ceplok' : ' + Telur Rebus';
    if (d.kornet) n += ' + Kornet';
    if (d.cabai === 1) n += ' + Pedas'; else if (d.cabai === 2) n += ' + Pedas x2';
    return n;
  }
  if (d.st === 'wok') return { bakwan: 'Bakwan', tempe: 'Tempe Goreng', pisang: 'Pisang Goreng', bakwanKeju: 'Bakwan Keju', any: 'Gorengan' }[d.type];
  const b = { kopiHitam: 'Kopi Hitam', kopiSusu: 'Kopi Susu', esTeh: 'Es Teh' }[d.base];
  return d.addon ? b + ' + ' + { jahe: 'Jahe', aren: 'Gula Aren', susu: 'Susu' }[d.addon] : b;
}

// harga jual hidangan (mengikuti harga yang diatur pemain)
export function dishPrice(s, k) {
  const r = recipeOfKey(k);
  if (r && s.recipes[r]) return s.prices[r];
  const d = parseKey(k);
  if (d.st === 'mi') {
    let p = s.prices['mi' + cap(d.style)];
    if (d.telur) p += s.prices.telur;
    return p;
  }
  if (d.st === 'wok') return d.type === 'bakwanKeju' ? s.prices.bakwanKeju : s.prices.gorengan;
  return s.prices[d.base];
}
export function dishRef(k) {
  const r = recipeOfKey(k);
  if (r) return D.RECIPES[r].ref;
  const d = parseKey(k);
  if (d.st === 'mi') return D.MENU['mi' + cap(d.style)].ref + (d.telur ? D.MENU.telur.ref : 0);
  if (d.st === 'wok') return d.type === 'bakwanKeju' ? D.RECIPES.bakwanKeju.ref : D.MENU.gorengan.ref;
  return D.MENU[d.base].ref;
}
function cap(x) { return x[0].toUpperCase() + x.slice(1); }

// ---------- Kalender ----------
export function dateOf(day) {
  let d = D.GOAL.startDate + day - 1;
  let month = 12;
  if (d > D.GOAL.monthDays) { d -= D.GOAL.monthDays; month = 1; }
  return { d, month };
}
export function isTanggalTua(day) { const { d, month } = dateOf(day); return month === 12 && d >= 20; }
export function dateLabel(day) {
  const { d, month } = dateOf(day);
  return `${d} ${month === 12 ? 'Des' : 'Jan'}`;
}

// ---------- State baru ----------
export function newGame(seed) {
  const s = {
    v: 1, version: D.VERSION,
    rng: (seed ?? Math.floor(Math.random() * 2 ** 31)) | 0,
    day: 1, minute: 360, phase: 'pasar', // 'pasar' | 'buka' | 'tutup' | 'ringkas' | 'tamat'
    saldo: D.GOAL.startCash,
    inv: {}, invCost: {}, batches: {},
    prices: {}, pop: D.DEMAND.popStart,
    rating: { list: [4, 4, 5, 4, 4], avg: 4.2 },
    upgrades: {}, cap: { ...D.START_CAP },
    recipes: {}, codesUsed: [], labTries: 0,
    debts: [], regulars: {}, kttSeen: {},
    vendor: { pts: 0 },
    market: null, weather: 'cerah', event: null,
    borongan: null, boronganDone: {},
    ojek: { unlocked: false, offers: [], nextId: 1 },
    kitchen: null, customers: [], nextCid: 1,
    combo: { n: 0, last: -99, best: 0 }, luck: 0,
    missions: [], day0: null, dayStats: null, lastSummary: null,
    totals: { revenue: 0, served: 0, lost: 0, bestCombo: 0, days: 0, profit: 0 },
    clock: 0, // detik nyata sejak buka
    tut: { done: false },
    settings: { sound: true, music: true },
    lastPlayDate: null, ended: null,
  };
  for (const k in D.INGREDIENTS) { s.inv[k] = 0; s.invCost[k] = D.INGREDIENTS[k].base / D.INGREDIENTS[k].pack; }
  for (const k in D.START_INV) addStock(s, k, D.START_INV[k], s.invCost[k]);
  for (const k in D.MENU) s.prices[k] = D.MENU[k].price;
  for (const k in D.RECIPES) s.prices[k] = D.RECIPES[k].price;
  s.kitchen = freshKitchen(s);
  setupMorning(s);
  return s;
}

function freshKitchen(s) {
  return {
    pots: Array.from({ length: s.cap.pots }, () => null),
    bowls: Array.from({ length: s.cap.bowls }, () => null),
    wok: Array.from({ length: s.cap.wok }, () => null),
    rack: [],
    glasses: Array.from({ length: s.cap.glasses }, () => null),
  };
}
function fitKitchen(s) {
  const k = s.kitchen;
  const fit = (arr, n) => { while (arr.length < n) arr.push(null); };
  fit(k.pots, s.cap.pots); fit(k.bowls, s.cap.bowls); fit(k.wok, s.cap.wok); fit(k.glasses, s.cap.glasses);
}

// ---------- Stok ----------
function addStock(s, k, q, unitCost) {
  const old = s.inv[k] || 0;
  s.invCost[k] = old + q > 0 ? ((s.invCost[k] || 0) * old + unitCost * q) / (old + q) : unitCost;
  s.inv[k] = old + q;
  if (D.INGREDIENTS[k].spoil != null) {
    (s.batches[k] ||= []).push({ q, d: s.day });
  }
}
function useStock(s, k, q = 1) {
  if ((s.inv[k] || 0) < q - 1e-9) return false;
  s.inv[k] -= q;
  if (s.dayStats) s.dayStats.cogs += (s.invCost[k] || 0) * q;
  const b = s.batches[k];
  if (b) { let r = q; while (r > 0 && b.length) { const t = Math.min(r, b[0].q); b[0].q -= t; r -= t; if (b[0].q <= 1e-9) b.shift(); } }
  return true;
}
export function has(s, k, q = 1) { return (s.inv[k] || 0) >= q - 1e-9; }

// ---------- Pagi: pasar, cuaca, acara ----------
function setupMorning(s) {
  const day = s.day;
  // cuaca
  s.weather = D.WEATHER_SCRIPT[day] || wpick(s, D.WEATHER_RANDOM);
  // acara
  s.event = D.EVENT_SCRIPT[day] || null;
  if (!s.event && day > 2 && rng(s) < D.EVENT_RANDOM_CHANCE) s.event = pick(s, ['matiLampu', 'razia', 'bola', 'kerjaBakti']);
  if (s.event === 'viral' && s.rating.avg < 3.6) s.event = 'bola';
  // pasar
  const prev = s.market ? s.market.prices : null;
  const newsIdx = D.MARKET_SCRIPT[day] ?? Math.floor(rng(s) * D.MARKET_NEWS.length);
  const news = D.MARKET_NEWS[newsIdx];
  const prices = {};
  for (const k in D.INGREDIENTS) {
    const ing = D.INGREDIENTS[k];
    let m = 1 + (rng(s) * 2 - 1) * ing.vol;
    if (news.mult[k]) m *= news.mult[k];
    if (s.weather === 'hujan' || s.weather === 'hujanDeras') { if (k === 'cabai') m *= 1.12; }
    if (k === 'telur' && day >= 1 && day <= 8) m *= 1 + day * 0.012; // menjelang tahun baru
    prices[k] = Math.round(ing.base * m / 100) * 100;
  }
  // tawaran langka Bu Sri
  let rare = null;
  if (day >= 2) {
    const unseen = D.VENDOR.rareItems.filter(k => !(s.vendor.seen || {})[k]);
    const force = unseen.length && day >= 3 + (3 - unseen.length) * 2;
    if (force || rng(s) < D.VENDOR.rareChance) {
      const k = unseen.length ? pick(s, unseen) : pick(s, D.VENDOR.rareItems);
      rare = { k, price: prices[k], max: 2 };
      (s.vendor.seen ||= {})[k] = true;
    }
  }
  s.market = { prices, prev, news: news.text, rare, line: pick(s, D.VENDOR.lines), bought: {} };
  // borongan pemberitahuan / aktif
  s.borongan = null;
  for (const b of D.BORONGAN) {
    if (b.day === day && !s.boronganDone[b.id]) {
      s.borongan = { id: b.id, need: { ...b.items }, got: {}, status: 'menunggu', sel: false };
    }
  }
  // utang dibayar?
  s.morningNews = [];
  const muda = !isTanggalTua(day);
  const keep = [];
  for (const dbt of s.debts) {
    const pPay = dbt.ktt === 'butagih' ? (dateOf(day).d === 1 ? 0.9 : 0.03) : (muda ? 0.4 : 0.12);
    const pVan = dbt.ktt === 'butagih' ? 0.0 : 0.07;
    const r = rng(s);
    if (r < pPay) { s.saldo += dbt.amount; s.morningNews.push(`${dbt.name} bayar utang Rp${fmt(dbt.amount)}.`); s.totals.revenue += dbt.amount; }
    else if (r < pPay + pVan) { s.morningNews.push(`${dbt.name} pindah kos tanpa pamit. Utang Rp${fmt(dbt.amount)} lenyap.`); }
    else keep.push(dbt);
  }
  s.debts = keep;
  s.missions = genMissions(s);
  s.phase = 'pasar';
}

export function fmt(n) { return Math.round(n).toLocaleString('id-ID'); }

export function vendorDisc(s) {
  let d = 0; for (const t of D.VENDOR.tiers) if (s.vendor.pts >= t.pts) d = t.disc; return d;
}
export function marketPrice(s, k) {
  const p = s.market.prices[k];
  return Math.round(p * (1 - vendorDisc(s)) / 100) * 100;
}
export function canBuy(s, k) {
  const ing = D.INGREDIENTS[k];
  if (!ing.rare) return true;
  if (k === 'aren') return !!s.recipes.kopiAren;
  const r = s.market.rare;
  return r && r.k === k && (s.market.bought[k] || 0) < r.max;
}
export function buy(s, k, packs = 1, emergency = false) {
  const ing = D.INGREDIENTS[k];
  if (!emergency && !canBuy(s, k)) return { ok: false, msg: 'Tidak dijual hari ini.' };
  if (emergency && ing.rare) return { ok: false, msg: 'Warung sebelah tidak jual itu.' };
  let price = emergency ? Math.round(s.market.prices[k] * 1.25 / 100) * 100 : marketPrice(s, k);
  const total = price * packs;
  if (s.saldo < total) return { ok: false, msg: 'Saldo tidak cukup.' };
  s.saldo -= total;
  addStock(s, k, ing.pack * packs, price / ing.pack);
  s.market.bought[k] = (s.market.bought[k] || 0) + packs;
  if (!emergency) s.vendor.pts += total / 10000;
  if (s.dayStats) s.dayStats.belanja += total; else (s.preBelanja = (s.preBelanja || 0) + total);
  return { ok: true, total };
}
// jual kembali tidak ada (realistis). Batalkan beli di pasar diperbolehkan selama masih di pasar.
export function unbuy(s, k) {
  if (s.phase !== 'pasar') return { ok: false };
  const n = s.market.bought[k] || 0; const ing = D.INGREDIENTS[k];
  if (!n || s.inv[k] < ing.pack) return { ok: false };
  const price = marketPrice(s, k);
  s.market.bought[k] = n - 1;
  s.inv[k] -= ing.pack; s.saldo += price; s.vendor.pts = Math.max(0, s.vendor.pts - price / 10000);
  s.preBelanja = (s.preBelanja || 0) - price;
  const b = s.batches[k]; if (b && b.length) { const last = b[b.length - 1]; last.q -= ing.pack; if (last.q <= 0) b.pop(); }
  return { ok: true };
}

// ---------- Misi ----------
function genMissions(s) {
  const pool = D.MISSIONS.filter(m => !m.minDay || s.day >= m.minDay).filter(m => m.id !== 'ojek5' || s.ojek.unlocked || s.day >= D.OJEK.unlockDay);
  const out = [];
  while (out.length < 3 && pool.length) {
    const i = Math.floor(rng(s) * pool.length); const m = pool.splice(i, 1)[0];
    const prog = Math.min(1, (s.day - 1) / 10);
    let n = Math.round(m.n[0] + (m.n[1] - m.n[0]) * prog);
    if (m.money) n = Math.round(n / 5000) * 5000;
    out.push({ id: m.id, text: m.text.replace('{n}', m.money ? fmt(n) : n), n, p: 0, done: false, reward: m.reward, failed: false });
  }
  return out;
}
function mission(s, id, add = 1, setTo = null) {
  for (const m of s.missions) {
    if (m.id !== id || m.done || m.failed) continue;
    m.p = setTo != null ? setTo : m.p + add;
    if (m.p >= m.n) { m.done = true; s.saldo += m.reward; s.dayStats.missionCash += m.reward; s.pop = clamp(s.pop + 1, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'mission', text: m.text, reward: m.reward }); }
  }
}
function missionFail(s, id) { for (const m of s.missions) if (m.id === id && !m.done) m.failed = true; }

// ---------- Mulai hari ----------
export function openShop(s) {
  if (s.phase !== 'pasar') return;
  s.phase = 'buka';
  s.minute = 360; s.clock = 0;
  s.customers = []; s.ojek.offers = [];
  s.combo = { n: 0, last: -99, best: s.combo.best };
  s.ojek.unlocked = s.day >= D.OJEK.unlockDay;
  s.dayStats = {
    revenue: 0, ojekRev: 0, borRev: 0, cogs: 0, belanja: s.preBelanja || 0, served: 0, fast: 0, angry: 0, lostFull: 0, lostHabis: 0, lostPrice: 0,
    mi: 0, wok: 0, bar: 0, gosong: 0, wasteRack: 0, utangGiven: 0, missionCash: 0, popStart: s.pop, ratingStart: s.rating.avg,
    ojek5: 0, ojekDone: 0, ojekFail: 0, tips: 0, bonus: 0, regularsSeen: {}, kttToday: null, pakrtToday: false, mysteryToday: 0, limaToday: 0,
    arrivals: 0, lastArrival: 0, gas: 0,
  };
  s.preBelanja = 0;
  s.kitchen.rack = [];
  for (const kk of ['pots', 'bowls', 'wok', 'glasses']) s.kitchen[kk] = s.kitchen[kk].map(() => null);
  if (s.event === 'kritikus') s.dayStats.mysteryPlan = ri(s, 0, 2);
  s.guide = (s.day === 1 && !s.tut.guided) ? { active: true, spawned: false, cid: null } : null;
  emit({ t: 'open' });
}

export function currentPhase(s) {
  for (const p of D.PHASES) if (s.minute < p.to) return p;
  return null;
}
export function clockLabel(m) {
  const h = Math.floor(m / 60), mm = Math.floor(m % 60);
  return `${String(h).padStart(2, '0')}.${String(mm).padStart(2, '0')}`;
}

// ---------- Update per frame ----------
export function update(s, dt) {
  if (s.phase !== 'buka' && s.phase !== 'tutup') return;
  dt = Math.min(dt, 0.25);
  s.clock += dt;
  const ph = currentPhase(s);
  if (ph) {
    s.minute += (ph.to - ph.from) / ph.dur * dt;
    if (s.minute >= 1320) { s.minute = 1320; s.phase = 'tutup'; s.closeAt = s.clock; emit({ t: 'closing' }); }
  }
  updateKitchen(s, dt);
  if (s.phase === 'buka') { spawnLogic(s, dt, ph); ojekLogic(s, dt); boronganLogic(s); }
  updateCustomers(s, dt);
  helperLogic(s, dt);
  if (s.phase === 'tutup') {
    const active = s.customers.filter(c => c.st !== 'leave');
    if (!active.length || s.clock - s.closeAt > 25) {
      for (const c of active) { c.st = 'leave'; c.t = 0; }
      if (!s.customers.length || s.clock - s.closeAt > 27) endDay(s);
    }
  }
}

// ---------- Dapur ----------
function gasOK(s) { return s.inv.gas > 0; }
function updateKitchen(s, dt) {
  const k = s.kitchen;
  let burners = 0;
  const gas = gasOK(s);
  for (const p of k.pots) if (p) { burners++; if (gas) p.t += dt; }
  if (gas) {
    let wokOn = k.wok.some(w => w);
    for (const w of k.wok) if (w) w.t += dt;
    let pour = 0;
    for (const g of k.glasses) if (g && g.t < D.COOK.pour) { g.t += dt; pour++; if (g.t >= D.COOK.pour) emit({ t: 'pourDone' }); }
    const use = burners * D.GAS_USE.pot + (wokOn ? D.GAS_USE.wok : 0) + (pour ? D.GAS_USE.termos : 0);
    if (use > 0) { const u = use * dt; s.inv.gas = Math.max(0, s.inv.gas - u); s.dayStats.cogs += u * (s.invCost.gas || 220); s.dayStats.gas += u; if (s.inv.gas <= 0) emit({ t: 'gasHabis' }); }
  }
  const loss = s.upgrades.etalase ? D.COOK.warmLossEtalase : D.COOK.warmLoss;
  for (const r of k.rack) r.warm = Math.max(0, r.warm - loss * dt);
}

export function potState(p) {
  if (!p) return 'empty';
  const c = D.COOK.mi;
  if (p.t < c.cook) return 'mentah';
  if (p.t < c.done) return 'pas';
  if (p.t < c.burn) return 'lembek';
  return 'gosong';
}
export function wokState(w) {
  if (!w) return 'empty';
  const c = D.COOK.wok;
  if (w.t < c.cook) return 'mentah';
  if (w.t < c.done) return 'pas';
  if (w.t < c.burn) return 'coklat';
  return 'gosong';
}

export function startMi(s) {
  const k = s.kitchen;
  const i = k.pots.findIndex(p => !p);
  if (i < 0) return fail('Semua panci terpakai');
  if (!gasOK(s)) return fail('Gas habis!');
  if (!useStock(s, 'mi')) return fail('Stok mi habis');
  k.pots[i] = { t: 0, telur: false };
  emit({ t: 'sfx', n: 'drop' }); tutorial(s, 'mi');
  return { ok: true, i };
}
export function addTelur(s) {
  const k = s.kitchen;
  // prioritas: panci yang pesanannya butuh telur
  const cands = k.pots.map((p, i) => [p, i]).filter(([p]) => p && !p.telur && potState(p) !== 'gosong');
  if (!cands.length) return fail('Masukkan mi dulu, baru telur');
  if (!has(s, 'telur')) return fail('Stok telur habis');
  useStock(s, 'telur');
  const [p, i] = cands[0]; p.telur = true;
  emit({ t: 'sfx', n: 'egg' });
  return { ok: true, i };
}
export function drainPot(s, i, style) {
  const k = s.kitchen; const p = k.pots[i];
  if (!p) return fail('Panci kosong');
  const st = potState(p);
  if (st === 'mentah') return fail('Mi belum matang');
  if (st === 'gosong') return fail('Gosong! Buang dulu');
  const b = k.bowls.findIndex(x => !x);
  if (b < 0) return fail('Mangkuk penuh, sajikan dulu');
  k.bowls[b] = { style, telur: p.telur, cabai: 0, kornet: false, q: st === 'lembek' ? 0.7 : 1, born: s.clock };
  k.pots[i] = null;
  emit({ t: 'sfx', n: 'drain' }); tutorial(s, 'drain');
  return { ok: true, b };
}
export function trashPot(s, i) { if (s.kitchen.pots[i]) { s.kitchen.pots[i] = null; emit({ t: 'sfx', n: 'trash' }); return { ok: true }; } return fail(''); }

function bowlKey(b) { return miKey(b.style, b.telur, b.cabai, b.kornet); }
function neededKeys(s) {
  const need = {};
  for (const c of s.customers) if (c.st === 'order' || c.st === 'queue' || c.st === 'walk') for (const o of c.order) if (!o.done) need[o.k] = (need[o.k] || 0) + 1;
  if (s.borongan && s.borongan.status === 'aktif') for (const k in s.borongan.need) { const left = s.borongan.need[k] - (s.borongan.got[k] || 0); if (left > 0) need[k] = (need[k] || 0) + left; }
  return need;
}
function pickTarget(list, makeKey, s) {
  const need = neededKeys(s);
  // pilih item yang setelah ditambah menjadi kunci yang dibutuhkan
  for (const [it, i] of list) if (need[makeKey(it)]) return [it, i];
  return list[0];
}
export function addCabai(s) {
  const k = s.kitchen;
  const cands = k.bowls.map((b, i) => [b, i]).filter(([b]) => b && b.cabai < 2);
  if (!cands.length) return fail('Tiriskan mi ke mangkuk dulu');
  if (!has(s, 'cabai')) return fail('Stok cabai habis');
  const [b, i] = pickTarget(cands, (b) => miKey(b.style, b.telur, b.cabai + 1, b.kornet), s);
  useStock(s, 'cabai'); b.cabai++;
  emit({ t: 'sfx', n: 'sprinkle' });
  return { ok: true, i };
}
export function addKornet(s) {
  const k = s.kitchen;
  if (!s.recipes.miKornet) return fail('Resepnya belum ketemu');
  const cands = k.bowls.map((b, i) => [b, i]).filter(([b]) => b && !b.kornet);
  if (!cands.length) return fail('Tiriskan mi ke mangkuk dulu');
  if (!has(s, 'kornet')) return fail('Stok kornet habis');
  const [b, i] = pickTarget(cands, (b) => miKey(b.style, b.telur, b.cabai, true), s);
  useStock(s, 'kornet'); b.kornet = true;
  emit({ t: 'sfx', n: 'sprinkle' });
  return { ok: true, i };
}
export function trashBowl(s, i) { if (s.kitchen.bowls[i]) { s.kitchen.bowls[i] = null; emit({ t: 'sfx', n: 'trash' }); return { ok: true }; } return fail(''); }
export function serveBowl(s, i) {
  const b = s.kitchen.bowls[i]; if (!b) return fail('');
  const r = serveDish(s, bowlKey(b), b.q, { from: 'bowl', i });
  if (r.ok) { s.kitchen.bowls[i] = null; s.dayStats.mi++; mission(s, 'serveMi'); }
  return r;
}

const WOK_ING = { bakwan: ['tepung'], tempe: ['tempe'], pisang: ['pisang'], bakwanKeju: ['tepung', 'keju'] };
export function startGorengan(s, type) {
  const k = s.kitchen;
  if (type === 'bakwanKeju' && !s.recipes.bakwanKeju) return fail('Resepnya belum ketemu');
  const i = k.wok.findIndex(w => !w);
  if (i < 0) return fail('Wajan penuh');
  if (!gasOK(s)) return fail('Gas habis!');
  for (const ing of WOK_ING[type]) if (!has(s, ing)) return fail(`Stok ${D.INGREDIENTS[ing].name.toLowerCase()} habis`);
  if (!has(s, 'minyak')) return fail('Minyak goreng habis');
  for (const ing of WOK_ING[type]) useStock(s, ing);
  useStock(s, 'minyak');
  k.wok[i] = { type, t: 0 };
  emit({ t: 'sfx', n: 'sizzleIn' }); tutorial(s, 'wok');
  return { ok: true, i };
}
export function liftWok(s, i) {
  const k = s.kitchen; const w = k.wok[i]; if (!w) return fail('');
  const st = wokState(w);
  if (st === 'mentah') return fail('Belum matang');
  if (st === 'gosong') return fail('Gosong! Buang');
  if (k.rack.length >= s.cap.rack) return fail('Rak gorengan penuh');
  k.rack.push({ type: w.type, warm: 100, q: st === 'coklat' ? 0.85 : 1 });
  k.wok[i] = null;
  emit({ t: 'sfx', n: 'lift' }); tutorial(s, 'lift');
  return { ok: true };
}
export function trashWok(s, i) {
  const w = s.kitchen.wok[i]; if (!w) return fail('');
  if (wokState(w) === 'gosong') { s.dayStats.gosong++; missionFail(s, 'noWaste'); }
  s.kitchen.wok[i] = null; emit({ t: 'sfx', n: 'trash' }); return { ok: true };
}
export function serveRack(s, i) {
  const r = s.kitchen.rack[i]; if (!r) return fail('');
  const cold = r.warm < D.COOK.coldAt;
  const q = r.q * (cold ? (r.warm < 15 ? 0.55 : 0.75) : 1);
  const res = serveDish(s, 'gr:' + r.type, q, { from: 'rack', i, cold });
  if (res.ok) { s.kitchen.rack.splice(i, 1); s.dayStats.wok++; if (!cold) mission(s, 'serveWok'); }
  return res;
}
export function trashRack(s, i) { if (s.kitchen.rack[i]) { s.kitchen.rack.splice(i, 1); s.dayStats.wasteRack++; emit({ t: 'sfx', n: 'trash' }); return { ok: true }; } return fail(''); }

const DRINK_ING = { kopiHitam: ['kopi'], kopiSusu: ['kopi', 'susu'], esTeh: ['teh', 'es'] };
export function startDrink(s, base) {
  const k = s.kitchen;
  const i = k.glasses.findIndex(g => !g);
  if (i < 0) return fail('Gelas penuh, sajikan dulu');
  for (const ing of DRINK_ING[base]) if (!has(s, ing)) return fail(`Stok ${D.INGREDIENTS[ing].name.toLowerCase()} habis`);
  for (const ing of DRINK_ING[base]) useStock(s, ing);
  k.glasses[i] = { base, addon: null, t: 0 };
  emit({ t: 'sfx', n: base === 'esTeh' ? 'ice' : 'pour' }); tutorial(s, 'bar');
  return { ok: true, i };
}
const ADDON_FOR = { jahe: ['kopiHitam', 'kopiJahe'], aren: ['kopiSusu', 'kopiAren'], susu: ['esTeh', 'tehTarik'] };
export function addDrinkAddon(s, addon) {
  const [base, rec] = ADDON_FOR[addon];
  if (!s.recipes[rec]) return fail('Resepnya belum ketemu');
  const cands = s.kitchen.glasses.map((g, i) => [g, i]).filter(([g]) => g && g.base === base && !g.addon);
  if (!cands.length) return fail(`Buat ${dishName('dr:' + base)} dulu`);
  if (!has(s, addon)) return fail('Stoknya habis');
  useStock(s, addon);
  const [g, i] = pickTarget(cands, () => `dr:${base}:${addon}`, s);
  g.addon = addon;
  emit({ t: 'sfx', n: 'stir' });
  return { ok: true, i };
}
export function trashGlass(s, i) { if (s.kitchen.glasses[i]) { s.kitchen.glasses[i] = null; emit({ t: 'sfx', n: 'trash' }); return { ok: true }; } return fail(''); }
export function serveGlass(s, i) {
  const g = s.kitchen.glasses[i]; if (!g) return fail('');
  if (g.t < D.COOK.pour) return fail('Masih dituang');
  const key = g.addon ? `dr:${g.base}:${g.addon}` : `dr:${g.base}`;
  const r = serveDish(s, key, 1, { from: 'glass', i });
  if (r.ok) { s.kitchen.glasses[i] = null; s.dayStats.bar++; mission(s, 'serveBar'); }
  return r;
}

function fail(msg) { if (msg) emit({ t: 'nope', msg }); return { ok: false, msg }; }

// ---------- Menyajikan ----------
export function serveDish(s, key, q, src) {
  const bor = s.borongan;
  const borNeed = (k) => bor && bor.status === 'aktif' && ((bor.need[k] || 0) - (bor.got[k] || 0) > 0);
  const borKeyFor = (k) => borNeed(k) ? k : (k.startsWith('gr:') && borNeed('gr:any') ? 'gr:any' : null);
  const toBor = () => { const bk = borKeyFor(key); bor.got[bk] = (bor.got[bk] || 0) + 1; emit({ t: 'served', to: 'bor', key, src }); emit({ t: 'sfx', n: 'box' }); checkBor(s); return { ok: true, to: 'bor' }; };
  if (bor && bor.sel && borKeyFor(key)) return toBor();
  // pelanggan menurut urutan datang (ojol & yang duduk)
  const list = s.customers.filter(c => c.st === 'order').sort((a, b) => a.arrivedAt - b.arrivedAt);
  for (const c of list) {
    const o = c.order.find(o => !o.done && o.k === key);
    if (!o) continue;
    o.done = true; o.q = q;
    c.pat = Math.min(c.patMax, c.pat + c.patMax * 0.12);
    emit({ t: 'served', to: c.id, key, src });
    emit({ t: 'sfx', n: 'serve' });
    if (c.order.every(o => o.done)) completeCustomer(s, c);
    return { ok: true, to: c.id };
  }
  if (bor && borKeyFor(key)) return toBor();
  return fail('Belum ada yang pesan ini');
}

function checkBor(s) {
  const b = s.borongan; const def = D.BORONGAN.find(x => x.id === b.id);
  if (Object.keys(b.need).every(k => (b.got[k] || 0) >= b.need[k])) {
    b.status = 'selesai'; s.boronganDone[b.id] = 'ok';
    s.saldo += def.pay; s.dayStats.borRev += def.pay; s.dayStats.revenue += def.pay; s.totals.revenue += def.pay;
    s.pop = clamp(s.pop + 6, D.DEMAND.popMin, D.DEMAND.popMax);
    emit({ t: 'borDone', pay: def.pay, name: def.name }); emit({ t: 'sfx', n: 'fanfare' });
  }
}
function boronganLogic(s) {
  const b = s.borongan; if (!b) return;
  const def = D.BORONGAN.find(x => x.id === b.id);
  if (b.status === 'menunggu' && s.minute >= def.open) { b.status = 'aktif'; emit({ t: 'borOpen', name: def.name }); }
  if (b.status === 'aktif' && s.minute >= def.due) {
    b.status = 'gagal'; s.boronganDone[b.id] = 'gagal';
    s.pop = clamp(s.pop - 12, D.DEMAND.popMin, D.DEMAND.popMax);
    emit({ t: 'borFail', name: def.name }); emit({ t: 'sfx', n: 'fail' });
  }
}
export function toggleBorSel(s) { if (s.borongan && s.borongan.status === 'aktif') { s.borongan.sel = !s.borongan.sel; return { ok: true }; } return { ok: false }; }

function completeCustomer(s, c) {
  const ds = s.dayStats;
  let bill = 0;
  for (const o of c.order) bill += dishPrice(s, o.k) * o.q;
  if (c.disc) bill *= c.disc;
  const ratio = c.pat / c.patMax;
  const fast = ratio > 0.55;
  // combo
  if (s.clock - s.combo.last <= D.DEMAND.comboWindow) s.combo.n++; else s.combo.n = 1;
  s.combo.last = s.clock;
  s.combo.best = Math.max(s.combo.best, s.combo.n);
  s.totals.bestCombo = Math.max(s.totals.bestCombo, s.combo.n);
  mission(s, 'combo', 0, s.combo.n);
  let tip = 0;
  if (fast) { tip = bill * D.DEMAND.tipFast * (1 + Math.min(D.DEMAND.comboMax, (s.combo.n - 1) * D.DEMAND.comboStep) * 2); ds.fast++; mission(s, 'fastServe'); }
  if (s.luck > 0) { tip += bill * 0.3; s.luck--; }
  const poor = c.order.some(o => o.q < 0.9);
  if (c.ojek) {
    let stars = ratio > 0.5 ? 5 : ratio > 0.3 ? 4 : ratio > 0.15 ? 3 : 2;
    if (poor) stars = Math.max(1, stars - 1);
    const pay = Math.round(bill * (1 - D.OJEK.commission));
    s.saldo += pay; ds.revenue += pay; ds.ojekRev += pay; s.totals.revenue += pay; ds.ojekDone++;
    addRating(s, stars);
    if (stars === 5) { ds.ojek5++; mission(s, 'ojek5'); }
    emit({ t: 'pay', cid: c.id, amount: pay, tip: 0, ojek: true });
    emit({ t: 'review', stars, text: pick(s, D.OJEK.reviews[stars]) });
    c.st = 'leave'; c.t = 0; c.mood = stars >= 4 ? 'happy' : 'meh';
  } else {
    tip = Math.round(tip / 500) * 500;
    if (c.utang) {
      s.debts.push({ name: c.name || 'Pembeli', amount: Math.round(bill), day: s.day, ktt: c.ktt || null, look: c.look });
      ds.utangGiven += Math.round(bill);
      emit({ t: 'pay', cid: c.id, amount: 0, utang: Math.round(bill) });
    } else {
      const pay = Math.round(bill) + tip;
      s.saldo += pay; ds.revenue += pay; ds.tips += tip; s.totals.revenue += pay;
      emit({ t: 'pay', cid: c.id, amount: pay, tip, combo: s.combo.n });
    }
    c.st = c.lima ? 'lima' : 'eat'; c.t = 0;
    c.eatDur = c.lima ? 55 + rng(s) * 15 : D.DEMAND.eatTime[0] + rng(s) * (D.DEMAND.eatTime[1] - D.DEMAND.eatTime[0]);
    c.mood = poor ? 'meh' : 'happy';
    if (poor) emit({ t: 'say', cid: c.id, text: pick(s, ['Kok dingin ya...', 'Mi-nya lembek nih.', 'Hmm, lumayan lah.']) });
  }
  ds.served++; s.totals.served++;
  s.pop = clamp(s.pop + (poor ? 0.05 : fast ? 0.3 : 0.2), D.DEMAND.popMin, D.DEMAND.popMax);
  // tamu misterius
  if (c.mystery) {
    const good = fast && !poor;
    const bonus = good ? 40000 : 0;
    if (good) { s.saldo += bonus; ds.bonus += bonus; }
    s.pop = clamp(s.pop + (good ? 8 : -6), D.DEMAND.popMin, D.DEMAND.popMax);
    emit({ t: 'mystery', good, bonus });
  }
  // langganan
  if (c.regular) {
    const r = s.regulars[c.regular] ||= { visits: 0 };
    r.visits++;
    if (r.visits === 3) emit({ t: 'toast', text: `${c.name} sekarang langganan tetap! ★` });
  }
  if (c.firstRecipe) { s.pop = clamp(s.pop + 2, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'toast', text: `${c.name || 'Pembeli'} terkesan dengan ${D.RECIPES[c.firstRecipe].name}!` }); }
}

function addRating(s, stars) {
  s.rating.list.push(stars);
  if (s.rating.list.length > 12) s.rating.list.shift();
  s.rating.avg = s.rating.list.reduce((a, b) => a + b, 0) / s.rating.list.length;
}

// ---------- Kedatangan pelanggan ----------
function arrivalMult(s, ph) {
  const W = D.WEATHER[s.weather];
  let m = D.DEMAND.arrivalPop(s.pop) * W.arrival;
  if (s.upgrades.terpal && (s.weather === 'hujan' || s.weather === 'hujanDeras')) m = Math.max(m, D.DEMAND.arrivalPop(s.pop) * 0.95);
  const tua = isTanggalTua(s.day);
  m *= tua ? D.DEMAND.tanggalTua.arrival : D.DEMAND.tanggalMuda.arrival;
  if (dateOf(s.day).d === 1) m *= D.DEMAND.gajianBoost;
  const ev = s.event && D.EVENTS[s.event];
  if (ev && ev.arrival) { if (ev.arrival.all) m *= ev.arrival.all; if (ev.arrival[ph.id]) m *= ev.arrival[ph.id]; }
  if (s.upgrades.papan) m *= 1.12;
  if (ph.id === 'malam') { if (s.upgrades.terpal) m *= 1.3; if (s.upgrades.colokan) m *= 1.4; }
  // harga murah → lebih ramai
  const ratio = avgPriceRatio(s);
  if (ratio < 1) m *= 1 + Math.min(D.DEMAND.cheapBoost, (1 - ratio) * 1.2);
  m *= D.rampAt(D.RAMP.arrival, s.day);
  if (ph.rush) { const q = (s.minute - ph.from) / (ph.to - ph.from); m *= 0.5 + 0.8 * Math.sin(Math.PI * Math.min(1, Math.max(0, q))); }
  return m;
}
export function avgPriceRatio(s) {
  const ks = ['miGoreng', 'miRebus', 'miNyemek', 'gorengan', 'kopiHitam', 'kopiSusu', 'esTeh'];
  let t = 0; for (const k of ks) t += s.prices[k] / D.MENU[k].ref; return t / ks.length;
}
export function arrivalRate(s) { const ph = currentPhase(s); return ph ? ph.rate * arrivalMult(s, ph) : 0; }

function seatsFree(s) {
  const used = new Set(s.customers.filter(c => c.seat != null && c.st !== 'leave').map(c => c.seat));
  const free = []; for (let i = 0; i < s.cap.seats; i++) if (!used.has(i)) free.push(i);
  return free;
}

function spawnLogic(s, dt, ph) {
  if (!ph) return;
  const rate = ph.rate * arrivalMult(s, ph);
  const active = s.customers.filter(c => !c.ojek && (c.st === 'order' || c.st === 'ask' || c.st === 'walk' || c.st === 'queue')).length;
  // tutorial terpandu hari 1: hanya satu pembeli contoh sampai tutorial selesai
  if (s.guide && s.guide.active) {
    if (!s.guide.spawned && s.clock > 2) { s.guide.spawned = true; const c = spawnCustomer(s, ph, false, { type: 'mahasiswa', order: ['mi:rebus:t1:c0:k0', 'dr:esTeh'] }); if (c) { c.guide = true; s.guide.cid = c.id; } }
    return;
  }
  // jaga agar tak terlalu lama sepi: bila jeda terlalu panjang, satu pembeli datang
  const maxGap = ph.rush ? 18 : 34;
  const due = s.clock - (s.dayStats.lastArrival || 0) > maxGap;
  if (active < D.rampAt(D.RAMP.maxOrders, s.day) && (rng(s) < rate * dt || due)) {
    s.dayStats.lastArrival = s.clock;
    const group = s.cap.seats >= 5 && rng(s) < (isTanggalTua(s.day) ? 0.1 : 0.18) ? ri(s, 2, 3) : 1;
    for (let g = 0; g < group; g++) spawnCustomer(s, ph, g > 0);
  }
  // Pak RT si kucing
  if (s.day >= 2 && !s.dayStats.pakrtToday && (ph.id === 'siang' || ph.id === 'malam') && rng(s) < 0.006 * dt) {
    if (rng(s) < 0.5) { s.dayStats.pakrtToday = true; s.cat = { t: 0, dur: 30, fed: false }; emit({ t: 'cat' }); }
    else s.dayStats.pakrtToday = true;
  }
  if (s.cat) { s.cat.t += dt; if (s.cat.t > s.cat.dur) s.cat = null; }
}

export function feedCat(s) {
  if (!s.cat || s.cat.fed) return fail('');
  const i = s.kitchen.rack.findIndex(r => r.type === 'tempe') >= 0 ? s.kitchen.rack.findIndex(r => r.type === 'tempe') : (s.kitchen.rack.length ? 0 : -1);
  if (i < 0) { emit({ t: 'say', cid: 'cat', text: 'Meong? (minta gorengan)' }); return fail('Rak gorengan kosong'); }
  s.kitchen.rack.splice(i, 1);
  s.cat.fed = true; s.cat.dur = s.cat.t + 6; s.luck = 3;
  emit({ t: 'catFed' }); emit({ t: 'sfx', n: 'meow' });
  return { ok: true };
}

function genLook(s, type) {
  const outfit = D.CUSTOMER_TYPES[type].outfit;
  const female = rng(s) < 0.5 || outfit === 'ibu';
  return {
    seed: Math.floor(rng(s) * 1e9), outfit, female,
    skin: ri(s, 0, 5), face: ri(s, 0, 2),
    hair: female ? (rng(s) < (outfit === 'ibu' ? 0.85 : 0.55) ? 'kerudung' : pick(s, ['panjang', 'kuncir', 'bob', 'ikal'])) : pick(s, ['pendek', 'cepak', 'jabrik', 'belah', 'botak', 'ikal', 'topi']),
    hairCol: ri(s, 0, 3), kerudungCol: ri(s, 0, 7), clothCol: ri(s, 0, 7),
    glasses: rng(s) < 0.22, beard: !female && rng(s) < 0.2, mustache: !female && rng(s) < 0.25,
    helmet: outfit === 'ojol' && rng(s) < 0.45,
  };
}

function availKey(s, k) {
  const d = parseKey(k);
  if (d.st === 'mi') {
    if (!has(s, 'mi') && !s.kitchen.bowls.some(Boolean) && !s.kitchen.pots.some(Boolean)) return false;
    if (d.telur && !has(s, 'telur')) return false;
    if (d.cabai && !has(s, 'cabai', d.cabai)) return false;
    if (d.kornet && !(s.recipes.miKornet && has(s, 'kornet'))) return false;
    return true;
  }
  if (d.st === 'wok') {
    if (s.kitchen.rack.some(r => r.type === d.type)) return true;
    if (d.type === 'bakwanKeju') return s.recipes.bakwanKeju && has(s, 'keju') && has(s, 'tepung');
    return has(s, WOK_ING[d.type][0]) && has(s, 'minyak');
  }
  const ings = DRINK_ING[d.base]; for (const i of ings) if (!has(s, i)) return false;
  if (d.addon) { const rec = ADDON_FOR[d.addon][1]; if (!s.recipes[rec] || !has(s, d.addon)) return false; }
  return true;
}

function genOrder(s, type, ph, spendMul) {
  const T = D.CUSTOMER_TYPES[type]; const W = D.WEATHER[s.weather];
  const pagi = ph.id === 'pagi', malam = ph.id === 'malam';
  const wMi = T.prefs.mi * W.mi * (pagi ? 0.7 : malam ? 1.3 : 1.2);
  const wWok = T.prefs.wok * W.wok * (pagi ? 1.4 : 1);
  const wBar = T.prefs.bar * (pagi ? 1.3 : 1);
  const pack = wpick(s, [
    ['mi+bar', 30 * wMi * wBar], ['mi', 12 * wMi], ['bar+wok', 24 * wBar * wWok], ['wok', 12 * wWok],
    ['bar', 10 * wBar], ['mi+wok', 7 * wMi * wWok], ['mi+bar+wok', 6 * wMi * wBar * wWok * spendMul],
  ]);
  const order = [];
  const unlocked = (id) => s.recipes[id];
  if (pack.includes('mi')) {
    let style = wpick(s, [['goreng', 45], ['rebus', W.mi > 1.2 ? 45 : 28], ['nyemek', 25]]);
    let telur = rng(s) < 0.55 * spendMul;
    let cabai = rng(s) < 0.35 ? 1 : 0;
    let kornet = false;
    let k = miKey(style, telur, cabai, kornet);
    if (unlocked('miSetan') && rng(s) < 0.16) k = D.RECIPES.miSetan.dish;
    else if (unlocked('miKornet') && rng(s) < (isTanggalTua(s.day) ? 0.08 : 0.2)) k = D.RECIPES.miKornet.dish;
    order.push(k);
  }
  if (pack.includes('bar')) {
    const b = wpick(s, [['kopiHitam', (pagi ? 1.4 : 1) * (W.bar.kopiHitam || 1) * (type === 'pelajar' ? 0.3 : 1)], ['kopiSusu', (W.bar.kopiSusu || 1)], ['esTeh', (W.bar.esTeh || 1) * (pagi ? 0.7 : 1.3)]]);
    let k = 'dr:' + b;
    if (b === 'kopiHitam' && unlocked('kopiJahe') && rng(s) < (W.mi > 1.2 ? 0.45 : 0.15)) k = D.RECIPES.kopiJahe.dish;
    if (b === 'kopiSusu' && unlocked('kopiAren') && rng(s) < 0.35) k = D.RECIPES.kopiAren.dish;
    if (b === 'esTeh' && unlocked('tehTarik') && rng(s) < 0.3) k = D.RECIPES.tehTarik.dish;
    order.push(k);
  }
  if (pack.includes('wok')) {
    const n = wpick(s, [[1, 3], [2, 4 * spendMul], [3, 2 * spendMul * spendMul]]) + (type === 'ibu' ? ri(s, 1, 2) : 0);
    for (let i = 0; i < n; i++) {
      let t = wpick(s, [['bakwan', 4], ['tempe', 3], ['pisang', has(s, 'pisang') || s.kitchen.rack.some(r => r.type === 'pisang') ? 3 : 0]]);
      if (unlocked('bakwanKeju') && rng(s) < 0.3) t = 'bakwanKeju';
      order.push('gr:' + t);
    }
  }
  return order;
}

function spawnCustomer(s, ph, inGroup = false, forced = null) {
  const ds = s.dayStats;
  // kapasitas
  const free = seatsFree(s);
  const queue = s.customers.filter(c => c.st === 'queue').length;
  ds.arrivals++;
  // tipe
  const types = Object.entries(D.CUSTOMER_TYPES).map(([id, t]) => {
    let w = t.w;
    if (t.needs && s.upgrades[t.needs]) w = 0.9;
    const ev = s.event && D.EVENTS[s.event];
    if (ev && ev.typeMult && ev.typeMult[id]) w *= ev.typeMult[id];
    if (id === 'pelajar' && ph.id === 'malam') w *= 0.2;
    if (id === 'ibu' && ph.id === 'malam') w *= 0.3;
    if (id === 'gamer' && ph.id !== 'malam') w *= 0.3;
    return [id, w];
  });
  let type = forced?.type || wpick(s, types);
  let c = { id: s.nextCid++, type, look: genLook(s, type), st: 'walk', t: 0, seat: null, order: [], arrivedAt: s.clock, mood: 'neutral' };
  // pelanggan tetap / KTT / misterius
  if (forced && forced.order) { c.order = []; }
  if (!forced && !inGroup) {
    const regs = D.REGULARS.filter(r => !ds.regularsSeen[r.id]);
    if (regs.length && rng(s) < 0.09) {
      const r = pick(s, regs); ds.regularsSeen[r.id] = true;
      c.type = r.type; c.look = genLookSeeded(s, r.id, r.type); c.name = r.name; c.regular = r.id; c.fav = r.fav; c.line = r.line;
    } else if (s.day >= 2 && !ds.kttToday && rng(s) < D.KTT_CHANCE) {
      const ids = ['dodo', 'tata', 'butagih', 'pakirit'];
      const id = pick(s, ids); ds.kttToday = id;
      const K = D.KTT[id]; c.ktt = id; c.name = K.name; c.fav = K.fav; c.line = K.line; c.type = 'mahasiswa';
    } else if ((s.event === 'kritikus' && ds.mysteryToday < 1 && ph.id === ['pagi', 'siang', 'sore'][ds.mysteryPlan || 0]) || (s.day >= 4 && rng(s) < 0.012 && ds.mysteryToday < 1)) {
      c.mystery = true; ds.mysteryToday++; c.name = 'Tamu Misterius';
    } else if (rng(s) < (s.upgrades.colokan ? 0.09 : 0.035) && ph.id !== 'pagi' && ds.limaToday < 2) {
      c.lima = true; ds.limaToday++; c.type = 'mahasiswa'; c.look = genLook(s, 'mahasiswa');
    }
  }
  if (!free.length && queue >= D.DEMAND.queueMax) { ds.lostFull++; s.totals.lost++; emit({ t: 'lost', why: 'penuh' }); return null; }
  // pesanan
  const tua = isTanggalTua(s.day);
  const spendMul = D.CUSTOMER_TYPES[c.type].spend * (tua ? D.DEMAND.tanggalTua.spend : D.DEMAND.tanggalMuda.spend);
  let wanted = forced?.order ? forced.order.slice() : c.lima ? ['dr:esTeh'] : c.fav ? (rng(s) < 0.8 ? c.fav.slice() : genOrder(s, c.type, ph, spendMul)) : genOrder(s, c.type, ph, spendMul);
  // ketersediaan
  const avail = wanted.filter(k => availKey(s, k));
  if (!avail.length) { ds.lostHabis++; s.totals.lost++; s.pop = clamp(s.pop - 0.4, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'lost', why: 'habis', key: wanted[0] }); return null; }
  // harga
  const ok = [];
  let rejected = 0;
  for (const k of avail) {
    const ratio = dishPrice(s, k) / dishRef(k);
    const p = ratio <= 1 ? 1 : Math.exp(-D.DEMAND.priceK * (ratio - 1) * (c.type === 'kantoran' ? 0.6 : 1));
    if (rng(s) < p) ok.push(k); else rejected++;
  }
  if (!ok.length) { ds.lostPrice++; s.totals.lost++; s.pop = clamp(s.pop - 0.6, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'lost', why: 'mahal' }); return null; }
  c.order = ok.map(k => ({ k, done: false, q: 1 }));
  if (rejected) c.complain = 'Mahal ya... yang itu nggak jadi.';
  // resep rahasia pertama kali
  for (const o of c.order) { const r = recipeOfKey(o.k); if (r && !(s.recipeServed ||= {})[r]) { c.firstRecipe = r; s.recipeServed[r] = true; break; } }
  // kesabaran
  let pat = D.CUSTOMER_TYPES[c.type].patience * (1 + (c.order.length - 1) * 0.22);
  if (s.upgrades.speaker) pat *= 1.15;
  pat *= D.rampAt(D.RAMP.patience, s.day);
  if (c.regular && (s.regulars[c.regular]?.visits || 0) >= 3) pat *= 1.2;
  c.pat = c.patMax = pat;
  // utang & nawar
  const utangP = c.ktt === 'butagih' ? 1 : (tua ? D.DEMAND.tanggalTua.utang : D.DEMAND.tanggalMuda.utang);
  if (forced?.order) { /* pembeli contoh tutorial: tanpa utang/nawar */ }
  else if (!c.mystery && !c.lima && rng(s) < utangP) c.ask = 'utang';
  else if (c.ktt === 'pakirit') c.ask = 'nawar';
  // tempat
  if (free.length) { c.seat = free[Math.floor(rng(s) * free.length)]; c.st = 'walk'; }
  else { c.st = 'queue'; }
  c.walkDur = 1.6 + rng(s) * 0.8;
  s.customers.push(c);
  emit({ t: 'arrive', cid: c.id });
  // langganan bawa teman
  if (c.regular && (s.regulars[c.regular]?.visits || 0) >= 3 && rng(s) < 0.35) {
    setTimeoutLike(s, () => spawnCustomer(s, ph, true));
  }
  return c;
}
function setTimeoutLike(s, fn) { fn(); }
function genLookSeeded(s, id, type) {
  const save = s.rng; let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  s.rng = h; const l = genLook(s, type); s.rng = save; return l;
}

export function answerAsk(s, cid, yes) {
  const c = s.customers.find(c => c.id === cid); if (!c || c.st !== 'ask') return fail('');
  if (!c.no) c.no = (s.dayStats.ticketNo = (s.dayStats.ticketNo || 0) + 1);
  if (c.ask === 'utang') {
    if (yes) { c.utang = true; c.st = 'order'; emit({ t: 'say', cid, text: pick(s, ['Makasih, besok dibayar!', 'Baik banget sih. Nanti kubayar ya.', 'Dicatat ya, jangan lupa!']) }); }
    else {
      if (c.ktt === 'butagih' || rng(s) < 0.55) { c.st = 'leave'; c.t = 0; c.mood = 'angry'; s.pop = clamp(s.pop - 1, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'say', cid, text: 'Yaudah deh, nggak jadi.' }); }
      else { c.st = 'order'; emit({ t: 'say', cid, text: 'Hehe, iya deh bayar tunai.' }); }
    }
  } else if (c.ask === 'nawar') {
    if (yes) { c.disc = 0.8; c.st = 'order'; s.pop = clamp(s.pop + 0.5, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'say', cid, text: 'Nah gitu! Pelanggan dihargai.' }); }
    else if (rng(s) < 0.45) { c.st = 'order'; emit({ t: 'say', cid, text: 'Pelit... ya sudah, harga normal.' }); }
    else { c.st = 'leave'; c.t = 0; c.mood = 'angry'; emit({ t: 'say', cid, text: 'Di warung sebelah lebih murah!' }); }
  }
  return { ok: true };
}
export function limaAction(s, cid, act) {
  const c = s.customers.find(c => c.id === cid); if (!c || c.st !== 'lima') return fail('');
  if (act === 'biar') { c.tolerated = true; emit({ t: 'say', cid, text: 'Makasih, Bang. WiFi-nya kenceng.' }); }
  else if (act === 'tawar') {
    if (rng(s) < 0.6) { c.st = 'order'; c.order.push({ k: 'gr:' + pick(s, ['bakwan', 'tempe']), done: false, q: 1 }, { k: 'gr:bakwan', done: false, q: 1 }); c.pat = c.patMax = 30; c.lima = true; c.extra = true; emit({ t: 'say', cid, text: 'Boleh deh, dua gorengan.' }); }
    else emit({ t: 'say', cid, text: 'Nanti aja, Bang. Lagi hemat.' });
  } else if (act === 'usir') { c.st = 'leave'; c.t = 0; c.mood = 'meh'; s.pop = clamp(s.pop - 2, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'say', cid, text: 'Oh... iya, permisi.' }); }
  return { ok: true };
}

function updateCustomers(s, dt) {
  const ds = s.dayStats;
  for (const c of s.customers) {
    c.t += dt;
    if (c.st === 'walk' && c.t >= c.walkDur) {
      c.t = 0; c.arrivedAt = s.clock;
      c.st = c.ask ? 'ask' : 'order';
      c.no = (s.dayStats.ticketNo = (s.dayStats.ticketNo || 0) + 1);
      if (c.line) emit({ t: 'say', cid: c.id, text: c.line });
      else if (c.complain) emit({ t: 'say', cid: c.id, text: c.complain });
    } else if (c.st === 'queue') {
      c.pat -= dt * 0.5;
      const free = seatsFree(s);
      if (free.length) { c.seat = free[0]; c.st = 'walk'; c.t = 0; c.walkDur = 0.9; }
      else if (c.pat <= 0) { c.st = 'leave'; c.t = 0; c.mood = 'angry'; ds.angry++; s.totals.lost++; s.pop = clamp(s.pop - 1.5, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'leaveAngry', cid: c.id }); }
    } else if (c.st === 'order' || c.st === 'ask') {
      if (!(c.guide && s.guide && s.guide.active)) c.pat -= dt;
      if (c.pat <= 0) {
        c.st = 'leave'; c.t = 0; c.mood = 'angry';
        if (c.ojek) { addRating(s, 1); ds.ojekFail++; emit({ t: 'review', stars: 1, text: pick(s, D.OJEK.reviews[1]) }); }
        else { ds.angry++; s.totals.lost++; s.pop = clamp(s.pop - 2.5, D.DEMAND.popMin, D.DEMAND.popMax); if (currentPhase(s)?.id === 'sore') missionFail(s, 'noLeave'); }
        s.combo.n = 0;
        emit({ t: 'leaveAngry', cid: c.id, ojek: !!c.ojek });
        emit({ t: 'sfx', n: 'angry' });
      }
    } else if ((c.st === 'eat' || c.st === 'lima') && c.t >= c.eatDur) {
      if (c.st === 'lima' && c.tolerated) s.pop = clamp(s.pop + 2, D.DEMAND.popMin, D.DEMAND.popMax);
      c.st = 'leave'; c.t = 0;
    }
  }
  s.customers = s.customers.filter(c => !(c.st === 'leave' && c.t > 1.6));
}

// ---------- OjekKu ----------
function ojekLogic(s, dt) {
  if (!s.ojek.unlocked) return;
  const ev = s.event && D.EVENTS[s.event];
  const ph = currentPhase(s);
  let rate = D.OJEK.baseRate * clamp((s.rating.avg - 2.6) / 1.4, 0.1, 1.5) * (0.6 + s.pop / 75);
  if (ev && ev.ojek) rate *= ev.ojek;
  if (s.weather === 'hujan' || s.weather === 'hujanDeras') rate *= 1.6;
  if (ph && !ph.rush) rate *= 0.6;
  if (s.ojek.offers.length < 1 && ojekSlotsFree(s) > 0 && rng(s) < rate * dt) {
    const order = genOrder(s, 'mahasiswa', ph, 1.0).filter(k => availKey(s, k)).slice(0, 3);
    if (order.length) {
      s.ojek.offers.push({ id: s.ojek.nextId++, order, t: 0, name: pick(s, ['Rina', 'Kevin', 'Ayu', 'Fajar', 'Dewi', 'Bima', 'Nadia', 'Yoga', 'Putri', 'Rizky']) });
      emit({ t: 'ojekOffer' }); emit({ t: 'sfx', n: 'ping' });
    }
  }
  for (const o of s.ojek.offers) o.t += dt;
  s.ojek.offers = s.ojek.offers.filter(o => o.t < D.OJEK.acceptTime);
}
export function ojekSlotsFree(s) { return D.rampAt(D.RAMP.ojekMax, s.day) - s.customers.filter(c => c.ojek && c.st !== 'leave').length; }
export function acceptOjek(s, id, yes) {
  const i = s.ojek.offers.findIndex(o => o.id === id); if (i < 0) return fail('');
  const o = s.ojek.offers.splice(i, 1)[0];
  if (!yes) return { ok: true };
  if (ojekSlotsFree(s) <= 0) return fail('Dua driver masih menunggu');
  const look = genLook(s, 'ojol'); look.helmet = true;
  const c = { id: s.nextCid++, type: 'ojol', look, st: 'walk', t: 0, seat: null, ojek: true, ojekName: o.name, order: o.order.map(k => ({ k, done: false, q: 1 })), arrivedAt: s.clock, walkDur: 2.2, mood: 'neutral' };
  c.pat = c.patMax = D.OJEK.deadline * (1 + (o.order.length - 1) * 0.15) * Math.min(1.3, D.rampAt(D.RAMP.patience, s.day));
  s.customers.push(c);
  emit({ t: 'sfx', n: 'accept' });
  return { ok: true };
}

// ---------- Pembantu ----------
function helperLogic(s, dt) {
  if (!s.upgrades.helper || s.phase !== 'buka') return;
  const ph = currentPhase(s); if (!ph || !ph.rush) { s.helperT = 0; return; }
  s.helperT = (s.helperT || 0) + dt;
  if (s.helperT < 1.25) return;
  s.helperT = 0;
  const k = s.kitchen;
  // angkat gorengan yang pas
  const wi = k.wok.findIndex(w => w && wokState(w) === 'pas');
  if (wi >= 0 && k.rack.length < s.cap.rack) { liftWok(s, wi); emit({ t: 'helper', what: 'lift' }); return; }
  // antar pesanan
  const need = neededKeys(s);
  const gi = k.glasses.findIndex(g => g && g.t >= D.COOK.pour && need[g.addon ? `dr:${g.base}:${g.addon}` : `dr:${g.base}`]);
  if (gi >= 0) { const r = serveGlass(s, gi); if (r.ok) { emit({ t: 'helper', what: 'serve' }); return; } }
  const bi = k.bowls.findIndex(b => b && need[bowlKey(b)]);
  if (bi >= 0) { const r = serveBowl(s, bi); if (r.ok) { emit({ t: 'helper', what: 'serve' }); return; } }
  const ri2 = k.rack.findIndex(r => need['gr:' + r.type]);
  if (ri2 >= 0) { const r = serveRack(s, ri2); if (r.ok) emit({ t: 'helper', what: 'serve' }); }
}

// ---------- Upgrade ----------
export function buyUpgrade(s, id) {
  const u = D.UPGRADES.find(u => u.id === id); if (!u) return fail('');
  if (s.upgrades[id]) return fail('Sudah dibeli');
  if (s.day < u.day) return fail(`Terbuka hari ${u.day}`);
  if (u.req && !s.upgrades[u.req]) return fail('Butuh ' + D.UPGRADES.find(x => x.id === u.req).name);
  if (s.saldo < u.cost) return fail('Saldo belum cukup');
  s.saldo -= u.cost; s.upgrades[id] = true;
  if (s.dayStats) s.dayStats.upgrade = (s.dayStats.upgrade || 0) + u.cost;
  for (const k in u.eff) s.cap[k] = Math.max(s.cap[k], u.eff[k]);
  fitKitchen(s);
  if (id === 'papan') s.pop = clamp(s.pop + 5, D.DEMAND.popMin, D.DEMAND.popMax);
  emit({ t: 'upgrade', id }); emit({ t: 'sfx', n: 'fanfare' });
  return { ok: true };
}
export function nextUpgrade(s) {
  return D.UPGRADES.filter(u => !s.upgrades[u.id] && s.day >= u.day && (!u.req || s.upgrades[u.req])).sort((a, b) => a.cost - b.cost)[0] || null;
}

// ---------- Harga ----------
export function setPrice(s, k, v) {
  const def = D.MENU[k] || D.RECIPES[k];
  const min = def.min ?? Math.round(def.price * 0.4 / 500) * 500;
  const max = def.max ?? def.price * 2.5;
  s.prices[k] = clamp(Math.round(v / 500) * 500, min, max);
  return { ok: true };
}

// ---------- Dapur Coba & kode ----------
const LAB_ING = { miGoreng: 'mi', miRebus: 'mi', miNyemek: 'mi', bakwan: 'tepung', tempe: 'tempe', pisang: 'pisang', kopiHitam: 'kopi', kopiSusu: 'kopi', esTeh: 'teh' };
export function labTry(s, base, extras) {
  const needs = {}; needs[LAB_ING[base]] = 1;
  if (base === 'kopiSusu') needs.susu = 1;
  for (const e of extras) needs[e] = (needs[e] || 0) + 1;
  for (const k in needs) if (!has(s, k, needs[k])) return { ok: false, msg: `Butuh ${D.INGREDIENTS[k].name} (${needs[k]})` };
  for (const k in needs) useStock(s, k, needs[k]);
  s.labTries++;
  const combo = [base, ...extras].sort().join('|');
  for (const id in D.RECIPES) {
    const R = D.RECIPES[id];
    if ([...R.combo].sort().join('|') === combo) {
      if (R.find === 'kode') return { ok: true, found: null, msg: 'Rasanya familiar... tapi resep ini hanya terbuka lewat kode rahasia.' };
      if (s.recipes[id]) return { ok: true, found: null, msg: `Ini ${R.name}! Sudah ada di buku resep.` };
      s.recipes[id] = true;
      emit({ t: 'recipe', id }); emit({ t: 'sfx', n: 'fanfare' });
      s.pop = clamp(s.pop + 3, D.DEMAND.popMin, D.DEMAND.popMax);
      return { ok: true, found: id, msg: `Resep baru: ${R.name}!` };
    }
  }
  return { ok: true, found: null, msg: pick(s, D.LAB_FAILS) };
}
export function redeemCode(s, raw) {
  const code = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  const c = D.CODES[code];
  if (!c) return { ok: false, msg: 'Kode tidak dikenal.' };
  if (s.codesUsed.includes(code)) return { ok: false, msg: 'Kode ini sudah dipakai.' };
  s.codesUsed.push(code);
  if (c.type === 'recipe') { s.recipes[c.id] = true; emit({ t: 'recipe', id: c.id }); if (c.id === 'kopiAren') addStock(s, 'aren', 5, D.INGREDIENTS.aren.base / D.INGREDIENTS.aren.pack); }
  if (c.type === 'cash') s.saldo += c.amount;
  if (c.type === 'item') addStock(s, c.item, c.q, 0);
  emit({ t: 'sfx', n: 'fanfare' });
  return { ok: true, msg: c.msg };
}

// ---------- Tutup hari ----------
function endDay(s) {
  const ds = s.dayStats;
  const waste = [];
  // gorengan sisa
  if (s.kitchen.rack.length) { waste.push(`${s.kitchen.rack.length} gorengan sisa dingin`); ds.wasteRack += s.kitchen.rack.length; }
  s.kitchen.rack = [];
  for (const kk of ['pots', 'bowls', 'wok', 'glasses']) s.kitchen[kk] = s.kitchen[kk].map(() => null);
  // basi & meleleh
  let wasteVal = 0;
  for (const k in D.INGREDIENTS) {
    const sp = D.INGREDIENTS[k].spoil; if (sp == null) continue;
    const b = s.batches[k] || [];
    if (sp === 0) {
      const lose = s.upgrades.cooler ? Math.floor(s.inv[k] * 0.5) : s.inv[k];
      if (lose > 0) { waste.push(`${lose} gelas es batu meleleh`); wasteVal += lose * s.invCost[k]; s.inv[k] -= lose; s.batches[k] = s.inv[k] > 0 ? [{ q: s.inv[k], d: s.day }] : []; }
      continue;
    }
    let lost = 0;
    s.batches[k] = b.filter(x => { if (s.day - x.d >= sp - 1) { lost += x.q; return false; } return true; });
    if (lost > 0) { s.inv[k] = Math.max(0, s.inv[k] - lost); wasteVal += lost * s.invCost[k]; waste.push(`${Math.round(lost)} ${D.INGREDIENTS[k].unit} ${D.INGREDIENTS[k].name.toLowerCase()} basi`); }
  }
  const fixed = D.DAILY_COST.sewaTeras + D.DAILY_COST.listrikAir;
  const wage = s.upgrades.helper ? D.UPGRADES.find(u => u.id === 'helper').wage : 0;
  s.saldo -= fixed + wage;
  // misi akhir hari
  mission(s, 'noLeave', 0, 1);
  mission(s, 'noWaste', 0, ds.gosong === 0 ? 1 : 0);
  const gross = ds.revenue - ds.cogs;
  mission(s, 'profit', 0, gross);
  const profit = ds.revenue + ds.missionCash + ds.bonus - ds.cogs - wasteVal - fixed - wage;
  s.totals.profit += profit; s.totals.days = s.day;
  // keramaian: sedikit kembali ke tengah
  s.pop = clamp(s.pop + (35 - s.pop) * 0.1, D.DEMAND.popMin, D.DEMAND.popMax);
  s.lastSummary = {
    day: s.day, revenue: ds.revenue, ojekRev: ds.ojekRev, borRev: ds.borRev, cogs: Math.round(ds.cogs), belanja: ds.belanja, fixed, wage,
    wasteVal: Math.round(wasteVal), waste, profit: Math.round(profit), served: ds.served, fast: ds.fast, angry: ds.angry,
    lost: ds.lostFull + ds.lostHabis + ds.lostPrice, lostFull: ds.lostFull, lostHabis: ds.lostHabis, lostPrice: ds.lostPrice,
    tips: ds.tips, missions: s.missions.map(m => ({ text: m.text, done: m.done, reward: m.reward })), missionCash: ds.missionCash, bonus: ds.bonus,
    popFrom: ds.popStart, popTo: s.pop, ratingFrom: ds.ratingStart, ratingTo: s.rating.avg, utang: ds.utangGiven, gosong: ds.gosong,
    saldo: s.saldo, bestCombo: s.combo.best, teaser: D.TEASERS[s.day] || '', bor: s.borongan ? { id: s.borongan.id, status: s.borongan.status } : null,
    ojekDone: ds.ojekDone, ojekFail: ds.ojekFail,
  };
  s.customers = []; s.ojek.offers = []; s.cat = null;
  s.dayStats = null;
  if (s.saldo >= D.GOAL.target) { s.phase = 'ringkas'; s.canWin = true; }
  else if (s.day >= D.GOAL.days) { s.phase = 'ringkas'; s.lose = true; }
  else s.phase = 'ringkas';
  emit({ t: 'dayEnd' });
}

export function nextDay(s) {
  if (s.phase !== 'ringkas') return;
  if (s.lose) { s.phase = 'tamat'; s.ended = 'kalah'; return; }
  s.day++;
  setupMorning(s);
}
export function rentKiosk(s) {
  if (s.saldo < D.GOAL.target) return fail('Saldo belum Rp1.000.000');
  s.phase = 'tamat'; s.ended = 'menang'; s.endDay = s.day;
  emit({ t: 'sfx', n: 'fanfare' });
  return { ok: true };
}
export function title(s) {
  const v = Math.max(s.saldo, s.totals.profit);
  for (const t of D.TITLES) if (v >= t.min) return t.name;
  return D.TITLES[D.TITLES.length - 1].name;
}

// ---------- Tutorial ringan (hari 1) ----------
function tutorial(s, what) {
  if (s.tut.done) return;
  s.tut[what] = true;
  if (s.tut.mi && s.tut.drain && s.tut.wok && s.tut.lift && s.tut.bar) s.tut.done = true;
}

// pelanggan yang sedang bertanya (utang/nawar) untuk UI
export function endGuide(s, skipped) {
  if (!s.guide) return;
  s.guide.active = false; s.tut.guided = true;
  const c = s.customers.find(c => c.id === s.guide.cid); if (c) c.guide = false;
  emit({ t: 'guideEnd', skipped: !!skipped });
}
export function askingCustomers(s) { return s.customers.filter(c => c.st === 'ask'); }
