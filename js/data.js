// ============================================================
//  MAMPIR DULU! — DATA & TUNING
//  Semua harga, angka keseimbangan, teks acara, kode rahasia,
//  dan resep ada di file ini. Ubah di sini, tanpa menyentuh logika.
//  Harga mengacu harga warkop/warmindo & pasar Indonesia akhir 2026
//  (lihat README bagian "Sumber harga").
// ============================================================

export const VERSION = '1.2.0';

// ============================================================
//  PENGATURAN UNTUK PEMILIK GAME — isi di sini
// ============================================================
export const CONFIG = {
  // ID pengukuran Google Analytics 4 (berawalan G-). Kosong = pencatatan mati.
  gaId: '',
  // Tautan Google Form untuk tombol "Kasih Masukan". Kosong = tombol disembunyikan.
  feedbackUrl: '',
  // Akun promosi (menu Ikuti Kami, TV di warung, baris akhir hari)
  links: {
    youtube: 'https://www.youtube.com/@kostanggaltua',
    instagram: 'https://www.instagram.com/littlefindsbylia/',
    tiktok: 'https://www.tiktok.com/@littlefindsbyliaa',
  },
  // hari-hari yang menampilkan satu baris ajakan menonton Kos Tanggal Tua di layar akhir hari
  promoDays: [2, 5, 8, 11],
};

export const GOAL = {
  target: 1000000,          // Rp untuk sewa kios di ujung gang
  days: 14,
  startCash: 100000,
  startDate: 24,            // hari 1 = tanggal 24 (tanggal tua), gajian tanggal 1
  monthDays: 31,
};

// Biaya harian tetap (dipotong saat tutup warung)
export const DAILY_COST = {
  sewaTeras: 25000,         // setoran ke ibu kos untuk teras
  listrikAir: 10000,
};

// ---------- Fase satu hari (menit permainan & durasi detik nyata) ----------
// minute: menit sejak 00:00. dur: detik nyata. rate: kedatangan pelanggan /detik (dasar)
export const PHASES = [
  { id: 'pagi',  name: 'Ramai Pagi',  from: 360,  to: 540,  dur: 80,  rate: 0.055, rush: true },
  { id: 'siang', name: 'Siang Sepi',  from: 540,  to: 960,  dur: 55,  rate: 0.022, rush: false },
  { id: 'sore',  name: 'Ramai Sore',  from: 960,  to: 1200, dur: 100, rate: 0.06, rush: true },
  { id: 'malam', name: 'Malam',       from: 1200, to: 1320, dur: 45,  rate: 0.03,  rush: false },
];

