// ============================================================
//  MAMPIR DULU! — DATA & TUNING
//  Semua harga, angka keseimbangan, teks acara, kode rahasia,
//  dan resep ada di file ini. Ubah di sini, tanpa menyentuh logika.
//  Harga mengacu harga warkop/warmindo & pasar Indonesia akhir 2026
//  (lihat README bagian "Sumber harga").
// ============================================================

export const VERSION = '1.6.2';

// ============================================================
//  PENGATURAN UNTUK PEMILIK GAME — isi di sini
// ============================================================
export const CONFIG = {
  // ID pengukuran Google Analytics 4 (berawalan G-). Kosong = pencatatan mati.
  gaId: 'G-DP83X2XSVW',
  // Akun promosi (menu Ikuti Kami, TV di warung, baris akhir hari)
  links: {
    laman: 'https://littlefindsbylia.my.id/?utm_source=mampir_dulu&utm_medium=game',
    youtube: 'https://www.youtube.com/@kostanggaltua',
    instagram: 'https://www.instagram.com/littlefindsbylia/',
    tiktok: 'https://www.tiktok.com/@littlefindsbyliaa',
    // membuka DM langsung (bentuknya ig.me/m/NAMA_AKUN). Kosong = memakai tautan profil Instagram di atas
    dm: 'https://ig.me/m/littlefindsbylia',
  },
  // tombol "Traktir Pak RT" (Trakteer) di layar akhir babak, akhir Tantangan Harian, dan Ikuti Kami. Kosong = tidak tampil
  traktir: 'https://trakteer.id/littlefindsbylia',
  // hari-hari yang menampilkan satu baris ajakan menonton Kos Tanggal Tua di layar akhir hari
  promoDays: [2, 5, 8, 11],
  // alamat game (dipakai di kartu bagikan & tautan Tantang Teman)
  siteUrl: 'https://warkop.littlefindsbylia.my.id',
};

// ---------- Tantangan Harian (sama untuk semua pemain pada tanggal yang sama, zona Asia/Makassar) ----------
// Satu hari warung dengan kondisi tetap. Skor = untung hari itu.
export const CHALLENGE_BASE = {
  day: 9, saldo: 300000, pop: 45, upgrades: ['panci2', 'termos', 'wajan', 'bangku'],
  inv: { mi: 25, telur: 20, cabai: 20, tepung: 20, tempe: 15, pisang: 12, minyak: 60, kopi: 20, susu: 12, teh: 25, es: 25, gas: 150 },
};
export const CHALLENGES = [
  { id: 'hujan',   title: 'Hujan Seharian',        weather: 'hujanDeras', event: null,        desc: 'Hujan deras dari pagi. Pembeli sedikit, tapi gorengan, kopi & mi panas laris. Pesanan online membanjir.' },
  { id: 'panas',   title: 'Panas Terik',           weather: 'panas',      event: null,        desc: 'Matahari menyengat. Es teh jadi rebutan, yang panas-panas kurang diminati.' },
  { id: 'viral',   title: 'Banjir Pesanan Online', weather: 'cerah',      event: 'viral',     desc: 'Warungmu sedang viral. Pesanan OjekKu datang terus. Jangan sampai driver menunggu!' },
  { id: 'nobar',   title: 'Malam Nobar',           weather: 'mendung',    event: 'bola',      desc: 'Ada nobar bola. Malam warung penuh sampai larut. Siapkan kopi dan mi rebus.' },
  { id: 'gelap',   title: 'Mati Lampu',            weather: 'cerah',      event: 'matiLampu', desc: 'Listrik padam dari jam 6 sore. Kejar untung selagi terang!' },
  { id: 'kritik',  title: 'Tamu Misterius',        weather: 'cerah',      event: 'kritikus',  desc: 'Pengulas makanan keliling hari ini. Layani semua dengan cepat dan rapi.' },
  { id: 'bakti',   title: 'Habis Kerja Bakti',     weather: 'cerah',      event: 'kerjaBakti',desc: 'Warga selesai kerja bakti. Siang mendadak ramai dan semua lapar.' },
];

// ---------- Pelanggan tamu (mis. nama dari komentar IG) ----------
// Tambah satu baris per tamu. name: nama yang tampil. from: akun asal (hanya catatan, tidak ditampilkan).
// type: ojol | pelajar | mahasiswa | pekerja | ibu | kantoran. fav: pesanan (kunci menu, lihat README). line: kalimat saat datang.
// Contoh (hapus tanda // untuk mengaktifkan):
// { id: 'tamu1', name: 'Kak Nadia', from: '@akun_ig', type: 'mahasiswa', fav: ['mi:nyemek:t1:c1:k0', 'dr:esTeh'], line: 'Nyemek pedas, es tehnya jumbo ya!' },
export const GUESTS = [
];
export const GUEST_CHANCE = 0.06;   // peluang per kedatangan (tiap tamu paling banyak sekali sehari)

// ---------- Rahasia Pak RT ----------
export const CATNAP = { chance: 0.45, dur: 45, taps: 5, code: 'MEONGRT' };

export const GOAL = {
  target: 1000000,          // Rp untuk sewa kios di ujung gang
  days: 14,
  startCash: 100000,
  startDate: 24,            // hari 1 = tanggal 24 (tanggal tua), gajian tanggal 1
  monthDays: 31,
};

