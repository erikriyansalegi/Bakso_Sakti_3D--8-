/* boot.js - importmap sudah statis di index.html (lokal) / index_cdn.html (CDN). Di sini hanya memuat main.js dan menampilkan error. */
(async function () {
  const err = m => { const e = document.getElementById('err'); e.style.display = 'block'; e.textContent += m + '\n'; };
  try { document.getElementById('src').textContent = location.pathname.indexOf('cdn') >= 0 ? 'Three.js: CDN (butuh internet)' : 'Three.js: lokal (lib/)'; const m = await import('./main.js'); await m.start(); }
  catch (e) { err('Gagal memuat: ' + (e && e.message || e) + '\nBila Three.js lokal tidak lengkap, buka index_cdn.html lewat server yang sama (http://localhost:8765/index_cdn.html).'); }
})();
