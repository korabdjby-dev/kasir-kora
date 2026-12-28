// Penghalus layar, dipakai Master Kora, Kora Finance, dan Kora POS. Layar baru digambar di kertas dulu, terus cuma bagian yang beda yang dipindah ke halaman.
// Jadi nggak kedip tiap 15 detik, gulungan dan isian nggak ilang, dan popup bisa masuk-keluar dengan gerakan.
var HL = (function () {
  var diam = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var LAPIS = '.alas,.ev-alas', LACI = '.laci,.ev-laci', ANGKA = '.big,.pill b,.k b', PELAN = 'cubic-bezier(.22,.8,.24,1)';
  var jalan = false;   // angka boleh ngitung naik/turun
  var A = { isi: '.wrap', geser: '.wrap,.top > .big,.top > .split,.top > .small', angka: ANGKA, lama: 650 };   // bisa diganti per aplikasi lewat HL.atur

  function gerak(el, dari, ke, ms) { if (diam || !el.animate) return null; return el.animate([dari, ke], { duration: ms, easing: PELAN }); }
  function tanda(n) {
    if (n.nodeType !== 1) return String(n.nodeType);
    var c = n.classList[0] || '', s = n.nodeName + '#' + n.id + '.' + c + '|' + ['data-v', 'data-e', 'data-q'].map(function (a) { return n.getAttribute(a) || ''; }).join('/') + (n.type || ''), h = c === 'card' && n.firstElementChild;
    return h && h.classList.contains('h') ? s + h.textContent.replace(/\d+/g, '').slice(0, 24) : s;
  }

  // ---------- angka ngitung pelan ----------
  function bilangan(s) { var m = String(s).match(/\d[\d.]*/); return m && /^\d{1,3}(\.\d{3})*$/.test(m[0]) ? { t: m[0], n: Number(m[0].replace(/\./g, '')) } : null; }
  function hitung(node, dari, ke) {
    var a = bilangan(dari), b = bilangan(ke), no = node._no = (node._no || 0) + 1, mulai = null;
    node.nodeValue = ke;
    if (diam || !a || !b || a.n === b.n) return;
    node.nodeValue = ke.replace(b.t, a.n.toLocaleString('id-ID'));
    requestAnimationFrame(function maju(ts) {
      if (node._no !== no) return;
      if (mulai === null) mulai = ts;
      var p = Math.min(1, (ts - mulai) / A.lama), e = 1 - Math.pow(1 - p, 3);
      node.nodeValue = p < 1 ? ke.replace(b.t, Math.round(a.n + (b.n - a.n) * e).toLocaleString('id-ID')) : ke;
      if (p < 1) requestAnimationFrame(maju);
    });
  }

  // ---------- cocokin halaman sama kertas ----------
  function isian(el, baru, beda) {
    var fokus = el === document.activeElement && !el.closest(LACI);   // di popup, isian selalu ngikut catatan aplikasinya
    if (el.nodeName === 'INPUT') {
      if (el.type === 'checkbox' || el.type === 'radio') { if (!fokus || beda) el.checked = baru.hasAttribute('checked'); }
      else if (el.type !== 'file' && (!fokus || beda)) { var v = baru.getAttribute('value') || ''; if (el.value !== v) el.value = v; }
    } else if (el.nodeName === 'TEXTAREA') { if (!fokus && el.value !== baru.defaultValue) el.value = baru.defaultValue; }
    else if (el.nodeName === 'SELECT' && !fokus && el.value !== baru.value) el.value = baru.value;
  }
  function tempel(el, baru) {
    if (el.nodeType !== 1) {
      var lama = el._teks === undefined ? el.nodeValue : el._teks, t = baru.nodeValue;
      if (lama === t) return;
      el._teks = t;
      if (jalan && el.parentNode.matches && el.parentNode.matches(A.angka)) hitung(el, lama, t); else { el._no = (el._no || 0) + 1; el.nodeValue = t; }
      return;
    }
    if (el.hasAttribute('data-tetap') && baru.hasAttribute('data-tetap')) return;
    var i, a, nilai = el.getAttribute('value'), cek = el.hasAttribute('checked');
    for (i = baru.attributes.length - 1; i >= 0; i--) { a = baru.attributes[i]; if (el.getAttribute(a.name) !== a.value) el.setAttribute(a.name, a.value); }
    for (i = el.attributes.length - 1; i >= 0; i--) { a = el.attributes[i].name; if (!baru.hasAttribute(a)) el.removeAttribute(a); }
    anak(el, baru);
    isian(el, baru, nilai !== baru.getAttribute('value') || cek !== baru.hasAttribute('checked'));
  }
  function anak(el, baru) {
    var mau = [].slice.call(baru.childNodes), ada = [].slice.call(el.childNodes).filter(function (n) { return !(n.classList && n.classList.contains('pergi')); });
    mau.forEach(function (b) {
      var kini = ada[0], s = tanda(b), k = -1;
      for (var i = 0; i < ada.length; i++) if (tanda(ada[i]) === s) { k = i; break; }
      if (k < 0) { if (b.nodeType === 1 && b.matches(LAPIS)) buang(el); el.insertBefore(b, kini || null); return; }
      var n = ada.splice(k, 1)[0]; if (k > 0) el.insertBefore(n, kini);
      tempel(n, b);
    });
    ada.forEach(function (n) { if (n.nodeType === 1 && n.matches(LAPIS)) pergi(n); else n.remove(); });
  }

  // ---------- popup ----------
  function buang(el) { [].forEach.call(el.querySelectorAll('.pergi'), function (n) { n.remove(); }); }
  function pergi(n) {
    if (diam || !n.animate) { n.remove(); return; }
    n.classList.add('pergi'); n.setAttribute('inert', ''); n.setAttribute('aria-hidden', 'true');
    [].forEach.call(n.querySelectorAll('[id],[data-v],[data-r],[data-e]'), function (x) { ['id', 'data-v', 'data-r', 'data-e'].forEach(function (a) { x.removeAttribute(a); }); });   // biar nggak kebaca sebagai isian lagi
    var l = n.querySelector(LACI), pilih = { duration: 230, easing: 'cubic-bezier(.4,0,.9,.5)', fill: 'forwards' };
    if (l) l.animate([{ transform: l.style.transform || 'none' }, { transform: 'translateY(100%)' }], pilih);
    n.animate([{}, { backgroundColor: 'rgba(29,20,16,0)' }], { duration: 230, easing: 'ease-in', fill: 'forwards' });
    setTimeout(function () { n.remove(); }, 235);
  }
  function kunci() { document.documentElement.classList.toggle('kunci', [].some.call(document.querySelectorAll(LAPIS), function (n) { return !n.classList.contains('pergi'); })); }
  // Popup bisa ditarik ke bawah buat nutup
  (function () {
    var t = null;
    document.addEventListener('touchstart', function (e) {
      var l = e.target.closest && e.target.closest(LACI); t = null;
      if (!l || e.touches.length > 1 || l.scrollTop > 0 || e.target.closest('input,select,textarea') || l.closest('.pergi')) return;
      t = { l: l, x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0, jam: Date.now(), tarik: false };
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!t) return;
      var d = e.touches[0].clientY - t.y, x = Math.abs(e.touches[0].clientX - t.x);
      if (!t.tarik) { if (d < -4 || x > 12 || t.l.scrollTop > 0) { t = null; return; } if (d < 8) return; t.tarik = true; }
      t.d = Math.max(0, d - 8); if (e.cancelable) e.preventDefault(); t.l.style.transform = 'translateY(' + t.d + 'px)';
    }, { passive: false });
    function lepas(batal) {
      if (!t) return; var k = t, cepat = k.d / Math.max(1, Date.now() - k.jam) > .5; t = null;
      if (!k.tarik) return;
      if (batal !== true && (k.d > 110 || (cepat && k.d > 30))) { k.l.closest(LAPIS).click(); if (k.l.closest('.pergi') || !k.l.isConnected) return; }
      k.l.style.transform = ''; gerak(k.l, { transform: 'translateY(' + k.d + 'px)' }, { transform: 'none' }, 260);
    }
    document.addEventListener('touchend', lepas); document.addEventListener('touchcancel', function () { lepas(true); });
  })();

  // ---------- tab yang geser ----------
  function geser() {
    [].forEach.call(document.querySelectorAll('.tabs'), function (t) {
      var i = t.querySelector('.geser'), b = t.querySelector('button.on'); if (!i || !b) return;
      i.style.width = b.offsetWidth + 'px'; i.style.transform = 'translateX(' + b.offsetLeft + 'px)';
      if (!i.classList.contains('siap')) { i.offsetWidth; i.classList.add('siap'); }
    });
  }
  window.addEventListener('resize', geser);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(geser);

  function kerangka(k) {
    [].forEach.call(k.querySelectorAll(A.isi + ' .muted'), function (m) {
      if (m.children.length || !/^Memuat .*…$/.test(m.textContent)) return;
      var s = document.createElement('div'), n = m.closest('.card') ? 1 : 3; s.className = 'sk'; s.setAttribute('role', 'status'); s.setAttribute('aria-label', m.textContent);
      while (n--) s.insertAdjacentHTML('beforeend', '<div class="' + (m.closest('.card') ? '' : 'card') + '"><i></i><i></i><i></i></div>');
      m.replaceWith(s);
    });
  }
  function merah(a) { var t = a.querySelector('.top'), p = a.querySelector('.panggung'); return { t: t ? t.offsetHeight : 0, p: p ? p.offsetHeight : 0 }; }
  function letak(a) { return [].slice.call(a.querySelectorAll(A.isi + ' > *')).map(function (n) { return [n, n.offsetTop]; }); }

  return {
    atur: function (o) { Object.keys(o).forEach(function (k) { A[k] = o[k]; }); },
    // pindah: null kalau layarnya masih sama, selain itu 1 (ke kanan) atau -1 (ke kiri)
    app: function (a, kertas, pindah) {
      kerangka(kertas);
      var dulu = a.firstChild && !diam ? merah(a) : null, posisi = dulu && !pindah ? letak(a) : null;
      if (pindah && window.scrollY) window.scrollTo(0, 0);
      jalan = !pindah; anak(a, kertas); jalan = false; geser(); kunci();
      if (!dulu) return;
      var kini = merah(a), t = a.querySelector('.top'), p = a.querySelector('.panggung');
      if (pindah) {
        if (p && !dulu.p) { gerak(p, { height: Math.max(0, dulu.t - kini.t) + 'px' }, { height: kini.p + 'px' }, 420); if (dulu.t < kini.t) gerak(t, { height: dulu.t + 'px' }, { height: kini.t + 'px' }, 420); }
        else if (t && dulu.t + dulu.p !== kini.t + kini.p) gerak(t, { height: dulu.t + dulu.p - kini.p + 'px' }, { height: kini.t + 'px' }, 380);
        [].forEach.call(a.querySelectorAll(A.geser), function (n) { gerak(n, { opacity: 0, transform: 'translateX(' + pindah * 22 + 'px)' }, { opacity: 1, transform: 'none' }, 320); });
        return;
      }
      if (p && !dulu.p) gerak(p, { height: 0 }, { height: kini.p + 'px' }, 420);
      letak(a).forEach(function (x) {
        var l = posisi.filter(function (y) { return y[0] === x[0]; })[0], d = l ? l[1] - x[1] : 0;
        if (!l) gerak(x[0], { opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }, 340);
        else if (Math.abs(d) > 1 && Math.abs(d) < 900 && kini.p === dulu.p) gerak(x[0], { transform: 'translateY(' + d + 'px)' }, { transform: 'none' }, 320);
      });
    },
    // Buat popup yang punya wadah sendiri (event dan peluang)
    pudar: function (el) { var g = gerak(el, { opacity: 1 }, { opacity: 0 }, 200); if (g) g.onfinish = function () { el.remove(); }; else el.remove(); },
    isi: function (el, html) { var k = document.createElement('div'); k.innerHTML = html; anak(el, k); kunci(); }
  };
})();
