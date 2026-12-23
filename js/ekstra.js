// ============================================================
//  MAMPIR DULU! — TAMBAHAN ANTARMUKA (v1.6): pertanyaan rasa main, cadangan simpanan,
//  hari beruntun, buku koleksi, dan jadwal pegawai. Dipasang ke kelas UI di js/ui.js.
//  Aturan: tidak ada tombol baru di beranda, dan tidak ada yang muncul saat pembeli dilayani.
// ============================================================
import * as G from './game.js';
import * as D from './data.js';
import { track } from './analytics.js';
import { BERSAMA } from './kode-bersama.js';
import { iconURL, resolveLook } from './art.js';

const rp = (n) => 'Rp' + G.fmt(n);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const KEY_RASA = 'mampirdulu.rasa.v1';
const linkDM = () => D.CONFIG.links.dm || D.CONFIG.links.instagram;

export const Ekstra = {
  // ---------------- Rasa main: satu baris kecil, paling banyak sekali jawab per babak ----------------
  rasaPerlu(momen) {
    const s = this.s, bab = s.babak || 1;
    if (this.app.slot !== 'main') return false;
    const R = ls.get(KEY_RASA) || {}; if ((R.jawab || {})[bab]) return false;
    if (momen !== 'harian') return true;
    const L = s.lastSummary; if (!L || L.day < D.RASA.mulaiHari) return false;
    const kunci = `${bab}-${L.day}`, tampil = (R.tampil ||= {});
    if (tampil[bab] && tampil[bab] !== kunci) return false;      // hanya di satu akhir hari; dilewati = tidak ditanya lagi sampai babak selesai
    if (!tampil[bab]) { tampil[bab] = kunci; ls.set(KEY_RASA, R); }
    return true;
  },
  rasaHTML(momen) {
    if (!this.rasaPerlu(momen)) return '';
    return `<div class="rasa" data-rasa="${momen}"><span class="rasa-q">Gimana warkopnya?</span><div class="rasa-opsi">${D.RASA.pilihan.map(([id, e, l]) => `<button data-r="${id}" aria-label="${l}"><i>${e}</i><small>${l}</small></button>`).join('')}</div></div>`;
  },
  bindRasa(root) {
    const el = root.querySelector('[data-rasa]'); if (!el) return;
    el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
      const s = this.s, bab = s.babak || 1, R = ls.get(KEY_RASA) || {};
      (R.jawab ||= {})[bab] = b.dataset.r; ls.set(KEY_RASA, R);
      track('rasa_main', { jawaban: b.dataset.r, momen: el.dataset.rasa, babak: bab, day: s.lastSummary?.day || s.day });
      this.app.audio.play('coin');
      el.classList.add('sudah');
      el.innerHTML = `<span>Makasih! Mau cerita lebih? <a data-dm="rasa" href="${linkDM()}" target="_blank" rel="noopener">DM Instagram kami</a></span>`;
      this.bindDM(el);
    });
  },
  dmLine() { return linkDM() ? `<p class="dm-line">Ada kritik atau ide? <a data-dm="ikuti" href="${linkDM()}" target="_blank" rel="noopener">DM Instagram @littlefindsbylia</a></p>` : ''; },
  bindDM(root) { root.querySelectorAll('[data-dm]').forEach(a => a.addEventListener('click', () => { track('ig_dm_tap', { where: a.dataset.dm }); this.app.save(); })); },

  // ---------------- Cadangan simpanan ----------------
  ringkasSimpanan(s) { const b = s.babak || 1; return `Babak ${b} · Hari ${s.day} · ${rp(s.saldo)}`; },
  showSimpanan(back) {
    const kode = this.app.kodeSimpanan(), lama = this.app.simpananLama();
    const el = this.open(`<button class="close">✕</button><h2>💾 Cadangan simpanan</h2>
      <p>Ganti HP atau peramban? Salin kodenya, kirim ke dirimu sendiri lewat WhatsApp atau catatan, lalu tempel di game ini di HP baru.</p>
      ${kode ? `<div class="box"><b>Bawa ke HP lain</b><p class="muted" style="margin:2px 0 8px">${this.ringkasSimpanan(this.s)}</p><button class="big-btn teal" data-a="salin">Salin kode</button><textarea class="kode-simpan hidden" id="kKeluar" readonly rows="3"></textarea></div>` : ''}
      <div class="box"><b>Pulihkan dari kode</b><textarea class="kode-simpan" id="kMasuk" rows="3" placeholder="Tempel kode MD1. di sini" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
        <button class="big-btn" data-a="pulih">Pulihkan</button><div class="kode-pesan" id="kPesan"></div></div>
      ${lama ? `<p class="dm-line">Salah pulihkan? <a href="#" data-a="batal">Kembali ke simpanan sebelumnya</a> (${this.ringkasSimpanan(lama.d.main)})</p>` : ''}
      <p class="muted">Yang ikut: permainan utama, Mode Bebas, skor tantangan, dan koleksi. Fitur ulangi hari lama tidak ikut.</p>`, { cls: 'sheet card', onClose: back });
    const pesan = (t, ok) => { const p = el.querySelector('#kPesan'); p.textContent = t; p.style.color = ok ? '#2e7d32' : '#c62828'; };
    const sl = el.querySelector('[data-a="salin"]');
    if (sl) sl.onclick = async () => {
      let ok = false; try { await navigator.clipboard.writeText(kode); ok = true; } catch (e) { }
      const t = el.querySelector('#kKeluar');
      if (!ok) { t.classList.remove('hidden'); t.value = kode; t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch (e) { } }
      sl.textContent = ok ? '✓ Kode tersalin' : 'Tahan teks di bawah, lalu Salin';
      this.app.audio.play(ok ? 'coin' : 'page'); track('simpanan_salin', { ok, babak: this.s.babak || 1, day: this.s.day });
    };
    el.querySelector('[data-a="pulih"]').onclick = () => {
      const r = this.app.periksaKode(el.querySelector('#kMasuk').value);
      if (!r.ok) { pesan(r.msg); this.app.audio.play('nope'); return; }
      this.app.audio.play('page');
      const adaMain = !!kode;
      this.confirmBox(adaMain ? 'Ganti permainan di perangkat ini?' : 'Pakai simpanan dari kode ini?', `${adaMain ? `Sekarang: ${this.ringkasSimpanan(this.s)}.<br>` : ''}Dari kode: ${this.ringkasSimpanan(r.isi.d.main)}.`, adaMain ? 'Ganti' : 'Pakai', () => { this.onClose = null; this.app.pasangSimpanan(r.isi, false); });
    };
    const bt = el.querySelector('[data-a="batal"]'); if (bt) bt.onclick = (e) => { e.preventDefault(); this.confirmBox('Kembali ke simpanan sebelumnya?', `Dipasang lagi: ${this.ringkasSimpanan(lama.d.main)}.`, 'Kembalikan', () => { this.onClose = null; this.app.pasangSimpanan(lama, true); }); };
  },

  // ---------------- Hari beruntun Tantangan Harian ----------------
  runtunHTML() {
    const r = this.app.runtunInfo(), sudah = r.hariIni, isi = r.n ? (r.n - 1) % 7 + 1 : 0;
    const titik = [1, 2, 3, 4, 5, 6, 7].map(i => `<i class="${i <= isi ? 'on' : ''} ${D.RUNTUN[i] ? 'hd' : ''} ${!sudah && i === isi % 7 + 1 ? 'nx' : ''}">${D.RUNTUN[i] ? '🎁' : i <= isi ? '✓' : i}</i>`).join('');
    const next = isi < 3 ? 3 : isi < 7 ? 7 : 3, sisa = isi < 7 ? next - isi : 3;
    const teks = sudah ? (sisa === 1 ? 'Main lagi besok, hadiahnya menunggu!' : `Hadiah berikutnya ${sisa} hari lagi.`) : r.n ? `Main hari ini supaya tidak putus${sisa === 1 ? ' dan dapat hadiah' : ''}.` : 'Main tiap hari. Ada hadiah di hari ke-3 dan ke-7.';
    return `<div class="runtun"><div class="runtun-t"><b>🔥 ${r.n} hari beruntun</b></div><div class="runtun-d">${titik}</div><div class="muted">${teks}</div></div>`;
  },
  runtunHasil(L) {
    if (!L.runtun) return '';
    const h = D.RUNTUN[(L.runtun.n - 1) % 7 + 1];
    return `<div class="runtun-hasil">🔥 ${L.runtun.n} hari beruntun${L.runtun.hadiah && h ? '. 🎁 Hadiahnya menunggu di Pasar Subuh permainan utama!' : ''}</div>`;
  },

  // ---------------- Buku koleksi ----------------
  daftarKoleksi() {
    const K = this.app.koleksi();
    const resep = Object.entries(D.RECIPES).map(([id, R]) => ({ id, nama: R.name, ada: !!K.r[id], img: () => iconURL('dish', R.dish, 72), teks: K.r[id] ? R.desc : R.babak > 1 && !K.r[id] ? `Resep Babak ${R.babak}. ${R.hint}` : R.hint }));
    const langganan = D.REGULARS.map(R => { const v = K.l[R.id]; return { id: R.id, nama: R.name, ada: !!v, cerita: Math.min(R.cerita.length, v?.c || 0), total: R.cerita.length, img: () => iconURL('person', G.lookLangganan({}, R), 72), teks: v ? (v.c ? R.cerita.slice(0, v.c).map(t => `“${esc(t)}”`).join('<br>') : 'Layani lagi untuk mendengar ceritanya.') : 'Belum pernah mampir. Langganan baru datang sendiri kalau warung ramai.' }; });
    const ktt = Object.entries(D.KTT).map(([id, T]) => ({ id, nama: T.name, ada: !!K.k[id], img: () => id === 'pakrt' ? iconURL('cat', 'rt', 72) : iconURL('person', resolveLook({ ktt: id, look: { seed: 7, skin: 1, face: 0 } }), 72), teks: K.k[id] ? `Warga Kos Tanggal Tua. Sudah mampir ${K.k[id]} kali.` : 'Warga Kos Tanggal Tua. Kadang mampir tanpa kabar.' }));
    if (!D.KTT.pakrt) ktt.push({ id: 'pakrt', nama: 'Pak RT', ada: !!K.k.pakrt, img: () => iconURL('cat', 'rt', 72), teks: K.k.pakrt ? 'Kucing oranye yang merasa memimpin RT ini.' : 'Kucing oranye. Datang kalau mencium gorengan.' });
    const kode = {}; for (const k in D.CODES) if (D.CODES[k].type === 'tamu') kode[k] = { nama: D.CODES[k].warga, tayang: !!D.CODES[k].tayang, teks: D.CODES[k].tamu };
    for (const k in BERSAMA) kode[k] ||= { nama: BERSAMA[k].warga, tayang: false, teks: BERSAMA[k].tamu };
    for (const k in K.t) kode[k] ||= { nama: K.t[k], tayang: true, teks: '' };
    const tamu = Object.entries(kode).filter(([k, x]) => x.tayang || K.t[k]).map(([k, x]) => ({ id: k, nama: x.nama, ada: !!K.t[k], emo: '🎬', teks: K.t[k] ? (x.teks ? `“${esc(x.teks)}”` : 'Tamu dari Short.') : 'Kodenya ada di salah satu Short Kos Tanggal Tua.' }));
    return { resep, langganan, ktt, tamu };
  },
  koleksiHitung() { const d = this.daftarKoleksi(); let ada = 0, total = 0; for (const k in d) for (const x of d[k]) { total++; if (x.ada) ada++; } return { ada, total }; },
  koleksiTab(body) {
    const d = this.daftarKoleksi(), yt = D.CONFIG.links.youtube;
    const bag = [['resep', '📖 Resep rahasia'], ['langganan', '🧡 Langganan'], ['ktt', '🏠 Warga Kos Tanggal Tua'], ['tamu', '🎬 Tamu dari Short']];
    body.innerHTML = bag.map(([k, judul]) => { const L = d[k];
      return `<h3 class="kol-h">${judul} <small>${L.filter(x => x.ada).length}/${L.length}</small></h3><div class="kol-grid" data-g="${k}">${L.map((x, i) => `<button class="kol ${x.ada ? '' : 'kosong'}" data-i="${i}">${x.ada ? (x.img ? `<img src="${x.img()}" alt="">` : `<i>${x.emo}</i>`) : '<i>?</i>'}<span>${x.ada || k === 'langganan' ? esc(x.nama) : 'Belum ketemu'}</span>${k === 'langganan' ? `<em>${'●'.repeat(x.cerita)}${'○'.repeat(x.total - x.cerita)}</em>` : ''}</button>`).join('')}${k === 'tamu' && yt ? `<a class="kol kosong lanjut" data-promo="youtube" href="${yt}" target="_blank" rel="noopener"><i>▶</i><span>Tamu baru di Short berikutnya</span></a>` : ''}</div><div class="kol-info hidden" data-info="${k}"></div>`; }).join('');
    body.querySelectorAll('.kol[data-i]').forEach(b => b.onclick = () => {
      const g = b.closest('.kol-grid').dataset.g, x = d[g][+b.dataset.i], info = body.querySelector(`[data-info="${g}"]`), buka = !b.classList.contains('on');
      this.app.audio.play('tap');
      body.querySelectorAll('.kol.on').forEach(q => q.classList.remove('on')); body.querySelectorAll('.kol-info').forEach(q => q.classList.add('hidden'));
      if (!buka) return;
      b.classList.add('on'); info.classList.remove('hidden');
      info.innerHTML = `<b>${x.ada || g === 'langganan' ? esc(x.nama) : 'Belum ketemu'}</b><p>${x.teks}</p>${g === 'tamu' && !x.ada && yt ? `<a data-promo="youtube" href="${yt}" target="_blank" rel="noopener">Cari di Short Kos Tanggal Tua ▶</a>` : ''}`;
      this.bindPromo(info, 'koleksi');
    });
    this.bindPromo(body, 'koleksi');
    track('koleksi_buka', this.koleksiHitung());
  },

  // ---------------- Jadwal pegawai (Babak 3) ----------------
  jadwalRingkas() {
    const s = this.s; if (!G.is24(s)) return '';
    G.siapkanJadwal(s); const ids = G.pegawai(s);
    if (!ids.length) return `<div class="box jadwal-r"><span>👥 Belum ada pegawai. Rekrut di Harga & Upgrade.</span></div>`;
    const capek = ids.filter(id => G.lelah(s, id)).map(id => D.STAFF[id].name);
    return `<div class="box jadwal-r"><div><b>👥 Jadwal hari ini</b><div class="muted">${D.SHIFTS.map((h, i) => `${h.name}: ${ids.filter(id => s.jadwal[id][i]).map(id => D.STAFF[id].name).join(', ') || 'kosong'}`).join(' · ')}</div>${capek.length ? `<div class="capek">😴 ${capek.join(' dan ')} lelah, beri libur satu shift</div>` : ''}</div><button class="sbtn teal" data-a="jadwal">Atur</button></div>`;
  },
  jadwalTab(body) {
    const s = this.s; G.siapkanJadwal(s); const ids = G.pegawai(s);
    const semua = Object.keys(D.STAFF);
    body.innerHTML = `<h3>👥 Jadwal Pegawai</h3><p class="muted">Ketuk shift untuk menyalakan atau meliburkan. Bekerja menghabiskan tenaga, libur memulihkannya. Pegawai lelah bekerja dua kali lebih lambat. Gaji dihitung per shift.</p>
      ${ids.map(id => { const P = D.STAFF[id], t = Math.round(s.tenaga[id]), lel = G.lelah(s, id); return `<div class="peg" data-p="${id}"><img src="${iconURL('person', P.look, 80)}" alt=""><div class="peg-i"><div class="row between"><b>${P.name}</b><small>${rp(P.wage)}/shift</small></div><div class="muted">${P.job}</div>
        <div class="tenaga ${lel ? 'lel' : ''}"><span style="width:${t}%"></span><em>${lel ? '😴 lelah · ' : ''}tenaga ${t}%</em></div>
        <div class="shifts">${D.SHIFTS.map((h, i) => `<button data-s="${i}" class="${s.jadwal[id][i] ? 'on' : ''}"><b>${h.name}</b><small>${h.jam}</small></button>`).join('')}</div></div></div>`; }).join('') || '<div class="box">Belum ada pegawai. Rekrut Ucup, Sari, atau Bang Jali di tab Upgrade.</div>'}
      ${ids.length ? '<button class="big-btn teal" data-a="auto">✨ Atur otomatis</button>' : ''}
      ${ids.length && ids.length < semua.length ? `<p class="muted" style="margin-top:10px">Bisa direkrut di tab Upgrade: ${semua.filter(x => !ids.includes(x)).map(x => D.STAFF[x].name).join(', ')}.</p>` : ''}`;
    const ulang = () => { this.app.save(); this.jadwalTab(body); };
    body.querySelectorAll('.peg [data-s]').forEach(b => b.onclick = () => { const id = b.closest('.peg').dataset.p, sh = +b.dataset.s; G.aturShift(s, id, sh, !s.jadwal[id][sh]); this.app.audio.play('tap'); ulang(); });
    const a = body.querySelector('[data-a="auto"]'); if (a) a.onclick = () => { G.jadwalOtomatis(s); this.app.audio.play('accept'); track('jadwal_ubah', { cara: 'otomatis', day: s.day }); ulang(); };
  },
};
