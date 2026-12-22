# Changelog

## v1.0.1 — 22 Desember 2026
- Perbaikan: ketukan/klik di dapur (tombol, panci, wajan, gelas, mangkuk) sering tidak terbaca karena wilayah ketuk dibuat ulang tiap frame. Sekarang berfungsi dengan mouse maupun sentuhan.
- Penanda langkah berikutnya: makanan/minuman yang sudah ditunggu pembeli diberi bingkai hijau berdenyut "Sajikan!", tombol bahan yang dibutuhkan pesanan diberi bingkai oranye, dan mengetuk gelas/mangkuk kosong memberi petunjuk.

## v1.0.0 — 22 Desember 2026 (versi uji)
Versi uji pertama untuk 20–30 pemain selama 3 hari.

- Babak 1 "Teras Kos": modal Rp100.000, target Rp1.000.000 dalam 14 hari untuk sewa kios di ujung gang (kios terlihat dan terkunci sejak hari 1; bisnis berikutnya "Segera").
- Satu hari 4–6 menit: Ramai Pagi, Siang Sepi, Ramai Sore, Malam.
- Tiga dapur berjalan bersamaan: Dapur Mi (goreng, rebus, nyemek, telur, cabai), Wajan Gorengan (bakwan, tempe, pisang; mentah/pas/gosong, gorengan mendingin), Bar Kopi & Teh (kopi hitam, kopi susu, es teh).
- Pasar subuh dengan harga naik-turun dan kabar pasar; langganan Bu Sri dengan diskon kesetiaan dan bahan langka.
- Bahan basi dan es meleleh, stok habis, titip beli darurat ke warung sebelah (+25%), gas LPG.
- OjekKu: pesanan online dengan batas waktu, komisi 20%, rating bintang dan ulasan lucu, acara ulasan viral.
- Dua pesanan borongan: Konsumsi Rapat RT (hari 5) dan Rombongan Futsal (hari 10).
- Buku resep dengan 6 resep rahasia: 4 lewat Dapur Coba, 2 lewat kode (contoh: MAMPIRDULU, TANGGALTUA). Kode baru cukup ditambah di js/data.js.
- Tanggal tua/tanggal muda, gajian tanggal 1, buku utang (ada yang bayar, ada yang menghilang), pembeli "es teh lima jam".
- Cuaca (cerah, panas, mendung, hujan, hujan deras) dan acara harian (mati lampu, razia, kerja bakti, nobar bola, tamu misterius).
- Pelanggan prosedural (ratusan variasi), 5 pelanggan tetap bernama, sesekali tokoh Kos Tanggal Tua (Dodo, Tata, Bu Tagih, Pak Irit, Pak RT si kucing).
- 12 upgrade yang mengubah tampilan warung, satu pembantu (Ucup) saat ramai.
- 3 misi harian, combo & tip, teaser akhir hari, kartu story PNG untuk dibagikan.
- Semua gambar digambar dengan kode (canvas), semua suara dan musik dibuat dengan Web Audio.
- Simpan otomatis (localStorage), bisa dimainkan offline (PWA).
- Iklan berhadiah sudah ada tempatnya tetapi dimatikan (js/data.js → ADS.enabled = false).
