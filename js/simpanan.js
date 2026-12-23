// ============================================================
//  KODE CADANGAN SIMPANAN (v1.6): seluruh kemajuan pemain jadi satu teks yang bisa disalin ke HP lain.
//  Bentuk: MD1.<isi terkompres, base64url>.<angka pemeriksa>
//  Semua yang dibaca dari kode dianggap tidak tepercaya: diperiksa, dibersihkan, baru dipakai.
// ============================================================
const AWAL = 'MD1';
export const BATAS = 400000;      // panjang kode terbesar yang mau dibaca

// ---------- kompresi LZW (lebar bit bertambah 9-16), tanpa bergantung pada kemampuan peramban ----------
export function kempis(bytes) {
  const out = []; let buf = 0, n = 0;
  const tulis = (v, w) => { buf |= v << n; n += w; while (n >= 8) { out.push(buf & 255); buf >>>= 8; n -= 8; } };
  let dict = new Map(), next = 257, w = 9, cur = -1;
  for (const b of bytes) {
    if (cur < 0) { cur = b; continue; }
    const k = cur * 256 + b, d = dict.get(k);
    if (d !== undefined) { cur = d; continue; }
    tulis(cur, w);
    dict.set(k, next++);
    if (next > (1 << w) && w < 16) w++;
    if (next >= 65535) { tulis(256, w); dict = new Map(); next = 257; w = 9; }
    cur = b;
  }
  if (cur >= 0) tulis(cur, w);
  if (n > 0) out.push(buf & 255);
  return Uint8Array.from(out);
}
export function kembang(bytes, batas = 8e6) {
  const out = []; let pos = 0, buf = 0, n = 0;
  let pre = [], suf = [], next = 257, w = 9, prev = -1;
  const baca = () => { while (n < w) { if (pos >= bytes.length) return -1; buf |= bytes[pos++] << n; n += 8; } const v = buf & ((1 << w) - 1); buf >>>= w; n -= w; return v; };
  const urai = (c) => { const st = []; while (c > 256) { st.push(suf[c]); c = pre[c]; } st.push(c); return st.reverse(); };
  for (;;) {
    const c = baca(); if (c < 0) break;
    if (c === 256) { pre = []; suf = []; next = 257; w = 9; prev = -1; continue; }
    let s;
    if (prev < 0) { if (c > 255) throw new Error('rusak'); s = [c]; }
    else {
      if (c < next) s = urai(c); else if (c === next) { s = urai(prev); s = [...s, s[0]]; } else throw new Error('rusak');
      pre[next] = prev; suf[next] = s[0]; next++;
    }
    for (const b of s) out.push(b);
    if (out.length > batas) throw new Error('terlalu besar');
    prev = c;
    if (next + 1 > (1 << w) && w < 16) w++;
  }
  return Uint8Array.from(out);
}
const ABJAD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function keTeks(b) { let s = ''; for (let i = 0; i < b.length; i += 3) { const v = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0); s += ABJAD[v >> 18] + ABJAD[(v >> 12) & 63] + (i + 1 < b.length ? ABJAD[(v >> 6) & 63] : '') + (i + 2 < b.length ? ABJAD[v & 63] : ''); } return s; }
function dariTeks(t) { const o = []; let v = 0, n = 0; for (const ch of t) { const k = ABJAD.indexOf(ch); if (k < 0) throw new Error('huruf'); v = (v << 6) | k; n += 6; if (n >= 8) { n -= 8; o.push((v >> n) & 255); v &= (1 << n) - 1; } } return Uint8Array.from(o); }
export function periksaAngka(b) { let h = 2166136261; for (const x of b) { h ^= x; h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).toUpperCase(); }

export function buatKode(isi) {
  const b = kempis(new TextEncoder().encode(JSON.stringify(isi)));
  return `${AWAL}.${keTeks(b)}.${periksaAngka(b)}`;
}

