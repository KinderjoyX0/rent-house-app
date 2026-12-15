# Pembuktian Pencegahan SQL Injection dengan Prepared Statement

Untuk melindungi database `db_penyewaan` dari serangan **SQL Injection (SQLi)** pada seluruh formulir input (Login, Pencarian Pembayaran, dan CRUD), backend FastAPI menerapkan **Parameterized Queries / Prepared Statements** menggunakan driver resmi `mysql-connector-python`.

## 1. Perbandingan Implementasi Kode

### Pendekatan Rentan (Tidak Digunakan)
Menggabungkan input pengguna secara langsung ke dalam string SQL memungkinkan penyerang menyisipkan logika boolean atau perintah tambahan:
```python
# CONTOH RENTAN (DILARANG)
query = f"SELECT * FROM pengguna WHERE email = '{email_input}'"
```
Jika penyerang memasukkan `' OR '1'='1' -- ` pada kolom email, kueri berubah menjadi `SELECT * FROM pengguna WHERE email = '' OR '1'='1' -- '` yang mengembalikan seluruh baris akun tanpa validasi email sebenarnya.

### Pendekatan Aman di Backend (`backend/main.py`)
Seluruh kueri di aplikasi menggunakan *placeholder* `%s` sehingga nilai input dikirim terpisah dari struktur perintah SQL dan diperlakukan murni sebagai data literal:
```python
# IMPLEMENTASI AKTUAL DI backend/main.py
cursor.execute(
    """
    SELECT id_pengguna, nama, email, no_telepon, kata_sandi, role
    FROM pengguna
    WHERE email = %s
    """,
    (payload.email,),
)
```

## 2. Skenario Pengujian Serangan

| Skenario Uji | Endpoint | Payload Serangan yang Dikirim | Perilaku Sistem dengan Prepared Statement |
| :--- | :--- | :--- | :--- |
| **Bypass Autentikasi Login** | `POST /api/auth/login` | `email`: `admin@renthouse.com' OR 1=1 -- ` | Ditolak oleh validasi format email Pydantic (`422 Unprocessable Entity`), atau dianggap string email literal yang tidak ditemukan (`401 Unauthorized`). |
| **Injeksi Filter Pencarian** | `GET /api/pembayaran` | `status_bayar`: `Lunas' UNION SELECT * FROM pengguna -- ` | Parameter `%s` mencari status yang sama persis dengan string tersebut; menghasilkan `0` baris tanpa mengeksekusi `UNION SELECT`. |
| **Manipulasi Penghapusan Data** | `DELETE /api/properti/{id}` | `id_properti`: `PRP-001' OR '1'='1` | Mencari satu ID literal `PRP-001' OR '1'='1`; tidak ada baris yang cocok sehingga mengembalikan `404 Not Found` tanpa menghapus tabel. |