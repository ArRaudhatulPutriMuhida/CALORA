# CALORA — Smart Nutrition Management

CALORA adalah aplikasi manajemen gizi terpadu untuk **perencanaan menu klinis rumah sakit** dan **program Makan Bergizi Gratis (MBG) sekolah**. Aplikasi menyediakan katalog bahan, komposisi resep, target gizi per kelompok usia, rekomendasi menu berbasis aturan, laporan, monitoring, serta export PDF/CSV.

Dibangun dengan **React 19 + Vite 6 + JavaScript**, **Supabase (PostgreSQL + Auth + Edge Functions)**, React Router, Lucide React, Recharts, dan CSS. Tetap mempertahankan identitas visual CALORA serta arsitektur modular dari MVP sebelumnya — tanpa migrasi framework.

---

## 1. Fitur

### Publik
- **Landing page** dengan kalkulator contoh yang diberi label **simulasi**.
- Login admin/hospital/mbg; signup publik dinonaktifkan.

### Dashboard
- Statistik pasien, bahan, resep, dan rencana MBG dari database.
- Grafik sebaran diet pasien dan aktivitas terbaru sesuai role.

### Hospital Nutrition (`admin`, `hospital`)
- Tambah, edit, hapus pasien (kode otomatis, validasi usia/kamar/diet).
- Klasifikasi diet: Diabetes Melitus, Rendah Garam, Pascaoperasi, Diet Umum.
- Rencana menu per pasien, tanggal, dan waktu makan (Pagi/Siang/Malam).
- Upsert otomatis agar tidak ada duplikasi jadwal.
- Penandaan distribusi dan riwayat rencana.

### MBG Planner (`admin`, `mbg`)
- Target gizi PAUD/SD/SMP/SMA dengan basis **simulasi** dan **resmi** yang terpisah.
- Anggaran per porsi dan perbandingan biaya aktual.
- Pemilihan bahan dan resep sebagai kombinasi menu.
- **Smart Meal Recommendation** rule-based: peringkat, skor, alasan, perbandingan target, dan penanganan tanpa solusi.

### Food & Recipe (`admin`)
- CRUD bahan dengan validasi gizi/harga, sumber, dan status verifikasi.
- CRUD resep + komposisi bahan; nilai gizi dan harga dihitung otomatis per porsi.
- Penyimpanan resep atomik melalui RPC.

### Laporan (`admin`, `hospital`, `mbg`)
- Ringkasan rumah sakit: jumlah rencana, distribusi, biaya, sebaran diet.
- Ringkasan MBG: capaian gizi vs target, status anggaran, rekap kelompok usia.
- Filter periode; export **CSV** dan **PDF** dengan isi yang sama seperti tampilan.

### Monitoring (`admin`)
- Timeline rencana rumah sakit vs MBG.
- Penggunaan bahan dan resep.
- Total biaya, aktivitas, dan distribusi kelompok usia.

### Manajemen Pengguna (`admin`)
- Buat, ubah role, nonaktifkan, reset password, dan hapus akun.
- Dilakukan lewat Edge Function `admin-users`; service role tidak pernah menyentuh browser.

---

## 2. Role dan hak akses

| Modul | admin | hospital | mbg |
|---|---|---|---|
| Dashboard | ✅ | ✅ | ✅ |
| Hospital Nutrition | ✅ | ✅ | — |
| MBG Planner | ✅ | — | ✅ |
| Food Management | ✅ | — | — |
| Recipe Management | ✅ | — | — |
| Laporan & Export | ✅ | ✅ (data RS) | ✅ (data MBG) |
| Monitoring | ✅ | — | — |
| Manajemen Pengguna | ✅ | — | — |

Hak akses ditegakkan **dua lapis**:

1. **Frontend** — `ProtectedRoute`, `RoleGuard`, dan sidebar sesuai role.
2. **Database** — RLS membaca `profiles.role`; user nonaktif kehilangan seluruh akses data.

Role tidak dibaca dari `user_metadata` karena metadata itu dapat diubah user. Role diambil dari `profiles` melalui fungsi `SECURITY DEFINER`.

---

## 3. Tech stack

| Lapisan | Teknologi |
|---|---|
| UI | React 19, React Router 7, Lucide React, Recharts |
| Build | Vite 6 |
| Styling | CSS modular (`src/style.css`, `src/styles/app-v2.css`) |
| Backend | Supabase PostgreSQL 15+, Supabase Auth |
| Server function | Supabase Edge Function (Deno) `admin-users` |
| Export | jsPDF + jsPDF AutoTable, CSV generator internal |
| Deployment | Docker multi-stage → Nginx |
| Test | Node.js built-in test runner (`node --test`) |

---

## 4. Arsitektur frontend

