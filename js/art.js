// ============================================================
//  MAMPIR DULU! — GAMBAR (semua digambar dengan kode, tanpa file gambar)
// ============================================================

export const PAL = {
  skin: ['#f7d7b5', '#efc29a', '#dca37a', '#c98b5e', '#a86d45', '#7d4e2f'],
  skinShade: ['#e9bf98', '#ddaa80', '#c68c63', '#b0744b', '#8f5936', '#653d23'],
  hair: ['#1d1a1a', '#3b2a20', '#5a3b26', '#2a2433'],
  kerudung: ['#2a7f86', '#e05a6d', '#6b4fa0', '#f2a33a', '#3d6fb6', '#8aa04a', '#d8c3a5', '#26303f'],
  cloth: ['#e8505b', '#3f8efc', '#2fb37a', '#f6b93b', '#8e6cdf', '#ff8a4c', '#4b5563', '#16a3b5'],
  wood: '#a86a3d', woodDark: '#7a4626', woodLight: '#c98a55',
  ink: '#2b1d16',
};

export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function ellipse(ctx, x, y, rx, ry, fill, stroke, lw = 2) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
export function shade(hex, amt) {
  let r, g, b;
  if (hex.startsWith('rgb')) { [r, g, b] = hex.match(/[\d.]+/g).map(Number); }
  else {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const n = parseInt(c, 16);
    r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
  }
  if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }

// ------------------------------------------------------------
//  ORANG (prosedural). x,y = titik dasar badan (pinggang saat duduk / kaki saat berdiri)
// ------------------------------------------------------------
const KTT_LOOK = {
  dodo:    { skin: 1, face: 0, hair: 'jabrik', hairCol: 0, outfit: 'hoodie', cloth: '#e3a62b', female: false },
  tata:    { skin: 0, face: 1, hair: 'kerudung', kerudung: '#2a7f86', outfit: 'cardigan', cloth: '#e7d3b4', glasses: 'round', female: true },
  butagih: { skin: 1, face: 0, hair: 'roller', hairCol: 0, outfit: 'dasterUngu', cloth: '#8e5bbf', female: true, chubby: true },
  pakirit: { skin: 2, face: 2, hair: 'uban', outfit: 'kaos', cloth: '#f4f1ea', female: false, mustacheBig: true, sarung: true },
};

export function resolveLook(c) {
  if (c.ktt && KTT_LOOK[c.ktt]) return { ...c.look, ...KTT_LOOK[c.ktt], ktt: c.ktt };
  if (c.mystery) return { ...c.look, glasses: 'sun', hair: c.look.female ? 'bob' : 'topi', outfit: 'jaketHitam' };
  return c.look;
}

export function drawPerson(ctx, L, x, y, s, o = {}) {
  const t = o.t || 0;
  const pose = o.pose || 'sit';
  const mood = o.mood || 'neutral';
  const seed = L.seed || 7;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const skin = PAL.skin[L.skin ?? 1], skinS = PAL.skinShade[L.skin ?? 1];
  const cloth = L.cloth || PAL.cloth[L.clothCol ?? 0];
  const breathe = Math.sin(t * 2.2 + seed) * 0.8;
  const bounce = mood === 'happy' ? Math.abs(Math.sin(t * 7)) * -2 : 0;
  const walkBob = pose === 'walk' ? Math.abs(Math.sin(t * 9)) * -2.5 : 0;
  const ty = breathe + bounce + walkBob;
  const wide = L.chubby ? 1.18 : 1;

  // kaki (berdiri/jalan)
  if (pose !== 'sit') {
    const sw = pose === 'walk' ? Math.sin(t * 9) * 6 : 0;
    const pants = L.sarung ? '#7a4a2e' : L.outfit === 'pelajar' ? '#4a5568' : L.outfit === 'ibu' || L.outfit === 'dasterUngu' ? cloth : '#2f3e5c';
    if (L.sarung || L.outfit === 'ibu' || L.outfit === 'dasterUngu') {
      ctx.fillStyle = pants; rr(ctx, -15 * wide, -2, 30 * wide, 34, 6); ctx.fill();
      if (L.sarung) { ctx.strokeStyle = 'rgba(60,30,15,.5)'; ctx.lineWidth = 1.5; for (let i = -12; i < 14; i += 6) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 32); ctx.stroke(); } for (let j = 6; j < 32; j += 8) { ctx.beginPath(); ctx.moveTo(-15, j); ctx.lineTo(15, j); ctx.stroke(); } }
      ctx.fillStyle = '#3a2a22'; rr(ctx, -10 + sw * 0.4, 30, 9, 6, 3); ctx.fill(); rr(ctx, 1 - sw * 0.4, 30, 9, 6, 3); ctx.fill();
    } else {
      ctx.fillStyle = pants;
      ctx.save(); ctx.translate(-6, 0); ctx.rotate(sw * 0.03); rr(ctx, -5, -2, 10, 34, 4); ctx.fill(); ctx.fillStyle = '#2a211c'; rr(ctx, -6, 30, 13, 6, 3); ctx.fill(); ctx.restore();
      ctx.fillStyle = pants;
      ctx.save(); ctx.translate(6, 0); ctx.rotate(-sw * 0.03); rr(ctx, -5, -2, 10, 34, 4); ctx.fill(); ctx.fillStyle = '#2a211c'; rr(ctx, -6, 30, 13, 6, 3); ctx.fill(); ctx.restore();
    }
  }
  ctx.translate(0, ty);

  // badan
  const bw = 34 * wide, bh = 40;
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(-bw / 2 + 2, 0);
  ctx.quadraticCurveTo(-bw / 2 - 2, -bh * 0.55, -bw / 2 + 5, -bh + 6);
  ctx.quadraticCurveTo(0, -bh - 4, bw / 2 - 5, -bh + 6);
  ctx.quadraticCurveTo(bw / 2 + 2, -bh * 0.55, bw / 2 - 2, 0);
  ctx.closePath(); ctx.fill();
  // detail pakaian
  outfitDetail(ctx, L, bw, bh, cloth, seed);

  // leher & kepala
  ctx.fillStyle = skinS; rr(ctx, -5, -bh - 6, 10, 10, 3); ctx.fill();
  const hy = -bh - 20;
  const tilt = o.tilt ?? Math.sin(t * 0.9 + seed) * 0.05;
  ctx.save();
  ctx.translate(0, hy);
  ctx.rotate(tilt);
  drawHead(ctx, L, skin, skinS, mood, t, seed, o);
  ctx.restore();

  // tangan
  if (pose === 'sit') {
    // lengan ke meja
    const eatLift = o.eating ? Math.max(0, Math.sin(t * 4)) : 0;
    ctx.fillStyle = cloth;
    ctx.save(); ctx.translate(-bw / 2 + 3, -bh + 10); ctx.rotate(0.35); rr(ctx, -5, 0, 10, 28, 5); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(bw / 2 - 3, -bh + 10); ctx.rotate(-0.35 - eatLift * 1.4); rr(ctx, -5, 0, 10, 28, 5); ctx.fill();
    ctx.fillStyle = skin; ellipse(ctx, 0, 30, 5, 5, skin);
    if (o.eating) { ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(-2, 42); ctx.stroke(); }
    ctx.restore();
    ellipse(ctx, -bw / 2 + 12, -bh + 36, 5, 5, skin);
  } else {
    const sw = pose === 'walk' ? Math.sin(t * 9) * 0.35 : Math.sin(t * 1.5 + seed) * 0.05;
    ctx.fillStyle = cloth;
    ctx.save(); ctx.translate(-bw / 2 + 2, -bh + 8); ctx.rotate(0.12 + sw); rr(ctx, -5, 0, 10, 30, 5); ctx.fill(); ellipse(ctx, 0, 31, 5, 5, skin); ctx.restore();
    ctx.fillStyle = cloth;
    ctx.save(); ctx.translate(bw / 2 - 2, -bh + 8); ctx.rotate(-0.12 - sw); rr(ctx, -5, 0, 10, 30, 5); ctx.fill(); ellipse(ctx, 0, 31, 5, 5, skin);
    if (L.ktt === 'butagih') { ctx.fillStyle = '#f5f0e1'; ctx.save(); ctx.rotate(0.2); rr(ctx, -9, 22, 16, 20, 2); ctx.fill(); ctx.strokeStyle = '#b9ab8a'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); }
    ctx.restore();
  }
  ctx.restore();
}

