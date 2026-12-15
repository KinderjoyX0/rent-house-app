\# PERFORMANCE TESTING REPORT

\## Rent House Application



\### 1. Identitas

\- Project: Rent House Application

\- Role: Member 3 – Performance \& QA Engineer

\- Testing Tool: Apache JMeter 5.6.3

\- Backend: http://localhost:8000

\- API Documentation: http://localhost:8000/docs



\### 2. Tujuan Pengujian

Pengujian dilakukan untuk mengetahui kemampuan aplikasi Rent House dalam menangani request dari pengguna secara bersamaan, mengukur waktu respons API, serta mengidentifikasi kemungkinan kesalahan ketika aplikasi menerima beban akses.



\### 3. Lingkungan Pengujian

\- Operating System: Windows

\- Java: OpenJDK 17

\- Apache JMeter: 5.6.3

\- Docker Desktop: 4.102.0

\- Backend: Port 8000

\- Frontend: Port 5500

\- Database: MySQL



\### 4. Skenario Pengujian

Pengujian awal dilakukan pada endpoint:



`POST /api/auth/login`



Parameter pengujian awal:

\- Virtual Users: 10

\- Ramp-up Period: 10 detik

\- Duration: 30 detik



Pengujian diagnostik berikutnya:

\- Virtual Users: 1

\- Ramp-up Period: 1 detik

\- Duration: 2 detik



\### 5. Hasil Pengujian Awal

Berdasarkan hasil pengujian JMeter pertama:

\- Total Requests: 11.044

\- Successful Requests: 0

\- Failed Requests: 11.044

\- Error Rate: 100%

\- Average Response Time: 22 ms

\- Minimum Response Time: 2 ms

\- Maximum Response Time: 104 ms

\- Throughput: 367,4 requests/second

\- HTTP Response Code: 422 Unprocessable Entity



Pengujian diagnostik berikutnya juga menghasilkan HTTP 422. Hasil ini menunjukkan bahwa request dari JMeter belum berhasil diproses oleh endpoint login.



\### 6. Analisis Sementara

Pengujian awal belum dapat digunakan untuk menyimpulkan performa aplikasi karena seluruh request mengalami kegagalan. Login menggunakan akun pengujian yang sama melalui PowerShell berhasil, sehingga diperlukan pemeriksaan lebih lanjut terhadap format request yang dikirim oleh JMeter.



\### 7. Kesimpulan Sementara

Pengujian performa telah berhasil dijalankan menggunakan Apache JMeter. Namun, hasil pengujian login belum valid untuk menilai kemampuan aplikasi dalam kondisi beban karena masih terdapat kesalahan HTTP 422.



Pengujian perlu dilanjutkan setelah request JMeter berhasil mendapatkan respons yang sesuai dari API.



\### 8. Dokumentasi

Lampiran bukti pengujian disimpan pada folder `screenshots`, sedangkan file konfigurasi dan hasil pengujian disimpan pada folder `jmeter` di dalam direktori performance-testing.

