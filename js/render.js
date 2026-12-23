// ============================================================
//  MAMPIR DULU! — PANGGUNG: warung, jalan gang, pelanggan, dapur
// ============================================================
import * as G from './game.js';
import * as D from './data.js';
import { rr, ellipse, shade, drawPerson, drawCat, drawCatNap, drawDish, drawBowl, drawGorengan, drawGlass, drawSteam, drawIngredient, resolveLook, PAL, drawNasiTelur, drawRoti, drawEsCampur, drawHoki } from './art.js';

export const W = 400;
export const KH = 350;
const RH = 96; // tinggi rel tiket (potret)
export const EXH = 114; // tinggi dapur kios tambahan (Babak 2)
const SEAT_L = 92, SEAT_R = 308;

export class Renderer {
  constructor(canvas, hooks) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.hooks = hooks; // { onAsk(c), onLima(c), onTip(text), saldoPos(), onStylePick }
    this.H = 760; this.SH = this.H - KH; this.dpr = 1;
    this.regions = []; this.press = {}; this.parts = []; this.flyers = []; this.floats = []; this.coins = [];
    this.passers = []; this.bikes = []; this.t = 0; this.shake = 0;
    this.stylePot = null; this.tip = null; this.bg = null; this.bgKey = '';
    this.longTimer = null; this.down = null;
    this.rain = []; this.flash = 0;
    this.bindInput();
  }

  get kh() { return this.b2 ? KH + EXH : KH; }
  setBabak(n) { const b2 = n >= 2; if (b2 !== !!this.b2) { this.b2 = b2; this.resize(); } }
  resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    this.land = vw / vh > 1.1 && vw >= 700;
    const kh = this.kh;
    if (this.land) {
      // laptop/desktop: warung di kiri, rel tiket + dapur di kanan
      this.CW = 820;
      this.H = Math.round(Math.max(kh + 150, Math.min(this.b2 ? 780 : 700, this.CW * vh / vw)));
      this.SH = this.H;
      this.RHn = this.H - kh - 8;
      this.sceneOff = { x: 0, y: 0 }; this.railOff = { x: 412, y: 4 };
      this.kitOff = { x: 412, y: this.H - kh - this.SH };
    } else {
      this.CW = W;
      this.H = Math.round(this.b2 ? Math.max(880, Math.min(1060, W * vh / vw)) : Math.max(760, Math.min(960, W * vh / vw)));
      this.RHn = RH;
      this.SH = this.H - kh - RH;
      this.sceneOff = { x: 0, y: 0 }; this.railOff = { x: 0, y: this.SH };
      this.kitOff = { x: 0, y: RH };
    }
    const scale = Math.min(vw / this.CW, vh / this.H);
    this.cssW = this.CW * scale; this.cssH = this.H * scale; this.scale = scale;
    this.cv.style.width = this.cssW + 'px'; this.cv.style.height = this.cssH + 'px';
    this.dpr = Math.min(2, (window.devicePixelRatio || 1) * scale);
    this.cv.width = Math.round(this.CW * this.dpr); this.cv.height = Math.round(this.H * this.dpr);
    this.bgKey = ''; this.ox = 0; this.oy = 0;
  }
  S(x, y) { return { x: x + this.sceneOff.x, y: y + this.sceneOff.y }; }
  K(x, y) { return { x: x + this.kitOff.x, y: y + this.kitOff.y }; }

  // ---------------- Input ----------------
  bindInput() {
    const pos = (e) => { const r = this.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * this.CW, y: (e.clientY - r.top) / r.height * this.H }; };
    this.cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const p = pos(e); const reg = this.hit(p);
      this.down = { p, reg, t: performance.now(), fired: false };
      if (reg) { this.press[reg.id] = 1; }
      clearTimeout(this.longTimer);
      if (reg && reg.long) this.longTimer = setTimeout(() => { if (this.down && this.down.reg && this.down.reg.id === reg.id) { this.down.fired = true; const cur = this.regions.find(r => r.id === reg.id) || reg; (cur.long || reg.long)(); this.hooks.vib?.(25); } }, 480);
    });
    const up = (e) => {
      clearTimeout(this.longTimer);
      if (!this.down) return;
      const d = this.down; this.down = null;
      if (d.fired) return;
      const p = pos(e); const reg = this.hit(p);
      // wilayah ketuk dibuat ulang tiap frame, jadi bandingkan id-nya (bukan objeknya)
      if (reg && d.reg && reg.id === d.reg.id) { reg.tap(p); this.hooks.vib?.(8); }
      else if (!reg && this.stylePot != null) this.stylePot = null;
    };
    this.cv.addEventListener('pointerup', up);
    this.cv.addEventListener('pointercancel', () => { clearTimeout(this.longTimer); this.down = null; });
  }
  hit(p) {
    for (let i = this.regions.length - 1; i >= 0; i--) { const r = this.regions[i]; if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return r; }
    return null;
  }
  reg(id, x, y, w, h, tap, long) { this.regions.push({ id, x: x + this.ox, y: y + this.oy, w, h, tap, long }); }
  pressScale(id) { const v = this.press[id] || 0; return v ? 1 - 0.14 * v + 0.07 * Math.sin((1 - v) * Math.PI * 2) * v : 1; }

  // ---------------- Efek ----------------
  burst(x, y, n, opt = {}) {
    if (this.lite) n = Math.min(n, 3);
    for (let i = 0; i < n; i++) {
      const a = (opt.angle ?? -Math.PI / 2) + (Math.random() - 0.5) * (opt.spread ?? Math.PI * 1.6);
      const sp = (opt.speed ?? 80) * (0.4 + Math.random() * 0.8);
      this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: (opt.life ?? 0.7) * (0.6 + Math.random() * 0.6), col: opt.col || '#ffd54a', size: (opt.size ?? 3) * (0.6 + Math.random() * 0.8), g: opt.g ?? 200, kind: opt.kind || 'dot' });
    }
  }
  floatText(x, y, text, col = '#fff', size = 16, life = 1.1) { this.floats.push({ x, y, text, col, size, life: 0, max: life }); }
  fly(key, from, to, opt = {}) { this.flyers.push({ key, from, to, t: 0, dur: 0.38, opt }); }

  // posisi kursi & pelanggan
  seatX(i, n) { return n <= 1 ? W / 2 : SEAT_L + i * (SEAT_R - SEAT_L) / (n - 1); }
  // kios (Babak 2): 4 kursi konter di depan + 2 meja bundar x 2 kursi di belakang
  kiosSeat(i) { return i < 4 ? { x: [78, 158, 242, 322][i], y: this.counterY + 16, s: 1.22, back: false } : { x: [112, 156, 244, 288][i - 4], y: this.counterY - 40, s: 0.9, back: true }; }
  get counterY() { return this.SH - 46; }
  get streetY() { return Math.round(this.SH * 0.56); }
  custPos(s, c) {
    const n = s.cap.seats; const cy = this.counterY;
    const side = c.id % 2 ? -30 : W + 30;
    let target, pose = 'sit', scale = 1;
    // posisi tetap: kursi di tengah, antrean di kiri belakang, driver OjekKu di kanan belakang
    if (c.ojek) { const idx = s.customers.filter(x => x.ojek && x.st !== 'leave').indexOf(c); target = { x: 374 - Math.max(0, idx) * 26, y: cy - 44, s: 0.86, pose: 'stand' }; }
    else if (c.seat != null && this.b2) { const k = this.kiosSeat(c.seat); target = { x: k.x, y: k.y, s: k.s, pose: 'sit', back: k.back }; }
    else if (c.seat != null) target = { x: this.seatX(c.seat, n), y: cy + 16, s: n > 4 ? 1.22 : 1.42, pose: 'sit' };
    else { const idx = s.customers.filter(x => x.st === 'queue').indexOf(c); target = { x: 26 + idx * 26, y: cy - 44, s: 0.86, pose: 'stand' }; }
    const sy = this.streetY - 16;
    if (c.st === 'walk') {
      const p = Math.min(1, c.t / c.walkDur);
      if (p < 0.65) { const q = p / 0.65; return { x: side + (target.x - side) * q, y: sy, s: 0.55, pose: 'walk', a: 1 }; }
      const q = (p - 0.65) / 0.35;
      return { x: target.x, y: sy + (target.y - sy) * q, s: 0.55 + (target.s - 0.55) * q, pose: q > 0.8 ? target.pose : 'walk', a: 1 };
    }
    if (c.st === 'leave') {
      const p = Math.min(1, c.t / 1.5);
      if (p < 0.3) { const q = p / 0.3; return { x: target.x, y: target.y + (sy - target.y) * q, s: target.s + (0.55 - target.s) * q, pose: 'walk', a: 1 }; }
      const q = (p - 0.3) / 0.7; const out = c.id % 2 ? W + 30 : -30;
      return { x: target.x + (out - target.x) * q, y: sy, s: 0.55, pose: 'walk', a: 1 - Math.max(0, q - 0.8) * 5 };
    }
    return { ...target, a: 1 };
  }

  handleFx(s, e) {
    const SC = (x, y) => this.S(x, y);
    switch (e.t) {
      case 'served': {
        const sp = this.srcPos(e.src); const from = sp ? this.K(sp.x, sp.y) : this.K(W / 2, this.SH + 60);
        let to;
        if (e.to === 'bor') to = SC(44, this.counterY - 10);
        else { const c = s.customers.find(c => c.id === e.to); if (c) { const p = this.custPos(s, c); to = SC(p.x, p.y - 70 * p.s); } }
        if (to) this.fly(e.key, from, to);
        break;
      }
      case 'pay': {
        const c = s.customers.find(c => c.id === e.cid); if (!c) break;
        const p = this.custPos(s, c); const g = SC(p.x, p.y - 80 * p.s); const x = g.x, y = g.y;
        if (e.utang) { this.floatText(x, y - 10, `Utang Rp${G.fmt(e.utang)}`, '#ffb74d', 14); break; }
        this.floatText(x, y - 10, `+Rp${G.fmt(e.amount)}`, '#ffe066', 17);
        if (e.tip) setTimeout(() => this.floatText(x, y - 32, `Tip cepat +${G.fmt(e.tip)}`, '#7CFFB2', 12), 200);
        if (e.combo >= 2) { const m = SC(W / 2, this.SH * 0.42); this.floatText(m.x, m.y, `COMBO x${e.combo}!`, '#ff7aa8', 22 + Math.min(10, e.combo * 2), 1.3); }
        const n = Math.min(9, 3 + Math.floor(e.amount / 4000));
        for (let i = 0; i < n; i++) this.coins.push({ x: x + (Math.random() - 0.5) * 20, y, t: -i * 0.05, dur: 0.75 + Math.random() * 0.2, vx: (Math.random() - 0.5) * 120, vy: -120 - Math.random() * 80 });
        this.burst(x, y, 10, { col: '#ffe066', size: 2.5, speed: 90 });
        break;
      }
      case 'leaveAngry': { const c = s.customers.find(c => c.id === e.cid); if (c) { const p = this.custPos(s, c); const g = SC(p.x, p.y - 90); this.floatText(g.x, g.y, e.ojek ? 'Pesanan batal!' : 'Lama banget!', '#ff6b6b', 15); } this.shake = 0.25; break; }
      case 'say': {
        if (e.cid === 'cat') { const g = SC(330, this.counterY - 60); this.floatText(g.x, g.y, e.text, '#fff', 12, 1.8); break; }
        const c = s.customers.find(c => c.id === e.cid); if (c) { c._say = e.text; c._sayT = Math.min(5, Math.max(2.6, e.text.length * 0.065)); }
        break;
      }
      case 'lost': {
        const txt = e.why === 'penuh' ? 'Penuh, nggak jadi deh' : e.why === 'habis' ? `Yah, ${G.dishName(e.key).toLowerCase()} habis?` : 'Mahal amat...';
        const g = SC(e.why === 'penuh' ? 60 : 340, this.streetY - 40); this.floatText(g.x, g.y, txt, '#ffd0d0', 12, 1.6);
        break;
      }
      case 'gol': { this.golT = 3.4; this.confetti(); const g = SC(W / 2, this.SH * 0.4); this.floatText(g.x, g.y, 'GOOOL!', '#ffe066', 30, 2); break; }
      case 'cerita': this.confetti(); break;
      case 'nope': { const g = this.K(W / 2, this.SH + 12); this.floatText(g.x, g.y, e.msg, '#ffcdd2', 13, 1.4); break; }
      case 'catFed': { const g = SC(330, this.counterY - 40); this.burst(g.x, g.y, 16, { col: '#ff9ec7', size: 3, kind: 'heart' }); this.floatText(g.x, g.y - 40, 'Pak RT senang! Tip berlipat', '#ffd1e8', 13, 2); break; }
      case 'recipe': case 'upgrade': case 'borDone': this.confetti(); break;
      case 'mission': { const g = SC(W / 2, this.SH * 0.3); this.floatText(g.x, g.y, `Misi selesai! +Rp${G.fmt(e.reward)}`, '#9cff9c', 16, 1.8); break; }
      case 'mystery': { const g = SC(W / 2, this.SH * 0.36); this.floatText(g.x, g.y, e.good ? `Tamu misterius puas! +Rp${G.fmt(e.bonus)}` : 'Tamu misterius kecewa...', e.good ? '#9cff9c' : '#ff9a9a', 15, 2.2); break; }
    }
  }
  confetti() { const cols = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff8fd8']; for (let i = 0; i < 70; i++) this.parts.push({ x: Math.random() * this.CW, y: -10, vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 120, life: 0, max: 2.2 + Math.random(), col: cols[i % 5], size: 3 + Math.random() * 3, g: 30, kind: 'conf', rot: Math.random() * 6 }); }
  srcPos(src) {
    const L = this.lastLayout; if (!L || !src) return null;
    if (src.from === 'bowl') return L.bowls[src.i];
    if (src.from === 'rack') return L.rack[src.i];
    if (src.from === 'glass') return L.glasses[src.i];
    return null;
  }

  // ---------------- Gambar utama ----------------
  draw(s, dt) {
    this.t += dt; this.dt = dt;
    if (this.golT > 0) this.golT -= dt;
    const ctx = this.ctx;
    this.setBabak(s.babak || 1);
    this.regions = [];
    this.need = {};
    for (const c of s.customers) if (c.st === 'order') for (const o of c.order) if (!o.done) this.need[o.k] = (this.need[o.k] || 0) + 1;
    if (s.borongan && s.borongan.status === 'aktif') for (const k in s.borongan.need) { const l = s.borongan.need[k] - (s.borongan.got[k] || 0); if (l > 0) this.need[k] = (this.need[k] || 0) + l; }
    for (const k in this.press) { this.press[k] = Math.max(0, this.press[k] - dt * 4); if (!this.press[k]) delete this.press[k]; }
    if (this.hl && (this.hl.t -= dt) <= 0) this.hl = null;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.save();
    if (this.shake > 0) { this.shake -= dt; ctx.translate((Math.random() - 0.5) * 6 * this.shake * 4, (Math.random() - 0.5) * 4 * this.shake * 4); }
    if (this.land) { // latar kolom kanan
      const g = ctx.createLinearGradient(400, 0, this.CW, 0); g.addColorStop(0, '#3b2416'); g.addColorStop(1, '#2a190f');
      ctx.fillStyle = g; ctx.fillRect(400, 0, this.CW - 400, this.H);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(400, 0, 8, this.H);
    }
    const at = (off, fn) => { ctx.save(); ctx.translate(off.x, off.y); this.ox = off.x; this.oy = off.y; fn(); ctx.restore(); this.ox = 0; this.oy = 0; };
    at(this.sceneOff, () => this.drawScene(s, dt));
    at(this.railOff, () => this.drawRail(s, dt));
    at(this.kitOff, () => this.drawKitchen(s, dt));
    this.drawFx(s, dt);
    ctx.restore();
  }

  // ---------------- REL TIKET PESANAN ----------------
  ticketStatus(s) {
    const k = s.kitchen;
    const pool = { bowls: k.bowls.map((b, i) => b ? { b, i } : null).filter(Boolean), pots: k.pots.map((p, i) => p ? { p, i } : null).filter(Boolean),
      glasses: k.glasses.map((g, i) => g ? { g, i } : null).filter(Boolean), rack: k.rack.map((r, i) => ({ r, i })), wok: k.wok.map((w, i) => w ? { w, i } : null).filter(Boolean),
      plates: (k.plates || []).map((p, i) => p ? { p, i } : null).filter(Boolean), teflon: (k.teflon || []).map((t, i) => t ? { t, i } : null).filter(Boolean),
      grill: (k.grill || []).map((r, i) => r ? { r, i } : null).filter(Boolean), ec: (k.ec || []).map((e, i) => e ? { e, i } : null).filter(Boolean) };
    const take = (arr, f) => { const i = arr.findIndex(f); return i < 0 ? null : arr.splice(i, 1)[0]; };
    const tickets = s.customers.filter(c => c.st === 'order' || c.st === 'ask').sort((a, b) => a.arrivedAt - b.arrivedAt);
    return tickets.map(c => ({ c, items: c.order.map(o => {
      const d = G.parseKey(o.k);
      if (o.done) return { o, d, st: 'done', steps: [] };
      if (d.st === 'mi') {
        let it = take(pool.bowls, x => G.miKey(x.b.style, x.b.telur, x.b.cabai, x.b.kornet) === o.k);
        let st = it ? 'siap' : null, bowl = it?.b, pot = null;
        if (!it) { it = take(pool.bowls, x => x.b.style === d.style && x.b.telur === d.telur && x.b.cabai < d.cabai && x.b.kornet === d.kornet) || take(pool.bowls, x => x.b.style === d.style && x.b.telur === d.telur && !x.b.kornet && d.kornet); if (it) { bowl = it.b; st = 'proses'; } }
        if (!it) { it = take(pool.pots, x => x.p.telur === d.telur) || take(pool.pots, x => !x.p.telur && d.telur); if (it) { pot = it.p; st = 'proses'; } }
        const has = bowl || pot;
        const steps = [['Mi', !!has]];
        if (d.telur) steps.push(['Telur', !!(bowl?.telur || pot?.telur)]);
        steps.push([{ goreng: 'Goreng', rebus: 'Rebus', nyemek: 'Nyemek' }[d.style], !!bowl]);
        if (d.cabai) steps.push([d.cabai > 1 ? 'Cabai x2' : 'Cabai', !!bowl && bowl.cabai >= d.cabai]);
        if (d.kornet) steps.push(['Kornet', !!bowl?.kornet]);
        return { o, d, st: st || 'belum', steps };
      }
      if (d.st === 'nt') {
        let it = take(pool.plates, x => G.ntKey(x.p.cabai, x.p.kornet) === o.k);
        if (it) return { o, d, st: 'siap', steps: [] };
        it = d.cabai || d.kornet ? take(pool.plates, x => !x.p.cabai && !x.p.kornet) : null; const tf = it ? null : take(pool.teflon, () => true);
        const steps = [['Telur', !!(it || tf)], ['Nasi', !!it]]; if (d.cabai) steps.push(['Sambal', false]); if (d.kornet) steps.push(['Kornet', false]);
        return { o, d, st: it || tf ? 'proses' : 'belum', steps };
      }
      if (d.st === 'rb') {
        let it = take(pool.grill, x => x.r.top === d.top && G.rotiState(x.r) === 'matang');
        if (it) return { o, d, st: 'siap', steps: [] };
        it = take(pool.grill, x => !x.r.top || (d.top === 'ck' && x.r.top === 'coklat'));
        const r = it?.r; const tops = d.top === 'ck' ? [['Cokelat', r?.top === 'coklat'], ['Keju', false]] : [[d.top === 'keju' ? 'Keju' : 'Cokelat', false]];
        return { o, d, st: it ? 'proses' : 'belum', steps: [['Panggang', !!r], ['Balik', !!r?.flip], ...tops] };
      }
      if (d.st === 'ec') {
        let it = take(pool.ec, x => x.e.sirup && x.e.susu === d.susu);
        if (it) return { o, d, st: 'siap', steps: [] };
        it = take(pool.ec, x => !x.e.susu); const e = it?.e;
        const steps = [['Es', !!e && e.t >= D.COOK.serut], ['Sirup', !!e?.sirup]]; if (d.susu) steps.push(['Susu', false]);
        return { o, d, st: it ? 'proses' : 'belum', steps };
      }
      if (d.st === 'bar') {
        const key = o.k;
        let it = take(pool.glasses, x => x.g.t >= D.COOK.pour && (x.g.addon ? `dr:${x.g.base}:${x.g.addon}` : `dr:${x.g.base}`) === key);
        if (it) return { o, d, st: 'siap', steps: [] };
        it = take(pool.glasses, x => x.g.base === d.base && (!x.g.addon || x.g.addon === d.addon));
        const steps = d.addon ? [[dishShort('dr:' + d.base), !!it], [{ jahe: 'Jahe', aren: 'Aren', susu: 'Susu' }[d.addon], !!(it && it.g.addon)]] : [];
        return { o, d, st: it ? 'proses' : 'belum', steps };
      }
      let it = take(pool.rack, x => x.r.type === d.type);
      if (it) return { o, d, st: 'siap', steps: [] };
      it = take(pool.wok, x => x.w.type === d.type);
      return { o, d, st: it ? 'proses' : 'belum', steps: [] };
    }) }));
  }
  drawRail(s, dt) {
    const ctx = this.ctx, w = W, h = this.RHn;
    // papan rel
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a3720'); g.addColorStop(1, '#3e2414');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    woodGrain(ctx, 0, 0, w, h, 'rgba(255,220,180,.06)');
    ctx.fillStyle = '#9aa3ab'; ctx.fillRect(0, 5, w, 3); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(0, 5, w, 1);
    const open = s.phase === 'buka' || s.phase === 'tutup';
    const T = open ? this.ticketStatus(s) : [];
    const bor = s.borongan && s.borongan.status === 'aktif';
    if (!T.length && !bor) {
      ctx.fillStyle = 'rgba(255,235,210,.55)'; ctx.font = '800 11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(open ? 'Belum ada pesanan. Tiket pesanan muncul di sini.' : '', w / 2, h / 2 + 4);
      return;
    }
    const n = T.length + (bor ? 1 : 0);
    const rows = this.land && n * 92 > w && h > 200 ? 2 : 1;
    const perRow = Math.ceil(n / rows);
    const tw = Math.max(86, Math.min(132, (w - 6) / perRow - 4));
    const th = (h - 14) / rows - (rows > 1 ? 4 : 0);
    const fit = Math.floor((w - 4) / (tw + 4)) * rows;
    let idx = 0;
    const place = () => { const r = Math.floor(idx / perRow), cidx = idx % perRow; idx++; return { x: 4 + cidx * (tw + 4), y: 11 + r * (th + 4) }; };
    if (bor) { const { x, y } = place(); this.drawBorTicket(s, x, y, tw, th); }
    for (const tk of T) {
      if (idx >= fit) { ctx.fillStyle = '#ffcc80'; ctx.font = '900 11px system-ui'; ctx.textAlign = 'right'; ctx.fillText(`+${T.length - fit + (bor ? 1 : 0)} lagi`, w - 6, h - 6); break; }
      const { x, y } = place();
      this.drawTicket(s, tk, x, y, tw, th);
    }
  }
  drawTicket(s, tk, x, y, w, h) {
    const ctx = this.ctx, c = tk.c;
    const r = c.pat / c.patMax;
    const swing = Math.sin(this.t * 2 + c.id) * 0.012;
    ctx.save(); ctx.translate(x + w / 2, y); ctx.rotate(swing);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(ctx, -w / 2 + 2, 3, w, h, 4); ctx.fill();
    ctx.fillStyle = c.ojek ? '#effcfa' : '#fffdf5'; rr(ctx, -w / 2, 0, w, h, 4); ctx.fill();
    // jepitan
    ctx.fillStyle = '#c0c6cc'; rr(ctx, -9, -6, 18, 8, 2); ctx.fill();
    // header
    const hc = c.ojek ? '#17a398' : c.ktt ? '#f0a500' : c.mystery ? '#455a64' : '#e2553a';
    ctx.fillStyle = hc; rr(ctx, -w / 2, 0, w, 15, 4); ctx.fill(); ctx.fillRect(-w / 2, 8, w, 7);
    ctx.fillStyle = '#fff'; ctx.font = '900 9.5px system-ui'; ctx.textAlign = 'left';
    const who = c.ojek ? `OjekKu · ${c.ojekName}` : (c.name ? c.name : 'Pembeli');
    ctx.fillText(`#${c.no || '-'} ${who}`.slice(0, Math.floor(w / 5.6)), -w / 2 + 5, 11);
    // sabar
    ctx.fillStyle = '#e8e2d6'; ctx.fillRect(-w / 2 + 4, 17, w - 8, 3);
    ctx.fillStyle = r > 0.55 ? '#43a047' : r > 0.3 ? '#fbc02d' : '#e53935'; ctx.fillRect(-w / 2 + 4, 17, (w - 8) * Math.max(0, r), 3);
    if (r < 0.3) { ctx.save(); ctx.globalAlpha = 0.4 + Math.sin(this.t * 10) * 0.3; ctx.strokeStyle = '#e53935'; ctx.lineWidth = 2; rr(ctx, -w / 2, 0, w, h, 4); ctx.stroke(); ctx.restore(); }
    let yy = 25;
    if (c.st === 'ask') {
      ctx.fillStyle = '#e65100'; ctx.font = '800 9px system-ui'; ctx.textAlign = 'left'; ctx.fillText(fitText(ctx, c.ask === 'utang' ? 'Mau ngutang? Ketuk orangnya' : 'Mau nawar? Ketuk orangnya', w - 9), -w / 2 + 5, yy + 8); yy += 14;
    }
    for (let i = 0; i < tk.items.length; i++) {
      const it = tk.items[i];
      const rowH = it.steps.length ? 24 : 15;
      if (yy + rowH > h - (i < tk.items.length - 1 ? 11 : 2)) { ctx.fillStyle = '#8d6e63'; ctx.font = '800 8.5px system-ui'; ctx.textAlign = 'left'; ctx.fillText(`+${tk.items.length - i} menu lagi`, -w / 2 + 5, h - 4); break; }
      ctx.globalAlpha = it.st === 'done' ? 0.45 : 1;
      drawDish(ctx, it.o.k, -w / 2 + 11, yy + 9, 0.34, { steam: false });
      ctx.fillStyle = '#3e2723'; ctx.font = '800 8.6px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(fitText(ctx, dishShort(it.o.k), w - 40), -w / 2 + 21, yy + 9);
      if (it.st === 'done') { ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-w / 2 + 21, yy + 6); ctx.lineTo(w / 2 - 18, yy + 6); ctx.stroke(); }
      ctx.globalAlpha = 1;
      // status
      const sx = w / 2 - 9, sy = yy + 6;
      if (it.st === 'done') { ctx.fillStyle = '#2e7d32'; ctx.font = '900 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('✓', sx, sy + 4); }
      else if (it.st === 'siap') { const p = 1 + Math.sin(this.t * 8) * 0.08; ctx.save(); ctx.translate(sx - 6, sy); ctx.scale(p, p); ctx.fillStyle = '#2e9b3e'; rr(ctx, -12, -6, 24, 12, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 7.5px system-ui'; ctx.textAlign = 'center'; ctx.fillText('SIAP', 0, 2.5); ctx.restore(); }
      else if (it.st === 'proses') { ctx.strokeStyle = '#fb8c00'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, 4, this.t * 6, this.t * 6 + 4.2); ctx.stroke(); }
      else { ellipse(ctx, sx, sy, 3.8, 3.8, null, '#bcaaa4', 1.5); }
      if (it.steps.length && it.st !== 'done') {
        let px = -w / 2 + 21; ctx.font = '700 7.4px system-ui';
        for (const [lab, ok] of it.steps) {
          const t = (ok ? '✓' : '○') + lab; const tw = ctx.measureText(t).width + 5;
          if (px + tw > w / 2 - 2) break;
          ctx.fillStyle = ok ? '#c8e6c9' : '#f1e7da'; rr(ctx, px, yy + 13, tw, 9, 3); ctx.fill();
          ctx.fillStyle = ok ? '#1b5e20' : '#6d4c41'; ctx.fillText(t, px + 2.5, yy + 20);
          px += tw + 2;
        }
      }
      yy += rowH;
    }
    ctx.restore();
    this.reg('tk' + c.id, x, y, w, h, () => { this.hl = { id: c.id, t: 1.6 }; });
  }
  drawBorTicket(s, x, y, w, h) {
    const ctx = this.ctx, b = s.borongan, def = D.BORONGAN.find(q => q.id === b.id);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(ctx, x + 2, y + 3, w, h, 4); ctx.fill();
    ctx.fillStyle = b.sel ? '#fff59d' : '#fff8e1'; rr(ctx, x, y, w, h, 4); ctx.fill();
    ctx.fillStyle = '#8d5a2b'; rr(ctx, x, y, w, 15, 4); ctx.fill(); ctx.fillRect(x, y + 8, w, 7);
    ctx.fillStyle = '#fff'; ctx.font = '900 9px system-ui'; ctx.textAlign = 'left'; ctx.fillText(fitText(ctx, '📦 ' + def.name, w - 8), x + 4, y + 11);
    let yy = y + 26; ctx.font = '800 8.5px system-ui';
    for (const k in b.need) {
      if (yy > y + h - 4) break;
      const got = Math.min(b.need[k], b.got[k] || 0);
      ctx.fillStyle = got >= b.need[k] ? '#2e7d32' : '#3e2723';
      ctx.fillText(`${got >= b.need[k] ? '✓' : '•'} ${k === 'gr:any' ? 'Gorengan bebas' : dishShort(k)} ${got}/${b.need[k]}`, x + 5, yy); yy += 12;
    }
    ctx.fillStyle = '#6d4c41'; ctx.font = '700 7.8px system-ui'; ctx.fillText(`batas ${G.clockLabel(def.due)} · ketuk kotak di meja`, x + 5, y + h - 4);
    this.reg('tkbor', x, y, w, h, () => this.hooks.onCrate());
  }

  skyAt(m) {
    const K = [
      [300, '#1c2550', '#3d3f7a'], [360, '#ff9a76', '#ffd3a1'], [420, '#8fd0f5', '#ffe9c4'], [600, '#5bb8f0', '#c9ecff'],
      [900, '#5bb8f0', '#d4f0ff'], [1020, '#f7a35c', '#ffd57e'], [1110, '#7a4f9a', '#ff8f6b'], [1180, '#24305e', '#5b4a8a'], [1330, '#121a3a', '#2a2f60'],
      [1620, '#121a3a', '#2a2f60'], [1690, '#2a3468', '#6b5a8c'], [1740, '#5a5f9a', '#f0a07c'],
    ];
    let a = K[0], b = K[K.length - 1];
    for (let i = 0; i < K.length - 1; i++) if (m >= K[i][0] && m <= K[i + 1][0]) { a = K[i]; b = K[i + 1]; break; }
    const q = (m - a[0]) / Math.max(1, b[0] - a[0]);
    return [lerpHex(a[1], b[1], q), lerpHex(a[2], b[2], q)];
  }
  nightness(m) { if (m < 360) return 1; if (m < 420) return 1 - (m - 360) / 60; if (m < 1080) return 0; if (m < 1190) return (m - 1080) / 110; if (m > 1650) return 1 - (m - 1650) / 90 * 0.4; return 1; }

  drawScene(s, dt) {
    const ctx = this.ctx, SH = this.SH;
    const m = s.phase === 'buka' || s.phase === 'tutup' ? s.minute : s.phase === 'pasar' ? 345 : G.is24(s) ? 1735 : 1300;
    const wet = s.weather === 'hujan' || s.weather === 'hujanDeras';
    const night = this.nightness(m) * (G.padam(s) && m > 1080 ? 1.15 : 1);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, SH); ctx.clip();
    // langit
    let [top, bot] = this.skyAt(m);
    if (wet || s.weather === 'mendung') { top = lerpHex(top, '#5d6675', 0.55); bot = lerpHex(bot, '#9aa3ad', 0.5); }
    const g = ctx.createLinearGradient(0, 0, 0, SH * 0.55);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, SH);
    // matahari / bulan
    const sunP = (m - 360) / (1110 - 360);
    if (sunP > -0.05 && sunP < 1.05 && !wet) {
      const sx = 40 + sunP * 320, sy = SH * 0.42 - Math.sin(Math.max(0, Math.min(1, sunP)) * Math.PI) * SH * 0.28;
      const rg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 60); rg.addColorStop(0, 'rgba(255,250,210,.9)'); rg.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = rg; ctx.fillRect(sx - 60, sy - 60, 120, 120); ellipse(ctx, sx, sy, 16, 16, '#fff6c8');
    } else if (night > 0.5 && !wet) {
      ellipse(ctx, 320, SH * 0.2, 13, 13, '#f4f1d0'); ellipse(ctx, 326, SH * 0.19, 12, 12, this.skyAt(m)[0]);
      ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 18; i++) { const x = (i * 97) % W, y = (i * 53) % (SH * 0.35); if ((this.t * 2 + i) % 5 > 0.4) ctx.fillRect(x, y, 1.5, 1.5); }
    }
    // awan
    for (let i = 0; i < 4; i++) {
      const x = ((i * 130 + this.t * (6 + i * 2)) % (W + 160)) - 80, y = SH * (0.12 + i * 0.06);
      ctx.globalAlpha = wet ? 0.85 : 0.75; this.cloud(x, y, 0.8 + (i % 2) * 0.3, wet ? '#8d96a3' : '#ffffff'); ctx.globalAlpha = 1;
    }
    // latar rumah (cache)
    this.drawBackdrop(s, night);
    if (wet) { ctx.fillStyle = s.weather === 'hujanDeras' ? 'rgba(45,55,75,.42)' : 'rgba(60,72,92,.28)'; ctx.fillRect(0, 0, W, this.streetY + 12); }
    // orang lalu lalang & motor
    this.drawStreetLife(s, dt, m);
    // pelanggan yang berjalan (di jalan) digambar sebelum bangku
    const cs = s.customers.map(c => ({ c, p: this.custPos(s, c) }));
    for (const { c, p } of cs) if (p.pose === 'walk' && p.s < 0.7) this.drawCustomer(s, c, p);
    // lantai teras
    const py = this.streetY + 10;
    const fl = ctx.createLinearGradient(0, py, 0, SH);
    if (this.b2) { fl.addColorStop(0, '#e9e4dc'); fl.addColorStop(1, '#c9c2b6'); } else { fl.addColorStop(0, '#d9c2a0'); fl.addColorStop(1, '#b89670'); }
    ctx.fillStyle = fl; ctx.fillRect(0, py, W, SH - py);
    ctx.strokeStyle = 'rgba(90,60,30,.18)'; ctx.lineWidth = 1;
    for (let x = -40; x < W + 40; x += 34) { ctx.beginPath(); ctx.moveTo(W / 2 + (x - W / 2) * 0.6, py); ctx.lineTo(x, SH); ctx.stroke(); }
    for (let y = py + 12; y < SH; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    if (wet) { ctx.fillStyle = 'rgba(120,150,190,.18)'; ctx.fillRect(0, py, W, 8); }
    // dekorasi teras: tanaman pot, motor parkir
    this.drawPorchDecor(s);
    // kios: meja bundar belakang + pelanggannya
    if (this.b2) {
      for (const { c, p } of cs) if (p.pose === 'sit' && p.back) this.drawCustomer(s, c, p);
      this.drawBackTables(s, cs);
    }
    // pelanggan berdiri (antre & ojol)
    for (const { c, p } of cs) if (p.pose === 'stand' || (p.pose === 'walk' && p.s >= 0.7)) this.drawCustomer(s, c, p);
    // bangku
    this.drawBench(s);
    // pelanggan duduk
    for (const { c, p } of cs) if (p.pose === 'sit' && !p.back) this.drawCustomer(s, c, p);
    // meja/konter
    this.drawCounter(s);
    // tangan pelanggan di atas meja & makanan saat makan
    for (const { c, p } of cs) if (p.pose === 'sit' && !p.back && (c.st === 'eat' || c.st === 'lima' || c.st === 'order')) this.drawTableItems(s, c, p);
    // kucing
    if (s.cat) { const cx = 336, cy = this.counterY + 4; drawCat(ctx, cx, cy, 0.62, this.t, s.cat.fed); this.reg('cat', cx - 22, cy - 50, 44, 50, () => this.hooks.onCat()); if (!s.cat.fed) this.miniBubble(cx, cy - 58, 'Meong?', '#ffe0b2'); }
    // Pak RT tidur di meja (Easter egg)
    if (s.nap && !s.cat) this.drawNap(s);
    // borongan
    if (s.borongan && s.borongan.status === 'aktif') this.drawCrate(s);
    // malam & cahaya
    if (night > 0.02 && G.is24(s)) this.cahayaMalam(s, night, G.padam(s) && m >= 1080);
    else if (night > 0.02) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgba(${lerp(255, 70, night)},${lerp(255, 80, night)},${lerp(255, 150, night)},1)`;
      ctx.fillRect(0, 0, W, SH);
      ctx.globalCompositeOperation = 'lighter';
      const lampOn = !(G.padam(s) && m >= 1080);
      const bulbs = lampOn ? (s.upgrades.terpal || s.upgrades.cctv ? [[W / 2, SH * 0.2, s.upgrades.cctv ? 210 : 170], [70, SH * 0.2, 90], [330, SH * 0.2, 90]] : [[W / 2, SH * 0.18, 150]]) : [[W / 2 + 60, this.counterY - 10, 70]];
      for (const [bx, by, r] of bulbs) {
        const rg = ctx.createRadialGradient(bx, by, 4, bx, by + 50, r * 1.6);
        const a = 0.35 * night * (lampOn ? 1 : 0.8 + Math.sin(this.t * 13) * 0.08);
        rg.addColorStop(0, `rgba(255,200,120,${a})`); rg.addColorStop(1, 'rgba(255,170,90,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, SH);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (!lampOn) { ctx.fillStyle = `rgba(10,10,30,${0.25 * night})`; ctx.fillRect(0, 0, W, SH); }
    }
    // terpal/atap & renceng
    this.drawAwning(s, night);
    this.drawTV(s);
    // hujan
    if (wet) this.drawRain(s, dt);
    if (s.weather === 'panas' && night < 0.3) { ctx.fillStyle = 'rgba(255,200,120,.08)'; ctx.fillRect(0, 0, W, SH); }
    // gelembung pesanan (di atas segalanya)
    for (const { c, p } of cs) this.drawBubble(s, c, p);
    // ucapan pelanggan paling atas, supaya ceritanya selalu terbaca
    for (const { c, p } of cs) if (c._sayT > 0 && c._say) this.speech(p.x, p.y - 98 * p.s - (c.st === 'order' ? 54 + (s.cap.seats >= 4 && c.seat != null && c.seat % 2 ? 30 : 0) : 2), c._say);
    ctx.restore();
  }

  // Babak 3: jalan di luar gelap, bagian dalam warkop tetap terang dan hangat (malam di babak ini panjang)
  cahayaMalam(s, night, padam) {
    const ctx = this.ctx, SH = this.SH, py = this.streetY + 10, terang = padam ? 0.6 + Math.sin(this.t * 11) * 0.012 : s.upgrades.cctv ? 1 : 0.86;   // padam: tinggal cahaya lilin
    ctx.save(); ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgb(${lerp(255, 78, night) | 0},${lerp(255, 88, night) | 0},${lerp(255, 158, night) | 0})`; ctx.fillRect(0, 0, W, py - 14);
    const g = ctx.createLinearGradient(0, py - 14, 0, SH), dl = (a) => `rgb(${lerp(255, a[0] * terang, night) | 0},${lerp(255, a[1] * terang, night) | 0},${lerp(255, a[2] * terang, night) | 0})`;
    g.addColorStop(0, `rgb(${lerp(255, 78, night) | 0},${lerp(255, 88, night) | 0},${lerp(255, 158, night) | 0})`); g.addColorStop(0.16, dl([196, 176, 176])); g.addColorStop(0.5, dl([255, 236, 208])); g.addColorStop(1, dl([246, 222, 192]));
    ctx.fillStyle = g; ctx.fillRect(0, py - 14, W, SH - py + 14);
    ctx.globalCompositeOperation = 'lighter';
    const r = ctx.createRadialGradient(W / 2, this.counterY - 50, 10, W / 2, this.counterY - 40, 230); r.addColorStop(0, `rgba(255,190,110,${0.16 * night})`); r.addColorStop(1, 'rgba(255,170,90,0)'); ctx.fillStyle = r; ctx.fillRect(0, py - 60, W, SH - py + 60);
    if (padam) { ctx.restore(); return; }
    // jendela ruko yang masih menyala dan cahaya klinik 24 jam
    const base = this.streetY - 26;
    for (const [wx, wy, ww, wh, i] of this.windows || []) { if ((i * 5) % 7 > 1) continue; ctx.fillStyle = `rgba(190,140,60,${0.7 * night})`; ctx.fillRect(wx, wy, ww, wh); }
    ctx.fillStyle = `rgba(120,165,150,${0.6 * night})`; ctx.fillRect(227, base - 29, 52, 28); ctx.fillStyle = `rgba(40,110,95,${0.5 * night})`; ctx.fillRect(224, base - 44, 58, 11);
    const kg = ctx.createRadialGradient(253, base - 24, 4, 253, base - 18, 58); kg.addColorStop(0, `rgba(110,190,170,${0.3 * night})`); kg.addColorStop(1, 'rgba(110,190,170,0)'); ctx.fillStyle = kg; ctx.fillRect(193, base - 78, 120, 110);
    ctx.restore();
  }
  cloud(x, y, s, col) {
    const ctx = this.ctx; ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(x, y, 26 * s, 11 * s, 0, 0, Math.PI * 2); ctx.ellipse(x + 18 * s, y - 6 * s, 18 * s, 13 * s, 0, 0, Math.PI * 2); ctx.ellipse(x - 16 * s, y - 3 * s, 14 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
  }

  drawBackdrop(s, night) {
    const SH = this.SH;
    const rivalOpen = !!(s.rival && s.rival.open);
    const key = `${SH}|${this.dpr}|${s.ended === 'menang'}|${!!this.b2}|${rivalOpen}|${G.is24(s)}`;
    if (this.bgKey !== key) {
      this.bgKey = key;
      const c = document.createElement('canvas'); c.width = Math.round(W * this.dpr); c.height = Math.round(SH * this.dpr);
      const x = c.getContext('2d'); x.scale(this.dpr, this.dpr);
      this.windows = this.b2 ? paintBackdropKios(x, SH, this.streetY, rivalOpen, G.is24(s)) : paintBackdrop(x, SH, this.streetY, s.ended === 'menang');
      this.bg = c;
    }
    const ctx = this.ctx;
    ctx.drawImage(this.bg, 0, 0, W, SH);
    if (this.b2) {
      // lampu Kafe Senja & antrean kecil di depannya
      const ky = this.streetY - 4, malam24 = G.is24(s) && s.phase !== 'pasar' && (s.minute >= 1260 || s.phase !== 'buka');
      if (malam24) this.drawJalanMalam(s, night, rivalOpen);
      else if (rivalOpen) {
        for (let i = 0; i < 9; i++) ellipse(ctx, 300 + i * 11, ky - 98 + Math.sin(i / 8 * Math.PI) * 6, 2, 2.2, night > 0.2 ? ['#ffe082', '#ffab91', '#fff59d'][i % 3] : '#eee');
        if (s.phase === 'buka' && night < 0.9) for (let i = 0; i < (s.event === 'kafePromo' ? 4 : 2); i++) drawPerson(ctx, { seed: 900 + i, outfit: i % 2 ? 'kantoran' : 'mahasiswa', female: !!(i % 2), skin: (i * 2) % 6, face: 0, hair: i % 2 ? 'kerudung' : 'pendek', hairCol: 0, kerudungCol: i, clothCol: i + 2 }, 318 + i * 14, ky - 22, 0.32, { pose: 'stand', t: this.t + i });
      }
      return;
    }
    // jemuran bergoyang
    const jy = SH * 0.31;
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(150, jy); ctx.quadraticCurveTo(185, jy + 6, 220, jy); ctx.stroke();
    const cols = ['#e8505b', '#3f8efc', '#f6b93b', '#ffffff'];
    for (let i = 0; i < 4; i++) { const px = 158 + i * 16, sw = Math.sin(this.t * 2 + i) * 2; ctx.save(); ctx.translate(px, jy + 2 + (i === 1 || i === 2 ? 2 : 0)); ctx.rotate(sw * 0.05); ctx.fillStyle = cols[i]; rr(ctx, -5, 0, 10, 12, 2); ctx.fill(); ctx.fillRect(-7, 0, 14, 4); ctx.restore(); }
    // lampu jendela malam
    if (night > 0.3 && this.windows) {
      for (const [wx, wy, ww, wh, i] of this.windows) { if ((i * 7) % 5 === 1) continue; ctx.fillStyle = `rgba(255,214,130,${0.75 * night})`; ctx.fillRect(wx, wy, ww, wh); }
    }
    // kios tujuan: papan berkedip pelan
    const ky = this.streetY - 4;
    ctx.fillStyle = s.ended === 'menang' ? '#ffcc33' : (Math.sin(this.t * 2) > 0 ? '#e53935' : '#c62828');
    rr(ctx, 318, ky - 66, 70, 13, 3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(s.ended === 'menang' ? 'MAMPIR DULU! 2' : 'KIOS DISEWAKAN', 353, ky - 57);
  }

  // Babak 3 lewat jam 9 malam: ruko dan Kafe Senja tutup, klinik 24 jam menyala
  drawJalanMalam(s, night, rivalOpen) {
    const ctx = this.ctx, base = this.streetY - 26;
    if (rivalOpen) {
      ctx.fillStyle = 'rgba(24,28,40,.72)'; ctx.fillRect(296, base - 62, 102, 58);
      ctx.save(); ctx.translate(347, base - 36); ctx.rotate(-0.06); ctx.fillStyle = '#fff8e7'; rr(ctx, -19, -7, 38, 14, 3); ctx.fill(); ctx.fillStyle = '#b71c1c'; ctx.font = '900 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('TUTUP', 0, 3.4); ctx.restore();
    }
  }
  drawStreetLife(s, dt, m) {
    const ctx = this.ctx, sy = this.streetY;
    const busy = (s.phase === 'buka') ? (m > 1380 ? 0.45 : 1) : 0.4;
    if (this.lite) { this.passers = []; this.bikes = []; return; }
    if (Math.random() < dt * 0.35 * busy && this.passers.length < 4) this.passers.push({ x: Math.random() < 0.5 ? -20 : W + 20, dir: 0, look: randLook(), t: 0, sp: 22 + Math.random() * 14 });
    const bb = this.b2 ? 3 : 1;
    if (Math.random() < dt * 0.13 * busy * bb && this.bikes.length < 2 * bb) this.bikes.push({ x: Math.random() < 0.5 ? -60 : W + 60, t: 0, col: PAL.cloth[(Math.random() * 8) | 0], look: randLook(), ojol: Math.random() < 0.4, car: this.b2 && Math.random() < 0.3, lane: Math.random() < 0.5 ? 0 : 1 });
    for (const p of this.passers) {
      p.dir ||= p.x < 0 ? 1 : -1; p.x += p.dir * p.sp * dt; p.t += dt;
      drawPerson(ctx, p.look, p.x, sy - 8, 0.42, { pose: 'walk', t: p.t * 1.2 });
    }
    this.passers = this.passers.filter(p => p.x > -40 && p.x < W + 40);
    for (const b of this.bikes) {
      b.dir ||= b.x < 0 ? 1 : -1; b.x += b.dir * (b.car ? 90 : 120) * dt; b.t += dt;
      const yy = this.b2 ? sy - 12 + (b.dir > 0 ? 12 : 0) : sy + 2;
      if (b.car) this.drawCar(b.x, yy, b.dir, b); else this.drawBike(b.x, yy, b.dir, b);
    }
    this.bikes = this.bikes.filter(b => b.x > -80 && b.x < W + 80);
  }
  drawCar(x, y, dir, b) {
    const ctx = this.ctx;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    ellipse(ctx, 0, 6, 34, 4, 'rgba(0,0,0,.2)');
    ctx.fillStyle = b.col; rr(ctx, -32, -14, 64, 16, 5); ctx.fill(); rr(ctx, -18, -26, 34, 14, 5); ctx.fill();
    ctx.fillStyle = 'rgba(200,230,255,.85)'; rr(ctx, -15, -23, 13, 9, 2); ctx.fill(); rr(ctx, 1, -23, 12, 9, 2); ctx.fill();
    ctx.fillStyle = '#fff59d'; ctx.fillRect(28, -10, 4, 4); ctx.fillStyle = '#e53935'; ctx.fillRect(-32, -10, 3, 4);
    for (const wx of [-19, 19]) { ellipse(ctx, wx, 3, 7, 7, '#222'); ellipse(ctx, wx, 3, 3, 3, '#999'); }
    ctx.restore();
  }
  drawBike(x, y, dir, b) {
    const ctx = this.ctx;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * 0.6, 0.6);
    ellipse(ctx, 0, 0, 30, 4, 'rgba(0,0,0,.18)');
    ctx.fillStyle = '#222'; ellipse(ctx, -18, -8, 8, 8, '#222'); ellipse(ctx, 20, -8, 8, 8, '#222'); ellipse(ctx, -18, -8, 3, 3, '#999'); ellipse(ctx, 20, -8, 3, 3, '#999');
    ctx.fillStyle = b.col; rr(ctx, -22, -24, 38, 12, 5); ctx.fill(); rr(ctx, 10, -30, 10, 18, 3); ctx.fill();
    ctx.fillStyle = '#333'; rr(ctx, -16, -28, 20, 5, 2); ctx.fill();
    ctx.restore();
    drawPerson(ctx, { ...b.look, outfit: b.ojol ? 'ojol' : b.look.outfit, helmet: true }, x - dir * 2, y - 12, 0.45, { pose: 'sit', t: b.t });
    if (b.ojol) { ctx.fillStyle = '#17a398'; rr(ctx, x - dir * 18 - 7, y - 32, 14, 14, 3); ctx.fill(); }
  }

  drawPorchDecor(s) {
    const ctx = this.ctx, y = this.counterY - 8;
    // pot tanaman kiri
    ctx.fillStyle = '#b5532f'; rr(ctx, 4, y - 18, 18, 16, 3); ctx.fill();
    for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(13, y - 18); ctx.rotate(-0.8 + i * 0.4 + Math.sin(this.t + i) * 0.04); ctx.fillStyle = i % 2 ? '#3f9d4f' : '#2f7d3e'; ctx.beginPath(); ctx.ellipse(0, -12, 4, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    if (s.upgrades.cooler) { ctx.fillStyle = '#2f7fd1'; rr(ctx, W - 34, y - 26, 30, 24, 4); ctx.fill(); ctx.fillStyle = '#fff'; rr(ctx, W - 34, y - 26, 30, 7, 3); ctx.fill(); }
  }

  drawBackTables(s, cs) {
    const ctx = this.ctx, y = this.counterY - 40;
    for (const tx of [134, 266]) {
      ellipse(ctx, tx, y + 26, 30, 5, 'rgba(0,0,0,.15)');
      ctx.fillStyle = '#5d4037'; ctx.fillRect(tx - 2, y + 4, 4, 22);
      ellipse(ctx, tx, y + 3, 30, 7, '#a1693d'); ellipse(ctx, tx, y + 1, 28, 6, '#c68a52');
    }
    for (const { c, p } of cs) if (p.pose === 'sit' && p.back && c.st === 'eat') { const k = c.order[0]?.k; if (k) drawDish(ctx, k, p.x + (p.x < 134 || (p.x > 200 && p.x < 266) ? 8 : -8), y + 2, 0.45, { t: this.t, steam: false }); }
  }
  drawBench(s) {
    const ctx = this.ctx, y = this.counterY + 4;
    if (this.b2) { // kursi bar kios
      for (const x of [78, 158, 242, 322]) { ctx.fillStyle = '#37474f'; ctx.fillRect(x - 2, y, 4, 16); ellipse(ctx, x, y, 12, 4, '#e53935'); }
      return;
    }
    const benches = s.upgrades.bangku ? [[30, 170], [230, 370]] : [[50, 350]];
    if (s.upgrades.bangku3) { ctx.fillStyle = '#c0392b'; rr(ctx, 10, y + 4, W - 20, 10, 3); ctx.fill(); }
    for (const [a, b] of benches) {
      ctx.fillStyle = '#8b5a33'; rr(ctx, a, y - 6, b - a, 9, 3); ctx.fill();
      ctx.fillStyle = '#6e4325'; ctx.fillRect(a + 6, y + 2, 5, 14); ctx.fillRect(b - 11, y + 2, 5, 14);
    }
  }

  drawCounter(s) {
    const ctx = this.ctx, SH = this.SH, y = this.counterY;
    // daun meja
    const g = ctx.createLinearGradient(0, y, 0, y + 12);
    g.addColorStop(0, '#d79a5e'); g.addColorStop(1, '#b07040');
    ctx.fillStyle = g; ctx.fillRect(0, y, W, 12);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(0, y, W, 2);
    // muka konter
    const painted = s.upgrades.papan;
    ctx.fillStyle = painted ? '#e9573f' : '#9c6b43'; ctx.fillRect(0, y + 12, W, SH - y - 12);
    if (painted) {
      ctx.fillStyle = '#ffce54'; for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, SH); ctx.lineTo(x + 14, y + 12); ctx.lineTo(x + 28, SH); ctx.fill(); }
      ctx.fillStyle = '#fff8e7'; rr(ctx, W / 2 - 78, y + 15, 156, SH - y - 18, 6); ctx.fill();
      ctx.fillStyle = '#c0392b'; ctx.textAlign = 'center'; fitFont(ctx, signName(s).toUpperCase(), 146, 17, '900'); ctx.fillText(signName(s).toUpperCase(), W / 2, SH - 9);
    } else {
      ctx.strokeStyle = 'rgba(60,35,15,.35)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 50) { ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, SH); ctx.stroke(); }
      ctx.save(); ctx.translate(W / 2, y + 26); ctx.rotate(-0.03);
      ctx.fillStyle = '#d8b98a'; rr(ctx, -62, -10, 124, 24, 2); ctx.fill();
      ctx.fillStyle = '#3b2a1a'; ctx.textAlign = 'center'; fitFont(ctx, signName(s), 116, 14, 'italic 900'); ctx.fillText(signName(s), 0, 7);
      ctx.restore();
    }
    // barang di meja
    // toples kerupuk
    const jx = 78; ctx.fillStyle = 'rgba(230,240,255,.55)'; rr(ctx, jx - 12, y - 30, 24, 30, 5); ctx.fill(); ctx.fillStyle = '#f3e3b0'; for (let i = 0; i < 5; i++) ellipse(ctx, jx - 6 + (i % 3) * 6, y - 8 - Math.floor(i / 3) * 9, 6, 4, '#f6e7bd'); ctx.fillStyle = '#e53935'; rr(ctx, jx - 13, y - 34, 26, 6, 2); ctx.fill();
    // kotak tisu & sambal
    ctx.fillStyle = '#fafafa'; rr(ctx, 104, y - 10, 18, 10, 2); ctx.fill(); ctx.fillStyle = '#c62828'; rr(ctx, 126, y - 18, 7, 18, 2); ctx.fill();
    // termos
    const tx = s.upgrades.termos ? 280 : 286;
    ctx.fillStyle = s.upgrades.termos ? '#d84343' : '#3e8ed0'; rr(ctx, tx, y - (s.upgrades.termos ? 40 : 30), 18, s.upgrades.termos ? 40 : 30, 5); ctx.fill(); ctx.fillStyle = '#eee'; rr(ctx, tx + 2, y - (s.upgrades.termos ? 44 : 34), 14, 6, 2); ctx.fill();
    // etalase kaca
    if (s.upgrades.etalase) {
      ctx.fillStyle = 'rgba(210,235,255,.35)'; rr(ctx, 150, y - 30, 70, 30, 3); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      const n = Math.min(6, s.kitchen.rack.length);
      for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(162 + (i % 3) * 22, y - 18 + Math.floor(i / 3) * 10); ctx.scale(0.45, 0.45); drawGorengan(ctx, s.kitchen.rack[i].type, 1, 0, 0); ctx.restore(); }
    }
    // radio
    if (s.upgrades.speaker) { ctx.fillStyle = '#5d4037'; rr(ctx, 232, y - 18, 30, 18, 3); ctx.fill(); ellipse(ctx, 241, y - 9, 5, 5, '#222'); ctx.fillStyle = '#ffcc80'; ctx.fillRect(250, y - 14, 9, 4); if (s.phase === 'buka') { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = '12px system-ui'; const q = (this.t * 0.6) % 1; ctx.globalAlpha = 1 - q; ctx.fillText('♪', 262 + q * 8, y - 20 - q * 22); ctx.globalAlpha = 1; } }
    // pajangan Kucing Hoki (hadiah 7 hari beruntun)
    if (this.hoki) drawHoki(ctx, 371, y + 1, 0.72, this.t);
    // colokan & wifi
    if (s.upgrades.colokan) { ctx.fillStyle = '#fff'; rr(ctx, 304, y - 8, 30, 8, 2); ctx.fill(); ctx.fillStyle = '#1e88e5'; rr(ctx, 318, y - 34, 26, 16, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center'; ctx.fillText('WiFi', 331, y - 23); }
  }

  drawTableItems(s, c, p) {
    const ctx = this.ctx, y = this.counterY + 2;
    if (c.st === 'eat') {
      const k = c.order.find(o => o.k.startsWith('mi:'))?.k || c.order[0]?.k;
      if (k) drawDish(ctx, k, p.x + 2, y - 2, 0.8, { t: this.t, steam: true });
    }
    if (c.st === 'lima') {
      if (c.tidur) { ctx.save(); ctx.translate(p.x - 16, y - 2); drawGlass(ctx, 'kopiHitam', null, 0.25, 0); ctx.restore(); return; }
      ctx.save(); ctx.translate(p.x - 16, y - 2); drawGlass(ctx, 'esTeh', null, 0.2, 0); ctx.restore();
      ctx.fillStyle = '#263238'; rr(ctx, p.x + 4, y - 10, 12, 9, 2); ctx.fill(); ctx.fillStyle = '#4fc3f7'; ctx.fillRect(p.x + 5, y - 9, 10, 6);
      ctx.strokeStyle = '#eee'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x + 16, y - 5); ctx.quadraticCurveTo(p.x + 40, y + 4, p.x + 60, y + 2); ctx.stroke();
    }
  }

  drawNap(s) {
    const ctx = this.ctx, n = s.nap, cx = 330, cy = this.counterY + 2;
    if (this._napTaps !== n.taps) { this._napTaps = n.taps; this._napHit = this.t; }
    const since = this.t - (this._napHit ?? -9), bounce = since < 0.35 ? Math.sin(since / 0.35 * Math.PI) : 0;
    drawCatNap(ctx, cx, cy, 0.74, this.t, bounce);
    // Zzz melayang
    ctx.save(); ctx.textAlign = 'left'; ctx.fillStyle = '#5d4037';
    for (let i = 0; i < 3; i++) { const ph = (this.t * 0.45 + i / 3) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.85; ctx.font = `900 ${8 + i * 2}px system-ui`; ctx.fillText('z', cx - 16 + ph * 14 + i * 3, cy - 22 - ph * 22); }
    ctx.restore();
    if (n.taps > 0 && n.taps < D.CATNAP.taps) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - since); this.miniBubble(cx, cy - 34, n.taps >= D.CATNAP.taps - 1 ? 'Mrrr... hampir bangun' : 'Mrrr', '#ffe0b2'); ctx.restore(); }
    this.reg('nap', cx - 30, cy - 34, 60, 38, () => this.hooks.onCatNap && this.hooks.onCatNap());
  }

  drawCrate(s) {
    const ctx = this.ctx, x = 22, y = this.counterY - 26;
    const b = s.borongan; const def = D.BORONGAN.find(q => q.id === b.id);
    let need = 0, got = 0; for (const k in b.need) { need += b.need[k]; got += Math.min(b.need[k], b.got[k] || 0); }
    if (b.sel) { ctx.save(); ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 14 + Math.sin(this.t * 6) * 5; }
    ctx.fillStyle = '#c98a4b'; rr(ctx, x, y, 48, 26, 3); ctx.fill();
    if (b.sel) ctx.restore();
    ctx.strokeStyle = '#8d5a2b'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, 44, 22);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center'; ctx.fillText('BORONGAN', x + 24, y + 11); ctx.font = 'bold 9px system-ui'; ctx.fillText(`${got}/${need}`, x + 24, y + 22);
    const mins = def.due - s.minute;
    this.miniBubble(x + 24, y - 8, b.sel ? 'Diisi dulu ✓' : `${G.clockLabel(def.due)}`, b.sel ? '#fff59d' : '#ffe0b2');
    this.reg('crate', x - 4, y - 20, 58, 50, () => this.hooks.onCrate());
  }

  drawKiosFrame(s, night) {
    const ctx = this.ctx, SH = this.SH, ay = SH * 0.12;
    const lampOn = !(G.padam(s) && s.minute >= 1080);
    // pilar keramik kiri-kanan
    for (const x of [0, W - 12]) { ctx.fillStyle = '#d7ccc8'; ctx.fillRect(x, 0, 12, SH); ctx.strokeStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < SH; y += 14) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y); ctx.stroke(); } }
    // kotak pintu gulung di atas
    const g = ctx.createLinearGradient(0, 0, 0, ay); g.addColorStop(0, '#9aa3ab'); g.addColorStop(1, '#78828c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, ay);
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; for (let y = 3; y < ay; y += 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.fillStyle = '#5f6870'; ctx.fillRect(0, ay - 4, W, 4);
    // papan nama kios
    const neon = s.upgrades.neon, lit = neon && night > 0.25 && lampOn ? (Math.sin(this.t * 3) > -0.95 ? 1 : 0.3) : 0;
    ctx.save(); ctx.fillStyle = neon ? '#1b1230' : '#c0392b'; rr(ctx, W / 2 - 84, ay * 0.12, 168, ay * 0.72, 6); ctx.fill();
    if (neon) { ctx.shadowColor = '#ffcc33'; ctx.shadowBlur = 16 * lit; ctx.strokeStyle = lit ? '#ffe082' : '#8d6e63'; ctx.lineWidth = 1.5; rr(ctx, W / 2 - 80, ay * 0.12 + 3, 160, ay * 0.72 - 6, 5); ctx.stroke(); }
    ctx.fillStyle = neon ? (lit ? '#fff3c4' : '#ffd54a') : '#fff8e7'; ctx.textAlign = 'center'; fitFont(ctx, signName(s).toUpperCase(), 156, Math.round(ay * 0.42), '900'); ctx.fillText(signName(s).toUpperCase(), W / 2, ay * 0.62);
    ctx.restore();
    if (G.is24(s)) {
      const nyala = lampOn && night > 0.25, kedip = nyala ? (Math.sin(this.t * 2.1) > -0.97 ? 1 : 0.35) : 0;
      ctx.save(); ctx.fillStyle = '#0f2a22'; const px = W / 2, py = Math.max(ay + 12, 70); ctx.fillStyle = '#5f6870'; ctx.fillRect(px - 16, ay, 2, py - ay); ctx.fillRect(px + 14, ay, 2, py - ay); ctx.fillStyle = '#0f2a22'; rr(ctx, px - 30, py, 60, 25, 6); ctx.fill();
      ctx.shadowColor = '#4dffb8'; ctx.shadowBlur = 14 * kedip; ctx.strokeStyle = nyala ? '#7dffd0' : '#4c7a68'; ctx.lineWidth = 1.5; rr(ctx, px - 28, py + 2, 56, 21, 5); ctx.stroke();
      ctx.fillStyle = nyala ? '#d8fff0' : '#8fc7b1'; ctx.textAlign = 'center'; ctx.font = '900 12.5px system-ui'; ctx.fillText('24 JAM', px, py + 17);
      ctx.restore();
    }
    // lampu TL
    for (const lx of [90, 310]) { ctx.fillStyle = lampOn && night > 0.2 ? '#fffde7' : '#eceff1'; rr(ctx, lx - 26, ay + 2, 52, 5, 2); ctx.fill(); }
    // papan menu tulis tangan di pilar kiri
    ctx.save(); ctx.translate(40, ay + 46); ctx.rotate(-0.04); ctx.fillStyle = '#263238'; rr(ctx, -26, -22, 52, 46, 4); ctx.fill(); ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 6.5px system-ui'; ctx.textAlign = 'center'; ['MENU', 'Nasi Telur', 'Roti Bakar', 'Es Campur', 'Kopi · Mi'].forEach((t, i) => { ctx.fillStyle = i ? '#ffe082' : '#fff'; ctx.fillText(t, 0, -12 + i * 8.5); }); ctx.restore();
    // renceng saset tetap ada
    const sach = ['#c0392b', '#f1c40f', '#6d4c41', '#27ae60', '#e67e22', '#8e44ad'];
    for (const [sx, n] of [[W - 30, 6], [W - 18, 7]]) for (let i = 0; i < n; i++) { const sw = Math.sin(this.t * 1.7 + sx + i * 0.4) * (i * 0.4); ctx.fillStyle = sach[(i + sx) % sach.length]; rr(ctx, sx - 5 + sw, ay + 4 + i * 13, 10, 12, 2); ctx.fill(); }
  }
  drawAwning(s, night) {
    if (this.b2) return this.drawKiosFrame(s, night);
    const ctx = this.ctx, SH = this.SH;
    const ay = SH * 0.1;
    // tiang
    ctx.fillStyle = '#8a5a35'; ctx.fillRect(0, 0, 8, SH); ctx.fillRect(W - 8, 0, 8, SH);
    // terpal
    const big = s.upgrades.terpal;
    const cA = big ? '#1e88e5' : '#4f7f9e', cB = big ? '#ffffff' : '#c9d6df';
    for (let x = 0, i = 0; x < W; x += 25, i++) { ctx.fillStyle = i % 2 ? cA : cB; ctx.fillRect(x, 0, 25, ay); }
    // tepi bergelombang
    for (let x = 0, i = 0; x < W; x += 25, i++) { ctx.fillStyle = i % 2 ? cA : cB; ctx.beginPath(); ctx.moveTo(x, ay); ctx.quadraticCurveTo(x + 12.5, ay + 14 + Math.sin(this.t * 1.5 + i) * 1.5, x + 25, ay); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(0, ay - 3, W, 3);
    // lampu gantung
    const lampOn = !(G.padam(s) && s.minute >= 1080);
    const bx = W / 2; ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, ay); ctx.lineTo(bx, ay + 22); ctx.stroke();
    ellipse(ctx, bx, ay + 27, 6, 7, lampOn && night > 0.2 ? '#fff3c4' : '#f5f5f5');
    if (big) {
      for (let i = 0; i < 12; i++) { const lx = 16 + i * 34, ly = ay + 10 + Math.sin(i / 11 * Math.PI) * 10; ellipse(ctx, lx, ly, 3, 3.6, lampOn && night > 0.2 ? ['#ffeb3b', '#ff7043', '#81d4fa', '#aed581'][i % 4] : '#ddd'); }
      ctx.strokeStyle = '#444'; ctx.beginPath(); ctx.moveTo(16, ay + 10); ctx.quadraticCurveTo(W / 2, ay + 32, W - 16, ay + 10); ctx.stroke();
    }
    // papan neon "KOPI" menyala malam hari
    if (night > 0.35) { const on = G.padam(s) && s.minute >= 1080 ? 0 : (Math.sin(this.t * 3) > -0.95 ? 1 : 0.3);
      ctx.save(); ctx.translate(62, ay + 44); ctx.rotate(-0.05); ctx.fillStyle = 'rgba(20,10,30,.7)'; rr(ctx, -26, -11, 52, 22, 6); ctx.fill();
      ctx.shadowColor = '#ff4fa3'; ctx.shadowBlur = 14 * on; ctx.strokeStyle = on ? '#ff6fb5' : '#6a3a55'; ctx.lineWidth = 1.5; rr(ctx, -24, -9, 48, 18, 5); ctx.stroke();
      ctx.fillStyle = on ? '#ffe3f1' : '#6a3a55'; ctx.font = '900 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('KOPI', 0, 4.5); ctx.restore(); }
    // renceng saset kopi (khas warkop)
    const sach = ['#c0392b', '#f1c40f', '#6d4c41', '#27ae60', '#e67e22', '#8e44ad'];
    for (const [sx, n] of [[14, 9], [30, 7], [W - 30, 8], [W - 14, 9]]) {
      for (let i = 0; i < n; i++) {
        const sw = Math.sin(this.t * 1.7 + sx + i * 0.4) * (i * 0.4);
        ctx.fillStyle = sach[(i + sx) % sach.length]; rr(ctx, sx - 6 + sw, ay + 4 + i * 15, 12, 14, 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(sx - 4 + sw, ay + 8 + i * 15, 8, 2);
      }
    }
  }

  // TV kecil di warung: sesekali menayangkan "Kos Tanggal Tua" (promosi halus, tidak saat jam sibuk)
  drawTV(s) {
    const besar = !!s.upgrades.proyektor && G.is24(s);
    const ctx = this.ctx, x = besar ? 296 : 314, y = this.SH * 0.1 + 34, w = besar ? 88 : 62, h = besar ? 54 : 40;
    const ph = G.currentPhase(s);
    const showing = ((s.phase === 'buka' && ph && !ph.rush) || s.phase === 'pasar') && !(s.phase === 'buka' && G.padam(s) && s.minute >= 1080);
    ctx.save();
    ctx.fillStyle = '#555'; ctx.fillRect(x + w / 2 - 2, y - 14, 4, 14);
    ctx.fillStyle = '#222'; rr(ctx, x - 3, y - 3, w + 6, h + 6, 5); ctx.fill();
    if (!showing) { ctx.fillStyle = '#1b2430'; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x + 4, y + 3, 14, h - 6); ctx.restore(); return; }
    if (s.phase === 'buka' && D.isLarut(ph.id) && s.event && D.EVENTS[s.event]?.gol) { this.drawLagaTV(s, x, y, w, h); ctx.restore(); this.reg('tv', x - 4, y - 4, w + 8, h + 8, () => this.hooks.onTV()); return; }
    const scene = Math.floor(this.t / 4) % 3;
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#ffcc80'); g.addColorStop(1, '#ff8a65'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (scene === 0) { ctx.fillStyle = '#4e342e'; ctx.font = '900 7px system-ui'; ctx.textAlign = 'center'; ctx.fillText('KOS', x + w / 2, y + 14); ctx.fillText('TANGGAL TUA', x + w / 2, y + 24); ctx.font = '700 6px system-ui'; ctx.fillText('bersama Pak RT', x + w / 2, y + 34); }
    else { drawCat(ctx, x + w / 2 + (scene === 2 ? Math.sin(this.t * 2) * 8 : 0), y + h + 4, 0.55, this.t, scene === 2); if (scene === 1) { ctx.fillStyle = '#fff'; rr(ctx, x + 3, y + 3, 26, 11, 4); ctx.fill(); ctx.fillStyle = '#4e342e'; ctx.font = '800 6px system-ui'; ctx.textAlign = 'left'; ctx.fillText('Meong.', x + 6, y + 11); } }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = '#e53935'; ellipse(ctx, x + w - 4, y + h + 1, 1.4, 1.4, '#e53935');
    ctx.restore();
    this.reg('tv', x - 4, y - 4, w + 8, h + 8, () => this.hooks.onTV());
  }
  // siaran final bola di TV (Babak 3): lapangan, bola, dan skor
  drawLagaTV(s, x, y, w, h) {
    const ctx = this.ctx, t = this.t, n = s.dayStats?.gol || 0;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#3fa34d' : '#4cb35a'; ctx.fillRect(x + i * w / 6, y, w / 6 + 1, h); }
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke(); ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2 + 3, 7, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) { const px = x + w * (0.12 + (i * 0.27 + Math.sin(t * 0.5 + i) * 0.1 + 1) % 0.8), py = y + h * (0.35 + ((i * 0.37) % 0.5)) + Math.cos(t * 0.8 + i * 2) * 3; ctx.fillStyle = i % 2 ? '#e53935' : '#fff'; ctx.fillRect(px - 1.5, py - 4, 3, 4); ctx.fillStyle = '#4e342e'; ctx.fillRect(px - 1, py - 6, 2, 2); }
    ellipse(ctx, x + w * (0.5 + Math.sin(t * 0.9) * 0.36), y + h * (0.6 + Math.sin(t * 1.7) * 0.18), 1.8, 1.8, '#fff');
    ctx.fillStyle = 'rgba(10,20,40,.85)'; ctx.fillRect(x, y, w, 9); ctx.fillStyle = '#fff'; ctx.font = '900 7px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`RT 05  ${Math.ceil(n / 2)} - ${Math.floor(n / 2)}  RT 07`, x + w / 2, y + 7);
    if (this.golT > 0) { ctx.fillStyle = Math.sin(t * 16) > 0 ? '#ffeb3b' : '#ff7043'; ctx.fillRect(x, y + h * 0.36, w, h * 0.38); ctx.fillStyle = '#3e2723'; ctx.font = '900 13px system-ui'; ctx.fillText('GOL!', x + w / 2, y + h * 0.36 + h * 0.19 + 5); }
    ctx.restore();
  }
  drawRain(s, dt) {
    const ctx = this.ctx, SH = this.SH;
    const heavy = s.weather === 'hujanDeras';
    const n = (heavy ? 110 : 55) / (this.lite ? 3 : 1);
    if (this.rain.length > n) this.rain.length = Math.floor(n);
    while (this.rain.length < n) this.rain.push({ x: Math.random() * W, y: Math.random() * SH, v: 380 + Math.random() * 200 });
    ctx.strokeStyle = 'rgba(225,238,255,.75)'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (const r of this.rain) { r.y += r.v * dt; r.x -= r.v * 0.15 * dt; if (r.y > this.streetY + 14 || r.x < 0) { r.y = SH * 0.1; r.x = Math.random() * W + 20; } ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + 4, r.y - 16); }
    ctx.stroke();
    // cipratan di jalan
    for (let i = 0; i < (heavy ? 6 : 3); i++) { const x = (this.t * 230 * (i + 1)) % W, q = (this.t * 3 + i * 0.3) % 1; ellipse(this.ctx, x, this.streetY + 6, 2 + q * 6, (2 + q * 6) * 0.3, null, `rgba(220,235,255,${0.5 * (1 - q)})`, 1); }
    if (heavy) { if (Math.random() < dt * 0.08) { this.flash = 1; this.hooks.thunder?.(); } }
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.5})`; ctx.fillRect(0, 0, W, SH); this.flash -= dt * 3; }
  }

  drawCustomer(s, c, p) {
    const ctx = this.ctx;
    const L = resolveLook(c);
    let mood = c.mood;
    if (c.st === 'order' || c.st === 'ask' || c.st === 'queue') { const r = c.pat / c.patMax; mood = r < 0.3 ? 'impatient' : 'neutral'; }
    if (c.st === 'eat') mood = c.mood === 'meh' ? 'meh' : 'happy';
    if (c.st === 'leave') mood = c.mood;
    const tidur = c.st === 'lima' && c.tidur;
    if (tidur) mood = 'neutral';
    if (this.golT > 0 && c.st !== 'leave' && c.st !== 'walk') mood = 'happy';
    if (c.ktt === 'pakrt') return;
    ctx.save(); ctx.globalAlpha = Math.max(0, p.a ?? 1);
    if (p.pose !== 'sit') ellipse(ctx, p.x, p.y + 34 * p.s, 14 * p.s, 3.5 * p.s, 'rgba(0,0,0,.18)');
    const shakeX = mood === 'angry' && c.st === 'leave' && c.t < 0.5 ? Math.sin(this.t * 60) * 2.5 : 0;
    const lean = mood === 'impatient' ? Math.sin(this.t * 9 + c.id) * 0.06 : null;
    drawPerson(ctx, L, p.x + shakeX, p.y, p.s, { pose: p.pose, t: this.t + c.id, mood, eating: c.st === 'eat', helmet: c.ojek, tilt: tidur ? 0.3 + Math.sin(this.t * 1.4) * 0.05 : lean ?? undefined, tidur });
    if (tidur) { ctx.save(); ctx.fillStyle = '#e3f2fd'; ctx.textAlign = 'left'; for (let i = 0; i < 3; i++) { const ph = (this.t * 0.4 + i / 3) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.9; ctx.font = `900 ${9 + i * 2}px system-ui`; ctx.fillText('z', p.x + 16 + ph * 12, p.y - 70 * p.s - ph * 24); } ctx.restore(); }
    if (this.hl && this.hl.id === c.id) { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(this.t * 10) * 0.3; ellipse(ctx, p.x, p.y - 40 * p.s, 34 * p.s, 50 * p.s, null, '#ffeb3b', 3); ctx.restore(); }
    ctx.restore();
    if ((c.st === 'ask' || c.st === 'lima') && p.pose === 'sit') {
      this.reg('cust' + c.id, p.x - 32, p.y - 150, 64, 150, () => c.st === 'ask' ? this.hooks.onAsk(c) : this.hooks.onLima(c));
    }
    if (c._sayT > 0) { c._sayT -= this.dt || 1 / 60; }
  }

  drawBubble(s, c, p) {
    const ctx = this.ctx;
    if (!(c.st === 'order' || c.st === 'ask' || c.st === 'lima' || c.st === 'queue')) return;
    const by = p.y - 98 * p.s - (s.cap.seats >= 4 && c.seat != null && c.seat % 2 ? 30 : 0);
    if (c.st === 'ask') {
      const txt = c.ask === 'utang' ? 'Boleh ngutang?' : 'Boleh nawar?';
      this.tagBubble(p.x, by, txt, '#fff3e0', true);
      return;
    }
    if (c.st === 'lima') { if (Math.sin(this.t * 2 + c.id) > -0.3) this.tagBubble(p.x, by + 6, c.tidur ? '😴 ketiduran' : '🔌 numpang ngecas', '#e3f2fd', false); return; }
    if (c.st === 'queue') { this.tagBubble(p.x, by + 4, 'antre…', '#eceff1', false); return; }
    const items = c.order;
    const r = c.pat / c.patMax;
    if (c.ojek) { // pesanan OjekKu ada di rel tiket; di sini cukup penanda
      this.tagBubble(p.x, by + 10, `#${c.no || ''} OjekKu`, '#d9fbf6', r < 0.3);
      return;
    }
    const iw = 30, bw = Math.max(52, items.length * iw + 26), bh = 40;
    let x = Math.max(6, Math.min(W - bw - 6, p.x - bw / 2));
    const y = by - bh;
    const wob = r < 0.3 ? Math.sin(this.t * 20) * 1.2 : 0;
    const hl = this.hl && this.hl.id === c.id;
    ctx.save(); ctx.translate(wob, 0);
    if (hl) { ctx.shadowColor = '#ffeb3b'; ctx.shadowBlur = 18; }
    ctx.fillStyle = 'rgba(0,0,0,.2)'; rr(ctx, x + 1, y + 2, bw, bh, 10); ctx.fill();
    ctx.fillStyle = '#ffffff'; rr(ctx, x, y, bw, bh, 10); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(p.x - 5, y + bh); ctx.lineTo(p.x, y + bh + 7); ctx.lineTo(p.x + 5, y + bh); ctx.fill();
    // nomor tiket
    ctx.fillStyle = c.ktt ? '#f0a500' : c.mystery ? '#455a64' : '#e2553a'; rr(ctx, x + 3, y + 3, 18, bh - 12, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('#' + (c.no || ''), x + 12, y + 18);
    items.forEach((o, i) => {
      const ix = x + 24 + iw / 2 + i * iw, iy = y + 26;
      ctx.globalAlpha = o.done ? 0.3 : 1;
      drawDish(ctx, o.k, ix, iy, 0.62, { steam: false });
      ctx.globalAlpha = 1;
      if (o.done) { ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ix - 6, iy - 7); ctx.lineTo(ix - 1, iy - 2); ctx.lineTo(ix + 7, iy - 13); ctx.stroke(); }
      else if (G.recipeOfKey(o.k)) { ctx.fillStyle = '#ffb300'; ctx.font = '10px system-ui'; ctx.fillText('★', ix + 9, iy - 13); }
    });
    ctx.fillStyle = '#e0e0e0'; rr(ctx, x + 24, y + bh - 6, bw - 30, 3.5, 2); ctx.fill();
    ctx.fillStyle = r > 0.55 ? '#43a047' : r > 0.3 ? '#fbc02d' : '#e53935'; rr(ctx, x + 24, y + bh - 6, (bw - 30) * Math.max(0, r), 3.5, 2); ctx.fill();
    let label = c.ktt ? c.name : c.mystery ? '???' : c.regular ? `${c.name}${(s.regulars[c.regular]?.visits || 0) >= 3 ? ' ★' : ''}` : c.utang ? 'ngutang' : c.disc ? 'diskon' : null;
    if (label) {
      ctx.font = 'bold 9px system-ui'; const tw = ctx.measureText(label).width + 10;
      ctx.fillStyle = c.ktt ? '#ffb300' : c.mystery ? '#37474f' : c.utang ? '#ff7043' : '#6d4c41';
      rr(ctx, x + bw / 2 - tw / 2, y - 11, tw, 13, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(label, x + bw / 2, y - 1.5);
    }
    ctx.restore();
    this.reg('bub' + c.id, x, y - 10, bw, bh + 10, () => { this.tip = { text: items.map(o => (o.done ? '✓ ' : '• ') + G.dishName(o.k)).join('\n'), x: x + bw / 2, y: y - 14, t: 2.6 }; });
  }
  tagBubble(x, y, text, col, pulse) {
    const ctx = this.ctx; ctx.font = 'bold 11px system-ui'; const tw = ctx.measureText(text).width + 16;
    const sc = pulse ? 1 + Math.sin(this.t * 6) * 0.05 : 1;
    ctx.save(); ctx.translate(x, y - 14); ctx.scale(sc, sc);
    const bx = Math.max(6 - x, Math.min(W - 6 - x - tw / 2, -tw / 2));
    ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(ctx, bx + 1, -12, tw, 24, 10); ctx.fill();
    ctx.fillStyle = col; rr(ctx, bx, -14, tw, 24, 10); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-5, 10); ctx.lineTo(0, 17); ctx.lineTo(5, 10); ctx.fill();
    ctx.fillStyle = '#4e342e'; ctx.textAlign = 'center'; ctx.fillText(text, bx + tw / 2, 2);
    ctx.restore();
  }
  miniBubble(x, y, text, col) { const ctx = this.ctx; ctx.font = 'bold 9px system-ui'; const tw = ctx.measureText(text).width + 10; ctx.fillStyle = col; rr(ctx, x - tw / 2, y - 10, tw, 15, 7); ctx.fill(); ctx.fillStyle = '#4e342e'; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 1); }
  speech(x, y, text) {
    const ctx = this.ctx; ctx.font = '600 10.5px system-ui';
    const lines = wrap(ctx, text, 150); const tw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 14, th = lines.length * 13 + 8;
    let bx = Math.max(4, Math.min(W - tw - 4, x - tw / 2)); const by = Math.max(64, y - th);
    ctx.fillStyle = 'rgba(30,20,15,.88)'; rr(ctx, bx, by, tw, th, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; lines.forEach((l, i) => ctx.fillText(l, bx + 7, by + 14 + i * 13));
  }

  // ---------------- DAPUR ----------------
  drawKitchen(s, dt) {
    const ctx = this.ctx, y0 = this.SH, H = this.SH + this.kh;
    // dinding keramik
    ctx.fillStyle = '#e7dcc8'; ctx.fillRect(0, y0, W, this.kh);
    ctx.strokeStyle = 'rgba(120,100,70,.18)'; ctx.lineWidth = 1;
    for (let y = y0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, H); ctx.stroke(); }
    const sh = ctx.createLinearGradient(0, y0, 0, y0 + 16); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, y0, W, 16);
    const L = { bowls: [], rack: [], glasses: [] };
    const px = [4, 136, 268];
    this.panelMi(s, px[0], y0 + 6, L);
    this.panelWok(s, px[1], y0 + 6, L);
    this.panelBar(s, px[2], y0 + 6, L);
    if (this.b2) this.panelKios(s, 4, y0 + KH - 4, L);
    this.lastLayout = L;
    // pegawai yang sedang jaga
    if (G.is24(s)) {
      const ada = G.pegawai(s);
      if (ada.length && s.phase === 'buka') {
        const jaga = ada.filter(id => G.bertugas(s, id)); const txt = jaga.length ? 'Jaga: ' + jaga.map(id => D.STAFF[id].name + (G.lelah(s, id) ? ' (lelah)' : '')).join(', ') : 'Shift ini kamu jaga sendiri';
        ctx.font = 'bold 8.5px system-ui'; const tw = ctx.measureText(txt).width + 18;
        ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(ctx, W / 2 - tw / 2, H - 14, tw, 13, 6.5); ctx.fill(); ctx.fillStyle = jaga.some(id => G.lelah(s, id)) ? '#ffcc80' : '#fff'; ctx.textAlign = 'center'; ctx.fillText(txt, W / 2, H - 4.6);
      }
    } else if (s.upgrades.sari && this.b2 && s.phase === 'buka') { ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(ctx, W - 110, y0 + KH - 20, 104, 14, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 8.5px system-ui'; ctx.textAlign = 'center'; ctx.fillText('Sari menjaga bar', W - 58, y0 + KH - 10); }
    if (!G.is24(s) && s.upgrades.helper && G.currentPhase(s)?.rush && s.phase === 'buka') { ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(ctx, W / 2 - 52, H - 18, 104, 15, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('Ucup sedang membantu', W / 2, H - 7.5); }
    // pemilih gaya mi
    if (this.stylePot != null) this.drawStylePicker(s, px[0], y0 + 6);
  }
  panel(x, y, title, col) {
    const ctx = this.ctx, w = 128, h = KH - 12;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(ctx, x + 1, y + 2, w, h, 12); ctx.fill();
    // bingkai kayu
    const fg = ctx.createLinearGradient(0, y, 0, y + h); fg.addColorStop(0, '#b97a47'); fg.addColorStop(1, '#8a5530');
    ctx.fillStyle = fg; rr(ctx, x, y, w, h, 12); ctx.fill();
    woodGrain(ctx, x + 2, y + 2, w - 4, h - 4, 'rgba(60,30,10,.18)');
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fffaf1'); g.addColorStop(1, '#f2e2c6');
    ctx.fillStyle = g; rr(ctx, x + 4, y + 22, w - 8, h - 26, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, x + 6, y + 24, w - 12, 3, 2); ctx.fill();
    ctx.fillStyle = col; rr(ctx, x + 8, y + 3, w - 16, 17, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, x + 10, y + 4, w - 20, 6, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 10.5px system-ui'; ctx.textAlign = 'center'; ctx.fillText(title, x + w / 2, y + 15.5);
  }
  mismatchMi(b) {
    const keys = Object.keys(this.need).filter(q => q.startsWith('mi:')).map(q => G.parseKey(q));
    if (keys.some(d => d.style === b.style && d.telur === b.telur && d.kornet === b.kornet && d.cabai > b.cabai)) return 'Tambah cabai';
    if (keys.some(d => d.style === b.style && d.telur === b.telur && d.kornet && !b.kornet && d.cabai === b.cabai)) return 'Tambah kornet';
    if (keys.some(d => d.style === b.style && d.telur !== b.telur)) return b.telur ? 'Pesanan tanpa telur' : 'Kurang telur';
    if (keys.some(d => d.telur === b.telur && d.style !== b.style)) return 'Jenis mi beda';
    return 'Tak dipesan';
  }
  // peringatan sebelum salah saji: bingkai merah + alasannya
  warn(x, y, w, h, label) {
    const ctx = this.ctx; const ok = label.startsWith('Tambah');
    ctx.save(); ctx.strokeStyle = ok ? 'rgba(251,140,0,.85)' : 'rgba(229,57,53,.8)'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 3]); rr(ctx, x, y, w, h, 9); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '900 8px system-ui'; const tw = ctx.measureText(label).width + 8;
    const lx = Math.max(3, Math.min(W - 3 - tw, x + w / 2 - tw / 2));
    ctx.fillStyle = ok ? '#fb8c00' : '#e53935'; rr(ctx, lx, y + h - 6, tw, 12, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(label, lx + tw / 2, y + h + 3);
    ctx.restore();
  }
  // penanda langkah berikutnya: bingkai hijau berdenyut + label
  cue(x, y, w, h, label = 'Sajikan!') {
    const ctx = this.ctx; const a = 0.55 + Math.sin(this.t * 8) * 0.35;
    ctx.save(); ctx.strokeStyle = `rgba(46,160,67,${a})`; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 9); ctx.stroke();
    if (label) { ctx.font = '900 8.5px system-ui'; const tw = ctx.measureText(label).width + 8; const bob = Math.sin(this.t * 6) * 1.5; ctx.fillStyle = '#2e9b3e'; rr(ctx, x + w / 2 - tw / 2, y - 7 + bob, tw, 12, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(label, x + w / 2, y + 2 + bob); }
    ctx.restore();
  }
  btn(s, id, x, y, w, h, label, icon, stock, onTap, opt = {}) {
    const ctx = this.ctx;
    const sc = this.pressScale(id);
    const locked = opt.locked;
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; rr(ctx, -w / 2 + 1, -h / 2 + 3, w, h, 10); ctx.fill();
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    const base = locked ? '#b0a89a' : opt.col || '#ffffff';
    g.addColorStop(0, shade(base, 0.2)); g.addColorStop(1, shade(base, -0.06));
    ctx.fillStyle = g; rr(ctx, -w / 2, -h / 2, w, h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1; ctx.stroke();
    if (locked) { ctx.fillStyle = '#6d6455'; ctx.font = '900 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText('?', 0, 2); ctx.font = '700 8.5px system-ui'; ctx.fillText(opt.lockText || 'Resep rahasia', 0, h / 2 - 6); ctx.restore(); this.reg(id, x, y, w, h, () => this.hooks.onLocked?.(opt)); return; }
    icon(ctx, 0, -6);
    ctx.fillStyle = '#4e342e'; ctx.font = '800 9.5px system-ui'; ctx.textAlign = 'center'; if (label && ctx.measureText(label).width > w - 4) ctx.font = '800 8.5px system-ui'; ctx.fillText(label, 0, h / 2 - 6);
    if (stock != null) {
      const low = stock <= 2; const txt = String(Math.floor(stock));
      ctx.font = 'bold 9px system-ui'; const tw = Math.max(16, ctx.measureText(txt).width + 8);
      ctx.fillStyle = stock <= 0 ? '#e53935' : low ? '#fb8c00' : '#5d4037'; rr(ctx, w / 2 - tw - 2, -h / 2 + 2, tw, 14, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(txt, w / 2 - tw / 2 - 2, -h / 2 + 12.5);
    }
    ctx.restore();
    if (opt.hint && !(stock != null && stock <= 0)) { ctx.save(); const a = 0.5 + Math.sin(this.t * 7) * 0.4; ctx.strokeStyle = `rgba(255,152,0,${a})`; ctx.lineWidth = 3; rr(ctx, x - 1, y - 1, w + 2, h + 2, 11); ctx.stroke(); ctx.restore(); }
    this.reg(id, x, y, w, h, onTap);
  }

  // ---------------- DAPUR KIOS (Babak 2) ----------------
  miniPanel(x, y, w, h, title, col) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(ctx, x + 1, y + 2, w, h, 10); ctx.fill();
    const fg = ctx.createLinearGradient(0, y, 0, y + h); fg.addColorStop(0, '#b97a47'); fg.addColorStop(1, '#8a5530');
    ctx.fillStyle = fg; rr(ctx, x, y, w, h, 10); ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fffaf1'); g.addColorStop(1, '#f2e2c6');
    ctx.fillStyle = g; rr(ctx, x + 3, y + 17, w - 6, h - 20, 8); ctx.fill();
    ctx.fillStyle = col; rr(ctx, x + 8, y + 2, w - 16, 14, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText(title, x + w / 2, y + 12.5);
  }
  sbtn(s, id, x, y, w, h, label, iconId, stock, onTap, opt = {}) {
    // tombol kecil dapur kios
    const icon = iconId ? (ctx, cx, cy) => drawIngredient(ctx, iconId, cx, cy + 1, 0.55) : null;
    if (opt.locked) return this.btn(s, id, x, y, w, h, '', null, null, null, { locked: true, lockText: 'Rahasia' });
    const ctx = this.ctx;
    this.btn(s, id, x, y, w, h, '', icon || (() => {}), stock, onTap, opt);
    ctx.fillStyle = '#4e342e'; ctx.font = '800 8.5px system-ui'; ctx.textAlign = 'center'; ctx.fillText(label, x + w / 2, y + h - 4);
  }
  panelKios(s, x0, y, L) {
    const ctx = this.ctx, k = s.kitchen, need = this.need, h = EXH - 6;
    const anyOrder = s.customers.some(c => c.st === 'order');
    // ---- NASI TELUR ----
    let x = x0, w = 152;
    this.miniPanel(x, y, w, h, 'NASI TELUR', '#d4552e');
    const nt = k.teflon.length, npl = k.plates.length, slotW = (w - 8) / (nt + npl), cy = y + 46;
    for (let i = 0; i < nt; i++) {
      const cx = x + 4 + slotW * i + slotW / 2; const t = k.teflon[i]; const st = G.teflonState(t);
      if (t && s.inv.gas > 0) for (let f = -1; f <= 1; f++) { ctx.fillStyle = 'rgba(66,165,245,.85)'; ctx.beginPath(); ctx.moveTo(cx + f * 6 - 2.5, cy + 12); ctx.quadraticCurveTo(cx + f * 6, cy + 4 - Math.sin(this.t * 25 + f) * 2, cx + f * 6 + 2.5, cy + 12); ctx.fill(); }
      ellipse(ctx, cx, cy + 2, 14, 7, '#2b2f35'); ctx.fillStyle = '#1f2226'; ctx.fillRect(cx + 12, cy, 10, 3);
      if (t) {
        const C = D.COOK.teflon; const q = Math.min(1, t.t / C.done);
        ctx.fillStyle = st === 'gosong' ? '#4e342e' : st === 'coklat' ? '#c98a2b' : `rgb(${250 - q * 20},${235 - q * 45},${180 - q * 120})`;
        ctx.beginPath(); ctx.ellipse(cx, cy, 10, 4.6, 0, 0, Math.PI * 2); ctx.fill();
        if (st === 'pas') { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(this.t * 10) * 0.3; ellipse(ctx, cx, cy, 12, 6, null, '#fff59d', 2); ctx.restore(); }
        this.cookRing(cx, cy - 20, t.t, C, st === 'coklat' ? 'lembek' : st);
        this.reg('teflon' + i, cx - slotW / 2, cy - 30, slotW, 46, () => st === 'gosong' ? this.hooks.act('trashTeflon', i) : this.hooks.act('liftTeflon', i), () => this.hooks.act('trashTeflon', i));
      }
    }
    for (let i = 0; i < npl; i++) {
      const cx = x + 4 + slotW * (nt + i) + slotW / 2; const p = k.plates[i];
      if (!p) { ctx.setLineDash([3, 3]); ellipse(ctx, cx, cy + 4, Math.min(14, slotW / 2 - 2), 5, null, 'rgba(120,90,60,.3)', 1.4); ctx.setLineDash([]); continue; }
      const key = G.ntKey(p.cabai, p.kornet), polos = !p.cabai && !p.kornet;
      const kurang = polos && need['nt:c1'] ? 'Tambah sambal' : polos && need['nt:c0:k1'] ? 'Tambah kornet' : null;
      ctx.save(); ctx.translate(cx, cy + 4); const sc = 0.62 * this.pressScale('plate' + i); ctx.scale(sc, sc); drawNasiTelur(ctx, p, this.t + i, true); ctx.restore();
      if (need[key]) this.cue(cx - slotW / 2 + 1, cy - 14, slotW - 2, 30, '');
      else if (anyOrder) this.warn(cx - slotW / 2 + 1, cy - 14, slotW - 2, 30, kurang || 'Tak dipesan');
      this.reg('plate' + i, cx - slotW / 2, cy - 18, slotW, 36, () => { if (!need[key] && anyOrder) return this.hooks.nope((kurang || 'Belum ada yang pesan ini') + '. Tekan lama untuk buang'); this.hooks.act('servePlate', i); }, () => this.hooks.act('trashPlate', i));
    }
    const ntNeed = (need['nt:c0'] || 0) + (need['nt:c1'] || 0) + (need['nt:c0:k1'] || 0), ntIn = k.teflon.filter(Boolean).length + k.plates.filter(Boolean).length;
    const by = y + h - 40, bh = 36;
    const b3 = G.is24(s), wN = b3 ? 52 : 72, wS = b3 ? 44 : 70, polosAda = k.plates.some(p => p && !p.cabai && !p.kornet);
    this.sbtn(s, 'kNasi', x + 4, by, wN, bh, 'Nasi Telur', 'telur', Math.min(s.inv.nasi, s.inv.telur), () => this.hooks.act('startNasiTelur'), { col: '#fff3c4', hint: ntNeed > ntIn && k.teflon.some(t => !t) });
    if (b3) {
      if (s.recipes.nasiKornet) this.sbtn(s, 'kKornet', x + 104, by, 44, bh, 'Kornet', 'kornet', s.inv.kornet, () => this.hooks.act('addKornetNasi'), { col: '#efe1d1', hint: (need['nt:c0:k1'] || 0) > k.plates.filter(p => p && p.kornet).length && polosAda });
      else this.btn(s, 'kKornet', x + 104, by, 44, bh, '', null, null, null, { locked: true, lockText: 'Rahasia' });
    }
    this.sbtn(s, 'kSambal', x + 6 + wN, by, wS, bh, 'Sambal', 'cabai', s.inv.cabai, () => this.hooks.act('addSambal'), { col: '#ffe0e0', hint: (need['nt:c1'] || 0) > k.plates.filter(p => p && p.cabai).length && polosAda });
    // ---- ROTI BAKAR ----
    x = x0 + 154; w = 118;
    this.miniPanel(x, y, w, h, 'ROTI BAKAR', '#a0522d');
    const ng = k.grill.length, gw = (w - 8) / ng;
    ctx.fillStyle = '#3a3f46'; rr(ctx, x + 6, cy - 4, w - 12, 18, 4); ctx.fill();
    ctx.strokeStyle = '#5c636b'; ctx.lineWidth = 1; for (let gx = x + 10; gx < x + w - 8; gx += 6) { ctx.beginPath(); ctx.moveTo(gx, cy - 3); ctx.lineTo(gx, cy + 13); ctx.stroke(); }
    for (let i = 0; i < ng; i++) {
      const cx = x + 4 + gw * i + gw / 2; const r = k.grill[i];
      if (!r) continue;
      const st = G.rotiState(r);
      ctx.save(); ctx.translate(cx, cy + 6); const sc = 0.68 * this.pressScale('grill' + i); ctx.scale(sc, sc); drawRoti(ctx, { ...r, done: st === 'matang' }, this.t + i); ctx.restore();
      const C = D.COOK.grill;
      if (st === 'sisiA' || st === 'sisiB') this.cookRingSimple(cx, cy - 20, Math.min(1, r.t / C.side));
      if (st === 'balik') this.cue(cx - gw / 2 + 1, cy - 14, gw - 2, 32, r.t > C.late ? 'Balik!!' : 'Balik!');
      if (st === 'gosong') { ctx.fillStyle = '#d84315'; ctx.font = '900 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('gosong', cx, cy - 18); }
      if (st === 'matang') {
        const key = G.rbKey(r.top);
        if (!r.top) { ctx.fillStyle = '#fb8c00'; rr(ctx, cx - 20, cy - 26, 40, 12, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 7.5px system-ui'; ctx.textAlign = 'center'; ctx.fillText('Topping?', cx, cy - 17.5); }
        else if (need[key]) this.cue(cx - gw / 2 + 1, cy - 14, gw - 2, 32, '');
        else if (anyOrder) this.warn(cx - gw / 2 + 1, cy - 14, gw - 2, 32, need['rb:ck'] && r.top === 'coklat' ? 'Tambah keju' : 'Tak dipesan');
      }
      this.reg('grill' + i, cx - gw / 2, cy - 28, gw, 46, () => {
        if (st === 'gosong') return this.hooks.act('trashRoti', i);
        if (st === 'balik') return this.hooks.act('flipRoti', i);
        if (st === 'sisiA') return this.hooks.nope('Tunggu sisi bawah kecokelatan, lalu balik');
        if (st === 'sisiB') return this.hooks.nope('Sebentar lagi matang');
        if (!r.top) return this.hooks.nope('Pilih topping: Cokelat atau Keju');
        if (!need[G.rbKey(r.top)] && anyOrder) return this.hooks.nope('Belum ada yang pesan ini. Tekan lama untuk buang');
        this.hooks.act('serveRoti', i);
      }, () => this.hooks.act('trashRoti', i));
    }
    const rbNeed = (need['rb:coklat'] || 0) + (need['rb:keju'] || 0) + (need['rb:ck'] || 0);
    const topHint = (t) => k.grill.some(r => r && G.rotiState(r) === 'matang' && !r.top) && (need['rb:' + t] || (t === 'coklat' && need['rb:ck']));
    const bw3 = (w - 12) / 3;
    this.sbtn(s, 'kRoti', x + 4, by, bw3, bh, 'Roti', 'roti', s.inv.roti, () => this.hooks.act('startRoti'), { col: '#fff3c4', hint: rbNeed > k.grill.filter(Boolean).length && k.grill.some(r => !r) });
    this.sbtn(s, 'kCoklat', x + 6 + bw3, by, bw3, bh, 'Cokelat', 'cokelat', s.inv.cokelat, () => this.hooks.act('addTopping', 'coklat'), { col: '#efe1d1', hint: !!topHint('coklat') });
    this.sbtn(s, 'kKeju', x + 8 + bw3 * 2, by, bw3, bh, 'Keju', 'keju', s.inv.keju, () => this.hooks.act('addTopping', 'keju'), { col: '#fff59d', hint: !!topHint('keju') || (!!need['rb:ck'] && k.grill.some(r => r && r.top === 'coklat')) });
    // ---- ES CAMPUR ----
    x = x0 + 274; w = 118;
    this.miniPanel(x, y, w, h, 'ES CAMPUR', '#d81b60');
    const ne = k.ec.length, ew = (w - 8) / ne;
    for (let i = 0; i < ne; i++) {
      const cx = x + 4 + ew * i + ew / 2; const e = k.ec[i];
      if (!e) { ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(120,90,60,.35)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx - 12, cy - 4); ctx.quadraticCurveTo(cx - 10, cy + 10, cx, cy + 11); ctx.quadraticCurveTo(cx + 10, cy + 10, cx + 12, cy - 4); ctx.stroke(); ctx.setLineDash([]); continue; }
      ctx.save(); ctx.translate(cx, cy + 10); const sc = 0.8 * this.pressScale('ec' + i); ctx.scale(sc, sc); drawEsCampur(ctx, e, this.t + i); ctx.restore();
      if (e.t < D.COOK.serut) this.cookRingSimple(cx, cy - 20, e.t / D.COOK.serut);
      else if (!e.sirup) { ctx.fillStyle = '#fb8c00'; rr(ctx, cx - 18, cy - 26, 36, 12, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 7.5px system-ui'; ctx.textAlign = 'center'; ctx.fillText('Sirup?', cx, cy - 17.5); }
      else { const key = G.ecKey(e); if (need[key]) this.cue(cx - ew / 2 + 1, cy - 14, ew - 2, 32, ''); else if (anyOrder) this.warn(cx - ew / 2 + 1, cy - 14, ew - 2, 32, need['ec:susu'] && !e.susu && s.recipes.esSenja ? 'Tambah susu' : 'Tak dipesan'); }
      this.reg('ec' + i, cx - ew / 2, cy - 28, ew, 46, () => {
        if (e.t < D.COOK.serut) return this.hooks.nope('Esnya masih diserut');
        if (!e.sirup) return this.hooks.nope('Tambah sirup dulu');
        if (!need[G.ecKey(e)] && anyOrder) return this.hooks.nope('Belum ada yang pesan ini. Tekan lama untuk buang');
        this.hooks.act('serveEc', i);
      }, () => this.hooks.act('trashEc', i));
    }
    const ecNeed = (need.ec || 0) + (need['ec:susu'] || 0);
    this.sbtn(s, 'kEs', x + 4, by, 50, bh, 'Es Campur', 'buah', Math.min(s.inv.buah, s.inv.es), () => this.hooks.act('startEsCampur'), { col: '#fce4ec', hint: ecNeed > k.ec.filter(Boolean).length && k.ec.some(e => !e) });
    this.sbtn(s, 'kSirup', x + 56, by, 28, bh, 'Sirup', 'sirup', s.inv.sirup, () => this.hooks.act('addSirup'), { col: '#ffebee', hint: k.ec.some(e => e && !e.sirup && e.t >= D.COOK.serut) });
    if (s.recipes.esSenja) this.sbtn(s, 'kSusuEc', x + 86, by, 28, bh, 'Susu', 'susu', s.inv.susu, () => this.hooks.act('addSusuEc'), { col: '#fff8e1' });
    else this.btn(s, 'kSusuEc', x + 86, by, 28, bh, '', null, null, null, { locked: true, lockText: ' ' });
  }

  panelMi(s, x, y, L) {
    const ctx = this.ctx, k = s.kitchen;
    this.panel(x, y, 'DAPUR MI', '#e2553a');
    // mangkuk
    const nb = k.bowls.length; const bw = 124 / nb;
    for (let i = 0; i < nb; i++) {
      const cx = x + 2 + bw * i + bw / 2, cy = y + 66;
      ellipse(ctx, cx, cy + 10, 17, 4, 'rgba(0,0,0,.1)');
      const b = k.bowls[i];
      L.bowls[i] = { x: cx, y: cy - 6 };
      if (!b) { ctx.strokeStyle = 'rgba(120,90,60,.25)'; ctx.setLineDash([3, 3]); ellipse(ctx, cx, cy + 2, 16, 7, null, 'rgba(120,90,60,.3)', 1.5); ctx.setLineDash([]); this.reg('bowlE' + i, cx - bw / 2, cy - 22, bw, 46, () => this.hooks.nope('Mangkuk kosong. Ketuk Mi Gurih untuk merebus mi')); continue; }
      if (this.need[bowlKeyOf(b)]) this.cue(cx - bw / 2 + 2, cy - 18, bw - 4, 42);
      else if (s.customers.some(c => c.st === 'order')) { const m = this.mismatchMi(b); this.warn(cx - bw / 2 + 2, cy - 18, bw - 4, 42, m); }
      const sc = this.pressScale('bowl' + i) * (0.95 + (this.t - (b.born || 0) < 0.2 ? 0.2 : 0));
      ctx.save(); ctx.translate(cx, cy + 4); ctx.scale(sc * 1.12, sc * 1.12); drawBowl(ctx, b, this.t + i, true); ctx.restore();
      if (b.q < 1) { ctx.fillStyle = '#8d6e63'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.fillText('lembek', cx, cy + 22); }
      this.reg('bowl' + i, cx - bw / 2, cy - 22, bw, 46, () => { if (!this.need[bowlKeyOf(b)] && s.customers.some(c => c.st === 'order')) return this.hooks.nope(this.mismatchMi(b) + '. Tekan lama untuk buang'); this.hooks.act('serveBowl', i); }, () => this.hooks.act('trashBowl', i));
    }
    // kompor
    const sy = y + 96;
    ctx.fillStyle = '#4a4f57'; rr(ctx, x + 6, sy + 70, 116, 30, 6); ctx.fill();
    ctx.fillStyle = '#2e3238'; rr(ctx, x + 6, sy + 66, 116, 8, 4); ctx.fill();
    const np = k.pots.length; const pw = 124 / np;
    for (let i = 0; i < np; i++) {
      const cx = x + 2 + pw * i + pw / 2, cy = sy + 62;
      const p = k.pots[i]; const st = G.potState(p);
      // api
      if (p && s.inv.gas > 0) for (let f = -2; f <= 2; f++) { const fh = 6 + Math.sin(this.t * 25 + f * 2 + i) * 2; ctx.fillStyle = 'rgba(66,165,245,.9)'; ctx.beginPath(); ctx.moveTo(cx + f * 5 - 3, cy + 8); ctx.quadraticCurveTo(cx + f * 5, cy + 8 - fh * 2, cx + f * 5 + 3, cy + 8); ctx.fill(); }
      // panci
      const pr = Math.min(22, pw / 2 - 4);
      ctx.fillStyle = '#b9c0c8'; rr(ctx, cx - pr, cy - 30, pr * 2, 32, 6); ctx.fill();
      ctx.fillStyle = '#8f979f'; ctx.fillRect(cx - pr - 6, cy - 24, 6, 4); ctx.fillRect(cx + pr, cy - 24, 6, 4);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(cx - pr + 4, cy - 26, 4, 24);
      ellipse(ctx, cx, cy - 30, pr, 6, '#9aa3ab');
      if (p) {
        // air mendidih
        ellipse(ctx, cx, cy - 29, pr - 3, 4.5, st === 'gosong' ? '#5d4037' : '#d8ecf5');
        ctx.strokeStyle = st === 'lembek' ? '#e8d48a' : '#f3cf72'; ctx.lineWidth = 2;
        for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(cx - 10 + j * 2, cy - 30 + j); ctx.quadraticCurveTo(cx - 4, cy - 34 + j, cx + 2, cy - 30 + j); ctx.quadraticCurveTo(cx + 7, cy - 26 + j, cx + 11 - j, cy - 30 + j); ctx.stroke(); }
        if (p.telur) { ellipse(ctx, cx + 7, cy - 31, 5, 3.2, '#fffaf0'); ellipse(ctx, cx + 7, cy - 31, 2.2, 1.6, '#f7b733'); }
        for (let j = 0; j < 4; j++) { const q = (this.t * 2.5 + j * 0.27 + i) % 1; ellipse(ctx, cx - pr + 6 + ((j * 13) % (pr * 2 - 10)), cy - 29 - q * 2, 2 * (1 - q) + 0.5, 1.5 * (1 - q) + 0.3, 'rgba(255,255,255,.8)'); }
        drawSteam(ctx, cx, cy - 36, this.t + i, st === 'gosong' ? 0.3 : 0.8);
        if (st === 'gosong') { ctx.fillStyle = 'rgba(60,60,60,.5)'; for (let j = 0; j < 3; j++) { const q = (this.t + j / 3) % 1; ellipse(ctx, cx + Math.sin(q * 6) * 6, cy - 40 - q * 30, 6 + q * 6, 6 + q * 6, `rgba(70,70,70,${0.5 * (1 - q)})`); } }
        // cincin kematangan
        this.cookRing(cx, cy - 52, p.t, D.COOK.mi, st);
        this.reg('pot' + i, cx - pw / 2, cy - 62, pw, 72, () => {
          if (st === 'gosong') return this.hooks.act('trashPot', i);
          if (st === 'mentah') return this.hooks.nope('Tunggu sampai lingkaran hijau');
          this.stylePot = i;
        }, () => this.hooks.act('trashPot', i));
      }
    }
    // tombol
    const by = y + 206, bw2 = 59, bh = 54;
    const ing = (id) => (ctx, cx, cy) => drawIngredient(ctx, id, cx, cy, 0.85);
    const miNeed = Object.keys(this.need).filter(q => q.startsWith('mi:')).reduce((a, q) => a + this.need[q], 0);
    const miIn = k.pots.filter(Boolean).length + k.bowls.filter(Boolean).length;
    const telurNeed = Object.keys(this.need).filter(q => q.startsWith('mi:') && q.includes(':t1')).reduce((a, q) => a + this.need[q], 0);
    const telurIn = k.pots.filter(p => p && p.telur).length + k.bowls.filter(b => b && b.telur).length;
    const cabaiHint = k.bowls.some(b => b && b.cabai < 2 && this.need[G.miKey(b.style, b.telur, b.cabai + 1, b.kornet)] && !this.need[bowlKeyOf(b)]);
    this.btn(s, 'bMi', x + 4, by, bw2, bh, 'Mi Gurih', ing('mi'), s.inv.mi, () => this.hooks.act('startMi'), { col: '#fff3c4', hint: miNeed > miIn && k.pots.some(p => !p) });
    this.btn(s, 'bTelur', x + 65, by, bw2, bh, 'Telur', ing('telur'), s.inv.telur, () => this.hooks.act('addTelur'), { hint: telurNeed > telurIn && k.pots.some(p => p && !p.telur) });
    this.btn(s, 'bCabai', x + 4, by + bh + 6, bw2, bh, 'Cabai', ing('cabai'), s.inv.cabai, () => this.hooks.act('addCabai'), { col: '#ffe0e0', hint: cabaiHint });
    if (s.recipes.miKornet) this.btn(s, 'bKornet', x + 65, by + bh + 6, bw2, bh, 'Kornet', ing('kornet'), s.inv.kornet, () => this.hooks.act('addKornet'));
    else this.btn(s, 'bKornet', x + 65, by + bh + 6, bw2, bh, '', null, null, null, { locked: true, lockText: 'Resep rahasia' });
  }

  drawStylePicker(s, x, y) {
    const ctx = this.ctx; const i = this.stylePot; const p = s.kitchen.pots[i];
    if (!p) { this.stylePot = null; return; }
    ctx.fillStyle = 'rgba(30,20,10,.55)'; rr(ctx, x, y, 128, KH - 12, 12); ctx.fill();
    this.reg('styleBg', x, y, 128, KH - 12, () => { this.stylePot = null; });
    ctx.fillStyle = '#fff'; ctx.font = '800 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('Mau dibuat apa?', x + 64, y + 30);
    const opts = [['goreng', 'Mi Goreng', '#ffcc80'], ['rebus', 'Mi Rebus', '#ffe082'], ['nyemek', 'Mi Nyemek', '#ffab91']];
    const need = {}; for (const c of s.customers) if (c.st === 'order') for (const o of c.order) if (!o.done && o.k.startsWith('mi:')) { const d = G.parseKey(o.k); if (d.telur === p.telur) need[d.style] = (need[d.style] || 0) + 1; }
    opts.forEach(([st, lab, col], j) => {
      const by = y + 44 + j * 74, id = 'style' + st;
      const sc = this.pressScale(id);
      ctx.save(); ctx.translate(x + 64, by + 32); ctx.scale(sc, sc);
      ctx.fillStyle = col; rr(ctx, -56, -32, 112, 64, 12); ctx.fill();
      drawBowl(ctx, { style: st, telur: p.telur, cabai: 0, kornet: false }, this.t, false);
      ctx.fillStyle = '#4e342e'; ctx.font = '800 11px system-ui'; ctx.fillText(lab, 0, 26);
      if (need[st]) { ctx.fillStyle = '#e53935'; rr(ctx, 30, -30, 24, 16, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.fillText('×' + need[st], 42, -18); }
      ctx.restore();
      this.reg(id, x + 8, by, 112, 64, () => { this.hooks.act('drainPot', i, st); this.stylePot = null; });
    });
  }

  cookRing(cx, cy, t, C, st) {
    const ctx = this.ctx, r = 9;
    const max = C.burn;
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ellipse(ctx, cx, cy, r + 3, r + 3, 'rgba(255,255,255,.92)');
    const seg = (a, b, col) => { ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2 + a / max * Math.PI * 2, -Math.PI / 2 + b / max * Math.PI * 2); ctx.stroke(); };
    seg(0, C.cook, '#e0e0e0'); seg(C.cook, C.done, '#a5d6a7'); seg(C.done, C.burn, '#ffccbc');
    seg(0, Math.min(t, max), st === 'pas' ? '#2e7d32' : st === 'mentah' ? '#90a4ae' : '#e64a19');
    if (st === 'pas') { const pl = 1 + Math.sin(this.t * 10) * 0.15; ctx.save(); ctx.translate(cx, cy); ctx.scale(pl, pl); ctx.fillStyle = '#2e7d32'; ctx.font = '900 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('✓', 0, 4); ctx.restore(); }
    else if (st === 'gosong') { ctx.fillStyle = '#d84315'; ctx.font = '900 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText('!', cx, cy + 4); }
  }

  panelWok(s, x, y, L) {
    const ctx = this.ctx, k = s.kitchen;
    this.panel(x, y, 'WAJAN GORENGAN', '#e39b1f');
    // rak tiris
    const cap = s.cap.rack; const cols = 3, rows = Math.ceil(cap / cols);
    const rh = Math.min(24, 68 / rows);
    ctx.fillStyle = s.upgrades.etalase ? 'rgba(200,230,255,.5)' : '#e9d7b8'; rr(ctx, x + 6, y + 24, 116, rows * rh + 6, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,60,.3)'; ctx.lineWidth = 1; for (let r2 = 1; r2 < rows; r2++) { ctx.beginPath(); ctx.moveTo(x + 8, y + 27 + r2 * rh); ctx.lineTo(x + 120, y + 27 + r2 * rh); ctx.stroke(); }
    for (let i = 0; i < k.rack.length; i++) {
      const r = k.rack[i]; const cx = x + 26 + (i % cols) * 38, cy = y + 27 + Math.floor(i / cols) * rh + rh / 2;
      L.rack[i] = { x: cx, y: cy };
      const sc = this.pressScale('rack' + i) * (rh / 30);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); drawGorengan(ctx, r.type, r.q < 1 ? 1.25 : 1, r.warm, this.t + i); ctx.restore();
      if (this.need['gr:' + r.type] || this.need['gr:any']) this.cue(cx - 18, cy - rh / 2 + 1, 36, rh - 2, '');
      if (r.warm < D.COOK.coldAt) { ctx.fillStyle = '#4fc3f7'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.fillText('dingin', cx, cy + rh / 2 - 1); }
      this.reg('rack' + i, cx - 19, cy - rh / 2, 38, rh, () => this.hooks.act('serveRack', i), () => this.hooks.act('trashRack', i));
    }
    // wajan
    const wy = y + 152;
    ctx.fillStyle = '#4a4f57'; rr(ctx, x + 6, wy + 16, 116, 30, 6); ctx.fill();
    if (k.wok.some(Boolean) && s.inv.gas > 0) for (let f = -3; f <= 3; f++) { const fh = 6 + Math.sin(this.t * 22 + f) * 2; ctx.fillStyle = 'rgba(66,165,245,.9)'; ctx.beginPath(); ctx.moveTo(x + 64 + f * 7 - 3, wy + 18); ctx.quadraticCurveTo(x + 64 + f * 7, wy + 18 - fh * 1.6, x + 64 + f * 7 + 3, wy + 18); ctx.fill(); }
    ctx.fillStyle = '#1f2226'; ctx.beginPath(); ctx.ellipse(x + 64, wy - 6, 60, 26, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#2b2f35'; ellipse(ctx, x + 64, wy - 6, 60, 15, '#2b2f35');
    const oil = ctx.createRadialGradient(x + 64, wy - 8, 4, x + 64, wy - 6, 56); oil.addColorStop(0, '#ffcc4d'); oil.addColorStop(1, '#c98a14');
    ctx.fillStyle = oil; ctx.beginPath(); ctx.ellipse(x + 64, wy - 6, 54, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(x + 64, wy - 6, 54, 12, 0, 0, Math.PI * 2); ctx.clip();
    for (let j = 0; j < 4; j++) { const sx = x + 10 + ((this.t * 18 + j * 31) % 108); ctx.fillStyle = 'rgba(255,255,230,.35)'; ctx.beginPath(); ctx.ellipse(sx, wy - 9 + (j % 2) * 5, 9, 1.6, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = '#1f2226'; ctx.fillRect(x + 2, wy - 9, 8, 5); ctx.fillRect(x + 118, wy - 9, 8, 5);
    const n = k.wok.length;
    const posW = (i) => { const a = n === 1 ? 0.5 : i / (n - 1); return { cx: x + 26 + a * 76, cy: wy - 8 + (n > 3 ? (i % 2 ? 4 : -4) : 0) }; };
    for (let i = 0; i < n; i++) {
      const w = k.wok[i]; const { cx, cy } = posW(i);
      if (!w) continue;
      const st = G.wokState(w); const C = D.COOK.wok;
      const cook = w.t < C.cook ? w.t / C.cook * 0.85 : w.t < C.done ? 0.85 + (w.t - C.cook) / (C.done - C.cook) * 0.2 : 1.05 + (w.t - C.done) / (C.burn - C.done) * 0.95;
      for (let j = 0; j < 5; j++) { const q = (this.t * 3 + j * 0.2 + i * 0.13) % 1; ellipse(ctx, cx + Math.cos(j * 1.3) * 13 * q, cy + Math.sin(j * 1.3) * 4 * q, 1.6 * (1 - q) + 0.4, 1.2 * (1 - q) + 0.3, 'rgba(255,245,200,.9)'); }
      ctx.save(); ctx.translate(cx, cy - 2); ctx.scale(0.72 * this.pressScale('wok' + i), 0.72 * this.pressScale('wok' + i)); drawGorengan(ctx, w.type, cook, 0, this.t); ctx.restore();
      if (st === 'pas') { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(this.t * 10) * 0.3; ellipse(ctx, cx, cy - 2, 14, 9, null, '#fff59d', 2.5); ctx.restore(); }
      if (st === 'coklat' || st === 'gosong') { for (let j = 0; j < 2; j++) { const q = (this.t * 0.8 + j / 2 + i * 0.3) % 1; ellipse(ctx, cx + Math.sin(q * 5) * 4, cy - 10 - q * 26, 3 + q * 5, 3 + q * 5, `rgba(80,80,80,${(st === 'gosong' ? 0.55 : 0.25) * (1 - q)})`); } }
      this.cookRing(cx, cy - 26, w.t, C, st === 'coklat' ? 'lembek' : st);
      this.reg('wok' + i, cx - 16, cy - 38, 32, 46, () => st === 'gosong' ? this.hooks.act('trashWok', i) : this.hooks.act('liftWok', i), () => this.hooks.act('trashWok', i));
    }
    // percikan minyak
    if (k.wok.some(Boolean) && Math.random() < 0.3) this.burst(x + 40 + Math.random() * 50 + this.ox, wy - 10 + this.oy, 1, { col: '#ffe082', size: 1.6, speed: 60, life: 0.4, g: 300 });
    // tombol
    const by = y + 206, bw2 = 59, bh = 54;
    const gi = (t) => (ctx, cx, cy) => { ctx.save(); ctx.translate(cx, cy); ctx.scale(0.95, 0.95); drawGorengan(ctx, t, 0.2, 0, 0); ctx.restore(); };
    const grHint = (t) => (this.need['gr:' + t] || 0) > k.rack.filter(r => r.type === t).length + k.wok.filter(w => w && w.type === t).length && k.wok.some(w => !w);
    this.btn(s, 'gBakwan', x + 4, by, bw2, bh, 'Bakwan', gi('bakwan'), s.inv.tepung, () => this.hooks.act('startGorengan', 'bakwan'), { col: '#fff3c4', hint: grHint('bakwan') });
    this.btn(s, 'gTempe', x + 65, by, bw2, bh, 'Tempe', gi('tempe'), s.inv.tempe, () => this.hooks.act('startGorengan', 'tempe'), { col: '#fff3c4', hint: grHint('tempe') });
    this.btn(s, 'gPisang', x + 4, by + bh + 6, bw2, bh, 'Pisang', gi('pisang'), s.inv.pisang, () => this.hooks.act('startGorengan', 'pisang'), { col: '#fff3c4', hint: grHint('pisang') });
    if (s.recipes.bakwanKeju) this.btn(s, 'gKeju', x + 65, by + bh + 6, bw2, bh, 'Bakwan Keju', gi('bakwanKeju'), Math.min(s.inv.keju, s.inv.tepung), () => this.hooks.act('startGorengan', 'bakwanKeju'), { col: '#fff59d' });
    else this.btn(s, 'gKeju', x + 65, by + bh + 6, bw2, bh, '', null, null, null, { locked: true });
    // minyak
    ctx.fillStyle = s.inv.minyak <= 5 ? '#ff8a80' : '#ffe0b2'; ctx.font = 'bold 8.5px system-ui'; ctx.textAlign = 'right'; ctx.fillText(`minyak ${Math.floor(s.inv.minyak)}`, x + 122, wy + 40);
  }

  panelBar(s, x, y, L) {
    const ctx = this.ctx, k = s.kitchen;
    this.panel(x, y, 'BAR KOPI & TEH', '#7b4a2b');
    // rak saset & termos dekor + tambahan resep
    const adds = Object.entries(G.ADDON_FOR).filter(([, v]) => v.some(([, r]) => s.recipes[r]));
    if (adds.length) {
      ctx.fillStyle = '#6d4c41'; ctx.font = 'bold 8.5px system-ui'; ctx.textAlign = 'left'; ctx.fillText('Tambahan resep:', x + 8, y + 34);
      adds.forEach(([a], i) => {
        const bx = x + 8 + i * 40, by2 = y + 40;
        const sc = this.pressScale('add' + a);
        ctx.save(); ctx.translate(bx + 18, by2 + 18); ctx.scale(sc, sc);
        ctx.fillStyle = '#fff8e1'; rr(ctx, -18, -18, 36, 36, 9); ctx.fill(); ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 1.5; ctx.stroke();
        drawIngredient(ctx, a, 0, -3, 0.65);
        ctx.fillStyle = '#4e342e'; ctx.font = 'bold 7.5px system-ui'; ctx.textAlign = 'center'; ctx.fillText(a === 'susu' ? 'Susu' : a === 'aren' ? 'Aren' : 'Jahe', 0, 15);
        ctx.restore();
        ctx.fillStyle = '#5d4037'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.fillText(Math.floor(s.inv[a]), bx + 32, by2 + 6);
        this.reg('add' + a, bx, by2, 36, 36, () => this.hooks.act('addDrinkAddon', a));
      });
    } else {
      // dekor: toples gula & saset
      ctx.fillStyle = 'rgba(230,240,255,.6)'; rr(ctx, x + 12, y + 32, 26, 34, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x + 14, y + 46, 22, 18); ctx.fillStyle = '#8d6e63'; rr(ctx, x + 11, y + 28, 28, 6, 2); ctx.fill();
      const sc = ['#c0392b', '#f1c40f', '#6d4c41', '#27ae60'];
      for (let i = 0; i < 6; i++) { ctx.fillStyle = sc[i % 4]; rr(ctx, x + 50 + i * 11, y + 30 + (i % 2) * 2, 10, 30, 2); ctx.fill(); }
      ctx.fillStyle = '#8a7a6a'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.fillText('resep rahasia muncul di sini', x + 64, y + 80);
    }
    // nampan & gelas
    const ty = y + 182;
    ctx.fillStyle = '#9e9e9e'; rr(ctx, x + 6, ty, 116, 8, 4); ctx.fill(); ctx.fillStyle = '#bdbdbd'; rr(ctx, x + 6, ty - 2, 116, 4, 2); ctx.fill();
    const n = k.glasses.length; const gw = 124 / n;
    for (let i = 0; i < n; i++) {
      const cx = x + 2 + gw * i + gw / 2, cy = ty - 2;
      const g = k.glasses[i];
      L.glasses[i] = { x: cx, y: cy - 22 };
      if (!g) { ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(120,90,60,.35)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx - 14, cy - 34); ctx.lineTo(cx - 10, cy); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx + 14, cy - 34); ctx.stroke(); ctx.setLineDash([]); this.reg('glassE' + i, cx - gw / 2, cy - 60, gw, 64, () => this.hooks.nope('Gelas kosong. Pilih minuman di tombol bawah')); continue; }
      const fill = Math.min(1, g.t / D.COOK.pour);
      ctx.save(); ctx.translate(cx, cy); const sc = 1.42 * this.pressScale('glass' + i); ctx.scale(sc, sc); drawGlass(ctx, g.base, g.addon, fill, this.t + i); ctx.restore();
      if (fill < 1) {
        // teko menuang
        const kx = cx + 16, ky = cy - 70;
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(-0.5);
        ctx.fillStyle = g.base === 'esTeh' ? '#c62828' : '#90a4ae'; rr(ctx, -10, -12, 20, 22, 6); ctx.fill(); ctx.fillStyle = '#607d8b'; ctx.fillRect(-14, -6, 6, 3); ctx.restore();
        ctx.strokeStyle = g.base === 'esTeh' ? '#c8641e' : g.base === 'kopiSusu' ? '#b07a4d' : '#3b2116'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(kx - 12, ky + 2); ctx.quadraticCurveTo(cx + 2, ky + 10, cx, cy - 34 + (1 - fill) * 0); ctx.stroke();
        this.cookRingSimple(cx, cy - 56, fill);
      } else {
        if (g.addon) { ctx.fillStyle = '#ffb300'; ctx.font = '10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('★', cx + 14, cy - 40); }
        if (this.need[g.addon ? `dr:${g.base}:${g.addon}` : `dr:${g.base}`]) this.cue(cx - gw / 2 + 2, cy - 50, gw - 4, 52);
        else if (s.customers.some(c => c.st === 'order')) { const need = Object.keys(this.need).find(q => q.startsWith(`dr:${g.base}:`) && !g.addon); this.warn(cx - gw / 2 + 2, cy - 50, gw - 4, 52, need ? 'Tambah ' + { jahe: 'jahe', aren: 'aren', susu: 'susu' }[need.split(':')[2]] : 'Tak dipesan'); }
      }
      this.reg('glass' + i, cx - gw / 2, cy - 60, gw, 64, () => this.hooks.act('serveGlass', i), () => this.hooks.act('trashGlass', i));
    }
    // tombol
    const by = y + 206, bw2 = 59, bh = 54;
    const dr = (b) => (ctx, cx, cy) => { ctx.save(); ctx.translate(cx, cy + 10); ctx.scale(0.75, 0.75); drawGlass(ctx, b, null, 1, 0); ctx.restore(); };
    const minStock = (arr) => Math.min(...arr.map(a => s.inv[a]));
    const drHint = (b) => Object.keys(this.need).filter(q => q === 'dr:' + b || q.startsWith('dr:' + b + ':')).reduce((a, q) => a + this.need[q], 0) > k.glasses.filter(g => g && g.base === b).length && k.glasses.some(g => !g);
    this.btn(s, 'dHitam', x + 4, by, bw2, bh, 'Kopi Hitam', dr('kopiHitam'), s.inv.kopi, () => this.hooks.act('startDrink', 'kopiHitam'), { col: '#efe1d1', hint: drHint('kopiHitam') });
    this.btn(s, 'dSusu', x + 65, by, bw2, bh, 'Kopi Susu', dr('kopiSusu'), minStock(['kopi', 'susu']), () => this.hooks.act('startDrink', 'kopiSusu'), { col: '#f5e6d3', hint: drHint('kopiSusu') });
    this.btn(s, 'dTeh', x + 4, by + bh + 6, bw2, bh, 'Es Teh', dr('esTeh'), minStock(['teh', 'es']), () => this.hooks.act('startDrink', 'esTeh'), { col: '#ffe8d6', hint: drHint('esTeh') });
    // gas
    const gx = x + 65, gy = by + bh + 6;
    ctx.fillStyle = '#efe7da'; rr(ctx, gx, gy, bw2, bh, 10); ctx.fill();
    drawIngredient(ctx, 'gas', gx + 18, gy + 24, 0.8);
    ctx.fillStyle = s.inv.gas < 15 ? '#e53935' : '#4e342e'; ctx.font = '800 9px system-ui'; ctx.textAlign = 'left'; ctx.fillText('Gas', gx + 32, gy + 18);
    const spare = Math.max(0, Math.ceil(s.inv.gas / 100) - 1), cur = s.inv.gas - spare * 100;
    ctx.fillStyle = '#ddd'; rr(ctx, gx + 32, gy + 24, 22, 6, 3); ctx.fill(); ctx.fillStyle = s.inv.gas < 15 ? '#e53935' : '#7cb342'; rr(ctx, gx + 32, gy + 24, 22 * Math.min(1, cur / 100), 6, 3); ctx.fill();
    ctx.fillStyle = '#6d4c41'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`${Math.ceil(cur)}%${spare ? ' +' + spare : ''}`, gx + 43, gy + 42);
    this.reg('gas', gx, gy, bw2, bh, () => this.hooks.onGas());
  }
  cookRingSimple(cx, cy, f) { const ctx = this.ctx; ellipse(ctx, cx, cy, 9, 9, 'rgba(255,255,255,.92)'); ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(cx, cy, 6.5, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke(); }

  // ---------------- Tutorial terpandu: tangan penunjuk + teks ----------------
  drawGuide() {
    const ctx = this.ctx, g = this.guide;
    const r = g.target ? this.regions.find(q => q.id === g.target) : null;
    let tx = this.CW / 2, ty = this.H / 2;
    if (r) {
      tx = r.x + r.w / 2; ty = r.y + r.h / 2;
      const pulse = (this.t * 1.6) % 1;
      ctx.save(); ctx.strokeStyle = `rgba(255,235,59,${1 - pulse})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(tx, ty, r.w / 2 + 6 + pulse * 14, r.h / 2 + 6 + pulse * 14, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffeb3b'; ctx.lineWidth = 3; rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); ctx.stroke(); ctx.restore();
      const bob = Math.sin(this.t * 6) * 6;
      ctx.save(); ctx.translate(tx + 10, ty + 14 + bob); ctx.rotate(-0.35); ctx.font = '34px system-ui'; ctx.textAlign = 'center'; ctx.fillText('👆', 0, 26); ctx.restore();
    }
    // kotak teks: di atas atau di bawah target
    const bw = Math.min(360, this.CW - 20), lines = wrapText(ctx, g.text, bw - 24, '800 13px system-ui');
    const bh = lines.length * 17 + 34;
    const below = ty < this.H * 0.45;
    let bx = Math.max(10, Math.min(this.CW - bw - 10, tx - bw / 2)), by = below ? Math.min(this.H - bh - 10, ty + (r ? r.h / 2 + 46 : 0)) : Math.max(72, ty - (r ? r.h / 2 + 30 : 0) - bh);
    ctx.save(); ctx.fillStyle = 'rgba(33,20,12,.94)'; rr(ctx, bx, by, bw, bh, 12); ctx.fill(); ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'left'; lines.forEach((l, i) => ctx.fillText(l, bx + 12, by + 20 + i * 17));
    ctx.fillStyle = '#ffcf3f'; ctx.font = '800 10.5px system-ui'; ctx.textAlign = 'right'; ctx.fillText('Lewati tutorial ›', bx + bw - 10, by + bh - 9);
    ctx.restore();
    this.regions.push({ id: 'guideSkip', x: bx + bw - 110, y: by + bh - 24, w: 110, h: 24, tap: () => this.hooks.onGuideSkip() });
  }

  // ---------------- Lapisan efek ----------------
  drawFx(s, dt) {
    const ctx = this.ctx;
    for (const p of this.parts) {
      p.life += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.life / p.max;
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      if (p.kind === 'conf') { p.rot += dt * 6; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.size / 2, -p.size, p.size, p.size * 2); ctx.restore(); }
      else if (p.kind === 'heart') { ctx.fillStyle = p.col; ctx.font = `${p.size * 4}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('♥', p.x, p.y); }
      else ellipse(ctx, p.x, p.y, p.size, p.size, p.col);
    }
    ctx.globalAlpha = 1;
    this.parts = this.parts.filter(p => p.life < p.max);
    // makanan terbang
    for (const f of this.flyers) {
      f.t += dt; const q = Math.min(1, f.t / f.dur); const e = 1 - Math.pow(1 - q, 3);
      const x = f.from.x + (f.to.x - f.from.x) * e, y = f.from.y + (f.to.y - f.from.y) * e - Math.sin(q * Math.PI) * 60;
      drawDish(ctx, f.key, x, y, 0.75 - q * 0.2, { steam: false });
      if (q >= 1 && !f.done) { f.done = true; this.burst(f.to.x, f.to.y, 8, { col: '#ffffff', size: 2, speed: 70 }); }
    }
    this.flyers = this.flyers.filter(f => f.t < f.dur + 0.05);
    // koin ke saldo
    const target = this.hooks.saldoPos?.() || { x: W / 2, y: 20 };
    for (const c of this.coins) {
      c.t += dt; if (c.t < 0) continue;
      const q = Math.min(1, c.t / c.dur);
      let x, y;
      if (q < 0.35) { const k = q / 0.35; x = c.x + c.vx * k * 0.35; y = c.y + c.vy * k * 0.35 + 200 * (k * 0.35) ** 2; c.mx = x; c.my = y; }
      else { const k = (q - 0.35) / 0.65; const e = k * k; x = c.mx + (target.x - c.mx) * e; y = c.my + (target.y - c.my) * e; }
      const spin = Math.abs(Math.cos(c.t * 14));
      ellipse(ctx, x, y, 5 * spin + 1, 5, '#ffcf3f', '#c98f12', 1.5);
      if (q >= 1 && !c.done) { c.done = true; this.hooks.coinHit?.(); }
    }
    this.coins = this.coins.filter(c => c.t < c.dur);
    // teks melayang
    for (const f of this.floats) {
      f.life += dt; const q = f.life / f.max; if (q >= 1) continue;
      const pop = q < 0.12 ? 0.6 + q / 0.12 * 0.5 : 1.1 - Math.min(0.1, (q - 0.12));
      ctx.save(); ctx.translate(f.x, f.y - q * 34); ctx.scale(pop, pop); ctx.globalAlpha = q > 0.75 ? (1 - q) / 0.25 : 1;
      ctx.font = `900 ${f.size}px system-ui`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,20,10,.75)';
      const lines = String(f.text).split('\n'); lines.forEach((l, i) => { ctx.strokeText(l, 0, i * (f.size + 2)); ctx.fillStyle = f.col; ctx.fillText(l, 0, i * (f.size + 2)); });
      ctx.restore();
    }
    this.floats = this.floats.filter(f => f.life < f.max);
    if (this.guide) this.drawGuide();
    // tooltip pesanan
    if (this.tip) {
      this.tip.t -= dt; if (this.tip.t <= 0) this.tip = null;
      else { ctx.font = '700 11px system-ui'; const lines = this.tip.text.split('\n'); const tw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 16; const th = lines.length * 15 + 8; const x = Math.max(4, Math.min(W - tw - 4, this.tip.x - tw / 2)); const y = Math.max(70, this.tip.y - th); ctx.fillStyle = 'rgba(33,22,15,.92)'; rr(ctx, x, y, tw, th, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; lines.forEach((l, i) => ctx.fillText(l, x + 8, y + 16 + i * 15)); }
    }
  }
}

// ---------------- Latar statis ----------------
function paintBackdrop(ctx, SH, streetY, won) {
  const windows = [];
  const base = streetY - 4;
  const houses = [
    { x: -10, w: 92, h: 120, col: '#f6d9b8', roof: '#b5523b', kind: 'kos', sign: 'KOS PUTRA' },
    { x: 84, w: 66, h: 96, col: '#cfe8e0', roof: '#8a6d5a', kind: 'rumah' },
    { x: 150, w: 70, h: 104, col: '#fbe3e8', roof: '#9b4f3a', kind: 'rumah' },
    { x: 222, w: 92, h: 132, col: '#dfe7f5', roof: '#6e5848', kind: 'kos', sign: 'KOS PUTRI' },
    { x: 316, w: 74, h: 88, col: '#efe3c9', roof: '#7b5b45', kind: 'kios' },
  ];
  // langit tetap transparan; gang di bawah
  for (const hs of houses) {
    const top = base - hs.h;
    ctx.fillStyle = hs.col; ctx.fillRect(hs.x, top, hs.w, hs.h);
    ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(hs.x + hs.w - 6, top, 6, hs.h);
    // atap
    ctx.fillStyle = hs.roof;
    if (hs.kind === 'kos') { ctx.fillRect(hs.x - 4, top - 8, hs.w + 8, 10); ctx.fillStyle = shade(hs.roof, -0.2); ctx.fillRect(hs.x - 4, top, hs.w + 8, 3); }
    else { ctx.beginPath(); ctx.moveTo(hs.x - 6, top + 2); ctx.lineTo(hs.x + hs.w / 2, top - 22); ctx.lineTo(hs.x + hs.w + 6, top + 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = shade(hs.roof, -0.25); ctx.lineWidth = 1; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(hs.x - 6 + i * 3, top + 2 - i * 4.8); ctx.lineTo(hs.x + hs.w + 6 - i * 3, top + 2 - i * 4.8); ctx.stroke(); } }
    // jendela
    if (hs.kind === 'kios') {
      ctx.fillStyle = '#9aa4ad'; ctx.fillRect(hs.x + 6, base - 52, hs.w - 12, 50);
      ctx.strokeStyle = '#7d8790'; ctx.lineWidth = 1; for (let y = base - 50; y < base; y += 4) { ctx.beginPath(); ctx.moveTo(hs.x + 6, y); ctx.lineTo(hs.x + hs.w - 6, y); ctx.stroke(); }
      if (!won) { ctx.fillStyle = '#ffd54a'; ctx.fillRect(hs.x + hs.w / 2 - 5, base - 22, 10, 8); ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hs.x + hs.w / 2, base - 22, 3.5, Math.PI, 0); ctx.stroke(); }
      else { ctx.fillStyle = '#ffeb99'; ctx.fillRect(hs.x + 6, base - 52, hs.w - 12, 50); }
      continue;
    }
    const floors = hs.kind === 'kos' ? 3 : 2;
    for (let f = 0; f < floors; f++) {
      const wy = top + 12 + f * (hs.h - 20) / floors;
      const nw = hs.kind === 'kos' ? 3 : 2;
      for (let i = 0; i < nw; i++) {
        const ww = hs.kind === 'kos' ? 16 : 18, wx = hs.x + 10 + i * (hs.w - 20 - ww) / Math.max(1, nw - 1);
        if (f === floors - 1 && i === 1 && hs.kind !== 'kos') { ctx.fillStyle = '#8d5a3b'; ctx.fillRect(wx - 2, base - 34, 20, 34); continue; }
        ctx.fillStyle = '#8fb6c9'; ctx.fillRect(wx, wy, ww, 18); windows.push([wx + 1, wy + 1, ww - 2, 16, windows.length]);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.strokeRect(wx, wy, ww, 18); ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + 18); ctx.stroke();
      }
    }
    if (hs.kind === 'kos') { ctx.fillStyle = '#2f5d8a'; rr(ctx, hs.x + hs.w / 2 - 26, top + hs.h - 26, 52, 12, 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center'; ctx.fillText(hs.sign, hs.x + hs.w / 2, top + hs.h - 17); ctx.fillStyle = '#9e9e9e'; ctx.fillRect(hs.x + 8, top + 30, 14, 8); }
  }
  // pagar & got
  ctx.fillStyle = '#cfcfcf'; ctx.fillRect(0, base, W, 4);
  // jalan gang
  const g = ctx.createLinearGradient(0, base + 4, 0, streetY + 12);
  g.addColorStop(0, '#8b8f96'); g.addColorStop(1, '#6f747b');
  ctx.fillStyle = g; ctx.fillRect(0, base + 4, W, streetY + 12 - base - 4);
  ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 30; i++) ctx.fillRect((i * 37) % W, base + 6 + (i * 13) % 14, 2, 1);
  // tiang listrik & kabel
  ctx.fillStyle = '#6d6d6d'; ctx.fillRect(112, base - 150, 5, 150);
  ctx.fillStyle = '#555'; ctx.fillRect(100, base - 146, 30, 4);
  ctx.strokeStyle = 'rgba(30,30,30,.55)'; ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-10, base - 150 + i * 5); ctx.quadraticCurveTo(60, base - 130 + i * 6, 114, base - 144 + i * 2); ctx.quadraticCurveTo(250, base - 118 + i * 7, W + 10, base - 140 + i * 4); ctx.stroke(); }
  // pot & tanaman depan rumah
  for (const px of [90, 200, 300]) { ctx.fillStyle = '#a1502e'; ctx.fillRect(px, base - 10, 10, 10); ctx.fillStyle = '#3b8d4b'; ellipse(ctx, px + 5, base - 14, 8, 7, '#3b8d4b'); }
  return windows;
}

// latar Babak 2: jalan raya di depan mulut gang, deretan ruko, Kafe Senja di seberang
function paintBackdropKios(ctx, SH, streetY, rivalOpen, klinik) {
  const windows = [];
  const base = streetY - 26;
  const shops = [
    { x: -6, w: 78, h: 92, col: '#f3e5ab', sign: 'FOTOKOPI', sc: '#1565c0' },
    { x: 74, w: 72, h: 108, col: '#d7e8d0', sign: 'KONTER HP', sc: '#2e7d32' },
    { x: 148, w: 70, h: 98, col: '#f8d7c9', sign: 'LAUNDRY', sc: '#ad1457' },
    klinik ? { x: 220, w: 66, h: 112, col: '#eef6f5', sign: 'KLINIK 24 JAM', sc: '#00897b', klinik } : { x: 220, w: 66, h: 112, col: '#dfe3ee', sign: 'APOTEK', sc: '#00897b' },
  ];
  for (const sp of shops) {
    const top = base - sp.h;
    ctx.fillStyle = sp.col; ctx.fillRect(sp.x, top, sp.w, sp.h);
    ctx.fillStyle = shade(sp.col, -0.15); ctx.fillRect(sp.x - 2, top - 6, sp.w + 4, 8);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 2; i++) { const wx = sp.x + 10 + i * (sp.w - 32), wy = top + 10 + f * 26; ctx.fillStyle = '#8fb6c9'; ctx.fillRect(wx, wy, 14, 16); windows.push([wx + 1, wy + 1, 12, 14, windows.length]); }
    ctx.fillStyle = sp.sc; rr(ctx, sp.x + 4, base - 44, sp.w - 8, 11, 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center'; ctx.fillText(sp.sign, sp.x + sp.w / 2, base - 36);
    if (sp.klinik) { // pintu kaca & palang merah
      ctx.fillStyle = '#cfe9e6'; ctx.fillRect(sp.x + 6, base - 30, sp.w - 12, 30); ctx.strokeStyle = '#00897b'; ctx.lineWidth = 1.5; ctx.strokeRect(sp.x + 6, base - 30, sp.w - 12, 30); ctx.beginPath(); ctx.moveTo(sp.x + sp.w / 2, base - 30); ctx.lineTo(sp.x + sp.w / 2, base); ctx.stroke();
      ctx.fillStyle = '#fff'; ellipse(ctx, sp.x + sp.w / 2, base - 58, 9, 9, '#fff'); ctx.fillStyle = '#e53935'; ctx.fillRect(sp.x + sp.w / 2 - 6, base - 60, 12, 4); ctx.fillRect(sp.x + sp.w / 2 - 2, base - 64, 4, 12);
      continue;
    }
    ctx.fillStyle = '#9aa4ad'; ctx.fillRect(sp.x + 6, base - 30, sp.w - 12, 30); ctx.strokeStyle = '#7d8790'; ctx.lineWidth = 1; for (let y = base - 28; y < base; y += 4) { ctx.beginPath(); ctx.moveTo(sp.x + 6, y); ctx.lineTo(sp.x + sp.w - 6, y); ctx.stroke(); }
  }
  // Kafe Senja (atau bangunan yang sedang direnovasi)
  const kx = 288, kw = 118, kh = 116, ktop = base - kh;
  ctx.fillStyle = rivalOpen ? '#f6e1d3' : '#d6d0c6'; ctx.fillRect(kx, ktop, kw, kh);
  if (rivalOpen) {
    ctx.fillStyle = '#4e6e5d'; ctx.fillRect(kx - 3, ktop - 8, kw + 6, 10);
    ctx.fillStyle = 'rgba(255,236,200,.85)'; ctx.fillRect(kx + 8, base - 62, kw - 16, 58);
    ctx.strokeStyle = '#4e6e5d'; ctx.lineWidth = 2; ctx.strokeRect(kx + 8, base - 62, kw - 16, 58); ctx.beginPath(); ctx.moveTo(kx + kw / 2, base - 62); ctx.lineTo(kx + kw / 2, base - 4); ctx.stroke();
    for (const px of [kx + 20, kx + 40, kx + 78, kx + 98]) { ellipse(ctx, px, base - 24, 6, 2, '#8d6e63'); ctx.fillStyle = '#8d6e63'; ctx.fillRect(px - 1, base - 24, 2, 12); }
    ctx.fillStyle = '#2f4a3d'; rr(ctx, kx + 14, ktop + 12, kw - 28, 18, 9); ctx.fill();
    ctx.fillStyle = '#ffe9c7'; ctx.font = 'italic 800 11px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('Kafe Senja', kx + kw / 2, ktop + 25);
    ctx.fillStyle = '#6d8f7b'; for (const px of [kx + 4, kx + kw - 14]) { ctx.fillRect(px, base - 18, 10, 14); ellipse(ctx, px + 5, base - 22, 8, 8, '#5c8a5c'); }
  } else {
    ctx.fillStyle = '#9e9e9e'; ctx.fillRect(kx + 8, base - 60, kw - 16, 56);
    ctx.fillStyle = '#fff'; rr(ctx, kx + 10, ktop + 14, kw - 20, 20, 3); ctx.fill();
    ctx.fillStyle = '#e53935'; ctx.font = '900 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('SEGERA BUKA', kx + kw / 2, ktop + 28);
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(kx + 10 + i * 26, base - 4); ctx.lineTo(kx + 22 + i * 26, ktop + 40); ctx.stroke(); }
  }
  // trotoar
  ctx.fillStyle = '#cfcfcf'; ctx.fillRect(0, base, W, 6);
  // jalan raya dengan marka
  const g = ctx.createLinearGradient(0, base + 6, 0, streetY + 12);
  g.addColorStop(0, '#5f646b'); g.addColorStop(1, '#4b5056');
  ctx.fillStyle = g; ctx.fillRect(0, base + 6, W, streetY + 12 - base - 6);
  ctx.fillStyle = '#f5f5f5'; const my = (base + 6 + streetY + 12) / 2; for (let x = 0; x < W; x += 34) ctx.fillRect(x, my - 1.5, 18, 3);
  ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 37) % W, base + 8 + (i * 13) % 24, 2, 1);
  // tiang listrik & kabel
  ctx.fillStyle = '#6d6d6d'; ctx.fillRect(70, base - 150, 5, 150);
  ctx.strokeStyle = 'rgba(30,30,30,.55)'; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-10, base - 140 + i * 5); ctx.quadraticCurveTo(40, base - 120 + i * 6, 72, base - 146 + i * 2); ctx.quadraticCurveTo(250, base - 110 + i * 7, W + 10, base - 134 + i * 4); ctx.stroke(); }
  return windows;
}

function dishShort(k) { return G.dishName(k).replace('Roti Bakar ', 'Roti ').replace('Nasi Telur + Sambal', 'Nasi Telur +Sambal').replace('Tempe Goreng', 'Tempe').replace('Pisang Goreng', 'Pisang').replace(' + Telur Rebus', ' +Telur').replace(' + Telur Ceplok', ' +Ceplok').replace(' + Pedas x2', ' +Pedas2').replace(' + Pedas', ' +Pedas').replace(' + Kornet', ' +Kornet'); }
function signName(s) { return (s.warkopName || 'Mampir Dulu!').slice(0, 20); }
function fitFont(ctx, t, maxW, px, w) { let f = px; ctx.font = `${w} ${f}px system-ui`; while (f > 8 && ctx.measureText(t).width > maxW) { f -= 1; ctx.font = `${w} ${f}px system-ui`; } }
function fitText(ctx, t, maxW) { if (ctx.measureText(t).width <= maxW) return t; while (t.length > 3 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); return t + '…'; }
function woodGrain(ctx, x, y, w, h, col) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1; for (let i = 0; i < h; i += 5) { ctx.beginPath(); ctx.moveTo(x, y + i); for (let xx = 0; xx <= w; xx += 40) ctx.quadraticCurveTo(x + xx + 20, y + i + Math.sin(i * 0.7 + xx) * 2, x + xx + 40, y + i); ctx.stroke(); } ctx.restore(); }
function wrapText(ctx, text, maxW, font) { ctx.save(); ctx.font = font; const words = text.split(' '), out = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); ctx.restore(); return out; }
function bowlKeyOf(b) { return G.miKey(b.style, b.telur, b.cabai, b.kornet); }
function lerp(a, b, t) { return a + (b - a) * t; }
function lerpHex(a, b, t) {
  t = Math.max(0, Math.min(1, t));
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = ((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t, g = ((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t, bb = (pa & 255) * (1 - t) + (pb & 255) * t;
  return '#' + ((1 << 24) + ((r | 0) << 16) + ((g | 0) << 8) + (bb | 0)).toString(16).slice(1);
}
function wrap(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function randLook() {
  const r = Math.random;
  const female = r() < 0.5;
  return { seed: (r() * 1e9) | 0, outfit: ['mahasiswa', 'pekerja', 'ibu', 'pelajar', 'kantoran'][(r() * 5) | 0], female, skin: (r() * 6) | 0, face: (r() * 3) | 0, hair: female ? (r() < 0.6 ? 'kerudung' : 'panjang') : ['pendek', 'cepak', 'jabrik', 'topi'][(r() * 4) | 0], hairCol: (r() * 4) | 0, kerudungCol: (r() * 8) | 0, clothCol: (r() * 8) | 0 };
}
