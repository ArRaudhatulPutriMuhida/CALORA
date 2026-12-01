# CALORA — Dokumentasi Pengujian

Dokumen ini mencatat pengujian yang **sudah dijalankan**, langkah pengujian manual, serta hal yang **belum dapat diverifikasi** di lingkungan pengembangan ini.

Tanggal pengujian terakhir: **25 November 2026**.

---

## 1. Ringkasan status

| Jenis pengujian | Status | Catatan |
|---|---|---|
| Unit test logika rekomendasi, laporan, CSV | ✅ Lulus 16/16 | `npm run test:unit` |
| Production build (Vite) | ✅ Lulus | Ada peringatan ukuran chunk, bukan error |
| Audit kelas CSS vs JSX | ✅ Lulus | Tidak ada kelas hilang |
| Integration test Supabase (DB, auth, RLS, RPC, Edge Function) | ⛔ Belum dijalankan | Tidak ada kredensial project Supabase |
| Docker build & run | ⛔ Belum dijalankan | Docker daemon tidak tersedia |
| Uji browser end-to-end otomatis | ⛔ Belum ada | Tidak memakai Playwright/Cypress |

> Klaim di dokumen ini hanya untuk pengujian yang benar-benar dijalankan. Jangan menganggap integration test Supabase sudah lulus sebelum dijalankan pada project nyata.

---

## 2. Unit test otomatis

### 2.1 Perintah

```bash
npm run test:unit
```

Setara dengan:

```bash
node --test
```

Node test runner akan menemukan `tests/*.test.js` tanpa dependensi tambahan.

### 2.2 Cakupan

**`tests/nutrition.test.js` — 8 test**

1. `sum` menghitung total nutrisi dan harga sesuai kuantitas.
2. `getRecipeNutrition` membagi total resep dengan jumlah porsi.
3. `compareNutrition` memakai toleransi 85–115%.
4. `combineTotals` menjumlahkan beberapa objek tanpa mutasi.
5. Rekomendasi mengembalikan kandidat terurut dan alasan rule-based.
6. Rekomendasi menandai kondisi over budget tanpa solusi.
7. Rekomendasi menandai data tidak cukup.
8. Rekomendasi memakai resep sebagai kombinasi menu.

**`tests/reports.test.js` — 5 test**

1. `filterByPeriod` memfilter berdasarkan tanggal ISO inklusif.
2. `latestPlansByPatient` mengambil rencana terbaru per pasien.
3. `buildHospitalReport` mengagregasi rencana dan status distribusi.
4. `buildMbgReport` membandingkan capaian dengan target dan anggaran.
5. `buildMonitoringData` membentuk timeline, penggunaan, dan total biaya.

**`tests/csv.test.js` — 3 test**

1. `csvEscape` mengutip nilai yang mengandung pemisah atau kutip.
2. `toCsv` membuat header dan baris dengan pemisah titik koma.
3. `safeFilename` membersihkan nama file berbahaya.

### 2.3 Hasil

