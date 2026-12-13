-- CRÔNICAS DO EXÍLIO — cargos (Padrão, Mestre, Administrador, Proprietário)
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.
-- Mapa dos cargos no banco: member = Padrão | moderator = Mestre | admin = Administrador | owner = Proprietário

-- 1) Funções de cargo (usadas nas regras de segurança)
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'owner' from public.profiles where id = auth.uid()), false);
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('owner','admin') from public.profiles where id = auth.uid()), false);
$$;
create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('owner','admin','moderator') from public.profiles where id = auth.uid()), false);
$$;
grant execute on function public.my_role(), public.is_owner(), public.is_admin(), public.is_editor() to authenticated;

-- 2) A trava de cargo continua valendo, mas deixa passar a troca feita pela função segura abaixo
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), 'service_role') <> 'service_role'
     and coalesce(current_setting('app.allow_role_change', true), '') <> '1' then
    raise exception 'A alteração de permissões exige uma operação administrativa segura.';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

-- 3) Lista de contas e troca de cargo: só o proprietário
create or replace function public.admin_list_accounts()
returns table (id uuid, email text, username text, role text, created_at timestamptz, last_login timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Sem permissão.'; end if;
  return query
    select p.id, u.email::text, p.username, p.role, p.created_at,
           (select max(a.created_at) from public.access_log a where a.user_id = p.id)
    from public.profiles p join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

create or replace function public.admin_set_role(target uuid, new_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Sem permissão.'; end if;
  if new_role not in ('member','moderator','admin') then raise exception 'Cargo inválido.'; end if;
  if target = auth.uid() then raise exception 'Você não pode mudar o seu próprio cargo.'; end if;
  perform set_config('app.allow_role_change', '1', true);   -- vale só nesta transação
  update public.profiles set role = new_role where id = target and role <> 'owner';
end;
$$;
grant execute on function public.admin_list_accounts() to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

-- 4) "Todas as fichas": proprietário, administradores e mestres
create or replace function public.staff_list_sheets()
returns table (id uuid, user_id uuid, username text, template_id text, template_name text, name text, values jsonb, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_editor() then raise exception 'Sem permissão.'; end if;
  return query
    select s.id, s.user_id, p.username, s.template_id, s.template_name, s.name, s.values, s.updated_at
    from public.character_sheets s left join public.profiles p on p.id = s.user_id
    order by s.updated_at desc;
end;
$$;
grant execute on function public.staff_list_sheets() to authenticated;

-- 5) Quem pode publicar conteúdo e excluir imagens
drop policy if exists "content_insert_owner" on public.site_content;
drop policy if exists "content_insert_editor" on public.site_content;
create policy "content_insert_editor" on public.site_content for insert to authenticated with check (public.is_editor());
drop policy if exists "content_update_owner" on public.site_content;
drop policy if exists "content_update_editor" on public.site_content;
create policy "content_update_editor" on public.site_content for update to authenticated
  using (public.is_editor()) with check (public.is_editor());

drop policy if exists "mesa_delete_owner" on storage.objects;
drop policy if exists "mesa_delete_admin" on storage.objects;
create policy "mesa_delete_admin" on storage.objects for delete to authenticated
  using (bucket_id = 'mesa' and public.is_admin());
