# The Knight's Tour

Tugas Praktikum: bidak kuda mengunjungi seluruh 8 × 8 kotak papan catur tepat satu kali, lalu rutenya digambar di papan.
Dibuat dengan HTML, CSS, dan JavaScript biasa (tanpa library dan tanpa build step).

## Anggota Kelompok
 
- **Moch Siril Wafa Zidane Feliano (5053251041)**
- **Alvian Faza Wafda Reonaldi (5053251029)**
- **La Ode Muhammad Ghofaruddin S (5053251030)**

## Cara menjalankan

Buka `index.html` di browser. Tidak perlu server karena semua script dimuat dengan tag `<script>` biasa.

Untuk deploy online, folder ini bisa langsung dipakai di GitHub Pages, Vercel, atau Netlify (static site, tanpa build command).

## Struktur folder

```
knights-tour/
├── index.html              kerangka halaman
├── css/
│   ├── variables.css       warna, ukuran, tekstur kayu
│   ├── layout.css          latar, kartu, replay
│   ├── board.css           papan, kotak, garis rute, bidak kuda
│   └── panel.css           panel kontrol (tombol, slider, statistik)
├── js/
│   ├── config.js           konstanta + helper koordinat (a8 = index 0 ... h1 = index 63)
│   ├── knight-solver.js    algoritma (tanpa DOM): Warnsdorff + backtracking
│   ├── board-view.js       pembuatan papan, kotak, garis rute SVG, bidak kuda
│   ├── knight-animator.js  animasi lompatan kuda (requestAnimationFrame)
│   ├── move-list.js        daftar replay urutan kotak
│   └── app.js              controller: menghubungkan panel, solver, papan, dan animasi
└── tests/
    └── solver-test.js      uji solver untuk 64 titik awal x open/closed
```

Urutan `<script>` di `index.html` penting: config → solver → board-view → animator → move-list → app.

## Algoritma

1. **Warnsdorff**: dari kotak sekarang, pilih langkah ke kotak yang paling sedikit punya kotak lanjutan yang belum dikunjungi. Kalau seri, dipecah dengan jumlah derajat tetangga, lalu jarak ke pusat papan.
2. **Backtracking**: kalau buntu, mundur dan coba kandidat berikutnya (urutan kandidat tetap mengikuti Warnsdorff).
3. **Pruning**: cabang dibuang lebih awal kalau ada kotak yang tidak mungkin dimasuki, atau ada lebih dari satu kotak buntu.

Jenis tour:

- **Open tour**: boleh berakhir di kotak mana saja.
- **Closed tour**: kotak terakhir harus attacking square dari kotak awal (satu langkah kuda dari start). Garis putus-putus menunjukkan langkah penutup kembali ke kotak awal.

Pilihan "Warnsdorff saja" menjalankan heuristik tanpa backtracking, jadi bisa buntu dari beberapa titik awal (misalnya d5). Ini berguna untuk dibandingkan di laporan.

## Pengujian

```
node tests/solver-test.js
```

Hasil di mesin pengembang: 128 skenario (64 titik awal × open/closed) semuanya menghasilkan rute valid, kasus terberat sekitar 0,4 juta node (±160 ms).
