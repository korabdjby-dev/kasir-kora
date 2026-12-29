# Aplikasi Kora

Aplikasi kasir dan admin buat Kora, kopi gerobakan di Banjarbaru. Pemiliknya Fuad, bukan programmer: jawab santai, singkat, bahasa Indonesia.

**Repo ini publik, dan isi `main` langsung tayang lewat GitHub Pages**, termasuk file ini. Jangan nulis PIN, kunci, ID spreadsheet, data member, atau celah keamanan di sini.

## Peta file

| File | Buat siapa |
|---|---|
| `index.html` | Kora POS, kasir di outlet |
| `bar.html` | Kora Bar, antrean pesanan |
| `finance.html` | Kora Finance, admin closing |
| `pantau.html` | Master Kora, pemilik |
| `member.html` | Pembeli, cek poin |
| `menu.html` | Pembeli, menu dari QR meja |
| `event.html` | Klien event dan wedding |
| `link.html` | Link di bio IG |
| `order.html` | Pembeli, order anter. Bayar di tempat (cash atau QRIS), pesanannya masuk ke Kora POS. Ada animasi, peta posisi yang nganter, dan chat. Ongkir, minimal cup, dan promo Rain Club diatur di server (`Anter.gs`) |
| `antar.html` | Kora Delivery, dipakai yang nganter di HP sendiri: berangkat, lokasi, chat, QRIS, foto bukti bayar |
| `qris-kora.png` | QRIS Kora buat `antar.html`, isinya sama persis sama yang nempel di gerobak |
| `anter-pos.js` | Kartu order anter di Kora POS |
| `cek-closing.js`, `event-admin.js`, `peluang-admin.js` | Dipakai bareng Finance dan Master |
| `ceklis.js` | Checklist kerja crew, dipakai POS, Finance, dan Master |
| `anter-admin.js` | Saklar terima order dan Rain Club di Master |
| `leaflet/` | Leaflet 1.9.4 buat peta di `order.html`, jangan diedit |
| `link-admin.js` | Kunjungan link tree di Master |
| `maket.js`, `three/` | Maket 3D di Master, tata letaknya ngikut foto lokasi. Bisa diputer dan di-zoom di layar lebar doang. `three/` itu Three.js 0.185.1, jangan diedit |
| `desktop.js`, `desktop.css` | Tampilan Master Kora di Mac/PC (lebar 960px ke atas). Datanya numpang fungsi di `pantau.html`, jadi ngubah versi HP bisa ngaruh ke sini |
| `halus.js` | Bikin layar Master, Finance, dan POS mulus. Layar digambar di kertas dulu, cuma yang beda yang diganti |
| `story/` | Video yang diposting otomatis ke story IG tiap jam 16.00 WITA. Jangan dihapus atau diganti nama |
| `peluang-baru.json` | Peluang event dari pencarian mingguan |
| `sw.js` | Cache biar halaman kebuka waktu offline |

## Alur data

Halaman web → server Apps Script "Kasir Kora" → spreadsheet DATABASE. Menu, harga, dan nama tim dibaca dari KORA SETTING. Setoran final masuk ke MANAGEMENT KORA.

Kode server dan semua tes ada di repo privat `korabdjby-dev/kora-server`.

## Aturan yang nggak boleh salah

- Menu, harga, dan nama tim ngikut KORA SETTING, jangan ditebak.
- Transaksi disimpan di HP dulu, lalu dikirim ulang sampai masuk. ID yang sama cuma boleh kecatat sekali.
- Jatah minum crew dan reward member bukan omzet, tapi bahannya tetap kehitung.
- Jeda poin member tetap 0.
- Diskon event di `event.html` harus sama dengan yang di server.

## Cara kerja

1. Baca kode yang terkait. Kalau nyentuh uang, stok, poin, atau login, tulis rencana dan tunggu oke Fuad.
2. Kerja di branch, jangan langsung di `main`. Satu commit satu tujuan.
3. Tes: taruh `kora-server` di sebelah repo ini, jalanin `kora-server/tes/jalan.sh`. Pakai data contoh, jangan data asli.
4. Bilang jujur mana yang belum dites, misalnya printer atau HP asli.
5. Rilis = gabungin pull request ke `main`, sesudah Fuad oke. Perubahan Kora POS, server, atau format data dipasang di luar jam 16.00-24.00 WITA. Server dulu, baru web.
6. Cara balik: `git revert` commit-nya. Server: pilih versi sebelumnya di Kelola deployment.

## Jangan dilakukan

- Bikin sheet atau sistem baru kalau yang ada masih bisa dibenerin.
- Bikin transaksi tes di data asli. Kalau terlanjur dan mau dihapus, tanda "sudah terkirim" di server juga harus dihapus.
- Ganti harga langsung di sheet: omzet tanggal lama bisa ikut berubah. Lewat Master Kora.
- Lupa naikin `?v=` waktu ngubah file `.js` yang dipakai bareng.
- Nimpa file pakai salinan lama. Ambil versi terbaru dulu.

## Status per 28/12/2026

- Jalan: semua halaman di atas, server Versi 27.
- Baru dipasang 28/12: checklist kerja crew. Foto dari kamera HP kasir belum dites.
- Baru dipasang 28/12: Finance jadi kartu yang bisa dipencet + angka gap stok, Divide per hari, animasi di Finance dan POS. Belum dites di HP kasir. Plastik 1, Plastik 2, dan sedotan sengaja nggak tampil di Sisa stok.
- Baru dipasang 28/12: Master Kora versi Mac/PC (maket 3D sepenuh layar, bisa diputer, ada orang nongkrong sejumlah trx dan cup). Tata letak maket di HP ikut baru. Belum dites di Safari, Windows, dan HP asli.
- Belum dites: cetak struk ke printer asli.
- Ditunda: game poin member dan mahjong, masih contoh.
