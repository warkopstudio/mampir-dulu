// ============================================================
//  MAMPIR DULU! — LOGIKA PERMAINAN (tanpa gambar, bisa diuji di Node)
//  State sepenuhnya JSON, jadi bisa disimpan kapan saja.
// ============================================================
import * as D from './data.js';
import { BERSAMA } from './kode-bersama.js';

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
  if (p[0] === 'nt') return { st: 'nt', cabai: +(p[1] || 'c0').slice(1), kornet: p[2] === 'k1' };
  if (p[0] === 'rb') return { st: 'rb', top: p[1] || null };
  if (p[0] === 'ec') return { st: 'ec', susu: p[1] === 'susu' };
  return { st: 'bar', base: p[1], addon: p[2] || null };
}
export const ntKey = (cabai, kornet) => `nt:c${cabai ? 1 : 0}${kornet ? ':k1' : ''}`;
export const rbKey = (top) => `rb:${top || 'polos'}`;
export const ecKey = (e) => e.susu ? 'ec:susu' : 'ec';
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
  if (d.st === 'nt') return 'Nasi Telur' + (d.kornet ? ' + Kornet' : '') + (d.cabai ? ' + Sambal' : '');
  if (d.st === 'rb') return { coklat: 'Roti Bakar Cokelat', keju: 'Roti Bakar Keju', polos: 'Roti Bakar (belum bertopping)' }[d.top] || 'Roti Bakar';
  if (d.st === 'ec') return 'Es Campur';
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
  if (d.st === 'nt') return s.prices.nasiTelur;
  if (d.st === 'rb') return d.top === 'keju' ? s.prices.rotiKeju : s.prices.rotiCoklat;
  if (d.st === 'ec') return s.prices.esCampur;
  return s.prices[d.base];
}
export function dishRef(k, s) {
  const r = recipeOfKey(k);
  const d = parseKey(k);
  const trend = s && s.rival && s.rival.choice === 'kekinian' && (d.st === 'rb' || d.st === 'ec') ? D.RIVAL.kekinian.refMul : 1;
  if (r) return D.RECIPES[r].ref * trend;
  if (d.st === 'nt') return D.MENU.nasiTelur.ref;
  if (d.st === 'rb') return (d.top === 'keju' ? D.MENU.rotiKeju.ref : D.MENU.rotiCoklat.ref) * trend;
  if (d.st === 'ec') return D.MENU.esCampur.ref * trend;
  if (d.st === 'mi') return D.MENU['mi' + cap(d.style)].ref + (d.telur ? D.MENU.telur.ref : 0);
  if (d.st === 'wok') return d.type === 'bakwanKeju' ? D.RECIPES.bakwanKeju.ref : D.MENU.gorengan.ref;
  return D.MENU[d.base].ref;
}
function cap(x) { return x[0].toUpperCase() + x.slice(1); }

// ---------- Babak ----------
let CUR = 1; // babak yang sedang aktif (untuk kalender & target)
export function bab(s) { if (s) CUR = s.babak || 1; return D.BABAKS[CUR]; }
export function syncBabak(s) { CUR = (s && s.babak) || 1; }
export function goal(s) { const B = bab(s); return { target: B.target, days: s && s.mode === 'bebas' ? Infinity : B.days, name: B.name }; }
export function ramp(s, key) { return D.rampAt(D.perBabak(D.SCRIPTS, s.babak).ramp[key], s.day); }
// ---------- Jam buka ----------
export const is24 = (s) => (s.babak || 1) >= 3;                       // Babak 3: buka sampai jam 5 pagi
export const phasesOf = (s) => is24(s) ? D.PHASES3 : D.PHASES;
export const closeMinute = (s) => { const P = phasesOf(s); return P[P.length - 1].to; };
export const isMalam = (ph) => !!ph && (ph.id === 'malam' || D.isLarut(ph.id));
// listrik padam (tidak berlaku bila genset Babak 3 sudah dibeli)
export const padam = (s) => s.event === 'matiLampu' && !(is24(s) && s.upgrades.genset);
// bahan langka yang sudah dijual tetap di babak ini
export function bahanTetap(s, k) { const b = s.babak || 1; return !D.INGREDIENTS[k].rare || (k === 'keju' && b >= 2) || ((k === 'kornet' || k === 'jahe') && b >= 3) || (k === 'aren' && !!s.recipes.kopiAren); }

// ---------- Kalender ----------
const MONTH_LEN = { 1: 31, 2: 28, 3: 31, 4: 30, 5: 31, 6: 30, 7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31 };
const MONTH_NAME = { 1: 'Jan', 2: 'Feb', 3: 'Mar', 4: 'Apr', 5: 'Mei', 6: 'Jun', 7: 'Jul', 8: 'Agu', 9: 'Sep', 10: 'Okt', 11: 'Nov', 12: 'Des' };
export function dateOf(day) {
  const st = D.BABAKS[CUR].start;
  let d = st.d + day - 1, month = st.m;
  while (d > MONTH_LEN[month]) { d -= MONTH_LEN[month]; month = month % 12 + 1; }
  return { d, month };
}
export function isTanggalTua(day) { const { d } = dateOf(day); return d >= 20; }
export function dateLabel(day) {
  const { d, month } = dateOf(day);
  return `${d} ${MONTH_NAME[month]}`;
}

// ---------- State baru ----------
export function newGame(seed) {
  const s = {
    v: 1, version: D.VERSION, babak: 1, mode: 'utama',
    records: { days: {}, bestProfit: 0, bestServed: 0 }, unlocked: {}, babakDone: {}, history: [], rival: null,
    btot: { revenue: 0, served: 0, profit: 0, stars: 0 },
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
    lastPlayDate: null, ended: null, warkopName: null,
  };
  for (const k in D.INGREDIENTS) { s.inv[k] = 0; s.invCost[k] = D.INGREDIENTS[k].base / D.INGREDIENTS[k].pack; }
  for (const k in D.START_INV) addStock(s, k, D.START_INV[k], s.invCost[k]);
  for (const k in D.MENU) s.prices[k] = D.MENU[k].price;
  for (const k in D.RECIPES) s.prices[k] = D.RECIPES[k].price;
  CUR = 1;
  s.kitchen = freshKitchen(s);
  setupMorning(s);
  return s;
}

const SLOTS = ['pots', 'bowls', 'wok', 'glasses', 'teflon', 'plates', 'grill', 'ec'];
function kiosCap(s, k) { return (s.babak || 1) >= 2 ? (s.cap[k] || D.START_CAP[k]) : 0; }
function freshKitchen(s) {
  const k = { rack: [] };
  for (const kk of SLOTS) k[kk] = Array.from({ length: D.KIOS_CAP.includes(kk) ? kiosCap(s, kk) : s.cap[kk] }, () => null);
  return k;
}
function fitKitchen(s) {
  const k = s.kitchen;
  for (const kk of SLOTS) { const n = D.KIOS_CAP.includes(kk) ? kiosCap(s, kk) : s.cap[kk]; k[kk] ||= []; while (k[kk].length < n) k[kk].push(null); }
}
function clearKitchen(s) { s.kitchen.rack = []; fitKitchen(s); for (const kk of SLOTS) s.kitchen[kk] = s.kitchen[kk].map(() => null); }

