// Maket 3D di Master Kora, tab Hari ini. Cuma nampilin data dari getLive, nggak ngubah apa-apa.
// Three.js diambil dari folder three/ di repo ini, dan baru dimuat pas maketnya dibuka.
var MK = (function () {
  var MERAH = 0xab0808, KREM = 0xfbf4e6, HITAM = 0x1d1410, KAYU = 0x9a5b34;
  var wadah = null, kanvas = null, label = {}, T = null, R = null, scene, cam, antre = [], cair, papan, gerobak;
  var payung, mobil, dagangan, plang, barista, kasir, crew = [], kursi = [], daun = [], uap = [], zzz = [], koin = [], kucing, motor, pejalan, lampu, langit;
  var data = null, trxLama = null, status = 'belum', onPilih = null, onGagal = null;
  var isi = 0, isiTuju = 0, denyut = 0, terakhir = 0, kotor = true, toko = '', buka = 0, hariIni = true, lihat = true, papanLama = '', berat = 0, lelet = 0, hitungan = 0, bingkaiLalu = 0;
  var bidikan = [0, 0, 0, 0, 11.6, 14.9], bidikTuju = bidikan.slice(), lirik = 0, lirikTuju = 0;   // atas, kanan, bawah, kiri, tinggi dan lebar maket yang harus muat
  // Layar lebar doang: maketnya bisa diputer, dimiringin, dan di-zoom. Yang akhirannya T itu tujuannya, yang tampil ngejar pelan-pelan biar mulus
  var ARAH = .65, MIRING = Math.atan2(15.55, 20), main = false, putar = 0, putarT = 0, miring = MIRING, miringT = MIRING, zoom = 1, zoomT = 1, geserX = 0, geserY = 0, poros = [0, 0], laju = 14, lontar = [0, 0];
  var jari = {}, nJari = 0, jepit = null, digeser = false, kursor = null, disorot = null, goyang = [], pindahKam = false, kembali = null, petunjuk = null;
  var diam = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var OBJEK = [
    ['omzet', 'Omzet', [.6, 3.95, -1.4]],
    ['cup', 'Target cup', [-4.5, 3.55, 4.15]],
    ['menu', 'Menu terlaris', [-7.05, 2.85, -1.35]],
    ['antre', 'Belum diambil', [-.4, 0, 4.5]],
    ['trx', 'Transaksi', [1.7, 0, .7]]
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

  // Kira-kira siapa yang lagi nongkrong: satu transaksi = satu meja, orangnya sejumlah cup (1 sampai 4).
  // Hari ini: transaksi 90 menit terakhir. Yang pesanannya belum diambil masih ngantre, kecuali udah 15 menit lebih. Hari lama: sekitar sepertiga transaksinya, kayak suasana jam ramai.
  function nongkrong(d, ini, menit) {
    var l = (d.terakhir || []).filter(function (t) {
      if (t.batal) return false; if (!ini) return true;
      var j = String(t.jam || '').split(':'), u = ((menit - (+j[0] * 60 + +j[1])) % 1440 + 1440) % 1440; if (!(u >= 0)) return false; if (u > 720) u = 0;
      return u <= 90 && (t.diambil || u > 15);
    });
    if (!ini) l = l.slice(0, Math.ceil((d.trx || 0) * .35));
    return l.map(function (t) { return { no: String(t.no), orang: Math.max(1, Math.min(4, Object.keys(t.items || {}).reduce(function (n, k) { return n + Number(t.items[k] || 0); }, 0))) }; });
  }

  // ---------- bikin bentuk ----------
  var bahan = {};
  function mat(c, o) { var k = c + JSON.stringify(o || {}); return bahan[k] || (bahan[k] = new T.MeshLambertMaterial(Object.assign({ color: c }, o))); }
  function taruh(g, m, x, y, z, induk) { var b = new T.Mesh(g, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; (induk || scene).add(b); return b; }
  function kotak(w, h, d, c, x, y, z, induk) { return taruh(new T.BoxGeometry(w, h, d), typeof c === 'number' ? mat(c) : c, x, y, z, induk); }
  function tabung(a, b, h, c, x, y, z, induk, sisi) { return taruh(new T.CylinderGeometry(a, b, h, sisi || 20), typeof c === 'number' ? mat(c) : c, x, y, z, induk); }
  function grup(nama, x, z) { var g = new T.Group(); g.position.set(x, 0, z); if (nama) { g.userData.objek = nama; } scene.add(g); return g; }
  function orang(baju, x, z, topi) {
    var g = new T.Group(); g.position.set(x, 0, z); g.userData.main = true;
    tabung(.13, .2, .55, HITAM, 0, .28, 0, g, 10); tabung(.17, .24, .55, baju, 0, .78, 0, g, 10);
    taruh(new T.SphereGeometry(.2, 14, 10), mat(0xc98d62), 0, 1.24, 0, g);
    taruh(new T.SphereGeometry(.215, 14, 8, 0, 6.3, 0, 1.45), mat(topi || HITAM), 0, 1.27, 0, g);
    return g;
  }
  // Benda yang bagiannya banyak digabung jadi satu bentuk (warnanya nempel di titiknya), biar HP nggak berat walau kursinya puluhan
  function satukan(isi) {
    var g = new T.Group(), l = [], n = 0, geo = new T.BufferGeometry(), warna; isi(g); g.updateMatrixWorld(true);
    g.traverse(function (o) { if (!o.isMesh) return; var b = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); l.push([b, o.material.color]); n += b.attributes.position.count; });
    ['position', 'normal'].forEach(function (nama) { var a = new Float32Array(n * 3), i = 0; l.forEach(function (b) { a.set(b[0].attributes[nama].array, i); i += b[0].attributes[nama].array.length; }); geo.setAttribute(nama, new T.BufferAttribute(a, 3)); });
    warna = new Float32Array(n * 3); n = 0; l.forEach(function (b) { for (var i = b[0].attributes.position.count; i--; n += 3) b[1].toArray(warna, n); }); geo.setAttribute('color', new T.BufferAttribute(warna, 3));
    return [[geo, mat(0xffffff, { vertexColors: true })]];
  }
  function cetak(potongan, x, y, z, putaran, induk) { var g = new T.Group(); g.position.set(x, y, z); g.rotation.y = putaran || 0; potongan.forEach(function (p) { taruh(p[0], p[1], 0, 0, 0, g); }); (induk || scene).add(g); return g; }
  var DAUN = [0x44703c, 0x55843f, 0x3a6236];
  function pohon(x, z, s, gede) {   // gede = pohon tua yang daunnya njuntai di atas meja
    var g = cetak(satukan(function (g) {
      tabung(gede ? .26 : .07, gede ? .42 : .11, gede ? 2.7 : 1.7, 0x5a4033, 0, gede ? 1.35 : .85, 0, g, 9);
      if (gede) [[.3, .2], [-.28, .22], [.05, -.36]].forEach(function (p) { tabung(.1, .24, .7, 0x5a4033, p[0], .33, p[1], g, 6); });
      (gede ? [[0, 3.5, 0, 1.25], [1, 3.1, .35, .85], [-1, 3.15, .2, .9], [.35, 2.85, .9, .75], [-.45, 2.75, .8, .6], [.1, 4.3, -.2, .85], [0, 3.1, -.8, .8]] : [[0, 2, 0, .72], [.5, 1.75, .15, .48], [-.45, 1.8, -.1, .5], [.05, 2.45, 0, .45]])
        .forEach(function (p, i) { var d = taruh(new T.IcosahedronGeometry(p[3], 1), mat(DAUN[i % 3], { flatShading: true }), p[0], p[1], p[2], g); d.rotation.set(i, i * 2, 0); });
    }), x, 0, z, x * 2); g.scale.setScalar(s); g.userData.main = true; daun.push(g);
  }
  var ROTAN = 0x4b3c38, cetakan = null, daftarMeja = [];
  function bikinCetakan() {
    var kaki = function (g, w, h, t, c) { [-w, w].forEach(function (a) { [-w, w].forEach(function (b) { kotak(t, h, t, c, a, h / 2, b, g); }); }); };
    cetakan = {
      meja: satukan(function (g) { kaki(g, .3, .56, .07, ROTAN); kotak(.74, .07, .74, ROTAN, 0, .59, 0, g); kotak(.62, .012, .62, 0x5d4c47, 0, .63, 0, g); }),
      sender: satukan(function (g) {   // kursi rotan yang ada tangannya, ngadep ke +z
        kaki(g, .22, .36, .06, ROTAN); kotak(.52, .06, .5, 0x5d4c47, 0, .38, 0, g);
        for (var i = 0; i < 4; i++) { var b = kotak(.5 - (i === 3 ? .1 : 0), .07, .04, ROTAN, 0, .52 + i * .1, -.24 - i * .025, g); b.rotation.x = -.2; }
        [-.27, .27].forEach(function (x) { kotak(.05, .05, .5, ROTAN, x, .6, 0, g); kotak(.05, .26, .05, ROTAN, x, .48, .22, g); kotak(.05, .42, .05, ROTAN, x, .66, -.26, g); }); }),
      bakso: satukan(function (g) { kaki(g, .13, .4, .05, ROTAN); kotak(.36, .05, .36, 0x5d4c47, 0, .42, 0, g); }),
      lipat: satukan(function (g) {   // kursi lipat garis merah putih
        [-.23, .23].forEach(function (x) { var a = kotak(.03, .92, .03, 0xe9e6e0, x, .44, -.08, g); a.rotation.x = -.42; var b = kotak(.03, .5, .03, 0xe9e6e0, x, .2, .02, g); b.rotation.x = .75; kotak(.03, .03, .4, 0xe9e6e0, x, .52, .02, g); });
        for (var i = 0; i < 5; i++) { var c = i % 2 ? 0xf4e9dc : 0xc0322c, d = kotak(.088, .5, .025, c, -.176 + i * .088, .63, -.2, g); d.rotation.x = -.42; kotak(.088, .025, .4, c, -.176 + i * .088, .36, .06, g); } })
    };
  }
  function set(x, z, jenis, putaran, dua) {   // satu meja plus kursinya. Pas tutup kursinya dibalik ke atas meja, kursi bakso masuk ke kolong
    var g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = putaran || 0; g.userData.main = true; scene.add(g); cetak(cetakan.meja, 0, 0, 0, 0, g);
    var m = { g: g, kursi: [], no: '', orang: [] }; daftarMeja.push(m);
    var pasang = function (k, a, b, r) { var o = cetak(cetakan[k], a, 0, b, r, g); o.userData = { x: a, z: b, kolong: k === 'bakso' }; kursi.push(o); m.kursi.push([a, b, r]); };
    pasang(jenis, -.74, .02, Math.PI / 2); pasang(jenis, .74, -.02, -Math.PI / 2);
    if (jenis === 'sender') { pasang('bakso', .04, .62, Math.PI); if (dua) pasang('bakso', -.04, -.6, 0); }
  }
  // ---------- yang nongkrong ----------
  var BAJU = [0x2f5d73, 0xe0b04a, 0x7a9a4b, 0x8c5a7a, 0xd06a3c, 0xeee6d8, 0x33302f, 0x5f7f9c, 0xb8453f, 0xa9b7a0], KEPALA = [HITAM, 0x3b261b, HITAM, 0xd9c4b0, 0x2a1c14, 0x7d8fa3, HITAM, 0xc98a93, 0x4a2f20, HITAM], cetakOrang = [], cetakTangan = [], URUTAN = [9, 2, 14, 5, 18, 11, 0, 20, 7, 16, 4, 12, 1, 19, 8, 21, 6, 13, 3, 17, 10, 15];
  function bikinCetakanOrang() {
    BAJU.forEach(function (baju, i) {
      var celana = i % 3 ? 0x2b3440 : 0x5b5148, kulit = i % 4 === 1 ? 0xb57b52 : 0xc98d62, hijab = i % 2 && KEPALA[i] !== HITAM;
      cetakOrang.push(satukan(function (g) {
        [-.09, .09].forEach(function (x) { kotak(.14, .13, .4, celana, x, .47, .17, g); kotak(.12, .42, .12, celana, x, .23, .34, g); kotak(.13, .07, .2, 0xeae5dc, x, .035, .38, g); });
        tabung(.15, .21, .52, baju, 0, .7, 0, g, 10); kotak(.075, .075, .32, baju, -.19, .76, .14, g).rotation.x = .45;
        taruh(new T.SphereGeometry(.19, 12, 9), mat(kulit), 0, 1.12, hijab ? .075 : .02, g);
        if (hijab) { taruh(new T.SphereGeometry(.215, 12, 9), mat(KEPALA[i]), 0, 1.14, -.035, g); tabung(.15, .24, .24, KEPALA[i], 0, .93, -.01, g, 10); }
        else taruh(new T.SphereGeometry(.205, 12, 8, 0, 6.3, 0, 1.5), mat(KEPALA[i]), 0, 1.14, 0, g);
      }));
      cetakTangan.push(satukan(function (g) { kotak(.075, .075, .32, baju, 0, 0, .15, g); tabung(.062, .048, .17, [0x8a4b24, 0x7a9a4b, 0xc98d8f, 0x5a2f18][i % 4], 0, .06, .34, g, 8); tabung(.066, .066, .02, KREM, 0, .155, .34, g, 8); }));
    });
  }
  function dudukin(l) {   // meja yang udah keisi nggak pindah-pindah, transaksi baru ngambil meja kosong berikutnya
    var ada = {}; l.forEach(function (x) { ada[x.no] = x; });
    daftarMeja.forEach(function (m) { if (m.no && !ada[m.no]) { m.no = ''; m.orang.forEach(function (o) { o.userData.ada = false; }); } else if (m.no) delete ada[m.no]; });
    l.slice().reverse().forEach(function (x) {
      if (!ada[x.no]) return; var i = URUTAN.find(function (n) { return !daftarMeja[n].no && daftarMeja[n].kursi.length >= Math.min(x.orang, 3); }); if (i === undefined) i = URUTAN.find(function (n) { return !daftarMeja[n].no; }); if (i === undefined) return;
      var m = daftarMeja[i], benih = Number(x.no) || i; m.no = x.no; m.orang.forEach(function (o) { m.g.remove(o); }); m.orang = [];
      m.kursi.slice(0, x.orang).forEach(function (k, n) {
        var c = (benih * 3 + n * 7) % BAJU.length, o = cetak(cetakOrang[c], k[0], 0, k[1], k[2], m.g), t = cetak(cetakTangan[c], .19, .84, .04, 0, o);
        o.userData = { main: true, ada: true, arah: k[2], fase: benih * 1.7 + n * 2.3, tunda: n * .15 + (i % 7) * .08, tangan: t }; o.scale.setScalar(.001); m.orang.push(o);
      });
    });
  }
  function hidupinOrang(t, dt) {
    daftarMeja.forEach(function (m) { for (var i = m.orang.length; i--;) {
      var o = m.orang[i], u = o.userData, f = t + u.fase; if (u.tunda > 0 && !diam) { u.tunda -= dt; o.visible = false; continue; }
      var v = kejar(o.scale.x, u.ada ? 1 : 0, dt, 6); if (!u.ada && v < .03) { m.g.remove(o); m.orang.splice(i, 1); continue; }
      o.visible = true; o.scale.setScalar(Math.max(.001, v)); o.rotation.y = u.arah + Math.sin(f * .7) * .16 + Math.sin(f * .23) * .12;
      var tawa = Math.max(0, Math.sin(f * .41) - .82) * 5, minum = Math.max(0, Math.min(1, (Math.sin(f * .55) - .55) * 5));   // sesekali ketawa, sesekali minum
      o.position.y = Math.abs(Math.sin(t * 9)) * .035 * tawa; u.tangan.rotation.x = .3 - minum * 1.15; u.tangan.rotation.y = -minum * .55;
    } });
  }
  function tulisPlang() {
    var c = plang.kanvas, g = c.getContext('2d'); g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, 256, 112); g.strokeStyle = '#1d1410'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 100);
    g.fillStyle = toko === 'siap' ? '#1d1410' : '#ab0808'; g.textAlign = 'center'; g.font = (toko === 'siap' ? '900 36px' : '900 58px') + " 'Bowlby One',Inter,sans-serif"; g.fillText(toko === 'siap' ? 'SIAP-SIAP' : 'TUTUP', 128, toko === 'siap' ? 69 : 77);
    plang.tekstur.needsUpdate = true;
  }
  function bikinKucing(x, z) {
    kucing = new T.Group(); kucing.position.set(x, 0, z); kucing.rotation.y = .5; kucing.userData.main = true; scene.add(kucing);
    var o = 0xd98a3d, b = taruh(new T.SphereGeometry(.3, 16, 12), mat(o), 0, .19, 0, kucing); b.scale.set(1.25, .68, .85);
    taruh(new T.SphereGeometry(.17, 14, 10), mat(o), .33, .19, .14, kucing);
    [.27, .4].forEach(function (a) { taruh(new T.ConeGeometry(.055, .12, 4), mat(o), a, .36, .14, kucing); });
    var e = taruh(new T.TorusGeometry(.24, .05, 6, 14, 2.6), mat(0xf3e3c8), -.08, .07, .1, kucing); e.rotation.x = Math.PI / 2;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'); g.fillStyle = '#1d1410'; g.font = '700 54px Inter,sans-serif'; g.textAlign = 'center'; g.fillText('z', 32, 48);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    for (var i = 0; i < 3; i++) { var s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.position.set(x, .5, z); scene.add(s); zzz.push(s); }
  }
  function bodiMotor(c) {
    return satukan(function (g) {
      [-.36, .36].forEach(function (x) { var r = tabung(.17, .17, .08, HITAM, x, .17, 0, g, 16); r.rotation.x = Math.PI / 2; });
      kotak(.62, .16, .2, c, 0, .34, 0, g); kotak(.1, .42, .16, c, .3, .5, 0, g); kotak(.42, .08, .2, HITAM, -.12, .46, 0, g); kotak(.05, .05, .42, HITAM, .3, .72, 0, g);
    });
  }
  function bikinJalan() {   // yang lewat di jalan raya, sama motor yang parkir di pinggirnya
    motor = cetak(bodiMotor(0x2f5d73), 0, 0, -3.75, 0); motor.userData.main = true;
    var o = orang(0xd9a441, -.1, 0, MERAH); o.scale.setScalar(.78); o.position.y = .2; o.userData.main = false; motor.add(o);
    cetak(bodiMotor(0x2b2b2e), -6.35, .02, -2.72, 1.2).userData.main = true; cetak(bodiMotor(0x8f9499), -4, .02, -2.72, 1.35).userData.main = true;
    mobil = cetak(satukan(function (g) {
      kotak(1.7, .36, .74, 0xf1efea, 0, .4, 0, g); kotak(1.05, .3, .66, 0x2a3036, -.08, .72, 0, g); kotak(.98, .05, .62, 0xf1efea, -.08, .89, 0, g); kotak(.04, .1, .5, 0xffe9b0, .86, .42, 0, g);
      [-.52, .52].forEach(function (x) { [-.36, .36].forEach(function (z) { var r = tabung(.17, .17, .08, HITAM, x, .18, z, g, 14); r.rotation.x = Math.PI / 2; }); });
    }), 0, 0, -4.55, 0); mobil.userData.main = true;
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
    langit = scene.children[0]; var m = new T.DirectionalLight(0xffe2b8, 2.4); m.position.set(4, 11, 7); m.castShadow = true; m.shadow.mapSize.set(1536, 1536);
    Object.assign(m.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 32 }); m.shadow.normalBias = .04; scene.add(m);
    // Tata letaknya ngikut foto lokasi: jalan raya di belakang, trotoar pohon, tembok pendek, terus aspal parkiran museum
    bikinCetakan(); bikinCetakanOrang(); kotak(16.8, .5, 11.4, 0x6e0404, 0, -.52, 0); kotak(16.4, .3, 11, 0x77716c, 0, -.15, 0);
    cetak(satukan(function (g) {
      kotak(16.4, .02, 2, 0x5b5856, 0, .01, -4.1, g);                                    // jalan raya
      for (var i = -7; i <= 6; i++) kotak(.55, .012, .06, KREM, .5 + i * 1.1, .026, -4.15, g);
      for (i = 0; i < 30; i++) kotak(.547, .24, .22, i % 2 ? 0xf2efe8 : 0x26221f, -7.93 + i * .547, .12, -5.32, g);   // pembatas hitam putih
      kotak(16.4, .1, .78, 0x7d8a52, 0, .05, -2.72, g); kotak(16.4, .3, .2, 0xcfc6b4, 0, .15, -2.28, g); kotak(16.4, .05, .26, 0xe3dccb, 0, .32, -2.28, g);
      kotak(16.4, .014, .1, 0xd9a02f, 0, .008, .95, g);                                  // garis kuning di aspal
      kotak(.5, .95, .5, 0xf1eee7, 7.9, .47, -1.75, g); kotak(.6, .08, .6, 0x33302d, 7.9, .98, -1.75, g); kotak(.22, .95, .22, 0xf1eee7, 7.9, .47, -.35, g); kotak(.3, .06, .3, 0x33302d, 7.9, .97, -.35, g);   // gerbang di ujung
      for (i = 0; i < 6; i++) kotak(.03, .72, .03, 0x2b2927, 7.9, .4, -1.38 + i * .17, g); [.12, .72].forEach(function (y) { kotak(.04, .04, 1.1, 0x2b2927, 7.9, y, -.95, g); });
      [[-7.6, 1.4], [6.3, 1.4], [7.6, 4.9], [-6, 3.2], [4.5, 3.2], [-3.1, 1.7], [-.2, 2.3], [3.6, 4.9], [-5, 2.2], [.2, 4], [1.8, 1.1], [5.1, 1.2], [-2.9, 4.9], [-.5, 5.1], [3.5, 2.8], [-4.9, -1.5], [.1, -1.6]].forEach(function (p, n) { var d = kotak(.15, .012, .08, n % 3 ? 0xc9b23c : 0x9fae45, p[0], .008, p[1], g); d.rotation.y = n * 1.7; });   // daun jatuh
      tabung(.06, .08, 4.6, 0x8a8781, -7.7, 2.3, -2.6, g, 8); kotak(.06, .06, .9, 0x5d5a56, -7.7, 4.2, -2.6, g);   // tiang listrik
    }), 0, 0, 0, 0).children.forEach(function (m) { m.castShadow = true; });
    pohon(-7, -2.8, .85); pohon(-5, -2.8, 1, 1); pohon(-2.9, -2.75, .95); pohon(-.9, -2.75, 1.05); pohon(1.7, -2.8, .95, 1); pohon(4.2, -2.8, 1.08, 1); pohon(6.7, -2.85, .95, 1);
    // Jumlahnya sama kayak patokan closing: 22 meja, 10 kursi lipat, 34 kursi sender, 27 kursi bakso. Area duduk di kiri dan kanan gerobak
    [-5.2, -3.3, 3.75, 5.6].forEach(function (x, i) { set(x, -1.5, 'lipat', i % 2 ? .06 : -.05); }); set(7.15, .55, 'lipat', .05);
    [[-7, .55], [-5.2, .5], [-3.4, .6], [-7.05, 2.35], [-5.25, 2.3], [-3.4, 2.4], [-7.1, 4.2], [3.55, .6], [5.35, .55], [3.5, 2.4], [5.3, 2.35], [7.1, 2.4], [1.75, 2.5], [1.8, 4.25], [3.55, 4.2], [5.35, 4.25], [7.1, 4.2]]
      .forEach(function (p, i) { set(p[0], p[1], 'sender', (i % 5 - 2) * .035, i < 10); });
    bikinKucing(-1.75, 4.9); bikinJalan(); pejalan = orang(0x5b6b7a, 0, 5.2); scene.add(pejalan);
    crew = [orang(0x1d1410, 2.6, 2.6, MERAH), orang(MERAH, .9, 1.4, HITAM)]; crew.forEach(function (o, n) { if (!n) tabung(.2, .17, .36, MERAH, 0, .95, .32, o, 12); else { var k = tabung(.03, .03, 1.3, KAYU, .24, .65, .2, o, 6); k.rotation.x = -.25; kotak(.34, .16, .1, 0xd9a441, .24, .08, .36, o); } scene.add(o); });

    // Gerobak aslinya: kotak putih, panel merah tulisan KORA, satu roda gede di kanan, payung merah bundar
    var g = gerobak = grup('omzet', -.4, -.4), i;
    cetak(satukan(function (g) {
      kotak(2.3, 1.02, 1.1, 0xf3f1ec, 0, .95, 0, g); kotak(2.32, .78, .04, MERAH, 0, .86, .55, g); kotak(.04, .78, 1.12, MERAH, 1.15, .86, 0, g); kotak(2.4, .06, 1.2, 0xffffff, 0, 1.49, 0, g);
      for (var i = 0; i < 3; i++) { var a = kotak(.12, .2, .03, MERAH, -.98 + i * .22, 1.36, .56, g); a.rotation.z = -.5; }
      kotak(.07, 1.1, 1.16, HITAM, -1.18, .92, 0, g); kotak(.55, .06, .9, HITAM, -1.45, 1.38, 0, g); kotak(2.4, .07, 1.14, HITAM, 0, .43, 0, g);
      kotak(.24, .4, .3, 0xb9b0a2, -.95, .2, .3, g); kotak(.9, .06, .2, HITAM, .62, .72, .66, g);
      [.62, -.62].forEach(function (z) { var r = tabung(.36, .36, .12, HITAM, .62, .36, z, g, 22), v = tabung(.13, .13, .14, 0x8b8782, .62, .36, z, g, 12); r.rotation.x = v.rotation.x = Math.PI / 2; });
      tabung(.04, .04, 3.1, 0xe9e6e0, .1, 1.95, -.75, g, 8);
    }), 0, 0, 0, 0, g);
    payung = new T.Group(); payung.position.set(.1, 3.05, -.2); g.add(payung);
    for (i = 0; i < 8; i++) { var sg = new T.ConeGeometry(2.05, .78, 3, 1, true, i * Math.PI / 4, Math.PI / 4); taruh(sg, mat(i % 2 ? 0xd3262c : 0xbd161d, { side: T.DoubleSide, flatShading: true }), 0, .39, 0, payung); var rb = taruh(new T.CylinderGeometry(2.05, 2.05, .16, 3, 1, true, i * Math.PI / 4, Math.PI / 4), mat(i % 2 ? 0xd3262c : 0xbd161d, { side: T.DoubleSide }), 0, -.08, 0, payung); rb.castShadow = false; }
    tabung(.05, .05, .16, KREM, 0, .84, 0, payung, 8);
    dagangan = new T.Group(); g.add(dagangan);
    [[-.55, .62, .42], [.2, .3, .4]].forEach(function (p) { var m = kotak(p[1], p[2], .03, p[1] > .5 ? 0xd02222 : 0xffffff, p[0], 1.76, .42, dagangan); m.rotation.x = -.18; });   // papan menu merah sama QR yang dijepit
    [.55, .78, 1.01].forEach(function (x, n) { tabung(.1, .075, .3, n % 2 ? 0x7a9a4b : 0x8a4b24, x, 1.67, .3, dagangan, 12); tabung(.105, .105, .03, KREM, x, 1.83, .3, dagangan, 12); });
    var merek = taruh(new T.PlaneGeometry(1.05, .6), new T.MeshBasicMaterial({ transparent: true, map: new T.TextureLoader().load('logo.png', function (t) { t.colorSpace = T.SRGBColorSpace; kotor = true; }) }), -.2, .87, .58, g); merek.castShadow = false;
    barista = orang(0x1d1410, -.1, -.95, MERAH); g.add(barista);
    for (i = 0; i < 4; i++) { var u = taruh(new T.SphereGeometry(.11, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), -.85, 1.8, -.1, g); u.castShadow = u.receiveShadow = false; uap.push(u); }
    for (i = 0; i < 6; i++) { var ko = tabung(.13, .13, .04, 0xffc23d, 0, 3, 0, g, 16); ko.visible = false; koin.push(ko); }
    var pk = document.createElement('canvas'); pk.width = 256; pk.height = 112; plang = new T.Group(); plang.position.set(-.1, 2.55, .72); plang.scale.setScalar(1.3); g.add(plang); plang.kanvas = pk; plang.tekstur = new T.CanvasTexture(pk); plang.tekstur.colorSpace = T.SRGBColorSpace;
    [-.5, .5].forEach(function (x) { kotak(.025, .32, .025, HITAM, x, -.14, 0, plang); }); kotak(1.5, .66, .05, KAYU, 0, -.6, 0, plang); taruh(new T.PlaneGeometry(1.44, .62), new T.MeshBasicMaterial({ map: plang.tekstur }), 0, -.6, .03, plang).castShadow = false;

    g = grup('cup', -4.5, 4.15);
    tabung(1.15, 1.25, .18, MERAH, 0, .09, 0, g, 32);
    taruh(new T.CylinderGeometry(.92, .68, 2.3, 32, 1, true), new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false }), 0, 1.35, 0, g).castShadow = false;
    cair = taruh(new T.CylinderGeometry(1, .77, 1, 32), mat(0x6b3315), 0, .2, 0, g);
    tabung(.98, .98, .1, KREM, 0, 2.52, 0, g, 32); var sed = tabung(.06, .06, 1.1, MERAH, .3, 2.85, 0, g, 10); sed.rotation.z = -.16;

    g = grup('menu', -7.05, -1.35); g.rotation.y = .42;
    papan = document.createElement('canvas'); papan.width = 256; papan.height = 320; papan.tekstur = new T.CanvasTexture(papan); papan.tekstur.colorSpace = T.SRGBColorSpace;
    kotak(1.9, 2.3, .14, MERAH, 0, 1.45, 0, g); taruh(new T.PlaneGeometry(1.7, 2.1), new T.MeshBasicMaterial({ map: papan.tekstur }), 0, 1.45, .08, g).castShadow = false;
    [-.7, .7].forEach(function (x) { kotak(.12, .5, .12, HITAM, x, .2, 0, g); });

    // Meja lipat putih di samping gerobak, tempat kasir. Box ijo di sebelahnya
    g = grup('trx', 1.75, -.45);
    cetak(satukan(function (g) {
      kotak(1.5, .06, .8, 0xf6f4ef, 0, .89, 0, g); [-.66, .66].forEach(function (x) { [-.32, .32].forEach(function (z) { kotak(.05, .88, .05, 0xe2dfd8, x, .44, z, g); }); });
      kotak(.5, .36, .36, 0x2c3330, .1, .18, -.05, g); kotak(.54, .08, .4, 0x2f8a5b, .1, .4, -.05, g); kotak(.5, .1, .3, 0xffffff, .42, .97, -.2, g);
    }), 0, 0, 0, 0, g);
    var hp = kotak(.5, .72, .06, 0x3a3230, -.35, 1.25, 0, g); hp.rotation.x = -.35; var ly = kotak(.42, .6, .02, new T.MeshBasicMaterial({ color: 0xffd98a }), -.35, 1.262, .034, g); ly.rotation.x = -.35;
    kotak(.42, .28, .36, 0x4a403c, .4, 1.07, 0, g); kotak(.26, .5, .02, 0xffffff, .4, 1.4, .05, g);
    [1.52, 1.44, 1.36].forEach(function (y) { kotak(.18, .02, .025, HITAM, .4, y, .055, g); });
    kasir = orang(MERAH, 0, -.85, HITAM); g.add(kasir); g.userData.layar = ly;

    g = grup('antre', 0, 0); var baju = [0x2f5d73, 0xd9a441, 0x7a9a4b, 0x8c5a7a, 0xc7683b, 0x5b6b7a];
    for (i = 0; i < 6; i++) { var o = orang(baju[i], -.4 + (i % 2 ? .28 : -.28), 1.05 + i * .58); o.visible = false; g.add(o); antre.push(o); }
    // lampu gantung
    lampu = new T.MeshBasicMaterial({ color: 0xffd98a });
    [[7.95, 3.3], [2.65, 3.4], [-2.2, 3.3], [-7.95, 3.3]].forEach(function (p) { tabung(.03, .04, 3.1, HITAM, p[0], 1.55, p[1], null, 8); });
    [[[6.7, -2.6], [7.95, 3.3]], [[7.95, 3.3], [2.65, 3.4]], [[4.2, -2.6], [2.65, 3.4]], [[-2.2, 3.3], [-7.95, 3.3]], [[-5, -2.6], [-2.2, 3.3]]].forEach(function (s) {
      for (var k = 0; k <= 9; k++) { var f = k / 9, y = 3.05 - Math.sin(f * Math.PI) * .5; var b = taruh(new T.SphereGeometry(.07, 8, 6), lampu, s[0][0] + (s[1][0] - s[0][0]) * f, y, s[0][1] + (s[1][1] - s[0][1]) * f); b.castShadow = false; b.receiveShadow = false; }
    });
  }

  // ---------- jalan ----------
  function ukur() {
    if (!R || !wadah.clientWidth) return;
    R.setSize(wadah.clientWidth, wadah.clientHeight, false); bingkaiKamera(); kotor = true;
  }
  // Maketnya dipasin di dalam pinggiran b (px): layar lebar nyisain tempat buat tulisan dan panel di atas kanvas yang sama
  function tempatMaket() { var w = wadah.clientWidth, h = wadah.clientHeight, b = bidikan, lw = Math.max(80, w - b[1] - b[3]), lh = Math.max(80, h - b[0] - b[2]); return { w: w, h: h, lw: lw, lh: lh, x: b[3] + lw / 2, y: b[0] + lh / 2 }; }
  function bingkaiKamera() {
    var k = tempatMaket(), tinggi = bidikan[4] * 1.12 * Math.max(1, (18.8 * Math.sin(miring) + 3.7 * Math.cos(miring)) / 14.4), u = Math.max(tinggi, bidikan[5] * 1.24 * k.lh / k.lw) / k.lh / zoom, x = k.x + geserX, y = k.y + geserY;
    cam.left = -u * x; cam.right = u * (k.w - x); cam.top = u * y; cam.bottom = -u * (k.h - y); cam.updateProjectionMatrix(); pindahKam = true;
  }
  function kamera() {
    var s = ARAH + putar + lirik, jauh = 25.33 * Math.cos(miring); cam.position.set(Math.sin(s) * jauh, .95 + 25.33 * Math.sin(miring), Math.cos(s) * jauh); cam.lookAt(0, .95, 0); cam.updateMatrixWorld();
    var v = new T.Vector3(), w = wadah.clientWidth, h = wadah.clientHeight;
    OBJEK.forEach(function (o) {
      v.fromArray(o[2]).project(cam); var el = label[o[0]], lebar = el.offsetWidth / 2 + 6, luar = main && (Math.abs(v.x) > 1 || Math.abs(v.y) > 1);
      el.classList.toggle('luar', luar);
      el.style.transform = 'translate(-50%,-100%) translate(' + Math.max(lebar, Math.min(w - lebar, (v.x + 1) / 2 * w)).toFixed(1) + 'px,' + Math.max(40, (1 - v.y) / 2 * h).toFixed(1) + 'px)';
    });
  }
  // ---------- dimainin pakai mouse, trackpad, atau jari (layar lebar doang) ----------
  function jepitin(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function kejar(a, b, dt, l) { return diam || Math.abs(b - a) < 1e-4 ? b : a + (b - a) * (1 - Math.exp(-dt * l)); }
  function gerakin(dt) {   // sekali tiap gambar: kejar tujuannya, lanjutin sisa lontaran
    if (!nJari && (lontar[0] || lontar[1])) {
      putarT += lontar[0] * dt; miringT = jepitin(miringT + lontar[1] * dt, .16, 1.45); var rem = Math.exp(-dt * 3.2); lontar = [lontar[0] * rem, lontar[1] * rem];
      if (Math.abs(lontar[0]) + Math.abs(lontar[1]) < .01) lontar = [0, 0];
    }
    var p = kejar(putar, putarT, dt, laju), m = kejar(miring, miringT, dt, laju), z = kejar(zoom, zoomT, dt, Math.min(laju, 11));
    if (p !== putar) { putar = p; pindahKam = true; }
    if (z !== zoom || m !== miring) {   // titik di bawah kursor nggak ikut lari waktu di-zoom
      var k = tempatMaket(), f = z / zoom; geserX = poros[0] - k.x - (poros[0] - k.x - geserX) * f; geserY = poros[1] - k.y - (poros[1] - k.y - geserY) * f;
      zoom = z; miring = m; batasGeser(); bingkaiKamera();
    }
  }
  function batasGeser() { var k = tempatMaket(), b = Math.max(0, zoom - 1) * .7; geserX = jepitin(geserX, -b * k.lw, b * k.lw); geserY = jepitin(geserY, -b * k.lh, b * k.lh); }
  function tandain() {   // tombol balikin, dan tulisan yang minggir waktu maketnya dideketin
    if (!kembali) return;
    var utuh = Math.abs(putarT % (Math.PI * 2)) < .02 && Math.abs(miringT - MIRING) < .02 && Math.abs(zoomT - 1) < .02;
    kembali.hidden = !main || utuh; document.documentElement.classList.toggle('dekat', main && zoomT > 1.25);
    if (!utuh && !petunjuk.hidden) { petunjuk.hidden = true; try { localStorage.setItem('kp_putar', '1'); } catch (e) {} }
  }
  function zoomKe(z, x, y) { laju = 14; poros = [x, y]; zoomT = jepitin(z, .75, 4); tandain(); }
  function puter(dx, dy) { laju = 14; lirikTuju = 0; putarT -= dx; miringT = jepitin(miringT + dy, .16, 1.45); tandain(); }
  function pulang() { laju = 5; lontar = [0, 0]; putarT = Math.round(putarT / (Math.PI * 2)) * Math.PI * 2; miringT = MIRING; zoomT = 1; tandain(); }
  function tembak(x, y) {   // benda apa yang ada di titik itu
    var k = kanvas.getBoundingClientRect(), ray = tembak.ray || (tembak.ray = new T.Raycaster()); ray.setFromCamera(new T.Vector2((x - k.left) / k.width * 2 - 1, 1 - (y - k.top) / k.height * 2), cam);
    var kena = ray.intersectObjects(scene.children.filter(function (n) { return n.visible && !n.isSprite; }), true)[0], o = kena && kena.object, h = { objek: '', benda: null };
    for (; o; o = o.parent) { var u = o.userData; if (!h.benda && (u.main || (u.objek && u.objek !== 'antre'))) h.benda = o; if (u.objek) { h.objek = u.objek; if (u.objek !== 'antre') h.utama = o; break; } }
    return h;
  }
  function ayun(o) { var g = goyang.find(function (x) { return x.o === o; }); if (!g) goyang.push(g = { o: o, sorot: 0, lompat: 0, y: 0, z: 0 }); return g; }
  function sorot() {   // benda di bawah kursor keangkat dikit
    if (!kursor || nJari) return;
    var h = tembak(kursor[0], kursor[1]), o = h.utama || h.benda; kursor = null; kanvas.style.cursor = o || h.objek ? 'pointer' : '';
    if (o !== disorot) { disorot = o; if (o) ayun(o); }
    OBJEK.forEach(function (x) { label[x[0]].classList.toggle('sorot', x[0] === h.objek); });
  }
  function lepasAyun() { goyang.forEach(function (g) { g.o.position.y -= g.y; g.o.rotation.z -= g.z; g.y = g.z = 0; }); }
  function pasangAyun(dt) {
    goyang = goyang.filter(function (g) {
      g.sorot = kejar(g.sorot, g.o === disorot ? 1 : 0, dt, 12); g.lompat = Math.max(0, g.lompat - dt / .75); var q = 1 - g.lompat;
      g.y = g.sorot * .13 + (g.lompat ? Math.abs(Math.sin(q * Math.PI * 2)) * .6 * g.lompat : 0); g.z = g.lompat ? Math.sin(q * Math.PI * 5) * .09 * g.lompat : 0;
      g.o.position.y += g.y; g.o.rotation.z += g.z; return g.o === disorot || g.sorot > .001 || g.lompat > 0;
    });
  }
  function pasangSentuh() {
    var tempat = function (e) { var k = kanvas.getBoundingClientRect(); return [e.clientX - k.left, e.clientY - k.top]; }, waktu = 0;
    kanvas.addEventListener('click', function (e) {
      var h = tembak(e.clientX, e.clientY); if (main && h.benda && !diam) ayun(h.benda).lompat = 1;
      if (h.objek) onPilih(h.objek);
    });
    wadah.addEventListener('click', function (e) { if (digeser) { digeser = false; e.stopPropagation(); e.preventDefault(); } }, true);   // habis narik bukan mencet
    wadah.addEventListener('pointerdown', function (e) {
      if (!main || e.button === 1 || e.target === kembali) return;
      if (!nJari) digeser = false; if (!jari[e.pointerId]) nJari++; jari[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, pan: e.button === 2 || e.shiftKey }; jepit = null; lontar = [0, 0]; putarT = putar; miringT = miring; waktu = e.timeStamp;
    });
    wadah.addEventListener('pointermove', function (e) {
      if (!main) return;
      var j = jari[e.pointerId]; if (!j) { if (e.pointerType === 'mouse' && e.target === kanvas) kursor = [e.clientX, e.clientY]; return; }
      if (!digeser) { if (Math.hypot(e.clientX - j.x0, e.clientY - j.y0) < 5) return; digeser = true; try { wadah.setPointerCapture(e.pointerId); } catch (x) {} j.x = e.clientX; j.y = e.clientY; kanvas.classList.add('tarik'); return; }
      var dx = e.clientX - j.x, dy = e.clientY - j.y; j.x = e.clientX; j.y = e.clientY;
      if (nJari > 1) {   // dua jari: cubit buat zoom, geser bareng buat mindahin
        var l = Object.keys(jari).map(function (n) { return jari[n]; }), d = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), t = tempat({ clientX: (l[0].x + l[1].x) / 2, clientY: (l[0].y + l[1].y) / 2 });
        if (jepit) { geserX += dx / 2; geserY += dy / 2; zoomKe(zoomT * d / jepit, t[0], t[1]); batasGeser(); bingkaiKamera(); } jepit = d; return;
      }
      if (j.pan) { geserX += dx; geserY += dy; batasGeser(); bingkaiKamera(); return; }
      var s = .0065, dt = Math.max(4, e.timeStamp - waktu) / 1000; waktu = e.timeStamp;
      puter(dx * s, dy * s * .8); lontar = [lontar[0] * .6 - dx * s / dt * .4, lontar[1] * .6 + dy * s * .8 / dt * .4];
    });
    var lepas = function (e) {
      if (!jari[e.pointerId]) return; delete jari[e.pointerId]; nJari--; jepit = null;
      if (nJari) { lontar = [0, 0]; return; }
      kanvas.classList.remove('tarik'); if (diam || e.type === 'pointercancel' || e.timeStamp - waktu > 70) lontar = [0, 0]; else lontar = [jepitin(lontar[0], -7, 7), jepitin(lontar[1], -3, 3)];
    };
    wadah.addEventListener('pointerup', lepas); wadah.addEventListener('pointercancel', lepas); wadah.addEventListener('lostpointercapture', lepas);
    wadah.addEventListener('pointerleave', function () { if (!main) return; kursor = null; disorot = null; OBJEK.forEach(function (x) { label[x[0]].classList.remove('sorot'); }); });
    wadah.addEventListener('contextmenu', function (e) { if (main) e.preventDefault(); });
    kanvas.addEventListener('dblclick', function (e) { if (!main || tembak(e.clientX, e.clientY).benda) return; pulang(); });
    // Gulir atau cubit trackpad = zoom, sapu ke samping = muter
    wadah.addEventListener('wheel', function (e) {
      if (!main) return; e.preventDefault(); lontar = [0, 0]; var f = e.deltaMode ? 16 : 1, x = e.deltaX * f, y = jepitin(e.deltaY * f, -120, 120), t = tempat(e);
      if (!e.ctrlKey && Math.abs(x) > Math.abs(y)) puter(-x * .004, 0); else zoomKe(zoomT * Math.exp(-y * (e.ctrlKey ? .01 : .0022)), t[0], t[1]);
    }, { passive: false });
    var z0 = 1; ['gesturestart', 'gesturechange'].forEach(function (n) { wadah.addEventListener(n, function (e) { if (!main) return; e.preventDefault(); if (nJari) return; if (n === 'gesturestart') z0 = zoomT; else { var t = tempat(e); zoomKe(z0 * e.scale, t[0], t[1]); } }); });   // cubit trackpad di Safari
  }
  function hidup(t, dt) {   // t dalam detik
    var b = buka, tutup = 1 - b, ayun = Math.sin(t * 1.6);
    payung.scale.set(.13 + .87 * b, 1 + 1.5 * tutup, .13 + .87 * b); payung.position.y = 3.05 - tutup * 1.25; payung.rotation.x = ayun * .014 * b; payung.rotation.z = Math.cos(t * 1.1) * .012 * b;
    dagangan.visible = b > .3; plang.visible = b < .6; plang.rotation.z = Math.sin(t * 2.1) * .07; plang.rotation.x = -tutup * .02;
    barista.visible = b > .5; barista.position.x = -.3 + Math.sin(t * .9) * .6; barista.position.y = Math.abs(Math.sin(t * 5)) * .05; barista.rotation.y = Math.cos(t * .9) * .6;
    kasir.visible = b > .5; kasir.rotation.y = Math.sin(t * 1.1) * .35; kasir.position.y = Math.abs(Math.sin(t * 3)) * .03;
    var siap = toko === 'siap'; crew.forEach(function (o) { o.visible = siap; });
    if (siap) { var j = Math.sin(t * .55); crew[0].position.set(2.4 + j * 1.6, Math.abs(Math.sin(t * 6)) * .06, 3); crew[0].rotation.y = Math.cos(t * .55) > 0 ? 1.57 : -1.57; crew[1].position.x = -.9 + Math.sin(t * .4) * .9; crew[1].rotation.y = Math.sin(t * 4) * .35; }
    var atas = siap ? .5 + .5 * Math.sin(t * .55) : tutup;
    kursi.forEach(function (k, n) { var a = siap ? Math.max(0, Math.min(1, atas * 1.6 - (n % 3) * .3)) : atas, u = k.userData; if (u.kolong) k.position.set(u.x * (1 - a * .9), 0, u.z * (1 - a * .75)); else { k.position.set(u.x * (1 - a * .42), a * 1.03 + Math.sin(a * Math.PI) * .35, u.z); k.rotation.x = a * Math.PI; } });
    daun.forEach(function (g, i) { g.rotation.z = Math.sin(t * 1.2 + i * 1.7) * .035; g.rotation.x = Math.cos(t + i) * .02; });
    uap.forEach(function (u, i) { var f = (t * .45 + i / 4) % 1; u.visible = b > .5; u.position.set(.78 + Math.sin(f * 7 + i) * .08, 1.85 + f * .7, .32); u.scale.setScalar(.5 + f * 1.1); u.material.opacity = Math.sin(f * Math.PI) * .6; });
    lampu.color.setHex(0x9a8a72).lerp(new T.Color(0xffd98a), b * (.86 + .14 * Math.sin(t * 5))); langit.intensity = 1.65 + .45 * b;
    kucing.scale.y = 1 + Math.sin(t * 1.9) * .06; zzz.forEach(function (z, i) { var f = (t * .32 + i / 3) % 1; z.visible = tutup > .5; z.position.set(-1.4 + f * .3 + Math.sin(f * 6) * .08, .55 + f * 1.3, 5.05); z.scale.setScalar(.35 + f * .4); z.material.opacity = Math.sin(f * Math.PI); });
    var fm = (t % 11) / 5.4; motor.visible = fm < 1; if (fm < 1) { motor.position.x = -7.8 + fm * 15.6; motor.scale.setScalar(Math.min(1, Math.sin(fm * Math.PI) * 5)); motor.position.y = Math.abs(Math.sin(t * 14)) * .02; }
    var fk = ((t + 4.6) % 9) / 4.8; mobil.visible = fk < 1; if (fk < 1) { mobil.position.x = 7.1 - fk * 14.2; mobil.rotation.y = Math.PI; mobil.scale.setScalar(Math.min(1, Math.sin(fk * Math.PI) * 6)); }
    var fp = ((t + 6) % 19) / 17; pejalan.visible = fp < 1; if (fp < 1) { pejalan.position.set(7.8 - fp * 15.6, Math.abs(Math.sin(t * 7)) * .07, 5.2); pejalan.rotation.y = -1.57; pejalan.scale.setScalar(.92 * Math.min(1, Math.sin(fp * Math.PI) * 6)); }
    antre.forEach(function (o, i) { var tuju = o.userData.ada ? 1 : 0, v = o.scale.x + (tuju - o.scale.x) * (diam ? 1 : Math.min(1, dt * 5)); o.scale.setScalar(Math.max(.001, v)); o.visible = v > .02; o.position.y = Math.abs(Math.sin(t * 2.4 + i * 1.3)) * .06; o.rotation.y = 3.1 + Math.sin(t * .8 + i * 2) * .5; });
    hidupinOrang(t, dt);
    if (cair.visible) { cair.rotation.z = Math.sin(t * 1.8) * .018; cair.rotation.x = Math.cos(t * 1.5) * .018; }
    if (denyut > 0) { denyut = Math.max(0, denyut - dt / 1.6); gerobak.scale.setScalar(1 + Math.sin(denyut * Math.PI * 5) * .045 * denyut); var q = 1 - denyut;
      koin.forEach(function (k, i) { k.visible = denyut > 0; k.position.set((i - 2.5) * .5 * q, 3.9 + Math.sin(q * Math.PI) * (1.1 + (i % 3) * .25), .4); k.rotation.set(t * 9 + i, 0, t * 5); }); }
  }
  function bingkai(ts) {
    requestAnimationFrame(bingkai);
    var jeda = ts - bingkaiLalu; bingkaiLalu = ts;
    // Popup kebuka atau halaman digulung lewat: 3D-nya berhenti dulu, biar gerakan lain tetap mulus
    if (document.hidden || !wadah.isConnected || !lihat || document.documentElement.classList.contains('kunci') || ts - terakhir < (berat > 1 && !nJari ? 30 : main && !berat ? 6 : 12)) return;
    var dt = Math.min(.1, (ts - terakhir) / 1000), tuju = toko === 'buka' ? 1 : 0; terakhir = ts;
    if (jeda < 200) { lelet = lelet * .95 + jeda * .05; if (++hitungan > 60 && lelet > 26 && berat < 2) { berat++; hitungan = 0; lelet = 16; R.setPixelRatio(berat > 1 ? 1 : 1.35); ukur(); } }   // HP keberatan: gambarnya diringanin
    if (bidikan.some(function (v, i) { return Math.abs(v - bidikTuju[i]) > .02; })) { var f = diam ? 1 : Math.min(1, dt * 5.5); bidikan = bidikan.map(function (v, i) { return v + (bidikTuju[i] - v) * f; }); batasGeser(); bingkaiKamera(); }
    if (Math.abs(lirikTuju - lirik) > .0005) { lirik += (lirikTuju - lirik) * Math.min(1, dt * 3); pindahKam = true; }
    if (main) gerakin(dt);
    if (diam && !kotor && !pindahKam && !kursor && !goyang.length) return;
    if (pindahKam || kotor) kamera();
    sorot(); lepasAyun();
    buka = diam ? tuju : buka + (tuju - buka) * Math.min(1, dt * 3);
    if (Math.abs(isiTuju - isi) > .001) { isi += (isiTuju - isi) * (diam ? 1 : Math.min(1, dt * 3)); aturCair(); }
    hidup(diam ? 1 : ts / 1000, dt);
    pasangAyun(dt);
    if (hitungan % (berat ? 4 : 2) === 0 || kotor) R.shadowMap.needsUpdate = true;
    kotor = pindahKam = false; R.render(scene, cam);
  }
  function aturCair() { var t = Math.max(.02, isi) * 2.2, a = .68 + .24 * isi; cair.scale.set(a * .95, t, a * .95); cair.position.y = .2 + t / 2; cair.visible = isi > .003; }
  function terap() {
    wadah.classList.toggle('isi', !!data); if (!data) return;
    var r = ringkas(data), k = keadaan(data, hariIni, new Date().getHours()), ganti = k !== toko; toko = k; wadah.setAttribute('data-toko', k);
    if (k !== 'buka') r.omzet = k === 'siap' ? 'Lagi siap-siap' : 'Tutup · buka sekitar 17.30';
    OBJEK.forEach(function (o) { var l = label[o[0]]; l.hidden = k !== 'buka' && o[0] !== 'omzet'; l.firstChild.textContent = r[o[0]]; l.setAttribute('aria-label', o[1] + ': ' + r[o[0]] + '. Buka rincian'); });
    if (status !== 'siap') return;
    var jam = new Date(); dudukin(k === 'buka' ? nongkrong(data, hariIni, jam.getHours() * 60 + jam.getMinutes()) : []);
    isiTuju = r.isi; antre.forEach(function (o, i) { o.userData.ada = k === 'buka' && i < data.menunggu; }); if (ganti || !plang.siap) { plang.siap = true; tulisPlang(); }
    var pt = JSON.stringify(r.top) + !!(document.fonts && document.fonts.status === 'loaded'); if (pt !== papanLama) { papanLama = pt; tulisPapan(r.top); } if (trxLama !== null && data.trx > trxLama && !diam) denyut = 1; trxLama = data.trx; kotor = true;
  }
  function gagal(e) { status = 'gagal'; if (window.console) console.warn('Maket 3D nggak bisa jalan:', e && e.message); if (onGagal) onGagal(); }
  function mulai() {
    status = 'muat';
    import('./three/three.module.min.js').then(function (t) {
      T = t; R = new T.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'low-power' });
      R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false;
      bangun(); aturCair(); pasangSentuh(); buka = keadaan(data || {}, hariIni, new Date().getHours()) === 'buka' ? 1 : 0; if (!toko) { toko = keadaan(data || {}, hariIni, new Date().getHours()); }
      status = 'siap'; if (main && !diam) { putar = -1.3; laju = 2.6; } terap(); ukur();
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
        kembali = document.createElement('button'); kembali.type = 'button'; kembali.className = 'kembali'; kembali.textContent = 'Balikin posisi'; kembali.hidden = true; kembali.onclick = pulang;
        petunjuk = document.createElement('div'); petunjuk.className = 'petunjuk'; petunjuk.textContent = 'Tarik buat muter, scroll buat zoom'; try { petunjuk.hidden = !!localStorage.getItem('kp_putar'); } catch (e) {}
        wadah.appendChild(kembali); wadah.appendChild(petunjuk);
      }
      if (wadah.parentNode !== tempat) { tempat.appendChild(wadah); lihat = true; }
      terap();
      if (status === 'belum') mulai(); else if (status === 'siap') ukur();
    },
    // Layar lebar: tempat maket di layar (langsung = tanpa gerakan), dan kamera yang ngikut kursor dikit
    bidik: function (b, langsung) { if (b.join() !== bidikTuju.join() && zoomT !== 1) { laju = 5; zoomT = 1; tandain(); } bidikTuju = b; if (langsung || status !== 'siap') { bidikan = b.slice(); if (status === 'siap') bingkaiKamera(); } },
    lirik: function (x) { if (!nJari) lirikTuju = diam || (kembali && !kembali.hidden) ? 0 : x * .07; },
    bisaDiputer: function (y) { main = y; if (!y) { putar = putarT = lirik = lirikTuju = geserX = geserY = 0; miring = miringT = MIRING; zoom = zoomT = 1; lontar = [0, 0]; jari = {}; nJari = 0; disorot = null; if (kanvas) kanvas.style.cursor = ''; if (status === 'siap') bingkaiKamera(); } tandain(); },
    puter: function (dx, dy) { if (main) puter(dx, dy); }, zoom: function (f) { if (main && status === 'siap') { var k = tempatMaket(); zoomKe(zoomT * f, k.x, k.y); } }, pulang: pulang,
    posisi: function () { return { putar: putar, miring: miring, zoom: zoom }; },
    lupa: function () { data = null; trxLama = null; }, gantiHari: function () { trxLama = null; if (status === 'siap') dudukin([]); },
    gagal: function () { return status === 'gagal'; }, status: function () { return status; }, ringkas: ringkas, keadaan: keadaan, nongkrong: nongkrong,
    duduk: function () { return daftarMeja.reduce(function (n, m) { return n + (m.no ? m.orang.length : 0); }, 0); }, beban: function () { return R ? R.info.render.calls : 0; }
  };
})();
if (typeof module !== 'undefined') module.exports = MK;
