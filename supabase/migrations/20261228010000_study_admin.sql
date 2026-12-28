begin;
create table if not exists public.study_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
-- No policies and no grants: only the dashboard/SQL editor can add or list admins.
alter table public.study_admins enable row level security;
revoke all on public.study_admins from public, anon, authenticated;

create or replace function public.is_study_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.study_admins where user_id = auth.uid());
$$;
revoke all on function public.is_study_admin() from public, anon;
grant execute on function public.is_study_admin() to authenticated;
commit;
