import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen, Search, Home, Library, Users, Info, CircleHelp, Shield,
  Settings, Palette, ImagePlus, Type, Table2, SquarePlus, Trash2,
  Save, Eye, Pencil, ChevronRight, ChevronLeft, LayoutDashboard,
  FileText, Download, Upload, Move, Columns3, LockKeyhole, Sparkles,
  Plus, X, Check, Menu, PanelLeft, RefreshCw, AlertTriangle, ExternalLink, LayoutGrid, List
} from 'lucide-react';
import MesaDigital from './MesaDigital';
import { useAuth, AuthModal, AdminAccess, LockCard, PublishBar, godTabsFor } from './auth';
import { fetchPublished, publishAll, remoteUpdatedAt } from './content';
import { uploadImage as uploadToStorage } from './media';
import { MediaAdmin } from './media-admin';
import { Rich } from './rich';
import { BlockBody } from './sheetview';
import { FichasPage } from './fichas';
import './mesa.css';

type Page = 'home' | 'systems' | 'community' | 'about' | 'faq' | 'system' | 'god' | 'mesa' | 'locked' | 'sheets';
type Block = { id:string; page?:number; type:'text'|'heading'|'image'|'table'|'field'|'check'|'counter'|'bar'; x:number; y:number; w:number; h:number; content:string; title?:string };
type Sheet = { id?:string; name:string; blocks:Block[]; pages?:number };
type Section = { id:string; title:string; body:string };
type Book = { label:string; toc:string; consult:string; badge:string; notice:string; sections:Section[] };
const defaultBook=():Book=>({label:'Crônicas do Exílio · Livro do sistema',toc:'Sumário',consult:'Consulta rápida',badge:'',notice:'',sections:[['sec-apresentacao','Apresentação'],['sec-regras','Regras gerais'],['sec-personagens','Personagens'],['sec-equipamentos','Equipamentos'],['sec-criaturas','Criaturas']].map(([id,title])=>({id,title,body:''}))});
type SystemPage = { subtitle:string; description:string; cover:string; background:string };
type FAQItem = {id:string; question:string; answer:string};
type CreditItem = {id:string; name:string; role:string};
type CommunityPost = {id:string; title:string; body:string; date:string};
type SiteData = {
  siteName:string; heroTitle:string; heroText:string; accent:string;
  systemName:string; systemSubtitle:string; systemDescription:string;
  systemCoverImage:string; systemBackgroundImage:string; backgroundBlur:number; backgroundOpacity:number; backgroundFadeDistance:number;
  communityText:string; reportText:string; reportContact:string; aboutText:string; heroImage:string; logoImage:string;
  features:{title:string;text:string}[]; footerText:string;
};
const STORAGE = 'cronicas-exilio-v1';
const defaultData: SiteData = {
  siteName:'Crônicas do Exílio',
  heroTitle:'Histórias que merecem ser vividas.',
  heroText:'Descubra sistemas de RPG, conheça seus universos e construa suas próprias jornadas.',
  accent:'#d9b76d',
  systemName:'Cavalo, China e Império',
  systemSubtitle:'Um sistema independente de RPG',
  systemDescription:'',
  systemCoverImage:'', systemBackgroundImage:'', backgroundBlur:8, backgroundOpacity:0.32, backgroundFadeDistance:850,
  communityText:'Um espaço para comunicados, novidades, contato e conversas organizadas sobre os sistemas.',
  aboutText:'Crônicas do Exílio reúne sistemas independentes de RPG, preservando a identidade e as regras de cada criação.',
  reportText:'Canal para informar erros, exploits e problemas de conteúdo.', reportContact:'', heroImage:'', logoImage:'',
  features:[{title:'Livros digitais',text:'Leia em formato de livro ou consulte regras rapidamente.'},{title:'Fichas personalizáveis',text:'Monte fichas com campos, imagens e tabelas móveis.'},{title:'Criação independente',text:'Cada sistema mantém sua própria identidade.'}],
  footerText:'Uma biblioteca de sistemas independentes de RPG.'
};
const initialBlocks:Block[] = [
  {id:'b1',type:'heading',x:5,y:5,w:90,h:12,content:'FICHA DE PERSONAGEM'},
  {id:'b2',type:'image',x:5,y:22,w:23,h:36,content:'',title:'Retrato do personagem'},
  {id:'b3',type:'field',x:32,y:22,w:62,h:10,content:'Nome do personagem',title:'Nome'},
  {id:'b4',type:'field',x:32,y:35,w:29,h:10,content:'Jogador',title:'Jogador'},
  {id:'b5',type:'field',x:64,y:35,w:30,h:10,content:'Nível',title:'Nível'},
  {id:'b6',type:'table',x:5,y:63,w:89,h:25,content:'Atributo|Valor\\nForça|0\\nAgilidade|0\\nIntelecto|0',title:'Atributos'}
];
const initialSheet:Sheet = {name:'Ficha de personagem — modelo inicial',blocks:initialBlocks};
function readSaved():any {
  try { const raw=localStorage.getItem(STORAGE); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function uid(){ return Math.random().toString(36).slice(2,9); }

export default function App(){
  const saved=useMemo(readSaved,[]);
  const [data,setData]=useState<SiteData>({...defaultData,...(saved?.data || {})});
  const [page,setPage]=useState<Page>(()=>/^#mesa=/i.test(window.location.hash)?'mesa':'home');
  const [menuOpen,setMenuOpen]=useState(false);
  const [bookMode,setBookMode]=useState<'book'|'consult'>('book');
  const [scrollFade,setScrollFade]=useState(1);
  const coverRef=useRef<HTMLInputElement>(null);
  const backgroundRef=useRef<HTMLInputElement>(null);
  const [godTab,setGodTab]=useState('overview');
  const [draft,setDraft]=useState<SiteData>({...defaultData,...(saved?.draft || {})});
  const [sheet,setSheet]=useState<Sheet>(saved?.sheet || initialSheet);
  const [selected,setSelected]=useState<string|null>(null);
  const [query,setQuery]=useState('');
  const [notice,setNotice]=useState('');
  const [showAccount,setShowAccount]=useState(false);
  const [username,setUsername]=useState(saved?.username || '');
  const [gender,setGender]=useState('Prefiro não identificar');
  const [accepted,setAccepted]=useState(false);
  const [library,setLibrary]=useState<Sheet[]>(saved?.library || []);
  const [books,setBooks]=useState<Record<string,Book>>(saved?.books || {});
  const [sysView,setSysView]=useState<'grid'|'list'>(()=>localStorage.getItem('cronicas-sysview')==='list'?'list':'grid');
  const [secId,setSecId]=useState('');
  const [consultQ,setConsultQ]=useState('');
  const [pg,setPg]=useState(0);
  const heroFileRef=useRef<HTMLInputElement>(null); const logoFileRef=useRef<HTMLInputElement>(null);
  const [systemPages,setSystemPages]=useState<Record<string,Partial<SystemPage>>>(saved?.systemPages || {});
  const [editSys,setEditSys]=useState('');
  const otherRef=useRef<HTMLInputElement>(null);
  const otherKind=useRef<'cover'|'background'>('cover');
  const [systems,setSystems]=useState<string[]>(Array.from(new Set(['Cavalo, China e Império','Jornada de Sangue','O Rei de Amarelo','The Boys','Runeterra','Sense Life',...(saved?.systems || [])])));
  const [activeSystemName,setActiveSystemName]=useState('Cavalo, China e Império');
  const [faqItems,setFaqItems]=useState<FAQItem[]>(saved?.faqItems || [
    {id:'faq1',question:'O acesso será pago?',answer:'A proposta é manter a plataforma e seus conteúdos gratuitos. A infraestrutura será escolhida priorizando planos gratuitos.'},
    {id:'faq2',question:'Os sistemas compartilham regras?',answer:'Não. Cada RPG possui regras, fichas, mecânicas e versões independentes.'},
    {id:'faq3',question:'Posso editar as fichas?',answer:'A plataforma terá ferramentas para criar e configurar fichas próprias de cada sistema.'},
    {id:'faq4',question:'O conteúdo já está completo?',answer:'A plataforma está sendo estruturada. Os documentos originais serão cadastrados sem alterações silenciosas.'}
  ]);
  const [credits,setCredits]=useState<CreditItem[]>(saved?.credits || []);
  const [posts,setPosts]=useState<CommunityPost[]>(saved?.posts || []);
  const [communityUrl,setCommunityUrl]=useState(saved?.communityUrl || '');
  const [newFaqQuestion,setNewFaqQuestion]=useState('');
  const [newFaqAnswer,setNewFaqAnswer]=useState('');
  const [newCreditName,setNewCreditName]=useState('');
  const [newCreditRole,setNewCreditRole]=useState('');
  const [newPostTitle,setNewPostTitle]=useState('');
  const [newPostBody,setNewPostBody]=useState('');
  const canvasRef=useRef<HTMLDivElement>(null);
  const fileRef=useRef<HTMLInputElement>(null);
  const auth=useAuth();
  const [unpublished,setUnpublished]=useState(()=>!!localStorage.getItem('cronicas-dirty'));
  const firstEdit=useRef(true); const applying=useRef(false);
  useEffect(()=>{ if(firstEdit.current){firstEdit.current=false;return;} if(applying.current){applying.current=false;return;} localStorage.setItem('cronicas-dirty','1'); setUnpublished(true); },[data,systems,systemPages,faqItems,credits,posts,communityUrl,library,books]);
  const applyContent=(site:any,sheetList?:any[],at?:string)=>{ if(at)localStorage.setItem('cronicas-base-at',at); applying.current=true; if(site){setData({...defaultData,...site.data});setDraft({...defaultData,...site.data});setSystems(site.systems||[]);setSystemPages(site.systemPages||{});setFaqItems(site.faqItems||[]);setCredits(site.credits||[]);setPosts(site.posts||[]);setCommunityUrl(site.communityUrl||'');setBooks(site.books||{});} if(sheetList)setLibrary(sheetList); localStorage.removeItem('cronicas-dirty'); setUnpublished(false); };
  const reloadPublished=async()=>{ const r=await fetchPublished(); if(!r.site) return 'Ainda não há nada publicado.'; applyContent(r.site,r.sheets,r.at); return ''; };
  const publishContent=async()=>{ const remote=await remoteUpdatedAt(); const base=localStorage.getItem('cronicas-base-at')||''; if(remote&&remote>base&&!window.confirm('Outra pessoa publicou uma versão mais nova depois que você carregou o site. Publicar agora vai SUBSTITUIR a versão dela com a sua. Continuar?')) return 'Cancelado. Use "Carregar versão publicada" para ver a versão mais nova.'; const r=await publishAll({data,systems,systemPages,faqItems,credits,posts,communityUrl,books},library); if(!r.error) applyContent(r.site,r.sheets,r.at); return r.error; };
  useEffect(()=>{ if(!auth.configured||!auth.ready||(auth.user&&!auth.profile)) return; if(auth.isEditor&&localStorage.getItem('cronicas-dirty')) return; reloadPublished(); },[auth.ready,auth.user?.id,auth.profile]);
  const pageOf=(n:string):SystemPage=>n===data.systemName?{subtitle:data.systemSubtitle,description:data.systemDescription,cover:data.systemCoverImage,background:data.systemBackgroundImage}:{subtitle:'',description:'',cover:'',background:'',...(systemPages[n]||{})};
  const setSysPage=(n:string,p:Partial<SystemPage>)=>setSystemPages(x=>({...x,[n]:{...pageOf(n),...p}}));
  const sp=pageOf(activeSystemName);
  const bookOf=(n:string):Book=>({...defaultBook(),...(books[n]||{})});
  const setBook=(n:string,p:Partial<Book>)=>setBooks(b=>({...b,[n]:{...bookOf(n),...p}}));
  useEffect(()=>{ if(auth.recovering) setShowAccount(true); },[auth.recovering]);
  const allowedTabs=godTabsFor(auth.role,auth.configured);
  useEffect(()=>{ if(allowedTabs.length&&!allowedTabs.includes(godTab)) setGodTab(allowedTabs[0]); },[auth.role,godTab]);
  const setFeature=(i:number,p:Partial<{title:string;text:string}>)=>updateDraft('features',[0,1,2].map(k=>({...(draft.features?.[k]||{title:'',text:''}),...(k===i?p:{})})));
  const pickSite=async(kind:'heroImage'|'logoImage',f?:File)=>{ if(!f)return; try{ updateDraft(kind,await uploadToStorage(f,kind==='logoImage'?'token':'img','site')); }catch{ setNotice('Não foi possível enviar a imagem.'); } };
  const editName=editSys&&systems.includes(editSys)?editSys:data.systemName;
  const saveSheet=()=>{const id=sheet.id||Math.random().toString(36).slice(2,9);const f={...sheet,id};setSheet(f);setLibrary(l=>l.some(x=>x.id===id)?l.map(x=>x.id===id?f:x):[...l,f]);setNotice('Ficha salva na biblioteca.');};

  const selectedBlock=sheet.blocks.find(b=>b.id===selected) || null;

  useEffect(()=>{ localStorage.setItem(STORAGE,JSON.stringify({data,draft,sheet,username,systems,faqItems,credits,posts,communityUrl,library,systemPages,books})); },[data,draft,sheet,username,systems,faqItems,credits,posts,communityUrl,library,systemPages,books]);
  useEffect(()=>{ if(page==='locked'&&!auth.locked)setPage('home'); },[auth.locked,page]);
  useEffect(()=>{ document.body.style.overflow=page==='mesa'?'hidden':''; return ()=>{document.body.style.overflow='';}; },[page]);
  useEffect(()=>{ if(notice){const t=window.setTimeout(()=>setNotice(''),3000);return()=>window.clearTimeout(t);} },[notice]);
  useEffect(()=>{
    const update=()=>{const distance=Math.max(1,data.backgroundFadeDistance||850);setScrollFade(Math.max(0,1-window.scrollY/distance));};
    update();window.addEventListener('scroll',update,{passive:true});return()=>window.removeEventListener('scroll',update);
  },[data.backgroundFadeDistance]);
  const uploadSystemImage=(kind:'cover'|'background',file?:File)=>{
    if(!file)return;
    if(file.size>1_000_000){setNotice('Imagem acima de 1 MB. Escolha uma imagem menor para não lotar o armazenamento local.');return;}
    const reader=new FileReader();reader.onload=()=>updateDraft(kind==='cover'?'systemCoverImage':'systemBackgroundImage',String(reader.result));reader.readAsDataURL(file);
  };

  const go=(p:Page)=>{if(p==='god'&&!auth.isEditor){setNotice('O Modo Deus é só para quem tem cargo de Mestre ou Administrador.');return;}setPage(auth.locked&&p!=='home'&&!(p==='mesa'&&/^#mesa=/i.test(window.location.hash))?'locked':p);setMenuOpen(false);setSelected(null);window.scrollTo(0,0);setScrollFade(1);};
  const updateDraft=<K extends keyof SiteData,>(key:K,value:SiteData[K])=>setDraft(d=>({...d,[key]:value}));
  const publishDraft=()=>{setData(draft);setNotice('Alterações publicadas neste navegador.');};
  const addBlock=(type:Block['type'])=>{
    const b:Block={id:uid(),type,x:8+(sheet.blocks.length%3)*5,y:8+(sheet.blocks.length%5)*5,w:type==='image'?24:42,h:type==='table'?24:12,content:type==='heading'?'Novo título':type==='text'?'Digite seu texto':type==='field'?'Novo campo':type==='bar'?'10/10':type==='check'||type==='counter'?'0':'',title:type==='image'?'Imagem':type==='table'?'Tabela':type==='check'?'Marcar':type==='counter'?'Contador':type==='bar'?'Vida':'Elemento',page:pg};
    setSheet(s=>({...s,blocks:[...s.blocks,b]}));setSelected(b.id);
  };
  const addPage=()=>{setSheet(x=>({...x,pages:(x.pages||1)+1}));setPg(sheet.pages||1);setSelected(null);};
  const removePage=()=>{ if(!window.confirm('Remover a página '+(pg+1)+' e tudo que há nela?'))return; setSheet(x=>({...x,pages:Math.max(1,(x.pages||1)-1),blocks:x.blocks.filter(b=>(b.page??0)!==pg).map(b=>(b.page??0)>pg?{...b,page:(b.page??0)-1}:b)})); setPg(v=>Math.max(0,v-1)); setSelected(null); };
  useEffect(()=>{ if(pg>=(sheet.pages||1)) setPg(0); },[sheet.id,sheet.pages]);
  const updateBlock=(id:string,patch:Partial<Block>)=>setSheet(s=>({...s,blocks:s.blocks.map(b=>b.id===id?{...b,...patch}:b)}));
  const deleteBlock=(id:string)=>{setSheet(s=>({...s,blocks:s.blocks.filter(b=>b.id!==id)}));setSelected(null);};
  const onDrop=(e:React.DragEvent<HTMLDivElement>)=>{
    e.preventDefault();const id=e.dataTransfer.getData('text/plain');const rect=canvasRef.current?.getBoundingClientRect();if(!rect||!id)return;
    const x=Math.max(0,Math.min(90,((e.clientX-rect.left)/rect.width)*100-8));
    const y=Math.max(0,Math.min(90,((e.clientY-rect.top)/rect.height)*100-5));
    updateBlock(id,{x,y});
  };
  const uploadImage=(e:React.ChangeEvent<HTMLInputElement>)=>{
    const file=e.target.files?.[0];if(!file||!selectedBlock)return;
    if(file.size>1_500_000){setNotice('Imagem acima de 1,5 MB. Reduza o arquivo antes de enviar.');return;}
    const reader=new FileReader();reader.onload=()=>updateBlock(selectedBlock.id,{content:String(reader.result)});reader.readAsDataURL(file);
  };
  const createAccount=()=>{
    const valid=/^[A-Za-z0-9@#%_.-]{3,20}$/.test(username);
    if(!valid){setNotice('Nome: use 3 a 20 caracteres: letras, números, @ # % _ . -');return;}
    if(!accepted){setNotice('Você precisa aceitar os termos demonstrativos.');return;}
    setShowAccount(false);setNotice('Perfil demonstrativo salvo neste navegador.');
  };
  const navItems:[Page,string,React.ReactNode][]=[
    ['home',data.siteName,<Home size={16}/>],['systems','Sistemas',<Library size={16}/>],
    ['mesa','Mesa Digital',<Library size={16}/>],['sheets','Fichas',<FileText size={16}/>],['community','Comunidade',<Users size={16}/>],['about','Sobre',<Info size={16}/>],['faq','FAQ',<CircleHelp size={16}/>]
  ];
  const searchText=(data.systemName+' '+data.systemDescription).toLowerCase().includes(query.toLowerCase());

  return <div className="app" style={{'--accent':data.accent} as React.CSSProperties}>
    <header className="topbar">
      <button className="mobile-menu iconbtn" onClick={()=>setMenuOpen(v=>!v)}><Menu/></button>
      <button className="brand" onClick={()=>go('home')}><span className={'brand-mark'+(data.logoImage?' img':'')}>{data.logoImage?<img src={data.logoImage} alt=""/>:'C'}</span><span>{data.siteName}</span></button>
      <nav className={menuOpen?'nav open':'nav'}>
        {navItems.slice(1).map(([p,label,icon])=><button key={p} onClick={()=>go(p)} className={page===p?'active':''}>{icon}{label}</button>)}
      </nav>
      <div className="top-actions">
        <button className="account" onClick={()=>setShowAccount(true)}>{auth.configured?(auth.name||'Entrar'):(username || 'Entrar')}</button>
        {auth.isEditor&&<button className="god-shortcut" onClick={()=>go('god')}><Shield size={16}/> Modo Deus</button>}
      </div>
    </header>

    {page==='home' && <main className="main">
      <section className="hero">
        <div className="eyebrow"><Sparkles size={14}/> UM PORTAL DE SISTEMAS DE RPG</div>
        <h1>{data.heroTitle}</h1><p>{data.heroText}</p>
        <div className="hero-actions"><button className="primary" onClick={()=>go('systems')}>Explorar sistemas <ChevronRight size={17}/></button><button className="secondary" onClick={()=>go('about')}>Conhecer o projeto</button></div>
        {data.heroImage&&<div className="hero-art"><img src={data.heroImage} alt=""/></div>}
      </section>
      <section className="section-head"><div><div className="eyebrow">COMECE SUA JORNADA</div><h2>Sistema em destaque</h2></div><button className="textbtn" onClick={()=>go('systems')}>Ver sistema <ChevronRight size={16}/></button></section>
      <SystemCard name={data.systemName} subtitle={data.systemSubtitle} image={data.systemCoverImage} onOpen={()=>{setActiveSystemName(data.systemName);go('system');}}/>
      <section className="feature-grid">{[BookOpen,LayoutDashboard,Palette].map((Icon,i)=>{const f=data.features?.[i];return f&&(f.title||f.text)?<div className="feature" key={i}><Icon/><h3>{f.title}</h3><p>{f.text}</p></div>:null;})}</section>
    </main>}

    {page==='systems' && <main className="main page-main systems-wide"><div className="page-title"><div className="eyebrow">BIBLIOTECA</div><h1>Sistemas de RPG</h1><p>Uma coleção de universos independentes.</p></div><div className="systems-bar"><div className="searchbar"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar sistema..."/></div><div className="view-toggle"><button className={sysView==='grid'?'chosen':''} title="Blocos" onClick={()=>{setSysView('grid');localStorage.setItem('cronicas-sysview','grid');}}><LayoutGrid size={17}/></button><button className={sysView==='list'?'chosen':''} title="Lista" onClick={()=>{setSysView('list');localStorage.setItem('cronicas-sysview','list');}}><List size={17}/></button></div></div><div className={'system-list '+sysView}>{systems.filter(s=>s.toLowerCase().includes(query.toLowerCase())).map(s=><SystemCard key={s} name={s} subtitle={pageOf(s).subtitle} image={pageOf(s).cover} onOpen={()=>{setActiveSystemName(s);go('system');}}/>)}</div>{systems.length===0&&<p>Nenhum sistema cadastrado.</p>}</main>}

    {page==='system' && <main className="main page-main system-page">
      {sp.background&&<div className="system-background-layer" aria-hidden="true" style={{backgroundImage:`linear-gradient(180deg, rgba(12,13,17,.30), #111318 92%), url(${sp.background})`,filter:`blur(${Math.max(0,data.backgroundBlur)}px)`,opacity:scrollFade*(data.backgroundOpacity??0.32)}}/>}
      <button className="backbtn" onClick={()=>go('systems')}><ChevronLeft size={16}/> Voltar aos sistemas</button>
      {(()=>{
        const book=bookOf(activeSystemName); const secs=book.sections; const cur=secs.find(x=>x.id===secId)||secs[0]; const idx=cur?secs.indexOf(cur):0;
        const cq=consultQ.trim().toLowerCase(); const hits=cq?secs.filter(x=>(x.title+' '+x.body).toLowerCase().includes(cq)):[];
        return <>
          <div className="system-heading"><div><div className="eyebrow">SISTEMA INDEPENDENTE</div><h1>{activeSystemName}</h1>{sp.subtitle&&<p>{sp.subtitle}</p>}</div>{book.badge&&<span className="tag">{book.badge}</span>}</div>
          {sp.description&&<p className="lead">{sp.description}</p>}
          <div className="mode-switch"><button className={bookMode==='book'?'chosen':''} onClick={()=>setBookMode('book')}><BookOpen size={16}/> Modo livro</button><button className={bookMode==='consult'?'chosen':''} onClick={()=>setBookMode('consult')}><Search size={16}/> Modo consulta</button></div>
          {bookMode==='book'
            ?<div className="book-wrap"><aside className="book-toc"><b>{book.toc.toUpperCase()}</b>{secs.map(x=><button key={x.id} className={cur?.id===x.id?'active':''} onClick={()=>setSecId(x.id)}>{x.title}</button>)}</aside><article className="book-page">{book.label&&<div className="book-kicker">{book.label.toUpperCase()}</div>}<h2>{activeSystemName}</h2>{sp.subtitle&&<p className="book-sub">{sp.subtitle}</p>}<div className="book-rule"/>{cur&&<><h3>{cur.title}</h3><div className="rich"><Rich text={cur.body}/></div></>}{book.notice&&<div className="placeholder-note"><AlertTriangle size={17}/> {book.notice}</div>}<div className="page-number">{cur?idx+1:''}</div></article></div>
            :<div className="consult-layout"><aside className="consult-nav"><b>{book.consult.toUpperCase()}</b>{secs.map(x=><button key={x.id} className={cur?.id===x.id?'active':''} onClick={()=>{setSecId(x.id);setConsultQ('');}}>{x.title}</button>)}</aside><section className="consult-content"><div className="searchbar" style={{margin:'0 0 18px'}}><Search/><input value={consultQ} onChange={e=>setConsultQ(e.target.value)} placeholder="Buscar no livro..."/></div>{cq?(hits.length?hits.map(x=><button key={x.id} className="consult-hit" onClick={()=>{setSecId(x.id);setConsultQ('');}}><b>{x.title}</b><span>{x.body.slice(0,140)}</span></button>):<p className="muted">Nada encontrado.</p>):(cur&&<><h2>{cur.title}</h2><div className="rich"><Rich text={cur.body}/></div></>)}</section></div>}
        </>;
      })()}
      {auth.isEditor&&<section className="sheet-entry"><div><div className="eyebrow">FERRAMENTA DE CRIAÇÃO</div><h2>Editor de fichas</h2><p>Monte uma ficha do seu jeito, movendo elementos pelo espaço de trabalho.</p></div><button className="primary" onClick={()=>go('god')}>Abrir ferramentas <ChevronRight size={16}/></button></section>}
    </main>}

    {page==='sheets' && <main className="main page-main systems-wide"><FichasPage templates={library} loggedIn={!!auth.user} onLogin={()=>setShowAccount(true)} staff={auth.isEditor&&!!auth.user}/></main>}
    {page==='locked' && <LockCard onOpen={()=>setShowAccount(true)}/>}
    <div style={{display:page==='mesa'?'block':'none'}}><MesaDigital sheets={library} onOpenEditor={()=>{setGodTab('sheet');go('god');}} visible={page==='mesa'} userName={auth.name} canHost={!auth.configured||!!auth.user} initialCode={((window.location.hash.match(/^#mesa=([A-Za-z0-9]{4,8})/)||[])[1]||'').toUpperCase()}/></div>

    {page==='community' && <main className="main page-main"><div className="page-title"><div className="eyebrow">ENCONTRE A COMUNIDADE</div><h1>Comunidade</h1><p>{data.communityText}</p></div><div className="community-grid"><div className="panel"><Users/><h3>Servidor de RPG</h3><p>Espaço para conversar, organizar sessões e acompanhar novidades.</p>{communityUrl?<a className="secondary link-button" href={communityUrl} target="_blank" rel="noreferrer">Entrar na comunidade <ExternalLink size={14}/></a>:<span className="muted">Link ainda não configurado.</span>}</div><div className="panel"><FileText/><h3>Mural de comunicados</h3><p>Publicações e avisos oficiais.</p>{posts.length?posts.map(post=><article className="community-post" key={post.id}><small>{post.date}</small><h4>{post.title}</h4><p>{post.body}</p></article>):<span className="muted">Nenhum comunicado publicado.</span>}</div><div className="panel"><Info/><h3>Relatar um problema</h3><p>{data.reportText}</p>{data.reportContact?(/^https?:/.test(data.reportContact)?<a className="primary" href={data.reportContact} target="_blank" rel="noreferrer">Abrir canal de contato</a>:<span className="muted">{data.reportContact}</span>):<span className="muted">Os canais de contato serão configurados pelo proprietário.</span>}</div></div></main>}

    {page==='about' && <main className="main page-main"><div className="page-title"><div className="eyebrow">NOSSA PROPOSTA</div><h1>Sobre o projeto</h1><p>{data.aboutText}</p></div><div className="panel"><h2>Créditos e colaboradores</h2><p>Autores, colaboradores, pessoas que contribuíram com ideias, inspiração e testes.</p>{credits.length?credits.map(c=><div className="credit-row" key={c.id}><b>{c.name}</b><span>{c.role}</span></div>):<p className="muted">Os créditos serão cadastrados pelo Modo Deus.</p>}</div></main>}
    {page==='faq' && <main className="main page-main"><div className="page-title"><div className="eyebrow">DÚVIDAS FREQUENTES</div><h1>FAQ</h1><p>Respostas sobre a plataforma.</p></div>{faqItems.map(item=><details className="faq" key={item.id}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</main>}

    {page==='god' && <main className="god-layout">
      <aside className="god-sidebar"><div className="god-label"><Shield/> MODO DEUS</div>
        {[['overview','Visão geral',<LayoutDashboard/>],['appearance','Aparência',<Palette/>],['pages','Editor de páginas',<Pencil/>],['systems','Sistemas',<Library/>],['content','Conteúdo e FAQ',<FileText/>],['community','Comunidade',<Users/>],['sheet','Editor de fichas',<Columns3/>],['media','Mídia',<ImagePlus/>],['settings','Configurações',<Settings/>]].filter(t=>allowedTabs.includes(String(t[0]))).map(([id,label,icon])=><button key={String(id)} className={godTab===id?'selected':''} onClick={()=>setGodTab(String(id))}>{icon}{label}</button>)}
        
      </aside>
      <section className="god-content">
        <div className="god-top"><div><div className="eyebrow">ADMINISTRAÇÃO</div><h1>{({overview:'Visão geral',appearance:'Aparência',pages:'Editor de páginas',systems:'Sistemas',content:'Conteúdo e FAQ',community:'Comunidade',sheet:'Editor de fichas',media:'Biblioteca de mídia',settings:'Configurações'} as any)[godTab]}</h1></div><button className="secondary" onClick={()=>go('home')}><Eye size={16}/> Ver site</button></div>
        <PublishBar unpublished={unpublished} onPublish={publishContent} onReload={reloadPublished}/>
        {godTab==='overview'&&<div className="stats"><div className="stat"><span>Sistemas</span><b>{systems.length}</b></div><div className="stat"><span>Fichas salvas</span><b>{library.length}</b></div><div className="stat"><span>Publicação</span><b>{unpublished?'Alterações pendentes':'Em dia'}</b></div></div>}
        {godTab==='appearance'&&<div className="form-panel"><h2>Identidade visual</h2><label>Nome do site<input value={draft.siteName} onChange={e=>updateDraft('siteName',e.target.value)}/></label><label>Título principal<input value={draft.heroTitle} onChange={e=>updateDraft('heroTitle',e.target.value)}/></label><label>Texto principal<textarea value={draft.heroText} onChange={e=>updateDraft('heroText',e.target.value)}/></label><h3 style={{margin:'18px 0 8px'}}>Cartões da página inicial</h3>{[0,1,2].map(i=><div key={i} style={{display:'grid',gap:8,marginBottom:12}}><label>Cartão {i+1} — título<input value={draft.features?.[i]?.title??''} onChange={e=>setFeature(i,{title:e.target.value})}/></label><label>Cartão {i+1} — texto<textarea rows={2} value={draft.features?.[i]?.text??''} onChange={e=>setFeature(i,{text:e.target.value})}/></label></div>)}<p className="muted">Deixe título e texto vazios para esconder um cartão.</p><label>Frase do rodapé<input value={draft.footerText??''} onChange={e=>updateDraft('footerText',e.target.value)}/></label><label>Cor de destaque<div className="color-line"><input type="color" value={draft.accent} onChange={e=>updateDraft('accent',e.target.value)}/><code>{draft.accent}</code></div></label><div className="media-edit-grid"><div className="media-edit-card"><b>Imagem do bloco principal</b><p>Aparece no início do site, abaixo do título.</p>{draft.heroImage&&<img src={draft.heroImage} alt="" style={{maxWidth:'100%',maxHeight:90,borderRadius:8}}/>}<button className="secondary full" onClick={()=>heroFileRef.current?.click()}><Upload size={15}/> Escolher imagem</button>{draft.heroImage&&<button className="danger full" onClick={()=>updateDraft('heroImage','')}>Remover</button>}<input ref={heroFileRef} type="file" accept="image/*" hidden onChange={e=>{pickSite('heroImage',e.target.files?.[0]);e.target.value='';}}/></div><div className="media-edit-card"><b>Logo (o "C")</b><p>Substitui a letra no canto do site.</p>{draft.logoImage&&<img src={draft.logoImage} alt="" style={{maxWidth:'100%',maxHeight:90,borderRadius:8}}/>}<button className="secondary full" onClick={()=>logoFileRef.current?.click()}><Upload size={15}/> Escolher logo</button>{draft.logoImage&&<button className="danger full" onClick={()=>updateDraft('logoImage','')}>Remover</button>}<input ref={logoFileRef} type="file" accept="image/*" hidden onChange={e=>{pickSite('logoImage',e.target.files?.[0]);e.target.value='';}}/></div></div><div className="form-actions"><button className="secondary" onClick={()=>setDraft(data)}>Descartar</button><button className="primary" onClick={publishDraft}><Save size={16}/> Publicar alterações</button></div></div>}
        {godTab==='pages'&&<div className="form-panel"><h2>Conteúdo das páginas</h2><label>Qual RPG você quer editar?<select value={editName} onChange={e=>setEditSys(e.target.value)}>{systems.map(n=><option key={n} value={n}>{n}</option>)}</select></label>{editName===data.systemName?<><label>Nome do sistema<input value={draft.systemName} onChange={e=>updateDraft('systemName',e.target.value)}/></label><label>Subtítulo do sistema<input value={draft.systemSubtitle} onChange={e=>updateDraft('systemSubtitle',e.target.value)}/></label><label>Descrição do sistema<textarea value={draft.systemDescription} onChange={e=>updateDraft('systemDescription',e.target.value)}/></label><div className="media-edit-grid"><div className="media-edit-card"><b>Imagem de capa</b><p>Aparece na apresentação e no catálogo do sistema.</p>{draft.systemCoverImage&&<img src={draft.systemCoverImage} alt="Prévia da capa"/>}<button className="secondary full" onClick={()=>coverRef.current?.click()}><Upload size={15}/> Escolher capa</button><input ref={coverRef} type="file" accept="image/*" hidden onChange={e=>uploadSystemImage('cover',e.target.files?.[0])}/>{draft.systemCoverImage&&<button className="danger full" onClick={()=>updateDraft('systemCoverImage','')}>Remover capa</button>}</div><div className="media-edit-card"><b>Imagem de fundo</b><p>Fundo atmosférico dos modos Livro e Consulta, com desaparecimento durante a rolagem.</p>{draft.systemBackgroundImage&&<img src={draft.systemBackgroundImage} alt="Prévia do fundo"/>}<button className="secondary full" onClick={()=>backgroundRef.current?.click()}><Upload size={15}/> Escolher imagem de fundo</button><input ref={backgroundRef} type="file" accept="image/*" hidden onChange={e=>uploadSystemImage('background',e.target.files?.[0])}/>{draft.systemBackgroundImage&&<button className="danger full" onClick={()=>updateDraft('systemBackgroundImage','')}>Remover fundo</button>}</div></div></>:<><p className="muted">Estas alterações deste sistema são salvas na hora.</p><label>Subtítulo<input value={pageOf(editName).subtitle} onChange={e=>setSysPage(editName,{subtitle:e.target.value})}/></label><label>Descrição<textarea rows={4} value={pageOf(editName).description} onChange={e=>setSysPage(editName,{description:e.target.value})}/></label><div className="media-edit-grid">{(['cover','background'] as const).map(k=><div className="media-edit-card" key={k}><b>{k==='cover'?'Imagem de capa':'Imagem de fundo'}</b>{pageOf(editName)[k]&&<img src={pageOf(editName)[k]} alt="" style={{maxWidth:'100%',maxHeight:90,borderRadius:8}}/>}<button className="secondary full" onClick={()=>{otherKind.current=k;otherRef.current?.click();}}><Upload size={15}/> Escolher</button>{pageOf(editName)[k]&&<button className="secondary full" onClick={()=>setSysPage(editName,k==='cover'?{cover:''}:{background:''})}>Remover</button>}</div>)}</div><input ref={otherRef} type="file" accept="image/*" hidden onChange={e=>{const f=e.target.files?.[0];if(f){if(f.size>1000000)setNotice('Imagem muito grande (máx. 1 MB).');else{const r=new FileReader();r.onload=()=>{const v=String(r.result);setSysPage(editName,otherKind.current==='cover'?{cover:v}:{background:v});};r.readAsDataURL(f);}}e.target.value='';}}/></>}<div className="two-inputs"><label>Desfoque (px)<input type="number" min="0" max="30" value={draft.backgroundBlur} onChange={e=>updateDraft('backgroundBlur',Math.max(0,Math.min(30,Number(e.target.value))))}/></label><label>Intensidade (0 a 1)<input type="number" min="0" max="1" step="0.05" value={draft.backgroundOpacity} onChange={e=>updateDraft('backgroundOpacity',Math.max(0,Math.min(1,Number(e.target.value))))}/></label></div><label>Distância do desaparecimento (px)<input type="number" min="100" max="5000" value={draft.backgroundFadeDistance} onChange={e=>updateDraft('backgroundFadeDistance',Math.max(100,Math.min(5000,Number(e.target.value))))}/></label><label>Texto da comunidade<textarea value={draft.communityText} onChange={e=>updateDraft('communityText',e.target.value)}/></label><label>Texto da página Sobre<textarea value={draft.aboutText} onChange={e=>updateDraft('aboutText',e.target.value)}/></label><div className="form-actions"><button className="secondary" onClick={()=>setDraft(data)}>Descartar</button><button className="primary" onClick={publishDraft}><Save size={16}/> Publicar alterações</button></div></div>}
        {godTab==='pages'&&<BookEditor name={editName} book={bookOf(editName)} onChange={p=>setBook(editName,p)}/>}
        {godTab==='systems'&&<div className="form-panel"><h2>Gerenciador de sistemas</h2>{systems.map((name,index)=><div className="module-row" key={name}><div className="module-index">{String(index+1).padStart(2,'0')}</div><input aria-label={'Nome do sistema '+name} value={name} onChange={e=>{const next=e.target.value;setSystemPages(pg=>{if(!(name in pg))return pg;const n={...pg};n[next]=n[name];delete n[name];return n;});setBooks(b=>{if(!(name in b))return b;const n={...b};n[next]=n[name];delete n[name];return n;});if(editSys===name)setEditSys(next);setSystems(list=>list.map((v,i)=>i===index?next:v));if(index===0){setData(d=>({...d,systemName:next}));setDraft(d=>({...d,systemName:next}));if(activeSystemName===name)setActiveSystemName(next);}}}/><button className="iconbtn danger-icon" title="Remover módulo" onClick={()=>{if(window.confirm('Remover este módulo do catálogo local?'))setSystems(list=>list.filter((_,i)=>i!==index));}}><Trash2 size={16}/></button></div>)}<label>Novo sistema<input id="new-system" placeholder="Nome do sistema"/></label><button className="secondary" onClick={()=>{const el=document.getElementById('new-system') as HTMLInputElement;const v=el.value.trim();if(v&&!systems.some(x=>x.toLowerCase()===v.toLowerCase())){setSystems(list=>[...list,v]);el.value='';setNotice('Módulo criado. Agora você pode renomeá-lo ou preparar seu conteúdo.');}else setNotice('Digite um nome novo para o módulo.');}}><Plus size={16}/> Criar módulo</button></div>}
        {godTab==='content'&&<div className="cms-grid"><div className="form-panel"><h2>Gerenciar FAQ</h2><label>Pergunta<input value={newFaqQuestion} onChange={e=>setNewFaqQuestion(e.target.value)} placeholder="Digite a pergunta"/></label><label>Resposta<textarea value={newFaqAnswer} onChange={e=>setNewFaqAnswer(e.target.value)} placeholder="Escreva a resposta"/></label><button className="primary" onClick={()=>{if(!newFaqQuestion.trim()||!newFaqAnswer.trim()){setNotice('Preencha pergunta e resposta.');return;}setFaqItems(items=>[...items,{id:uid(),question:newFaqQuestion.trim(),answer:newFaqAnswer.trim()}]);setNewFaqQuestion('');setNewFaqAnswer('');setNotice('Pergunta adicionada ao FAQ.');}}><Plus size={15}/> Adicionar pergunta</button><div className="cms-list">{faqItems.map(item=><div className="cms-item" key={item.id}><div><b>{item.question}</b><p>{item.answer}</p></div><button className="iconbtn danger-icon" onClick={()=>setFaqItems(items=>items.filter(x=>x.id!==item.id))}><Trash2 size={15}/></button></div>)}</div></div><div className="form-panel"><h2>Créditos e colaboradores</h2><label>Nome<input value={newCreditName} onChange={e=>setNewCreditName(e.target.value)} placeholder="Nome ou identificação pública"/></label><label>Contribuição<input value={newCreditRole} onChange={e=>setNewCreditRole(e.target.value)} placeholder="Autor, playtester, arte..."/></label><button className="primary" onClick={()=>{if(!newCreditName.trim()||!newCreditRole.trim()){setNotice('Preencha nome e contribuição.');return;}setCredits(items=>[...items,{id:uid(),name:newCreditName.trim(),role:newCreditRole.trim()}]);setNewCreditName('');setNewCreditRole('');setNotice('Crédito adicionado.');}}><Plus size={15}/> Adicionar crédito</button><div className="cms-list">{credits.map(item=><div className="cms-item" key={item.id}><div><b>{item.name}</b><p>{item.role}</p></div><button className="iconbtn danger-icon" onClick={()=>setCredits(items=>items.filter(x=>x.id!==item.id))}><Trash2 size={15}/></button></div>)}</div></div></div>}
        {godTab==='community'&&<div className="cms-grid"><div className="form-panel"><h2>Configuração da comunidade</h2><label>Link do Discord ou comunidade<input value={communityUrl} onChange={e=>setCommunityUrl(e.target.value)} placeholder="https://discord.gg/..."/></label><label>Texto de apresentação<textarea value={draft.communityText} onChange={e=>updateDraft('communityText',e.target.value)}/></label><label>Relatar um problema — texto<textarea value={draft.reportText??''} onChange={e=>updateDraft('reportText',e.target.value)}/></label><label>Relatar um problema — contato ou link<input value={draft.reportContact??''} onChange={e=>updateDraft('reportContact',e.target.value)} placeholder="https://... ou e-mail"/></label><button className="primary" onClick={()=>{setData(d=>({...d,communityText:draft.communityText,reportText:draft.reportText??d.reportText,reportContact:draft.reportContact??d.reportContact}));setNotice('Informações da comunidade publicadas.');}}><Save size={15}/> Publicar comunidade</button></div><div className="form-panel"><h2>Mural de comunicados</h2><label>Título<input value={newPostTitle} onChange={e=>setNewPostTitle(e.target.value)} placeholder="Título do aviso"/></label><label>Comunicado<textarea value={newPostBody} onChange={e=>setNewPostBody(e.target.value)} placeholder="Texto do comunicado"/></label><button className="primary" onClick={()=>{if(!newPostTitle.trim()||!newPostBody.trim()){setNotice('Preencha título e comunicado.');return;}setPosts(items=>[{id:uid(),title:newPostTitle.trim(),body:newPostBody.trim(),date:new Date().toLocaleDateString('pt-BR')},...items]);setNewPostTitle('');setNewPostBody('');setNotice('Comunicado publicado no mural local.');}}><Plus size={15}/> Publicar aviso</button><div className="cms-list">{posts.map(post=><div className="cms-item" key={post.id}><div><small>{post.date}</small><b>{post.title}</b><p>{post.body}</p></div><button className="iconbtn danger-icon" onClick={()=>setPosts(items=>items.filter(x=>x.id!==post.id))}><Trash2 size={15}/></button></div>)}</div></div></div>}
        {godTab==='sheet'&&<div className="sheet-editor">
          <div className="sheet-toolbar"><div><h2>Construtor visual de fichas</h2><p>Arraste os elementos no papel. Selecione um elemento para editar.</p></div><div className="toolbar-buttons"><button onClick={()=>addBlock('heading')}><Type/> Título</button><button onClick={()=>addBlock('text')}><FileText/> Texto</button><button onClick={()=>addBlock('field')}><SquarePlus/> Campo</button><button onClick={()=>addBlock('table')}><Table2/> Tabela</button><button onClick={()=>addBlock('image')}><ImagePlus/> Imagem</button><button onClick={()=>addBlock('check')}><Check/> Marcar</button><button onClick={()=>addBlock('counter')}><Plus/> Contador</button><button onClick={()=>addBlock('bar')}><Columns3/> Barra</button></div></div>
          <div className="builder-grid"><div className="canvas-wrap"><div className="paper-label">FOLHA A4 · PÁGINA {pg+1} DE {sheet.pages||1}</div><div className="page-ctl"><button className="secondary" disabled={pg===0} onClick={()=>{setPg(pg-1);setSelected(null);}}>◀</button><button className="secondary" disabled={pg>=(sheet.pages||1)-1} onClick={()=>{setPg(pg+1);setSelected(null);}}>▶</button><button className="secondary" onClick={addPage}><Plus size={14}/> Nova página</button>{(sheet.pages||1)>1&&<button className="danger" onClick={removePage}>Remover página</button>}</div><div className="sheet-canvas" ref={canvasRef} onDragOver={e=>e.preventDefault()} onDrop={onDrop}>
            {sheet.blocks.filter(b=>(b.page??0)===pg).map(b=><div key={b.id} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',b.id)} onClick={()=>setSelected(b.id)} className={'sheet-block '+(selected===b.id?'picked':'')} style={{left:b.x+'%',top:b.y+'%',width:b.w+'%',minHeight:b.h+'%'}}>
              <BlockBody b={b} value={b.content}/>
              <span className="move-hint"><Move size={11}/></span>
            </div>)}
          </div></div>
          <aside className="properties"><h3>Propriedades</h3>{selectedBlock?<><label>Nome/título<input value={selectedBlock.title||''} onChange={e=>updateBlock(selectedBlock.id,{title:e.target.value})}/></label><label>Conteúdo<textarea rows={5} value={selectedBlock.content} onChange={e=>updateBlock(selectedBlock.id,{content:e.target.value})}/></label><div className="two-inputs"><label>Largura %<input type="number" min="8" max="100" value={selectedBlock.w} onChange={e=>updateBlock(selectedBlock.id,{w:Number(e.target.value)})}/></label><label>Altura %<input type="number" min="5" max="100" value={selectedBlock.h} onChange={e=>updateBlock(selectedBlock.id,{h:Number(e.target.value)})}/></label></div><div className="two-inputs"><label>Posição X<input type="number" min="0" max="95" value={selectedBlock.x} onChange={e=>updateBlock(selectedBlock.id,{x:Number(e.target.value)})}/></label><label>Posição Y<input type="number" min="0" max="95" value={selectedBlock.y} onChange={e=>updateBlock(selectedBlock.id,{y:Number(e.target.value)})}/></label></div><div className="position-picker"><b>Posicionamento rápido · 9 pontos</b><div className="position-grid">{[{x:5,y:5,t:'↖',n:'Superior esquerdo'},{x:40,y:5,t:'↑',n:'Superior'},{x:75,y:5,t:'↗',n:'Superior direito'},{x:5,y:43,t:'←',n:'Esquerda'},{x:40,y:43,t:'✥',n:'Centro'},{x:75,y:43,t:'→',n:'Direita'},{x:5,y:80,t:'↙',n:'Inferior esquerdo'},{x:40,y:80,t:'↓',n:'Inferior'},{x:75,y:80,t:'↘',n:'Inferior direito'}].map(point=><button type="button" title={point.n} key={point.n} onClick={()=>updateBlock(selectedBlock.id,{x:point.x,y:point.y})}>{point.t}</button>)}</div><small>Escolha uma posição-base e depois ajuste X/Y livremente.</small></div>{selectedBlock.type==='image'&&<button className="secondary full" onClick={()=>fileRef.current?.click()}><Upload size={15}/> Enviar imagem</button>}<button className="danger full" onClick={()=>deleteBlock(selectedBlock.id)}><Trash2 size={15}/> Excluir elemento</button></>:<p className="muted">Clique em um elemento da ficha para editar suas propriedades.</p>}</aside></div>
          <div className="sheet-footer"><select value={sheet.id||''} onChange={e=>{const f=library.find(x=>x.id===e.target.value);if(f){setSheet(f);setSelected(null);}}}><option value="">Ficha não salva</option>{library.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select><input value={sheet.name} onChange={e=>setSheet(x=>({...x,name:e.target.value}))}/><button className="secondary" onClick={()=>{setSheet({...initialSheet,id:undefined,name:'Nova ficha'});setSelected(null);}}>Nova ficha</button><button className="secondary" onClick={()=>{setSheet(x=>({...initialSheet,id:x.id,name:x.name}));setSelected(null);setNotice('Modelo inicial restaurado.')}}><RefreshCw size={15}/> Restaurar modelo</button>{sheet.id&&<button className="secondary" onClick={()=>{setLibrary(l=>l.filter(x=>x.id!==sheet.id));setSheet(x=>({...x,id:undefined}));setNotice('Ficha removida da biblioteca.');}}>Excluir</button>}<button className="primary" onClick={saveSheet}><Save size={15}/> Salvar ficha</button></div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={uploadImage}/>
        </div>}
        {godTab==='media'&&<MediaAdmin isOwner={auth.isAdmin}/>}
                {godTab==='settings'&&auth.isOwner&&<AdminAccess auth={auth}/>}
      </section>
    </main>}

    {page!=='mesa' && <footer className="footer"><span>© {new Date().getFullYear()} {data.siteName}</span><span>{data.footerText}</span></footer>}
    {showAccount&&(auth.configured?<AuthModal auth={auth} onClose={()=>setShowAccount(false)}/>:<div className="modal-backdrop" onClick={()=>setShowAccount(false)}><div className="modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowAccount(false)}><X/></button><div className="eyebrow">PERFIL DA PLATAFORMA</div><h2>Criar perfil</h2><p>Esta é uma demonstração local. O login Google será conectado em uma etapa posterior.</p><label>Nome de usuário<input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Ex.: aventureiro_01" maxLength={20}/></label><label>Gênero<select value={gender} onChange={e=>setGender(e.target.value)}><option>Masculino</option><option>Feminino</option><option>Prefiro não identificar</option></select></label><label className="check"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> Concordo com os termos demonstrativos.</label><button className="primary full" onClick={createAccount}>Criar perfil</button><small>3–20 caracteres. Permitidos: letras, números e @ # % _ . -</small></div></div>)}
    {notice&&<div className="toast"><Check size={16}/>{notice}</div>}
  </div>;
}

function SystemCard({name,subtitle,image,onOpen}:{name:string;subtitle:string;image?:string;onOpen:()=>void}){
  return <button className="system-card" onClick={onOpen}>{image&&<div className="card-art" style={{backgroundImage:`linear-gradient(180deg,#1118,#111c),url(${image})`,backgroundSize:'cover',backgroundPosition:'center'}}/>}<div className="card-copy"><div><h3>{name}</h3>{subtitle&&<p>{subtitle}</p>}</div><ChevronRight/></div></button>;
}

function BookEditor({name,book,onChange}:{name:string;book:Book;onChange:(p:Partial<Book>)=>void}){
  const setSec=(i:number,p:Partial<Section>)=>onChange({sections:book.sections.map((x,k)=>k===i?{...x,...p}:x)});
  const mv=(i:number,d:number)=>{const j=i+d;if(j<0||j>=book.sections.length)return;const a=[...book.sections];[a[i],a[j]]=[a[j],a[i]];onChange({sections:a});};
  return <div className="form-panel" style={{marginTop:18}}>
    <h2>Livro e sumário — {name}</h2>
    <div className="two-inputs"><label>Título do sumário<input value={book.toc} onChange={e=>onChange({toc:e.target.value})}/></label><label>Título do modo consulta<input value={book.consult} onChange={e=>onChange({consult:e.target.value})}/></label></div>
    <label>Texto acima da página do livro (vazio = some)<input value={book.label} onChange={e=>onChange({label:e.target.value})}/></label>
    <label>Etiqueta ao lado do título (vazio = some)<input value={book.badge} onChange={e=>onChange({badge:e.target.value})}/></label>
    <label>Aviso no fim da página (vazio = some)<textarea value={book.notice} onChange={e=>onChange({notice:e.target.value})}/></label>
    <h3 style={{margin:'14px 0 6px'}}>Seções do sumário</h3>
    {book.sections.map((x,i)=><div key={x.id} style={{border:'1px solid #ffffff1f',borderRadius:10,padding:10,marginBottom:10,display:'grid',gap:8}}>
      <div style={{display:'flex',gap:6}}><input style={{flex:1}} value={x.title} onChange={e=>setSec(i,{title:e.target.value})}/><button className="secondary" onClick={()=>mv(i,-1)}>↑</button><button className="secondary" onClick={()=>mv(i,1)}>↓</button><button className="danger" onClick={()=>{if(window.confirm('Excluir a seção "'+x.title+'"?'))onChange({sections:book.sections.filter((_,k)=>k!==i)});}}><Trash2 size={15}/></button></div>
      <textarea rows={6} value={x.body} placeholder="Escreva o conteúdo desta seção." onChange={e=>setSec(i,{body:e.target.value})}/>
      <small className="muted"># título grande · ## título médio · ### título pequeno · - item de lista · **negrito** · linha em branco = novo parágrafo</small>
    </div>)}
    <button className="secondary" onClick={()=>onChange({sections:[...book.sections,{id:'sec-'+Math.random().toString(36).slice(2,8),title:'Nova seção',body:''}]})}><Plus size={15}/> Adicionar seção</button>
  </div>;
}
