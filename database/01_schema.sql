CREATE DATABASE IF NOT EXISTS db_penyewaan
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE db_penyewaan;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS ulasan;
DROP TABLE IF EXISTS pembayaran;
DROP TABLE IF EXISTS penyewaan;
DROP TABLE IF EXISTS fasilitas_kamar;
DROP TABLE IF EXISTS unit_kamar;
DROP TABLE IF EXISTS properti;
DROP TABLE IF EXISTS penyewa;
DROP TABLE IF EXISTS pemilik;
DROP TABLE IF EXISTS fasilitas;
DROP TABLE IF EXISTS pengguna;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. TABEL MASTER: PENGGUNA
CREATE TABLE pengguna (
    id_pengguna VARCHAR(50) PRIMARY KEY,
    nama VARCHAR(150) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    no_telepon VARCHAR(255) NULL,
    kata_sandi VARCHAR(255) NOT NULL,
    role ENUM('admin', 'pemilik', 'penyewa') NOT NULL DEFAULT 'penyewa'
) ENGINE=InnoDB;

-- 2. TABEL MASTER: FASILITAS
CREATE TABLE fasilitas (
    id_fasilitas VARCHAR(50) PRIMARY KEY,
    nama_fasilitas VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

-- 3. SUB-ENTITAS PENGGUNA: PEMILIK & PENYEWA
CREATE TABLE pemilik (
    id_pemilik VARCHAR(50) PRIMARY KEY,
    CONSTRAINT fk_pemilik_pengguna
        FOREIGN KEY (id_pemilik) REFERENCES pengguna(id_pengguna)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE penyewa (
    id_penyewa VARCHAR(50) PRIMARY KEY,
    CONSTRAINT fk_penyewa_pengguna
        FOREIGN KEY (id_penyewa) REFERENCES pengguna(id_pengguna)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. TABEL HIERARKI PROPERTI: PROPERTI & UNIT_KAMAR
CREATE TABLE properti (
    id_properti VARCHAR(50) PRIMARY KEY,
    id_pemilik VARCHAR(50) NOT NULL,
    nama_properti VARCHAR(150) NOT NULL,
    alamat TEXT NOT NULL,
    tipe VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'Aktif',
    CONSTRAINT fk_properti_pemilik
        FOREIGN KEY (id_pemilik) REFERENCES pemilik(id_pemilik)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE unit_kamar (
    id_unit VARCHAR(50) PRIMARY KEY,
    id_properti VARCHAR(50) NOT NULL,
    nama_unit VARCHAR(100) NOT NULL,
    harga_sewa DECIMAL(15, 2) NOT NULL,
    status_unit VARCHAR(50) NOT NULL DEFAULT 'Tersedia',
    deskripsi_tambahan TEXT NULL,
    CONSTRAINT chk_harga_sewa CHECK (harga_sewa >= 0),
    CONSTRAINT fk_unit_properti
        FOREIGN KEY (id_properti) REFERENCES properti(id_properti)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. TABEL JUNCTION: FASILITAS_KAMAR
CREATE TABLE fasilitas_kamar (
    id_unit VARCHAR(50) NOT NULL,
    id_fasilitas VARCHAR(50) NOT NULL,
    PRIMARY KEY (id_unit, id_fasilitas),
    CONSTRAINT fk_faskamar_unit
        FOREIGN KEY (id_unit) REFERENCES unit_kamar(id_unit)
        ON DELETE CASCADE,
    CONSTRAINT fk_faskamar_fasilitas
        FOREIGN KEY (id_fasilitas) REFERENCES fasilitas(id_fasilitas)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. TABEL TRANSAKSI: PENYEWAAN, PEMBAYARAN, ULASAN
CREATE TABLE penyewaan (
    id_penyewaan VARCHAR(50) PRIMARY KEY,
    id_penyewa VARCHAR(50) NOT NULL,
    id_unit VARCHAR(50) NOT NULL,
    tanggal_mulai DATE NOT NULL,
    tanggal_berakhir DATE NOT NULL,
    total_biaya DECIMAL(15, 2) NOT NULL,
    status_sewa VARCHAR(50) NOT NULL DEFAULT 'Berjalan',
    CONSTRAINT chk_tanggal_sewa CHECK (tanggal_berakhir >= tanggal_mulai),
    CONSTRAINT fk_sewa_penyewa
        FOREIGN KEY (id_penyewa) REFERENCES penyewa(id_penyewa)
        ON DELETE CASCADE,
    CONSTRAINT fk_sewa_unit
        FOREIGN KEY (id_unit) REFERENCES unit_kamar(id_unit)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE pembayaran (
    id_pembayaran VARCHAR(50) PRIMARY KEY,
    id_penyewaan VARCHAR(50) NOT NULL,
    tanggal_pembayaran DATE NULL,
    nominal DECIMAL(15, 2) NOT NULL,
    metode_bayar VARCHAR(50) NULL,
    status_bayar VARCHAR(50) NOT NULL DEFAULT 'Belum Dibayar',
    tenggat_waktu DATE NOT NULL,
    CONSTRAINT fk_bayar_sewa
        FOREIGN KEY (id_penyewaan) REFERENCES penyewaan(id_penyewaan)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ulasan (
    id_ulasan VARCHAR(50) PRIMARY KEY,
    id_penyewaan VARCHAR(50) NOT NULL,
    rating INT NOT NULL,
    komentar TEXT NULL,
    CONSTRAINT chk_ulasan_rating CHECK (rating >= 1 AND rating <= 5),
    CONSTRAINT fk_ulasan_sewa
        FOREIGN KEY (id_penyewaan) REFERENCES penyewaan(id_penyewaan)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. INDEXING OPTIMASI
CREATE INDEX idx_properti_tipe_status ON properti (tipe, status);
CREATE INDEX idx_unit_status_harga ON unit_kamar (status_unit, harga_sewa);
CREATE INDEX idx_penyewaan_status_tgl ON penyewaan (status_sewa, tanggal_mulai);
CREATE INDEX idx_pembayaran_metode_status ON pembayaran (metode_bayar, status_bayar);
CREATE INDEX idx_pembayaran_nominal ON pembayaran (nominal);
CREATE INDEX idx_pembayaran_tgl_status ON pembayaran (tanggal_pembayaran, status_bayar);