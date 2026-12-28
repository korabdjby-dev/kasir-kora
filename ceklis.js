// Checklist kerja crew: diisi di Kora POS, dicek admin di Kora Finance, diliat Fuad di Master Kora. Server: Ceklis.gs
var CL = (function () {
  // Kunci (b1, t1) kesimpen di sheet. Ganti tulisannya boleh, kuncinya jangan dipakai ulang buat kerjaan lain.
  // foto = wajib foto, oto = kecentang sendiri dari Kora POS
  var DAFTAR = [
    { k: 'b1', t: 'Gerobak, bahan, dan shot kopi udah diambil dari office' },
    { k: 'b2', t: 'Area jualan disapu' },
    { k: 'b3', t: 'Meja kursi disusun dan dilap', foto: 'Foto area duduk' },
    { k: 'b4', t: 'Gerobak dilap, payung dan lampu terpasang', foto: 'Foto gerobak dari depan' },
    { k: 'b5', t: 'Konsentrat, sea salt cream, es, dan topping siap', foto: 'Foto station bar' },
    { k: 'b6', t: 'Cup, sedotan, QRIS, dan kembalian siap' },
    { k: 'b7', t: 'Stok IN diisi', oto: 1 },
    { k: 't1', t: 'Meja kursi dirapiin dan dihitung', oto: 1 },
    { k: 't2', t: 'Alat dicuci' },
    { k: 't3', t: 'Sisa konsentrat dan sea salt cream disimpan dingin' },
    { k: 't4', t: 'Area disapu, sampah dibuang' },
    { k: 't5', t: 'Stok OUT, belanja, dan foto QRIS diisi', oto: 1 },
    { k: 't6', t: 'Uang diserahin ke admin' }
  ];
  var MULAI = '2026-12-28';   // tanggal sebelum ini nggak ditampilin
  var E = null, G = { list: null, err: '', kurang: {}, foto: {}, sibuk: false, waktu: 0, buka: '', id: 0 }, naik = '', kirimSibuk = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bagian(b) { return DAFTAR.filter(function (x) { return x.k[0] === b; }); }
  function kurangnya(item, b) { return bagian(b).filter(function (x) { return !item[x.k]; }); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function namaTgl(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' }); }

  // ---------- Kora POS ----------
  // Centang kesimpen di HP dulu, terus dikirim ulang sampai masuk. Antriannya lepas dari shift, jadi aman walau shift udah ditutup.
  function antri() { try { return JSON.parse(localStorage.getItem('kk_ceklis') || '[]'); } catch (e) { return []; } }
  function simpanAntri(l) { try { localStorage.setItem('kk_ceklis', JSON.stringify(l)); } catch (e) {} }
  function isi() { var s = E.shift(); return s ? s.ceklis || (s.ceklis = {}) : {}; }
  function catat(k, s, foto) {
    var sh = E.shift(), i = isi(); if (!sh) return;
    if (s === 'OKE') i[k] = { foto: foto || '' }; else delete i[k];
    simpanAntri(antri().concat([{ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), info: { tanggal: sh.tanggal, rayon: sh.rayon, shift: sh.shift, nama: sh.nama }, k: k, s: s, jam: new Date().toISOString(), foto: foto || '' }]));
    E.simpan(); kirim();
  }
  function kirim() {
    var l = antri(); if (kirimSibuk || !l.length || !E.pin()) return;
    l = l.slice(0, 60); kirimSibuk = true;
    E.call('simpanCeklis', [E.pin(), l], function () {
      kirimSibuk = false; var ids = l.map(function (x) { return x.id; });
      simpanAntri(antri().filter(function (x) { return ids.indexOf(x.id) < 0; })); kirim();
    }, function () { kirimSibuk = false; });
  }
  function centang(k) { catat(k, isi()[k] ? 'BATAL' : 'OKE'); E.render(); }
  function pilihFoto(inp, k) {
    var f = (inp.files || [])[0], sh = E.shift(); inp.value = ''; if (!f || naik || !sh) return;
    var beres = function (m) { naik = ''; E.render(); E.toast(m); };
    naik = k; E.render();
    E.kecilkan(f, 1200, 0.7, function (b64) {
      E.call('uploadCeklis', [E.pin(), { tanggal: sh.tanggal, rayon: sh.rayon, shift: sh.shift, nama: sh.nama }, k, b64], function (r) {
        if (E.shift() === sh) catat(k, 'OKE', r.id); beres('Foto terkirim');
      }, function (e) { beres('Foto gagal: ' + (e.message || 'cek sinyal') + '. Coba lagi'); });
    }, function () { beres('Foto nggak bisa dibaca'); });
  }
  function barisPos(x) {
    var a = isi()[x.k], kotak = '<span aria-hidden="true" style="flex:none;width:28px;height:28px;border-radius:9px;display:grid;place-items:center;font-weight:700;' + (a ? 'background:#1f6b3a;color:#fff' : 'border:2px solid #b9a78c') + '">' + (a ? '✓' : '') + '</span>';
    var gaya = 'display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:8px 0;border:0;border-bottom:1px solid #f1e6d6;background:none;text-align:left;font-size:15px;color:#1d1410';
    if (x.oto) return '<div style="' + gaya + '">' + kotak + '<span>' + x.t + '<span class="small" style="display:block;color:#5c4b44;opacity:1">Kecentang sendiri</span></span></div>';
    if (x.foto) return '<label style="' + gaya + ';cursor:pointer">' + kotak + '<span style="flex:1">' + x.t + '<b style="display:block;margin-top:2px;font-size:14px;color:#ab0808">' + (naik === x.k ? 'Mengirim foto…' : a ? 'Foto ulang' : x.foto) + '</b></span>' +
      '<input type="file" accept="image/*" capture="environment" style="position:absolute;width:1px;height:1px;opacity:0" onchange="CL.pilihFoto(this,\'' + x.k + '\')"' + (naik ? ' disabled' : '') + '></label>';
    return '<button style="' + gaya + '" aria-pressed="' + !!a + '" onclick="CL.centang(\'' + x.k + '\')">' + kotak + '<span>' + x.t + '</span></button>';
  }
  function kartuPos(b) {
    var n = bagian(b).length, s = kurangnya(isi(), b).length;
    return '<div class="card" style="gap:0"><div class="row" style="padding-bottom:6px"><b style="font-size:15px">Checklist ' + (b === 'b' ? 'buka' : 'tutup') + '</b><span class="' + (s ? 'warn' : 'ok') + '" style="font-size:13px">' + (n - s) + ' dari ' + n + '</span></div>' + bagian(b).map(barisPos).join('') + '</div>';
  }
  // Pengingat di layar kasir selama checklist buka belum lengkap
  function ingat() {
    var s = kurangnya(isi(), 'b').length;
    return s ? '<button class="btn ghost split" style="min-height:48px;font-size:14px" onclick="go(\'ceklis\')"><span>Checklist buka</span><span>' + s + ' belum</span></button>' : '';
  }
  function tanyaTutup() {
    var l = kurangnya(isi(), 't').filter(function (x) { return !x.oto; });
    return !l.length || E.tanya('Checklist tutup belum dicentang:\n- ' + l.map(function (x) { return x.t; }).join('\n- ') + '\n\nTetap tutup shift?');
  }

  // ---------- Kora Finance + Master Kora ----------
  function ambil(dari, sampai, rayon) {
    var id = ++G.id; G.waktu = Date.now();
    return E.call('getCeklis', [E.pin(), dari < MULAI ? MULAI : dari, sampai, rayon]).then(function (l) { if (id !== G.id) return; G.list = l; G.err = ''; E.render(); })
      .catch(function (e) { if (id !== G.id || /PIN/i.test(e.message)) return; G.err = e.message || 'cek sinyal'; E.render(); });
  }
  function kunci(o) { return o.tanggal + '|' + o.rayon + '|' + o.shift; }
  function tgl() { return E.tgl ? E.tgl() : ''; }
  function lihat(id) {
    G.foto[id] = 0; E.render();
    E.call('getFotoCeklis', [E.pin(), id]).then(function (f) { G.foto[id] = f; E.render(); }).catch(function (e) { delete G.foto[id]; G.err = 'Foto gagal dibuka: ' + (e.message || 'cek sinyal'); E.render(); });
  }
  function htmlFoto(x, a) {
    if (!a || !a.foto) return '';
    var f = G.foto[a.foto];
    return f ? '<img alt="' + x.foto + '" style="display:block;width:100%;border-radius:12px;margin-top:8px" src="data:' + esc(f.mime) + ';base64,' + f.b64 + '">'
      : '<button style="min-height:44px;margin-top:6px;padding:0 14px;border-radius:10px;border:1.5px solid #ab0808;background:#fff;color:#ab0808;font-weight:700;font-size:14px" onclick="CL.lihat(\'' + esc(a.foto) + '\')">' + (f === 0 ? 'Memuat…' : 'Lihat foto') + '</button>';
  }
  function tag(s, w) { return '<span class="tag" style="white-space:nowrap;' + (w === 'ok' ? 'background:#e3f2e4;color:#17682e' : w === 'x' ? 'background:#ffd9d9;color:#ab0808' : 'background:#ffe7b3;color:#724a00') + '">' + s + '</span>'; }

  function mulai() {   // Finance ganti tanggal atau outlet
    G.list = null; G.err = ''; G.kurang = {}; G.foto = {}; G.id++;
    if (tgl() >= MULAI) ambil(tgl(), tgl(), E.rayon());
  }
  function kurangDi(i) { var o = G.list[i], id = kunci(o); return G.kurang[id] || (G.kurang[id] = JSON.parse(JSON.stringify(o.cek ? o.cek.kurang : {}))); }
  function tandai(i, k) { var m = kurangDi(i); if (k in m) delete m[k]; else m[k] = ''; E.render(); var f = document.getElementById('cl' + i + k); if (f) f.focus(); }
  function tulis(i, k, v) { kurangDi(i)[k] = v; }
  function simpanCek(i) {
    var o = G.list[i], m = kurangDi(i); if (G.sibuk) return;
    if (Object.keys(m).some(function (k) { return !m[k].trim(); })) { G.err = 'Tulis dulu kurangnya apa'; E.render(); return; }
    G.sibuk = true; G.err = ''; E.render(); var id = G.id;
    E.call('cekCeklis', [E.pin(), { tanggal: o.tanggal, rayon: o.rayon, shift: o.shift }, m]).then(function (l) { G.sibuk = false; if (id === G.id) { G.list = l; G.kurang = {}; } E.render(); })
      .catch(function (e) { G.sibuk = false; G.err = 'Belum kesimpen: ' + (e.message || 'cek sinyal'); E.render(); });
  }
  function ringkasan() {
    if (tgl() < MULAI) return null;
    var l = G.list || [], ada = 0;
    l.forEach(function (o) { ada += DAFTAR.filter(function (x) { return o.item[x.k]; }).length; });
    return { siap: !!G.list, gagal: !!G.err, isi: ada, semua: l.length * DAFTAR.length, dicek: l.length > 0 && l.every(function (o) { return o.cek; }) };
  }
  function htmlFinance() {
    if (tgl() < MULAI) return '';
    var h = '<div class="card"><div class="h">Checklist crew</div>' + (G.err ? '<div class="err" role="alert" style="text-align:left">' + esc(G.err) + '</div>' : '');
    if (!G.list) return h + (G.err ? '' : '<div class="muted">Memuat checklist…</div>') + '</div>';
    if (!G.list.length) return h + '<div class="warn">Crew belum ngisi checklist di tanggal ini.</div></div>';
    G.list.forEach(function (o, i) {
      var m = kurangDi(i);
      if (G.list.length > 1) h += '<div style="margin-top:' + (i ? 18 : 0) + 'px;font-weight:700">Shift ' + o.shift + ' · ' + esc(o.nama) + '</div>';
      ['b', 't'].forEach(function (b) {
        var n = bagian(b).length, s = kurangnya(o.item, b).length;
        h += '<div class="row" style="margin-top:12px"><b>' + (b === 'b' ? 'Buka' : 'Tutup') + '</b>' + tag((n - s) + ' dari ' + n, s ? '' : 'ok') + '</div>';
        bagian(b).forEach(function (x) {
          var a = o.item[x.k], q = x.k in m;
          h += '<div style="padding:8px 0;border-bottom:1px solid #f3ead9"><div class="row"><span style="font-size:14px">' + x.t + '<span class="muted" style="display:block;' + (a ? '' : 'color:#ab0808;font-weight:700') + '">' + (a ? 'Beres jam ' + esc(a.jam) : 'Belum dicentang') + '</span></span>' +
            '<button aria-pressed="' + q + '" aria-label="Kurang: ' + x.t + '" style="flex:none;min-height:44px;padding:0 14px;border-radius:10px;font-weight:700;font-size:13px;' + (q ? 'background:#ab0808;color:#fff;border:1.5px solid #ab0808' : 'background:#fff;color:#5c4b44;border:1.5px solid #cdbb9f') + '" onclick="CL.tandai(' + i + ',\'' + x.k + '\')">Kurang</button></div>' + htmlFoto(x, a) +
            (q ? '<label class="l" for="cl' + i + x.k + '">Kurangnya apa?</label><input class="inp" style="font-size:16px" id="cl' + i + x.k + '" maxlength="150" value="' + esc(m[x.k]) + '" oninput="CL.tulis(' + i + ',\'' + x.k + '\',this.value)">' : '') + '</div>';
        });
      });
      var nk = Object.keys(m).length;
      h += '<button class="btn" onclick="CL.simpanCek(' + i + ')"' + (G.sibuk ? ' disabled' : '') + '>' + (G.sibuk ? 'Menyimpan…' : nk ? 'Simpan, ' + nk + ' kurang' : 'Oke semua') + '</button>' +
        (o.cek ? '<div class="muted" style="margin-top:8px">Udah dicek jam ' + esc(o.cek.jam) + '. Simpan lagi kalau ada yang berubah.</div>' : '');
    });
    return h + '</div>';
  }

  function muatMaster() {
    if (Date.now() - G.waktu < 60000) return;
    var d = new Date(), s = iso(d); d.setDate(d.getDate() - 6); ambil(iso(d), s, '');
  }
  function buka(k, luas) { G.buka = luas ? '-' : k; E.render(); }
  function htmlMaster() {
    if (!G.list) return G.err ? '<div class="card"><div class="h">Checklist crew</div><div class="muted">Belum kebaca: ' + esc(G.err) + '</div></div>' : '';
    if (!G.list.length) return '';
    var h = '<div class="card"><div class="h">Checklist crew</div>' + (G.err ? '<div class="err" role="alert" style="text-align:left">' + esc(G.err) + '</div>' : '');
    G.list.forEach(function (o, i) {
      var id = kunci(o), luas = G.buka ? G.buka === id : !i, semua = DAFTAR.length, belum = DAFTAR.filter(function (x) { return !o.item[x.k]; }), m = o.cek ? o.cek.kurang : {}, nk = Object.keys(m).length;
      h += '<div style="border-bottom:1px solid #f3ead9;padding:4px 0"><button aria-expanded="' + luas + '" style="display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:48px;padding:0;border:0;background:none;text-align:left;color:#1d1410;font-size:15px" onclick="CL.buka(\'' + esc(id) + '\',' + luas + ')"><span><b>' + esc(namaTgl(o.tanggal)) + '</b><span class="muted" style="display:block">' + esc(o.rayon) + (o.nama ? ' · ' + esc(o.nama) : '') + ' · ' + (o.cek ? 'udah dicek admin' : 'belum dicek admin') + '</span></span>' +
        '<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">' + (nk ? tag(nk + ' kurang', 'x') : '') + tag((semua - belum.length) + ' dari ' + semua, belum.length ? '' : 'ok') + '</span></button>';
      if (luas) {
        Object.keys(m).forEach(function (k) { var x = DAFTAR.filter(function (y) { return y.k === k; })[0]; if (x) h += '<div style="background:#ffe9e9;border-radius:12px;padding:10px 12px;margin:6px 0;font-size:14px"><b>' + x.t + '</b><br>' + esc(m[k]) + '</div>'; });
        ['b', 't'].forEach(function (b) { var l = kurangnya(o.item, b); if (l.length) h += '<div style="font-size:14px;margin:6px 0"><b>Belum pas ' + (b === 'b' ? 'buka' : 'tutup') + ':</b> ' + l.map(function (x) { return x.t; }).join('; ') + '</div>'; });
        DAFTAR.forEach(function (x) { var a = o.item[x.k]; if (a && a.foto) h += '<div class="row" style="flex-wrap:wrap;margin:8px 0;font-size:14px"><span>' + x.foto.replace('Foto ', '').replace(/^./, function (c) { return c.toUpperCase(); }) + ' <span class="muted">jam ' + esc(a.jam) + '</span></span>' + htmlFoto(x, a) + '</div>'; });
      }
      h += '</div>';
    });
    return h + '</div>';
  }
  return {
    pasang: function (e) { E = e; }, kirim: kirim, catat: catat, centang: centang, pilihFoto: pilihFoto, kartuPos: kartuPos, ingat: ingat, tanyaTutup: tanyaTutup,
    sibuk: function () { return !!naik; }, beres: function (b) { return !kurangnya(isi(), b).length; },
    mulai: mulai, tandai: tandai, tulis: tulis, simpanCek: simpanCek, lihat: lihat, htmlFinance: htmlFinance, ringkasan: ringkasan,
    muatMaster: muatMaster, buka: buka, htmlMaster: htmlMaster, lupa: function () { G.list = null; G.kurang = {}; G.foto = {}; G.waktu = 0; G.buka = ''; G.id++; }
  };
})();
