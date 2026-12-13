import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { X, Lock, Eye, EyeOff } from 'lucide-react';
import { supabase } from './supabase';

export const ROLE_LABEL: Record<string, string> = { member: 'Padrão', moderator: 'Mestre', admin: 'Administrador', owner: 'Proprietário' };
export const GOD_TABS_ALL = ['overview', 'appearance', 'pages', 'systems', 'content', 'community', 'sheet', 'media', 'settings'];
// Abas do Modo Deus por cargo: Mestre = páginas, sistemas e fichas; Administrador = tudo, menos Configurações.
export function godTabsFor(role: string, configured: boolean): string[] {
  if (!configured || role === 'owner') return GOD_TABS_ALL;
  if (role === 'admin') return GOD_TABS_ALL.filter(t => t !== 'settings');
  if (role === 'moderator') return ['pages', 'systems', 'sheet'];
  return [];
}
type Profile = { username: string | null; role: string } | null;
type LogRow = { username: string | null; event: string; created_at: string };

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile>(null);
  const [ready, setReady] = useState(!supabase);
  const [privateSite, setPrivateSite] = useState(false);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.from('site_settings').select('private_site').eq('id', 1).maybeSingle()
      .then(({ data }) => setPrivateSite(!!data?.private_site));
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') setRecovering(true); setUser(s?.user ?? null); });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !user) { setProfile(null); return; }
    let off = false;
    supabase.from('profiles').select('username,role').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (off) return;
      setProfile((data as Profile) ?? { username: null, role: 'member' });
      const k = 'cronicas-log-' + user.id;
      if (!sessionStorage.getItem(k)) {
        sessionStorage.setItem(k, '1');
        // .then() é necessário: o supabase só executa o pedido quando alguém "espera" o resultado
        supabase!.from('access_log').insert({ user_id: user.id, username: (data as any)?.username ?? user.email, event: 'login' }).then(() => {});
      }
    });
    return () => { off = true; };
  }, [user?.id]);

  const configured = !!supabase;
  return {
    configured, ready, user, profile, privateSite, recovering,
    role: profile?.role ?? '',
    isOwner: !configured || profile?.role === 'owner',
    isAdmin: !configured || profile?.role === 'owner' || profile?.role === 'admin',
    isEditor: !configured || profile?.role === 'owner' || profile?.role === 'admin' || profile?.role === 'moderator',
    locked: configured && ready && privateSite && !user,
    name: profile?.username || user?.email || '',
    async signIn(email: string, password: string) {
      const { error } = await supabase!.auth.signInWithPassword({ email, password });
      return error ? error.message : '';
    },
    async signUp(email: string, password: string, username: string, gender: string) {
      const { data, error } = await supabase!.auth.signUp({ email, password, options: { data: { username, gender, accepted_terms: true } } });
      if (error) return error.message;
      return data.session ? '' : 'Conta criada! Confirme o e-mail que enviamos e depois entre.';
    },
    async resetPassword(email: string) {
      const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname });
      return error ? error.message : '';
    },
    async updatePassword(password: string) {
      const { error } = await supabase!.auth.updateUser({ password });
      if (!error) setRecovering(false);
      return error ? error.message : '';
    },
    async signOut() { await supabase!.auth.signOut(); },
    async setPrivate(v: boolean) {
      const { data, error } = await supabase!.from('site_settings').update({ private_site: v }).eq('id', 1).select();
      if (error || !data?.length) return false; // sem linha alterada = sem permissão
      setPrivateSite(v); return true;
    },
    async loadLog(): Promise<LogRow[]> {
      const { data } = await supabase!.from('access_log').select('username,event,created_at').order('created_at', { ascending: false }).limit(50);
      return (data as LogRow[]) || [];
    },
  };
}
export type Auth = ReturnType<typeof useAuth>;

