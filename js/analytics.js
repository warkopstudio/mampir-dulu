// ============================================================
//  MAMPIR DULU! — PENCATAT UJI (Google Analytics 4)
//  Aktif hanya bila CONFIG.gaId diisi di js/data.js.
// ============================================================
import { CONFIG, VERSION } from './data.js';

let on = false;
export function initAnalytics() {
  const id = (CONFIG.gaId || '').trim();
  if (!/^G-[A-Z0-9]+$/i.test(id)) return;
  // jangan catat uji lokal / mode debug supaya data pemain asli bersih
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname) || /[?&]debug/.test(location.search) || location.protocol === 'file:') return;
  on = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', id, { app_version: VERSION });
  const sc = document.createElement('script'); sc.async = true; sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.appendChild(sc);
}
export function track(name, params = {}) {
  if (!on || !window.gtag) return;
  try { window.gtag('event', name, { ...params, app_version: VERSION }); } catch (e) { }
}
// kirim saat tab ditutup (beacon)
export function trackExit(params) {
  if (!on || !window.gtag) return;
  try { window.gtag('event', 'quit_point', { ...params, transport_type: 'beacon', app_version: VERSION }); } catch (e) { }
}
