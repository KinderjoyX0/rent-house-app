# Rent House App — Tugas Besar Sistem Basis Data (Kelompok 9)

Aplikasi sistem manajemen penyewaan properti (kost, apartemen, rumah kontrakan) berbasis **MySQL 8.x (InnoDB)**, **Python FastAPI**, dan **HTML5/Bootstrap 5** dengan dukungan transaksi ACID, keamanan berlapis, dan performa teruji pada tabel berskala $\ge 1.000.000$ baris.

## Struktur Repositori

```text
rent-house-app/
├── backend/              # REST API Python FastAPI, Bcrypt, AES-256-GCM, & Dockerfile
├── frontend/             # Antarmuka Web (HTML5, CSS3, Bootstrap 5, Vanilla JS)
├── database/             # Skema 10 tabel (DDL), seed data, RBAC security, & generator 1M baris
├── backup/               # Skrip backup & simulasi disaster recovery MySQL
├── jmeter/               # Skenario uji beban konkurensi & laporan throughput/latency
├── docs/                 # Diagram arsitektur sistem & dokumentasi keamanan SQL Injection
├── docker-compose.yml    # Orkestrasi kontainer (MySQL 8.0 + FastAPI + Nginx)
└── .env.example          # Template konfigurasi variabel lingkungan
```

## Fitur Utama Aplikasi

1. **Autentikasi Multi-Role (`admin`, `pemilik`, `penyewa`):** Registrasi dan login dengan *hashing* kata sandi **Bcrypt** serta enkripsi data sensitif (`no_telepon`) menggunakan **AES-256-GCM**.
2. **Manajemen CRUD Properti & Unit Kamar:** Pengelolaan data master `properti` dan `unit_kamar` menggunakan *Prepared Statement*.
3. **Pencarian & Paginasi Tabel Besar ($\ge 1$ Juta Baris):** Filter multi-kriteria (status bayar, metode, rentang nominal, tanggal) pada tabel `pembayaran` yang dioptimasi dengan indeks **B-Tree**.
4. **Transaksi Penyewaan Lintas-Tabel (ACID):** Proses *booking* atomik lintas 3 tabel (`unit_kamar`, `penyewaan`, `pembayaran`) dengan penguncian baris (`FOR UPDATE`), `COMMIT`, dan `ROLLBACK` otomatis.
5. **Laporan & Agregasi:** Ringkasan pendapatan berbasis `GROUP BY` dan peringkat Top 10 Properti.

## Cara Menjalankan Aplikasi

### Opsi A — Menggunakan Docker Compose (Direkomendasikan)
Pastikan Docker Desktop aktif, salin `.env.example` menjadi `.env`, lalu jalankan:
```bash
docker-compose up --build -d
```
- **Aplikasi Web:** `http://localhost:5500`
- **Dokumentasi API (Swagger):** `http://localhost:8000/docs`

### Opsi B — Menjalankan Secara Lokal (Windows / Linux)
1. **Database:** Jalankan `database/01_schema.sql`, `database/02_seed_sample.sql`, dan `database/03_security.sql` pada server MySQL 8.x / 9.x.
2. **Backend (Terminal 1):**
   ```bash
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r backend/requirements.txt
   cd backend
   uvicorn main:app --reload --port 8000
   ```
3. **Frontend (Terminal 2):**
   ```bash
   cd frontend
   python -m http.server 5500
   ```
4. Buka browser di alamat **`http://127.0.0.1:5500`**.