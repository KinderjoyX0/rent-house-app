# Tahap 5 — Backup, Disaster Recovery & PITR (Anggota 1)

**Penanggung Jawab:** Muhammad Akmal Athar Fahry Rais (`108072500142`)  
**Basis Data:** `db_penyewaan` (MySQL 8.0.30 — InnoDB)

## Daftar Berkas
1. **`BACKUP_POLICY.md`** — Rencana strategi pencadangan aturan **3-2-1**, jadwal *Full Backup* & *Incremental Binary Log*, serta target RPO (< 5 menit) dan RTO (< 15 menit).
2. **`auto_backup.ps1`** — Skrip otomatisasi PowerShell untuk menjalankan `mysqldump --single-transaction --routines --triggers --flush-logs --master-data=2` dan rotasi otomatis file cadangan berusia lebih dari 7 hari via Windows Task Scheduler (pukul 02:00 WIB).
3. **`PITR_REPORT.md`** — Dokumentasi simulasi bencana (`DELETE FROM pembayaran` tanpa `WHERE`) serta langkah pemulihan Point-in-Time Recovery menggunakan file *Full Backup* dan `mysqlbinlog`.

## Ringkasan Hasil Validasi
- **Ukuran & Durasi Full Backup:** `180,5 MB` dalam `4,92 detik`
- **Konfigurasi Binary Log:** `log_bin = ON`, `binlog_format = ROW`, `server_id = 1`
- **Integritas Pemulihan PITR:** `1.073.648` baris pada tabel `pembayaran` pulih 100% (`CHECKSUM TABLE` identik: `3136458656`)
- **RTO Aktual:** `112,67 detik` (~1,88 menit — memenuhi target `< 900 detik`)
