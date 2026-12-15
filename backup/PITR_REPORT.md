# Laporan Simulasi Bencana & Point-in-Time Recovery (PITR)
**Sistem:** Rent House (`db_penyewaan` — MySQL 8.0.30 InnoDB)

## 1. Ringkasan Eksekusi Backup & Pemulihan
* **Konfigurasi Binary Log:** `log_bin = ON`, `binlog_format = ROW`, `server_id = 1`
* **File Full Backup:** `full_db_penyewaan_20261215_132733.sql` (**180,5 MB**, durasi **4,92 detik**)
* **Skenario Bencana:** Penambahan 2 transaksi pembayaran baru pasca-backup (`PAY-9999991` & `PAY-9999992`), diikuti kesalahan eksekusi `DELETE FROM pembayaran;` tanpa klausa `WHERE` (menghapus seluruh **1.073.648 baris**).
* **Titik Pemulihan (`--stop-position`):** `binlog.000009` posisi **`579`**

## 2. Validasi Integritas & Perbandingan RTO/RPO
| Parameter Uji | Sebelum Bencana | Pasca Bencana | Pasca PITR | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Jumlah Baris (`pembayaran`)** | 1.073.648 | 0 | **1.073.648** | Valid (100% Pulih) |
| **`CHECKSUM TABLE pembayaran`** | `3136458656` | — | **`3136458656`** | Identik Bit-for-Bit |
| **Transaksi Pasca-Backup** | 2 baris ada | Hilang | **2 baris pulih** | RPO = 0 Kehilangan Data |
| **Waktu Pemulihan (RTO)** | Target `< 15 menit` (900 dtk) | — | **112,67 detik** (~1,88 mnt) | Memenuhi Target |
