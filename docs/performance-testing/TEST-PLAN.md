\# TEST PLAN

\## Rent House Application



\### 1. Tujuan

Melakukan pengujian performa untuk mengukur waktu respons API, kestabilan layanan, dan kemampuan backend dalam menangani request secara bersamaan.



\### 2. Ruang Lingkup

Pengujian difokuskan pada API backend Rent House, khususnya endpoint autentikasi login.



Endpoint:

\- Method: POST

\- Path: `/api/auth/login`

\- URL: `http://localhost:8000/api/auth/login`



\### 3. Tools Pengujian

\- Apache JMeter 5.6.3

\- OpenJDK 17

\- Docker Desktop

\- PowerShell



\### 4. Skenario Pengujian



| Skenario | Virtual Users | Ramp-up | Durasi |

|---|---:|---:|---:|

| Pengujian awal | 10 | 10 detik | 30 detik |

| Pengujian diagnostik | 1 | 1 detik | 2 detik |



\### 5. Parameter Pengukuran

\- Response Time: waktu yang dibutuhkan API untuk merespons.

\- Throughput: jumlah request yang diproses per detik.

\- Error Rate: persentase request yang gagal.

\- Successful Requests: jumlah request yang berhasil.

\- Failed Requests: jumlah request yang gagal.



\### 6. Kriteria Keberhasilan

\- Request login mendapatkan HTTP 200.

\- Tidak terdapat kesalahan autentikasi pada data pengujian yang valid.

\- Response time dapat diukur dan dicatat.

\- Hasil pengujian tersimpan dalam format JTL.



\### 7. Prosedur Pengujian

1\. Menjalankan seluruh layanan aplikasi menggunakan Docker Compose.

2\. Memastikan backend dapat diakses.

3\. Menyiapkan akun pengujian.

4\. Mengonfigurasi skenario login pada Apache JMeter.

5\. Menjalankan pengujian sesuai parameter.

6\. Menyimpan hasil pengujian.

7\. Menganalisis response time, throughput, dan error rate.

