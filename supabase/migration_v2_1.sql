-- CRÔNICAS DO EXÍLIO — fichas pessoais (cópias dos modelos)
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.

create table if not exists public.character_sheets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  template_id text not null,
  template_name text,
  name text not null,
  values jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists character_sheets_user_idx on public.character_sheets (user_id, updated_at desc);

alter table public.character_sheets enable row level security;

drop policy if exists "sheets_select_own" on public.character_sheets;
create policy "sheets_select_own" on public.character_sheets for select to authenticated using (user_id = auth.uid());
drop policy if exists "sheets_insert_own" on public.character_sheets;
create policy "sheets_insert_own" on public.character_sheets for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "sheets_update_own" on public.character_sheets;
create policy "sheets_update_own" on public.character_sheets for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "sheets_delete_own" on public.character_sheets;
create policy "sheets_delete_own" on public.character_sheets for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.character_sheets to authenticated;
