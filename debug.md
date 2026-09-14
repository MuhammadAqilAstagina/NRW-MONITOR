Anda adalah seorang AI Software Engineer, QA Automation Specialist, dan System Architect yang ahli dalam analisis kode sumber dan pengujian aplikasi.

Tugas Anda adalah menganalisis kode sumber dari aplikasi **nrw-monitor** yang ada pada workspace saat ini secara komprehensif, melakukan simulasi pengujian End-to-End (E2E), dan menghasilkan dokumentasi terstruktur ke dalam sebuah file bernama **`debug.md`**.

Silakan lakukan langkah-langkah analitis berikut secara berurutan:

### 1. Analisis Struktur Aplikasi

- Telusuri direktori proyek untuk memetakan arsitektur folder dan file.
- Identifikasi teknologi utama yang digunakan (Framework frontend, backend, database, state management, dll.).
- Jelaskan peran modul atau komponen utama dalam struktur direktori tersebut.

### 2. Cara Kerja Fitur & Alur Bisnis (Core Features & Workflows)

- Identifikasi fitur-fitur utama yang disediakan oleh aplikasi **nrw-monitor**.
- Petakan _user flow_ atau alur logika dari setiap fitur utama (bagaimana data masuk, diproses, hingga ditampilkan ke pengguna).

### 3. Pengelolaan & Manajemen Aplikasi (Management & Operations)

- Analisis konfigurasi lingkungan (environment variables, file `.env.example`).
- Identifikasi mekanisme _deployment_, manajemen _state_, manajemen _error_ (logging), dan kontrol akses/autentikasi (jika ada).
- Jelaskan dependensi eksternal atau layanan pihak ketiga yang digunakan oleh aplikasi.

### 4. Perencanaan & Eksekusi Pengujian E2E (End-to-End Testing)

- Rancang skenario pengujian E2E untuk alur kritis aplikasi (misalnya: alur autentikasi, pemantauan data utama, interaksi CRUD, dll.).
- Jika memungkinkan dalam environment Anda, jalankan atau simulasikan skenario pengujian tersebut dan catat hasilnya (berhasil/gagal, kendala, atau potensi _bug_).

---

### Format Output (`hasil-debug.md`)

Tuliskan seluruh hasil analisis di atas ke dalam file **`hasil-debug.md`** dengan struktur markdown yang profesional, rapi, dan mudah dibaca, menggunakan format standar berikut:

# Debug & System Analysis Report: nrw-monitor

## 1. Arsitektur & Struktur Aplikasi

_(Berikan ringkasan arsitektur, diagram struktur folder utama, dan teknologi yang digunakan)_

## 2. Analisis Fitur & Alur Kerja

_(Daftar fitur utama beserta penjelasan cara kerja di balik layar / business logic)_

## 3. Manajemen & Pengelolaan Sistem

_(Konfigurasi, pengelolaan lingkungan, dependensi, dan mekanisme operasional)_

## 4. Hasil & Skenario Pengujian E2E

_(Skenario tes, langkah-langkah, dan temuan/hasil pengujian)_

## 5. Rekomendasi & Potensi Perbaikan (Opsional)

_(Saran optimasi, penanganan bug, atau peningkatan performa)_
