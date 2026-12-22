// ============================================================
//  MAMPIR DULU! — SUARA (semua dibuat dengan Web Audio, tanpa file)
//  v1.1: musik lo-fi hangat (piano elektrik, bas lembut, sapuan drum),
//  suasana berlapis sesuai waktu: pagi, siang, sore, malam, hujan.
// ============================================================
export class Audio {
  constructor() {
    this.ctx = null; this.sound = true; this.music = true;
    this.vol = { music: 0.6, sfx: 0.8, amb: 0.6 };
    this.loops = {}; this.nextBar = 0; this.bar = 0;
  }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    this.master.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.amb = c.createGain(); this.amb.connect(this.master);
    this.mus = c.createGain(); this.mus.connect(this.master);
    // gema ruang kecil untuk musik
    this.rev = c.createConvolver(); this.rev.buffer = this.impulse(1.8, 2.5);
    const revG = c.createGain(); revG.gain.value = 0.32; this.rev.connect(revG); revG.connect(this.mus);
    this.musDry = c.createGain(); this.musDry.gain.value = 0.8;
    this.musLP = c.createBiquadFilter(); this.musLP.type = 'lowpass'; this.musLP.frequency.value = 3200;
    this.musDry.connect(this.musLP); this.musLP.connect(this.mus); this.musLP.connect(this.rev);
    // derau
    const len = c.sampleRate * 2;
    this.white = c.createBuffer(1, len, c.sampleRate); const w = this.white.getChannelData(0); for (let i = 0; i < len; i++) w[i] = Math.random() * 2 - 1;
    this.brown = c.createBuffer(1, len, c.sampleRate); const b = this.brown.getChannelData(0); let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    this.pink = c.createBuffer(1, len, c.sampleRate); const pk = this.pink.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < len; i++) { const x = Math.random() * 2 - 1; b0 = 0.997 * b0 + x * 0.029591; b1 = 0.985 * b1 + x * 0.032534; b2 = 0.95 * b2 + x * 0.048056; pk[i] = (b0 + b1 + b2 + x * 0.05) * 1.8; }
    // lapisan berulang
    this.loops.sizzle = this.noiseLoop(this.white, 'bandpass', 5200, 0.8, this.sfx);
    this.loops.boil = this.noiseLoop(this.brown, 'lowpass', 520, 1, this.sfx);
    this.loops.street = this.noiseLoop(this.pink, 'lowpass', 420, 0.6, this.amb);
    this.loops.crowd = this.noiseLoop(this.pink, 'bandpass', 700, 1.4, this.amb);
    this.loops.rain = this.noiseLoop(this.pink, 'highpass', 1400, 0.4, this.amb);
    this.loops.rainLow = this.noiseLoop(this.brown, 'lowpass', 300, 0.5, this.amb);
    this.nextCrackle = 0; this.nextBubble = 0; this.nextAmb = 0; this.nextCricket = 0; this.nextBird = 0;
    this.applyVolumes();
  }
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
  level(name, v) { if (!this.ctx) return; const L = this.loops[name]; if (L) L.g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.4); }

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
    switch (name) {
      case 'tap': this.tone(900, 0.05, { type: 'triangle', vol: 0.1 }); break;
      case 'drop': this.noise(0.3, { type: 'lowpass', freq: 900, vol: 0.4, buf: this.brown }); this.tone(220, 0.15, { vol: 0.12, slide: 0.5 }); break;
      case 'egg': this.tone(1300, 0.04, { type: 'square', vol: 0.05 }); this.noise(0.25, { type: 'bandpass', freq: 3000, vol: 0.14, delay: 0.04 }); break;
      case 'drain': this.noise(0.55, { type: 'bandpass', freq: 1800, q: 0.7, vol: 0.32, sweep: 600 }); break;
      case 'sprinkle': for (let i = 0; i < 4; i++) this.tone(2500 + Math.random() * 1500, 0.03, { type: 'square', vol: 0.025, delay: i * 0.03 }); break;
      case 'sizzleIn': this.noise(0.6, { type: 'highpass', freq: 3500, vol: 0.4 }); break;
      case 'lift': this.tone(700, 0.06, { type: 'triangle', vol: 0.1 }); this.tone(1050, 0.08, { type: 'triangle', vol: 0.09, delay: 0.05 }); break;
      case 'pour': this.noise(1.6, { type: 'bandpass', freq: 900, q: 2, vol: 0.16, sweep: 1600, attack: 0.05 }); break;
      case 'ice': for (let i = 0; i < 3; i++) this.tone(2200 + i * 400, 0.12, { vol: 0.1, delay: i * 0.07 }); this.noise(1.4, { type: 'bandpass', freq: 1100, q: 2, vol: 0.13, delay: 0.2, sweep: 1800 }); break;
      case 'stir': for (let i = 0; i < 3; i++) this.tone(3100, 0.05, { vol: 0.07, delay: i * 0.09 }); break;
      case 'serve': this.tone(660, 0.08, { type: 'triangle', vol: 0.16 }); this.tone(990, 0.1, { type: 'triangle', vol: 0.12, delay: 0.06 }); break;
      case 'coin': { const c = arg || 0; const f = 1400 + Math.min(8, c) * 60; this.tone(f, 0.07, { type: 'square', vol: 0.04 }); this.tone(f * 1.5, 0.16, { type: 'triangle', vol: 0.06, delay: 0.05 }); break; }
      case 'kaching': this.tone(1318, 0.1, { type: 'triangle', vol: 0.1 }); this.tone(1760, 0.1, { type: 'triangle', vol: 0.1, delay: 0.07 }); this.tone(2637, 0.3, { type: 'sine', vol: 0.1, delay: 0.14 }); break;
      case 'combo': { const n = Math.min(10, arg || 2); for (let i = 0; i < 3; i++) this.tone(523 * Math.pow(1.06, n * 2 + i * 4), 0.12, { type: 'triangle', vol: 0.1, delay: i * 0.06 }); break; }
      case 'trash': this.noise(0.25, { type: 'lowpass', freq: 600, vol: 0.35, buf: this.brown }); this.tone(160, 0.12, { vol: 0.16, slide: 0.6 }); break;
      case 'nope': this.tone(260, 0.1, { type: 'triangle', vol: 0.09 }); this.tone(200, 0.14, { type: 'triangle', vol: 0.08, delay: 0.09 }); break;
      case 'angry': this.tone(330, 0.35, { type: 'sawtooth', vol: 0.04, slide: 0.55 }); break;
      case 'ping': this.tone(1568, 0.12, { vol: 0.16 }); this.tone(2093, 0.25, { vol: 0.14, delay: 0.12 }); break;
      case 'accept': this.tone(880, 0.08, { vol: 0.13 }); this.tone(1320, 0.12, { vol: 0.13, delay: 0.07 }); break;
      case 'box': this.noise(0.15, { type: 'lowpass', freq: 400, vol: 0.45, buf: this.brown }); this.tone(130, 0.1, { vol: 0.2 }); break;
      case 'fanfare': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, { type: 'triangle', vol: 0.12, delay: i * 0.09 })); this.tone(1568, 0.6, { vol: 0.08, delay: 0.38 }); break;
      case 'fail': [392, 349, 311].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.1, delay: i * 0.15 })); break;
      case 'meow': this.tone(700, 0.35, { type: 'sawtooth', vol: 0.035, slide: 1.4 }); this.tone(900, 0.3, { vol: 0.05, delay: 0.15, slide: 0.6 }); break;
      case 'arrive': this.tone(1200, 0.05, { vol: 0.03 }); break;
      case 'bell': this.tone(1760, 0.8, { vol: 0.08 }); this.tone(2637, 0.5, { vol: 0.04, delay: 0.02 }); break;
      case 'thunder': this.noise(3, { type: 'lowpass', freq: 380, vol: 0.8, buf: this.brown, out: this.amb, sweep: 70, attack: 0.08 }); break;
      case 'page': this.noise(0.15, { type: 'highpass', freq: 3000, vol: 0.1 }); break;
      case 'moto': this.motor(); break;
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

  // ---------- musik: dijadwalkan ke depan supaya tidak tersendat ----------
  scheduleMusic() {
    const c = this.ctx; const beat = 60 / 82; const barLen = beat * 4;
    if (this.nextBar < c.currentTime) this.nextBar = c.currentTime + 0.1;
    while (this.nextBar < c.currentTime + 1.2) {
      const t0 = this.nextBar, i = this.bar++ % 8;
      // Cmaj7 – Am7 – Dm7 – G7 – Em7 – A7 – Dm7 – G7sus (hangat, santai)
      const ch = [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65], [64, 67, 71, 74], [57, 61, 64, 67], [62, 65, 69, 72], [55, 60, 62, 65]][i];
      const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
      // akor piano elektrik: pukulan 1 dan 2.5
      for (const m of ch) { this.epiano(hz(m), t0, barLen * 0.6, 0.045); this.epiano(hz(m), t0 + beat * 2.5, beat * 1.4, 0.03); }
      // bas lembut
      this.tone(hz(ch[0] - 24), beat * 1.6, { vol: 0.16, at: t0, attack: 0.02, out: this.musDry });
      this.tone(hz(ch[0] - 24 + 7), beat * 0.9, { vol: 0.11, at: t0 + beat * 2, attack: 0.02, out: this.musDry });
      this.tone(hz(ch[0] - 24), beat * 0.9, { vol: 0.1, at: t0 + beat * 3, attack: 0.02, out: this.musDry });
      // drum sapu: kick lembut, rim, hi-hat bergoyang
      for (let k = 0; k < 4; k++) {
        const bt = t0 + k * beat;
        if (k === 0 || k === 2) this.tone(70, 0.25, { vol: 0.16, slide: 0.5, at: bt, out: this.musDry });
        if (k === 1 || k === 3) this.noise(0.12, { type: 'bandpass', freq: 1900, q: 1.5, vol: 0.05, at: bt, buf: this.pink, out: this.musDry });
        this.noise(0.05, { type: 'highpass', freq: 7000, vol: 0.025, at: bt, out: this.musDry });
        this.noise(0.04, { type: 'highpass', freq: 7000, vol: 0.016, at: bt + beat * 0.62, out: this.musDry });
      }
      // melodi petikan, jarang dan lembut
      const scale = [72, 74, 76, 79, 81, 84];
      if (i % 2 === 0) { let tt = t0 + beat * 0.5; for (let n = 0; n < 3; n++) { if (Math.random() < 0.8) this.pluck(hz(scale[Math.floor(Math.random() * scale.length)]), tt, 0.05); tt += beat * (Math.random() < 0.5 ? 0.5 : 1); } }
      this.nextBar += barLen;
    }
  }

  // dipanggil tiap frame dengan keadaan dapur & suasana
  tick(dt, st) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.level('sizzle', st.wok * 0.1);
    this.level('boil', st.pots * 0.15);
    const tod = st.minute;
    const morning = tod < 600, evening = tod >= 960 && tod < 1180, night = tod >= 1180;
    this.level('street', st.open ? (evening ? 0.28 : 0.18) : 0.08);
    this.level('crowd', st.open ? (evening ? 0.14 : night ? 0.06 : 0.07) * (1 + st.busy * 0.6) : 0);
    this.level('rain', st.rain * 0.5);
    this.level('rainLow', st.rain * 0.6);
    if (st.wok > 0 && now > this.nextCrackle) { this.nextCrackle = now + 0.04 + Math.random() * 0.12; this.noise(0.03, { type: 'highpass', freq: 4000 + Math.random() * 3000, vol: 0.1 + st.wok * 0.035 }); }
    if (st.pots > 0 && now > this.nextBubble) { this.nextBubble = now + 0.08 + Math.random() * 0.2 / st.pots; this.tone(180 + Math.random() * 220, 0.06, { vol: 0.04, slide: 1.8 }); }
    if (st.scene) {
      // burung pagi
      if (morning && !st.rain && now > this.nextBird) { this.nextBird = now + 1.2 + Math.random() * 3; const f = 2600 + Math.random() * 1600; for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) this.tone(f * (1 + k * 0.08), 0.09, { vol: 0.03, slide: 1.25, delay: k * 0.12, out: this.amb }); }
      // jangkrik malam
      if (night && now > this.nextCricket) { this.nextCricket = now + 0.9 + Math.random() * 0.6; for (let k = 0; k < 3; k++) this.tone(4300, 0.04, { vol: 0.018, delay: k * 0.07, out: this.amb }); }
      // motor lewat
      if (st.open && now > this.nextAmb) { this.nextAmb = now + (evening ? 3 : 5) + Math.random() * 5; if (!st.rain || Math.random() < 0.4) this.motor(); }
    }
    if (this.music && st.musicOn) this.scheduleMusic();
  }
}
