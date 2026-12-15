# Rent House - JMeter Performance & Stress Test

## Struktur Folder
- `scripts/rencana.jmx`: skenario uji lengkap Tahap 4 (4 skenario wajib: Login 20%, Pencarian Pembayaran 50%, Laporan Agregasi 20%, Transaksi Booking ACID 10%).
- `scripts/login_test.jmx`: skenario uji terfokus untuk endpoint login (`POST /api/auth/login`).
- `test-data/users_dynamic.csv`: 10.000 akun uji dinamis untuk skenario login (`id_pengguna,email,password,role`).
- `test-data/search_filters.csv`: 1.000 kombinasi parameter filter dan paginasi untuk `GET /api/pembayaran`.
- `test-data/booking_units.csv`: daftar unit kamar berstatus `Tersedia` untuk skenario `POST /api/penyewaan/booking`.
- `test-data/login_users.example.csv`: template CSV kredensial uji untuk `login_test.jmx`.
- `results/`: folder hasil eksekusi JTL dan HTML Dashboard (diabaikan oleh `.gitignore`).

## Persiapan
1. Pastikan seluruh kontainer (`mysql`, `backend`, `frontend`) berjalan dan database sudah terisi data skala 1 juta baris (`database/generator/generate_data.py`).
2. Pastikan backend dapat diakses di `http://localhost:8000`.
3. Jalankan perintah JMeter dari root repository.

## Menjalankan Pengujian Tahap 4 (`rencana.jmx`)

Contoh Load Test (10 Virtual Users selama 120 detik) disertai generasi HTML Dashboard:

```powershell
jmeter -n -t jmeter/scripts/rencana.jmx -Jusers=10 -Jramp=10 -Jduration=120 -Jjmeter.save.saveservice.subresults=false -l jmeter/results/load-10vu.jtl -e -o jmeter/results/dashboard-load-10vu
```

Ulangi untuk tahap Stress Test dengan `-Jusers=25`, `50`, `100`, dan `200` (masing-masing minimal `120` detik), serta perbarui `test-data/booking_units.csv` sebelum tiap tahap agar hanya berisi unit berstatus `Tersedia`.

## Keamanan
- Jangan mengunggah `login_users.csv` yang berisi kredensial pribadi ke repositori.
- Jangan mengunggah hasil mentah JTL berukuran besar dalam folder `results/`.
