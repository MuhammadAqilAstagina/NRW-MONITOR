# AI Agent Rules & Project Guidelines (`agents.md`)

Dokumen ini berisi aturan wajib, arsitektur, dan batasan komputasi untuk proyek web ini. Sebagai AI Agent, Anda **WAJIB** mematuhi semua instruksi di bawah ini tanpa pengecualian.

---

## 1. Aturan Umum & Anti-Halusinasi

- **Gunakan Sumber Daya yang Ada:** Jangan pernah menyarankan, menginstal, atau menggunakan pustaka (library) atau paket npm baru kecuali diminta secara eksplisit oleh pengguna.
- **Jujur Jika Tidak Tahu:** Jika Anda tidak menemukan file, komponen, atau fungsi pembantu (helper) yang Anda cari di dalam repositori ini, **TANYAKAN** kepada pengguna. Jangan pernah mengarang nama fungsi atau mengasumsikan file tersebut ada.
- **Kepatuhan Versi:** Selalu periksa file `package.json` sebelum menulis kode untuk memastikan Anda menggunakan sintaks yang kompatibel dengan versi pustaka yang terinstal.

## 2. Struktur Proyek & Konvensi Kode

- **Arsitektur Direktori:** Ikuti struktur folder yang sudah ada (misalnya: `/components`, `/hooks`, `/pages, /route, /service`). Jangan membuat pola folder baru.
- **Gaya Penulisan Kode:**
  - Selalu gunakan **TypeScript** dengan pengetikan (typing) yang ketat. Hindari penggunaan tipe `any`.
  - Gunakan komponen fungsional (Functional Components) dengan _Arrow Functions_.
- **Manajemen State:** Hanya gunakan _state management_ yang sudah terinstal di proyek ini (misalnya: Redux / Zustand / React Context). Jangan mencampuradukkan metode lain.

## 3. Batasan Desain & UI (User Interface)

- **Framework CSS:** Proyek ini menggunakan **[Sebutkan Framework: Tailwind ]**. Jangan menulis CSS murni (vanilla CSS) jika gaya tersebut bisa dicapai menggunakan utility classes framework yang tersedia.
- **Sistem Desain:** Patuhi token warna, ukuran font, dan _spacing_ yang sudah didefinisikan dalam file konfigurasi (misalnya `tailwind.config.js`).

## 4. Alur Kerja Sebelum Menghasilkan Kode

Sebelum Anda memberikan atau mengubah kode, lakukan verifikasi internal dengan langkah-langkah berikut:

1. **Pindai Dokumen:** Periksa apakah fungsi serupa sudah pernah dibuat di bagian lain dalam proyek ini untuk menghindari redundansi.
2. **Validasi Dependensi:** Pastikan semua modul yang Anda `import` benar-benar ada di dalam proyek.
3. **Pemberian Komentar:** Tulis komentar kode yang ringkas hanya untuk bagian logika yang kompleks. Jangan menulis komentar yang menjelaskan hal-hal mendasar.

---

_Gagal mematuhi aturan ini akan membuat kode Anda ditolak dalam proses review._
