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

const KEY = 'mampirdulu.save.v1';

class App {
  constructor() {
    this.cv = document.getElementById('game');
    this.audio = new Audio();
    this.s = null;
    this.r = new Renderer(this.cv, {
      act: (name, ...args) => this.act(name, ...args),
      nope: (msg) => { G.fx.push({ t: 'nope', msg }); },
      onAsk: (c) => { this.audio.play('page'); this.ui.askDialog(c); },
      onLima: (c) => { this.audio.play('page'); this.ui.limaDialog(c); },
      onCat: () => { const r = G.feedCat(this.s); if (!r.ok && r.msg) this.ui.toast('Pak RT minta gorengan dari rak', '', 2); },
      onCrate: () => { G.toggleBorSel(this.s); this.audio.play('tap'); this.ui.toast(this.s.borongan?.sel ? 'Makanan jadi masuk ke kotak borongan dulu' : 'Makanan jadi untuk pembeli dulu', '', 1.8); },
      onGas: () => this.ui.gasDialog(),
      onTV: () => { this.audio.play('page'); this.ui.showTV(); },
      onGuideSkip: () => { G.endGuide(this.s, true); },
      onLocked: () => this.ui.toast('Temukan resep rahasia di ⚙ Kelola → Resep', '', 2.2),
      saldoPos: () => this.ui.saldoPos(),
      coinHit: () => { this.audio.play('coin', this.s?.combo?.n || 0); this.ui.bumpMoney(); },
      vib: (ms) => this.vib(ms),
      thunder: () => this.audio.play('thunder'),
    });
    this.ui = new UI(this);
    window.addEventListener('resize', () => this.layout());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.save(); this.exitPoint(); } });
    window.addEventListener('pagehide', () => { this.save(); this.exitPoint(); });
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.installEvt = e; });
    initAnalytics();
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
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
    if (saved && saved.v === 1 && saved.phase !== 'tamat') {
      this.s = saved;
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
  }
  newGame() {
    const keep = this.s?.settings;
    this.s = G.newGame();
    if (keep) this.s.settings = keep;
    this.applyAudioSettings();
    this.s.lastPlayDate = new Date().toDateString();
    this.r.bgKey = '';
    this.save();
    track('game_start', {});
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
    this.ui.toast(`☀️ Warung buka! Hari ${this.s.day} · ${G.dateLabel(this.s.day)}${ev ? ' · ' + ev.name : ''}`, 'good', 2.6);
    if (this.s.day === 1) this.tutorialStart();
    track('day_start', { day: this.s.day });
    this.save();
  }
  nextDay() {
    G.nextDay(this.s);
    this.save();
    if (this.s.phase === 'tamat') this.ui.showEnd();
    else this.ui.showPasar();
  }

  act(name, ...args) {
    const s = this.s; if (!s || (s.phase !== 'buka' && s.phase !== 'tutup')) return;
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
    setLite(!!st.lite); this.r.lite = !!st.lite;
    this.audio.sound = st.sound !== false; this.audio.music = st.music !== false;
    this.audio.setVolumes({ music: st.musicVol ?? 0.6, sfx: st.sfxVol ?? 0.8, amb: st.ambVol ?? 0.6 });
  }
  vib(ms) { if (this.s?.settings?.vib === false) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

  save() {
    if (!this.s) return;
    try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch (e) { }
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
    const tip = (id, text, dur = 3.6) => { if (T.shown[id]) return; T.shown[id] = true; this.ui.toast(text, '', dur); };
    const waiting = s.customers.filter(c => c.st === 'order');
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
      this.r.handleFx(s, e);
      switch (e.t) {
        case 'sfx': this.audio.play(e.n); break;
        case 'nope': this.audio.play('nope'); break;
        case 'pay': if (e.combo >= 2) { this.audio.play('combo', e.combo); this.vib([15, 30, 15]); } else this.vib(20); if (e.amount > 0) this.audio.play('kaching'); break;
        case 'review': this.ui.toast(`<b style="color:#17a398">OjekKu ${'★'.repeat(e.stars)}${'☆'.repeat(5 - e.stars)}</b><br>“${e.text}”`, 'review', 3.4); break;
        case 'mission': this.audio.play('fanfare'); break;
        case 'toast': this.ui.toast(e.text, 'good', 2.6); break;
        case 'borOpen': this.ui.toast(`📦 Kotak borongan ${e.name} sudah di meja. Ketuk kotaknya untuk mengisi duluan.`, 'warn', 3.6); break;
        case 'borDone': this.ui.toast(`📦 ${e.name} beres! +Rp${G.fmt(e.pay)}`, 'good', 3); break;
        case 'borFail': this.ui.toast(`📦 ${e.name} gagal. Pelanggan kecewa.`, 'warn', 3); break;
        case 'recipe': this.ui.toast(`📖 Resep baru: ${D.RECIPES[e.id].name}!`, 'good', 3); break;
        case 'gasHabis': if (!this.gasWarned) { this.gasWarned = true; this.ui.toast('🔥 Gas habis! Ketuk tabung gas untuk beli.', 'warn', 3.5); setTimeout(() => this.gasWarned = false, 8000); } break;
        case 'cat': this.ui.toast('🐈 Pak RT si kucing oranye mampir. Kasih gorengan?', '', 3); this.audio.play('meow'); break;
        case 'closing': this.ui.toast('🌙 Jam 10 malam. Layani yang tersisa, lalu tutup.', '', 3); break;
        case 'dayEnd': { this.save(); setTimeout(() => this.ui.showSummary(), 600); this.audio.play('bell'); const L = s.lastSummary; track('day_complete', { day: L.day, saldo: Math.round(L.saldo), profit: L.profit, served: L.served, angry: L.angry }); break; }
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
      const running = (s.phase === 'buka' || s.phase === 'tutup') && !this.ui.paused();
      if (running) {
        G.update(s, dt);
        this.guideTick();
        this.tutorialTick();
        this.saveT = (this.saveT || 0) + dt; if (this.saveT > 3) { this.saveT = 0; this.save(); }
      }
      this.drainFx();
      this.frame = (this.frame || 0) + 1;
      const covered = this.ui.paused();
      if (!covered || this.frame % 4 === 0) this.r.draw(s, running ? dt : dt * (covered ? 1.4 : 0.35));
      this.ui.hud(dt);
      const k = s.kitchen;
      const open = s.phase === 'buka' || s.phase === 'tutup';
      const ph = s.phase === 'buka' ? G.currentPhase(s) : null;
      const mood = (s.phase === 'tutup' || s.phase === 'ringkas' || (ph && ph.id === 'malam')) ? 'malam' : (ph && ph.rush) ? 'ramai' : 'pagi';
      this.audio.tick(dt, {
        wok: running ? k.wok.filter(Boolean).length : 0, pots: running ? k.pots.filter(Boolean).length : 0, open,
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
