# CALORA — Dokumentasi Database

Dokumen ini menjelaskan struktur database CALORA di **Supabase / PostgreSQL 15+**, relasi antar tabel, aturan RLS, fungsi RPC, dan data seed. Semua perubahan skema berada di `supabase/migrations/`.

- Skema inti: `supabase/migrations/20261125000100_calora_core.sql`
- RLS & grant: `supabase/migrations/20261125000200_calora_rls.sql`
- Data awal: `supabase/seed.sql`
- Akun demo: `scripts/seed-demo.mjs`
- Edge Function admin: `supabase/functions/admin-users/index.ts`

> **Sumber kebenaran data adalah database.** `localStorage` hanya dipakai untuk preferensi UI (mis. state sidebar), bukan untuk data pasien, bahan, resep, atau rencana.

---

## 1. Gambaran relasi

```text
auth.users (Supabase Auth)
    │ 1
    ▼ 1
profiles ──────────────┐ (created_by, actor_id)
    │                  │
    │                  ├── foods ──< recipe_items >── recipes
    │                  │        └──< hospital_plans >── patients
    │                  │        └──< mbg_plan_items >── mbg_plans
    │                  └── activity_log
    │
nutrition_targets (tabel referensi mandiri per age_group + basis)
```

Relasi utama:

| Dari | Ke | Kardinalitas | Aturan hapus |
|---|---|---|---|
| `profiles.id` | `auth.users.id` | 1 : 1 | `cascade` |
| `recipe_items.recipe_id` | `recipes.id` | banyak : 1 | `cascade` |
| `recipe_items.food_id` | `foods.id` | banyak : 1 | `restrict` (bahan dipakai resep tidak bisa dihapus) |
| `hospital_plans.patient_id` | `patients.id` | banyak : 1 | `cascade` |
| `hospital_plans.food_id` / `recipe_id` | `foods` / `recipes` | banyak : 1 | `set null` |
| `mbg_plan_items.plan_id` | `mbg_plans.id` | banyak : 1 | `cascade` |
| `mbg_plan_items.food_id` / `recipe_id` | `foods` / `recipes` | banyak : 1 | `set null` |
| `*.created_by` | `profiles.id` | banyak : 1 | `set null` |
| `activity_log.actor_id` | `profiles.id` | banyak : 1 | `set null` |

---

## 2. Enum

| Enum | Nilai | Dipakai di |
|---|---|---|
| `public.app_role` | `admin`, `hospital`, `mbg` | `profiles.role` |
| `public.target_basis` | `simulasi`, `resmi` | `nutrition_targets.basis`, `mbg_plans.target_basis` |
| `public.verification_status` | `simulasi`, `terverifikasi` | `foods.verification_status` |
| `public.menu_item_type` | `bahan`, `resep` | `hospital_plans.menu_type`, `mbg_plan_items.item_type` |

---

## 3. Tabel

### 3.1 `profiles`

Profil aplikasi dan **satu-satunya sumber role** untuk RLS.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | `uuid` PK | Referensi `auth.users.id`, `on delete cascade` |
| `email` | `text` | Disalin dari auth |
| `full_name` | `text` | Default `''` |
| `role` | `app_role` | Default `mbg`; diisi trigger dari `app_metadata.role` |
| `is_active` | `boolean` | Default `true`; nonaktif memblokir seluruh akses data |
| `created_at`, `updated_at` | `timestamptz` | `updated_at` otomatis |

Profile **tidak dibuat lewat INSERT dari frontend**. Trigger `handle_new_user()` membuatnya saat user auth dibuat. Signup mandiri ditolak jika `app_metadata.role` bukan `admin`/`hospital`/`mbg`.

### 3.2 `foods`

Katalog bahan makanan beserta nilai gizi dan harga per satuan saji.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | `bigint` identity PK | |
| `name` | `text` | 1–100 karakter |
| `category` | `text` | `Karbohidrat`, `Protein`, `Sayuran`, `Buah`, `Lainnya` |
| `calories`, `protein`, `carbs`, `fat` | `numeric(10,2)` | ≥ 0 |
| `price` | `numeric(12,2)` | Harga per satuan, ≥ 0 |
| `serving_unit` | `text` | Default `porsi` |
| `source_name`, `source_url` | `text` | Sumber angka gizi |
| `verification_status` | `verification_status` | Default `simulasi` |
| `notes` | `text` | |
| `is_active` | `boolean` | Default `true` |
| `created_by` | `uuid` | Profil pembuat |
| `created_at`, `updated_at` | `timestamptz` | |

