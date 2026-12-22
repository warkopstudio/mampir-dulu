// ============================================================
//  MAMPIR DULU! — ANTARMUKA (HUD, pasar subuh, panel kelola, ringkasan)
// ============================================================
import * as G from './game.js';
import * as D from './data.js';
import { track } from './analytics.js';
import { iconURL, resolveLook, drawDish, drawIngredient, drawBowl, drawGlass, drawGorengan, drawCat, rr } from './art.js';

const $ = (sel, root = document) => root.querySelector(sel);
const rp = (n) => 'Rp' + G.fmt(n);
const WICON = { cerah: '☀️', panas: '🥵', mendung: '⛅', hujan: '🌧️', hujanDeras: '⛈️' };
const REC_LEVEL = { mi: 20, telur: 14, cabai: 12, tepung: 14, tempe: 12, pisang: 10, minyak: 40, kopi: 14, susu: 8, teh: 16, es: 12, gas: 60, keju: 0, kornet: 0, jahe: 0, aren: 0 };

export class UI {
  constructor(app) {
    this.app = app; this.titleId = 0; this.overlay = $('#overlay'); this.shownSaldo = null; this.modal = null; this.ojekEls = {};
    $('#bMisi').onclick = () => { app.audio.play('page'); this.showMisi(); };
    $('#bKelola').onclick = () => { app.audio.play('page'); this.showKelola('harga'); };
    $('#bJeda').onclick = () => { app.audio.play('page'); this.showPause(); };
  }
  get s() { return this.app.s; }
  paused() { return !!this.modal && !this.modalClear; }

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
    set('#hDay', `Hari ${s.day}/${D.GOAL.days}`);
    set('#hDate', `${G.dateLabel(s.day)} · ${G.isTanggalTua(s.day) ? 'tanggal tua' : 'tanggal muda'}`);
    set('#hClock', G.clockLabel(s.minute));
    const ph = G.currentPhase(s);
    set('#hPhase', s.phase === 'tutup' ? 'Tutup' : ph ? ph.name : '');
    set('#hSaldo', rp(this.shownSaldo));
    $('#hGoal').style.width = Math.max(2, Math.min(100, s.saldo / D.GOAL.target * 100)) + '%';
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
    const c = this.overlay.querySelector('.close'); if (c) c.onclick = () => this.close();
    return this.overlay.firstElementChild;
  }
  close() {
    this.overlay.className = 'hidden'; this.overlay.innerHTML = ''; this.modal = null; this.modalClear = false;
    const cb = this.onClose; this.onClose = null; cb && cb();
  }

  // ---------------- Judul & intro ----------------
  showTitle(hasSave) {
    const s = this.s;
    const el = this.open(`<div class="title-wrap"><canvas id="titleArt"></canvas>
      <div class="title-ui">
        <div class="logo">Mampir<br>Dulu!<small>SIMULATOR WARKOP</small></div>
        <p class="tagline">Dari teras kos ke kios di ujung gang.<br>Bisa kumpulkan sejuta dalam 14 hari?</p>
        <div class="title-btns">
          ${hasSave ? `<button class="big-btn green pulse" data-a="cont">▶ Lanjutkan · Hari ${s.day}</button><button class="big-btn ghost" data-a="new">Mulai Baru</button>` : `<button class="big-btn green pulse" data-a="new">▶ Mulai</button>`}
          <div class="row" style="gap:8px"><button class="big-btn ghost" data-a="how" style="flex:1">📖 Cara Main</button><button class="big-btn ghost" data-a="set" style="flex:1">⚙ Pengaturan</button></div>
          <button class="big-btn ghost follow" data-a="follow">📺 Ikuti Kami · Kos Tanggal Tua</button>
        </div>
        <div class="ver">v${D.VERSION} · versi uji · semua gambar & suara dibuat dengan kode</div>
      </div></div>`, { cls: 'title-sheet', clear: false });
    this.titleAnim(el.querySelector('#titleArt'));
    el.querySelector('[data-a="new"]').onclick = () => {
      this.app.audio.init();
      if (hasSave && !confirm('Mulai dari awal? Progres sekarang akan hilang.')) return;
      this.app.newGame(); this.showIntro();
    };
    const c = el.querySelector('[data-a="cont"]'); if (c) c.onclick = () => { this.app.audio.init(); this.app.resume(); };
    el.querySelector('[data-a="how"]').onclick = () => { this.app.audio.init(); this.showHowTo(() => this.showTitle(hasSave)); };
    el.querySelector('[data-a="set"]').onclick = () => { this.app.audio.init(); this.showSettings(() => this.showTitle(hasSave)); };
    el.querySelector('[data-a="follow"]').onclick = () => { this.app.audio.init(); this.showFollow(() => this.showTitle(hasSave)); };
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
      ${this.linkBtn('youtube', '▶ Tonton di YouTube', 'red')}
      ${this.linkBtn('instagram', '📷 Instagram', 'ghost')}
      ${this.linkBtn('tiktok', '🎵 TikTok', 'ghost')}
      <p class="muted" style="margin-top:10px">Kode rahasia game kadang diselipkan di video. Ketik di Kelola → Resep.</p>`, { cls: 'sheet card', onClose: back });
    this.bindPromo(el, 'follow');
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
  feedbackBtn() { return D.CONFIG.feedbackUrl ? `<a class="big-btn ghost" data-fb href="${D.CONFIG.feedbackUrl}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin-top:8px">💬 Kasih Masukan</a>` : ''; }
  bindFeedback(root, where) { const a = root.querySelector('[data-fb]'); if (a) a.addEventListener('click', () => { track('feedback_tap', { where }); this.app.save(); }); }
  // ---------------- Jeda ----------------
  showPause() {
    const s = this.s;
    const el = this.open(`<h2>⏸ Jeda</h2><p class="muted">Hari ${s.day} · jam ${G.clockLabel(s.minute)} · progres tersimpan otomatis.</p>
      <button class="big-btn green" data-a="cont" style="width:100%">▶ Lanjutkan</button>
      <button class="big-btn ghost" data-a="set" style="width:100%;margin-top:8px">⚙ Pengaturan</button>
      ${this.feedbackBtn()}
      <button class="big-btn ghost" data-a="quit" style="width:100%;margin-top:8px">💾 Simpan & Keluar ke Menu</button>`, { cls: 'sheet card' });
    el.querySelector('[data-a="cont"]').onclick = () => { this.close(); };
    el.querySelector('[data-a="set"]').onclick = () => this.showSettings(() => this.showPause());
    el.querySelector('[data-a="quit"]').onclick = () => { this.app.save(); this.app.exitPoint(); this.showTitle(true); };
    this.bindFeedback(el, 'pause');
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
      drawTitleArt(ctx, w, h, t);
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
      <div class="box"><b>Tujuan:</b> kumpulkan <b>Rp1.000.000</b> dalam <b>14 hari</b> untuk sewa kios di ujung gang. Hari-hari awal sengaja pelan; makin lama makin ramai.</div>`, { cls: 'sheet card', onClose: back });
  }
  settingsHTML() {
    const st = this.s.settings;
    const v = (k, d) => Math.round((st[k] ?? d) * 100);
    return `<div class="slider"><span>🎵 Musik</span><input type="range" min="0" max="100" data-v="musicVol" value="${st.music === false ? 0 : v('musicVol', 0.6)}"></div>
      <div class="slider"><span>🔊 Efek suara</span><input type="range" min="0" max="100" data-v="sfxVol" value="${v('sfxVol', 0.8)}"></div>
      <div class="slider"><span>🌧️ Suasana</span><input type="range" min="0" max="100" data-v="ambVol" value="${v('ambVol', 0.6)}"></div>
      <div class="switch"><span>📳 Getar</span><input type="checkbox" id="sVib" ${st.vib !== false ? 'checked' : ''}></div>
      <div class="switch"><span>🪶 Mode ringan <small style="display:block;font-weight:600;opacity:.7">Kurangi uap, partikel & animasi latar untuk HP lama</small></span><input type="checkbox" id="sLite" ${st.lite ? 'checked' : ''}></div>`;
  }
  bindSettings(root) {
    const st = this.s.settings;
    root.querySelectorAll('[data-v]').forEach(inp => inp.oninput = () => {
      st[inp.dataset.v] = +inp.value / 100; st.sound = true; if (inp.dataset.v === 'musicVol') st.music = +inp.value > 0;
      this.app.applyAudioSettings(); this.app.save();
      if (inp.dataset.v !== 'musicVol') this.app.audio.play(inp.dataset.v === 'sfxVol' ? 'coin' : 'tap');
    });
    const vb = root.querySelector('#sVib'); if (vb) vb.onchange = (e) => { st.vib = e.target.checked; this.app.save(); };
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
      el.querySelector('[data-a="next"]').onclick = () => { this.app.audio.play('page'); i++; if (i < slides.length) render(); else this.showPasar(); };
    };
    render();
  }

  // ---------------- Pasar subuh ----------------
  showPasar() {
    const s = this.s;
    const m = s.market;
    const muda = !G.isTanggalTua(s.day);
    const ev = s.event && D.EVENTS[s.event];
    const bor = s.borongan ? D.BORONGAN.find(b => b.id === s.borongan.id) : null;
    const notice = D.BORONGAN.find(b => b.notice === s.day && !s.boronganDone[b.id]);
    const disc = G.vendorDisc(s);
    const tier = D.VENDOR.tiers.filter(t => s.vendor.pts >= t.pts).length;
    const buSri = { seed: 77, outfit: 'ibu', female: true, skin: 2, face: 0, hair: 'kerudung', kerudungCol: 1, clothCol: 3 };
    const list = Object.keys(D.INGREDIENTS).filter(k => !D.INGREDIENTS[k].rare || (k === 'aren' && s.recipes.kopiAren));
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
      <div class="row between"><div><h2>🌅 Pasar Subuh</h2><div class="muted">Hari ${s.day} dari ${D.GOAL.days} · ${G.dateLabel(s.day)} · ${muda ? 'tanggal muda 💸' : 'tanggal tua 🪫'}</div></div>
      <div style="text-align:right"><div class="muted">Saldo</div><b style="font-size:18px" id="pSaldo">${rp(s.saldo)}</b></div></div>
      <div class="kiosk-progress"><span style="width:${Math.min(100, s.saldo / D.GOAL.target * 100)}%"></span><em>Kios: ${rp(s.saldo)} / ${rp(D.GOAL.target)}</em></div>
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
    el.querySelector('[data-a="open"]').onclick = () => {
      if (s.inv.gas <= 0) { this.toast('Gas habis! Beli gas dulu.', 'warn'); return; }
      this.close(); this.app.openShop();
    };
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
      <div class="kiosk-progress"><span style="width:${Math.min(100, s.saldo / D.GOAL.target * 100)}%"></span><em>${rp(s.saldo)} / ${rp(D.GOAL.target)} · sisa ${Math.max(0, D.GOAL.days - s.day + (s.phase === 'pasar' ? 1 : 0))} hari</em></div>`, { cls: 'sheet card', onClose: back });
  }

  // ---------------- Kelola ----------------
  showKelola(tab = 'harga', back) {
    const s = this.s;
    const tabs = [['harga', '💰 Harga'], ['upgrade', '🔧 Upgrade'], ['resep', '📖 Resep'], ['utang', '📒 Utang'], ['stok', '📦 Stok'], ['lain', '⚙ Lainnya']];
    const el = this.open(`<button class="close">✕</button><h2>Kelola Warung</h2><p class="muted">${s.phase === 'buka' ? 'Waktu berhenti selama panel ini terbuka.' : ''}</p>
      <div class="tabs">${tabs.map(([id, l]) => `<button data-t="${id}" class="${id === tab ? 'on' : ''}">${l}</button>`).join('')}</div><div id="kBody"></div>`, { onClose: back });
    el.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { this.app.audio.play('page'); el.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b)); this.kelolaTab(b.dataset.t, $('#kBody', el)); });
    this.kelolaTab(tab, $('#kBody', el));
  }
  kelolaTab(tab, body) {
    const s = this.s;
    if (tab === 'harga') {
      const items = [...Object.keys(D.MENU), ...Object.keys(D.RECIPES).filter(k => s.recipes[k])];
      const costOf = (k) => {
        const mp = (i) => s.market.prices[i] / D.INGREDIENTS[i].pack;
        const m = { miGoreng: mp('mi'), miRebus: mp('mi'), miNyemek: mp('mi'), telur: mp('telur'), gorengan: mp('tepung') + mp('minyak'), kopiHitam: mp('kopi'), kopiSusu: mp('kopi') + mp('susu'), esTeh: mp('teh') + mp('es'),
          miSetan: mp('mi') + mp('telur') + mp('cabai') * 2, miKornet: mp('mi') + mp('telur') + mp('kornet'), bakwanKeju: mp('tepung') + mp('keju') + mp('minyak'), kopiJahe: mp('kopi') + mp('jahe'), kopiAren: mp('kopi') + mp('susu') + mp('aren'), tehTarik: mp('teh') + mp('es') + mp('susu') };
        return m[k] || 0;
      };
      body.innerHTML = `<p class="muted">Harga lebih mahal dari wajar = pembeli lebih sedikit. Lebih murah = warung makin ramai, tapi untung tipis. Pembeli kantoran tidak terlalu peduli harga.</p>
        ${items.map(k => { const def = D.MENU[k] || D.RECIPES[k]; const icon = D.MENU[k] ? (def.station === 'mi' ? (k === 'telur' ? iconURL('ing', 'telur', 68) : iconURL('dish', `mi:${k.replace('mi', '').toLowerCase()}:t0:c0:k0`, 68)) : def.station === 'wok' ? iconURL('dish', 'gr:bakwan', 68) : iconURL('dish', 'dr:' + k, 68)) : iconURL('dish', def.dish, 68);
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
      body.innerHTML = `<p class="muted">Upgrade langsung terlihat di warung. Kios di ujung gang butuh ${rp(D.GOAL.target)}, jadi pilih yang paling cepat balik modal.</p>` + D.UPGRADES.map(u => {
        const own = s.upgrades[u.id], lock = s.day < u.day || (u.req && !s.upgrades[u.req]);
        return `<div class="upg ${own ? 'owned' : ''} ${lock ? 'locked' : ''}"><div><div class="nm">${u.name}</div><div class="ds">${u.desc}${lock ? ` · <b>terbuka hari ${u.day}</b>` : ''}</div></div>
          ${own ? '<b>✓ Dimiliki</b>' : `<button class="sbtn ${s.saldo >= u.cost && !lock ? 'green' : ''}" data-u="${u.id}" ${lock ? 'disabled' : ''}>${rp(u.cost)}</button>`}</div>`;
      }).join('') + `<div class="soon"><span class="lock">🔒</span><div><b>Kios di Ujung Gang</b><div class="muted" style="color:#cfd8dc">Butuh ${rp(D.GOAL.target)}. Bisnis berikutnya: <i>Segera</i></div></div></div>`;
      body.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const r = G.buyUpgrade(s, b.dataset.u); if (!r.ok) { this.toast(r.msg, 'warn'); this.app.audio.play('nope'); } else { this.toast('Upgrade terpasang! ✨', 'good'); this.kelolaTab('upgrade', body); this.app.save(); } });
    } else if (tab === 'resep') this.resepTab(body);
    else if (tab === 'utang') {
      const tot = s.debts.reduce((a, d) => a + d.amount, 0);
      body.innerHTML = `<h3>📒 Buku Utang</h3><p class="muted">Tanggal muda, yang ngutang lebih sering bayar. Ada juga yang tiba-tiba pindah kos...</p>
        <div class="box"><div class="stat total"><span>Total piutang</span><span>${rp(tot)}</span></div></div>
        ${s.debts.length ? s.debts.map(d => `<div class="debt"><img src="${d.ktt ? iconURL('person', resolveLook({ look: d.look, ktt: d.ktt }), 80) : iconURL('person', d.look, 80)}" alt=""><div style="flex:1"><b>${d.name}</b><div class="muted">sejak hari ${d.day}</div></div><b>${rp(d.amount)}</b></div>`).join('') : '<p>Belum ada yang ngutang. Aman!</p>'}`;
    } else if (tab === 'stok') {
      const basics = Object.keys(D.INGREDIENTS).filter(k => !D.INGREDIENTS[k].rare);
      const inDay = s.phase === 'buka' || s.phase === 'tutup';
      body.innerHTML = `<h3>📦 Stok</h3>${inDay ? `<p class="muted">Kehabisan? Titip beli ke warung sebelah. Harganya <b>+25%</b> dari pasar.</p>` : '<p class="muted">Belanja utama dilakukan di pasar subuh.</p>'}
        ${basics.map(k => { const ing = D.INGREDIENTS[k]; const p = Math.round(s.market.prices[k] * 1.25 / 100) * 100;
          return `<div class="mk" data-k="${k}"><img src="${iconURL('ing', k, 80)}" alt=""><div><div class="nm">${ing.name}</div><div class="sub">Stok: ${Math.floor(s.inv[k])} ${ing.unit}</div></div>
          ${inDay ? `<button class="sbtn" data-b="${k}">+${ing.pack}<br><small>${rp(p)}</small></button>` : ''}</div>`; }).join('')}
        ${['keju', 'kornet', 'jahe', 'aren'].filter(k => s.inv[k] > 0).map(k => `<div class="mk"><img src="${iconURL('ing', k, 80)}"><div><div class="nm">${D.INGREDIENTS[k].name}</div><div class="sub">Stok: ${Math.floor(s.inv[k])}</div></div><span></span></div>`).join('')}`;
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
        <p class="muted">Mampir Dulu! v${D.VERSION} · versi uji. Gambar, musik & suara dibuat dengan kode. Merek di game ini fiktif.</p>`;
      this.bindSettings(body);
      $('#sReset', body).onclick = () => { if (confirm('Yakin mulai ulang? Semua progres hilang.')) { this.close(); this.app.newGame(); this.showIntro(); } };
    }
  }

  resepTab(body) {
    const s = this.s;
    const found = Object.keys(D.RECIPES).filter(k => s.recipes[k]).length;
    body.innerHTML = `<h3>📖 Buku Resep Rahasia (${found}/6)</h3>
      <div class="rbook">${Object.entries(D.RECIPES).map(([id, R]) => s.recipes[id]
        ? `<div class="rpage"><img src="${iconURL('dish', R.dish, 90)}" alt=""><div class="nm">${R.name}</div><div class="ds">${R.desc}</div><div class="muted">${rp(s.prices[id])}</div></div>`
        : `<div class="rpage unk"><div class="q">?</div><div class="ds"><b>${R.find === 'kode' ? '🔑 Lewat kode' : '🧪 Dapur Coba'}</b><br>${R.hint}</div></div>`).join('')}</div>
      <div class="box" style="margin-top:12px"><h3>🧪 Dapur Coba</h3><p class="muted">Pilih satu menu dasar + sampai 3 bahan. Bahan akan terpakai. Petunjuknya ada di halaman resep.</p>
        <div class="muted"><b>Menu dasar</b></div><div class="lab-pick" id="lBase"></div>
        <div class="muted" style="margin-top:6px"><b>Tambahan</b> (ketuk lagi untuk menambah, maks 3)</div><div class="lab-pick" id="lExtra"></div>
        <div class="row" style="margin-top:8px"><div id="lSel" style="flex:1;font-weight:800;font-size:12.5px"></div><button class="sbtn red" id="lTry">Coba!</button></div>
        <div id="lOut" style="margin-top:6px;font-weight:800"></div></div>
      <div class="box"><h3>🔑 Kode Rahasia</h3><p class="muted">Kode dibagikan di media sosial byLia & Kos Tanggal Tua.</p>
        <div class="row"><input class="code" id="cIn" maxlength="20" placeholder="KETIK KODE"><button class="sbtn teal" id="cGo">Pakai</button></div><div id="cOut" style="margin-top:6px;font-weight:800"></div></div>`;
    let base = null, extras = [];
    const baseIcon = (b) => b.startsWith('mi') ? iconURL('dish', `mi:${b.slice(2).toLowerCase()}:t0:c0:k0`, 60) : ['bakwan', 'tempe', 'pisang'].includes(b) ? iconURL('dish', 'gr:' + b, 60) : iconURL('dish', 'dr:' + b, 60);
    const baseName = (b) => ({ miGoreng: 'Mi Goreng', miRebus: 'Mi Rebus', miNyemek: 'Mi Nyemek', bakwan: 'Bakwan', tempe: 'Tempe', pisang: 'Pisang', kopiHitam: 'Kopi Hitam', kopiSusu: 'Kopi Susu', esTeh: 'Es Teh' })[b];
    const draw = () => {
      $('#lBase', body).innerHTML = D.LAB_BASES.map(b => `<button data-b="${b}" class="${base === b ? 'on' : ''}"><img src="${baseIcon(b)}">${baseName(b)}</button>`).join('');
      $('#lExtra', body).innerHTML = D.LAB_EXTRAS.map(e => { const n = extras.filter(x => x === e).length; return `<button data-e="${e}" class="${n ? 'on' : ''}"><img src="${iconURL('ing', e, 60)}">${D.INGREDIENTS[e].name.split(' ')[0]}${n ? ' ×' + n : ''}<span class="n">stok ${Math.floor(s.inv[e] || 0)}</span></button>`; }).join('');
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
    $('#cGo', body).onclick = () => { const r = G.redeemCode(s, $('#cIn', body).value); $('#cOut', body).innerHTML = r.ok ? `🎉 <span style="color:#2e7d32">${r.msg}</span>` : `⚠️ ${r.msg}`; if (r.ok) { track('code_redeemed', { code: String($('#cIn', body).value).trim().toUpperCase() }); this.app.save(); setTimeout(() => this.resepTab(body), 1400); } else this.app.audio.play('nope'); };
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
    const el = this.open(`<div class="ask"><img src="${iconURL('person', L, 120)}" alt=""><h3>Pembeli Es Teh Lima Jam</h3>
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
    const final = s.canWin || s.lose;
    const el = this.open(`
      <h2>🌙 Tutup Warung · Hari ${L.day}</h2><div class="muted">${G.dateLabel(L.day)} · ${L.served} pembeli dilayani${L.fast ? `, ${L.fast} dengan cepat` : ''}</div>
      <div class="box">
        <div class="stat"><span>Penjualan</span><span>${rp(L.revenue - L.ojekRev - L.borRev)}</span></div>
        ${L.ojekRev ? `<div class="stat"><span>OjekKu (setelah komisi 20%)</span><span>${rp(L.ojekRev)}</span></div>` : ''}
        ${L.borRev ? `<div class="stat"><span>Borongan</span><span>${rp(L.borRev)}</span></div>` : ''}
        ${L.missionCash + L.bonus ? `<div class="stat"><span>Bonus misi & tamu</span><span>${rp(L.missionCash + L.bonus)}</span></div>` : ''}
        <div class="stat"><span>Modal bahan terpakai</span><span>−${rp(L.cogs)}</span></div>
        ${L.wasteVal ? `<div class="stat"><span>Bahan terbuang</span><span>−${rp(L.wasteVal)}</span></div>` : ''}
        <div class="stat"><span>Setoran teras & listrik</span><span>−${rp(L.fixed)}</span></div>
        ${L.wage ? `<div class="stat"><span>Gaji Ucup</span><span>−${rp(L.wage)}</span></div>` : ''}
        <div class="stat total"><span>Untung hari ini</span><span style="color:${L.profit >= 0 ? '#2e7d32' : '#c62828'}">${L.profit >= 0 ? '' : '−'}${rp(Math.abs(L.profit))}</span></div>
      </div>
      <div class="kiosk-progress"><span style="width:0%" id="kp"></span><em>Saldo ${rp(L.saldo)} / ${rp(D.GOAL.target)}</em></div>
      <div class="box">
        ${L.missions.map(m => `<div class="row between" style="font-size:13px;font-weight:800;padding:2px 0"><span>${m.done ? '✅' : '⬜'} ${m.text}</span><span>${m.done ? '+' + rp(m.reward) : ''}</span></div>`).join('')}
      </div>
      <div class="box">
        <div class="stat"><span>🔥 Keramaian</span><span>${Math.round(L.popFrom)} → <b>${Math.round(L.popTo)}</b></span></div>
        ${s.ojek.unlocked ? `<div class="stat"><span>🛵 Rating OjekKu</span><span>★${L.ratingFrom.toFixed(1)} → <b>★${L.ratingTo.toFixed(1)}</b></span></div>` : ''}
        ${L.bestCombo > 1 ? `<div class="stat"><span>⚡ Combo terbaik</span><span>x${L.bestCombo}</span></div>` : ''}
        ${L.lost ? `<div class="stat"><span>😞 Pembeli batal</span><span>${L.lost} (${[L.lostFull && L.lostFull + ' penuh', L.lostHabis && L.lostHabis + ' stok habis', L.lostPrice && L.lostPrice + ' kemahalan'].filter(Boolean).join(', ')})</span></div>` : ''}
        ${L.angry ? `<div class="stat"><span>😠 Kabur karena lama</span><span>${L.angry}</span></div>` : ''}
        ${L.utang ? `<div class="stat"><span>📒 Utang baru</span><span>${rp(L.utang)}</span></div>` : ''}
        ${L.bor ? `<div class="stat"><span>📦 Borongan</span><span>${L.bor.status === 'selesai' ? '✅ beres' : '❌ gagal'}</span></div>` : ''}
        ${L.waste.length ? `<p class="muted">Terbuang: ${L.waste.join(', ')}.</p>` : ''}
      </div>
      ${final ? '' : `<div class="teaser">${L.teaser || 'Besok hari baru. Pembeli baru, cerita baru.'}</div>`}
      ${!final && nu ? `<div class="box"><b>🔧 Upgrade berikutnya: ${nu.name}</b><p class="muted" style="margin:2px 0">${nu.desc}</p><b>${s.saldo >= nu.cost ? '✅ Saldo cukup! Beli di pasar besok.' : `Kurang ${rp(nu.cost - s.saldo)} lagi`}</b></div>` : ''}
      <div class="footer">
        ${s.canWin ? `<button class="big-btn green pulse" data-a="win">🔑 Sewa Kios Sekarang!</button><div style="height:8px"></div><button class="big-btn ghost" data-a="share">Bagikan kartu hari ini</button>`
          : s.lose ? `<button class="big-btn" data-a="next">Lihat Akhir Cerita</button>`
          : `<button class="big-btn green pulse" data-a="next">Lanjut ke Hari Berikutnya →</button><div style="height:8px"></div><div class="row" style="gap:8px"><button class="big-btn ghost" data-a="share" style="flex:1">📸 Bagikan Hasil</button><button class="big-btn ghost" data-a="menu" style="flex:1">🏠 Menu Utama</button></div>`}
        ${this.feedbackBtn()}
        ${!final && (D.CONFIG.promoDays || []).includes(L.day) && D.CONFIG.links.youtube ? `<a class="promo-line" data-promo="youtube" href="${D.CONFIG.links.youtube}" target="_blank" rel="noopener">Suka ceritanya? Tonton <b>Kos Tanggal Tua</b> ▶</a>` : ''}
      </div>`);
    this.bindPromo(el, 'summary'); this.bindFeedback(el, 'summary');
    const mn = el.querySelector('[data-a="menu"]'); if (mn) mn.onclick = () => { this.app.save(); this.showTitle(true); };
    setTimeout(() => { const kp = $('#kp', el); if (kp) kp.style.width = Math.min(100, L.saldo / D.GOAL.target * 100) + '%'; }, 120);
    const nx = el.querySelector('[data-a="next"]'); if (nx) nx.onclick = () => { if (L.day === 1 && !final) this.maybeInstallPrompt(() => this.app.nextDay()); else this.app.nextDay(); };
    const w = el.querySelector('[data-a="win"]'); if (w) w.onclick = () => { track('game_win', { day: s.day, saldo: Math.round(s.saldo) }); G.rentKiosk(s); this.app.save(); this.showEnd(); };
    const sh = el.querySelector('[data-a="share"]'); if (sh) sh.onclick = () => this.showShare(() => this.showSummary());
  }

  showEnd() {
    const s = this.s;
    const win = s.ended === 'menang';
    const found = Object.keys(D.RECIPES).filter(k => s.recipes[k]).length;
    if (win) this.app.r.confetti();
    const el = this.open(`
      <div style="text-align:center"><div style="font-size:64px">${win ? '🔑🏪' : '🌧️'}</div>
      <h2>${win ? 'Kios di Ujung Gang Jadi Milikmu!' : 'Kiosnya Disewa Orang Lain...'}</h2>
      <p>${win ? `Dalam ${s.endDay || s.day} hari, warung teras kos tumbuh jadi usaha sungguhan. Pembeli langganan ikut pindah ke kios barumu.` : `Saldo akhir ${rp(s.saldo)}. Hampir! Gang ini masih butuh warkop yang bikin orang mampir. Coba lagi dengan strategi baru.`}</p></div>
      <div class="box"><div class="stat"><span>Gelar</span><b>${G.title(s)}</b></div><div class="stat"><span>Total pembeli</span><span>${s.totals.served}</span></div>
      <div class="stat"><span>Resep rahasia</span><span>${found}/6</span></div><div class="stat"><span>Combo terbaik</span><span>x${s.totals.bestCombo}</span></div><div class="stat"><span>Saldo akhir</span><b>${rp(s.saldo)}</b></div></div>
      <div class="soon"><span class="lock">🔒</span><div><b>Bisnis berikutnya: Segera</b><div style="color:#cfd8dc;font-size:12px">Laundry kiloan? Konter pulsa? Warteg? Tunggu kabarnya di media sosial byLia.</div></div></div>
      ${this.linkBtn('youtube', '▶ Tonton Kos Tanggal Tua sambil menunggu', 'red')}
      <div class="footer"><button class="big-btn green" data-a="share">📸 Bagikan Kartu</button><div style="height:8px"></div><button class="big-btn ghost" data-a="again">Main Lagi dari Awal</button>${this.feedbackBtn()}</div>`);
    this.bindPromo(el, 'end'); this.bindFeedback(el, 'end');
    if (!win && !s.loseTracked) { s.loseTracked = true; track('game_lose', { day: s.day, saldo: Math.round(s.saldo) }); }
    el.querySelector('[data-a="share"]').onclick = () => this.showShare(() => this.showEnd());
    el.querySelector('[data-a="again"]').onclick = () => { this.app.newGame(); this.showIntro(); };
  }

  // ---------------- Kartu bagikan ----------------
  async showShare(back) {
    const s = this.s;
    const cv = makeShareCard(s);
    const url = cv.toDataURL('image/png');
    const el = this.open(`<button class="close">✕</button><h2>📸 Kartu Story</h2><p class="muted">Simpan atau bagikan ke Story kamu.</p><img class="share-prev" src="${url}" alt="kartu">
      <div class="row" style="gap:8px"><button class="big-btn teal" data-a="share" style="flex:1">Bagikan</button><a class="big-btn ghost" style="flex:1;text-align:center;text-decoration:none" download="mampir-dulu-hari-${s.day}.png" href="${url}">Simpan</a></div>`, { cls: 'sheet card', onClose: back });
    el.querySelector('[data-a="share"]').onclick = async () => {
      try {
        const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
        const file = new File([blob], 'mampir-dulu.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Mampir Dulu!', text: `Warkopku sudah hari ke-${s.day}! Kamu bisa kumpulkan sejuta? ${location.origin + location.pathname}` });
        else this.toast('Perangkat ini belum bisa langsung bagikan. Pakai tombol Simpan ya.', 'warn', 3.2);
      } catch (e) { /* dibatalkan */ }
    };
  }
}

