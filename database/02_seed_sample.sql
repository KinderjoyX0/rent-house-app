USE db_penyewaan;

INSERT INTO pengguna (id_pengguna, nama, email, no_telepon, kata_sandi, role) VALUES
('ADM-001', 'Admin Sistem', 'admin@renthouse.com', '081100000000', 'admin123_placeholder', 'admin'),
('PGN-001', 'Budi Santoso', 'budi@email.com', '081200000001', 'hash001', 'pemilik'),
('PGN-002', 'Siti Aminah', 'siti@email.com', '081200000002', 'hash002', 'pemilik'),
('PGN-016', 'Putri T.', 'putri@email.com', '081200000016', 'hash016', 'penyewa'),
('PGN-017', 'Deddy C.', 'deddy@email.com', '081200000017', 'hash017', 'penyewa'),
('PGN-018', 'Vina P.', 'vina@email.com', '081200000018', 'hash018', 'penyewa');

INSERT INTO pemilik (id_pemilik) VALUES
('PGN-001'), ('PGN-002'), ('PGN-016'), ('PGN-017'), ('PGN-018');

INSERT INTO penyewa (id_penyewa) VALUES
('PGN-016'), ('PGN-017'), ('PGN-018');

INSERT INTO fasilitas (id_fasilitas, nama_fasilitas) VALUES
('FAS-001', 'AC'),
('FAS-002', 'Televisi'),
('FAS-003', 'Kamar Mandi Dalam'),
('FAS-004', 'Water Heater'),
('FAS-005', 'WiFi Gratis');

INSERT INTO properti (id_properti, id_pemilik, nama_properti, alamat, tipe, status) VALUES
('PRP-001', 'PGN-001', 'Kost Mawar Mekar', 'Jl. Kenangan No. 1, Surabaya', 'Kost', 'Aktif'),
('PRP-002', 'PGN-001', 'Apt Puncak Kertajaya', 'Jl. Kertajaya Indah, Surabaya', 'Apartemen', 'Aktif'),
('PRP-005', 'PGN-002', 'Guest House Budi', 'Jl. Raya Darmo, Surabaya', 'Guest House', 'Aktif');

INSERT INTO unit_kamar (id_unit, id_properti, nama_unit, harga_sewa, status_unit, deskripsi_tambahan) VALUES
('UNT-001', 'PRP-001', 'Kamar 1A', 1500000.00, 'Tersewa', 'Kamar dekat gerbang'),
('UNT-002', 'PRP-001', 'Kamar 1B', 1500000.00, 'Tersedia', 'Kamar menghadap taman'),
('UNT-005', 'PRP-002', 'Unit 1005 Tower A', 4500000.00, 'Tersewa', 'City view yang indah'),
('UNT-006', 'PRP-002', 'Unit 1012 Tower A', 4500000.00, 'Tersedia', 'Siap huni');

INSERT INTO fasilitas_kamar (id_unit, id_fasilitas) VALUES
('UNT-001', 'FAS-001'), ('UNT-001', 'FAS-003'), ('UNT-001', 'FAS-005'),
('UNT-002', 'FAS-001'), ('UNT-002', 'FAS-002'),
('UNT-005', 'FAS-001'), ('UNT-005', 'FAS-004');

INSERT INTO penyewaan (id_penyewaan, id_penyewa, id_unit, tanggal_mulai, tanggal_berakhir, total_biaya, status_sewa) VALUES
('SEWA-001', 'PGN-016', 'UNT-001', '2025-01-01', '2025-02-01', 1500000.00, 'Selesai'),
('SEWA-002', 'PGN-017', 'UNT-002', '2025-01-05', '2025-02-05', 1500000.00, 'Selesai'),
('SEWA-044', 'PGN-018', 'UNT-005', '2026-07-01', '2026-08-01', 4500000.00, 'Berjalan');

INSERT INTO pembayaran (id_pembayaran, id_penyewaan, tanggal_pembayaran, nominal, metode_bayar, status_bayar, tenggat_waktu) VALUES
('PAY-001', 'SEWA-001', '2024-12-30', 1500000.00, 'Transfer Bank', 'Lunas', '2025-01-01'),
('PAY-002', 'SEWA-002', '2025-01-04', 1500000.00, 'E-Wallet', 'Lunas', '2025-01-05'),
('PAY-044', 'SEWA-044', NULL, 4500000.00, NULL, 'Belum Dibayar', '2026-07-01');

INSERT INTO ulasan (id_ulasan, id_penyewaan, rating, komentar) VALUES
('REV-001', 'SEWA-001', 5, 'Sangat memuaskan'),
('REV-002', 'SEWA-002', 4, 'Bagus tapi agak mahal');