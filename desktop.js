// Master Kora di layar lebar (Mac, PC, iPad miring). Data, PIN, dan tombolnya sama persis kayak versi HP di pantau.html, cuma susunannya yang beda.
// Dipanggil gambar() di pantau.html lewat MD.aktif() dan MD.gambar(). Gayanya di desktop.css, semuanya di bawah html.mac.
var MD = (function () {
  var lebar = window.matchMedia('(min-width:960px)'), polos = window.matchMedia('(display-mode: standalone)'), pasangan = null;
  var simpan = { pin: '', bln: {}, minta: {} };   // omzet harian bulan lain, buat grafik di Hari ini
  var HP = 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover';

  var IK = {
    hari: '<path d="M3 10.5 12 4l9 6.5V20H3z"/><path d="M9 20v-6h6v6"/>', bulan: '<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>', divide: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M16 3.6A9 9 0 0 1 20.4 8H16z"/>',
    member: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.6c2.2 .8 3.5 2.7 3.5 5.4"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7L12.5 6M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1.1-1.3"/>',
    pesanan: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', peluang: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/>', menu: '<path d="M5 9.5h14M6.5 9.5 8 21h8l1.5-11.5M12 9.5 13.5 3H17M7.2 14.5h9.6"/>', barang: '<path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9zM3.5 7.5 12 12l8.5-4.5M12 12v9"/>'
  };
  function ikon(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + IK[k] + '</svg>'; }
  // kunci, tulisan, layar, pilihan di dalam layar
  var NAV = [['Pantau'], ['hari', 'Hari ini', 'hari'], ['bulan', 'Bulanan', 'bulan'], ['divide', 'Divide', 'divide'], ['Pelanggan'], ['member', 'Member', 'member', false], ['link', 'Link tree', 'member', true],
    ['Event'], ['pesanan', 'Pesanan', 'event', false], ['peluang', 'Peluang', 'event', true], ['Kelola'], ['menu', 'Menu dan harga', 'atur', 'menu'], ['barang', 'Barang', 'atur', 'barang']];
  function kini() { return P.view === 'member' ? (LT.buka ? 'link' : 'member') : P.view === 'event' ? (PL.diPeluang() ? 'peluang' : 'pesanan') : P.view === 'atur' ? A.sub : P.view; }
  function ke(k) {
    var n = NAV.filter(function (x) { return x[0] === k && x[1]; })[0]; if (!n || k === kini()) return;
    tipHilang();
    var sama = P.view === n[2]; window.scrollTo(0, 0);
    if (n[2] === 'atur') { A.sub = n[3]; A.pesan = ''; A.err = ''; if (sama) return render(); }
    if (n[2] === 'member') { if (sama) return LT.ke(n[3]); LT.buka = n[3]; }
    if (n[2] === 'event') { PL.pindah(n[3]); if (sama) return; }
    ganti(n[2]);
  }

  // ---------- kerangka ----------
  function sisi() {
    var k = kini(), n = PL.nunggu(), no = 0;
    return '<aside class="sisi"><div class="merek"><img src="icon-pantau-192.png" alt=""><div><b>Master Kora</b><span>BJB2, Banjarbaru</span></div></div><nav aria-label="Menu utama">' + NAV.map(function (x) {
      if (!x[1]) return '<div class="gr">' + x[0] + '</div>';
      no++; return '<button data-v="' + x[0] + '" class="nv' + (x[0] === k ? ' on' : '') + '"' + (x[0] === k ? ' aria-current="page"' : '') + ' title="Tombol ' + no + '" onclick="MD.ke(\'' + x[0] + '\')">' + ikon(x[0]) + '<span>' + x[1] + '</span>' + (x[0] === 'peluang' && n > 0 ? '<em aria-label="' + n + ' nunggu ACC">' + n + '</em>' : '') + '</button>';
    }).join('') + '</nav><div class="bawah">' + htmlPasang() + '<button class="nv" data-v="keluar" onclick="keluar()"><span>Keluar</span></button></div></aside>';
  }
  function safari() { return /Macintosh/.test(navigator.userAgent) && /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Firefox/.test(navigator.userAgent) && !navigator.maxTouchPoints; }
  function htmlPasang() {
    if (polos.matches) return '';
    if (pasangan) return '<button class="psg" onclick="MD.pasang()">Pasang jadi app</button>';
    return safari() ? '<p class="psg-k">Mau jadi app? Di Safari, pilih File, terus Add to Dock.</p>' : '';
  }
  function kepala(judul, ket, alat, jam) {
    return '<header class="kpl"><div><h1>' + judul + '</h1><p>' + ket + '</p></div><div class="alat">' + (alat || '') +
      '<span class="jam" role="status"><span class="live' + (P.online ? '' : ' off') + '"></span>' + (P.online ? (jam ? 'Update ' + esc(String(jam).slice(0, 5)) : 'Memuat') : jam ? 'Offline, data jam ' + esc(String(jam).slice(0, 5)) : 'Offline, lagi nyoba lagi') + '</span></div></header>';
  }
  function pilihTgl(jenis, nilai, maks, fn, label) {
    return '<div class="ptg"><button aria-label="' + (jenis === 'month' ? 'Bulan' : 'Hari') + ' sebelumnya" onclick="MD.geser(-1)">‹</button><input type="' + jenis + '" aria-label="' + label + '" value="' + nilai + '" max="' + maks + '" onchange="' + fn + '(this.value)"><button aria-label="' + (jenis === 'month' ? 'Bulan' : 'Hari') + ' berikutnya" onclick="MD.geser(1)"' + (nilai >= maks ? ' disabled' : '') + '>›</button></div>';
  }
  function badan(isi) { return sisi() + '<main class="isi-mac">' + isi + '</main>'; }

  // ---------- potongan ----------
  function dua(cash, qr) {   // satu batang: Cash dan QRIS
    var t = cash + qr || 1, b = function (w, n, l) { return '<div><i style="background:' + w + '"></i>' + l + '<b class="hit">' + rp(n) + '</b><span>' + Math.round(n / t * 100) + '%</span></div>'; };
    return '<div class="belah" aria-hidden="true"><i data-v="c" style="width:' + cash / t * 100 + '%;background:#ab0808"></i><i data-v="q" style="width:' + qr / t * 100 + '%;background:#d99a00"></i></div><div class="belah-k">' + b('#ab0808', cash, 'Cash') + b('#d99a00', qr, 'QRIS') + '</div>';
  }
  function ubin(k, label, nilai, ket, tambah) { return '<div class="card ubin" data-v="' + k + '"><div class="lb-u">' + label + '</div><div class="nl">' + nilai + '</div><div class="kt">' + ket + '</div>' + (tambah || '') + '</div>'; }
  function cincin(pct) {
    var c = 2 * Math.PI * 26, p = Math.max(0, Math.min(1, pct));
    return '<svg class="cincin" viewBox="0 0 64 64" role="img" aria-label="' + Math.round(pct * 100) + ' persen dari target"><circle cx="32" cy="32" r="26"/><circle class="k" cx="32" cy="32" r="26" style="stroke-dasharray:' + (p * c).toFixed(1) + ' ' + c.toFixed(1) + '"' + (p ? '' : ' visibility="hidden"') + '/><text x="32" y="36.5">' + Math.round(pct * 100) + '%</text></svg>';
  }
  function urutMenu(o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (x, y) { return y[1] - x[1]; }); }
  function menuBar(o, jud, satuan) {
    var l = urutMenu(o), mx = l.length ? l[0][1] : 1, t = l.reduce(function (n, m) { return n + m[1]; }, 0) || 1;
    return '<div class="card" data-v="menu"><div class="h">' + jud + '</div>' + (l.length ? '<div class="mn">' + l.map(function (m) {
      return '<div data-v="' + esc(m[0]) + '" title="' + Math.round(m[1] / t * 100) + '% dari semua cup"><span>' + esc(judul(m[0])) + '</span><div class="bar"><i style="width:' + m[1] / mx * 100 + '%"></i></div><b>' + Number(m[1]).toLocaleString('id-ID') + '</b></div>'; }).join('') + '</div>' : '<div class="kosong">' + satuan + '</div>') + '</div>';
  }
  function hariDari(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function isoDari(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function tick(mx) { var p = Math.pow(10, Math.floor(Math.log(mx) / Math.LN10)), l = [.25, .5, 1, 2, 2.5, 5]; for (var i = 0; i < l.length; i++) if (l[i] * p * 4 >= mx) return l[i] * p; }
  function sumbu(n) { return n >= 1e6 ? String(Math.round(n / 1e4) / 100).replace('.', ',') + ' jt' : rpk(n); }

  // Omzet per hari sebulan. pilih = tanggal yang lagi dibuka, sisanya diredupin
  function grafik(ym, harian, pilih, rata) {
    var n = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), v = [], mx = 0, i;
    for (i = 1; i <= n; i++) { var t = ym + '-' + String(i).padStart(2, '0'), h = harian[t] || { omzet: 0, cup: 0 }; v.push([t, h.omzet, h.cup]); mx = Math.max(mx, h.omzet); }
    if (!mx) return '<div class="kosong">Belum ada penjualan bulan ini.</div>';
    var s = tick(mx), atas = Math.ceil(mx / s) * s, garis = '';
    for (i = 0; i * s <= atas + 1; i++) garis += '<div class="gg" data-v="' + i + '" style="bottom:' + i * s / atas * 100 + '%"><span>' + sumbu(i * s) + '</span></div>';
    return '<div class="gf"><div class="gf-i">' + garis + (rata ? '<div class="rt" style="bottom:' + rata / atas * 100 + '%"><span>rata-rata ' + rpk(rata) + '</span></div>' : '') + '<div class="gf-b">' + v.map(function (x, k) {
      return '<button data-v="' + x[0] + '" data-tip="' + esc(namaHari(x[0])) + '|' + (x[1] ? rp(x[1]) + '|' + x[2] + ' cup' : x[0] > today() ? 'Belum lewat|' : 'Nggak ada penjualan|') + '" aria-label="' + esc(namaHari(x[0])) + ', ' + (x[1] ? rp(x[1]) : 'kosong') + '" class="' + (pilih && pilih !== x[0] ? 'redup' : '') + '"' + (x[0] > today() ? ' disabled' : '') + ' onclick="MD.bukaHari(\'' + x[0] + '\')"><i style="height:' + x[1] / atas * 100 + '%"></i></button>'; }).join('') + '</div></div>' +
      '<div class="gf-x">' + v.map(function (x, k) { return '<span class="' + (pilih === x[0] ? 'on' : '') + '">' + ((k + 1) % 2 || n < 16 || pilih === x[0] ? k + 1 : '') + '</span>'; }).join('') + '</div></div>';
  }
  function harianBulan(ym) {
    if (simpan.pin !== P.pin) simpan = { pin: P.pin, bln: {}, minta: {} };
    if (P.bln && P.bln.ym === ym) simpan.bln[ym] = P.bln.harian;
    var jeda = Date.now() - (simpan.minta[ym] || 0);
    if (!simpan.minta[ym]) { simpan.minta[ym] = Date.now(); if (ym === bulanIni()) return simpan.bln[ym]; jeda = 60001; }   // bulan ini biasanya udah diambilin siapin()
    if (!simpan.bln[ym] && jeda > 60000) {
      simpan.minta[ym] = Date.now(); var pin = P.pin;
      call('getBulanan', [pin, ym]).then(function (d) { if (pin !== P.pin) return; simpan.bln[ym] = d.harian; if (P.view === 'hari' && aktif()) render(); }).catch(function () {});
    }
    return simpan.bln[ym];
  }
  function tipHilang() { if (tip) tip.classList.remove('ada'); }
  function bukaHari(t) { tipHilang(); if (P.view !== 'hari') { P.view = 'hari'; window.scrollTo(0, 0); } P.objek = null; gantiTgl(t); }

  // ---------- layar ----------
  function layarHari(a) {
    var d = P.data, ini = P.tgl === today(), alat = (ini ? '' : '<button class="kc" onclick="gantiTgl(today())">Balik ke hari ini</button>') + pilihTgl('date', P.tgl, today(), 'gantiTgl', 'Tanggal'), k = d ? MK.keadaan(d, ini, new Date().getHours()) : '';
    var html = kepala(ini ? 'Hari ini' : 'Penjualan', esc(namaHari(P.tgl)) + (ini && k ? '<span class="buka ' + k + '">' + { buka: 'Udah jualan', siap: 'Lagi siap-siap', tutup: 'Tutup' }[k] + '</span>' : ''), alat, d && d.update);
    if (!d) { a.innerHTML = badan(html + '<div class="wrap"><div class="muted">Memuat data…</div></div>'); return; }
    var maket = pakaiMaket(), sh = Object.keys(d.shift).sort(), s = sh.length ? d.shift[sh[sh.length - 1]] : null, ym = P.tgl.slice(0, 7), hr = harianBulan(ym), ck = CK.htmlMaster(), cl = CL.htmlMaster(), acc = (ck.match(/>(\d+) nunggu ACC</g) || []).reduce(function (n, x) { return n + parseInt(x.slice(1), 10); }, 0);
    if (hr && (ini || d.trx)) { hr = Object.assign({}, hr); if (ini) hr[P.tgl] = { omzet: d.omzet, cup: d.cup }; }

    // Pembanding: hari yang sama minggu lalu. Hari ini belum selesai, jadi nggak dihitung persennya
    var l = hariDari(P.tgl); l.setDate(l.getDate() - 7); var tl = isoDari(l), dl = hr && (tl.slice(0, 7) === ym ? hr[tl] : null), banding = '';
    if (dl && dl.omzet) { var p = Math.round((d.omzet - dl.omzet) / dl.omzet * 100), nm = l.toLocaleDateString('id-ID', { weekday: 'long' }); banding = ini ? nm + ' minggu lalu total ' + rp(dl.omzet) : '<span class="' + (p >= 0 ? 'up' : 'down') + '">' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%</span> dari ' + nm + ' sebelumnya'; }

    html += '<div class="wrap">' + (acc ? '<button class="info awas" onclick="MD.lihat(\'.closing\')"><b>' + acc + ' hal dari closing nunggu ACC</b><span>Lihat</span></button>' : '') + '<div class="kisi">' +
      '<section class="card k6 utama" data-v="omzet"><div class="lb-u">Omzet</div><div class="big">' + rp(d.omzet) + '</div><div class="kt">' + (banding || '&nbsp;') + '</div>' + dua(d.cash, d.qr) + '</section>' +
      '<div class="k6 tiga">' + ubin('cup', 'Cup terjual', '<span class="hit">' + d.cup + '</span>', sh.length > 1 ? sh.length + ' shift, target ' + d.target + ' per shift' : 'Target ' + d.target + (s ? '<br>' + esc(judul(s.nama)) : ''), cincin(d.target && s ? s.cup / d.target : 0)) +
      ubin('trx', 'Transaksi', '<span class="hit">' + d.trx + '</span>', (d.trx ? (d.cup / d.trx).toFixed(1).replace('.', ',') : '0') + ' cup per transaksi' + (d.batal ? '<br>' + d.batal + ' dibatalin' : '')) +
      ubin('antre', 'Belum diambil', '<span class="hit">' + d.menunggu + '</span>', d.menunggu ? 'orderan masih nunggu' : 'Semua udah diambil') + '</div>' +
      (maket ? '<section class="k7 mkt" data-v="maket"><div class="panggung" id="panggung" data-tetap></div></section>' : '') +
      '<div class="' + (maket ? 'k5' : 'k12') + ' isi-menu">' + menuBar(d.menu, 'Menu terjual', 'Belum ada yang kejual.') + '</div>' +
      '<section class="card k12" data-v="grafik"><div class="h">Omzet ' + esc(blnNama(ym, true)) + '</div>' + (hr ? grafik(ym, hr, P.tgl) : '<div class="gf-t">Grafiknya lagi diambil</div>') + '</section>' +
      '<div class="' + (ck || cl ? 'k7' : 'k12') + '">' + tabelTrx(d.terakhir) + '</div>' + (ck || cl || sh.length > 1 ? '<div class="k5 tumpuk closing">' + (sh.length > 1 ? kartuShift(d) : '') + ck + cl + '</div>' : '') +
      '</div>' + (MK.gagal() ? '' : '<button class="gantirupa" onclick="gantiRupa()">' + (maket ? 'Sembunyiin maket 3D' : 'Tampilin maket 3D') + '</button>') + '</div>';
    a.innerHTML = badan(html) + (P.objek ? laciMaket(d) : '');
  }
  function tabelTrx(l) {
    return '<div class="card" data-v="trx"><div class="h">Transaksi terakhir</div>' + (l.length ? '<table class="tb diam trx"><thead><tr><th>No</th><th>Jam</th><th>Nama</th><th>Pesanan</th><th>Bayar</th><th>Total</th><th>Status</th></tr></thead><tbody>' + l.map(function (t) {
      return '<tr data-v="' + esc(t.shift + '-' + t.no) + '"' + (t.batal ? ' class="btl"' : '') + '><td>' + esc(t.no) + '</td><td>' + esc(t.jam) + '</td><td><b>' + esc(t.cust || '-') + '</b></td><td>' + Object.keys(t.items).map(function (k) { return t.items[k] + ' ' + esc(judul(k)); }).join(', ') + '</td><td>' + (t.pay === 'QR' ? 'QRIS' : 'Cash') + '</td><td><b>' + rp(t.total) + '</b></td><td>' +
        (t.batal ? '<span class="tag x">batal</span>' : t.diambil ? '<span class="tag">diambil</span>' : '<span class="tag w">nunggu</span>') + '</td></tr>'; }).join('') + '</tbody></table>' + (l.length >= 20 ? '<div class="muted" style="margin-top:10px">Cuma 20 transaksi terakhir yang tampil di sini.</div>' : '') : '<div class="kosong">Belum ada transaksi.</div>') + '</div>';
  }

  function layarBulan(a) {
    var d = P.bln, ini = P.ym === bulanIni(), html = kepala('Bulanan', esc(blnNama(P.ym, true)) + (ini ? ', sampai hari ini' : ''), pilihTgl('month', P.ym, bulanIni(), 'gantiBln', 'Bulan'), d && d.update);
    if (!d) { a.innerHTML = badan(html + '<div class="wrap"><div class="muted">Memuat data…</div></div>'); return; }
    var c = d.bulan[0], lalu = d.bulan[1], key = ini ? 'omzetSd' : 'omzet', mx = Math.max.apply(null, d.bulan.map(function (b) { return b[key]; }).concat([1])), p = lalu && lalu[key] ? Math.round((c[key] - lalu[key]) / lalu[key] * 100) : null, ry = Object.keys(d.rayon).sort();
    html += '<div class="wrap"><div class="kisi"><section class="card k6 utama" data-v="omzet"><div class="lb-u">Omzet</div><div class="big">' + rp(c.omzet) + '</div><div class="kt">' + (p === null ? '&nbsp;' : '<span class="' + (p >= 0 ? 'up' : 'down') + '">' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%</span> dari ' + esc(blnNama(lalu.bulan, true)) + (ini ? ' di tanggal yang sama' : '')) + '</div>' + dua(c.cash, c.qr) +
      (c.omzet && Math.abs(c.omzet - c.uang) >= 1000 ? '<div class="muted" style="margin-top:12px">Uang masuk yang dilaporkan ' + rp(c.uang) + ', selisih ' + rp(c.omzet - c.uang) + ' dari omzet menu.</div>' : '') + '</section>' +
      '<div class="k6 tiga">' + ubin('cup', 'Cup terjual', '<span class="hit">' + c.cup.toLocaleString('id-ID') + '</span>', c.hariJualan ? Math.round(c.cup / c.hariJualan) + ' cup per hari' : '') + ubin('hari', 'Hari jualan', '<span class="hit">' + c.hariJualan + '</span>', 'hari ada transaksi') + ubin('rata', 'Rata-rata', rpk(c.rata), 'omzet per hari jualan') + '</div>' +
      '<section class="card k12" data-v="grafik"><div class="h">Omzet per hari</div>' + grafik(P.ym, d.harian, '', c.rata) + '<div class="muted" style="margin-top:10px">Pencet batangnya buat buka hari itu.</div></section>' +
      '<div class="k6 tumpuk"><div class="card" data-v="banding"><div class="h">Dibanding bulan lain' + (ini ? ', tanggal 1 sampai ' + d.batasHari : '') + '</div><div class="mn bl">' + d.bulan.map(function (b, i) {
        return '<div data-v="' + b.bulan + '"><span>' + esc(blnNama(b.bulan, true)) + '</span><div class="bar"><i style="width:' + b[key] / mx * 100 + '%' + (i ? ';background:#cfa39b' : '') + '"></i></div><b>' + (b.omzet ? rp(b[key]) : 'belum ada') + '</b></div>'; }).join('') + '</div></div>' +
      '<div class="card" data-v="ringkas"><div class="h">Ringkasan per bulan</div><table class="tb diam"><thead><tr><th>Bulan</th><th>Cup</th><th>Hari</th><th>Rata-rata</th><th>Omzet</th></tr></thead><tbody>' + d.bulan.map(function (b) {
        return '<tr><td>' + esc(blnNama(b.bulan, true)) + '</td>' + (b.omzet ? '<td>' + b.cup.toLocaleString('id-ID') + '</td><td>' + b.hariJualan + '</td><td>' + rpk(b.rata) + '</td><td><b>' + rp(b.omzet) + '</b></td>' : '<td>–</td><td>–</td><td>–</td><td>–</td>') + '</tr>'; }).join('') + '</tbody></table></div>' +
      (ry.length > 1 ? '<div class="card" data-v="outlet"><div class="h">Per outlet</div>' + ry.map(function (r) { return '<div class="line"><span>' + esc(r) + ' <span class="muted">' + d.rayon[r].cup + ' cup</span></span><b>' + rp(d.rayon[r].omzet) + '</b></div>'; }).join('') + '</div>' : '') + '</div>' +
      '<div class="k6">' + menuBar(d.menu, 'Menu terlaris', 'Belum ada yang kejual.') + '</div></div><p class="kaki">Omzet dihitung dari cup dikali harga menu, sama kayak dashboard SALES. Hari ini langsung dari kasir, hari sebelumnya dari rekap shift.</p></div>';
    a.innerHTML = badan(html);
  }

  // Layar lain: isinya digambar fungsi versi HP, terus disusun ulang jadi beberapa kolom. Jadi kalau versi HP berubah, yang ini ikut.
  function petik(fn) {
    var k = document.createElement('div'), penuh = window.rpk; if (P.view === 'divide') window.rpk = function (n) { return Math.round(n).toLocaleString('id-ID'); };   // tabelnya muat angka lengkap
    try { fn(k); } finally { window.rpk = penuh; }
    [].forEach.call(k.querySelectorAll('.wrap a[onclick^=keluar]'), function (x) { var b = x.previousSibling, w = x.parentNode; if (b && b.nodeName === 'BR') b.remove(); x.remove(); if (!w.textContent.trim()) w.remove(); });
    var top = k.querySelector('.top'), kecil = top.querySelectorAll(':scope > .small'), h = function (s) { var e = top.querySelector(':scope > ' + s); return e ? e.outerHTML : ''; }, l = k.querySelector(':scope > .alas');
    return { kecil: kecil.length ? kecil[kecil.length - 1].innerHTML : '', big: h('.big'), split: h('.split'), hr: h('.hr'), isi: [].slice.call(k.querySelector('.wrap').children), laci: l ? l.outerHTML : '' };
  }
  function pita(x) { return x.big ? '<section class="card pita" data-v="pita"><div><div class="lb-u">' + x.kecil + '</div>' + x.big + '</div>' + x.split + '</section>' : ''; }
  function jud(e) { var h = e.querySelector(':scope > .h'); return h ? h.textContent : ''; }
  function susun(l, kanan, penuh) {   // kartu dibagi dua kolom, yang judulnya cocok sama "kanan" di sebelah kanan
    var o = { a: '', p: '', l: '', r: '' }, mulai = false;
    l.forEach(function (e) {
      var c = e.classList.contains('card'), j = jud(e), s = e.outerHTML;
      if (c) mulai = true;
      if (!c || (penuh && penuh.test(j))) { if (mulai) o.p += s; else o.a += s; } else if (kanan.test(j)) o.r += s; else o.l += s;
    });
    return o.a + (o.l || o.r ? '<div class="kisi"><div class="' + (o.r ? 'k6' : 'k12') + ' tumpuk">' + o.l + '</div>' + (o.r ? '<div class="k6 tumpuk">' + o.r + '</div>' : '') + '</div>' : '') + o.p;
  }
  function layarLain(a) {
    var k = kini(), x, html, isi, alat = '', jam = '';
    if (k === 'divide') {
      x = petik(renderDivide); jam = P.dvUpdate; html = kepala('Divide', 'Setoran dibagi ke mana aja bulan ini', '', P.dv && jam); isi = pita(x) + (x.hr ? '<div class="hari-d">' + x.hr + '</div>' : '') + susun(x.isi, /^Sebulan ini per pos/, /^Sebulan ini per tanggal/);
    } else if (k === 'member') {
      x = petik(renderMember); jam = P.mb && P.mb.update; x.isi = x.isi.filter(function (e) { return !e.classList.contains('sub') && !e.classList.contains('row'); });
      html = kepala('Member', 'Laporan harian: ' + esc(namaHari(P.mhTgl || hariKerja())), pilihTgl('date', P.mhTgl || hariKerja(), hariKerja(), 'gantiTglMember', 'Tanggal laporan member'), jam); isi = pita(x) + susun(x.isi, /^(Bulan ini|Utang poin|Udah lama)/);
    } else if (k === 'link') {
      x = petik(LT.render); var d = LT.d[LT.hari]; jam = d && d.update; x.isi.shift(); var r = x.isi.shift();
      html = kepala('Link tree', 'Link di bio IG, TikTok, dan QR', r ? r.outerHTML.replace('class="sub"', 'class="sub ruas"') : '', jam); isi = pita(x) + susun(x.isi, /^(Datang|Link buat)/);
    } else if (P.view === 'event') {
      x = petik(renderEvent); jam = EV.data() && EV.data().update; x.isi.shift(); alat = '';
      x.isi = x.isi.filter(function (e) { if (e.matches('button.ev-b') && /PL\.buka|EV\.buka/.test(e.getAttribute('onclick') || '')) { alat += e.outerHTML; return false; } return true; });
      var tg = parseInt((/>(\d+)/.exec(x.big) || [])[1], 10);
      html = kepala(k === 'peluang' ? 'Peluang event' : 'Pesanan event', (k === 'peluang' ? 'Acara yang bisa diajuin buat buka tenant' : 'Event dan wedding') + (tg > 0 ? '<span class="buka siap">' + tg + ' nunggu di-ACC</span>' : ''), alat, jam);
      var ring = k === 'pesanan' && x.isi.filter(function (e) { return e.classList.contains('card') && e.querySelector('.ev-l') && !e.querySelector('.ev-n'); })[0], kartu = x.isi.filter(function (e) { return e.classList.contains('card') && e !== ring; });
      isi = (ring ? '<div class="ringkas">' + ring.outerHTML + '</div>' : '') + x.isi.filter(function (e) { return !e.classList.contains('card'); }).map(function (e) { return e.outerHTML; }).join('') + (kartu.length ? '<div class="kartu-ev">' + kartu.map(function (e) { return e.outerHTML; }).join('') + '</div>' : '');
    } else {
      x = petik(renderAtur); jam = A.d && A.d.update;
      x.isi = x.isi.filter(function (e) { if (e.classList.contains('sub')) return false; if (e.matches('button.btn') && /buka\('baru'\)/.test(e.getAttribute('onclick') || '')) { alat += e.outerHTML; return false; } return true; });
      html = kepala(k === 'menu' ? 'Menu dan harga' : 'Barang', k === 'menu' ? 'Yang diubah di sini langsung ngikut ke KORA SETTING' : 'Bahan dan kemasan, ngikut KORA SETTING', alat, jam); isi = susun(x.isi, /^(Non coffee|Catatan|Udah dihilangin)/);
    }
    a.innerHTML = badan(html + '<div class="wrap">' + isi + '</div>') + x.laci;
  }
  function gambarMac(a) {
    if (!P.pin) {
      a.innerHTML = '<div class="gerbang"><div class="kotak"><img src="icon-pantau-192.png" alt=""><h1>Master Kora</h1><p>Masukin PIN buat mantau usaha.</p><input id="pin" type="password" inputmode="numeric" autocomplete="off" aria-label="PIN" placeholder="PIN"><button class="btn" onclick="masuk()">Masuk</button><div class="err" role="alert">' + esc(P.err) + '</div></div></div>'; return;
    }
    if (P.view === 'hari') layarHari(a); else if (P.view === 'bulan') layarBulan(a); else layarLain(a);
  }

  // ---------- geser tanggal, tombol keyboard, keterangan grafik ----------
  function geser(n) {
    var d;
    if (P.view === 'hari') { d = hariDari(P.tgl); d.setDate(d.getDate() + n); d = isoDari(d); if (d <= today()) gantiTgl(d); }
    else if (P.view === 'bulan') { d = new Date(+P.ym.slice(0, 4), +P.ym.slice(5, 7) - 1 + n, 1); d = isoDari(d).slice(0, 7); if (d <= bulanIni()) gantiBln(d); }
    else if (P.view === 'member' && !LT.buka) { d = hariDari(P.mhTgl || hariKerja()); d.setDate(d.getDate() + n); d = isoDari(d); if (d <= hariKerja()) gantiTglMember(d); }
    else if (P.view === 'divide') { var b = [].slice.call(document.querySelectorAll('.hr button')), i = b.findIndex(function (x) { return x.classList.contains('on'); }); if (b[i + n]) b[i + n].click(); }
  }
  document.addEventListener('keydown', function (e) {
    if (!aktif() || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    var f = e.target, laci = [].filter.call(document.querySelectorAll('.alas,.ev-alas'), function (n) { return !n.classList.contains('pergi'); }).pop();
    if (e.key === 'Enter' && f.id === 'pin') return masuk();
    if (e.key === 'Enter' && f.id === 'pinp') return pinPemilik();
    if (e.key === 'Escape' && laci && !document.querySelector('.pl-b')) return laci.click();
    if (!P.pin || laci || document.querySelector('.pl-b') || /^(INPUT|TEXTAREA|SELECT)$/.test(f.nodeName)) return;
    if (e.key === 'ArrowLeft') geser(-1); else if (e.key === 'ArrowRight') geser(1);
    else if (/^[1-9]$/.test(e.key)) { var n = NAV.filter(function (x) { return x[1]; })[e.key - 1]; if (n) ke(n[0]); }
  });
  var tip = null;
  function tunjuk(e) {
    var b = aktif() && e.target.closest && e.target.closest('[data-tip]');
    if (!b) return tipHilang();
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true'); document.body.appendChild(tip); }
    var t = b.getAttribute('data-tip').split('|'), k = b.getBoundingClientRect(), i = b.querySelector('i').getBoundingClientRect();
    tip.innerHTML = '<span>' + esc(t[0]) + '</span><b>' + esc(t[1]) + '</b>' + (t[2] ? '<span>' + esc(t[2]) + '</span>' : '');
    var w = tip.offsetWidth / 2 + 8; tip.style.transform = 'translate(-50%,-100%) translate(' + Math.max(w, Math.min(innerWidth - w, k.left + k.width / 2)) + 'px,' + (i.top - 10) + 'px)'; tip.classList.add('ada');
  }
  document.addEventListener('pointerover', tunjuk); document.addEventListener('focusin', tunjuk); document.addEventListener('scroll', tipHilang, { passive: true });

  // ---------- pasang jadi app, ganti ukuran layar ----------
  window.addEventListener('beforeinstallprompt', function (e) { if (!aktif()) return; e.preventDefault(); pasangan = e; if (window.P) render(); });
  window.addEventListener('appinstalled', function () { pasangan = null; render(); });
  function aktif() { return lebar.matches; }
  function dandan() {
    document.documentElement.classList.toggle('mac', aktif());
    var t = document.querySelector('meta[name=theme-color]'), v = document.querySelector('meta[name=viewport]'); if (t) t.content = aktif() ? '#f0ece6' : '#ab0808'; if (v) v.content = aktif() ? 'width=device-width, initial-scale=1' : HP;
  }
  lebar.addEventListener('change', function () { dandan(); tipHilang(); if (typeof render !== 'function') return; document.getElementById('app').textContent = ''; P._layar = null; P._anim = ''; P._hr = ''; render(); });
  dandan();

  return { aktif: aktif, gambar: gambarMac, ke: ke, geser: geser, bukaHari: bukaHari,
    lihat: function (s) { var e = document.querySelector(s); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 90, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
    pasang: function () { if (!pasangan) return; pasangan.prompt(); pasangan = null; render(); } };
})();
