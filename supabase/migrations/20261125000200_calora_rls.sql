-- ============================================================
-- CALORA — Row Level Security
-- Semua tabel data hanya dapat diakses user terautentikasi.
-- Hak tulis dibatasi role yang tersimpan di public.profiles.
-- ============================================================

alter table public.profiles enable row level security;
alter table public.foods enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_items enable row level security;
alter table public.patients enable row level security;
alter table public.hospital_plans enable row level security;
alter table public.mbg_plans enable row level security;
alter table public.mbg_plan_items enable row level security;
alter table public.nutrition_targets enable row level security;
alter table public.activity_log enable row level security;

-- ---------- Grants ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.foods,
  public.recipes,
  public.recipe_items,
  public.patients,
  public.hospital_plans,
  public.mbg_plans,
  public.mbg_plan_items,
  public.nutrition_targets,
  public.activity_log
to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ---------- Profiles ----------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Tidak ada policy INSERT: profile hanya dibuat oleh trigger handle_new_user().
-- Tidak ada policy DELETE: penghapusan akun dilakukan lewat Edge Function service role.

-- ---------- Foods ----------
drop policy if exists foods_select on public.foods;
create policy foods_select on public.foods
for select to authenticated
using (true);

drop policy if exists foods_admin_insert on public.foods;
create policy foods_admin_insert on public.foods
for insert to authenticated
with check (public.is_admin());

drop policy if exists foods_admin_update on public.foods;
create policy foods_admin_update on public.foods
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists foods_admin_delete on public.foods;
create policy foods_admin_delete on public.foods
for delete to authenticated
using (public.is_admin());

-- ---------- Recipes ----------
drop policy if exists recipes_select on public.recipes;
create policy recipes_select on public.recipes
for select to authenticated
using (true);

drop policy if exists recipes_admin_insert on public.recipes;
create policy recipes_admin_insert on public.recipes
for insert to authenticated
with check (public.is_admin());

drop policy if exists recipes_admin_update on public.recipes;
create policy recipes_admin_update on public.recipes
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists recipes_admin_delete on public.recipes;
create policy recipes_admin_delete on public.recipes
for delete to authenticated
using (public.is_admin());

-- ---------- Recipe items ----------
drop policy if exists recipe_items_select on public.recipe_items;
create policy recipe_items_select on public.recipe_items
for select to authenticated
using (true);

drop policy if exists recipe_items_admin_insert on public.recipe_items;
create policy recipe_items_admin_insert on public.recipe_items
for insert to authenticated
with check (public.is_admin());

drop policy if exists recipe_items_admin_update on public.recipe_items;
create policy recipe_items_admin_update on public.recipe_items
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists recipe_items_admin_delete on public.recipe_items;
create policy recipe_items_admin_delete on public.recipe_items
for delete to authenticated
using (public.is_admin());

-- ---------- Patients (admin + hospital) ----------
drop policy if exists patients_hospital_select on public.patients;
create policy patients_hospital_select on public.patients
for select to authenticated
using (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]));

drop policy if exists patients_hospital_insert on public.patients;
create policy patients_hospital_insert on public.patients
for insert to authenticated
with check (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]));

drop policy if exists patients_hospital_update on public.patients;
create policy patients_hospital_update on public.patients
for update to authenticated
using (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]))
with check (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]));

drop policy if exists patients_hospital_delete on public.patients;
create policy patients_hospital_delete on public.patients
for delete to authenticated
using (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]));

-- ---------- Hospital plans (admin + hospital) ----------
drop policy if exists hospital_plans_hospital_select on public.hospital_plans;
create policy hospital_plans_hospital_select on public.hospital_plans
for select to authenticated
using (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]));

drop policy if exists hospital_plans_hospital_insert on public.hospital_plans;
create policy hospital_plans_hospital_insert on public.hospital_plans
for insert to authenticated
with check (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]));

drop policy if exists hospital_plans_hospital_update on public.hospital_plans;
create policy hospital_plans_hospital_update on public.hospital_plans
for update to authenticated
using (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]))
with check (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]));

drop policy if exists hospital_plans_hospital_delete on public.hospital_plans;
create policy hospital_plans_hospital_delete on public.hospital_plans
for delete to authenticated
using (public.has_role(array['admin'::public.app_role, 'hospital'::public.app_role]));

-- ---------- MBG plans (admin + mbg) ----------
drop policy if exists mbg_plans_select on public.mbg_plans;
create policy mbg_plans_select on public.mbg_plans
for select to authenticated
using (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]));

drop policy if exists mbg_plans_insert on public.mbg_plans;
create policy mbg_plans_insert on public.mbg_plans
for insert to authenticated
with check (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]));

drop policy if exists mbg_plans_update on public.mbg_plans;
create policy mbg_plans_update on public.mbg_plans
for update to authenticated
using (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]))
with check (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]));

drop policy if exists mbg_plans_delete on public.mbg_plans;
create policy mbg_plans_delete on public.mbg_plans
for delete to authenticated
using (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]));

-- ---------- MBG plan items ----------
drop policy if exists mbg_plan_items_select on public.mbg_plan_items;
create policy mbg_plan_items_select on public.mbg_plan_items
for select to authenticated
using (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]));

drop policy if exists mbg_plan_items_insert on public.mbg_plan_items;
create policy mbg_plan_items_insert on public.mbg_plan_items
for insert to authenticated
with check (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]));

drop policy if exists mbg_plan_items_update on public.mbg_plan_items;
create policy mbg_plan_items_update on public.mbg_plan_items
for update to authenticated
using (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]))
with check (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]));

drop policy if exists mbg_plan_items_delete on public.mbg_plan_items;
create policy mbg_plan_items_delete on public.mbg_plan_items
for delete to authenticated
using (public.has_role(array['admin'::public.app_role, 'mbg'::public.app_role]));

-- ---------- Nutrition targets ----------
drop policy if exists nutrition_targets_select on public.nutrition_targets;
create policy nutrition_targets_select on public.nutrition_targets
for select to authenticated
using (true);

drop policy if exists nutrition_targets_admin_insert on public.nutrition_targets;
create policy nutrition_targets_admin_insert on public.nutrition_targets
for insert to authenticated
with check (public.is_admin());

drop policy if exists nutrition_targets_admin_update on public.nutrition_targets;
create policy nutrition_targets_admin_update on public.nutrition_targets
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- Activity log ----------
drop policy if exists activity_log_select on public.activity_log;
create policy activity_log_select on public.activity_log
for select to authenticated
using (actor_id = auth.uid() or public.is_admin());

drop policy if exists activity_log_insert on public.activity_log;
create policy activity_log_insert on public.activity_log
for insert to authenticated
with check (actor_id = auth.uid());

-- Log tidak dapat diubah/dihapus oleh pengguna biasa.
