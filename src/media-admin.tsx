import { useEffect, useState } from 'react';
import { supabase } from './supabase';

type F = { path: string; folder: string; name: string; size: number; at: string; url: string };
const label = (f: string) => (f === 'site' ? 'Site (Modo Deus)' : f === 'host' ? 'Mesa (imagens antigas)' : f === 'local' ? 'Mesa (sem sala)' : f === '(raiz)' ? 'Raiz' : 'Sala ' + f);
const fmt = (b: number) => (b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

export function MediaAdmin({ isOwner }: { isOwner: boolean }) {
  const [files, setFiles] = useState<F[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [folder, setFolder] = useState('');
  const [pubAt, setPubAt] = useState('');

  const load = async () => {
    if (!supabase) return;
    setBusy(true); setMsg('');
    const st = supabase.storage.from('mesa'), out: F[] = [];
    const add = (folder: string, it: any) => {
      const path = folder === '(raiz)' ? it.name : folder + '/' + it.name;
      out.push({ path, folder, name: it.name, size: it.metadata?.size || 0, at: it.created_at || it.updated_at || '', url: st.getPublicUrl(path).data.publicUrl });
    };
    const { data: root, error } = await st.list('', { limit: 500 });
    if (error) { setMsg('Não consegui ler o armazenamento: ' + error.message); setBusy(false); return; }
    for (const it of root || []) {
      if (it.id) add('(raiz)', it);
      else { const { data: inner } = await st.list(it.name, { limit: 1000 }); for (const f of inner || []) if (f.id) add(it.name, f); }
    }
    out.sort((a, b) => b.at.localeCompare(a.at));
    setFiles(out);
    const { data: rows } = await supabase.from('site_content').select('updated_at').eq('key', 'site').maybeSingle();
    setPubAt(rows?.updated_at ? new Date(rows.updated_at).toLocaleString('pt-BR') : '');
    setBusy(false);
  };
  useEffect(() => { load(); }, []);

  if (!supabase) return <div className="panel"><h2>Biblioteca de mídia</h2><p>Banco de dados não configurado (.env).</p></div>;
  const folders = Array.from(new Set(files.map(f => f.folder)));
  const shown = folder ? files.filter(f => f.folder === folder) : files;
  const total = files.reduce((a, f) => a + f.size, 0);

  const remove = async (f: F) => {
    if (!window.confirm(`Excluir "${f.name}"? Se alguma página, ficha ou mesa usa esta imagem, ela vai sumir de lá.`)) return;
    const { data, error } = await supabase!.storage.from('mesa').remove([f.path]);
    if (error || !data?.length) { setMsg('Não foi possível excluir (só o proprietário pode, e a migração v1.9 precisa ter sido executada).'); return; }
    setFiles(a => a.filter(x => x.path !== f.path));
  };

  return <div className="panel">
    <h2>Biblioteca de mídia</h2>
    <p>{files.length} arquivos · {fmt(total)} usados no armazenamento{pubAt ? ' · conteúdo publicado em ' + pubAt : ''}</p>
    <div style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap' }}>
      <select value={folder} onChange={e => setFolder(e.target.value)}><option value="">Todas as pastas</option>{folders.map(f => <option key={f} value={f}>{label(f)}</option>)}</select>
      <button className="secondary" disabled={busy} onClick={load}>{busy ? 'Carregando...' : 'Atualizar'}</button>
    </div>
    {msg && <p style={{ color: '#ffb74d' }}>{msg}</p>}
    {!busy && shown.length === 0 && <p className="muted">Nenhuma imagem guardada ainda.</p>}
    <div className="media-grid">
      {shown.map(f => <div key={f.path} className="media-item">
        <img src={f.url} alt="" loading="lazy" />
        <small title={f.path}>{label(f.folder)}</small>
        <small>{fmt(f.size)}{f.at ? ' · ' + new Date(f.at).toLocaleDateString('pt-BR') : ''}</small>
        <div className="row"><button className="secondary" onClick={() => navigator.clipboard?.writeText(f.url).then(() => setMsg('Link copiado!'))}>Copiar link</button>{isOwner && <button className="danger" onClick={() => remove(f)}>Excluir</button>}</div>
      </div>)}
    </div>
  </div>;
}
