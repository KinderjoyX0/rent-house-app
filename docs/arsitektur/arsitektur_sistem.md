# Arsitektur Sistem Aplikasi Rent House — Kelompok 6

Sistem dibangun menggunakan pola **3-Tier Client-Server Architecture** yang memisahkan lapisan antarmuka pengguna (*Presentation Layer*), logika bisnis & keamanan aplikasi (*Application Layer*), penyimpanan data transaksional (*Data Layer*), serta sistem pemulihan bencana (*Backup & Disaster Recovery*).

## Diagram Arsitektur Sistem

```mermaid
flowchart LR
    subgraph Client ["1. Presentation Layer (Frontend)"]
        UI["Web Browser\nHTML5 + Bootstrap 5 + JS\n(Port 5500 / Nginx)"]
    end

    subgraph Backend ["2. Application Layer (FastAPI Python - Port 8000)"]
        API["REST API Endpoints\n(/auth, /properti, /unit-kamar,\n/pembayaran, /penyewaan, /laporan)"]
        SEC["Security & Data Protection\n• Bcrypt Password Hashing\n• AES-256-GCM Enkripsi Telepon\n• Prepared Statements (%s)"]
        TX["ACID Transaction Manager\n(START TRANSACTION / COMMIT / ROLLBACK)"]
        POOL["MySQL Connection Pool\n(pool_size = 20)"]
    end

    subgraph Database ["3. Data Layer (MySQL 8.x InnoDB - Port 3306)"]
        DB[("db_penyewaan\n10 Tabel Relasional + B-Tree Index")]
        RBAC["Database Security (RBAC)\nUser: app_sewa (Least Privilege)"]
    end

    subgraph Backup ["4. Lokasi Backup & Disaster Recovery (Aturan 3-2-1)"]
        BKP["Full Backup (mysqldump) & Binary Log\n• Disk Lokal (/backup)\n• Media Eksternal & Cloud Off-site"]
    end

    UI <-->|"HTTP / JSON (REST)"| API
    API --> SEC
    API --> TX
    SEC --> POOL
    TX --> POOL
    POOL <-->|"TCP/IP (Prepared Query)"| RBAC
    RBAC <--> DB
    DB -->|"Snapshot & Binlog (ROW)"| BKP
```

## Penjelasan Komponen Utama

1. **Presentation Layer (`frontend/`):** Antarmuka web berbasis HTML5, CSS3, Bootstrap 5, dan JavaScript (`fetch API`).
2. **Application Layer (`backend/`):** REST API Python FastAPI dengan `MySQLConnectionPool` (`pool_size = 20`), validasi input Pydantic, *Prepared Statement* (`%s`), enkripsi AES-256-GCM, hashing Bcrypt, serta transaksi atomik lintas-tabel (`FOR UPDATE`, `COMMIT`, `ROLLBACK`).
3. **Data Layer (`database/`):** Basis data `db_penyewaan` pada MySQL 8.x/9.x (InnoDB) yang diakses melalui akun *least privilege* `app_sewa` dan dioptimasi dengan indeks B-Tree.
4. **Lokasi Backup (`backup/`):** Penyimpanan cadangan data mengikuti aturan 3-2-1 menggunakan `mysqldump --single-transaction` dan arsip *Binary Log* (format `ROW`) untuk mendukung *Point-in-Time Recovery* (PITR).