Indeks: `foods_category_idx`, `foods_name_idx (lower(name))`.

### 3.3 `recipes` dan `recipe_items`

| `recipes` | Tipe | Catatan |
|---|---|---|
| `id` | `bigint` identity PK | |
| `name` | `text` | 1–120 karakter |
| `category` | `text` | Default `Menu Utama` |
| `servings` | `integer` | ≥ 1 |
| `description` | `text` | |
| `is_active` | `boolean` | Default `true` |
| `created_by` | `uuid` | |
| `created_at`, `updated_at` | `timestamptz` | |

| `recipe_items` | Tipe | Catatan |
|---|---|---|
| `id` | `bigint` identity PK | |
| `recipe_id` | `bigint` | `on delete cascade` |
| `food_id` | `bigint` | `on delete restrict` |
| `qty` | `numeric(8,2)` | > 0 |
| `created_at` | `timestamptz` | |

Constraint unik: `(recipe_id, food_id)`. Satu bahan hanya muncul sekali per resep; perubahan takaran memakai upsert.

> Nilai gizi resep **tidak disimpan** di tabel `recipes`. Nilai dihitung dari `recipe_items × foods` lalu dibagi `servings`, sehingga perubahan harga/gizi bahan otomatis tercermin.

### 3.4 `patients` dan `hospital_plans`

| `patients` | Tipe | Catatan |
|---|---|---|
| `id` | `uuid` PK | Default `gen_random_uuid()` |
| `code` | `text` unik | Default `P-XXX` dari `patient_code_seq` |
| `name` | `text` | 1–120 karakter |
| `age` | `integer` | 1–130 |
| `room` | `text` | 1–60 karakter |
| `diet_category` | `text` | `Diabetes Melitus`, `Rendah Garam`, `Pascaoperasi`, `Diet Umum` |
| `status` | `text` | `Direncanakan`, `Terjadwal`, `Selesai` |
| `notes` | `text` | |
| `created_by` | `uuid` | |
| `created_at`, `updated_at` | `timestamptz` | |

| `hospital_plans` | Tipe | Catatan |
|---|---|---|
| `id` | `uuid` PK | |
| `patient_id` | `uuid` | `on delete cascade` |
| `diet_category` | `text` | Disalin saat rencana dibuat |
| `meal_slot` | `text` | `Pagi`, `Siang`, `Malam` |
| `menu_type` | `menu_item_type` | `bahan` atau `resep` |
| `food_id`, `recipe_id` | `bigint` | Salah satu sesuai `menu_type`, `on delete set null` |
| `menu_name` | `text` | Snapshot nama menu |
| `calories`, `protein`, `carbs`, `fat` | `numeric(10,2)` | Snapshot nilai gizi |
| `price` | `numeric(12,2)` | Snapshot harga |
| `plan_date` | `date` | Default `current_date` |
| `distributed` | `boolean` | Default `false` |
| `distributed_at` | `timestamptz` | Diisi saat distribusi |
| `created_by` | `uuid` | |
| `created_at` | `timestamptz` | |

Constraint unik: `(patient_id, plan_date, meal_slot)`. Satu pasien hanya punya satu menu per waktu makan per tanggal; penyimpanan ulang memakai **upsert**.

### 3.5 `mbg_plans` dan `mbg_plan_items`

| `mbg_plans` | Tipe | Catatan |
|---|---|---|
| `id` | `uuid` PK | |
| `title` | `text` | 1–120 karakter |
| `age_group` | `text` | `PAUD`, `SD`, `SMP`, `SMA` |
| `target_basis` | `target_basis` | `simulasi` atau `resmi` |
| `budget` | `numeric(12,2)` | Anggaran per porsi, ≥ 0 |
| `calories`, `protein`, `carbs`, `fat` | `numeric(10,2)` | Total rencana |
| `price` | `numeric(12,2)` | Total biaya aktual rencana |
| `plan_date` | `date` | Default `current_date` |
| `notes` | `text` | |
| `created_by` | `uuid` | |
| `created_at` | `timestamptz` | |