export function AuthModal({ auth, onClose }: { auth: Auth; onClose: () => void }) {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [user, setUser] = useState('');
  const [gender, setGender] = useState('Prefiro não identificar');
  const [terms, setTerms] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [newPass, setNewPass] = useState('');

  const submit = async () => {
    setMsg('');
    if (!email.includes('@') || pass.length < 6) return setMsg('Informe um e-mail válido e uma senha de pelo menos 6 caracteres.');
    if (mode === 'up') {
      if (!/^[A-Za-z0-9@#%_.-]{3,20}$/.test(user)) return setMsg('Nome de usuário: 3–20 caracteres (letras, números e @ # % _ . -).');
      if (!terms) return setMsg('Aceite os termos para criar a conta.');
    }
    setBusy(true);
    const r = mode === 'in' ? await auth.signIn(email, pass) : await auth.signUp(email, pass, user, gender);
    setBusy(false);
    if (!r) onClose(); else setMsg(r);
  };

  return <div className="modal-backdrop" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}>
    <button className="modal-close" onClick={onClose}><X /></button>
    <div className="eyebrow">CONTA DA PLATAFORMA</div>
    {auth.recovering ? <>
      <h2>Nova senha</h2>
      <label>Digite a nova senha<input type={show ? 'text' : 'password'} value={newPass} onChange={e => setNewPass(e.target.value)} /></label>
      {msg && <p style={{ color: '#ffb74d' }}>{msg}</p>}
      <button className="primary full" disabled={busy} onClick={async () => { if (newPass.length < 6) { setMsg('Use pelo menos 6 caracteres.'); return; } setBusy(true); const r = await auth.updatePassword(newPass); setBusy(false); if (r) setMsg(r); else onClose(); }}>Salvar nova senha</button>
    </> : auth.user ? <>
      <h2>{auth.name}</h2>
      <p>{auth.user.email}<br />Cargo: {ROLE_LABEL[auth.profile?.role || 'member'] || 'Padrão'}</p>
      <button className="primary full" onClick={async () => { await auth.signOut(); onClose(); }}>Sair</button>
    </> : <>
      <h2>{mode === 'in' ? 'Entrar' : 'Criar conta'}</h2>
      <label>E-mail<input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Senha<div style={{ display: 'flex', gap: 6 }}><input style={{ flex: 1 }} type={show ? 'text' : 'password'} value={pass} onChange={e => setPass(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} /><button type="button" className="secondary" title={show ? 'Esconder senha' : 'Ver senha'} onClick={() => setShow(v => !v)}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
      {mode === 'up' && <>
        <label>Nome de usuário<input value={user} onChange={e => setUser(e.target.value)} maxLength={20} placeholder="Ex.: aventureiro_01" /></label>
        <label>Gênero<select value={gender} onChange={e => setGender(e.target.value)}><option>Masculino</option><option>Feminino</option><option>Prefiro não identificar</option></select></label>
        <label className="check"><input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} /> Concordo com os termos.</label>
      </>}
      {msg && <p style={{ color: '#ffb74d' }}>{msg}</p>}
      <button className="primary full" disabled={busy} onClick={submit}>{busy ? 'Aguarde...' : mode === 'in' ? 'Entrar' : 'Criar conta'}</button>
      {mode === 'in' && <small style={{ cursor: 'pointer', display: 'block' }} onClick={async () => { if (!email.includes('@')) { setMsg('Digite seu e-mail acima e clique em "Esqueci a senha" de novo.'); return; } const r = await auth.resetPassword(email); setMsg(r || 'Enviamos um link para o seu e-mail. Abra-o neste aparelho para criar a nova senha.'); }}>Esqueci a senha</small>}
      <small style={{ cursor: 'pointer' }} onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }}>{mode === 'in' ? 'Ainda não tem conta? Criar conta' : 'Já tenho conta. Entrar'}</small>
    </>}
  </div></div>;
}

export function LockCard({ onOpen }: { onOpen: () => void }) {
  return <main className="main page-main"><div className="page-title">
    <div className="eyebrow">SITE PRIVADO</div><h1><Lock size={28} /> Acesso restrito</h1>
    <p>Este site é pessoal. Você pode ver a página inicial como prévia; para entrar no resto, crie uma conta ou faça login.</p>
    <button className="primary" onClick={onOpen}>Entrar ou criar conta</button>
  </div></main>;
}

export function PublishBar({ unpublished, onPublish, onReload }: { unpublished: boolean; onPublish: () => Promise<string>; onReload: () => Promise<string> }) {
  const [msg, setMsg] = useState('');
  const [work, setWork] = useState(false);
  return <div className="publish-bar">
    <span>{unpublished ? 'Há alterações que só você vê neste navegador.' : 'Tudo igual ao que está publicado.'}</span>
    <button className="primary" disabled={work} onClick={async () => { setWork(true); setMsg('Publicando...'); const e = await onPublish(); setMsg(e || 'Publicado! Todos veem a versão nova ao recarregar o site.'); setWork(false); }}>Publicar para todos</button>
    <button className="secondary" disabled={work} onClick={async () => { if (!window.confirm('Isso troca o que está aqui pelo que foi publicado. Continuar?')) return; setMsg((await onReload()) || 'Versão publicada carregada.'); }}>Carregar versão publicada</button>
    {msg && <small>{msg}</small>}
  </div>;
}

