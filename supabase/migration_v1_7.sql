-- CRÔNICAS DO EXÍLIO — armazenamento de imagens da Mesa Digital
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mesa', 'mesa', true, 3145728, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update
  set public = true, file_size_limit = 3145728, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "mesa_upload" on storage.objects;
create policy "mesa_upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'mesa');

drop policy if exists "mesa_read" on storage.objects;
create policy "mesa_read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'mesa');

-- Obs.: o multiplayer usa Realtime Broadcast/Presence em canais públicos ("sala:CODIGO").
-- Se a sala não conectar: Project Settings > Realtime > deixe "Allow public access" LIGADO.
