# CALORA — Panduan Setup Supabase

Panduan ini menjelaskan cara menyiapkan backend Supabase dari nol sampai aplikasi CALORA bisa login dan menyimpan data. Ikuti berurutan.

---

## 1. Prasyarat

- Node.js 20.19+ atau 22.12+ (disarankan Node.js 22).
- Akun [Supabase](https://supabase.com).
- Supabase CLI (opsional, disarankan) — `npm i -g supabase` atau `npx supabase`.
- Docker Desktop hanya diperlukan bila memakai Supabase lokal (`supabase start`). Untuk project cloud, Docker tidak wajib.

---

## 2. Buat project Supabase

1. Buka dashboard Supabase → **New project**.
2. Isi nama, password database, dan region terdekat (mis. Singapore).
3. Tunggu provisioning selesai.
4. Catat dari **Project Settings → API**:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`

> **Jangan pernah** memakai atau menyalin **service_role key** ke `.env` frontend. Key itu hanya untuk Edge Function dan script seed lokal.

---

## 3. Konfigurasi environment frontend

Salin `.env.example` menjadi `.env` di root project:

```bash
cp .env.example .env
```

Isi:

```env
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=ANON_PUBLIC_KEY
```

Aturan:

- Hanya variabel berprefix `VITE_` yang masuk ke browser.
- Jangan commit `.env` (sudah ada di `.dockerignore` dan sebaiknya di `.gitignore`).
- Restart `npm run dev` setelah mengubah `.env`.

Jika environment belum valid, aplikasi menampilkan halaman **`/setup`** dan tidak membuka data.

---

## 4. Terapkan migration

Pilih salah satu cara.

### Opsi A — Supabase CLI (disarankan)

```bash
npx supabase login
npx supabase link --project-ref PROJECT_REF
npx supabase db push
```

`db push` menjalankan seluruh file di `supabase/migrations/` sesuai urutan nama:

1. `20261125000100_calora_core.sql`
2. `20261125000200_calora_rls.sql`

### Opsi B — SQL Editor

Buka **SQL Editor** di dashboard, lalu jalankan isi file **secara berurutan**:

1. `supabase/migrations/20261125000100_calora_core.sql`
2. `supabase/migrations/20261125000200_calora_rls.sql`

Jangan menjalankan RLS lebih dulu: policy membutuhkan fungsi helper dari migration core.

### Verifikasi cepat

Jalankan di SQL Editor:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

Harus muncul: `activity_log`, `foods`, `hospital_plans`, `mbg_plan_items`, `mbg_plans`, `nutrition_targets`, `patients`, `profiles`, `recipe_items`, `recipes`.

```sql
select age_group, basis, calories, protein, source_name
from public.nutrition_targets
order by basis, age_group;
```

---

## 5. Isi data awal (seed)

Jalankan `supabase/seed.sql` lewat **SQL Editor**, atau dengan `psql` memakai connection string dari **Project Settings → Database**:

```bash
psql "$DATABASE_URL" -f supabase/seed.sql
```

Setelah seed:

- 8 target gizi (`simulasi` dan `resmi`),
- 18 bahan makanan,
- 4 resep + komposisi,
- 5 pasien demo,
- 3 rencana rumah sakit dan 4 rencana MBG demo.

Seed aman dijalankan ulang.

---

## 6. Buat akun demo / admin pertama

Signup mandiri **diblokir** di database. User hanya bisa dibuat dengan `app_metadata.role` yang valid, dan metadata itu hanya dapat diatur oleh service role (Edge Function atau script lokal).

### Cara termudah: script seed demo

1. Tambahkan service role key ke `.env` **hanya untuk script lokal** (tanpa prefix `VITE_`):

   ```env
   SUPABASE_SERVICE_ROLE_KEY=service_role_key_anda
   ```

2. Jalankan:

   ```bash
   npm run seed:demo
   ```

3. Script membuat/memperbarui tiga akun:

   | Role | Email | Password demo |
   |---|---|---|
   | admin | `admin@calora.demo` | `AdminCalora123!` |
   | hospital | `hospital@calora.demo` | `HospitalCalora123!` |
   | mbg | `mbg@calora.demo` | `MbgCalora123!` |

4. **Hapus kembali** baris `SUPABASE_SERVICE_ROLE_KEY` dari `.env` setelah selesai, lalu ganti password demo sebelum presentasi/deploy.

> Script membaca `.env` dan `.env.local`, memvalidasi URL, dan menolak service key yang sama dengan anon key. Key tidak pernah dikirim ke browser.

### Membuat admin tambahan

- Login sebagai admin → **Manajemen Pengguna** → buat akun (memerlukan Edge Function pada langkah 7), atau
- jalankan ulang `npm run seed:demo` (hanya untuk tiga akun demo).

Jangan membuat user langsung di `auth.users` lewat SQL. Trigger `handle_new_user()` akan menolak user tanpa `app_metadata.role`, dan insert manual ke skema `auth` tidak didukung.

---

## 7. Deploy Edge Function `admin-users`

Edge Function ini membuat, memperbarui, mereset password, dan menghapus akun auth. Service role key tersedia otomatis sebagai environment variable di server Supabase dan **tidak** masuk frontend.

```bash
npx supabase functions deploy admin-users
```

Fungsi memverifikasi pemanggil:

1. Bearer token valid (`auth.getUser()`),
2. profil pemanggil berrole `admin`,
3. `is_active = true`.

Baru setelah itu aksi dijalankan dengan service role.

Aksi yang didukung:

| `action` | Body | Efek |
|---|---|---|
| `create` | `email`, `password`, `full_name`, `role` | Membuat akun + profile |
| `update` | `user_id`, `full_name`, `role`, `is_active` | Memperbarui role/nama/status |
| `reset-password` | `user_id`, `password` | Mengganti password |
| `delete` | `user_id` | Menghapus akun (tidak bisa diri sendiri) |

Environment yang dipakai otomatis: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Jangan menambahkan key ini ke `.env` frontend.

Jika halaman **Manajemen Pengguna** menampilkan error 404/500, periksa:

```bash
npx supabase functions list
npx supabase functions logs admin-users
```

---

## 8. Amankan autentikasi

Lakukan di **Authentication → Providers / Settings**:

1. **Email provider** → matikan **Allow new users to sign up**.
   - Ini mencegah pendaftaran publik.
   - Trigger database juga menolak signup tanpa role valid, jadi ada dua lapis perlindungan.
2. Biarkan **email confirmation** sesuai kebutuhan. Akun buatan admin/seed sudah dikonfirmasi otomatis.
3. Atur **Site URL** dan **Redirect URLs** ke domain aplikasi (mis. `http://localhost:5173` dan domain produksi).
4. Jangan mengaktifkan provider publik yang tidak dipakai.
5. Untuk produksi, pertimbangkan:
   - password policy minimal 12 karakter,
   - rate limit login,
   - backup database berkala,
   - rotasi key bila pernah bocor.

---

## 9. Jalankan aplikasi

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`, login dengan akun demo, lalu pastikan:

- Dashboard menampilkan statistik dari database (bukan data contoh browser).
- Data bertahan setelah refresh dan setelah login dari browser lain.
- Role `hospital` tidak melihat menu Foods/Recipes/Users/Monitoring.
- Role `mbg` tidak dapat membuka `/hospital`.
- Logout mengembalikan ke landing/login.

---

## 10. Checklist verifikasi backend

| No | Uji | Hasil yang diharapkan |
|---|---|---|
| 1 | Login admin | Masuk ke `/dashboard`, sidebar lengkap |
| 2 | Login hospital | Menu Hospital + Reports; tidak ada Foods/Recipes/Users |
| 3 | Login mbg | Menu MBG + Reports; tidak ada Hospital/Foods/Recipes/Users |
| 4 | Buka `/users` sebagai hospital | Dialihkan ke `/unauthorized` |
| 5 | Tambah bahan sebagai admin | Muncul di katalog dan Dashboard |
| 6 | Tambah bahan sebagai hospital lewat API | Ditolak RLS (`new row violates row-level security policy`) |
| 7 | Simpan resep | Resep + komposisi tersimpan atomik |
| 8 | Simpan rencana pasien | Upsert per `(patient, tanggal, waktu makan)` |
| 9 | Simpan rencana MBG | Header + item tersimpan; muncul di Reports |
| 10 | Export PDF/CSV | Isi sama dengan data yang tampil |
| 11 | Nonaktifkan user di Manajemen Pengguna | User tidak bisa login / sesi berakhir |
| 12 | Signup publik via API | Ditolak trigger (`Pendaftaran mandiri dinonaktifkan`) |

---

## 11. Deployment produksi

### Frontend statis

Build dengan environment produksi:

```bash
npm run build
```

Hasil ada di `dist/`. Variabel `VITE_*` **dibekukan saat build**, jadi build ulang jika URL/key berubah.

### Docker

```bash
docker build \
  --build-arg VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=ANON_PUBLIC_KEY \
  -t USERNAME/calora:uas .

docker run --rm -p 8080:80 USERNAME/calora:uas
```

Buka `http://localhost:8080`. Nginx sudah menangani fallback SPA (`try_files ... /index.html`).

> Build Docker belum diverifikasi di lingkungan pengembangan ini karena Docker daemon tidak tersedia. Lihat [`TESTING.md`](./TESTING.md).

### Nginx / hosting SPA

Pastikan semua route diarahkan ke `index.html` agar `/dashboard`, `/reports`, dll. tidak 404 saat refresh.

---

## 12. Troubleshooting

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| Halaman `/setup` muncul | `.env` kosong/placeholder | Isi URL + anon key valid, restart dev server |
| `Supabase belum dikonfigurasi` | `supabase` client `null` | Perbaiki environment |
| Login gagal “Invalid login credentials” | Akun belum dibuat / password salah | Jalankan `npm run seed:demo`, cek password |
| Login berhasil tapi “Profil tidak ditemukan” | Trigger belum jalan / seed user gagal | Terapkan migration core, buat ulang akun |
| `new row violates row-level security policy` | Role tidak sesuai | Cek `profiles.role` dan `is_active` |
| Data kosong setelah login | Seed belum dijalankan | Jalankan `supabase/seed.sql` |
| Manajemen Pengguna error | Edge Function belum deploy | `npx supabase functions deploy admin-users` |
| Export PDF kosong | Browser memblokir popup/download | Izinkan download, coba browser lain |
| Signup ditolak | Memang disengaja | Buat akun lewat admin/seed |

---

## 13. Referensi

- [`DATABASE.md`](./DATABASE.md) — skema, relasi, RLS, RPC.
- [`TESTING.md`](./TESTING.md) — pengujian otomatis dan manual.
- [`AUDIT.md`](./AUDIT.md) — audit kondisi awal project.
- [Supabase Docs](https://supabase.com/docs)
- [Permenkes RI No. 28 Tahun 2019 tentang AKG](https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-tahun-2019)
