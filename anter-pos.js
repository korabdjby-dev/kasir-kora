// Order anter di Kora POS (Anter.gs). Kalau konfirmasi otomatis nyala di server, yang dateng ke sini cuma pesanan lunas dan langsung masuk antrean.
// Kalau nggak, bayarnya di tempat (cash atau QRIS): pesanannya nunggu di sini sampai kasir nerima. Dua-duanya jadi transaksi biasa.
// Numpang fungsi di index.html (S, call, save, flush, nextNo, menuBy). Kalau file ini gagal dimuat, kasir tetap jalan tanpa order anter.
var AP = (function () {
  var s = { list: [], mati: false, sibuk: false, tolak: '', bunyi: {}, ac: null, tunggu: 0, auto: false, belum: [] };
  function ada(k) { return S.trx.some(function (t) { return t.id === 'ANTER-' + k; }); }
  function nunggu() { return s.list.filter(function (o) { return !ada(o.kode); }); }
  function lagiBayar() { return s.belum.filter(function (o) { return !ada(o.kode); }); }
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
      var dulu = JSON.stringify([s.list, s.tunggu, s.belum, s.antar]), baru = d.list.filter(function (o) { return !s.bunyi[o.kode] && !ada(o.kode); });
      s.list = d.list; baru.forEach(function (o) { s.bunyi[o.kode] = 1; });
      ikut(d.antar || {});
      s.auto = !!d.otomatis; s.tunggu = Number(d.tunggu) || 0; s.belum = Array.isArray(d.belum) ? d.belum : [];
      if (s.auto) nunggu().filter(function (o) { return o.lunas; }).forEach(masuk);
      if (baru.length) { bunyi(); toast('Delivery baru dari ' + baru[0].nama + (s.auto ? ', udah lunas' : '')); }
      if ((baru.length || dulu !== JSON.stringify([s.list, s.tunggu, s.belum, s.antar])) && (S.screen === 'order' || S.screen === 'antrian')) render();
    }, function (e) { s.sibuk = false; if (/tidak dikenal/i.test(e.message || '')) s.mati = true; });   // server belum dipasang
  }
  // Dipencet dari Kora Delivery: tanda berangkat, nama, dan cara bayarnya disamain di sini
  function ikut(antar) {
    s.antar = antar; if (s.tuker) return; var ubah = false;
    S.trx.forEach(function (t) {
      var a = t.anter && !t.batal && antar[String(t.id).slice(6)]; if (!a || S.queue.some(function (q) { return q.id === t.id; })) return;
      if (!t.diambil) { t.diambil = new Date().toISOString(); t.ambilOk = true; ubah = true; }
      if (t.payment !== a.bayar || t.anter.s !== a.s || (a.kurir && t.anter.kurir !== a.kurir)) { t.payment = a.bayar; t.anter.s = a.s; if (a.kurir) t.anter.kurir = a.kurir; ubah = true; }
    });
    if (ubah) save();
  }
  function baris(o) { return Object.keys(o.items).map(function (k) { return o.items[k] + '× ' + k; }).concat(o.gratis ? [o.gratis + '× ' + o.menuGratis + ' (GRATIS)'] : []); }
  // Nama menu di server huruf besar semua, di sini ngikut tulisan KORA SETTING
  function samain(k) { var m = S.setup.menu.filter(function (x) { return x.nama.toUpperCase() === k; })[0]; return m ? m.nama : k; }
  function bayar(kode) {
    var o = nunggu().concat(lagiBayar()).filter(function (x) { return x.kode === kode; })[0]; if (!o || !S.shift) return;
    if (o.ditempat && (o.baru || o.gagal) && !confirm('Chat ' + o.nama + ' udah dibales, dan alamatnya bener?')) return;
    if (!o.ditempat && !confirm('Cek dulu di aplikasi bank/merchant.\nUang ' + rp(o.total + o.ongkir) + ' dari ' + o.nama + ' udah masuk?')) return;
    if (ada(kode)) return;
    masuk(o); render(); toast('#' + S.shift.counter + ' masuk antrean bar');
  }
  function masuk(o) {
    var items = {}; Object.keys(o.items).forEach(function (k) { items[samain(k)] = o.items[k]; });
    var t = { id: 'ANTER-' + o.kode, no: nextNo(), waktu: new Date().toISOString(), tanggal: S.shift.tanggal, rayon: S.shift.rayon, nama: S.shift.nama, shift: S.shift.shift,
      payment: o.bayar === 'CASH' ? 'CASH' : 'QR', items: items, cust: o.nama + ' (DELIVERY)', lines: baris(o), totalCup: o.cup, total: o.total, diterima: 0, kembalian: 0,
      anter: { titik: o.titik, alamat: o.alamat, ongkir: o.ongkir, hp: o.hp, km: o.km, jauh: o.jauh, ditempat: !!o.ditempat, tagih: o.total + o.ongkir, lunas: !!o.lunas, midtrans: !!o.midtrans, kurir: S.shift.kurir || '' } };
    if (o.gratis) t.promo = { menu: o.menuGratis, qty: o.gratis };
    S.shift.counter = t.no; S.trx.push(t); S.queue.push(t); save(); flush();
  }
  function tolak(kode) {
    var o = nunggu().filter(function (x) { return x.kode === kode; })[0]; if (!o || s.tolak) return;
    if (!confirm('Tolak order ' + o.nama + '?' + (o.ditempat ? '' : ' Kalau uangnya udah masuk, jangan ditolak dulu.'))) return;
    s.tolak = kode; render();
    call('tolakPesanan', [S.pin, kode, S.shift.nama], function () { s.tolak = ''; s.list = s.list.filter(function (x) { return x.kode !== kode; }); render(); toast('Order ditolak'); },
      function (e) { s.tolak = ''; render(); toast(e.message || 'Gagal, cek sinyal'); });
  }
  // Yang nganter: dipilih waktu buka shift, bisa diganti di tab Delivery. Berlaku buat delivery sesudahnya. Nama yang pernah dipakai diinget di HP ini.
  function rapi(x) { return String(x || '').replace(/[<>"&]/g, '').trim().slice(0, 30).toUpperCase(); }
  function kenal() { try { return JSON.parse(localStorage.getItem('anterNama')) || []; } catch (e) { return []; } }
  function kurir(x) {
    x = rapi(x); if (!x) return '';
    try { localStorage.setItem('anterNama', JSON.stringify([x].concat(kenal().filter(function (n) { return n !== x; })).slice(0, 8))); } catch (e) {}
    return x;
  }
  function cara(p) { return p === 'CASH' ? 'cash' : 'QRIS'; }
  // Di tempat ternyata bayarnya ganti cara
  function tuker(id) {
    var t = S.trx.filter(function (x) { return x.id === id; })[0]; if (!t || t.batal || s.tuker) return;
    if (S.queue.some(function (q) { return q.id === id; })) return toast('Tunggu transaksinya terkirim dulu');
    var ke = t.payment === 'CASH' ? 'QR' : 'CASH';
    if (!confirm(t.cust + ' jadinya bayar ' + cara(ke) + '?')) return;
    s.tuker = id; render();
    call('ubahBayar', [S.pin, id, ke, 'dari Kora POS'], function () { s.tuker = ''; t.payment = ke; save(); render(); toast('Diganti ke ' + cara(ke)); }, function (e) { s.tuker = ''; render(); toast(e.message || 'Gagal, cek sinyal'); });
  }
  // Belum selesai = uangnya belum dipegang. Shift ditahan dulu.
  function gantung() { return S.trx.filter(function (t) { return t.anter && t.anter.ditempat && !t.batal && t.anter.s !== 'SELESAI'; }); }
  // Kalau yang nganter nggak pakai Kora Delivery, kasir yang nandain
  function lunas(id) {
    var t = S.trx.filter(function (x) { return x.id === id; })[0]; if (!t || t.batal || s.tuker) return;
    if (!t.ambilOk) return toast('Tunggu tanda berangkatnya terkirim dulu');
    if (!confirm('Uang ' + rp(t.anter.tagih) + ' ' + cara(t.payment) + ' dari ' + t.cust + ' udah dipegang?')) return;
    s.tuker = id; render();
    call('antarJalan', [S.pin, id.slice(6), 'SELESAI', t.anter.kurir || S.shift.kurir || S.shift.nama, t.payment], function () { s.tuker = ''; t.anter.s = 'SELESAI'; save(); render(); }, function (e) { s.tuker = ''; render(); toast(e.message || 'Gagal, cek sinyal'); });
  }
  function tujuan(a, bayar) {
    var g = 'min-height:44px;text-decoration:none;display:flex;align-items:center;justify-content:center;font-size:14px;padding:0 10px';
    return '<div style="font-size:14px">' + (a.km != null ? 'Sekitar ' + String(a.km).replace('.', ',') + ' km' : 'Sampai ' + esc(a.jauh) + ' km') + (a.alamat ? ' · ' + esc(a.alamat) : '') + (a.ditempat ? bayar ? '<br>Tagih <b>' + rp(a.tagih) + ' ' + cara(bayar) + '</b>, udah sama ongkir ' + rp(a.ongkir) : '' : '<br>Ongkir <b>' + rp(a.ongkir) + '</b>, udah masuk QRIS') + (a.kurir ? '<br>Yang nganter <b>' + esc(a.kurir) + '</b>' : '') + '</div>' +
      '<div class="two">' + (/^-?[\d.]+,-?[\d.]+$/.test(a.titik) ? '<a class="chip" style="' + g + '" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + a.titik + '">Buka titik</a>' : '') +
      '<a class="chip" style="' + g + '" target="_blank" rel="noopener" href="https://wa.me/62' + String(a.hp).replace(/\D/g, '').replace(/^0/, '') + '">Chat pembeli</a></div>';
  }
  return {
    muat: muat, bayar: bayar, tolak: tolak, n: function () { return aktif() ? nunggu().length : 0; },
    lupa: function () { s.list = []; s.belum = []; s.tunggu = 0; },
    tunggu: function () { return aktif() ? s.tunggu : 0; },
    kurir: kurir, tuker: tuker, lunas: lunas, gantung: function () { return gantung().length; },
    tahap: function (t) { var a = t.anter || {}; return (a.s === 'SELESAI' ? 'Selesai' : a.s === 'NYAMPE' ? 'Udah nyampe' : 'Lagi di jalan') + (a.kurir ? ', ' + esc(a.kurir) : ''); },
    cara: function (t) { return t.anter && t.anter.ditempat ? '<button class="link" style="min-height:44px;font-size:13px" onclick="AP.tuker(\'' + esc(t.id) + '\')"' + (s.tuker ? ' disabled' : '') + '>' + (s.tuker === t.id ? 'Ganti…' : 'Bayar ' + cara(t.payment) + ', ganti?') + '</button>' + (t.anter.s === 'SELESAI' ? '' : '<button class="link" style="min-height:44px;font-size:13px;font-weight:700;color:#ab0808" onclick="AP.lunas(\'' + esc(t.id) + '\')"' + (s.tuker ? ' disabled' : '') + '>Udah dibayar</button>') : ''; },
    ganti: function () { var x = prompt('Siapa yang nganter delivery sekarang?', S.shift.kurir || kenal()[0] || ''); if (x == null) return; S.shift.kurir = kurir(x); save(); render(); },
    pilih: function () {
      return '<label class="lbl" for="kurir">Yang nganter delivery (boleh nyusul)</label><input class="inp" id="kurir" list="kurirAda" maxlength="30" autocomplete="off" placeholder="Nama crew">' +
        '<datalist id="kurirAda">' + kenal().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
    },
    ingat: function () {
      var n = this.n(); if (!n) return '';
      return '<button class="card" style="width:100%;text-align:left;background:#ffd23f;border-color:#ffd23f;color:#1d1410;font-size:15px" onclick="bukaAntrian(true)"><b>' + n + ' delivery baru nunggu diterima ›</b></button>';
    },
    kartu: function () {
      if (!aktif()) return '';
      return '<div class="card"><div class="row"><span style="font-size:14px">Yang nganter: <b>' + (S.shift.kurir ? esc(S.shift.kurir) : 'belum diisi') + '</b></span><button class="chip" style="min-height:44px;padding:0 14px" onclick="AP.ganti()">' + (S.shift.kurir ? 'Ganti' : 'Isi') + '</button></div>' +
        (s.tunggu ? '<span class="small" style="color:#5c4b44;opacity:1">' + s.tunggu + ' pembeli lagi bayar. Masuk sendiri kalau udah lunas.</span>' : '') +
        lagiBayar().map(function (o) { return '<div class="row" style="border-top:1px solid #eadfcb;padding-top:8px;font-size:14px"><span>' + esc(o.nama) + ' · <b>' + rp(o.total + o.ongkir) + '</b></span><button class="link" style="min-height:44px;font-size:13px" onclick="AP.bayar(\'' + esc(o.kode) + '\')">Udah masuk tapi belum lanjut?</button></div>'; }).join('') + '</div>' + nunggu().map(function (o) {
        return '<div class="card" style="border-color:#ffd23f;border-width:3px"><div class="row"><span class="big" style="font-size:22px">' + esc(o.nama) + '</span><span class="warn">' + (o.ditempat ? 'Baru' : 'Belum dibayar') + '</span></div>' +
          '<div style="font-size:14px">' + esc(baris(o).join(' · ')) + '</div>' + (o.ditempat && (o.gagal || o.baru) ? '<div style="background:#ffd23f;border-radius:10px;padding:9px 12px;font-size:14px;font-weight:700">' + (o.gagal ? 'Pernah batal ' + o.gagal + ' kali' : 'Pembeli baru') + ', chat dulu sebelum dibikin</div>' : '') + '<div class="row"><span class="lbl">' + (o.ditempat ? 'Bayar di tempat, ' + cara(o.bayar) : 'QRIS yang harus masuk') + '</span><b style="font-size:22px;color:#ab0808">' + rp(o.total + o.ongkir) + '</b></div>' + tujuan(o) +
          '<button class="btn" style="min-height:48px" onclick="AP.bayar(\'' + esc(o.kode) + '\')">' + (o.ditempat ? 'Terima, bikin' : 'Udah bayar, bikin') + '</button>' +
          '<button class="link" style="min-height:44px" onclick="AP.tolak(\'' + esc(o.kode) + '\')"' + (s.tolak ? ' disabled' : '') + '>' + (s.tolak === o.kode ? 'Nolak…' : 'Tolak') + '</button></div>';
      }).join('');
    },
    tujuan: function (t) { return t.anter ? tujuan(t.anter, t.payment) : ''; }
  };
})();
