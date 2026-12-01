-- Migration: tambah updated_at + trigger pada mbg_plans & mbg_plan_items,
-- serta index basis pada nutrition_targets.

alter table public.mbg_plans
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists mbg_plans_updated_at on public.mbg_plans;
create trigger mbg_plans_updated_at
before update on public.mbg_plans
for each row execute function public.set_updated_at();

alter table public.mbg_plan_items
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists mbg_plan_items_updated_at on public.mbg_plan_items;
create trigger mbg_plan_items_updated_at
before update on public.mbg_plan_items
for each row execute function public.set_updated_at();

create index if not exists nutrition_targets_basis_idx
  on public.nutrition_targets (basis);
