-- CRÔNICAS DO EXÍLIO — base inicial segura de contas e perfis
-- Execute no SQL Editor do SEU projeto Supabase.
-- Não coloque senha, service_role key ou segredo no frontend.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  gender text not null default 'Prefiro não identificar'
    check (gender in ('Masculino','Feminino','Prefiro não identificar')),
  accepted_terms boolean not null default false,
  role text not null default 'member'
    check (role in ('member','moderator','admin','owner')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (
    username is null or username ~ '^[A-Za-z0-9@#%_.-]{3,20}$'
  )
);

create unique index if not exists profiles_username_ci_unique
  on public.profiles (lower(username)) where username is not null;

alter table public.profiles enable row level security;

-- Cada usuário pode ler apenas o próprio perfil.
drop policy if exists "profile_read_self" on public.profiles;
create policy "profile_read_self" on public.profiles
  for select to authenticated using (auth.uid() = id);

-- Cada usuário pode criar apenas o perfil vinculado ao próprio ID.
drop policy if exists "profile_insert_self" on public.profiles;
create policy "profile_insert_self" on public.profiles
  for insert to authenticated with check (auth.uid() = id and role = 'member');

-- Usuário pode editar dados de perfil, mas não pode promover a própria função.
drop policy if exists "profile_update_self" on public.profiles;
create policy "profile_update_self" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.role() <> 'service_role' then
    raise exception 'A alteração de permissões exige uma operação administrativa segura.';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
before update on public.profiles
for each row execute function public.protect_profile_role();

-- Cria perfil automaticamente após o primeiro login Google.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'member')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- PROMOÇÃO DO PROPRIETÁRIO:
-- 1) Faça login uma vez com sua conta Google.
-- 2) Substitua SEU_EMAIL_GOOGLE pelo endereço exato da conta proprietária.
-- 3) Execute este UPDATE manualmente no SQL Editor do Supabase.
-- 4) Não execute com um email que não seja seu.
-- O papel owner não pode ser alterado pelo próprio usuário via API.
-- update public.profiles p
-- set role = 'owner'
-- from auth.users u
-- where p.id = u.id and lower(u.email) = lower('SEU_EMAIL_GOOGLE');

-- Verificação: deve retornar uma linha e role = owner para a conta proprietária.
-- select u.email, p.role from public.profiles p
-- join auth.users u on u.id = p.id
-- where lower(u.email) = lower('SEU_EMAIL_GOOGLE');
