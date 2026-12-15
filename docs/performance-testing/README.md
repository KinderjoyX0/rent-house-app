# Performance Testing – Rent House (Tahap 4)

Dokumentasi ini berisi perencanaan, skrip pengujian, dan hasil **Load Test & Stress Test** aplikasi Rent House pada basis data berskala $\ge 1.000.000$ baris yang dikerjakan oleh **Anggota 3 — Arzelino Hanggana Alty (`108072530027`)**.

## Struktur Folder

```text
performance-testing/
├── README.md
├── REPORT.md
├── TEST-PLAN.md
└── screenshots/
    └── 01-docker-services.png
```

## Cakupan Pengujian
1. **Test Plan Utama (`jmeter/scripts/rencana.jmx`)**:
   - `POST /api/auth/login` (20% — Login Multi-Role dengan 10.000 akun uji dinamis)
   - `GET /api/pembayaran` (50% — Pencarian & paginasi tabel 1,07 juta baris dengan 1.000 kombinasi filter dinamis)
   - `GET /api/laporan/ringkasan` (20% — Laporan agregasi & top 10 properti)
   - `POST /api/penyewaan/booking` (10% — Transaksi lintas-tabel ACID)
2. **Profil Beban**: Load Test (`10 VU`) dan Stress Test bertahap (`25`, `50`, `100`, `200 VU`), masing-masing berdurasi `120 detik` dengan HTML Dashboard (`jmeter/results/dashboard-*`).
3. **Monitoring & Verifikasi**: Pencatatan metrik JMeter, `SHOW GLOBAL STATUS` MySQL, Slow Query Log, CPU/RAM kontainer Docker, serta verifikasi konsistensi data transaksi pasca-beban.

## Dokumen Terkait
- Rencana pengujian lengkap: [TEST-PLAN.md](file:///A:/sbd/3/rent-house-app/docs/performance-testing/TEST-PLAN.md)
- Laporan hasil, metrik, & analisis bottleneck: [REPORT.md](file:///A:/sbd/3/rent-house-app/docs/performance-testing/REPORT.md)
