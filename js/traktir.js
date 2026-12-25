/* TOMBOL TRAKTIR PAK RT
   Berkas yang sama dipakai di laman littlefindsbylia dan tiga game (Bertahan Sampai Gajian, Mampir Dulu!, Sandal Emak).
   Pak RT digambar dengan kode: berkedip, mengibas ekor, melirik mangkuk kosongnya, dan kaget kalau diketuk.
   Traktir.html({ teks, ket, klik, id }) mengembalikan HTML. Warna diatur pemakainya lewat --tk-latar, --tk-teks, --tk-garis, --tk-u. */
(function () {
  'use strict';
  const TAUTAN = 'https://trakteer.id/littlefindsbylia';
  const G = '#4A2530', OR = '#F79A3E', TUA = '#CF6A28', KR = '#FFE8CC';
  const css = `
.traktir{display:flex;align-items:flex-end;justify-content:center;gap:calc(var(--tk-u,1px)*8);max-width:100%;text-align:left}
.traktir *{box-sizing:border-box}
.traktir .tk-kucing{flex:none;display:block;width:calc(var(--tk-u,1px)*88);height:calc(var(--tk-u,1px)*68);min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.traktir .tk-kucing svg{display:block;width:100%;height:100%;max-width:none;overflow:visible;fill:none;stroke:none;pointer-events:none}
.traktir .tk-sisi{min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:calc(var(--tk-u,1px)*5)}
.traktir .tk-ket{color:var(--tk-ket,inherit);font-size:calc(var(--tk-u,1px)*15);line-height:1.35}
.traktir .tk-tombol{display:inline-flex;align-items:center;justify-content:center;min-height:calc(var(--tk-u,1px)*44);padding:calc(var(--tk-u,1px)*6) calc(var(--tk-u,1px)*18);border-radius:999px;border:calc(var(--tk-u,1px)*2) solid var(--tk-garis,#F6C987);background:var(--tk-latar,transparent);color:var(--tk-teks,#fff);text-decoration:none;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .15s}
.traktir .tk-tombol span{font-size:calc(var(--tk-u,1px)*16);font-weight:800;line-height:1.2}
.traktir .tk-tombol:active{transform:scale(.97)}
.tk-badan{transform-origin:70px 106px;animation:tk-napas 3.4s ease-in-out infinite}
.tk-ekor{transform-origin:42px 98px;animation:tk-ekor 3.4s ease-in-out infinite}
.tk-kepala{transform-origin:70px 74px;animation:tk-kepala 9s ease-in-out infinite}
.tk-kupingL{transform-origin:46px 26px;animation:tk-kupingL 6.5s infinite}
.tk-kupingR{transform-origin:94px 26px;animation:tk-kupingR 8.2s infinite}
.tk-kelopak{transform:translateY(-10px);animation:tk-kedip 4.6s infinite}
.tk-bola{animation:tk-lirik 9s ease-in-out infinite;transition:transform .2s}
.tk-tangan{transform-origin:88px 94px;animation:tk-ketuk 9s infinite}
.tk-isi{transform-origin:127px 92px;transform:scale(0);transition:transform .3s cubic-bezier(.3,1.7,.5,1)}
@keyframes tk-napas{50%{transform:scale(1.012,.985)}}
@keyframes tk-ekor{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(11deg)}}
@keyframes tk-kepala{0%,48%,78%,100%{transform:none}54%,72%{transform:rotate(5deg) translateY(1px)}}
@keyframes tk-kupingL{0%,90%,100%{transform:none}93%{transform:rotate(-13deg)}96%{transform:rotate(4deg)}}
@keyframes tk-kupingR{0%,60%,70%,100%{transform:none}63%{transform:rotate(13deg)}66%{transform:rotate(-4deg)}}
@keyframes tk-kedip{0%,91%,100%{transform:translateY(-10px)}94%,96%{transform:translateY(0)}}
@keyframes tk-lirik{0%,46%,80%,100%{transform:none}52%,74%{transform:translate(4px,2.5px)}}
@keyframes tk-ketuk{0%,56%,72%,100%{transform:none}59%,65%{transform:rotate(-20deg)}62%,68%{transform:none}}
@keyframes tk-loncat{0%{transform:none}14%{transform:scale(1.08,.88)}40%{transform:translateY(-13px) scale(.95,1.07)}66%{transform:scale(1.07,.92)}82%,100%{transform:none}}
.traktir:has(.tk-tombol:hover) .tk-isi,.traktir:has(.tk-tombol:active) .tk-isi,.traktir:has(.tk-tombol:focus-visible) .tk-isi,.traktir.tk-kenyang .tk-isi{transform:none}
.traktir:has(.tk-tombol:hover) .tk-kelopak,.traktir:has(.tk-tombol:active) .tk-kelopak,.traktir.tk-kenyang .tk-kelopak{animation:none;transform:translateY(-15px)}
.traktir:has(.tk-tombol:hover) .tk-bola,.traktir:has(.tk-tombol:active) .tk-bola,.traktir.tk-kenyang .tk-bola{animation:none;transform:translate(4px,3px)}
.traktir:has(.tk-tombol:hover) .tk-ekor,.traktir.tk-kenyang .tk-ekor{animation-duration:.9s}
.traktir.tk-kaget .tk-badan{animation:tk-loncat .62s ease-out}
.traktir.tk-kaget .tk-kelopak{animation:none;transform:translateY(-22px)}
.traktir.tk-kaget .tk-bola{animation:none;transform:scale(.62)}
.tk-bola{transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:reduce){.traktir svg *,.traktir.tk-kaget .tk-badan{animation:none!important;transition:none!important}.traktir .tk-tombol{transition:none}}`;
  const gaya = document.createElement('style'); gaya.textContent = css; document.head.appendChild(gaya);

  // garis luar: warna isi + garis gelap; lapis = lapisan krem di belakang supaya Pak RT terbaca di latar gelap maupun terang
  const BADAN = 'M48 66C30 76 25 98 34 105C36 107 104 107 106 105C115 98 110 76 92 66Z';
  const KEPALA = 'M70 15C96 15 109 33 109 50C109 68 92 78 70 78C48 78 31 68 31 50C31 33 44 15 70 15Z';
  const KL = 'M37 37L38 9Q39 4 43.5 6.5L62 19Z', KR_ = 'M103 37L102 9Q101 4 96.5 6.5L78 19Z';
  const EKOR = 'M46 97C24 102 9 92 12 74C13 66 19 63 24 65';
  const MANGKUK = 'M108 91H146L141 105Q140 107 137.5 107H116.5Q114 107 113 105Z';
  let nomor = 0;
  function kucing() {
    const n = 'tkm' + (++nomor);
    const mata = (x, i) => `<clipPath id="${n}${i}"><ellipse cx="${x}" cy="47" rx="12.2" ry="10.7"/></clipPath><g clip-path="url(#${n}${i})"><ellipse cx="${x}" cy="47" rx="10.5" ry="9" fill="#fff"/><g class="tk-bola"><circle cx="${x + 1}" cy="48.5" r="6" fill="${G}"/><circle cx="${x + 3.2}" cy="46.3" r="2" fill="#fff"/></g><ellipse cx="${x}" cy="47" rx="10.5" ry="9" stroke="${G}" stroke-width="2.6"/><g class="tk-kelopak"><path fill="${OR}" stroke="${G}" stroke-width="3" d="M${x - 16} 28h32v27h-32z"/></g></g>`;
    const siluet = `<g stroke="#FFF9EE" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" fill="#FFF9EE"><g class="tk-ekor"><path d="${EKOR}" stroke-width="24" fill="none"/></g><g class="tk-badan"><path d="${BADAN}"/><g class="tk-kepala"><path d="${KEPALA}"/><g class="tk-kupingL"><path d="${KL}"/></g><g class="tk-kupingR"><path d="${KR_}"/></g></g></g><path d="${MANGKUK}"/></g>`;
    return `<svg viewBox="-1 0 150 112" aria-hidden="true">${siluet}
<g stroke-linejoin="round" stroke-linecap="round"><g class="tk-ekor"><path d="${EKOR}" stroke="${G}" stroke-width="16"/><path d="${EKOR}" stroke="${OR}" stroke-width="10.5"/><path d="${EKOR}" stroke="${TUA}" stroke-width="10.5" stroke-linecap="butt" stroke-dasharray="0 14 6 9 6 9 6 60"/></g>
<g class="tk-badan"><path d="${BADAN}" fill="${OR}" stroke="${G}" stroke-width="3.2"/><path d="M70 68C84 68 88 80 86 92C84 102 78 104 70 104C62 104 56 102 54 92C52 80 56 68 70 68Z" fill="${KR}"/><path d="M34 83q8 0 11 4M32 93q8-1 11 2M106 83q-8 0-11 4M108 93q-8-1-11 2" stroke="${TUA}" stroke-width="4.5"/><ellipse cx="54" cy="103" rx="10.5" ry="6" fill="${KR}" stroke="${G}" stroke-width="2.8"/><path d="M51 103v3M57 103v3" stroke="${G}" stroke-width="1.8"/>
<g class="tk-tangan"><ellipse cx="87" cy="103" rx="10.5" ry="6" fill="${KR}" stroke="${G}" stroke-width="2.8"/><path d="M84 103v3M90 103v3" stroke="${G}" stroke-width="1.8"/></g>
<g class="tk-kepala"><g class="tk-kupingL"><path d="${KL}" fill="${OR}" stroke="${G}" stroke-width="3.2"/><path d="M42 30l1-15 11 7z" fill="#FF9B96"/></g><g class="tk-kupingR"><path d="${KR_}" fill="${OR}" stroke="${G}" stroke-width="3.2"/><path d="M98 30l-1-15-11 7z" fill="#FF9B96"/></g>
<path d="${KEPALA}" fill="${OR}"/><path d="M70 53C80 53 92 60 91 66C88 74 80 76.5 70 76.5C60 76.5 52 74 49 66C48 60 60 53 70 53Z" fill="${KR}"/><path d="M57 18.5l2 9M70 17v12M83 18.5l-2 9" stroke="${TUA}" stroke-width="5.5"/><path d="M34 52l6 1M36 62l6-1M106 52l-6 1M104 62l-6-1" stroke="${TUA}" stroke-width="4.5"/><path d="${KEPALA}" stroke="${G}" stroke-width="3.2"/>
${mata(54, 'a')}${mata(86, 'b')}<path d="M47 33.5l12 1.5M93 32l-12 3" stroke="${G}" stroke-width="3.6"/><path d="M66.5 57.5h7L70 61.5z" fill="#F47C6E" stroke="${G}" stroke-width="1.8"/><path d="M61 64.5q4.5 4.5 9 0q4.5 4.5 9 0" stroke="${G}" stroke-width="2.4"/><path d="M38 57l-13-2M39 64l-12 3M102 57l13-2M101 64l12 3" stroke="${G}" stroke-width="1.8"/></g></g>
<g class="tk-isi"><path d="M112 91C113 82 120 79 127 79S141 82 142 91Z" fill="#B5672F" stroke="${G}" stroke-width="2.8"/><path d="M119 86h.1M126 83.5h.1M133 86h.1" stroke="#E8A05C" stroke-width="4.5"/></g>
<path d="${MANGKUK}" fill="#E0483E" stroke="${G}" stroke-width="3"/><path d="M121 99q6-5 11 0l4-3v6l-4-3q-5 5-11 0z" fill="#FFF3DC"/></g></svg>`;
  }
  const aman = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function html(o) {
    o = o || {}; const atr = (n, v) => (v ? ` ${n}="${aman(v)}"` : '');
    return `<div class="traktir"><button type="button" class="tk-kucing" aria-label="Pak RT menunggu di depan mangkuk kosong">${kucing()}</button><div class="tk-sisi">${o.ket ? `<span class="tk-ket">${aman(o.ket)}</span>` : ''}<a class="tk-tombol"${atr('id', o.id)}${atr('data-klik', o.klik)} href="${aman(o.tautan || TAUTAN)}" target="_blank" rel="noopener"><span>${aman(o.teks || 'Traktir Pak RT')}</span></a></div></div>`;
  }
  // diketuk: kaget dan meloncat. Tombolnya ditekan: mangkuknya terisi sebentar.
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('.tk-kucing,.tk-tombol'); if (!t) return;
    const w = t.closest('.traktir'), k = t.classList.contains('tk-kucing') ? 'tk-kaget' : 'tk-kenyang';
    w.classList.remove('tk-kaget', 'tk-kenyang'); void w.offsetWidth; w.classList.add(k);
    clearTimeout(w._tk); w._tk = setTimeout(() => w.classList.remove(k), k === 'tk-kaget' ? 900 : 6000);
  });
  window.Traktir = { html, tautan: TAUTAN };
})();
