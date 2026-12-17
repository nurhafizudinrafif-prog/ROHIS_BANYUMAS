import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Edit3, Plus, X, Eye, Monitor, Smartphone, Image as ImageIcon, ChevronDown, ChevronUp, Save, GripVertical, Heading2, Bold, Italic, Underline, Link as LinkIcon, List, ListOrdered, Table, Quote, Square, Type, PanelTop, Trash2, AlignLeft, Calendar, Clock, User, ArrowLeft } from 'lucide-react';
import ImageUploadField from './ImageUploadField';
import ArticleBlocks, { articlePhotoCandidates } from '@shared/components/ArticleBlocks.jsx';
import { articleSlug, blockPlainText, fallbackForArticle, getArticleBlocks, newArticleBlock, serializeArticle } from '@shared/services/articleBlocks.js';
import publicBase from '../../../public-app/src/index.css?raw';
import publicPremium from '../../../public-app/src/premium.css?raw';
import publicShowcase from '../../../public-app/src/showcase.css?raw';
import publicOptical from '../../../public-app/src/optical-theme.css?raw';
import materials from '@shared/styles/materials.css?raw';
import blockStyles from '@shared/styles/article-blocks.css?raw';
import './ArticleEditor.css';

const BLOCK_LABELS = {intro:'Pengantar & foto',paragraph:'Paragraf',heading:'Subjudul',list:'Daftar',table:'Tabel',image:'Foto',quote:'Kutipan',points:'Kotak poin bernomor'};
const BLOCK_ICONS = {intro:PanelTop,paragraph:AlignLeft,heading:Heading2,list:List,table:Table,image:ImageIcon,quote:Quote,points:ListOrdered};
const CATEGORIES=['Motivasi','Edukasi','Dakwah','Ibadah','Akhlak','Sosial','Kepemimpinan'];
const frameDoc = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"><style>'+['p,h1,h2,h3,h4,ul,ol,blockquote,figure{margin:0}button,input,textarea,select{font:inherit}img{display:block;max-width:100%}',publicBase.replace(/@import\s+["\x27]tailwindcss["\x27];?/g,''),publicPremium,materials,publicShowcase,publicOptical,blockStyles,
'html,body{margin:0;min-height:100%;}*{box-sizing:border-box}body{background:linear-gradient(135deg,#eeefe4,#f5f3e9);color:#173d2e;font-family:var(--rk-font-sans)}#article-preview-root{min-height:100vh}.article-preview-navbar{display:flex;align-items:center;gap:10px;margin:16px auto 0;padding:12px 18px;width:min(94%,1060px);border-radius:28px;background:#f8f8ef;border:1px solid white;box-shadow:0 4px 12px #14281826;color:#143f30}.article-preview-navbar img{width:34px;height:34px;object-fit:contain}.article-preview-navbar strong{font-size:19px;display:block;line-height:1}.article-preview-navbar small{font-size:10px;display:block}.article-preview-navbar .article-preview-nav-right{margin-left:auto;font-size:12px;padding:10px 15px;background:#133d2e;color:white;border-radius:999px}.rk-detail-section{padding-top:24px}.rk-detail-title{margin-top:14px}.rk-article-blocks a{pointer-events:none}.rk-detail-body-card{margin-top:24px}@media(max-width:600px){.article-preview-navbar .article-preview-nav-right{font-size:10px;padding:8px 10px}}'
].join('\n')+'</style></head><body><main id="article-preview-root" class="rk-site"></main></body></html>';

