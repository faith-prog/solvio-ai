# Solvio.AI frontend

Workspace purnajual furnitur untuk Customer Service dan Supervisor.

## Menjalankan frontend

Prasyarat: Node.js yang kompatibel dengan Vite 6 dan npm.

```sh
npm ci
npm run dev
```

- Dev server hanya mendengarkan di `http://127.0.0.1:5174`. Untuk deploy, pakai hasil `npm run build`, bukan dev server.
- **Data demo** memakai simulator lokal dengan akun yang tersedia di halaman login. Tidak perlu Core.
- Gunakan hanya foto contoh di mode demo. Lampiran disimpan di tab/peramban dan bisa hilang ketika tab ditutup atau penyimpanan penuh. Validasi di frontend tidak menggantikan validasi upload di Core.
- **Live API (Core)** memakai akun dari Core dan mendukung login, verifikasi sesi, antrean, pencarian/detail pesanan, pembuatan kasus, dan detail kasus baca-saja. Unggah bukti, eksekusi KITO, timeline live, dan keputusan Supervisor belum tersambung.
- Untuk Live API, salin `.env.example` ke `.env.local`, isi `VITE_API_BASE_URL` dengan origin Core tanpa akhiran `/api/v1`, lalu restart Vite atau build ulang. Core harus memasukkan origin frontend ke konfigurasi CORS. Jangan taruh kredensial di variabel `VITE_*`.
- Pergantian sumber data membutuhkan login kembali. Token demo tidak dipakai untuk request ke Core.

## Verifikasi

```sh
npm run api:types
npm run test:contract
npm run build
```

Tes kontrak memakai respons simulasi yang diinjeksikan ke client tanpa menyentuh sistem eksternal. Untuk verifikasi integrasi, jalankan Core sesuai dokumentasi tim backend, pilih Live API, masuk menggunakan akun Core, muat ulang halaman, dan buka antrean serta detail pesanan. Status sinkronisasi snapshot dicatat di [contracts/README.md](contracts/README.md).
