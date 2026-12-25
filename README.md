# Mampir Dulu! — Simulator Warkop (v1.6.2)

Game simulator warkop 2D untuk HP (web, bisa dipasang sebagai aplikasi/PWA). Kamu anak kos yang membuka warkop kecil di teras. Rebus mi, goreng bakwan, seduh kopi, layani pembeli, belanja di pasar subuh, dan kumpulkan **Rp1.000.000 dalam 14 hari** untuk menyewa kios di ujung gang.

- **Babak 1 · Teras Kos:** target Rp1.000.000 dalam 14 hari.
- **Babak 2 · Kios Depan Gang:** kios di jalan raya, 8 kursi, dapur kios (nasi telur, roti bakar, es campur), Sari si barista, dan Kafe Senja di seberang jalan. Target Rp2.200.000 dalam 14 hari untuk membuka warkop 24 jam.
- **Babak 3 · Buka 24 Jam:** hari berjalan dari jam 6 pagi sampai jam 5 subuh, pembeli tengah malam (satpam, perawat, sopir truk), pegawai bergiliran tiga shift, dua resep baru, dan malam final bola. Target Rp4.500.000 dalam 14 hari. Babak 4 "Cabang Kedua" baru berupa tulisan "Segera".
- **Mode Bebas** (terbuka setelah menamatkan babak), **bintang 1-3 per hari**, rekor pribadi, dan **ulang hari** dari menu *Catatan Hari*. Ulang hari tidak mengubah saldo permainan utama.

Situs statis murni: tidak perlu build, tidak perlu server. Cukup GitHub Pages.