```text
src/
├── App.jsx                  # provider, routing, role guard
├── main.jsx                 # BrowserRouter
├── components/              # AppShell, Sidebar, Card, Heading, Stat, Tag,
│                            # ProtectedRoute, RoleGuard, PageState
├── context/
│   ├── AuthContext.jsx      # sesi Supabase, profil, login/logout
│   ├── DataContext.jsx      # data terpusat + aksi CRUD
│   └── ToastContext.jsx     # notifikasi
├── lib/
│   ├── supabaseClient.js    # client anon key + validasi env
│   ├── mappers.js           # snake_case DB ↔ camelCase UI
│   └── errors.js            # pesan error ramah pengguna
├── services/                # foods, recipes, patients, hospitalPlans,
│                            # mbgPlans, targets, profile, activity
├── pages/                   # Landing, Login, Setup, Dashboard, Hospital,
│                            # MBG, Foods, Recipes, Reports, Monitoring,
│                            # Users, Unauthorized
├── utils/
│   ├── nutrition.js         # hitung gizi + rekomendasi rule-based
│   ├── reports.js           # agregasi & filter laporan
│   ├── csv.js, pdf.js       # export
│   └── format.js            # rupiah, tanggal, label
├── data/                    # konstanta + data contoh landing
├── hooks/useLocalStorage.js # hook preferensi UI (opsional)
└── styles/app-v2.css        # styling tambahan v2
```

Pola yang dipakai:

- **Context + service layer**: komponen tidak memanggil Supabase langsung.
- **Mapper**: memisahkan nama kolom database dari model UI.
- **Mutation → reload**: setiap CRUD memuat ulang data agar konsisten.
- **PageState**: loading, error, dan empty state seragam.
- **Role guard**: route dan navigasi mengikuti role.

`localStorage` hanya digunakan untuk sesi auth Supabase dan preferensi UI. Data operasional pasien, bahan, resep, dan rencana **selalu berasal dari database**; kalkulator publik di landing memakai data contoh yang diberi label simulasi.

---

## 5. Alur data utama

```text
Food → Recipe → MBG Planner → Recommendation → Save Plan → Reports → Export
                                  ↑
                         Nutrition Targets
```

1. Admin mengisi bahan (`foods`), lalu menyusun resep (`recipes` + `recipe_items`).
2. Pengguna MBG memilih kelompok usia, basis target, anggaran, dan menjalankan rekomendasi.
3. Rekomendasi menilai kombinasi bahan/resep terhadap energi, protein, karbohidrat, lemak, dan anggaran.
4. Rencana terpilih disimpan atomik (`mbg_plans` + `mbg_plan_items`).
5. Reports mengagregasi data per periode; PDF/CSV memakai data yang sama.
6. Hospital memiliki alur paralel: pasien → rencana menu → distribusi → laporan.

---

## 6. Metode rekomendasi (rule-based)

**Bukan AI generatif.** Tidak ada panggilan model bahasa. Semua keputusan berasal dari aturan dan perhitungan deterministik di `src/utils/nutrition.js`.

1. Membentuk kandidat dari:
   - kombinasi bahan: karbohidrat + protein + sayur (opsional) + buah (opsional),
   - resep jadi + pelengkap.
2. Menghitung total energi, protein, karbohidrat, lemak, dan harga.
3. Memberi skor:
   - **65% kesesuaian gizi** (deviasi berbobot: energi 35%, protein 25%, karbohidrat 20%, lemak 20%),
   - **35% kesesuaian anggaran**,
   - **bonus 2%** untuk bahan terverifikasi.
4. Toleransi gizi: **85–115%** dari target.
5. Mengurutkan kandidat dan memberi alasan berbahasa Indonesia.
6. Mengembalikan status:
   - `optimal` — ada kandidat dalam anggaran dan seluruh gizi dalam toleransi,
   - `partial` — dalam anggaran, tetapi sebagian gizi di luar toleransi,
   - `over_budget` — tidak ada kandidat dalam anggaran, disertai opsi termurah dan kekurangan biaya,
   - `insufficient_data` — target/bahan/resep tidak cukup.

### Target simulasi vs resmi

| Basis | Sumber | Penggunaan |
|---|---|---|
| `simulasi` | Simulasi internal CALORA | Demo, pengujian, bukan acuan klinis |
| `resmi` | Permenkes RI No. 28 Tahun 2019 (AKG) | Referensi resmi yang diturunkan ke target per porsi |

Target `resmi` memakai asumsi eksplisit yang ditampilkan di UI:

- 1 porsi = 30% AKG harian,
- 60% energi dari karbohidrat, 25% dari lemak,
- protein = 30% AKG protein harian,
- SMP/SMA memakai rata-rata laki-laki/perempuan.

Angka ini adalah **turunan perencanaan CALORA**, bukan kutipan “target resmi per porsi”. Data bahan seed juga berstatus `simulasi` sampai diverifikasi ahli gizi.

---

## 7. Menjalankan lokal

### Prasyarat

- Node.js 20.19+ atau 22.12+ (disarankan 22).
- Project Supabase yang sudah dimigrasi.

### Langkah