// ---------- Babak cerita ----------
// target: saldo yang harus dicapai. days: batas hari. start: tanggal hari 1. cost: biaya tetap harian.
export const BABAKS = {
  1: { name: 'Teras Kos', place: 'teras kos', target: 1000000, days: 14, start: { d: 24, m: 12 },
       cost: { sewa: 25000, listrik: 10000 }, costLabel: 'Setoran teras & listrik', goalText: 'sewa kios di ujung gang', goalShort: 'Kios' },
  2: { name: 'Kios Depan Gang', place: 'kios depan gang', target: 2200000, days: 14, start: { d: 8, m: 1 },
       cost: { sewa: 50000, listrik: 15000 }, costLabel: 'Sewa kios & listrik', goalText: 'membuka warkop 24 jam', goalShort: 'Buka 24 Jam',
       kioskCost: 1000000,          // dipotong dari saldo akhir Babak 1 (uang sewa kios)
       startBonus: 100000,          // amplop selamatan pembukaan dari warga & langganan
       seats: 8,                    // 4 kursi konter + 2 meja bundar x 2 kursi
       startInv: { nasi: 10, roti: 8, cokelat: 12, buah: 8, sirup: 15, keju: 6 } },
  3: { name: 'Buka 24 Jam', place: 'warkop 24 jam', target: 4500000, days: 14, start: { d: 22, m: 1 },
       cost: { sewa: 60000, listrik: 35000 }, costLabel: 'Sewa, listrik & izin malam', goalText: 'modal cabang kedua', goalShort: 'Cabang Kedua',
       kioskCost: 1800000,          // izin buka malam, lampu, dan perbaikan kios (dipotong dari saldo akhir Babak 2)
       startBonus: 250000,          // patungan warga & langganan untuk malam pertama
       seats: 8,
       startInv: { nasi: 12, roti: 8, cokelat: 6, buah: 6, sirup: 8, keju: 4, kopi: 10, kornet: 4, jahe: 5 } },
};
// babak berikutnya yang belum dibuat (ditampilkan "segera")
export const NEXT_BABAK = { 4: { name: 'Cabang Kedua', desc: 'Satu warkop sudah jalan sendiri. Bagaimana kalau dua?' } };

// target untung harian untuk satu bintang (bintang lain: tak ada yang kabur, semua misi beres)
export const STARS = { 1: { profit: 60000 }, 2: { profit: 190000 }, 3: { profit: 330000 } };

// Biaya harian tetap Babak 1 (lihat BABAKS untuk babak lain)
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
// Babak 3: warkop buka 24 jam. Menit lewat 1440 = sudah masuk dini hari (1740 = jam 5 pagi).
export const PHASES3 = [
  { id: 'pagi',  name: 'Ramai Pagi',    from: 360,  to: 540,  dur: 58, rate: 0.055, rush: true },
  { id: 'siang', name: 'Siang Sepi',    from: 540,  to: 960,  dur: 38, rate: 0.022, rush: false },
  { id: 'sore',  name: 'Ramai Sore',    from: 960,  to: 1200, dur: 80, rate: 0.06,  rush: true },
  { id: 'malam', name: 'Malam',         from: 1200, to: 1320, dur: 38, rate: 0.036, rush: false },
  { id: 'larut', name: 'Larut Malam',   from: 1320, to: 1560, dur: 70, rate: 0.05,  rush: false, gap: 16 },
  { id: 'subuh', name: 'Jelang Subuh',  from: 1560, to: 1740, dur: 44, rate: 0.036, rush: false, gap: 20 },
];
export const isLarut = (id) => id === 'larut' || id === 'subuh';

// ---------- Pegawai bergiliran (Babak 3) ----------
// Tiap pegawai dijadwalkan per shift. Bekerja mengurangi tenaga, libur memulihkannya. Tenaga di bawah "lelah" = bekerja lambat.
export const SHIFTS = [
  { id: 'siang', name: 'Siang', jam: '06-16', phases: ['pagi', 'siang'] },
  { id: 'sore',  name: 'Sore',  jam: '16-22', phases: ['sore', 'malam'] },
  { id: 'larut', name: 'Larut', jam: '22-05', phases: ['larut', 'subuh'] },
];
export const STAFF = {
  helper: { name: 'Ucup',      job: 'angkat gorengan & antar pesanan', wage: 14000, def: [1, 1, 0], utama: 1, look: { seed: 5, outfit: 'mahasiswa', female: false, skin: 2, face: 0, hair: 'cepak', hairCol: 0, clothCol: 3 } },
  sari:   { name: 'Sari',      job: 'minuman & es campur',             wage: 18000, def: [1, 1, 0], utama: 0, look: { seed: 12, outfit: 'cardigan', female: true, skin: 1, face: 1, hair: 'kerudung', kerudungCol: 1, clothCol: 2 } },
  jali:   { name: 'Bang Jali', job: 'rebus mi & nasi telur',           wage: 18000, def: [0, 0, 1], utama: 2, look: { seed: 31, outfit: 'kaos', female: false, skin: 3, face: 2, hair: 'topi', hairCol: 0, clothCol: 6, mustache: true } },
};
export const TENAGA = { mulai: 100, kerja: [22, 26, 34], istirahat: 26, lelah: 35, lambat: 2 };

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
  // bahan Babak 2 (kios): dijual di pasar mulai Babak 2
  nasi:    { name: 'Nasi (Beras)',      unit: 'porsi', pack: 10, base: 13000, vol: 0.03, spoil: null, icon: 'nasi',    babak: 2 },
  roti:    { name: 'Roti Tawar',        unit: 'porsi', pack: 8,  base: 16000, vol: 0.03, spoil: 3,    icon: 'roti',    babak: 2 },
  cokelat: { name: 'Meses & Selai Cokelat', unit: 'porsi', pack: 12, base: 14000, vol: 0.04, spoil: null, icon: 'cokelat', babak: 2 },
  buah:    { name: 'Buah Campur',       unit: 'porsi', pack: 8,  base: 18000, vol: 0.08, spoil: 2,    icon: 'buah',    babak: 2 },
  sirup:   { name: 'Sirup Merah',       unit: 'porsi', pack: 15, base: 14000, vol: 0.03, spoil: null, icon: 'sirup',   babak: 2 },
};

