
-- ============================================================
-- CALORA — Seed data awal
-- Aman dijalankan ulang.
-- Angka gizi merupakan estimasi untuk simulasi perencanaan.
-- Status verifikasi = simulasi sampai diverifikasi ahli gizi.
-- ============================================================

-- ---------- Targets: simulasi ----------
insert into public.nutrition_targets
  (age_group, basis, calories, protein, carbs, fat, source_name, source_url, notes)
values
  ('PAUD', 'simulasi', 400, 12, 55, 14, 'Simulasi internal CALORA', null,
   'Target simulasi per porsi. Belum divalidasi ahli gizi; jangan dipakai sebagai acuan klinis.'),
  ('SD', 'simulasi', 550, 18, 75, 18, 'Simulasi internal CALORA', null,
   'Target simulasi per porsi. Belum divalidasi ahli gizi; jangan dipakai sebagai acuan klinis.'),
  ('SMP', 'simulasi', 700, 23, 95, 23, 'Simulasi internal CALORA', null,
   'Target simulasi per porsi. Belum divalidasi ahli gizi; jangan dipakai sebagai acuan klinis.'),
  ('SMA', 'simulasi', 800, 28, 110, 26, 'Simulasi internal CALORA', null,
   'Target simulasi per porsi. Belum divalidasi ahli gizi; jangan dipakai sebagai acuan klinis.')
on conflict (age_group, basis) do nothing;

-- ---------- Targets: resmi ----------
insert into public.nutrition_targets
  (age_group, basis, calories, protein, carbs, fat, source_name, source_url, notes)
values
  ('PAUD', 'resmi', 420, 7.5, 63, 11.7,
   'Permenkes RI No. 28 Tahun 2019 tentang AKG (kelompok 4-6 tahun)',
   'https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-tahun-2019',
   'AKG harian 1400 kkal & 25 g protein; target porsi = 30% AKG (asumsi CALORA).'),
  ('SD', 'resmi', 495, 12, 74.3, 13.8,
   'Permenkes RI No. 28 Tahun 2019 tentang AKG (kelompok 7-9 tahun)',
   'https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-tahun-2019',
   'AKG harian 1650 kkal & 40 g protein; target porsi = 30% AKG (asumsi CALORA).'),
  ('SMP', 'resmi', 667.5, 20.25, 100.1, 18.5,
   'Permenkes RI No. 28 Tahun 2019 tentang AKG (kelompok 13-15 tahun, rata-rata L/P)',
   'https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-tahun-2019',
   'Rata-rata AKG harian 2225 kkal & 67.5 g protein; target porsi = 30% AKG (asumsi CALORA).'),
  ('SMA', 'resmi', 712.5, 21, 106.9, 19.8,
   'Permenkes RI No. 28 Tahun 2019 tentang AKG (kelompok 16-18 tahun, rata-rata L/P)',
   'https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-tahun-2019',
   'Rata-rata AKG harian 2375 kkal & 70 g protein; target porsi = 30% AKG (asumsi CALORA).')
on conflict (age_group, basis) do nothing;

-- ---------- Foods ----------
insert into public.foods
  (id, name, category, calories, protein, carbs, fat, price, source_name, source_url, verification_status, notes)
