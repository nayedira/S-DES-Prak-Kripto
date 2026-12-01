# S-DES-Prak-Kripto

Nailatus Sahlah - 140810240021
Inaaya Azeen Nadira - 140810240024
Azhaar Fathin Tsuraya - 140810240036

Aplikasi web sederhana untuk mempelajari **Simplified Data Encryption Standard (S-DES)** melalui proses enkripsi, dekripsi, dan tampilan tahapan algoritma.

## 1. Apa itu S-DES?

Simplified Data Encryption Standard (S-DES) adalah algoritma kriptografi kunci simetris yang disederhanakan dari DES. Disebut kunci simetris karena kunci yang sama digunakan untuk proses enkripsi dan dekripsi. S-DES dirancang untuk pembelajaran agar tahapan dasar cipher blok lebih mudah dipahami, bukan untuk melindungi data sungguhan.

Pada implementasi ini:

- Ukuran blok data adalah **8 bit (1 byte)**.
- Kunci utama berukuran **10 bit**.
- Proses pembangkitan kunci menghasilkan dua subkunci, yaitu **K1** dan **K2**, masing-masing 8 bit.
- Enkripsi menggunakan dua putaran jaringan Feistel.
- Dekripsi menggunakan proses yang sama dengan urutan subkunci dibalik: K2 kemudian K1.

## 2. Cara kerja algoritma

### A. Pembangkitan subkunci

1. Kunci 10 bit diproses menggunakan permutasi **P10**.
2. Hasil P10 dibagi menjadi bagian kiri (L) dan kanan (R), masing-masing 5 bit.
3. Kedua bagian digeser melingkar ke kiri satu posisi (**LS-1**), kemudian digabung dan diproses dengan **P8** untuk menghasilkan **K1**.
4. Dari hasil pergeseran pertama, kedua bagian digeser lagi ke kiri dua posisi (**LS-2**). Hasil gabungannya diproses dengan P8 untuk menghasilkan **K2**.

### B. Enkripsi satu blok 8 bit

1. **Initial Permutation (IP):** bit plaintext diubah urutannya sesuai tabel IP.
2. **Putaran pertama:** hasil IP diproses oleh fungsi Feistel menggunakan subkunci K1.
3. **Switch (SW):** bagian kiri dan kanan ditukar.
4. **Putaran kedua:** hasil SW diproses oleh fungsi Feistel menggunakan subkunci K2.
5. **Inverse Initial Permutation (IP⁻¹):** bit hasil putaran kedua dipermutasi kembali untuk memperoleh ciphertext 8 bit.

Fungsi Feistel (fK) melakukan ekspansi/permutasi bagian kanan dengan **E/P**, meng-XOR hasilnya dengan subkunci, membaginya ke dua bagian untuk diproses oleh **S-Box S0 dan S1**, menggabungkan hasil S-Box, lalu menerapkan **P4**. Hasil P4 di-XOR dengan bagian kiri. Bagian kanan dipertahankan pada keluaran fungsi tersebut.

### C. Dekripsi

Dekripsi memakai rangkaian operasi yang sama, tetapi urutan subkuncinya dibalik. Putaran pertama menggunakan K2 dan putaran kedua menggunakan K1. Dengan kunci, mode, dan IV yang benar, hasil dekripsi mengembalikan data semula.

## 3. Mode operasi yang tersedia

Aplikasi menyediakan dua mode operasi blok:

- **ECB (Electronic Codebook):** setiap blok 8 bit diproses secara mandiri. Mode ini sederhana untuk demonstrasi, tetapi blok plaintext yang sama dengan kunci sama akan menghasilkan ciphertext yang sama.
- **CBC (Cipher Block Chaining):** sebelum enkripsi, setiap blok plaintext di-XOR dengan IV (untuk blok pertama) atau ciphertext blok sebelumnya. Pada dekripsi, hasil S-DES di-XOR dengan IV atau ciphertext sebelumnya untuk memperoleh plaintext.