// Pemakaian gas (% tabung per detik nyata saat kompor menyala)
export const GAS_USE = { pot: 0.055, wok: 0.05, termos: 0.012, teflon: 0.04, grill: 0.035 };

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
  // menu kios (Babak 2)
  nasiTelur:  { name: 'Nasi Telur',           station: 'nt', price: 10000, ref: 10000, min: 4000, max: 25000, babak: 2 },
  rotiCoklat: { name: 'Roti Bakar Cokelat',   station: 'rb', price: 10000, ref: 10000, min: 4000, max: 25000, babak: 2 },
  rotiKeju:   { name: 'Roti Bakar Keju',      station: 'rb', price: 12000, ref: 12000, min: 4000, max: 28000, babak: 2 },
  esCampur:   { name: 'Es Campur',            station: 'ec', price: 10000, ref: 10000, min: 4000, max: 25000, babak: 2 },
};

// ---------- Resep rahasia ----------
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
  // resep rahasia Babak 2
  rotiDuo:   { name: 'Roti Bakar Kembar Gajian', station: 'rb', price: 16000, ref: 16000, find: 'coba', babak: 2,
               combo: ['rotiBakar', 'cokelat', 'keju'], dish: 'rb:ck',
               hint: 'Roti bakar untuk orang yang tidak bisa memilih topping.', desc: 'Roti bakar cokelat sekaligus keju. Beri topping cokelat, lalu keju.', needs: ['keju'] },
  esSenja:   { name: 'Es Campur Senja', station: 'ec', price: 13000, ref: 13000, find: 'coba', babak: 2,
               combo: ['esCampur', 'susu'], dish: 'ec:susu',
               hint: 'Es campur yang lebih lembut. Kalengnya biasa ada di kopi susu.', desc: 'Es campur + siraman susu kental manis. Pakai tombol Susu setelah sirup.', needs: [] },
  // resep rahasia Babak 3 (pembeli larut malam)
  nasiKornet:{ name: 'Nasi Telur Kornet Ronda', station: 'nt', price: 17000, ref: 17000, find: 'coba', babak: 3,
               combo: ['nasiTelur', 'kornet'], dish: 'nt:c0:k1',
               hint: 'Bekal orang ronda: nasi telur, ditambah daging kalengan.', desc: 'Nasi telur + kornet. Pakai tombol Kornet setelah telur diangkat ke piring.', needs: ['kornet'] },
  kopiSubuh: { name: 'Kopi Susu Jahe Subuh', station: 'bar', price: 9000, ref: 9000, find: 'coba', babak: 3,
               combo: ['kopiSusu', 'jahe'], dish: 'dr:kopiSusu:jahe',
               hint: 'Kopi yang manis, tapi hangatnya sampai ke tenggorokan.', desc: 'Kopi susu + jahe merah. Dicari sopir truk dan perawat jaga malam.', needs: ['jahe'] },
};

// Kode rahasia. Tambah kode baru di sini; type: 'recipe' | 'cash' | 'item'
export const CODES = {
  MAMPIRDULU: { type: 'recipe', id: 'kopiAren', msg: 'Resep Kopi Susu Aren Teras terbuka! Gula aren kini dijual di pasar.' },
  TANGGALTUA: { type: 'recipe', id: 'tehTarik', msg: 'Resep Es Teh Tarik Kos terbuka!' },
  MEONGRT:    { type: 'cash', amount: 20000, msg: 'Pak RT menyelipkan Rp20.000 dari bawah bantalnya. Rahasia ya!' },
  // hadiah silang: didapat dari menamatkan "Bertahan Sampai Gajian" (kosTanggalTua)
  ANAKKOSLOLOS: { type: 'cash', amount: 20000, msg: 'Kamu sudah terbukti tahan sampai gajian. Modal warung Rp20.000 masuk!' },
  // kode Short Kos Tanggal Tua yang sama dengan di "Bertahan Sampai Gajian"
  // tayang: true = Short-nya sudah ada, jadi Buku Koleksi menampilkan slot kosongnya. Tanpa itu, tamunya baru muncul di buku setelah kodenya dipakai.
  AMPLOP:     { type: 'tamu', tayang: true, warga: 'Bu Tagih',      tamu: 'Kopi susu satu. Amplopnya jangan dibuka dulu ya, Nak.' },
  PARKIR:     { type: 'tamu', tayang: true, warga: 'Pak Parkir',    tamu: 'Kopi hitam, Bang. Parkirnya dua ribu, eh, kebiasaan.' },
  RAMAI:      { type: 'tamu', warga: 'Bang Konter',   tamu: 'Konter tutup, jadi saya ngopi. Sabtu ini ramai sekali.' },
  KERUPUK:    { type: 'tamu', warga: 'Mbah Kapan',    tamu: 'Teh saja. Kerupuknya Mbah bawa sendiri.' },
  SENTER:     { type: 'tamu', warga: 'Pak Hansip',    tamu: 'Kopi hitam buat ronda. Senter saya nyalakan ya.' },
  PUTARBALIK: { type: 'tamu', warga: 'Si Lawan Arah', tamu: 'Saya nggak salah jalan. Warungnya yang pindah.' },
  GAJIAN:     { type: 'tamu', tayang: true, warga: 'Bendahara Kos', tamu: 'Kopi satu, notanya dua. Buat laporan kas.' },
};
// Kode Short membawa tokohnya sebagai tamu warung: modal kecil saat kode dipakai, lalu tip saat tamunya selesai dilayani.
// Sesudah batas, modalnya mengecil supaya pemain yang mengumpulkan banyak kode tidak menamatkan babak dari kode saja.
export const KODE_TAMU = { modal: 10000, batas: 5, modalKecil: 2000, tip: 5000, peluang: 0.3 };
export const KODE_SILANG = { game: 'Bertahan Sampai Gajian', kode: 'JURAGANTERAS', url: 'https://kos.littlefindsbylia.my.id/' };

