// ============================================================
//  MAMPIR DULU! — SUARA (semua dibuat dengan Web Audio, tanpa file)
//  v1.1: musik lo-fi hangat (piano elektrik, bas lembut, sapuan drum),
//  suasana berlapis sesuai waktu: pagi, siang, sore, malam, hujan.
// ============================================================
function genFry(a, sr) {
  // desis dasar lembut (derau putih disaring lolos-tinggi satu kutub)
  let hp = 0, prev = 0;
  for (let i = 0; i < a.length; i++) { const x = Math.random() * 2 - 1; hp = 0.92 * (hp + x - prev); prev = x; a[i] = hp * 0.05; }
  // letupan minyak: banyak letupan kecil, sesekali letupan besar
  const addPop = (pos, f, len, amp) => {
    const n = Math.floor(len * sr), att = Math.max(2, Math.floor(0.00025 * sr)), w = 2 * Math.PI * f / sr, ph = Math.random() * 6.28;
    for (let k = 0; k < n && pos + k < a.length; k++) {
      const env = (k < att ? 0.5 - 0.5 * Math.cos(Math.PI * k / att) : 1) * Math.exp(-5 * k / n);
      a[pos + k] += Math.sin(ph + w * k) * env * amp;
    }
  };
  const dur = a.length / sr;
  for (let i = 0, N = Math.floor(dur * 220); i < N; i++) addPop(Math.floor(Math.random() * a.length), 2200 + Math.random() * 4200, 0.0008 + Math.random() * 0.0025, 0.04 + Math.pow(Math.random(), 3) * 0.35);
  for (let i = 0, N = Math.floor(dur * 18); i < N; i++) addPop(Math.floor(Math.random() * a.length), 700 + Math.random() * 900, 0.004 + Math.random() * 0.006, 0.05 + Math.random() * 0.12);
  for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * 1.3);
}

