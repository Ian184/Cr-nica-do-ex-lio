import { useState } from 'react';
import { Rich } from './rich';

export type SheetBlock = { id: string; type: string; x: number; y: number; w: number; h: number; content: string; title?: string; page?: number };
export type SheetDoc = { id?: string; name: string; blocks: SheetBlock[]; pages?: number };

// Conteúdo de um elemento da ficha. Sem canEdit = só leitura (ou pré-visualização no construtor).
export function BlockBody({ b, value, canEdit, onChange }: { b: SheetBlock; value: string; canEdit?: boolean; onChange?: (v: string) => void }) {
  const [tbl, setTbl] = useState(false);
  const set = (v: string) => onChange?.(v);
  if (b.type === 'heading') return <h3>{b.content}</h3>;
  if (b.type === 'text') return canEdit ? <textarea value={value} onChange={e => set(e.target.value)} /> : <div className="rich"><Rich text={value} /></div>;
  if (b.type === 'field') return <div className="fake-field"><small>{b.title || 'Campo'}</small>{canEdit ? <input value={value} onChange={e => set(e.target.value)} /> : <span>{value}</span>}</div>;
  if (b.type === 'image') return <div className="fake-image">{b.content ? <img src={b.content} alt="" /> : <span>{b.title || 'Imagem'}</span>}</div>;
  if (b.type === 'check') return <label className="fake-check"><input type="checkbox" checked={value === '1'} disabled={!canEdit} onChange={e => set(e.target.checked ? '1' : '0')} /> {b.title || 'Marcar'}</label>;
  if (b.type === 'bar') {
    const [c, m] = (value || '0/0').split('/');
    const cur = parseInt(c, 10) || 0, max = Math.max(0, parseInt(m, 10) || 0);
    const pct = max > 0 ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
    const put = (nc: number, nm: number) => set(`${nc}/${nm}`);
    return <div className="fake-bar"><small>{b.title || 'Barra'}</small>
      <div className="bar-track"><div className="bar-fill" style={{ width: pct + '%' }} /><span>{cur} / {max}</span></div>
      {canEdit && <div className="bar-ctl"><button onClick={() => put(cur - 1, max)}>−</button><input type="number" value={cur} onChange={e => put(parseInt(e.target.value, 10) || 0, max)} /><span>/</span><input type="number" value={max} onChange={e => put(cur, Math.max(0, parseInt(e.target.value, 10) || 0))} /><button onClick={() => put(cur + 1, max)}>+</button></div>}
    </div>;
  }
  if (b.type === 'counter') {
    const n = parseInt(value, 10) || 0;
    return <div className="fake-counter"><small>{b.title || 'Contador'}</small><div><button disabled={!canEdit} onClick={() => set(String(n - 1))}>−</button><b>{n}</b><button disabled={!canEdit} onClick={() => set(String(n + 1))}>+</button></div></div>;
  }
  return <div className="fake-table"><b>{b.title || 'Tabela'}</b>{canEdit && <button className="tbl-edit" onClick={() => setTbl(v => !v)}>✎</button>}
    {tbl && canEdit ? <textarea value={value} onChange={e => set(e.target.value)} /> : value.split('\\n').map((row, i) => <div key={i}>{row.split('|').map((c, j) => <span key={j}>{c}</span>)}</div>)}</div>;
}

// A ficha inteira (todas as páginas, uma abaixo da outra, como um PDF).
export function SheetView({ sheet, values, canEdit, onChange }: { sheet: SheetDoc; values: Record<string, string>; canEdit?: boolean; onChange?: (id: string, v: string) => void }) {
  const n = Math.max(1, sheet.pages || 1);
  return <div className="sheet-pages">{Array.from({ length: n }, (_, i) => <div key={i}>
    {n > 1 && <small className="page-cap">Página {i + 1} de {n}</small>}
    <div className="sheet-canvas">{sheet.blocks.filter(b => (b.page ?? 0) === i).map(b =>
      <div key={b.id} className="sheet-block" style={{ left: b.x + '%', top: b.y + '%', width: b.w + '%', minHeight: b.h + '%', cursor: 'default' }}>
        <BlockBody b={b} value={values[b.id] ?? b.content} canEdit={canEdit} onChange={v => onChange?.(b.id, v)} />
      </div>)}</div>
  </div>)}</div>;
}