type Acc = { id: string; email: string; username: string | null; role: string; created_at: string; last_login: string | null };
export function AccountsAdmin({ auth }: { auth: Auth }) {
  const [rows, setRows] = useState<Acc[]>([]);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => {
    if (!supabase) return;
    setBusy(true); setMsg('');
    const { data, error } = await supabase.rpc('admin_list_accounts');
    setBusy(false);
    if (error) { setMsg('Não consegui listar as contas: ' + error.message + ' (a migração v2.3 foi executada?)'); return; }
    setRows((data as Acc[]) || []);
  };
  useEffect(() => { if (auth.configured && auth.isOwner) load(); }, [auth.user?.id]);
  const change = async (r: Acc, role: string) => {
    const { error } = await supabase!.rpc('admin_set_role', { target: r.id, new_role: role });
    if (error) { setMsg(error.message); return; }
    setRows(a => a.map(x => (x.id === r.id ? { ...x, role } : x)));
    setMsg(`${r.username || r.email} agora é ${ROLE_LABEL[role]}.`);
  };
  const shown = rows.filter(r => ((r.username || '') + ' ' + r.email).toLowerCase().includes(q.toLowerCase()));
  return <div className="panel" style={{ marginTop: 16 }}>
    <h2>Contas e cargos</h2>
    <p>Padrão: usa o site. Mestre: edita páginas, sistemas e fichas. Administrador: todo o Modo Deus, menos Configurações.</p>
    <div style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap' }}>
      <input placeholder="Buscar conta..." value={q} onChange={e => setQ(e.target.value)} style={{ minWidth: 220 }} />
      <button className="secondary" disabled={busy} onClick={load}>{busy ? 'Carregando...' : 'Atualizar'}</button>
    </div>
    {msg && <p style={{ color: '#ffb74d' }}>{msg}</p>}
    <div style={{ maxHeight: 360, overflow: 'auto' }}>
      {shown.map(r => <div key={r.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #ffffff12', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 180 }}><b>{r.username || '(sem nome)'}</b><br /><small className="muted">{r.email}{r.last_login ? ' · último acesso ' + new Date(r.last_login).toLocaleDateString('pt-BR') : ''}</small></div>
        {r.role === 'owner' || r.id === auth.user?.id
          ? <span>{ROLE_LABEL[r.role] || r.role}</span>
          : <select value={r.role} onChange={e => change(r, e.target.value)}><option value="member">Padrão</option><option value="moderator">Mestre</option><option value="admin">Administrador</option></select>}
      </div>)}
      {!busy && shown.length === 0 && <p className="muted">Nenhuma conta encontrada.</p>}
    </div>
  </div>;
}

export function AdminAccess({ auth }: { auth: Auth }) {
  const [log, setLog] = useState<LogRow[]>([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { if (auth.configured && auth.isOwner) auth.loadLog().then(setLog); }, [auth.user?.id]);
  if (!auth.configured) return <div className="panel"><h2>Acesso e privacidade</h2><p>Conexão com o Supabase não configurada (.env).</p></div>;
  return <>
    <div className="panel" style={{ marginTop: 16 }}>
      <h2>Acesso e privacidade</h2>
      <p>Site privado: {auth.privateSite ? 'LIGADO — só quem tem conta entra (os outros veem só a página inicial).' : 'DESLIGADO — qualquer pessoa pode navegar.'}</p>
      <button className="primary" onClick={async () => { const ok = await auth.setPrivate(!auth.privateSite); setMsg(ok ? '' : 'Não foi possível alterar. Você precisa estar logado como proprietário.'); }}>{auth.privateSite ? 'Desligar modo privado' : 'Ligar modo privado'}</button>
      {msg && <p style={{ color: '#ffb74d' }}>{msg}</p>}
      <h3 style={{ marginTop: 20 }}>Quem entrou (últimos 50)</h3>
      <button className="secondary" onClick={() => auth.loadLog().then(setLog)}>Atualizar</button>
      <div style={{ maxHeight: 260, overflow: 'auto', marginTop: 8 }}>
        {log.length === 0 ? <p className="muted">Nenhum acesso registrado ainda.</p> : log.map((r, i) => <div key={i} style={{ padding: '4px 0', borderBottom: '1px solid #ffffff12' }}>{r.username || '(sem nome)'} · {new Date(r.created_at).toLocaleString('pt-BR')}</div>)}
      </div>
    </div>
    <AccountsAdmin auth={auth} />
  </>;
}