| `mbg_plan_items` | Tipe | Catatan |
|---|---|---|
| `id` | `uuid` PK | |
| `plan_id` | `uuid` | `on delete cascade` |
| `item_type` | `menu_item_type` | `bahan` / `resep` |
| `food_id`, `recipe_id` | `bigint` | `on delete set null` |
| `item_name` | `text` | Snapshot nama |
| `qty` | `numeric(8,2)` | > 0 |
| `calories`, `protein`, `carbs`, `fat` | `numeric(10,2)` | Snapshot per item |
| `price` | `numeric(12,2)` | Snapshot harga |
| `created_at` | `timestamptz` | |

### 3.6 `nutrition_targets`

Target gizi per kelompok usia, dipisahkan menurut basis.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | `bigint` identity PK | |
| `age_group` | `text` | `PAUD`, `SD`, `SMP`, `SMA` |
| `basis` | `target_basis` | `simulasi` atau `resmi` |
| `calories`, `protein`, `carbs`, `fat` | `numeric(10,2)` | ≥ 0 |
| `source_name` | `text` | Wajib; nama sumber |
| `source_url` | `text` | Tautan sumber resmi |
| `notes` | `text` | Asumsi perhitungan |
| `is_active` | `boolean` | Default `true` |
| `created_at`, `updated_at` | `timestamptz` | |

Constraint unik: `(age_group, basis)`.

#### Target simulasi vs resmi

| Basis | Sumber | Status |
|---|---|---|
| `simulasi` | Simulasi internal CALORA | **Bukan acuan klinis**; untuk demo dan pengujian alur |
| `resmi` | Permenkes RI No. 28 Tahun 2019 (AKG) | Angka AKG harian diturunkan ke target per porsi |

Asumsi target `resmi` yang ditulis di `notes` dan harus ditampilkan di UI:

- 1 porsi = **30% AKG harian** (asumsi CALORA, bukan angka resmi per waktu makan).
- 60% energi dari karbohidrat dan 25% energi dari lemak (asumsi konversi makronutrien).
- Protein memakai 30% AKG protein harian.
- Angka SMP/SMA memakai rata-rata laki-laki/perempuan.

Angka ini adalah **turunan perencanaan**, bukan kutipan langsung “target resmi per porsi”. Selalu tampilkan `source_name` dan `notes` bersama target.

### 3.7 `activity_log`

Jejak aktivitas untuk Dashboard, Monitoring, dan laporan.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | `bigint` identity PK | |
| `actor_id` | `uuid` | Profil pelaku |
| `actor_name` | `text` | Snapshot nama |
| `action` | `text` | `create`, `update`, `delete`, `distribute`, dll. |
| `entity_type` | `text` | `food`, `recipe`, `patient`, `hospital_plan`, `mbg_plan`, `user` |
| `entity_id` | `text` | ID entitas terkait |
| `description` | `text` | Kalimat aktivitas |
| `created_at` | `timestamptz` | Default `now()` |

Log tidak dapat diubah/dihapus oleh user biasa. User hanya dapat membaca log miliknya; admin dapat membaca semua.

---

## 4. RLS (Row Level Security)

Semua tabel memakai RLS. Role dibaca dari `public.profiles` melalui fungsi `SECURITY DEFINER`, **bukan** dari `user_metadata` yang bisa diubah user.

| Tabel | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `profiles` | diri sendiri / admin | — (trigger) | admin | — (Edge Function) |
| `foods` | semua user login | admin | admin | admin |
| `recipes` | semua user login | admin | admin | admin |
| `recipe_items` | semua user login | admin | admin | admin |
| `patients` | admin, hospital | admin, hospital | admin, hospital | admin, hospital |
| `hospital_plans` | admin, hospital | admin, hospital | admin, hospital | admin, hospital |
| `mbg_plans` | admin, mbg | admin, mbg | admin, mbg | admin, mbg |
| `mbg_plan_items` | admin, mbg | admin, mbg | admin, mbg | admin, mbg |
| `nutrition_targets` | semua user login | admin | admin | — |
| `activity_log` | milik sendiri / admin | milik sendiri (`actor_id = auth.uid()`) | — | — |

