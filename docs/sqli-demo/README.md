# Wilayah Kerja Anggota 4 — Keamanan & SQL Injection (Tahap 6)
# Demo Pengujian & Pencegahan SQL Injection (Tahap 6)

Pengujian ini **hanya dilakukan di lingkungan lokal (`localhost`)** milik kelompok terhadap basis data `db_penyewaan`.

## 1. Payload Uji
- **Target:** Form / endpoint login (`POST /api/auth/login`)
- **Payload email:** `' OR '1'='1' -- `
- **Password:** `password_salah`

## 2. Perbandingan Kode (Before vs After)

### Sebelum Perbaikan (Rentan — String Concatenation)
```python
query = f"SELECT id_pengguna, nama, email, role FROM pengguna WHERE email = '{email}' AND kata_sandi = '{password}'"
cursor.execute(query)
```
Pada versi rentan, payload mengubah kondisi `WHERE` menjadi selalu benar (`'1'='1'`) dan mengomentari pengecekan kata sandi (`-- `), sehingga penyerang berhasil masuk sebagai `ADM-001` (`Admin Sistem`) tanpa mengetahui kata sandi.

### Sesudah Perbaikan (Aman — Prepared Statement `%s` + Validasi Input)
```python
query = "SELECT id_pengguna, nama, email, role, kata_sandi FROM pengguna WHERE email = %s"
cursor.execute(query, (payload.email,))
```
Parameter dipisahkan dari struktur query SQL melalui *prepared statement* dan divalidasi formatnya lebih dahulu (Regex pada `sqli_demo.py` / Pydantic pada `backend/main.py`), sehingga payload diperlakukan murni sebagai teks biasa dan serangan gagal total.

## 3. Cara Menjalankan Pengujian Lokal
1. Jalankan skrip pembanding mandiri (versi rentan vs aman):
   ```bash
   python3 docs/sqli-demo/sqli_demo.py
   ```
2. Uji langsung terhadap endpoint FastAPI utama (`backend/main.py`) yang menyala di port `8000`:
   ```bash
   curl -X POST [http://127.0.0.1:8000/api/auth/login](http://127.0.0.1:8000/api/auth/login) \
     -H "Content-Type: application/json" \
     -d '{"email": "'"' OR '1'='1' -- "'", "kata_sandi": "password_salah"}'
   ```
   Respons yang diharapkan: HTTP `422 Unprocessable Entity` (ditolak validasi Pydantic) atau HTTP `401 Unauthorized` (gagal autentikasi karena *prepared statement*).