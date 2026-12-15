# Kebijakan Backup, Pemulihan Bencana (PITR), & Strategi 3-2-1
**Sistem:** Rent House (`db_penyewaan` — MySQL 8.0.30 InnoDB)

## 1. Target RPO & RTO
| Metrik | Target | Strategi Pencapaian |
| :--- | :--- | :--- |
| **RPO (Recovery Point Objective)** | **< 5 Menit** (mendekati 0 kehilangan transaksi) | Binary Logging aktif (`log_bin = ON`, `binlog_format = ROW`) dengan sinkronisasi log transaksi berkelanjutan (`sync_binlog`). |
| **RTO (Recovery Time Objective)** | **< 15 Menit** | Restorasi Full Backup (`mysqldump --single-transaction`) diikuti pemutaran ulang transaksi valid via `mysqlbinlog --stop-position`. |

## 2. Jadwal Backup Mingguan (Aturan 3-2-1)
Aturan **3-2-1**: **3** salinan data (1 produksi + 2 cadangan), **2** media penyimpanan berbeda (SSD lokal server + eksternal/NAS), dan **1** salinan *offsite* (Cloud Storage terenkripsi).

| Hari | Jenis Backup | Waktu Eksekusi | Metode / Perintah | Retensi & Lokasi |
| :--- | :--- | :--- | :--- | :--- |
| **Minggu** | Full Backup + Flush Logs | 02:00 WIB | `mysqldump --single-transaction --routines --triggers --flush-logs` | Disimpan 4 minggu (SSD Lokal + Cloud Offsite) |
| **Senin – Sabtu** | Incremental (Binary Log Rotation) | Setiap 6 jam / harian 02:00 WIB | `FLUSH BINARY LOGS` + salin file `mysql-bin.000xxx` aktif | Disimpan 14 hari (SSD Lokal + Eksternal) |
