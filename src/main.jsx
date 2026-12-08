import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, Check, ChevronDown, CircleHelp, Clipboard, FileText, LoaderCircle, LockKeyhole, MessageCircleQuestion, Pencil, RotateCcw, Sparkles, WandSparkles } from 'lucide-react';
import './styles.css';

const sampleRequests = [
  {
    name: 'Bean & Bloom',
    type: 'Neighbourhood coffee shop',
    request: 'I need a modern logo for my new coffee shop, Bean & Bloom. Make it warm and memorable. I want a cup or coffee bean in it. I need it soon.',
  },
  {
    name: 'Moss & Mirth',
    type: 'Plant and gift shop',
    request: 'We are opening a plant and gift shop called Moss & Mirth. We want a cheerful logo that feels handmade but still looks polished. Maybe use a leaf. It should work on our storefront and small product tags. We are hoping to launch next month.',
  },
  {
    name: 'Northline',
    type: 'Outdoor clothing brand',
    request: 'Please design a bold logo for Northline, a new outdoor clothing brand for hikers. It should feel dependable and adventurous, not too complicated. We like the idea of a mountain shape. We need something for our website and jackets before the autumn launch.',
  },
  {
    name: 'Willow & Rye',
    type: 'Bakery website',
    request: 'We run a small bakery called Willow & Rye and we want a website. It should look clean and friendly, and customers should be able to order online. Maybe a blog too. We want it live before the holiday season. Our budget is not huge.',
  },
];

const STORAGE_KEY = 'briefready:last-review:v1';

function loadSaved() {
  try {
    const d = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    const r = d && d.result;
    if (d && typeof d.request === 'string' && r && typeof r.title === 'string' && typeof r.overview === 'string'
      && ['deliverables', 'confirmed', 'unclear', 'missing', 'questions'].every(k => Array.isArray(r[k]))) return d;
  } catch { /* nothing saved, or unreadable */ }
  return null;
}
const saved = loadSaved();

function Brand() {
  return <a className="brand" href="#top" aria-label="BriefReady home"><span className="brand-icon"><FileText size={18} strokeWidth={2.1}/><i/></span><span>brief<span className="brand-light">ready</span> <span className="brand-light">| Team Boori Boori</span></span></a>;
}

function Badge({ kind, children }) {
  const icon = kind === 'confirmed' ? <Check size={13}/> : kind === 'unclear' ? <CircleHelp size={13}/> : <span className="missing-dot"/>;
  return <span className={`badge badge-${kind}`}>{icon}{children}</span>;
}

function Donut({ confirmed, unclear, missing, pct }) {
  const total = confirmed + unclear + missing;
  const r = 48, c = 2 * Math.PI * r;
  let offset = 0;
  const parts = [['confirmed', confirmed], ['unclear', unclear], ['missing', missing]];
  return <svg className="donut" viewBox="0 0 120 120" role="img" aria-label={`${confirmed} confirmed, ${unclear} unclear, ${missing} missing`}>
    <circle className="donut-track" cx="60" cy="60" r={r} fill="none" strokeWidth="14"/>
    {total > 0 && parts.map(([kind, v]) => {
      if (!v) return null;
      const len = v / total * c;
      const dash = Math.max(len - 2, 0);
      const el = <circle key={kind} className={`donut-seg seg-${kind}`} cx="60" cy="60" r={r} fill="none" strokeWidth="14" strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={-offset} transform="rotate(-90 60 60)"/>;
      offset += len;
      return el;
    })}
    <text x="60" y="58" textAnchor="middle" className="donut-pct">{pct}%</text>
    <text x="60" y="76" textAnchor="middle" className="donut-sub">confirmed</text>
  </svg>;
}

function FindingCard({ item, kind, onEdit, editing, onChange, onSave, active, onShowQuote }) {
  return <article className={`finding-card finding-${kind}${active ? ' is-active' : ''}`}>
    <div className="finding-top"><Badge kind={kind}>{kind}</Badge><button className="icon-btn" aria-label="Edit finding" onClick={onEdit}><Pencil size={14}/></button></div>
    {editing ? <><textarea className="edit-field" value={item.item} onChange={e=>onChange({...item,item:e.target.value})}/><button className="text-action" onClick={onSave}>Done</button></> : <h4>{item.item}</h4>}
    {item.sourceQuote && <button className="quote-link" aria-pressed={active} onClick={onShowQuote}><span>“{item.sourceQuote}”</span><small>{active ? 'Showing in the request' : 'Show in the request'}</small></button>}
    <p>{item.reason}</p>
  </article>;
}

