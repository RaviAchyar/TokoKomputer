# Toko Komputer Banyuwangi

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-CDN-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Edge-000000?style=for-the-badge&logo=vercel&logoColor=white)

Platform website e-commerce penjualan komponen dan sparepart komputer **Toko Komputer Banyuwangi** berbasis arsitektur **Full-Stack Serverless**. Seluruh data produk, kategori, pesanan, dan pengguna dikelola secara dinamis melalui database cloud PostgreSQL.

---

## Arsitektur 4 Pilar Serverless

| Pilar | Teknologi | Peran dalam Proyek |
| :--- | :--- | :--- |
| **1. Frontend & Full-Stack Framework** | **Next.js 16 (App Router)** | Rendering halaman e-commerce (SSR/RSC), API Routes/Server Actions, routing katalog produk, keranjang, dan dashboard admin. |
| **2. Database & Autentikasi** | **Supabase Cloud PostgreSQL** | Penyimpanan data relasional (produk, kategori, pesanan, item pesanan, pengguna), Row Level Security (RLS), serta autentikasi login & register. |
| **3. Media & Asset CDN** | **Cloudinary CDN** | Unggah, optimasi otomatis, dan distribusi cepat gambar produk sparepart komputer & banner toko. |
| **4. Hosting & Edge Network** | **Vercel Edge** | Deployment CI/CD otomatis, Serverless Functions, dan distribusi konten berkecepatan tinggi. |

---

## Fitur Utama

- **Katalog Produk Sparepart Komputer**: Pencarian, filter kategori (Processor, Motherboard, RAM, SSD, VGA, PSU, Casing, dll.), dan pengurutan harga.
- **Detail Produk Lengkap**: Menampilkan gambar produk resolusi tinggi, harga, stok real-time, dan spesifikasi teknis komponen.
- **Keranjang Belanja & Pembelian**: Tambah/ubah jumlah item di keranjang dan proses checkout pesanan.
- **Autentikasi Pengguna**: Registrasi dan login pelanggan maupun admin berbasis Supabase Auth.
- **Dashboard Admin Dinamis**: Pengelolaan CRUD produk, kategori, manajemen status pesanan, dan data pengguna langsung terhubung ke Supabase.

---

## Panduan Setup Lokal

### 1. Prasyarat
- Node.js versi **20.x** atau lebih baru
- npm / pnpm
- Akun **Supabase** dan **Cloudinary**

### 2. Clone Repositori & Instal Dependensi
```bash
git clone <url-repositori-anda>
cd toko-komputer-banyuwangi
npm install
```

### 3. Konfigurasi Variabel Lingkungan
Salin template `.env.example` menjadi `.env.local`:

```bash
# macOS / Linux / Git Bash
cp .env.example .env.local

# Windows PowerShell
Copy-Item .env.example .env.local
```

Buka `.env.local` dan lengkapi seluruh kredensial Supabase dan Cloudinary Anda.

> **Keamanan DevSecOps**: Jangan pernah meng-commit `.env` atau `.env.local` ke Git. Pastikan hanya `.env.example` (tanpa nilai rahasia) yang masuk ke repositori.

### 4. Jalankan Server Pengembangan
```bash
npm run dev
```

Akses aplikasi di [http://localhost:3000](http://localhost:3000).

---

## Aturan 4 Langkah Git Branch

Untuk menjaga kebersihan histori kode dan keamanan deployment pada repositori publik, ikuti alur kerja 4 langkah berikut:

1. **Buat Branch Fitur Baru dari `main`**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feat/nama-fitur
   ```
2. **Lakukan Perubahan & Commit Secara Terstruktur**
   ```bash
   git status
   git add .
   git commit -m "feat: deskripsi singkat perubahan"
   ```
3. **Push Branch ke Remote Repository**
   ```bash
   git push -u origin feat/nama-fitur
   ```
4. **Buat Pull Request (PR) & Review Sebelum Merge**
   - Buka Pull Request di GitHub dari `feat/nama-fitur` menuju `main`.
   - Pastikan tidak ada kredensial/secrets yang ikut ter-commit dan build Vercel Preview berhasil sebelum melakukan **Merge**.
