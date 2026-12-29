// Cek closing: dipakai Kora Finance (admin ngecek) dan Master Kora (Fuad ACC). Server: CekClosing.gs
var CK = (function () {
  var E = null, D = null, tgl = '', rayon = '', cek = {}, foto = {}, alasan = '';
  var M = { list: null, err: '', waktu: 0, balik: '', pesan: '', sibuk: false };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rp(n) { return (n < 0 ? '-Rp' : 'Rp') + Math.abs(Math.round(Number(n || 0))).toLocaleString('id-ID'); }
  function num(n) { return Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 }); }
  function angka(v) { return Number(String(v == null ? '' : v).replace(/[^\d]/g, '')) || 0; }

  // ---------- hitungan (nggak nyentuh layar) ----------
  function aktif(d, t) { return !!(d && d.cek && t >= d.cek.mulai); }
  function baris(d) {
    var out = [], c = d.cek;
    (d.trxList || []).forEach(function (t) {
      if (!t.batal) {
        if (c.aneh && c.aneh[t.id]) out.push({ k: 'aneh-' + t.id, jenis: 'aneh', judul: 'Nggak cocok #' + t.no + ', ' + (t.cust || '-'), kanan: rp(t.total),
          isi: c.aneh[t.id] + ' · ' + (Object.keys(t.items || {}).map(function (m) { return t.items[m] + '× ' + m; }).join(', ') || 'reward aja') + ' · ' + (t.pay === 'QR' ? 'QRIS' : 'cash') });
        return;
      }
      var a = c.batal[t.id];
      out.push({ k: 'batal-' + t.id, jenis: 'batal', judul: (a && /^UDAH (BERANGKAT|DIBAYAR)/.test(a.alasan) ? 'Batal padahal udah ' + (/^UDAH D/.test(a.alasan) ? 'dibayar' : 'berangkat') + ' #' : 'Batal #') + t.no + ', ' + (t.cust || '-'), kanan: rp(t.total),
        isi: Object.keys(t.items || {}).map(function (m) { return t.items[m] + '× ' + m; }).join(', ') + ' · ' + (t.pay === 'QR' ? 'QRIS' : 'cash') + (a && a.jam ? ' · dibatalin jam ' + a.jam : ''),
        alasan: a && a.alasan ? a.alasan : 'nggak ditulis' });
    });
    (d.expense || []).forEach(function (e, i) {
      var s = String(e.shift), pre = 'exp-' + s + '-' + i + '-', r = c.rinci.filter(function (x) { return String(x.shift) === s; });
      var tambah = function (kode, judul, n, x) { if (n) out.push({ k: pre + kode + '-' + n, jenis: 'exp', judul: judul, kanan: rp(n), rp: n, isi: '', foto: x && x.foto || '', tanpaNota: kode !== 'makan' && !(x && x.foto) }); };
      tambah('makan', 'Uang makan', e.makan);
      tambah('es', 'Es batu', e.es, r.filter(function (x) { return x.jenis === 'ES' && x.rp === e.es; })[0]);
      var lain = r.filter(function (x) { return x.jenis === 'LAIN'; });
      if (lain.length && lain.reduce(function (a, x) { return a + x.rp; }, 0) === e.dll) lain.forEach(function (x, j) { tambah('dll' + j, 'Belanja: ' + x.ket, x.rp, x); });
      else tambah('dll', 'Belanja: ' + (e.notes || 'nggak ditulis buat apa'), e.dll);
    });
    var bocor = (d.stok || []).filter(function (s) { return s.status === 'bocor'; });
    if (bocor.length) {
      var cupBatal = 0; (d.trxList || []).forEach(function (t) { if (t.batal) Object.keys(t.items || {}).forEach(function (m) { cupBatal += Number(t.items[m]) || 0; }); });
      out.push({ k: 'stok-' + bocor.map(function (s) { return s.item + s.pakai; }).join('-').slice(0, 150), jenis: 'stok', judul: 'Stok nggak cocok', kanan: bocor.length + ' bahan',
        isi: bocor.map(function (s) { return s.item + ' kepakai ' + num(s.pakai) + ', harusnya ' + num(s.harus); }).join('; ') +
          (cupBatal && bocor.some(function (s) { return s.item === 'CUP'; }) ? '. Ada ' + cupBatal + ' cup di transaksi yang dibatalin' : '') });
    }
    var bm = bedaMeja(d);
    if (bm) out.push({ k: 'meja-' + mejaTeks(c.meja) + '-' + mejaTeks(c.patokan), jenis: 'meja', judul: 'Meja kursi ' + bm, kanan: 'nggak pas', isi: 'Dihitung ' + mejaTeks(c.meja) + ', harusnya ' + mejaTeks(c.patokan) });
    return out;
  }
  function mejaTeks(l) { return l.map(function (x) { return x.jml + ' ' + x.nama.toLowerCase(); }).join(', '); }
  function bedaMeja(d) {
    var m = d.cek.meja, p = d.cek.patokan, out = []; if (!m || !p) return '';
    var jml = function (l, n) { var x = l.filter(function (y) { return y.nama.toLowerCase() === n; })[0]; return x ? x.jml : 0; };
    m.concat(p).map(function (x) { return x.nama.toLowerCase(); }).filter(function (n, i, a) { return a.indexOf(n) === i; }).forEach(function (n) {
      var b = jml(m, n) - jml(p, n); if (b) out.push((b < 0 ? 'kurang ' : 'lebih ') + Math.abs(b) + ' ' + n);
    });
    return out.join(', ');
  }
  function belumTutup(d) {
    if (d.sumber && d.sumber.indexOf('belum') >= 0) return true;
    return d.sumber === 'rekap' && (d.trxList || []).some(function (t) { return !t.batal && !d.shift[t.shift]; });
  }
  function selisih(d, fm) {
    var c = angka(fm.cash) + angka(fm.exp) - d.cash, q = angka(fm.qr) - d.qr;
    return { cash: c, qr: q, besar: Math.max(Math.abs(c), Math.abs(q), Math.abs(c + q)) };
  }
  function kurang(d, fm, ck, al) {
    var sisa = baris(d).filter(function (b) { return !ck[b.k]; }).length;
    if (sisa) return 'Masih ada ' + sisa + ' baris yang belum dicek';
    if (!String(fm.cash || '').trim() || !String(fm.qr || '').trim()) return 'Isi cash fisik dan QRIS dulu, kalau nggak ada tulis 0';
    var cat = String(fm.catatan || '').trim();
    if (belumTutup(d) && !cat) return 'Crew belum tutup shift. Kalau tetap mau closing, isi catatannya';
    if (selisih(d, fm).besar >= 1000 && !cat) return 'Ada selisih, isi catatannya dulu';
    if (d.final && (angka(fm.cash) !== d.final.cash || angka(fm.qr) !== d.final.qr || angka(fm.exp) !== d.final.expenses) && !String(al || '').trim()) return 'Angkanya berubah, isi alasannya dulu';
    return '';
  }
  function kiriman(d, ck, al) {
    var bs = baris(d), ex = bs.filter(function (b) { return b.jenis === 'exp'; });
    return { cash: d.cash, qr: d.qr, belumTutup: belumTutup(d), alasan: String(al || '').trim(),
      baris: bs.map(function (b) { var c = ck[b.k] || { s: 'tanya', cat: '' }; return { k: b.k, s: c.s, cat: c.cat || '', judul: b.judul + ' (' + b.kanan + ')', isi: b.isi + (b.alasan ? '. Alasan crew: ' + b.alasan : '') + (b.tanpaNota ? 'Tanpa nota' : '') }; }),
      ringkas: { nExp: ex.length, okeExp: ex.filter(function (b) { return (ck[b.k] || {}).s === 'oke'; }).length, tanpaNota: ex.filter(function (b) { return b.tanpaNota; }).length,
        batal: bs.filter(function (b) { return b.jenis === 'batal'; }).length, bayar: (d.log || []).filter(function (l) { return String(l.catatan).indexOf('Ubah bayar') === 0; }).length } };
  }

  // ---------- Kora Finance ----------
  // Yang lagi diisi admin disimpan di HP-nya, jadi nggak ilang kalau halaman dimuat ulang
  function kunci() { return 'kf_cek|' + tgl + '|' + rayon; }
  function draf() { try { return JSON.parse(localStorage.getItem(kunci()) || '{}') || {}; } catch (e) { return {}; } }
  function simpanDraf() {
    var fm = E.form(), o = {}, a = E.awal();
    ['cash', 'qr', 'exp', 'catatan'].forEach(function (k) { if (String(fm[k] || '') !== String(a[k] || '')) o[k] = fm[k]; });
    try { localStorage.setItem(kunci(), JSON.stringify({ cek: cek, form: o, alasan: alasan })); } catch (e) {}
  }
  function mulai(d, t, r) {
    D = d; tgl = t; rayon = r; cek = {}; foto = {}; alasan = '';
    if (!aktif(d, t)) return;
    var x = draf(); Object.keys(d.cek.cek).forEach(function (k) { cek[k] = d.cek.cek[k]; });
    Object.keys(x.cek || {}).forEach(function (k) { cek[k] = x.cek[k]; });
    var fm = E.form(); if (d.cek.closing && !fm.catatan) fm.catatan = d.cek.closing.catatan || '';
    Object.keys(x.form || {}).forEach(function (k) { fm[k] = x.form[k]; }); alasan = x.alasan || '';
  }
  function cari(i) { return baris(D)[i]; }
  var luas = {};   // baris yang udah Oke dilipat, dipencet buat dibuka lagi
  function buka(i) { var b = cari(i); if (b) { luas[b.k] = 1; E.render(); } }
  function ringkasan() {
    if (!aktif(D, tgl)) return null;
    var bs = baris(D);
    return { n: bs.length, sisa: bs.filter(function (b) { return !cek[b.k]; }).length, tanya: bs.filter(function (b) { return (cek[b.k] || {}).s === 'tanya'; }).length,
      balik: D.cek.naik.filter(function (o) { return o.status === 'BALIK'; }).length, belumTutup: belumTutup(D) };
  }
  function pilih(i, s) { var b = cari(i); if (!b) return; delete luas[b.k]; cek[b.k] = { s: s, cat: (cek[b.k] || {}).cat || '' }; simpanDraf(); E.render(); }
  function jawab(i, v) { var b = cari(i); if (b && cek[b.k]) { cek[b.k].cat = v; simpanDraf(); } }
  function lihat(i) {
    var id = cari(i).foto; foto[id] = 0; E.render();
    E.call('getNotaImg', [E.pin(), id]).then(function (f) { foto[id] = f; E.render(); }).catch(function (e) { delete foto[id]; E.gagal(e); });
  }
  function htmlCek() {
    if (!aktif(D, tgl)) return '';
    var bs = baris(D), sisa = bs.filter(function (b) { return !cek[b.k]; }).length, h = '';
    D.cek.naik.forEach(function (o) { if (o.status === 'BALIK') h += '<div class="bad"><b>Dibalikin Fuad: ' + esc(o.judul) + '</b><br>' + esc(o.pesan) + '<br>Benerin, terus simpan closing lagi.</div>'; });
    if (belumTutup(D)) h += '<div class="warn">Crew belum tutup shift, jadi pengeluaran dan stoknya bisa belum masuk. Tunggu dulu, terus pencet ↻ di atas.</div>';
    h += '<div class="card"><div class="h">Perlu dicek' + (sisa ? ' (' + sisa + ')' : '') + '</div>';
    if (!bs.length) h += '<div class="good">Nggak ada transaksi batal, pengeluaran, atau stok yang aneh.</div>';
    if (D.cek.meja && !bedaMeja(D)) h += '<div class="muted">Meja kursi: ' + mejaTeks(D.cek.meja) + ', pas.</div>';
    bs.forEach(function (b, i) {
      var c = cek[b.k] || {}, oke = b.jenis === 'exp' ? 'ACC' : 'Oke', f = b.foto && foto[b.foto];
      var tb = function (s, l, w) { return '<button class="btn2" aria-pressed="' + (c.s === s) + '" style="flex:1;min-height:44px;' + (c.s === s ? w : 'color:#1d1410;border-color:#cdbb9f') + '" onclick="CK.pilih(' + i + ',\'' + s + '\')">' + l + '</button>'; };
      if (c.s === 'oke' && !luas[b.k]) {
        h += '<button class="ckok" data-v="' + esc(b.k) + '" aria-label="Buka lagi: ' + esc(b.judul) + '" onclick="CK.buka(' + i + ')"><span>✓ ' + esc(b.judul) + '</span><b>' + esc(b.kanan) + '</b></button>';
        return;
      }
      h += '<div data-v="' + esc(b.k) + '" style="padding:12px 0;border-bottom:1px solid #f3ead9"><div class="row" style="align-items:flex-start"><b>' + esc(b.judul) + '</b><b style="white-space:nowrap">' + esc(b.kanan) + '</b></div>' +
        (b.isi ? '<div class="muted">' + esc(b.isi) + '</div>' : '') + (b.alasan ? '<div style="font-size:13px">Alasan crew: <b>' + esc(b.alasan) + '</b></div>' : '') +
        (b.tanpaNota ? '<span class="tag cek">Tanpa nota</span>' : '') +
        (b.foto ? (f ? '<img class="foto" alt="Foto nota" src="data:' + esc(f.mime) + ';base64,' + f.b64 + '">' : '<button class="btn2" style="margin-top:6px;min-height:44px" onclick="CK.lihat(' + i + ')">' + (foto[b.foto] === 0 ? 'Memuat…' : 'Lihat nota') + '</button>') : '') +
        '<div style="display:flex;gap:8px;margin-top:8px">' + tb('oke', oke, 'background:#1a7f37;color:#fff;border-color:#1a7f37') + tb('tanya', 'Tanya crew', 'background:#ffd778;color:#1d1410;border-color:#d99a00') + '</div>' +
        (c.s === 'tanya' ? '<label class="l" for="ckj' + i + '">Jawaban crew</label><input class="inp" style="font-size:16px" id="ckj' + i + '" maxlength="150" value="' + esc(c.cat) + '" oninput="CK.jawab(' + i + ',this.value)">' +
          '<div class="muted" style="margin-top:4px">Udah jelas? Pencet ' + oke + '. Kalau belum, barisnya naik ke Fuad.</div>' : '') + '</div>';
    });
    return h + '</div>';
  }
  function htmlAlasan() {
    return aktif(D, tgl) && D.final ? '<label class="l" for="cka">Kenapa closing diubah? (wajib kalau angkanya berubah)</label><input class="inp" style="font-size:16px" id="cka" maxlength="150" value="' + esc(alasan) + '" oninput="CK.alasan(this.value)">' : '';
  }
  function ketTombol() {
    if (!aktif(D, tgl)) return '';
    var fm = E.form(), k = kurang(D, fm, cek, alasan); if (k) return k;
    var n = kiriman(D, cek, alasan).baris.filter(function (b) { return b.s !== 'oke'; }).length + (selisih(D, fm).besar > D.cek.batas ? 1 : 0) + (belumTutup(D) ? 1 : 0) +
      (D.final && (angka(fm.cash) !== D.final.cash || angka(fm.qr) !== D.final.qr || angka(fm.exp) !== D.final.expenses) ? 1 : 0);
    return n ? n + ' hal bakal minta ACC Fuad di Master.' : 'Semua beres, langsung lewat.';
  }
  function segar() {
    simpanDraf();
    var b = document.getElementById('ckb'), t = document.getElementById('ckt'); if (!b || !t || !aktif(D, tgl)) return;
    b.disabled = !!kurang(D, E.form(), cek, alasan); t.textContent = ketTombol();
  }

  // ---------- Master Kora ----------
  function nunggu(x) { return x.naik.filter(function (o) { return o.status === 'NUNGGU'; }).length; }
  function namaTgl(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' }); }
  function muat(paksa) {
    if (M.sibuk || (!paksa && Date.now() - M.waktu < 60000)) return;
    M.waktu = Date.now();
    E.call('getClosing', [E.pin()]).then(function (l) { M.list = l; M.err = ''; E.render(); }).catch(function (e) { if (/PIN/i.test(e.message)) return; M.err = e.message || 'cek sinyal'; E.render(); });
  }
  function kirim(a, b, s) {
    var x = M.list[a], o = x && x.naik[b]; if (!o || M.sibuk) return;
    if (s === 'BALIK' && !M.pesan.trim()) { M.err = 'Tulis pesannya dulu'; E.render(); return; }
    M.sibuk = true; M.err = ''; E.render();
    E.call('accClosing', [E.pin(), x.tanggal, x.rayon, o.id, s, s === 'BALIK' ? M.pesan.trim() : '']).then(function (l) { M.list = l; M.balik = ''; M.pesan = ''; M.sibuk = false; M.waktu = Date.now(); E.render(); })
      .catch(function (e) { M.sibuk = false; M.err = 'Gagal: ' + (e.message || 'cek sinyal'); E.render(); });
  }
  function htmlMaster() {
    if (!M.list) return M.err ? '<div class="card"><div class="h">Closing</div><div class="muted">Belum kebaca: ' + esc(M.err) + '</div></div>' : '';
    if (!M.list.length) return '';
    var h = '<div class="card"><div class="h">Closing</div>' + (M.err ? '<div class="err" style="text-align:left" role="alert">' + esc(M.err) + '</div>' : '');
    M.list.forEach(function (x, a) {
      var n = nunggu(x), bk = x.naik.some(function (o) { return o.status === 'BALIK'; }), c = x.closing, g = c.ringkas || {};
      if (a && !n && !bk) return;   // yang udah beres cukup yang terbaru
      h += '<div style="padding:8px 0;border-bottom:1px solid #f3ead9"><div class="row"><b>' + esc(namaTgl(x.tanggal)) + ' · ' + esc(x.rayon) + '</b>' +
        '<span class="tag" style="' + (n ? 'background:#ffd9d9;color:#ab0808' : bk ? 'background:#ffe7b3;color:#724a00' : 'background:#e3f2e4;color:#17682e') + '">' + (n ? n + ' nunggu ACC' : bk ? 'nunggu admin' : 'aman') + '</span></div>' +
        '<div class="muted">Closing ' + esc(c.jam) + ' · cash ' + rp(c.cash) + ' · QRIS ' + rp(c.qr) + ' · pengeluaran ' + rp(c.exp) + '</div>' +
        '<div class="muted">' + [g.nExp ? g.okeExp + ' dari ' + g.nExp + ' pengeluaran di-ACC admin' + (g.tanpaNota ? ' (' + g.tanpaNota + ' tanpa nota)' : '') : '', g.batal ? g.batal + ' transaksi batal' : '', g.bayar ? g.bayar + ' transaksi diganti cash/QRIS' : ''].filter(String).join(' · ') + '</div>';
      x.naik.forEach(function (o, b) {
        if (o.status === 'ACC') return;
        h += '<div style="background:#fbf4e6;border-radius:12px;padding:10px 12px;margin-top:8px"><b>' + esc(o.judul) + '</b><div style="font-size:14px">' + esc(o.isi) + '</div>' +
          '<div class="muted">' + (o.catatan ? (o.dari === 'crew' ? 'Jawaban crew: ' : 'Catatan admin: ') + esc(o.catatan) : 'Belum ada keterangan') + '</div>';
        if (o.status === 'BALIK') h += '<div class="muted">Udah dibalikin: ' + esc(o.pesan) + '</div>';
        else if (M.balik === a + '-' + b) h += '<input aria-label="Pesan buat admin" placeholder="Pesan buat admin" maxlength="150" style="width:100%;margin-top:8px;padding:11px;border:1.5px solid #cdbb9f;border-radius:12px;font-size:16px" value="' + esc(M.pesan) + '" oninput="CK.pesan(this.value)">' +
          '<div class="dua" style="margin-top:8px"><button class="btn" style="padding:11px" onclick="CK.kirim(' + a + ',' + b + ',\'BALIK\')"' + (M.sibuk ? ' disabled' : '') + '>Balikin</button><button class="btn t" style="padding:11px" onclick="CK.balik(\'\')">Nggak jadi</button></div>';
        else h += '<div class="dua" style="margin-top:8px"><button class="btn" style="padding:11px;background:#1a7f37" onclick="CK.kirim(' + a + ',' + b + ',\'ACC\')"' + (M.sibuk ? ' disabled' : '') + '>ACC</button><button class="btn t" style="padding:11px" onclick="CK.balik(\'' + a + '-' + b + '\')">Balikin</button></div>';
        h += '</div>';
      });
      h += '</div>';
    });
    return h + '</div>';
  }
  return {
    pasang: function (e) { E = e; }, mulai: mulai, buka: buka, ringkasan: ringkasan, pilih: pilih, jawab: jawab, lihat: lihat, htmlCek: htmlCek, htmlAlasan: htmlAlasan, ketTombol: ketTombol, segar: segar,
    alasan: function (v) { alasan = v; segar(); }, aktif: function () { return aktif(D, tgl); }, kurang: function () { return aktif(D, tgl) ? kurang(D, E.form(), cek, alasan) : ''; },
    kiriman: function () { return kiriman(D, cek, alasan); }, beres: function () { try { localStorage.removeItem(kunci()); } catch (e) {} },
    muat: muat, kirim: kirim, htmlMaster: htmlMaster, pesan: function (v) { M.pesan = v; }, balik: function (k) { M.balik = k; M.pesan = ''; M.err = ''; E.render(); }, mengetik: function () { return !!M.balik; },
    lupa: function () { D = null; M.list = null; M.waktu = 0; M.balik = ''; }, hitung: { baris: baris, kurang: kurang, kiriman: kiriman, belumTutup: belumTutup, selisih: selisih }
  };
})();
if (typeof module !== 'undefined') module.exports = CK;
