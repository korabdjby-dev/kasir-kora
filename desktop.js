// Master Kora di layar lebar (Mac, PC, iPad miring): maket 3D jadi latar sepenuh layar, tab dan tabelnya ngambang di dalamnya.
// Data, PIN, dan tombolnya sama persis kayak versi HP di pantau.html. Dipanggil gambar() lewat MD.aktif() dan MD.gambar(). Gayanya di desktop.css, semuanya di bawah html.mac.
var MD = (function () {
  var lebar = window.matchMedia('(min-width:960px)'), polos = window.matchMedia('(display-mode: standalone)'), pasangan = null;
  var simpan = { pin: '', bln: {}, minta: {} };   // omzet harian bulan lain, buat grafik di Hari ini
  var HP = 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover';
  var panel = 'menu', tutup = false;   // isi panel di Hari ini; tutup = animasinya doang
  var OBJEK = { omzet: 'shift', cup: 'shift', menu: 'menu', antre: 'trx', trx: 'trx' };

  // ---------- kerangka ----------
  function lebarPanel() { return P.view === 'hari' ? 392 : Math.round(Math.max(540, Math.min(900, innerWidth * .56))); }
  function safari() { return /Macintosh/.test(navigator.userAgent) && /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Firefox/.test(navigator.userAgent) && !navigator.maxTouchPoints; }
  function pinggir() {   // tempat kosong buat maketnya, urutannya: atas, kanan, bawah, kiri
    if (!P.pin) return [40, 0, 40, 0, 13.4, 16.8];
    var k = tutup ? 24 : lebarPanel() + 44;
    // Hari ini: maketnya di samping angka omzet, di atas grafik. Kalau jendelanya sempit grafiknya disembunyiin (desktop.css) dan maketnya turun ke bawah angka
    if (P.view === 'hari' && !tutup) return innerWidth < 1140 ? [215, k, 20, 20, 12.6, 15.2] : [110, k, 178, 275, 12.6, 15.2];
    return P.view === 'hari' ? [84, k, 178, 24, 12.6, 16.6] : [tutup ? 84 : 250, k, 24, 24, 12.6, 16.6];
  }
  function atas(jam) {
    return '<header class="atas"><img class="logo" src="logo.png" alt="KORA">' + tabs() + '<div class="alat"><span class="jam" role="status"><span class="live' + (P.online ? '' : ' off') + '"></span>' + (P.online ? (jam ? 'Update ' + esc(String(jam).slice(0, 5)) : 'Memuat') : jam ? 'Offline, data jam ' + esc(String(jam).slice(0, 5)) : 'Offline, lagi nyoba lagi') + '</span>' +
      (pasangan && !polos.matches ? '<button class="kc" onclick="MD.pasang()">Pasang jadi app</button>' : '') + '<button class="kc" aria-pressed="' + tutup + '" onclick="MD.tutup()">' + (tutup ? 'Tampilin tabel' : 'Animasi aja') + '</button><button class="kc" onclick="keluar()">Keluar</button></div></header>';
  }
  function pilihTgl(jenis, nilai, maks, fn, label) {
    var n = jenis === 'month' ? 'Bulan' : 'Hari';
    return '<div class="ptg"><button aria-label="' + n + ' sebelumnya" onclick="MD.geser(-1)">‹</button><input type="' + jenis + '" aria-label="' + label + '" value="' + nilai + '" max="' + maks + '" onchange="' + fn + '(this.value)"><button aria-label="' + n + ' berikutnya" onclick="MD.geser(1)"' + (nilai >= maks ? ' disabled' : '') + '>›</button></div>';
  }
  // kepala = tulisan di atas maket, isi = panel yang ngambang di kanan
  function badan(jam, kepala, isi, kunci, ekor) {
    return '<div class="panggung" id="panggung" data-tetap></div>' + atas(jam) + '<section class="judul" data-v="' + P.view + '">' + kepala + '</section>' + (ekor || '') +
      (tutup ? '' : '<main class="pn" data-v="' + kunci + '" tabindex="-1"><div class="wrap">' + isi + '</div></main>');
  }

  // ---------- potongan ----------
  function dua(cash, qr) {   // satu batang: Cash dan QRIS
    var t = cash + qr || 1, b = function (w, n, l) { return '<div><i class="' + w + '"></i>' + l + '<b class="hit">' + rp(n) + '</b></div>'; };
    return '<div class="belah" aria-hidden="true"><i class="c" data-v="c" style="width:' + cash / t * 100 + '%"></i><i class="q" data-v="q" style="width:' + qr / t * 100 + '%"></i></div><div class="belah-k">' + b('c', cash, 'Cash') + b('q', qr, 'QRIS') + '</div>';
  }
  function naik(a, b) { var p = Math.round((a - b) / b * 100); return '<b>' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%</b>'; }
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
  function bukaHari(t) { tipHilang(); if (t === P.tgl && P.view === 'hari') return; if (P.view !== 'hari') { P.view = 'hari'; } P.objek = null; gantiTgl(t); }

  // ---------- layar ----------
  function layarHari(a) {
    var d = P.data, ini = P.tgl === today(), k = d ? MK.keadaan(d, ini, new Date().getHours()) : '', ym = P.tgl.slice(0, 7), hr = harianBulan(ym);
    if (P.objek) { panel = OBJEK[P.objek] || panel; P.objek = null; tutup = false; }   // benda di maket dipencet: panelnya pindah ke rincian benda itu
    if (d && hr && ini) { hr = Object.assign({}, hr); hr[P.tgl] = { omzet: d.omzet, cup: d.cup }; }
    // Pembanding: hari yang sama minggu lalu. Hari ini belum selesai, jadi nggak dihitung persennya
    var l = hariDari(P.tgl); l.setDate(l.getDate() - 7); var tl = isoDari(l), dl = hr && tl.slice(0, 7) === ym ? hr[tl] : null, banding = '&nbsp;', nm = l.toLocaleDateString('id-ID', { weekday: 'long' });
    if (d && dl && dl.omzet) banding = ini ? nm + ' minggu lalu total ' + rp(dl.omzet) : naik(d.omzet, dl.omzet) + ' dari ' + nm + ' sebelumnya';
    var kepala = pilihTgl('date', P.tgl, today(), 'gantiTgl', 'Tanggal') + '<div class="lb-u">' + esc(namaHari(P.tgl)) + (ini ? (k ? '<span class="buka">' + { buka: 'Udah jualan', siap: 'Lagi siap-siap', tutup: 'Tutup' }[k] + '</span>' : '') : '<button class="buka" onclick="gantiTgl(today())">Balik ke hari ini</button>') + '</div>' +
      '<div class="big">' + (d ? rp(d.omzet) : '…') + '</div><div class="kt">' + banding + '</div>' + (d ? dua(d.cash, d.qr) : '');
    var ekor = '<section class="strip" data-v="strip" aria-label="Omzet ' + esc(blnNama(ym, true)) + '"><div class="lb-u">Omzet ' + esc(blnNama(ym, true)) + '</div>' + (hr ? grafik(ym, hr, P.tgl) : '<div class="gf-t">Grafiknya lagi diambil</div>') + '</section>';
    if (!d) { a.innerHTML = badan('', kepala, '<div class="muted">Memuat data…</div>', 'hari', ekor); return; }
    var ck = CK.htmlMaster(), cl = CL.htmlMaster(), acc = (ck.match(/>(\d+) nunggu ACC</g) || []).reduce(function (n, x) { return n + parseInt(x.slice(1), 10); }, 0);
    var isi = { menu: function () { return menuBar(d.menu, 'Menu terjual', 'Belum ada yang kejual.'); }, trx: function () { return kartuTrx(d.terakhir, 'Transaksi terakhir') + (d.terakhir.length >= 20 ? '<div class="muted">Cuma 20 transaksi terakhir yang tampil di sini.</div>' : ''); },
      shift: function () { return kartuShift(d) + kartuAngka(d); }, closing: function () { return ck + cl || '<div class="muted">Belum ada closing atau checklist.</div>'; } };
    var ruas = '<div class="ruas" role="group" aria-label="Isi panel">' + [['menu', 'Menu'], ['trx', 'Transaksi'], ['shift', 'Shift'], ['closing', 'Closing']].map(function (x) {
      return '<button class="' + (panel === x[0] ? 'on' : '') + '" aria-pressed="' + (panel === x[0]) + '" onclick="MD.panel(\'' + x[0] + '\')">' + x[1] + (x[0] === 'closing' && acc ? '<em aria-label="' + acc + ' nunggu ACC">' + acc + '</em>' : '') + '</button>'; }).join('') + '</div>';
    a.innerHTML = badan(d.update, kepala, AN.html() + ruas + isi[panel](), 'hari-' + panel, ekor);
  }

  function layarBulan(a) {
    var d = P.bln, ini = P.ym === bulanIni(), c = d && d.bulan[0], lalu = d && d.bulan[1], key = ini ? 'omzetSd' : 'omzet';
    var kepala = pilihTgl('month', P.ym, bulanIni(), 'gantiBln', 'Bulan') + '<div class="lb-u">' + esc(blnNama(P.ym, true)) + (ini ? ', sampai hari ini' : '') + '</div><div class="big">' + (c ? rp(c.omzet) : '…') + '</div><div class="kt">' + (lalu && lalu[key] ? naik(c[key], lalu[key]) + ' dari ' + esc(blnNama(lalu.bulan, true)) + (ini ? ' di tanggal yang sama' : '') : '&nbsp;') + '</div>' + (c ? dua(c.cash, c.qr) : '');
    if (!d) { a.innerHTML = badan('', kepala, '<div class="muted">Memuat data…</div>', 'bulan'); return; }
    var mx = Math.max.apply(null, d.bulan.map(function (b) { return b[key]; }).concat([1])), ry = Object.keys(d.rayon).sort(), k = function (n, l) { return '<div class="k"><b>' + n + '</b><span>' + l + '</span></div>'; };
    var isi = '<div class="card" data-v="angka"><div class="grid">' + k(c.cup.toLocaleString('id-ID'), 'cup') + k(c.hariJualan, 'hari jualan') + k(rpk(c.rata), 'rata-rata per hari') + '</div>' +
      (c.omzet && Math.abs(c.omzet - c.uang) >= 1000 ? '<div class="muted" style="margin-top:12px">Uang masuk yang dilaporkan ' + rp(c.uang) + ', selisih ' + rp(c.omzet - c.uang) + ' dari omzet menu.</div>' : '') + '</div>' +
      '<div class="card" data-v="grafik"><div class="h">Omzet per hari</div>' + grafik(P.ym, d.harian, '', c.rata) + '<div class="muted" style="margin-top:10px">Pencet batangnya buat buka hari itu.</div></div>' + menuBar(d.menu, 'Menu terlaris', 'Belum ada yang kejual.') +
      '<div class="card" data-v="banding"><div class="h">Dibanding bulan lain' + (ini ? ', tanggal 1 sampai ' + d.batasHari : '') + '</div><div class="mn bl">' + d.bulan.map(function (b, i) {
        return '<div data-v="' + b.bulan + '"><span>' + esc(blnNama(b.bulan, true)) + '</span><div class="bar"><i style="width:' + b[key] / mx * 100 + '%' + (i ? ';background:#cfa39b' : '') + '"></i></div><b>' + (b.omzet ? rp(b[key]) : 'belum ada') + '</b></div>'; }).join('') + '</div></div>' +
      '<div class="card" data-v="ringkas"><div class="h">Ringkasan per bulan</div><table class="tb diam"><thead><tr><th>Bulan</th><th>Cup</th><th>Hari</th><th>Rata-rata</th><th>Omzet</th></tr></thead><tbody>' + d.bulan.map(function (b) {
        return '<tr><td>' + esc(blnNama(b.bulan, true)) + '</td>' + (b.omzet ? '<td>' + b.cup.toLocaleString('id-ID') + '</td><td>' + b.hariJualan + '</td><td>' + rpk(b.rata) + '</td><td><b>' + rp(b.omzet) + '</b></td>' : '<td>–</td><td>–</td><td>–</td><td>–</td>') + '</tr>'; }).join('') + '</tbody></table></div>' +
      (ry.length > 1 ? '<div class="card" data-v="outlet"><div class="h">Per outlet</div>' + ry.map(function (r) { return '<div class="line"><span>' + esc(r) + ' <span class="muted">' + d.rayon[r].cup + ' cup</span></span><b>' + rp(d.rayon[r].omzet) + '</b></div>'; }).join('') + '</div>' : '') +
      '<div class="muted">Omzet dihitung dari cup dikali harga menu, sama kayak dashboard SALES. Hari ini langsung dari kasir, hari sebelumnya dari rekap shift.</div>';
    a.innerHTML = badan(d.update, kepala, isi, 'bulan');
  }

  // Layar lain: isinya digambar fungsi versi HP, terus dipindah ke panel. Jadi kalau versi HP berubah, yang ini ikut.
  function petik(fn) {
    var k = document.createElement('div'), penuh = window.rpk; if (P.view === 'divide') window.rpk = function (n) { return Math.round(n).toLocaleString('id-ID'); };   // tabelnya muat angka lengkap
    try { fn(k); } finally { window.rpk = penuh; }
    [].forEach.call(k.querySelectorAll('.wrap a[onclick^=keluar]'), function (x) { var b = x.previousSibling, w = x.parentNode; if (b && b.nodeName === 'BR') b.remove(); x.remove(); if (!w.textContent.trim()) w.remove(); });
    var top = k.querySelector('.top'), kecil = top.querySelectorAll(':scope > .small'), h = function (s) { var e = top.querySelector(':scope > ' + s); return e ? e.outerHTML : ''; }, l = k.querySelector(':scope > .alas');
    return { kecil: kecil.length ? kecil[kecil.length - 1].innerHTML : '', big: h('.big'), split: h('.split'), hr: h('.hr'), isi: [].slice.call(k.querySelector('.wrap').children), laci: l ? l.outerHTML : '' };
  }
  function layarLain(a) {
    var v = P.view, x = petik(v === 'divide' ? renderDivide : v === 'member' ? renderMember : v === 'event' ? renderEvent : renderAtur), sub = v === 'member' ? (LT.buka ? 'link' : 'member') : v === 'event' ? (PL.diPeluang() ? 'peluang' : 'pesanan') : v === 'atur' ? A.sub : v, isi = '', kartu = '';
    var jam = v === 'divide' ? P.dvUpdate : sub === 'member' ? P.mb && P.mb.update : sub === 'link' ? (LT.d[LT.hari] || {}).update : v === 'event' ? EV.data() && EV.data().update : A.d && A.d.update;
    var kepala = x.big ? '<div class="lb-u">' + x.kecil + '</div>' + x.big + x.split : '<div class="big nama">' + (A.sub === 'menu' ? 'Menu dan harga' : 'Barang') + '</div><div class="kt">Ngikut KORA SETTING</div>';
    // Kartu yang berurutan dijejerin dua kolom kalau panelnya muat, sisanya selebar panel
    var tuang = function () { if (kartu) isi += '<div class="kolom">' + kartu + '</div>'; kartu = ''; };
    x.isi.forEach(function (e) { if (v !== 'divide' && e.classList.contains('card') && !e.classList.contains('login')) kartu += e.outerHTML; else { tuang(); isi += e.outerHTML; } }); tuang();
    a.innerHTML = badan(jam, kepala, (x.hr ? x.hr : '') + isi, sub) + x.laci;
  }
  function gambarMac(a) {
    var h = document.documentElement; h.setAttribute('data-layar', P.pin ? P.view : 'masuk'); h.style.setProperty('--pn', lebarPanel() + 'px'); MK.bidik(pinggir());
    if (!P.pin) {
      a.innerHTML = '<div class="panggung" id="panggung" data-tetap></div><div class="gerbang"><div class="kotak"><img src="icon-pantau-192.png" alt=""><h1>Master Kora</h1><p>Masukin PIN buat mantau usaha.</p><input id="pin" type="password" inputmode="numeric" autocomplete="off" aria-label="PIN" placeholder="PIN"><button class="btn" onclick="masuk()">Masuk</button><div class="err" role="alert">' + esc(P.err) + '</div>' +
        (safari() && !polos.matches ? '<p class="psg-k">Mau jadi app? Di Safari, pilih File, terus Add to Dock.</p>' : '') + '</div></div>'; return;
    }
    if (P.view !== 'hari') P.objek = null;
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
    if (e.shiftKey && /^Arrow/.test(e.key)) { e.preventDefault(); MK.puter(e.key === 'ArrowLeft' ? -.35 : e.key === 'ArrowRight' ? .35 : 0, e.key === 'ArrowUp' ? .15 : e.key === 'ArrowDown' ? -.15 : 0); return; }
    if (e.key === '+' || e.key === '=') return MK.zoom(1.3); if (e.key === '-') return MK.zoom(1 / 1.3); if (e.key === '0') return MK.pulang();
    if (e.key === 'ArrowLeft') geser(-1); else if (e.key === 'ArrowRight') geser(1);
    else if (URUT[e.key - 1]) { tipHilang(); if (P.view !== URUT[e.key - 1]) ganti(URUT[e.key - 1]); }
  });
  document.addEventListener('pointermove', function (e) { if (aktif() && e.pointerType === 'mouse') MK.lirik(e.clientX / innerWidth * 2 - 1); }, { passive: true });
  document.addEventListener('click', function (e) { var p = aktif() && e.target.closest && e.target.closest('.gulir tbody tr') && document.querySelector('.pn'); if (p) p.scrollTo({ top: 0, behavior: 'smooth' }); });   // Divide: pencet tanggal, balik ke atas panel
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
  window.addEventListener('resize', function () { if (aktif() && window.P) { document.documentElement.style.setProperty('--pn', lebarPanel() + 'px'); MK.bidik(pinggir(), true); } });
  function aktif() { return lebar.matches; }
  function dandan() {
    document.documentElement.classList.toggle('mac', aktif()); MK.bisaDiputer(aktif()); if (!aktif()) MK.bidik([0, 0, 0, 0, 11.6, 14.9], true);
    var v = document.querySelector('meta[name=viewport]'); if (v) v.content = aktif() ? 'width=device-width, initial-scale=1' : HP;
  }
  lebar.addEventListener('change', function () { dandan(); tipHilang(); MK.lirik(0); if (typeof render !== 'function') return; document.getElementById('app').textContent = ''; P._layar = null; P._anim = ''; P._hr = ''; render(); });
  dandan();

  return { aktif: aktif, gambar: gambarMac, geser: geser, bukaHari: bukaHari,
    panel: function (k) { panel = k; render(); }, tutup: function () { tutup = !tutup; render(); },
    pasang: function () { if (!pasangan) return; pasangan.prompt(); pasangan = null; render(); } };
})();