Catatan:

- User dengan `is_active = false` tidak mendapat role dari `current_app_role()`, sehingga seluruh policy gagal.
- Penghapusan akun auth dan reset password dilakukan Edge Function `admin-users` memakai service role di server.
- Frontend hanya memakai anon key. **Service role key tidak boleh masuk bundle.**

### Fungsi helper

| Fungsi | Kegunaan |
|---|---|
| `public.current_app_role()` | Role user aktif, `null` jika tidak login/nonaktif |
| `public.is_admin()` | `true` jika role `admin` |
| `public.has_role(app_role[])` | `true` jika role termasuk daftar |

### Trigger

| Trigger | Fungsi |
|---|---|
| `on_auth_user_created` | `handle_new_user()` — membuat profile; menolak signup tanpa role valid dari `app_metadata` |
| `foods_updated_at`, `recipes_updated_at`, `patients_updated_at`, `nutrition_targets_updated_at` | `set_updated_at()` |

---

## 5. RPC atomik

### `save_recipe(p_recipe_id, p_name, p_category, p_servings, p_items)`

- Hanya admin.
- `p_recipe_id = null` → insert resep baru; selain itu update.
- Saat update, seluruh `recipe_items` lama dihapus lalu ditulis ulang dalam satu transaksi.
- `p_items` adalah array JSON `{ "food_id": 1, "qty": 1 }`.
- Mengembalikan `bigint` ID resep.

### `save_mbg_plan(p_title, p_age_group, p_target_basis, p_budget, p_calories, p_protein, p_carbs, p_fat, p_price, p_plan_date, p_items)`

- Hanya admin dan mbg.
- Menulis header `mbg_plans` dan seluruh `mbg_plan_items` dalam satu transaksi.
- `p_items` berisi `item_type`, `food_id`, `recipe_id`, `item_name`, `qty`, dan snapshot gizi/harga.
- Mengembalikan `uuid` ID rencana.

Frontend memanggil RPC ini agar tidak ada rencana setengah tersimpan saat salah satu item gagal.

---

## 6. Seed data

`supabase/seed.sql` aman dijalankan ulang:

- 8 target gizi: 4 `simulasi` + 4 `resmi`.
- 18 bahan makanan dengan ID 1–18, sumber TKPI 2017, status `simulasi`.
- 4 resep (ID 101–104) dan komposisinya.
- 5 pasien demo (UUID tetap).
- 3 rencana rumah sakit demo.
- 4 rencana MBG demo beserta item.

Seed **tidak** membuat akun auth. Akun demo dibuat oleh `scripts/seed-demo.mjs` karena memerlukan service role.

### Re-run dan sequence

Seed memakai `on conflict do nothing` untuk data ber-ID tetap, lalu menyinkronkan sequence `foods`, `recipes`, dan `patient_code_seq`. Item `mbg_plan_items` demo dihapus lebih dulu agar tidak duplikat.

---

## 7. Urutan migrasi dan penerapan

1. `20261125000100_calora_core.sql` — enum, tabel, trigger, helper role, RPC.
2. `20261125000200_calora_rls.sql` — enable RLS, grant, policy.
3. `seed.sql` — data awal.
4. `scripts/seed-demo.mjs` — akun demo (butuh service role di lokal).

Jangan mengubah urutan ini. Migration RLS bergantung pada fungsi dari migration core.

Untuk instruksi langkah demi langkah, lihat [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md).

---

## 8. Batasan dan catatan integritas

- `foods` yang dipakai `recipe_items` tidak dapat dihapus (`restrict`). Nonaktifkan lewat `is_active` bila ingin menyembunyikan tanpa memutus relasi.
- `hospital_plans` dan `mbg_plans` menyimpan snapshot gizi/harga. Perubahan master bahan tidak mengubah riwayat rencana.
- `nutrition_targets` tidak memiliki policy DELETE agar target referensi tidak hilang tanpa sengaja.
- Belum ada audit trigger untuk perubahan langsung di SQL Editor; `activity_log` diisi oleh aplikasi.
- Uji RLS terhadap instance Supabase nyata belum dijalankan pada lingkungan ini karena kredensial belum tersedia. Langkah verifikasinya ada di [`TESTING.md`](./TESTING.md).
