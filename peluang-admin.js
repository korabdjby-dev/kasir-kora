// Daftar peluang event, dipakai bareng Master Kora (pantau.html) dan Kora Finance (finance.html). Nempel di tab Event, tampilannya numpang gaya .ev- dari event-admin.js.
// PL.pasang({ call, pin, render, mode: 'master' | 'finance', onPin })
var PL = (function () {
  var S = { d: null, err: '', oke: '', laci: null, sibuk: false, buka: false, saring: '' }, C = {};
  var ST = { BARU: ['Belum diajuin', 'BATAL'], DIAJUIN: ['Nunggu ACC', 'CALON'], ACC: ['Siap dikirim', 'DEAL'], TERKIRIM: ['Udah dikirim', 'LUNAS'], TOLAK: ['Nggak diambil', 'BATAL'] };
  var JN = { TENANT: 'Tanya tenant', PROPOSAL: 'Tawarin minuman', EOWO: 'EO/WO' };
  var JL = { TENANT: 'Tenant', PROPOSAL: 'Proposal', EOWO: 'EO/WO' };
  var CSS = '.pl-a{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:start}.pl-j{font-size:12px;font-weight:700;color:#6b5a4a}.pl-n{font-size:19px;line-height:1.2;font-weight:700;margin:2px 0 0;overflow-wrap:anywhere}' +
    '.pl-p{border:0;background:none;padding:0;width:92px;font:600 11px/1.3 inherit;font-family:inherit;color:#6b5a4a;cursor:pointer}.pl-p img{display:block;width:92px;height:116px;object-fit:cover;object-position:top;border-radius:10px;margin-bottom:4px;background:#eadcc4}' +
    '.pl-d{display:grid;grid-template-columns:64px minmax(0,1fr);gap:7px 10px;margin:12px 0 0;font-size:15px;line-height:1.4}.pl-d dt{color:#6b5a4a;font-size:13px;line-height:21px}.pl-d dd{margin:0;overflow-wrap:anywhere}.pl-d dd.pl-k{font-weight:700}' +
    '.pl-b{position:fixed;inset:0;z-index:30;background:rgba(29,20,16,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px}.pl-b img{max-width:100%;max-height:calc(100dvh - 100px);border-radius:12px}.pl-b button{border:0;border-radius:12px;background:#fbf4e6;color:#1d1410;font:700 15px inherit;font-family:inherit;padding:12px 28px;min-height:46px}';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tgl(s, opsi) { if (!s) return ''; var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('id-ID', opsi || { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
  function pendek(s) { return tgl(s, { day: 'numeric', month: 'short' }); }
  function hariIni() { var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function cari(k) { return S.d.list.filter(function (x) { return x.kode === k; })[0]; }
  function oleh() { try { return localStorage.getItem('kp_oleh') || ''; } catch (e) { return ''; } }
  function wa(o) { return 'https://wa.me/62' + o.hp.replace(/^0/, '') + '?text=' + encodeURIComponent(o.teks); }
  function jumlah(s) { return S.d ? S.d.list.filter(function (o) { return o.status === s; }).length : 0; }

  // Sheet nggak punya kolom tempat, jadi tempatnya ditulis di depan catatan: "Tempat: Lapangan Murdjani | keterangannya".
  function bungkus(d) { if (d.tempat) d.catatan = ('Tempat: ' + d.tempat.replace(/\|/g, '/') + ' | ' + (d.catatan || '')).slice(0, 500); delete d.tempat; return d; }
  // Rapihin yang mau ditampilin. info di peluang-baru.json gantiin tulisan lama, tapi cuma kalau isinya di sheet belum diubah orang (masih sama kayak "dari").
  function rapi(o) {
    var a = o.asli || (o.asli = { acara: o.acara, kapan: o.kapan, pic: o.pic, kontak: o.kontak, catatan: o.catatan }), j = S.j || {}, x = (j.info || {})[o.kode] || {}, dari = x.dari || {};
    Object.keys(a).forEach(function (k) { o[k] = k in dari && a[k] === dari[k] ? x[k] || '' : a[k]; });
    var m = /^Tempat: (.*?) \|\s?(.*)$/.exec(o.catatan); o.tempat = m ? m[1] : 'catatan' in dari && a.catatan === dari.catatan ? x.tempat || '' : ''; if (m) o.catatan = m[2];
    var p = x.poster ? x : (j.baru || []).filter(function (b) { return b.kode === o.kode; })[0] || {};
    o.poster = /^poster\/[\w-]+\.jpg$/.test(p.poster) ? p.poster : ''; o.posterKet = p.posterKet || 'Poster';
  }
  function taruh(d) { S.d = d; d.list.forEach(rapi); }
  function ambil() { return fetch('peluang-baru.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { S.j = j; }).catch(function () {}); }

  function muat() {
    EV.muat(); var info = ambil();
    return C.call('getPeluang', [C.pin()]).then(function (d) {
      taruh(d); if (!S.laci) { S.err = ''; C.render(); }
      info.then(function () { if (!S.d || !S.j) return; S.d.list.forEach(rapi); if (!S.laci) C.render(); impor(); });
    }).catch(function (e) {
      if (/^PIN salah/i.test(e.message)) return S.buka ? C.onPin() : null;   // di tab pesanan, EV yang ngurus PIN salah
      if (S.laci) return;
      S.err = /fetch|network|load failed/i.test(e.message) ? 'Sinyal putus. Coba lagi.' : /tidak dikenal/i.test(e.message) ? 'Server belum dipasang buat fitur ini.' : e.message; C.render();
    });
  }

  // Hasil pencarian mingguan ditaruh di peluang-baru.json (publik, jadi jangan isi nomor HP). Yang belum ada di sheet dimasukin waktu tab ini dibuka.
  // baru: baris baru, kode-nya tetap, jadi nggak bakal dobel. ubah: cuma jalan kalau keterangan waktunya masih sama kayak "dari", jadi editan admin aman.
  function impor() {
    if (S.impor) return; S.impor = true;
    return Promise.resolve(S.j).then(function (j) {
      var antre = [], tambah = 0;
      (j.baru || []).forEach(function (x) { if (!cari(x.kode)) antre.push(['baru', x.kode, x]); });
      (j.ubah || []).forEach(function (x) { var o = cari(x.kode); if (o && (o.kapan === x.dari || o.asli.kapan === x.dari)) antre.push(['ubah', x.kode, x]); });
      return antre.reduce(function (p, a) {
        return p.then(function () {
          var d = {}, o = a[0] === 'ubah' && S.d && cari(a[1]);
          if (!S.d || (a[0] === 'ubah' && !o)) return;
          if (o) ['acara', 'jenis', 'tgl', 'kapan', 'pic', 'hp', 'kontak', 'catatan', 'tempat', 'sumber', 'teks', 'versi'].forEach(function (k) { d[k] = o[k]; });
          Object.keys(a[2]).forEach(function (k) { if (k !== 'dari' && k !== 'versi' && k !== 'hp') d[k] = a[2][k]; });
          bungkus(d); d.oleh = 'CLAUDE';
          return C.call('ubahPeluang', [C.pin(), a[0], d]).then(function (r) { if (S.d) { taruh(r); tambah++; } }).catch(function () {});   // gagal satu, lanjut; dicoba lagi waktu dimuat ulang
        });
      }, Promise.resolve()).then(function () { if (tambah) { S.info = tambah + ' info baru dari pencarian otomatis udah masuk.'; if (!S.laci) C.render(); } });
    }).catch(function () {}).then(function () { S.impor = false; });
  }

  function kartu(o) {
    var k = '\'' + o.kode + '\'', st = ST[o.status] || [o.status, 'BATAL'], master = C.mode === 'master', lewat = o.tgl && o.tgl < hariIni();
    var brs = function (label, isi, tebal) { return isi ? '<dt>' + label + '</dt><dd' + (tebal ? ' class="pl-k"' : '') + '>' + isi + '</dd>' : ''; };
    var s = '<div class="card"><div class="pl-a"><div><span class="ev-s ' + st[1] + '">' + esc(st[0]) + '</span><div class="pl-j" style="margin-top:10px">' + esc(JL[o.jenis] || o.jenis) + '</div><h3 class="pl-n ev-n">' + esc(o.acara) + '</h3></div>' +
      (o.poster ? '<button class="pl-p" aria-label="Lihat poster ' + esc(o.acara) + '" onclick="PL.poster(' + k + ')"><img src="' + esc(o.poster) + '" alt="" loading="lazy">' + esc(o.posterKet) + '</button>' : '') + '</div>' +
      '<dl class="pl-d">' + brs('Tanggal', (esc(o.kapan) || esc(tgl(o.tgl)) || 'Belum diumumkan') + (lewat ? ' (udah lewat)' : ''), 1) + brs('Tempat', esc(o.tempat), 1) + brs('Info', esc(o.catatan)) +
      brs('Kontak', [esc(o.pic), o.hp ? 'WA ' + esc(o.hp) : '', esc(o.kontak)].filter(Boolean).join('<br>') + (o.hp ? '' : (o.pic || o.kontak ? '<br>' : '') + '<span style="color:#ab0808">Nomor WA belum ada</span>')) + '</dl>';
    var j = [];
    if (o.ajuTgl) j.push('Diajuin ' + esc(o.ajuOleh) + ' ' + esc(pendek(o.ajuTgl)));
    if (o.putusTgl) j.push((o.status === 'TOLAK' ? 'Ditolak ' : 'Di-ACC ') + esc(o.putusOleh) + ' ' + esc(pendek(o.putusTgl)) + (o.alasan ? ': ' + esc(o.alasan) : ''));
    if (o.kirimTgl) j.push('Dikirim ' + esc(o.kirimOleh) + ' ' + esc(pendek(o.kirimTgl)));
    if (j.length) s += '<div class="muted" style="margin-top:8px;line-height:1.5">' + j.join('<br>') + '</div>';
    s += '<details class="ev-r"><summary>Lihat teks chat dan proposal</summary><div style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.45;background:#fbf4e6;border-radius:12px;padding:10px 12px">' + esc(o.teks) + '</div>' +
      '<div style="display:flex;gap:18px;margin-top:10px">' + tautan(S.d.pdf, 'Buka PDF') + (/^https?:\/\//i.test(o.sumber) ? tautan(o.sumber, 'Sumber info') : '') + '</div></details>';
    var b = function (aksi, label, tipis) { return '<button class="ev-b' + (tipis ? ' t' : '') + '" onclick="PL.buka(\'' + aksi + '\',' + k + ')">' + label + '</button>'; }, t = '';
    if (o.status === 'DIAJUIN' && master) t = b('acc', 'ACC') + b('tolak', 'Tolak', 1);
    else if ((o.status === 'BARU' || o.status === 'TOLAK') && !master) t = b('ajuin', o.status === 'TOLAK' ? 'Ajuin lagi' : 'Ajuin') + b('ubah', 'Ubah', 1);
    else if (o.status === 'ACC') t = (o.hp ? '<a class="ev-b" style="flex:1;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="' + esc(wa(o)) + '" onclick="PL.buka(\'kirim\',' + k + ')">Kirim WA</a>' + b('ubah', 'Ubah', 1) : b('ubah', 'Isi nomor PIC'));
    else t = b('ubah', 'Ubah', 1);
    return s + '<div class="ev-t">' + t + '</div></div>';
  }
  function tautan(u, label) { return '<a style="color:#ab0808;font-weight:700;font-size:14px;padding:6px 0" target="_blank" rel="noopener" href="' + esc(u) + '">' + label + '</a>'; }

  function html() {
    if (!S.d) return S.err ? '<div class="ev-e" role="alert">' + esc(S.err) + '</div><button class="ev-b t" onclick="PL.muat()">Coba lagi</button>' : '<div class="muted" style="text-align:center">Memuat daftar peluang…</div>';
    var l = S.d.list.filter(function (o) { return !S.saring || o.status === S.saring; });
    return (S.info ? '<div class="ev-o" role="status">' + esc(S.info) + '</div>' : '') + (S.oke ? '<div class="ev-o" role="status">' + esc(S.oke) + '</div>' : '') + (S.err && !S.laci ? '<div class="ev-e" role="alert">' + esc(S.err) + '</div>' : '') +
      '<button class="ev-b' + (C.mode === 'master' ? ' t' : '') + '" onclick="PL.buka(\'baru\')">Tambah peluang</button>' +
      '<div class="ev-f">' + [['', 'Semua', S.d.list.length], ['DIAJUIN', 'Nunggu ACC'], ['BARU', 'Belum diajuin'], ['ACC', 'Siap dikirim'], ['TERKIRIM', 'Udah dikirim'], ['TOLAK', 'Nggak diambil']].map(function (x) {
        return '<button class="' + (S.saring === x[0] ? 'on' : '') + '" aria-pressed="' + (S.saring === x[0]) + '" onclick="PL.saring(\'' + x[0] + '\')">' + x[1] + ' ' + (x[0] ? jumlah(x[0]) : x[2]) + '</button>'; }).join('') + '</div>' +
      (l.map(kartu).join('') || '<div class="card muted">Belum ada.</div>');
  }
  // Isi tab Event: pilihan Pesanan / Peluang, lalu daftarnya
  function halaman() {
    var n = C.mode === 'master' ? jumlah('DIAJUIN') : jumlah('ACC'), t = function (v, label) { return '<button class="' + (S.buka === v ? 'on' : '') + '" style="flex:1" aria-pressed="' + (S.buka === v) + '" onclick="PL.pindah(' + v + ')">' + label + '</button>'; };
    return '<div class="ev-f">' + t(false, 'Pesanan') + t(true, 'Peluang' + (n ? ' (' + n + ')' : '')) + '</div>' + (S.buka ? html() : EV.html());
  }

  // ===== Laci =====
  function F(k, label, v, opsi) { return '<label>' + label + '<input data-e="' + k + '" value="' + esc(v) + '" autocomplete="off" ' + (opsi || '') + '></label>'; }
  function buka(jenis, kode) {
    var o = kode && cari(kode), h, t, ok, by = F('oleh', 'Nama lu', oleh(), 'maxlength="20"'), nm = o ? '<div><b>' + esc(o.acara) + '</b></div>' : '';
    S.err = ''; S.oke = '';
    if (jenis === 'ajuin') { t = 'Ajuin ke Master'; ok = 'Ajuin'; h = nm + (o.hp ? '' : '<div class="ev-i">Nomor PIC-nya belum ada. Boleh diajuin dulu, tapi chat baru bisa dikirim kalau nomornya udah diisi.</div>') + by; }
    else if (jenis === 'acc') { t = 'ACC peluang'; ok = 'ACC'; h = nm + '<div>Abis di-ACC, admin bisa langsung ngirim chat ini' + (o.hp ? ' ke ' + esc(o.hp) : '. Nomor PIC-nya masih kosong, jadi admin perlu ngisi dulu') + '.</div><div style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;background:#fff;border-radius:12px;padding:10px 12px">' + esc(o.teks) + '</div>' + by; }
    else if (jenis === 'tolak') { t = 'Tolak peluang'; ok = 'Tolak'; h = nm + F('alasan', 'Alasan, boleh kosong', '', 'maxlength="200"') + by; }
    else if (jenis === 'kirim') { t = 'Chatnya udah kekirim?'; ok = 'Udah'; h = nm + '<div>WhatsApp kebuka dengan teks yang udah keisi, tinggal pencet kirim di sana. Kalau udah, tandain di sini. Kalau belum, tutup aja.</div>' + by; }
    else if (jenis === 'mundur') { t = 'Balikin satu langkah'; ok = 'Balikin'; h = nm + '<div>Statusnya balik ke "' + ST[{ TERKIRIM: 'ACC', ACC: 'DIAJUIN', TOLAK: 'DIAJUIN', DIAJUIN: 'BARU' }[o.status]][0] + '".</div>' + by; }
    else {
      t = o ? 'Ubah peluang' : 'Tambah peluang'; ok = 'Simpan';
      h = (o && o.status === 'ACC' ? '<div class="ev-i">Kalau teks chat atau nomor yang udah ada diganti, perlu di-ACC ulang.</div>' : '') +
        F('acara', 'Nama acara', o ? o.acara : '', 'maxlength="120"') + '<label>Jenis<select data-e="jenis" onchange="PL.contoh()">' + Object.keys(JN).map(function (x) { return '<option value="' + x + '"' + (o && o.jenis === x ? ' selected' : '') + '>' + JN[x] + '</option>'; }).join('') + '</select></label>' +
        F('tgl', 'Tanggal, buat ngurutin. Kalau cuma tau bulannya, isi akhir bulan.', o ? o.tgl : '', 'type="date"') + F('kapan', 'Keterangan waktu, kalau tanggalnya belum pasti', o ? o.kapan : '', 'maxlength="80" placeholder="Misal: sekitar April"') +
        '<div class="ev-2">' + F('pic', 'Nama PIC', o ? o.pic : '', 'maxlength="80"') + F('hp', 'Nomor WA PIC', o ? o.hp : '', 'inputmode="tel" maxlength="20"') + '</div>' + F('tempat', 'Tempat', o ? o.tempat : '', 'maxlength="100"') + F('kontak', 'Kontak lain, misal IG', o ? o.kontak : '', 'maxlength="160"') +
        F('sumber', 'Link sumber', o ? o.sumber : '', 'inputmode="url" maxlength="300" placeholder="https://"') + '<label>Info singkat<textarea data-e="catatan" maxlength="380" rows="2">' + esc(o ? o.catatan : '') + '</textarea></label>' +
        '<label>Teks chat' + (o ? '' : '. Kosongin kalau mau pakai yang otomatis.') + '<textarea data-e="teks" maxlength="2000" rows="8"' + (o ? '' : ' placeholder="' + esc(S.d.contoh.TENANT) + '"') + '>' + esc(o ? o.teks : '') + '</textarea></label>' + by;
    }
    S.laci = { jenis: jenis, o: o, kode: o ? o.kode : EV.kode(), html: h, judul: t, ok: ok };
    gambar(); var e = document.querySelector('#pl-laci .ev-laci'); if (e) e.focus();
  }
  function gambar() {
    var el = document.getElementById('pl-laci'); if (!el) { el = document.createElement('div'); el.id = 'pl-laci'; document.body.appendChild(el); }
    var x = S.laci; var isi = function (h) { if (window.HL) HL.isi(el, h); else el.innerHTML = h; };
    if (!x) { isi(''); return; }
    isi('<div class="ev-alas" onclick="if(event.target===this)PL.tutup()"><div class="ev-laci" role="dialog" aria-modal="true" aria-label="' + x.judul + '" tabindex="-1"><div class="row"><h2>' + x.judul + '</h2><button class="ev-x" aria-label="Tutup" onclick="PL.tutup()">×</button></div>' + x.html +
      '<div class="ev-e" id="pl-err" role="alert"></div><button class="ev-b" id="pl-ok" onclick="PL.simpan()">' + x.ok + '</button>' +
      (x.jenis === 'ubah' && x.o.status !== 'BARU' ? '<button class="ev-b p" onclick="PL.buka(\'mundur\',\'' + x.o.kode + '\')">Salah pencet? Balikin satu langkah</button>' : '') + '</div></div>');
  }
  function poster(kode) {
    var o = cari(kode), dulu = document.activeElement, el = document.createElement('div'); if (!o) return;
    el.className = 'pl-b'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Poster ' + o.acara);
    el.innerHTML = '<img src="' + esc(o.poster) + '" alt="Poster ' + esc(o.acara) + '"><button>Tutup</button>';
    var tutup = function () { if (window.HL) HL.pudar(el); else el.remove(); document.removeEventListener('keydown', esk); if (dulu && dulu.focus) dulu.focus(); }, esk = function (e) { if (e.key === 'Escape') tutup(); };
    el.onclick = function (e) { if (e.target.tagName !== 'IMG') tutup(); }; document.addEventListener('keydown', esk);
    document.body.appendChild(el); el.querySelector('button').focus();
  }
  function tutup() { if (S.sibuk) return; S.laci = null; gambar(); C.render(); }
  function simpan() {
    if (S.sibuk) return;
    var x = S.laci, d = { kode: x.kode }, el = document.getElementById('pl-laci'), salah = function (t) { document.getElementById('pl-err').textContent = t; };
    [].forEach.call(el.querySelectorAll('[data-e]'), function (e) { d[e.getAttribute('data-e')] = e.value.trim(); });
    if (!d.oleh) return salah('Isi dulu nama lu.');
    if ('acara' in d && !d.acara) return salah('Isi nama acaranya.');
    if (x.o) d.versi = x.o.versi;
    if ('catatan' in d) bungkus(d);
    try { localStorage.setItem('kp_oleh', d.oleh); } catch (e) {}
    S.sibuk = true; salah(''); var btn = document.getElementById('pl-ok'); btn.disabled = true; btn.textContent = 'Nyimpen…';
    C.call('ubahPeluang', [C.pin(), x.jenis, d]).then(function (r) {
      S.sibuk = false; S.laci = null; taruh(r); S.err = ''; gambar();
      var o = cari(x.kode);
      S.oke = { ajuin: 'Udah diajuin, tinggal nunggu ACC di Master.', acc: 'Udah di-ACC, chatnya bisa dikirim.', tolak: 'Peluangnya ditolak.', kirim: 'Kecatat udah dikirim.', mundur: 'Udah dibalikin.', baru: 'Peluangnya kesimpan.',
        ubah: x.o && x.o.status === 'ACC' && o && o.status === 'DIAJUIN' ? 'Kesimpan. Teks atau nomornya berubah, jadi nunggu ACC lagi.' : 'Perubahan kesimpan.' }[x.jenis];
      C.render(); window.scrollTo(0, 0);
    }).catch(function (e) {
      S.sibuk = false; if (/^PIN salah/i.test(e.message)) { S.laci = null; gambar(); return C.onPin(); }
      btn.disabled = false; btn.textContent = x.ok; salah(/fetch|network|load failed/i.test(e.message) ? 'Sinyal putus. Tutup, cek dulu udah berubah belum, baru coba lagi.' : e.message);
      if (/berubah|udah diajuin|cuma yang/.test(e.message)) muat();
    });
  }
  return {
    pasang: function (c) { C = c; var e = document.createElement('style'); e.textContent = CSS; document.head.appendChild(e); }, poster: poster, halaman: halaman, muat: muat, buka: buka, tutup: tutup, simpan: simpan,
    contoh: function () { var t = document.querySelector('#pl-laci [data-e=teks]'), j = document.querySelector('#pl-laci [data-e=jenis]'); if (t && t.placeholder) t.placeholder = S.d.contoh[j.value]; },
    pindah: function (v) { S.buka = v; S.oke = ''; EV.kosongPesan(); C.render(); }, saring: function (x) { S.saring = x; S.oke = ''; C.render(); },
    diPeluang: function () { return S.buka; }, nunggu: function () { return S.d ? jumlah('DIAJUIN') : '-'; }, galat: function () { return S.buka && !!S.err; },
    lupa: function () { S.d = null; S.oke = ''; S.info = ''; S.laci = null; gambar(); }, kosongPesan: function () { S.oke = ''; }
  };
})();
