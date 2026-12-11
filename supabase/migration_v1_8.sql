-- CRÔNICAS DO EXÍLIO — conteúdo publicado (Modo Deus -> todos veem)
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.

create table if not exists public.site_content (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;

drop policy if exists "content_read" on public.site_content;
create policy "content_read" on public.site_content for select to anon, authenticated using (true);
drop policy if exists "content_insert_owner" on public.site_content;
create policy "content_insert_owner" on public.site_content for insert to authenticated with check (public.is_owner());
drop policy if exists "content_update_owner" on public.site_content;
create policy "content_update_owner" on public.site_content for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;