function ArticlePreview({draft,blocks,mode}) {
  const viewport=useRef(null), frame=useRef(null);
  const [target,setTarget]=useState(null), [size,setSize]=useState({width:0,height:0});
  const width=mode==='mobile'?390:1100;
  const scale=Math.max(.1,Math.min(1,size.width/width || 1));
  useLayoutEffect(()=>{
    const el=viewport.current;
    if(!el) return;
    const measure=()=>setSize({width:el.clientWidth,height:el.clientHeight});
    const observer=new ResizeObserver(measure);observer.observe(el);measure();return()=>observer.disconnect();
  },[]);
  const count=blocks.map(blockPlainText).join(' ').trim().split(/\s+/).filter(Boolean).length;
  return <div className="ae-preview-frame" ref={viewport}><div className="ae-frame-size" style={{width:width*scale,height:size.height||600}}>
    <iframe ref={frame} srcDoc={frameDoc} title="Pratinjau artikel website" onLoad={()=>{setTarget(frame.current?.contentDocument?.getElementById('article-preview-root')||null);}} style={{width,height:Math.max(1,size.height/scale||600),transform:'scale('+scale+')'}}/>
    {target&&createPortal(<><div className="article-preview-navbar"><img src="/logo.png" alt="Logo ROHIS"/><div><strong>ROKABA</strong><small>ROHIS Kabupaten Banyumas</small></div><span className="article-preview-nav-right">Hubungi kami</span></div><div className="rk-page"><article className="rk-detail-section"><div className="rk-container"><div className="rk-detail-header"><div className="rk-article-top-bar"><span className="rk-back-link"><ArrowLeft size={16}/> Artikel</span><span className="rk-glass-chip">{draft.category||'Motivasi'}</span></div><h1 className="rk-detail-title">{draft.title||'Judul artikel'}</h1><div className="rk-detail-meta"><span><Calendar size={15}/>{draft.date||new Date().toISOString().slice(0,10)}</span><span><Clock size={15}/>{Math.max(1,Math.ceil(count/200))} menit baca</span><span><User size={15}/>{draft.author||'Tim ROKABA'}</span></div><div className="rk-soft-card rk-detail-body-card rk-article-reading-card-v3"><ArticleBlocks blocks={blocks} title={draft.title}/></div></div></div></article></div></>,target)}
  </div></div>;
}

function Field({label,children}) {return <label className="ae-field"><span className="form-label-soft">{label}</span>{children}</label>;}
function Btn({children,onClick,label,disabled,className='',...props}) {return <button type="button" className={'ae-tool '+className} onClick={onClick} title={label} aria-label={label} disabled={disabled} {...props}>{children}</button>;}

