import { supabase } from './supabase';
import { uploadImage } from './media';

export type Published = { data: any; systems: string[]; systemPages: any; faqItems: any[]; credits: any[]; posts: any[]; communityUrl: string; books?: any };

// Lê o conteúdo publicado pelo proprietário (qualquer visitante pode ler).
export async function fetchPublished(): Promise<{ site?: Published; sheets?: any[] }> {
  if (!supabase) return {};
  const { data } = await supabase.from('site_content').select('key,value');
  const out: { site?: Published; sheets?: any[] } = {};
  (data || []).forEach((r: any) => { if (r.key === 'site') out.site = r.value; if (r.key === 'sheets') out.sheets = r.value; });
  return out;
}

// Troca imagens embutidas (data:image...) por links do Storage, percorrendo o objeto inteiro.
async function lift(v: any): Promise<any> {
  if (typeof v === 'string') {
    if (!v.startsWith('data:image/')) return v;
    return uploadImage(await (await fetch(v)).blob(), 'img', 'site');
  }
  if (Array.isArray(v)) return Promise.all(v.map(lift));
  if (v && typeof v === 'object') {
    const o: any = {};
    for (const k of Object.keys(v)) o[k] = await lift(v[k]);
    return o;
  }
  return v;
}

export async function publishAll(site: Published, sheets: any[]): Promise<{ error: string; site?: Published; sheets?: any[] }> {
  if (!supabase) return { error: 'Supabase não configurado.' };
  try {
    const s2 = await lift(site), f2 = await lift(sheets);
    const at = new Date().toISOString();
    const { error } = await supabase.from('site_content').upsert([{ key: 'site', value: s2, updated_at: at }, { key: 'sheets', value: f2, updated_at: at }]);
    if (error) return { error: 'Não foi possível publicar: ' + error.message };
    return { error: '', site: s2, sheets: f2 };
  } catch (e: any) {
    return { error: 'Falha ao enviar imagens: ' + (e?.message || 'erro desconhecido') };
  }
}
