-- ============================================================
-- TAHAP 6: KEAMANAN BASIS DATA (db_penyewaan - MySQL 8.x InnoDB)
-- Anggota 4 (Security Engineer)
-- Dieksekusi otomatis setelah 01_schema.sql & 02_seed_sample.sql
-- ============================================================

USE db_penyewaan;

-- ------------------------------------------------------------
-- 1. VIEW (Proteksi Kolom Sensitif & Ringkasan Transaksi)
-- ------------------------------------------------------------
CREATE OR REPLACE VIEW v_pengguna_publik AS
SELECT id_pengguna, nama, email, role
FROM pengguna;

CREATE OR REPLACE VIEW v_katalog_unit AS
SELECT
    u.id_unit,
    p.id_properti,
    p.nama_properti,
    p.alamat,
    p.tipe,
    u.nama_unit,
    u.harga_sewa,
    u.status_unit
FROM unit_kamar u
JOIN properti p ON u.id_properti = p.id_properti
WHERE p.status = 'Aktif';

CREATE OR REPLACE VIEW v_ringkasan_pembayaran AS
SELECT
    metode_bayar,
    status_bayar,
    COUNT(*) AS jumlah_transaksi,
    SUM(nominal) AS total_nominal
FROM pembayaran
GROUP BY metode_bayar, status_bayar;

-- ------------------------------------------------------------
-- 2. AUDIT LOG & TRIGGER (Mencatat Siapa, Kapan, Apa pada pembayaran)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
    id_log BIGINT AUTO_INCREMENT PRIMARY KEY,
    nama_tabel VARCHAR(50) NOT NULL,
    aksi ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    id_rekaman VARCHAR(50) NOT NULL,
    detail_perubahan TEXT NOT NULL,
    pelaku_db VARCHAR(100) NOT NULL,
    waktu_kejadian TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

DROP TRIGGER IF EXISTS trg_audit_pembayaran_update;
DROP TRIGGER IF EXISTS trg_audit_pembayaran_delete;

DELIMITER $$

CREATE TRIGGER trg_audit_pembayaran_update
AFTER UPDATE ON pembayaran
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (nama_tabel, aksi, id_rekaman, detail_perubahan, pelaku_db, waktu_kejadian)
    VALUES (
        'pembayaran',
        'UPDATE',
        NEW.id_pembayaran,
        CONCAT(
            'Status: ', OLD.status_bayar, ' -> ', NEW.status_bayar,
            ' | Nominal: ', OLD.nominal, ' -> ', NEW.nominal
        ),
        USER(),
        NOW()
    );
END$$

CREATE TRIGGER trg_audit_pembayaran_delete
AFTER DELETE ON pembayaran
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (nama_tabel, aksi, id_rekaman, detail_perubahan, pelaku_db, waktu_kejadian)
    VALUES (
        'pembayaran',
        'DELETE',
        OLD.id_pembayaran,
        CONCAT(
            'Hapus pembayaran sewa=', OLD.id_penyewaan,
            ', nominal=', OLD.nominal,
            ', status=', OLD.status_bayar
        ),
        USER(),
        NOW()
    );
END$$

DELIMITER ;

-- ------------------------------------------------------------
-- 3. RBAC (3 Role, 15 Aturan GRANT, Column-Level, & WITH GRANT OPTION)
-- ------------------------------------------------------------
CREATE ROLE IF NOT EXISTS 'role_admin', 'role_pemilik', 'role_penyewa';

-- role_admin (7 pengaturan, termasuk WITH GRANT OPTION pada fasilitas)
GRANT SELECT, INSERT, UPDATE, DELETE ON db_penyewaan.properti TO 'role_admin';
GRANT SELECT, INSERT, UPDATE, DELETE ON db_penyewaan.unit_kamar TO 'role_admin';
GRANT SELECT, INSERT, UPDATE ON db_penyewaan.pembayaran TO 'role_admin';
GRANT SELECT, INSERT, UPDATE ON db_penyewaan.penyewaan TO 'role_admin';
GRANT SELECT, INSERT, UPDATE, DELETE ON db_penyewaan.fasilitas TO 'role_admin' WITH GRANT OPTION;
GRANT SELECT ON db_penyewaan.audit_log TO 'role_admin';
GRANT SELECT ON db_penyewaan.v_pengguna_publik TO 'role_admin';

-- role_pemilik (5 pengaturan, termasuk 2 akses tingkat kolom / column-level)
GRANT SELECT (id_pengguna, nama, email) ON db_penyewaan.pengguna TO 'role_pemilik';
GRANT SELECT, INSERT, UPDATE ON db_penyewaan.properti TO 'role_pemilik';
GRANT SELECT ON db_penyewaan.unit_kamar TO 'role_pemilik';
GRANT UPDATE (harga_sewa, status_unit, deskripsi_tambahan) ON db_penyewaan.unit_kamar TO 'role_pemilik';
GRANT SELECT ON db_penyewaan.v_ringkasan_pembayaran TO 'role_pemilik';

