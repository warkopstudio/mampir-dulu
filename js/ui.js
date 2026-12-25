// ============================================================
//  MAMPIR DULU! — ANTARMUKA (HUD, pasar subuh, panel kelola, ringkasan)
// ============================================================
import * as G from './game.js';
import * as D from './data.js';
import { track } from './analytics.js';
import { segarkanKode, STATUS as KODE_STATUS } from './kode-bersama.js';
import { Ekstra } from './ekstra.js';
import { iconURL, resolveLook, drawDish, drawIngredient, drawBowl, drawGlass, drawGorengan, drawCat, rr, drawPerson } from './art.js';

const $ = (sel, root = document) => root.querySelector(sel);
const rp = (n) => 'Rp' + G.fmt(n);
const WICON = { cerah: '☀️', panas: '🥵', mendung: '⛅', hujan: '🌧️', hujanDeras: '⛈️' };
const REC_LEVEL = { nasi: 12, roti: 10, cokelat: 8, buah: 8, sirup: 8, mi: 20, telur: 14, cabai: 12, tepung: 14, tempe: 12, pisang: 10, minyak: 40, kopi: 14, susu: 8, teh: 16, es: 12, gas: 60, keju: 0, kornet: 0, jahe: 0, aren: 0 };

export class UI {
  constructor(app) {
    this.app = app; this.titleId = 0; this.overlay = $('#overlay'); this.shownSaldo = null; this.modal = null; this.ojekEls = {};
    $('#bMisi').onclick = () => { app.audio.play('page'); this.showMisi(); };
    $('#bKelola').onclick = () => { app.audio.play('page'); this.showKelola('harga'); };
    $('#bJeda').onclick = () => { app.audio.play('page'); this.showPause(); };
  }
  get s() { return this.app.s; }
  // ---------------- Konfirmasi (di atas semua lapisan) ----------------
  confirmBox(text, sub, okLabel, onOk, onCancel) {
    const el = $('#confirm'); el.classList.remove('hidden');
    el.innerHTML = `<div class="cbox"><p>${text}</p>${sub ? `<p class="muted">${sub}</p>` : ''}<div class="row"><button class="big-btn ghost" data-c="no">Batal</button><button class="big-btn" data-c="ok">${okLabel}</button></div></div>`;
    this.confirmOpen = true;
    const close = () => { el.classList.add('hidden'); el.innerHTML = ''; this.confirmOpen = false; };
    this.confirmClose = () => { close(); onCancel && onCancel(); };
    el.querySelector('[data-c="no"]').onclick = () => { this.app.audio.play('tap'); this.confirmClose(); };
    el.querySelector('[data-c="ok"]').onclick = () => { this.app.audio.play('page'); close(); onOk(); };
    el.onclick = (e) => { if (e.target === el) this.confirmClose(); };
  }
  quitToMenu() {
    const s = this.s;
    if (s && s.replay) { this.app.discardReplay(); this.showTitle(true); return; }
    this.app.save(); this.app.exitPoint(); this.app.backToMain(); this.showTitle(true);
  }
  askQuitToMenu() {
    const s = this.s;
    this.confirmBox('Keluar ke menu utama?', s && s.replay ? 'Hasil ulang hari ini tidak dicatat.' : s && s.mode === 'tantangan' ? 'Tantangan hari ini belum selesai, skornya tidak dicatat.' : 'Progres tersimpan.', 'Keluar', () => this.quitToMenu());
  }
  askExitGame() { this.confirmBox('Keluar dari Mampir Dulu?', 'Progres tersimpan. Sampai jumpa besok!', 'Keluar', () => this.app.exitGame()); }
  backPressed() {
    if (this.app.slot === 'rekam') { this.app.audio.play('tap'); return this.app.endRekam(); }
    if (this.confirmOpen) return this.confirmClose();
    if (this.overlay.querySelector('.title-sheet')) return this.askExitGame();
    const x = this.modal && this.overlay.querySelector('.close'); if (x) { this.app.audio.play('tap'); return this.close(); } // tutup lembar kecil dulu (Kelola, Pengaturan, dll.)
    if (this.overlay.querySelector('.bye')) return;
    this.askQuitToMenu();
  }
  showBye() {
    const el = this.open(`<div class="bye" style="text-align:center"><div style="font-size:56px">👋🏪</div><h2>Sampai jumpa!</h2><p>Progres sudah tersimpan. Kamu bisa menutup tab atau aplikasi ini sekarang.</p><button class="big-btn green" data-a="back">Main Lagi</button></div>`, { cls: 'sheet card' });
    el.querySelector('[data-a="back"]').onclick = () => { try { history.pushState({ md: 'guard' }, ''); } catch (e) { } this.showTitle(true); };
  }
  paused() { return (!!this.modal && !this.modalClear) || !!this.confirmOpen; }

  // ---------------- HUD ----------------
  hud(dt) {
    const s = this.s; if (!s) return;
    const show = s.phase === 'buka' || s.phase === 'tutup';
    $('#hud').classList.toggle('hidden', !show);
    if (!show) { this.shownSaldo = s.saldo; return; }
    if (this.shownSaldo == null) this.shownSaldo = s.saldo;
    const diff = s.saldo - this.shownSaldo;
    if (Math.abs(diff) > 1) { this.shownSaldo += diff * Math.min(1, dt * 6) + Math.sign(diff) * 20; if (Math.sign(s.saldo - this.shownSaldo) !== Math.sign(diff)) this.shownSaldo = s.saldo; }
    else this.shownSaldo = s.saldo;
    const GL = G.goal(s);
    set('#hDay', s.mode === 'tantangan' ? '🏆 Tantangan' : s.replay ? `Ulang Hari ${s.day}` : s.mode === 'bebas' ? `Hari ${s.day} · Bebas` : `Hari ${s.day}/${GL.days}`);
    set('#hDate', `${G.dateLabel(s.day)} · ${G.isTanggalTua(s.day) ? 'tanggal tua' : 'tanggal muda'}`);
    set('#hClock', G.clockLabel(s.minute));
    const ph = G.currentPhase(s);
    set('#hPhase', s.phase === 'tutup' ? 'Tutup' : ph ? ph.name : '');
    const tS = rp(this.shownSaldo), kelas = tS.length > 11 ? 'jt2' : tS.length > 9 ? 'jt' : ''; set('#hSaldo', tS); if (this.kelasSaldo !== kelas) { this.kelasSaldo = kelas; $('#hSaldo').className = kelas; }
    $('#hGoal').style.width = Math.max(2, Math.min(100, s.saldo / GL.target * 100)) + '%';
    set('#hWeather', `${WICON[s.weather]} ${D.WEATHER[s.weather].name}`);
    set('#hPop', `🔥 ${Math.round(s.pop)}`);
    const r = $('#hRating'); r.classList.toggle('hidden', !s.ojek.unlocked); set('#hRating', `OjekKu ★${s.rating.avg.toFixed(1)}`);
    const done = s.missions.filter(m => m.done).length; set('#hMisi', `${done}/${s.missions.length}`);
    this.ojekCards();
  }
  bumpMoney() { const el = $('#hMoney'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  saldoPos() {
    const el = $('#hSaldo'); const cv = this.app.cv; if (!el) return null;
    const a = el.getBoundingClientRect(), b = cv.getBoundingClientRect();
    if (!a.width) return null;
    return { x: (a.left + 12 - b.left) / b.width * this.app.r.CW, y: (a.top + a.height / 2 - b.top) / b.height * this.app.r.H };
  }

  ojekCards() {
    const s = this.s; const stack = $('#ojekStack');
    const ids = new Set(s.ojek.offers.map(o => o.id));
    for (const id in this.ojekEls) if (!ids.has(+id)) { this.ojekEls[id].remove(); delete this.ojekEls[id]; }
    for (const o of s.ojek.offers) {
      let el = this.ojekEls[o.id];
      if (!el) {
        el = document.createElement('div'); el.className = 'ojek-card';
        const total = o.order.reduce((a, k) => a + G.dishPrice(s, k), 0);
        el.innerHTML = `<header><span>🛵 OjekKu · ${o.name}</span><span>${rp(Math.round(total * (1 - D.OJEK.commission)))}</span></header>
          <div class="items">${o.order.map(k => `<img src="${iconURL('dish', k, 60)}" alt="">`).join('')}</div>
          <div class="meta">${o.order.map(k => G.dishName(k)).join(', ')}</div>
          <div class="acts"><button class="dec">Tolak</button><button class="acc">Terima</button></div><div class="timer"></div>`;
        el.querySelector('.acc').onclick = () => { const r = G.acceptOjek(s, o.id, true); if (!r.ok) this.toast(r.msg, 'warn'); };
        el.querySelector('.dec').onclick = () => G.acceptOjek(s, o.id, false);
        stack.appendChild(el); this.ojekEls[o.id] = el;
      }
      el.querySelector('.timer').style.width = Math.max(0, 100 - o.t / D.OJEK.acceptTime * 100) + '%';
    }
  }

  toast(text, kind = '', dur = 2.6) {
    const el = document.createElement('div'); el.className = 'toast ' + kind; el.style.setProperty('--d', dur + 's');
    el.innerHTML = text; $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), dur * 1000 + 500);
    const all = $('#toasts').children; if (all.length > 3) all[0].remove();
  }

  // ---------------- Modal dasar ----------------
  open(html, { cls = 'sheet', clear = false, onClose, keep } = {}) {
    this.overlay.className = clear ? 'clear' : '';
    this.overlay.innerHTML = `<div class="${cls}">${html}</div>`;
    this.modal = true; this.modalClear = clear; this.onClose = onClose;
    this.overlay.scrollTop = 0;
    // ruang bawah mengikuti tinggi tombol yang menempel, supaya isi terakhir selalu bisa digulir sampai terlihat
    const kaki = this.overlay.querySelector('.footer'); if (kaki && kaki.offsetHeight > 80) this.overlay.firstElementChild.style.paddingBottom = kaki.offsetHeight + 12 + 'px';
    const c = this.overlay.querySelector('.close'); if (c) c.onclick = () => this.close();
    return this.overlay.firstElementChild;
  }
  close() {
    this.overlay.className = 'hidden'; this.overlay.innerHTML = ''; this.modal = null; this.modalClear = false;
    const cb = this.onClose; this.onClose = null; cb && cb();
  }

