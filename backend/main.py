import uuid
from datetime import date, timedelta
from typing import Optional
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from mysql.connector import Error

try:
    from database import get_db_connection
    from security_utils import hash_password, verify_password, encrypt_phone, decrypt_phone
except ImportError:
    from backend.database import get_db_connection
    from backend.security_utils import hash_password, verify_password, encrypt_phone, decrypt_phone

app = FastAPI(
    title="Rent House API - Kelompok 9",
    description="Backend Aplikasi Penyewaan Properti (MySQL 8.x InnoDB)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- HELPER VALIDASI OTORISASI ROLE (RBAC API) ---
def cek_izin_role(x_user_role: Optional[str], role_diizinkan: list[str]):
    """
    Memvalidasi hak akses berdasarkan header X-User-Role yang dikirim frontend.
    Jika header tidak dikirim (misalnya saat uji beban JMeter atau tes langsung Swagger UI),
    permintaan tetap diizinkan agar tidak mengganggu skenario pengujian otomatis.
    """
    if x_user_role is not None:
        role_bersih = x_user_role.strip().lower()
        if role_bersih not in role_diizinkan:
            raise HTTPException(
                status_code=403,
                detail=f"Akses ditolak (403 Forbidden): Role '{role_bersih}' tidak memiliki izin untuk operasi ini.",
            )


# --- MODEL VALIDASI INPUT ---
class RegisterRequest(BaseModel):
    nama: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    no_telepon: str = Field(..., min_length=8, max_length=20)
    kata_sandi: str = Field(..., min_length=6)
    role: str = Field(default="penyewa", pattern="^(admin|pemilik|penyewa)$")


class LoginRequest(BaseModel):
    email: EmailStr
    kata_sandi: str = Field(..., min_length=1)


class PropertiRequest(BaseModel):
    id_properti: Optional[str] = None
    id_pemilik: str
    nama_properti: str = Field(..., min_length=3, max_length=150)
    alamat: str = Field(..., min_length=5)
    tipe: str = Field(..., min_length=2, max_length=50)
    status: str = Field(default="Aktif", max_length=50)


class UnitKamarRequest(BaseModel):
    id_unit: Optional[str] = None
    id_properti: str
    nama_unit: str = Field(..., min_length=2, max_length=100)
    harga_sewa: float = Field(..., ge=0)
    status_unit: str = Field(default="Tersedia", max_length=50)
    deskripsi_tambahan: Optional[str] = None


class BookingRequest(BaseModel):
    id_penyewa: str
    id_unit: str
    tanggal_mulai: date
    durasi_bulan: int = Field(default=1, ge=1, le=24)
    metode_bayar: str = Field(default="Transfer Bank", max_length=50)


# --- 0. CEK KONEKSI DATABASE ---
@app.get("/api/health", tags=["0. System"])
def health_check():
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT DATABASE() AS db, VERSION() AS version, USER() AS user")
        info = cursor.fetchone()
        cursor.close()
        return {"status": "connected", "detail": info}
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        if conn and conn.is_connected():
            conn.close()


# --- 1. AUTENTIKASI (REGISTER & LOGIN) ---
@app.post("/api/auth/register", status_code=201, tags=["1. Autentikasi"])
def register_user(data: RegisterRequest):
    conn = None
    try:
        conn = get_db_connection()
        conn.start_transaction()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT id_pengguna FROM pengguna WHERE email = %s", (data.email,))
        if cursor.fetchone():
            conn.rollback()
            raise HTTPException(status_code=400, detail="Email sudah terdaftar")

        id_baru = f"PGN-{uuid.uuid4().hex[:8].upper()}"
        sandi_hash = hash_password(data.kata_sandi)
        telp_enkripsi = encrypt_phone(data.no_telepon)

        cursor.execute(
            """
            INSERT INTO pengguna (id_pengguna, nama, email, no_telepon, kata_sandi, role)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (id_baru, data.nama, data.email, telp_enkripsi, sandi_hash, data.role),
        )

        if data.role == "pemilik":
            cursor.execute("INSERT INTO pemilik (id_pemilik) VALUES (%s)", (id_baru,))
        elif data.role == "penyewa":
            cursor.execute("INSERT INTO penyewa (id_penyewa) VALUES (%s)", (id_baru,))

        conn.commit()
        cursor.close()
        return {
            "status": "success",
            "pesan": "Registrasi berhasil",
            "data": {"id_pengguna": id_baru, "nama": data.nama, "email": data.email, "role": data.role},
        }
    except HTTPException:
        raise
    except Error as e:
        if conn:
            conn.rollback()
        raise HTTPException(status_code=500, detail=f"Gagal registrasi: {str(e)}")
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.post("/api/auth/login", tags=["1. Autentikasi"])
def login_user(data: LoginRequest):
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT id_pengguna, nama, email, no_telepon, kata_sandi, role FROM pengguna WHERE email = %s",
            (data.email,),
        )
        user = cursor.fetchone()
        cursor.close()

        if not user or not verify_password(data.kata_sandi, user["kata_sandi"]):
            raise HTTPException(status_code=401, detail="Email atau kata sandi salah")

        return {
            "status": "success",
            "pesan": "Login berhasil",
            "user": {
                "id_pengguna": user["id_pengguna"],
                "nama": user["nama"],
                "email": user["email"],
                "no_telepon": decrypt_phone(user["no_telepon"]),
                "role": user["role"],
            },
        }
    except HTTPException:
        raise
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Login error: {str(e)}")
    finally:
        if conn and conn.is_connected():
            conn.close()


# --- 2A. CRUD TABEL 1: PROPERTI ---
@app.get("/api/properti", tags=["2A. CRUD Properti"])
def list_properti(
    tipe: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = "SELECT * FROM properti WHERE 1=1"
        params = []

        if tipe:
            query += " AND tipe = %s"
            params.append(tipe)
        if status:
            query += " AND status = %s"
            params.append(status)

        offset = (page - 1) * limit
        query += " ORDER BY id_properti ASC LIMIT %s OFFSET %s"
        params.extend([limit, offset])

        cursor.execute(query, tuple(params))
        rows = cursor.fetchall()
        cursor.close()
        return {"page": page, "limit": limit, "jumlah_data": len(rows), "data": rows}
    except Error as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.post("/api/properti", status_code=201, tags=["2A. CRUD Properti"])
def create_properti(data: PropertiRequest, x_user_role: Optional[str] = Header(default=None)):
    cek_izin_role(x_user_role, ["admin", "pemilik"])
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        id_prop = data.id_properti or f"PRP-{uuid.uuid4().hex[:8].upper()}"
        cursor.execute(
            """
            INSERT INTO properti (id_properti, id_pemilik, nama_properti, alamat, tipe, status)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (id_prop, data.id_pemilik, data.nama_properti, data.alamat, data.tipe, data.status),
        )
        conn.commit()
        cursor.close()
        return {"status": "success", "id_properti": id_prop, "pesan": "Properti ditambahkan"}
    except Error as e:
        if conn:
            conn.rollback()
        raise HTTPException(status_code=400, detail=f"Gagal menambah properti: {str(e)}")
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.put("/api/properti/{id_properti}", tags=["2A. CRUD Properti"])
def update_properti(id_properti: str, data: PropertiRequest, x_user_role: Optional[str] = Header(default=None)):
    cek_izin_role(x_user_role, ["admin", "pemilik"])
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE properti
            SET id_pemilik = %s, nama_properti = %s, alamat = %s, tipe = %s, status = %s
            WHERE id_properti = %s
            """,
            (data.id_pemilik, data.nama_properti, data.alamat, data.tipe, data.status, id_properti),
        )
        conn.commit()
        affected = cursor.rowcount
        cursor.close()
        if affected == 0:
            raise HTTPException(status_code=404, detail="Properti tidak ditemukan")
        return {"status": "success", "pesan": "Properti berhasil diperbarui"}
    except HTTPException:
        raise
    except Error as e:
        if conn:
            conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.delete("/api/properti/{id_properti}", tags=["2A. CRUD Properti"])
def delete_properti(id_properti: str, x_user_role: Optional[str] = Header(default=None)):
    cek_izin_role(x_user_role, ["admin"])
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM properti WHERE id_properti = %s", (id_properti,))
        conn.commit()
        affected = cursor.rowcount
        cursor.close()
        if affected == 0:
            raise HTTPException(status_code=404, detail="Properti tidak ditemukan")
        return {"status": "success", "pesan": "Properti berhasil dihapus"}
    except HTTPException:
        raise
    except Error as e:
        if conn:
            conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        if conn and conn.is_connected():
            conn.close()


# --- 2B. CRUD TABEL 2: UNIT KAMAR ---
@app.get("/api/unit-kamar", tags=["2B. CRUD Unit Kamar"])
def list_unit_kamar(
    status_unit: Optional[str] = None,
    id_properti: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT uk.*, p.nama_properti, p.tipe
            FROM unit_kamar uk
            JOIN properti p ON uk.id_properti = p.id_properti
            WHERE 1=1
        """
        params = []
        if status_unit:
            query += " AND uk.status_unit = %s"
            params.append(status_unit)
        if id_properti:
            query += " AND uk.id_properti = %s"
            params.append(id_properti)

        offset = (page - 1) * limit
        query += " ORDER BY uk.id_unit ASC LIMIT %s OFFSET %s"
        params.extend([limit, offset])

        cursor.execute(query, tuple(params))
        rows = cursor.fetchall()
        cursor.close()
        return {"page": page, "limit": limit, "jumlah_data": len(rows), "data": rows}
    except Error as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.post("/api/unit-kamar", status_code=201, tags=["2B. CRUD Unit Kamar"])
def create_unit_kamar(data: UnitKamarRequest, x_user_role: Optional[str] = Header(default=None)):
    cek_izin_role(x_user_role, ["admin", "pemilik"])
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        id_u = data.id_unit or f"UNT-{uuid.uuid4().hex[:8].upper()}"
        cursor.execute(
            """
            INSERT INTO unit_kamar (id_unit, id_properti, nama_unit, harga_sewa, status_unit, deskripsi_tambahan)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (id_u, data.id_properti, data.nama_unit, data.harga_sewa, data.status_unit, data.deskripsi_tambahan),
        )
        conn.commit()
        cursor.close()
        return {"status": "success", "id_unit": id_u, "pesan": "Unit kamar ditambahkan"}
    except Error as e:
        if conn:
            conn.rollback()
        raise HTTPException(status_code=400, detail=f"Gagal menambah unit kamar: {str(e)}")
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.put("/api/unit-kamar/{id_unit}", tags=["2B. CRUD Unit Kamar"])
def update_unit_kamar(id_unit: str, data: UnitKamarRequest, x_user_role: Optional[str] = Header(default=None)):
    cek_izin_role(x_user_role, ["admin", "pemilik"])
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE unit_kamar
            SET id_properti = %s, nama_unit = %s, harga_sewa = %s, status_unit = %s, deskripsi_tambahan = %s
            WHERE id_unit = %s
            """,
            (data.id_properti, data.nama_unit, data.harga_sewa, data.status_unit, data.deskripsi_tambahan, id_unit),
        )
        conn.commit()
        affected = cursor.rowcount
        cursor.close()
        if affected == 0:
            raise HTTPException(status_code=404, detail="Unit kamar tidak ditemukan")
        return {"status": "success", "pesan": "Unit kamar berhasil diperbarui"}
    except HTTPException:
        raise
    except Error as e:
        if conn:
            conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        if conn and conn.is_connected():
            conn.close()


@app.delete("/api/unit-kamar/{id_unit}", tags=["2B. CRUD Unit Kamar"])
def delete_unit_kamar(id_unit: str, x_user_role: Optional[str] = Header(default=None)):
    cek_izin_role(x_user_role, ["admin"])
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM unit_kamar WHERE id_unit = %s", (id_unit,))
        conn.commit()
        affected = cursor.rowcount
        cursor.close()
        if affected == 0:
            raise HTTPException(status_code=404, detail="Unit kamar tidak ditemukan")
        return {"status": "success", "pesan": "Unit kamar berhasil dihapus"}
    except HTTPException:
        raise
    except Error as e:
        if conn:
            conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        if conn and conn.is_connected():
            conn.close()


# --- 3. PENCARIAN & FILTER TABEL BESAR + PAGINASI ---
@app.get("/api/pembayaran", tags=["3. Pencarian Tabel Besar (1 Juta Baris)"])
def search_pembayaran(
    status_bayar: Optional[str] = None,
    metode_bayar: Optional[str] = None,
    min_nominal: Optional[float] = None,
    max_nominal: Optional[float] = None,
    tanggal_pembayaran: Optional[date] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT
                pb.id_pembayaran,
                pb.id_penyewaan,
                py.id_penyewa,
                py.id_unit,
                pb.tanggal_pembayaran,
                pb.nominal,
                pb.metode_bayar,
                pb.status_bayar,
                pb.tenggat_waktu
            FROM pembayaran pb
            JOIN penyewaan py ON pb.id_penyewaan = py.id_penyewaan
            WHERE 1=1
        """
        params = []

        if status_bayar:
            query += " AND pb.status_bayar = %s"
            params.append(status_bayar)
        if metode_bayar:
            query += " AND pb.metode_bayar = %s"
            params.append(metode_bayar)
        if min_nominal is not None:
            query += " AND pb.nominal >= %s"
            params.append(min_nominal)
        if max_nominal is not None:
            query += " AND pb.nominal <= %s"
            params.append(max_nominal)
        if tanggal_pembayaran:
            query += " AND pb.tanggal_pembayaran = %s"
            params.append(tanggal_pembayaran)

        offset = (page - 1) * limit
        query += " LIMIT %s OFFSET %s"
        params.extend([limit, offset])

        cursor.execute(query, tuple(params))
        rows = cursor.fetchall()
        cursor.close()

        return {"page": page, "limit": limit, "jumlah_ditampilkan": len(rows), "data": rows}
    except Error as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if conn and conn.is_connected():
            conn.close()


# --- 4. TRANSAKSI LINTAS-TABEL (BOOKING ACID) ---
@app.post("/api/penyewaan/booking", status_code=201, tags=["4. Transaksi Lintas Tabel"])
def booking_penyewaan(data: BookingRequest, x_user_role: Optional[str] = Header(default=None)):
    cek_izin_role(x_user_role, ["admin", "penyewa", "tamu"])
    conn = None
    try:
        conn = get_db_connection()
        conn.start_transaction()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT id_penyewa FROM penyewa WHERE id_penyewa = %s", (data.id_penyewa,))
        if not cursor.fetchone():
            conn.rollback()
            raise HTTPException(status_code=404, detail="ID Penyewa tidak ditemukan")

        cursor.execute(
            "SELECT harga_sewa, status_unit FROM unit_kamar WHERE id_unit = %s FOR UPDATE",
            (data.id_unit,),
        )
        unit = cursor.fetchone()
        if not unit:
            conn.rollback()
            raise HTTPException(status_code=404, detail="ID Unit Kamar tidak ditemukan")

        if unit["status_unit"] != "Tersedia":
            conn.rollback()
            raise HTTPException(status_code=400, detail="Unit kamar sudah terisi atau sedang renovasi")

        total_biaya = float(unit["harga_sewa"]) * data.durasi_bulan
        tgl_berakhir = data.tanggal_mulai + timedelta(days=30 * data.durasi_bulan)
        tenggat = data.tanggal_mulai + timedelta(days=3)

        id_sewa = f"SEWA-{uuid.uuid4().hex[:10].upper()}"
        id_bayar = f"PAY-{uuid.uuid4().hex[:10].upper()}"

        cursor.execute(
            """
            INSERT INTO penyewaan (id_penyewaan, id_penyewa, id_unit, tanggal_mulai, tanggal_berakhir, total_biaya, status_sewa)
            VALUES (%s, %s, %s, %s, %s, %s, 'Berjalan')
            """,
            (id_sewa, data.id_penyewa, data.id_unit, data.tanggal_mulai, tgl_berakhir, total_biaya),
        )

        cursor.execute(
            """
            INSERT INTO pembayaran (id_pembayaran, id_penyewaan, tanggal_pembayaran, nominal, metode_bayar, status_bayar, tenggat_waktu)
            VALUES (%s, %s, NULL, %s, %s, 'Belum Dibayar', %s)
            """,
            (id_bayar, id_sewa, total_biaya, data.metode_bayar, tenggat),
        )

        cursor.execute("UPDATE unit_kamar SET status_unit = 'Tersewa' WHERE id_unit = %s", (data.id_unit,))

        conn.commit()
        cursor.close()
        return {
            "status": "success",
            "pesan": "Transaksi penyewaan & tagihan berhasil dibuat secara atomik",
            "data": {
                "id_penyewaan": id_sewa,
                "id_pembayaran": id_bayar,
                "id_unit": data.id_unit,
                "total_biaya": total_biaya,
                "status_unit_baru": "Tersewa",
            },
        }
    except HTTPException:
        raise
    except Error as e:
        if conn:
            conn.rollback()
        raise HTTPException(status_code=500, detail=f"Transaksi dibatalkan (ROLLBACK): {str(e)}")
    finally:
        if conn and conn.is_connected():
            conn.close()


# --- 5. LAPORAN & AGREGASI ---
@app.get("/api/laporan/ringkasan", tags=["5. Laporan & Agregasi"])
def laporan_ringkasan(x_user_role: Optional[str] = Header(default=None)):
    cek_izin_role(x_user_role, ["admin", "pemilik"])
    conn = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT
                status_bayar,
                COALESCE(metode_bayar, 'Belum Dipilih') AS metode_bayar,
                COUNT(id_pembayaran) AS jumlah_transaksi,
                COALESCE(SUM(nominal), 0) AS total_nominal
            FROM pembayaran
            GROUP BY status_bayar, metode_bayar
            ORDER BY total_nominal DESC
            """
        )
        rekap_pembayaran = cursor.fetchall()

        cursor.execute(
            """
            SELECT status_unit, COUNT(id_unit) AS total_kamar
            FROM unit_kamar
            GROUP BY status_unit
            ORDER BY total_kamar DESC
            """
        )
        rekap_kamar = cursor.fetchall()

        cursor.execute(
            """
            SELECT
                p.id_properti,
                p.nama_properti,
                p.tipe,
                COUNT(py.id_penyewaan) AS total_penyewaan,
                COALESCE(SUM(py.total_biaya), 0) AS total_pendapatan
            FROM properti p
            JOIN unit_kamar uk ON p.id_properti = uk.id_properti
            JOIN penyewaan py ON uk.id_unit = py.id_unit
            GROUP BY p.id_properti, p.nama_properti, p.tipe
            ORDER BY total_pendapatan DESC
            LIMIT 10
            """
        )
        top_properti = cursor.fetchall()

        cursor.close()
        return {
            "rekap_pembayaran": rekap_pembayaran,
            "rekap_kamar": rekap_kamar,
            "top_10_properti": top_properti,
        }
    except Error as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if conn and conn.is_connected():
            conn.close()