// ---------- Bahan baku di pasar subuh ----------
// unit: satuan stok. pack: jumlah per beli. base: harga per pack (Rp).
// vol: gejolak harian (0.05 = ±5%). spoil: hari sampai basi (0 = meleleh hari itu, null = awet)
export const INGREDIENTS = {
  mi:     { name: 'Mi Gurih',          unit: 'bks',    pack: 5,  base: 16500, vol: 0.03, spoil: null, icon: 'mi' },
  telur:  { name: 'Telur Ayam',        unit: 'butir',  pack: 10, base: 21000, vol: 0.06, spoil: null, icon: 'telur' },
  cabai:  { name: 'Cabai Rawit',       unit: 'porsi',  pack: 20, base: 8000,  vol: 0.14, spoil: 4,    icon: 'cabai' },
  tepung: { name: 'Adonan Bakwan',     unit: 'pcs',    pack: 10, base: 6000,  vol: 0.04, spoil: 2,    icon: 'tepung' },
  tempe:  { name: 'Tempe',             unit: 'pcs',    pack: 10, base: 6000,  vol: 0.05, spoil: 2,    icon: 'tempe' },
  pisang: { name: 'Pisang Kepok',      unit: 'pcs',    pack: 12, base: 15000, vol: 0.07, spoil: 3,    icon: 'pisang' },
  minyak: { name: 'Minyak Goreng',     unit: 'gorengan', pack: 35, base: 18800, vol: 0.03, spoil: null, icon: 'minyak' },
  kopi:   { name: 'Kopi Bubuk Saset',  unit: 'gelas',  pack: 10, base: 15000, vol: 0.03, spoil: null, icon: 'kopi' },
  susu:   { name: 'Susu Kental Manis', unit: 'saset',  pack: 6,  base: 9000,  vol: 0.03, spoil: null, icon: 'susu' },
  teh:    { name: 'Teh & Gula',        unit: 'gelas',  pack: 20, base: 9000,  vol: 0.03, spoil: null, icon: 'teh' },
  es:     { name: 'Es Batu',           unit: 'gelas',  pack: 10, base: 5000,  vol: 0.05, spoil: 0,    icon: 'es' },
  gas:    { name: 'Gas LPG 3 kg',      unit: '%',      pack: 100, base: 22000, vol: 0.02, spoil: null, icon: 'gas' },
  // bahan langka: hanya dari langganan (Bu Sri) atau setelah resep terbuka
  keju:   { name: 'Keju Parut',        unit: 'porsi',  pack: 10, base: 12000, vol: 0.05, spoil: null, icon: 'keju',  rare: true },
  kornet: { name: 'Kornet Sapi',       unit: 'porsi',  pack: 6,  base: 18000, vol: 0.05, spoil: null, icon: 'kornet', rare: true },
  jahe:   { name: 'Jahe Merah',        unit: 'porsi',  pack: 10, base: 5000,  vol: 0.08, spoil: null, icon: 'jahe',  rare: true },
  aren:   { name: 'Gula Aren Cair',    unit: 'porsi',  pack: 10, base: 8000,  vol: 0.04, spoil: null, icon: 'aren',  rare: true },
};

// Pemakaian gas (% tabung per detik nyata saat kompor menyala)
export const GAS_USE = { pot: 0.055, wok: 0.05, termos: 0.012 };

// Stok awal (hari 1 sudah dibelikan sedikit oleh ibu kos supaya bisa langsung main)
export const START_INV = { mi: 10, telur: 10, cabai: 20, tepung: 10, tempe: 10, pisang: 0, minyak: 35, kopi: 10, susu: 6, teh: 20, es: 10, gas: 100 };

// ---------- Penggerak harga pasar ----------
// Tiap hari pasar memilih satu "kabar". mult dikalikan ke harga dasar.
export const MARKET_NEWS = [
  { text: 'Musim hujan: panen cabai rusak, cabai rawit naik.', mult: { cabai: 1.35 } },
  { text: 'Jelang Natal & tahun baru: telur diborong, harga naik.', mult: { telur: 1.15 } },
  { text: 'Pasokan tempe lancar dari Pak Min, harga turun.', mult: { tempe: 0.85 } },
  { text: 'Truk pisang dari Sulawesi datang, pisang murah.', mult: { pisang: 0.8 } },
  { text: 'Minyak goreng curah langka, pedagang menaikkan harga.', mult: { minyak: 1.18 } },
  { text: 'Pabrik es dekat pasar mati listrik, es batu mahal.', mult: { es: 1.5 } },
  { text: 'Agen gas sempat kosong, LPG 3 kg naik di pengecer.', mult: { gas: 1.15 } },
  { text: 'Cuaca cerah, panen cabai bagus. Cabai turun.', mult: { cabai: 0.75 } },
  { text: 'Grosir mi lagi diskon dus.', mult: { mi: 0.9 } },
  { text: 'Pasar tenang. Harga relatif stabil.', mult: {} },
];
// kabar yang dipaksa pada hari tertentu (sesuai cerita)
export const MARKET_SCRIPT = { 1: 9, 3: 1, 4: 0, 7: 6, 9: 3, 12: 4 };