function App() {
  const [request, setRequest] = useState(saved ? saved.request : '');
  const [result, setResult] = useState(saved ? saved.result : null);
  const [mode, setMode] = useState(saved ? 'gemini' : '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [editing, setEditing] = useState('');
  const [copied, setCopied] = useState('');
  const [showAllQuestions, setShowAllQuestions] = useState(true);
  const [activeQuote, setActiveQuote] = useState(null);

  const counts = useMemo(() => result ? ({confirmed:result.confirmed.length,unclear:result.unclear.length,missing:result.missing.length}) : null,[result]);

  const analytics = useMemo(() => {
    if (!result) return null;
    const c = result.confirmed.length, u = result.unclear.length, m = result.missing.length;
    const total = c + u + m;
    const pct = total ? Math.round((c / total) * 100) : 0;
    const grounded = result.confirmed.filter(x => x.sourceQuote).length;
    const q = result.questions.length;
    const open = u + m;
    const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const insights = [
      `${c} of ${total} points are confirmed (${pct}%).`,
      open === 0 ? 'No open points. Still read the brief before you share it.' : `${plural(open, 'point')} still need the client: ${m} missing, ${u} unclear.`,
      c > 0 ? `${grounded} of ${c} confirmed points link to a phrase in the request.${grounded < c ? ' Check the rest by hand.' : ''}` : 'Nothing is confirmed yet, so the draft brief is mostly open.',
      `${plural(q, 'question')} drafted for the client.`,
    ];
    return { c, u, m, total, pct, insights };
  }, [result]);

  useEffect(() => { if (!result) setActiveQuote(null); }, [result]);

  useEffect(() => {
    try {
      if (result) localStorage.setItem(STORAGE_KEY, JSON.stringify({ request, result }));
      else localStorage.removeItem(STORAGE_KEY);
    } catch { /* storage unavailable: the review still works, it just won't survive a refresh */ }
  }, [request, result]);

  async function analyze(requestOverride = request) {
    const requestText = requestOverride.trim();
    if (requestText.length < 12) { setError('Add a little more detail to the request first.'); return; }
    setError(''); setCopied(''); setEditing('');
    setRequest(requestText);
    setLoading(true); setResult(null); setMode('');
    try {
      const response = await fetch('/api/analyze',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({request:requestText})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Analysis failed. Please try again.');
      setResult(data.result); setMode('gemini'); setTab('all');
    } catch(e) { setError(e.message || 'Could not connect to BriefReady. Start the app server and try again.'); }
    finally { setLoading(false); }
  }

  async function copyText(key,text) {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(()=>setCopied(''),1800); }
    catch { setError('Clipboard access is unavailable in this browser. Select and copy the text instead.'); }
  }
  function briefText() {
    if (!result) return '';
    return `${result.title}\n\n${result.overview}\n\nDELIVERABLES\n${result.deliverables.map(x=>`• ${x}`).join('\n')}\n\nTO CLARIFY\n${[...result.unclear,...result.missing].map(x=>`• ${x.item}`).join('\n')}`;
  }
  function startOver() { setResult(null); setMode(''); setTab('all'); setRequest(''); setError(''); }
  function showQuote(id, text) {
    setActiveQuote(activeQuote && activeQuote.id === id ? null : { id, text });
    document.getElementById('original-request')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  const visibleGroups = result ? [
    ['confirmed',result.confirmed,'Confirmed'],['unclear',result.unclear,'Unclear'],['missing',result.missing,'Missing']
  ].filter(([key])=>tab==='all'||tab===key) : [];

  const quoteAt = activeQuote ? request.toLowerCase().indexOf(activeQuote.text.toLowerCase()) : -1;

  const composer = <>
    <label className="sr-only" htmlFor="request-box">Paste a client project request</label>
    <div className="textarea-wrap"><textarea id="request-box" maxLength={6000} value={request} onChange={e=>{setRequest(e.target.value);setError('')}} placeholder={'Paste a client message here…\n\nFor example: “I need a modern logo for my new coffee shop. Make it warm and memorable. I need it soon.”'} aria-label="Paste a client project request"/><div className="textarea-footer"><span><LockKeyhole size={13}/> Only used for this review. Kept in this browser.</span><span className="input-count">{request.length.toLocaleString()} <i>/ 6,000</i></span></div></div>
    <div className="composer-actions"><span className="sample-hint">Try a sample below, or paste your own.</span><button className="clear-btn" onClick={()=>{setRequest('');setResult(null);setMode('');setError('')}} disabled={!request}>Clear text</button></div>
    <details className="sample-examples"><summary><span><WandSparkles size={15}/> Try a sample request with Gemini</span><ChevronDown size={15}/></summary><p>Choose a sample to send it straight to the API. Each one produces a fresh analysis.</p><div className="sample-list">{sampleRequests.map(sample=><button className="sample-card" key={sample.name} disabled={loading} onClick={()=>analyze(sample.request)}><span className="sample-card-copy"><b>{sample.name}</b><small>{sample.type}</small></span><span className="sample-card-action">{loading?'Working…':'Analyze'} <ArrowRight size={13}/></span></button>)}</div></details>
    <button className="analyze-btn" onClick={()=>analyze()} disabled={loading||request.trim().length<12}>{loading?<><LoaderCircle className="spin" size={17}/> Reading the request…</>:<>Make my brief clearer <ArrowRight size={16}/></>}</button>
    <p className="privacy-note"><LockKeyhole size={12}/> AI creates a first draft. You check and decide what to share.</p>
  </>;

  return <div id="top" className="app-shell">
    <header className="topbar"><div className="topbar-inner">
      <Brand/>
      <ol className="steps" aria-label="Progress">
        <li className={result ? 'step done' : 'step on'}>{result && <Check size={13}/>}Paste request</li>
        <li className={result ? 'step on' : 'step'}>Review findings</li>
        <li className="step">Share brief</li>
      </ol>
      {result ? <button className="ghost-btn" onClick={startOver}><RotateCcw size={14}/> New brief</button> : <span className="topbar-note">Scope, made clearer</span>}
    </div></header>

    <main className="main">
      {error && <div className="error-box" role="alert">{error}</div>}

      {!result ? <div className="start-grid">
        <section className="composer-card panel" aria-labelledby="request-title">
          <h1>Before the first draft, get on the same page.</h1>
          <p className="lede">Turn a client’s message into a brief you can both understand. Start with their words; we’ll help surface the details that need a conversation.</p>
          <h2 id="request-title" className="field-title">What did the client ask for?</h2>
          {composer}
        </section>

        <aside className="side" aria-live="polite">
          <div className="side-card">
            <div className="side-head">{loading ? <LoaderCircle className="spin" size={17}/> : <FileText size={17}/>}<h2>{loading ? 'Reading the request…' : 'Your review will appear here'}</h2></div>
            <p>We’ll sort the request into confirmed details, open questions, and decisions still to make.</p>
            <div className="waiting-list"><div><Badge kind="confirmed">Confirmed</Badge><span>What the client clearly said</span></div><div><Badge kind="unclear">Unclear</Badge><span>Words that could mean different things</span></div><div><Badge kind="missing">Missing</Badge><span>Important details not yet provided</span></div></div>
          </div>
          <div className="side-card principles">
            <div><b>Grounded in their words</b><p>Each finding points back to the original request.</p></div>
            <div><b>Reviewed by you</b><p>Edit the draft before it leaves your screen.</p></div>
            <div><b>Built for a better conversation</b><p>Bring the open decisions back to your client.</p></div>
          </div>
        </aside>
      </div> : <div className="dash">
        <section className="col col-source" aria-label="Original request">
          <div className="panel original" id="original-request">
            <div className="panel-head"><span className="panel-title"><FileText size={15}/> Original request</span><button className="copy-btn" onClick={()=>copyText('original',request)}>{copied==='original'?<Check size={14}/>:<Clipboard size={14}/>} {copied==='original'?'Copied':'Copy'}</button></div>
            <p className="original-text">{activeQuote && quoteAt > -1 ? <>{request.slice(0,quoteAt)}<mark>{request.slice(quoteAt,quoteAt+activeQuote.text.length)}</mark>{request.slice(quoteAt+activeQuote.text.length)}</> : request}</p>
            {activeQuote && quoteAt === -1 && <p className="hl-note">This exact phrase wasn’t found in the request, so it can’t be highlighted.</p>}
            {!activeQuote && <p className="hl-hint">Select “Show in the request” on a finding to see where it came from.</p>}
          </div>
          <details className="panel rerun"><summary><span>Edit the request and run again</span><ChevronDown size={15}/></summary><div className="rerun-body">{composer}</div></details>
        </section>

        <section className="col col-findings" aria-labelledby="analysis-title" aria-live="polite">
          <div className="results-head">
            <div className="results-title-row"><h2 id="analysis-title">Here’s what we found</h2><span className="mode-chip gemini"><span/> Gemini analysis</span></div>
            <p>Use this as a conversation starter. Your client has the final say.</p>
          </div>
          <section className="panel analytics" aria-label="Overall insights">
            <div className="panel-head"><span className="panel-title"><Sparkles size={15}/> Overall insights</span></div>
            <div className="analytics-inner">
              <Donut confirmed={analytics.c} unclear={analytics.u} missing={analytics.m} pct={analytics.pct}/>
              <ul className="legend">{[['confirmed','Confirmed',analytics.c],['unclear','Unclear',analytics.u],['missing','Missing',analytics.m]].map(([kind,label,n])=>{const share=analytics.total?Math.round(n/analytics.total*100):0;return <li key={kind} className="legend-row"><span className="legend-top"><span className="legend-name"><i className={`legend-dot dot-${kind}`}/>{label}</span><span className="legend-num">{n} <small>{share}%</small></span></span><span className="legend-bar"><span className={`legend-fill fill-${kind}`} style={{width:`${share}%`}}/></span></li>})}</ul>
            </div>
            <ul className="insight-list">{analytics.insights.map((t,i)=><li key={i}>{t}</li>)}</ul>
            <p className="analytics-note">Counts points only. It doesn’t measure how important each point is.</p>
          </section>
          <div className="status-tabs" role="tablist" aria-label="Filter findings">{[['all','Everything',counts.confirmed+counts.unclear+counts.missing],['confirmed','Confirmed',counts.confirmed],['unclear','Unclear',counts.unclear],['missing','Missing',counts.missing]].map(([key,label,n])=><button key={key} role="tab" aria-selected={tab===key} className={`tab-card tab-${key}${tab===key?' active':''}`} onClick={()=>setTab(key)}><span className="tab-label">{key!=='all'&&<i className="tab-dot"/>}{label}</span><span className="tab-count">{n}</span></button>)}</div>
          <div className="finding-groups">{visibleGroups.map(([kind,items,label])=><section key={kind} className={`finding-group group-${kind}`}><div className="group-title"><Badge kind={kind}>{label}</Badge><span>{items.length} {items.length===1?'detail':'details'}</span></div><div className="finding-list">{items.map((item,i)=>{const id=`${kind}-${i}`;return <FindingCard key={id} item={item} kind={kind} editing={editing===id} active={!!activeQuote && activeQuote.id===id} onShowQuote={()=>showQuote(id,item.sourceQuote)} onEdit={()=>setEditing(editing===id?'':id)} onChange={next=>{const copy={...result,[kind]:[...result[kind]]};copy[kind][i]=next;setResult(copy)}} onSave={()=>setEditing('')}/>})}</div></section>)}</div>
        </section>

        <aside className="col col-brief" aria-label="Draft brief and client questions">
          <section className="panel brief">
            <div className="panel-head"><span className="panel-title"><FileText size={15}/> Draft project brief</span><button className="copy-btn" onClick={()=>copyText('brief',briefText())}>{copied==='brief'?<Check size={14}/>:<Clipboard size={14}/>} {copied==='brief'?'Copied':'Copy brief'}</button></div>
            <h3 contentEditable suppressContentEditableWarning onBlur={e=>setResult({...result,title:e.currentTarget.innerText})}>{result.title}</h3>
            <div className="editable-text" contentEditable suppressContentEditableWarning onBlur={e=>setResult({...result,overview:e.currentTarget.innerText})}>{result.overview}</div>
            <p className="edit-hint"><Pencil size={12}/> Click any text in the brief to edit it.</p>
            <div className="deliverables"><h4>What’s in scope</h4>{result.deliverables.map((d,i)=>{const tbc=/^to be confirmed/i.test(d.trim());return <div className={`deliverable${tbc?' is-tbc':''}`} key={i}>{tbc?<CircleHelp size={14}/>:<Check size={14}/>}<span contentEditable suppressContentEditableWarning onBlur={e=>{const next=[...result.deliverables];next[i]=e.currentTarget.innerText;setResult({...result,deliverables:next})}}>{d}</span></div>})}{result.deliverables.some(d=>/^to be confirmed/i.test(d.trim()))&&<p className="tbc-hint">Items with a question mark are still to be confirmed with the client.</p>}</div>
          </section>

          <section className="panel questions-card">
            <div className="questions-intro"><span className="questions-icon"><MessageCircleQuestion size={17}/></span><span><b>Questions for the client</b><small>Edit them to sound like you, then copy.</small></span></div>
            <div className="question-list">{result.questions.map((q,i)=><div className="question-row" key={i}><span className="question-number">{i+1}</span><p contentEditable suppressContentEditableWarning onBlur={e=>{const next=[...result.questions];next[i]=e.currentTarget.innerText;setResult({...result,questions:next})}}>{q}</p><button className="copy-one" aria-label="Copy question" onClick={()=>copyText(`q-${i}`,q)}>{copied===`q-${i}`?<Check size={14}/>:<Clipboard size={14}/>}</button></div>)}<button className="copy-all" onClick={()=>copyText('questions',result.questions.join('\n'))}>{copied==='questions'?<Check size={14}/>:<Clipboard size={14}/>} {copied==='questions'?'Copied questions':'Copy all questions'}</button></div>
          </section>
        </aside>
      </div>}
    </main>
    <footer className="footer"><Brand/><span>Make the brief clear. Then make it real.</span><span className="footer-team">By <b>Team Boori Boori</b></span></footer>
  </div>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);