import { supabase } from './supabase';

// Sinaliza quando o envio ao Supabase Storage falhou e caímos para dados locais.
export const uploadState = { failed: false };

function toDataUrl(b: Blob): Promise<string> {
  return new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b); });
}

// Reduz a imagem antes de enviar (economiza espaço grátis e banda dos jogadores).
export async function shrink(file: Blob, max: number, type: 'image/png' | 'image/jpeg'): Promise<Blob> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise((ok, err) => { img.onload = () => ok(null); img.onerror = err; img.src = url; });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
  g.drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(url);
  return new Promise((ok, err) => c.toBlob(b => (b ? ok(b) : err(new Error('toBlob'))), type, 0.85));
}

// Envia para o bucket público "mesa" e devolve a URL. Tokens: PNG 256px. Mapas/imagens: JPEG até 2048px.
export async function uploadImage(file: Blob, kind: 'img' | 'token', folder: string): Promise<string> {
  const type = kind === 'token' ? 'image/png' : 'image/jpeg';
  const blob = await shrink(file, kind === 'token' ? 256 : 2048, type);
  if (!supabase) return toDataUrl(blob);
  const path = `${folder}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${kind === 'token' ? 'png' : 'jpg'}`;
  const { error } = await supabase.storage.from('mesa').upload(path, blob, { contentType: type, cacheControl: '31536000' });
  if (error) {
    uploadState.failed = true;
    if (blob.size < 400_000) return toDataUrl(blob);
    throw error;
  }
  return supabase.storage.from('mesa').getPublicUrl(path).data.publicUrl;
}