export class Audio {
  constructor() {
    this.ctx = null; this.sound = true; this.music = true;
    this.vol = { music: 0.6, sfx: 0.8, amb: 0.6 };
    this.loops = {}; this.nextBar = 0; this.bar = 0;
    this.bufs = {}; this.last = {}; this.voices = 0; this.musicBufs = {}; this.musicSrc = null; this.lite = false;
  }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    // 'playback' = penyangga lebih besar: suara tidak putus-putus saat layar sedang berat
    let c; try { c = new AC({ latencyHint: 'playback' }); } catch (e) { c = new AC(); }
    this.ctx = c;
    this.master = c.createGain(); this.master.gain.value = 0.7;
    // kompresor lembut lalu pembatas (limiter) supaya tidak pernah pecah saat suara bertumpuk
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.12;
    this.master.connect(comp); comp.connect(lim); lim.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.amb = c.createGain(); this.amb.connect(this.master);
    this.mus = c.createGain(); this.mus.connect(this.master);
    this.OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!this.OAC) { // cadangan: musik dirakit langsung (tanpa gema)
      this.musDry = c.createGain(); this.musDry.gain.value = 0.8;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; this.musDry.connect(lp); lp.connect(this.mus);
    }
    // derau: dibuat 4 detik lalu ujungnya disilang-pudarkan agar berulang mulus (tanpa bunyi klik)
    const mk = (gen) => {
      const sr = c.sampleRate, n = sr * 4, F = Math.floor(sr * 0.3);
      const raw = new Float32Array(n + F); gen(raw);
      let peak = 0; for (let i = 0; i < raw.length; i++) peak = Math.max(peak, Math.abs(raw[i]));
      const buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = raw[i] / (peak || 1) * 0.9;
      for (let i = 0; i < F; i++) { const k = i / F; d[i] = (raw[i] * k + raw[n + i] * (1 - k)) / (peak || 1) * 0.9; }
      return buf;
    };
    this.white = mk(a => { for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; });
    this.brown = mk(a => { let l = 0; for (let i = 0; i < a.length; i++) { l = 0.985 * l + 0.06 * (Math.random() * 2 - 1); a[i] = l; } });
    this.pink = mk(a => { let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < a.length; i++) { const x = Math.random() * 2 - 1; b0 = 0.997 * b0 + x * 0.029591; b1 = 0.985 * b1 + x * 0.032534; b2 = 0.95 * b2 + x * 0.048056; a[i] = b0 + b1 + b2 + x * 0.05; } });
    // suara menggoreng: desis lembut + letupan minyak kecil yang sudah dihaluskan (bukan derau putih kasar)
    this.fry = mk(a => genFry(a, c.sampleRate));
    // lapisan berulang
    this.loops.sizzle = this.noiseLoop(this.fry, 'lowpass', 8500, 0.5, this.sfx);
    this.loops.boil = this.noiseLoop(this.brown, 'lowpass', 520, 1, this.sfx);
    this.loops.street = this.noiseLoop(this.pink, 'lowpass', 420, 0.6, this.amb);
    this.loops.crowd = this.noiseLoop(this.pink, 'bandpass', 700, 1.4, this.amb);
    this.loops.rain = this.noiseLoop(this.pink, 'highpass', 1400, 0.4, this.amb);
    this.loops.rainLow = this.noiseLoop(this.brown, 'lowpass', 300, 0.5, this.amb);
    this.nextCrackle = 0; this.nextBubble = 0; this.nextAmb = 0; this.nextCricket = 0; this.nextBird = 0;
    this.applyVolumes();
    if (this.OAC) this.prerender();
  }
  // ---------- semua efek suara & musik dibuat SEKALI di awal (tanpa merakit suara saat layar sibuk) ----------
  withCtx(oc, dest, fn) {
    const keep = { ctx: this.ctx, sfx: this.sfx, amb: this.amb, musDry: this.musDry };
    this.ctx = oc; this.sfx = dest; this.amb = dest; this.musDry = dest;
    try { fn(); } finally { Object.assign(this, keep); }
  }
  async renderSfx(key, name, arg, dur) {
    const sr = this.ctx.sampleRate; const oc = new this.OAC(1, Math.ceil(sr * dur), sr);
    const dest = oc.createGain(); dest.connect(oc.destination);
    this.withCtx(oc, dest, () => this.playRaw(name, arg));
    this.bufs[key] = await oc.startRendering();
  }
  async prerender() {
    const list = [['tap', 0.15], ['drop', 0.45], ['egg', 0.4], ['drain', 0.7], ['sprinkle', 0.3], ['sizzleIn', 0.95], ['lift', 0.25], ['pour', 1.75], ['ice', 1.7], ['stir', 0.4], ['serve', 0.25],
      ['kaching', 0.55], ['trash', 0.4], ['nope', 0.35], ['angry', 0.5], ['ping', 0.5], ['accept', 0.3], ['box', 0.3], ['fanfare', 1.1], ['fail', 0.75], ['meow', 0.6], ['arrive', 0.15], ['bell', 0.9], ['page', 0.25], ['thunder', 3.2], ['moto', 2.3], ['gol', 3], ['kokok', 1.6]];
    try {
      for (const [n, d] of list) await this.renderSfx(n, n, undefined, d);
      for (let i = 0; i <= 8; i++) await this.renderSfx('coin' + i, 'coin', i, 0.3);
      for (let i = 2; i <= 10; i++) await this.renderSfx('combo' + i, 'combo', i, 0.35);
      for (let i = 0; i < 4; i++) { await this.renderSfx('bubble' + i, 'bubble', i, 0.12); await this.renderSfx('bird' + i, 'bird', i, 0.7); }
      await this.renderSfx('cricket', 'cricket', 0, 0.3);
      for (const m of ['pagi', 'ramai', 'malam']) await this.renderMusic(m);
    } catch (e) { /* tetap pakai cadangan */ }
  }
  // musik larut malam (Babak 3) baru dirakit saat pertama kali dibutuhkan; sebelum siap, musik malam tetap jalan
  siapkanLarut() { if (this.larutMulai || !this.OAC || !this.musicBufs.malam) return; this.larutMulai = true; this.renderMusic('larut').catch(() => { }); }
  barLen(mood) { return 4 * 60 / (mood === 'larut' ? 64 : mood === 'malam' ? 76 : mood === 'ramai' ? 112 : 92); }
  async renderMusic(mood) {
    if (this.musicBufs[mood]) return;
    const sr = this.ctx.sampleRate, L = this.barLen(mood) * 8, tail = 2.2;
    const oc = new this.OAC(1, Math.ceil(sr * (L + tail)), sr);
    const out = oc.createGain(); out.connect(oc.destination);
    const rev = oc.createConvolver(); { const n = Math.floor(sr * 1.6), b = oc.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5); } rev.buffer = b; }
    const revG = oc.createGain(); revG.gain.value = 0.32; rev.connect(revG); revG.connect(out);
    const dry = oc.createGain(); dry.gain.value = 0.8; const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    dry.connect(lp); lp.connect(out); lp.connect(rev);
    const keepBar = this.bar, keepNext = this.nextBar;
    this.withCtx(oc, dry, () => { this.bar = 0; this.nextBar = 0; this.scheduleMusic(mood, L - this.barLen(mood) / 2); });
    this.bar = keepBar; this.nextBar = keepNext;
    const r = await oc.startRendering();
    // gema di ujung disambung ke awal supaya putaran berulang mulus
    const n = Math.floor(sr * L), buf = this.ctx.createBuffer(1, n, sr), d = buf.getChannelData(0), src = r.getChannelData(0);
    d.set(src.subarray(0, n)); for (let i = 0; i < src.length - n && i < n; i++) d[i] += src[n + i];
    this.musicBufs[mood] = buf;
  }
  startMusic(mood) {
    if (mood === 'larut') { this.siapkanLarut(); if (!this.musicBufs.larut) mood = 'malam'; }
    const c = this.ctx, buf = this.musicBufs[mood]; if (!buf) return false;
    if (this.musicSrc && this.musicSrc.mood === mood) return true;
    const t = c.currentTime;
    if (this.musicSrc) { const old = this.musicSrc; old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0, t + 1.6); old.src.stop(t + 1.7); }
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.6);
    src.connect(g); g.connect(this.mus); src.start(t + 0.05);
    this.musicSrc = { src, g, mood };
    return true;
  }
  stopMusic() { if (!this.musicSrc) return; const t = this.ctx.currentTime, m = this.musicSrc; m.g.gain.setTargetAtTime(0, t, 0.3); m.src.stop(t + 1.5); this.musicSrc = null; }
  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => { }); }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); }
  impulse(sec, decay) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sec), buf = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return buf;
  }
  setVolumes(v) { Object.assign(this.vol, v); this.applyVolumes(); }
  setSound(on) { this.sound = on; this.applyVolumes(); }
  setMusic(on) { this.music = on; this.applyVolumes(); }
  applyVolumes() {
    if (!this.ctx) return; const t = this.ctx.currentTime, on = this.sound ? 1 : 0;
    this.sfx.gain.setTargetAtTime(0.9 * this.vol.sfx * on, t, 0.05);
    this.amb.gain.setTargetAtTime(0.7 * this.vol.amb * on, t, 0.1);
    this.mus.gain.setTargetAtTime(0.5 * this.vol.music * on * (this.music ? 1 : 0), t, 0.1);
  }
  noiseLoop(buf, type, freq, q, out) {
    const c = this.ctx; const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(out); src.start(0, Math.random() * 1.5);
    return { g, f };
  }
  level(name, v, tc = 0.4) { if (!this.ctx) return; const L = this.loops[name]; if (!L || Math.abs((L.last ?? -1) - v) < 0.002) return; L.last = v; L.g.gain.setTargetAtTime(v, this.ctx.currentTime, tc); }

  tone(freq, dur, { type = 'sine', vol = 0.3, attack = 0.005, slide = 0, delay = 0, at, out } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = at ?? c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, { type = 'bandpass', freq = 2000, q = 1, vol = 0.3, delay = 0, at, buf, out, sweep, attack = 0.002 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = at ?? c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = buf || this.white;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q; if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(out || this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  // piano elektrik lembut (dua sinus + tremolo)
  epiano(freq, at, dur, vol) {
    const c = this.ctx;
    const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(vol * 0.35, at + 0.35); g.gain.exponentialRampToValueAtTime(0.0006, at + dur);
    const o1 = c.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2.003;
    const g2 = c.createGain(); g2.gain.value = 0.18;
    const trem = c.createOscillator(); trem.frequency.value = 4.2; const tg = c.createGain(); tg.gain.value = vol * 0.18; trem.connect(tg); tg.connect(g.gain);
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.musDry);
    o1.start(at); o2.start(at); trem.start(at); o1.stop(at + dur + 0.1); o2.stop(at + dur + 0.1); trem.stop(at + dur + 0.1);
  }
  pluck(freq, at, vol) { // petikan ukulele/kecapi singkat
    const c = this.ctx; const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq * 6, at); f.frequency.exponentialRampToValueAtTime(freq * 1.2, at + 0.4);
    const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, at + 0.7);
    o.connect(f); f.connect(g); g.connect(this.musDry); o.start(at); o.stop(at + 0.8);
  }

  play(name, arg) {
    if (!this.ctx || !this.sound) return;
    const key = name === 'coin' ? 'coin' + Math.min(8, arg || 0) : name === 'combo' ? 'combo' + Math.max(2, Math.min(10, arg || 2)) : name;
    const buf = this.bufs[key];
    if (!buf) return this.playRaw(name, arg);
    const c = this.ctx, now = c.currentTime;
    // bunyi yang sama tidak menumpuk, dan jumlah suara bersamaan dibatasi
    if (now - (this.last[key] ?? -1) < 0.04) return;
    if (this.voices >= 12 && !['fanfare', 'kaching', 'fail', 'bell', 'gol'].includes(name)) return;
    this.last[key] = now;
    const src = c.createBufferSource(); src.buffer = buf;
    let out = ['thunder', 'moto', 'cricket', 'gol', 'kokok'].includes(name) || key.startsWith('bird') ? this.amb : this.sfx;
    if (name === 'moto' && c.createStereoPanner) { const p = c.createStereoPanner(), d = Math.random() < 0.5 ? -1 : 1; p.pan.setValueAtTime(-d, now); p.pan.linearRampToValueAtTime(d, now + 2); p.connect(out); out = p; }
    src.connect(out); this.voices++; src.onended = () => { this.voices--; try { src.disconnect(); } catch (e) { } };
    src.start(now);
  }
  playRaw(name, arg) {
    if (!this.ctx) return;
    switch (name) {
      case 'bubble': this.tone(180 + (arg || 0) * 60, 0.06, { vol: 0.04, slide: 1.8 }); break;
      case 'bird': { const f = 2600 + (arg || 0) * 450; for (let k = 0; k < 2 + ((arg || 0) % 3); k++) this.tone(f * (1 + k * 0.08), 0.09, { vol: 0.03, slide: 1.25, delay: k * 0.12, out: this.amb }); break; }
      case 'cricket': for (let k = 0; k < 3; k++) this.tone(4300, 0.04, { vol: 0.018, delay: k * 0.07, out: this.amb }); break;
      case 'tap': this.tone(900, 0.05, { type: 'triangle', vol: 0.1 }); break;
      case 'drop': this.noise(0.3, { type: 'lowpass', freq: 900, vol: 0.3, attack: 0.008, buf: this.brown }); this.tone(220, 0.15, { vol: 0.12, slide: 0.5 }); break;
      case 'egg': this.tone(1300, 0.04, { type: 'square', vol: 0.05 }); this.noise(0.25, { type: 'bandpass', freq: 3000, vol: 0.14, delay: 0.04 }); break;
      case 'drain': this.noise(0.55, { type: 'bandpass', freq: 1800, q: 0.7, vol: 0.22, attack: 0.03, sweep: 600 }); break;
      case 'sprinkle': for (let i = 0; i < 4; i++) this.tone(2500 + Math.random() * 1500, 0.03, { type: 'square', vol: 0.025, delay: i * 0.03 }); break;
      case 'sizzleIn': this.noise(0.8, { type: 'lowpass', freq: 7000, q: 0.5, vol: 0.32, buf: this.fry, attack: 0.04 }); break;
      case 'lift': this.tone(700, 0.06, { type: 'triangle', vol: 0.1 }); this.tone(1050, 0.08, { type: 'triangle', vol: 0.09, delay: 0.05 }); break;
      case 'pour': this.noise(1.6, { type: 'bandpass', freq: 900, q: 2, vol: 0.16, sweep: 1600, attack: 0.05 }); break;
      case 'ice': for (let i = 0; i < 3; i++) this.tone(2200 + i * 400, 0.12, { vol: 0.1, delay: i * 0.07 }); this.noise(1.4, { type: 'bandpass', freq: 1100, q: 2, vol: 0.13, delay: 0.2, sweep: 1800 }); break;
      case 'stir': for (let i = 0; i < 3; i++) this.tone(3100, 0.05, { vol: 0.07, delay: i * 0.09 }); break;
      case 'serve': this.tone(660, 0.08, { type: 'triangle', vol: 0.16 }); this.tone(990, 0.1, { type: 'triangle', vol: 0.12, delay: 0.06 }); break;
      case 'coin': { const c = arg || 0; const f = 1400 + Math.min(8, c) * 60; this.tone(f, 0.07, { type: 'square', vol: 0.04 }); this.tone(f * 1.5, 0.16, { type: 'triangle', vol: 0.06, delay: 0.05 }); break; }
      case 'kaching': this.tone(1318, 0.1, { type: 'triangle', vol: 0.1 }); this.tone(1760, 0.1, { type: 'triangle', vol: 0.1, delay: 0.07 }); this.tone(2637, 0.3, { type: 'sine', vol: 0.1, delay: 0.14 }); break;
      case 'combo': { const n = Math.min(10, arg || 2); for (let i = 0; i < 3; i++) this.tone(523 * Math.pow(1.06, n * 2 + i * 4), 0.12, { type: 'triangle', vol: 0.1, delay: i * 0.06 }); break; }
      case 'trash': this.noise(0.25, { type: 'lowpass', freq: 600, vol: 0.28, attack: 0.006, buf: this.brown }); this.tone(160, 0.12, { vol: 0.16, slide: 0.6 }); break;
      case 'nope': this.tone(260, 0.1, { type: 'triangle', vol: 0.09 }); this.tone(200, 0.14, { type: 'triangle', vol: 0.08, delay: 0.09 }); break;
      case 'angry': this.tone(330, 0.35, { type: 'sawtooth', vol: 0.04, slide: 0.55 }); break;
      case 'ping': this.tone(1568, 0.12, { vol: 0.16 }); this.tone(2093, 0.25, { vol: 0.14, delay: 0.12 }); break;
      case 'accept': this.tone(880, 0.08, { vol: 0.13 }); this.tone(1320, 0.12, { vol: 0.13, delay: 0.07 }); break;
      case 'box': this.noise(0.15, { type: 'lowpass', freq: 400, vol: 0.32, attack: 0.006, buf: this.brown }); this.tone(130, 0.1, { vol: 0.2 }); break;
      case 'fanfare': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, { type: 'triangle', vol: 0.12, delay: i * 0.09 })); this.tone(1568, 0.6, { vol: 0.08, delay: 0.38 }); break;
      case 'fail': [392, 349, 311].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.1, delay: i * 0.15 })); break;
      case 'meow': this.tone(700, 0.35, { type: 'sawtooth', vol: 0.035, slide: 1.4 }); this.tone(900, 0.3, { vol: 0.05, delay: 0.15, slide: 0.6 }); break;
      case 'arrive': this.tone(1200, 0.05, { vol: 0.03 }); break;
      case 'bell': this.tone(1760, 0.8, { vol: 0.08 }); this.tone(2637, 0.5, { vol: 0.04, delay: 0.02 }); break;
      case 'thunder': this.noise(3, { type: 'lowpass', freq: 380, vol: 0.36, buf: this.brown, out: this.amb, sweep: 70, attack: 0.08 }); break;
      case 'page': this.noise(0.15, { type: 'bandpass', freq: 3200, q: 0.7, vol: 0.07, attack: 0.01 }); break;
      case 'moto': this.motor(); break;
      // sorak penonton: derau lembut yang naik lalu turun, ditambah dua siulan jauh
      case 'gol': this.noise(2.7, { type: 'bandpass', freq: 620, q: 0.8, vol: 0.5, attack: 0.45, buf: this.pink, sweep: 900 }); this.noise(2.4, { type: 'bandpass', freq: 1500, q: 0.9, vol: 0.18, attack: 0.55, buf: this.pink });
        for (const [f, d] of [[1500, 0.5], [1850, 1.1]]) this.tone(f, 0.45, { vol: 0.03, attack: 0.05, slide: 1.25, delay: d }); break;
      // ayam jantan di kejauhan
      case 'kokok': for (const [f, d, l, sl] of [[560, 0, 0.16, 1.15], [700, 0.2, 0.14, 1.1], [760, 0.38, 0.2, 1.2], [900, 0.62, 0.7, 0.62]]) { this.tone(f, l, { type: 'triangle', vol: 0.05, attack: 0.02, slide: sl, delay: d }); this.tone(f * 2, l, { vol: 0.012, attack: 0.02, slide: sl, delay: d }); } break;
    }
  }
  motor() { // motor lewat: naik lalu turun (efek Doppler sederhana)
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(110, t + 0.9); o.frequency.linearRampToValueAtTime(65, t + 2);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 2.1);
    const pan = c.createStereoPanner ? c.createStereoPanner() : null;
    o.connect(f); f.connect(g);
    if (pan) { const d = Math.random() < 0.5 ? -1 : 1; pan.pan.setValueAtTime(-d, t); pan.pan.linearRampToValueAtTime(d, t + 2); g.connect(pan); pan.connect(this.amb); } else g.connect(this.amb);
    o.start(t); o.stop(t + 2.2);
  }

  // suling lembut (melodi)
  flute(freq, at, dur, vol) {
    const c = this.ctx; const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq; const g2 = c.createGain(); g2.gain.value = 0.25;
    const vib = c.createOscillator(); vib.frequency.value = 5; const vg = c.createGain(); vg.gain.setValueAtTime(0, at); vg.gain.linearRampToValueAtTime(freq * 0.006, at + Math.min(0.3, dur)); vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.05); g.gain.setValueAtTime(vol, at + Math.max(0.06, dur - 0.08)); g.gain.linearRampToValueAtTime(0.0001, at + dur + 0.05);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.musDry);
    o.start(at); o2.start(at); vib.start(at); o.stop(at + dur + 0.1); o2.stop(at + dur + 0.1); vib.stop(at + dur + 0.1);
  }
  strum(notes, at, vol, down = true) { notes.forEach((f, i) => this.pluck(f, at + (down ? i : notes.length - 1 - i) * 0.018, vol)); }

  // ---------- musik: tiga suasana, dijadwalkan ke depan supaya tidak tersendat ----------
  // pagi/siang: akustik warung (ukulele, suling, bas, shaker); ramai: lebih cepat dengan kendang & tepuk; malam: lo-fi piano elektrik
  scheduleMusic(mood, until) {
    const c = this.ctx;
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    if (this.nextBar < c.currentTime) this.nextBar = c.currentTime + 0.1;
    while (this.nextBar < until) {
      const t0 = this.nextBar; const i = this.bar++;
      const style = mood;
      if (style === 'larut') { // hampir kosong: piano elektrik jarang, bas panjang, tanpa tabuhan keras
        const beat = 60 / 64, bl = beat * 4, k = i % 8;
        const ch = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67]][k];
        ch.forEach((m, j) => this.epiano(hz(m + (j === 0 ? 0 : 12)), t0 + j * 0.05, bl * 0.8, 0.034));
        if (k % 2) this.epiano(hz(ch[2] + 12), t0 + beat * 2.5, beat * 1.5, 0.022);
        this.tone(hz(ch[0] - 12), beat * 3.2, { vol: 0.12, at: t0, attack: 0.06, out: this.musDry });
        for (const q of [1, 3]) this.noise(0.1, { type: 'bandpass', freq: 1600, q: 1.2, vol: 0.018, attack: 0.01, at: t0 + q * beat, buf: this.pink, out: this.musDry });
        const mel = [[76, 2], [0, 1], [72, 1], [74, 3], [0, 1], [72, 1.5], [69, 0.5], [72, 2], [67, 4], [0, 2], [69, 1], [72, 1], [74, 3], [0, 1], [71, 2], [67, 2], [69, 4]];
        if (k === 0) this.playMel(mel, t0, beat, 0.036, 'epiano');
        this.nextBar += bl;
      } else if (style === 'malam') {
        const beat = 60 / 76, bl = beat * 4, k = i % 8;
        const ch = [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65], [64, 67, 71, 74], [57, 61, 64, 67], [62, 65, 69, 72], [55, 60, 62, 65]][k];
        for (const m of ch) { this.epiano(hz(m), t0, bl * 0.65, 0.04); this.epiano(hz(m), t0 + beat * 2.5, beat * 1.4, 0.026); }
        this.tone(hz(ch[0] - 24), beat * 1.8, { vol: 0.15, at: t0, attack: 0.03, out: this.musDry });
        this.tone(hz(ch[0] - 17), beat * 1.2, { vol: 0.1, at: t0 + beat * 2, attack: 0.03, out: this.musDry });
        for (let q = 0; q < 4; q++) { const bt = t0 + q * beat; if (q % 2 === 0) this.tone(66, 0.28, { vol: 0.14, slide: 0.5, at: bt, out: this.musDry }); else this.noise(0.14, { type: 'bandpass', freq: 1800, q: 1.2, vol: 0.035, at: bt, buf: this.pink, out: this.musDry }); this.noise(0.05, { type: 'highpass', freq: 7500, vol: 0.016, at: bt + beat * 0.6, out: this.musDry }); }
        const mel = [[76, 1.5], [74, 0.5], [72, 2], [74, 1], [76, 1], [79, 2], [81, 1.5], [79, 0.5], [76, 2], [74, 3], [0, 1], [72, 1], [74, 1], [76, 2], [72, 4], [0, 4]];
        if (k === 0) this.playMel(mel, t0, beat, 0.05, 'epiano');
        this.nextBar += bl;
      } else {
        const ramai = style === 'ramai';
        const beat = 60 / (ramai ? 112 : 92), bl = beat * 4, k = i % 8;
        // C – G – Am – F  /  C – Em – F – G
        const prog = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [60, 64, 67], [52, 55, 59], [53, 57, 60], [55, 59, 62]];
        const ch = prog[k];
        // ukulele: pola strum d - d u - u d u
        const pat = [[0, 1], [1, 1], [1.5, 0], [2.5, 0], [3, 1], [3.5, 0]];
        for (const [b, dn] of pat) this.strum(ch.map(m => hz(m + 12)), t0 + b * beat, dn ? 0.05 : 0.032, !!dn);
        // bas
        const root = hz(ch[0] - 12);
        if (ramai) { for (let q = 0; q < 8; q++) this.tone(q % 2 ? root * 1.5 : root, beat * 0.45, { vol: 0.12, at: t0 + q * beat / 2, attack: 0.01, out: this.musDry }); }
        else { this.tone(root, beat * 1.4, { vol: 0.14, at: t0, attack: 0.02, out: this.musDry }); this.tone(root * 1.5, beat * 0.9, { vol: 0.1, at: t0 + beat * 2, attack: 0.02, out: this.musDry }); this.tone(root, beat * 0.9, { vol: 0.09, at: t0 + beat * 3, attack: 0.02, out: this.musDry }); }
        // perkusi
        for (let q = 0; q < 8; q++) { const bt = t0 + q * beat / 2; this.noise(0.05, { type: 'highpass', freq: 6000, vol: q % 2 ? 0.02 : 0.03, at: bt, buf: this.white, out: this.musDry }); }
        if (ramai) {
          for (let q = 0; q < 4; q++) { const bt = t0 + q * beat; this.tone(q % 2 ? 180 : 120, 0.18, { vol: 0.13, slide: 0.6, at: bt, out: this.musDry }); if (q % 2) this.noise(0.09, { type: 'bandpass', freq: 1500, q: 0.8, vol: 0.06, at: bt, buf: this.pink, out: this.musDry }); }
          this.tone(220, 0.12, { vol: 0.08, slide: 0.7, at: t0 + beat * 3.5, out: this.musDry });
        } else { this.tone(80, 0.25, { vol: 0.11, slide: 0.5, at: t0, out: this.musDry }); this.tone(80, 0.25, { vol: 0.08, slide: 0.5, at: t0 + beat * 2, out: this.musDry }); }
        // melodi suling: frasa 4 birama, diulang dengan variasi
        if (k % 4 === 0) {
          const A = [[76, 1], [79, 0.5], [81, 0.5], [79, 1], [76, 1], [74, 1], [76, 0.5], [74, 0.5], [72, 2], [76, 1], [79, 0.5], [81, 0.5], [84, 1], [81, 1], [79, 1], [76, 0.5], [74, 0.5], [72, 2]];
          const B = [[72, 0.5], [74, 0.5], [76, 1], [79, 1], [76, 1], [71, 1], [74, 1], [79, 2], [77, 1], [76, 0.5], [74, 0.5], [72, 1], [69, 1], [71, 1], [72, 0.5], [74, 0.5], [74, 2]];
          this.playMel(k === 0 ? A : B, t0, beat, ramai ? 0.05 : 0.055, 'flute');
        }
        this.nextBar += bl;
      }
    }
  }
  playMel(notes, t0, beat, vol, voice) {
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let t = t0;
    for (const [m, d] of notes) { if (m) { if (voice === 'flute') this.flute(hz(m), t, d * beat * 0.95, vol); else this.epiano(hz(m), t, d * beat * 1.2, vol); } t += d * beat; }
  }

  // dipanggil tiap frame dengan keadaan dapur & suasana
  tick(dt, st) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.level('sizzle', st.wok > 0 ? 0.28 * Math.min(1.8, Math.sqrt(st.wok)) : 0, 0.15);
    this.level('boil', st.pots * 0.15);
    const tod = st.minute;
    const morning = tod < 600, evening = tod >= 960 && tod < 1180, night = tod >= 1180;
    const larut = tod >= 1380;   // Babak 3: jalan makin lengang lewat jam 11 malam
    this.level('street', st.open ? (evening ? 0.28 : larut ? 0.11 : 0.18) : 0.08);
    this.level('crowd', st.open ? (evening ? 0.14 : night ? 0.06 : 0.07) * (1 + st.busy * 0.6) : 0);
    this.level('rain', st.rain * 0.32, 1.5);
    this.level('rainLow', st.rain * 0.4, 1.5);
    const ready = !!this.bufs.cricket; // efek suasana hanya diputar dari rekaman yang sudah jadi
    if (ready && st.pots > 0 && now > this.nextBubble) { this.nextBubble = now + (this.lite ? 0.35 : 0.14) + Math.random() * 0.25 / st.pots; this.play('bubble' + Math.floor(Math.random() * 4)); }
    if (st.scene && ready) {
      // burung pagi
      if (morning && !st.rain && now > this.nextBird) { this.nextBird = now + (this.lite ? 4 : 1.6) + Math.random() * 3; this.play('bird' + Math.floor(Math.random() * 4)); }
      // jangkrik malam
      if (night && now > this.nextCricket) { this.nextCricket = now + (this.lite ? 2.2 : 1.0) + Math.random() * 0.6; this.play('cricket'); }
      // motor lewat
      if (st.open && now > this.nextAmb) { this.nextAmb = now + (evening ? 3 : larut ? 9 : 5) + Math.random() * 5 + (this.lite ? 4 : 0); if (!st.rain || Math.random() < 0.4) this.play('moto'); }
    }
    if (this.music && st.musicOn) {
      if (this.OAC) this.startMusic(st.mood);
      else { if (this.mood !== st.mood) { this.mood = st.mood; this.bar = 0; } this.scheduleMusic(this.mood, this.ctx.currentTime + 2.5); }
    } else if (this.musicSrc) this.stopMusic();
  }
}
