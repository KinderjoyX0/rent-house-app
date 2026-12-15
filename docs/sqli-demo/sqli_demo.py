"""
Demo Pengujian & Pencegahan SQL Injection (Tahap 6 - Keamanan)
Khusus dijalankan di lingkungan localhost kelompok pada database db_penyewaan.
"""
import os
import re
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")


def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", 3306)),
        database=os.getenv("DB_NAME", "db_penyewaan"),
        user=os.getenv("DB_USER", "app_sewa"),
        password=os.getenv("DB_PASS", "PasswordAppKuat123!"),
    )


# 1. VERSI RENTAN (String Concatenation - JANGAN DIPAKAI DI PRODUKSI)
def login_rentan(email_input: str, password_input: str):
    conn = get_db_connection()
    cursor = conn.cursor(buffered=True)
    query = (
        f"SELECT id_pengguna, nama, email, role FROM pengguna "
        f"WHERE email = '{email_input}' AND kata_sandi = '{password_input}'"
    )
    print(f"[Query Rentan] {query}")
    cursor.execute(query)
    user = cursor.fetchone()
    cursor.close()
    conn.close()
    return user


# 2. VERSI AMAN (Validasi Input + Prepared Statement %s — setara backend/main.py)
def login_aman(email_input: str, password_input: str, cek_validasi: bool = True):
    if cek_validasi:
        if not email_input or len(email_input) > 100 or not EMAIL_REGEX.match(email_input):
            return {"status": "DITOLAK_VALIDASI", "pesan": "Format email tidak valid"}

    conn = get_db_connection()
    cursor = conn.cursor(prepared=True)
    query = (
        "SELECT id_pengguna, nama, email, role FROM pengguna "
        "WHERE email = %s AND kata_sandi = %s"
    )
    cursor.execute(query, (email_input, password_input))
    rows = cursor.fetchall()
    user = rows[0] if rows else None
    cursor.close()
    conn.close()

    if not user:
        return {"status": "GAGAL_LOGIN", "pesan": "Email atau kata sandi salah"}
    return {"status": "BERHASIL", "user": user}


if __name__ == "__main__":
    payload_email = "' OR '1'='1' -- "
    password_asal = "password_salah"

    print("=" * 65)
    print("1. UJI VERSI RENTAN (String Concatenation)")
    hasil_rentan = login_rentan(payload_email, password_asal)
    print(f"   HASIL: SERANGAN BERHASIL (AUTH BYPASS) -> {hasil_rentan}")

    print("\n2. UJI VERSI AMAN (Validasi Input + Prepared Statement)")
    print(f"   HASIL: SERANGAN GAGAL -> {login_aman(payload_email, password_asal, True)}")

    print("\n3. UJI PREPARED STATEMENT MURNI (Tanpa Blokir Validasi)")
    print(f"   HASIL: SERANGAN TETAP GAGAL -> {login_aman(payload_email, password_asal, False)}")
    print("=" * 65)