values
  (1, 'Nasi putih', 'Karbohidrat', 175, 3.2, 40, 0.3, 3000,
   'TKPI 2017 (estimasi 150 g nasi)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (2, 'Ayam panggang', 'Protein', 165, 31, 0, 3.6, 6500,
   'TKPI 2017 (estimasi 100 g ayam)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (3, 'Telur rebus', 'Protein', 78, 6.3, 0.6, 5.3, 3500,
   'TKPI 2017 (1 butir ±55 g)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (4, 'Sayur bayam', 'Sayuran', 40, 3, 5, 0.5, 2500,
   'TKPI 2017 (estimasi 100 g sayur matang)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (5, 'Pisang', 'Buah', 90, 1.1, 23, 0.3, 2000,
   'TKPI 2017 (1 buah sedang)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (6, 'Tempe', 'Protein', 160, 15, 9, 8, 2500,
   'TKPI 2017 (estimasi 100 g tempe)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (7, 'Ikan kukus', 'Protein', 140, 26, 0, 3, 7000,
   'TKPI 2017 (estimasi 100 g ikan)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (8, 'Wortel rebus', 'Sayuran', 35, 0.8, 8, 0.2, 2000,
   'TKPI 2017 (estimasi 100 g wortel)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (9, 'Nasi merah', 'Karbohidrat', 149, 3.5, 32, 1.2, 4000,
   'TKPI 2017 (estimasi 150 g nasi merah)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (10, 'Kentang rebus', 'Karbohidrat', 130, 3, 30, 0.2, 3000,
   'TKPI 2017 (estimasi 150 g kentang)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (11, 'Tahu', 'Protein', 80, 8, 2, 5, 2000,
   'TKPI 2017 (estimasi 100 g tahu)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (12, 'Daging sapi', 'Protein', 190, 26, 0, 9, 12000,
   'TKPI 2017 (estimasi 100 g daging)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (13, 'Brokoli', 'Sayuran', 34, 2.8, 7, 0.4, 4000,
   'TKPI 2017 (estimasi 100 g brokoli)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (14, 'Kangkung', 'Sayuran', 30, 2.5, 5, 0.4, 2000,
   'TKPI 2017 (estimasi 100 g kangkung)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (15, 'Apel', 'Buah', 72, 0.4, 19, 0.2, 3000,
   'TKPI 2017 (1 buah sedang)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (16, 'Jeruk', 'Buah', 62, 1.2, 15, 0.2, 2500,
   'TKPI 2017 (1 buah sedang)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (17, 'Susu UHT', 'Lainnya', 120, 6, 10, 6, 5000,
   'TKPI 2017 (estimasi 200 ml)', 'https://www.kemkes.go.id/', 'simulasi', 'Estimasi porsi saji.'),
  (18, 'Biskuit gizi', 'Lainnya', 150, 4, 24, 5, 2500,
   'Estimasi produk (per sajian)', null, 'simulasi', 'Perlu verifikasi label produk.')
on conflict (id) do nothing;

-- ---------- Recipes ----------
insert into public.recipes (id, name, category, servings)
values
  (101, 'Paket Ayam Sayur Bening', 'Menu Utama', 1),
  (102, 'Paket Ikan Lembut Rendah Garam', 'Diet Medis', 1),
  (103, 'Paket Pemulihan Tinggi Protein', 'Pascaoperasi', 1),
  (104, 'Paket Sehat Bergizi Lengkap', 'Menu Umum', 1)
on conflict (id) do nothing;

-- ---------- Recipe items ----------
insert into public.recipe_items (recipe_id, food_id, qty)
values
  (101, 1, 1), (101, 2, 1), (101, 4, 1),
  (102, 1, 1), (102, 7, 1), (102, 8, 1),
  (103, 1, 1), (103, 3, 2), (103, 6, 1), (103, 5, 1),
  (104, 1, 1), (104, 2, 1), (104, 4, 1), (104, 6, 1), (104, 5, 1)
on conflict (recipe_id, food_id) do nothing;

-- ---------- Patients ----------
insert into public.patients
  (id, code, name, age, room, diet_category, status)
values
  ('a0000000-0000-4000-8000-000000000001', 'P-001', 'Nadia Putri', 45, 'Mawar 101', 'Diabetes Melitus', 'Direncanakan'),
  ('a0000000-0000-4000-8000-000000000002', 'P-002', 'Budi Santoso', 62, 'Melati 204', 'Rendah Garam', 'Terjadwal'),
  ('a0000000-0000-4000-8000-000000000003', 'P-003', 'Siti Aminah', 36, 'Anggrek 103', 'Pascaoperasi', 'Direncanakan'),
  ('a0000000-0000-4000-8000-000000000004', 'P-004', 'Rizky Pratama', 51, 'Mawar 105', 'Diabetes Melitus', 'Terjadwal'),
  ('a0000000-0000-4000-8000-000000000005', 'P-005', 'Dewi Lestari', 29, 'Melati 208', 'Diet Umum', 'Direncanakan')
on conflict (id) do nothing;

-- ---------- Demo hospital plans ----------
insert into public.hospital_plans
  (id, patient_id, diet_category, meal_slot, menu_type, recipe_id, menu_name,
   calories, protein, carbs, fat, price, plan_date, distributed, distributed_at)
values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
   'Diabetes Melitus', 'Siang', 'resep', 102, 'Paket Ikan Lembut Rendah Garam',
   350, 30.2, 48, 3.5, 12000, current_date - 1, true, now() - interval '1 day'),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002',
   'Rendah Garam', 'Siang', 'resep', 102, 'Paket Ikan Lembut Rendah Garam',
   350, 30.2, 48, 3.5, 12000, current_date - 2, true, now() - interval '2 day'),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003',
   'Pascaoperasi', 'Pagi', 'resep', 103, 'Paket Pemulihan Tinggi Protein',
   581, 31.9, 73.2, 19.2, 14500, current_date, false, null)