// ---------- Langganan pasar: Bu Sri ----------
export const VENDOR = {
  name: 'Bu Sri',
  // diskon menurut poin kesetiaan (poin = Rp belanja / 10.000)
  tiers: [ { pts: 0, disc: 0 }, { pts: 6, disc: 0.05 }, { pts: 15, disc: 0.08 }, { pts: 30, disc: 0.12 } ],
  rareChance: 0.55,           // peluang menawarkan bahan langka tiap pagi (setelah hari 2)
  rareItems: ['keju', 'kornet', 'jahe'],
  lines: [
    'Pagi, Nak! Hari ini sayur seger-seger.',
    'Langganan Ibu harus dapat harga khusus dong.',
    'Hati-hati, katanya nanti sore hujan lho.',
    'Kemarin warungmu rame ya? Ibu dengar dari tetangga.',
    'Belanja yang cukup aja, jangan sampai basi.',
  ],
  rareLines: {
    keju: 'Ibu dapat keju parut sisa hajatan. Mau? Cocok buat gorengan.',
    kornet: 'Ada kornet sapi kaleng, tinggal sedikit. Buat mi enak itu.',
    jahe: 'Jahe merah dari Bogor, wangi banget. Buat kopi pas hujan.',
  },
};

// ---------- Menu ----------
// Harga jual awal (bisa diubah pemain). ref = harga yang dianggap wajar pelanggan.
export const MENU = {
  miGoreng:   { name: 'Mi Goreng',            station: 'mi', price: 8000,  ref: 8000,  min: 4000, max: 20000 },
  miRebus:    { name: 'Mi Rebus',             station: 'mi', price: 8000,  ref: 8000,  min: 4000, max: 20000 },
  miNyemek:   { name: 'Mi Nyemek',            station: 'mi', price: 9000,  ref: 9000,  min: 4000, max: 20000 },
  telur:      { name: 'Tambah Telur',         station: 'mi', price: 3000,  ref: 3000,  min: 1000, max: 8000, addon: true },
  gorengan:   { name: 'Gorengan (per biji)',  station: 'wok', price: 2000, ref: 2000,  min: 500,  max: 6000 },
  kopiHitam:  { name: 'Kopi Hitam',           station: 'bar', price: 4000, ref: 4000,  min: 1500, max: 12000 },
  kopiSusu:   { name: 'Kopi Susu',            station: 'bar', price: 5000, ref: 5000,  min: 2000, max: 12000 },
  esTeh:      { name: 'Es Teh',               station: 'bar', price: 4000, ref: 4000,  min: 1500, max: 12000 },
};

// ---------- Resep rahasia (6) ----------
// how: komposisi yang harus dibuat. find: 'coba' = ditemukan di Dapur Coba, 'kode' = lewat kode.
// combo: bahan yang dipilih di Dapur Coba (urutan bebas).
export const RECIPES = {
  miSetan:   { name: 'Mi Nyemek Setan', station: 'mi',  price: 13000, ref: 13000, find: 'coba',
               combo: ['miNyemek', 'telur', 'cabai', 'cabai'], dish: 'mi:nyemek:t1:c2:k0',
               hint: 'Nyemek yang bikin keringetan. Telurnya jangan lupa.', desc: 'Mi nyemek + telur + cabai dua kali. Pembeli pencari tantangan rela bayar lebih.', needs: [] },
  miKornet:  { name: 'Mi Goreng Kornet Gajian', station: 'mi', price: 15000, ref: 15000, find: 'coba',
               combo: ['miGoreng', 'telur', 'kornet'], dish: 'mi:goreng:t1:c0:k1',
               hint: 'Mi goreng versi orang yang baru gajian. Ada daging kalengnya.', desc: 'Mi goreng + telur + kornet. Laris saat tanggal muda.', needs: ['kornet'] },
  bakwanKeju:{ name: 'Bakwan Keju Lumer', station: 'wok', price: 3500, ref: 3500, find: 'coba',
               combo: ['bakwan', 'keju'], dish: 'gr:bakwanKeju',
               hint: 'Bakwan biasa, tapi dalamnya ada yang meleleh.', desc: 'Adonan bakwan isi keju. Digoreng seperti bakwan biasa.', needs: ['keju'] },
  kopiJahe:  { name: 'Kopi Jahe Gerimis', station: 'bar', price: 6000, ref: 6000, find: 'coba',
               combo: ['kopiHitam', 'jahe'], dish: 'dr:kopiHitam:jahe',
               hint: 'Kopi hitam yang menghangatkan badan waktu hujan.', desc: 'Kopi hitam + jahe merah. Dicari saat hujan.', needs: ['jahe'] },
  kopiAren:  { name: 'Kopi Susu Aren Teras', station: 'bar', price: 8000, ref: 8000, find: 'kode',
               combo: ['kopiSusu', 'aren'], dish: 'dr:kopiSusu:aren',
               hint: 'Kode rahasianya ada di luar game. Cari di media sosial byLia.', desc: 'Kopi susu + gula aren cair. Kesukaan anak kuliahan.', needs: ['aren'] },
  tehTarik:  { name: 'Es Teh Tarik Kos', station: 'bar', price: 6000, ref: 6000, find: 'kode',
               combo: ['esTeh', 'susu'], dish: 'dr:esTeh:susu',
               hint: 'Kode rahasianya ada di luar game. Biasanya muncul tanggal tua.', desc: 'Es teh + susu kental manis, ditarik biar berbusa.', needs: [] },
};

