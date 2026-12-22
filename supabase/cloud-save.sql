-- Cloud save table (DESIGN §6.3). Run once in Supabase → SQL Editor.
-- One row per saved file. Only the server's secret key (service_role) can reach it: RLS is on with no
-- policies, and the public roles have no grants.
create table if not exists public.cloud_save (
  path text primary key,
  body text not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.cloud_save enable row level security;
revoke all on public.cloud_save from anon, authenticated;
grant select, insert, update on public.cloud_save to service_role;
