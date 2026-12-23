// ============================================================
//  MAMPIR DULU! — PENGHUBUNG: loop, simpan otomatis, efek, suara
// ============================================================
import * as G from './game.js';
import * as D from './data.js';
import { Renderer } from './render.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { initAnalytics, track, trackExit } from './analytics.js';
import { setLite } from './art.js';
import { muatSimpanan, segarkanKode } from './kode-bersama.js';
import { buatKode, bacaKode } from './simpanan.js';

const KEY = 'mampirdulu.save.v1';          // permainan utama
const KEY_BEBAS = 'mampirdulu.bebas.v1';   // Mode Bebas (terpisah dari permainan utama)
const KEY_SEED = 'mampirdulu.bebasSeed.v1'; // keadaan saat babak terakhir tamat (awal Mode Bebas)
const KEY_SNAP = 'mampirdulu.snaps.v1';    // keadaan pagi tiap hari (untuk ulang hari)
const KEY_CH = 'mampirdulu.challenge.v1';  // skor terbaik Tantangan Harian per tanggal
const KEY_RUNTUN = 'mampirdulu.runtun.v1'; // hari beruntun Tantangan Harian
const KEY_KOL = 'mampirdulu.koleksi.v1';   // buku koleksi (tetap ada walau mulai dari awal)
const KEY_LAMA = 'mampirdulu.sebelumImpor.v1'; // simpanan yang diganti saat memulihkan kode
const kemarin = (d) => { const [y, m, x] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, x - 1)).toISOString().slice(0, 10); };
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } };

