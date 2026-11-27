# KampungEgg Finder

Aplikasi pencarian peternak unggas lokal Pangkalpinang dengan React/Vite, Leaflet/OpenStreetMap, Express, dan MySQL 8.4. Frontend dan backend dijalankan sebagai proses terpisah.

## Prasyarat

- Node.js 20 atau lebih baru dan npm.
- MySQL 8.4.
- Database `kampungegg_gis` sudah diisi dengan dump SQL yang disediakan.

## Menjalankan backend

1. Buka terminal pertama di folder `backend`.
2. Salin `.env.example` menjadi `.env`, lalu isi kredensial MySQL dan `JWT_SECRET` yang acak/panjang.
3. Instal dependensi dan jalankan API:

   ```powershell
   npm install
   npm run dev
   ```

API tersedia di `http://localhost:4000`; `GET /api/health` memeriksa koneksi database.
Untuk menambahkan kolom alamat dan titik lokasi pembeli pada tabel `users`, jalankan
`npm run migrate-buyer-locations` satu kali dari folder `backend`. Migration hanya mengisi
profil empat akun BUYER contoh yang ditentukan dan memverifikasi bahwa `password_hash` tetap.

## Menjalankan frontend

1. Buka terminal kedua di folder `frontend`.
2. Salin `.env.example` menjadi `.env` jika URL API bukan `http://localhost:4000/api`.
3. Instal dependensi dan jalankan Vite:

   ```powershell
   npm install
   npm run dev
   ```

Frontend tersedia di `http://localhost:5173`. Peta menggunakan tile OpenStreetMap; browser perlu akses internet untuk memuat petanya.

## Fitur dan batasan database

- Pembeli dapat mencari berdasarkan GPS atau titik peta, memfilter radius/kategori, memesan dari satu peternakan, melihat pesanan, dan membatalkan pesanan yang masih `PENDING`.
- Peternak dapat mengubah profil/lokasi, mengelola produk dan batch, serta memajukan pesanan `PENDING → PAID → DELIVERED`. Konfirmasi `PAID` dilakukan manual; tidak ada integrasi pembayaran.
- Kesegaran batch dihitung saat diminta: 0–9 hari `FRESH`, 10–14 hari `DISCOUNTED` memakai `discount_rate`, dan lebih dari 14 hari tidak ditawarkan. Batch telur yang ditambahkan dari dashboard menjaga stok produk dan batch tetap seimbang.
- Kolom POINT SRID 4326 mengikuti konvensi sumbu database; API menggunakan `ST_X` sebagai latitude dan `ST_Y` sebagai longitude saat mengirim koordinat ke peta, serta mengubah input Leaflet longitude/latitude secara eksplisit pada query.
- Pembatalan `PENDING` mengembalikan stok dalam transaksi. Alamat dan lokasi pembeli disimpan pada tabel `users` setelah menjalankan migration; pencarian memakai lokasi tersimpan sebagai titik awal, yang dapat dipulihkan setelah pengguna menggeser titik pencarian.
- Dump menyediakan hash password contoh tanpa kata sandi uji yang diketahui. Buat akun baru melalui pendaftaran untuk masuk ke aplikasi.
- Untuk mengakses ulang akun demo yang disediakan database, jalankan `npm run reset-demo` di folder `backend`. Perintah ini mengatur kredensial peternak `081271001101` / `Farmer123!` dan pembeli `089876543210` / `Buyer123!`.

## Pemeriksaan

```powershell
# backend
npm test

# frontend
npm run build
```
