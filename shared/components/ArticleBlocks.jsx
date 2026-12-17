import React, { useEffect, useRef, useState } from 'react';
import { Quote } from 'lucide-react';
import { splitParagraphs } from '../services/articleBlocks.js';
import { extractDriveId, getDriveFallbackThumbnailUrl, getDriveThumbnailUrl, getDriveTertiaryThumbnailUrl, parseImageUrl } from '../services/mediaHelper.js';

const localPhotos={
 '1PUOOkf_OLutx7LItdz6_7U7cNRtd1XrB':'01-kebersamaan.jpg',
 '1FSPbsFV9dStzLQsxXRi3VdOj_FfE-BKJ':'02-muskerda.jpg',
 '1D26IYfzW_4GuBuTxbiELEyPbE8z6CGoV':'03-kajian.jpg',
 '12Hg2mUTC7wH-Tse3oAjONPAyRljJ87CJ':'04-kegiatan.jpg',
 '1HdH8cv2QHiUo8UByGHFFm3ASIDh5-2JU':'05-workshop.jpg',
 '1RBwhz_vc2aPWPjAIdGpKR8YnMXOVBDCA':'06-ketua-akhwat.jpg',
};
export function articlePhotoCandidates(value) {
 if(!value || typeof value!=='string') return [];
 const id=extractDriveId(value);
 const local=Object.entries(localPhotos).find(([key])=>value.includes(key));
 if(local) return ['/documentation/'+local[1]];
 if(id) return [getDriveFallbackThumbnailUrl(id,1400), getDriveThumbnailUrl(id,1400), getDriveTertiaryThumbnailUrl(id)].filter(Boolean);
 if(/^data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(value)||/^https?:\/\//i.test(value)||/^\/(?!\/)/.test(value)) return [parseImageUrl(value)||value];
 return [];
}
export function ArticlePhoto({block, title}) {
 const candidates=articlePhotoCandidates(block.image);
 const [tier,setTier]=useState(0);
 const photo=useRef(null), caption=useRef(null);
 useEffect(()=>setTier(0),[block.image]);
 useEffect(()=>{
  const p=photo.current,c=caption.current;
  if(!p||!c||typeof ResizeObserver==='undefined') return;
  const measure=()=>{const x=c.offsetLeft+c.clientLeft,y=c.offsetTop+c.clientTop;
   for(const [k,v] of Object.entries({'lens-width':p.clientWidth,'lens-height':p.clientHeight,'lens-left':-x,'lens-top':-y,'lens-origin-x':x+c.clientWidth/2,'lens-origin-y':y+c.clientHeight/2})) c.style.setProperty('--'+k,v+'px');
  };
  const observer=new ResizeObserver(measure);observer.observe(p);observer.observe(c);measure();return()=>observer.disconnect();
 },[block.image,block.captionTitle,block.captionSub]);
 const src=candidates[tier];
 if(!src) return null;
 return <div className="rk-photo-frame"><div ref={photo} className="rk-photo-inner" style={{aspectRatio:'16 / 10.5'}}><img src={src} alt={block.captionTitle||title||'Foto artikel'} onError={()=>setTier(i=>i+1)} referrerPolicy="no-referrer" style={{width:'100%',height:'100%',objectFit:'cover'}}/>{(block.captionTitle||block.captionSub)&&<div ref={caption} className="rk-glass-caption"><div className="rk-caption-lens" aria-hidden="true"><img src={src} alt="" referrerPolicy="no-referrer"/></div>{block.captionTitle&&<strong>{block.captionTitle}</strong>}{block.captionSub&&<span>{block.captionSub}</span>}</div>}</div></div>;
}
export function InlineText({text}) {
 const value=String(text||'');
 const parts=value.split(/(\*\*[^*]+\*\*|\*[^*]+\*|__[^_]+__|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g);
 return parts.map((part,i)=>{
  if(part.startsWith('**')&&part.endsWith('**')) return <strong key={i}>{part.slice(2,-2)}</strong>;
  if(part.startsWith('__')&&part.endsWith('__')) return <u key={i}>{part.slice(2,-2)}</u>;
  if(part.startsWith('*')&&part.endsWith('*')) return <em key={i}>{part.slice(1,-1)}</em>;
  const link=part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
  if(link) return <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
  return part;
 });
}
export default function ArticleBlocks({blocks,title}) {
 return <div className="rk-article-blocks">{blocks.map((b,i)=>{
  const key=b.id||i;
  switch(b.type){
   case 'intro': return <div key={key} className={'rk-article-detail-top-split rk-block-intro rk-block-layout-'+(b.image?b.layout||'right':'full')}><div className="rk-article-detail-intro-col">{b.excerpt&&<p className="rk-detail-lead rk-detail-lead--accent"><InlineText text={b.excerpt}/></p>}{b.text&&<div className="rk-body-text" style={{marginTop:b.excerpt?14:0}}><InlineText text={b.text}/></div>}</div>{b.image&&<div className="rk-article-detail-photo-col"><ArticlePhoto block={b} title={title}/></div>}</div>;
   case 'heading': {const H=b.level===3?'h3':'h2';return <H key={key} className={'rk-detail-subheading rk-block-heading rk-block-heading-'+(b.level===3?3:2)}><InlineText text={b.text}/></H>;}
   case 'paragraph': return <div key={key} className="rk-detail-prose">{splitParagraphs(b.text).map((p,j)=><p key={j}><InlineText text={p}/></p>)}</div>;
   case 'points': return <div key={key} className="rk-article-takeaways-box">{b.title&&<h2 className="rk-detail-subheading"><InlineText text={b.title}/></h2>}<ol className="rk-numbered-takeaways">{(b.items||[]).map((p,j)=><li key={j}><span className="rk-takeaway-num">{j+1}</span><span><InlineText text={p}/></span></li>)}</ol></div>;
   case 'list': {const List=b.ordered?'ol':'ul';return <List key={key} className={'rk-block-list '+(b.ordered?'rk-block-ordered':'')}>{(b.items||[]).map((p,j)=><li key={j}><InlineText text={p}/></li>)}</List>;}
   case 'table': return <div key={key} className="rk-block-table-wrap"><table className="rk-block-table">{b.headers&&<thead><tr>{(b.rows?.[0]||[]).map((v,j)=><th scope="col" key={j}><InlineText text={v}/></th>)}</tr></thead>}<tbody>{(b.rows||[]).slice(b.headers?1:0).map((row,j)=><tr key={j}>{row.map((v,k)=><td key={k}><InlineText text={v}/></td>)}</tr>)}</tbody></table></div>;
   case 'image': return <div key={key} className={'rk-block-photo rk-block-photo-'+(b.layout||'full')}><ArticlePhoto block={b} title={title}/></div>;
   case 'quote': return <div key={key} className="rk-quote-callout"><Quote size={20} className="rk-quote-callout-icon"/><blockquote><InlineText text={b.text}/></blockquote></div>;
   default:return null;
  }
 })}</div>;
}
