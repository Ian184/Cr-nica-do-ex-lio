-- CRÔNICAS DO EXÍLIO — contas por e-mail, modo privado e log de acessos
-- Cole TUDO no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.

-- 1) O perfil passa a ser criado já com usuário/gênero/termos enviados no cadastro
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  u text := nullif(new.raw_user_meta_data->>'username','');
  g text := coalesce(nullif(new.raw_user_meta_data->>'gender',''),'Prefiro não identificar');
begin
  if g not in ('Masculino','Feminino','Prefiro não identificar') then g := 'Prefiro não identificar'; end if;
  begin
    insert into public.profiles (id, username, gender, accepted_terms, role)
    values (new.id, u, g, coalesce((new.raw_user_meta_data->>'accepted_terms')::boolean,false), 'member')
    on conflict (id) do nothing;
  exception when others then   -- ex.: nome de usuário já existe: cria o perfil sem nome
    insert into public.profiles (id, role) values (new.id, 'member') on conflict (id) do nothing;
  end;
  return new;
end; $$;

-- 2) Quem é o proprietário
create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'owner');
$$;

-- 3) Configuração do site (modo privado)
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  private_site boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1) on conflict do nothing;
alter table public.site_settings enable row level security;
drop policy if exists "settings_read" on public.site_settings;
create policy "settings_read" on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "settings_update_owner" on public.site_settings;
create policy "settings_update_owner" on public.site_settings for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- 4) Log de acessos
create table if not exists public.access_log (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  username text,
  event text not null default 'login',
  created_at timestamptz not null default now()
);
alter table public.access_log enable row level security;
drop policy if exists "log_insert_self" on public.access_log;
create policy "log_insert_self" on public.access_log for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "log_read_owner" on public.access_log;
create policy "log_read_owner" on public.access_log for select to authenticated using (public.is_owner());

-- 5) DEPOIS de criar sua conta no site: troque o e-mail abaixo pelo SEU e rode só este bloco
-- update public.profiles p set role = 'owner'
-- from auth.users u where p.id = u.id and lower(u.email) = lower('SEU_EMAIL_AQUI');
