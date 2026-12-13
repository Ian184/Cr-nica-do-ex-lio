import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Lock, Unlock, ArrowUp, ArrowDown, Pencil, Eraser, MousePointer2, Trash2, UserPlus, SkipForward, Grid3x3, Dices, Eye, EyeOff, Hand, Users, Copy, LogOut, Calculator, Square, FileText } from 'lucide-react';
import { useRoom, newCode } from './room';
import { uploadImage, uploadState } from './media';
import { SheetView, SheetDoc } from './sheetview';
import { listMySheets, saveMySheet, MySheet } from './sheets-db';

type Layer = { id: string; kind: 'img' | 'token'; src: string; name: string; x: number; y: number; w: number; h: number; rot: number; locked: boolean; owner?: string; snap?: boolean; color?: string };
type Member = { id: string; name: string; init: number; img: string; master: boolean; sheetId?: string; sheetData?: Record<string, string>; copyId?: string; sheetPublic?: boolean };
type SheetLite = SheetDoc;
type Roll = { id: string; who: string; text: string; total: number; secret: boolean; crit: boolean; sides: number; die?: number };
type Stroke = { color: string; size: number; erase: boolean; pts: [number, number][] };
type Tool = 'move' | 'select' | 'pen' | 'erase';

const KEY = 'cronicas-mesa-v1';
const uid = () => Math.random().toString(36).slice(2, 9);
const DICE = [2, 4, 6, 8, 10, 12, 20, 100];
const ZMIN = 0.02, ZMAX = 20;
const COLORS = ['#ffffff', '#ff5252', '#ffb74d', '#ffee58', '#66bb6a', '#4fc3f7', '#ba68c8', '#000000'];
const safe = (u: string) => (u.startsWith('data:') && u.length > 50000 ? '' : u); // imagem local grande não cabe no Realtime

function load(): any { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch { return {}; } }
const GM: Member = { id: 'gm', name: 'Mestre', init: 0, img: '', master: true };


function evalExpr(src: string): number | null {
  const s = src.replace(/\s+/g, '').replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/');
  let i = 0;
  function num(): number | null { const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) return null; i += m[0].length; return parseFloat(m[0]); }
  function fac(): number | null {
    if (s[i] === '-') { i++; const v = fac(); return v === null ? null : -v; }
    if (s[i] === '+') { i++; return fac(); }
    if (s[i] === '(') { i++; const v = expr(); if (v === null || s[i] !== ')') return null; i++; return v; }
    return num();
  }
  function term(): number | null {
    let v = fac(); if (v === null) return null;
    while (s[i] === '*' || s[i] === '/') { const op = s[i++]; const r = fac(); if (r === null) return null; v = op === '*' ? v * r : v / r; }
    return v;
  }
  function expr(): number | null {
    let v = term(); if (v === null) return null;
    while (s[i] === '+' || s[i] === '-') { const op = s[i++]; const r = term(); if (r === null) return null; v = op === '+' ? v + r : v - r; }
    return v;
  }
  if (!s) return null;
  const v = expr();
  return v !== null && i === s.length && isFinite(v) ? v : null;
}

function Calc({ onClose }: { onClose: () => void }) {
  const [e, setE] = useState('');
  const [h, setH] = useState('');
  const add = (t: string) => { setE(x => x + t); setH(''); };
  const eq = () => { const v = evalExpr(e); if (v === null) { setH('Erro'); return; } setH(e + ' ='); setE(String(Number(v.toFixed(8)))); };
  const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '(', ')'];
  return <div className="mesa-ui mesa-calc">
    <div className="row"><b>Calculadora</b><button onClick={onClose}>×</button></div>
    <small className="hist">{h || ' '}</small>
    <input value={e} placeholder="2*(3+4)" onChange={ev => { setE(ev.target.value); setH(''); }} onKeyDown={ev => ev.key === 'Enter' && eq()} />
    <div className="keys">
      {keys.map(k => <button key={k} onClick={() => add(k)}>{k}</button>)}
      <button onClick={() => { setE(''); setH(''); }}>C</button>
      <button onClick={() => setE(x => x.slice(0, -1))}>⌫</button>
      <button onClick={() => add('+')}>+</button>
      <button className="on" onClick={eq}>=</button>
    </div>
  </div>;
}

type Fx = { id: string; die: number; total: number; text: string; crit: boolean; sides: number; who: string; secret: boolean };
const SHAPE: Record<number, number> = { 4: 3, 8: 4, 10: 5, 12: 5, 20: 6 };
function Die({ sides, value }: { sides: number; value: number }) {
  const cx = 60, cy = 60, r = 52;
  let shape: React.ReactNode;
  if (sides === 6) shape = <rect x="12" y="12" width="96" height="96" rx="14" />;
  else {
    const n = SHAPE[sides] || 8, rot = n === 4 ? 0 : -Math.PI / 2;
    const pts = Array.from({ length: n }, (_, i) => { const a = rot + (i * 2 * Math.PI) / n; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
    shape = <polygon points={pts} strokeLinejoin="round" />;
  }
  const t = String(value);
  return <svg viewBox="0 0 120 120" className="die-svg">{shape}{sides === 20 && <path d="M60 8 L105 86 L15 86 Z" className="die-in" />}
    <text x="60" y="62" textAnchor="middle" dominantBaseline="central" fontSize={t.length > 2 ? 30 : t.length > 1 ? 42 : 52}>{t}</text></svg>;
}
function RollFx({ fx, onClose }: { fx: Fx; onClose: () => void }) {
  const [val, setVal] = useState(fx.total);
  const [rolling, setRolling] = useState(true);
  useEffect(() => {
    const iv = setInterval(() => setVal(1 + Math.floor(Math.random() * Math.max(2, fx.die))), 70);
    const t1 = setTimeout(() => { clearInterval(iv); setVal(fx.crit ? fx.sides : fx.total); setRolling(false); }, 850);
    const t2 = setTimeout(onClose, fx.crit ? 3600 : 2300);
    return () => { clearInterval(iv); clearTimeout(t1); clearTimeout(t2); };
  }, []);
  return <div className={'rollfx' + (fx.crit ? ' crit' : '') + (rolling ? ' rolling' : ' landed')} onClick={onClose}>
    <div className="die-wrap">
      <Die sides={fx.die} value={val} />
      {fx.crit && !rolling && <div className="burst">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ ['--a' as any]: `${i * 22.5}deg` }} />)}</div>}
    </div>
    {!rolling && <div className="rollfx-text">{fx.crit && <b className="crit-title">CRÍTICO!</b>}<span>{fx.secret && '🔒 '}{fx.who}: {fx.text} = <b>{fx.total}</b></span></div>}
  </div>;
}

type Props = { sheets: SheetLite[]; onOpenEditor: () => void; visible: boolean; userName: string; canHost: boolean; initialCode: string };