on conflict (id) do nothing;

-- ---------- Demo MBG plans ----------
insert into public.mbg_plans
  (id, title, age_group, target_basis, budget, calories, protein, carbs, fat, price, plan_date)
values
  ('c0000000-0000-4000-8000-000000000001', 'Menu Bergizi SD — Demo', 'SD', 'simulasi', 15000,
   380, 37.2, 45, 4.4, 12000, current_date - 4),
  ('c0000000-0000-4000-8000-000000000002', 'Menu Seimbang SMP — Demo', 'SMP', 'simulasi', 18000,
   440, 31.1, 71, 3.8, 14000, current_date - 2),
  ('c0000000-0000-4000-8000-000000000003', 'Menu Hemat PAUD — Demo', 'PAUD', 'simulasi', 12000,
   461, 19.9, 69.2, 11.7, 14500, current_date - 1),
  ('c0000000-0000-4000-8000-000000000004', 'Menu Lengkap SMA — Demo', 'SMA', 'resmi', 20000,
   630, 53.3, 77, 12.7, 16500, current_date)
on conflict (id) do nothing;

-- ---------- Reset demo MBG items ----------
delete from public.mbg_plan_items
where plan_id in (
  'c0000000-0000-4000-8000-000000000001',
  'c0000000-0000-4000-8000-000000000002',
  'c0000000-0000-4000-8000-000000000003',
  'c0000000-0000-4000-8000-000000000004'
);

-- ---------- MBG plan items: recipe ----------
insert into public.mbg_plan_items
  (plan_id, item_type, recipe_id, item_name, qty, calories, protein, carbs, fat, price)
values
  ('c0000000-0000-4000-8000-000000000001', 'resep', 101,
   'Paket Ayam Sayur Bening', 1, 380, 37.2, 45, 4.4, 12000);

-- ---------- MBG plan items: foods ----------
insert into public.mbg_plan_items
  (plan_id, item_type, food_id, item_name, qty, calories, protein, carbs, fat, price)
values
  ('c0000000-0000-4000-8000-000000000002', 'bahan', 1, 'Nasi putih', 1, 175, 3.2, 40, 0.3, 3000),
  ('c0000000-0000-4000-8000-000000000002', 'bahan', 7, 'Ikan kukus', 1, 140, 26, 0, 3, 7000),
  ('c0000000-0000-4000-8000-000000000002', 'bahan', 8, 'Wortel rebus', 1, 35, 0.8, 8, 0.2, 2000),
  ('c0000000-0000-4000-8000-000000000002', 'bahan', 5, 'Pisang', 1, 90, 1.1, 23, 0.3, 2000),
  ('c0000000-0000-4000-8000-000000000003', 'bahan', 1, 'Nasi putih', 1, 175, 3.2, 40, 0.3, 3000),
  ('c0000000-0000-4000-8000-000000000003', 'bahan', 3, 'Telur rebus', 2, 78, 6.3, 0.6, 5.3, 3500),
  ('c0000000-0000-4000-8000-000000000003', 'bahan', 4, 'Sayur bayam', 1, 40, 3, 5, 0.5, 2500),
  ('c0000000-0000-4000-8000-000000000003', 'bahan', 5, 'Pisang', 1, 90, 1.1, 23, 0.3, 2000);

-- ---------- MBG plan items: recipe 104 ----------
-- Perbaikan: ID 104 adalah recipe_id, bukan food_id.
insert into public.mbg_plan_items
  (plan_id, item_type, recipe_id, item_name, qty, calories, protein, carbs, fat, price)
values
  ('c0000000-0000-4000-8000-000000000004', 'resep', 104,
   'Paket Sehat Bergizi Lengkap', 1, 630, 53.3, 77, 12.7, 16500);

-- ---------- Sinkronkan sequence ----------
select setval(
  pg_get_serial_sequence('public.foods', 'id'),
  coalesce((select max(id) from public.foods), 1),
  true
);

select setval(
  pg_get_serial_sequence('public.recipes', 'id'),
  coalesce((select max(id) from public.recipes), 1),
  true
);

select setval(
  'public.patient_code_seq',
  greatest(5, coalesce((select max(substring(code from 3)::int) from public.patients), 0)),
  true
);