  // ---------------- Judul & intro ----------------
  showTitle(hasSave) {
    const s = this.s, bi = this.app.bebasInfo(), hasRec = Object.keys(s.records?.days || {}).length > 0;
    const icons = [
      bi.unlocked && ['bebas', '🌙', 'Bebas'], hasRec && ['rec', '⭐', 'Catatan'],
      ['how', '📖', 'Cara Main'], ['set', '⚙️', 'Pengaturan'], ['follow', '📺', 'Ikuti Kami'], ['exit', '🚪', 'Keluar'],
    ].filter(Boolean);
    const el = this.open(`<div class="title-wrap"><canvas id="titleArt"></canvas>
      <div class="title-ui">
        <div class="logo">Mampir<br>Dulu!<small>SIMULATOR WARKOP</small></div>
        <div class="title-bottom">
          <div class="title-btns">
            ${hasSave ? `<button class="big-btn green pulse" data-a="cont">▶ ${this.contLabel()}</button>` : `<button class="big-btn green pulse" data-a="new">▶ Mulai</button>`}
            <button class="big-btn teal" data-a="ch">🏆 Tantangan Harian${this.app.runtunInfo().n ? ` <small class="api">🔥${this.app.runtunInfo().n}</small>` : ''}</button>
          </div>
          <div class="title-icons">${icons.map(([a, e, l]) => `<button class="ticon" data-a="${a}" aria-label="${l}"><i>${e}</i><span>${l}</span></button>`).join('')}</div>
          ${D.CONFIG.links.laman ? `<a class="laman" data-promo="laman" href="${D.CONFIG.links.laman}" target="_blank" rel="noopener">littlefindsbylia.my.id</a>` : ''}
          <div class="ver">created by : @littlefindsbylia</div>
        </div>
      </div></div>`, { cls: 'title-sheet', clear: false });
    this.titleAnim(el.querySelector('#titleArt')); this.bindPromo(el, 'title');
    const on = (a, f) => { const b = el.querySelector(`[data-a="${a}"]`); if (b) b.onclick = () => { this.app.audio.init(); this.app.audio.play('page'); f(); }; };
    on('new', () => { this.app.newGame(); this.showIntro(); });
    on('cont', () => this.app.resume());
    on('ch', () => this.showChallenge(null, () => this.showTitle(hasSave)));
    on('bebas', () => this.showBebas());
    on('rec', () => this.showRecords(() => this.showTitle(hasSave)));
    on('how', () => this.showHowTo(() => this.showTitle(hasSave)));
    on('set', () => this.showSettings(() => this.showTitle(hasSave)));
    on('follow', () => this.showFollow(() => this.showTitle(hasSave)));
    on('exit', () => this.askExitGame());
  }
  contLabel() {
    const s = this.s;
    if (s.phase === 'tamat' && s.ended === 'menang' && D.BABAKS[(s.babak || 1) + 1]) return `Lanjut ke Babak ${(s.babak || 1) + 1}`;
    if (s.phase === 'tamat') return 'Lihat Akhir Babak';
    return `Lanjutkan · Babak ${s.babak || 1} · Hari ${s.day}`;
  }
  // ---------------- Catatan hari: bintang, rekor, ulang hari ----------------
  showRecords(back, tab = 'hari') {
    const s = this.s, R = s.records || { days: {} };
    const star = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
    const babs = Object.keys(D.BABAKS).map(Number).filter(b => Object.keys(R.days).some(k => k.startsWith(b + '-')));
    const H = this.app.slot === 'tantangan' ? null : this.koleksiHitung();
    const el = this.open(`<button class="close">✕</button><h2>⭐ Catatan</h2>
      <div class="tabs"><button data-t="hari" class="${tab === 'hari' ? 'on' : ''}">⭐ Hari</button><button data-t="koleksi" class="${tab === 'koleksi' ? 'on' : ''}">📚 Koleksi${H ? ` ${H.ada}/${H.total}` : ''}</button></div>
      <div id="rKol" class="${tab === 'koleksi' ? '' : 'hidden'}"></div><div id="rHari" class="${tab === 'hari' ? '' : 'hidden'}">
      <p class="muted">Bintang: untung capai target harian, tak ada pembeli kabur, semua misi beres. Ulangi hari yang sudah lewat untuk memperbaiki bintangnya. Saldo permainan utama tidak berubah.</p>
      <div class="box"><div class="stat"><span>Untung harian terbaik</span><b>${rp(R.bestProfit || 0)}</b></div><div class="stat"><span>Pembeli terbanyak sehari</span><b>${R.bestServed || 0}</b></div><div class="stat"><span>Combo terbaik</span><b>x${s.totals.bestCombo}</b></div></div>
      ${babs.map(b => `<h3>Babak ${b}: ${D.BABAKS[b].name}</h3><div class="rec-grid">${Array.from({ length: D.BABAKS[b].days }, (_, i) => i + 1).map(d => { const r = R.days[`${b}-${d}`]; if (!r) return `<div class="rec-day off"><b>H${d}</b><span>-</span></div>`;
        const can = this.app.hasSnap(b, d); return `<button class="rec-day ${r.stars === 3 ? 'gold' : ''}" data-b="${b}" data-d="${d}" ${can ? '' : 'disabled'}><b>H${d}</b><span>${star(r.stars)}</span><small>${can ? 'Ulangi' : ''}</small></button>`; }).join('')}</div>`).join('')}</div>`, { cls: 'sheet card', onClose: back });
    if (tab === 'koleksi') this.koleksiTab($('#rKol', el));
    el.querySelectorAll('.tabs [data-t]').forEach(b => b.onclick = () => { this.app.audio.play('page'); el.querySelectorAll('.tabs [data-t]').forEach(x => x.classList.toggle('on', x === b)); const kol = b.dataset.t === 'koleksi'; $('#rKol', el).classList.toggle('hidden', !kol); $('#rHari', el).classList.toggle('hidden', kol); if (kol) this.koleksiTab($('#rKol', el)); });
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      if (!confirm(`Ulangi Babak ${b.dataset.b} hari ${b.dataset.d}? Permainan utama tetap aman, hanya bintang & rekor yang dicatat.`)) return;
      this.onClose = null; this.app.startReplay(+b.dataset.b, +b.dataset.d);
    });
  }
  showBebas() {
    const info = this.app.bebasInfo(), sv = info.save;
    const el = this.open(`<button class="close">✕</button><div style="text-align:center"><div style="font-size:48px">🌙</div><h2>Mode Bebas</h2>
      <p>Warung terus buka tanpa batas hari dan tanpa target. Cocok untuk santai, mengejar rekor, atau mencoba strategi sambil menunggu babak berikutnya.</p></div>
      ${sv ? `<button class="big-btn green" data-a="cont" style="width:100%">▶ Lanjutkan · ${D.BABAKS[sv.babak || 1].name} · Hari ${sv.day}</button>` : ''}
      <button class="big-btn ${sv ? 'ghost' : 'green'}" data-a="new" style="width:100%;margin-top:8px">${sv ? 'Mulai ulang Mode Bebas' : '▶ Mulai Mode Bebas'}</button>
      <p class="muted" style="margin-top:8px">Mode Bebas punya simpanan sendiri, terpisah dari permainan utama.</p>`, { cls: 'sheet card', onClose: () => this.showTitle(true) });
    const c = el.querySelector('[data-a="cont"]'); if (c) c.onclick = () => { this.onClose = null; this.app.startBebas(false); };
    el.querySelector('[data-a="new"]').onclick = () => { if (sv && !confirm('Mulai ulang Mode Bebas? Simpanan Mode Bebas sekarang akan diganti.')) return; this.onClose = null; this.app.startBebas(true); };
  }
  // ---------------- Ikuti kami / TV / masukan ----------------
  linkBtn(key, label, cls) {
    const u = (D.CONFIG.links || {})[key]; if (!u) return '';
    return `<a class="big-btn ${cls}" data-promo="${key}" href="${u}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin-top:8px">${label}</a>`;
  }
  bindPromo(root, where) { root.querySelectorAll('[data-promo]').forEach(a => a.addEventListener('click', () => { track('promo_tap', { target: a.dataset.promo, where }); this.app.save(); })); }
  showFollow(back) {
    const el = this.open(`<button class="close">✕</button><h2>📺 Ikuti Kami</h2>
      <p>Pak RT si kucing oranye dan warga kos punya cerita sendiri: <b>Kos Tanggal Tua</b>. Cerita pendek tentang hidup hemat, utang ke warung, dan tanggal tua yang tak kunjung gajian.</p>
      ${this.linkBtn('laman', 'Buka laman kami<small class="sub">Game lain, komik, dan novel</small>', 'teal')}
      ${this.linkBtn('youtube', '▶ Tonton di YouTube', 'red')}
      ${this.linkBtn('instagram', '📷 Instagram', 'ghost')}
      ${this.linkBtn('tiktok', '🎵 TikTok', 'ghost')}
      ${this.traktirBox()}
      ${this.dmLine()}
      <p class="muted" style="margin-top:6px">Kode rahasia game kadang diselipkan di video. Ketik di Kelola → Resep.</p>`, { cls: 'sheet card', onClose: back });
    this.bindPromo(el, 'follow'); this.bindDM(el); this.bindTraktir(el, 'ikuti');
  }
  showTV() {
    const back = this.modal ? null : undefined;
    const el = this.open(`<button class="close">✕</button><div style="text-align:center"><div style="font-size:48px">📺🐈</div>
      <h2>Lagi tayang: Kos Tanggal Tua</h2><p>Pak RT lagi cerita soal warga kos yang utang di warung. Mau nonton episode lengkapnya?</p></div>
      ${this.linkBtn('youtube', '▶ Tonton di YouTube', 'red')}
      <button class="big-btn ghost" data-a="later" style="margin-top:8px;width:100%">Nanti saja, lanjut jualan</button>`, { cls: 'sheet card' });
    this.bindPromo(el, 'tv');
    el.querySelector('[data-a="later"]').onclick = () => this.close();
    track('promo_view', { where: 'tv' });
  }
  // ---------------- Jeda ----------------
  showPause() {
    const s = this.s;
    const el = this.open(`<h2>⏸ Jeda</h2><p class="muted">Hari ${s.day} · jam ${G.clockLabel(s.minute)} · progres tersimpan otomatis.</p>
      <button class="big-btn green" data-a="cont" style="width:100%">▶ Lanjutkan</button>
      <button class="big-btn ghost" data-a="set" style="width:100%;margin-top:8px">⚙ Pengaturan</button>
      <button class="big-btn ghost" data-a="quit" style="width:100%;margin-top:8px">${s.mode === 'tantangan' ? '🏠 Keluar dari Tantangan' : '💾 Simpan & Keluar ke Menu'}</button>`, { cls: 'sheet card' });
    el.querySelector('[data-a="cont"]').onclick = () => { this.close(); };
    el.querySelector('[data-a="set"]').onclick = () => this.showSettings(() => this.showPause());
    el.querySelector('[data-a="quit"]').onclick = () => this.askQuitToMenu();
  }
  // ---------------- Pasang di layar HP ----------------
  maybeInstallPrompt(after) {
    const st = this.s.settings;
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (st.installAsked || standalone || (!this.app.installEvt && !ios)) return after();
    st.installAsked = true; this.app.save();
    const el = this.open(`<div style="text-align:center"><div style="font-size:48px">📲</div><h2>Pasang di layar HP?</h2>
      <p>Biar besok tinggal ketuk ikonnya, tanpa buka browser. Bisa dimainkan meski sinyal lemah.</p>
      ${ios && !this.app.installEvt ? `<div class="box" style="text-align:left">Di iPhone: ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas) di Safari, lalu pilih <b>Tambahkan ke Layar Utama</b>.</div>` : `<button class="big-btn green" data-a="inst" style="width:100%">Pasang Sekarang</button>`}
      <button class="big-btn ghost" data-a="skip" style="width:100%;margin-top:8px">${ios && !this.app.installEvt ? 'Oke, lanjut' : 'Nanti saja'}</button></div>`, { cls: 'sheet card' });
    const i = el.querySelector('[data-a="inst"]');
    if (i) i.onclick = async () => { try { const e = this.app.installEvt; this.app.installEvt = null; e.prompt(); const r = await e.userChoice; track('install_prompt', { outcome: r && r.outcome }); } catch (err) { } after(); };
    el.querySelector('[data-a="skip"]').onclick = () => { track('install_prompt', { outcome: 'later' }); after(); };
  }
  titleAnim(cv) {
    const ctx = cv.getContext('2d'); const id = ++this.titleId;
    const t0 = performance.now();
    const frame = () => {
      if (id !== this.titleId || !cv.isConnected) return;
      const r = cv.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      const w = r.width, h = r.height, t = (performance.now() - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const blk = cv.parentElement?.querySelector('.title-bottom'), lg = cv.parentElement?.querySelector('.logo');
      const top = blk ? blk.getBoundingClientRect().top - r.top : h * 0.7, lb = lg ? lg.getBoundingClientRect().bottom - r.top : 0;
      const k = Math.max(1, Math.min(1.7, h / 720, w / 420));   // layar besar: adegan ikut membesar
      ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
      drawTitleArt(ctx, w / k, h / k, t, Math.max(lb + 120 * k, Math.min(h * 0.62, top - 96 * k)) / k);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  showHowTo(back) {
    const steps = [
      [iconURL('ing', 'mi', 90), '1. Belanja di Pasar Subuh', 'Tiap pagi beli bahan. Harga naik-turun. Es batu meleleh tiap malam, tempe & adonan basi dalam 2 hari.'],
      [ticketIcon(), '2. Baca tiket pesanan', 'Tiap pembeli dapat nomor (#1, #2…). Tiketnya muncul di rel atas dapur: nama menu lengkap & langkah yang sudah beres ✓.'],
      [iconURL('dish', 'mi:rebus:t1:c0:k0', 90), '3. Masak mi', 'Ketuk Mi Gurih → (Telur saat direbus) → tunggu lingkaran hijau → ketuk panci → pilih Goreng / Rebus / Nyemek → Cabai bila pedas.'],
      [iconURL('dish', 'gr:bakwan', 90), '4. Goreng gorengan', 'Ketuk adonan, angkat saat berkilau. Kelamaan = gosong. Di rak, gorengan pelan-pelan dingin.'],
      [iconURL('dish', 'dr:esTeh', 90), '5. Seduh minuman', 'Ketuk Kopi Hitam / Kopi Susu / Es Teh, tunggu dituang.'],
      [iconURL('dish', 'mi:goreng:t1:c1:k0', 90), '6. Sajikan', 'Ketuk makanan yang berbingkai hijau "Sajikan!". Bingkai merah artinya belum cocok dengan pesanan. Tekan lama untuk membuang. Layani cepat berturut-turut untuk combo & tip.'],
    ];
    this.open(`<button class="close">✕</button><h2>📖 Cara Main</h2>
      ${steps.map(([img, t, d]) => `<div class="how"><img src="${img}" alt=""><div><b>${t}</b><p>${d}</p></div></div>`).join('')}
      <div class="box"><b>Tujuan Babak ${this.s.babak || 1}:</b> kumpulkan <b>${rp(D.BABAKS[this.s.babak || 1].target)}</b> dalam <b>${D.BABAKS[this.s.babak || 1].days} hari</b> untuk ${D.BABAKS[this.s.babak || 1].goalText}. Hari-hari awal sengaja pelan; makin lama makin ramai.</div>`, { cls: 'sheet card', onClose: back });
  }
  settingsHTML() {
    const st = this.s.settings;
    const v = (k, d) => Math.round((st[k] ?? d) * 100);
    return `<div class="slider"><span>🎵 Musik</span><input type="range" min="0" max="100" data-v="musicVol" value="${st.music === false ? 0 : v('musicVol', 0.6)}"></div>
      <div class="slider"><span>🔊 Efek suara</span><input type="range" min="0" max="100" data-v="sfxVol" value="${v('sfxVol', 0.8)}"></div>
      <div class="slider"><span>🌧️ Suasana</span><input type="range" min="0" max="100" data-v="ambVol" value="${v('ambVol', 0.6)}"></div>
      <div class="switch"><span>📳 Getar</span><input type="checkbox" id="sVib" ${st.vib !== false ? 'checked' : ''}></div>
      <div class="switch"><span>🪶 Mode ringan <small style="display:block;font-weight:600;opacity:.7">Kurangi uap, partikel & animasi latar untuk HP lama</small></span><input type="checkbox" id="sLite" ${st.lite ? 'checked' : ''}></div>
      ${this.app.slot === 'main' ? `<div class="switch"><span>🏷️ Nama warkop <small style="display:block;font-weight:600;opacity:.7">${esc(this.s.warkopName || 'Mampir Dulu!')}</small></span><button class="chip btn" id="sName">Ganti</button></div>` : ''}
      ${this.app.slot === 'main' ? `<div class="switch"><span>💾 Cadangan simpanan <small style="display:block;font-weight:600;opacity:.7">Pindahkan permainan ke HP lain</small></span><button class="chip btn" id="sCad">Buka</button></div>` : ''}
      ${this.app.slot === 'main' && lsHas() ? `<button class="big-btn ghost" id="sNew" style="width:100%;margin-top:10px">🔄 Mulai Baru dari Awal</button>` : ''}
      <button class="rekam-link" id="sRekam">🎬 Mode Rekam</button>`;
  }
  bindSettings(root) {
    const st = this.s.settings;
    root.querySelectorAll('[data-v]').forEach(inp => inp.oninput = () => {
      st[inp.dataset.v] = +inp.value / 100; st.sound = true; if (inp.dataset.v === 'musicVol') st.music = +inp.value > 0;
      this.app.applyAudioSettings(); this.app.save();
      if (inp.dataset.v !== 'musicVol') this.app.audio.play(inp.dataset.v === 'sfxVol' ? 'coin' : 'tap');
    });
    const vb = root.querySelector('#sVib'); if (vb) vb.onchange = (e) => { st.vib = e.target.checked; this.app.save(); };
    const nm = root.querySelector('#sName'); if (nm) nm.onclick = () => { const back = this.onClose; this.onClose = null; this.askName(() => { this.showSettings(back); }, true, true); };
    const cd = root.querySelector('#sCad'); if (cd) cd.onclick = () => { this.app.audio.play('page'); const back = this.onClose; this.onClose = null; this.showSimpanan(() => this.showSettings(back)); };
    const nw = root.querySelector('#sNew'); if (nw) nw.onclick = () => this.confirmBox('Mulai dari awal?', 'Progres permainan utama sekarang akan hilang dan tidak bisa dikembalikan.', 'Mulai Baru', () => { this.onClose = null; this.app.newGame(); this.showIntro(); });
    const rk = root.querySelector('#sRekam'); if (rk) rk.onclick = () => { this.app.audio.play('page'); const back = this.onClose; this.onClose = null; this.showRekam(() => this.showSettings(back)); };
    const lt = root.querySelector('#sLite'); if (lt) lt.onchange = (e) => { st.lite = e.target.checked; this.app.applyAudioSettings(); this.app.save(); track('lite_mode', { on: st.lite }); };
  }
  showSettings(back) {
    const el = this.open(`<button class="close">✕</button><h2>⚙ Pengaturan</h2>${this.settingsHTML()}`, { cls: 'sheet card', onClose: back });
    this.bindSettings(el);
  }
  showIntro() {
    this.app.audio.init();
    const slides = [
      ['🏠', 'Tanggal tua di kos', 'Uang tinggal Rp100.000. Daripada cuma bertahan, kamu nekat buka warkop kecil.'],
      ['🍜', 'Teras jadi warung', 'Ibu kos mengizinkan teras dipakai, asal setor Rp35.000 sehari. Mi, gorengan, kopi. Gas!'],
      ['🔑', 'Kios di ujung gang', `Kumpulkan <b>Rp1.000.000</b> dalam <b>14 hari</b> untuk menyewa kios di ujung gang. Kiosnya sudah kelihatan dari teras...`],
    ];
    let i = 0;
    const render = () => {
      const [e, t, p] = slides[i];
      const el = this.open(`<div class="slide"><div class="emo">${e}</div><h2>${t}</h2><p>${p}</p>
        <div class="dots">${slides.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
        <button class="big-btn" data-a="next">${i < slides.length - 1 ? 'Lanjut' : 'Ke Pasar Subuh!'}</button></div>`, { cls: 'sheet card' });
      el.querySelector('[data-a="next"]').onclick = () => { this.app.audio.play('page'); i++; if (i < slides.length) render(); else this.askName(() => this.showPasar(), false); };
    };
    render();
  }

  // ---------------- Pasar subuh ----------------
  showPasar() {
    const s = this.s;
    const runtun = this.app.ambilRuntun();
    const m = s.market;
    const muda = !G.isTanggalTua(s.day);
    const ev = s.event && D.EVENTS[s.event];
    const bor = s.borongan ? D.BORONGAN.find(b => b.id === s.borongan.id) : null;
    const notice = s.mode === 'bebas' ? null : D.BORONGAN.find(b => b.notice === s.day && (b.babak || 1) === (s.babak || 1) && !s.boronganDone[b.id]);
    const GL = G.goal(s), B = G.bab(s);
    const disc = G.vendorDisc(s);
    const tier = D.VENDOR.tiers.filter(t => s.vendor.pts >= t.pts).length;
    const buSri = { seed: 77, outfit: 'ibu', female: true, skin: 2, face: 0, hair: 'kerudung', kerudungCol: 1, clothCol: 3 };
    const list = Object.keys(D.INGREDIENTS).filter(k => G.bahanTetap(s, k) && !(D.INGREDIENTS[k].babak > (s.babak || 1)) && !(m.rare && m.rare.k === k));
    const rv = s.rival && s.rival.open && !s.rival.choice && !s.replay;
    const row = (k, rare) => {
      const ing = D.INGREDIENTS[k];
      const price = G.marketPrice(s, k), prev = m.prev ? m.prev[k] : null, now = m.prices[k];
      const ch = prev ? Math.round((now - prev) / prev * 100) : 0;
      const low = (s.inv[k] || 0) < (REC_LEVEL[k] || 0);
      return `<div class="mk ${rare ? 'rare' : ''}" data-k="${k}">
        <img src="${iconURL('ing', k, 80)}" alt="">
        <div><div class="nm">${ing.name}${rare ? ' ✨' : ''}</div>
          <div class="sub">${rp(price)} / ${ing.pack} ${ing.unit} ${ch ? `<span class="${ch > 0 ? 'up' : 'down'}">${ch > 0 ? '▲' : '▼'}${Math.abs(ch)}%</span>` : ''}</div>
          <div class="sub" style="${low ? 'color:#d32f2f' : ''}">Stok: ${Math.floor(s.inv[k] || 0)} ${ing.unit}${ing.spoil === 0 ? ' · meleleh malam ini' : ing.spoil ? ` · awet ${ing.spoil} hari` : ''}</div></div>
        <div class="qty"><button data-a="min">−</button><b>${m.bought[k] || 0}</b><button class="plus" data-a="plus">+</button></div></div>`;
    };
    const gift = this.app.pendingGift;
    const el = this.open(`
      <div class="row between"><div><h2>🌅 Pasar Subuh</h2><div class="muted">${s.replay ? `Ulang hari ${s.day} · ` : s.mode === 'bebas' ? `Mode Bebas · hari ${s.day} · ` : `Babak ${s.babak || 1} · hari ${s.day} dari ${GL.days} · `}${G.dateLabel(s.day)} · ${muda ? 'tanggal muda 💸' : 'tanggal tua 🪫'}</div></div>
      <div style="text-align:right"><div class="muted">Saldo</div><b style="font-size:18px" id="pSaldo">${rp(s.saldo)}</b></div></div>
      ${s.mode === 'bebas' ? '' : `<div class="kiosk-progress"><span style="width:${Math.min(100, s.saldo / GL.target * 100)}%"></span><em>${B.goalShort}: ${rp(s.saldo)} / ${rp(GL.target)}</em></div>`}
      ${rv ? `<div class="box rival"><b>☕ ${D.RIVAL.name} buka di seberang jalan!</b><p>Sebagian pembeli tergoda menyeberang. Pilih cara menghadapinya (sekali pilih, berlaku seterusnya):</p>
        <div class="rv-opt"><b>🧡 ${D.RIVAL.klasik.title}</b><p>${D.RIVAL.klasik.desc}</p><button class="sbtn green" data-rv="klasik">Pilih Klasik</button></div>
        <div class="rv-opt"><b>✨ ${D.RIVAL.kekinian.title}</b><p>${D.RIVAL.kekinian.desc}</p><button class="sbtn teal" data-rv="kekinian">Pilih Kekinian · ${rp(D.RIVAL.kekinian.cost)}</button></div></div>` : ''}
      ${s.rival && s.rival.choice ? `<div class="box"><b>☕ Strategi vs ${D.RIVAL.name}:</b> ${D.RIVAL[s.rival.choice].title}. Pembeli yang menyeberang sekitar ${Math.round(G.rivalPull(s) * 100)}% (turun bila harga bersahabat).</div>` : ''}
      ${runtun.map(t => `<div class="box gift"><b>🔥 Hari beruntun</b><p>${t}</p></div>`).join('')}
      ${this.jadwalRingkas()}
      ${gift ? `<div class="box gift"><b>🎁 Titipan</b><p>${D.DAILY_GIFT.text}</p></div>` : ''}
      ${(s.morningNews || []).map(t => `<div class="box">💬 ${t}</div>`).join('')}
      <div class="box"><div class="row between"><b>${WICON[s.weather]} Prakiraan: ${D.WEATHER[s.weather].name}</b><span class="muted">${weatherHint(s.weather)}</span></div></div>
      ${ev ? `<div class="box event"><b>📣 ${ev.name}</b><p>${ev.desc}</p></div>` : ''}
      ${bor ? `<div class="box bor"><b>📦 Hari ini: ${bor.name}</b><p>${bor.desc} Bayaran <b>${rp(bor.pay)}</b>. Kotak borongan muncul di meja mulai jam ${G.clockLabel(bor.open)}, batas jam ${G.clockLabel(bor.due)}. Gorengan untuk borongan boleh dingin.</p></div>` : ''}
      ${notice && !bor ? `<div class="box bor"><b>📦 Pesanan besok: ${notice.name}</b><p>${notice.from} memesan untuk besok. Belanja stok yang cukup!</p></div>` : ''}
      <div class="box news">📰 <b>Kabar pasar:</b> ${m.news}</div>
      <div class="box vendor"><img src="${iconURL('person', buSri, 120)}" alt=""><div><b>${D.VENDOR.name}</b> <span class="hearts">${'♥'.repeat(tier)}${'♡'.repeat(D.VENDOR.tiers.length - tier)}</span>
        <p style="margin:2px 0">"${m.rare ? D.VENDOR.rareLines[m.rare.k] : m.line}"</p><div class="muted">Diskon langganan: ${Math.round(disc * 100)}%</div></div></div>
      ${m.rare ? row(m.rare.k, true) : ''}
      ${list.map(k => row(k)).join('')}
      <p class="muted">Tips: es batu meleleh tiap malam, tempe & adonan basi dalam 2 hari. Belanja secukupnya, tapi jangan sampai pembeli pulang karena habis.</p>
      <div class="row" style="gap:6px"><button class="sbtn" data-a="kelola">⚙ Harga & Upgrade</button><button class="sbtn" data-a="resep">📖 Resep</button><button class="sbtn" data-a="misi">🎯 Misi hari ini</button></div>
      <div class="footer"><div class="row between" style="margin-bottom:6px;font-weight:800;font-size:13px"><span>Belanja hari ini: <b id="pTotal">${rp(s.preBelanja || 0)}</b></span><span id="pNext"></span></div>
      <button class="big-btn green" data-a="open">Buka Warung ☀️</button></div>`);
    if (gift) this.app.claimGift();
    el.querySelectorAll('.mk').forEach(r => {
      const k = r.dataset.k;
      r.querySelector('[data-a="plus"]').onclick = () => { const res = G.buy(s, k, 1); if (!res.ok) { this.toast(res.msg, 'warn'); this.app.audio.play('nope'); } else { this.app.audio.play('coin'); this.refreshPasar(el); } };
      r.querySelector('[data-a="min"]').onclick = () => { const res = G.unbuy(s, k); if (res.ok) { this.app.audio.play('tap'); this.refreshPasar(el); } };
    });
    el.querySelectorAll('[data-rv]').forEach(b => b.onclick = () => { const r = G.chooseRival(s, b.dataset.rv); if (!r.ok) { this.toast(r.msg || 'Belum bisa', 'warn'); this.app.audio.play('nope'); return; } track('rival_choice', { choice: b.dataset.rv }); this.app.save(); this.toast(`Strategi ${D.RIVAL[b.dataset.rv].title} dipilih!`, 'good'); this.showPasar(); });
    el.querySelector('[data-a="open"]').onclick = () => {
      if (s.inv.gas <= 0) { this.toast('Gas habis! Beli gas dulu.', 'warn'); return; }
      this.close(); this.app.openShop();
    };
    const jd = el.querySelector('[data-a="jadwal"]'); if (jd) jd.onclick = () => { this.app.audio.play('page'); this.showKelola('jadwal', () => this.showPasar()); };
    el.querySelector('[data-a="kelola"]').onclick = () => this.showKelola('upgrade', () => this.showPasar());
    el.querySelector('[data-a="resep"]').onclick = () => this.showKelola('resep', () => this.showPasar());
    el.querySelector('[data-a="misi"]').onclick = () => this.showMisi(() => this.showPasar());
    this.refreshPasar(el);
  }
  refreshPasar(el) {
    const s = this.s;
    el.querySelectorAll('.mk').forEach(r => { const k = r.dataset.k; r.querySelector('b').textContent = s.market.bought[k] || 0; const subs = r.querySelectorAll('.sub'); const ing = D.INGREDIENTS[k]; const low = (s.inv[k] || 0) < (REC_LEVEL[k] || 0); subs[1].textContent = `Stok: ${Math.floor(s.inv[k] || 0)} ${ing.unit}${ing.spoil === 0 ? ' · meleleh malam ini' : ing.spoil ? ` · awet ${ing.spoil} hari` : ''}`; subs[1].style.color = low ? '#d32f2f' : ''; });
    $('#pSaldo', el).textContent = rp(s.saldo);
    $('#pTotal', el).textContent = rp(s.preBelanja || 0);
    const nu = G.nextUpgrade(s);
    $('#pNext', el).innerHTML = nu ? `Upgrade: ${nu.name.split(' ')[0]} ${s.saldo >= nu.cost ? '✅' : `kurang ${rp(nu.cost - s.saldo)}`}` : '';
  }

  // ---------------- Misi ----------------
  showMisi(back) {
    const s = this.s;
    const el = this.open(`<button class="close">✕</button><h2>🎯 Misi Hari Ini</h2><p class="muted">Selesaikan untuk bonus uang & keramaian.</p>
      ${s.missions.map(m => `<div class="mission ${m.done ? 'done' : ''} ${m.failed ? 'failed' : ''}"><div class="ck">${m.done ? '✓' : m.failed ? '✕' : '•'}</div>
        <div style="flex:1">${m.text}<div class="bar"><span style="width:${Math.min(100, m.p / m.n * 100)}%"></span></div></div><b>+${rp(m.reward)}</b></div>`).join('')}
      <h3 style="margin-top:12px">Target besar</h3>
      ${s.mode === 'bebas' || s.replay ? '' : `<div class="kiosk-progress"><span style="width:${Math.min(100, s.saldo / G.goal(s).target * 100)}%"></span><em>${rp(s.saldo)} / ${rp(G.goal(s).target)} · sisa ${Math.max(0, G.goal(s).days - s.day + (s.phase === 'pasar' ? 1 : 0))} hari</em></div>`}`, { cls: 'sheet card', onClose: back });
  }

  // ---------------- Kelola ----------------
  showKelola(tab = 'harga', back) {
    const s = this.s;
    const tabs = [['harga', '💰 Harga'], ['upgrade', '🔧 Upgrade'], G.is24(s) && ['jadwal', '👥 Jadwal'], ['resep', '📖 Resep'], ['utang', '📒 Utang'], ['stok', '📦 Stok'], ['lain', '⚙ Lainnya']].filter(Boolean);
    const el = this.open(`<button class="close">✕</button><h2>Kelola Warung</h2><p class="muted">${s.phase === 'buka' ? 'Waktu berhenti selama panel ini terbuka.' : ''}</p>
      <div class="tabs">${tabs.map(([id, l]) => `<button data-t="${id}" class="${id === tab ? 'on' : ''}">${l}</button>`).join('')}</div><div id="kBody"></div>`, { onClose: back });
    el.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { this.app.audio.play('page'); el.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b)); this.kelolaTab(b.dataset.t, $('#kBody', el)); });
    this.kelolaTab(tab, $('#kBody', el));
  }
  kelolaTab(tab, body) {
    const s = this.s;
    if (tab === 'jadwal') this.jadwalTab(body);
    else if (tab === 'harga') {
      const items = [...Object.keys(D.MENU).filter(k => !(D.MENU[k].babak > (s.babak || 1))), ...Object.keys(D.RECIPES).filter(k => s.recipes[k])];
      const costOf = (k) => {
        const mp = (i) => s.market.prices[i] / D.INGREDIENTS[i].pack;
        const m = { miGoreng: mp('mi'), miRebus: mp('mi'), miNyemek: mp('mi'), telur: mp('telur'), gorengan: mp('tepung') + mp('minyak'), kopiHitam: mp('kopi'), kopiSusu: mp('kopi') + mp('susu'), esTeh: mp('teh') + mp('es'),
          nasiTelur: mp('nasi') + mp('telur') + mp('minyak') * 0.5, rotiCoklat: mp('roti') + mp('cokelat'), rotiKeju: mp('roti') + mp('keju'), esCampur: mp('es') + mp('buah') + mp('sirup'),
          rotiDuo: mp('roti') + mp('cokelat') + mp('keju'), esSenja: mp('es') + mp('buah') + mp('sirup') + mp('susu'), miSetan: mp('mi') + mp('telur') + mp('cabai') * 2, miKornet: mp('mi') + mp('telur') + mp('kornet'), bakwanKeju: mp('tepung') + mp('keju') + mp('minyak'), kopiJahe: mp('kopi') + mp('jahe'), kopiAren: mp('kopi') + mp('susu') + mp('aren'), tehTarik: mp('teh') + mp('es') + mp('susu'),
          nasiKornet: mp('nasi') + mp('telur') + mp('minyak') * 0.5 + mp('kornet'), kopiSubuh: mp('kopi') + mp('susu') + mp('jahe') };
        return m[k] || 0;
      };
      body.innerHTML = `<p class="muted">Harga lebih mahal dari wajar = pembeli lebih sedikit. Lebih murah = warung makin ramai, tapi untung tipis. Pembeli kantoran tidak terlalu peduli harga.</p>
        ${items.map(k => { const def = D.MENU[k] || D.RECIPES[k]; const icon = D.MENU[k] ? (def.station === 'nt' ? iconURL('dish', 'nt:c0', 68) : def.station === 'rb' ? iconURL('dish', k === 'rotiKeju' ? 'rb:keju' : 'rb:coklat', 68) : def.station === 'ec' ? iconURL('dish', 'ec', 68) : def.station === 'mi' ? (k === 'telur' ? iconURL('ing', 'telur', 68) : iconURL('dish', `mi:${k.replace('mi', '').toLowerCase()}:t0:c0:k0`, 68)) : def.station === 'wok' ? iconURL('dish', 'gr:bakwan', 68) : iconURL('dish', 'dr:' + k, 68)) : iconURL('dish', def.dish, 68);
          const min = def.min ?? Math.round(def.price * 0.4 / 500) * 500, max = def.max ?? def.price * 2.5;
          return `<div class="price-row" data-k="${k}"><img src="${icon}" alt=""><div><div class="lab"><span>${def.name}</span><span class="v">${rp(s.prices[k])}</span></div>
          <input type="range" min="${min}" max="${max}" step="500" value="${s.prices[k]}"><div class="row between"><span class="muted">Wajar ${rp(def.ref)} · modal ±${rp(Math.round(costOf(k) / 100) * 100)}</span><span class="tag"></span></div></div></div>`; }).join('')}`;
      body.querySelectorAll('.price-row').forEach(r => {
        const k = r.dataset.k; const inp = r.querySelector('input'); const def = D.MENU[k] || D.RECIPES[k];
        const upd = () => { const v = s.prices[k]; r.querySelector('.v').textContent = rp(v); const ratio = v / def.ref; const t = r.querySelector('.tag'); t.className = 'tag ' + (ratio > 1.12 ? 'hi' : ratio < 0.9 ? 'lo' : 'ok'); t.textContent = ratio > 1.12 ? 'Mahal' : ratio < 0.9 ? 'Murah' : 'Wajar'; };
        inp.oninput = () => { G.setPrice(s, k, +inp.value); upd(); };
        upd();
      });
    } else if (tab === 'upgrade') {
      const GL = G.goal(s), B = G.bab(s);
      body.innerHTML = `<p class="muted">Upgrade langsung terlihat di warung. ${s.mode === 'bebas' ? 'Mode Bebas: tanpa target, kumpulkan sebanyak-banyaknya.' : `Target ${B.goalText}: ${rp(GL.target)}, jadi pilih yang paling cepat balik modal.`}</p>` + D.UPGRADES.filter(u => (u.babak || 1) <= (s.babak || 1)).sort((a, b) => (b.babak || 1) - (a.babak || 1)).map(u => {
        const own = s.upgrades[u.id], lock = !G.upgradeOpen(s, u) || (u.req && !s.upgrades[u.req]);
        return `<div class="upg ${own ? 'owned' : ''} ${lock ? 'locked' : ''}"><div><div class="nm">${u.name}</div><div class="ds">${G.is24(s) && D.STAFF[u.id] ? `Tugas: ${D.STAFF[u.id].job}. Gaji ${rp(D.STAFF[u.id].wage)} per shift, diatur di tab Jadwal.` : u.desc}${lock ? ` · <b>terbuka hari ${u.day}</b>` : ''}</div></div>
          ${own ? '<b>✓ Dimiliki</b>' : `<button class="sbtn ${s.saldo >= u.cost && !lock ? 'green' : ''}" data-u="${u.id}" ${lock ? 'disabled' : ''}>${rp(u.cost)}</button>`}</div>`;
      }).join('') + this.babakBerikut((s.babak || 1) + 1);
      body.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const r = G.buyUpgrade(s, b.dataset.u); if (!r.ok) { this.toast(r.msg, 'warn'); this.app.audio.play('nope'); } else { this.toast('Upgrade terpasang! ✨', 'good'); this.kelolaTab('upgrade', body); this.app.save(); } });
    } else if (tab === 'resep') this.resepTab(body);
    else if (tab === 'utang') {
      const tot = s.debts.reduce((a, d) => a + d.amount, 0);
      body.innerHTML = `<h3>📒 Buku Utang</h3><p class="muted">Tanggal muda, yang ngutang lebih sering bayar. Ada juga yang tiba-tiba pindah kos...</p>
        <div class="box"><div class="stat total"><span>Total piutang</span><span>${rp(tot)}</span></div></div>
        ${s.debts.length ? s.debts.map(d => `<div class="debt"><img src="${d.ktt ? iconURL('person', resolveLook({ look: d.look, ktt: d.ktt }), 80) : iconURL('person', d.look, 80)}" alt=""><div style="flex:1"><b>${d.name}</b><div class="muted">sejak hari ${d.day}</div></div><b>${rp(d.amount)}</b></div>`).join('') : '<p>Belum ada yang ngutang. Aman!</p>'}`;
    } else if (tab === 'stok') {
      const basics = Object.keys(D.INGREDIENTS).filter(k => (k === 'aren' ? false : G.bahanTetap(s, k)) && !(D.INGREDIENTS[k].babak > (s.babak || 1)));
      const inDay = s.phase === 'buka' || s.phase === 'tutup';
      body.innerHTML = `<h3>📦 Stok</h3>${inDay ? `<p class="muted">Kehabisan? Titip beli ke warung sebelah. Harganya <b>+25%</b> dari pasar.</p>` : '<p class="muted">Belanja utama dilakukan di pasar subuh.</p>'}
        ${basics.map(k => { const ing = D.INGREDIENTS[k]; const p = Math.round(s.market.prices[k] * 1.25 / 100) * 100;
          return `<div class="mk" data-k="${k}"><img src="${iconURL('ing', k, 80)}" alt=""><div><div class="nm">${ing.name}</div><div class="sub">Stok: ${Math.floor(s.inv[k])} ${ing.unit}</div></div>
          ${inDay ? `<button class="sbtn" data-b="${k}">+${ing.pack}<br><small>${rp(p)}</small></button>` : ''}</div>`; }).join('')}
        ${['keju', 'kornet', 'jahe', 'aren'].filter(k => s.inv[k] > 0 && !basics.includes(k)).map(k => `<div class="mk"><img src="${iconURL('ing', k, 80)}"><div><div class="nm">${D.INGREDIENTS[k].name}</div><div class="sub">Stok: ${Math.floor(s.inv[k])}</div></div><span></span></div>`).join('')}`;
      body.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const r = G.buy(s, b.dataset.b, 1, true); if (!r.ok) this.toast(r.msg, 'warn'); else { this.app.audio.play('coin'); this.toast(`Dibeli ${rp(r.total)}`, 'good', 1.4); this.kelolaTab('stok', body); } });
    } else if (tab === 'lain') {
      body.innerHTML = `${this.settingsHTML()}
        <div class="box"><h3>Cara main</h3><ul class="tips">
          <li>🍜 <b>Mi:</b> ketuk <b>Mi Gurih</b>, tunggu lingkaran <b style="color:#2e7d32">hijau</b>, ketuk panci, pilih goreng/rebus/nyemek. Telur dimasukkan saat merebus, cabai ditambah ke mangkuk.</li>
          <li>🍤 <b>Gorengan:</b> ketuk adonan, angkat saat <b>berkilau</b>. Terlambat = gosong. Gorengan di rak makin lama makin dingin.</li>
          <li>☕ <b>Minuman:</b> ketuk jenisnya, tunggu dituang, lalu ketuk gelas.</li>
          <li>👆 Ketuk makanan jadi untuk menyajikan ke pembeli yang memesan paling dulu. <b>Tekan lama</b> untuk membuang.</li>
          <li>🧾 Tiket pesanan di rel atas dapur berisi nama menu lengkap & langkah yang sudah beres. Ketuk tiket untuk menandai pembelinya.</li>
          <li>⚡ Layani cepat berturut-turut untuk <b>combo</b> dan tip.</li></ul></div>
        <button class="sbtn red" id="sReset">Mulai ulang dari hari 1</button>
        <p class="muted">Mampir Dulu! v${D.VERSION} · created by : @littlefindsbylia · Merek di game ini fiktif.</p>`;
      this.bindSettings(body);
      $('#sReset', body).onclick = () => { if (confirm('Yakin mulai ulang? Semua progres hilang.')) { this.close(); this.app.newGame(); this.showIntro(); } };
    }
  }

  resepTab(body) {
    const s = this.s;
    const found = Object.keys(D.RECIPES).filter(k => s.recipes[k]).length;
    body.innerHTML = `<h3>📖 Buku Resep Rahasia (${found}/${Object.keys(D.RECIPES).length})</h3>
      <div class="rbook">${Object.entries(D.RECIPES).map(([id, R]) => (R.babak || 1) > (s.babak || 1) && !s.recipes[id] ? `<div class="rpage unk"><div class="q">🔒</div><div class="ds"><b>Babak ${R.babak}</b><br>${R.babak === 2 ? 'Terbuka di kios depan gang.' : 'Terbuka saat warkop buka 24 jam.'}</div></div>` : s.recipes[id]
        ? `<div class="rpage"><img src="${iconURL('dish', R.dish, 90)}" alt=""><div class="nm">${R.name}</div><div class="ds">${R.desc}</div><div class="muted">${rp(s.prices[id])}</div></div>`
        : `<div class="rpage unk"><div class="q">?</div><div class="ds"><b>${R.find === 'kode' ? '🔑 Lewat kode' : '🧪 Dapur Coba'}</b><br>${R.hint}</div></div>`).join('')}</div>
      ${['main', 'bebas'].includes(this.app.slot) ? `<button class="kol-link" id="kBuku">📚 Buku Koleksi: resep, langganan, dan tamu ›</button>` : ''}
      <div class="box" style="margin-top:12px"><h3>🧪 Dapur Coba</h3><p class="muted">Pilih satu menu dasar + sampai 3 bahan. Bahan akan terpakai. Petunjuknya ada di halaman resep.</p>
        <div class="muted"><b>Menu dasar</b></div><div class="lab-pick" id="lBase"></div>
        <div class="muted" style="margin-top:6px"><b>Tambahan</b> (ketuk lagi untuk menambah, maks 3)</div><div class="lab-pick" id="lExtra"></div>
        <div class="row" style="margin-top:8px"><div id="lSel" style="flex:1;font-weight:800;font-size:12.5px"></div><button class="sbtn red" id="lTry">Coba!</button></div>
        <div id="lOut" style="margin-top:6px;font-weight:800"></div></div>
      <div class="box"><h3>🔑 Kode Rahasia</h3><p class="muted">Kode dibagikan di media sosial byLia. Kode dari Short Kos Tanggal Tua juga berlaku di sini: tokohnya datang sebagai tamu.</p>
        <div class="row"><input class="code" id="cIn" maxlength="20" placeholder="KETIK KODE"><button class="sbtn teal" id="cGo">Pakai</button></div><div id="cOut" style="margin-top:6px;font-weight:800"></div></div>`;
    const bk = $('#kBuku', body); if (bk) bk.onclick = () => { this.app.audio.play('page'); const back = this.onClose; this.onClose = null; this.showRecords(() => this.showKelola('resep', back), 'koleksi'); };
    let base = null, extras = [];
    const LB = D.LAB_BASES.filter(b => !D.LAB_BASES_B2.includes(b) || (s.babak || 1) >= 2);
    const LE = D.LAB_EXTRAS.filter(e => e !== 'cokelat' || (s.babak || 1) >= 2);
    const baseIcon = (b) => b === 'nasiTelur' ? iconURL('dish', 'nt:c0', 60) : b === 'rotiBakar' ? iconURL('dish', 'rb:polos', 60) : b === 'esCampur' ? iconURL('dish', 'ec', 60) : b.startsWith('mi') ? iconURL('dish', `mi:${b.slice(2).toLowerCase()}:t0:c0:k0`, 60) : ['bakwan', 'tempe', 'pisang'].includes(b) ? iconURL('dish', 'gr:' + b, 60) : iconURL('dish', 'dr:' + b, 60);
    const baseName = (b) => ({ miGoreng: 'Mi Goreng', miRebus: 'Mi Rebus', miNyemek: 'Mi Nyemek', bakwan: 'Bakwan', tempe: 'Tempe', pisang: 'Pisang', kopiHitam: 'Kopi Hitam', kopiSusu: 'Kopi Susu', esTeh: 'Es Teh', nasiTelur: 'Nasi Telur', rotiBakar: 'Roti Bakar', esCampur: 'Es Campur' })[b];
    const draw = () => {
      $('#lBase', body).innerHTML = LB.map(b => `<button data-b="${b}" class="${base === b ? 'on' : ''}"><img src="${baseIcon(b)}">${baseName(b)}</button>`).join('');
      $('#lExtra', body).innerHTML = LE.map(e => { const n = extras.filter(x => x === e).length; return `<button data-e="${e}" class="${n ? 'on' : ''}"><img src="${iconURL('ing', e, 60)}">${D.INGREDIENTS[e].name.split(' ')[0]}${n ? ' ×' + n : ''}<span class="n">stok ${Math.floor(s.inv[e] || 0)}</span></button>`; }).join('');
      $('#lSel', body).textContent = base ? [baseName(base), ...extras.map(e => D.INGREDIENTS[e].name.split(' ')[0])].join(' + ') : 'Pilih menu dasar';
      body.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { base = b.dataset.b; this.app.audio.play('tap'); draw(); });
      body.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const e = b.dataset.e; if (extras.length < 3) extras.push(e); else extras = extras.filter(x => x !== e); this.app.audio.play('tap'); draw(); });
    };
    draw();
    $('#lTry', body).onclick = () => {
      if (!base) return this.toast('Pilih menu dasar dulu', 'warn');
      const r = G.labTry(s, base, extras);
      $('#lOut', body).innerHTML = r.found ? `🎉 <span style="color:#2e7d32">${r.msg}</span>` : `😅 ${r.msg}`;
      if (r.found) { setTimeout(() => this.resepTab(body), 1400); this.app.save(); } else { extras = []; draw(); this.app.audio.play(r.ok ? 'page' : 'nope'); }
    };
    $('#cGo', body).onclick = async () => { const isi = $('#cIn', body).value, go = $('#cGo', body); if (go.disabled) return; let r = G.redeemCode(s, isi);
      if (!r.ok && r.msg === 'Kode tidak dikenal.' && isi.trim()) { go.disabled = true; $('#cOut', body).textContent = 'Memeriksa kode terbaru...'; const dapat = await segarkanKode(true); go.disabled = false; if (!body.isConnected || this.s !== s) return; r = G.redeemCode(s, isi); if (!r.ok && !dapat && r.msg === 'Kode tidak dikenal.') r = { ok: false, msg: 'Kode belum bisa diperiksa. Sambungkan internet, lalu coba lagi.' }; }
      $('#cOut', body).innerHTML = r.ok ? `🎉 <span style="color:#2e7d32">${r.msg}</span>` : `⚠️ ${r.msg}`; if (r.ok) { track('code_redeemed', { code: String($('#cIn', body).value).trim().toUpperCase() }); this.app.save(); setTimeout(() => this.resepTab(body), 1400); } else this.app.audio.play('nope'); };
  }

  // ---------------- Dialog di tengah hari ----------------
  askDialog(c) {
    const s = this.s; const L = resolveLook(c);
    const total = c.order.reduce((a, o) => a + G.dishPrice(s, o.k), 0);
    const isUtang = c.ask === 'utang';
    const el = this.open(`<div class="ask"><img src="${iconURL('person', L, 120)}" alt=""><h3>${c.name || 'Pembeli'}</h3>
      <p>${isUtang ? (c.ktt === 'butagih' ? '"Nak, Ibu catat dulu ya. Nanti pas tanggal satu Ibu bayar semua. Janji!"' : `"Boleh ngutang dulu nggak? Gajian masih ${Math.max(1, D.GOAL.monthDays - G.dateOf(s.day).d + 1)} hari lagi..."`) : '"Gorengannya dua ribu tiga, kopinya diskon ya? Pelanggan setia lho."'}</p>
      <p class="muted">Pesanan: ${c.order.map(o => G.dishName(o.k)).join(', ')} · ${rp(total)}</p>
      <p class="muted">${isUtang ? (G.isTanggalTua(s.day) ? 'Tanggal tua: banyak yang ngutang, tidak semua bayar.' : 'Tanggal muda: biasanya cepat dibayar.') : 'Kasih diskon 20% atau tolak?'}</p>
      <div class="acts"><button class="big-btn ghost" data-a="no">${isUtang ? 'Maaf, tunai' : 'Tolak'}</button><button class="big-btn green" data-a="yes">${isUtang ? 'Catat utang' : 'Kasih diskon'}</button></div></div>`, { cls: 'sheet card' });
    el.querySelector('[data-a="yes"]').onclick = () => { G.answerAsk(s, c.id, true); this.close(); };
    el.querySelector('[data-a="no"]').onclick = () => { G.answerAsk(s, c.id, false); this.close(); };
  }
  limaDialog(c) {
    const s = this.s; const L = resolveLook(c);
    const el = this.open(c.tidur ? `<div class="ask"><img src="${iconURL('person', L, 120)}" alt=""><h3>Ketiduran di Meja</h3>
      <p>Pesan satu kopi, lalu tidur pulas sambil memeluk tas. Kopinya jelas kurang kuat.</p>
      <p class="muted">Dibiarkan: kursi terpakai lama, tapi warkop terkenal nyaman. Ditawari: mungkin bangun dan pesan gorengan. Dibangunkan: kursi kosong, tapi keramaian turun.</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px"><button class="big-btn teal" data-a="tawar">Tawari gorengan hangat</button><button class="big-btn ghost" data-a="biar">Biarkan tidur</button><button class="big-btn" data-a="usir">Bangunkan pelan-pelan</button></div></div>` : `<div class="ask"><img src="${iconURL('person', L, 120)}" alt=""><h3>Pembeli Es Teh Lima Jam</h3>
      <p>Pesan satu es teh, numpang ngecas, pakai WiFi, betah berjam-jam. Kursinya kepakai terus.</p>
      <p class="muted">Dibiarkan: kursi terpakai lama, tapi warung terkenal nyaman. Ditawari: mungkin beli gorengan. Diusir halus: kursi kosong, tapi keramaian turun.</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px"><button class="big-btn teal" data-a="tawar">Tawari gorengan</button><button class="big-btn ghost" data-a="biar">Biarkan saja</button><button class="big-btn" data-a="usir">Usir halus</button></div></div>`, { cls: 'sheet card' });
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { G.limaAction(s, c.id, b.dataset.a); this.close(); });
  }
  gasDialog() {
    const s = this.s; const p = Math.round(s.market.prices.gas * (s.phase === 'pasar' ? 1 : 1.25) / 100) * 100;
    const el = this.open(`<div class="ask"><img src="${iconURL('ing', 'gas', 120)}" alt=""><h3>Gas LPG 3 kg</h3><p>Sisa <b>${Math.ceil(s.inv.gas)}%</b>${s.inv.gas > 100 ? ' (termasuk tabung cadangan)' : ''}. Satu tabung cukup sekitar sehari setengah.</p>
      <div class="acts"><button class="big-btn ghost" data-a="no">Nanti</button><button class="big-btn green" data-a="yes">Beli ${rp(p)}</button></div></div>`, { cls: 'sheet card' });
    el.querySelector('[data-a="yes"]').onclick = () => { const r = G.buy(s, 'gas', 1, s.phase !== 'pasar'); if (!r.ok) this.toast(r.msg, 'warn'); else { this.app.audio.play('coin'); this.toast('Gas baru terpasang', 'good'); } this.close(); };
    el.querySelector('[data-a="no"]').onclick = () => this.close();
  }

  // ---------------- Ringkasan hari ----------------
  showSummary() {
    const s = this.s, L = s.lastSummary;
    const nu = G.nextUpgrade(s);
    const final = s.canWin || s.lose || !!s.replay || s.mode === 'tantangan';
    const GL = G.goal(s), B = G.bab(s);
    const stars = L.stars || 1;
    const el = this.open(`
      <h2>${s.mode === 'tantangan' ? '🏆 Tantangan Selesai' : `${G.is24(s) ? '🌅 Tutup Buku' : '🌙 Tutup Warung'} · Hari ${L.day}${s.replay ? ' (ulang)' : ''}`}</h2><div class="muted">${esc(s.warkopName || 'Mampir Dulu!')} · ${s.mode === 'tantangan' ? esc(G.challengeOf(s.challenge.date).title) : G.dateLabel(L.day)} · ${L.served} pembeli dilayani${L.fast ? `, ${L.fast} dengan cepat` : ''}</div>
      ${s.mode === 'tantangan' ? this.challengeResultHTML(s, L) : ''}
      <div class="box">
        <div class="stat"><span>Penjualan</span><span>${rp(L.revenue - L.ojekRev - L.borRev)}</span></div>
        ${L.ojekRev ? `<div class="stat"><span>OjekKu (setelah komisi 20%)</span><span>${rp(L.ojekRev)}</span></div>` : ''}
        ${L.borRev ? `<div class="stat"><span>Borongan</span><span>${rp(L.borRev)}</span></div>` : ''}
        ${L.missionCash + L.bonus ? `<div class="stat"><span>Bonus misi & tamu</span><span>${rp(L.missionCash + L.bonus)}</span></div>` : ''}
        <div class="stat"><span>Modal bahan terpakai</span><span>−${rp(L.cogs)}</span></div>
        ${L.wasteVal ? `<div class="stat"><span>Bahan terbuang</span><span>−${rp(L.wasteVal)}</span></div>` : ''}
        <div class="stat"><span>${B.costLabel}</span><span>−${rp(L.fixed)}</span></div>
        ${L.wage ? `<div class="stat"><span>Gaji pegawai</span><span>−${rp(L.wage)}</span></div>` : ''}
        <div class="stat total"><span>Untung hari ini</span><span style="color:${L.profit >= 0 ? '#2e7d32' : '#c62828'}">${L.profit >= 0 ? '' : '−'}${rp(Math.abs(L.profit))}</span></div>
      </div>
      <div class="box stars-box"><div class="stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${i * 0.18}s">★</span>`).join('')}</div>
        ${(L.crit || []).map(c => `<div class="crit ${c.ok ? 'ok' : ''}">${c.ok ? '✓' : '·'} ${c.text}</div>`).join('')}
        ${s.replay && L.prevStars ? `<div class="muted" style="text-align:center">Sebelumnya ${'★'.repeat(L.prevStars)}${'☆'.repeat(3 - L.prevStars)}${stars > L.prevStars ? ' · <b style="color:#2e7d32">naik!</b>' : ''}</div>` : ''}
        ${L.newProfitRec ? `<div class="rec-new">🏆 Rekor baru: untung harian terbaik!</div>` : ''}${L.newServedRec ? `<div class="rec-new">🏆 Rekor baru: pembeli terbanyak sehari (${L.served})!</div>` : ''}</div>
      ${s.mode === 'tantangan' ? '' : s.mode === 'bebas' || s.replay ? `<div class="box"><div class="stat"><span>Saldo</span><b>${rp(L.saldo)}</b></div></div>` : `<div class="kiosk-progress"><span style="width:0%" id="kp"></span><em>Saldo ${rp(L.saldo)} / ${rp(GL.target)} · ${B.goalShort}</em></div>`}
      ${s.replay ? '' : this.rasaHTML('harian')}
      <div class="box">
        ${L.missions.map(m => `<div class="row between" style="font-size:13px;font-weight:800;padding:2px 0"><span>${m.done ? '✅' : '⬜'} ${m.text}</span><span>${m.done ? '+' + rp(m.reward) : ''}</span></div>`).join('')}
      </div>
      <div class="box">
        <div class="stat"><span>🔥 Keramaian</span><span>${Math.round(L.popFrom)} → <b>${Math.round(L.popTo)}</b></span></div>
        ${s.ojek.unlocked ? `<div class="stat"><span>🛵 Rating OjekKu</span><span>★${L.ratingFrom.toFixed(1)} → <b>★${L.ratingTo.toFixed(1)}</b></span></div>` : ''}
        ${L.larut ? `<div class="stat"><span>🌙 Pembeli lewat jam 22.00</span><span>${L.larut}</span></div>` : ''}
        ${(L.capek || []).length ? `<div class="stat"><span>😴 Pegawai lelah</span><span>${L.capek.join(', ')}</span></div>` : ''}
        ${L.bestCombo > 1 ? `<div class="stat"><span>⚡ Combo terbaik</span><span>x${L.bestCombo}</span></div>` : ''}
        ${L.lost ? `<div class="stat"><span>😞 Pembeli batal</span><span>${L.lost} (${[L.lostFull && L.lostFull + ' penuh', L.lostHabis && L.lostHabis + ' stok habis', L.lostPrice && L.lostPrice + ' kemahalan'].filter(Boolean).join(', ')})</span></div>` : ''}
        ${L.angry ? `<div class="stat"><span>😠 Kabur karena lama</span><span>${L.angry}</span></div>` : ''}
        ${L.utang ? `<div class="stat"><span>📒 Utang baru</span><span>${rp(L.utang)}</span></div>` : ''}
        ${L.bor ? `<div class="stat"><span>📦 Borongan</span><span>${L.bor.status === 'selesai' ? '✅ beres' : '❌ gagal'}</span></div>` : ''}
        ${L.waste.length ? `<p class="muted">Terbuang: ${L.waste.join(', ')}.</p>` : ''}
      </div>
      ${final ? '' : `<div class="teaser">${L.teaser || 'Besok hari baru. Pembeli baru, cerita baru.'}</div>`}
      ${!final && nu ? `<div class="box"><b>🔧 Upgrade berikutnya: ${nu.name}</b><p class="muted" style="margin:2px 0">${nu.desc}</p><b>${s.saldo >= nu.cost ? '✅ Saldo cukup! Beli di pasar besok.' : `Kurang ${rp(nu.cost - s.saldo)} lagi`}</b></div>` : ''}
      ${s.mode === 'tantangan' ? this.traktirBox() : ''}
      <div class="footer">
        ${s.mode === 'tantangan' ? `<button class="big-btn green pulse" data-a="chshare">📸 Tantang Teman</button><div style="height:8px"></div><div class="row" style="gap:8px"><button class="big-btn ghost" data-a="chagain" style="flex:1">🔁 Coba Lagi</button><button class="big-btn ghost" data-a="menu" style="flex:1">🏠 Menu Utama</button></div>`
          : s.replay ? `<button class="big-btn green" data-a="endrep">Selesai, kembali ke permainan utama</button>`
          : s.canWin ? `<button class="big-btn green pulse" data-a="win">${{ 1: '🔑 Sewa Kios Sekarang!', 2: '🌙 Wujudkan Warkop 24 Jam!' }[s.babak || 1] || '🏪 Modal Cabang Terkumpul!'}</button><div style="height:8px"></div><button class="big-btn ghost" data-a="share">Bagikan kartu hari ini</button>`
          : s.lose ? `<button class="big-btn" data-a="next">Lihat Akhir Cerita</button>`
          : `<button class="big-btn green pulse" data-a="next">Lanjut ke Hari Berikutnya →</button><div style="height:8px"></div><div class="row" style="gap:8px"><button class="big-btn ghost" data-a="share" style="flex:1">📸 Bagikan Hasil</button><button class="big-btn ghost" data-a="menu" style="flex:1">🏠 Menu Utama</button></div>`}
        ${!final && (D.CONFIG.promoDays || []).includes(L.day) && D.CONFIG.links.youtube ? `<a class="promo-line" data-promo="youtube" href="${D.CONFIG.links.youtube}" target="_blank" rel="noopener">Suka ceritanya? Tonton <b>Kos Tanggal Tua</b> ▶</a>` : ''}
      </div>`);
    this.bindPromo(el, 'summary'); this.bindRasa(el); this.bindTraktir(el, 'tantangan');
    const mn = el.querySelector('[data-a="menu"]'); if (mn) mn.onclick = () => { this.app.save(); this.app.backToMain(); this.showTitle(true); };
    setTimeout(() => { const kp = $('#kp', el); if (kp) kp.style.width = Math.min(100, L.saldo / GL.target * 100) + '%'; }, 120);
    const er = el.querySelector('[data-a="endrep"]'); if (er) er.onclick = () => this.app.endReplay();
    if (stars === 3) this.app.audio.play('fanfare');
    const nx = el.querySelector('[data-a="next"]'); if (nx) nx.onclick = () => { if (L.day === 1 && !final) this.maybeInstallPrompt(() => this.app.nextDay()); else this.app.nextDay(); };
    const w = el.querySelector('[data-a="win"]'); if (w) w.onclick = () => { track('game_win', { babak: s.babak || 1, day: s.day, saldo: Math.round(s.saldo) }); this.app.finishBabak(); this.showEnd(); };
    const sh = el.querySelector('[data-a="share"]'); if (sh) sh.onclick = () => this.showShare(() => this.showSummary());
    const cs = el.querySelector('[data-a="chshare"]'); if (cs) cs.onclick = () => this.showShare(() => this.showSummary());
    const ca = el.querySelector('[data-a="chagain"]'); if (ca) ca.onclick = () => this.app.startChallenge(s.challenge.date);
  }

  showEnd() {
    const s = this.s;
    const win = s.ended === 'menang', bab = s.babak || 1;
    if (win && D.BABAKS[bab + 1]) return this.showBabakDone();
    const found = Object.keys(D.RECIPES).filter(k => s.recipes[k]).length;
    if (win) this.app.r.confetti();
    const st = s.btot || { served: s.totals.served, profit: s.totals.profit, stars: 0 };
    const title = win ? 'Warkop yang Tidak Pernah Tidur!' : { 1: 'Kiosnya Disewa Orang Lain...', 2: 'Mimpi 24 Jam Tertunda...' }[bab] || 'Cabang Kedua Harus Menunggu...';
    const text = win ? `Dalam ${s.endDay || s.day} hari, lampu warkopmu jadi tanda jalan bagi orang yang pulang paling larut. Modal ${rp(D.BABAKS[bab].target)} terkumpul. Pak RT mulai mengincar ruko kosong di kelurahan sebelah.`
      : bab === 1 ? `Saldo akhir ${rp(s.saldo)}. Hampir! Gang ini masih butuh warkop yang bikin orang mampir. Coba lagi dengan strategi baru.`
      : `Saldo akhir ${rp(s.saldo)} dari target ${rp(G.goal(s).target)}. ${bab === 2 ? 'Kios tetap buka, tapi modal untuk buka 24 jam belum cukup.' : 'Warkop tetap menyala tiap malam, tapi modal cabang kedua belum cukup.'} Ulangi Babak ${bab} dengan strategi lain.`;
    const el = this.open(`
      <div style="text-align:center"><div style="font-size:64px">${win ? '🌅🏪' : '🌧️'}</div>
      <h2>${title}</h2><p>${text}</p></div>
      <div class="box"><div class="stat"><span>Gelar</span><b>${G.title(s)}</b></div><div class="stat"><span>Pembeli babak ini</span><span>${st.served}</span></div>
      <div class="stat"><span>Untung babak ini</span><span>${rp(st.profit)}</span></div><div class="stat"><span>Resep rahasia</span><span>${found}/${Object.keys(D.RECIPES).length}</span></div><div class="stat"><span>Combo terbaik</span><span>x${s.totals.bestCombo}</span></div><div class="stat"><span>Saldo akhir</span><b>${rp(s.saldo)}</b></div></div>
      ${this.rasaHTML(win ? 'tamat' : 'kalah')}
      ${win ? this.babakBerikut(bab + 1) : ''}
      ${win ? this.silangBox() : ''}
      ${win || this.app.bebasInfo().unlocked ? `<div class="box">🌙 <b>Mode Bebas</b> terbuka: lanjut berjualan tanpa batas hari. Ada di menu utama.</div>` : ''}
      ${this.linkBtn('youtube', '▶ Tonton Kos Tanggal Tua sambil menunggu', 'red')}
      ${this.traktirBox()}
      <div class="footer"><button class="big-btn green" data-a="share">📸 Bagikan Kartu</button><div style="height:8px"></div>
        ${!win && bab >= 2 && this.app.hasSnap(bab, 1) ? `<button class="big-btn" data-a="retry">🔁 Ulangi Babak ${bab} dari Hari 1</button><div style="height:8px"></div>` : ''}
        ${win ? `<button class="big-btn ghost" data-a="bebas">🌙 Main Mode Bebas</button><div style="height:8px"></div>` : ''}
        <button class="big-btn ghost" data-a="menu">🏠 Menu Utama</button><div style="height:8px"></div>
        <button class="big-btn ghost" data-a="again">Main Lagi dari Awal</button></div>`);
    this.bindPromo(el, 'end'); this.bindRasa(el); this.bindSilang(el); this.bindTraktir(el, win ? 'tamat' : 'kalah');
    if (!win && !s.loseTracked) { s.loseTracked = true; track('game_lose', { babak: bab, day: s.day, saldo: Math.round(s.saldo) }); }
    el.querySelector('[data-a="share"]').onclick = () => this.showShare(() => this.showEnd());
    el.querySelector('[data-a="menu"]').onclick = () => { this.app.backToMain(); this.showTitle(true); };
    const rt = el.querySelector('[data-a="retry"]'); if (rt) rt.onclick = () => { if (!confirm(`Ulangi Babak ${bab} dari hari 1? Saldo kembali seperti awal Babak ${bab}.`)) return; this.app.retryBabak(bab); };
    const bb = el.querySelector('[data-a="bebas"]'); if (bb) bb.onclick = () => this.app.startBebas(false);
    el.querySelector('[data-a="again"]').onclick = () => { if (!confirm('Mulai dari Babak 1? Progres permainan utama akan hilang (Mode Bebas tetap ada).')) return; this.app.newGame(); this.showIntro(); };
  }
  // hadiah silang: kode untuk game Kos Tanggal Tua, didapat setelah menamatkan babak
  silangBox() { if (!KODE_STATUS.siap) return ''; const K = D.KODE_SILANG; return `<div class="box gift"><b>🎁 Hadiah untuk game satunya</b><p>Kode <b class="kode-silang">${K.kode}</b> membuka Kartu Emas di game <b>${K.game}</b>, gratis juga.</p><div class="row" style="gap:8px"><button class="sbtn teal" data-a="silangSalin">Salin kode</button><a class="sbtn" data-a="silangBuka" href="${K.url}" target="_blank" rel="noopener">Main ▶</a></div></div>`; }
  bindSilang(el) {
    const b = el.querySelector('[data-a="silangSalin"]'), a = el.querySelector('[data-a="silangBuka"]'); if (!b) return;
    b.onclick = () => { const k = D.KODE_SILANG.kode; const ok = () => { b.textContent = '✓ Tersalin'; }; try { navigator.clipboard.writeText(k).then(ok, () => { b.textContent = k; }); } catch (e) { b.textContent = k; } track('cross_code_copy', { code: k }); };
    if (a) a.addEventListener('click', () => track('cross_game_open', { game: 'ktt' }));
  }
  // tombol Trakteer, hanya di layar akhir
  traktirBox() { return D.CONFIG.traktir && window.Traktir ? `<div class="traktir-akhir">${window.Traktir.html({ tautan: D.CONFIG.traktir })}</div>` : ''; }
  bindTraktir(el, dari) { const a = el.querySelector('.tk-tombol'); if (a) a.addEventListener('click', () => track('traktir_open', { dari })); }
  babakBerikut(n) {
    if (D.BABAKS[n]) return `<div class="soon"><span class="lock">🔒</span><div><b>Babak ${n}: ${D.BABAKS[n].name}</b><div style="color:#cfd8dc;font-size:12px">Butuh ${rp(D.BABAKS[n - 1].target)}. ${{ 2: 'Menu baru: nasi telur, roti bakar, es campur.', 3: 'Pembeli tengah malam, pegawai bergiliran, dan dua resep baru.' }[n] || ''}</div></div></div>`;
    const N = D.NEXT_BABAK[n]; return N ? `<div class="soon"><span class="lock">🔒</span><div><b>Babak ${n}: ${N.name} · Segera</b><div style="color:#cfd8dc;font-size:12px">${N.desc} Tunggu kabarnya di media sosial byLia.</div></div></div>` : '';
  }
  // ---------------- Tamat Babak 1 dan 2: serah terima ke babak berikutnya ----------------
  showBabakDone() {
    const s = this.s, bab = s.babak || 1, nx = bab + 1; const st = s.btot || {}, done = (s.babakDone || {})[bab] || {};
    const found = Object.keys(D.RECIPES).filter(k => s.recipes[k]).length;
    const starsTot = Object.entries(s.records?.days || {}).filter(([k]) => k.startsWith(bab + '-')).reduce((a, [, r]) => a + r.stars, 0);
    const B2 = D.BABAKS[nx];
    const C = bab === 1 ? { judul: '🔑 Kunci Kios Diserahkan!', ucap: '"Ini kuncinya, Nak. Kios di depan gang sekarang punyamu. Jangan lupa, pembeli yang dulu mampir di teras itu yang bikin kamu sampai sini."', siapa: 'Pak Haji Darto, pemilik kios', bayar: `Sewa kios ${rp(B2.kioskCost)}`, modal: 'Modal awal kios', bonus: 'amplop selamatan', bebas: 'warung teras' }
      : { judul: '🌙 Izin Malam Sudah Turun!', ucap: '"Izinnya sudah saya tanda tangani. Warga malah senang, gang jadi terang sampai pagi. Tapi kopi saya jangan sampai habis, ya."', siapa: 'Pak RW, sambil memesan kopi hitam', bayar: `Izin buka malam, lampu, dan perbaikan kios ${rp(B2.kioskCost)}`, modal: 'Modal awal', bonus: 'patungan warga', bebas: 'kios depan gang' };
    this.app.ensureSeed();
    const carry = Math.max(0, s.saldo - B2.kioskCost) + B2.startBonus;
    this.app.r.confetti();
    const el = this.open(`<canvas id="keyArt" class="key-art"></canvas>
      <div style="text-align:center"><h2>${C.judul}</h2>
      <p>${C.ucap}</p><p class="muted">${C.siapa}</p></div>
      <div class="box"><h3 style="margin:0 0 6px">Perjalanan Babak ${bab}: ${D.BABAKS[bab].name}</h3>
        <div class="stat"><span>Lama perjalanan</span><b>${done.day || s.endDay || s.day} hari</b></div>
        <div class="stat"><span>Total untung</span><b>${rp(st.profit ?? s.totals.profit)}</b></div>
        <div class="stat"><span>Pembeli dilayani</span><b>${st.served ?? s.totals.served}</b></div>
        <div class="stat"><span>Resep rahasia ditemukan</span><b>${found}/${Object.keys(D.RECIPES).filter(k => (D.RECIPES[k].babak || 1) <= bab).length}</b></div>
        <div class="stat"><span>Bintang terkumpul</span><b>${starsTot} ★</b></div>
        <div class="stat"><span>Combo terbaik</span><b>x${s.totals.bestCombo}</b></div>
        <div class="stat"><span>Langganan tetap</span><b>${Object.values(s.regulars || {}).filter(r => r.visits >= 3).length}</b></div></div>
      <div class="box gift"><b>Babak ${nx}: ${B2.name}</b><p>${C.bayar} dibayar dari saldo. ${C.modal}: <b>${rp(carry)}</b> (termasuk ${C.bonus} ${rp(B2.startBonus)}). Resep, langganan, upgrade, dan nama baikmu ikut pindah.</p></div>
      ${this.rasaHTML('tamat')}
      ${this.silangBox()}
      <div class="box">🌙 <b>Mode Bebas</b> terbuka: ${C.bebas} bisa terus buka tanpa batas hari, dari menu utama.</div>
      ${this.traktirBox()}
      <div class="footer"><button class="big-btn green pulse" data-a="b2">Lanjut ke Babak ${nx} →</button><div style="height:8px"></div>
        <div class="row" style="gap:8px"><button class="big-btn ghost" data-a="share" style="flex:1">📸 Bagikan</button><button class="big-btn ghost" data-a="menu" style="flex:1">🏠 Menu Utama</button></div></div>`, { cls: 'sheet card' });
    this.keyAnim(el.querySelector('#keyArt'), bab === 2); this.bindSilang(el); this.bindRasa(el); this.bindTraktir(el, 'babak' + bab);
    el.querySelector('[data-a="b2"]').onclick = () => { this.app.startBabak(nx); if (nx === 2) this.showIntro2(); else this.showIntro3(); };
    el.querySelector('[data-a="share"]').onclick = () => this.showShare(() => this.showBabakDone());
    el.querySelector('[data-a="menu"]').onclick = () => this.showTitle(true);
  }
  keyAnim(cv, malam) {
    const ctx = cv.getContext('2d'); const id = ++this.titleId; const t0 = performance.now();
    const owner = malam ? { seed: 58, outfit: 'kaos', female: false, skin: 2, face: 0, hair: 'uban', cloth: '#5b7fb5', glasses: 'round', mustache: true } : { seed: 41, outfit: 'pekerja', female: false, skin: 3, face: 1, hair: 'topi', hairCol: 0, clothCol: 6, mustache: true };
    const frame = () => {
      if (id !== this.titleId || !cv.isConnected) return;
      const r = cv.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      const w = r.width, h = r.height, t = (performance.now() - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, malam ? '#121a3a' : '#ffb36b'); g.addColorStop(1, malam ? '#4a4a85' : '#ffe3b3'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      if (malam) { ctx.fillStyle = '#f4f1d0'; ctx.beginPath(); ctx.arc(w - 46, h * 0.2, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 22; i++) if ((t * 1.5 + i) % 4 > 0.4) ctx.fillRect((i * 97) % w, (i * 41) % (h * 0.5), 1.5, 1.5); }
      // kios
      const kx = w / 2 - 80, ky = h * 0.18;
      ctx.fillStyle = '#d7ccc8'; ctx.fillRect(kx, ky, 160, h * 0.62); ctx.fillStyle = '#9aa3ab'; ctx.fillRect(kx, ky, 160, 18);
      const open = Math.min(1, Math.max(0, (t - 1.2) / 1.5));
      ctx.fillStyle = '#ffeb99'; ctx.fillRect(kx + 10, ky + 22, 140, h * 0.62 - 26);
      ctx.fillStyle = '#9aa4ad'; ctx.fillRect(kx + 10, ky + 22, 140, (h * 0.62 - 26) * (1 - open));
      ctx.strokeStyle = '#7d8790'; for (let y = ky + 24; y < ky + 22 + (h * 0.62 - 26) * (1 - open); y += 4) { ctx.beginPath(); ctx.moveTo(kx + 10, y); ctx.lineTo(kx + 150, y); ctx.stroke(); }
      ctx.fillStyle = '#c0392b'; rr(ctx, kx + 20, ky - 16, 120, 18, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('MAMPIR DULU!', w / 2, ky - 3);
      if (malam) { const on = t > 1.4 && Math.sin(t * 9) > (t < 2.4 ? 0 : -2); ctx.save(); ctx.fillStyle = '#0f2a22'; rr(ctx, kx + 112, ky + 26, 40, 30, 5); ctx.fill(); if (on) { ctx.shadowColor = '#4dffb8'; ctx.shadowBlur = 14; } ctx.strokeStyle = on ? '#7dffd0' : '#4c7a68'; ctx.lineWidth = 1.5; rr(ctx, kx + 114, ky + 28, 36, 26, 4); ctx.stroke(); ctx.fillStyle = on ? '#d8fff0' : '#6f9a89'; ctx.font = '900 13px system-ui'; ctx.fillText('24', kx + 132, ky + 41); ctx.font = '900 7px system-ui'; ctx.fillText('JAM', kx + 132, ky + 50); ctx.restore(); }
      ctx.fillStyle = malam ? '#565b78' : '#bdbdbd'; ctx.fillRect(0, h * 0.8, w, h * 0.2);
      // pemilik kios menyerahkan kunci
      drawPerson(ctx, owner, w / 2 - 110, h * 0.86, 0.7, { pose: 'stand', t, mood: 'happy' });
      const kxk = w / 2 - 84 + Math.min(1, t / 1.2) * 40, kyk = h * 0.55 - Math.sin(Math.min(1, t / 1.2) * Math.PI) * 18 + Math.sin(t * 3) * 2;
      if (malam) { ctx.save(); ctx.translate(kxk, kyk); ctx.rotate(Math.sin(t * 2) * 0.12); ctx.fillStyle = '#fffdf5'; rr(ctx, -9, -13, 20, 26, 2); ctx.fill(); ctx.fillStyle = '#90a4ae'; for (let i = 0; i < 4; i++) ctx.fillRect(-6, -9 + i * 4, i === 3 ? 7 : 14, 1.5); ctx.fillStyle = '#c62828'; ctx.beginPath(); ctx.arc(6, 8, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      else { ctx.save(); ctx.translate(kxk, kyk); ctx.rotate(Math.sin(t * 2) * 0.2); ctx.fillStyle = '#ffcc33'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffcc33'; ctx.fillRect(5, -2, 16, 4); ctx.fillRect(16, 2, 3, 5); ctx.fillRect(20, 2, 2, 4); ctx.restore(); }
      drawCat(ctx, w / 2 + 110, h * 0.86, 0.6, t, true);
      for (let i = 0; i < 14; i++) { const q = (t * 0.4 + i / 14) % 1; ctx.fillStyle = ['#ff5d73', '#3f8efc', '#ffd54a', '#2ecc71'][i % 4]; ctx.fillRect((i * 53 + Math.sin(t + i) * 20) % w, q * h, 4, 7); }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  showIntro2() {
    const B = D.BABAKS[2];
    const slides = [
      ['🏪', 'Kios di Depan Gang', `Kios kecilmu menghadap jalan raya. Lebih ramai: pekerja kantoran, anak sekolah, ojol lewat tiap menit. Sewa kios & listrik ${rp(B.cost.sewa + B.cost.listrik)} sehari.`],
      ['🍳', 'Menu Baru, Dapur Baru', 'Ada dapur kios di bawah: <b>Nasi Telur</b> (goreng telur dadar, angkat ke piring, tambah sambal bila pedas), <b>Roti Bakar</b> (panggang, balik, beri cokelat atau keju), dan <b>Es Campur</b> (serut es, siram sirup).'],
      ['☕', 'Hati-hati di Seberang', `Bangunan kosong di seberang jalan sedang direnovasi. Kabarnya jadi kafe kekinian. Ada 4 kursi konter dan 2 meja bundar untuk pembelimu.`],
      ['🌙', 'Mimpi Berikutnya', `Kumpulkan <b>${rp(B.target)}</b> dalam <b>${B.days} hari</b> untuk membuka warkop 24 jam. Sari, barista tetangga, bisa direkrut mulai hari 2.`],
    ];
    let i = 0;
    const render = () => {
      const [e, t, p] = slides[i];
      const el = this.open(`<div class="slide"><div class="emo">${e}</div><h2>${t}</h2><p>${p}</p>
        <div class="dots">${slides.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
        <button class="big-btn" data-a="next">${i < slides.length - 1 ? 'Lanjut' : 'Ke Pasar Subuh!'}</button></div>`, { cls: 'sheet card' });
      el.querySelector('[data-a="next"]').onclick = () => { this.app.audio.play('page'); i++; if (i < slides.length) render(); else this.showPasar(); };
    };
    render();
  }

  showIntro3() {
    const B = D.BABAKS[3];
    const slides = [
      ['🌙', 'Buka 24 Jam', `Warung buka jam 6 pagi dan baru tutup buku jam 5 subuh. Kafe Senja tutup jam 9 malam, jadi malam ini milikmu. Sewa, listrik & izin malam ${rp(B.cost.sewa + B.cost.listrik)} sehari.`],
      ['👥', 'Pegawai Bergiliran', 'Sehari ada tiga shift: <b>Siang</b>, <b>Sore</b>, dan <b>Larut</b>. Atur siapa yang jaga di Pasar Subuh. Pegawai yang terus bekerja jadi lelah dan lambat. Bang Jali, koki malam, bisa direkrut sejak hari 1.'],
      ['🚚', 'Pembeli Tengah Malam', 'Perawat jaga, satpam, dan sopir truk punya selera sendiri. Ada dua resep baru untuk mereka di Dapur Coba. Kadang ada juga yang ketiduran di meja.'],
      ['🏪', 'Mimpi Berikutnya', `Kumpulkan <b>${rp(B.target)}</b> dalam <b>${B.days} hari</b> untuk modal cabang kedua. Hati-hati malam final bola, warkop bisa penuh sesak!`],
    ];
    let i = 0;
    const render = () => {
      const [e, t, p] = slides[i];
      const el = this.open(`<div class="slide"><div class="emo">${e}</div><h2>${t}</h2><p>${p}</p>
        <div class="dots">${slides.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
        <button class="big-btn" data-a="next">${i < slides.length - 1 ? 'Lanjut' : 'Ke Pasar Subuh!'}</button></div>`, { cls: 'sheet card' });
      el.querySelector('[data-a="next"]').onclick = () => { this.app.audio.play('page'); i++; if (i < slides.length) render(); else this.showPasar(); };
    };
    render();
  }

  // ---------------- Nama warkop ----------------
  askName(after, existing, rename) {
    const s = this.s, cur = s.warkopName || '';
    const sugg = ['Warkop Sebelah Kos', 'Kopi Tanggal Tua', 'Warkop Begadang', 'Mi & Kopi Mas Bro'];
    const el = this.open(`<div class="name-sheet"><div class="emo">🏷️</div><h2>${existing && !rename ? 'Warkopmu belum punya nama!' : 'Beri nama warkopmu'}</h2>
      <p class="muted">Namanya dipasang di papan warung, ringkasan harian, dan kartu story.</p>
      <input id="wName" maxlength="18" placeholder="Mampir Dulu!" value="${esc(cur)}" autocomplete="off" enterkeyhint="done">
      <div class="name-sugg">${sugg.map(n => `<button class="chip btn" data-n="${n}">${n}</button>`).join('')}</div>
      <div class="row" style="gap:8px;margin-top:12px"><button class="big-btn ghost" data-a="skip" style="flex:1">${rename ? 'Batal' : 'Lewati'}</button><button class="big-btn green" data-a="ok" style="flex:1">Pasang Papan</button></div></div>`, { cls: 'sheet card' });
    const inp = el.querySelector('#wName');
    el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { inp.value = b.dataset.n; this.app.audio.play('tap'); });
    const done = (name) => { s.namedAsked = true; if (name !== undefined) s.warkopName = name; this.app.save(); this.close(); after && after(); };
    el.querySelector('[data-a="ok"]').onclick = () => {
      const n = G.cleanName(inp.value); if (!n) { this.toast('Tulis namanya dulu ya', 'warn', 2); return; }
      this.app.audio.play('kaching'); track('warkop_named', { len: n.length, existing: !!existing, rename: !!rename, skipped: false }); done(n);
    };
    el.querySelector('[data-a="skip"]').onclick = () => { this.app.audio.play('tap'); if (!rename) track('warkop_named', { skipped: true, existing: !!existing }); done(rename ? undefined : null); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') el.querySelector('[data-a="ok"]').click(); };
  }
  // ---------------- Tantangan Harian ----------------
  showChallenge(friend, back) {
    const today = this.app.today(), date = friend?.date || today;
    const ch = G.challengeOf(date), best = this.app.chBest(date), isToday = date === today;
    const el = this.open(`<button class="close">✕</button><div class="ch-sheet">
      <div class="ch-badge">🏆 TANTANGAN HARIAN</div>
      <div class="muted">${isToday ? 'Hari ini' : 'Tantangan tanggal'} · ${idDate(date)}</div>
      <h2>${ch.title}</h2><p>${ch.desc}</p>
      ${friend && friend.skor ? `<div class="box ch-friend"><b>${friend.dari ? esc(friend.dari) : 'Temanmu'} menantangmu!</b><div>Untungnya ${money(friend.skor)}. Bisa lebih?</div></div>` : ''}
      <div class="box">
        <div class="stat"><span>Aturan</span><span>1 hari jualan, modal & stok sama</span></div>
        <div class="stat"><span>Skor</span><span>Untung hari itu</span></div>
        <div class="stat"><span>Skor terbaikmu</span><b>${best && best.best != null ? money(best.best) : 'Belum main'}</b></div>
        ${best ? `<div class="stat"><span>Percobaan</span><span>${best.tries}x</span></div>` : ''}
      </div>
      ${isToday ? this.runtunHTML() : ''}
      <p class="muted">Semua pemain dapat warung, cuaca, dan pembeli yang sama di tanggal ini. Permainan utamamu tidak terpengaruh.</p>
      <button class="big-btn green pulse" data-a="go" style="width:100%">▶ Mainkan Tantangan</button></div>`, { cls: 'sheet card', onClose: back });
    el.querySelector('[data-a="go"]').onclick = () => { this.onClose = null; this.app.audio.init(); this.app.startChallenge(date); };
  }
  challengeResultHTML(s, L) {
    const f = this.app.friend && this.app.friend.date === s.challenge.date && this.app.friend.skor ? this.app.friend : null;
    return `<div class="box ch-result"><div class="ch-score-l">Skor tantangan (untung hari ini)</div><div class="ch-score">${money(L.profit)}</div>
      ${L.chNew && L.chTries > 1 ? '<div class="rec-new">🏆 Skor terbaik baru!</div>' : ''}
      <div class="stat"><span>Terbaikmu di tanggal ini</span><b>${money(L.chBest ?? L.profit)}</b></div>
      ${f ? `<div class="stat"><span>${esc(f.dari || 'Temanmu')}</span><b>${money(f.skor)}</b></div><div class="${L.profit > f.skor ? 'rec-new' : 'muted'}" style="text-align:center">${L.profit > f.skor ? 'Kamu menang! Kirim balik tantangannya.' : 'Belum terkejar. Coba lagi?'}</div>` : ''}${this.runtunHasil(L)}</div>`;
  }
  // ---------------- Mode Rekam ----------------
  showRekam(back) {
    const el = this.open(`<button class="close">✕</button><h2>🎬 Mode Rekam</h2>
      <p class="muted">Untuk bikin konten. Layar tanpa angka dan tombol, warung langsung di jam ramai dan dimainkan otomatis.</p>
      <div class="box"><b>Cara pakai</b><p class="muted" style="margin:4px 0">1. Nyalakan perekam layar HP.<br>2. Pilih latar di bawah.<br>3. Setelah hitungan 3-2-1, rekam 15–20 detik.<br>4. Tekan tombol Kembali di HP (atau Esc) untuk keluar.</p></div>
      <div class="row rekam-pilih" style="gap:8px"><button class="big-btn" data-b="1">🏠 Teras</button><button class="big-btn teal" data-b="2">🏪 Kios</button><button class="big-btn ghost" data-b="3">🌙 24 Jam</button></div>
      <p class="muted" style="text-align:center">Permainan utamamu tidak berubah.</p>`, { cls: 'sheet card', onClose: back });
    el.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { this.onClose = null; this.app.audio.init(); this.app.startRekam(+b.dataset.b); });
  }
  rekamCountdown(done) {
    clearTimeout(this.cdT); let el = $('#rekamCd');
    if (!done) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'rekamCd'; $('#stage').appendChild(el); }
    let n = 3;
    const tick = () => {
      if (n === 0) { el.remove(); done(); return; }
      el.innerHTML = `<b>${n}</b><small>Kembali / Esc untuk keluar</small>`;
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      this.app.audio.play('tap'); n--; this.cdT = setTimeout(tick, 900);
    };
    tick();
  }

  // ---------------- Kartu bagikan ----------------
  async showShare(back) {
    const s = this.s, isCh = s.mode === 'tantangan' && s.challenge;
    const cv = makeShareCard(s);
    const url = cv.toDataURL('image/png');
    const site = D.CONFIG.siteUrl || (location.origin + location.pathname).replace(/\/$/, '');
    const name = s.warkopName || 'Mampir Dulu!';
    const link = isCh ? `${site}/?tantangan=${s.challenge.date}&skor=${Math.round(s.lastSummary?.profit || 0)}${s.warkopName ? '&dari=' + encodeURIComponent(s.warkopName) : ''}` : site;
    const text = isCh ? `Tantangan Harian Mampir Dulu!: untung ${money(s.lastSummary?.profit || 0)} dalam sehari. Bisa lebih dari aku? Coba tantangan yang sama: ${link}`
      : `${name} sudah buka hari ke-${s.lastSummary?.day || s.day}, saldo ${money(s.saldo)}. Bisa lebih dari aku? Main gratis: ${link}`;
    const kind = isCh ? 'challenge' : 'progress';
    const el = this.open(`<button class="close">✕</button><h2>📸 ${isCh ? 'Tantang Teman' : 'Kartu Story'}</h2><p class="muted">${isCh ? 'Kirim kartunya, lalu tempel tautan supaya temanmu main tantangan yang sama.' : 'Simpan atau bagikan ke Story kamu.'}</p><img class="share-prev" src="${url}" alt="kartu">
      <div class="row" style="gap:8px"><button class="big-btn teal" data-a="share" style="flex:1">Bagikan</button><a class="big-btn ghost" data-a="save" style="flex:1;text-align:center;text-decoration:none" download="mampir-dulu-${isCh ? 'tantangan-' + s.challenge.date : 'hari-' + s.day}.png" href="${url}">Simpan</a></div>
      ${isCh ? `<button class="big-btn ghost" data-a="copy" style="width:100%;margin-top:8px">🔗 Salin Tautan Tantangan</button>` : ''}`, { cls: 'sheet card', onClose: back });
    el.querySelector('[data-a="save"]').addEventListener('click', () => track('share_card', { kind, method: 'save' }));
    const cp = el.querySelector('[data-a="copy"]'); if (cp) cp.onclick = async () => {
      try { await navigator.clipboard.writeText(text); this.toast('Tautan tersalin. Tempel di chat atau stiker tautan story.', 'good', 3); } catch (e) { prompt('Salin tautan ini:', link); }
      track('share_card', { kind, method: 'copy' });
    };
    el.querySelector('[data-a="share"]').onclick = async () => {
      try {
        const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
        const file = new File([blob], 'mampir-dulu.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { track('share_card', { kind, method: 'share' }); await navigator.share({ files: [file], title: 'Mampir Dulu!', text }); }
        else if (navigator.share) { track('share_card', { kind, method: 'share_text' }); await navigator.share({ title: 'Mampir Dulu!', text }); }
        else this.toast('Perangkat ini belum bisa langsung bagikan. Pakai tombol Simpan ya.', 'warn', 3.2);
      } catch (e) { /* dibatalkan */ }
    };
  }
}
Object.assign(UI.prototype, Ekstra);

function lsHas() { try { return !!localStorage.getItem('mampirdulu.save.v1'); } catch (e) { return false; } }
function set(sel, txt) { const el = $(sel); if (el && el.textContent !== txt) el.textContent = txt; }
function esc(t) { return String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function money(n) { n = Math.round(n || 0); return (n < 0 ? '−' : '') + rp(Math.abs(n)); }
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function idDate(d) { const [y, m, dd] = d.split('-').map(Number); return `${dd} ${BULAN[m - 1] || ''} ${y}`; }
function weatherHint(w) { return { cerah: 'Pembeli normal', panas: 'Es teh laris', mendung: 'Kopi & gorengan naik', hujan: 'Gorengan & kopi laris, sepi', hujanDeras: 'Sepi, tapi ojol rame' }[w]; }

// Kartu story 9:16 (1080×1920): nama warkop, saldo, bintang, gelar, ajakan & alamat game
export function makeShareCard(s) {
  const W = 1080, H = 1920, isCh = s.mode === 'tantangan' && s.challenge;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  if (isCh) { g.addColorStop(0, '#3b2a6b'); g.addColorStop(0.5, '#c2506a'); g.addColorStop(1, '#ff9a5a'); }
  else { g.addColorStop(0, '#ff9a5a'); g.addColorStop(0.5, '#e2553a'); g.addColorStop(1, '#5b1f3c'); }
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.08; x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc((i * 263) % W, (i * 419) % H, 30 + (i % 5) * 12, 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1;
  x.textAlign = 'center';
  // logo kecil
  x.save(); x.translate(W / 2, 150); x.rotate(-0.05);
  x.font = '900 96px system-ui'; x.lineWidth = 16; x.strokeStyle = '#7a2412'; x.strokeText('Mampir Dulu!', 0, 0); x.fillStyle = '#fff'; x.fillText('Mampir Dulu!', 0, 0);
  x.restore();
  x.fillStyle = 'rgba(255,255,255,.9)'; x.font = '800 34px system-ui'; x.fillText(isCh ? '🏆 TANTANGAN HARIAN · ' + idDate(s.challenge.date).toUpperCase() : 'SIMULATOR WARKOP', W / 2, 235);
  // papan nama warkop
  const name = (s.warkopName || 'Mampir Dulu!').toUpperCase();
  x.save(); x.translate(W / 2, 380); x.rotate(-0.02);
  x.fillStyle = 'rgba(0,0,0,.25)'; roundRect(x, -420, -82, 840, 170, 26); x.fill();
  x.fillStyle = '#7a4626'; x.fillRect(-360, -150, 14, 80); x.fillRect(346, -150, 14, 80);
  x.fillStyle = '#c0392b'; roundRect(x, -430, -95, 860, 170, 26); x.fill();
  x.strokeStyle = '#ffce54'; x.lineWidth = 6; roundRect(x, -410, -77, 820, 134, 18); x.stroke();
  let fs = 92; x.font = `900 ${fs}px system-ui`; while (fs > 40 && x.measureText(name).width > 760) { fs -= 2; x.font = `900 ${fs}px system-ui`; }
  x.fillStyle = '#fff8e7'; x.fillText(name, 0, 18 + fs * 0.12);
  x.restore();
  // ilustrasi
  x.save(); x.translate(W / 2, 700);
  x.fillStyle = 'rgba(255,255,255,.15)'; x.beginPath(); x.ellipse(0, 60, 380, 70, 0, 0, Math.PI * 2); x.fill();
  x.save(); x.translate(-200, 20); x.scale(5, 5); drawBowl(x, { style: 'goreng', telur: true, cabai: 1, kornet: false }, 0.3, true); x.restore();
  x.save(); x.translate(200, 70); x.scale(5.5, 5.5); drawGlass(x, 'kopiSusu', null, 1, 0.3); x.restore();
  x.save(); x.translate(0, 110); x.scale(4, 4); drawGorengan(x, 'bakwan', 1, 100, 0.5); x.restore();
  x.save(); x.translate(320, -110); x.scale(3, 3); drawCat(x, 0, 0, 1, 0, true); x.restore();
  x.restore();
  // panel
  x.fillStyle = '#fff8ec'; roundRect(x, 90, 900, W - 180, 760, 50); x.fill();
  const L = s.lastSummary || {};
  const totalStars = Object.values(s.records?.days || {}).reduce((a, d) => a + (d.stars || 0), 0);
  const found = Object.keys(D.RECIPES).filter(k => s.recipes[k]).length, recTotal = Object.keys(D.RECIPES).length;
  x.fillStyle = '#6d4c41'; x.font = '800 40px system-ui';
  if (isCh) {
    const ch = G.challengeOf(s.challenge.date);
    x.fillText(ch.title, W / 2, 990);
    x.fillStyle = '#8d6e63'; x.font = '800 34px system-ui'; x.fillText('Untung dalam satu hari', W / 2, 1060);
    x.fillStyle = (L.profit || 0) >= 0 ? '#2e7d32' : '#c62828'; x.font = '900 120px system-ui'; x.fillText(money(L.profit), W / 2, 1185);
    x.fillStyle = '#ffb300'; x.font = '900 70px system-ui'; x.fillText('★'.repeat(L.stars || 1) + '☆'.repeat(3 - (L.stars || 1)), W / 2, 1275);
    const st = [['🧑‍🤝‍🧑 Pembeli dilayani', String(L.served || 0)], ['⚡ Combo terbaik', 'x' + (L.bestCombo || 0)], ['😠 Pembeli kabur', String(L.angry || 0)]];
    x.font = '800 42px system-ui';
    st.forEach(([a, b], i) => { const y = 1380 + i * 74; x.textAlign = 'left'; x.fillStyle = '#6d4c41'; x.fillText(a, 160, y); x.textAlign = 'right'; x.fillStyle = '#2b1d16'; x.fillText(b, W - 160, y); });
  } else {
    const bab = s.babak || 1;
    x.fillText(s.ended === 'menang' ? ({ 1: '🔑 Kios di ujung gang jadi milikku!', 2: '🌙 Warkop 24 jam terwujud!' }[bab] || '🏪 Modal cabang kedua terkumpul!') : `Hari ke-${L.day || s.day} · ${D.BABAKS[bab].name}`, W / 2, 990);
    x.fillStyle = '#8d6e63'; x.font = '800 34px system-ui'; x.fillText('Saldo warung', W / 2, 1060);
    x.fillStyle = '#2b1d16'; x.font = '900 120px system-ui'; x.fillText(money(s.saldo), W / 2, 1185);
    x.fillStyle = '#e2553a'; x.font = '900 48px system-ui'; x.fillText(`“${G.title(s)}”`, W / 2, 1265);
    const st = [['⭐ Bintang terkumpul', String(totalStars)], ['🧑‍🤝‍🧑 Pembeli dilayani', String(s.totals.served)], ['📖 Resep rahasia', `${found}/${recTotal}`]];
    x.font = '800 42px system-ui';
    st.forEach(([a, b], i) => { const y = 1380 + i * 74; x.textAlign = 'left'; x.fillStyle = '#6d4c41'; x.fillText(a, 160, y); x.textAlign = 'right'; x.fillStyle = '#2b1d16'; x.fillText(b, W - 160, y); });
  }
  x.textAlign = 'center';
  // ajakan
  x.fillStyle = '#fff'; x.font = '900 78px system-ui'; x.lineWidth = 12; x.strokeStyle = 'rgba(90,20,30,.5)';
  x.strokeText('Bisa lebih dari aku?', W / 2, 1760); x.fillText('Bisa lebih dari aku?', W / 2, 1760);
  const host = (D.CONFIG.siteUrl || location.origin).replace(/^https?:\/\//, '').replace(/\/$/, '');
  x.fillStyle = '#ffe9a8'; x.font = '800 40px system-ui';
  x.fillText(isCh ? `${host} → 🏆 Tantangan Harian` : `Main gratis di ${host}`, W / 2, 1840);
  return c;
}
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

function ticketIcon() {
  const c = document.createElement('canvas'); c.width = c.height = 90; const x = c.getContext('2d');
  x.translate(45, 10); x.rotate(-0.08);
  x.fillStyle = 'rgba(0,0,0,.2)'; rr(x, -26, 4, 54, 70, 5); x.fill();
  x.fillStyle = '#fffdf5'; rr(x, -28, 0, 54, 70, 5); x.fill();
  x.fillStyle = '#e2553a'; rr(x, -28, 0, 54, 14, 5); x.fill(); x.fillRect(-28, 7, 54, 7);
  x.fillStyle = '#fff'; x.font = '900 9px system-ui'; x.fillText('#2 Pembeli', -24, 10);
  x.fillStyle = '#3e2723'; x.font = '800 7px system-ui'; x.fillText('Mi Rebus + Telur', -24, 26);
  [['✓Mi', 1], ['✓Telur', 1], ['○Rebus', 0]].forEach(([t, ok], i) => { x.fillStyle = ok ? '#c8e6c9' : '#f1e7da'; rr(x, -24 + i * 17, 30, 16, 9, 3); x.fill(); x.fillStyle = ok ? '#1b5e20' : '#6d4c41'; x.font = '700 5.5px system-ui'; x.fillText(t, -23 + i * 17, 37); });
  x.fillStyle = '#3e2723'; x.font = '800 7px system-ui'; x.fillText('Es Teh', -24, 52); x.fillStyle = '#2e9b3e'; rr(x, 6, 45, 18, 9, 4); x.fill(); x.fillStyle = '#fff'; x.font = '900 5.5px system-ui'; x.fillText('SIAP', 9, 51.5);
  return c.toDataURL();
}

// Lukisan layar judul: gerobak warkop senja, uap, lampu, kucing, motor lewat
export function drawTitleArt(x, w, h, t, cyAt) {
  const cy0 = cyAt ?? h * 0.56;
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b1d4a'); g.addColorStop(0.45, '#c2506a'); g.addColorStop(0.75, '#ff9a5a'); g.addColorStop(1, '#ffcf7a');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // sinar berputar
  x.save(); x.translate(w / 2, h * 0.5); x.rotate(t * 0.05); x.globalAlpha = 0.08; x.fillStyle = '#fff';
  for (let i = 0; i < 14; i++) { x.rotate(Math.PI * 2 / 14); x.beginPath(); x.moveTo(0, 0); x.lineTo(-40, -Math.max(w, h)); x.lineTo(40, -Math.max(w, h)); x.fill(); }
  x.restore(); x.globalAlpha = 1;
  // bintang
  x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 30; i++) { const sx = (i * 137) % w, sy = (i * 71) % (h * 0.35); if ((t * 1.5 + i) % 4 > 0.5) x.fillRect(sx, sy, 1.6, 1.6); }
  // siluet rumah
  x.fillStyle = '#3a2a4a'; const base = cy0 + h * 0.1;
  for (let i = 0, px = -20; px < w + 40; i++) { const bw = 60 + (i * 37) % 50, bh = 60 + (i * 53) % 70; x.fillRect(px, base - bh, bw, bh); x.fillStyle = 'rgba(255,214,130,.85)'; for (let j = 0; j < 3; j++) if ((i + j) % 2) x.fillRect(px + 10 + j * 16, base - bh + 14, 8, 10); x.fillStyle = '#3a2a4a'; px += bw + 4; }
  x.fillStyle = '#2a1f33'; x.fillRect(0, base, w, h - base);
  // motor lewat
  const mx = ((t * 120) % (w + 300)) - 150; x.fillStyle = '#1a1424'; x.beginPath(); x.arc(mx, base + 18, 8, 0, 7); x.arc(mx + 34, base + 18, 8, 0, 7); x.fill(); x.fillRect(mx - 4, base + 2, 40, 10);
  x.fillStyle = 'rgba(255,240,180,.6)'; x.beginPath(); x.moveTo(mx + 40, base + 6); x.lineTo(mx + 110, base - 6); x.lineTo(mx + 110, base + 22); x.fill();
  // gerobak warkop
  const cw = Math.min(360, w * 0.86), cx = w / 2 - cw / 2, cy = cy0;
  x.fillStyle = '#7a4626'; x.fillRect(cx + 10, cy - 120, 8, 140); x.fillRect(cx + cw - 18, cy - 120, 8, 140);
  for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#e2553a' : '#fff4e6'; x.fillRect(cx + i * cw / 10, cy - 140, cw / 10 + 1, 30); x.beginPath(); x.moveTo(cx + i * cw / 10, cy - 110); x.quadraticCurveTo(cx + (i + 0.5) * cw / 10, cy - 96, cx + (i + 1) * cw / 10, cy - 110); x.fill(); }
  // lampu gantung
  for (let i = 0; i < 9; i++) { const lx = cx + 20 + i * (cw - 40) / 8, ly = cy - 98 + Math.sin(i / 8 * Math.PI) * 8; const on = (Math.sin(t * 3 + i) + 1) / 2; x.fillStyle = ['#ffeb3b', '#ff7043', '#81d4fa', '#aed581'][i % 4]; x.globalAlpha = 0.6 + on * 0.4; x.beginPath(); x.arc(lx, ly, 4, 0, 7); x.fill(); x.globalAlpha = 0.18 * on; x.beginPath(); x.arc(lx, ly, 14, 0, 7); x.fill(); x.globalAlpha = 1; }
  // meja gerobak
  const tg = x.createLinearGradient(0, cy, 0, cy + 70); tg.addColorStop(0, '#e9573f'); tg.addColorStop(1, '#b8402b');
  x.fillStyle = '#d79a5e'; x.fillRect(cx, cy - 6, cw, 12); x.fillStyle = tg; x.fillRect(cx + 6, cy + 6, cw - 12, 70);
  x.fillStyle = '#ffce54'; for (let i = 0; i < cw - 12; i += 24) { x.beginPath(); x.moveTo(cx + 6 + i, cy + 76); x.lineTo(cx + 18 + i, cy + 6); x.lineTo(cx + 30 + i, cy + 76); x.fill(); }
  x.fillStyle = '#fff8e7'; rr(x, w / 2 - 90, cy + 20, 180, 34, 8); x.fill(); x.fillStyle = '#c0392b'; x.font = '900 22px system-ui'; x.textAlign = 'center'; x.fillText('MAMPIR DULU!', w / 2, cy + 45);
  // hidangan di meja
  x.save(); x.translate(w / 2 - 80, cy - 8); x.scale(2.2, 2.2); drawBowl(x, { style: 'rebus', telur: true, cabai: 1, kornet: false }, t, true); x.restore();
  x.save(); x.translate(w / 2, cy - 6); x.scale(2.1, 2.1); drawBowl(x, { style: 'goreng', telur: true, cabai: 0, kornet: false }, t + 0.4, true); x.restore();
  x.save(); x.translate(w / 2 + 70, cy - 2); x.scale(2, 2); drawGlass(x, 'kopiSusu', null, 1, t); x.restore();
  x.save(); x.translate(w / 2 + 112, cy - 2); x.scale(1.8, 1.8); drawGlass(x, 'esTeh', null, 1, t); x.restore();
  x.save(); x.translate(w / 2 - 135, cy - 8); x.scale(1.6, 1.6); drawGorengan(x, 'bakwan', 1, 100, t); x.restore();
  // Pak RT si kucing
  drawCat(x, cx + cw - 30, cy - 4, 0.9, t, Math.sin(t * 0.5) > 0.6);
  // koin berkilau
  for (let i = 0; i < 6; i++) { const q = (t * 0.4 + i / 6) % 1; const px = w * (0.15 + 0.7 * ((i * 0.37) % 1)), py = h * 0.9 - q * h * 0.5; x.globalAlpha = 1 - q; const sp = Math.abs(Math.cos(t * 4 + i)); x.fillStyle = '#ffcf3f'; x.beginPath(); x.ellipse(px, py, 7 * sp + 1, 7, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
}
