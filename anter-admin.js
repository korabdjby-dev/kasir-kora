// Saklar order anter di Master Kora > Hari ini (Anter.gs). Pakai P, call, esc, render dari pantau.html.
var AN = (function () {
  var s = { d: null, err: '', sibuk: '', jam: 0 }, E = {};
  function gagal(e, muat) {
    s.sibuk = '';
    if (/^PIN salah/i.test(e.message)) return;   // layar utama yang ngurus PIN
    if (/tidak dikenal/i.test(e.message)) { s.d = null; s.err = ''; return; }   // server belum dipasang: kartunya nggak usah tampil
    s.err = /fetch|network|load failed/i.test(e.message) ? 'Sinyal putus. ' + (muat ? '' : 'Belum keganti, coba lagi.') : e.message; E.render();
  }
  function muat() {
    if (s.sibuk || Date.now() - s.jam < 30000) return;
    s.jam = Date.now();
    var pin = E.pin(); E.call('getSaklarAnter', [pin]).then(function (d) { if (s.sibuk || E.pin() !== pin) return; s.d = d; s.err = ''; E.render(); }).catch(function (e) { if (!s.sibuk) gagal(e, true); });
  }
  function ganti(k) {
    if (s.sibuk || !s.d) return;
    var pin = E.pin(); s.sibuk = k; s.err = ''; E.render();
    E.call('ubahAnter', [pin, k, !s.d[k]]).then(function (d) { s.sibuk = ''; if (E.pin() !== pin) return; s.d = d; s.jam = Date.now(); E.render(); }).catch(gagal);
  }
  function pin() {
    var x = prompt('PIN buat Kora Delivery, 6 angka. Kasih ke yang nganter aja.'); if (x == null || s.sibuk) return;
    var p = E.pin(); s.sibuk = 'pin'; s.err = ''; E.render();
    E.call('setPinAntar', [p, x.trim()]).then(function (d) { s.sibuk = ''; if (E.pin() !== p) return; s.d = d; E.render(); alert('PIN Kora Delivery udah diganti. Yang lagi masuk pakai PIN lama harus masuk ulang.'); }).catch(function (e) { gagal(e); });
  }
  function baris(k, jud, ket) {
    var on = s.d[k], sb = s.sibuk === k;
    return '<button role="switch" aria-checked="' + on + '" onclick="AN.ganti(\'' + k + '\')"' + (s.sibuk ? ' disabled' : '') + ' style="display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%;min-height:56px;padding:6px 0;border:0;background:none;color:#1d1410;text-align:left;font-size:15px">' +
      '<span><b>' + jud + '</b><br><span class="muted">' + (sb ? 'Nyimpen…' : ket) + '</span></span><span aria-hidden="true" style="flex:none;width:52px;height:30px;padding:3px;border-radius:99px;background:' + (on ? '#ab0808' : '#cdbfa9') + (sb ? ';opacity:.5' : '') + '"><i style="display:block;width:24px;height:24px;border-radius:50%;background:#fff;margin-left:' + (on ? '22px' : '0') + '"></i></span></button>';
  }
  return {
    pasang: function (e) { E = e; }, muat: muat, ganti: ganti, pin: pin,
    lupa: function () { s.d = null; s.err = ''; s.sibuk = ''; s.jam = 0; },
    html: function () {
      if (!s.d) return s.err ? '<div class="card" data-v="anter"><div class="h">Delivery</div><div class="muted">Belum kebaca: ' + esc(s.err) + '</div></div>' : '';
      var j = s.d.jam[0] + '.00 sampai ' + s.d.jam[1] + '.00';
      return '<div class="card" data-v="anter"><div class="h">Delivery</div>' +
        baris('order', 'Terima order', !s.d.order ? 'Mati, pembeli lihat tulisan tutup' : s.d.buka ? 'Lagi buka sampai jam ' + s.d.jam[1] + '.00' : s.d.jamBuka ? 'Nyala, tapi Kora POS belum kebuka di outlet' : 'Nyala, kebuka tiap jam ' + j) +
        baris('hujan', 'Rain Club', s.d.hujan ? (s.d.order ? 'Nyala' : 'Nyala, tapi order lagi mati') + ', mati sendiri jam ' + s.d.jam[1] + '.00' : 'Nyalain pas hujan, promonya langsung tampil') +
        '<button onclick="AN.pin()"' + (s.sibuk ? ' disabled' : '') + ' style="display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%;min-height:56px;padding:6px 0;border:0;background:none;color:#1d1410;text-align:left;font-size:15px"><span><b>PIN Kora Delivery</b><br><span class="muted">' + (s.sibuk === 'pin' ? 'Nyimpen…' : s.d.pinAntar ? 'Udah punya PIN sendiri' : 'Masih pakai PIN utama') + '</span></span><b style="color:#ab0808">' + (s.d.pinAntar ? 'Ganti' : 'Bikin') + '</b></button>' +
        (s.err ? '<div class="err" role="alert" style="text-align:left">' + esc(s.err) + '</div>' : '') + '</div>';
    }
  };
})();
