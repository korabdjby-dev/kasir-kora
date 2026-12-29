// Order anter di Kora POS (Anter.gs). Pesanan dari order.html muncul di sini, kasir cek uangnya, terus jadi transaksi QRIS biasa.
// Numpang fungsi di index.html (S, call, save, flush, nextNo, menuBy). Kalau file ini gagal dimuat, kasir tetap jalan tanpa order anter.
var AP = (function () {
  var s = { list: [], mati: false, sibuk: false, tolak: '', bunyi: {}, ac: null };
  function ada(k) { return S.trx.some(function (t) { return t.id === 'ANTER-' + k; }); }
  function nunggu() { return s.list.filter(function (o) { return !ada(o.kode); }); }
  function aktif() { return !!(S.pin && S.setup && S.shift && S.shift.stokIn && !s.mati); }
  function bunyi() {
    try {
      var A = window.AudioContext || window.webkitAudioContext, c = s.ac || (s.ac = new A());
      if (c.state === 'suspended') c.resume();
      [0, .22, .44].forEach(function (d) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = 990; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(.3, c.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + d + .18); o.start(c.currentTime + d); o.stop(c.currentTime + d + .2); });
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  }
  function muat() {
    if (!aktif() || s.sibuk) return;
    s.sibuk = true; var ry = S.shift.rayon;
    call('getPesanan', [S.pin, ry], function (d) {
      s.sibuk = false; if (!d || !Array.isArray(d.list)) return; if (!S.shift || S.shift.rayon !== ry) { s.list = []; return; }
      var dulu = JSON.stringify(s.list), baru = d.list.filter(function (o) { return !s.bunyi[o.kode] && !ada(o.kode); });
      s.list = d.list; baru.forEach(function (o) { s.bunyi[o.kode] = 1; });
      if (baru.length) { bunyi(); toast('Order anter baru dari ' + baru[0].nama); }
      if (dulu !== JSON.stringify(s.list) && (S.screen === 'order' || S.screen === 'antrian')) render();
    }, function (e) { s.sibuk = false; if (/tidak dikenal/i.test(e.message || '')) s.mati = true; });   // server belum dipasang
  }
  function baris(o) { return Object.keys(o.items).map(function (k) { return o.items[k] + '× ' + k; }).concat(o.gratis ? [o.gratis + '× ' + o.menuGratis + ' (GRATIS)'] : []); }
  // Nama menu di server huruf besar semua, di sini ngikut tulisan KORA SETTING
  function samain(k) { var m = S.setup.menu.filter(function (x) { return x.nama.toUpperCase() === k; })[0]; return m ? m.nama : k; }
  function bayar(kode) {
    var o = nunggu().filter(function (x) { return x.kode === kode; })[0]; if (!o || !S.shift) return;
    if (!confirm('Cek dulu di aplikasi bank/merchant.\nUang ' + rp(o.total + o.ongkir) + ' dari ' + o.nama + ' udah masuk?')) return;
    if (ada(kode)) return;
    var items = {}; Object.keys(o.items).forEach(function (k) { items[samain(k)] = o.items[k]; });
    var t = { id: 'ANTER-' + kode, no: nextNo(), waktu: new Date().toISOString(), tanggal: S.shift.tanggal, rayon: S.shift.rayon, nama: S.shift.nama, shift: S.shift.shift,
      payment: 'QR', items: items, cust: o.nama + ' (ANTER)', lines: baris(o), totalCup: o.cup, total: o.total, diterima: 0, kembalian: 0,
      anter: { titik: o.titik, alamat: o.alamat, ongkir: o.ongkir, hp: o.hp, km: o.km, jauh: o.jauh } };
    if (o.gratis) t.promo = { menu: o.menuGratis, qty: o.gratis };
    S.shift.counter = t.no; S.trx.push(t); S.queue.push(t); save(); render(); toast('#' + t.no + ' masuk antrean bar'); flush();
  }
  function tolak(kode) {
    var o = nunggu().filter(function (x) { return x.kode === kode; })[0]; if (!o || s.tolak) return;
    if (!confirm('Tolak order ' + o.nama + '? Kalau uangnya udah masuk, jangan ditolak dulu.')) return;
    s.tolak = kode; render();
    call('tolakPesanan', [S.pin, kode, S.shift.nama], function () { s.tolak = ''; s.list = s.list.filter(function (x) { return x.kode !== kode; }); render(); toast('Order ditolak'); },
      function (e) { s.tolak = ''; render(); toast(e.message || 'Gagal, cek sinyal'); });
  }
  function tujuan(a) {
    var g = 'min-height:44px;text-decoration:none;display:flex;align-items:center;justify-content:center;font-size:14px;padding:0 10px';
    return '<div style="font-size:14px">' + (a.km != null ? 'Sekitar ' + String(a.km).replace('.', ',') + ' km' : 'Sampai ' + esc(a.jauh) + ' km') + (a.alamat ? ' · ' + esc(a.alamat) : '') + '<br>Ongkir <b>' + rp(a.ongkir) + '</b>, udah masuk QRIS</div>' +
      '<div class="two">' + (/^-?[\d.]+,-?[\d.]+$/.test(a.titik) ? '<a class="chip" style="' + g + '" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + a.titik + '">Buka titik</a>' : '') +
      '<a class="chip" style="' + g + '" target="_blank" rel="noopener" href="https://wa.me/62' + String(a.hp).replace(/\D/g, '').replace(/^0/, '') + '">Chat pembeli</a></div>';
  }
  return {
    muat: muat, bayar: bayar, tolak: tolak, n: function () { return aktif() ? nunggu().length : 0; },
    lupa: function () { s.list = []; },
    ingat: function () {
      var n = this.n(); if (!n) return '';
      return '<button class="card" style="width:100%;text-align:left;background:#ffd23f;border-color:#ffd23f;color:#1d1410;font-size:15px" onclick="go(\'antrian\')"><b>' + n + ' order anter nunggu dicek ›</b></button>';
    },
    kartu: function () {
      return !aktif() ? '' : nunggu().map(function (o) {
        return '<div class="card" style="border-color:#ffd23f;border-width:3px"><div class="row"><span class="big" style="font-size:22px">' + esc(o.nama) + '</span><span class="warn">Belum dibayar</span></div>' +
          '<div style="font-size:14px">' + esc(baris(o).join(' · ')) + '</div><div class="row"><span class="lbl">QRIS yang harus masuk</span><b style="font-size:22px;color:#ab0808">' + rp(o.total + o.ongkir) + '</b></div>' + tujuan(o) +
          '<button class="btn" style="min-height:48px" onclick="AP.bayar(\'' + esc(o.kode) + '\')">Udah bayar, bikin</button>' +
          '<button class="link" style="min-height:44px" onclick="AP.tolak(\'' + esc(o.kode) + '\')"' + (s.tolak ? ' disabled' : '') + '>' + (s.tolak === o.kode ? 'Nolak…' : 'Tolak') + '</button></div>';
      }).join('');
    },
    tujuan: function (t) { return t.anter ? tujuan(t.anter) : ''; }
  };
})();