// Bahan untuk Dapur Coba
export const LAB_BASES = ['miGoreng', 'miRebus', 'miNyemek', 'bakwan', 'tempe', 'pisang', 'kopiHitam', 'kopiSusu', 'esTeh', 'nasiTelur', 'rotiBakar', 'esCampur'];
export const LAB_BASES_B2 = ['nasiTelur', 'rotiBakar', 'esCampur'];   // muncul mulai Babak 2
export const LAB_EXTRAS = ['telur', 'cabai', 'keju', 'kornet', 'jahe', 'susu', 'aren', 'es', 'cokelat'];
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
// tempo Babak 2: kios lebih ramai sejak awal
export const RAMP2 = {
  arrival:   [0.82, 0.86, 0.9, 0.94, 0.97, 1.0, 1.02, 1.04, 1.06, 1.08, 1.1, 1.12, 1.14, 1.16],
  patience:  [1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.12, 1.1, 1.08, 1.06, 1.05, 1.05, 1.05, 1.05],
  maxOrders: [3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 6, 6, 6],
  ojekMax:   [2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3],
};
// tempo Babak 3: ramai sejak pagi, dan malamnya tidak pernah benar-benar sepi
export const RAMP3 = {
  arrival:   [0.9, 0.94, 0.98, 1.0, 1.03, 1.06, 1.08, 1.1, 1.12, 1.14, 1.16, 1.18, 1.2, 1.22],
  patience:  [1.35, 1.32, 1.28, 1.25, 1.22, 1.18, 1.16, 1.14, 1.12, 1.1, 1.1, 1.08, 1.08, 1.08],
  maxOrders: [4, 4, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 7],
  ojekMax:   [2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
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
  teflon:  { cook: 4.5, done: 8.0, burn: 11.5 },   // telur dadar untuk nasi telur
  grill:   { side: 4.0, late: 6.5, burn: 9.5 },    // roti bakar: tiap sisi; balik sebelum gosong
  serut:   2.6,                                    // detik menyerut es untuk es campur
};

// ---------- Kapasitas & upgrade ----------
export const START_CAP = { pots: 1, bowls: 2, wok: 3, rack: 6, glasses: 2, seats: 3, teflon: 1, plates: 2, grill: 2, ec: 2 };
// kapasitas dapur kios yang mulai dipakai di Babak 2
export const KIOS_CAP = ['teflon', 'plates', 'grill', 'ec'];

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
  // ----- upgrade kios (Babak 2) -----
  { id: 'teflon2',  name: 'Teflon Kedua',          cost: 120000, desc: 'Dua telur dadar sekaligus, piring jadi 3.', eff: { teflon: 2, plates: 3 }, day: 1, babak: 2 },
  { id: 'sari',     name: 'Rekrut Sari (Barista)',  cost: 60000,  desc: 'Sari membuat minuman & es campur yang dipesan lalu mengantarnya, sepanjang hari. Gaji Rp40.000/hari.', eff: {}, day: 2, babak: 2, wage: 40000 },
  { id: 'grill3',   name: 'Panggangan Lebar',      cost: 140000, desc: 'Tiga roti dipanggang sekaligus.', eff: { grill: 3 }, day: 2, babak: 2 },
  { id: 'kulkas',   name: 'Kulkas Minuman',        cost: 200000, desc: 'Es batu tidak meleleh, buah campur awet sehari lebih, mangkuk es campur jadi 3.', eff: { ec: 3 }, day: 3, babak: 2 },
  { id: 'neon',     name: 'Papan Neon Kios',       cost: 260000, desc: 'Kios terlihat dari jalan raya. Pembeli & pesanan online naik.', eff: {}, day: 4, babak: 2 },
  { id: 'tvKios',   name: 'TV Nobar',              cost: 180000, desc: 'Malam lebih ramai, apalagi saat ada bola.', eff: {}, day: 5, babak: 2 },
  // ----- upgrade warkop 24 jam (Babak 3) -----
  { id: 'jali',      name: 'Rekrut Bang Jali (Koki Malam)', cost: 80000, desc: 'Merebus mi dan membuat nasi telur yang dipesan. Kamu atau Ucup tinggal menyajikan. Gaji Rp18.000 per shift.', eff: {}, day: 1, babak: 3 },
  { id: 'mesinKopi', name: 'Mesin Kopi',           cost: 240000, desc: 'Minuman jadi dua kali lebih cepat.', eff: {}, day: 2, babak: 3 },
  { id: 'cctv',      name: 'Lampu Terang & CCTV',  cost: 280000, desc: 'Pembeli larut malam merasa aman. Perawat dan pekerja shift lebih sering mampir.', eff: {}, day: 3, babak: 3 },
  { id: 'genset',    name: 'Genset',               cost: 200000, desc: 'Mati lampu tidak lagi mengusir pembeli.', eff: {}, day: 4, babak: 3 },
  { id: 'proyektor', name: 'Layar Nobar Besar',    cost: 320000, desc: 'Malam dan larut malam lebih ramai. Saat final, sorakan gol makin membuat pembeli sabar.', eff: {}, day: 5, babak: 3 },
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
  // pembeli larut malam (Babak 3, lihat MALAM_TYPE_W)
  satpam:    { name: 'Satpam',          w: 0.0, patience: 34, spend: 1.0, prefs: { mi: 1.2, wok: 1.1, bar: 1.6 }, outfit: 'satpam' },
  perawat:   { name: 'Perawat Jaga',    w: 0.0, patience: 27, spend: 1.2, prefs: { mi: 0.9, wok: 0.8, bar: 1.5 }, outfit: 'perawat' },
  sopir:     { name: 'Sopir Truk',      w: 0.0, patience: 30, spend: 1.3, prefs: { mi: 1.4, wok: 1.2, bar: 1.4 }, outfit: 'sopir' },
};
// bobot tipe pembeli setelah jam 22.00 di Babak 3 (0 = sudah tidur)
export const MALAM_TYPE_W = { ojol: 1.2, pelajar: 0, mahasiswa: 1.1, pekerja: 0.9, ibu: 0, kantoran: 0.08, gamer: 1.0, satpam: 1.1, perawat: 0.8, sopir: 1.1 };
// selera menu kios (Babak 2). nt = nasi telur, rb = roti bakar, ec = es campur
export const KIOS_PREFS = {
  ojol: { nt: 1.5, rb: 0.7, ec: 0.8 }, pelajar: { nt: 0.9, rb: 1.3, ec: 1.5 }, mahasiswa: { nt: 1.2, rb: 1.2, ec: 1.1 },
  pekerja: { nt: 1.4, rb: 0.8, ec: 0.8 }, ibu: { nt: 0.8, rb: 1.2, ec: 1.3 }, kantoran: { nt: 1.2, rb: 1.3, ec: 1.0 }, gamer: { nt: 1.2, rb: 1.3, ec: 0.9 },
  satpam: { nt: 1.4, rb: 0.9, ec: 0.3 }, perawat: { nt: 1.1, rb: 1.4, ec: 0.7 }, sopir: { nt: 1.8, rb: 0.7, ec: 0.4 },
};
// tipe yang lebih sering mampir di kios dekat jalan raya
export const KIOS_TYPE_W = { kantoran: 0.75, pelajar: 1.2 };

