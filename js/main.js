// ============================================================
//  MAMPIR DULU! — PENGHUBUNG: loop, simpan otomatis, efek, suara
// ============================================================
import * as G from './game.js';
import * as D from './data.js';
import { Renderer } from './render.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';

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
      onLocked: () => this.ui.toast('Temukan resep rahasia di ⚙ Kelola → Resep', '', 2.2),
      saldoPos: () => this.ui.saldoPos(),
      coinHit: () => { this.audio.play('coin', this.s?.combo?.n || 0); this.ui.bumpMoney(); },
      vib: (ms) => this.vib(ms),
      thunder: () => this.audio.play('thunder'),
    });
    this.ui = new UI(this);
    window.addEventListener('resize', () => this.layout());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
    window.addEventListener('pagehide', () => this.save());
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

  applyAudioSettings() {
    const st = this.s.settings;
    this.audio.sound = st.sound !== false; this.audio.music = st.music !== false;
    this.audio.setVolumes({ music: st.musicVol ?? 0.6, sfx: st.sfxVol ?? 0.8, amb: st.ambVol ?? 0.6 });
  }
  vib(ms) { if (this.s?.settings?.vib === false) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

  save() {
    if (!this.s) return;
    try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch (e) { }
  }

  // ---------- Tutorial ringan hari 1 ----------
  tutorialStart() { this.tut = { step: 0, shown: {} }; }
  tutorialTick() {
    const s = this.s; if (!this.tut || s.day !== 1 || s.phase !== 'buka') return;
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
        case 'dayEnd': this.save(); setTimeout(() => this.ui.showSummary(), 600); this.audio.play('bell'); break;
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
        this.tutorialTick();
        this.saveT = (this.saveT || 0) + dt; if (this.saveT > 4) { this.saveT = 0; this.save(); }
      }
      this.drainFx();
      this.frame = (this.frame || 0) + 1;
      const covered = this.ui.paused();
      if (!covered || this.frame % 4 === 0) this.r.draw(s, running ? dt : dt * (covered ? 1.4 : 0.35));
      this.ui.hud(dt);
      const k = s.kitchen;
      const open = s.phase === 'buka' || s.phase === 'tutup';
      this.audio.tick(dt, {
        wok: running ? k.wok.filter(Boolean).length : 0, pots: running ? k.pots.filter(Boolean).length : 0, open,
        rain: open ? (s.weather === 'hujan' ? 0.5 : s.weather === 'hujanDeras' ? 1 : 0) : 0,
        minute: open ? s.minute : 400, busy: Math.min(1, s.customers.length / 5), scene: open, musicOn: true,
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