function set(sel, txt) { const el = $(sel); if (el && el.textContent !== txt) el.textContent = txt; }
function weatherHint(w) { return { cerah: 'Pembeli normal', panas: 'Es teh laris', mendung: 'Kopi & gorengan naik', hujan: 'Gorengan & kopi laris, sepi', hujanDeras: 'Sepi, tapi ojol rame' }[w]; }

export function makeShareCard(s) {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ff9a5a'); g.addColorStop(0.5, '#e2553a'); g.addColorStop(1, '#5b1f3c'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // pola
  x.globalAlpha = 0.08; x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc((i * 263) % W, (i * 419) % H, 30 + (i % 5) * 12, 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1;
  x.textAlign = 'center';
  x.save(); x.translate(W / 2, 250); x.rotate(-0.06);
  x.font = '900 150px system-ui'; x.lineWidth = 22; x.strokeStyle = '#7a2412'; x.strokeText('Mampir', 0, 0); x.strokeText('Dulu!', 0, 150); x.fillStyle = '#fff'; x.fillText('Mampir', 0, 0); x.fillText('Dulu!', 0, 150);
  x.restore();
  x.fillStyle = 'rgba(255,255,255,.9)'; x.font = '800 40px system-ui'; x.fillText('SIMULATOR WARKOP', W / 2, 470);
  // ilustrasi
  x.save(); x.translate(W / 2, 760);
  x.fillStyle = 'rgba(255,255,255,.15)'; x.beginPath(); x.ellipse(0, 60, 380, 70, 0, 0, Math.PI * 2); x.fill();
  x.save(); x.translate(-200, 20); x.scale(5, 5); drawBowl(x, { style: 'goreng', telur: true, cabai: 1, kornet: false }, 0.3, true); x.restore();
  x.save(); x.translate(200, 70); x.scale(5.5, 5.5); drawGlass(x, 'kopiSusu', null, 1, 0.3); x.restore();
  x.save(); x.translate(0, 110); x.scale(4, 4); drawGorengan(x, 'bakwan', 1, 100, 0.5); x.restore();
  x.save(); x.translate(310, -120); x.scale(3, 3); drawCat(x, 0, 0, 1, 0, true); x.restore();
  x.restore();
  // panel statistik
  const found = Object.keys(D.RECIPES).filter(k => s.recipes[k]).length;
  x.fillStyle = '#fff8ec'; roundRect(x, 90, 980, W - 180, 640, 50); x.fill();
  x.fillStyle = '#4e342e'; x.font = '900 54px system-ui';
  x.fillText(s.ended === 'menang' ? '🔑 Kios di ujung gang jadi milikku!' : `Hari ke-${s.lastSummary?.day || s.day} di teras kos`, W / 2, 1080);
  x.fillStyle = '#e2553a'; x.font = '900 46px system-ui'; x.fillText(`“${G.title(s)}”`, W / 2, 1160);
  const stats = [['💰 Saldo', 'Rp' + G.fmt(s.saldo)], ['📈 Total untung', 'Rp' + G.fmt(s.totals.profit)], ['📖 Resep rahasia', `${found}/6`], ['🧑‍🤝‍🧑 Pembeli', String(s.totals.served)], ['⚡ Combo terbaik', 'x' + s.totals.bestCombo]];
  x.font = '800 44px system-ui';
  stats.forEach(([a, b], i) => { const y = 1260 + i * 72; x.textAlign = 'left'; x.fillStyle = '#6d4c41'; x.fillText(a, 160, y); x.textAlign = 'right'; x.fillStyle = '#2b1d16'; x.fillText(b, W - 160, y); });
  // progres kios
  x.fillStyle = '#efe0c9'; roundRect(x, 160, 1640, W - 320, 40, 20); x.fill();
  x.fillStyle = '#43a047'; roundRect(x, 160, 1640, (W - 320) * Math.min(1, s.saldo / D.GOAL.target), 40, 20); x.fill();
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 46px system-ui';
  x.fillText('Bisa kalahkan aku? Main gratis di:', W / 2, 1770);
  x.font = '800 38px system-ui'; x.fillStyle = '#ffe9a8'; x.fillText((location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, ''), W / 2, 1830);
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
function drawTitleArt(x, w, h, t) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b1d4a'); g.addColorStop(0.45, '#c2506a'); g.addColorStop(0.75, '#ff9a5a'); g.addColorStop(1, '#ffcf7a');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  // sinar berputar
  x.save(); x.translate(w / 2, h * 0.5); x.rotate(t * 0.05); x.globalAlpha = 0.08; x.fillStyle = '#fff';
  for (let i = 0; i < 14; i++) { x.rotate(Math.PI * 2 / 14); x.beginPath(); x.moveTo(0, 0); x.lineTo(-40, -Math.max(w, h)); x.lineTo(40, -Math.max(w, h)); x.fill(); }
  x.restore(); x.globalAlpha = 1;
  // bintang
  x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 30; i++) { const sx = (i * 137) % w, sy = (i * 71) % (h * 0.35); if ((t * 1.5 + i) % 4 > 0.5) x.fillRect(sx, sy, 1.6, 1.6); }
  // siluet rumah
  x.fillStyle = '#3a2a4a'; const base = h * 0.66;
  for (let i = 0, px = -20; px < w + 40; i++) { const bw = 60 + (i * 37) % 50, bh = 60 + (i * 53) % 70; x.fillRect(px, base - bh, bw, bh); x.fillStyle = 'rgba(255,214,130,.85)'; for (let j = 0; j < 3; j++) if ((i + j) % 2) x.fillRect(px + 10 + j * 16, base - bh + 14, 8, 10); x.fillStyle = '#3a2a4a'; px += bw + 4; }
  x.fillStyle = '#2a1f33'; x.fillRect(0, base, w, h - base);
  // motor lewat
  const mx = ((t * 120) % (w + 300)) - 150; x.fillStyle = '#1a1424'; x.beginPath(); x.arc(mx, base + 18, 8, 0, 7); x.arc(mx + 34, base + 18, 8, 0, 7); x.fill(); x.fillRect(mx - 4, base + 2, 40, 10);
  x.fillStyle = 'rgba(255,240,180,.6)'; x.beginPath(); x.moveTo(mx + 40, base + 6); x.lineTo(mx + 110, base - 6); x.lineTo(mx + 110, base + 22); x.fill();
  // gerobak warkop
  const cw = Math.min(360, w * 0.86), cx = w / 2 - cw / 2, cy = h * 0.56;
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
