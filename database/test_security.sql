-- ============================================================
-- SKRIP PENGUJIAN KEAMANAN BASIS DATA (TAHAP 6)
-- Jalankan per blok sesuai akun MySQL yang tertera pada komentar
-- ============================================================

-- [BLOK 1 - Login sebagai root] Verifikasi seluruh GRANT Role & Akun Aplikasi
SHOW GRANTS FOR 'role_admin';
SHOW GRANTS FOR 'role_pemilik';
SHOW GRANTS FOR 'role_penyewa';
SHOW GRANTS FOR 'app_sewa'@'%';
SHOW GRANTS FOR 'app_sewa'@'localhost';

-- [BLOK 2 - Login sebagai root] Verifikasi 3 View
USE db_penyewaan;
SHOW FULL TABLES WHERE Table_type = 'VIEW';
SELECT * FROM v_pengguna_publik;
SELECT * FROM v_katalog_unit;
SELECT * FROM v_ringkasan_pembayaran;

-- [BLOK 3 - Login: mysql -u user_pemilik -p db_penyewaan] Uji 2 Arah Pemilik
SELECT id_pengguna, nama, email FROM pengguna LIMIT 3;               -- BERHASIL (column-level)
SELECT id_pengguna, kata_sandi, no_telepon FROM pengguna LIMIT 3;   -- DITOLAK (ERROR 1143)
UPDATE unit_kamar SET harga_sewa = 1600000 WHERE id_unit = 'UNT-001'; -- BERHASIL
DELETE FROM properti WHERE id_properti = 'PRP-001';                 -- DITOLAK (ERROR 1142)

-- [BLOK 4 - Login: mysql -u user_penyewa -p db_penyewaan] Uji 2 Arah Penyewa
SELECT * FROM v_katalog_unit LIMIT 3;                               -- BERHASIL
SELECT * FROM pembayaran LIMIT 3;                                   -- DITOLAK (ERROR 1142)
UPDATE unit_kamar SET harga_sewa = 100 WHERE id_unit = 'UNT-001';   -- DITOLAK (ERROR 1142)

-- [BLOK 5 - Login: mysql -u user_admin -p db_penyewaan] Uji WITH GRANT OPTION & Audit Log
GRANT SELECT ON db_penyewaan.fasilitas TO 'user_penyewa'@'localhost'; -- BERHASIL (WITH GRANT OPTION)
DELETE FROM audit_log;                                              -- DITOLAK (ERROR 1142)
UPDATE pembayaran SET status_bayar = 'Lunas' WHERE id_pembayaran = 'PAY-044'; -- MEMICU TRIGGER
SELECT * FROM audit_log;                                            -- TERCATAT DI LOG

-- [BLOK 6 - Login: mysql -u app_sewa -p db_penyewaan] Uji Least Privilege & Trigger via Aplikasi
UPDATE pembayaran SET nominal = 4500000.00 WHERE id_pembayaran = 'PAY-044'; -- BERHASIL + MEMICU TRIGGER tanpa error izin
DROP TABLE pembayaran;                                              -- DITOLAK (ERROR 1142)
DELETE FROM pengguna WHERE id_pengguna = 'PGN-001';                 -- DITOLAK (ERROR 1142)
DELETE FROM audit_log;                                              -- DITOLAK (ERROR 1142)

-- [BLOK 7 - Skenario REVOKE]
-- 7a. Login sebagai root:
REVOKE UPDATE (harga_sewa) ON db_penyewaan.unit_kamar FROM 'role_pemilik';
FLUSH PRIVILEGES;
-- 7b. Login ulang sebagai user_pemilik:
-- UPDATE unit_kamar SET harga_sewa = 1700000 WHERE id_unit = 'UNT-001'; -- DITOLAK (ERROR 1143)