## Cara main singkat
- **Tiket pesanan:** tiap pembeli dapat nomor (#1, #2…). Tiketnya ada di rel atas dapur: nama menu lengkap dan langkah yang sudah beres.
- **Dapur Mi:** ketuk *Mi Gurih*, tunggu lingkaran hijau, ketuk panci, pilih goreng / rebus / nyemek. Telur dimasukkan saat merebus, cabai ditambahkan ke mangkuk.
- **Wajan Gorengan:** ketuk adonan, angkat saat berkilau. Terlambat = gosong. Di rak, gorengan pelan-pelan dingin.
- **Bar:** ketuk jenis minuman, tunggu dituang, lalu ketuk gelasnya.
- Ketuk makanan berbingkai hijau "Sajikan!" untuk menyajikan. Bingkai merah/oranye = belum cocok dengan pesanan. **Tekan lama** untuk membuang.
- Di laptop/komputer, warung tampil di kiri dan rel tiket + dapur di kanan (bisa pakai mouse).
- **⚙ Kelola** (waktu berhenti): harga jual, upgrade, buku resep & Dapur Coba, kode rahasia, buku utang, titip beli darurat, pengaturan suara.

## Struktur file
| File | Isi |
|---|---|
| `index.html`, `css/style.css` | Halaman & tampilan antarmuka |
| `js/data.js` | **Semua angka & teks yang bisa diubah**: harga bahan, harga menu, upgrade, resep, kode rahasia, acara, misi, cuaca, OjekKu, borongan |
| `js/game.js` | Logika permainan (tanpa gambar, bisa diuji di Node) |
| `js/render.js`, `js/art.js` | Semua gambar (digambar dengan kode) |
| `js/audio.js` | Semua suara & musik (Web Audio) |
| `js/ui.js`, `js/main.js` | Layar pasar, kelola, ringkasan, simpan otomatis |
| `js/ekstra.js` | Rasa main, cadangan, hari beruntun, buku koleksi, jadwal pegawai |
| `js/simpanan.js` | Kode cadangan simpanan |
| `sw.js`, `manifest.webmanifest`, `icons/` | Mode offline & ikon aplikasi |
| `tools/` | Alat uji (simulasi 14 hari, halaman pratinjau gambar) |

## Menyetel babak
Semua angka babak ada di `js/data.js`: `BABAKS` (target, lama hari, biaya harian, modal awal Babak 2), `RAMP2` (tempo Babak 2), `RIVAL` (Kafe Senja), `STARS` (target untung untuk bintang), `EVENT_SCRIPT2`, `WEATHER_SCRIPT2`, `TEASERS2`, dan bagian Babak 2 di `INGREDIENTS`, `MENU`, `RECIPES`, `UPGRADES`, `BORONGAN`. Simulasi: `node tools/sim.mjs 8 biasa x 2` (angka terakhir = babak).

Babak 3 memakai `PHASES3` (jam 06.00-05.00), `RAMP3`, `EVENT_SCRIPT3`, `WEATHER_SCRIPT3`, `TEASERS3`, `SHIFTS` (jam tiap shift), `STAFF` (pegawai dan gaji per shift), dan `TENAGA` (seberapa cepat pegawai lelah). Teks dan hadiah cerita langganan ada di `REGULARS` (`cerita`, `hadiah`). Hadiah hari beruntun ada di `RUNTUN`.

## Pengaturan cepat (js/data.js → CONFIG)
- `gaId`: tempel ID Google Analytics 4 (bentuknya `G-XXXXXXX`). Kosong = pencatat mati.
- `links.dm`: tautan yang membuka DM Instagram langsung (bentuknya `https://ig.me/m/NAMA_AKUN`). Dipakai di baris "DM Instagram" setelah pemain menjawab pertanyaan rasa main dan di Ikuti Kami. Kosong = memakai tautan profil Instagram.
- `links`: akun YouTube, Instagram, TikTok untuk menu "Ikuti Kami" dan TV di warung.
- `promoDays`: hari-hari ketika satu baris "Tonton Kos Tanggal Tua" muncul di layar akhir hari.

Musik dan semua suara dibuat dengan kode (Web Audio), tanpa lagu dari luar, jadi tidak ada urusan lisensi.

## Menambah kode rahasia
Buka `js/data.js`, cari `export const CODES`, lalu tambah baris, misalnya:
```js
GAJIANLAGI: { type: 'cash', amount: 20000, msg: 'Bonus Rp20.000 masuk!' },
```
Jenis kode: `recipe` (buka resep, `id` = nama resep), `cash` (`amount`), `item` (`item` + `q`). Kode contoh bawaan: `MAMPIRDULU` (Kopi Susu Aren Teras) dan `TANGGALTUA` (Es Teh Tarik Kos). Kode rahasia `MEONGRT` (Rp20.000) hanya didapat dari Pak RT yang tidur di meja (ketuk 5 kali); pengaturannya di `CATNAP`.

Kode bertipe `tamu` yang Short-nya sudah tayang diberi `tayang: true`, supaya Buku Koleksi menampilkan slot kosongnya. Tanpa tanda itu, tamunya baru muncul di buku setelah kodenya dipakai.

## Pertanyaan rasa main (v1.6)
Baris "Gimana warkopnya?" muncul sekali per babak di akhir hari ke-3 (`RASA.mulaiHari`) dan di layar tamat atau kalah bila belum dijawab. Jawabannya tercatat di Google Analytics sebagai event `rasa_main` dengan parameter `jawaban` (seru, biasa, susah, bosan), `babak`, `day`, dan `momen`. Supaya parameter itu tampil di laporan GA4, daftarkan sekali di Admin → Definisi kustom.
Event lain di v1.6: `ig_dm_tap`, `simpanan_salin`, `simpanan_pulih`, `runtun_maju`, `runtun_hadiah`, `cerita_tamat`, `koleksi_buka`, `jadwal_ubah`.

## Cadangan simpanan (v1.6)
Pengaturan → Cadangan simpanan membuat kode `MD1.` berisi permainan utama, Mode Bebas, skor tantangan, hari beruntun, dan koleksi (js/simpanan.js). Kode diperiksa sebelum dipakai, simpanan yang diganti disimpan dan bisa dikembalikan. Tidak ada data yang dikirim ke server.

## Kode bersama dengan Bertahan Sampai Gajian (v1.5)
Kode dari Short Kos Tanggal Tua berlaku di dua game. Studio Kos menulis daftarnya ke `kode/daftar.json` di repo `ceritapakrt/game-kos`, dan `js/kode-bersama.js` membacanya. Di sini kode membawa tokohnya sebagai tamu warung: modal kecil saat dipakai dan tip pada kunjungan pertama. Besarnya diatur di `KODE_TAMU` (`js/data.js`), bukan di daftar. Tanpa internet, game memakai daftar terakhir yang tersimpan. Kode Short tidak berlaku di Tantangan Harian supaya skornya adil.
Menamatkan babak memberi kode `KODE_SILANG` untuk Bertahan Sampai Gajian. Sebaliknya, `ANAKKOSLOLOS` didapat dari game itu.

## Menambah pembeli tamu (nama dari komentar IG)
Buka `js/data.js`, cari `export const GUESTS = [` lalu tambah satu baris per tamu di dalam kurung:
```js
{ id: 'tamu1', name: 'Kak Nadia', from: '@akun_ig', type: 'mahasiswa', fav: ['mi:nyemek:t1:c1:k0', 'dr:esTeh'], line: 'Nyemek pedas, es tehnya jumbo ya!' },
```
- `id` unik, `name` nama yang tampil, `from` hanya catatan (tidak tampil), `line` kalimat saat datang.
- `type`: ojol, pelajar, mahasiswa, pekerja, ibu, kantoran.
- `fav` (pesanan kesukaan, boleh dikosongkan `[]`): mi `mi:GAYA:t1|t0:cJUMLAHCABAI:k1|k0` (GAYA goreng, rebus, nyemek; t1 = pakai telur; c0-c2 pedas; k1 = kornet), gorengan `gr:bakwan|tempe|pisang`, minuman `dr:esTeh`, `dr:kopiHitam`, `dr:kopiSusu`, tambahan `dr:kopiHitam:jahe`, `dr:kopiSusu:aren`, `dr:esTeh:susu`. Babak 2: `nt:c0|c1` (nasi telur), `rb:coklat|keju`, `ec`.
- Peluang tamu muncul diatur `GUEST_CHANCE` (0,06 per kedatangan, tiap tamu paling banyak sekali sehari). Minta izin pemilik akun sebelum memakai namanya.

## Tantangan Harian & Tantang Teman
Daftar tantangan ada di `CHALLENGES` (js/data.js), modal dan stoknya di `CHALLENGE_BASE`. Tantangan berganti tiap tengah malam WITA dan sama untuk semua pemain. Tautan tantang teman: `https://warkop.littlefindsbylia.my.id/?tantangan=2026-12-26&skor=150000&dari=Nama`.

## Mode Rekam (untuk konten)
Pengaturan → tulisan kecil "🎬 Mode Rekam" di bawah → pilih Teras Kos atau Kios Gang. Setelah hitungan 3-2-1 warung berjalan sendiri di jam ramai tanpa angka dan tombol. Nyalakan perekam layar HP lebih dulu; tekan Kembali (atau Esc) untuk keluar. Permainan utama tidak berubah.

## Pratinjau tautan
Gambar `icons/og-cover.png` dibuat dari `tools/og.html` (buka lewat server lokal lalu tangkap 1200×630). WhatsApp dan Facebook menyimpan pratinjau lama; untuk memperbarui pakai Facebook Sharing Debugger ("Scrape Again").

## Menyalakan GitHub Pages
1. Buka repo di GitHub → **Settings** → **Pages**.
2. Di **Build and deployment** → **Source** pilih **Deploy from a branch**.
3. Branch: **main**, folder: **/ (root)** → **Save**.
4. Tunggu 1–2 menit. Alamatnya: `https://warkopstudio.github.io/mampir-dulu/`.

## Memakai subdomain sendiri (littlefindsbylia.my.id)
Contoh subdomain: `warkop.littlefindsbylia.my.id` (nama bebas).
1. Di pengelola DNS domain, tambah record:
   - Type: **CNAME**
   - Name/Host: **warkop** (bagian depan subdomain)
   - Value/Target: **warkopstudio.github.io**
2. Di GitHub → **Settings** → **Pages** → **Custom domain**, isi `warkop.littlefindsbylia.my.id` → **Save**. GitHub akan membuat file `CNAME` sendiri.
3. Setelah tanda centang hijau muncul (bisa beberapa menit sampai beberapa jam), centang **Enforce HTTPS**.

## Sumber harga (dicek 22 Des 2026)
- Harga pangan nasional 12 Des 2026: telur ayam ras ±Rp32.650/kg, cabai rawit merah ±Rp80.700/kg, minyak goreng curah ±Rp18.800/liter, gula pasir ±Rp18.150–19.800/kg (MerahPutih, rangkuman data harga pangan).
- Harga warmindo: mi instan ±Rp8.000, mi rebus telur + es teh ±Rp13.000, es teh ±Rp3.000 (Terminal Mojok, Agustus 2026).
- Gorengan di pedagang kaki lima umumnya Rp1.500–Rp2.500 per biji; LPG 3 kg di pengecer ±Rp22.000.
Semua harga bisa diubah di `js/data.js`.

## Uji keseimbangan
```bash
node tools/sim.mjs 10 biasa   # 10 permainan 14 hari dengan pemain otomatis
node tools/sim.mjs 10 santai
node tools/sim.mjs 10 jago
```
Hasil v1.1.0: pemain otomatis "jago" menang di hari 9–10, "biasa" di hari 9–12, "santai" umumnya baru tembus di hari 13–14 (11 dari 12 permainan). Pemain baru biasanya di bawah "santai" pada hari-hari awal. Pemain manusia biasanya di antara keduanya.

## Lisensi aset
Lihat `LICENSE-ASET.md`. Semua gambar, suara, dan musik dibuat dengan kode di repo ini.