```text
ℹ tests 16
ℹ pass 16
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

---

## 3. Production build

### 3.1 Perintah

```bash
npm run build
```

### 3.2 Hasil

- Vite 6.4.4 berhasil mentransformasi 2545 modul.
- Aset keluaran dibuat di `dist/`.
- Satu peringatan: chunk utama `index-*.js` berukuran ±1,06 MB (gzip ±297 kB).
- Peringatan ini **bukan kegagalan build**. Rekomendasi opsional: pecah chunk (manual chunks) atau lazy-load halaman berat seperti PDF/export.

---

## 4. Pengujian manual yang harus dijalankan pada Supabase nyata

Gunakan checklist ini setelah mengikuti [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md).

### 4.1 Autentikasi dan sesi

| No | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|
| A1 | Buka `/` tanpa login | Landing publik tampil, kalkulator contoh berlabel simulasi | ☐ |
| A2 | Buka `/dashboard` tanpa login | Dialihkan ke `/login` | ☐ |
| A3 | Login `admin@calora.demo` | Masuk dashboard, sidebar lengkap | ☐ |
| A4 | Refresh halaman setelah login | Sesi bertahan | ☐ |
| A5 | Logout | Kembali ke landing/login, sesi terhapus | ☐ |
| A6 | Login password salah | Pesan error jelas, tidak bocor detail internal | ☐ |
| A7 | Login akun `is_active = false` | Ditolak dan sesi tidak terbentuk | ☐ |
| A8 | Buka `/setup` saat env valid | Menampilkan status konfigurasi terdeteksi | ☐ |

### 4.2 Otorisasi role

| No | Login sebagai | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| B1 | hospital | Lihat sidebar | Ada Dashboard, Hospital, Reports; tidak ada Foods/Recipes/MBG/Users/Monitoring | ☐ |
| B2 | hospital | Buka `/foods` | Dialihkan ke `/unauthorized` | ☐ |
| B3 | mbg | Lihat sidebar | Ada Dashboard, MBG, Reports; tidak ada Hospital/Foods/Recipes/Users/Monitoring | ☐ |
| B4 | mbg | Buka `/hospital` | Dialihkan ke `/unauthorized` | ☐ |
| B5 | mbg | Buka `/users` | Dialihkan ke `/unauthorized` | ☐ |
| B6 | admin | Buka semua menu | Semua halaman dapat dibuka | ☐ |

### 4.3 CRUD bahan dan resep (admin)

| No | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|
| C1 | Tambah bahan valid | Muncul di katalog, Dashboard, dan pilihan resep | ☐ |
| C2 | Tambah bahan dengan nama kosong / harga negatif | Validasi menolak, tidak ada data tersimpan | ☐ |
| C3 | Edit harga bahan yang dipakai resep | Nilai resep dan rekomendasi ikut berubah | ☐ |
| C4 | Hapus bahan yang dipakai resep | Ditolak dengan pesan yang jelas (`restrict`) | ☐ |
| C5 | Buat resep + beberapa bahan | Resep dan komposisi tersimpan atomik | ☐ |
| C6 | Tambah bahan yang sama dua kali di satu resep | Tidak membuat baris duplikat; qty diperbarui | ☐ |
| C7 | Simpan resep tanpa bahan | Ditolak oleh validasi/RPC | ☐ |
| C8 | Refresh setelah simpan resep | Data tetap ada (berasal dari database) | ☐ |

### 4.4 Modul rumah sakit

| No | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|
| D1 | Tambah pasien valid | Pasien muncul dengan kode `P-XXX` | ☐ |
| D2 | Tambah pasien usia 0 / 131 | Ditolak | ☐ |
| D3 | Edit nama, kamar, diet, status pasien | Perubahan tersimpan dan tampil | ☐ |
| D4 | Hapus pasien | Pasien hilang; rencana terkait ikut terhapus (`cascade`) | ☐ |
| D5 | Simpan rencana menu pasien | Rencana tampil pada tanggal dan slot yang dipilih | ☐ |
| D6 | Simpan ulang pasien + tanggal + slot yang sama | Data lama diperbarui, bukan duplikat | ☐ |
| D7 | Tandai distribusi | Status berubah menjadi terdistribusi + waktu distribusi | ☐ |
| D8 | Filter kategori diet | Daftar pasien/rencana terfilter benar | ☐ |

### 4.5 MBG dan rekomendasi

| No | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|
| E1 | Pilih PAUD/SD/SMP/SMA | Target dan sumber target berubah sesuai kelompok | ☐ |
| E2 | Ganti basis `simulasi` ↔ `resmi` | Angka target berubah dan label sumber ikut berubah | ☐ |
| E3 | Isi anggaran rendah | Muncul status `over_budget` beserta kekurangan anggaran | ☐ |
| E4 | Hapus semua bahan tersedia (di DB uji) | Muncul status `insufficient_data`, bukan crash | ☐ |
| E5 | Jalankan rekomendasi | Kandidat terurut dengan skor, alasan, dan perbandingan target | ☐ |
| E6 | Pilih kandidat berbasis resep | Menu menampilkan resep + pelengkap dan total gizi | ☐ |
| E7 | Simpan rencana MBG | Header + item tersimpan; muncul di Reports | ☐ |
| E8 | Buka detail alasan rekomendasi | Dijelaskan bahwa ini rule-based, bukan AI generatif | ☐ |
| E9 | Cek target `resmi` | Menampilkan Permenkes 28/2019 + catatan asumsi 30% AKG | ☐ |

### 4.6 Laporan, export, dan monitoring

| No | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|
| F1 | Pilih periode laporan | Angka dan tabel mengikuti periode | ☐ |
| F2 | Filter tanggal awal > akhir | Validasi menolak atau tidak menampilkan data | ☐ |
| F3 | Export CSV | File terunduh; isi dan jumlah baris sama dengan tabel | ☐ |
| F4 | Buka CSV di spreadsheet | Pemisah titik koma terbaca, karakter khusus aman | ☐ |
| F5 | Export PDF | PDF terunduh; judul, periode, tabel, dan total sesuai tampilan | ☐ |
| F6 | Filter role hospital | Laporan hanya memuat data rumah sakit | ☐ |
| F7 | Filter role mbg | Laporan hanya memuat data MBG | ☐ |
| F8 | Admin monitoring | Grafik timeline, penggunaan bahan/resep, dan biaya terisi | ☐ |
| F9 | Rentang periode panjang (mis. 180 hari) | Timeline tetap terbentuk tanpa error | ☐ |
| F10 | Data kosong pada periode | Empty state tampil, export tidak crash | ☐ |

### 4.7 Manajemen pengguna (admin)

| No | Langkah | Hasil yang diharapkan | Status |
|---|---|---|---|
| G1 | Buat user baru lewat UI | Akun auth + profile dibuat dengan role benar | ☐ |
| G2 | Ubah role user | Menu dan akses user berubah setelah login ulang | ☐ |
| G3 | Nonaktifkan user | User tidak bisa login; sesi aktif berakhir | ☐ |
| G4 | Reset password | Password baru dapat dipakai login | ☐ |
| G5 | Hapus user | Akun auth dan profile terhapus | ☐ |
| G6 | Coba hapus akun sendiri | Ditolak | ☐ |
| G7 | Panggil Edge Function sebagai non-admin | Ditolak 403 | ☐ |

---

## 5. Verifikasi RLS langsung di SQL Editor

Jalankan setelah login pada project nyata. Contoh untuk memastikan role `mbg` tidak dapat menulis bahan.

### 5.1 Cek role user

```sql
select id, email, role, is_active
from public.profiles
order by created_at;
```

### 5.2 Simulasi user dengan JWT

Di SQL Editor, `auth.uid()` mengikuti sesi dashboard. Untuk menguji role tertentu, gunakan `set role authenticated` dan set klaim, atau lebih aman uji lewat aplikasi/PostgREST dengan token user tersebut.

Contoh pemeriksaan policy:

```sql
select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