// Kode rahasia. Tambah kode baru di sini; type: 'recipe' | 'cash' | 'item'
export const CODES = {
  MAMPIRDULU: { type: 'recipe', id: 'kopiAren', msg: 'Resep Kopi Susu Aren Teras terbuka! Gula aren kini dijual di pasar.' },
  TANGGALTUA: { type: 'recipe', id: 'tehTarik', msg: 'Resep Es Teh Tarik Kos terbuka!' },
};

// Bahan untuk Dapur Coba
export const LAB_BASES = ['miGoreng', 'miRebus', 'miNyemek', 'bakwan', 'tempe', 'pisang', 'kopiHitam', 'kopiSusu', 'esTeh'];
export const LAB_EXTRAS = ['telur', 'cabai', 'keju', 'kornet', 'jahe', 'susu', 'aren', 'es'];
export const LAB_FAILS = [
  'Rasanya kayak tugas kelompok: semua masuk, nggak ada yang nyambung.',
  'Pak RT (kucing) mencium, lalu pergi. Itu jawaban yang jelas.',
  'Enak sih... kalau lidahnya lagi flu.',
  'Ini bukan resep, ini eksperimen sosial.',
  'Hampir! Eh, nggak juga ding.',
  'Dodo bilang enak. Tapi Dodo bilang semua enak.',
];

