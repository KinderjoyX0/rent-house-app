# PERFORMANCE TESTING REPORT — TAHAP 4

## Rent House Application (`db_penyewaan`)

### 1. Identitas
- **Penanggung Jawab**: Anggota 3 — Arzelino Hanggana Alty (`108072530027`) — *Performance & QA Engineer*
- **Alat Pengujian**: Apache JMeter `5.6.3` (mode non-GUI + HTML Dashboard)
- **Target Backend**: `http://localhost:8000` (FastAPI + `MySQLConnectionPool` `DB_POOL_SIZE=20`, user `app_sewa`)
- **Target Database**: MySQL `8.0.46` InnoDB (`pembayaran = 1.073.646` baris, `penyewaan = 800.003` baris, `unit_kamar = 15.004` baris, `properti = 5.003` baris, `pengguna = 10.007` baris)

---

### 2. Perbaikan Awal Skrip JMeter (`login_test.jmx`)
Pada pengujian awal [login_test.jmx](file:///A:/sbd/3/rent-house-app/jmeter/scripts/login_test.jmx), seluruh request `POST /api/auth/login` gagal dengan **HTTP 422 (`"input": "${email}"`)**. Pemeriksaan `jmeter.log` menunjukkan error:
```text
ERROR o.a.j.g.GuiPackage: Could not get GUI for org.apache.jmeter.config.ConfigTestElement
java.lang.ClassNotFoundException: CSVDataSetGui
```
Penyebabnya adalah elemen CSV ditulis sebagai `<ConfigTestElement guiclass="CSVDataSetGui" ...>` alih-alih komponen TestBean `<CSVDataSet guiclass="TestBeanGUI" ...>`, sehingga CSV tidak dibaca dan `${email}` dikirim sebagai teks literal. Setelah tag diperbaiki menjadi `<CSVDataSet guiclass="TestBeanGUI" ...>`, pengujian verifikasi pada [login_test.jmx](file:///A:/sbd/3/rent-house-app/jmeter/scripts/login_test.jmx) berhasil mengembalikan **HTTP 200 OK (0,00% error)**.

Selain itu, pada pembuatan data dinamis dari `generate_data.py`, domain email `@renthouse.test` ditolak validator Pydantic `EmailStr` (`reserved name`), sehingga email uji dinamis pada database dan [users_dynamic.csv](file:///A:/sbd/3/rent-house-app/jmeter/test-data/users_dynamic.csv) disesuaikan ke `@renthouse.com`.

---

### 3. Perintah Non-GUI yang Dijalankan
Pengujian penuh dijalankan menggunakan [rencana.jmx](file:///A:/sbd/3/rent-house-app/jmeter/scripts/rencana.jmx):
```powershell
jmeter -n -t ".\jmeter\scripts\rencana.jmx" -Jusers=10  -Jramp=10 -Jduration=120 -Jjmeter.save.saveservice.subresults=false -l ".\jmeter\results\load-10vu.jtl"      -e -o ".\jmeter\results\dashboard-load-10vu"
jmeter -n -t ".\jmeter\scripts\rencana.jmx" -Jusers=25  -Jramp=15 -Jduration=120 -Jjmeter.save.saveservice.subresults=false -l ".\jmeter\results\stress1-25vu.jtl"  -e -o ".\jmeter\results\dashboard-stress1-25vu"
jmeter -n -t ".\jmeter\scripts\rencana.jmx" -Jusers=50  -Jramp=20 -Jduration=120 -Jjmeter.save.saveservice.subresults=false -l ".\jmeter\results\stress2-50vu.jtl"  -e -o ".\jmeter\results\dashboard-stress2-50vu"
jmeter -n -t ".\jmeter\scripts\rencana.jmx" -Jusers=100 -Jramp=25 -Jduration=120 -Jjmeter.save.saveservice.subresults=false -l ".\jmeter\results\stress3-100vu.jtl" -e -o ".\jmeter\results\dashboard-stress3-100vu"
jmeter -n -t ".\jmeter\scripts\rencana.jmx" -Jusers=200 -Jramp=30 -Jduration=120 -Jjmeter.save.saveservice.subresults=false -l ".\jmeter\results\stress4-200vu.jtl" -e -o ".\jmeter\results\dashboard-stress4-200vu"
```

---

### 4. Hasil Load Test dan Stress Test

#### A. Metrik Sisi Apache JMeter (Keseluruhan per Tahap, dari HTML Dashboard `statistics.json`)

| Tahap (Thread) | Sampel | Throughput (req/s) | Avg (ms) | Med (ms) | p95 (ms) | p99 (ms) | Err (%) | Status (`p95 < 2000ms` & `Err < 1%`) |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Load Test (10 VU) | 145 | 0,98 | 11.180,7 | 287,0 | 52.607,8 | 59.766,9 | 0,69% | **Error Lulus, p95 Gagal** (ditarik skenario Laporan) |
| Stress Test 1 (25 VU) | 2.451 | 14,65 | 1.138,5 | 26,0 | 339,8 | 60.002,0 | 93,76% | **Gagal (Jenuh — Pool Exhausted)** |
| Stress Test 2 (50 VU) | 7.056 | 40,05 | 486,4 | 28,0 | 319,1 | 1.470,0 | 97,75% | **Gagal** |
| Stress Test 3 (100 VU) | 12.264 | 72,78 | 467,8 | 213,0 | 753,0 | 1.082,4 | 98,64% | **Gagal** |
| Stress Test 4 (200 VU) | 18.850 | 113,52 | 673,4 | 448,0 | 1.579,5 | 2.451,0 | 98,75% | **Gagal** |

#### B. Rincian per Skenario pada Load Test (10 VU, 120 detik)

| Skenario | Sampel | Err (%) | Avg (ms) | Med (ms) | p95 (ms) | p99 (ms) | Throughput (req/s) |
|---|---:|---:|---:|---:|---:|---:|---:|
| `01_POST_Login` | 27 | 0,00% | 259,0 | 268,0 | 449,2 | 514,0 | 0,23 |
| `02_GET_Pembayaran_Paginasi` | 68 | 0,00% | 900,3 | 164,0 | 4.904,2 | 5.971,0 | 0,57 |
| `03_GET_Laporan_Ringkasan` | 27 | 3,70% | 44.945,7 | 46.711,0 | 59.798,2 | 60.007,0 | 0,18 |
| `04_POST_Booking_ACID` | 13 | 0,00% | 107,2 | 59,0 | 694,0 | 694,0 | 0,11 |

> **Catatan**: Pada 25–200 VU, waktu respons median/rata-rata tampak rendah (mis. `26 ms` pada 25 VU) karena sebagian besar request langsung ditolak cepat dengan **HTTP 500 (`PoolError: Failed getting connection; pool exhausted`)** tanpa sempat menjalankan query ke MySQL.

#### C. Metrik Sisi MySQL & Resource Kontainer selama Pengujian

| Tahap Thread | Threads_connected | Max_used_connections | Innodb_row_lock_waits (Delta) | Slow_queries (Delta) | CPU Max Backend / MySQL | RAM Max Backend / MySQL |
|---|---:|---:|---:|---:|---|---|
| Load Test (10 VU) | 21 | 21 | 0 | 73 (`13 -> 86`) | 49,2% / 1.012,3% | 0,51% / 6,94% (~1,07 GiB) |
| Stress Test 1 (25 VU) | 21 | 21 | 0 | 96 (`86 -> 182`) | 40,8% / 1.931,5% | 0,52% / 7,35% |
| Stress Test 2 (50 VU) | 21 | 21 | 0 | 101 (`182 -> 283`) | 110,8% / 2.061,1% | 0,53% / 7,49% |
| Stress Test 3 (100 VU) | 21 | 21 | 0 | 86 (`283 -> 369`) | 115,7% / 2.012,4% | 0,55% / 7,53% |
| Stress Test 4 (200 VU) | 21 | 21 | 0 | 109 (`369 -> 478`) | 117,3% / 1.812,2% | 0,57% / 7,59% |

*Catatan: `Threads_connected = 21` terdiri dari 20 koneksi pool backend (`DB_POOL_SIZE=20`) + 1 sesi pemantauan. `Slow_queries` meningkat karena eksekusi `GET /api/laporan/ringkasan` memakan waktu hingga **36+ detik** (`Rows_examined: 820090` pada `a616edc5f8e7-slow.log`).*

---

### 5. Verifikasi Konsistensi Data Pasca-Uji Tulis
Setelah seluruh tahapan Load Test dan Stress Test (hingga 200 VU) selesai, dijalankan query verifikasi langsung ke `db_penyewaan`:

| Pemeriksaan Konsistensi | Hasil Aktual | Status |
|---|---|---|
| Jumlah transaksi `penyewaan` baru yang sukses (`CHAR_LENGTH(id_penyewaan) > 11`) | `70` baris | Konsisten |
| Jumlah tagihan `pembayaran` baru yang sukses (`CHAR_LENGTH(id_pembayaran) > 11`) | `70` baris | Konsisten |
| Unit yang ter-booking ganda (`COUNT(*) > 1` per `id_unit`) | `0` | **Bebas Double-Booking** |
| Unit hasil transaksi sukses dengan status bukan `'Tersewa'` | `0` | **Status Konsisten** |
| Selisih nominal antara `penyewaan.total_biaya` dan `pembayaran.nominal` | `0` | **Nominal Konsisten** |

Penguncian baris (`SELECT ... FOR UPDATE`) dan transaksi atomik (`START TRANSACTION` / `COMMIT` / `ROLLBACK`) pada endpoint `POST /api/penyewaan/booking` terbukti menjaga integritas data 100% walaupun sistem berada di bawah beban tinggi hingga 200 VU.

---

### 6. Analisis Titik Jenuh, Bottleneck, dan Rekomendasi Perbaikan

1. **Kapasitas Maksimum & Titik Jenuh**:
   - Sistem masih mampu memproses beban normal pada **10 VU** dengan *error rate* **0,69%** (`< 1%`), meski latensi keseluruhan ditarik naik oleh skenario laporan (`p95 = 52,6 detik`). Untuk endpoint operasional non-laporan (`Login`, `Booking`), `p95` pada 10 VU berada di bawah `700 ms`.
   - **Titik jenuh** terjadi pada **25 VU** (`Stress Test 1`), di mana `error rate` langsung melonjak dari **0,69%** menjadi **93,76%**.

2. **Komponen Penghambat Utama (*Bottleneck*)**:
   - **Query Agregasi MySQL pada Tabel 1 Juta Baris (`GET /api/laporan/ringkasan`)**: Menjalankan `GROUP BY` penuh pada `1.073.646` baris `pembayaran` serta *join* 3 tabel (`properti` + `unit_kamar` + `penyewaan` `800.003` baris, tercatat di *slow query log* memeriksa `820.090` baris dengan durasi `34,5–36,1 detik`), membuat CPU MySQL jenuh hingga `1.012%–2.061%`.
   - **Exhaustion Connection Pool Backend (`DB_POOL_SIZE = 20`)**: Karena seluruh 20 koneksi pada `MySQLConnectionPool` tertahan selama puluhan detik oleh query laporan, permintaan ke endpoint lain (`Login`, `Pembayaran`, `Booking`) pada $\ge 25$ VU langsung kehabisan koneksi dan gagal dengan **HTTP 500**.

3. **Usulan Perbaikan Konkret**:
   - **Materialized Summary / Caching untuk Laporan**: Ganti query agregasi *real-time* pada `GET /api/laporan/ringkasan` dengan tabel ringkasan (*summary table*) atau *cache* Redis/in-memory (mis. TTL 60 detik) agar tidak melakukan pemindaian 1 juta baris di setiap request.
   - **Optimasi Indeks & Paginasi**: Tambahkan *covering index* yang sesuai untuk query laporan dan ubah paginasi `LIMIT/OFFSET` pada `GET /api/pembayaran` menjadi *keyset pagination* (`WHERE id_pembayaran > ?`).
   - **Isolasi & Penyetelan Connection Pool**: Naikkan `DB_POOL_SIZE` (disesuaikan dengan `max_connections` MySQL) dan pisahkan pool atau batasi *concurrency/rate limit* khusus endpoint laporan berat agar endpoint autentikasi dan transaksi tidak ikut terdampak *pool exhaustion*.