export default function MesaDigital({ sheets, onOpenEditor, visible, userName, canHost, initialCode }: Props) {
  const saved = useRef(load()).current;
  const [layers, setLayers] = useState<Layer[]>(saved.layers || []);
  const [strokes, setStrokes] = useState<Stroke[]>(saved.strokes || []);
  const [members, setMembers] = useState<Member[]>(saved.members || [GM]);
  const [turn, setTurn] = useState<number>(saved.turn || 0);
  const [rolls, setRolls] = useState<Roll[]>(saved.rolls || []);
  const [grid, setGrid] = useState<number>(saved.grid ?? 50);
  const [showGrid, setShowGrid] = useState(true);
  const [view, setView] = useState({ x: 0, y: 0, z: 1 });
  const [tool, setTool] = useState<Tool>('move');
  const [color, setColor] = useState('#ff5252');
  const [size, setSize] = useState(4);
  const [sel, setSel] = useState<string | null>(null);
  const [asMaster, setAsMaster] = useState(true);
  const [secret, setSecret] = useState(false);
  const [count, setCount] = useState(1);
  const [custom, setCustom] = useState(30);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [fx, setFx] = useState<Fx | null>(null);
  const [multi, setMulti] = useState<string[]>([]);
  const [allowAdd, setAllowAdd] = useState(true);
  const [mq, setMq] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [sheetsPanel, setSheetsPanel] = useState(false);
  const [msg, setMsg] = useState('');
  const [sheetOf, setSheetOf] = useState<string | null>(null);
  const [allowDraw, setAllowDraw] = useState(true);
  const [roomSheets, setRoomSheets] = useState<SheetLite[]>([]);
  const [nameIn, setNameIn] = useState(() => localStorage.getItem('cronicas-name') || '');
  const [codeIn, setCodeIn] = useState(initialCode || '');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const stage = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const imgIn = useRef<HTMLInputElement>(null);
  const tokIn = useRef<HTMLInputElement>(null);
  const memIn = useRef<HTMLInputElement>(null);
  const memTarget = useRef<string | null>(null);
  const drag = useRef<any>(null);
  const cur = useRef<Stroke | null>(null);
  const pressTimer = useRef<number>(0);
  const lastMove = useRef(0);
  const roomRef = useRef<any>(null);
  const layersRef = useRef(layers); layersRef.current = layers;
  const membersRef = useRef(members); membersRef.current = members;
  const allowRef = useRef(allowDraw); allowRef.current = allowDraw;
  const allowAddRef = useRef(allowAdd); allowAddRef.current = allowAdd;
  const clip = useRef<Layer[]>([]);
  const undoStack = useRef<{ layers: Layer[]; members: Member[]; strokes: Stroke[] }[]>([]);
  const lastUndo = useRef(0);
  const mqRef = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  const stateRef = useRef<any>({});
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<any>(null);
  const [formula, setFormula] = useState('');
  const [calc, setCalc] = useState(false);
  const editing = useRef<{ mid: string; until: number } | null>(null);
  const [myCopies, setMyCopies] = useState<MySheet[]>([]);

  // ---------- sala (multiplayer) ----------
  const pushState = () => {
    const s = stateRef.current;
    const body = { layers: s.layers.map((l: Layer) => ({ ...l, src: safe(l.src) })), members: s.members.map((m: Member) => ({ ...m, img: safe(m.img) })), turn: s.turn, grid: s.grid, allowDraw: s.allowDraw, allowAdd: s.allowAdd, sheets: s.sheets };
    if (JSON.stringify(body).length > 240000) { setMsg(`A mesa está grande demais para sincronizar (${s.layers.length} peças). Reduza as peças ou junte blocos em uma imagem só.`); return; }
    roomRef.current?.send('state', body);
  };
  const pushStrokes = () => {
    let buf: Stroke[] = [], n = 0, first = true;
    const flush = () => { roomRef.current?.send('strokes', { reset: first, list: buf }); first = false; buf = []; n = 0; };
    for (const s of stateRef.current.strokes as Stroke[]) { const k = s.pts.length * 14 + 60; if (n + k > 150000 && buf.length) flush(); buf.push(s); n += k; }
    flush();
  };
  const onEvent = (ev: string, d: any, from: string) => {
    const r = roomRef.current, me = r?.me(); if (!me) return;
    const fromHost = r.isHostId(from);
    if (ev === '_ready') { if (!me.isHost) r.send('syncreq'); return; }
    if (ev === 'syncreq') { if (me.isHost) { pushState(); pushStrokes(); } return; }
    if (ev === 'end') { if (fromHost && !me.isHost) r.end(); return; }
    if (ev === 'state' && fromHost && !me.isHost) {
      setLayers(prev => d.layers.map((l: Layer) => (drag.current?.type === 'layer' && drag.current.id === l.id ? prev.find(p => p.id === l.id) || l : l)));
      setMembers(prev => d.members.map((m: Member) => (editing.current && editing.current.mid === m.id && Date.now() < editing.current.until ? { ...m, sheetData: prev.find(p => p.id === m.id)?.sheetData } : m))); setTurn(d.turn); setGrid(d.grid); setAllowDraw(d.allowDraw); setAllowAdd(d.allowAdd !== false); setRoomSheets(d.sheets || []);
    } else if (ev === 'strokes' && fromHost && !me.isHost) {
      setStrokes(a => (d.reset ? d.list : [...a, ...d.list]));
    } else if (ev === 'clear' && fromHost) {
      setStrokes([]);
    } else if (ev === 'move') {
      const L = layersRef.current.find(l => l.id === d.id);
      if (!L || (!fromHost && (L.owner !== from || L.locked))) return;
      setLayers(a => a.map(l => (l.id === d.id ? { ...l, x: d.x, y: d.y } : l)));
    } else if (ev === 'sheetedit') {
      const L = layersRef.current.find(l => l.id === d.mid);
      if (!fromHost && (!L || L.owner !== from)) return;
      setMembers(a => a.map(m => (m.id === d.mid ? { ...m, sheetData: { ...(m.sheetData || {}), [d.bid]: d.val } } : m)));
    } else if (ev === 'sheetcopy') {
      const L = layersRef.current.find(l => l.id === d.mid);
      if (!fromHost && (!L || L.owner !== from)) return;
      setMembers(a => a.map(m => (m.id === d.mid ? { ...m, copyId: d.copyId } : m)));
    } else if (ev === 'moves' && fromHost) {
      setLayers(a => a.map(l => { const q = (d.list || []).find((x: any) => x.id === l.id); return q ? { ...l, x: q.x, y: q.y } : l; }));
    } else if (ev === 'addlayer') {
      if (!me.isHost || !allowAddRef.current || !d.layer) return;
      const l = d.layer as Layer;
      if (typeof l.id !== 'string' || (l.src && !/^https?:/.test(l.src))) return;
      if (layersRef.current.filter(x => x.owner === from).length >= 30) return;
      const tok = l.kind === 'token', lim = tok ? 1200 : 6000;
      const lay: Layer = { id: l.id, kind: tok ? 'token' : 'img', src: l.src || '', name: String(l.name || '').slice(0, 40), x: +l.x || 0, y: +l.y || 0, w: Math.min(Math.max(+l.w || 50, 4), lim), h: Math.min(Math.max(+l.h || 50, 4), lim), rot: 0, locked: false, owner: from };
      setLayers(a => (a.some(x => x.id === lay.id) ? a : [...a, lay]));
      if (tok) setMembers(m => (m.some(x => x.id === lay.id) ? m : [...m, { id: lay.id, name: lay.name || 'Token', init: 0, img: lay.src, master: false }]));
    } else if (ev === 'dellayer') {
      const L = layersRef.current.find(l => l.id === d.id);
      if (!L || (!fromHost && L.owner !== from)) return;
      setLayers(a => a.filter(l => l.id !== d.id)); setMembers(m => m.filter(x => x.id !== d.id || x.master));
    } else if (ev === 'sheetlink') {
      const L = layersRef.current.find(l => l.id === d.mid);
      if (!me.isHost || !allowAddRef.current || !L || L.owner !== from) return;
      setMembers(a => a.map(m => (m.id === d.mid ? { ...m, sheetId: String(d.sheetId) } : m)));
    } else if (ev === 'sheetvis') {
      const L = layersRef.current.find(l => l.id === d.mid);
      if (!fromHost && (!L || L.owner !== from)) return;
      setMembers(a => a.map(m => (m.id === d.mid ? { ...m, sheetPublic: !!d.pub } : m)));
    } else if (ev === 'stroke') {
      if (fromHost || allowRef.current) setStrokes(a => [...a, d]);
    } else if (ev === 'roll') {
      setRolls(a => [d, ...a].slice(0, 50));
      setFx({ id: d.id, die: d.die || d.sides || 20, total: d.total, text: d.text, crit: !!d.crit, sides: d.sides || 0, who: d.who, secret: false });
    }
  };
  const room = useRoom(onEvent); roomRef.current = room;
  const inRoom = !!room.info;
  const gm = !inRoom || room.info!.isHost;
  const myId = room.info?.myId || 'local';
  const master = inRoom ? gm : asMaster;
  const canDraw = gm || allowDraw;
  const canAdd = gm || allowAdd;
  const sheetsSrc = inRoom && !gm ? roomSheets : sheets;

  const linked = (): SheetLite[] => {
    const out: SheetLite[] = [];
    members.forEach(m => { const f = sheets.find(x => x.id === m.sheetId); if (f && !out.includes(f)) out.push({ ...f, blocks: f.blocks.map(b => (b.type === 'image' && b.content.startsWith('data:') ? { ...b, content: '' } : b)) }); });
    return out;
  };
  stateRef.current = { layers, members, turn, grid, allowDraw, allowAdd, strokes, sheets: linked() };

  // o mestre publica o estado (com atraso curto) sempre que algo muda
  useEffect(() => {
    if (!inRoom || !gm || room.status !== 'on') return;
    const t = setTimeout(pushState, 180);
    return () => clearTimeout(t);
  }, [layers, members, turn, grid, allowDraw, allowAdd, room.status]);

  // jogador numa sala não sobrescreve a mesa local salva
  useEffect(() => {
    if (inRoom && !gm) return;
    try { localStorage.setItem(KEY, JSON.stringify({ layers, strokes, members, turn, rolls: rolls.slice(0, 50), grid })); }
    catch { setMsg('Armazenamento local cheio. Use imagens menores.'); }
  }, [layers, strokes, members, turn, rolls, grid, inRoom, gm]);

  useEffect(() => { // reentrada automática após recarregar a página
    if (room.info) return;
    try { const r = JSON.parse(sessionStorage.getItem('cronicas-room') || 'null'); if (r) room.join(r.code, r.name, !!r.host); } catch { /* ignore */ }
  }, []);
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(''), 3500); return () => clearTimeout(t); } }, [msg]);
  useEffect(() => { const c = () => setMenu(null); window.addEventListener('click', c); return () => window.removeEventListener('click', c); }, []);
  useEffect(() => { if (!room.goneAt) return; const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, [room.goneAt]);

  const restoreLocal = () => {
    const s = load();
    setLayers(s.layers || []); setStrokes(s.strokes || []); setMembers(s.members || [GM]); setTurn(s.turn || 0); setRolls(s.rolls || []); setGrid(s.grid ?? 50); setRoomSheets([]);
  };
  const migrate = async () => { // imagens antigas (dados locais) viram links no Supabase antes de abrir a sala
    const up = async (src: string, kind: 'img' | 'token') => {
      if (!src.startsWith('data:')) return src;
      try { return await uploadImage(await (await fetch(src)).blob(), kind, 'host'); } catch { return src; }
    };
    setLayers(await Promise.all(layersRef.current.map(async l => ({ ...l, src: await up(l.src, l.kind) }))));
    setMembers(await Promise.all(membersRef.current.map(async m => (m.img ? { ...m, img: await up(m.img, 'token') } : m))));
  };
  const createRoom = async () => {
    setBusy(true); uploadState.failed = false;
    await migrate(); setBusy(false);
    if (uploadState.failed) setMsg('Algumas imagens não subiram para o Supabase (o bucket "mesa" existe?). Os jogadores podem não vê-las.');
    setAllowDraw(true); setAllowAdd(true); room.join(newCode(), userName || 'Mestre', true);
  };
  const joinRoom = () => {
    const code = codeIn.trim().toUpperCase(), name = (userName || nameIn).trim();
    if (code.length < 4) return setMsg('Digite o código da sala.');
    if (!name) return setMsg('Digite seu nome.');
    localStorage.setItem('cronicas-name', name); room.join(code, name, false);
  };
  const leaveRoom = async () => {
    const wasPlayer = inRoom && !gm;
    if (inRoom && gm && room.status === 'on') await room.send('end');
    room.leave(); if (wasPlayer) restoreLocal();
  };
  const copyInvite = () => {
    const url = `${window.location.origin}${window.location.pathname}#mesa=${room.info!.code}`;
    navigator.clipboard?.writeText(url).then(() => setMsg('Link de convite copiado!'), () => setMsg(url));
  };

  // ---------- desenho (canvas em coordenadas do mundo) ----------
  const draw = () => {
    const c = cvs.current, s = stage.current; if (!c || !s) return;
    const w = s.clientWidth, h = s.clientHeight;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d')!; g.clearRect(0, 0, w, h);
    g.save(); g.translate(view.x, view.y); g.scale(view.z, view.z);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const st of [...strokes, ...(cur.current ? [cur.current] : [])]) {
      g.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over';
      g.strokeStyle = st.color; g.lineWidth = st.size * (st.erase ? 4 : 1);
      g.beginPath(); st.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      if (st.pts.length === 1) g.lineTo(st.pts[0][0] + 0.01, st.pts[0][1]);
      g.stroke();
    }
    g.restore();
  };
  useEffect(draw, [strokes, view]);
  useEffect(() => { if (visible) requestAnimationFrame(draw); }, [visible]);
  useEffect(() => { const f = () => draw(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); });

  const toWorld = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = stage.current!.getBoundingClientRect();
    return [(e.clientX - r.left - view.x) / view.z, (e.clientY - r.top - view.y) / view.z];
  };

  // ---------- ponteiro no palco ----------
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.mesa-ui')) return;
    const lid = (e.target as HTMLElement).closest('[data-lid]')?.getAttribute('data-lid');
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) { // dois dedos: pinça (imagem selecionada = muda o tamanho; senão = zoom do mapa)
      drag.current = null; cur.current = null; draw();
      const [pa, pb] = [...pointers.current.values()]; const r = stage.current!.getBoundingClientRect();
      const L = gm && sel ? layersRef.current.find(l => l.id === sel && !l.locked) : undefined;
      pinch.current = { d0: Math.hypot(pa.x - pb.x, pa.y - pb.y) || 1, v0: view, mx: (pa.x + pb.x) / 2 - r.left, my: (pa.y + pb.y) / 2 - r.top, layer: L ? { id: L.id, w: L.w, kind: L.kind } : null };
      return;
    }
    if (pointers.current.size > 2) return;
    if (tool === 'pen' || tool === 'erase') { if (!canDraw) return; cur.current = { color, size: size / view.z, erase: tool === 'erase', pts: [toWorld(e)] }; draw(); return; }
    const L = layers.find(l => l.id === lid);
    if (L) {
      if (gm && (e.shiftKey || e.ctrlKey || e.metaKey)) { // Shift/Ctrl + clique: soma ou tira da seleção
        const base = multi.length ? multi : sel ? [sel] : [];
        const n = base.includes(L.id) ? base.filter(i => i !== L.id) : [...base, L.id];
        setMulti(n); setSel(n[n.length - 1] ?? null); return;
      }
      const mine = gm || L.owner === myId;
      if (mine && !multi.includes(L.id)) pick(L.id);
      if (!L.locked && mine) {
        const ids = gm && multi.length > 1 && multi.includes(L.id) ? multi : [L.id];
        const origins: Record<string, [number, number]> = {};
        ids.forEach(i => { const q = layers.find(l => l.id === i); if (q) origins[i] = [q.x, q.y]; });
        drag.current = { type: 'layer', id: L.id, ids, origins, sx: e.clientX, sy: e.clientY, pushed: false };
      }
      return;
    }
    if (gm && (tool === 'select' || e.shiftKey)) { // arrastar e selecionar
      const r = stage.current!.getBoundingClientRect(); const x0 = e.clientX - r.left, y0 = e.clientY - r.top;
      drag.current = { type: 'marquee', x0, y0 }; mqRef.current = { x0, y0, x1: x0, y1: y0 }; setMq(mqRef.current); return;
    }
    pick(null); drag.current = { type: 'pan', sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y };
  };
  const onMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const P = pinch.current;
    if (P && pointers.current.size >= 2) {
      const [pa, pb] = [...pointers.current.values()]; const k = (Math.hypot(pa.x - pb.x, pa.y - pb.y) || 1) / P.d0;
      if (P.layer) { const w = Math.max(P.layer.kind === 'token' ? 20 : 1, Math.min(P.layer.kind === 'token' ? 1200 : 40000, P.layer.w * k)); upd(P.layer.id, { w, h: w }); }
      else {
        const r = stage.current!.getBoundingClientRect(); const z = Math.max(ZMIN, Math.min(ZMAX, P.v0.z * k)); const kk = z / P.v0.z;
        const mx = (pa.x + pb.x) / 2 - r.left, my = (pa.y + pb.y) / 2 - r.top;
        setView({ z, x: mx - (P.mx - P.v0.x) * kk, y: my - (P.my - P.v0.y) * kk });
      }
      return;
    }
    if (cur.current) { cur.current.pts.push(toWorld(e)); draw(); return; }
    const d = drag.current; if (!d) return;
    if (d.type === 'marquee') {
      const r = stage.current!.getBoundingClientRect();
      mqRef.current = { x0: d.x0, y0: d.y0, x1: e.clientX - r.left, y1: e.clientY - r.top }; setMq(mqRef.current); return;
    }
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (d.type === 'pan') { setView(v => ({ ...v, x: d.ox + dx, y: d.oy + dy })); return; }
    if (!d.pushed) { pushUndo(); d.pushed = true; }
    const wx = dx / view.z, wy = dy / view.z;
    setLayers(ls => ls.map(l => (d.origins[l.id] ? { ...l, x: d.origins[l.id][0] + wx, y: d.origins[l.id][1] + wy } : l)));
    if (inRoom && Date.now() - lastMove.current > 60) {
      lastMove.current = Date.now();
      if (d.ids.length === 1) room.send('move', { id: d.id, x: d.origins[d.id][0] + wx, y: d.origins[d.id][1] + wy });
      else room.send('moves', { list: d.ids.map((i: string) => ({ id: i, x: d.origins[i][0] + wx, y: d.origins[i][1] + wy })) });
    }
  };
  const onUp = (e?: React.PointerEvent) => {
    if (e) { pointers.current.delete(e.pointerId); if (pinch.current) { if (pointers.current.size < 2) pinch.current = null; return; } }
    if (cur.current) {
      const st = cur.current; cur.current = null; pushUndo();
      const q: Stroke = { ...st, pts: st.pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10] as [number, number]) };
      setStrokes(a => [...a, q]); if (inRoom) room.send('stroke', q);
    }
    const d = drag.current;
    if (d?.type === 'marquee') {
      const m = mqRef.current; mqRef.current = null; setMq(null);
      if (m) {
        const x0 = (Math.min(m.x0, m.x1) - view.x) / view.z, x1 = (Math.max(m.x0, m.x1) - view.x) / view.z;
        const y0 = (Math.min(m.y0, m.y1) - view.y) / view.z, y1 = (Math.max(m.y0, m.y1) - view.y) / view.z;
        const ids = layersRef.current.filter(l => l.x < x1 && l.x + l.w > x0 && l.y < y1 && l.y + l.h > y0).map(l => l.id);
        setMulti(ids); setSel(ids[ids.length - 1] ?? null);
      }
    } else if (d?.type === 'layer') {
      const out = (d.ids as string[]).map(id => layersRef.current.find(l => l.id === id)).filter(Boolean).map(l => {
        const L = l as Layer; let { x, y } = L;
        if (grid > 0 && (L.snap ?? L.kind === 'token')) { x = Math.round(x / grid) * grid; y = Math.round(y / grid) * grid; }
        return { id: L.id, x, y };
      });
      setLayers(ls => ls.map(l => { const o = out.find(q => q.id === l.id); return o ? { ...l, x: o.x, y: o.y } : l; }));
      if (inRoom && out.length) { if (out.length === 1) room.send('move', out[0]); else room.send('moves', { list: out }); }
    }
    drag.current = null;
  };
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const h = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('.log')) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(); const mx = e.clientX - r.left, my = e.clientY - r.top;
      setView(v => { const z = Math.max(ZMIN, Math.min(ZMAX, v.z * (e.deltaY < 0 ? 1.1 : 0.9))); const k = z / v.z; return { z, x: mx - (mx - v.x) * k, y: my - (my - v.y) * k }; });
    };
    el.addEventListener('wheel', h, { passive: false });
    return () => el.removeEventListener('wheel', h);
  }, []);

  // ---------- camadas ----------
  const pick = (id: string | null) => { setSel(id); setMulti(id ? [id] : []); };
  const selIds = () => (multi.length ? multi : sel ? [sel] : []);
  const pushUndo = () => {
    const t = Date.now(); if (t - lastUndo.current < 500) return; lastUndo.current = t;
    undoStack.current.push({ layers: layersRef.current, members: membersRef.current, strokes: stateRef.current.strokes });
    if (undoStack.current.length > 60) undoStack.current.shift();
  };
  const undo = () => {
    const st = undoStack.current.pop(); if (!st) { setMsg('Nada para desfazer.'); return; }
    lastUndo.current = 0;
    const strokesChanged = st.strokes !== stateRef.current.strokes;
    setLayers(st.layers); setMembers(st.members); setStrokes(st.strokes); pick(null);
    if (inRoom && strokesChanged) setTimeout(pushStrokes, 80);
  };
  const addLayer = async (kind: 'img' | 'token', f?: File, idx = 0) => {
    if (!f || !canAdd) return;
    try {
      uploadState.failed = false;
      const src = await uploadImage(f, kind, room.info?.code || 'local');
      if (inRoom && uploadState.failed) setMsg('A imagem não subiu para o Supabase (o bucket "mesa" existe?). Os jogadores podem não vê-la.');
      const cx = (stage.current!.clientWidth / 2 - view.x) / view.z, cy = (stage.current!.clientHeight / 2 - view.y) / view.z;
      const sz = kind === 'img' ? 400 : grid || 50;
      const l: Layer = { id: uid(), kind, src, name: f.name.replace(/\.[^.]+$/, ''), x: cx - sz / 2 + idx * (sz + 10), y: cy - sz / 2, w: sz, h: sz, rot: 0, locked: false, ...(gm ? {} : { owner: myId }) };
      if (gm) pushUndo();
      setLayers(a => [...a, l]); pick(l.id);
      if (kind === 'token') setMembers(m => [...m, { id: l.id, name: l.name, init: 0, img: src, master: false }]);
      if (inRoom && !gm) room.send('addlayer', { layer: l });
    } catch { setMsg('Não foi possível enviar a imagem.'); }
  };
  const addMany = async (kind: 'img' | 'token', files: FileList | null) => { if (!files) return; let i = 0; for (const f of Array.from(files)) await addLayer(kind, f, i++); };
  const [blockColor, setBlockColor] = useState('#8d6e63');
  const addBlock = () => {
    if (!gm) return;
    const sz = grid || 50, cx = (stage.current!.clientWidth / 2 - view.x) / view.z, cy = (stage.current!.clientHeight / 2 - view.y) / view.z;
    const x = grid > 0 ? Math.round((cx - sz / 2) / grid) * grid : cx - sz / 2, y = grid > 0 ? Math.round((cy - sz / 2) / grid) * grid : cy - sz / 2;
    const l: Layer = { id: uid(), kind: 'img', src: '', name: 'Bloco', color: blockColor, x, y, w: sz, h: sz, rot: 0, locked: false, snap: true };
    pushUndo(); setLayers(a => [...a, l]); pick(l.id);
  };
  const dup = (id: string) => { const L = layersRef.current.find(l => l.id === id); if (!L) return; pushUndo(); const n: Layer = { ...L, id: uid(), x: L.x + (grid || L.w), locked: false }; setLayers(a => [...a, n]); pick(n.id); };
  const upd = (id: string, p: Partial<Layer>) => { pushUndo(); setLayers(a => a.map(l => l.id === id ? { ...l, ...p } : l)); };
  const order = (id: string, dir: 1 | -1) => { pushUndo(); setLayers(a => { const i = a.findIndex(l => l.id === id), j = i + dir; if (i < 0 || j < 0 || j >= a.length) return a; const b = [...a]; [b[i], b[j]] = [b[j], b[i]]; return b; }); };
  const removeSel = () => {
    const ids = selIds(); if (!ids.length) return;
    if (!gm) { // jogador: só apaga as próprias peças
      const mine = layersRef.current.filter(l => ids.includes(l.id) && l.owner === myId).map(l => l.id);
      if (!mine.length) return;
      setLayers(a => a.filter(l => !mine.includes(l.id))); setMembers(m => m.filter(x => !mine.includes(x.id) || x.master));
      mine.forEach(id => room.send('dellayer', { id })); pick(null); return;
    }
    pushUndo(); setLayers(a => a.filter(l => !ids.includes(l.id))); setMembers(m => m.filter(x => !ids.includes(x.id) || x.master)); pick(null);
  };
  const copySel = () => { const ids = selIds(); clip.current = layersRef.current.filter(l => ids.includes(l.id)).map(l => ({ ...l })); if (clip.current.length) setMsg(`${clip.current.length} peça(s) copiada(s)`); };
  const pasteClip = () => {
    if (!gm || !clip.current.length) return;
    pushUndo(); const off = grid || 20;
    const made = clip.current.map(l => ({ ...l, id: uid(), x: l.x + off, y: l.y + off, locked: false }));
    clip.current = clip.current.map(l => ({ ...l, x: l.x + off, y: l.y + off }));
    setLayers(a => [...a, ...made]);
    setMembers(m => [...m, ...made.filter(l => l.kind === 'token').map(l => ({ id: l.id, name: l.name, init: 0, img: l.src, master: false }))]);
    setMulti(made.map(l => l.id)); setSel(made[made.length - 1].id);
  };
  keyRef.current = (e: KeyboardEvent) => {
    if (!visible || sheetOf) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (k === 'delete' || k === 'backspace') { if (selIds().length) { e.preventDefault(); removeSel(); } return; }
    if (k === 'escape') { pick(null); setMenu(null); return; }
    if (!gm || !mod) return;
    if (k === 'c') { copySel(); e.preventDefault(); }
    else if (k === 'x') { copySel(); removeSel(); e.preventDefault(); }
    else if (k === 'v') { pasteClip(); e.preventDefault(); }
    else if (k === 'z') { undo(); e.preventDefault(); }
    else if (k === 'a') { const ids = layersRef.current.map(l => l.id); setMulti(ids); setSel(ids[ids.length - 1] ?? null); e.preventDefault(); }
  };
  useEffect(() => { const h = (e: KeyboardEvent) => keyRef.current(e); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);
  const S = gm && multi.length <= 1 ? layers.find(l => l.id === sel) : undefined;

  // ---------- dados ----------
  type Term = { n: number; s: number; sign: 1 | -1 };
  const doRoll = (terms: Term[], mod: number) => {
    const res = terms.map(t => ({ ...t, rs: Array.from({ length: t.n }, () => 1 + Math.floor(Math.random() * t.s)) }));
    const total = res.reduce((acc, t) => acc + t.sign * t.rs.reduce((x, y) => x + y, 0), mod);
    const isSecret = master && secret;
    const hits = res.filter(t => t.sign === 1 && t.s >= 4 && t.rs.some(v => v === t.s));
    const critSides = hits.length ? Math.max(...hits.map(t => t.s)) : 0;
    const multi = res.length > 1;
    const text = res.map((t, i) => (i ? (t.sign < 0 ? ' - ' : ' + ') : (t.sign < 0 ? '-' : '')) + `${t.n}d${t.s}${t.n > 1 || multi ? ' [' + t.rs.join(', ') + ']' : ''}`).join('') + (mod ? (mod > 0 ? ' + ' : ' - ') + Math.abs(mod) : '');
    const die = Math.max(...terms.map(t => t.s));
    const r: Roll = { id: uid(), who: inRoom ? room.info!.name : master ? 'Mestre' : 'Jogador', text, total, secret: isSecret, crit: critSides > 0, sides: critSides, die };
    setRolls(a => [r, ...a].slice(0, 50));
    setFx({ id: r.id, die, total, text, crit: critSides > 0, sides: critSides, who: r.who, secret: isSecret });
    if (inRoom && !isSecret) room.send('roll', r);
  };
  const roll = (sides: number) => doRoll([{ n: Math.max(1, Math.min(50, count)), s: sides, sign: 1 }], 0);
  const parseFormula = (src: string): { terms: Term[]; mod: number } | null => {
    const f = src.replace(/\s+/g, '').replace(/,/g, '+').toLowerCase(); if (!f) return null;
    const re = /([+-]?)(?:(\d*)d(\d+)|(\d+))/y; let i = 0, mod = 0; const terms: Term[] = [];
    while (i < f.length) {
      re.lastIndex = i; const m = re.exec(f); if (!m) return null;
      if (i > 0 && !m[1]) return null; i = re.lastIndex;
      const sign: 1 | -1 = m[1] === '-' ? -1 : 1;
      if (m[3]) { const n = m[2] ? +m[2] : 1, sd = +m[3]; if (n < 1 || n > 50 || sd < 2 || sd > 1000) return null; terms.push({ n, s: sd, sign }); }
      else mod += sign * +m[4];
    }
    return terms.length > 0 && terms.length <= 8 ? { terms, mod } : null;
  };
  const rollFormula = () => { const p = parseFormula(formula); if (!p) { setMsg('Fórmula inválida. Exemplo: 1d4+1d8+2'); return; } doRoll(p.terms, p.mod); };

  // ---------- iniciativa ----------
  const sorted = [...members].sort((a, b) => b.init - a.init);
  const ordered = [...sorted.filter(m => !m.master), ...sorted.filter(m => m.master)];
  const nextTurn = () => setTurn(t => (t + 1) % Math.max(1, ordered.length));
  const upM = (id: string, p: Partial<Member>) => setMembers(a => a.map(m => m.id === id ? { ...m, ...p } : m));
  const move = (id: string, dir: -1 | 1) => setMembers(a => {
    const o = [...a].sort((x, y) => y.init - x.init).filter(m => !m.master), i = o.findIndex(m => m.id === id), j = i + dir;
    if (j < 0 || j >= o.length) return a; const A = o[i], B = o[j]; const t = A.init;
    return a.map(m => m.id === A.id ? { ...m, init: B.init === t ? t + (dir === -1 ? 1 : -1) : B.init } : m.id === B.id ? { ...m, init: t } : m);
  });
  const longPress = (id: string) => (e: React.PointerEvent) => { const x = e.clientX, y = e.clientY; pressTimer.current = window.setTimeout(() => setMenu({ id, x, y }), 550); };
  const cancelPress = () => clearTimeout(pressTimer.current);
  const M = menu && members.find(m => m.id === menu.id);
  const sheetM = sheetOf ? members.find(m => m.id === sheetOf) : undefined;
  const linkedSheet = sheetM?.sheetId ? sheetsSrc.find(f => f.id === sheetM.sheetId) : undefined;
  const canEdit = !!sheetM && (!inRoom || gm || layers.find(l => l.id === sheetM.id)?.owner === myId);
  const setVal = (bid: string, val: string) => {
    if (!sheetM) return;
    setMembers(a => a.map(m => (m.id === sheetM.id ? { ...m, sheetData: { ...(m.sheetData || {}), [bid]: val } } : m)));
    if (inRoom) { editing.current = { mid: sheetM.id, until: Date.now() + 1500 }; if (!gm) room.send('sheetedit', { mid: sheetM.id, bid, val }); }
  };
  useEffect(() => { if (sheetOf) listMySheets().then(setMyCopies); }, [sheetOf]);
  const importCopy = (cid: string) => {
    const c = myCopies.find(x => x.id === cid); if (!c || !sheetM) return;
    if (gm) { setMembers(a => a.map(m => (m.id === sheetM.id ? { ...m, sheetId: c.template_id, sheetData: { ...c.values }, copyId: c.id } : m))); return; }
    Object.entries(c.values || {}).forEach(([k, v]) => setVal(k, v as string));
    setMembers(a => a.map(m => (m.id === sheetM.id ? { ...m, copyId: c.id } : m)));
    room.send('sheetcopy', { mid: sheetM.id, copyId: c.id });
  };
  const saveCopy = async () => { if (!sheetM?.copyId) return; const e = await saveMySheet(sheetM.copyId, sheetM.sheetData || {}); setMsg(e || 'Salvo na sua ficha!'); };
  const copyOptions = myCopies.filter(c => gm || c.template_id === sheetM?.sheetId);
  const ownerOf = (id: string) => layers.find(l => l.id === id)?.owner;
  const canSee = (m: Member) => !inRoom || gm || ownerOf(m.id) === myId || !!m.sheetPublic;
  const viewable = !sheetM || canSee(sheetM);
  const setPublic = (v: boolean) => { if (!sheetM) return; upM(sheetM.id, { sheetPublic: v }); if (inRoom && !gm) room.send('sheetvis', { mid: sheetM.id, pub: v }); };
  const pickTemplate = (sid: string) => { if (!sheetM) return; upM(sheetM.id, { sheetId: sid }); if (inRoom && !gm) room.send('sheetlink', { mid: sheetM.id, sheetId: sid }); };
  const rowsList = members.filter(m => (gm ? true : !!m.sheetId && canSee(m)));
  const goneSecs = room.goneAt ? Math.max(0, Math.ceil((room.goneAt - now) / 1000)) : 0;

  return <div className="mesa">
    <div className="mesa-stage" ref={stage} style={{ touchAction: 'none', cursor: tool === 'move' ? 'grab' : 'crosshair' }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <div className="mesa-world" style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.z})` }}>
        {showGrid && grid > 0 && grid * view.z >= 4 && <div className="mesa-grid" style={{ backgroundSize: `${grid}px ${grid}px` }} />}
        {layers.map(l => <div key={l.id} data-lid={l.id} className={'mesa-layer ' + l.kind + (multi.includes(l.id) || sel === l.id ? ' sel' : '')}
          style={{ left: l.x, top: l.y, width: l.w, height: l.h, transform: `rotate(${l.rot}deg)`, pointerEvents: tool === 'move' ? 'auto' : 'none' }}>
          {l.color ? <div style={{ width: '100%', height: '100%', background: l.color }} /> : l.src && <img src={l.src} alt={l.name} draggable={false} />}{l.locked && <Lock size={12} className="lk" />}
        </div>)}
      </div>
      <canvas ref={cvs} className="mesa-canvas" />
      {mq && <div className="mesa-marquee" style={{ left: Math.min(mq.x0, mq.x1), top: Math.min(mq.y0, mq.y1), width: Math.abs(mq.x1 - mq.x0), height: Math.abs(mq.y1 - mq.y0) }} />}
      {fx && <RollFx key={fx.id} fx={fx} onClose={() => setFx(null)} />}
      {msg && <div className="mesa-toast">{msg}</div>}
      {inRoom && !gm && room.status === 'connecting' && <div className="mesa-banner">Conectando à sala...</div>}
      {inRoom && !gm && room.goneAt && room.status === 'on' && <div className="mesa-banner">{room.hostWas ? `O mestre saiu. A sala fecha em ${goneSecs}s se ele não voltar.` : `Procurando o mestre da sala... (${goneSecs}s)`}</div>}
      {room.status === 'ended' && <div className="mesa-modal" style={{ position: 'absolute' }}><div><h3>Sala encerrada</h3><p>{room.hostWas || gm ? 'O mestre encerrou a sala ou saiu.' : 'Não encontrei essa sala (código errado, ou o mestre ainda não abriu).'}</p><button onClick={leaveRoom}>Fechar</button></div></div>}

      <div className="mesa-ui mesa-tools">
        <button className={tool === 'move' ? 'on' : ''} title="Mover" onClick={() => setTool('move')}><MousePointer2 size={16} /></button>
        {gm && <button className={tool === 'select' ? 'on' : ''} title="Selecionar vários (arraste uma caixa). Dica: Shift+arrastar também." onClick={() => setTool('select')}>⬚</button>}
        {canDraw && <>
          <button className={tool === 'pen' ? 'on' : ''} title="Lápis" onClick={() => setTool('pen')}><Pencil size={16} /></button>
          <button className={tool === 'erase' ? 'on' : ''} title="Borracha" onClick={() => setTool('erase')}><Eraser size={16} /></button>
          <span className="sep" />
          {COLORS.map(c => <button key={c} className={'sw' + (color === c && tool === 'pen' ? ' on' : '')} style={{ background: c }} onClick={() => { setColor(c); setTool('pen'); }} />)}
          <input type="range" min={1} max={20} value={size} onChange={e => setSize(+e.target.value)} title="Espessura" />
        </>}
        {gm && <>
          <button title="Limpar desenhos" onClick={() => { if (window.confirm('Apagar todos os desenhos?')) { setStrokes([]); if (inRoom) room.send('clear'); } }}><Trash2 size={16} /></button>
          <span className="sep" />
          <button title="Novo bloco de cor (do tamanho da grade)" onClick={addBlock}><Square size={16} /></button>
          <input type="color" value={blockColor} title="Cor do bloco" onChange={e => setBlockColor(e.target.value)} style={{ width: 30, height: 26, padding: 0, border: 0, background: 'none' }} />
          <input type="number" min={0} max={300} value={grid} title="Tamanho da grade (px, 0 = sem encaixe)" onChange={e => setGrid(Math.max(0, +e.target.value))} />
        </>}
        {canAdd && <>
          <button title="Adicionar imagem/mapa (pode escolher várias)" onClick={() => imgIn.current?.click()}><ImagePlus size={16} /></button>
          <button title="Novo token (pode escolher vários)" onClick={() => tokIn.current?.click()}><UserPlus size={16} /></button>
        </>}
        <button className={showGrid ? 'on' : ''} title="Grade" onClick={() => setShowGrid(v => !v)}><Grid3x3 size={16} /></button>
        <button title="Centralizar" onClick={() => setView({ x: 0, y: 0, z: 1 })}><Hand size={16} /></button>
        <button className={calc ? 'on' : ''} title="Calculadora" onClick={() => setCalc(v => !v)}><Calculator size={16} /></button>
        <button className={sheetsPanel ? 'on' : ''} title="Fichas da mesa" onClick={() => setSheetsPanel(v => !v)}><FileText size={16} /></button>
        <input ref={imgIn} hidden multiple type="file" accept="image/*" onChange={e => { addMany('img', e.target.files); e.target.value = ''; }} />
        <input ref={tokIn} hidden multiple type="file" accept="image/*" onChange={e => { addMany('token', e.target.files); e.target.value = ''; }} />
      </div>

      {S && <div className="mesa-ui mesa-sel">
        <b>{S.name}</b>
        <button title={S.locked ? 'Destravar' : 'Travar'} onClick={() => upd(S.id, { locked: !S.locked })}>{S.locked ? <Unlock size={15} /> : <Lock size={15} />}</button>
        <button title="Trazer para frente" onClick={() => order(S.id, 1)}><ArrowUp size={15} /></button>
        <button title="Enviar para trás" onClick={() => order(S.id, -1)}><ArrowDown size={15} /></button>
        <label>Tam{S.kind === 'token'
          ? <input type="range" min={20} max={1200} value={S.w} onChange={e => upd(S.id, { w: +e.target.value, h: +e.target.value })} />
          : <input type="range" min={0} max={100} value={Math.round(Math.log(Math.max(1, S.w) / 2) / Math.log(20000) * 100)} onChange={e => { const v = Math.round(2 * Math.pow(20000, +e.target.value / 100)); upd(S.id, { w: v, h: v }); }} />}
          <input type="number" min={1} max={S.kind === 'token' ? 1200 : 40000} value={Math.round(S.w)} onChange={e => { const v = Math.max(1, +e.target.value || 1); upd(S.id, { w: v, h: v }); }} style={{ width: 70 }} />{grid > 0 && <small>{Math.round(S.w / grid * 10) / 10} casas</small>}</label>
        <label className="chk"><input type="checkbox" checked={S.snap ?? S.kind === 'token'} onChange={e => upd(S.id, { snap: e.target.checked })} /> Encaixar na grade</label>
        {S.color !== undefined && <input type="color" value={S.color} onChange={e => upd(S.id, { color: e.target.value })} style={{ width: 30, height: 26, padding: 0, border: 0, background: 'none' }} />}
        {S.kind === 'img' && <button title="Duplicar" onClick={() => dup(S.id)}><Copy size={15} /></button>}
        <label>Giro<input type="range" min={0} max={359} value={S.rot} onChange={e => upd(S.id, { rot: +e.target.value })} /></label>
        {inRoom && S.kind === 'token' && <label>Dono<select value={S.owner || ''} onChange={e => upd(S.id, { owner: e.target.value || undefined })}><option value="">Só o mestre</option>{room.peers.filter(p => !p.host).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
        <button title="Excluir" onClick={removeSel}><Trash2 size={15} /></button>
      </div>}

      {gm && multi.length > 1 && <div className="mesa-ui mesa-sel">
        <b>{multi.length} selecionados</b>
        <button title="Travar todos" onClick={() => { pushUndo(); setLayers(a => a.map(l => (multi.includes(l.id) ? { ...l, locked: true } : l))); }}><Lock size={15} /></button>
        <button title="Destravar todos" onClick={() => { pushUndo(); setLayers(a => a.map(l => (multi.includes(l.id) ? { ...l, locked: false } : l))); }}><Unlock size={15} /></button>
        <button title="Duplicar (Ctrl+C e Ctrl+V)" onClick={() => { copySel(); pasteClip(); }}><Copy size={15} /></button>
        <button title="Excluir (Delete)" onClick={removeSel}><Trash2 size={15} /></button>
        <small>Delete apaga · Ctrl+C/V/X copia, cola e recorta · Ctrl+Z desfaz</small>
      </div>}
      {!gm && sel && layers.find(l => l.id === sel && l.owner === myId) && <div className="mesa-ui mesa-sel">
        <b>{layers.find(l => l.id === sel)?.name}</b>
        <button title="Excluir (Delete)" onClick={removeSel}><Trash2 size={15} /></button>
      </div>}

      <div className="mesa-ui mesa-room">
        {!inRoom ? <>
          <b><Users size={14} /> Sala online</b>
          {!userName && <input placeholder="Seu nome" value={nameIn} onChange={e => setNameIn(e.target.value)} maxLength={24} />}
          <div className="row">
            <input placeholder="Código" value={codeIn} maxLength={8} onChange={e => setCodeIn(e.target.value.toUpperCase())} />
            <button onClick={joinRoom}>Entrar</button>
          </div>
          {canHost ? <button onClick={createRoom} disabled={busy}>{busy ? 'Preparando...' : 'Criar sala (sou o mestre)'}</button> : <small>Para criar uma sala, faça login.</small>}
        </> : <>
          <b>Sala {room.info!.code}</b>
          <small>{gm ? 'Você é o mestre' : 'Você é jogador'} · {room.peers.length} online</small>
          <div className="row">
            <button onClick={copyInvite}><Copy size={13} /> Convite</button>
            <button onClick={leaveRoom}><LogOut size={13} /> {gm ? 'Encerrar' : 'Sair'}</button>
          </div>
          {gm && <label className="chk"><input type="checkbox" checked={allowDraw} onChange={e => setAllowDraw(e.target.checked)} /> Jogadores podem desenhar</label>}
          {gm && <label className="chk"><input type="checkbox" checked={allowAdd} onChange={e => setAllowAdd(e.target.checked)} /> Jogadores podem pôr tokens, imagens e fichas</label>}
          <small>{room.peers.map(p => p.name + (p.host ? ' ★' : '')).join(', ')}</small>
        </>}
      </div>

      {calc && <Calc onClose={() => setCalc(false)} />}
      {sheetsPanel && <div className="mesa-ui mesa-sheets"><b>Fichas da mesa</b>
        {rowsList.length === 0 && <small>Nenhuma ficha visível ainda.</small>}
        {rowsList.map(m => <button key={m.id} className="srow" onClick={() => setSheetOf(m.id)}><span>{m.name}</span><small>{m.sheetId ? (sheetsSrc.find(f => f.id === m.sheetId)?.name || 'ficha') : 'sem ficha'} · {m.sheetPublic ? 'pública' : 'privada'}</small></button>)}
      </div>}

      <div className="mesa-ui mesa-dice">
        <div className="row">
          {!inRoom && <button className={asMaster ? 'on' : ''} onClick={() => setAsMaster(v => !v)} title="Alternar Mestre / Jogador">{asMaster ? 'Mestre' : 'Jogador'}</button>}
          {master && <button className={secret ? 'on' : ''} onClick={() => setSecret(v => !v)} title="Rolagem secreta">{secret ? <EyeOff size={14} /> : <Eye size={14} />} {secret ? 'Secreta' : 'Pública'}</button>}
          <label>Qtd<input type="number" min={1} max={50} value={count} onChange={e => setCount(+e.target.value)} /></label>
        </div>
        <div className="row">{DICE.map(d => <button key={d} onClick={() => roll(d)}>{d === 2 ? 'd2 🪙' : 'd' + d}</button>)}</div>
        <div className="row"><label>dX<input type="number" min={2} max={1000} value={custom} onChange={e => setCustom(Math.max(2, +e.target.value))} /></label><button onClick={() => roll(custom)}><Dices size={14} /> Rolar d{custom}</button></div>
        <div className="row"><input className="fx" placeholder="1d4+1d8+2" value={formula} onChange={e => setFormula(e.target.value)} onKeyDown={e => e.key === 'Enter' && rollFormula()} /><button onClick={rollFormula}>Rolar fórmula</button></div>
        <div className="log">{rolls.filter(r => !r.secret || master).slice(0, 6).map(r => <div key={r.id} className={r.crit ? 'c' : ''}>{r.secret && '🔒 '}<b>{r.who}</b> {r.text} = <b>{r.total}</b>{r.crit && ' ★'}</div>)}</div>
      </div>
    </div>

    <aside className="mesa-init">
      <div className="hd"><b>TURNOS</b>{gm && <button onClick={nextTurn} title="Pular turno (Modo Deus)"><SkipForward size={14} /> Pular turno</button>}</div>
      <div className="list">
        {ordered.map((m, i) => <div key={m.id} className={'mem' + (m.master ? ' gm' : '') + (i === turn ? ' now' : '')}
          onContextMenu={e => { e.preventDefault(); setMenu({ id: m.id, x: e.clientX, y: e.clientY }); }}
          onPointerDown={longPress(m.id)} onPointerUp={cancelPress} onPointerLeave={cancelPress} onPointerMove={cancelPress}>
          <div className="av">{m.img ? <img src={m.img} alt="" /> : m.name[0]}</div>
          <span className="nm">{m.name}</span>
          {m.master ? <small>MESTRE</small> : gm ? <>
            <input type="number" value={m.init} onChange={e => upM(m.id, { init: +e.target.value })} title="Iniciativa" />
            <button onClick={() => move(m.id, -1)}><ArrowUp size={12} /></button><button onClick={() => move(m.id, 1)}><ArrowDown size={12} /></button></> : <small>{m.init}</small>}
        </div>)}
      </div>
      <small className="hint">Botão direito (ou toque longo) no nome para abrir o menu.</small>
    </aside>
    <input ref={memIn} hidden type="file" accept="image/*" onChange={async e => {
      const f = e.target.files?.[0], id = memTarget.current; e.target.value = '';
      if (!f || !id || !gm) return;
      try { const s = await uploadImage(f, 'token', room.info?.code || 'local'); upM(id, { img: s }); setLayers(a => a.map(l => l.id === id ? { ...l, src: s } : l)); } catch { setMsg('Não foi possível enviar a imagem.'); }
    }} />

    {menu && M && <div className="mesa-menu" style={{ left: menu.x, top: menu.y }} onClick={e => e.stopPropagation()}>
      {gm && <button onClick={() => { memTarget.current = M.id; memIn.current?.click(); setMenu(null); }}>Editar imagem</button>}
      {gm && <button onClick={() => { const n = window.prompt('Novo nome:', M.name); if (n?.trim()) { upM(M.id, { name: n.trim() }); setLayers(a => a.map(l => l.id === M.id ? { ...l, name: n.trim() } : l)); } setMenu(null); }}>Editar nome</button>}
      <button onClick={() => { setSheetOf(M.id); setMenu(null); }}><small>Entrar na ficha completa</small></button>
      {gm && !M.master && <button onClick={() => { setMembers(a => a.filter(x => x.id !== M.id)); setMenu(null); }}><small>Remover da iniciativa</small></button>}
    </div>}
    {sheetM && <div className="mesa-modal" onClick={() => setSheetOf(null)}><div className="sm" onClick={e => e.stopPropagation()}>
      <h3>Ficha — {sheetM.name}</h3>
      {!viewable ? <>
        <p>Esta ficha é privada. Só o dono e o mestre podem ver.</p>
        <div className="row"><button onClick={() => setSheetOf(null)}>Fechar</button></div>
      </> : linkedSheet ? <>
        {canEdit && <label className="chk"><input type="checkbox" checked={!!sheetM.sheetPublic} onChange={e => setPublic(e.target.checked)} /> Ficha pública (os outros jogadores da mesa podem ver)</label>}
        <SheetView sheet={linkedSheet} values={sheetM.sheetData || {}} canEdit={canEdit} onChange={setVal} />
        {canEdit && (copyOptions.length > 0 || (sheetM.copyId && myCopies.some(c => c.id === sheetM.copyId))) && <div className="row">
          {copyOptions.length > 0 && <select value="" onChange={e => { if (e.target.value) importCopy(e.target.value); }}><option value="">Usar uma das minhas fichas…</option>{copyOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
          {sheetM.copyId && myCopies.some(c => c.id === sheetM.copyId) && <button onClick={saveCopy}>Salvar na minha ficha</button>}
        </div>}
        <div className="row">{gm && <button onClick={() => upM(sheetM.id, { sheetId: undefined })}>Trocar ficha</button>}<button onClick={() => setSheetOf(null)}>Fechar</button></div>
      </> : (gm || (canEdit && allowAdd)) ? <>
        <p>{sheetM.sheetId ? 'A ficha vinculada não está disponível.' : 'Este personagem ainda não tem ficha. Escolha um modelo:'}</p>
        {sheets.filter(f => f.id).length === 0 && <p className="muted">Nenhum modelo publicado ainda.{gm ? ' Crie no Modo Deus → Editor de fichas, salve e publique.' : ''}</p>}
        <div className="pick">{sheets.filter(f => f.id).map(f => <button key={f.id} onClick={() => pickTemplate(f.id!)}>{f.name}</button>)}</div>
        <div className="row">{gm && <button onClick={() => { setSheetOf(null); onOpenEditor(); }}>Criar ficha no Modo Deus</button>}<button onClick={() => setSheetOf(null)}>Fechar</button></div>
      </> : <>
        <p>Este personagem ainda não tem ficha vinculada.</p>
        <div className="row"><button onClick={() => setSheetOf(null)}>Fechar</button></div>
      </>}
    </div></div>}
  </div>;
}
