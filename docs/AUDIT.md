# CALORA — Audit Kondisi Project (Tahap 1)

Tanggal audit: 25 November 2026

> **Catatan historis:** dokumen ini mencatat kondisi **sebelum** pengembangan backend. Temuan seperti “semua data di localStorage” dan “tidak ada autentikasi” sudah tidak berlaku. Untuk kondisi terkini, lihat [`../README.md`](../README.md) dan [`DATABASE.md`](./DATABASE.md).

## 1. Ringkasan project

CALORA saat ini adalah frontend MVP **React 19 + Vite 6** dengan state global di `App.jsx`
dan persistensi seluruh data melalui `localStorage`.

| Aspek | Kondisi sebelum pengembangan |
|---|---|
| Backend | Tidak ada |
| Database | Tidak ada (data di browser) |
| Autentikasi | Tidak ada |
| Otorisasi | Tidak ada |
| Data awal | File statis di `src/data/` |
| Export laporan | Tidak ada |
| Monitoring | Hanya grafik ringkas di Dashboard |
| Docker | Multi-stage build Node 22 → Nginx, sudah ada |
| Git | Folder ini **bukan repository git** (tidak ada `.git`) |

## 2. Struktur yang diaudit

```
src/
├── App.jsx                  routing + seluruh state global (localStorage)
├── main.jsx                 BrowserRouter
├── style.css                tema "Inside Out" CALORA
├── components/              Card, Heading, Sidebar, Stat, Tag
├── pages/                   Landing, Dashboard, Hospital, MBG, Recipes, Foods
├── hooks/useLocalStorage.js persistensi browser
├── utils/format.js          format rupiah
├── utils/nutrition.js       sum, getRecipeNutrition, generateMealRecommendation
└── data/                    foods, recipes, patients, nutrition (fiktif)
```

## 3. Fitur MVP yang sudah berjalan

1. **Landing Page** — hero, kalkulator gizi cepat, kartu modul.
2. **Dashboard** — 5 kartu statistik, grafik diet/bahan (Recharts), akses cepat,
   aktivitas perencanaan dari data lokal.
3. **Hospital Nutrition** — daftar pasien, pencarian, filter diet, tambah/hapus pasien,
   rencana menu pasien, status distribusi (localStorage terpisah).
4. **Food Management** — tabel bahan, cari/filter, tambah/edit/hapus, reset data.
5. **Recipe Management** — grid resep, komposisi bahan, kalkulasi nutrisi & harga,
   tambah/edit/hapus, reset data.
6. **MBG Planner** — target per jenjang, pemilihan bahan/resep, ringkasan nutrisi,
   budget, simpan/hapus rencana, Smart Meal Recommendation sederhana.
7. **Smart Recommendation (lama)** — hanya 4 komponen (karbo/protein/sayur/buah),
   memilih selisih kalori terkecil, maksimal 2–3 item per kategori, tanpa peringkat,
   tanpa penjelasan rinci, tanpa penanganan "tidak ada solusi".
8. **Docker/Nginx** — SPA fallback sudah benar.

## 4. Temuan masalah utama

### 4.1 Data & backend
- Semua modul bergantung pada `localStorage`; data tidak dapat dipakai lintas perangkat.
- `Hospital.jsx` masih memakai `useLocalStorage('calora-distribution')` secara terpisah
  sehingga status distribusi tidak ikut tersimpan di rencana.
- Data awal berupa angka tanpa sumber/referensi dan tanpa status validasi.
- Relasi bahan–resep hanya berupa array `foodId`; tidak ada integritas referensial.

### 4.2 Keamanan & akses
- Tidak ada login, session, protected route, maupun role.
- Semua orang dapat membuka semua URL.
- Tidak ada pembatasan operasi tulis.

### 4.3 Rekomendasi
- Hanya mempertimbangkan kalori; protein, karbohidrat, lemak, dan anggaran tidak dinilai.
- Tidak mempertimbangkan resep sebagai bagian kombinasi.
- Tidak ada peringkat, alasan terperinci, atau kondisi gagal.
- Disebut "Smart" tetapi tidak ada penjelasan bahwa ini rule-based, bukan AI generatif.

### 4.4 Laporan
- Belum ada halaman laporan, filter periode, agregasi biaya, export CSV/PDF.
- Dashboard hanya membaca data yang kebetulan ada di browser.

### 4.5 Kualitas UI
- Beberapa tombol reset berpotensi menghapus data tanpa jejak.
- Belum ada loading/error/empty state terpusat.
- Notifikasi hanya sukses; belum ada notifikasi gagal.

## 5. Batasan audit

- Project **tidak memiliki repository git**, sehingga tidak ada branch/status yang dapat
  diperiksa. Tidak ada commit/push yang dilakukan.
- Tidak ada kredensial Supabase pada environment saat audit. Implementasi backend
  disiapkan lengkap, tetapi pengujian terhadap instance Supabase harus dijalankan
  setelah project Supabase dan `.env` tersedia (lihat `docs/SUPABASE_SETUP.md`).

## 6. Rencana pengembangan yang diterapkan

| Tahap | Fokus | Artefak |
|---|---|---|
| 2 | Database & Supabase | `supabase/migrations`, `supabase/seed.sql`, `src/services`, `src/context/DataContext.jsx` |
| 3 | Auth & RBAC | `AuthContext`, `ProtectedRoute`, `RoleGuard`, RLS, halaman Login/Users |
| 4 | Smart Recommendation | `utils/nutrition.js` (rule-based ranking), target simulasi vs resmi |
| 5 | Reporting & Monitoring | `pages/Reports.jsx`, `pages/Monitoring.jsx`, `utils/reports.js`, export CSV/PDF |
| 6 | Integrasi & pengujian | unit test, build production, Docker, dokumentasi |

Fitur MVP dipertahankan: Landing, Dashboard, Hospital, Foods, Recipes, MBG,
Smart Recommendation, serta alur Food → Recipe → MBG → Recommendation → Report.
