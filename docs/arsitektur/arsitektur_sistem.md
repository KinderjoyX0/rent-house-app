# Arsitektur Sistem Aplikasi Rent House — Kelompok 9

Sistem dibangun menggunakan pola **3-Tier Client-Server Architecture** yang memisahkan lapisan antarmuka pengguna (*Presentation Layer*), logika bisnis & keamanan aplikasi (*Application Layer*), serta penyimpanan data transaksional (*Data Layer*).

## Diagram Arsitektur 3-Tier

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

    UI <-->|"HTTP / JSON (REST)"| API
    API --> SEC
    API --> TX
    SEC --> POOL
    TX --> POOL
    POOL <-->|"TCP/IP (Prepared Query)"| RBAC
    RBAC <--> DB
```

## Penjelasan Komponen Utama

1. **Presentation Layer (`frontend/`)**
   - Berjalan sebagai *Single-Page Interface* berbasis HTML5, CSS3, Bootstrap 5, dan JavaScript (`fetch API`).
   - Melayani 5 modul utama: Autentikasi multi-role, Manajemen CRUD Properti & Unit Kamar, Pencarian Tabel Besar dengan paginasi, Transaksi Penyewaan Atomik, dan Laporan Agregasi.
2. **Application Layer (`backend/`)**
   - Dibangun menggunakan **Python FastAPI** dan **Uvicorn**.
   - **Connection Pooling (`database.py`):** Mengelola kumpulan koneksi aktif ke MySQL agar mampu melayani beban konkurensi tinggi (pengujian JMeter) tanpa kehabisan soket koneksi.
   - **Kriptografi & Hashing (`security_utils.py`):** Kata sandi pengguna di-*hash* satu arah menggunakan **Bcrypt**, sedangkan data sensitif (`no_telepon`) dienkripsi sebelum disimpan menggunakan **AES-256-GCM**.
   - **Transaksi Lintas-Tabel (`main.py`):** Proses *booking* menggunakan penguncian baris (`SELECT ... FOR UPDATE`) serta kendali eksplisit `COMMIT` dan `ROLLBACK` untuk mencegah kondisi *double-booking*.
3. **Data Layer (`database/`)**
   - Menggunakan **MySQL 8.x (Storage Engine InnoDB)** untuk mendukung *Foreign Key* dan transaksi ACID.
   - Dilengkapi indeks **B-Tree** pada tabel transaksi besar (`pembayaran` dan `penyewaan` $\ge 1$ juta baris) serta pembatasan hak akses berbasis peran (*Role-Based Access Control*) melalui akun aplikasi `app_sewa`.