import { DEFAULT_ARTICLES } from '../data/defaultArticles.js';

export const BLOCK_TYPES = ['intro','paragraph','heading','list','table','image','quote','points'];
export const articleSlug = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
export const textValue = value => typeof value === 'string' ? value : '';
export const splitParagraphs = value => Array.isArray(value) ? value.filter(v => typeof v === 'string') : textValue(value).split(/\n\s*\n/).filter(v => v.trim());
export function fallbackForArticle(article, index = 0) {
  return DEFAULT_ARTICLES.find(a => a.id === article.id || a.slug === article.slug) || DEFAULT_ARTICLES[Math.max(index, 0) % DEFAULT_ARTICLES.length];
}

export function newArticleBlock(type, id = globalThis.crypto?.randomUUID?.() || 'block-' + Date.now() + '-' + Math.random().toString(36).slice(2)) {
  const base = {id, type};
  switch(type) {
    case 'intro': return {...base, excerpt:'', text:'', image:'', layout:'right', captionTitle:'', captionSub:''};
    case 'heading': return {...base, level:2, text:''};
    case 'list': return {...base, ordered:false, items:['']};
    case 'table': return {...base, headers:true, rows:[['',''],['','']]};
    case 'image': return {...base, image:'', layout:'full', captionTitle:'', captionSub:''};
    case 'points': return {...base, title:'', items:['']};
    default: return {...base, text:''};
  }
}

export function getArticleBlocks(article = {}, fallback = {}, isNew = false) {
  if (Array.isArray(article.blocks)) return article.blocks.filter(b=>b && BLOCK_TYPES.includes(b.type)).map((b,i)=>({...newArticleBlock(b.type, b.id || 'existing-'+i), ...b}));
  if (isNew) return [newArticleBlock('intro'), newArticleBlock('paragraph')];
  const paras = splitParagraphs(article.content || article.body || article.paragraphs || fallback.content);
  const excerpt = article.excerpt || article.summary || article.description || fallback.excerpt || '';
  const image = article.image || article.photo || article.coverImage || fallback.image || '';
  const takeaways = article.takeaways || fallback.takeaways || [];
  const quote = article.quote || fallback.quote || '';
  const blocks = [{...newArticleBlock('intro','legacy-intro'), excerpt, image, text:paras[0]||'', captionTitle:'Literasi & kajian pelajar', captionSub:'ROHIS Kabupaten Banyumas'}];
  if(Array.isArray(takeaways) && takeaways.length) blocks.push({...newArticleBlock('points','legacy-points'), title:article.takeawaysTitle || 'Tiga pegangan sederhana', items:[...takeaways]});
  if(paras.length>1) blocks.push({...newArticleBlock('paragraph','legacy-paragraphs'), text:paras.slice(1).join('\n\n')});
  if(quote) blocks.push({...newArticleBlock('quote','legacy-quote'),text:quote});
  return blocks;
}
export function blockPlainText(block) {
  if(block.type==='intro') return [block.excerpt, block.text].filter(Boolean).join('\n\n');
  if(block.type==='points'||block.type==='list') return [block.title, ...(block.items||[])].filter(Boolean).join('\n');
  if(block.type==='table') return (block.rows||[]).map(r=>r.join(' | ')).join('\n');
  if(block.type==='image') return block.captionTitle || '';
  return block.text || '';
}
export function serializeArticle(article, blocks) {
  const intro=blocks.find(b=>b.type==='intro');
  const imageBlock=blocks.find(b=> (b.type==='intro'||b.type==='image') && b.image);
  const points=blocks.find(b=>b.type==='points');
  const quote=blocks.find(b=>b.type==='quote');
  const content=blocks.map(b=>b.type==='intro'?b.text:blockPlainText(b)).filter(Boolean).join('\n\n');
  const count=blocks.map(blockPlainText).join(' ').trim().split(/\s+/).filter(Boolean).length;
  const image=imageBlock?.image || '';
  return {...article, title:article.title.trim(), slug:articleSlug(article.slug || article.title), date:article.date || new Date().toISOString().slice(0,10), blocks, content, excerpt:intro?.excerpt || content.slice(0,180), image, coverImage:image, takeaways:points?.items || [], takeawaysTitle:points?.title || '', quote:quote?.text || '', readTime:Math.max(1, Math.ceil(count/200))+' menit baca', updatedAt:new Date().toISOString()};
}
