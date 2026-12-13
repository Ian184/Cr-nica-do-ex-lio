import { supabase } from './supabase';

export type MySheet = { id: string; template_id: string; template_name: string | null; name: string; values: Record<string, string>; updated_at: string };
const COLS = 'id,template_id,template_name,name,values,updated_at';

async function loggedIn() { if (!supabase) return false; const { data } = await supabase.auth.getSession(); return !!data.session; }

export async function listMySheets(): Promise<MySheet[]> {
  if (!(await loggedIn())) return [];
  const { data } = await supabase!.from('character_sheets').select(COLS).order('updated_at', { ascending: false });
  return (data as MySheet[]) || [];
}
export async function createSheet(templateId: string, templateName: string, name: string): Promise<{ error: string; row?: MySheet }> {
  if (!(await loggedIn())) return { error: 'Entre na sua conta para criar fichas.' };
  const { data, error } = await supabase!.from('character_sheets').insert({ template_id: templateId, template_name: templateName, name }).select(COLS).single();
  return error ? { error: error.message } : { error: '', row: data as MySheet };
}
export async function updateSheet(id: string, patch: { name?: string; values?: Record<string, string> }): Promise<string> {
  const { error } = await supabase!.from('character_sheets').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
  return error ? error.message : '';
}
export const saveMySheet = (id: string, values: Record<string, string>) => updateSheet(id, { values });
export async function deleteSheet(id: string): Promise<string> {
  const { error } = await supabase!.from('character_sheets').delete().eq('id', id);
  return error ? error.message : '';
}

export type StaffSheet = MySheet & { user_id: string; username: string | null };
export async function staffListSheets(): Promise<{ error: string; rows: StaffSheet[] }> {
  if (!supabase) return { error: 'Sem conexão.', rows: [] };
  const { data, error } = await supabase.rpc('staff_list_sheets');
  return error ? { error: error.message, rows: [] } : { error: '', rows: (data as StaffSheet[]) || [] };
}
