// ============================================================
//  KODE BERSAMA (v1.5): satu kode Short Kos Tanggal Tua berlaku di dua game.
//  Daftarnya ditulis Studio Kos ke kode/daftar.json di situs "Bertahan Sampai Gajian" dan dibaca di sini.
//  Isinya hanya teks (nama tamu dan ucapannya). Besar hadiah diatur di js/data.js (KODE_TAMU), bukan di daftar.
//  Tanpa internet: memakai daftar terakhir yang tersimpan di HP. Kode lama di js/data.js tidak bergantung ke sini.
// ============================================================
export const DAFTAR_URL = 'https://kos.littlefindsbylia.my.id/kode/daftar.json';
const KEY_KODE = 'mampirdulu.kodeBersama.v1';
export const STATUS = { siap: false };   // true bila Bertahan Sampai Gajian sudah versi yang mengenal kode bersama dan hadiah silang
export const BERSAMA = {};          // KODE -> { warga, tamu, judul }

// semua teks dari luar diperlakukan sebagai teks biasa: tanda HTML dibuang, panjang dibatasi
const teks = (v, n) => typeof v === 'string' ? v.replace(/[<>&`\u0000-\u001f]/g, ' ').replace(/"/g, '”').replace(/\s+/g, ' ').trim().slice(0, n) : '';
export function rapiDaftar(j) {
  const out = {};
  if (!j || typeof j !== 'object' || !Array.isArray(j.kode)) return out;
  for (const k of j.kode.slice(0, 400)) {
    if (!k || typeof k !== 'object' || typeof k.kode !== 'string' || !/^[A-Z0-9]{3,16}$/.test(k.kode)) continue;
    const warga = teks(k.warga, 24), tamu = teks(k.tamu, 90);
    if (warga.length < 2 || tamu.length < 4) continue;
    out[k.kode] = { warga, tamu, judul: teks(k.judul, 60) };
  }
  return out;
}
const pakai = (j) => { const d = rapiDaftar(j); for (const k in BERSAMA) delete BERSAMA[k]; Object.assign(BERSAMA, d); STATUS.siap = !!(j && j.siap === true); return Object.keys(d).length; };
let sedang = null, terakhir = 0;
export function muatSimpanan() { try { const j = JSON.parse(localStorage.getItem(KEY_KODE) || 'null'); if (j) pakai(j); } catch (e) { /* abaikan */ } }
// ambil daftar terbaru. Tidak pernah melempar kesalahan dan tidak pernah menunggu lebih dari 6 detik.
export function segarkanKode(paksa = false) {
  if (sedang) return sedang;
  if (!paksa && Date.now() - terakhir < 10 * 60e3) return Promise.resolve(true);
  sedang = (async () => {
    const ab = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => ab && ab.abort(), 6000);
    try {
      const r = await fetch(DAFTAR_URL + '?t=' + Math.floor(Date.now() / 6e4), { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ab ? ab.signal : undefined });
      if (r.status === 404) { terakhir = Date.now(); return true; }   // daftarnya memang belum ada
      if (!r.ok) return false;
      const j = await r.json(); if (!j || !Array.isArray(j.kode)) return false;
      pakai(j); terakhir = Date.now();
      try { localStorage.setItem(KEY_KODE, JSON.stringify({ siap: STATUS.siap, kode: Object.entries(BERSAMA).map(([kode, x]) => ({ kode, ...x })) })); } catch (e) { /* penuh */ }
      return true;
    } catch (e) { return false; } finally { clearTimeout(t); sedang = null; }
  })();
  return sedang;
}