// ---------- Stok ----------
export function addStock(s, k, q, unitCost) {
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
  const day = s.day; bab(s);
  const b2 = s.babak >= 2, SC = D.perBabak(D.SCRIPTS, s.babak);
  // cuaca
  s.weather = SC.weather[day] || wpick(s, D.WEATHER_RANDOM);
  // acara
  s.event = SC.event[day] || null;
  if (!s.event && day > 2 && rng(s) < D.EVENT_RANDOM_CHANCE) s.event = pick(s, D.perBabak(D.EVENT_POOL, s.babak));
  if (s.event === 'viral' && s.rating.avg < 3.6) s.event = 'bola';
  // pesaing
  if (b2) {
    s.rival ||= { open: false, choice: null };
    if (day >= D.RIVAL.openDay || is24(s)) s.rival.open = true;
    if (s.mode === 'bebas' && s.rival.open && !s.event && rng(s) < 0.12) s.event = 'kafePromo';
  }
  if ((s.event === 'kafeBuka' || s.event === 'kafePromo') && !b2) s.event = null;
  // pasar
  const prev = s.market ? s.market.prices : null;
  const newsIdx = (b2 ? null : D.MARKET_SCRIPT[day]) ?? Math.floor(rng(s) * D.MARKET_NEWS.length);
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
    if (b.day === day && (b.babak || 1) === (s.babak || 1) && s.mode !== 'bebas' && !s.boronganDone[b.id]) {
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
  if (ing.babak && (s.babak || 1) < ing.babak) return false;
  if (bahanTetap(s, k)) return true;
  if (k === 'aren') return false;
  const r = s.market.rare;
  return r && r.k === k && (s.market.bought[k] || 0) < r.max;
}
export function buy(s, k, packs = 1, emergency = false) {
  const ing = D.INGREDIENTS[k];
  if (!emergency && !canBuy(s, k)) return { ok: false, msg: 'Tidak dijual hari ini.' };
  if (emergency && ((ing.rare && (k === 'aren' || !bahanTetap(s, k))) || (ing.babak && s.babak < ing.babak))) return { ok: false, msg: 'Warung sebelah tidak jual itu.' };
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
  const pool = D.MISSIONS.filter(m => !m.minDay || s.day >= m.minDay).filter(m => (m.babak || 1) <= (s.babak || 1)).filter(m => m.id !== 'ojek5' || s.ojek.unlocked || s.day >= D.OJEK.unlockDay);
  const MM = D.perBabak(D.MISSION_MUL, s.babak);
  const out = [];
  while (out.length < 3 && pool.length) {
    const i = Math.floor(rng(s) * pool.length); const m = pool.splice(i, 1)[0];
    const prog = Math.min(1, (s.day - 1) / 10);
    let n = Math.round(m.n[0] + (m.n[1] - m.n[0]) * prog);
    if (m.money) n = Math.round(n * (MM.money || MM.n) / 5000) * 5000;
    else if (m.n[1] > 1 && !m.babak) n = Math.round(n * MM.n);
    const reward = Math.round(m.reward * MM.reward / 1000) * 1000;
    out.push({ id: m.id, text: m.text.replace('{n}', m.money ? fmt(n) : n), n, p: 0, done: false, reward, failed: false });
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
  bab(s);
  s.phase = 'buka';
  s.minute = 360; s.clock = 0;
  s.customers = []; s.ojek.offers = [];
  s.combo = { n: 0, last: -99, best: s.combo.best };
  s.ojek.unlocked = s.day >= D.OJEK.unlockDay;
  s.dayStats = {
    revenue: 0, ojekRev: 0, borRev: 0, cogs: 0, belanja: s.preBelanja || 0, served: 0, fast: 0, angry: 0, lostFull: 0, lostHabis: 0, lostPrice: 0,
    mi: 0, wok: 0, bar: 0, gosong: 0, wasteRack: 0, utangGiven: 0, missionCash: 0, popStart: s.pop, ratingStart: s.rating.avg,
    ojek5: 0, ojekDone: 0, ojekFail: 0, tips: 0, bonus: 0, regularsSeen: {}, kttToday: null, pakrtToday: false, mysteryToday: 0, limaToday: 0,
    arrivals: 0, lastArrival: 0, gas: 0, kios: 0,
  };
  if (is24(s)) { s.dayStats.larut = 0; s.dayStats.kerja = {}; s.dayStats.gol = 0; siapkanJadwal(s); }
  s.shiftNow = null;
  s.preBelanja = 0;
  clearKitchen(s);
  if (s.event === 'kritikus') s.dayStats.mysteryPlan = ri(s, 0, 2);
  s.nap = null; s.dayStats.napPlan = s.day >= 2 && rng(s) < D.CATNAP.chance;
  s.guide = (s.day === 1 && (s.babak || 1) === 1 && !s.tut.guided && !s.replay) ? { active: true, spawned: false, cid: null } : null;
  emit({ t: 'open' });
}

export function currentPhase(s) {
  for (const p of phasesOf(s)) if (s.minute < p.to) return p;
  return null;
}
export function clockLabel(m) {
  const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60);
  return `${String(h).padStart(2, '0')}.${String(mm).padStart(2, '0')}`;
}

// ---------- Update per frame ----------
export function update(s, dt) {
  if (s.phase !== 'buka' && s.phase !== 'tutup') return;
  CUR = s.babak || 1;
  dt = Math.min(dt, 0.25);
  s.clock += dt;
  const ph = currentPhase(s);
  if (ph) {
    s.minute += (ph.to - ph.from) / ph.dur * dt;
    const tutup = closeMinute(s);
    if (s.minute >= tutup) { s.minute = tutup; s.phase = 'tutup'; s.closeAt = s.clock; emit({ t: 'closing' }); }
  }
  updateKitchen(s, dt);
  if (is24(s) && s.phase === 'buka') { shiftLogic(s, ph); golLogic(s); }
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
    const cepat = s.upgrades.mesinKopi && is24(s) ? 2 : 1;
    for (const g of k.glasses) if (g && g.t < D.COOK.pour) { g.t += dt * cepat; pour++; if (g.t >= D.COOK.pour) emit({ t: 'pourDone' }); }
    let kios = 0;
    for (const t of (k.teflon || [])) if (t) { t.t += dt; kios += D.GAS_USE.teflon; }
    let grillOn = false;
    for (const r of (k.grill || [])) if (r && rotiState(r) !== 'matang') { r.t += dt; grillOn = true; }
    if (grillOn) kios += D.GAS_USE.grill;
    const use = burners * D.GAS_USE.pot + (wokOn ? D.GAS_USE.wok : 0) + (pour ? D.GAS_USE.termos : 0) + kios;
    if (use > 0) { const u = use * dt; s.inv.gas = Math.max(0, s.inv.gas - u); s.dayStats.cogs += u * (s.invCost.gas || 220); s.dayStats.gas += u; if (s.inv.gas <= 0) emit({ t: 'gasHabis' }); }
  }
  for (const e of (k.ec || [])) if (e && e.t < D.COOK.serut) e.t += dt;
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
// tambahan minuman: jenis minuman dasar dan resep yang membukanya
export const ADDON_FOR = { jahe: [['kopiHitam', 'kopiJahe'], ['kopiSusu', 'kopiSubuh']], aren: [['kopiSusu', 'kopiAren']], susu: [['esTeh', 'tehTarik']] };
export function addDrinkAddon(s, addon) {
  const opts = ADDON_FOR[addon].filter(([, rec]) => s.recipes[rec]);
  if (!opts.length) return fail('Resepnya belum ketemu');
  const cands = s.kitchen.glasses.map((g, i) => [g, i]).filter(([g]) => g && !g.addon && opts.some(([b]) => b === g.base));
  if (!cands.length) return fail(`Buat ${opts.map(([b]) => dishName('dr:' + b)).join(' / ')} dulu`);
  if (!has(s, addon)) return fail('Stoknya habis');
  useStock(s, addon);
  const [g, i] = pickTarget(cands, (g) => `dr:${g.base}:${addon}`, s);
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

// ---------- Dapur kios (Babak 2): nasi telur, roti bakar, es campur ----------
export function teflonState(t) {
  if (!t) return 'empty';
  const c = D.COOK.teflon;
  if (t.t < c.cook) return 'mentah';
  if (t.t < c.done) return 'pas';
  if (t.t < c.burn) return 'coklat';
  return 'gosong';
}
export function startNasiTelur(s) {
  const k = s.kitchen;
  const i = (k.teflon || []).findIndex(t => !t);
  if (i < 0) return fail('Teflon terpakai');
  if (!gasOK(s)) return fail('Gas habis!');
  if (!has(s, 'nasi')) return fail('Nasi habis');
  if (!has(s, 'telur')) return fail('Stok telur habis');
  if (!has(s, 'minyak')) return fail('Minyak goreng habis');
  useStock(s, 'telur'); useStock(s, 'minyak', 0.5);
  k.teflon[i] = { t: 0 };
  emit({ t: 'sfx', n: 'egg' }); emit({ t: 'sfx', n: 'sizzleIn' });
  return { ok: true, i };
}
export function liftTeflon(s, i) {
  const k = s.kitchen; const t = k.teflon[i]; if (!t) return fail('');
  const st = teflonState(t);
  if (st === 'mentah') return fail('Telurnya belum matang');
  if (st === 'gosong') return fail('Gosong! Buang dulu');
  const b = k.plates.findIndex(x => !x);
  if (b < 0) return fail('Piring penuh, sajikan dulu');
  if (!useStock(s, 'nasi')) return fail('Nasi habis');
  k.plates[b] = { cabai: 0, q: st === 'coklat' ? 0.85 : 1, born: s.clock };
  k.teflon[i] = null;
  emit({ t: 'sfx', n: 'lift' });
  return { ok: true, b };
}
export function trashTeflon(s, i) { if (s.kitchen.teflon[i]) { if (teflonState(s.kitchen.teflon[i]) === 'gosong') { s.dayStats.gosong++; missionFail(s, 'noWaste'); } s.kitchen.teflon[i] = null; emit({ t: 'sfx', n: 'trash' }); return { ok: true }; } return fail(''); }
export function addSambal(s) {
  const k = s.kitchen;
  const cands = (k.plates || []).map((p, i) => [p, i]).filter(([p]) => p && !p.cabai && !p.kornet);
  if (!cands.length) return fail('Angkat nasi telur ke piring dulu');
  if (!has(s, 'cabai')) return fail('Stok cabai habis');
  const [p, i] = pickTarget(cands, () => ntKey(1), s);
  useStock(s, 'cabai'); p.cabai = 1;
  emit({ t: 'sfx', n: 'sprinkle' });
  return { ok: true, i };
}
export function addKornetNasi(s) {
  const k = s.kitchen;
  if (!s.recipes.nasiKornet) return fail('Resepnya belum ketemu');
  const cands = (k.plates || []).map((p, i) => [p, i]).filter(([p]) => p && !p.cabai && !p.kornet);
  if (!cands.length) return fail('Angkat nasi telur ke piring dulu');
  if (!has(s, 'kornet')) return fail('Stok kornet habis');
  const [p, i] = cands[0];
  useStock(s, 'kornet'); p.kornet = true;
  emit({ t: 'sfx', n: 'sprinkle' });
  return { ok: true, i };
}
export function trashPlate(s, i) { if (s.kitchen.plates[i]) { s.kitchen.plates[i] = null; emit({ t: 'sfx', n: 'trash' }); return { ok: true }; } return fail(''); }
export function servePlate(s, i) {
  const p = s.kitchen.plates[i]; if (!p) return fail('');
  const r = serveDish(s, ntKey(p.cabai, p.kornet), p.q, { from: 'plate', i });
  if (r.ok) { s.kitchen.plates[i] = null; s.dayStats.kios++; mission(s, 'serveKios'); }
  return r;
}
export function rotiState(r) {
  if (!r) return 'empty';
  const c = D.COOK.grill;
  if (!r.flip) return r.t < c.side ? 'sisiA' : r.t < c.burn ? 'balik' : 'gosong';
  return r.t < c.side ? 'sisiB' : 'matang';
}
export function startRoti(s) {
  const k = s.kitchen;
  const i = (k.grill || []).findIndex(r => !r);
  if (i < 0) return fail('Panggangan penuh');
  if (!gasOK(s)) return fail('Gas habis!');
  if (!useStock(s, 'roti')) return fail('Roti tawar habis');
  k.grill[i] = { t: 0, flip: false, top: null, q: 1 };
  emit({ t: 'sfx', n: 'sizzleIn' });
  return { ok: true, i };
}
export function flipRoti(s, i) {
  const r = s.kitchen.grill[i]; if (!r) return fail('');
  const st = rotiState(r);
  if (st === 'sisiA') return fail('Tunggu sisi bawahnya kecokelatan');
  if (st === 'gosong') return fail('Gosong! Buang dulu');
  if (st !== 'balik') return fail('');
  if (r.t > D.COOK.grill.late) r.q = 0.85;
  r.flip = true; r.t = 0;
  emit({ t: 'sfx', n: 'lift' });
  return { ok: true };
}
export function addTopping(s, top) {
  const k = s.kitchen;
  const ok = (r) => r && rotiState(r) === 'matang';
  let cands = (k.grill || []).map((r, i) => [r, i]).filter(([r]) => ok(r) && !r.top);
  // resep rahasia: cokelat lalu keju
  if (top === 'keju' && s.recipes.rotiDuo) {
    const duo = (k.grill || []).map((r, i) => [r, i]).filter(([r]) => ok(r) && r.top === 'coklat');
    const need = neededKeys(s);
    if (duo.length && (need['rb:ck'] || !cands.length)) cands = duo;
  }
  if (!cands.length) return fail((k.grill || []).some(r => r && !r.top) ? 'Roti belum matang dua sisi' : 'Panggang roti dulu');
  const ing = top === 'keju' ? 'keju' : 'cokelat';
  if (!has(s, ing)) return fail(top === 'keju' ? 'Keju habis' : 'Cokelat habis');
  const [r, i] = pickTarget(cands, (r) => r.top === 'coklat' ? 'rb:ck' : rbKey(top), s);
  useStock(s, ing);
  r.top = r.top === 'coklat' && top === 'keju' ? 'ck' : top;
  emit({ t: 'sfx', n: 'sprinkle' });
  return { ok: true, i };
}
export function trashRoti(s, i) { const r = s.kitchen.grill[i]; if (r) { if (rotiState(r) === 'gosong') { s.dayStats.gosong++; missionFail(s, 'noWaste'); } s.kitchen.grill[i] = null; emit({ t: 'sfx', n: 'trash' }); return { ok: true }; } return fail(''); }
export function serveRoti(s, i) {
  const r = s.kitchen.grill[i]; if (!r) return fail('');
  if (rotiState(r) !== 'matang') return fail('Roti belum matang');
  if (!r.top) return fail('Beri topping dulu: Cokelat atau Keju');
  const res = serveDish(s, rbKey(r.top), r.q, { from: 'grill', i });
  if (res.ok) { s.kitchen.grill[i] = null; s.dayStats.kios++; mission(s, 'serveKios'); }
  return res;
}
export function startEsCampur(s) {
  const k = s.kitchen;
  const i = (k.ec || []).findIndex(e => !e);
  if (i < 0) return fail('Mangkuk es campur penuh');
  if (!has(s, 'es')) return fail('Es batu habis');
  if (!has(s, 'buah')) return fail('Buah campur habis');
  useStock(s, 'es'); useStock(s, 'buah');
  k.ec[i] = { t: 0, sirup: false, susu: false };
  emit({ t: 'sfx', n: 'ice' });
  return { ok: true, i };
}
export function addSirup(s) {
  const cands = (s.kitchen.ec || []).map((e, i) => [e, i]).filter(([e]) => e && !e.sirup);
  if (!cands.length) return fail('Buat es campur dulu');
  const ready = cands.filter(([e]) => e.t >= D.COOK.serut);
  if (!ready.length) return fail('Esnya masih diserut');
  if (!has(s, 'sirup')) return fail('Sirup habis');
  useStock(s, 'sirup');
  const [e, i] = ready[0]; e.sirup = true;
  emit({ t: 'sfx', n: 'pour' });
  return { ok: true, i };
}
export function addSusuEc(s) {
  if (!s.recipes.esSenja) return fail('Resepnya belum ketemu');
  const cands = (s.kitchen.ec || []).map((e, i) => [e, i]).filter(([e]) => e && e.sirup && !e.susu);
  if (!cands.length) return fail('Beri sirup dulu');
  if (!has(s, 'susu')) return fail('Susu habis');
  const [e, i] = pickTarget(cands, () => 'ec:susu', s);
  useStock(s, 'susu'); e.susu = true;
  emit({ t: 'sfx', n: 'stir' });
  return { ok: true, i };
}
export function trashEc(s, i) { if (s.kitchen.ec[i]) { s.kitchen.ec[i] = null; emit({ t: 'sfx', n: 'trash' }); return { ok: true }; } return fail(''); }
export function serveEc(s, i) {
  const e = s.kitchen.ec[i]; if (!e) return fail('');
  if (e.t < D.COOK.serut) return fail('Esnya masih diserut');
  if (!e.sirup) return fail('Tambah sirup dulu');
  const r = serveDish(s, ecKey(e), 1, { from: 'ec', i });
  if (r.ok) { s.kitchen.ec[i] = null; s.dayStats.kios++; mission(s, 'serveKios'); }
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
  // tamu dari kode Short: tip tambahan pada kunjungan pertamanya
  if (c.tamuKode) {
    const g = (s.tamuKode || []).find(x => x.id === c.tamuKode);
    if (g && !g.datang) { g.datang = s.day; s.saldo += D.KODE_TAMU.tip; ds.bonus += D.KODE_TAMU.tip; emit({ t: 'toast', text: `${c.name} meninggalkan tip Rp${D.KODE_TAMU.tip.toLocaleString('id-ID')}. Salam dari Kos Tanggal Tua!` }); }
  }
  // langganan
  if (c.ktt) (s.kttSeen ||= {})[c.ktt] = (s.kttSeen[c.ktt] || 0) + 1;
  if (is24(s) && s.minute >= 1320) { ds.larut = (ds.larut || 0) + 1; mission(s, 'larut'); }
  if (c.regular) {
    const r = s.regulars[c.regular] ||= { visits: 0 };
    r.visits++;
    if (c.bab) lanjutCerita(s, c, r);
    if (r.visits === 3) emit({ t: 'toast', text: `${c.name} sekarang langganan tetap! ★` });
  }
  if (c.firstRecipe) { s.pop = clamp(s.pop + 2, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'toast', text: `${c.name || 'Pembeli'} terkesan dengan ${D.RECIPES[c.firstRecipe].name}!` }); }
}

// ---------- Cerita langganan: satu bagian per kunjungan yang berhasil dilayani ----------
function lanjutCerita(s, c, r) {
  const R = D.REGULARS.find(x => x.id === c.regular); if (!R || c.bab <= (r.cerita || 0)) return;
  r.cerita = c.bab;
  if (c.bab < R.cerita.length) return;
  const H = R.hadiah || {};
  if (H.cash) { s.saldo += H.cash; s.dayStats.bonus += H.cash; }
  if (H.item) addStock(s, H.item, H.q, 0);
  emit({ t: 'cerita', id: R.id, name: R.name, text: H.text || '' });
}
function kalimatLangganan(s, R) {
  const n = s.challenge || s.rekam ? 99 : (s.regulars[R.id]?.cerita || 0);
  return n < (R.cerita || []).length ? { line: R.cerita[n], bab: n + 1 } : { line: R.line, bab: 0 };
}

// ---------- Pegawai bergiliran (Babak 3) ----------
export const shiftOf = (ph) => ph ? D.SHIFTS.findIndex(x => x.phases.includes(ph.id)) : -1;
export const pegawai = (s) => Object.keys(D.STAFF).filter(id => s.upgrades[id]);
export function siapkanJadwal(s) {
  s.jadwal ||= {}; s.tenaga ||= {};
  for (const id in D.STAFF) { if (!Array.isArray(s.jadwal[id])) s.jadwal[id] = D.STAFF[id].def.slice(); if (typeof s.tenaga[id] !== 'number') s.tenaga[id] = D.TENAGA.mulai; }
}
export function aturShift(s, id, sh, on) { siapkanJadwal(s); if (!s.jadwal[id] || sh < 0 || sh > 2) return { ok: false }; s.jadwal[id][sh] = on ? 1 : 0; return { ok: true }; }
export const lelah = (s, id) => is24(s) && (s.tenaga?.[id] ?? 100) < D.TENAGA.lelah;
// jadwal yang aman: yang segar dua shift, yang lelah satu shift, dan setiap shift sebisanya ada yang jaga
export function jadwalOtomatis(s) {
  siapkanJadwal(s);
  const ids = pegawai(s), jaga = [0, 0, 0];
  for (const id of ids) { const u = D.STAFF[id].utama; s.jadwal[id] = [0, 0, 0]; s.jadwal[id][u] = 1; jaga[u]++; }
  for (const id of ids.filter(x => s.tenaga[x] >= 62).sort((a, b) => s.tenaga[b] - s.tenaga[a])) {
    const pil = [0, 1, 2].filter(x => !s.jadwal[id][x]).sort((a, b) => jaga[a] - jaga[b] || (a === 1 ? -1 : b === 1 ? 1 : 0))[0];
    s.jadwal[id][pil] = 1; jaga[pil]++;
  }
  return { ok: true };
}
export function bertugas(s, id) {
  if (!s.upgrades[id] || s.phase !== 'buka') return false;
  const ph = currentPhase(s);
  if (!is24(s)) return id === 'helper' ? !!(ph && ph.rush) : id === 'sari' && (s.babak || 1) >= 2;
  return !!(s.jadwal && s.jadwal[id] && s.jadwal[id][shiftOf(ph)]);
}
function tutupShift(s) {
  if (s.shiftNow == null) return;
  const sh = s.shiftNow, T = D.TENAGA;
  for (const id of pegawai(s)) {
    const kerja = s.dayStats.kerja?.[id]?.[sh];
    s.tenaga[id] = clamp(s.tenaga[id] + (kerja ? -T.kerja[sh] : T.istirahat), 0, 100);
  }
  s.shiftNow = null;
}
function shiftLogic(s, ph) {
  const sh = shiftOf(ph); if (sh < 0) return;
  if (s.shiftNow !== sh) {
    const ganti = s.shiftNow != null; if (ganti) tutupShift(s);
    s.shiftNow = sh; siapkanJadwal(s);
    if (ganti) emit({ t: 'shift', sh, nama: pegawai(s).filter(id => s.jadwal[id][sh]).map(id => D.STAFF[id].name) });
  }
  for (const id of pegawai(s)) if (s.jadwal[id][sh]) { const K = s.dayStats.kerja ||= {}; (K[id] ||= [0, 0, 0])[sh] = 1; }
}
export function gajiHari(s) {
  if (!is24(s)) return (s.upgrades.helper ? D.UPGRADES.find(u => u.id === 'helper').wage : 0) + (s.upgrades.sari && s.babak >= 2 ? D.UPGRADES.find(u => u.id === 'sari').wage : 0);
  let t = 0; const K = s.dayStats?.kerja || {};
  for (const id in K) t += K[id].reduce((a, b) => a + b, 0) * D.STAFF[id].wage;
  return t;
}
// nobar final: tiap gol, pembeli yang menunggu jadi sabar lagi dan beberapa pesanan berikutnya memberi tip lebih
function golLogic(s) {
  const ev = s.event && D.EVENTS[s.event], ds = s.dayStats; if (!ev || !ev.gol) return;
  if (s.minute < (ev.gol[ds.gol || 0] ?? Infinity)) return;
  ds.gol = (ds.gol || 0) + 1;
  const isi = s.upgrades.proyektor ? 0.6 : 0.35;
  for (const c of s.customers) if (c.st === 'order' || c.st === 'queue') c.pat = Math.min(c.patMax, c.pat + c.patMax * isi);
  s.luck += s.upgrades.proyektor ? 5 : 3; s.pop = clamp(s.pop + 1, D.DEMAND.popMin, D.DEMAND.popMax);
  emit({ t: 'gol', n: ds.gol });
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
  if (ev && ev.arrival && !(s.event === 'matiLampu' && !padam(s))) { if (ev.arrival.all) m *= ev.arrival.all; if (ev.arrival[ph.id]) m *= ev.arrival[ph.id]; }
  if (s.upgrades.papan) m *= 1.12;
  if (ph.id === 'malam') { if (s.upgrades.terpal) m *= 1.3; if (s.upgrades.colokan) m *= 1.4; }
  if ((s.babak || 1) >= 2) {
    if (s.upgrades.neon) m *= 1.12;
    if (ph.id === 'malam' && s.upgrades.tvKios) m *= s.event === 'bola' ? 1.5 : 1.25;
    if (s.rival && s.rival.open && !D.isLarut(ph.id)) m *= 1 - rivalPull(s);   // Kafe Senja tutup jam 9 malam
  }
  if (is24(s)) {
    const larut = D.isLarut(ph.id);
    if (larut && s.upgrades.colokan) m *= 1.12;
    if (larut && s.upgrades.tvKios) m *= 1.08;
    if (s.upgrades.proyektor && (larut || ph.id === 'malam')) m *= ev && ev.gol ? 1.3 : 1.15;
    if (larut && s.upgrades.cctv) m *= 1.22;
  }
  // harga murah → lebih ramai
  const ratio = avgPriceRatio(s);
  if (ratio < 1) m *= 1 + Math.min(D.DEMAND.cheapBoost, (1 - ratio) * 1.2);
  m *= ramp(s, 'arrival');
  if (ph.rush) { const q = (s.minute - ph.from) / (ph.to - ph.from); m *= 0.5 + 0.8 * Math.sin(Math.PI * Math.min(1, Math.max(0, q))); }
  return m;
}
export function rivalPull(s) {
  const R = D.RIVAL; const r = s.rival; if (!r || !r.open) return 0;
  let p = r.choice ? R[r.choice].pull : R.pull;
  if (s.event === 'kafePromo') p += R.promoExtra;
  if (s.event === 'kafeBuka') p += 0.05;
  const ratio = avgPriceRatio(s);
  if (ratio < 1) p -= (1 - ratio) * R.cheapCut;
  if (r.choice === 'klasik' && ratio <= 1.02) p -= R.klasik.fairBonus;
  return clamp(p, 0.03, 0.6);
}
export function chooseRival(s, choice) {
  if (!s.rival || !s.rival.open) return fail('');
  if (s.rival.choice) return fail('Strategi sudah dipilih');
  const C = D.RIVAL[choice]; if (!C) return fail('');
  if (C.cost) { if (s.saldo < C.cost) return fail('Saldo belum cukup untuk dekor'); s.saldo -= C.cost; if (s.dayStats) s.dayStats.upgrade = (s.dayStats.upgrade || 0) + C.cost; else s.preBelanja = (s.preBelanja || 0); }
  s.rival.choice = choice;
  emit({ t: 'sfx', n: 'fanfare' });
  return { ok: true };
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
  const maxGap = s.rekam ? 2.4 : ph.rush ? 18 : ph.gap || 34;
  const due = s.clock - (s.dayStats.lastArrival || 0) > maxGap;
  const rk = s.rekam ? 3 : 1;
  if (active < ramp(s, 'maxOrders') + (s.rekam ? 2 : 0) && (rng(s) < rate * rk * dt || due)) {
    s.dayStats.lastArrival = s.clock;
    const group = s.cap.seats >= 5 && rng(s) < (isTanggalTua(s.day) ? 0.1 : 0.18) ? ri(s, 2, 3) : 1;
    for (let g = 0; g < group; g++) spawnCustomer(s, ph, g > 0);
  }
  // Pak RT si kucing
  if (s.day >= 2 && !s.dayStats.pakrtToday && (ph.id === 'siang' || isMalam(ph)) && rng(s) < 0.006 * dt) {
    if (rng(s) < 0.5) { s.dayStats.pakrtToday = true; s.cat = { t: 0, dur: 30, fed: false }; emit({ t: 'cat' }); }
    else s.dayStats.pakrtToday = true;
  }
  if (s.cat) { s.cat.t += dt; if (s.cat.t > s.cat.dur) s.cat = null; }
  // Pak RT tidur siang di meja (rahasia: ketuk 5 kali)
  const ds = s.dayStats;
  if (ds.napPlan && !ds.napDone && !s.cat && ph.id === 'siang' && s.minute > 620) { ds.napDone = true; s.nap = { t: 0, dur: D.CATNAP.dur, taps: 0 }; }
  if (s.nap) { s.nap.t += dt; if (s.nap.t > s.nap.dur || s.cat) s.nap = null; }
}
export function tapNap(s) {
  if (!s.nap || s.nap.taps >= D.CATNAP.taps) return { ok: false };
  s.nap.taps++;
  emit({ t: 'sfx', n: 'meow' });
  if (s.nap.taps >= D.CATNAP.taps) {
    const first = !s.eggFound; s.eggFound = true; s.nap.dur = s.nap.t + 2.5;
    emit({ t: 'egg', first, code: D.CATNAP.code });
  }
  return { ok: true, taps: s.nap.taps };
}

export function feedCat(s) {
  if (!s.cat || s.cat.fed) return fail('');
  const i = s.kitchen.rack.findIndex(r => r.type === 'tempe') >= 0 ? s.kitchen.rack.findIndex(r => r.type === 'tempe') : (s.kitchen.rack.length ? 0 : -1);
  if (i < 0) { emit({ t: 'say', cid: 'cat', text: 'Meong? (minta gorengan)' }); return fail('Rak gorengan kosong'); }
  s.kitchen.rack.splice(i, 1);
  (s.kttSeen ||= {}).pakrt = (s.kttSeen.pakrt || 0) + 1;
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
  const kt = s.kitchen;
  if (d.st === 'nt') {
    if (d.kornet && !(s.recipes.nasiKornet && has(s, 'kornet'))) return false;
    if ((kt.plates || []).some(Boolean) || (kt.teflon || []).some(Boolean)) return !d.cabai || has(s, 'cabai');
    return has(s, 'nasi') && has(s, 'telur') && (!d.cabai || has(s, 'cabai'));
  }
  if (d.st === 'rb') {
    if (d.top === 'ck') return s.recipes.rotiDuo && has(s, 'roti') && has(s, 'cokelat') && has(s, 'keju');
    const ing = d.top === 'keju' ? 'keju' : 'cokelat';
    return has(s, ing) && (has(s, 'roti') || (kt.grill || []).some(Boolean));
  }
  if (d.st === 'ec') {
    if (d.susu && !(s.recipes.esSenja && has(s, 'susu'))) return false;
    return has(s, 'sirup') && ((has(s, 'es') && has(s, 'buah')) || (kt.ec || []).some(Boolean));
  }
  const ings = DRINK_ING[d.base]; for (const i of ings) if (!has(s, i)) return false;
  if (d.addon) { const rec = recipeOfKey(k); if (!s.recipes[rec] || !has(s, d.addon)) return false; }
  return true;
}

function genOrder(s, type, ph, spendMul) {
  const T = D.CUSTOMER_TYPES[type]; const W = D.WEATHER[s.weather];
  const pagi = ph.id === 'pagi', malam = isMalam(ph), dini = D.isLarut(ph.id);
  const wMi = T.prefs.mi * W.mi * (pagi ? 0.7 : malam ? 1.3 : 1.2);
  const wWok = T.prefs.wok * W.wok * (pagi ? 1.4 : 1);
  const wBar = T.prefs.bar * (pagi ? 1.3 : 1);
  const packs = [
    ['mi+bar', 30 * wMi * wBar], ['mi', 12 * wMi], ['bar+wok', 24 * wBar * wWok], ['wok', 12 * wWok],
    ['bar', 10 * wBar], ['mi+wok', 7 * wMi * wWok], ['mi+bar+wok', 6 * wMi * wBar * wWok * spendMul],
  ];
  if ((s.babak || 1) >= 2) {
    const KP = D.KIOS_PREFS[type] || { nt: 1, rb: 1, ec: 1 };
    const trend = s.rival && s.rival.choice === 'kekinian' ? D.RIVAL.kekinian.menuMul : 1;
    const wNt = KP.nt * (pagi ? 1.25 : malam ? 1.1 : 1);
    const wRb = KP.rb * (pagi ? 1.2 : malam ? 1.3 : 0.9) * trend;
    const wEc = KP.ec * (W.bar.esTeh || 1) * (ph.id === 'siang' ? 1.5 : malam ? 0.6 : 1) * trend;
    packs.push(['nt+bar', 26 * wNt * wBar], ['nt', 9 * wNt], ['rb+bar', 20 * wRb * wBar], ['rb', 7 * wRb], ['ec', 11 * wEc], ['nt+ec', 7 * wNt * wEc], ['rb+ec', 6 * wRb * wEc], ['nt+wok', 5 * wNt * wWok]);
  }
  const pack = wpick(s, packs);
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
    if (b === 'kopiSusu' && unlocked('kopiSubuh') && rng(s) < (dini ? 0.5 : 0.15)) k = D.RECIPES.kopiSubuh.dish;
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
  if (pack.startsWith('nt')) { let k = ntKey(rng(s) < 0.4); if (unlocked('nasiKornet') && rng(s) < (dini ? 0.4 : 0.18)) k = D.RECIPES.nasiKornet.dish; order.unshift(k); }
  if (pack.startsWith('rb')) {
    let top = rng(s) < 0.55 ? 'coklat' : 'keju';
    if (unlocked('rotiDuo') && rng(s) < 0.22) top = 'ck';
    order.unshift(rbKey(top));
  }
  if (pack.includes('ec')) order.push(unlocked('esSenja') && rng(s) < 0.3 ? 'ec:susu' : 'ec');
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
    if (id === 'gamer' && !isMalam(ph)) w *= 0.3;
    if ((s.babak || 1) >= 2) {
      if (D.KIOS_TYPE_W[id] != null) w = Math.max(w, D.KIOS_TYPE_W[id]) * (id === 'pelajar' && ph.id === 'malam' ? 0.2 : 1);
      const ch = s.rival && s.rival.open && s.rival.choice && D.RIVAL[s.rival.choice].types[id];
      if (ch) w *= ch;
    }
    if (is24(s) && D.isLarut(ph.id)) { w = D.MALAM_TYPE_W[id] * (id === 'gamer' && !s.upgrades.colokan ? 0.3 : 1) * (s.upgrades.cctv && (id === 'perawat' || id === 'pekerja') ? 1.6 : 1); if (ev && ev.typeMult && ev.typeMult[id]) w *= ev.typeMult[id]; }
    return [id, w];
  });
  let type = forced?.type || wpick(s, types);
  let c = { id: s.nextCid++, type, look: genLook(s, type), st: 'walk', t: 0, seat: null, order: [], arrivedAt: s.clock, mood: 'neutral' };
  // pelanggan tetap / KTT / misterius
  if (forced && forced.order) { c.order = []; }
  // tamu dari kode Short: datang dalam waktu dekat setelah kodenya dipakai, sesudah itu sesekali saja
  const tamuBaru = !forced && !inGroup && !s.challenge && (s.tamuKode || []).find(g => !g.datang), tamuLama = !tamuBaru && !forced && !inGroup && !s.challenge && (s.tamuKode || []).filter(g => !(ds.guestsSeen || {})[g.id]);
  const tamu = tamuBaru ? (rng(s) < D.KODE_TAMU.peluang ? tamuBaru : null) : tamuLama && tamuLama.length && rng(s) < D.GUEST_CHANCE * 0.5 ? pick(s, tamuLama) : null;
  if (tamu) {
    const kid = Object.keys(D.KTT).find(k => k !== 'pakrt' && D.KTT[k].name.toLowerCase() === tamu.name.toLowerCase());
    (ds.guestsSeen ||= {})[tamu.id] = true;
    c.type = 'mahasiswa'; c.look = genLookSeeded(s, tamu.id, c.type); c.name = tamu.name; c.guest = tamu.id; c.tamuKode = tamu.id; c.line = tamu.line;
    if (kid) { c.ktt = kid; c.fav = D.KTT[kid].fav; }
  }
  if (!forced && !inGroup && !tamu) {
    const regs = D.REGULARS.filter(r => !ds.regularsSeen[r.id]);
    if (regs.length && rng(s) < 0.09) {
      const r = pick(s, regs); ds.regularsSeen[r.id] = true;
      c.type = r.type; c.look = lookLangganan(s, r); c.name = r.name; c.regular = r.id; c.fav = r.fav; const kl = kalimatLangganan(s, r); c.line = kl.line; c.bab = kl.bab;
    } else if (D.GUESTS.length && rng(s) < D.GUEST_CHANCE && D.GUESTS.some(g => !(ds.guestsSeen || {})[g.id])) {
      const gs = D.GUESTS.filter(g => !(ds.guestsSeen || {})[g.id]); const g = pick(s, gs); (ds.guestsSeen ||= {})[g.id] = true;
      c.type = D.CUSTOMER_TYPES[g.type] ? g.type : 'mahasiswa'; c.look = g.look || genLookSeeded(s, g.id, c.type); c.name = g.name; c.guest = g.id; c.fav = g.fav && g.fav.length ? g.fav : null; c.line = g.line;
    } else if (s.day >= 2 && !ds.kttToday && rng(s) < D.KTT_CHANCE) {
      const ids = ['dodo', 'tata', 'butagih', 'pakirit'];
      const id = pick(s, ids); ds.kttToday = id;
      const K = D.KTT[id]; c.ktt = id; c.name = K.name; c.fav = K.fav; c.line = K.line; c.type = 'mahasiswa';
    } else if ((s.event === 'kritikus' && ds.mysteryToday < 1 && ph.id === ['pagi', 'siang', 'sore'][ds.mysteryPlan || 0]) || (s.day >= 4 && rng(s) < 0.012 && ds.mysteryToday < 1)) {
      c.mystery = true; ds.mysteryToday++; c.name = 'Tamu Misterius';
    } else if (rng(s) < (s.upgrades.colokan ? 0.09 : 0.035) && ph.id !== 'pagi' && ds.limaToday < 2) {
      c.lima = true; ds.limaToday++; c.type = 'mahasiswa'; c.look = genLook(s, 'mahasiswa'); if (is24(s) && D.isLarut(ph.id)) c.tidur = true;
    }
  }
  if (!free.length && queue >= D.DEMAND.queueMax) { ds.lostFull++; s.totals.lost++; emit({ t: 'lost', why: 'penuh' }); return null; }
  // pesanan
  const tua = isTanggalTua(s.day);
  const spendMul = D.CUSTOMER_TYPES[c.type].spend * (tua ? D.DEMAND.tanggalTua.spend : D.DEMAND.tanggalMuda.spend);
  let wanted = forced?.order ? forced.order.slice() : c.lima ? [c.tidur ? 'dr:kopiHitam' : 'dr:esTeh'] : c.fav ? (rng(s) < 0.8 ? c.fav.slice() : genOrder(s, c.type, ph, spendMul)) : genOrder(s, c.type, ph, spendMul);
  // ketersediaan
  const avail = wanted.filter(k => availKey(s, k));
  if (!avail.length) { ds.lostHabis++; s.totals.lost++; s.pop = clamp(s.pop - 0.4, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'lost', why: 'habis', key: wanted[0] }); return null; }
  // harga
  const ok = [];
  let rejected = 0;
  for (const k of avail) {
    const ratio = dishPrice(s, k) / dishRef(k, s);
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
  pat *= ramp(s, 'patience');
  if (c.regular && (s.regulars[c.regular]?.visits || 0) >= 3) pat *= 1.2;
  c.pat = c.patMax = pat;
  // utang & nawar
  const utangP = c.ktt === 'butagih' ? 1 : (tua ? D.DEMAND.tanggalTua.utang : D.DEMAND.tanggalMuda.utang);
  if (forced?.order) { /* pembeli contoh tutorial: tanpa utang/nawar */ }
  else if (c.tamuKode) { /* tamu dari kode Short: bayar penuh */ }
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
export const lookLangganan = (s, R) => ({ ...genLookSeeded(s, R.id, R.type), ...R.rupa });
export function genLookSeeded(s, id, type) {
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
  if (act === 'biar') { c.tolerated = true; emit({ t: 'say', cid, text: c.tidur ? 'Zzz... lima menit lagi, Bu...' : 'Makasih, Bang. WiFi-nya kenceng.' }); }
  else if (act === 'tawar') {
    if (rng(s) < 0.6) { c.st = 'order'; c.order.push({ k: 'gr:' + pick(s, ['bakwan', 'tempe']), done: false, q: 1 }, { k: 'gr:bakwan', done: false, q: 1 }); c.pat = c.patMax = 30; c.lima = true; c.extra = true; emit({ t: 'say', cid, text: 'Boleh deh, dua gorengan.' }); }
    else emit({ t: 'say', cid, text: 'Nanti aja, Bang. Lagi hemat.' });
  } else if (act === 'usir') { c.st = 'leave'; c.t = 0; c.mood = 'meh'; s.pop = clamp(s.pop - 2, D.DEMAND.popMin, D.DEMAND.popMax); emit({ t: 'say', cid, text: c.tidur ? 'Hah? Udah pagi? Permisi...' : 'Oh... iya, permisi.' }); }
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
  if (ph && !ph.rush) rate *= D.isLarut(ph.id) ? 0.85 : 0.6;
  if (s.upgrades.neon && (s.babak || 1) >= 2) rate *= 1.2;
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
export function ojekSlotsFree(s) { return ramp(s, 'ojekMax') - s.customers.filter(c => c.ojek && c.st !== 'leave').length; }
export function acceptOjek(s, id, yes) {
  const i = s.ojek.offers.findIndex(o => o.id === id); if (i < 0) return fail('');
  const o = s.ojek.offers.splice(i, 1)[0];
  if (!yes) return { ok: true };
  if (ojekSlotsFree(s) <= 0) return fail('Dua driver masih menunggu');
  const look = genLook(s, 'ojol'); look.helmet = true;
  const c = { id: s.nextCid++, type: 'ojol', look, st: 'walk', t: 0, seat: null, ojek: true, ojekName: o.name, order: o.order.map(k => ({ k, done: false, q: 1 })), arrivedAt: s.clock, walkDur: 2.2, mood: 'neutral' };
  c.pat = c.patMax = D.OJEK.deadline * (1 + (o.order.length - 1) * 0.15) * Math.min(1.3, ramp(s, 'patience'));
  s.customers.push(c);
  emit({ t: 'sfx', n: 'accept' });
  return { ok: true };
}

// ---------- Pembantu ----------
function sariLogic(s, dt) {
  if (!bertugas(s, 'sari')) return;
  s.sariT = (s.sariT || 0) + dt / (lelah(s, 'sari') ? D.TENAGA.lambat : 1);
  if (s.sariT < 1.5) return;
  s.sariT = 0;
  const k = s.kitchen; const need = neededKeys(s);
  const did = (what) => { emit({ t: 'helper', what, who: 'sari' }); return true; };
  // antar es campur & minuman yang siap
  const ei = k.ec.findIndex(e => e && e.sirup && need[ecKey(e)]);
  if (ei >= 0 && serveEc(s, ei).ok) return did('serve');
  const gi = k.glasses.findIndex(g => g && g.t >= D.COOK.pour && need[g.addon ? `dr:${g.base}:${g.addon}` : `dr:${g.base}`]);
  if (gi >= 0 && serveGlass(s, gi).ok) return did('serve');
  // beri sirup
  if (k.ec.some(e => e && !e.sirup && e.t >= D.COOK.serut) && has(s, 'sirup')) { addSirup(s); return did('sirup'); }
  // mulai yang dipesan
  const ecWant = (need.ec || 0) + (need['ec:susu'] || 0), ecHave = k.ec.filter(Boolean).length;
  if (ecWant > ecHave && k.ec.some(e => !e) && has(s, 'es') && has(s, 'buah')) { startEsCampur(s); return did('make'); }
  for (const base of ['kopiHitam', 'kopiSusu', 'esTeh']) {
    const want = Object.keys(need).filter(x => x === 'dr:' + base || x.startsWith('dr:' + base + ':')).reduce((a, x) => a + need[x], 0);
    const have = k.glasses.filter(g => g && g.base === base).length;
    if (want > have && k.glasses.some(g => !g)) { const r = startDrink(s, base); if (r.ok) return did('make'); }
  }
}
// Bang Jali (Babak 3): merebus mi dan membuat nasi telur yang dipesan, tidak mengantar
function jaliLogic(s, dt) {
  if (!is24(s) || !bertugas(s, 'jali')) { s.jaliT = 0; return; }
  s.jaliT = (s.jaliT || 0) + dt / (lelah(s, 'jali') ? D.TENAGA.lambat : 1);
  if (s.jaliT < 1.4) return;
  s.jaliT = 0;
  const k = s.kitchen, need = neededKeys(s), did = (what) => { emit({ t: 'helper', what, who: 'jali' }); };
  const mi = []; for (const x in need) if (x.startsWith('mi:')) for (let i = 0; i < need[x]; i++) mi.push(parseKey(x));
  // mangkuk yang sudah jadi memenuhi sebagian pesanan
  const sisa = mi.slice(); for (const b of k.bowls) if (b) { const i = sisa.findIndex(d => d.style === b.style && d.telur === b.telur && d.cabai >= b.cabai); if (i >= 0) sisa.splice(i, 1); }
  // bumbu yang kurang di mangkuk
  for (const b of k.bowls) if (b && !need[bowlKey(b)]) {
    const d = mi.find(d => d.style === b.style && d.telur === b.telur && d.cabai >= b.cabai && (d.kornet || !b.kornet)); if (!d) continue;
    if (d.cabai > b.cabai && has(s, 'cabai')) { useStock(s, 'cabai'); b.cabai++; emit({ t: 'sfx', n: 'sprinkle' }); return did('bumbu'); }
    if (d.kornet && !b.kornet && has(s, 'kornet')) { useStock(s, 'kornet'); b.kornet = true; emit({ t: 'sfx', n: 'sprinkle' }); return did('bumbu'); }
  }
  const pi = k.pots.findIndex(p => p && potState(p) === 'pas');
  if (pi >= 0 && k.bowls.some(b => !b)) { const d = sisa.find(d => d.telur === k.pots[pi].telur); if (d && drainPot(s, pi, d.style).ok) return did('lift'); }
  const ti = (k.teflon || []).findIndex(t => t && teflonState(t) === 'pas');
  if (ti >= 0 && k.plates.some(p => !p) && has(s, 'nasi') && liftTeflon(s, ti).ok) return did('lift');
  const nTelur = sisa.filter(d => d.telur).length, pTelur = k.pots.filter(p => p && p.telur).length;
  if (nTelur > pTelur && k.pots.some(p => p && !p.telur && potState(p) === 'mentah') && has(s, 'telur')) { const p = k.pots.find(p => p && !p.telur && potState(p) === 'mentah'); useStock(s, 'telur'); p.telur = true; emit({ t: 'sfx', n: 'egg' }); return did('bumbu'); }
  if (sisa.length > k.pots.filter(Boolean).length && k.pots.some(p => !p) && gasOK(s) && has(s, 'mi') && startMi(s).ok) return did('make');
  const ntN = Object.keys(need).filter(x => x.startsWith('nt:')).reduce((a, x) => a + need[x], 0);
  const sb = (need['nt:c1'] || 0) - (k.plates || []).filter(p => p && p.cabai).length;
  if (sb > 0 && k.plates.some(p => p && !p.cabai && !p.kornet) && (need['nt:c0'] || 0) < k.plates.filter(p => p && !p.cabai && !p.kornet).length && has(s, 'cabai') && addSambal(s).ok) return did('bumbu');
  const kr = (need['nt:c0:k1'] || 0) - (k.plates || []).filter(p => p && p.kornet).length;
  if (kr > 0 && k.plates.some(p => p && !p.cabai && !p.kornet) && has(s, 'kornet') && addKornetNasi(s).ok) return did('bumbu');
  if (ntN > k.teflon.filter(Boolean).length + k.plates.filter(Boolean).length && k.teflon.some(t => !t) && gasOK(s) && has(s, 'nasi') && has(s, 'telur') && has(s, 'minyak') && startNasiTelur(s).ok) return did('make');
}
function helperLogic(s, dt) {
  sariLogic(s, dt); jaliLogic(s, dt);
  if (!bertugas(s, 'helper')) { if (s.upgrades.helper && s.phase === 'buka') s.helperT = 0; return; }
  s.helperT = (s.helperT || 0) + dt / (lelah(s, 'helper') ? D.TENAGA.lambat : 1);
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
  if (ri2 >= 0) { const r = serveRack(s, ri2); if (r.ok) { emit({ t: 'helper', what: 'serve' }); return; } }
  // di kios Ucup juga mengangkat telur dadar & mengantar nasi telur / roti bakar
  if ((s.babak || 1) >= 2) {
    const ti = (k.teflon || []).findIndex(t => t && teflonState(t) === 'pas');
    if (ti >= 0 && k.plates.some(p => !p) && liftTeflon(s, ti).ok) { emit({ t: 'helper', what: 'lift' }); return; }
    const pi = (k.plates || []).findIndex(p => p && need[ntKey(p.cabai, p.kornet)]);
    if (pi >= 0 && servePlate(s, pi).ok) { emit({ t: 'helper', what: 'serve' }); return; }
    const gi2 = (k.grill || []).findIndex(r => r && r.top && rotiState(r) === 'matang' && need[rbKey(r.top)]);
    if (gi2 >= 0 && serveRoti(s, gi2).ok) emit({ t: 'helper', what: 'serve' });
  }
}

// ---------- Upgrade ----------
export function buyUpgrade(s, id) {
  const u = D.UPGRADES.find(u => u.id === id); if (!u) return fail('');
  if (s.upgrades[id]) return fail('Sudah dibeli');
  if ((u.babak || 1) > (s.babak || 1)) return fail('Terbuka di babak berikutnya');
  if (s.day < u.day && (u.babak || 1) === (s.babak || 1)) return fail(`Terbuka hari ${u.day}`);
  if (u.req && !s.upgrades[u.req]) return fail('Butuh ' + D.UPGRADES.find(x => x.id === u.req).name);
  if (s.saldo < u.cost) return fail('Saldo belum cukup');
  s.saldo -= u.cost; s.upgrades[id] = true;
  if (s.dayStats) s.dayStats.upgrade = (s.dayStats.upgrade || 0) + u.cost;
  for (const k in u.eff) s.cap[k] = Math.max(s.cap[k] || 0, u.eff[k]);
  fitKitchen(s);
  if (id === 'papan') s.pop = clamp(s.pop + 5, D.DEMAND.popMin, D.DEMAND.popMax);
  emit({ t: 'upgrade', id }); emit({ t: 'sfx', n: 'fanfare' });
  return { ok: true };
}
export function upgradeOpen(s, u) { const b = u.babak || 1, cb = s.babak || 1; return b < cb || (b === cb && s.day >= u.day); }
export function nextUpgrade(s) {
  return D.UPGRADES.filter(u => !s.upgrades[u.id] && upgradeOpen(s, u) && (!u.req || s.upgrades[u.req])).sort((a, b) => a.cost - b.cost)[0] || null;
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
const LAB_ING = { miGoreng: 'mi', miRebus: 'mi', miNyemek: 'mi', bakwan: 'tepung', tempe: 'tempe', pisang: 'pisang', kopiHitam: 'kopi', kopiSusu: 'kopi', esTeh: 'teh', nasiTelur: 'nasi', rotiBakar: 'roti', esCampur: 'buah' };
export function labTry(s, base, extras) {
  if (D.LAB_BASES_B2.includes(base) && (s.babak || 1) < 2) return { ok: false, msg: 'Menu ini baru ada di kios (Babak 2).' };
  const needs = {}; needs[LAB_ING[base]] = 1;
  if (base === 'kopiSusu') needs.susu = 1;
  if (base === 'nasiTelur') needs.telur = 1;
  for (const e of extras) needs[e] = (needs[e] || 0) + 1;
  for (const k in needs) if (!has(s, k, needs[k])) return { ok: false, msg: `Butuh ${D.INGREDIENTS[k].name} (${needs[k]})` };
  for (const k in needs) useStock(s, k, needs[k]);
  s.labTries++;
  const combo = [base, ...extras].sort().join('|');
  for (const id in D.RECIPES) {
    const R = D.RECIPES[id];
    if ([...R.combo].sort().join('|') === combo) {
      if ((R.babak || 1) > (s.babak || 1)) return { ok: true, found: null, msg: 'Rasanya menjanjikan, tapi belum ada pembelinya. Coba lagi di babak berikutnya.' };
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
  const sh = Object.prototype.hasOwnProperty.call(BERSAMA, code) ? BERSAMA[code] : null;
  const c = Object.prototype.hasOwnProperty.call(D.CODES, code) ? D.CODES[code] : sh ? { type: 'tamu', warga: sh.warga, tamu: sh.tamu } : null;
  if (!c) return { ok: false, msg: 'Kode tidak dikenal.' };
  if (s.codesUsed.includes(code)) return { ok: false, msg: 'Kode ini sudah dipakai.' };
  if (c.type === 'tamu' && s.challenge) return { ok: false, msg: 'Kode Short tidak berlaku di Tantangan Harian. Pakai di permainan utama.' };
  s.codesUsed.push(code);
  if (c.type === 'tamu') {
    const T = D.KODE_TAMU, n = (s.tamuKode ||= []).length, modal = n < T.batas ? T.modal : T.modalKecil;
    s.saldo += modal; s.tamuKode.push({ id: 'kode_' + code, name: c.warga, line: c.tamu, datang: 0 });
    emit({ t: 'sfx', n: 'fanfare' });
    return { ok: true, msg: `Modal Rp${modal.toLocaleString('id-ID')} masuk. ${c.warga} akan mampir ke warungmu!` };
  }
  if (c.type === 'recipe') { s.recipes[c.id] = true; emit({ t: 'recipe', id: c.id }); if (c.id === 'kopiAren') addStock(s, 'aren', 5, D.INGREDIENTS.aren.base / D.INGREDIENTS.aren.pack); }
  if (c.type === 'cash') s.saldo += c.amount;
  if (c.type === 'item') addStock(s, c.item, c.q, 0);
  emit({ t: 'sfx', n: 'fanfare' });
  return { ok: true, msg: c.msg };
}

// ---------- Tutup hari ----------
function endDay(s) {
  const ds = s.dayStats;
  if (is24(s)) tutupShift(s);
  const waste = [];
  // gorengan sisa
  if (s.kitchen.rack.length) { waste.push(`${s.kitchen.rack.length} gorengan sisa dingin`); ds.wasteRack += s.kitchen.rack.length; }
  clearKitchen(s);
  bab(s);
  // basi & meleleh
  let wasteVal = 0;
  for (const k in D.INGREDIENTS) {
    const sp = D.INGREDIENTS[k].spoil; if (sp == null) continue;
    const b = s.batches[k] || [];
    if (sp === 0) {
      const lose = s.upgrades.kulkas && s.babak >= 2 ? 0 : s.upgrades.cooler ? Math.floor(s.inv[k] * 0.5) : s.inv[k];
      if (lose > 0) { waste.push(`${lose} gelas es batu meleleh`); wasteVal += lose * s.invCost[k]; s.inv[k] -= lose; s.batches[k] = s.inv[k] > 0 ? [{ q: s.inv[k], d: s.day }] : []; }
      continue;
    }
    let lost = 0;
    const spx = sp + (k === 'buah' && s.upgrades.kulkas ? 1 : 0);
    s.batches[k] = b.filter(x => { if (s.day - x.d >= spx - 1) { lost += x.q; return false; } return true; });
    if (lost > 0) { s.inv[k] = Math.max(0, s.inv[k] - lost); wasteVal += lost * s.invCost[k]; waste.push(`${Math.round(lost)} ${D.INGREDIENTS[k].unit} ${D.INGREDIENTS[k].name.toLowerCase()} basi`); }
  }
  const B = bab(s);
  const fixed = B.cost.sewa + B.cost.listrik;
  const wage = gajiHari(s);
  s.saldo -= fixed + wage;
  // misi akhir hari
  mission(s, 'noLeave', 0, 1);
  mission(s, 'noWaste', 0, ds.gosong === 0 ? 1 : 0);
  const gross = ds.revenue - ds.cogs;
  mission(s, 'profit', 0, gross);
  const profit = ds.revenue + ds.missionCash + ds.bonus - ds.cogs - wasteVal - fixed - wage;
  s.totals.profit += profit; s.totals.days = s.day;
  s.btot ||= { revenue: 0, served: 0, profit: 0, stars: 0 };
  s.btot.profit += profit; s.btot.served += ds.served; s.btot.revenue += ds.revenue;
  // bintang hari ini
  const starTarget = D.perBabak(D.STARS, s.babak).profit;
  const crit = [
    { text: `Untung ≥ Rp${fmt(starTarget)}`, ok: profit >= starTarget },
    { text: 'Tak ada pembeli kabur', ok: ds.angry === 0 && ds.ojekFail === 0 },
    { text: 'Semua misi beres', ok: s.missions.every(m => m.done) },
  ];
  const stars = Math.max(1, crit.filter(c => c.ok).length);
  s.records ||= { days: {}, bestProfit: 0, bestServed: 0 };
  const rk = `${s.babak || 1}-${s.day}`;
  const prevStars = s.records.days[rk]?.stars || 0;
  const rec = { stars: Math.max(prevStars, stars), profit: Math.max(s.records.days[rk]?.profit ?? -1e9, Math.round(profit)) };
  const newProfitRec = s.records.bestProfit > 0 && profit > s.records.bestProfit;
  const newServedRec = s.records.bestServed > 0 && ds.served > s.records.bestServed;
  if (!s.replay && s.mode !== 'tantangan' && s.mode !== 'rekam') { s.records.days[rk] = rec; s.btot.stars += Math.max(0, stars - prevStars); }
  s.records.bestProfit = Math.max(s.records.bestProfit, Math.round(profit));
  s.records.bestServed = Math.max(s.records.bestServed, ds.served);
  // keramaian: sedikit kembali ke tengah
  s.pop = clamp(s.pop + (35 - s.pop) * 0.1, D.DEMAND.popMin, D.DEMAND.popMax);
  s.lastSummary = {
    day: s.day, revenue: ds.revenue, ojekRev: ds.ojekRev, borRev: ds.borRev, cogs: Math.round(ds.cogs), belanja: ds.belanja, fixed, wage,
    wasteVal: Math.round(wasteVal), waste, profit: Math.round(profit), served: ds.served, fast: ds.fast, angry: ds.angry,
    lost: ds.lostFull + ds.lostHabis + ds.lostPrice, lostFull: ds.lostFull, lostHabis: ds.lostHabis, lostPrice: ds.lostPrice,
    tips: ds.tips, missions: s.missions.map(m => ({ text: m.text, done: m.done, reward: m.reward })), missionCash: ds.missionCash, bonus: ds.bonus,
    popFrom: ds.popStart, popTo: s.pop, ratingFrom: ds.ratingStart, ratingTo: s.rating.avg, utang: ds.utangGiven, gosong: ds.gosong,
    saldo: s.saldo, bestCombo: s.combo.best, teaser: s.mode === 'bebas' ? '' : D.perBabak(D.SCRIPTS, s.babak).teaser[s.day] || '',
    stars, crit, prevStars, newProfitRec, newServedRec, babak: s.babak || 1, kios: ds.kios, bor: s.borongan ? { id: s.borongan.id, status: s.borongan.status } : null,
    ojekDone: ds.ojekDone, ojekFail: ds.ojekFail,
  };
  if (is24(s)) { s.lastSummary.larut = ds.larut || 0; s.lastSummary.capek = pegawai(s).filter(id => lelah(s, id)).map(id => D.STAFF[id].name); }
  s.customers = []; s.ojek.offers = []; s.cat = null;
  s.dayStats = null;
  const G0 = goal(s);
  s.canWin = false; s.lose = false;
  if (s.replay || s.mode === 'bebas' || s.mode === 'tantangan' || s.mode === 'rekam') s.phase = 'ringkas';
  else if (s.saldo >= G0.target) { s.phase = 'ringkas'; s.canWin = true; }
  else if (s.day >= G0.days) { s.phase = 'ringkas'; s.lose = true; }
  else s.phase = 'ringkas';
  emit({ t: 'dayEnd' });
}

export function nextDay(s) {
  if (s.phase !== 'ringkas') return;
  bab(s);
  if (s.lose) { s.phase = 'tamat'; s.ended = 'kalah'; return; }
  s.day++;
  setupMorning(s);
}
export function finishBabak(s) {
  if (s.saldo < goal(s).target) return fail('Saldo belum mencapai target');
  s.phase = 'tamat'; s.ended = 'menang'; s.endDay = s.day;
  (s.babakDone ||= {})[s.babak || 1] = { day: s.day, saldo: Math.round(s.saldo), profit: Math.round(s.btot?.profit ?? s.totals.profit), served: s.btot?.served ?? s.totals.served };
  (s.unlocked ||= {}).bebas = true;
  emit({ t: 'sfx', n: 'fanfare' });
  return { ok: true };
}
export const rentKiosk = finishBabak;
// pindah ke babak berikutnya (dipanggil dari layar tamat yang dimenangkan)
export function startBabak(s, n) {
  const B = D.BABAKS[n]; if (!B) return fail('');
  (s.history ||= []).push({ babak: s.babak || 1, day: s.endDay || s.day, saldo: Math.round(s.saldo) });
  s.babak = n; CUR = n; s.mode = 'utama';
  s.saldo = Math.max(0, s.saldo - (B.kioskCost || 0)) + (B.startBonus || 0);
  s.day = 1; s.ended = null; s.canWin = false; s.lose = false; s.endDay = null;
  s.btot = { revenue: 0, served: 0, profit: 0, stars: 0 };
  s.cap.seats = Math.max(s.cap.seats, B.seats || 0);
  for (const k of D.KIOS_CAP) s.cap[k] = Math.max(s.cap[k] || 0, D.START_CAP[k]);
  for (const k in (B.startInv || {})) addStock(s, k, B.startInv[k], D.INGREDIENTS[k].base / D.INGREDIENTS[k].pack);
  s.kitchen = freshKitchen(s);
  s.rival = n >= 3 ? { open: true, choice: s.rival?.choice || null } : { open: false, choice: null };
  if (n >= 3) { s.tenaga = {}; s.jadwal = {}; siapkanJadwal(s); jadwalOtomatis(s); }
  s.combo = { n: 0, last: -99, best: 0 };
  s.pop = clamp(s.pop + 6, D.DEMAND.popMin, D.DEMAND.popMax);
  s.tut.kios = false;
  setupMorning(s);
  return { ok: true };
}
// ---------- Tantangan Harian ----------
export function cleanName(t) { return String(t || '').replace(/[<>"'`&\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18); }
export function dateSeed(date) { let h = 2166136261; for (const ch of String(date)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function challengeOf(date) { const [y, m, d] = String(date).split('-').map(Number); const n = Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86400000) || 0; return D.CHALLENGES[((n * 3) % D.CHALLENGES.length + D.CHALLENGES.length) % D.CHALLENGES.length]; }
function presetDay(s, base) {
  s.saldo = base.saldo; s.pop = base.pop; s.tut.guided = true; s.tut.done = true;
  for (const id of base.upgrades) { const u = D.UPGRADES.find(x => x.id === id); s.upgrades[id] = true; for (const k in u.eff) s.cap[k] = Math.max(s.cap[k] || 0, u.eff[k]); }
  for (const k in s.inv) { s.inv[k] = 0; s.batches[k] = []; }
  for (const k in base.inv) addStock(s, k, base.inv[k], D.INGREDIENTS[k].base / D.INGREDIENTS[k].pack);
  s.kitchen = freshKitchen(s);
}
export function newChallenge(date) {
  const s = newGame(dateSeed(date) | 0);
  const B = D.CHALLENGE_BASE, ch = challengeOf(date);
  s.mode = 'tantangan'; s.challenge = { date, id: ch.id };
  s.day = B.day; presetDay(s, B); setupMorning(s);
  s.weather = ch.weather; s.event = ch.event; s.borongan = null; s.morningNews = [];
  s.rng = dateSeed(date + '#rng') | 0;   // kedatangan pembeli sama untuk semua pemain di tanggal itu
  return s;
}
// ---------- Mode Rekam (untuk merekam layar reel): jam ramai yang sudah diatur ----------
export function newRekam(babak) {
  const s = newGame(424242);
  s.mode = 'rekam'; s.rekam = true;
  presetDay(s, { ...D.CHALLENGE_BASE, pop: 85, upgrades: ['panci2', 'termos', 'wajan', 'bangku', 'etalase', 'papan', 'terpal', 'speaker'] });
  if (babak >= 2) { s.babak = 2; CUR = 2; s.cap.seats = 8; for (const k of D.KIOS_CAP) s.cap[k] = D.START_CAP[k]; for (const k in D.BABAKS[2].startInv) addStock(s, k, D.BABAKS[2].startInv[k] * 3, 1000); s.kitchen = freshKitchen(s); s.rival = { open: true, choice: 'klasik' }; }
  else CUR = 1;
  if (babak >= 3) { s.babak = 3; CUR = 3; for (const id of ['neon', 'tvKios', 'proyektor', 'cctv', 'colokan', 'mesinKopi']) s.upgrades[id] = true; }
  s.day = 8; setupMorning(s); s.weather = 'cerah'; s.event = babak >= 3 ? 'final' : null; s.borongan = null;
  for (const k in s.inv) if (k !== 'gas') s.inv[k] = Math.max(s.inv[k], 40); s.inv.gas = 300;
  s.recipes.kopiJahe = true; s.recipes.miSetan = true;
  openShop(s); s.minute = babak >= 3 ? 1335 : 975; s.guide = null;
  const ph = currentPhase(s); for (let i = 0; i < 4; i++) spawnCustomer(s, ph, false);   // langsung ramai sejak detik pertama
  s.dayStats.lastArrival = 0;
  return s;
}

// ---------- Simpanan versi lama: lengkapi isian yang belum ada ----------
export function migrasi(s) {
  if (!s || typeof s !== 'object') return s;
  s.prices ||= {}; s.inv ||= {}; s.invCost ||= {}; s.batches ||= {}; s.upgrades ||= {}; s.recipes ||= {}; s.regulars ||= {}; s.kttSeen ||= {}; s.codesUsed ||= [];
  for (const k in D.MENU) if (typeof s.prices[k] !== 'number') s.prices[k] = D.MENU[k].price;
  for (const k in D.RECIPES) if (typeof s.prices[k] !== 'number') s.prices[k] = D.RECIPES[k].price;
  for (const k in D.INGREDIENTS) { if (typeof s.inv[k] !== 'number') s.inv[k] = 0; if (typeof s.invCost[k] !== 'number') s.invCost[k] = D.INGREDIENTS[k].base / D.INGREDIENTS[k].pack; }
  if (is24(s)) siapkanJadwal(s);
  return s;
}

// Mode Bebas: lanjut berjualan tanpa batas hari dari babak yang sudah tamat
export function startBebas(s) {
  s.mode = 'bebas'; s.ended = null; s.canWin = false; s.lose = false; s.replay = null;
  s.day = (s.endDay || s.day) + 1;
  setupMorning(s);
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
