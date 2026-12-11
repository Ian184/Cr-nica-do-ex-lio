-- CRÔNICAS DO EXÍLIO — permite ao proprietário excluir imagens pela Biblioteca de mídia
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar mais de uma vez.

drop policy if exists "mesa_delete_owner" on storage.objects;
create policy "mesa_delete_owner" on storage.objects for delete to authenticated
  using (bucket_id = 'mesa' and public.is_owner());
