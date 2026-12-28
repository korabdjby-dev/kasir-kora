// Maket 3D di Master Kora, tab Hari ini. Cuma nampilin data dari getLive, nggak ngubah apa-apa.
// Three.js diambil dari folder three/ di repo ini, dan baru dimuat pas maketnya dibuka.
var MK = (function () {
  var MERAH = 0xab0808, KREM = 0xfbf4e6, HITAM = 0x1d1410, KAYU = 0x9a5b34, HIJAU = 0x4f7a45;
  var wadah = null, kanvas = null, label = {}, T = null, R = null, scene, cam, antre = [], cair, papan, gerobak;
  var tenda, tutupan = [], dagangan, plang, barista, kasir, crew = [], kursi = [], daun = [], uap = [], zzz = [], koin = [], kucing, motor, pejalan, lampu, langit;
  var data = null, trxLama = null, status = 'belum', onPilih = null, onGagal = null;
  var isi = 0, isiTuju = 0, denyut = 0, terakhir = 0, kotor = true, toko = '', buka = 0, hariIni = true, lihat = true, papanLama = '', berat = 0, lelet = 0, hitungan = 0, bingkaiLalu = 0;
  var bidikan = [0, 0, 0, 0, 11.6, 14.9], bidikTuju = bidikan.slice(), lirik = 0, lirikTuju = 0;   // atas, kanan, bawah, kiri, tinggi dan lebar maket yang harus muat
  var diam = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var OBJEK = [
    ['omzet', 'Omzet', [0.1, 3.35, -0.9]],
    ['cup', 'Target cup', [-3.5, 3.55, 2.1]],
    ['menu', 'Menu terlaris', [3.7, 2.85, -2.5]],
    ['antre', 'Belum diambil', [-2.1, 0, 4.4]],
    ['trx', 'Transaksi', [4.9, 0, 2.6]]
  ];

  function pendek(n) { n = Number(n || 0); if (n >= 1e6) return 'Rp' + (Math.round(n / 1e4) / 100).toFixed(2).replace('.', ',') + ' jt'; if (n >= 1e3) return 'Rp' + Math.round(n / 1e3) + ' rb'; return 'Rp' + n; }
  function shiftAkhir(d) { var k = Object.keys(d.shift || {}).sort().pop(); return k ? d.shift[k] : null; }
  function ringkas(d) {
    var s = shiftAkhir(d), top = Object.keys(d.menu || {}).sort(function (a, b) { return d.menu[b] - d.menu[a]; });
    return { omzet: pendek(d.omzet), cup: (s ? s.cup : 0) + '/' + (d.target || 0) + ' cup', menu: top[0] ? '1. ' + top[0] : 'Menu', antre: (d.menunggu || 0) + ' nunggu', trx: (d.trx || 0) + ' trx',
      isi: d.target && s ? Math.max(0, Math.min(1, s.cup / d.target)) : 0, top: top.slice(0, 3).map(function (k) { return [k, d.menu[k]]; }) };
  }

  // Toko dianggap buka begitu ada transaksi pertama. Jam 16-20 belum ada transaksi = crew lagi siap-siap.
  function keadaan(d, ini, jam) { if (!ini || d.trx || d.batal) return 'buka'; return jam >= 16 && jam < 20 ? 'siap' : 'tutup'; }

  // ---------- bikin bentuk ----------
  var bahan = {};
  function mat(c, o) { var k = c + JSON.stringify(o || {}); return bahan[k] || (bahan[k] = new T.MeshLambertMaterial(Object.assign({ color: c }, o))); }
  function taruh(g, m, x, y, z, induk) { var b = new T.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; (induk || scene).add(b); return b; }
  function kotak(w, h, d, c, x, y, z, induk) { return taruh(new T.BoxGeometry(w, h, d), typeof c === 'number' ? mat(c) : c, x, y, z, induk); }
  function tabung(a, b, h, c, x, y, z, induk, sisi) { return taruh(new T.CylinderGeometry(a, b, h, sisi || 20), typeof c === 'number' ? mat(c) : c, x, y, z, induk); }
  function grup(nama, x, z) { var g = new T.Group(); g.position.set(x, 0, z); if (nama) { g.userData.objek = nama; } scene.add(g); return g; }
  function orang(baju, x, z, topi) {
    var g = new T.Group(); g.position.set(x, 0, z);
    tabung(.13, .2, .55, HITAM, 0, .28, 0, g, 10); tabung(.17, .24, .55, baju, 0, .78, 0, g, 10);
    taruh(new T.SphereGeometry(.2, 14, 10), mat(0xc98d62), 0, 1.24, 0, g);
    taruh(new T.SphereGeometry(.215, 14, 8, 0, 6.3, 0, 1.45), mat(topi || HITAM), 0, 1.27, 0, g);
    return g;
  }
  function pohon(x, z, s) {
    var g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g); daun.push(g);
    tabung(.12, .18, 1.2, KAYU, 0, .6, 0, g, 8);
    [[0, 1.75, 0, .8], [.45, 1.45, .2, .5], [-.4, 1.5, -.2, .55]].forEach(function (p) { taruh(new T.IcosahedronGeometry(p[3], 1), mat(HIJAU, { flatShading: true }), p[0], p[1], p[2], g); });
  }
  function meja(x, z) {
    var g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
    tabung(.42, .42, .07, KREM, 0, .62, 0, g); tabung(.05, .05, .6, HITAM, 0, .3, 0, g, 8);
    [[.7, 0], [-.7, 0], [0, .7]].forEach(function (p, i) { var k = tabung(.2, .17, .36, MERAH, p[0], .18, p[1], g, 12); k.userData = { x: p[0], z: p[1], i: i }; kursi.push(k); });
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
  function tulisPlang() {
    var c = plang.kanvas, g = c.getContext('2d'); g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, 256, 112); g.strokeStyle = '#1d1410'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 100);
    g.fillStyle = toko === 'siap' ? '#1d1410' : '#ab0808'; g.textAlign = 'center'; g.font = (toko === 'siap' ? '900 36px' : '900 58px') + " 'Bowlby One',Inter,sans-serif"; g.fillText(toko === 'siap' ? 'SIAP-SIAP' : 'TUTUP', 128, toko === 'siap' ? 69 : 77);
    plang.tekstur.needsUpdate = true;
  }
  function bikinKucing(x, z) {
    kucing = new T.Group(); kucing.position.set(x, 0, z); kucing.rotation.y = .5; scene.add(kucing);
    var o = 0xd98a3d, b = taruh(new T.SphereGeometry(.3, 16, 12), mat(o), 0, .19, 0, kucing); b.scale.set(1.25, .68, .85);
    taruh(new T.SphereGeometry(.17, 14, 10), mat(o), .33, .19, .14, kucing);
    [.27, .4].forEach(function (a) { taruh(new T.ConeGeometry(.055, .12, 4), mat(o), a, .36, .14, kucing); });
    var e = taruh(new T.TorusGeometry(.24, .05, 6, 14, 2.6), mat(0xf3e3c8), -.08, .07, .1, kucing); e.rotation.x = Math.PI / 2;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'); g.fillStyle = '#1d1410'; g.font = '700 54px Inter,sans-serif'; g.textAlign = 'center'; g.fillText('z', 32, 48);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    for (var i = 0; i < 3; i++) { var s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.position.set(x, .5, z); scene.add(s); zzz.push(s); }
  }
  function bikinMotor() {
    motor = new T.Group(); motor.position.set(0, 0, 5.05); scene.add(motor);
    [-.36, .36].forEach(function (x) { var r = tabung(.17, .17, .08, HITAM, x, .17, 0, motor, 16); r.rotation.x = Math.PI / 2; });
    kotak(.62, .16, .2, 0x2f5d73, 0, .34, 0, motor); kotak(.1, .42, .16, 0x2f5d73, .3, .5, 0, motor); kotak(.42, .08, .2, HITAM, -.12, .46, 0, motor); kotak(.05, .05, .42, HITAM, .3, .72, 0, motor);
    var o = orang(0xd9a441, -.1, 0, MERAH); o.scale.setScalar(.78); o.position.y = .2; motor.add(o);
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
    langit = scene.children[0]; var m = new T.DirectionalLight(0xffe2b8, 2.4); m.position.set(4, 11, 7); m.castShadow = true; m.shadow.mapSize.set(1024, 1024);
    Object.assign(m.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 30 }); m.shadow.normalBias = .04; scene.add(m);
    kotak(11.4, .5, 11.4, 0x6e0404, 0, -.52, 0); kotak(11, .3, 11, 0xecd9b9, 0, -.15, 0);
    for (var i = -4; i <= 4; i++) { kotak(10.9, .012, .035, 0xd8c19b, 0, .003, i * 1.2); kotak(.035, .012, 10.9, 0xd8c19b, i * 1.2, .003, 0); }
    rumah(); pohon(-4.5, .2, .95); pohon(.7, -4.5, 1.1); pohon(4.6, -4.6, .85); pohon(-4.85, 4, .6);
    meja(4.1, 3.75); meja(1.75, 3.75);
    kotak(11, .014, .95, 0x5a4a42, 0, .012, 5.02).castShadow = false; for (i = -4; i <= 4; i++) kotak(.5, .016, .05, KREM, i * 1.2, .016, 5.02).castShadow = false;
    bikinKucing(4.45, .75); bikinMotor(); pejalan = orang(0x5b6b7a, 0, 4.35); scene.add(pejalan);
    crew = [orang(0x1d1410, 2.6, 2.6, MERAH), orang(MERAH, .9, 1.4, HITAM)]; crew.forEach(function (o, n) { if (!n) tabung(.2, .17, .36, MERAH, 0, .95, .32, o, 12); else { var k = tabung(.03, .03, 1.3, KAYU, .24, .65, .2, o, 6); k.rotation.x = -.25; kotak(.34, .16, .1, 0xd9a441, .24, .08, .36, o); } scene.add(o); });

    var g = gerobak = grup('omzet', .1, -.9);
    kotak(3, 1.05, 1.4, MERAH, 0, .95, 0, g); kotak(3.2, .1, 1.6, KREM, 0, 1.52, 0, g);
    [[-1.35, -.6], [1.35, -.6], [-1.35, .6], [1.35, .6]].forEach(function (p) { tabung(.045, .045, 1.35, HITAM, p[0], 2.2, p[1], g, 8); });
    tenda = new T.Group(); tenda.position.set(0, 2.92, -.975); g.add(tenda);
    for (i = 0; i < 8; i++) { kotak(.43, .12, 1.95, i % 2 ? KREM : MERAH, -1.505 + i * .43, 0, .975, tenda); kotak(.43, .28, .05, i % 2 ? KREM : MERAH, -1.505 + i * .43, -.17, 1.945, tenda); }
    [[2.78, .05, 0, .66], [.05, 1.3, 1.39, 0]].forEach(function (p) { var t = new T.Group(); t.position.set(p[2], 2.87, p[3]); g.add(t); for (var k = 0; k < 5; k++) kotak(p[0], .26, p[1], k % 2 ? 0x8d0707 : 0xa30a0a, 0, -.13 - k * .26, 0, t); tutupan.push(t); });
    [-.95, .95].forEach(function (x) { var r = tabung(.42, .42, .12, HITAM, x, .42, .76, g, 24); r.rotation.x = Math.PI / 2; var v = tabung(.16, .16, .14, KREM, x, .42, .77, g, 16); v.rotation.x = Math.PI / 2; });
    dagangan = new T.Group(); g.add(dagangan);
    kotak(.8, .55, .6, 0x3a3230, -.85, 1.84, -.15, dagangan); tabung(.12, .16, .5, 0xd8d2c6, -.1, 1.82, .1, dagangan, 14);
    [.35, .62, .89, 1.16].forEach(function (x, n) { tabung(.1, .075, .3, n % 2 ? 0x7a9a4b : 0x8a4b24, x, 1.72, .35, dagangan, 12); tabung(.105, .105, .03, KREM, x, 1.88, .35, dagangan, 12); });
    var merek = taruh(new T.PlaneGeometry(1.25, .71), new T.MeshBasicMaterial({ transparent: true, map: new T.TextureLoader().load('logo.png', function (t) { t.colorSpace = T.SRGBColorSpace; kotor = true; }) }), 0, 1.02, .712, g); merek.castShadow = false;
    barista = orang(0x1d1410, -.1, -1.15, MERAH); g.add(barista);
    for (i = 0; i < 4; i++) { var u = taruh(new T.SphereGeometry(.11, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), -.85, 2.2, -.1, g); u.castShadow = u.receiveShadow = false; uap.push(u); }
    for (i = 0; i < 6; i++) { var ko = tabung(.13, .13, .04, 0xffc23d, 0, 3, 0, g, 16); ko.visible = false; koin.push(ko); }
    var pk = document.createElement('canvas'); pk.width = 256; pk.height = 112; plang = new T.Group(); plang.position.set(0, 2.86, .8); plang.scale.setScalar(1.3); g.add(plang); plang.kanvas = pk; plang.tekstur = new T.CanvasTexture(pk); plang.tekstur.colorSpace = T.SRGBColorSpace;
    [-.5, .5].forEach(function (x) { kotak(.025, .32, .025, HITAM, x, -.14, 0, plang); }); kotak(1.5, .66, .05, KAYU, 0, -.6, 0, plang); taruh(new T.PlaneGeometry(1.44, .62), new T.MeshBasicMaterial({ map: plang.tekstur }), 0, -.6, .03, plang).castShadow = false;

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
    kasir = orang(MERAH, 0, -.85, HITAM); g.add(kasir); g.userData.layar = ly;

    g = grup('antre', 0, 0); var baju = [0x2f5d73, 0xd9a441, 0x7a9a4b, 0x8c5a7a, 0xc7683b, 0x5b6b7a];
    for (i = 0; i < 6; i++) { var o = orang(baju[i], i % 2 ? .25 : -.35, 1.05 + i * .6); o.visible = false; g.add(o); antre.push(o); }
    var alas = kotak(1.3, .03, 3.75, 0xe2b7a0, -.05, .02, 2.55, g); alas.castShadow = false;

    // lampu gantung
    lampu = new T.MeshBasicMaterial({ color: 0xffd98a });
    [[4.9, -.6], [-1.9, 4.35]].forEach(function (p) { tabung(.05, .06, 3.4, HITAM, p[0], 1.7, p[1], null, 8); });
    [[[4.9, -.6], [.1, -.9]], [[-1.9, 4.35], [.1, -.9]]].forEach(function (s) {
      for (var k = 0; k <= 9; k++) { var f = k / 9, y = 3.35 - Math.sin(f * Math.PI) * .55; var b = taruh(new T.SphereGeometry(.075, 8, 6), lampu, s[0][0] + (s[1][0] - s[0][0]) * f, y, s[0][1] + (s[1][1] - s[0][1]) * f); b.castShadow = false; b.receiveShadow = false; }
    });
  }

  // ---------- jalan ----------
  function ukur() {
    if (!R || !wadah.clientWidth) return;
    R.setSize(wadah.clientWidth, wadah.clientHeight, false); bingkaiKamera();
  }
  // Maketnya dipasin di dalam pinggiran b (px): layar lebar nyisain tempat buat tulisan dan panel di atas kanvas yang sama
  function bingkaiKamera() {
    var w = wadah.clientWidth, h = wadah.clientHeight, b = bidikan, lw = Math.max(80, w - b[1] - b[3]), lh = Math.max(80, h - b[0] - b[2]), u = Math.max(b[4], b[5] * lh / lw) / lh, x = b[3] + lw / 2, y = b[0] + lh / 2;
    cam.left = -u * x; cam.right = u * (w - x); cam.top = u * y; cam.bottom = -u * (h - y); cam.updateProjectionMatrix(); kotor = true;
  }
  function kamera() {
    var s = Math.PI / 4 + lirik; cam.position.set(Math.sin(s) * 20, 16.5, Math.cos(s) * 20); cam.lookAt(0, .95, 0); cam.updateMatrixWorld();
    var v = new T.Vector3(), w = wadah.clientWidth, h = wadah.clientHeight;
    OBJEK.forEach(function (o) {
      v.fromArray(o[2]).project(cam); var el = label[o[0]], lebar = el.offsetWidth / 2 + 6;
      el.style.transform = 'translate(-50%,-100%) translate(' + Math.max(lebar, Math.min(w - lebar, (v.x + 1) / 2 * w)).toFixed(1) + 'px,' + Math.max(40, (1 - v.y) / 2 * h).toFixed(1) + 'px)';
    });
  }
  function hidup(t, dt) {   // t dalam detik
    var b = buka, tutup = 1 - b, ayun = Math.sin(t * 1.6);
    tenda.scale.z = .84 + .16 * b; tenda.rotation.x = ayun * .012 * b; tutupan.forEach(function (x) { x.scale.y = Math.max(.02, tutup); x.visible = tutup > .02; });
    dagangan.visible = b > .3; plang.visible = b < .6; plang.rotation.z = Math.sin(t * 2.1) * .07; plang.rotation.x = -tutup * .02;
    barista.visible = b > .5; barista.position.x = -.1 + Math.sin(t * .9) * .75; barista.position.y = Math.abs(Math.sin(t * 5)) * .05; barista.rotation.y = Math.cos(t * .9) * .6;
    kasir.visible = b > .5; kasir.rotation.y = Math.sin(t * 1.1) * .35; kasir.position.y = Math.abs(Math.sin(t * 3)) * .03;
    var siap = toko === 'siap'; crew.forEach(function (o) { o.visible = siap; });
    if (siap) { var j = Math.sin(t * .55); crew[0].position.set(1.9 + j * 1.3, Math.abs(Math.sin(t * 6)) * .06, 2.7); crew[0].rotation.y = Math.cos(t * .55) > 0 ? 1.57 : -1.57; crew[1].position.x = .2 + Math.sin(t * .4) * .9; crew[1].rotation.y = Math.sin(t * 4) * .35; }
    var atas = siap ? .5 + .5 * Math.sin(t * .55) : tutup;
    kursi.forEach(function (k, n) { var a = siap ? Math.max(0, Math.min(1, atas * 1.6 - (n % 3) * .3)) : atas, u = k.userData; k.position.set(u.x * (1 - a * .68), .18 + a * .66 + Math.sin(a * Math.PI) * .35, u.z * (1 - a * .68)); k.rotation.x = a * Math.PI; });
    daun.forEach(function (g, i) { g.rotation.z = Math.sin(t * 1.2 + i * 1.7) * .035; g.rotation.x = Math.cos(t + i) * .02; });
    uap.forEach(function (u, i) { var f = (t * .45 + i / 4) % 1; u.visible = b > .5; u.position.set(-.85 + Math.sin(f * 7 + i) * .1, 2.2 + f * .75, .62); u.scale.setScalar(.5 + f * 1.1); u.material.opacity = Math.sin(f * Math.PI) * .6; });
    lampu.color.setHex(0x9a8a72).lerp(new T.Color(0xffd98a), b * (.86 + .14 * Math.sin(t * 5))); langit.intensity = 1.65 + .45 * b;
    kucing.scale.y = 1 + Math.sin(t * 1.9) * .06; zzz.forEach(function (z, i) { var f = (t * .32 + i / 3) % 1; z.visible = tutup > .5; z.position.set(4.8 + f * .3 + Math.sin(f * 6) * .08, .55 + f * 1.3, .9); z.scale.setScalar(.35 + f * .4); z.material.opacity = Math.sin(f * Math.PI); });
    var fm = (t % 11) / 4.2; motor.visible = fm < 1; if (fm < 1) { motor.position.x = -5.3 + fm * 10.6; motor.scale.setScalar(Math.min(1, Math.sin(fm * Math.PI) * 5)); motor.position.y = Math.abs(Math.sin(t * 14)) * .02; }
    var fp = ((t + 6) % 19) / 13; pejalan.visible = fp < 1; if (fp < 1) { pejalan.position.set(5.2 - fp * 10.4, Math.abs(Math.sin(t * 7)) * .07, 4.42); pejalan.rotation.y = -1.57; pejalan.scale.setScalar(.92 * Math.min(1, Math.sin(fp * Math.PI) * 6)); }
    antre.forEach(function (o, i) { var tuju = o.userData.ada ? 1 : 0, v = o.scale.x + (tuju - o.scale.x) * (diam ? 1 : Math.min(1, dt * 5)); o.scale.setScalar(Math.max(.001, v)); o.visible = v > .02; o.position.y = Math.abs(Math.sin(t * 2.4 + i * 1.3)) * .06; o.rotation.y = 3.1 + Math.sin(t * .8 + i * 2) * .5; });
    if (cair.visible) { cair.rotation.z = Math.sin(t * 1.8) * .018; cair.rotation.x = Math.cos(t * 1.5) * .018; }
    if (denyut > 0) { denyut = Math.max(0, denyut - dt / 1.6); gerobak.scale.setScalar(1 + Math.sin(denyut * Math.PI * 5) * .045 * denyut); var q = 1 - denyut;
      koin.forEach(function (k, i) { k.visible = denyut > 0; k.position.set((i - 2.5) * .5 * q, 3 + Math.sin(q * Math.PI) * (1.1 + (i % 3) * .25), .4); k.rotation.set(t * 9 + i, 0, t * 5); }); }
  }
  function bingkai(ts) {
    requestAnimationFrame(bingkai);
    var jeda = ts - bingkaiLalu; bingkaiLalu = ts;
    // Popup kebuka atau halaman digulung lewat: 3D-nya berhenti dulu, biar gerakan lain tetap mulus
    if (document.hidden || !wadah.isConnected || !lihat || document.documentElement.classList.contains('kunci') || ts - terakhir < (berat > 1 ? 30 : 12)) return;
    var dt = Math.min(.1, (ts - terakhir) / 1000), tuju = toko === 'buka' ? 1 : 0; terakhir = ts;
    if (jeda < 200) { lelet = lelet * .95 + jeda * .05; if (++hitungan > 60 && lelet > 26 && berat < 2) { berat++; hitungan = 0; lelet = 16; R.setPixelRatio(berat > 1 ? 1 : 1.35); ukur(); } }   // HP keberatan: gambarnya diringanin
    if (bidikan.some(function (v, i) { return Math.abs(v - bidikTuju[i]) > .02; })) { var f = diam ? 1 : Math.min(1, dt * 5.5); bidikan = bidikan.map(function (v, i) { return v + (bidikTuju[i] - v) * f; }); bingkaiKamera(); }
    if (Math.abs(lirikTuju - lirik) > .0005) { lirik += (lirikTuju - lirik) * Math.min(1, dt * 3); kotor = true; }
    if (diam && !kotor) return;
    buka = diam ? tuju : buka + (tuju - buka) * Math.min(1, dt * 3);
    if (Math.abs(isiTuju - isi) > .001) { isi += (isiTuju - isi) * (diam ? 1 : Math.min(1, dt * 3)); aturCair(); }
    hidup(diam ? 1 : ts / 1000, dt);
    if (kotor) kamera();
    if (hitungan % (berat ? 4 : 2) === 0 || kotor) R.shadowMap.needsUpdate = true;
    kotor = false; R.render(scene, cam);
  }
  function aturCair() { var t = Math.max(.02, isi) * 2.2, a = .68 + .24 * isi; cair.scale.set(a * .95, t, a * .95); cair.position.y = .2 + t / 2; cair.visible = isi > .003; }
  function terap() {
    wadah.classList.toggle('isi', !!data); if (!data) return;
    var r = ringkas(data), k = keadaan(data, hariIni, new Date().getHours()), ganti = k !== toko; toko = k; wadah.setAttribute('data-toko', k);
    if (k !== 'buka') r.omzet = k === 'siap' ? 'Lagi siap-siap' : 'Tutup · buka sekitar 17.30';
    OBJEK.forEach(function (o) { var l = label[o[0]]; l.hidden = k !== 'buka' && o[0] !== 'omzet'; l.firstChild.textContent = r[o[0]]; l.setAttribute('aria-label', o[1] + ': ' + r[o[0]] + '. Buka rincian'); });
    if (status !== 'siap') return;
    isiTuju = r.isi; antre.forEach(function (o, i) { o.userData.ada = k === 'buka' && i < data.menunggu; }); if (ganti || !plang.siap) { plang.siap = true; tulisPlang(); }
    var pt = JSON.stringify(r.top) + !!(document.fonts && document.fonts.status === 'loaded'); if (pt !== papanLama) { papanLama = pt; tulisPapan(r.top); } if (trxLama !== null && data.trx > trxLama && !diam) denyut = 1; trxLama = data.trx; kotor = true;
  }
  function gagal(e) { status = 'gagal'; if (window.console) console.warn('Maket 3D nggak bisa jalan:', e && e.message); if (onGagal) onGagal(); }
  function pasangSentuh() {
    var ray = new T.Raycaster();
    kanvas.addEventListener('click', function (e) {
      var k = kanvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - k.left) / k.width * 2 - 1, 1 - (e.clientY - k.top) / k.height * 2), cam);
      var kena = ray.intersectObjects(scene.children.filter(function (x) { return x.visible && !x.isSprite; }), true)[0], o = kena && kena.object;
      while (o && !o.userData.objek) o = o.parent;
      if (o) onPilih(o.userData.objek);
    });
  }
  function mulai() {
    status = 'muat';
    import('./three/three.module.min.js').then(function (t) {
      T = t; R = new T.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'low-power' });
      R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false;
      bangun(); aturCair(); pasangSentuh(); buka = keadaan(data || {}, hariIni, new Date().getHours()) === 'buka' ? 1 : 0; if (!toko) { toko = keadaan(data || {}, hariIni, new Date().getHours()); }
      status = 'siap'; terap(); ukur();
      if (window.IntersectionObserver) new IntersectionObserver(function (e) { lihat = e[e.length - 1].isIntersecting; }).observe(wadah);
      var tampil = function () { requestAnimationFrame(function () { requestAnimationFrame(function () { wadah.classList.add('siap'); kotor = true; }); }); };
      if (R.compileAsync) R.compileAsync(scene, cam).then(tampil, tampil); else tampil();
      if (window.ResizeObserver) new ResizeObserver(ukur).observe(wadah); else window.addEventListener('resize', ukur);
      kanvas.addEventListener('webglcontextrestored', function () { kotor = true; });
      if (document.fonts) document.fonts.ready.then(function () { if (plang) plang.siap = false; terap(); });
      requestAnimationFrame(bingkai);
    }).catch(gagal);
  }
  return {
    // Dipanggil tiap render: kanvas yang sama dipindah ke tempat barunya, jadi nggak dibikin ulang
    tempel: function (tempat, d, o) {
      onPilih = o.pilih; onGagal = o.gagal; data = d; hariIni = o.hariIni !== false;
      if (!wadah) {
        wadah = document.createElement('div'); wadah.className = 'maket'; kanvas = document.createElement('canvas'); kanvas.setAttribute('aria-hidden', 'true'); wadah.appendChild(kanvas);
        OBJEK.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.className = 'lb'; b.appendChild(document.createElement('b')); b.onclick = function () { onPilih(x[0]); }; label[x[0]] = b; wadah.appendChild(b); });
      }
      if (wadah.parentNode !== tempat) { tempat.appendChild(wadah); lihat = true; }
      terap();
      if (status === 'belum') mulai(); else if (status === 'siap') ukur();
    },
    // Layar lebar: tempat maket di layar (langsung = tanpa gerakan), dan kamera yang ngikut kursor dikit
    bidik: function (b, langsung) { bidikTuju = b; if (langsung || status !== 'siap') { bidikan = b.slice(); if (status === 'siap') bingkaiKamera(); } },
    lirik: function (x) { lirikTuju = diam ? 0 : x * .07; },
    lupa: function () { data = null; trxLama = null; }, gantiHari: function () { trxLama = null; },
    gagal: function () { return status === 'gagal'; }, status: function () { return status; }, ringkas: ringkas, keadaan: keadaan
  };
})();
if (typeof module !== 'undefined') module.exports = MK;
