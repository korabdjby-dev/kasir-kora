// Master Kora > Member > Link tree. Datanya dari getLinkTree (LinkTree.gs). Pakai P, call, tabs, esc, render dari pantau.html.
var LT = (function () {
  var ALAMAT = 'https://korabdjby-dev.github.io/kasir-kora/link.html';
  var TOMBOL = { MENU: 'See the menu', ANTER: 'Get it delivered', POIN: 'Check your points', LOKASI: 'Find us', EVENT: 'Event & wedding', WA: 'Book us (WhatsApp)', IG: 'Follow us (Instagram)' };
  var ASAL = { IG: 'Instagram', TIKTOK: 'TikTok', QR: 'Scan QR', WA: 'WhatsApp', FB: 'Facebook', LAIN: 'Lainnya / nggak ketahuan' };
  var SEBAR = [['Bio Instagram', ''], ['Bio TikTok', '?s=tt'], ['QR', '?s=qr'], ['WhatsApp', '?s=wa'], ['Facebook', '?s=fb']];
  var s = { buka: false, hari: 7, d: {}, jam: {}, err: '' };
  var n = function (x) { return Number(x || 0).toLocaleString('id-ID'); };
  var tgl = function (x, o) { var p = x.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('id-ID', o || { day: 'numeric', month: 'short' }); };

  function batang(judul, nama, isi, kosong) {
    var k = Object.keys(nama).sort(function (a, b) { return (isi[b] || 0) - (isi[a] || 0); }), total = k.reduce(function (a, x) { return a + (isi[x] || 0); }, 0);
    return '<div class="card"><div class="h">' + judul + '</div>' + (total ? k.map(function (x) {
      var v = isi[x] || 0, pct = Math.round(v / total * 100);
      return '<div style="margin-bottom:10px"><div class="row" style="font-size:14px"><span>' + esc(nama[x]) + '</span><span><b>' + n(v) + '</b> <span class="muted">' + pct + '%</span></span></div><div class="bar"><i style="width:' + pct + '%"></i></div></div>';
    }).join('') : '<div class="muted">' + kosong + '</div>') + '</div>';
  }
  s.pilih = function () {
    return '<div class="sub"><button class="' + (s.buka ? '' : 'on') + '" onclick="LT.ke(false)">Member</button><button class="' + (s.buka ? 'on' : '') + '" onclick="LT.ke(true)">Link tree</button></div>';
  };
  s.ke = function (x) { s.buka = x; render(); muat(); };
  s.rentang = function (h) { s.hari = h; s.err = ''; render(); s.muat(); };
  s.muat = function () {
    var h = s.hari;
    if (s.d[h] && Date.now() - s.jam[h] < 60000) return;   // Master nyegarin tiap 15 detik, yang ini cukup semenit sekali
    s.jam[h] = Date.now();
    call('getLinkTree', [P.pin, h]).then(function (d) { s.d[h] = d; s.err = ''; P.online = true; localStorage.setItem('kp_pin', P.pin); })
      .catch(function (e) {
        if (/PIN/i.test(e.message)) { s.d = {}; s.buka = false; localStorage.removeItem('kp_pin'); P.pin = ''; P.err = 'PIN salah'; render(); return; }
        s.err = e.message || 'cek sinyal'; P.online = false;
      }).then(function () { if (P.pin && P.view === 'member' && s.buka && h === s.hari) render(); });
  };
  s.salin = function (b, x) {
    var t = ALAMAT + x, oke = function () { b.textContent = 'Kesalin'; setTimeout(function () { b.textContent = 'Salin'; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(oke, function () { b.textContent = 'Gagal, tekan lama link-nya'; });
  };
  s.render = function (a) {
    var d = s.d[s.hari];
    var html = '<div class="top"><div class="row"><div><img class="logo" src="logo.png" alt="KORA"><div class="small"><span class="live' + (P.online ? '' : ' off') + '"></span>' + (d ? (P.online ? 'Update ' : 'Offline · data terakhir ') + esc(d.update) : 'Memuat…') + '</div></div></div>' + tabs() +
      '<div class="small" style="margin-top:12px">Link tree · ' + (s.hari === 1 ? 'hari ini' : s.hari + ' hari terakhir') + '</div>' +
      '<div class="big">' + (d ? n(d.buka) : '-') + ' <span style="font-size:18px">kunjungan</span></div>' +
      '<div class="split"><div class="pill"><span class="small">Perkiraan orang</span><b>' + (d ? n(d.orang) : '-') + '</b></div><div class="pill"><span class="small">Tombol dipencet</span><b>' + (d ? n(d.klik) + '×' : '-') + '</b></div></div></div>' +
      '<div class="wrap">' + s.pilih() + '<div class="sub">' + [[1, 'Hari ini'], [7, '7 hari'], [30, '30 hari']].map(function (x) { return '<button class="' + (s.hari === x[0] ? 'on' : '') + '" onclick="LT.rentang(' + x[0] + ')">' + x[1] + '</button>'; }).join('') + '</div>';
    if (!d) { a.innerHTML = html + '<div class="muted" style="text-align:center">' + (s.err ? 'Belum kebaca: ' + esc(s.err) : 'Memuat data…') + '</div></div>'; return; }
    html += batang('Tombol yang dipencet', TOMBOL, d.tombol, 'Belum ada yang mencet.') + batang('Datang dari', ASAL, d.asal, 'Belum ada kunjungan.');
    if (d.perHari.length > 1) {
      var maks = Math.max.apply(null, d.perHari.map(function (x) { return x.buka; }).concat([1])), akhir = d.perHari.length - 1;
      html += '<div class="card"><div class="h">Kunjungan per hari</div><div class="chart">' + d.perHari.map(function (x) {
        return '<div class="' + (x.buka ? '' : 'empty') + '" style="height:' + Math.round(x.buka / maks * 100) + '%" title="' + tgl(x.tgl) + ': ' + x.buka + ' kunjungan, ' + x.orang + ' orang"></div>'; }).join('') +
        '</div><div class="axis"><span>' + tgl(d.perHari[0].tgl) + '</span><span>paling rame ' + n(maks) + '</span><span>' + tgl(d.perHari[akhir].tgl) + '</span></div></div>';
    }
    html += '<div class="card"><div class="h">Link buat tiap tempat</div>' + SEBAR.map(function (x) {
      return '<div class="line" style="align-items:center;gap:10px"><div style="min-width:0"><b>' + x[0] + '</b><div class="muted" style="overflow-wrap:anywhere">' + ALAMAT.slice(8) + x[1] + '</div></div><button class="tag w" style="border:0;min-height:44px;padding:0 14px;color:#1d1410" onclick="LT.salin(this,\'' + x[1] + '\')">Salin</button></div>'; }).join('') +
      '<div class="muted" style="margin-top:8px">Link di bio IG nggak perlu diganti.</div></div>';
    a.innerHTML = html + '<div class="muted" style="text-align:center">' + (d.mulai ? 'Dihitung sejak ' + tgl(d.mulai, { day: 'numeric', month: 'long', year: 'numeric' }) + '. ' : '') +
      'Buka lagi dalam 30 menit dihitung satu kunjungan. Jumlah orang dikira-kira dari HP-nya, jadi satu orang pakai dua HP kehitung dua.</div></div>';
  };
  return s;
})();