```bash
npm install
cp .env.example .env
```

Isi `.env`:

```env
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=ANON_PUBLIC_KEY
```

> Jangan pernah menaruh **service_role key** di `.env` frontend. Key itu hanya untuk Edge Function dan script seed lokal (`SUPABASE_SERVICE_ROLE_KEY`, tanpa prefix `VITE_`).

```bash
npm run dev
```

Buka `http://localhost:5173`.

Build produksi:

```bash
npm run build
npm run preview
```

Panduan backend lengkap: **[`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md)**.

### Akun demo

Dibuat dengan `npm run seed:demo` setelah migration + seed SQL:

| Role | Email | Password |
|---|---|---|
| admin | `admin@calora.demo` | `AdminCalora123!` |
| hospital | `hospital@calora.demo` | `HospitalCalora123!` |
| mbg | `mbg@calora.demo` | `MbgCalora123!` |

Ganti password demo sebelum presentasi atau deploy.

---

## 8. Script

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Dev server Vite |
| `npm run build` | Build produksi ke `dist/` |
| `npm run preview` | Preview hasil build |
| `npm run test:unit` | Unit test (`node --test`) |
| `npm run seed:demo` | Membuat akun demo (butuh service role di `.env`, lokal saja) |

---

## 9. Database dan migrasi

| File | Isi |
|---|---|
| `supabase/migrations/20261125000100_calora_core.sql` | Enum, tabel, trigger, helper role, RPC |
| `supabase/migrations/20261125000200_calora_rls.sql` | RLS, grant, policy |
| `supabase/seed.sql` | Target gizi, bahan, resep, pasien, rencana demo |
| `supabase/functions/admin-users/index.ts` | Edge Function pengelolaan akun |

Tabel utama: `profiles`, `foods`, `recipes`, `recipe_items`, `patients`, `hospital_plans`, `mbg_plans`, `mbg_plan_items`, `nutrition_targets`, `activity_log`.

Detail skema, relasi, RLS, dan RPC: **[`docs/DATABASE.md`](docs/DATABASE.md)**.

---

## 10. Docker

```bash
docker build \
  --build-arg VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=ANON_PUBLIC_KEY \
  -t USERNAME/calora:uas .

docker run --rm -p 8080:80 USERNAME/calora:uas
```

Buka `http://localhost:8080`. Nginx menangani fallback SPA.

Catatan: environment Vite dibekukan saat build, jadi build ulang bila URL/key berubah. Build Docker **belum diverifikasi** di lingkungan pengembangan ini karena Docker daemon tidak tersedia.

---

## 11. Pengujian

```bash
npm run test:unit
npm run build
```

Status terakhir (25 November 2026):

- Unit test: **16/16 lulus** (nutrisi/rekomendasi, laporan, CSV).
- Build Vite: **lulus**; ada peringatan ukuran chunk utama (±1,06 MB), bukan error.
- Integration test Supabase, RLS, Edge Function, dan Docker: **belum dijalankan** karena kredensial project dan Docker daemon belum tersedia.

Checklist manual lengkap dan batasan pengujian: **[`docs/TESTING.md`](docs/TESTING.md)**.

---

## 12. Keamanan dan batasan

- Frontend hanya memakai **anon key**; RLS membatasi data per role.
- Signup mandiri ditolak trigger database dan sebaiknya juga dimatikan di dashboard Supabase.
- Akun auth hanya dibuat lewat Edge Function/script dengan service role di server.
- `.env` tidak boleh di-commit; `.env.example` tidak memuat key nyata.
- Data pasien seed bersifat fiktif.
- Angka gizi seed berstatus **simulasi** dan perlu verifikasi ahli gizi.
- Target `resmi` adalah turunan perencanaan dengan asumsi 30% AKG, bukan angka resmi per waktu makan.
- Belum ada audit trigger untuk perubahan data langsung di SQL Editor.
- Belum ada pengujian beban, E2E otomatis, atau aksesibilitas otomatis.

---

## 13. Dokumentasi

- [`docs/AUDIT.md`](docs/AUDIT.md) — audit kondisi awal project.
- [`docs/DATABASE.md`](docs/DATABASE.md) — skema, relasi, RLS, RPC, seed.
- [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md) — setup backend langkah demi langkah.
- [`docs/TESTING.md`](docs/TESTING.md) — hasil uji dan checklist manual.

---

## 14. Git dan pembagian tim

- `feat_dashboard/11-10-2026`: layout, dashboard, landing page
- `feat_hospital/11-10-2026`: modul rumah sakit
- `feat_mbg/11-10-2026`: MBG dan katalog makanan

Setiap anggota membuat commit dengan awalan `feat:`, `fix:`, `style:`, atau `chore:`, push branch, lalu Pull Request ke `main`. Riwayat kontribusi harus benar-benar dikerjakan oleh masing-masing anggota.

> Folder pengembangan ini bukan repository git, sehingga operasi branch/commit tidak dijalankan di sini.