class App {
  constructor() {
    this.cv = document.getElementById('game');
    this.audio = new Audio();
    this.s = null;
    this.r = new Renderer(this.cv, {
      act: (name, ...args) => this.act(name, ...args),
      nope: (msg) => { G.fx.push({ t: 'nope', msg }); },
      onAsk: (c) => { if (this.slot === 'rekam') return; this.audio.play('page'); this.ui.askDialog(c); },
      onLima: (c) => { if (this.slot === 'rekam') return; this.audio.play('page'); this.ui.limaDialog(c); },
      onCatNap: () => { if (this.slot !== 'rekam') G.tapNap(this.s); },
      onCat: () => { const r = G.feedCat(this.s); if (!r.ok && r.msg) this.ui.toast('Pak RT minta gorengan dari rak', '', 2); },
      onCrate: () => { G.toggleBorSel(this.s); this.audio.play('tap'); this.ui.toast(this.s.borongan?.sel ? 'Makanan jadi masuk ke kotak borongan dulu' : 'Makanan jadi untuk pembeli dulu', '', 1.8); },
      onGas: () => { if (this.slot !== 'rekam') this.ui.gasDialog(); },
      onTV: () => { if (this.slot === 'rekam') return; this.audio.play('page'); this.ui.showTV(); },
      onGuideSkip: () => { G.endGuide(this.s, true); },
      onLocked: () => this.ui.toast('Temukan resep rahasia di ⚙ Kelola → Resep', '', 2.2),
      saldoPos: () => this.ui.saldoPos(),
      coinHit: () => { this.audio.play('coin', this.s?.combo?.n || 0); this.ui.bumpMoney(); },
      vib: (ms) => this.vib(ms),
      thunder: () => this.audio.play('thunder'),
    });
    this.ui = new UI(this);
    window.addEventListener('resize', () => this.layout());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.save(); this.exitPoint(); this.audio.suspend(); } else { this.audio.resume(); this.pfPrev = null; } });
    window.addEventListener('pagehide', () => { this.save(); this.exitPoint(); });
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.installEvt = e; });
    initAnalytics();
    this.guardHistory();
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.ui.backPressed(); });
    this.layout();
    this.boot();
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  layout() {
    this.r.resize();
    document.documentElement.style.setProperty('--gw', Math.min(this.r.cssW, 560) + 'px');
    const hud = document.getElementById('hud');
    const left = (window.innerWidth - this.r.cssW) / 2, top = (window.innerHeight - this.r.cssH) / 2;
    // HUD selalu menempel di area warung (kiri saat layar lebar)
    hud.style.transformOrigin = 'top left';
    hud.style.left = left + 'px';
    hud.style.transform = `scale(${this.r.scale})`;
    hud.style.width = '400px';
    hud.style.top = top + 'px';
  }

  boot() {
    this.slot = 'main';
    muatSimpanan(); setTimeout(() => segarkanKode(), 1500);
    const saved = lsGet(KEY);
    if (saved && saved.v === 1 && !(saved.phase === 'tamat' && saved.ended === 'kalah' && (saved.babak || 1) === 1)) {
      this.s = saved; G.migrasi(this.s);
      G.syncBabak(this.s); this.catatKoleksi();
      this.applyAudioSettings();
      // titipan harian bila kembali di hari kalender baru
      const today = new Date().toDateString();
      if (D.DAILY_GIFT.enabled && this.s.lastPlayDate && this.s.lastPlayDate !== today) this.pendingGift = true;
      if (this.s.lastPlayDate && this.s.lastPlayDate !== today) track('returning_player', { day: this.s.day, phase: this.s.phase });
      this.ui.showTitle(true);
    } else {
      this.s = G.newGame();
      this.ui.showTitle(false);
    }
    this.r.hoki = this.runtunInfo().hoki;
    this.readLink();
  }
  // tautan "Tantang Teman": ?tantangan=YYYY-MM-DD&skor=N&dari=NAMA
  readLink() {
    let q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
    const date = q.get('tantangan'); if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const skor = Math.round(+q.get('skor') || 0), dari = G.cleanName(q.get('dari') || '');
    this.friend = { date, skor, dari };
    try { const keep = new URLSearchParams(location.search); ['tantangan', 'skor', 'dari'].forEach(k => keep.delete(k)); const rest = keep.toString(); history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '')); } catch (e) { }
    track('challenge_link_open', { date, skor, has_name: !!dari });
    this.ui.showChallenge(this.friend, () => this.ui.showTitle(!!lsGet(KEY)));
  }
  // ---------- Tantangan Harian ----------
  today() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  chBest(date) { const all = lsGet(KEY_CH) || {}; return all[date] || null; }
  startChallenge(date) {
    if (this.slot === 'main') this.save();
    this.chMulai = this.today();
    const keep = this.s?.settings, name = this.mainName();
    this.slot = 'tantangan';
    this.s = G.newChallenge(date); if (keep) this.s.settings = keep; this.s.warkopName = name;
    G.syncBabak(this.s); this.r.bgKey = ''; this.applyAudioSettings();
    const ch = G.challengeOf(date);
    track('daily_challenge_start', { date, id: ch.id, from_link: !!(this.friend && this.friend.date === date) });
    this.ui.close();
    this.openShop();
    this.ui.toast(`🏆 Tantangan ${ch.title}: ${ch.desc}`, 'good', 4.2);
  }
  finishChallenge() {
    const s = this.s, L = s.lastSummary; if (!s.challenge || !L) return;
    const all = lsGet(KEY_CH) || {}; const d = s.challenge.date; const old = all[d] || { best: null, tries: 0 };
    const isNew = old.best == null || L.profit > old.best;
    all[d] = { best: isNew ? L.profit : old.best, tries: old.tries + 1, stars: Math.max(old.stars || 0, L.stars || 1) };
    for (const k of Object.keys(all).sort().slice(0, -30)) delete all[k];
    lsSet(KEY_CH, all);
    // hari beruntun: hanya tantangan milik hari ini (atau yang dimulai sebelum tengah malam)
    if (d === this.today() || d === this.chMulai) L.runtun = this.majuRuntun(d);
    L.chBest = all[d].best; L.chNew = isNew; L.chTries = all[d].tries;
    track('daily_challenge_finish', { date: d, id: s.challenge.id, profit: L.profit, stars: L.stars, served: L.served, best: all[d].best, tries: all[d].tries });
  }
  // ---------- Hari beruntun Tantangan Harian ----------
  runtunData() {
    const r = lsGet(KEY_RUNTUN); if (r && typeof r.n === 'number') return r;
    // pemain lama: riwayat tantangannya ikut dihitung, paling banyak 2 hari supaya hadiah hari ke-3 tetap diraih
    const all = lsGet(KEY_CH) || {}, t = this.today(); let d = all[t] ? t : kemarin(t), n = 0; const last = all[d] ? d : null;
    while (all[d] && n < 2) { n++; d = kemarin(d); }
    return { n, last, best: n, tunggu: [], hoki: false };
  }
  runtunInfo() { const r = this.runtunData(), t = this.today(); const hidup = r.last === t || r.last === kemarin(t); return { n: hidup ? r.n : 0, hariIni: r.last === t, hoki: !!r.hoki, tunggu: r.tunggu || [] }; }
  majuRuntun(date) {
    const r = this.runtunData(); if (r.last && r.last >= date) return { n: r.n, hadiah: false };
    r.n = r.last === kemarin(date) ? r.n + 1 : 1; r.last = date; r.best = Math.max(r.best || 0, r.n);
    const pos = (r.n - 1) % 7 + 1, H = D.RUNTUN[pos];
    if (H) (r.tunggu ||= []).push(pos);
    lsSet(KEY_RUNTUN, r); track('runtun_maju', { n: r.n, hadiah: !!H });
    return { n: r.n, hadiah: !!H };
  }
  // hadiah beruntun masuk di Pasar Subuh permainan utama
  ambilRuntun() {
    const s = this.s, r = lsGet(KEY_RUNTUN);
    if (!r || !r.tunggu || !r.tunggu.length || this.slot !== 'main' || s.phase !== 'pasar') return [];
    const out = [];
    for (const p of r.tunggu) { const H = D.RUNTUN[p]; if (!H) continue; s.saldo += H.cash || 0; for (const k in H.items || {}) G.addStock(s, k, H.items[k], 0); if (H.hiasan) r.hoki = true; out.push(H.text); track('runtun_hadiah', { hari: p }); }
    r.tunggu = []; lsSet(KEY_RUNTUN, r); this.save(); this.r.hoki = !!r.hoki;
    return out;
  }
  // ---------- Buku koleksi ----------
  koleksi() { this.catatKoleksi(); const K = lsGet(KEY_KOL) || {}; return { r: K.r || {}, l: K.l || {}, k: K.k || {}, t: K.t || {} }; }
  catatKoleksi() {
    const s = this.s; if (!s || !['main', 'bebas'].includes(this.slot)) return;
    const K = lsGet(KEY_KOL) || {}; const lama = JSON.stringify(K); K.r ||= {}; K.l ||= {}; K.k ||= {}; K.t ||= {};
    for (const id in s.recipes || {}) if (s.recipes[id]) K.r[id] = 1;
    for (const id in s.regulars || {}) { const q = s.regulars[id]; if (!q || !(q.visits > 0)) continue; const o = K.l[id] ||= { v: 0, c: 0 }; o.v = Math.max(o.v, q.visits); o.c = Math.max(o.c, q.cerita || 0); }
    for (const id in s.kttSeen || {}) if (s.kttSeen[id]) K.k[id] = Math.max(K.k[id] || 0, +s.kttSeen[id] || 1);
    for (const t of s.tamuKode || []) if (t && t.id) K.t[String(t.id).replace('kode_', '')] = t.name;
    if (JSON.stringify(K) !== lama) lsSet(KEY_KOL, K);
  }
  // ---------- Cadangan simpanan ----------
  kodeSimpanan() {
    if (this.slot !== 'main') return null;
    this.save(); const main = lsGet(KEY); if (!main) return null;
    this.catatKoleksi();
    return buatKode({ v: D.VERSION, t: Date.now(), d: { main, bebas: lsGet(KEY_BEBAS), seed: lsGet(KEY_SEED), ch: lsGet(KEY_CH), st: lsGet(KEY_RUNTUN), kol: lsGet(KEY_KOL) } });
  }
  periksaKode(t) { return bacaKode(t); }
  simpananLama() { const x = lsGet(KEY_LAMA); return x && x.d && x.d.main ? x : null; }
  pasangSimpanan(isi, batal) {
    const st = this.s?.settings, d = isi.d;
    if (this.slot === 'main') this.save();
    const main = lsGet(KEY);
    if (batal) { try { localStorage.removeItem(KEY_LAMA); } catch (e) { } }
    else if (main) lsSet(KEY_LAMA, { t: Date.now(), d: { main, bebas: lsGet(KEY_BEBAS), seed: lsGet(KEY_SEED), ch: lsGet(KEY_CH), st: lsGet(KEY_RUNTUN), kol: lsGet(KEY_KOL) } });
    for (const s of [d.main, d.bebas, d.seed]) if (s) { s.settings = { ...s.settings, ...(st || {}) }; G.migrasi(s); }
    const pasang = (k, v) => { if (v) lsSet(k, v); else try { localStorage.removeItem(k); } catch (e) { } };
    pasang(KEY, d.main); pasang(KEY_BEBAS, d.bebas); pasang(KEY_SEED, d.seed); pasang(KEY_CH, d.ch); pasang(KEY_RUNTUN, d.st); pasang(KEY_KOL, d.kol);
    try { localStorage.removeItem(KEY_SNAP); } catch (e) { }
    this.slot = 'main'; this.s = lsGet(KEY) || d.main; G.syncBabak(this.s); G.fx.length = 0; this.tut = null; this.pendingGift = false;
    this.r.bgKey = ''; this.r.guide = null; this.r.hoki = this.runtunInfo().hoki; this.applyAudioSettings(); this.catatKoleksi();
    if (this.s.phase === 'pasar') this.snap();
    track('simpanan_pulih', { batal: !!batal, babak: this.s.babak || 1, day: this.s.day });
    this.ui.showTitle(true); this.ui.toast(batal ? 'Simpanan sebelumnya sudah kembali.' : '💾 Simpanan berhasil dipulihkan!', 'good', 3);
  }
  mainName() { if (this.slot === 'main') return this.s?.warkopName || null; const m = lsGet(KEY); return m?.warkopName || this.s?.warkopName || null; }
  // ---------- Mode Rekam (untuk merekam layar reel) ----------
  async startRekam(babak) {
    if (this.slot === 'main') this.save();
    let bot; try { bot = await import('../tools/bot.mjs'); } catch (e) { this.ui.toast('Mode Rekam belum bisa dibuka. Coba lagi saat online.', 'warn', 3); return; }
    const keep = this.s?.settings, name = this.mainName();
    this.slot = 'rekam'; this.bot = bot;
    this.s = G.newRekam(babak); if (keep) this.s.settings = keep; this.s.warkopName = name;
    G.syncBabak(this.s); this.r.bgKey = ''; this.applyAudioSettings();
    this.ui.close(); document.body.classList.add('rekam');
    this.rekamHold = true; this.botT = 0;
    this.ui.rekamCountdown(() => { this.rekamHold = false; });
    track('rekam_mode_start', { babak });
  }
  endRekam() {
    document.body.classList.remove('rekam'); this.rekamHold = false; this.ui.rekamCountdown(null);
    const m = lsGet(KEY); this.slot = 'main';
    if (m) { this.s = G.migrasi(m); G.syncBabak(m); } else this.s = G.newGame();
    this.r.bgKey = ''; this.applyAudioSettings();
    this.ui.showTitle(!!m);
  }
  rekamTick(dt) {
    const s = this.s;
    this.botT += dt; if (this.botT > 0.32) { this.botT = 0; try { this.bot.act(s, this.bot.SKILLS.jago); } catch (e) { } }
    if ((s.babak || 1) >= 3) { if (s.minute > 1520) { s.minute = 1335; s.dayStats.gol = 0; } }   // larut malam saat final bola
    else if (s.minute > 1140) s.minute = 1000;   // tetap di jam ramai
    if (s.phase === 'tutup') s.phase = 'buka';
    for (const k in s.inv) if (k !== 'gas' && s.inv[k] < 20) G.addStock(s, k, 30, 0);
    if (s.inv.gas < 100) s.inv.gas = 300;
    s.saldo = Math.max(s.saldo, 300000);
  }
  newGame() {
    const keep = this.s?.settings;
    this.slot = 'main';
    this.s = G.newGame();
    if (keep) this.s.settings = keep;
    this.applyAudioSettings();
    this.s.lastPlayDate = new Date().toDateString();
    this.r.bgKey = '';
    try { localStorage.removeItem(KEY_SNAP); } catch (e) { }
    this.save(); this.snap();
    track('game_start', {});
  }
  // ---------- babak, ulang hari, mode bebas ----------
  snap() { // simpan keadaan pagi hari ini untuk fitur ulang hari (hanya permainan utama)
    const s = this.s; if (!s || this.slot !== 'main' || s.phase !== 'pasar' || s.mode === 'bebas') return;
    const all = lsGet(KEY_SNAP) || {}; const st = JSON.parse(JSON.stringify(s)); st.records = null;
    all[`${s.babak || 1}-${s.day}`] = st;
    if (!lsSet(KEY_SNAP, all)) { const keys = Object.keys(all); for (const k of keys.slice(0, Math.ceil(keys.length / 2))) delete all[k]; lsSet(KEY_SNAP, all); }
  }
  hasSnap(babak, day) { const all = lsGet(KEY_SNAP) || {}; return !!all[`${babak}-${day}`]; }
  startReplay(babak, day) {
    const all = lsGet(KEY_SNAP) || {}; const st = all[`${babak}-${day}`]; if (!st) return false;
    if (this.slot === 'main') this.save();
    this.mainBack = this.slot;
    st.replay = { babak, day }; st.records = JSON.parse(JSON.stringify(this.s.records || { days: {}, bestProfit: 0, bestServed: 0 }));
    st.settings = this.s.settings; st.tut.guided = true; st.mode = 'utama';
    this.slot = 'replay'; this.s = G.migrasi(st); G.syncBabak(st); this.r.bgKey = '';
    track('day_replay', { babak, day });
    this.ui.showPasar();
    return true;
  }
  endReplay() {
    const rs = this.s, L = rs.lastSummary;
    const back = this.mainBack === 'bebas' ? KEY_BEBAS : KEY;
    const main = lsGet(back) || lsGet(KEY);
    this.slot = this.mainBack === 'bebas' ? 'bebas' : 'main';
    this.s = G.migrasi(main); G.syncBabak(main); this.r.bgKey = '';
    if (L && main) {
      main.records ||= { days: {}, bestProfit: 0, bestServed: 0 };
      const k = `${rs.replay.babak}-${rs.replay.day}`, old = main.records.days[k] || { stars: 0, profit: -1e9 };
      main.records.days[k] = { stars: Math.max(old.stars, L.stars), profit: Math.max(old.profit, L.profit) };
      main.records.bestProfit = Math.max(main.records.bestProfit || 0, L.profit);
      main.records.bestServed = Math.max(main.records.bestServed || 0, L.served);
    }
    this.save();
    this.ui.showTitle(true);
  }
  finishBabak() {
    const s = this.s; const r = G.finishBabak(s); if (!r.ok) return r;
    track('babak_complete', { babak: s.babak || 1, day: s.day, saldo: Math.round(s.saldo) });
    lsSet(KEY_SEED, JSON.stringify(s));
    this.save();
    return r;
  }
  startBabak(n) {
    G.startBabak(this.s, n); this.r.bgKey = '';
    this.save(); this.snap();
    track('babak_start', { babak: n });
  }
  retryBabak(n) {
    const all = lsGet(KEY_SNAP) || {}; const st = all[`${n}-1`]; if (!st) return false;
    st.records = this.s.records; st.settings = this.s.settings; st.babakDone = this.s.babakDone; st.unlocked = this.s.unlocked;
    this.slot = 'main'; this.s = G.migrasi(st); G.syncBabak(st); this.r.bgKey = '';
    this.save(); track('babak_retry', { babak: n });
    this.ui.showPasar();
    return true;
  }
  ensureSeed() { if (!lsGet(KEY_SEED) && this.s && this.s.ended === 'menang') { (this.s.unlocked ||= {}).bebas = true; lsSet(KEY_SEED, JSON.stringify(this.s)); } }
  // tombol back browser / HP: jangan langsung keluar, tanya dulu
  guardHistory() {
    try { history.replaceState({ md: 'base' }, ''); history.pushState({ md: 'guard' }, ''); } catch (e) { }
    window.addEventListener('popstate', () => {
      if (this.exiting) return;
      try { history.pushState({ md: 'guard' }, ''); } catch (e) { }
      this.ui.backPressed();
    });
  }
  exitGame() {
    this.save(); this.exitPoint(); track('exit_game', {});
    this.exiting = true; this.audio.suspend();
    try { window.close(); } catch (e) { }
    try { history.go(-2); } catch (e) { }
    setTimeout(() => { this.exiting = false; this.ui.showBye(); }, 600);
  }
  discardReplay() {
    const back = this.mainBack === 'bebas' ? KEY_BEBAS : KEY;
    const st = lsGet(back) || lsGet(KEY);
    this.slot = this.mainBack === 'bebas' ? 'bebas' : 'main';
    if (st) { this.s = G.migrasi(st); G.syncBabak(st); }
    this.r.bgKey = '';
  }
  bebasInfo() { return { unlocked: !!lsGet(KEY_SEED), save: lsGet(KEY_BEBAS) }; }
  startBebas(fresh) {
    if (this.slot === 'main') this.save();
    let st = fresh ? null : lsGet(KEY_BEBAS);
    if (!st) { st = lsGet(KEY_SEED); if (!st) return false; G.migrasi(st); st.settings = this.s?.settings || st.settings; G.startBebas(st); }
    this.slot = 'bebas'; this.s = G.migrasi(st); G.syncBabak(st); this.r.bgKey = '';
    this.save(); track('bebas_start', { babak: st.babak || 1, day: st.day });
    this.resume();
    return true;
  }
  backToMain() {
    if (this.slot !== 'main') { this.save(); const m = lsGet(KEY); if (m) { this.s = G.migrasi(m); G.syncBabak(m); } this.slot = 'main'; this.r.bgKey = ''; }
  }
  claimGift() {
    if (!this.pendingGift) return;
    this.pendingGift = false;
    for (const k in D.DAILY_GIFT.items) { this.s.inv[k] += D.DAILY_GIFT.items[k]; if (D.INGREDIENTS[k].spoil != null) (this.s.batches[k] ||= []).push({ q: D.DAILY_GIFT.items[k], d: this.s.day }); }
    this.s.lastPlayDate = new Date().toDateString();
    this.save();
  }
  resume() {
    const s = this.s;
    this.applyAudioSettings();
    if (this.slot === 'main' && !s.warkopName && !s.namedAsked) return this.ui.askName(() => this.resume(), true);
    if (s.phase === 'pasar') this.ui.showPasar();
    else if (s.phase === 'ringkas') this.ui.showSummary();
    else if (s.phase === 'tamat') this.ui.showEnd();
    else { this.ui.close(); this.ui.toast(`Lanjut hari ${s.day}, jam ${G.clockLabel(s.minute)}`, '', 2); }
    if (this.pendingGift && s.phase !== 'pasar') { this.claimGift(); this.ui.toast(D.DAILY_GIFT.text, 'good', 3.5); }
  }
  openShop() {
    G.openShop(this.s);
    this.s.lastPlayDate = new Date().toDateString();
    this.audio.play('bell');
    const ev = this.s.event && D.EVENTS[this.s.event];
    this.ui.toast(`☀️ ${G.is24(this.s) ? 'Warkop 24 jam' : 'Warung'} buka! Hari ${this.s.day} · ${G.dateLabel(this.s.day)}${ev ? ' · ' + ev.name : ''}`, 'good', 2.6);
    if (this.s.day === 1) this.tutorialStart();
    track('day_start', { day: this.s.day, babak: this.s.babak || 1, mode: this.s.mode || 'utama' });
    this.save();
  }
  nextDay() {
    G.nextDay(this.s);
    this.save(); this.snap();
    if (this.s.phase === 'tamat') this.ui.showEnd();
    else this.ui.showPasar();
  }

  act(name, ...args) {
    const s = this.s; if (!s || (s.phase !== 'buka' && s.phase !== 'tutup') || this.slot === 'rekam') return;
    const r = G[name](s, ...args);
    if (r && !r.ok && r.msg) this.audio.play('nope');
    return r;
  }

  exitPoint() {
    const s = this.s; if (!s) return;
    trackExit({ day: s.day, phase: s.phase, minute: Math.round(s.minute), clock: Math.round(s.clock || 0), saldo: Math.round(s.saldo) });
  }
  applyAudioSettings() {
    const st = this.s.settings;
    setLite(!!st.lite); this.r.lite = !!st.lite; this.audio.lite = !!st.lite;
    this.audio.sound = st.sound !== false; this.audio.music = st.music !== false;
    this.audio.setVolumes({ music: st.musicVol ?? 0.6, sfx: st.sfxVol ?? 0.8, amb: st.ambVol ?? 0.6 });
  }
  // HP kewalahan (frame lambat terus-menerus) → nyalakan Mode ringan otomatis, sekali saja
  perfWatch(now) {
    const st = this.s.settings; if (st.lite || st.liteAuto || this.ui.paused()) { this.pfPrev = now; return; }
    const ft = this.pfPrev ? now - this.pfPrev : 16; this.pfPrev = now;
    if (ft > 2500) return; // tab baru kembali aktif
    this.pfEma = (this.pfEma ?? 16) * 0.95 + ft * 0.05;
    // waktu frame lambat (>45 ms, di bawah ~22 fps) dikumpulkan; frame lancar menguranginya
    this.pfSlow = Math.max(0, (this.pfSlow || 0) + (this.pfEma > 38 ? ft : -ft * 0.5));
    if (this.pfSlow > 8000) {
      st.lite = true; st.liteAuto = true; this.applyAudioSettings(); this.save();
      this.ui.toast('🪶 HP terasa berat, Mode ringan dinyalakan otomatis. Bisa dimatikan di Pengaturan.', '', 4);
      track('lite_auto', {});
    }
  }
  vib(ms) { if (this.s?.settings?.vib === false) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

  save() {
    if (!this.s || this.slot === 'replay' || this.slot === 'tantangan' || this.slot === 'rekam') return;
    try { localStorage.setItem(this.slot === 'bebas' ? KEY_BEBAS : KEY, JSON.stringify(this.s)); } catch (e) { }
  }

  // ---------- Tutorial ringan hari 1 ----------
  tutorialStart() { this.tut = { step: 0, shown: { order: 1, mi: 1, pas: 1, bowl: 1, bar: 1 } }; this.guideT0 = null; }
  // ---------- Tutorial terpandu (pesanan pertama hari 1) ----------
  guideTick() {
    const s = this.s, r = this.r;
    if (!s.guide || !s.guide.active || s.phase !== 'buka') { r.guide = null; return; }
    const c = s.customers.find(c => c.id === s.guide.cid);
    const k = s.kitchen;
    let g = null;
    if (!c || c.st === 'walk') g = { text: 'Pembeli pertama sedang datang. Tunggu sebentar ya…' };
    else {
      if (!this.guideT0) this.guideT0 = s.clock;
      const mi = c.order[0], dr = c.order[1];
      const pi = k.pots.findIndex(Boolean), bi = k.bowls.findIndex(b => b && b.style === 'rebus' && b.telur), gi = k.glasses.findIndex(x => x && x.base === 'esTeh');
      if (s.clock - this.guideT0 < 4) g = { target: 'tk' + c.id, text: 'Ini tiket pesanannya: Mi Rebus + Telur dan Es Teh. Tiket selalu muncul di sini.' };
      else if (!mi.done) {
        if (bi >= 0) g = { target: 'bowl' + bi, text: 'Mi siap! Ketuk mangkuknya untuk menyajikan.' };
        else if (pi < 0) g = { target: 'bMi', text: 'Ketuk Mi Gurih untuk mulai merebus mi.' };
        else if (!k.pots[pi].telur) g = { target: 'bTelur', text: 'Pesanannya pakai telur. Ketuk Telur saat mi direbus.' };
        else if (gi < 0 && !dr.done) g = { target: 'dTeh', text: 'Sambil menunggu, ketuk Es Teh supaya minumannya dituang.' };
        else if (G.potState(k.pots[pi]) === 'mentah') g = { target: 'pot' + pi, text: 'Tunggu sampai lingkaran di atas panci jadi hijau…' };
        else if (r.stylePot == null) g = { target: 'pot' + pi, text: 'Hijau = matang! Ketuk pancinya.' };
        else g = { target: 'stylerebus', text: 'Pesanannya Mi Rebus. Ketuk Mi Rebus.' };
      } else if (!dr.done) {
        if (gi < 0) g = { target: 'dTeh', text: 'Sekarang ketuk Es Teh.' };
        else if (k.glasses[gi].t < D.COOK.pour) g = { target: 'glass' + gi, text: 'Es teh sedang dituang…' };
        else g = { target: 'glass' + gi, text: 'Ketuk gelas es teh untuk menyajikan.' };
      }
      if (mi.done && dr.done) { G.endGuide(s, false); r.guide = null; return; }
    }
    r.guide = g;
  }
  tutorialTick() {
    const s = this.s; if (!this.tut || s.day !== 1 || s.phase !== 'buka' || (s.guide && s.guide.active)) return;
    const T = this.tut; const k = s.kitchen;
    const tip = (id, text, dur = 3.6) => { if (T.shown[id]) return; const now = performance.now(); if (this.tipAt && now - this.tipAt < 4200) return; this.tipAt = now; T.shown[id] = true; this.ui.toast(text, '', dur); };
    const waiting = s.customers.filter(c => c.st === 'order');
    if ((s.babak || 1) >= 3) { // tips warkop 24 jam
      if (s.minute > 700 && !G.pegawai(s).length) tip('b3a', '👥 Hari ini panjang, sampai jam 5 pagi. Rekrut pegawai di ⚙ Kelola → Upgrade.', 4.2);
      if (s.minute > 1322) tip('b3b', '🌙 Lewat jam 10 malam, pembelinya lain: perawat, satpam, dan sopir truk. Kafe Senja sudah tutup!', 4.4);
      return;
    }
    if ((s.babak || 1) >= 2) { // tips dapur kios
      const nd = waiting.flatMap(c => c.order.filter(o => !o.done).map(o => o.k));
      if (nd.some(x => x.startsWith('nt:'))) tip('kNt', '🍳 <b>Nasi Telur</b>: ketuk tombolnya, angkat telur dadar saat lingkaran hijau. Pesan pedas? Tambah <b>Sambal</b>.', 4.2);
      if (nd.some(x => x.startsWith('rb:'))) tip('kRb', '🍞 <b>Roti Bakar</b>: ketuk Roti, <b>balik</b> saat muncul "Balik!", lalu beri topping <b>Cokelat</b> atau <b>Keju</b>.', 4.4);
      if (k.grill.some(r => r && G.rotiState(r) === 'balik')) tip('kFlip', '🔄 Sisi bawah sudah kecokelatan. Ketuk rotinya untuk membalik sebelum gosong!', 3.6);
      if (nd.some(x => x.startsWith('ec'))) tip('kEc', '🍧 <b>Es Campur</b>: ketuk tombolnya, tunggu es diserut, lalu tambah <b>Sirup</b> dan sajikan.', 4.2);
      return;
    }
    if (waiting.length) tip('order', '👀 Pembeli pertama! Lihat gelembung pesanannya. Ketuk gelembung untuk nama menunya.', 4);
    const needs = waiting.flatMap(c => c.order.filter(o => !o.done).map(o => o.k));
    if (needs.some(x => x.startsWith('mi:')) && T.shown.order) tip('mi', '🍜 Ketuk <b>Mi Gurih</b> untuk merebus. Pesan telur? Ketuk <b>Telur</b> saat mi direbus.');
    if (k.pots.some(p => p && G.potState(p) === 'pas')) tip('pas', '✅ Lingkaran hijau = matang! Ketuk panci lalu pilih jenis mi.');
    if (k.bowls.some(Boolean)) tip('bowl', '👆 Ketuk mangkuk untuk menyajikan. Pesan pedas? Tambah <b>Cabai</b> dulu.');
    if (needs.some(x => x.startsWith('gr:')) && T.shown.order) tip('wok', '🍤 Ketuk <b>Bakwan/Tempe/Pisang</b>, angkat dari wajan saat berkilau.');
    if (k.rack.length) tip('rack', '🧺 Gorengan di rak: ketuk untuk menyajikan. Lama-lama dingin!');
    if (needs.some(x => x.startsWith('dr:')) && T.shown.order) tip('bar', '☕ Ketuk jenis minuman, tunggu dituang, lalu ketuk gelasnya.');
    if (s.minute > 545) tip('sepi', '😌 Siang sepi. Waktunya cek ⚙ Kelola: atur harga atau lihat upgrade.', 4);
  }

  // ---------- Efek dari logika ----------
  drainFx() {
    const s = this.s;
    while (G.fx.length) {
      const e = G.fx.shift();
      if (this.slot === 'rekam' && (e.t === 'nope' || e.t === 'mission' || e.t === 'toast' || e.t === 'recipe')) continue;   // layar rekam tetap bersih
      this.r.handleFx(s, e);
      switch (e.t) {
        case 'sfx': this.audio.play(e.n); break;
        case 'nope': this.audio.play('nope'); break;
        case 'pay': if (e.combo >= 2) { this.audio.play('combo', e.combo); this.vib([15, 30, 15]); } else this.vib(20); if (e.amount > 0) this.audio.play('kaching'); break;
        case 'review': this.ui.toast(`<b style="color:#17a398">OjekKu ${'★'.repeat(e.stars)}${'☆'.repeat(5 - e.stars)}</b><br>“${e.text}”`, 'review', 3.4); break;
        case 'mission': this.audio.play('fanfare'); break;
        case 'toast': this.ui.toast(e.text, 'good', 2.6); break;
        case 'shift': this.audio.play('page'); this.ui.toast(`🔄 Ganti shift: ${D.SHIFTS[e.sh].name}. ${e.nama.length ? 'Jaga: ' + e.nama.join(', ') : 'Kamu jaga sendiri'}`, '', 2.6); break;
        case 'gol': this.audio.play('gol'); this.vib([20, 40, 20, 40, 60]); this.ui.toast('⚽ GOL! Seisi warkop bersorak. Pembeli sabar lagi dan tip-nya naik!', 'good', 3); break;
        case 'cerita': this.audio.play('fanfare'); this.catatKoleksi(); this.ui.toast(`🧡 Cerita ${e.name} tamat! ${e.text}`, 'good', 4.4); track('cerita_tamat', { id: e.id }); break;
        case 'borOpen': this.ui.toast(`📦 Kotak borongan ${e.name} sudah di meja. Ketuk kotaknya untuk mengisi duluan.`, 'warn', 3.6); break;
        case 'borDone': this.ui.toast(`📦 ${e.name} beres! +Rp${G.fmt(e.pay)}`, 'good', 3); break;
        case 'borFail': this.ui.toast(`📦 ${e.name} gagal. Pelanggan kecewa.`, 'warn', 3); break;
        case 'recipe': this.ui.toast(`📖 Resep baru: ${D.RECIPES[e.id].name}!`, 'good', 3); break;
        case 'gasHabis': if (!this.gasWarned) { this.gasWarned = true; this.ui.toast('🔥 Gas habis! Ketuk tabung gas untuk beli.', 'warn', 3.5); setTimeout(() => this.gasWarned = false, 8000); } break;
        case 'egg': this.audio.play('fanfare'); this.vib([20, 40, 20]); this.ui.toast(`🐈 Pak RT terbangun dan berbisik: <b>${e.code}</b><br><small>Ketik di ⚙ Kelola → Resep → kotak kode.</small>`, 'good', 6); track('easter_egg_found', { code: e.code, first: !!e.first, day: s.day }); break;
        case 'cat': this.ui.toast('🐈 Pak RT si kucing oranye mampir. Kasih gorengan?', '', 3); this.audio.play('meow'); break;
        case 'closing': if (G.is24(s)) { this.audio.play('kokok'); this.ui.toast('🌅 Jam 5 pagi. Layani yang tersisa, lalu tutup buku.', '', 3); } else this.ui.toast('🌙 Jam 10 malam. Layani yang tersisa, lalu tutup.', '', 3); break;
        case 'dayEnd': { if (this.slot === 'tantangan') this.finishChallenge(); this.save(); this.catatKoleksi(); setTimeout(() => this.ui.showSummary(), 600); this.audio.play('bell'); const L = s.lastSummary; track('day_complete', { day: L.day, babak: s.babak || 1, mode: s.mode || 'utama', stars: L.stars, saldo: Math.round(L.saldo), profit: L.profit, served: L.served, angry: L.angry }); break; }
        case 'guideEnd': track(e.skipped ? 'tutorial_skip' : 'tutorial_complete', {}); if (!e.skipped) this.ui.toast('🎉 Mantap! Kamu sudah bisa. Sekarang warung dibuka penuh, pembeli mulai berdatangan.', 'good', 4); break;
        case 'arrive': this.audio.play('arrive'); break;
        case 'ojekOffer': this.vib(30); break;
        case 'mystery': this.audio.play(e.good ? 'fanfare' : 'fail'); break;
        case 'helper': break;
      }
    }
  }

  loop(now) {
    if (window.__freeze) { this.last = now; requestAnimationFrame((t) => this.loop(t)); return; }
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const s = this.s;
    if (s) {
      const running = (s.phase === 'buka' || s.phase === 'tutup') && !this.ui.paused() && !this.rekamHold;
      if (running) {
        this.perfWatch(now);
        G.update(s, dt);
        if (this.slot === 'rekam') this.rekamTick(dt);
        this.guideTick();
        this.tutorialTick();
        this.saveT = (this.saveT || 0) + dt; if (this.saveT > 3) { this.saveT = 0; this.save(); }
      }
      this.drainFx();
      this.frame = (this.frame || 0) + 1;
      const covered = this.ui.paused();
      if (!!this.r.b2 !== ((s.babak || 1) >= 2)) { this.r.setBabak(s.babak || 1); this.layout(); }
      if (!covered || this.frame % 4 === 0) this.r.draw(s, running ? dt : dt * (covered ? 1.4 : 0.35));
      this.ui.hud(dt);
      const k = s.kitchen;
      const open = s.phase === 'buka' || s.phase === 'tutup';
      const ph = s.phase === 'buka' ? G.currentPhase(s) : null;
      const mood = ph && D.isLarut(ph.id) ? 'larut' : (s.phase === 'tutup' || s.phase === 'ringkas' || (ph && ph.id === 'malam')) ? 'malam' : (ph && ph.rush) ? 'ramai' : 'pagi';
      this.audio.tick(dt, {
        wok: running ? k.wok.filter(Boolean).length + (k.teflon || []).filter(Boolean).length + ((k.grill || []).some(Boolean) ? 1 : 0) : 0, pots: running ? k.pots.filter(Boolean).length : 0, open,
        rain: open ? (s.weather === 'hujan' ? 0.5 : s.weather === 'hujanDeras' ? 1 : 0) : 0,
        minute: open ? s.minute : 400, busy: Math.min(1, s.customers.length / 5), scene: open, musicOn: true, mood,
      });
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('load', () => {
  window.app = new App();
  if (location.search.includes('debug')) window.G = G;
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
});
// buka audio pada sentuhan pertama (aturan peramban)
window.addEventListener('pointerdown', () => window.app?.audio.init(), { once: false, passive: true });
