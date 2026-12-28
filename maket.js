// Maket 3D di Master Kora, tab Hari ini. Cuma nampilin data dari getLive, nggak ngubah apa-apa.
// Three.js diambil dari folder three/ di repo ini, dan baru dimuat pas maketnya dibuka.
var MK = (function () {
  var MERAH = 0xab0808, KREM = 0xfbf4e6, HITAM = 0x1d1410, KAYU = 0x9a5b34, HIJAU = 0x4f7a45;
  var wadah = null, kanvas = null, label = {}, T = null, R = null, scene, cam, tukang = {}, antre = [], cair, papan, gerobak;
  var data = null, trxLama = null, status = 'belum', onPilih = null, onGagal = null;
  var yaw = 0, yawTuju = 0, isi = 0, isiTuju = 0, denyut = 0, terakhir = 0, kotor = true;
  var diam = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var OBJEK = [
    ['omzet', 'Omzet', [0.1, 3.35, -0.9]],
    ['cup', 'Target cup', [-3.5, 3.55, 2.1]],
    ['menu', 'Menu terlaris', [3.7, 2.85, -2.5]],
    ['antre', 'Belum diambil', [-2.1, 0, 4.7]],
    ['trx', 'Transaksi', [4.9, 0, 2.7]]
  ];

  function pendek(n) { n = Number(n || 0); if (n >= 1e6) return 'Rp' + (Math.round(n / 1e4) / 100).toFixed(2).replace('.', ',') + ' jt'; if (n >= 1e3) return 'Rp' + Math.round(n / 1e3) + ' rb'; return 'Rp' + n; }
  function shiftAkhir(d) { var k = Object.keys(d.shift || {}).sort().pop(); return k ? d.shift[k] : null; }
  function ringkas(d) {
    var s = shiftAkhir(d), top = Object.keys(d.menu || {}).sort(function (a, b) { return d.menu[b] - d.menu[a]; });
    return { omzet: pendek(d.omzet), cup: (s ? s.cup : 0) + '/' + (d.target || 0) + ' cup', menu: top[0] ? '1. ' + top[0] : 'Menu', antre: (d.menunggu || 0) + ' nunggu', trx: (d.trx || 0) + ' trx',
      isi: d.target && s ? Math.max(0, Math.min(1, s.cup / d.target)) : 0, top: top.slice(0, 3).map(function (k) { return [k, d.menu[k]]; }) };
  }

  // ---------- bikin bentuk ----------
  var bahan = {};
  function mat(c, o) { var k = c + JSON.stringify(o || {}); return bahan[k] || (bahan[k] = new T.MeshLambertMaterial(Object.assign({ color: c }, o))); }
  function taruh(g, m, x, y, z, induk) { var b = new T.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; (induk || scene).add(b); return b; }
  function kotak(w, h, d, c, x, y, z, induk) { return taruh(new T.BoxGeometry(w, h, d), typeof c === 'number' ? mat(c) : c, x, y, z, induk); }
  function tabung(a, b, h, c, x, y, z, induk, sisi) { return taruh(new T.CylinderGeometry(a, b, h, sisi || 20), typeof c === 'number' ? mat(c) : c, x, y, z, induk); }
  function grup(nama, x, z) { var g = new T.Group(); g.position.set(x, 0, z); if (nama) { g.userData.objek = nama; tukang[nama] = g; } scene.add(g); return g; }
  function orang(baju, x, z, topi) {
    var g = new T.Group(); g.position.set(x, 0, z);
    tabung(.13, .2, .55, HITAM, 0, .28, 0, g, 10); tabung(.17, .24, .55, baju, 0, .78, 0, g, 10);
    taruh(new T.SphereGeometry(.2, 14, 10), mat(0xc98d62), 0, 1.24, 0, g);
    taruh(new T.SphereGeometry(.215, 14, 8, 0, 6.3, 0, 1.45), mat(topi || HITAM), 0, 1.27, 0, g);
    return g;
  }
  function pohon(x, z, s) {
    var g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    tabung(.12, .18, 1.2, KAYU, 0, .6, 0, g, 8);
    [[0, 1.75, 0, .8], [.45, 1.45, .2, .5], [-.4, 1.5, -.2, .55]].forEach(function (p) { taruh(new T.IcosahedronGeometry(p[3], 1), mat(HIJAU, { flatShading: true }), p[0], p[1], p[2], g); });
  }
  function meja(x, z) {
    var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
    tabung(.42, .42, .07, KREM, 0, .62, 0, g); tabung(.05, .05, .6, HITAM, 0, .3, 0, g, 8);
    [[.7, 0], [-.7, 0], [0, .7]].forEach(function (p) { tabung(.2, .17, .36, MERAH, p[0], .18, p[1], g, 12); });
    tabung(.07, .05, .18, 0x6b3a1e, .12, .74, .05, g, 10);
  }
  function rumah() {   // atap tinggi ala rumah Banjar, soalnya outletnya di halaman museum
    var g = new T.Group(); g.position.set(-3.1, 0, -3.2); scene.add(g);
    [-1, 1].forEach(function (a) { [-.7, .7].forEach(function (b) { tabung(.08, .08, .5, KAYU, a, .25, b, g, 8); }); });
    kotak(2.7, 1, 2, KAYU, 0, 1, 0, g); kotak(2.9, .12, 2.2, HITAM, 0, .5, 0, g);
    kotak(.5, .75, .06, HITAM, 0, .92, 1.02, g); [-.85, .85].forEach(function (x) { kotak(.4, .4, .06, 0xffd98a, x, 1.05, 1.02, g); });
    var b = new T.Shape(); b.moveTo(-1.2, 0); b.lineTo(1.2, 0); b.lineTo(0, 2.3);
    var atap = taruh(new T.ExtrudeGeometry(b, { depth: 1.7, bevelEnabled: false }), mat(0x5b3a28), 0, 1.5, -.85, g);
    atap.castShadow = true;
    var t = new T.Shape(); t.moveTo(-1.65, 0); t.lineTo(1.65, 0); t.lineTo(1.1, .5); t.lineTo(-1.1, .5);
    taruh(new T.ExtrudeGeometry(t, { depth: 2.4, bevelEnabled: false }), mat(0x6d4732), 0, 1.45, -1.2, g);
  }
  function tulisPapan(top) {
    var g = papan.getContext('2d'); g.fillStyle = '#1d1410'; g.fillRect(0, 0, 256, 320);
    g.fillStyle = '#fbf4e6'; g.textAlign = 'center'; g.font = "40px 'Bowlby One',sans-serif"; g.fillText('MENU', 128, 58);
    g.fillStyle = '#ab0808'; g.fillRect(28, 76, 200, 5); g.textAlign = 'left';
    if (!top.length) { g.fillStyle = '#d9b48a'; g.font = '600 24px Inter,sans-serif'; g.fillText('Belum ada', 28, 130); }
    top.forEach(function (m, i) {
      var y = 126 + i * 66, n = String(m[0]); g.fillStyle = '#fbf4e6'; g.font = '700 23px Inter,sans-serif';
      while (n.length > 3 && g.measureText(n).width > 200) n = n.slice(0, -1);
      g.fillText(n, 28, y); g.fillStyle = '#ffb45c'; g.fillText(m[1] + ' cup', 28, y + 27);
    });
    papan.tekstur.needsUpdate = true;
  }

  function bangun() {
    scene = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100);
    scene.add(new T.HemisphereLight(0xfff3df, 0xb98a6a, 2.1));
    var m = new T.DirectionalLight(0xffe2b8, 2.4); m.position.set(4, 11, 7); m.castShadow = true; m.shadow.mapSize.set(1024, 1024);
    Object.assign(m.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 30 }); m.shadow.normalBias = .04; scene.add(m);
    kotak(11.4, .5, 11.4, 0x6e0404, 0, -.52, 0); kotak(11, .3, 11, 0xecd9b9, 0, -.15, 0);
    for (var i = -4; i <= 4; i++) { kotak(10.9, .012, .035, 0xd8c19b, 0, .003, i * 1.2); kotak(.035, .012, 10.9, 0xd8c19b, i * 1.2, .003, 0); }
    rumah(); pohon(-4.5, .2, .95); pohon(.7, -4.5, 1.1); pohon(4.6, -4.6, .85); pohon(-4.7, 4.7, .7);
    meja(4.2, 4.1); meja(1.9, 4.4);

    var g = gerobak = grup('omzet', .1, -.9);
    kotak(3, 1.05, 1.4, MERAH, 0, .95, 0, g); kotak(3.2, .1, 1.6, KREM, 0, 1.52, 0, g);
    [[-1.35, -.6], [1.35, -.6], [-1.35, .6], [1.35, .6]].forEach(function (p) { tabung(.045, .045, 1.35, HITAM, p[0], 2.2, p[1], g, 8); });
    for (i = 0; i < 8; i++) kotak(.43, .12, 1.95, i % 2 ? KREM : MERAH, -1.505 + i * .43, 2.92, 0, g);
    for (i = 0; i < 8; i++) kotak(.43, .28, .05, i % 2 ? KREM : MERAH, -1.505 + i * .43, 2.75, .97, g);
    [-.95, .95].forEach(function (x) { var r = tabung(.42, .42, .12, HITAM, x, .42, .76, g, 24); r.rotation.x = Math.PI / 2; var v = tabung(.16, .16, .14, KREM, x, .42, .77, g, 16); v.rotation.x = Math.PI / 2; });
    kotak(.8, .55, .6, 0x3a3230, -.85, 1.84, -.15, g); tabung(.12, .16, .5, 0xd8d2c6, -.1, 1.82, .1, g, 14);
    [.35, .62, .89, 1.16].forEach(function (x, n) { tabung(.1, .075, .3, n % 2 ? 0x7a9a4b : 0x8a4b24, x, 1.72, .35, g, 12); tabung(.105, .105, .03, KREM, x, 1.88, .35, g, 12); });
    var merek = taruh(new T.PlaneGeometry(1.25, .71), new T.MeshBasicMaterial({ transparent: true, map: new T.TextureLoader().load('logo.png', function (t) { t.colorSpace = T.SRGBColorSpace; kotor = true; }) }), 0, 1.02, .712, g); merek.castShadow = false;
    g.add(orang(0x1d1410, -.1, -1.15, MERAH));

    g = grup('cup', -3.5, 2.1);
    tabung(1.15, 1.25, .18, MERAH, 0, .09, 0, g, 32);
    taruh(new T.CylinderGeometry(.92, .68, 2.3, 32, 1, true), new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false }), 0, 1.35, 0, g).castShadow = false;
    cair = taruh(new T.CylinderGeometry(1, .77, 1, 32), mat(0x6b3315), 0, .2, 0, g);
    tabung(.98, .98, .1, KREM, 0, 2.52, 0, g, 32); var sed = tabung(.06, .06, 1.1, MERAH, .3, 2.85, 0, g, 10); sed.rotation.z = -.16;

    g = grup('menu', 3.7, -2.5); g.rotation.y = .32;
    papan = document.createElement('canvas'); papan.width = 256; papan.height = 320; papan.tekstur = new T.CanvasTexture(papan); papan.tekstur.colorSpace = T.SRGBColorSpace;
    kotak(1.9, 2.3, .14, KAYU, 0, 1.45, 0, g); taruh(new T.PlaneGeometry(1.7, 2.1), new T.MeshBasicMaterial({ map: papan.tekstur }), 0, 1.45, .08, g).castShadow = false;
    [-.7, .7].forEach(function (x) { kotak(.12, .5, .12, KAYU, x, .2, 0, g); });

    g = grup('trx', 3.4, 1.5);
    kotak(1.5, .85, .85, HITAM, 0, .43, 0, g); kotak(1.6, .08, .95, KREM, 0, .89, 0, g);
    var hp = kotak(.5, .72, .06, 0x3a3230, -.3, 1.25, 0, g); hp.rotation.x = -.35; var ly = kotak(.42, .6, .02, new T.MeshBasicMaterial({ color: 0xffd98a }), -.3, 1.262, .034, g); ly.rotation.x = -.35;
    kotak(.42, .28, .36, 0x4a403c, .4, 1.07, 0, g); kotak(.26, .5, .02, 0xffffff, .4, 1.4, .05, g);
    [1.52, 1.44, 1.36].forEach(function (y) { kotak(.18, .02, .025, HITAM, .4, y, .055, g); });
    g.add(orang(MERAH, 0, -.85, HITAM));

    g = grup('antre', 0, 0); var baju = [0x2f5d73, 0xd9a441, 0x7a9a4b, 0x8c5a7a, 0xc7683b, 0x5b6b7a];
    for (i = 0; i < 6; i++) { var o = orang(baju[i], i % 2 ? .25 : -.35, 1.05 + i * .68); o.visible = false; g.add(o); antre.push(o); }
    var alas = kotak(1.3, .03, 4.3, 0xe2b7a0, -.05, .02, 2.75, g); alas.castShadow = false;

    // lampu gantung
    [[4.9, -.6], [-1.9, 4.9]].forEach(function (p) { tabung(.05, .06, 3.4, HITAM, p[0], 1.7, p[1], null, 8); });
    [[[4.9, -.6], [.1, -.9]], [[-1.9, 4.9], [.1, -.9]]].forEach(function (s) {
      for (var k = 0; k <= 9; k++) { var f = k / 9, y = 3.35 - Math.sin(f * Math.PI) * .55; var b = taruh(new T.SphereGeometry(.075, 8, 6), new T.MeshBasicMaterial({ color: 0xffd98a }), s[0][0] + (s[1][0] - s[0][0]) * f, y, s[0][1] + (s[1][1] - s[0][1]) * f); b.castShadow = false; b.receiveShadow = false; }
    });
  }

  // ---------- jalan ----------
  function ukur() {
    if (!R || !wadah.clientWidth) return;
    var w = wadah.clientWidth, h = wadah.clientHeight, t = Math.max(11.6, 14.9 * h / w), l = t * w / h;
    R.setSize(w, h, false); cam.left = -l / 2; cam.right = l / 2; cam.top = t / 2; cam.bottom = -t / 2; cam.updateProjectionMatrix(); kotor = true;
  }
  function kamera() {
    var s = Math.PI / 4 + yaw; cam.position.set(Math.sin(s) * 20, 16.5, Math.cos(s) * 20); cam.lookAt(0, .95, 0); cam.updateMatrixWorld();
    var v = new T.Vector3(), w = wadah.clientWidth, h = wadah.clientHeight;
    OBJEK.forEach(function (o) {
      v.fromArray(o[2]).project(cam); var el = label[o[0]], lebar = el.offsetWidth / 2 + 6;
      el.style.transform = 'translate(-50%,-100%) translate(' + Math.max(lebar, Math.min(w - lebar, (v.x + 1) / 2 * w)).toFixed(1) + 'px,' + Math.max(40, (1 - v.y) / 2 * h).toFixed(1) + 'px)';
    });
  }
  function bingkai(ts) {
    requestAnimationFrame(bingkai);
    if (document.hidden || !wadah.isConnected || ts - terakhir < 32) return;
    var dt = Math.min(.1, (ts - terakhir) / 1000); terakhir = ts;
    if (Math.abs(yawTuju - yaw) > .0005) { yaw += (yawTuju - yaw) * (diam ? 1 : Math.min(1, dt * 12)); kotor = true; }
    if (Math.abs(isiTuju - isi) > .001) { isi += (isiTuju - isi) * (diam ? 1 : Math.min(1, dt * 3)); aturCair(); kotor = true; }
    if (denyut > 0) { denyut = Math.max(0, denyut - dt); gerobak.scale.setScalar(1 + Math.sin(denyut * Math.PI * 4) * .05 * denyut); kotor = true; }
    if (!diam && antre[0].visible) { antre.forEach(function (o, i) { o.position.y = Math.abs(Math.sin(ts / 420 + i * 1.3)) * .06; }); kotor = true; }
    if (!kotor) return;
    kotor = false; kamera(); R.render(scene, cam);
  }
  function aturCair() { var t = Math.max(.02, isi) * 2.2, a = .68 + .24 * isi; cair.scale.set(a * .95, t, a * .95); cair.position.y = .2 + t / 2; cair.visible = isi > .003; }
  function terap() {
    if (!data) return;
    var r = ringkas(data);
    OBJEK.forEach(function (o) { label[o[0]].firstChild.textContent = r[o[0]]; label[o[0]].setAttribute('aria-label', o[1] + ': ' + r[o[0]] + '. Buka rincian'); });
    if (status !== 'siap') return;
    isiTuju = r.isi; antre.forEach(function (o, i) { o.visible = i < data.menunggu; });
    tulisPapan(r.top); if (trxLama !== null && data.trx > trxLama && !diam) denyut = 1; trxLama = data.trx; kotor = true;
  }
  function gagal(e) { status = 'gagal'; if (window.console) console.warn('Maket 3D nggak bisa jalan:', e && e.message); if (onGagal) onGagal(); }
  function pasangSentuh() {
    var awal = null, ray = new T.Raycaster();
    kanvas.addEventListener('pointerdown', function (e) { awal = { x: e.clientX, y: e.clientY, yaw: yawTuju, geser: false }; });
    window.addEventListener('pointermove', function (e) { if (!awal) return; var dx = e.clientX - awal.x; if (Math.abs(dx) > 6 || Math.abs(e.clientY - awal.y) > 6) awal.geser = true; yawTuju = Math.max(-.85, Math.min(.85, awal.yaw - dx * .006)); });
    window.addEventListener('pointercancel', function () { awal = null; });
    window.addEventListener('pointerup', function (e) {
      var a = awal; awal = null; if (!a || a.geser || e.target !== kanvas) return;
      var k = kanvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - k.left) / k.width * 2 - 1, 1 - (e.clientY - k.top) / k.height * 2), cam);
      var kena = ray.intersectObjects(scene.children, true)[0], o = kena && kena.object;
      while (o && !o.userData.objek) o = o.parent;
      if (o) onPilih(o.userData.objek);
    });
  }
  function mulai() {
    status = 'muat';
    import('./three/three.module.min.js').then(function (t) {
      T = t; R = new T.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'low-power' });
      R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.shadowMap.enabled = true;
      bangun(); aturCair(); pasangSentuh(); status = 'siap'; wadah.classList.add('siap'); terap(); ukur();
      if (window.ResizeObserver) new ResizeObserver(ukur).observe(wadah); else window.addEventListener('resize', ukur);
      kanvas.addEventListener('webglcontextrestored', function () { kotor = true; });
      if (document.fonts) document.fonts.ready.then(terap);
      requestAnimationFrame(bingkai);
    }).catch(gagal);
  }
  return {
    // Dipanggil tiap render: kanvas yang sama dipindah ke tempat barunya, jadi nggak dibikin ulang
    tempel: function (tempat, d, o) {
      onPilih = o.pilih; onGagal = o.gagal; data = d;
      if (!wadah) {
        wadah = document.createElement('div'); wadah.className = 'maket'; kanvas = document.createElement('canvas'); kanvas.setAttribute('aria-hidden', 'true'); wadah.appendChild(kanvas);
        OBJEK.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.className = 'lb'; b.appendChild(document.createElement('b')); b.onclick = function () { onPilih(x[0]); }; label[x[0]] = b; wadah.appendChild(b); });
      }
      tempat.appendChild(wadah); terap();
      if (status === 'belum') mulai(); else if (status === 'siap') ukur();
    },
    lupa: function () { data = null; trxLama = null; }, gantiHari: function () { trxLama = null; },
    gagal: function () { return status === 'gagal'; }, status: function () { return status; }, ringkas: ringkas
  };
})();
if (typeof module !== 'undefined') module.exports = MK;
