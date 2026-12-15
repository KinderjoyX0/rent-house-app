import time
import random
from datetime import date, timedelta
import bcrypt
import mysql.connector

DB_CONFIG = {
    "host": "127.0.0.1",
    "port": 3306,
    "user": "root",
    "password": "",
    "database": "db_penyewaan",
}

BATCH_SIZE = 10000


def chunked_insert(cursor, sql, rows, batch_size=BATCH_SIZE):
    for i in range(0, len(rows), batch_size):
        cursor.executemany(sql, rows[i : i + batch_size])


def main():
    start_time = time.time()
    random.seed(42)

    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor()

    cursor.execute("SET autocommit = 0;")
    cursor.execute("SET unique_checks = 0;")
    cursor.execute("SET foreign_key_checks = 0;")

    # Bersihkan sisa data dari percobaan sebelumnya (urutan anak ke induk)
    for tbl in [
        "ulasan", "pembayaran", "penyewaan", "fasilitas_kamar",
        "unit_kamar", "properti", "penyewa", "pemilik", "fasilitas", "pengguna"
    ]:
        cursor.execute(f"DELETE FROM {tbl};")
    conn.commit()

    # Hash bcrypt asli untuk 3 akun uji utama & hash default untuk user lainnya
    pw_admin = bcrypt.hashpw(b"admin123", bcrypt.gensalt(rounds=10)).decode("utf-8")
    pw_pemilik = bcrypt.hashpw(b"pemilik123", bcrypt.gensalt(rounds=10)).decode("utf-8")
    pw_penyewa = bcrypt.hashpw(b"penyewa123", bcrypt.gensalt(rounds=10)).decode("utf-8")
    pw_default = bcrypt.hashpw(b"user12345", bcrypt.gensalt(rounds=4)).decode("utf-8")

    print("[1/7] Memasukkan data PENGGUNA (10.001 baris)...")
    nama_depan = [
        "Budi", "Siti", "Andi", "Rina", "Joko", "Dewi", "Agus", "Fitriani",
        "Hendra", "Ayu", "Reza", "Dian", "Surya", "Maya", "Rizky", "Putri",
        "Deddy", "Vina", "Ahmad", "Raisa", "Iwan", "Isyana", "Afgan", "Maudy",
        "Nicholas", "Chelsea", "Raditya", "Tulus", "Yura", "Glenn", "Fajar",
        "Nadia", "Galih", "Ratna", "Ilham", "Zahra", "Bagas", "Intan", "Dimas", "Tari"
    ]
    nama_belakang = [
        "Santoso", "Aminah", "Wijaya", "Melati", "Susanto", "Lestari", "Pratama",
        "Handayani", "Gunawan", "Wandira", "Rahadian", "Sastro", "Saputra", "Kartika",
        "Febian", "Tanjung", "Permata", "Kusuma", "Nugroho", "Hidayat", "Ramadhan",
        "Puspitasari", "Wibowo", "Setiawan", "Maharani", "Kurniawan", "Utami", "Siregar"
    ]

    pengguna_rows = [
        ("ADM-001", "Admin RentHouse", "admin@renthouse.test", "081100000000", pw_admin, "admin"),
        ("PGN-001", "Budi Santoso", "budi@email.com", "081200000001", pw_pemilik, "pemilik"),
        ("PGN-002", "Siti Aminah", "siti@email.com", "081200000002", pw_pemilik, "pemilik"),
        ("PGN-036", "Tian Hereng", "tian@email.com", "081300000036", pw_penyewa, "penyewa"),
    ]

    pemilik_ids = ["PGN-001", "PGN-002"]
    penyewa_ids = ["PGN-036"]

    for i in range(3, 10001):
        if i == 36:
            continue
        uid = f"PGN-{i:03d}"
        full_name = f"{random.choice(nama_depan)} {random.choice(nama_belakang)}"
        email = f"user{i:05d}@renthouse.test"
        phone = f"08{random.randint(11, 99)}{i:08d}"

        if i <= 3500:
            role = "pemilik"
            pemilik_ids.append(uid)
            if 16 <= i <= 35:
                penyewa_ids.append(uid)
        else:
            role = "penyewa"
            penyewa_ids.append(uid)

        pengguna_rows.append((uid, full_name, email, phone, pw_default, role))

    chunked_insert(
        cursor,
        "INSERT INTO pengguna (id_pengguna, nama, email, no_telepon, kata_sandi, role) VALUES (%s, %s, %s, %s, %s, %s)",
        pengguna_rows,
    )

    print("[2/7] Memasukkan data PEMILIK (3.500) & PENYEWA (6.520)...")
    chunked_insert(cursor, "INSERT INTO pemilik (id_pemilik) VALUES (%s)", [(p,) for p in pemilik_ids])
    chunked_insert(cursor, "INSERT INTO penyewa (id_penyewa) VALUES (%s)", [(p,) for p in penyewa_ids])

    print("[3/7] Memasukkan data FASILITAS (35 baris)...")
    fasilitas_list = [
        ("FAS-001", "AC"), ("FAS-002", "Televisi"), ("FAS-003", "Kamar Mandi Dalam"),
        ("FAS-004", "Water Heater"), ("FAS-005", "WiFi Gratis"), ("FAS-006", "Lemari Pakaian"),
        ("FAS-007", "Meja Kerja"), ("FAS-008", "Kursi Kerja"), ("FAS-009", "Kasur Springbed"),
        ("FAS-010", "Balkon Pribadi"), ("FAS-011", "Dapur Bersama"), ("FAS-012", "Kulkas"),
        ("FAS-013", "Mesin Cuci"), ("FAS-014", "Area Parkir Motor"), ("FAS-015", "Area Parkir Mobil"),
        ("FAS-016", "CCTV 24 Jam"), ("FAS-017", "Keamanan / Satpam"), ("FAS-018", "Ruang Tamu"),
        ("FAS-019", "Kolam Renang"), ("FAS-020", "Pusat Kebugaran"), ("FAS-021", "Keycard"),
        ("FAS-022", "Layanan Kebersihan"), ("FAS-023", "Dispenser Air"), ("FAS-024", "Rak Sepatu"),
        ("FAS-025", "Kipas Angin"), ("FAS-026", "Jendela Luar"), ("FAS-027", "Sofa"),
        ("FAS-028", "Dapur Pribadi"), ("FAS-029", "Microwave"), ("FAS-030", "Smart TV"),
        ("FAS-031", "Ranjang Susun"), ("FAS-032", "Meja Rias"), ("FAS-033", "Ruang Jemur"),
        ("FAS-034", "Genset"), ("FAS-035", "Taman Indoor"),
    ]
    fasilitas_ids = [f[0] for f in fasilitas_list]
    chunked_insert(
        cursor,
        "INSERT INTO fasilitas (id_fasilitas, nama_fasilitas) VALUES (%s, %s)",
        fasilitas_list,
    )

    print("[4/7] Memasukkan data PROPERTI (5.000 baris)...")
    tipe_properti = ["Kost", "Apartemen", "Kontrakan", "Guest House", "Paviliun"]
    bobot_tipe = [0.45, 0.25, 0.15, 0.10, 0.05]
    jalan_list = [
        "Jl. Ketintang", "Jl. Kertajaya Indah", "Jl. Raya Darmo", "Jl. Keputih Tegal",
        "Jl. Ir. Soekarno", "Jl. Ngagel Jaya", "Jl. Tenggilis Mejoyo", "Jl. Jemursari",
        "Jl. Margorejo Indah", "Jl. Dharmawangsa", "Jl. Karang Menjangan", "Jl. Mayjend Sungkono",
        "Jl. Ahmad Yani", "Jl. Rungkut Madya", "Jl. Gubeng Kertajaya", "Jl. Mulyosari"
    ]

    properti_rows = []
    for i in range(1, 5001):
        pid = f"PRP-{i:03d}"
        owner_id = random.choice(pemilik_ids)
        tipe = random.choices(tipe_properti, weights=bobot_tipe, k=1)[0]
        nama_prop = f"{tipe} {random.choice(nama_belakang)} #{i}"
        alamat = f"{random.choice(jalan_list)} No. {random.randint(1, 250)}, Surabaya"
        status = "Aktif" if random.random() < 0.94 else "Nonaktif"
        properti_rows.append((pid, owner_id, nama_prop, alamat, tipe, status))

    chunked_insert(
        cursor,
        "INSERT INTO properti (id_properti, id_pemilik, nama_properti, alamat, tipe, status) VALUES (%s, %s, %s, %s, %s, %s)",
        properti_rows,
    )

    print("[5/7] Memasukkan data UNIT_KAMAR (15.000) & FASILITAS_KAMAR (30.000)...")
    unit_rows = []
    faskamar_rows = []
    unit_prices = {}
    harga_opsi = [850000, 1000000, 1250000, 1500000, 1800000, 2200000, 3500000, 4500000, 8000000, 15000000]
    bobot_harga = [0.10, 0.15, 0.18, 0.20, 0.12, 0.08, 0.07, 0.05, 0.03, 0.02]
    deskripsi_opsi = [
        "Kamar mandi dalam dan AC", "Dekat kampus dan minimarket", "Full furnished siap huni",
        "Sirkulasi udara dan pencahayaan baik", "Free WiFi up to 50Mbps", None, None
    ]

    for i in range(1, 15001):
        uid = f"UNT-{i:03d}"
        prop_id = f"PRP-{random.randint(1, 5000):03d}"
        nama_unit = f"Unit {(i % 30) + 1:02d}"
        harga = float(random.choices(harga_opsi, weights=bobot_harga, k=1)[0])
        status_u = random.choices(["Tersedia", "Tersewa", "Renovasi"], weights=[0.48, 0.48, 0.04], k=1)[0]
        desk = random.choice(deskripsi_opsi)
        unit_rows.append((uid, prop_id, nama_unit, harga, status_u, desk))
        unit_prices[i] = harga

        for fas_id in random.sample(fasilitas_ids, 2):
            faskamar_rows.append((uid, fas_id))

    chunked_insert(
        cursor,
        "INSERT INTO unit_kamar (id_unit, id_properti, nama_unit, harga_sewa, status_unit, deskripsi_tambahan) VALUES (%s, %s, %s, %s, %s, %s)",
        unit_rows,
    )
    chunked_insert(
        cursor,
        "INSERT INTO fasilitas_kamar (id_unit, id_fasilitas) VALUES (%s, %s)",
        faskamar_rows,
    )

    print("[6/7] Men-generate PENYEWAAN (800.000), PEMBAYARAN (> 1.000.000), & ULASAN (300.000)...")
    base_date = date(2023, 1, 1)
    metode_opsi = ["Transfer Bank", "E-Wallet", "Tunai", "Kartu Kredit"]
    bobot_metode = [0.45, 0.30, 0.15, 0.10]
    komentar_opsi = [
        "Sangat memuaskan, bersih dan nyaman",
        "Pemilik ramah dan responsif",
        "Lokasi strategis dekat kampus",
        "Fasilitas sesuai deskripsi, WiFi lancar",
        "Harga sepadan dengan kualitas kamar",
        "Cukup oke untuk mahasiswa",
        None,
    ]

    sewa_batch = []
    bayar_batch = []
    ulasan_batch = []

    sql_sewa = "INSERT INTO penyewaan (id_penyewaan, id_penyewa, id_unit, tanggal_mulai, tanggal_berakhir, total_biaya, status_sewa) VALUES (%s, %s, %s, %s, %s, %s, %s)"
    sql_bayar = "INSERT INTO pembayaran (id_pembayaran, id_penyewaan, tanggal_pembayaran, nominal, metode_bayar, status_bayar, tenggat_waktu) VALUES (%s, %s, %s, %s, %s, %s, %s)"
    sql_ulasan = "INSERT INTO ulasan (id_ulasan, id_penyewaan, rating, komentar) VALUES (%s, %s, %s, %s)"

    total_sewa = 800000
    pay_counter = 1
    rev_counter = 1

    for i in range(1, total_sewa + 1):
        sewa_id = f"SEWA-{i:03d}"
        penyewa_id = random.choice(penyewa_ids)
        unit_num = random.randint(1, 15000)
        unit_id = f"UNT-{unit_num:03d}"

        durasi_bulan = random.choices([1, 3, 6, 12], weights=[0.40, 0.25, 0.20, 0.15], k=1)[0]
        tgl_mulai = base_date + timedelta(days=random.randint(0, 1400))
        tgl_akhir = tgl_mulai + timedelta(days=30 * durasi_bulan)
        total_biaya = unit_prices[unit_num] * durasi_bulan
        status_sewa = random.choices(["Selesai", "Berjalan", "Batal"], weights=[0.72, 0.22, 0.06], k=1)[0]

        sewa_batch.append((sewa_id, penyewa_id, unit_id, tgl_mulai, tgl_akhir, total_biaya, status_sewa))

        if durasi_bulan >= 6 and random.random() < 0.65:
            jml_termin = random.choice([2, 3])
        else:
            jml_termin = 1

        nominal_per_termin = round(total_biaya / jml_termin, 2)

        for t in range(jml_termin):
            pay_id = f"PAY-{pay_counter:03d}"
            pay_counter += 1
            tenggat = tgl_mulai + timedelta(days=30 * t)

            if status_sewa == "Batal" or (status_sewa == "Berjalan" and t > 0 and random.random() < 0.35):
                tgl_bayar = None
                metode = None
                status_bayar = "Belum Dibayar"
            else:
                tgl_bayar = tenggat - timedelta(days=random.randint(0, 5))
                metode = random.choices(metode_opsi, weights=bobot_metode, k=1)[0]
                if t == jml_termin - 1:
                    status_bayar = "Lunas"
                else:
                    status_bayar = f"Cicilan {t + 1}"

            bayar_batch.append((pay_id, sewa_id, tgl_bayar, nominal_per_termin, metode, status_bayar, tenggat))

        if status_sewa == "Selesai" and rev_counter <= 300000:
            rev_id = f"REV-{rev_counter:03d}"
            rev_counter += 1
            rating = random.choices([5, 4, 3, 2, 1], weights=[0.48, 0.34, 0.11, 0.04, 0.03], k=1)[0]
            komentar = random.choice(komentar_opsi)
            ulasan_batch.append((rev_id, sewa_id, rating, komentar))

        if len(sewa_batch) >= BATCH_SIZE:
            cursor.executemany(sql_sewa, sewa_batch)
            sewa_batch.clear()
        if len(bayar_batch) >= BATCH_SIZE:
            cursor.executemany(sql_bayar, bayar_batch)
            bayar_batch.clear()
        if len(ulasan_batch) >= BATCH_SIZE:
            cursor.executemany(sql_ulasan, ulasan_batch)
            ulasan_batch.clear()

        if i % 100000 == 0:
            conn.commit()
            print(f"    Progres penyewaan: {i:,} | pembayaran: {pay_counter - 1:,} baris...")

    if sewa_batch:
        cursor.executemany(sql_sewa, sewa_batch)
    if bayar_batch:
        cursor.executemany(sql_bayar, bayar_batch)
    if ulasan_batch:
        cursor.executemany(sql_ulasan, ulasan_batch)

    conn.commit()
    cursor.execute("SET foreign_key_checks = 1;")
    cursor.execute("SET unique_checks = 1;")
    cursor.execute("SET autocommit = 1;")

    elapsed = time.time() - start_time
    print(f"\n[7/7 SELESAI] Total waktu pembuatan data: {elapsed:.2f} detik")

    print("\n=== BUKTI TAHAP 2A: SELECT COUNT(*) TIAP TABEL ===")
    tabel_list = [
        "pengguna", "pemilik", "penyewa", "fasilitas", "properti",
        "unit_kamar", "fasilitas_kamar", "penyewaan", "pembayaran", "ulasan"
    ]
    for tbl in tabel_list:
        cursor.execute(f"SELECT COUNT(*) FROM {tbl};")
        jml = cursor.fetchone()[0]
        print(f"{tbl:<18} : {jml:>10,} baris")

    print("\n=== BUKTI TAHAP 2B: UKURAN TABEL (information_schema.TABLES) ===")
    cursor.execute("""
        SELECT
            TABLE_NAME,
            DATA_LENGTH,
            INDEX_LENGTH,
            ROUND(DATA_LENGTH / 1024 / 1024, 2) AS data_mb,
            ROUND(INDEX_LENGTH / 1024 / 1024, 2) AS index_mb,
            ROUND((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024, 2) AS total_mb
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = 'db_penyewaan'
        ORDER BY (DATA_LENGTH + INDEX_LENGTH) DESC;
    """)
    for row in cursor.fetchall():
        print(f"{row[0]:<18} | data_length: {row[1]:>11,} B ({row[3]:>6.2f} MB) | index_length: {row[2]:>11,} B ({row[4]:>6.2f} MB) | Total: {row[5]:>6.2f} MB")

    cursor.close()
    conn.close()


if __name__ == "__main__":
    main()
