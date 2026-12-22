// ============================================================
//  MAMPIR DULU! — SUARA (semua dibuat dengan Web Audio, tanpa file)
// ============================================================
export class Audio {
  constructor() { this.ctx = null; this.sound = true; this.music = true; this.loops = {}; this.musicT = 0; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = this.sound ? 0.8 : 0; this.sfx.connect(this.master);
    this.amb = c.createGain(); this.amb.gain.value = this.sound ? 0.5 : 0; this.amb.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = this.music && this.sound ? 0.22 : 0; this.mus.connect(this.master);
    // buffer derau
    const len = c.sampleRate * 2;
    this.white = c.createBuffer(1, len, c.sampleRate); const w = this.white.getChannelData(0); for (let i = 0; i < len; i++) w[i] = Math.random() * 2 - 1;
    this.brown = c.createBuffer(1, len, c.sampleRate); const b = this.brown.getChannelData(0); let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    // lapisan berulang
    this.loops.sizzle = this.noiseLoop(this.white, 'bandpass', 5200, 0.8, this.sfx);
    this.loops.boil = this.noiseLoop(this.brown, 'lowpass', 500, 1, this.sfx);
    this.loops.street = this.noiseLoop(this.brown, 'lowpass', 300, 0.7, this.amb);
    this.loops.rain = this.noiseLoop(this.white, 'highpass', 2500, 0.5, this.amb);
    this.nextCrackle = 0; this.nextBubble = 0; this.nextAmbient = 0;
  }
  setSound(on) { this.sound = on; if (!this.ctx) return; const t = this.ctx.currentTime; this.sfx.gain.setTargetAtTime(on ? 0.8 : 0, t, 0.05); this.amb.gain.setTargetAtTime(on ? 0.5 : 0, t, 0.05); this.mus.gain.setTargetAtTime(on && this.music ? 0.22 : 0, t, 0.05); }
  setMusic(on) { this.music = on; if (!this.ctx) return; this.mus.gain.setTargetAtTime(on && this.sound ? 0.22 : 0, this.ctx.currentTime, 0.1); }
  noiseLoop(buf, type, freq, q, out) {
    const c = this.ctx; const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(out); src.start();
    return { g, f };
  }
  level(name, v) { if (!this.ctx) return; const L = this.loops[name]; if (L) L.g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.15); }

  tone(freq, dur, { type = 'sine', vol = 0.3, attack = 0.005, slide = 0, delay = 0, out } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, { type = 'bandpass', freq = 2000, q = 1, vol = 0.3, delay = 0, buf, out, sweep } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = buf || this.white;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q; if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(out || this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  pluck(freq, dur = 1.2, vol = 0.25, delay = 0, out) { // Karplus-Strong sederhana (petikan gitar/kecapi)
    if (!this.ctx) return;
    const c = this.ctx; const sr = c.sampleRate; const n = Math.floor(sr * dur);
    const buf = c.createBuffer(1, n, sr); const d = buf.getChannelData(0);
    const p = Math.max(2, Math.floor(sr / freq)); const ring = new Float32Array(p); for (let i = 0; i < p; i++) ring[i] = Math.random() * 2 - 1;
    let idx = 0; for (let i = 0; i < n; i++) { const nx = (idx + 1) % p; const v = (ring[idx] + ring[nx]) * 0.5 * 0.994; d[i] = ring[idx]; ring[idx] = v; idx = nx; }
    const s = c.createBufferSource(); s.buffer = buf; const g = c.createGain(); g.gain.value = vol; s.connect(g); g.connect(out || this.mus); s.start(c.currentTime + delay);
  }

  play(name, arg) {
    if (!this.ctx || !this.sound) return;
    switch (name) {
      case 'tap': this.tone(900, 0.05, { type: 'triangle', vol: 0.12 }); break;
      case 'drop': this.noise(0.25, { type: 'lowpass', freq: 900, vol: 0.4, buf: this.brown }); this.tone(220, 0.15, { vol: 0.15, slide: 0.5 }); break;
      case 'egg': this.tone(1300, 0.04, { type: 'square', vol: 0.06 }); this.noise(0.2, { type: 'bandpass', freq: 3000, vol: 0.15, delay: 0.04 }); break;
      case 'drain': this.noise(0.5, { type: 'bandpass', freq: 1800, q: 0.7, vol: 0.35, sweep: 600 }); break;
      case 'sprinkle': for (let i = 0; i < 4; i++) this.tone(2500 + Math.random() * 1500, 0.03, { type: 'square', vol: 0.03, delay: i * 0.03 }); break;
      case 'sizzleIn': this.noise(0.5, { type: 'highpass', freq: 3500, vol: 0.45 }); break;
      case 'lift': this.tone(700, 0.06, { type: 'triangle', vol: 0.12 }); this.tone(1050, 0.08, { type: 'triangle', vol: 0.1, delay: 0.05 }); break;
      case 'pour': this.noise(1.6, { type: 'bandpass', freq: 900, q: 2, vol: 0.18, sweep: 1600 }); break;
      case 'ice': for (let i = 0; i < 3; i++) this.tone(2200 + i * 400, 0.12, { type: 'sine', vol: 0.12, delay: i * 0.07 }); this.noise(1.4, { type: 'bandpass', freq: 1100, q: 2, vol: 0.15, delay: 0.2, sweep: 1800 }); break;
      case 'stir': for (let i = 0; i < 3; i++) this.tone(3100, 0.05, { type: 'sine', vol: 0.08, delay: i * 0.09 }); break;
      case 'serve': this.tone(660, 0.08, { type: 'triangle', vol: 0.18 }); this.tone(990, 0.1, { type: 'triangle', vol: 0.14, delay: 0.06 }); break;
      case 'coin': { const c = arg || 0; const f = 1400 + Math.min(8, c) * 60; this.tone(f, 0.08, { type: 'square', vol: 0.06 }); this.tone(f * 1.5, 0.18, { type: 'square', vol: 0.05, delay: 0.06 }); break; }
      case 'kaching': this.tone(1318, 0.1, { type: 'square', vol: 0.07 }); this.tone(1760, 0.1, { type: 'square', vol: 0.07, delay: 0.08 }); this.tone(2637, 0.25, { type: 'triangle', vol: 0.09, delay: 0.16 }); break;
      case 'combo': { const n = Math.min(10, arg || 2); for (let i = 0; i < 3; i++) this.tone(523 * Math.pow(1.06, n * 2 + i * 4), 0.1, { type: 'triangle', vol: 0.12, delay: i * 0.06 }); break; }
      case 'trash': this.noise(0.25, { type: 'lowpass', freq: 600, vol: 0.4, buf: this.brown }); this.tone(160, 0.12, { vol: 0.2, slide: 0.6 }); break;
      case 'nope': this.tone(240, 0.12, { type: 'square', vol: 0.06 }); this.tone(180, 0.15, { type: 'square', vol: 0.06, delay: 0.1 }); break;
      case 'angry': this.tone(330, 0.35, { type: 'sawtooth', vol: 0.06, slide: 0.55 }); break;
      case 'ping': this.tone(1568, 0.12, { vol: 0.2 }); this.tone(2093, 0.25, { vol: 0.18, delay: 0.12 }); break;
      case 'accept': this.tone(880, 0.08, { vol: 0.15 }); this.tone(1320, 0.12, { vol: 0.15, delay: 0.07 }); break;
      case 'box': this.noise(0.15, { type: 'lowpass', freq: 400, vol: 0.5, buf: this.brown }); this.tone(130, 0.1, { vol: 0.25 }); break;
      case 'fanfare': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', vol: 0.14, delay: i * 0.09 })); this.tone(1568, 0.5, { type: 'sine', vol: 0.1, delay: 0.38 }); break;
      case 'fail': [392, 349, 311].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.12, delay: i * 0.15 })); break;
      case 'meow': this.tone(700, 0.35, { type: 'sawtooth', vol: 0.05, slide: 1.4 }); this.tone(900, 0.3, { type: 'sine', vol: 0.06, delay: 0.15, slide: 0.6 }); break;
      case 'arrive': this.tone(1200, 0.05, { type: 'sine', vol: 0.05 }); break;
      case 'bell': this.tone(1760, 0.6, { vol: 0.1 }); this.tone(2637, 0.4, { vol: 0.06, delay: 0.02 }); break;
      case 'thunder': this.noise(2.5, { type: 'lowpass', freq: 400, vol: 0.9, buf: this.brown, out: this.amb, sweep: 80 }); break;
      case 'page': this.noise(0.15, { type: 'highpass', freq: 3000, vol: 0.12 }); break;
      case 'moto': this.tone(90, 1.4, { type: 'sawtooth', vol: 0.03, slide: 1.6, out: this.amb }); this.noise(1.4, { type: 'lowpass', freq: 500, vol: 0.12, buf: this.brown, out: this.amb }); break;
    }
  }

  // dipanggil tiap frame dengan keadaan dapur & cuaca
  tick(dt, st) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.level('sizzle', st.wok * 0.12);
    this.level('boil', st.pots * 0.18);
    this.level('street', st.open ? 0.35 : 0.15);
    this.level('rain', st.rain);
    if (st.wok > 0 && now > this.nextCrackle) { this.nextCrackle = now + 0.04 + Math.random() * 0.12; this.noise(0.03, { type: 'highpass', freq: 4000 + Math.random() * 3000, vol: 0.12 + st.wok * 0.04 }); }
    if (st.pots > 0 && now > this.nextBubble) { this.nextBubble = now + 0.08 + Math.random() * 0.2 / st.pots; this.tone(180 + Math.random() * 220, 0.06, { vol: 0.05, slide: 1.8 }); }
    if (st.open && now > this.nextAmbient) {
      this.nextAmbient = now + 3 + Math.random() * 6;
      const r = Math.random();
      if (st.night) { for (let i = 0; i < 6; i++) this.tone(4200, 0.03, { vol: 0.02, delay: i * 0.06, out: this.amb }); }
      else if (st.morning && r < 0.5) { const f = 2500 + Math.random() * 1500; this.tone(f, 0.12, { vol: 0.04, slide: 1.3, out: this.amb }); this.tone(f * 1.1, 0.1, { vol: 0.03, slide: 0.8, delay: 0.14, out: this.amb }); }
      else if (r < 0.6) this.play('moto');
    }
    // musik latar: progresi santai bergaya keroncong-pop
    if (this.music && st.musicOn) {
      this.musicT -= dt;
      if (this.musicT <= 0) {
        const beat = 60 / 96;
        const prog = [[196, 247, 294], [165, 196, 247], [175, 220, 262], [147, 185, 220]];
        this.bar = ((this.bar || 0) + 1) % prog.length;
        const ch = prog[this.bar];
        for (let i = 0; i < 4; i++) {
          this.pluck(ch[0] / 2, 0.9, 0.22, i * beat);
          this.pluck(ch[(i % 2) + 1], 0.6, 0.12, i * beat + beat / 2);
          // kendang kecil
          this.tone(i % 2 ? 160 : 110, 0.15, { vol: 0.12, slide: 0.5, delay: i * beat, out: this.mus });
          if (i % 2) this.noise(0.05, { type: 'highpass', freq: 6000, vol: 0.05, delay: i * beat + beat / 2, out: this.mus });
        }
        const mel = [ch[2] * 2, ch[1] * 2, ch[2] * 2, ch[0] * 4];
        if (Math.random() < 0.7) mel.forEach((f, i) => Math.random() < 0.75 && this.pluck(f, 0.5, 0.07, i * beat + beat * 0.25));
        this.musicT = beat * 4;
      }
    }
  }
}
