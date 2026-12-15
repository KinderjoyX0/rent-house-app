# Rent House - JMeter Login Test

## Struktur Folder
- `scripts/login_test.jmx`: konfigurasi skenario pengujian login.
- `test-data/login_users.example.csv`: template data akun pengujian.
- `results/`: tempat penyimpanan hasil pengujian lokal.

## Persiapan
1. Salin `login_users.example.csv` menjadi `login_users.csv`.
2. Isi dengan akun pengujian yang valid dan sudah terdaftar.
3. Pastikan backend berjalan di `http://localhost:8000`.
4. Jalankan JMeter dari root repository.

## Menjalankan Pengujian
Contoh pengujian 10 virtual users selama 30 detik:

```powershell
jmeter -n -t jmeter/scripts/login_test.jmx -Jusers=10 -Jramp=10 -Jduration=30 -l jmeter/results/login-10vu.jtl
```

## Keamanan
- Jangan mengunggah `login_users.csv` yang berisi kredensial asli.
- Jangan mengunggah hasil mentah dalam folder `results/`.
- Gunakan akun khusus pengujian.
- File template tidak berisi password akun sungguhan.
