import React from 'react';

// Texto simples com formatação leve (sem HTML, seguro):
//  "# título" / "## subtítulo" / "### menor"   -> títulos
//  "- item" (traço + espaço)                    -> bolinha de lista
//  "**texto**"                                  -> negrito
//  linha em branco separa parágrafos
const inline = (t: string) =>
  t.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    /^\*\*[^*]+\*\*$/.test(p) ? <strong key={i}>{p.slice(2, -2)}</strong> : <React.Fragment key={i}>{p}</React.Fragment>);

export function Rich({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [], para: string[] = [], k = 0;
  const flushList = () => { if (list.length) { out.push(<ul key={k++}>{list.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>); list = []; } };
  const flushPara = () => { if (para.length) { out.push(<p key={k++}>{para.map((x, i) => <React.Fragment key={i}>{i > 0 && <br />}{inline(x)}</React.Fragment>)}</p>); para = []; } };
  for (const raw of (text || '').split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) { flushList(); flushPara(); continue; }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) { flushList(); flushPara(); const L = h[1].length; out.push(React.createElement(L === 1 ? 'h3' : L === 2 ? 'h4' : 'h5', { key: k++, className: 'rich-h' + L }, inline(h[2]))); continue; }
    const li = /^\s*[-*]\s+(.*)$/.exec(line);
    if (li) { flushPara(); list.push(li[1]); continue; }
    flushList(); para.push(line);
  }
  flushList(); flushPara();
  return <>{out}</>;
}