-- role_penyewa (3 pengaturan)
GRANT SELECT ON db_penyewaan.v_katalog_unit TO 'role_penyewa';
GRANT SELECT, INSERT ON db_penyewaan.penyewaan TO 'role_penyewa';
GRANT SELECT, INSERT ON db_penyewaan.ulasan TO 'role_penyewa';

-- Buat akun uji per role dan aktifkan role otomatis (wajib di MySQL 8.x)
CREATE USER IF NOT EXISTS 'user_admin'@'localhost' IDENTIFIED BY 'AdminPass123!';
CREATE USER IF NOT EXISTS 'user_pemilik'@'localhost' IDENTIFIED BY 'PemilikPass123!';
CREATE USER IF NOT EXISTS 'user_penyewa'@'localhost' IDENTIFIED BY 'PenyewaPass123!';

GRANT 'role_admin' TO 'user_admin'@'localhost';
GRANT 'role_pemilik' TO 'user_pemilik'@'localhost';
GRANT 'role_penyewa' TO 'user_penyewa'@'localhost';

SET DEFAULT ROLE ALL TO
    'user_admin'@'localhost',
    'user_pemilik'@'localhost',
    'user_penyewa'@'localhost';

-- ------------------------------------------------------------
-- 4. AKUN KHUSUS APLIKASI (Least Privilege - Sesuai Kontrak .env & FastAPI)
-- Dibuat untuk '%' (Docker/jaringan) dan 'localhost' (WSL lokal)
-- DILARANG: DROP, ALTER, CREATE, GRANT OPTION, mysql.*, ubah audit_log
-- ------------------------------------------------------------
CREATE USER IF NOT EXISTS 'app_sewa'@'%' IDENTIFIED BY 'PasswordAppKuat123!';
CREATE USER IF NOT EXISTS 'app_sewa'@'localhost' IDENTIFIED BY 'PasswordAppKuat123!';

-- Hak akses 'app_sewa'@'%'
GRANT SELECT, INSERT ON db_penyewaan.pengguna TO 'app_sewa'@'%';
GRANT SELECT, INSERT ON db_penyewaan.pemilik TO 'app_sewa'@'%';
GRANT SELECT, INSERT ON db_penyewaan.penyewa TO 'app_sewa'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON db_penyewaan.properti TO 'app_sewa'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON db_penyewaan.unit_kamar TO 'app_sewa'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON db_penyewaan.fasilitas_kamar TO 'app_sewa'@'%';
GRANT SELECT ON db_penyewaan.fasilitas TO 'app_sewa'@'%';
GRANT SELECT, INSERT, UPDATE ON db_penyewaan.penyewaan TO 'app_sewa'@'%';
GRANT SELECT, INSERT, UPDATE ON db_penyewaan.pembayaran TO 'app_sewa'@'%';
GRANT SELECT, INSERT ON db_penyewaan.ulasan TO 'app_sewa'@'%';
GRANT SELECT ON db_penyewaan.v_pengguna_publik TO 'app_sewa'@'%';
GRANT SELECT ON db_penyewaan.v_katalog_unit TO 'app_sewa'@'%';
GRANT SELECT ON db_penyewaan.v_ringkasan_pembayaran TO 'app_sewa'@'%';

-- Hak akses 'app_sewa'@'localhost' (identik)
GRANT SELECT, INSERT ON db_penyewaan.pengguna TO 'app_sewa'@'localhost';
GRANT SELECT, INSERT ON db_penyewaan.pemilik TO 'app_sewa'@'localhost';
GRANT SELECT, INSERT ON db_penyewaan.penyewa TO 'app_sewa'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON db_penyewaan.properti TO 'app_sewa'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON db_penyewaan.unit_kamar TO 'app_sewa'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON db_penyewaan.fasilitas_kamar TO 'app_sewa'@'localhost';
GRANT SELECT ON db_penyewaan.fasilitas TO 'app_sewa'@'localhost';
GRANT SELECT, INSERT, UPDATE ON db_penyewaan.penyewaan TO 'app_sewa'@'localhost';
GRANT SELECT, INSERT, UPDATE ON db_penyewaan.pembayaran TO 'app_sewa'@'localhost';
GRANT SELECT, INSERT ON db_penyewaan.ulasan TO 'app_sewa'@'localhost';
GRANT SELECT ON db_penyewaan.v_pengguna_publik TO 'app_sewa'@'localhost';
GRANT SELECT ON db_penyewaan.v_katalog_unit TO 'app_sewa'@'localhost';
GRANT SELECT ON db_penyewaan.v_ringkasan_pembayaran TO 'app_sewa'@'localhost';

FLUSH PRIVILEGES;