export default function ArticleEditor({article,index,isNew,onClose,onSave,existingSlugs=[]}) {
  const [draft,setDraft]=useState(()=>({...article}));
  const [blocks,setBlocks]=useState(()=>getArticleBlocks(article,fallbackForArticle(article,index),isNew));
  const [opened,setOpened]=useState(()=>new Set([isNew?blocks[0]?.id:(blocks.find(b=>b.type==='points')||blocks[0])?.id].filter(Boolean)));
  const [active,setActive]=useState(null);
  const [settings,setSettings]=useState(false);
  const [device,setDevice]=useState('desktop'),[tab,setTab]=useState('edit');
  const [saving,setSaving]=useState(false),[error,setError]=useState('');
  const [dragged,setDragged]=useState(null);
  const activeText=useRef(null);
  const dialog=useRef(null);
  const wordCount=useMemo(()=>blocks.map(blockPlainText).join(' ').trim().split(/\s+/).filter(Boolean).length,[blocks]);
  const patch=(id,data)=>setBlocks(prev=>prev.map(b=>b.id===id?{...b,...data}:b));
  const change=(key,value)=>setDraft(prev=>({...prev,[key]:value,...(key==='title'&&isNew&&(!prev.slug||prev.slug===articleSlug(prev.title))?{slug:articleSlug(value)}:{})}));
  const toggle=id=>{setActive(id);setOpened(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next;});};
  const select=id=>{setActive(id);setOpened(prev=>new Set([...prev,id]));};
  const add=(type,extras={})=>{const b={...newArticleBlock(type),...extras};setBlocks(prev=>[...prev,b]);select(b.id);requestAnimationFrame(()=>document.getElementById('ae-block-'+b.id)?.scrollIntoView({block:'nearest',behavior:'smooth'}));};
  const remove=id=>{setBlocks(prev=>prev.filter(b=>b.id!==id));if(active===id)setActive(null);};
  const move=(id,to)=>setBlocks(prev=>{const old=prev.findIndex(b=>b.id===id);if(old<0||to<0||to>=prev.length||old===to)return prev;const next=[...prev];next.splice(to,0,next.splice(old,1)[0]);return next;});
  const format=(left,right=left)=>{const t=activeText.current;const block=t&&blocks.find(b=>b.id===t.id);if(!block||!t.el?.isConnected){add('paragraph',{text:left+'Teks'+right});return;}const value=(block[t.field]||'');const start=t.el.selectionStart??value.length,end=t.el.selectionEnd??start;const selected=value.slice(start,end)||'Teks';patch(t.id,{[t.field]:value.slice(0,start)+left+selected+right+value.slice(end)});requestAnimationFrame(()=>{if(t.el.isConnected){t.el.focus();t.el.setSelectionRange(start+left.length,start+left.length+selected.length);}});};
  const formatLink=()=>{const url=window.prompt('Masukkan URL tautan (https://...)','https://');if(url&&/^https?:\/\/[^\s)]+$/i.test(url))format('[',']('+url+')');};
  const textArea=(b,field,label,rows=3)=> <Field label={label}><textarea className="form-textarea-soft" rows={rows} value={b[field]||''} onFocus={e=>{setActive(b.id);activeText.current={id:b.id,field,el:e.target};}} onChange={e=>patch(b.id,{[field]:e.target.value})}/></Field>;
  const tableCell=(b,r,c,v)=>patch(b.id,{rows:b.rows.map((row,i)=>i===r?row.map((cell,j)=>j===c?v:cell):row)});
  const listFields=b=><><div className="ae-points">{(b.items||[]).map((item,j)=><div className="ae-point" key={j}><span className="ae-point-num">{b.type==='points'||b.ordered?j+1:'•'}</span><textarea rows={1} className="form-input-soft" aria-label={'Poin '+(j+1)} value={item} onChange={e=>patch(b.id,{items:b.items.map((v,k)=>k===j?e.target.value:v)})}/><Btn label={'Hapus poin '+(j+1)} onClick={()=>patch(b.id,{items:b.items.filter((_,k)=>k!==j)})}><Trash2 size={14}/></Btn></div>)}</div><Btn className="ae-add-point" onClick={()=>patch(b.id,{items:[...(b.items||[]),'']})}><Plus size={15}/> Tambah poin</Btn></>;
  const imageFields=b=><><ImageUploadField label="Foto" cropRatio="16:10.5" value={b.image||''} onChange={v=>patch(b.id,{image:v})}/><Field label="Posisi foto"><select className="form-select-soft" value={b.layout||'full'} onChange={e=>patch(b.id,{layout:e.target.value})}><option value="left">Kiri</option><option value="right">Kanan</option>{b.type==='image'&&<option value="center">Tengah</option>}<option value="full">Lebar penuh</option></select></Field><div className="ae-field-grid"><Field label="Judul foto"><input className="form-input-soft" value={b.captionTitle||''} onChange={e=>patch(b.id,{captionTitle:e.target.value})}/></Field><Field label="Keterangan foto"><input className="form-input-soft" value={b.captionSub||''} onChange={e=>patch(b.id,{captionSub:e.target.value})}/></Field></div></>;
  const editorFor=b=>{
    switch(b.type){
      case 'intro': return <>{textArea(b,'excerpt','Pengantar / ringkasan',3)}{textArea(b,'text','Paragraf pembuka',4)}{imageFields(b)}</>;
      case 'paragraph': return textArea(b,'text','Isi paragraf',8);
      case 'heading': return <><Field label="Tingkat subjudul"><select className="form-select-soft" value={b.level||2} onChange={e=>patch(b.id,{level:Number(e.target.value)})}><option value={2}>H2 — Subjudul</option><option value={3}>H3 — Subbagian</option></select></Field>{textArea(b,'text','Teks judul',2)}</>;
      case 'points': return <><Field label="Judul kotak"><input className="form-input-soft" value={b.title||''} onChange={e=>patch(b.id,{title:e.target.value})}/></Field>{listFields(b)}</>;
      case 'list': return <><Field label="Jenis daftar"><select className="form-select-soft" value={b.ordered?'number':'bullet'} onChange={e=>patch(b.id,{ordered:e.target.value==='number'})}><option value="bullet">Bullet</option><option value="number">Bernomor</option></select></Field>{listFields(b)}</>;
      case 'table': {const rows=b.rows||[['',''],['','']],cols=rows[0]?.length||2;return <><div className="ae-table-controls"><label><input type="checkbox" checked={!!b.headers} onChange={e=>patch(b.id,{headers:e.target.checked})}/> Baris judul</label><Btn onClick={()=>patch(b.id,{rows:[...rows,Array(cols).fill('')]})}><Plus size={14}/> Baris</Btn><Btn onClick={()=>patch(b.id,{rows:rows.map(r=>[...r,''])})}><Plus size={14}/> Kolom</Btn><Btn disabled={rows.length<=1} onClick={()=>patch(b.id,{rows:rows.slice(0,-1)})}>− Baris</Btn><Btn disabled={cols<=1} onClick={()=>patch(b.id,{rows:rows.map(r=>r.slice(0,-1))})}>− Kolom</Btn></div><div className="ae-table-scroll"><table><tbody>{rows.map((row,r)=><tr key={r}>{row.map((cell,c)=><td key={c}><textarea rows={2} className="form-input-soft" aria-label={'Baris '+(r+1)+' kolom '+(c+1)} value={cell} onChange={e=>tableCell(b,r,c,e.target.value)}/></td>)}</tr>)}</tbody></table></div></>;}
      case 'image': return imageFields(b);
      case 'quote': return textArea(b,'text','Isi kutipan',4);
      default: return null;
    }
  };
  useEffect(()=>{const previous=document.activeElement, overflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.current?.focus();return()=>{document.body.style.overflow=overflow;previous?.focus();};},[]);
  const handleKeys=e=>{if(e.key==='Escape'&&!saving){e.preventDefault();onClose();}if(e.key==='Tab'&&dialog.current){const nodes=[...dialog.current.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),iframe')].filter(el=>el.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}};
  const save=async e=>{e.preventDefault();if(saving)return;setError('');if(!draft.title.trim()){setError('Judul artikel wajib diisi.');setTab('edit');return;}const item=serializeArticle(draft,blocks);if(!item.slug){setError('Slug artikel wajib diisi dengan huruf atau angka.');setSettings(true);setTab('edit');return;}if(existingSlugs.includes(item.slug)){setError('Slug sudah digunakan oleh artikel lain.');setSettings(true);setTab('edit');return;}setSaving(true);try{await onSave(item);}catch(err){setError(err.message||'Gagal menyimpan artikel.');}finally{setSaving(false);}};
  return <div className="modal-backdrop-responsive ae-backdrop"><form className="modal-card-responsive ae-shell" role="dialog" aria-modal="true" aria-labelledby="ae-title" tabIndex={-1} ref={dialog} onKeyDown={handleKeys} onSubmit={save} noValidate>
    <header className="modal-header-responsive ae-header"><div className="admin-modal-heading"><span className="admin-modal-icon">{isNew?<Plus size={20}/>:<Edit3 size={20}/>}</span><div><h3 id="ae-title">{isNew?'Tambah artikel':'Edit artikel'}</h3><p>{draft.title||'Artikel baru'}</p></div></div><button type="button" disabled={saving} className="modal-close-btn" onClick={onClose} aria-label="Tutup"><X size={20}/></button></header>
    <div className="ae-mobile-tabs"><button type="button" className={tab==='edit'?'active':''} onClick={()=>setTab('edit')}><Edit3 size={16}/> Editor</button><button type="button" className={tab==='preview'?'active':''} onClick={()=>{setTab('preview');setDevice('mobile');}}><Eye size={16}/> Pratinjau</button></div>
    <div className={'ae-body ae-tab-'+tab}>
    <section className="ae-edit-pane">
      <div className="ae-pane-head"><h2>Editor artikel</h2></div>
      <Field label="Judul artikel (H1)"><input aria-label="Judul artikel" className="form-input-soft" value={draft.title||''} onChange={e=>change('title',e.target.value)} required/></Field>
      <div className="ae-meta"><span><b>{draft.category||'Motivasi'}</b> · {draft.author||'Tim ROKABA'}</span><Btn onClick={()=>setSettings(v=>!v)} aria-expanded={settings}>Pengaturan artikel {settings?<ChevronUp size={15}/>:<ChevronDown size={15}/>}</Btn></div>
      {settings&&<div className="ae-settings"><Field label="Slug"><input className="form-input-soft" value={draft.slug||''} onChange={e=>change('slug',e.target.value)} /></Field><div className="ae-field-grid"><Field label="Kategori"><select className="form-select-soft" value={draft.category||'Motivasi'} onChange={e=>change('category',e.target.value)}>{[...new Set([...CATEGORIES,draft.category].filter(Boolean))].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Penulis"><input className="form-input-soft" value={draft.author||''} onChange={e=>change('author',e.target.value)}/></Field></div><Field label="Tanggal"><input className="form-input-soft" value={draft.date||''} onChange={e=>change('date',e.target.value)}/></Field></div>}
      <div className="ae-writing-head"><strong>Susunan artikel</strong><small>{wordCount} kata</small></div>
      <div className="ae-toolbar" role="group" aria-label="Format artikel">
        <select aria-label="Tambah subjudul" value="" onChange={e=>{if(e.target.value)add('heading',{level:Number(e.target.value)});}}><option value="">H₂ Judul</option><option value="2">H2</option><option value="3">H3</option></select><i/>
        <Btn label="Tebal" onMouseDown={e=>e.preventDefault()} onClick={()=>format('**')}><Bold size={17}/></Btn><Btn label="Miring" onMouseDown={e=>e.preventDefault()} onClick={()=>format('*')}><Italic size={17}/></Btn><Btn label="Garis bawah" onMouseDown={e=>e.preventDefault()} onClick={()=>format('__')}><Underline size={17}/></Btn><Btn label="Tautan" onMouseDown={e=>e.preventDefault()} onClick={formatLink}><LinkIcon size={17}/></Btn><i/>
        <Btn label="Daftar bullet" onClick={()=>add('list')}><List size={17}/></Btn><Btn label="Daftar bernomor" onClick={()=>add('list',{ordered:true})}><ListOrdered size={17}/></Btn><Btn label="Tambah tabel" onClick={()=>add('table')}><Table size={17}/> Tabel</Btn>
      </div>
      <div className="ae-block-list">
        {blocks.map((b,i)=>{const Icon=BLOCK_ICONS[b.type],expanded=opened.has(b.id);return <div key={b.id} id={'ae-block-'+b.id} className={'ae-block '+(expanded?'ae-expanded ':'')+(dragged===b.id?'ae-dragging':'')} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(dragged)move(dragged,i);setDragged(null);}}>
          <div className="ae-block-label"><span draggable onDragStart={e=>{setDragged(b.id);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',b.id);}} onDragEnd={()=>setDragged(null)} className="ae-grip" title="Geser untuk mengubah urutan"><GripVertical size={17}/></span><button type="button" className="ae-block-toggle" onClick={()=>toggle(b.id)} aria-expanded={expanded}><Icon size={17}/><strong>{BLOCK_LABELS[b.type]}{b.type==='heading'?' (H'+(b.level||2)+')':''}</strong>{!expanded&&b.type==='paragraph'&&<span>{b.text?.split(/\n\s*\n/).filter(Boolean).length||0} paragraf</span>}{expanded?<ChevronUp size={16}/>:<ChevronDown size={16}/>}</button><div className="ae-block-actions"><Btn label="Pindah ke atas" disabled={i===0} onClick={()=>move(b.id,i-1)}><ChevronUp size={14}/></Btn><Btn label="Pindah ke bawah" disabled={i===blocks.length-1} onClick={()=>move(b.id,i+1)}><ChevronDown size={14}/></Btn><Btn label={'Hapus '+BLOCK_LABELS[b.type]} onClick={()=>remove(b.id)}><Trash2 size={14}/></Btn></div></div>
          {expanded?<div className="ae-block-fields">{editorFor(b)}</div>:b.type==='intro'?<button type="button" className="ae-intro-summary" onClick={()=>toggle(b.id)}><span>{b.excerpt||b.text||'Tulis pengantar artikel'}</span>{b.image&&<img src={articlePhotoCandidates(b.image)[0]} alt="Foto artikel"/>}</button>:b.type==='heading'||b.type==='quote'?<p className="ae-collapsed-text">{b.text||'Belum ada teks'}</p>:null}
        </div>;})}
        <div className="ae-insert"><span>Tambah blok</span><div>{[['paragraph',Type,'Teks'],['heading',Heading2,'Judul'],['table',Table,'Tabel'],['image',ImageIcon,'Foto'],['quote',Quote,'Kutipan'],['points',Square,'Kotak'],['intro',PanelTop,'Pengantar'],['list',List,'Daftar']].map(([type,Icon,label])=><Btn key={type} onClick={()=>add(type)}><Icon size={16}/> {label}</Btn>)}</div></div>
      </div>
    </section>
    <section className="ae-preview-pane"><div className="ae-pane-head"><h2><Eye size={17}/> Pratinjau website</h2><div className="ae-device"><Btn className={device==='desktop'?'active':''} onClick={()=>setDevice('desktop')} aria-pressed={device==='desktop'}><Monitor size={16}/> Desktop</Btn><Btn className={device==='mobile'?'active':''} onClick={()=>setDevice('mobile')} aria-pressed={device==='mobile'}><Smartphone size={16}/> HP</Btn></div></div><ArticlePreview draft={draft} blocks={blocks} mode={device}/></section>
    </div>
    <footer className="modal-footer-responsive ae-footer"><span role={error?'alert':undefined} className={error?'ae-error':'ae-status'}>{error||'Pratinjau sebelum dipublikasikan'}</span><button type="button" className="btn-secondary-soft" disabled={saving} onClick={onClose}>Batal</button><button type="submit" className="btn-pine" disabled={saving}><Save size={16}/> {saving?'Menyimpan…':'Simpan artikel'}</button></footer>
  </form></div>;
}