CBC membutuhkan **IV 8 bit**. Tombol **Acak IV** membuat satu byte acak menggunakan Web Crypto API browser. IV bukan kunci rahasia; IV yang sama harus tersedia saat data didekripsi. Untuk setiap enkripsi CBC baru, gunakan IV baru.

## 4. Cara menggunakan aplikasi

1. Buka `index.html` menggunakan browser modern seperti Chrome, Firefox, atau Edge.
2. Pilih format masukan:
   - **Teks:** masukkan teks biasa untuk dienkripsi. Teks dikodekan menjadi byte UTF-8.
   - **Hex:** masukkan byte heksadesimal, dua digit untuk setiap byte, misalnya `4A 7F 02`.
   - **Biner:** masukkan bit 0 dan 1 dengan jumlah kelipatan 8, misalnya `01000010`.
3. Masukkan kunci 10 bit yang hanya berisi angka 0 dan 1.
4. Pilih mode ECB atau CBC. Jika memilih CBC, masukkan IV 8 bit atau tekan **Acak IV**.
5. Tekan **Enkripsi** untuk menghasilkan ciphertext atau **Dekripsi** untuk mengembalikan plaintext.
6. Periksa hasil dalam format keluaran, biner, heksadesimal, serta subkunci K1 dan K2.
7. Buka bagian **Rincian proses algoritma**. Setiap tahapan dapat dibuka satu per satu dengan menekan baris tahapan atau tombol `+`. Tombol **Buka semua tahapan** dan **Tutup semua tahapan** digunakan untuk membuka atau menutup seluruh rincian sekaligus.

Untuk dekripsi, gunakan masukan ciphertext dalam format **Hex** atau **Biner**, bukan format Teks. Gunakan kunci yang sama dan, jika menggunakan CBC, IV yang sama dengan saat enkripsi.

## 5. Fitur aplikasi

- Enkripsi dan dekripsi data menggunakan S-DES.
- Input dalam format teks, heksadesimal, dan biner.
- Mode operasi ECB dan CBC.
- Pembuatan IV acak 8 bit untuk CBC.
- Penampilan subkunci K1 dan K2.
- Hasil keluaran dalam format teks/hex, biner, dan heksadesimal.
- Jejak proses algoritma, termasuk pembangkitan kunci, IP, fungsi Feistel, S-Box, P4, SW, dan IP⁻¹.
- Contoh vektor uji untuk memeriksa hasil implementasi.

## 6. Batasan dan catatan keamanan

S-DES memiliki kunci yang sangat pendek, yaitu 10 bit atau hanya **2¹⁰ = 1.024 kemungkinan kunci**. Karena itu, pencarian kunci secara brute force sangat mudah dilakukan. Ukuran bloknya yang hanya 8 bit juga terlalu kecil untuk kebutuhan keamanan modern. S-DES di aplikasi ini hanya ditujukan sebagai media pembelajaran konsep kriptografi, bukan untuk mengamankan kata sandi, dokumen, komunikasi, atau data pribadi.

Aplikasi memproses data per byte (blok 8 bit) dan tidak menambahkan skema padding kriptografi. Untuk penggunaan CBC, panjang data harus mengikuti batasan blok yang diproses aplikasi; aplikasi ini tidak dimaksudkan sebagai implementasi standar enkripsi produksi.

## 7. Struktur folder

```text
SDES/
├── index.html
├── README.md
├── css/
│   └── style.css
└── js/
    ├── app.js
    └── sdes.js
```

- `index.html` — struktur halaman dan komponen antarmuka.
- `css/style.css` — seluruh gaya visual dan komponen S-DES.
- `js/sdes.js` — implementasi algoritma S-DES, mode ECB/CBC, dan pembentukan jejak proses.
- `js/app.js` — interaksi antarmuka, validasi input, IV acak, penampilan hasil, dan kontrol rincian tahapan.

## 8. Teknologi

- HTML
- CSS
- JavaScript (Vanilla)
- Web Crypto API untuk menghasilkan IV acak pada browser yang mendukung `crypto.getRandomValues()`

Tidak memerlukan instalasi package atau framework. Font Google yang digunakan pada desain membutuhkan koneksi internet; tanpa koneksi, browser menggunakan font pengganti.
