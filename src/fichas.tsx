import { useEffect, useRef, useState } from 'react';
import { SheetView, SheetDoc } from './sheetview';
import { MySheet, StaffSheet, listMySheets, createSheet, updateSheet, deleteSheet, staffListSheets } from './sheets-db';

export function FichasPage({ templates, loggedIn, onLogin, staff }: { templates: SheetDoc[]; loggedIn: boolean; onLogin: () => void; staff?: boolean }) {
  const [all, setAll] = useState<StaffSheet[] | null>(null);
  const [allQ, setAllQ] = useState('');
  const [viewId, setViewId] = useState<string | null>(null);
  const [allMsg, setAllMsg] = useState('');
  const loadAll = async () => { setAllMsg('Carregando...'); const r = await staffListSheets(); setAllMsg(r.error ? r.error + ' (rodou a migração v2.3?)' : ''); setAll(r.rows); };
  const [mine, setMine] = useState<MySheet[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const pending = useRef<{ id: string; name?: string; values?: Record<string, string> } | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => { if (!loggedIn) return; setLoading(true); listMySheets().then(r => { setMine(r); setLoading(false); }); }, [loggedIn]);
  const flush = async () => {
    const p = pending.current; if (!p) return; pending.current = null;
    const { id, ...rest } = p; const e = await updateSheet(id, rest); setMsg(e || 'Salvo');
  };
  useEffect(() => () => { clearTimeout(timer.current); flush(); }, []);

  const cur = mine.find(x => x.id === open);
  const tpl = cur ? templates.find(t => t.id === cur.template_id) : undefined;
  const patch = (p: { name?: string; values?: Record<string, string> }) => {
    if (!cur) return;
    setMine(a => a.map(x => (x.id === cur.id ? { ...x, ...p } : x)));
    pending.current = { ...(pending.current?.id === cur.id ? pending.current : { id: cur.id }), ...p };
    setMsg('Salvando...'); clearTimeout(timer.current); timer.current = window.setTimeout(flush, 700);
  };
  const create = async (t: SheetDoc) => {
    const r = await createSheet(t.id!, t.name, t.name + ' — minha cópia');
    if (r.error || !r.row) { setMsg(r.error); return; }
    setMine(a => [r.row!, ...a]); setOpen(r.row.id);
  };
  const back = async () => { clearTimeout(timer.current); await flush(); setOpen(null); };

  if (!loggedIn) return <div className="page-title"><div className="eyebrow">FICHAS</div><h1>Minhas fichas</h1><p>Entre na sua conta para criar e guardar suas fichas de personagem.</p><button className="primary" onClick={onLogin}>Entrar ou criar conta</button></div>;

  if (cur) return <div>
    <button className="secondary" onClick={back}>← Voltar às fichas</button>
    <div style={{ display: 'flex', gap: 8, margin: '14px 0', alignItems: 'center', flexWrap: 'wrap' }}>
      <input style={{ flex: 1, minWidth: 200 }} value={cur.name} onChange={e => patch({ name: e.target.value })} />
      <small className="muted">{msg}</small>
      <button className="danger" onClick={async () => { if (!window.confirm('Excluir esta ficha? Não dá para desfazer.')) return; pending.current = null; const e = await deleteSheet(cur.id); if (e) { setMsg(e); return; } setMine(a => a.filter(x => x.id !== cur.id)); setOpen(null); }}>Excluir ficha</button>
    </div>
    {tpl ? <SheetView sheet={tpl} values={cur.values || {}} canEdit onChange={(bid, v) => patch({ values: { ...(cur.values || {}), [bid]: v } })} />
      : <p className="muted">O modelo desta ficha não está mais disponível. Fale com o mestre.</p>}
  </div>;

  const ready = templates.filter(t => t.id);
  const viewing = all?.find(x => x.id === viewId);
  if (viewing) {
    const vt = templates.find(t => t.id === viewing.template_id);
    return <div>
      <button className="secondary" onClick={() => setViewId(null)}>← Voltar para todas as fichas</button>
      <h3 style={{ margin: '14px 0' }}>{viewing.name} <small className="muted">de {viewing.username || 'sem nome'} · {new Date(viewing.updated_at).toLocaleString('pt-BR')}</small></h3>
      {vt ? <SheetView sheet={vt} values={viewing.values || {}} /> : <p className="muted">O modelo desta ficha não está mais disponível.</p>}
    </div>;
  }
  const allShown = (all || []).filter(f => (f.name + ' ' + (f.username || '') + ' ' + (f.template_name || '')).toLowerCase().includes(allQ.toLowerCase()));
  return <div>
    <div className="page-title"><div className="eyebrow">FICHAS</div><h1>Fichas de personagem</h1></div>
    <h3>Modelos</h3>
    {ready.length === 0 && <p className="muted">Ainda não há modelos publicados.</p>}
    <div className="fichas-grid">{ready.map(t => <div className="ficha-card" key={t.id}><b>{t.name}</b><small>{Math.max(1, t.pages || 1)} página(s)</small><button className="primary" onClick={() => create(t)}>Criar minha cópia</button></div>)}</div>
    <h3 style={{ marginTop: 28 }}>Minhas fichas</h3>
    {loading && <p className="muted">Carregando...</p>}
    {!loading && mine.length === 0 && <p className="muted">Você ainda não criou nenhuma ficha.</p>}
    {msg && <p className="muted">{msg}</p>}
    <div className="fichas-grid">{mine.map(f => <button className="ficha-card" key={f.id} onClick={() => setOpen(f.id)}><b>{f.name}</b><small>{f.template_name || 'modelo'} · {new Date(f.updated_at).toLocaleDateString('pt-BR')}</small></button>)}</div>
    {staff && <div style={{ marginTop: 34 }}>
      <h3>Todas as fichas <small className="muted">(só proprietário, administradores e mestres)</small></h3>
      <div style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap' }}>
        <button className="secondary" onClick={loadAll}>{all ? 'Atualizar' : 'Mostrar todas as fichas'}</button>
        {all && <input placeholder="Buscar por ficha, jogador ou modelo..." value={allQ} onChange={e => setAllQ(e.target.value)} style={{ minWidth: 240 }} />}
      </div>
      {allMsg && <p className="muted">{allMsg}</p>}
      {all && all.length === 0 && !allMsg && <p className="muted">Ninguém salvou ficha ainda.</p>}
      <div className="fichas-grid">{allShown.map(f => <button className="ficha-card" key={f.id} onClick={() => setViewId(f.id)}><b>{f.name}</b><small>{f.username || 'sem nome'} · {f.template_name || 'modelo'}</small><small>{new Date(f.updated_at).toLocaleDateString('pt-BR')}</small></button>)}</div>
    </div>}
  </div>;
}