### 5.3 Uji melalui REST API

```bash
# Ganti dengan token akses user mbg
curl -X POST "https://PROJECT_REF.supabase.co/rest/v1/foods" \
  -H "apikey: ANON_KEY" \
  -H "Authorization: Bearer USER_MBG_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Uji RLS","category":"Lainnya","calories":1,"protein":1,"carbs":1,"fat":1,"price":1}'
```

Hasil yang diharapkan: HTTP 403 dengan pesan `new row violates row-level security policy for table "foods"`.

### 5.4 Uji signup mandiri

```bash
curl -X POST "https://PROJECT_REF.supabase.co/auth/v1/signup" \
  -H "apikey: ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"penyusup@example.com","password":"Password123!"}'
```

Hasil yang diharapkan: gagal, dengan pesan `Pendaftaran mandiri dinonaktifkan...` (atau signup ditolak karena opsi signup dimatikan).

---

## 6. Pengujian Docker

### 6.1 Build

```bash
docker build \
  --build-arg VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=ANON_KEY \
  -t calora:test .
```

### 6.2 Run

```bash
docker run --rm -p 8080:80 calora:test
```

### 6.3 Checklist

| No | Uji | Hasil yang diharapkan | Status |
|---|---|---|---|
| H1 | Build image | Selesai tanpa error | ⛔ belum |
| H2 | Buka `http://localhost:8080` | Landing tampil | ⛔ belum |
| H3 | Refresh `/dashboard` | Tidak 404 (fallback Nginx) | ⛔ belum |
| H4 | Login di container | Berhasil, anon key tertanam saat build | ⛔ belum |
| H5 | Cek bundle tidak memuat service role | Hanya anon key | ⛔ belum |

Docker daemon tidak tersedia di lingkungan pengembangan ini, sehingga pengujian ini belum dijalankan.

---

## 7. Pengujian yang belum tercakup

- Integration test otomatis terhadap Supabase (mis. pgTAP, Supabase local).
- End-to-end browser otomatis (Playwright/Cypress).
- Uji beban dan performa query pada data besar.
- Uji aksesibilitas otomatis (axe).
- Uji lintas browser dan perangkat fisik.
- Uji email transaksional/konfirmasi email.
- Uji backup/restore dan migrasi produksi.

---

## 8. Cara melaporkan hasil

Saat menjalankan pengujian manual, catat:

1. Tanggal dan environment (URL project, browser, OS).
2. Akun/role yang dipakai.
3. Langkah reproduksi.
4. Hasil aktual vs harapan.
5. Screenshot atau pesan error (tanpa menampilkan token/key).

Jangan menandai item checklist sebagai lulus tanpa bukti eksekusi.