function outfitDetail(ctx, L, bw, bh, cloth, seed) {
  const o = L.outfit;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-bw / 2 + 2, 0); ctx.quadraticCurveTo(-bw / 2 - 2, -bh * 0.55, -bw / 2 + 5, -bh + 6); ctx.quadraticCurveTo(0, -bh - 4, bw / 2 - 5, -bh + 6); ctx.quadraticCurveTo(bw / 2 + 2, -bh * 0.55, bw / 2 - 2, 0); ctx.closePath();
  ctx.clip();
  if (o === 'ojol') {
    ctx.fillStyle = '#17a398'; ctx.fillRect(-bw, -bh - 5, bw * 2, bh + 5);
    ctx.fillStyle = '#ff8a3d'; ctx.fillRect(-bw, -bh * 0.45, bw * 2, 5);
    ctx.fillStyle = '#0d7a71'; ctx.fillRect(-1, -bh, 2, bh);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center'; ctx.fillText('OK', 9, -bh * 0.62);
  } else if (o === 'pelajar') {
    ctx.fillStyle = '#f7f7f2'; ctx.fillRect(-bw, -bh - 5, bw * 2, bh + 5);
    ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.moveTo(-3, -bh + 2); ctx.lineTo(3, -bh + 2); ctx.lineTo(1.5, -8); ctx.lineTo(0, -5); ctx.lineTo(-1.5, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8d8d0'; ctx.beginPath(); ctx.moveTo(-9, -bh + 1); ctx.lineTo(0, -bh + 7); ctx.lineTo(9, -bh + 1); ctx.lineTo(7, -bh - 2); ctx.lineTo(-7, -bh - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-13, -bh + 12, 7, 4);
  } else if (o === 'mahasiswa' || o === 'hoodie') {
    if (o === 'mahasiswa' && seed % 3 === 0) { // flanel
      ctx.globalAlpha = 0.28; ctx.fillStyle = '#000';
      for (let i = -20; i < 20; i += 7) { ctx.fillRect(i, -bh - 5, 3, bh + 5); ctx.fillRect(-bw, -bh + i + 20, bw * 2, 3); }
      ctx.globalAlpha = 1; ctx.fillStyle = '#f2f2f2'; ctx.fillRect(-4, -bh, 8, bh);
    } else {
      ctx.fillStyle = shade(cloth, -0.18); rr(ctx, -10, -bh * 0.42, 20, 12, 4); ctx.fill(); // kantong
      ctx.strokeStyle = shade(cloth, 0.5); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-4, -bh + 4); ctx.lineTo(-5, -bh * 0.55); ctx.moveTo(4, -bh + 4); ctx.lineTo(5, -bh * 0.55); ctx.stroke();
    }
  } else if (o === 'pekerja') {
    ctx.fillStyle = '#2d4a7a'; ctx.fillRect(-bw, -bh - 5, bw * 2, bh + 5);
    ctx.fillStyle = '#e6f04f'; ctx.fillRect(-bw, -bh * 0.35, bw * 2, 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(5, -bh + 12, 9, 5);
  } else if (o === 'ibu') {
    ctx.fillStyle = cloth; ctx.fillRect(-bw, -bh - 5, bw * 2, bh + 5);
    ctx.fillStyle = shade(cloth, 0.45);
    for (let i = 0; i < 9; i++) { const px = (hash(seed + i) - 0.5) * bw, py = -hash(seed * 3 + i) * bh; ellipse(ctx, px, py, 3, 2, shade(cloth, 0.45)); ellipse(ctx, px, py, 1.2, 1.2, shade(cloth, -0.3)); }
  } else if (o === 'kantoran') {
    ctx.fillStyle = seed % 2 ? '#dfe9f7' : '#f8f8f8'; ctx.fillRect(-bw, -bh - 5, bw * 2, bh + 5);
    ctx.strokeStyle = '#3f6fd8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-7, -bh + 1); ctx.lineTo(0, -bh * 0.45); ctx.lineTo(7, -bh + 1); ctx.stroke();
    ctx.fillStyle = '#fff'; rr(ctx, -4, -bh * 0.48, 8, 10, 1.5); ctx.fill(); ctx.fillStyle = '#3f6fd8'; ctx.fillRect(-4, -bh * 0.48, 8, 3);
  } else if (o === 'cardigan') {
    ctx.fillStyle = '#f7f7f7'; ctx.fillRect(-7, -bh, 14, bh);
  } else if (o === 'dasterUngu') {
    ctx.fillStyle = '#e2c8f5';
    for (let i = 0; i < 7; i++) { const px = (hash(i * 7 + 3) - 0.5) * bw, py = -hash(i * 13 + 5) * bh; flower(ctx, px, py, 3.2, '#d7b5f0'); }
    ctx.fillStyle = '#c9a8e6'; ctx.beginPath(); ctx.ellipse(-5, -bh + 3, 6, 3, 0.3, 0, Math.PI * 2); ctx.ellipse(5, -bh + 3, 6, 3, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (o === 'kaos') {
    ctx.fillStyle = '#d8b68a'; rr(ctx, 7, -bh + 6, 7, 6, 2); ctx.fill();
  } else if (o === 'satpam') {
    ctx.fillStyle = '#e8e2d0'; ctx.fillRect(-bw, -bh - 5, bw * 2, bh + 5);
    ctx.fillStyle = '#27364f'; ctx.fillRect(-bw, -9, bw * 2, 10); ctx.fillStyle = '#d4af37'; ctx.fillRect(-3, -8, 6, 5);
    ctx.fillStyle = '#27364f'; ctx.fillRect(-14, -bh + 7, 6, 3); ctx.fillRect(8, -bh + 7, 6, 3);
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(5, -bh + 14); ctx.lineTo(13, -bh + 14); ctx.lineTo(9, -bh + 21); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#27364f'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -bh + 2); ctx.lineTo(0, -10); ctx.stroke();
  } else if (o === 'perawat') {
    ctx.fillStyle = '#7fc8c2'; ctx.fillRect(-bw, -bh - 5, bw * 2, bh + 5);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-8, -bh); ctx.lineTo(0, -bh * 0.62); ctx.lineTo(8, -bh); ctx.lineTo(5, -bh - 3); ctx.lineTo(-5, -bh - 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5fb0a9'; ctx.fillRect(4, -bh * 0.55, 9, 8);
    ctx.fillStyle = '#e53935'; ctx.fillRect(-11, -bh * 0.6, 6, 2); ctx.fillRect(-9, -bh * 0.6 - 2, 2, 6);
  } else if (o === 'sopir') {
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#000';
    for (let i = -20; i < 20; i += 8) { ctx.fillRect(i, -bh - 5, 3, bh + 5); ctx.fillRect(-bw, -bh + i + 22, bw * 2, 3); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f7f3e8'; ctx.beginPath(); ctx.moveTo(-11, -bh); ctx.lineTo(-4, -bh + 1); ctx.lineTo(-6, -bh + 24); ctx.lineTo(-12, -bh + 24); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(11, -bh); ctx.lineTo(4, -bh + 1); ctx.lineTo(5, -bh + 18); ctx.lineTo(11, -bh + 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e57373'; ctx.fillRect(-12, -bh + 19, 6, 2); ctx.fillRect(5, -bh + 13, 6, 2);
  } else if (o === 'jaketHitam') {
    ctx.fillStyle = '#23262e'; ctx.fillRect(-bw, -bh - 5, bw * 2, bh + 5);
    ctx.fillStyle = '#3a3f4b'; ctx.fillRect(-1, -bh, 2, bh);
  }
  ctx.restore();
}
function flower(ctx, x, y, r, col) {
  ctx.fillStyle = col;
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ellipse(ctx, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.6, r * 0.6, col); }
  ellipse(ctx, x, y, r * 0.4, r * 0.4, '#f7e27a');
}

function drawHead(ctx, L, skin, skinS, mood, t, seed, o) {
  const fw = [15, 13.5, 15.5][L.face ?? 0], fh = [15, 16.5, 15][L.face ?? 0];
  const hairCol = L.hair === 'uban' ? '#9aa0a8' : PAL.hair[L.hairCol ?? 0];
  const kCol = L.kerudung || PAL.kerudung[L.kerudungCol ?? 0];
  // rambut belakang / kerudung belakang
  if (L.hair === 'kerudung') {
    ctx.fillStyle = kCol;
    ctx.beginPath(); ctx.moveTo(-fw - 6, 2); ctx.quadraticCurveTo(-fw - 8, -fh - 6, 0, -fh - 7); ctx.quadraticCurveTo(fw + 8, -fh - 6, fw + 6, 2); ctx.quadraticCurveTo(fw + 12, fh + 16, 0, fh + 20); ctx.quadraticCurveTo(-fw - 12, fh + 16, -fw - 6, 2); ctx.fill();
  } else if (L.hair === 'panjang') {
    ctx.fillStyle = hairCol; rr(ctx, -fw - 3, -fh - 2, fw * 2 + 6, fh * 2 + 14, 10); ctx.fill();
  } else if (L.hair === 'kuncir') {
    ctx.fillStyle = hairCol; ellipse(ctx, fw + 2, -6, 6, 10, hairCol);
  }
  // telinga
  if (L.hair !== 'kerudung') { ellipse(ctx, -fw, 1, 3.5, 4.5, skinS); ellipse(ctx, fw, 1, 3.5, 4.5, skinS); }
  // wajah
  const angry = mood === 'angry';
  ellipse(ctx, 0, 0, fw, fh, angry ? mix(skin, '#ff6b5a', 0.25) : skin);
  // pipi
  ctx.globalAlpha = mood === 'happy' ? 0.45 : 0.22; ellipse(ctx, -fw * 0.55, 5, 3.5, 2.2, '#ff8a8a'); ellipse(ctx, fw * 0.55, 5, 3.5, 2.2, '#ff8a8a'); ctx.globalAlpha = 1;
  // rambut depan
  ctx.fillStyle = hairCol;
  switch (L.hair) {
    case 'pendek': ctx.beginPath(); ctx.ellipse(0, -fh * 0.55, fw + 1.5, fh * 0.62, 0, Math.PI, 0); ctx.fill(); rr(ctx, -fw - 1, -fh * 0.6, 5, 9, 2); ctx.fill(); rr(ctx, fw - 4, -fh * 0.6, 5, 9, 2); ctx.fill(); break;
    case 'cepak': ctx.beginPath(); ctx.ellipse(0, -fh * 0.62, fw + 0.5, fh * 0.5, 0, Math.PI, 0); ctx.fill(); break;
    case 'jabrik': ctx.beginPath(); ctx.moveTo(-fw - 2, -3); for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; const r = (i % 2 ? fh + 6 : fh + 1); ctx.lineTo(Math.cos(a) * (fw + 2) * (r / fh), -2 + Math.sin(a) * r); } ctx.lineTo(fw + 2, -3); ctx.quadraticCurveTo(0, -fh * 0.5, -fw - 2, -3); ctx.fill(); break;
    case 'belah': ctx.beginPath(); ctx.ellipse(0, -fh * 0.5, fw + 2, fh * 0.65, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = skin; ctx.beginPath(); ctx.moveTo(-3, -fh - 1); ctx.quadraticCurveTo(4, -fh * 0.6, fw * 0.8, -fh * 0.35); ctx.lineTo(fw * 0.8, -fh * 0.2); ctx.quadraticCurveTo(0, -fh * 0.4, -3, -fh - 1); ctx.fill(); break;
    case 'ikal': for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; ellipse(ctx, Math.cos(a) * fw, -3 + Math.sin(a) * fh * 0.95, 5.5, 5.5, hairCol); } break;
    case 'roller':
      for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; ellipse(ctx, Math.cos(a) * (fw + 1), -2 + Math.sin(a) * fh, 6, 6, hairCol); }
      for (let i = 0; i < 5; i++) { const a = Math.PI * 1.08 + i / 4 * Math.PI * 0.84; const rx = Math.cos(a) * (fw + 4), ry = -3 + Math.sin(a) * (fh + 3); ellipse(ctx, rx, ry, 5, 4.2, '#f08bb8', '#c95f91', 1.5); ellipse(ctx, rx, ry, 1.8, 1.5, '#c95f91'); }
      break;
    case 'botak': ctx.globalAlpha = 0.15; ellipse(ctx, -4, -fh * 0.6, 5, 3, '#fff'); ctx.globalAlpha = 1; ctx.fillStyle = hairCol; rr(ctx, -fw - 1, -3, 4, 7, 2); ctx.fill(); rr(ctx, fw - 3, -3, 4, 7, 2); ctx.fill(); break;
    case 'uban': ctx.beginPath(); ctx.ellipse(0, -fh * 0.58, fw + 1, fh * 0.55, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#c3c7cc'; rr(ctx, -fw - 1, -fh * 0.5, 4, 9, 2); ctx.fill(); rr(ctx, fw - 3, -fh * 0.5, 4, 9, 2); ctx.fill(); break;
    case 'topi': ctx.beginPath(); ctx.ellipse(0, -fh * 0.5, fw + 1.5, fh * 0.7, 0, Math.PI, 0); ctx.fillStyle = PAL.cloth[(seed >> 3) % 8]; ctx.fill(); ctx.fillRect(-2, -fh * 0.55, fw + 10, 4); break;
    case 'bob': ctx.beginPath(); ctx.ellipse(0, -fh * 0.35, fw + 3, fh * 0.85, 0, Math.PI, 0); ctx.fill(); rr(ctx, -fw - 3, -fh * 0.4, 6, fh * 1.2, 3); ctx.fill(); rr(ctx, fw - 3, -fh * 0.4, 6, fh * 1.2, 3); ctx.fill(); break;
    case 'panjang': case 'kuncir': ctx.beginPath(); ctx.ellipse(0, -fh * 0.45, fw + 2, fh * 0.75, 0, Math.PI, 0); ctx.fill(); break;
    case 'kerudung':
      ctx.fillStyle = kCol;
      ctx.beginPath(); ctx.ellipse(0, -2, fw + 5, fh + 6, 0, Math.PI * 1.0, Math.PI * 2); ctx.lineTo(fw + 5, 3); ctx.quadraticCurveTo(fw - 1, -fh * 0.55, 0, -fh * 0.82); ctx.quadraticCurveTo(-fw + 1, -fh * 0.55, -fw - 5, 3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shade(kCol, -0.2); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 1, fw + 1, fh + 2, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      break;
  }
  if (o.helmet || L.helmet) {
    ctx.fillStyle = '#17a398'; ctx.beginPath(); ctx.ellipse(0, -fh * 0.35, fw + 5, fh * 0.95, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#0d7a71'; ctx.fillRect(-fw - 5, -fh * 0.38, fw * 2 + 10, 4);
    ctx.fillStyle = 'rgba(180,220,255,.55)'; ctx.beginPath(); ctx.ellipse(0, -fh * 0.38, fw + 2, 4, 0, 0, Math.PI); ctx.fill();
  }
  // mata
  const blink = ((t + seed * 0.37) % 4.2) < 0.13;
  const ey = -1, ex = fw * 0.42;
  if (mood === 'happy') {
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-ex, ey + 1.5, 2.8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(ex, ey + 1.5, 2.8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  } else if (blink || o.tidur || (L.ktt === 'pakrt')) {
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-ex - 2.5, ey); ctx.lineTo(-ex + 2.5, ey); ctx.moveTo(ex - 2.5, ey); ctx.lineTo(ex + 2.5, ey); ctx.stroke();
  } else {
    ellipse(ctx, -ex, ey, 2.8, 3.3, '#fff'); ellipse(ctx, ex, ey, 2.8, 3.3, '#fff');
    const look = Math.sin(t * 0.7 + seed) * 0.8;
    ellipse(ctx, -ex + look, ey + 0.4, 1.8, 2.2, PAL.ink); ellipse(ctx, ex + look, ey + 0.4, 1.8, 2.2, PAL.ink);
    ellipse(ctx, -ex + look + 0.6, ey - 0.6, 0.6, 0.6, '#fff'); ellipse(ctx, ex + look + 0.6, ey - 0.6, 0.6, 0.6, '#fff');
  }
  // alis
  ctx.strokeStyle = L.hair === 'uban' ? '#7b8088' : PAL.hair[L.hairCol ?? 0]; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  const bro = angry ? 2.2 : mood === 'impatient' ? 1.2 : mood === 'happy' ? -0.8 : 0;
  ctx.beginPath(); ctx.moveTo(-ex - 3, ey - 5 - (angry ? -1 : 0)); ctx.lineTo(-ex + 3, ey - 5 + bro); ctx.moveTo(ex + 3, ey - 5 - (angry ? -1 : 0)); ctx.lineTo(ex - 3, ey - 5 + bro); ctx.stroke();
  // kacamata
  if (L.glasses) {
    if (L.glasses === 'sun') { ctx.fillStyle = '#15171c'; rr(ctx, -ex - 4.5, ey - 3.5, 9, 6.5, 2); ctx.fill(); rr(ctx, ex - 4.5, ey - 3.5, 9, 6.5, 2); ctx.fill(); ctx.fillRect(-ex + 4, ey - 2, ex * 2 - 8, 1.5); }
    else { ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 1.4; const rnd = L.glasses === 'round' || (L.seed % 2); if (rnd) { ellipse(ctx, -ex, ey, 4.5, 4.5, null, '#2b2b2b', 1.4); ellipse(ctx, ex, ey, 4.5, 4.5, null, '#2b2b2b', 1.4); } else { rr(ctx, -ex - 5, ey - 3.5, 10, 7, 2); ctx.stroke(); rr(ctx, ex - 5, ey - 3.5, 10, 7, 2); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-ex + 4.5, ey); ctx.lineTo(ex - 4.5, ey); ctx.stroke(); }
  }
  // hidung
  ctx.strokeStyle = shade(skin, -0.25); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(1.8, 4.5, 0, 5.5); ctx.stroke();
  // kumis/janggut
  if (L.mustacheBig) { ctx.fillStyle = '#2a2622'; ctx.beginPath(); ctx.moveTo(0, 6.5); ctx.bezierCurveTo(-4, 4.5, -9, 6, -10, 10); ctx.bezierCurveTo(-6, 8.5, -3, 9.5, 0, 8.5); ctx.bezierCurveTo(3, 9.5, 6, 8.5, 10, 10); ctx.bezierCurveTo(9, 6, 4, 4.5, 0, 6.5); ctx.fill(); }
  else if (L.mustache) { ctx.fillStyle = PAL.hair[L.hairCol ?? 0]; rr(ctx, -5, 6, 10, 2.5, 1.2); ctx.fill(); }
  if (L.beard) { ctx.globalAlpha = 0.35; ctx.fillStyle = PAL.hair[L.hairCol ?? 0]; ctx.beginPath(); ctx.ellipse(0, 9, fw * 0.75, 6, 0, 0, Math.PI); ctx.fill(); ctx.globalAlpha = 1; }
  // mulut
  ctx.strokeStyle = '#8a3b2e'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  if (o.eating && Math.sin(t * 4) > 0.3) { ellipse(ctx, 0, 10, 3, 2.5, '#8a3b2e'); }
  else if (mood === 'happy') { ctx.fillStyle = '#8a3b2e'; ctx.beginPath(); ctx.arc(0, 8.5, 4, 0, Math.PI); ctx.fill(); }
  else if (angry) { ctx.beginPath(); ctx.arc(0, 13, 4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  else if (mood === 'impatient' || mood === 'meh') { ctx.beginPath(); ctx.moveTo(-3.5, 10); ctx.lineTo(3.5, 9.3); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(0, 8, 3.2, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
  // keringat / urat marah
  if (mood === 'impatient') { const dy = (t * 12) % 8; ctx.fillStyle = '#7cc7ff'; ctx.beginPath(); ctx.moveTo(fw + 1, -8 + dy); ctx.quadraticCurveTo(fw + 4, -3 + dy, fw + 1, -1 + dy); ctx.quadraticCurveTo(fw - 2, -3 + dy, fw + 1, -8 + dy); ctx.fill(); }
  if (angry) { ctx.strokeStyle = '#e53935'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fw * 0.4, -fh * 0.85); ctx.lineTo(fw * 0.65, -fh * 0.7); ctx.moveTo(fw * 0.75, -fh * 0.95); ctx.lineTo(fw * 0.55, -fh * 0.6); ctx.stroke(); }
}
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = ((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t, g = ((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t, bb = (pa & 255) * (1 - t) + (pb & 255) * t;
  return `rgb(${r | 0},${g | 0},${bb | 0})`;
}

// ------------------------------------------------------------
//  KUCING ORANYE — PAK RT
// ------------------------------------------------------------
export function drawCat(ctx, x, y, s, t, fed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const o = '#f08a2c', od = '#c96a18', cream = '#fbe3c4';
  // ekor
  ctx.strokeStyle = o; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const wag = Math.sin(t * 2.5) * 6;
  ctx.beginPath(); ctx.moveTo(14, -6); ctx.quadraticCurveTo(30, -4, 28 + wag * 0.3, -22 + wag); ctx.stroke();
  // badan
  ellipse(ctx, 0, -14, 18, 15, o); ellipse(ctx, 0, -10, 10, 10, cream);
  ctx.strokeStyle = od; ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-14, -20 + i * 6); ctx.lineTo(-8, -18 + i * 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(14, -20 + i * 6); ctx.lineTo(8, -18 + i * 6); ctx.stroke(); }
  ellipse(ctx, -7, -1, 6, 4, cream); ellipse(ctx, 7, -1, 6, 4, cream);
  // kepala
  ctx.save(); ctx.translate(0, -34 + Math.sin(t * 1.3) * 0.8);
  ctx.fillStyle = o; ctx.beginPath(); ctx.moveTo(-13, -6); ctx.lineTo(-11, -20); ctx.lineTo(-3, -11); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(13, -6); ctx.lineTo(11, -20); ctx.lineTo(3, -11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7b3a0'; ctx.beginPath(); ctx.moveTo(-11, -9); ctx.lineTo(-10, -16); ctx.lineTo(-6, -11); ctx.fill(); ctx.beginPath(); ctx.moveTo(11, -9); ctx.lineTo(10, -16); ctx.lineTo(6, -11); ctx.fill();
  ellipse(ctx, 0, -2, 15, 12, o); ellipse(ctx, 0, 3, 9, 6, cream);
  ctx.strokeStyle = od; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -13); ctx.lineTo(-3, -8); ctx.moveTo(0, -14); ctx.lineTo(0, -8); ctx.moveTo(4, -13); ctx.lineTo(3, -8); ctx.stroke();
  // mata ngantuk (khas Pak RT)
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 2;
  if (fed) { ctx.beginPath(); ctx.arc(-6, -1, 2.6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.beginPath(); ctx.arc(6, -1, 2.6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  else { ellipse(ctx, -6, -1, 3.2, 2.2, '#f2e7a8'); ellipse(ctx, 6, -1, 3.2, 2.2, '#f2e7a8'); ctx.fillStyle = o; ctx.fillRect(-10, -4.5, 8, 2.6); ctx.fillRect(2, -4.5, 8, 2.6); ellipse(ctx, -6, -0.3, 1.2, 1.3, '#3a2412'); ellipse(ctx, 6, -0.3, 1.2, 1.3, '#3a2412'); }
  ellipse(ctx, 0, 2.5, 1.8, 1.2, '#e57373');
  ctx.beginPath(); ctx.moveTo(0, 3.5); ctx.quadraticCurveTo(-2, 6, -4, 5); ctx.moveTo(0, 3.5); ctx.quadraticCurveTo(2, 6, 4, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, 3); ctx.lineTo(-18, 1); ctx.moveTo(-8, 5); ctx.lineTo(-18, 6); ctx.moveTo(8, 3); ctx.lineTo(18, 1); ctx.moveTo(8, 5); ctx.lineTo(18, 6); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// Pak RT tidur meringkuk di atas meja (Easter egg)
export function drawCatNap(ctx, x, y, s, t, bounce = 0) {
  ctx.save(); ctx.translate(x, y - Math.max(0, bounce) * 6); ctx.scale(s, s);
  const o = '#f08a2c', od = '#c96a18', cream = '#fbe3c4';
  const br = 1 + Math.sin(t * 1.6) * 0.035; // napas
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 2, 30, 5, 0, 0, Math.PI * 2); ctx.fill();
  // ekor melingkar ke depan
  ctx.strokeStyle = o; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(22, -6); ctx.quadraticCurveTo(30, 4, 6, 2); ctx.quadraticCurveTo(-14, 1, -22, -2); ctx.stroke();
  // badan roti tawar
  ctx.save(); ctx.scale(1, br); ellipse(ctx, 2, -12, 26, 13, o); ctx.restore();
  ctx.strokeStyle = od; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(4 + i * 7, -24); ctx.lineTo(7 + i * 7, -17); ctx.stroke(); }
  // kepala rebah
  ctx.save(); ctx.translate(-16, -12);
  ctx.fillStyle = o; ctx.beginPath(); ctx.moveTo(-10, -5); ctx.lineTo(-11, -18); ctx.lineTo(-3, -10); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(9, -19); ctx.lineTo(12, -6); ctx.closePath(); ctx.fill();
  ellipse(ctx, 0, -2, 13, 10, o); ellipse(ctx, -2, 3, 7, 4.5, cream);
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(-6, -3, 2.6, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(4, -3, 2.6, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  ellipse(ctx, -1, 2, 1.6, 1.1, '#e57373');
  ctx.restore();
  ellipse(ctx, -6, -1, 6, 3.5, cream);
  ctx.restore();
}

// pajangan Kucing Hoki Pak RT (hadiah tujuh hari beruntun): kucing oranye emas yang melambai
export function drawHoki(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const em = '#ffc53d', tua = '#d9921a', krem = '#fff3d0';
  ellipse(ctx, 0, 1, 15, 3, 'rgba(0,0,0,.2)');
  ctx.fillStyle = '#c62828'; rr(ctx, -14, -4, 28, 5, 2); ctx.fill();
  ellipse(ctx, 0, -14, 12, 12, em); ellipse(ctx, 0, -11, 7, 8, krem);
  ctx.fillStyle = '#ffd54a'; rr(ctx, -5, -14, 10, 9, 4); ctx.fill(); ctx.strokeStyle = tua; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#8a5a00'; ctx.font = 'bold 6px system-ui'; ctx.textAlign = 'center'; ctx.fillText('Rp', 0, -7.5);
  // tangan melambai
  ctx.save(); ctx.translate(11, -20); ctx.rotate(-0.25 + Math.sin(t * 2.6) * 0.3); ctx.fillStyle = em; rr(ctx, -3.5, -15, 7, 17, 3.5); ctx.fill(); ellipse(ctx, 0, -14, 4, 4, krem); ctx.restore();
  // kepala
  ctx.fillStyle = em; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 11, -30); ctx.lineTo(d * 9, -41); ctx.lineTo(d * 2, -35); ctx.closePath(); ctx.fill(); }
  ellipse(ctx, 0, -28, 12, 9.5, em); ellipse(ctx, 0, -25, 6.5, 4.5, krem);
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * 5, -28, 2.2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  ellipse(ctx, 0, -26, 1.4, 1, '#e57373');
  ctx.fillStyle = '#c62828'; rr(ctx, -9, -20.5, 18, 3, 1.5); ctx.fill(); ellipse(ctx, 0, -17.5, 2, 2, '#ffe082', tua, 0.8);
  ctx.restore();
}

// ------------------------------------------------------------
//  IKON HIDANGAN & BAHAN
// ------------------------------------------------------------
export function drawDish(ctx, key, x, y, s, opt = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const p = key.split(':');
  if (p[0] === 'mi') drawBowl(ctx, { style: p[1], telur: p[2] === 't1', cabai: +p[3].slice(1), kornet: p[4] === 'k1' }, opt.t || 0, opt.steam !== false);
  else if (p[0] === 'gr') drawGorengan(ctx, p[1], 1, opt.warm ?? 100, opt.t || 0);
  else if (p[0] === 'nt') drawNasiTelur(ctx, { cabai: +(p[1] || 'c0').slice(1), kornet: p[2] === 'k1' }, opt.t || 0, opt.steam !== false);
  else if (p[0] === 'rb') drawRoti(ctx, { top: p[1] === 'polos' ? null : p[1], flip: true, t: 9, done: true }, opt.t || 0);
  else if (p[0] === 'ec') drawEsCampur(ctx, { sirup: true, susu: p[1] === 'susu', t: 9 }, opt.t || 0);
  else drawGlass(ctx, p[1], p[2] || null, 1, opt.t || 0);
  ctx.restore();
}

// nasi telur di piring: nasi putih membukit + telur dadar keemasan (+ sambal merah)
export function drawNasiTelur(ctx, p, t = 0, steam = true) {
  ellipse(ctx, 0, 4, 22, 7, 'rgba(0,0,0,.12)');
  ellipse(ctx, 0, 1, 22, 7.5, '#f4f6f8'); ellipse(ctx, 0, 0, 18, 5.6, '#ffffff');
  ctx.strokeStyle = '#3f8efc'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 1, 21, 7, 0, 0, Math.PI * 2); ctx.stroke();
  // nasi
  ctx.fillStyle = '#fbfaf5'; ctx.beginPath(); ctx.ellipse(-6, -3, 10, 7, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-16, -3, 20, 3);
  ctx.fillStyle = 'rgba(200,190,170,.5)'; for (let i = 0; i < 9; i++) ctx.fillRect(-13 + (i * 7) % 16, -8 + (i * 5) % 7, 1.6, 1);
  // telur dadar
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.ellipse(7, -2, 10, 5, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d99a2b'; ctx.beginPath(); ctx.ellipse(7, -1, 7, 2.4, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7cb342'; ctx.fillRect(4, -4, 2, 1.4); ctx.fillRect(9, -3, 2, 1.4);
  if (p.cabai) { ctx.fillStyle = '#d32f2f'; ctx.beginPath(); ctx.ellipse(-12, 2, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ff7043'; ctx.fillRect(-14, 1, 2, 1); }
  if (p.kornet) for (const [kx, ky] of [[-12, 2.5], [-7, 3.6], [-2, 3.2], [2, 4]]) { ellipse(ctx, kx, ky, 3.4, 2.1, '#a8443c'); ellipse(ctx, kx - 0.8, ky - 0.7, 1.5, 0.8, '#d0756b'); }
  // timun
  ellipse(ctx, 15, 3, 3, 1.6, '#a5d6a7'); ellipse(ctx, 18, 2, 3, 1.6, '#81c784');
  if (steam) drawSteam(ctx, -4, -10, t, 0.5, 2);
}
// roti bakar di atas panggangan: warna mengikuti kematangan, topping cokelat/keju
export function drawRoti(ctx, r, t = 0) {
  const side = 4, burn = 9.5;
  let toast = r.done ? 1 : r.flip ? 0.55 + Math.min(1, r.t / side) * 0.45 : Math.min(1.25, r.t / side * 0.55 + (r.t > side ? (r.t - side) / (burn - side) * 0.7 : 0));
  const burnt = !r.flip && r.t >= burn;
  const base = burnt ? '#3b2416' : lerpCol('#f3e0b5', '#c27a35', Math.min(1, toast));
  ellipse(ctx, 0, 3, 17, 4, 'rgba(0,0,0,.15)');
  // dua lapis roti
  for (let j = 0; j < 2; j++) {
    const yy = -j * 4;
    ctx.fillStyle = shade(base, j ? 0.05 : -0.08); rr(ctx, -15, yy - 8, 30, 10, 3); ctx.fill();
    ctx.fillStyle = shade(base, -0.25); rr(ctx, -15, yy - 8, 30, 2.2, 1.5); ctx.fill();
  }
  // garis panggangan
  if (toast > 0.5 && !burnt) { ctx.strokeStyle = 'rgba(90,45,15,.55)'; ctx.lineWidth = 1.2; for (let i = -10; i <= 10; i += 5) { ctx.beginPath(); ctx.moveTo(i - 2, -12); ctx.lineTo(i + 2, -6); ctx.stroke(); } }
  if (r.top === 'coklat' || r.top === 'ck') { ctx.fillStyle = '#4e2a14'; rr(ctx, -12, -14, 24, 5, 2); ctx.fill(); ctx.fillStyle = '#2b160a'; for (let i = 0; i < 8; i++) ctx.fillRect(-11 + i * 3, -15 + (i % 2), 1.5, 2.4); }
  if (r.top === 'keju' || r.top === 'ck') { ctx.fillStyle = '#ffd54a'; for (let i = 0; i < 7; i++) { ctx.save(); ctx.translate(-10 + i * 3.4, -15 - (i % 3)); ctx.rotate(0.4 * (i % 2 ? 1 : -1)); ctx.fillRect(-1.6, -0.6, 3.6, 1.4); ctx.restore(); } }
  if (burnt) { for (let j = 0; j < 2; j++) { const q = (t + j / 2) % 1; ellipse(ctx, Math.sin(q * 6) * 5, -16 - q * 18, 4 + q * 5, 4 + q * 5, `rgba(70,70,70,${0.45 * (1 - q)})`); } }
  else if (!r.done && toast > 0.3) drawSteam(ctx, 0, -16, t, 0.35, 2);
}
// es campur dalam mangkuk kaca: es serut, buah warna-warni, sirup merah, susu
export function drawEsCampur(ctx, e, t = 0) {
  const fill = Math.min(1, e.t / 2.6);
  ellipse(ctx, 0, 3, 16, 4, 'rgba(0,0,0,.12)');
  // mangkuk
  ctx.save(); ctx.beginPath(); ctx.moveTo(-17, -14); ctx.quadraticCurveTo(-15, 2, 0, 3); ctx.quadraticCurveTo(15, 2, 17, -14); ctx.closePath(); ctx.clip();
  ctx.fillStyle = 'rgba(220,240,255,.35)'; ctx.fillRect(-18, -16, 36, 20);
  // buah
  const fr = ['#ff7043', '#66bb6a', '#ffca28', '#ec407a', '#8d6e63'];
  for (let i = 0; i < 10; i++) { ctx.fillStyle = fr[i % 5]; rr(ctx, -13 + (i * 7) % 24, -3 - Math.floor(i / 4) * 4, 4, 4, 1); ctx.fill(); }
  ctx.restore();
  // es serut membukit
  const h = 4 + fill * 12;
  ctx.fillStyle = '#f5fbff'; ctx.beginPath(); ctx.moveTo(-16, -13); ctx.quadraticCurveTo(-8, -13 - h, 0, -14 - h); ctx.quadraticCurveTo(8, -13 - h, 16, -13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(170,210,240,.5)'; for (let i = 0; i < 6; i++) ctx.fillRect(-10 + i * 4, -16 - h * 0.5 + (i % 2) * 3, 1.4, 1.4);
  if (e.sirup) { ctx.fillStyle = 'rgba(229,57,53,.85)'; ctx.beginPath(); ctx.moveTo(-10, -14 - h * 0.6); ctx.quadraticCurveTo(0, -16 - h, 10, -14 - h * 0.6); ctx.quadraticCurveTo(4, -10 - h * 0.4, 6, -13); ctx.quadraticCurveTo(0, -11, -5, -13); ctx.closePath(); ctx.fill(); }
  if (e.susu) { ctx.strokeStyle = 'rgba(255,248,225,.95)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -14 - h * 0.7); ctx.quadraticCurveTo(-2, -12 - h, 3, -14 - h * 0.8); ctx.quadraticCurveTo(7, -15 - h * 0.6, 9, -13 - h * 0.6); ctx.stroke(); }
  // bibir mangkuk
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, -14, 17, 3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-17, -14); ctx.quadraticCurveTo(-15, 2, 0, 3); ctx.quadraticCurveTo(15, 2, 17, -14); ctx.stroke();
  ctx.fillStyle = '#e0e0e0'; rr(ctx, -5, 2, 10, 3, 1); ctx.fill();
}

export function drawBowl(ctx, b, t = 0, steam = true) {
  const style = b.style;
  const noodles = (col, dark, yTop, rows, w) => {
    ctx.lineCap = 'round';
    for (let i = 0; i < rows; i++) {
      const yy = yTop + i * 1.7;
      ctx.strokeStyle = i % 2 ? dark : col; ctx.lineWidth = 2.3;
      ctx.beginPath(); ctx.moveTo(-w + i * 0.8, yy);
      for (let xx = -w + i * 0.8; xx < w - i * 0.8; xx += 4) { ctx.quadraticCurveTo(xx + 1, yy - 2.4, xx + 2, yy); ctx.quadraticCurveTo(xx + 3, yy + 2.4, xx + 4, yy); }
      ctx.stroke();
    }
  };
  const toppings = (y0) => {
    if (b.kornet) { for (let i = 0; i < 4; i++) ellipse(ctx, -8 + i * 4.5, y0 + (i % 2), 3, 2, '#b5524a'); }
    if (b.telur) {
      if (style === 'goreng') { // telur ceplok: putih bergelombang + kuning bulat
        ctx.fillStyle = '#fffdf6'; ctx.beginPath();
        for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2; const r = 8 + Math.sin(i * 2.3) * 1.6; ctx.lineTo(5 + Math.cos(a) * r, y0 - 1 + Math.sin(a) * r * 0.55); }
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#e8d9b5'; ctx.lineWidth = 0.8; ctx.stroke();
        ellipse(ctx, 5, y0 - 1.5, 3.6, 2.8, '#f6a609'); ellipse(ctx, 4, y0 - 2.4, 1.2, 0.8, '#ffe27a');
      } else { // telur rebus: dibelah dua
        ellipse(ctx, 3, y0 - 1, 5.5, 4, '#fffaf0', '#e8dcc0', 0.8); ellipse(ctx, 3, y0 - 1, 2.6, 2.2, '#f7b733');
        ellipse(ctx, 12, y0, 5, 3.6, '#fffaf0', '#e8dcc0', 0.8); ellipse(ctx, 12, y0, 2.4, 2, '#f7b733');
      }
    }
    if (b.cabai) { for (let i = 0; i < b.cabai * 4; i++) { ctx.save(); ctx.translate(-11 + i * 2.6, y0 - 1 + (i % 3) * 1.8); ctx.rotate(i); ctx.fillStyle = '#e53935'; ctx.fillRect(-1.6, -0.7, 3.2, 1.4); ctx.restore(); } }
    ellipse(ctx, -7, y0 - 1, 2.4, 1.3, '#59a84a'); ellipse(ctx, -3, y0 + 1, 1.8, 1, '#6cc45a');
  };
  if (style === 'goreng') {
    // piring datar, mi kering kecokelatan
    ellipse(ctx, 0, 4, 22, 7, 'rgba(0,0,0,.12)');
    ellipse(ctx, 0, 1, 22, 7.5, '#fbfbf7', '#d7d4c7', 1);
    ellipse(ctx, 0, 0.5, 16, 5, '#efeee8');
    ctx.strokeStyle = '#3d7bd9'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 1, 20, 6.6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#b76a24'; ctx.beginPath(); ctx.ellipse(0, -3, 14, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    noodles('#c97b2e', '#9a5418', -7, 5, 12);
    for (let i = 0; i < 6; i++) ellipse(ctx, -9 + i * 3.5, -6 + (i % 2) * 2, 1.3, 0.9, '#6d3410');
    toppings(-8);
    if (steam) drawSteam(ctx, 0, -12, t, 0.65);
    return;
  }
  // mangkuk ayam jago
  const broth = style === 'rebus' ? ['#f3d78a', '#e9c46a'] : ['#e0742f', '#c4521d'];
  ctx.fillStyle = '#fbfbf7';
  ctx.beginPath(); ctx.moveTo(-19, -6); ctx.quadraticCurveTo(-18, 10, 0, 11); ctx.quadraticCurveTo(18, 10, 19, -6); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(0, -8, 0, -2); g.addColorStop(0, broth[0]); g.addColorStop(1, broth[1]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -5.5, 18, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  if (style === 'rebus') { ctx.globalAlpha = 0.6; for (let i = 0; i < 5; i++) ellipse(ctx, -10 + i * 5, -5 + (i % 2), 1.4, 0.8, '#fff6d0'); ctx.globalAlpha = 1; }
  noodles(style === 'rebus' ? '#f6d77c' : '#f0b45c', style === 'rebus' ? '#e8c160' : '#d88a3a', -8, style === 'rebus' ? 3 : 4, 11);
  if (style === 'nyemek') { ctx.fillStyle = 'rgba(190,60,20,.55)'; for (let i = 0; i < 4; i++) ellipse(ctx, -8 + i * 5.5, -6 + (i % 2) * 1.5, 3, 1.4, 'rgba(190,60,20,.5)'); }
  toppings(-9);
  ctx.strokeStyle = '#d7d4c7'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, -5.5, 19, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#3d7bd9'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-18, -1); ctx.quadraticCurveTo(0, 2.5, 18, -1); ctx.stroke();
  ellipse(ctx, -9, 4.5, 2.5, 2, '#e04a3a'); ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.moveTo(-12, 3.5); ctx.lineTo(-15, 0.5); ctx.lineTo(-14, 5.5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-12, 2, 2, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  ellipse(ctx, 0, 11, 7, 1.8, '#d7d4c7');
  if (steam) drawSteam(ctx, 0, -14, t, 0.85, 3);
}

export let LITE = false;
export function setLite(v) { LITE = v; }
export function drawSteam(ctx, x, y, t, a = 1, n = 3) {
  if (LITE) return;
  ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.7 * a})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.8 + i * 0.37) % 1;
    const xx = x + (i - (n - 1) / 2) * 6;
    ctx.globalAlpha = (1 - ph) * a;
    ctx.beginPath(); ctx.moveTo(xx, y - ph * 14);
    ctx.bezierCurveTo(xx + 4, y - 4 - ph * 14, xx - 4, y - 8 - ph * 14, xx + 1, y - 12 - ph * 14);
    ctx.stroke();
  }
  ctx.restore();
}

const GR_COL = {
  bakwan: { raw: '#e8d79c', done: '#d99a3e', burnt: '#4a2d16' },
  bakwanKeju: { raw: '#efe0a0', done: '#e2a640', burnt: '#4a2d16' },
  tempe: { raw: '#efe3c2', done: '#c98a3b', burnt: '#3f2614' },
  pisang: { raw: '#f2dc8a', done: '#d9922f', burnt: '#43280f' },
};
export function drawGorengan(ctx, type, cook = 1, warm = 100, t = 0, burnt = false) {
  // cook: 0 mentah → 1 matang → 2 gosong
  const C = GR_COL[type] || GR_COL.bakwan;
  const col = cook < 1 ? lerpCol(C.raw, C.done, cook) : lerpCol(C.done, C.burnt, Math.min(1, cook - 1));
  if (type === 'tempe') {
    ctx.fillStyle = col; rr(ctx, -12, -7, 24, 14, 3); ctx.fill();
    ctx.fillStyle = shade(col, -0.12); for (let i = 0; i < 7; i++) ellipse(ctx, -9 + (i * 3.3), -3 + (i % 3) * 3, 1.2, 1.2, shade(col, -0.15));
  } else if (type === 'pisang') {
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 14, 7, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(col, 0.25); ctx.beginPath(); ctx.ellipse(-2, -2, 8, 2.5, -0.15, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; const r = 11 + Math.sin(i * 2.7) * 2.2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.78); }
    ctx.closePath(); ctx.fill();
    // sayur
    ellipse(ctx, -4, -1, 2.2, 1.2, cook < 1.5 ? '#f08a3a' : '#5a3a1a'); ellipse(ctx, 3, 2, 2.4, 1.1, cook < 1.5 ? '#6ab04c' : '#3a2a14'); ellipse(ctx, 5, -3, 1.8, 1, cook < 1.5 ? '#f08a3a' : '#5a3a1a');
    if (type === 'bakwanKeju') { ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.moveTo(-6, 4); ctx.quadraticCurveTo(-3, 9, 0, 5); ctx.quadraticCurveTo(3, 9, 6, 4); ctx.fill(); }
  }
  if (cook >= 0.8 && cook < 1.6) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.ellipse(-3, -3, 5, 2, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  if (warm > 45) drawSteam(ctx, 0, -8, t, Math.min(1, (warm - 45) / 50) * 0.6, 2);
}
function lerpCol(a, b, t) {
  t = Math.max(0, Math.min(1, t));
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = ((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t, g = ((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t, bb = (pa & 255) * (1 - t) + (pb & 255) * t;
  return `rgb(${r | 0},${g | 0},${bb | 0})`;
}

const DRINK_COL = { kopiHitam: '#3b2116', kopiSusu: '#b07a4d', esTeh: '#c8641e', jahe: '#5a2e18', aren: '#8a5530', susu: '#e2a46a' };
export function drawGlass(ctx, base, addon, fill = 1, t = 0) {
  const ice = base === 'esTeh';
  const col = addon === 'jahe' && base === 'kopiSusu' ? '#a5673a' : addon ? DRINK_COL[addon] : DRINK_COL[base];
  const h = 26, wTop = 11, wBot = 8;
  // isi
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-wTop + 1, -h + 1); ctx.lineTo(wTop - 1, -h + 1); ctx.lineTo(wBot - 1, -1); ctx.lineTo(-wBot + 1, -1); ctx.closePath(); ctx.clip();
  const lvl = -1 - (h - 4) * fill;
  ctx.fillStyle = col; ctx.fillRect(-wTop, lvl, wTop * 2, h);
  if (base === 'kopiSusu' && !addon) { ctx.fillStyle = '#f1e2c8'; ctx.fillRect(-wTop, -5, wTop * 2, 5); }
  if (addon === 'susu') { ctx.fillStyle = 'rgba(255,240,220,.6)'; ctx.fillRect(-wTop, lvl, wTop * 2, 4); }
  if (addon === 'jahe' && base === 'kopiSusu') { ctx.fillStyle = '#f1dcc0'; ctx.fillRect(-wTop, lvl, wTop * 2, 4); ctx.fillStyle = '#e0a545'; rr(ctx, -4, lvl + 1, 7, 3.4, 1.4); ctx.fill(); }
  if (addon === 'aren') { ctx.fillStyle = '#5c3416'; ctx.fillRect(-wTop, -6, wTop * 2, 6); }
  if (ice && fill > 0.3) { ctx.fillStyle = 'rgba(235,250,255,.85)'; rr(ctx, -7, lvl + 2, 6, 6, 1.5); ctx.fill(); rr(ctx, 1, lvl + 5, 6, 6, 1.5); ctx.fill(); rr(ctx, -4, lvl + 10, 6, 5, 1.5); ctx.fill(); }
  if (!ice && fill > 0.9) { ellipse(ctx, 0, lvl + 1.5, wTop - 2, 1.8, shade(col, 0.25)); }
  ctx.restore();
  // gelas
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-wTop, -h); ctx.lineTo(-wBot, 0); ctx.lineTo(wBot, 0); ctx.lineTo(wTop, -h); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(-wTop + 2, -h + 2); ctx.lineTo(-wTop + 5, -h + 2); ctx.lineTo(-wBot + 3, -2); ctx.lineTo(-wBot + 1, -2); ctx.fill();
  if (ice) { ctx.strokeStyle = '#ff5d73'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -h - 6); ctx.lineTo(1, -4); ctx.stroke(); }
  else if (fill > 0.5) drawSteam(ctx, 0, -h - 2, t, 0.55, 2);
  if (!ice) { ctx.fillStyle = '#e8e6df'; ctx.beginPath(); ctx.ellipse(0, 1.5, 13, 3, 0, 0, Math.PI * 2); ctx.fill(); }
}

export function drawIngredient(ctx, id, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  switch (id) {
    case 'mi': ctx.fillStyle = '#f6c33a'; rr(ctx, -14, -10, 28, 20, 3); ctx.fill(); ctx.fillStyle = '#e8402f'; ctx.fillRect(-14, -10, 28, 6); ctx.fillStyle = '#fff'; ctx.font = 'bold 6px system-ui'; ctx.textAlign = 'center'; ctx.fillText('MI GURIH', 0, -5); ctx.strokeStyle = '#c47a14'; ctx.lineWidth = 1.3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-8, 1 + i * 2.5); ctx.quadraticCurveTo(-4, -1 + i * 2.5, 0, 1 + i * 2.5); ctx.quadraticCurveTo(4, 3 + i * 2.5, 8, 1 + i * 2.5); ctx.stroke(); } break;
    case 'telur': ellipse(ctx, -5, 2, 6, 8, '#f4e3c8', '#d8c0a0', 1); ellipse(ctx, 6, 3, 6, 8, '#efd9b8', '#d8c0a0', 1); break;
    case 'cabai': for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(-0.5 + i * 0.45); ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(5, -2, 1, 10); ctx.quadraticCurveTo(-3, -2, 0, -12); ctx.fill(); ctx.fillStyle = '#43a047'; ctx.fillRect(-1.5, -14, 3, 4); ctx.restore(); } break;
    case 'tepung': drawGorengan(ctx, 'bakwan', 0.15, 0); break;
    case 'tempe': ctx.fillStyle = '#efe3c2'; rr(ctx, -13, -8, 26, 16, 2); ctx.fill(); ctx.fillStyle = '#6aa84f'; ctx.globalAlpha = 0.5; ctx.fillRect(-13, -8, 26, 3); ctx.globalAlpha = 1; for (let i = 0; i < 10; i++) ellipse(ctx, -10 + (i % 5) * 5, -3 + Math.floor(i / 5) * 6, 1.4, 1.4, '#d8c79e'); break;
    case 'pisang': ctx.fillStyle = '#f5d34a'; for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(-0.4 + i * 0.4); ctx.beginPath(); ctx.moveTo(-2, 10); ctx.quadraticCurveTo(10, 0, 2, -12); ctx.quadraticCurveTo(4, 0, -6, 9); ctx.fill(); ctx.restore(); } ctx.fillStyle = '#6d4c2a'; ctx.fillRect(-3, 8, 5, 4); break;
    case 'minyak': ctx.fillStyle = 'rgba(255,214,79,.85)'; rr(ctx, -8, -10, 16, 22, 3); ctx.fill(); ctx.fillStyle = '#e65100'; ctx.fillRect(-4, -15, 8, 5); ctx.fillStyle = '#fff'; ctx.fillRect(-8, -2, 16, 6); break;
    case 'kopi': for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#5d3a1a', '#7b4a24', '#4a2d14'][i]; rr(ctx, -12 + i * 8, -12 + i * 2, 8, 22, 1.5); ctx.fill(); ctx.fillStyle = '#f3c74e'; ctx.fillRect(-11 + i * 8, -6 + i * 2, 6, 3); } break;
    case 'susu': ctx.fillStyle = '#fff'; rr(ctx, -9, -12, 18, 24, 2); ctx.fill(); ctx.fillStyle = '#2d6cdf'; ctx.fillRect(-9, -12, 18, 8); ctx.fillStyle = '#f2e8d0'; ctx.beginPath(); ctx.arc(0, 4, 5, 0, Math.PI * 2); ctx.fill(); break;
    case 'teh': ctx.fillStyle = '#c62828'; rr(ctx, -12, -9, 24, 18, 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center'; ctx.fillText('TEH', 0, 3); break;
    case 'es': for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(200,240,255,.95)'; rr(ctx, -11 + i * 7, -6 - (i % 2) * 5, 10, 10, 2); ctx.fill(); ctx.strokeStyle = '#8fd3f4'; ctx.lineWidth = 1; ctx.stroke(); } break;
    case 'gas': ctx.fillStyle = '#7cb342'; rr(ctx, -9, -10, 18, 22, 8); ctx.fill(); ctx.fillStyle = '#555'; ctx.fillRect(-3, -15, 6, 6); ctx.fillStyle = '#fff'; ctx.font = 'bold 6px system-ui'; ctx.textAlign = 'center'; ctx.fillText('3kg', 0, 3); break;
    case 'keju': ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.moveTo(-13, 8); ctx.lineTo(13, 8); ctx.lineTo(13, -2); ctx.lineTo(-13, -8); ctx.closePath(); ctx.fill(); ellipse(ctx, -4, 2, 2, 2, '#f0b429'); ellipse(ctx, 5, 4, 1.5, 1.5, '#f0b429'); break;
    case 'kornet': ctx.fillStyle = '#b0bec5'; rr(ctx, -11, -8, 22, 16, 4); ctx.fill(); ctx.fillStyle = '#c62828'; ctx.fillRect(-11, -3, 22, 7); ctx.fillStyle = '#fff'; ctx.font = 'bold 5px system-ui'; ctx.textAlign = 'center'; ctx.fillText('KORNET', 0, 2.5); break;
    case 'jahe': ctx.fillStyle = '#d4a373'; ctx.beginPath(); ctx.ellipse(-3, 0, 9, 5, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, -4, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(5, 5, 4, 3, 0.8, 0, Math.PI * 2); ctx.fill(); break;
    case 'nasi': ctx.fillStyle = '#e8e2d0'; rr(ctx, -12, -6, 24, 16, 4); ctx.fill(); ctx.fillStyle = '#fbfaf5'; ctx.beginPath(); ctx.ellipse(0, -6, 11, 7, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#9e9e9e'; ctx.fillRect(-12, 6, 24, 3); break;
    case 'roti': ctx.fillStyle = '#f3e0b5'; rr(ctx, -11, -11, 22, 22, 6); ctx.fill(); ctx.strokeStyle = '#c8955a'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.fillStyle = '#fbf1d8'; rr(ctx, -7, -6, 14, 13, 3); ctx.fill(); break;
    case 'cokelat': ctx.fillStyle = '#5d3a1a'; rr(ctx, -9, -10, 18, 22, 4); ctx.fill(); ctx.fillStyle = '#f3c74e'; ctx.fillRect(-9, -3, 18, 6); ctx.fillStyle = '#3b2010'; for (let i = 0; i < 5; i++) ctx.fillRect(-7 + i * 3, -13 + (i % 2), 1.5, 3); break;
    case 'buah': { const fr = ['#ff7043', '#66bb6a', '#ffca28', '#ec407a']; for (let i = 0; i < 6; i++) { ctx.fillStyle = fr[i % 4]; rr(ctx, -11 + (i % 3) * 8, -6 + Math.floor(i / 3) * 8, 7, 7, 2); ctx.fill(); } break; }
    case 'sirup': ctx.fillStyle = '#e53935'; rr(ctx, -6, -8, 12, 20, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-6, -1, 12, 5); ctx.fillStyle = '#b71c1c'; ctx.fillRect(-3, -13, 6, 5); break;
    case 'aren': ctx.fillStyle = '#6b3a1a'; rr(ctx, -7, -9, 14, 20, 3); ctx.fill(); ctx.fillStyle = '#f5e6c8'; ctx.fillRect(-7, -2, 14, 5); ctx.fillStyle = '#3e2410'; ctx.fillRect(-3, -14, 6, 5); break;
  }
  ctx.restore();
}

// buat gambar ikon sebagai dataURL untuk elemen HTML
const iconCache = {};
export function iconURL(kind, id, size = 64) {
  const key = kind + ':' + (typeof id === 'object' ? JSON.stringify(id) : id) + ':' + size;
  if (iconCache[key]) return iconCache[key];
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const sc = size / 40;
  if (kind === 'ing') drawIngredient(x, id, size / 2, size / 2, sc);
  else if (kind === 'dish') drawDish(x, id, size / 2, size * 0.62, sc * 0.95, { steam: false });
  else if (kind === 'person') { drawPerson(x, id, size / 2, size * 1.02, size / 80, { pose: 'sit', t: 1, mood: 'happy' }); }
  else if (kind === 'hoki') drawHoki(x, size / 2, size * 0.93, size / 52, 0.6);
  else if (kind === 'cat') drawCat(x, size / 2, size * 0.95, size / 60, 0, true);
  iconCache[key] = c.toDataURL();
  return iconCache[key];
}
