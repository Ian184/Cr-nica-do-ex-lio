import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';

export type Peer = { id: string; name: string; host: boolean };
export type RoomInfo = { code: string; isHost: boolean; myId: string; name: string };

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 6 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
export function myPeerId() {
  let v = sessionStorage.getItem('cronicas-peer');
  if (!v) { v = (crypto as any).randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('cronicas-peer', v); }
  return v;
}
const KEY = 'cronicas-room';

export function useRoom(onEvent: (ev: string, d: any, from: string) => void) {
  const [info, setInfo] = useState<RoomInfo | null>(null);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [status, setStatus] = useState<'off' | 'connecting' | 'on' | 'ended'>('off');
  const [goneAt, setGoneAt] = useState<number | null>(null);
  const [hostWas, setHostWas] = useState(false);
  const ch = useRef<any>(null);
  const infoRef = useRef<RoomInfo | null>(null);
  const peersRef = useRef<Peer[]>([]);
  const seenHost = useRef(false);
  const handler = useRef(onEvent); handler.current = onEvent;

  const close = () => { if (ch.current) { supabase?.removeChannel(ch.current); ch.current = null; } };
  const forget = () => { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } };

  const leave = useCallback(() => {
    close(); forget(); infoRef.current = null; peersRef.current = []; seenHost.current = false;
    setInfo(null); setPeers([]); setStatus('off'); setGoneAt(null); setHostWas(false);
  }, []);
  const end = useCallback(() => { close(); forget(); setStatus('ended'); setGoneAt(null); }, []);

  const join = useCallback((code: string, name: string, host: boolean) => {
    if (!supabase) return;
    close(); seenHost.current = false; setHostWas(false); setGoneAt(null);
    const me: RoomInfo = { code, isHost: host, myId: myPeerId(), name };
    infoRef.current = me; setInfo(me); setStatus('connecting');
    try { sessionStorage.setItem(KEY, JSON.stringify({ code, name, host })); } catch { /* ignore */ }
    const c = supabase.channel('sala:' + code, { config: { broadcast: { self: false }, presence: { key: me.myId } } });
    c.on('broadcast', { event: '*' }, (m: any) => handler.current(m.event, m.payload?.d, m.payload?.f));
    c.on('presence', { event: 'sync' }, () => {
      const list: Peer[] = [];
      Object.entries(c.presenceState() as any).forEach(([k, v]: any) => { const m = v[0]; list.push({ id: k, name: m.name, host: !!m.host }); });
      peersRef.current = list; setPeers(list);
    });
    c.subscribe((s: string) => {
      if (s === 'SUBSCRIBED') c.track({ name, host }).then(() => { setStatus('on'); handler.current('_ready', null, me.myId); });
      else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') setStatus(st => (st === 'on' ? st : 'ended'));
    });
    ch.current = c;
  }, []);

  const send = useCallback((ev: string, d?: any) => {
    const c = ch.current, me = infoRef.current;
    if (!c || !me) return Promise.resolve();
    return c.send({ type: 'broadcast', event: ev, payload: { d, f: me.myId } });
  }, []);

  // Jogador: detecta a saída do mestre (60s de tolerância; 5s se nunca o encontrou).
  useEffect(() => {
    if (status !== 'on' || !info || info.isHost) return;
    if (peers.some(p => p.host)) { seenHost.current = true; setHostWas(true); setGoneAt(null); return; }
    if (peers.length === 0) return;
    const grace = seenHost.current ? 60000 : 5000;
    setGoneAt(Date.now() + grace);
    const t = setTimeout(() => end(), grace);
    return () => clearTimeout(t);
  }, [peers, status]);

  return {
    info, peers, status, goneAt, hostWas, join, leave, end, send,
    me: () => infoRef.current,
    isHostId: (id: string) => peersRef.current.some(p => p.id === id && p.host),
  };
}