// ---------- Tempo per hari (awal pelan, naik bertahap) ----------
// arrival: pengali kedatangan, patience: pengali kesabaran, maxOrders: pesanan aktif maksimum (di luar OjekKu)
export const RAMP = {
  arrival:   [0.62, 0.72, 0.8, 0.86, 0.92, 0.97, 1.0, 1.04, 1.06, 1.08, 1.1, 1.12, 1.14, 1.16],
  patience:  [1.6, 1.45, 1.32, 1.24, 1.18, 1.12, 1.08, 1.05, 1.03, 1.0, 1.0, 1.0, 1.0, 1.0],
  maxOrders: [2, 2, 3, 3, 4, 4, 4, 5, 5, 6, 6, 6, 6, 6],
  ojekMax:   [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
};
export const rampAt = (arr, day) => arr[Math.min(arr.length - 1, Math.max(0, day - 1))];

// ---------- Kematangan dapur (detik nyata) ----------
export const COOK = {
  mi:      { cook: 5.5, done: 9.5, burn: 15 },    // <cook mentah, cook..done pas, >done lembek, >burn gosong (harus dibuang)
  wok:     { cook: 5.0, done: 8.0, burn: 10.5 },
  pour:    2.0,                                    // detik menuang minuman
  warmLoss: 2.6,                                   // % kehangatan gorengan hilang per detik
  warmLossEtalase: 1.6,
  coldAt: 45,                                      // di bawah ini dianggap dingin
};

// ---------- Kapasitas & upgrade ----------
export const START_CAP = { pots: 1, bowls: 2, wok: 3, rack: 6, glasses: 2, seats: 3 };

export const UPGRADES = [
  { id: 'panci2',   name: 'Kompor & Panci Kedua', cost: 65000,  desc: 'Rebus dua mi sekaligus.', eff: { pots: 2, bowls: 3 }, day: 1 },
  { id: 'termos',   name: 'Termos Jumbo & Gelas', cost: 45000,  desc: 'Tiga gelas sekaligus di bar.', eff: { glasses: 3 }, day: 1 },
  { id: 'wajan',    name: 'Wajan Lebar',          cost: 70000,  desc: 'Lima gorengan sekaligus.', eff: { wok: 5 }, day: 2 },
  { id: 'bangku',   name: 'Bangku Panjang Kedua', cost: 85000,  desc: 'Tempat duduk jadi 5. Rombongan mulai mampir.', eff: { seats: 5 }, day: 2 },
  { id: 'etalase',  name: 'Etalase Kaca',         cost: 60000,  desc: 'Gorengan lebih lama hangat. Rak jadi 9.', eff: { rack: 9 }, day: 3 },
  { id: 'terpal',   name: 'Terpal & Lampu Bohlam', cost: 90000, desc: 'Hujan tak mengusir pembeli. Malam lebih ramai.', eff: {}, day: 3 },
  { id: 'helper',   name: 'Rekrut Ucup (Pembantu)', cost: 30000, desc: 'Ucup membantu saat ramai: angkat gorengan & antar pesanan. Gaji Rp30.000/hari.', eff: {}, day: 4, wage: 30000 },
  { id: 'colokan',  name: 'Colokan & WiFi',       cost: 100000, desc: 'Anak kuliahan & gamer mampir sampai malam.', eff: {}, day: 4 },
  { id: 'cooler',   name: 'Cooler Box Es',        cost: 75000,  desc: 'Es batu sisa tidak meleleh semua.', eff: {}, day: 4 },
  { id: 'papan',    name: 'Cat Baru & Papan Nama', cost: 120000, desc: 'Warung kelihatan dari ujung gang. Pekerja kantoran mampir.', eff: {}, day: 5 },
  { id: 'speaker',  name: 'Radio Dangdut',        cost: 55000,  desc: 'Pembeli lebih sabar menunggu.', eff: {}, day: 5 },
  { id: 'bangku3',  name: 'Meja Lesehan',         cost: 110000, desc: 'Tempat duduk jadi 6.', eff: { seats: 6 }, day: 7, req: 'bangku' },
];

// ---------- Pelanggan ----------
// tipe pelanggan: bobot dasar & selera
export const CUSTOMER_TYPES = {
  ojol:      { name: 'Driver Ojol',     w: 1.2, patience: 30, spend: 1.0, prefs: { mi: 1.2, wok: 1.0, bar: 1.2 }, outfit: 'ojol' },
  pelajar:   { name: 'Pelajar',         w: 1.0, patience: 26, spend: 0.75, prefs: { mi: 1.1, wok: 1.3, bar: 1.0 }, outfit: 'pelajar' },
  mahasiswa: { name: 'Anak Kos',        w: 1.3, patience: 32, spend: 0.85, prefs: { mi: 1.4, wok: 0.9, bar: 1.1 }, outfit: 'mahasiswa' },
  pekerja:   { name: 'Pekerja Shift',   w: 1.0, patience: 28, spend: 1.1, prefs: { mi: 1.2, wok: 1.0, bar: 1.3 }, outfit: 'pekerja' },
  ibu:       { name: 'Ibu Kompleks',    w: 0.8, patience: 34, spend: 1.0, prefs: { mi: 0.6, wok: 1.8, bar: 0.9 }, outfit: 'ibu' },
  kantoran:  { name: 'Orang Kantoran',  w: 0.0, patience: 24, spend: 1.35, prefs: { mi: 1.0, wok: 0.8, bar: 1.5 }, outfit: 'kantoran', needs: 'papan' },
  gamer:     { name: 'Gamer Kos',       w: 0.0, patience: 36, spend: 0.9, prefs: { mi: 1.3, wok: 0.7, bar: 1.4 }, outfit: 'mahasiswa', needs: 'colokan' },
};

// Pelanggan tetap bernama
export const REGULARS = [
  { id: 'bayu',  name: 'Mas Bayu',   type: 'ojol',      fav: ['mi:goreng:t1:c1:k0', 'dr:esTeh'],      line: 'Yang biasa ya, Bos!' },
  { id: 'sinta', name: 'Mbak Sinta', type: 'pekerja',   fav: ['dr:kopiSusu', 'gr:pisang', 'gr:pisang'], line: 'Pulang shift, butuh yang manis.' },
  { id: 'rara',  name: 'Kak Rara',   type: 'mahasiswa', fav: ['mi:nyemek:t1:c0:k0', 'dr:esTeh'],     line: 'Deadline skripsi, aku butuh nyemek.' },
  { id: 'darto', name: 'Pak Darto',  type: 'pekerja',   fav: ['dr:kopiHitam', 'gr:tempe', 'gr:bakwan'], line: 'Kopi hitam, jangan manis-manis.' },
  { id: 'nining',name: 'Bu Nining',  type: 'ibu',       fav: ['gr:bakwan', 'gr:bakwan', 'gr:tempe', 'gr:pisang'], line: 'Bungkus ya, buat anak-anak.' },
];

// Tokoh Kos Tanggal Tua (sesekali muncul)
export const KTT = {
  dodo:    { name: 'Dodo',      fav: ['mi:goreng:t1:c0:k0', 'dr:esTeh'], line: 'Mi goreng telur, Bang. Bayarnya... eh bayar kok!', trait: 'hemat' },
  tata:    { name: 'Tata',      fav: ['dr:kopiSusu', 'gr:pisang'],       line: 'Kopi susu satu ya. Aku lagi ngerjain laporan.', trait: 'rapi' },
  butagih: { name: 'Bu Tagih',  fav: ['mi:rebus:t1:c0:k0', 'dr:kopiSusu', 'gr:bakwan'], line: 'Catat dulu ya, Nak. Ibu kan tetangga.', trait: 'ngutang' },
  pakirit: { name: 'Pak Irit',  fav: ['dr:kopiHitam', 'gr:tempe'],       line: 'Kopi hitam. Gorengannya dua ribu tiga, boleh?', trait: 'nawar' },
  pakrt:   { name: 'Pak RT',    fav: [],                                 line: 'Meong.', trait: 'kucing' },
};
export const KTT_CHANCE = 0.06;   // peluang per kedatangan setelah hari 2 (maks 1 tokoh per hari, kecuali Pak RT)

// ---------- Permintaan ----------
export const DEMAND = {
  priceK: 3.0,                    // kepekaan harga (semakin besar semakin sensitif)
  cheapBoost: 0.25,               // harga murah menaikkan keramaian (maks)
  popStart: 22,
  popMin: 5, popMax: 100,
  arrivalPop: (pop) => 0.5 + pop / 120,
  queueMax: 2,
  tanggalTua: { spend: 0.85, utang: 0.12, arrival: 0.95 },
  tanggalMuda: { spend: 1.15, utang: 0.03, arrival: 1.15 },
  gajianBoost: 1.35,              // hari gajian (tanggal 1)
  eatTime: [3.5, 6],
  tipFast: 0.15,                  // tip kalau dilayani cepat
  comboWindow: 7,                 // detik antar pelanggan selesai untuk combo
  comboStep: 0.05, comboMax: 0.5,
};

// ---------- Cuaca ----------
export const WEATHER = {
  cerah:      { name: 'Cerah',       arrival: 1.0,  bar: { esTeh: 1.2, kopiHitam: 1.0 }, wok: 1.0, mi: 1.0 },
  panas:      { name: 'Panas Terik', arrival: 0.95, bar: { esTeh: 1.8, kopiHitam: 0.7, kopiSusu: 0.9 }, wok: 0.8, mi: 0.85 },
  mendung:    { name: 'Mendung',     arrival: 1.0,  bar: { esTeh: 1.0, kopiHitam: 1.2 }, wok: 1.15, mi: 1.1 },
  hujan:      { name: 'Hujan',       arrival: 0.85, bar: { esTeh: 0.5, kopiHitam: 1.6, kopiSusu: 1.3 }, wok: 1.6, mi: 1.4 },
  hujanDeras: { name: 'Hujan Deras', arrival: 0.65, bar: { esTeh: 0.3, kopiHitam: 1.8, kopiSusu: 1.4 }, wok: 1.8, mi: 1.6 },
};
// cuaca per hari (cerita) — sisanya acak
export const WEATHER_SCRIPT = { 1: 'cerah', 2: 'panas', 4: 'hujanDeras', 6: 'mendung', 11: 'hujan' };
export const WEATHER_RANDOM = [['cerah', 3], ['panas', 2], ['mendung', 2], ['hujan', 2], ['hujanDeras', 0.7]];

// ---------- Acara harian ----------
export const EVENTS = {
  matiLampu: { name: 'Mati Lampu', desc: 'PLN padam dari jam 6 sore. Malam gelap, pembeli berkurang. Kopi tetap jalan pakai termos.', arrival: { sore: 0.85, malam: 0.45 } },
  razia:     { name: 'Razia Parkir Liar', desc: 'Ada razia parkir di mulut gang pagi ini. Ojol takut berhenti.', arrival: { pagi: 0.7 }, typeMult: { ojol: 0.3 } },
  viral:     { name: 'Ulasanmu Viral!', desc: 'Ulasan bintang 5 dari pelanggan OjekKu ramai dibagikan. Pesanan online membanjir!', ojek: 3.0, arrival: { all: 1.3 } },
  kerjaBakti:{ name: 'Kerja Bakti RT', desc: 'Warga kerja bakti pagi. Habis itu semua lapar.', arrival: { siang: 2.0 } },
  bola:      { name: 'Nobar Bola', desc: 'Ada pertandingan malam ini. Warga nongkrong sampai larut.', arrival: { malam: 2.2 } },
  kritikus:  { name: 'Tamu Misterius', desc: 'Kabarnya ada pengulas makanan keliling gang hari ini. Layani semua dengan baik!', mystery: true },
};
// acara terjadwal (cerita). key = hari
export const EVENT_SCRIPT = { 3: 'kerjaBakti', 6: 'matiLampu', 7: 'razia', 9: 'viral', 12: 'bola', 13: 'kritikus' };
export const EVENT_RANDOM_CHANCE = 0.25;  // hari tanpa jadwal: peluang acara acak (matiLampu, razia, bola, kerjaBakti)

// ---------- OjekKu ----------
export const OJEK = {
  unlockDay: 2,
  commission: 0.2,
  baseRate: 0.012,                // pesanan/detik pada rating 4.0 & keramaian 30
  acceptTime: 14,                 // detik untuk menerima
  deadline: 55,                   // detik setelah diterima
  startRating: 4.2,
  reviews: {
    5: ['Mantap! Mi-nya masih panas pas nyampe.', 'Cepet banget, drivernya sampai kaget.', 'Gorengannya kriuk, kayak masih di wajan.', 'Kopinya bikin lupa skripsi. Bintang lima.'],
    4: ['Enak, cuma agak lama dikit.', 'Oke lah, porsi anak kos.', 'Rasa juara, kemasan biasa aja.'],
    3: ['Lumayan, tapi kuahnya udah suam-suam kuku.', 'Biasa aja. Kayak hubungan tanpa kepastian.'],
    2: ['Gorengannya dingin kayak sikap mantan.', 'Mi-nya lembek, kayak tekadku diet.', 'Nunggunya lama, aku sempat ganti status.'],
    1: ['Pesananku sampai saat aku sudah ikhlas.', 'Driver nunggu lama banget, sampai jadi saudara sama yang jual.', 'Dingin. Semuanya dingin. Termasuk hatiku.'],
  },
};

// ---------- Pesanan borongan ----------
export const BORONGAN = [
  { id: 'rapatRT', day: 5, notice: 4, name: 'Konsumsi Rapat RT', from: 'Bu RT',
    items: { 'dr:kopiHitam': 6, 'dr:kopiSusu': 4, 'gr:any': 14 }, open: 540, due: 1140, pay: 110000,
    desc: 'Rapat warga jam 7 malam. Butuh 10 kopi (6 hitam, 4 susu) dan 14 gorengan bebas.' },
  { id: 'futsal', day: 10, notice: 9, name: 'Rombongan Futsal', from: 'Bang Jefri',
    items: { 'dr:esTeh': 8, 'mi:goreng:t1:c0:k0': 6 }, open: 540, due: 1260, pay: 135000,
    desc: 'Habis futsal jam 9 malam. Butuh 8 es teh dan 6 mi goreng telur.' },
];

// ---------- Misi harian ----------
export const MISSIONS = [
  { id: 'serveMi',    text: 'Sajikan {n} porsi mi',             n: [6, 10],  reward: 8000 },
  { id: 'serveWok',   text: 'Jual {n} gorengan hangat',         n: [10, 18], reward: 8000 },
  { id: 'serveBar',   text: 'Sajikan {n} minuman',              n: [8, 14],  reward: 7000 },
  { id: 'combo',      text: 'Raih combo x{n}',                  n: [3, 5],   reward: 10000 },
  { id: 'noLeave',    text: 'Tak ada pembeli kabur saat ramai sore', n: [1, 1], reward: 12000 },
  { id: 'fastServe',  text: 'Layani {n} pembeli dengan cepat',  n: [5, 9],   reward: 9000 },
  { id: 'ojek5',      text: 'Dapat {n} bintang 5 di OjekKu',    n: [2, 3],   reward: 10000, minDay: 2 },
  { id: 'profit',     text: 'Untung kotor Rp{n} hari ini',      n: [60000, 110000], reward: 10000, money: true },
  { id: 'noWaste',    text: 'Tak ada gorengan gosong',          n: [1, 1],   reward: 7000 },
];

// ---------- Teaser akhir hari (bikin penasaran) ----------
export const TEASERS = {
  1: 'Besok OjekKu menawarkan kemitraan. Pesanan online mulai masuk!',
  2: 'Kata Bu Sri, besok ada kerja bakti. Siang bisa ramai mendadak.',
  3: 'Langit gelap di ufuk. Besok kabarnya hujan deras seharian.',
  4: 'Bu RT menitip pesan: besok rapat warga, beliau mau pesan konsumsi.',
  5: 'Kabel di tiang listrik berderak. Besok malam bisa mati lampu.',
  6: 'Ada kabar razia di mulut gang besok pagi. Siapkan rencana.',
  7: 'Besok tanggal 1. Semua orang gajian. Siapkan stok lebih banyak!',
  8: 'Ada yang menulis ulasan panjang tentang warungmu. Besok bisa viral...',
  9: 'Bang Jefri dari tim futsal mau pesan banyak besok malam.',
  10: 'Pak RT (si kucing oranye) terlihat mengintai rak gorengan.',
  11: 'Besok malam ada nobar bola di gang. Siapkan kopi dan mi rebus.',
  12: 'Ada tamu misterius yang suka menilai warung. Besok dia keliling.',
  13: 'Hari terakhir! Kios di ujung gang menunggu keputusanmu.',
};

// ---------- Gelar untuk kartu bagikan ----------
export const TITLES = [
  { min: 1000000, name: 'Juragan Kios Gang' },
  { min: 700000,  name: 'Raja Teras Kos' },
  { min: 450000,  name: 'Pejuang Tanggal Tua' },
  { min: 200000,  name: 'Peracik Mi Pemula' },
  { min: -1e9,    name: 'Anak Magang Warkop' },
];

// ---------- Iklan berhadiah: SENGAJA DIMATIKAN ----------
// Tempat yang sudah disiapkan jika kelak ingin dinyalakan.
export const ADS = { enabled: false, slots: ['bonusTutupWarung', 'diskonPasar'] };

// ---------- Titipan harian (kembali di hari kalender baru) ----------
export const DAILY_GIFT = { enabled: true, items: { es: 10, cabai: 10 }, text: 'Bu Sri menitipkan es batu & cabai untukmu. Makasih sudah mampir lagi!' };