// Pelanggan tetap bernama. cerita: 4 kalimat, satu per kunjungan yang berhasil dilayani. hadiah: diberikan di akhir cerita.
export const REGULARS = [
  { id: 'bayu', rupa: { female: false, hair: 'pendek' },  name: 'Mas Bayu',   type: 'ojol',      fav: ['mi:goreng:t1:c1:k0', 'dr:esTeh'],      line: 'Yang biasa ya, Bos!',
    cerita: ['Motorku mogok melulu, Bos. Kalau rusak, siapa yang narik?', 'Uang servis kepakai bayar sekolah adik. Pelan-pelan lah.', 'Teman-teman ojol patungan buat motorku. Aku sampai bengong.', 'Motornya sehat lagi! Hari ini aku yang traktir, Bos.'],
    hadiah: { cash: 25000, text: 'Mas Bayu menyelipkan Rp25.000 di bawah gelas.' } },
  { id: 'sinta', rupa: { female: true, hair: 'kuncir', beard: false, mustache: false }, name: 'Mbak Sinta', type: 'pekerja',   fav: ['dr:kopiSusu', 'gr:pisang', 'gr:pisang'], line: 'Pulang shift, butuh yang manis.',
    cerita: ['Aku lagi belajar buat tes naik jabatan. Belajarnya di angkot.', 'Tadi salah hitung stok gara-gara ngantuk. Kopinya yang kuat ya.', 'Tesnya besok. Tanganku dingin, untung kopinya hangat.', 'Aku lulus! Mulai bulan depan jadi kepala regu.'],
    hadiah: { item: 'kopi', q: 10, text: 'Mbak Sinta membawakan 10 saset kopi dari koperasi pabrik.' } },
  { id: 'rara', rupa: { female: true, hair: 'kerudung', kerudungCol: 2, beard: false, mustache: false },  name: 'Kak Rara',   type: 'mahasiswa', fav: ['mi:nyemek:t1:c0:k0', 'dr:esTeh'],     line: 'Deadline skripsi, aku butuh nyemek.',
    cerita: ['Bab dua, revisi ketujuh. Nyemek dulu biar kuat.', 'Kata dosenku, skripsiku menarik. Itu pujian atau ancaman?', 'Besok sidang. Kalau aku pingsan, siram pakai kuah.', 'LULUS! Warungmu masuk halaman ucapan terima kasih.'],
    hadiah: { cash: 25000, text: 'Kak Rara merayakan kelulusan dan meninggalkan Rp25.000.' } },
  { id: 'darto', rupa: { female: false, hair: 'uban', mustache: true, beard: false }, name: 'Pak Darto',  type: 'pekerja',   fav: ['dr:kopiHitam', 'gr:tempe', 'gr:bakwan'], line: 'Kopi hitam, jangan manis-manis.',
    cerita: ['Cucu saya minta diajari catur. Saya sudah lupa jalannya kuda.', 'Kemarin kalah dari cucu. Dia baru kelas dua.', 'Saya latihan diam-diam di sini. Jangan bilang siapa-siapa.', 'Akhirnya seri! Cucu saya yang minta foto bareng.'],
    hadiah: { cash: 25000, text: 'Pak Darto membayar lebih Rp25.000. Katanya uang kemenangan.' } },
  { id: 'nining', rupa: { female: true, hair: 'kerudung', beard: false, mustache: false },name: 'Bu Nining',  type: 'ibu',       fav: ['gr:bakwan', 'gr:bakwan', 'gr:tempe', 'gr:pisang'], line: 'Bungkus ya, buat anak-anak.',
    cerita: ['Anak-anak lomba, siapa paling cepat habiskan bakwan.', 'Si bungsu mau jualan gorengan juga. Modalnya? Utang ke saya.', 'Dia jualan depan rumah. Laku dua, yang beli bapaknya.', 'Hari ini ludes! Katanya gurunya kamu, Nak.'],
    hadiah: { item: 'telur', q: 10, text: 'Bu Nining memberi 10 butir telur dari kandang belakang.' } },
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

// ---------- Pesaing Babak 2: kafe estetik di seberang jalan ----------
export const RIVAL = {
  name: 'Kafe Senja', openDay: 5, promoDay: 9,
  pull: 0.22,               // porsi pembeli yang menyeberang bila tak ada strategi
  promoExtra: 0.14,         // tambahan saat Kafe Senja diskon besar
  cheapCut: 0.7,            // harga di bawah wajar mengurangi tarikan (per selisih rasio)
  klasik:   { pull: 0.15, fairBonus: 0.05, types: { ojol: 1.3, pekerja: 1.25, pelajar: 1.15, ibu: 1.15 },
              title: 'Warkop Klasik', desc: 'Tetap warkop sederhana: harga bersahabat, cepat, akrab. Pembeli ojol, pekerja & ibu-ibu makin setia. Paling kuat bila harga tidak di atas wajar.' },
  kekinian: { pull: 0.1, cost: 150000, refMul: 1.2, menuMul: 1.3, types: { mahasiswa: 1.3, kantoran: 1.35 },
              title: 'Warkop Kekinian', desc: 'Dekor estetik & menu kios difoto-able (Rp150.000 sekali bayar). Anak kuliahan & kantoran makin banyak, roti bakar & es campur boleh lebih mahal.' },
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
export const WEATHER_SCRIPT2 = { 1: 'cerah', 3: 'hujan', 6: 'panas', 8: 'mendung', 10: 'hujanDeras' };
export const WEATHER_SCRIPT3 = { 1: 'cerah', 2: 'hujan', 4: 'mendung', 6: 'hujanDeras', 7: 'cerah', 10: 'cerah', 12: 'cerah' };
export const WEATHER_RANDOM = [['cerah', 3], ['panas', 2], ['mendung', 2], ['hujan', 2], ['hujanDeras', 0.7]];

// ---------- Acara harian ----------
export const EVENTS = {
  matiLampu: { name: 'Mati Lampu', desc: 'PLN padam dari jam 6 sore. Malam gelap, pembeli berkurang. Kopi tetap jalan pakai termos.', arrival: { sore: 0.85, malam: 0.45, larut: 0.5, subuh: 0.7 } },
  razia:     { name: 'Razia Parkir Liar', desc: 'Ada razia parkir di mulut gang pagi ini. Ojol takut berhenti.', arrival: { pagi: 0.7 }, typeMult: { ojol: 0.3 } },
  viral:     { name: 'Ulasanmu Viral!', desc: 'Ulasan bintang 5 dari pelanggan OjekKu ramai dibagikan. Pesanan online membanjir!', ojek: 3.0, arrival: { all: 1.3 } },
  kerjaBakti:{ name: 'Kerja Bakti RT', desc: 'Warga kerja bakti pagi. Habis itu semua lapar.', arrival: { siang: 2.0 } },
  bola:      { name: 'Nobar Bola', desc: 'Ada pertandingan malam ini. Warga nongkrong sampai larut.', arrival: { malam: 2.2, larut: 1.3 } },
  kritikus:  { name: 'Tamu Misterius', desc: 'Kabarnya ada pengulas makanan keliling gang hari ini. Layani semua dengan baik!', mystery: true },
  pindahan:  { name: 'Hari Pertama di Kios', desc: 'Warga penasaran dengan kios baru. Siang lebih ramai dari biasanya.', arrival: { siang: 1.5 } },
  kafeBuka:  { name: 'Kafe Senja Buka', desc: 'Kafe estetik di seberang jalan resmi buka. Antreannya panjang, sebagian pembeli ikut menyeberang.' },
  kafePromo: { name: 'Diskon Besar Kafe Senja', desc: 'Kafe Senja diskon 50% seharian. Banyak pembeli tergoda menyeberang. Jaga harga & kecepatan!' },
  pasarMalam:{ name: 'Pasar Malam Kelurahan', desc: 'Ada pasar malam di lapangan dekat kios. Sore sampai malam ramai sekali.', arrival: { sore: 1.3, malam: 2.0 } },
  // Babak 3
  buka24:    { name: 'Malam Pertama 24 Jam', desc: 'Spanduk BUKA 24 JAM sudah terpasang. Warga penasaran, siapa yang ngopi jam 2 pagi?', arrival: { larut: 1.2 } },
  deadline:  { name: 'Musim Deadline', desc: 'Mahasiswa begadang mengejar tugas. Kopi dan mi dicari sampai subuh.', arrival: { malam: 1.3, larut: 1.5, subuh: 1.3 }, typeMult: { mahasiswa: 1.8, gamer: 1.4 } },
  truk:      { name: 'Rombongan Truk', desc: 'Jalur besar dialihkan lewat depan warkop. Sopir truk mampir menjelang subuh dan perutnya kosong.', arrival: { larut: 1.3, subuh: 2.2 }, typeMult: { sopir: 3 } },
  konser:    { name: 'Konser Dangdut', desc: 'Ada panggung dangdut di lapangan. Bubarnya tengah malam, dan semua lapar.', arrival: { malam: 1.3, larut: 1.8 } },
  final:     { name: 'Nobar Final', desc: 'Final bola dini hari! Tiap gol, seisi warkop bersorak, sabar lagi, dan tip-nya naik.', arrival: { malam: 1.3, larut: 1.9 }, gol: [1362, 1428, 1500] },
};
// acara terjadwal (cerita). key = hari
export const EVENT_SCRIPT = { 3: 'kerjaBakti', 6: 'matiLampu', 7: 'razia', 9: 'viral', 12: 'bola', 13: 'kritikus' };
export const EVENT_SCRIPT2 = { 1: 'pindahan', 3: 'bola', 5: 'kafeBuka', 7: 'matiLampu', 9: 'kafePromo', 11: 'pasarMalam', 12: 'viral', 13: 'kritikus' };
export const EVENT_SCRIPT3 = { 1: 'buka24', 3: 'deadline', 5: 'truk', 7: 'final', 8: 'kafePromo', 9: 'matiLampu', 10: 'konser', 12: 'final', 13: 'kritikus' };
export const EVENT_POOL = { 1: ['matiLampu', 'razia', 'bola', 'kerjaBakti'], 2: ['matiLampu', 'bola', 'kerjaBakti', 'pasarMalam'], 3: ['matiLampu', 'bola', 'deadline', 'truk', 'konser', 'pasarMalam'] };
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
  // Babak 2
  { id: 'arisan', babak: 2, day: 6, notice: 5, name: 'Arisan Ibu-Ibu', from: 'Bu Nining',
    items: { 'rb:coklat': 6, 'ec': 6, 'gr:any': 10 }, open: 600, due: 1080, pay: 240000,
    desc: 'Arisan jam 6 sore. Butuh 6 roti bakar cokelat, 6 es campur, dan 10 gorengan bebas.' },
  { id: 'kelurahan', babak: 2, day: 10, notice: 9, name: 'Rapat Kelurahan', from: 'Pak Lurah',
    items: { 'nt:c0': 8, 'dr:kopiSusu': 6, 'dr:kopiHitam': 4 }, open: 540, due: 1020, pay: 280000,
    desc: 'Rapat jam 5 sore. Butuh 8 nasi telur dan 10 kopi (6 susu, 4 hitam).' },
  // Babak 3 (menit lewat 1440 = lewat tengah malam)
  { id: 'klinik', babak: 3, day: 4, notice: 3, name: 'Jaga Malam Klinik', from: 'Suster Wati',
    items: { 'dr:kopiSusu': 8, 'rb:coklat': 6, 'nt:c0': 4 }, open: 1080, due: 1440, pay: 300000,
    desc: 'Klinik 24 jam di seberang mau pesan untuk pergantian jaga tengah malam. Butuh 8 kopi susu, 6 roti bakar cokelat, dan 4 nasi telur.' },
  { id: 'jalan', babak: 3, day: 11, notice: 10, name: 'Kru Perbaikan Jalan', from: 'Pak Mandor',
    items: { 'nt:c0': 10, 'dr:kopiHitam': 10 }, open: 1200, due: 1560, pay: 340000,
    desc: 'Jalan ditambal malam hari. Butuh 10 nasi telur dan 10 kopi hitam sebelum jam 2 pagi.' },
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
  { id: 'serveKios',  text: 'Sajikan {n} menu kios (nasi telur, roti bakar, es campur)', n: [8, 16], reward: 14000, babak: 2 },
  { id: 'larut',      text: 'Layani {n} pembeli setelah jam 22.00', n: [7, 13], reward: 14000, babak: 3 },
];
// pengali misi di Babak 2 (target uang & hadiah lebih besar)
export const MISSION_MUL = { 1: { n: 1, reward: 1 }, 2: { n: 1.6, money: 2.4, reward: 1.8 }, 3: { n: 2.0, money: 4, reward: 2.4 } };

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

export const TEASERS2 = {
  1: 'Mas Bayu bilang teman-teman ojolnya mau mampir besok.',
  2: 'Ada nobar bola besok malam. Siapkan kopi dan nasi telur.',
  3: 'Bangunan kosong di seberang jalan dicat ulang. Papannya bertuliskan "Segera Buka".',
  4: 'Besok kafe di seberang buka. Pikirkan cara menghadapi mereka.',
  5: 'Bu Nining pesan untuk arisan besok. Siapkan roti dan buah.',
  6: 'Kabel di gang ditarik-tarik petugas. Besok malam bisa mati lampu.',
  7: 'Kafe Senja menyebar brosur diskon 50% untuk besok.',
  8: 'Pak Lurah menitip pesan: konsumsi rapat kelurahan lusa.',
  9: 'Pak Lurah memastikan pesanan konsumsi rapat besok.',
  10: 'Spanduk pasar malam dipasang di lapangan. Besok malam ramai!',
  11: 'Ulasan warkopmu ramai dibagikan. Besok pesanan online bisa membanjir.',
  12: 'Kabarnya pengulas makanan yang dulu datang lagi besok.',
  13: 'Hari terakhir Babak 2. Mimpi warkop 24 jam tinggal selangkah.',
};

export const TEASERS3 = {
  1: 'Seorang perawat bertanya, besok masih buka jam 3 pagi? Kamu mengangguk.',
  2: 'Grup kampus ramai. Besok malam banyak tugas dikumpulkan.',
  3: 'Suster Wati dari klinik seberang menitip pesanan untuk besok malam.',
  4: 'Ada kabar jalur truk dialihkan lewat depan warkop besok.',
  5: 'Langit pekat di utara. Besok bisa hujan deras semalaman.',
  6: 'Besok malam final bola! Kursi depan TV sudah ada yang menandai pakai sandal.',
  7: 'Kafe Senja memasang spanduk diskon lagi. Tapi mereka tutup jam 9 malam.',
  8: 'Lampu jalan berkedip-kedip. Besok malam bisa padam.',
  9: 'Panggung dangdut mulai dirakit di lapangan. Besok malam ramai!',
  10: 'Besok tanggal 1, semua gajian. Pak Mandor juga pesan untuk kru malam.',
  11: 'Final kedua besok malam. Kata Pak RT, jangan kasih kursinya ke orang lain.',
  12: 'Pengulas makanan itu kabarnya mencari warkop yang buka jam 3 pagi.',
  13: 'Hari terakhir Babak 3. Ada ruko kosong di kelurahan sebelah...',
};
export const SCRIPTS = {
  1: { weather: WEATHER_SCRIPT, event: EVENT_SCRIPT, teaser: TEASERS, ramp: RAMP },
  2: { weather: WEATHER_SCRIPT2, event: EVENT_SCRIPT2, teaser: TEASERS2, ramp: RAMP2 },
  3: { weather: WEATHER_SCRIPT3, event: EVENT_SCRIPT3, teaser: TEASERS3, ramp: RAMP3 },
};
export const perBabak = (tabel, b) => tabel[b] || tabel[Math.min(3, Math.max(1, b || 1))];

// ---------- Gelar untuk kartu bagikan ----------
export const TITLES = [
  { min: 5500000, name: 'Legenda Warkop 24 Jam' },
  { min: 3500000, name: 'Penguasa Shift Malam' },
  { min: 2200000, name: 'Juragan Warkop 24 Jam' },
  { min: 1600000, name: 'Bos Kios Depan Gang' },
  { min: 1000000, name: 'Juragan Kios Gang' },
  { min: 700000,  name: 'Raja Teras Kos' },
  { min: 450000,  name: 'Pejuang Tanggal Tua' },
  { min: 200000,  name: 'Peracik Mi Pemula' },
  { min: -1e9,    name: 'Anak Magang Warkop' },
];

// ---------- Hari beruntun Tantangan Harian ----------
// Menyelesaikan tantangan hari ini menambah hitungan. Hadiah masuk di Pasar Subuh permainan utama, berulang tiap 7 hari.
export const RUNTUN = {
  3: { cash: 15000, items: { es: 10 }, text: 'Hadiah 3 hari beruntun: Rp15.000 dan 10 gelas es batu.' },
  7: { cash: 40000, items: { keju: 10, jahe: 10 }, hiasan: true, text: 'Hadiah 7 hari beruntun: Rp40.000, keju, jahe, dan pajangan Kucing Hoki Pak RT.' },
};

// ---------- Pertanyaan rasa main (sekali ketuk, tercatat di Google Analytics tanpa nama) ----------
export const RASA = { mulaiHari: 3, pilihan: [['seru', '😍', 'Seru'], ['biasa', '😐', 'Biasa'], ['susah', '😵', 'Terlalu susah'], ['bosan', '🥱', 'Membosankan']] };

// ---------- Iklan berhadiah: SENGAJA DIMATIKAN ----------
// Tempat yang sudah disiapkan jika kelak ingin dinyalakan.
export const ADS = { enabled: false, slots: ['bonusTutupWarung', 'diskonPasar'] };

// ---------- Titipan harian (kembali di hari kalender baru) ----------
export const DAILY_GIFT = { enabled: true, items: { es: 10, cabai: 10 }, text: 'Bu Sri menitipkan es batu & cabai untukmu. Makasih sudah mampir lagi!' };