// ---------- pembersihan: tanda yang bisa menjadi HTML dibuang dari semua teks dan nama isian ----------
const TERLARANG = new Set(['__proto__', 'constructor', 'prototype']);
export function bersih(v, dalam = 0) {
  if (dalam > 12) return null;
  if (typeof v === 'string') return v.replace(/[<>`]/g, '').replace(/"/g, '”').slice(0, 400);
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean' || v === null) return v;
  if (Array.isArray(v)) return v.slice(0, 2000).map(x => bersih(x, dalam + 1));
  if (typeof v === 'object') { const o = {}; for (const k of Object.keys(v).slice(0, 3000)) { if (TERLARANG.has(k)) continue; o[k.replace(/[<>"`]/g, '').slice(0, 80)] = bersih(v[k], dalam + 1); } return o; }
  return null;
}
const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const angka = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
const FASE = ['pasar', 'buka', 'tutup', 'ringkas', 'tamat'];
// keadaan permainan yang wajar dan lengkap?
export function sah(s, maxBabak = 3) {
  return obj(s) && s.v === 1 && FASE.includes(s.phase) && angka(s.day, 1, 100000) && angka(s.saldo, -1e9, 1e12) && angka(s.minute, 0, 2000) && angka(s.pop, 0, 100)
    && (s.babak === undefined || (Number.isInteger(s.babak) && angka(s.babak, 1, maxBabak)))
    && ['inv', 'prices', 'upgrades', 'recipes', 'cap', 'kitchen', 'rating', 'vendor', 'market', 'ojek', 'totals', 'combo', 'settings', 'tut', 'regulars'].every(k => obj(s[k]))
    && ['customers', 'missions', 'debts', 'codesUsed'].every(k => Array.isArray(s[k]))
    && obj(s.market.prices) && Array.isArray(s.rating.list) && Array.isArray(s.ojek.offers)
    && ['pots', 'bowls', 'wok', 'rack', 'glasses'].every(k => Array.isArray(s.kitchen[k]))
    && Object.values(s.inv).every(x => typeof x === 'number') && Object.values(s.prices).every(x => typeof x === 'number')
    && ((s.phase !== 'buka' && s.phase !== 'tutup') || obj(s.dayStats)) && (s.phase !== 'ringkas' || obj(s.lastSummary));
}
// membaca kode. Hasil: { ok, isi } atau { ok:false, msg }
export function bacaKode(teks) {
  const t = String(teks || '').replace(/\s+/g, '');
  if (!t) return { ok: false, msg: 'Tempel kodenya dulu di kotak ini.' };
  if (t.length > BATAS) return { ok: false, msg: 'Teksnya terlalu panjang. Pastikan hanya kode simpanan yang ditempel.' };
  const m = t.match(/MD(\d+)\.([A-Za-z0-9_-]+)\.([A-Z0-9]+)/);
  if (!m) return { ok: false, msg: t.includes('MD1.') ? 'Kodenya terpotong. Salin ulang sampai ujung terakhir.' : 'Ini bukan kode simpanan Mampir Dulu! Kodenya berawalan MD1.' };
  if (m[1] !== '1') return { ok: false, msg: 'Kode ini dari versi yang lebih baru. Tutup lalu buka lagi gamenya, kemudian coba lagi.' };
  try {
    const b = dariTeks(m[2]);
    if (periksaAngka(b) !== m[3]) return { ok: false, msg: 'Kodenya tidak utuh. Salin ulang dari awal sampai ujung terakhir.' };
    const isi = bersih(JSON.parse(new TextDecoder().decode(kembang(b))));
    if (!obj(isi) || !obj(isi.d) || !sah(isi.d.main)) return { ok: false, msg: 'Isi kodenya tidak bisa dipakai di versi ini.' };
    for (const k of ['bebas', 'seed']) if (isi.d[k] && !sah(isi.d[k])) isi.d[k] = null;
    for (const k of ['ch', 'st', 'kol']) if (!obj(isi.d[k])) isi.d[k] = null;
    return { ok: true, isi };
  } catch (e) { return { ok: false, msg: 'Kodenya tidak bisa dibaca. Salin ulang dari HP lama, lalu coba lagi.' }; }
}
