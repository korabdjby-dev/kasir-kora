// Halaman pesanan event, dipakai bareng Master Kora (pantau.html) dan Kora Finance (finance.html)
// EV.pasang({ call, pin, render, mode: 'master' | 'finance', onPin })
var EV = (function () {
  var S = { d: null, err: '', laci: null, sibuk: false, saring: '', bln: '' }, C = {};
  var BLNP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rp(n) { n = Math.round(Number(n || 0)); return (n < 0 ? '-Rp' : 'Rp') + Math.abs(n).toLocaleString('id-ID'); }
  function titik(v) { var d = String(v == null ? '' : v).replace(/\D/g, '').replace(/^0+(?=\d)/, ''); return d ? Number(d).toLocaleString('id-ID') : ''; }
  function angka(v) { var d = String(v == null ? '' : v).replace(/\D/g, ''); return d === '' ? '' : Number(d); }
  function judul(s) { return String(s).toLowerCase().replace(/(^|[\s-])\S/g, function (c) { return c.toUpperCase(); }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function hariIni() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function tgl(s, opsi) { if (!s) return ''; var p = s.slice(0, 10).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('id-ID', opsi || { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
  function sisaHari(s) { var a = s.split('-'), b = hariIni().split('-'); return Math.round((Date.UTC(+a[0], a[1] - 1, +a[2]) - Date.UTC(+b[0], b[1] - 1, +b[2])) / 864e5); }
  function kodeBaru() { var h = 'BCDFGHJKLMNPQRSTVWXZ', r = crypto.getRandomValues(new Uint32Array(5)), s = ''; for (var i = 0; i < 5; i++) s += h[r[i] % 20]; return s; }
  function cari(k) { return S.d.list.filter(function (x) { return x.kode === k; })[0]; }
  function nama(o) { return o.nama ? esc(o.nama) : 'Kode ' + esc(o.kode); }
  function oleh() { try { return localStorage.getItem('kp_oleh') || ''; } catch (e) { return ''; } }

  var CSS = '.ev-b{border:0;border-radius:12px;padding:13px 14px;font-size:15px;font-weight:700;background:#ab0808;color:#fbf4e6;min-height:46px}.ev-b.t{background:#fff;color:#ab0808;border:1.5px solid #ab0808}.ev-b.p{background:none;color:#6b5a4a}.ev-b:disabled{opacity:.5}' +
    '.ev-t{display:flex;gap:8px;margin-top:12px}.ev-t .ev-b{flex:1}.ev-s{font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px;white-space:nowrap}.ev-s.CALON{background:#ffe7b3;color:#6b4500}.ev-s.DEAL{background:#dbe7ff;color:#173f9c}.ev-s.LUNAS{background:#dcefd9;color:#14602a}.ev-s.BATAL{background:#eee;color:#666}' +
    '.ev-l{display:flex;justify-content:space-between;gap:12px;padding:4px 0;font-size:14px;font-variant-numeric:tabular-nums}.ev-l span:last-child,.ev-l b:last-child{white-space:nowrap}.ev-l.g{border-top:1px solid #eadcc4;margin-top:4px;padding-top:8px;font-weight:700}.ev-l.u{font-size:17px;color:#14602a}.ev-l.u.m{color:#ab0808}' +
    '.ev-n{font-size:17px;font-weight:700}.ev-i{background:#ffe7b3;border-radius:12px;padding:10px 12px;font-size:14px}.ev-o{background:#dcefd9;border-radius:12px;padding:10px 12px;font-size:14px}.ev-e{color:#ab0808;font-size:14px;font-weight:600}' +
    '.ev-f{display:flex;gap:6px;overflow-x:auto}.ev-f button{flex:0 0 auto;border:1.5px solid #eadcc4;background:#fff;color:#1d1410;border-radius:12px;padding:10px 12px;font-size:14px;font-weight:700;min-height:44px}.ev-f button.on{background:#1d1410;border-color:#1d1410;color:#fbf4e6}' +
    '.ev-alas{position:fixed;inset:0;background:rgba(29,20,16,.55);z-index:20;display:flex;align-items:flex-end;justify-content:center}.ev-laci{background:#fbf4e6;color:#1d1410;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px}' +
    '.ev-laci h2{margin:0;font-size:20px}.ev-laci label{display:block;font-size:13px;font-weight:600}.ev-laci label input,.ev-laci select,.ev-laci textarea{display:block;width:100%;min-width:0;margin-top:5px;padding:12px;border:1.5px solid #eadcc4;border-radius:12px;background:#fff;font:400 16px/1.3 inherit;font-family:inherit;color:#1d1410;-webkit-appearance:none;appearance:none}' +
    '.ev-laci label.ck{display:flex;align-items:center;gap:10px;font-size:14px;min-height:44px}.ev-laci label.ck input{width:22px;height:22px;margin:0;padding:0;-webkit-appearance:auto;appearance:auto}.ev-2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}' +
    '.ev-m{display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:8px;align-items:center;font-size:14px;margin-top:6px}.ev-m input{width:100%;padding:10px;border:1.5px solid #eadcc4;border-radius:12px;background:#fff;font-size:16px;text-align:right}.ev-x{background:none;border:0;font-size:24px;width:44px;height:44px;color:#6b5a4a}' +
    '.ev-r summary{cursor:pointer;font-size:14px;font-weight:700;color:#ab0808;padding:10px 0 4px}';

  function gagal(e) {
    S.sibuk = false;
    if (/^PIN salah/i.test(e.message)) return C.onPin();
    S.err = /fetch|network|load failed/i.test(e.message) ? 'Sinyal putus. Coba lagi.' : /tidak dikenal/i.test(e.message) ? 'Server belum dipasang buat fitur ini.' : e.message; C.render();
  }
  function muat() { return C.call('getEvent', [C.pin()]).then(function (d) { S.d = d; if (!S.laci) { S.err = ''; C.render(); } }).catch(function (e) { if (!S.laci) gagal(e); }); }

  function L(a, b, k) { return '<div class="ev-l ' + (k || '') + '"><span>' + a + '</span><span>' + b + '</span></div>'; }
  function hitungan(o) {
    var h = o.hitung, m = o.biayaManual || {}, kira = function (k, t) { return t + (m[k] == null ? ' <span class="muted">perkiraan</span>' : ''); };
    var s = o.item.map(function (x) { return L(x[1] + ' ' + esc(judul(x[0])) + ' <span class="muted">× ' + rp(x[2]) + '</span>', rp(x[1] * x[2])); }).join('');
    if (h.disk) s += L('Diskon ' + h.disk + '%', '-' + rp(Math.round(h.normal * h.disk / 100)));
    if (h.vendor) s += L('Harga vendor EO/WO ' + h.vendor + '%', '-' + rp(h.normal - Math.round(h.normal * h.disk / 100) - h.nego - h.total));
    if (h.nego) s += L('Potongan nego', '-' + rp(h.nego));
    s += L('Klien bayar', rp(h.total), 'g');
    s += L('Bahan dan cup', '-' + rp(h.bahan)) + L('Cadangan bahan <span class="muted">perkiraan</span>', '-' + rp(h.cadangan)) + L(kira('es', 'Es batu'), '-' + rp(h.es)) + L('Crew', '-' + rp(h.crew)) + L(kira('transport', 'Transport'), '-' + rp(h.transport));
    if (h.lain) s += L('Biaya lain', '-' + rp(h.lain));
    return s + L(o.status === 'BATAL' ? 'Untung kalau jadi' : 'Untung', rp(h.untung), 'g u' + (h.untung < 0 ? ' m' : ''));
  }
  function kartu(o) {
    var h = o.hitung, n = o.tgl ? sisaHari(o.tgl) : null, aktif = o.status !== 'BATAL', fin = C.mode === 'finance';
    var kapan = o.tgl ? esc(tgl(o.tgl)) + (aktif && n >= 0 && n <= 14 ? ' · ' + (n ? n + ' hari lagi' : 'hari ini') : aktif && n < 0 ? ' · udah lewat' : '') : 'Tanggal belum pasti';
    var s = '<div class="card"><div class="row"><span class="ev-n">' + nama(o) + '</span><span class="ev-s ' + o.status + '">' + { CALON: 'Calon', DEAL: 'Udah DP', LUNAS: 'Lunas', BATAL: 'Batal' }[o.status] + '</span></div>' +
      '<div class="muted" style="font-size:13px;line-height:1.5;margin:4px 0 8px">' + kapan + '<br>' + (o.lokasi ? esc(o.lokasi) : 'Lokasi belum pasti') + ' · ' + h.cup + ' cup' + (o.nama ? '<br>Kode ' + esc(o.kode) : '') + (o.sumber === 'WEB' ? ' · dari web ' + esc(tgl(o.masuk, { day: 'numeric', month: 'short' }) + ' ' + o.masuk.slice(11)) : ' · dicatat manual') + '</div>';
    if (o.catatan) s += '<div class="ev-i" style="margin-bottom:8px">' + esc(o.catatan) + '</div>';
    if (fin) s += L('Klien bayar', rp(h.total)) + L('Untung', rp(h.untung), 'u' + (h.untung < 0 ? ' m' : '')) + '<details class="ev-r"><summary>Lihat hitungan</summary>' + hitungan(o) + '</details>';
    else s += hitungan(o);
    if (o.dp) {
      s += '<div style="margin-top:8px;background:#fbf4e6;border-radius:12px;padding:8px 12px">' + L('DP masuk <span class="muted">' + esc(tgl(o.tglDp, { day: 'numeric', month: 'short' })) + ' · ' + esc(judul(o.bayarDp)) + '</span>', rp(o.dp));
      if (o.lunas) s += L('Pelunasan <span class="muted">' + esc(tgl(o.tglLunas, { day: 'numeric', month: 'short' })) + ' · ' + esc(judul(o.bayarLunas)) + '</span>', rp(o.lunas));
      if (o.status === 'DEAL') s += L('<b>Sisa tagihan</b>', '<b>' + rp(h.total - o.dp) + '</b>');
      if (o.status === 'BATAL') s += L('Dibalikin ke klien', '-' + rp(o.balik)) + L('<b>Uang yang tetap masuk</b>', '<b>' + rp(o.dp + o.lunas - o.balik) + '</b>');
      s += '</div>';
    }
    var k = '\'' + o.kode + '\'';
    s += '<div class="ev-t">' + (o.status === 'CALON' ? '<button class="ev-b" onclick="EV.buka(\'dp\',' + k + ')">ACC, DP masuk</button>' : o.status === 'DEAL' ? '<button class="ev-b" onclick="EV.buka(\'lunas\',' + k + ')">Pelunasan masuk</button>' : '') +
      (fin && o.status !== 'DEAL' ? '' : '<button class="ev-b t" onclick="EV.buka(\'' + (aktif ? 'ubah' : 'mundur') + '\',' + k + ')">' + (aktif ? 'Ubah' : 'Nggak jadi batal') + '</button>') + '</div>';
    if (o.hp && aktif) s += '<div style="margin-top:10px"><a style="color:#ab0808;font-weight:700;font-size:14px" target="_blank" rel="noopener" href="https://wa.me/62' + esc(o.hp.replace(/^0/, '')) + '">Chat WA ' + esc(o.hp) + '</a></div>';
    return s + '</div>';
  }
  function urut(a, b) { return (a.tgl || '9999').localeCompare(b.tgl || '9999') || b.masuk.localeCompare(a.masuk); }
  function jum(l, f) { return l.reduce(function (a, o) { return a + f(o); }, 0); }

  function html() {
    if (!S.d) return S.err ? '<div class="ev-e" role="alert">' + esc(S.err) + '</div><button class="ev-b t" onclick="EV.muat()">Coba lagi</button>' : '<div class="muted" style="text-align:center">Memuat pesanan event…</div>';
    return (S.oke ? '<div class="ev-o" role="status">' + esc(S.oke) + '</div>' : '') + (S.err && !S.laci ? '<div class="ev-e" role="alert">' + esc(S.err) + '</div>' : '') + (C.mode === 'finance' ? htmlFinance() : htmlMaster());
  }
  function htmlMaster() {
    var l = S.d.list, st = function (s) { return l.filter(function (o) { return o.status === s; }).sort(urut); };
    var calon = st('CALON'), deal = st('DEAL'), lunas = st('LUNAS').reverse(), batal = st('BATAL').reverse(), pilih = { '': calon.concat(deal), CALON: calon, DEAL: deal, LUNAS: lunas, BATAL: batal }[S.saring];
    var T = function (o) { return o.hitung.total; }, U = function (o) { return o.hitung.untung; };
    var s = '<div class="card">' + L('Calon, belum pasti <span class="muted">' + calon.length + ' pesanan</span>', rp(jum(calon, T))) + L('Untungnya kalau jadi', rp(jum(calon, U))) +
      L('Udah DP <span class="muted">' + deal.length + ' pesanan</span>', rp(jum(deal, T)), 'g') + L('Untungnya', rp(jum(deal, U))) + '</div>';
    s += '<button class="ev-b" onclick="EV.buka(\'baru\')">Catat pesanan manual</button>';
    s += '<div class="ev-f">' + [['', 'Jalan', calon.length + deal.length], ['CALON', 'Calon', calon.length], ['DEAL', 'Udah DP', deal.length], ['LUNAS', 'Lunas', lunas.length], ['BATAL', 'Batal', batal.length]].map(function (x) {
      return '<button class="' + (S.saring === x[0] ? 'on' : '') + '" aria-pressed="' + (S.saring === x[0]) + '" onclick="EV.saring(\'' + x[0] + '\')">' + x[1] + ' ' + x[2] + '</button>'; }).join('') + '</div>';
    return s + (pilih.map(kartu).join('') || '<div class="card muted">' + (S.saring ? 'Belum ada.' : 'Belum ada pesanan. Pesanan dari halaman event otomatis muncul di sini.') + '</div>');
  }
  function htmlFinance() {
    var b = S.bln || hariIni().slice(0, 7), l = S.d.list.filter(function (o) { return o.dp > 0; }), di = function (t) { return t && t.slice(0, 7) === b; }, kas = [];
    l.forEach(function (o) {
      if (di(o.tglDp)) kas.push([o.tglDp, nama(o) + ' · DP', o.dp, o.bayarDp]);
      if (o.lunas && di(o.tglLunas)) kas.push([o.tglLunas, nama(o) + ' · pelunasan', o.lunas, o.bayarLunas]);
      if (o.balik && di(o.tglBatal)) kas.push([o.tglBatal, nama(o) + ' · dibalikin', -o.balik, '']);
    });
    kas.sort(function (x, y) { return y[0].localeCompare(x[0]); });
    var acara = l.filter(function (o) { return o.status !== 'BATAL' && di(o.tgl); }), deal = l.filter(function (o) { return o.status === 'DEAL'; }).sort(urut);
    var lain = l.filter(function (o) { return o.status !== 'DEAL' && (di(o.tgl) || di(o.tglDp) || di(o.tglLunas) || di(o.tglBatal)); }).sort(urut);
    var s = '<div class="row"><b>Event ' + BLNP[+b.slice(5) - 1] + ' ' + b.slice(0, 4) + '</b><input type="month" aria-label="Bulan" value="' + b + '" onchange="EV.bulan(this.value)" style="border:1.5px solid #eadcc4;border-radius:12px;padding:10px;background:#fff;font-size:15px"></div>';
    s += '<div class="card"><div class="h">Uang masuk bulan ini</div>' + (kas.map(function (x) { return L(x[1] + '<br><span class="muted">' + esc(tgl(x[0], { day: 'numeric', month: 'short' })) + (x[3] ? ' · ' + esc(judul(x[3])) : '') + '</span>', rp(x[2])); }).join('') || '<div class="muted">Belum ada.</div>') +
      L('Total', rp(jum(kas, function (x) { return x[2]; })), 'g') + L('Belum dilunasin, semua acara', rp(jum(deal, function (o) { return o.hitung.total - o.dp; }))) + '</div>';
    s += '<div class="card"><div class="h">Acara bulan ini</div>' + L('Jumlah acara', acara.length) + L('Klien bayar', rp(jum(acara, function (o) { return o.hitung.total; }))) + L('Biaya', '-' + rp(jum(acara, function (o) { return o.hitung.total - o.hitung.untung; }))) +
      L('Untung', rp(jum(acara, function (o) { return o.hitung.untung; })), 'g u') + '<div class="muted" style="margin-top:6px">Kepisah dari omzet gerobak dan belum masuk DIVIDE.</div></div>';
    if (deal.length) s += '<b>Nunggu pelunasan</b>' + deal.map(kartu).join('');
    if (lain.length) s += '<b>Lunas dan batal bulan ini</b>' + lain.map(kartu).join('');
    return s;
  }

  // ===== Laci =====
  function F(k, label, v, opsi) { return '<label>' + label + '<input data-e="' + k + '" value="' + esc(v) + '" autocomplete="off" ' + (opsi || '') + '></label>'; }
  function uang(k, label, v, opsi) { return F(k, label, titik(v), 'inputmode="numeric" oninput="this.value=EV.titik(this.value)" ' + (opsi || '')); }
  var METODE = '<label>Masuk lewat<select data-e="metode"><option>Transfer</option><option>QRIS</option><option>Cash</option></select></label>';
  function buka(jenis, kode) {
    var o = kode && cari(kode), h = '', t = '', ok = 'Simpan', by = F('oleh', jenis === 'dp' ? 'Siapa yang ACC' : 'Siapa yang ngubah', oleh(), 'maxlength="20"');
    S.err = ''; S.oke = '';
    if (jenis === 'dp') {
      t = 'ACC, DP masuk'; ok = 'ACC';
      h = '<div>' + nama(o) + ', ' + o.hitung.cup + ' cup, total <b>' + rp(o.hitung.total) + '</b></div>' + uang('jumlah', 'DP yang masuk (Rp)', o.dpSaran) + '<div class="ev-2">' + F('tglUang', 'Tanggal masuk', hariIni(), 'type="date" max="' + hariIni() + '"') + METODE + '</div>' +
        '<div class="ev-2">' + F('nama', 'Nama klien', o.nama, 'maxlength="60"') + F('tgl', 'Tanggal acara', o.tgl, 'type="date"') + '</div>' + by + '<div class="muted">Abis di-ACC, pesanan ini masuk Kora Finance.</div>';
    } else if (jenis === 'lunas') {
      t = 'Pelunasan masuk'; ok = 'Lunas';
      h = '<div>' + nama(o) + ', sisa tagihan <b>' + rp(o.hitung.total - o.dp) + '</b></div><div class="ev-2">' + F('tglUang', 'Tanggal masuk', hariIni(), 'type="date" max="' + hariIni() + '"') + METODE + '</div>' + by;
    } else if (jenis === 'batal') {
      t = 'Batalin pesanan'; ok = 'Batalin';
      h = '<div>' + nama(o) + ', ' + rp(o.hitung.total) + '</div>' + (o.dp ? '<div>Uang yang udah masuk ' + rp(o.dp + o.lunas) + '. Kalau hangus, isi 0.</div>' + uang('balik', 'Uang yang dibalikin ke klien (Rp)', '') : '<div>Belum ada uang masuk, jadi tinggal dibatalin.</div>') + by;
    } else if (jenis === 'mundur') {
      t = o.status === 'BATAL' ? 'Nggak jadi batal' : o.status === 'LUNAS' && o.lunas ? 'Batalin pelunasan' : 'Batalin ACC'; ok = 'Ya, balikin';
      h = '<div>' + (o.status === 'BATAL' ? 'Pesanan ini aktif lagi kayak sebelum dibatalin.' : o.status === 'LUNAS' && o.lunas ? 'Catatan pelunasan ' + rp(o.lunas) + ' dihapus, statusnya balik ke udah DP.' : 'Catatan DP ' + rp(o.dp) + ' dihapus, pesanan balik jadi calon dan ilang dari Finance.') + '</div>' + by;
    } else {
      var b = o ? o.biayaManual : {}, q = {}, hh = o ? o.hitung : null; if (o) o.item.forEach(function (x) { q[x[0]] = x[1]; });
      var daftar = S.d.menu.filter(function (m) { return m.event || q[m.nama]; }); Object.keys(q).forEach(function (n) { if (!daftar.some(function (m) { return m.nama === n; })) daftar.push({ nama: n, harga: 0 }); });
      var oto = function (k) { return 'placeholder="' + (hh && b[k] == null ? titik(hh[k]) + ' (otomatis)' : 'otomatis') + '"'; };
      t = o ? 'Ubah pesanan' : 'Pesanan baru';
      h = F('nama', 'Nama klien atau EO/WO', o ? o.nama : '', 'maxlength="60"') + '<div class="ev-2">' + F('hp', 'Nomor WA', o ? o.hp : '', 'inputmode="tel" maxlength="20"') + F('tgl', 'Tanggal acara', o ? o.tgl : '', 'type="date"') + '</div>' + F('lokasi', 'Lokasi', o ? o.lokasi : '', 'maxlength="120"') +
        '<div><b style="font-size:13px">Jumlah cup</b>' + daftar.map(function (m) { return '<label class="ev-m" style="display:grid;font-weight:400">' + esc(judul(m.nama)) + '<input data-q="' + esc(m.nama) + '" inputmode="numeric" style="margin:0" value="' + (q[m.nama] || '') + '" placeholder="0"></label>'; }).join('') + '</div>' +
        '<label class="ck"><input type="checkbox" data-e="vendor"' + (hh && hh.vendor ? ' checked' : '') + '>Harga vendor EO/WO, potong 10% lagi (mulai 100 cup)</label>' + uang('nego', 'Potongan nego (Rp)', hh && hh.nego ? hh.nego : '', 'placeholder="0"') +
        '<div><b style="font-size:13px">Biaya</b><div class="muted">Kosongin kalau mau pakai perkiraan otomatis.</div></div><div class="ev-2">' + uang('crew', 'Crew', b.crew, oto('crew')) + uang('transport', 'Transport', b.transport, oto('transport')) + uang('es', 'Es batu', b.es, oto('es')) + uang('lain', 'Biaya lain', b.lain, 'placeholder="0"') + '</div>' +
        '<label>Catatan<textarea data-e="catatan" maxlength="300" rows="2">' + esc(o ? o.catatan : '') + '</textarea></label>' + by;
    }
    S.laci = { jenis: jenis, o: o, kode: o ? o.kode : kodeBaru(), html: h, judul: t, ok: ok };
    gambar(); var e = document.querySelector('.ev-laci'); if (e) e.focus();
  }
  // Laci digambar sekali di luar #app, jadi isian nggak ilang waktu halaman di belakangnya dimuat ulang
  function gambar() {
    var el = document.getElementById('ev-laci'); if (!el) { el = document.createElement('div'); el.id = 'ev-laci'; document.body.appendChild(el); }
    var x = S.laci; var isi = function (h) { if (window.HL) HL.isi(el, h); else el.innerHTML = h; };
    if (!x) { isi(''); return; }
    var k = x.o && '\'' + x.o.kode + '\'';
    isi('<div class="ev-alas" onclick="if(event.target===this)EV.tutup()"><div class="ev-laci" role="dialog" aria-modal="true" aria-label="' + x.judul + '" tabindex="-1"><div class="row"><h2>' + x.judul + '</h2><button class="ev-x" aria-label="Tutup" onclick="EV.tutup()">×</button></div>' + x.html +
      '<div class="ev-e" id="ev-err" role="alert"></div><button class="ev-b" id="ev-ok" onclick="EV.simpan()">' + x.ok + '</button>' +
      (x.jenis === 'ubah' ? '<div class="ev-t" style="margin:0"><button class="ev-b t" onclick="EV.buka(\'batal\',' + k + ')">Batalin pesanan</button>' + (x.o.dp ? '<button class="ev-b t" onclick="EV.buka(\'mundur\',' + k + ')">' + (x.o.lunas ? 'Salah catat pelunasan' : 'Salah ACC') + '</button>' : '') + '</div>' : '') + '</div></div>');
  }
  function tutup() { if (S.sibuk) return; S.laci = null; gambar(); C.render(); }
  function simpan() {
    if (S.sibuk) return;
    var x = S.laci, o = x.o, v = {}, d = { kode: x.kode }, el = document.getElementById('ev-laci'), salah = function (t) { document.getElementById('ev-err').textContent = t; };
    [].forEach.call(el.querySelectorAll('[data-e]'), function (e) { v[e.getAttribute('data-e')] = e.type === 'checkbox' ? e.checked : e.value.trim(); });
    d.oleh = v.oleh; if (!d.oleh) return salah('Isi dulu namanya, biar ketauan siapa yang nyatet.');
    try { localStorage.setItem('kp_oleh', d.oleh); } catch (e) {}
    if (x.jenis === 'dp') {
      d.jumlah = angka(v.jumlah); d.total = o.hitung.total; d.tglUang = v.tglUang; d.metode = v.metode; d.nama = v.nama; d.tgl = v.tgl;
      if (!d.jumlah) return salah('Isi DP yang masuk.'); if (d.jumlah > d.total) return salah('DP lebih gede dari totalnya.'); if (!d.tgl) return salah('Isi tanggal acaranya.');
    } else if (x.jenis === 'lunas') { d.jumlah = o.hitung.total - o.dp; d.tglUang = v.tglUang; d.metode = v.metode; }
    else if (x.jenis === 'batal') { if (o.dp) { d.balik = angka(v.balik); if (d.balik === '') return salah('Isi uang yang dibalikin. Kalau hangus, isi 0.'); } }
    else if (x.jenis !== 'mundur') {
      ['nama', 'hp', 'tgl', 'lokasi', 'vendor', 'catatan'].forEach(function (k) { d[k] = v[k]; });
      d.nego = angka(v.nego) || 0; d.biaya = { crew: angka(v.crew), transport: angka(v.transport), es: angka(v.es), lain: angka(v.lain) }; d.items = {};
      [].forEach.call(el.querySelectorAll('[data-q]'), function (e) { var n = angka(e.value); if (n) d.items[e.getAttribute('data-q')] = n; });
      if (!Object.keys(d.items).length) return salah('Isi jumlah cup-nya dulu.');
    }
    S.sibuk = true; salah(''); var btn = document.getElementById('ev-ok'); btn.disabled = true; btn.textContent = 'Nyimpen…';
    C.call('ubahEvent', [C.pin(), x.jenis, d]).then(function (r) {
      S.sibuk = false; S.laci = null; S.d = r; S.err = ''; gambar();
      S.oke = { dp: 'Udah di-ACC, sekarang masuk Kora Finance.', lunas: 'Pelunasan kecatat.', batal: 'Pesanan dibatalin.', mundur: 'Udah dibalikin.', baru: 'Pesanan kecatat.', ubah: 'Perubahan kesimpan.' }[x.jenis];
      C.render(); window.scrollTo(0, 0);
    }).catch(function (e) {
      S.sibuk = false; if (/^PIN salah/i.test(e.message)) { S.laci = null; gambar(); return C.onPin(); }
      btn.disabled = false; btn.textContent = x.ok; salah(/fetch|network|load failed/i.test(e.message) ? 'Sinyal putus. Pencet lagi, nggak bakal kecatat dobel.' : e.message);
      if (/berubah|udah/.test(e.message)) muat();
    });
  }
  return {
    pasang: function (c) { C = c; var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); },
    html: html, muat: muat, buka: buka, tutup: tutup, simpan: simpan, titik: titik, kode: kodeBaru,
    saring: function (x) { S.saring = x; S.oke = ''; C.render(); }, bulan: function (x) { if (x) { S.bln = x; C.render(); } }, lupa: function () { S.d = null; S.oke = ''; S.laci = null; gambar(); }, data: function () { return S.d; }, galat: function () { return !!S.err; }, kosongPesan: function () { S.oke = ''; }
  };
})();
