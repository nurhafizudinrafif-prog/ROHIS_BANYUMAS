import { articlePhotoCandidates } from '@shared/components/ArticleBlocks.jsx';
import { getDirectImageUrl, isGoogleDriveUrl } from './media';

export const PHOTO_RATIOS = [
  ['original','Asli'], ['1:1','1:1'], ['11:10','11:10'], ['1:1.08','Profil'], ['4:5','4:5'], ['3:4','3:4'],
  ['4:3','4:3'], ['3:2','3:2'], ['16:9','16:9'], ['16:10','16:10'], ['16:10.5','16:10.5'], ['16:10.8','16:10.8'], ['9:16','9:16'],
];
export const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
export const ratioNumber = (ratio, width, height) => {
  if (ratio==='original') return width/height;
  const [w,h]=String(ratio).split(':').map(Number);
  return w>0&&h>0?w/h:width/height;
};
export function cropRectangle(width,height,ratio,zoom=1,x=.5,y=.5) {
  const aspect=ratioNumber(ratio,width,height);
  const baseW=Math.min(width,height*aspect), baseH=baseW/aspect;
  const w=baseW/clamp(zoom,1,4), h=baseH/clamp(zoom,1,4);
  return {x:(width-w)*clamp(x,0,1),y:(height-h)*clamp(y,0,1),width:w,height:h};
}
export function outputSize(rect,maxDimension=1200) {
  const factor=Math.min(1,maxDimension/Math.max(rect.width,rect.height));
  return {width:Math.max(1,Math.round(rect.width*factor)),height:Math.max(1,Math.round(rect.height*factor))};
}

export function photoSources(value) {
  const s=typeof value==='string'?value.trim():'';
  if(!s) return [];
  if(isGoogleDriveUrl(s)) return [...new Set([...articlePhotoCandidates(s),getDirectImageUrl(s)].filter(Boolean))];
  if(/^data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(s)||/^https?:\/\//i.test(s)||/^\/(?!\/)/.test(s)) return [s];
  if(/^[a-zA-Z0-9_-]{15,}$/.test(s)) return articlePhotoCandidates(s);
  return [];
}
export function loadPhoto(src) {
  return new Promise((resolve,reject)=>{
    const image=new Image();
    let timer;
    const finish=(error)=>{clearTimeout(timer);image.onload=null;image.onerror=null;error?reject(error):resolve(image);};
    image.referrerPolicy='no-referrer';
    if(/^https?:\/\//i.test(src)) image.crossOrigin='anonymous';
    image.onload=()=>image.naturalWidth&&image.naturalHeight?finish():finish(new Error('Foto tidak valid.'));
    image.onerror=()=>finish(new Error('Sumber foto tidak dapat dibaca.'));
    timer=setTimeout(()=>{finish(new Error('Sumber foto tidak merespons.'));image.src='';},7500);
    image.src=src;
  });
}
export function orientPhoto(image,angle) {
  const sourceWidth=image.naturalWidth||image.width,sourceHeight=image.naturalHeight||image.height;
  const factor=Math.min(1,3200/Math.max(sourceWidth,sourceHeight));
  const w=Math.max(1,Math.round(sourceWidth*factor)),h=Math.max(1,Math.round(sourceHeight*factor));
  const canvas=document.createElement('canvas');
  const spin=((angle%360)+360)%360;
  canvas.width=spin%180?h:w;canvas.height=spin%180?w:h;
  const ctx=canvas.getContext('2d');
  if(!ctx) throw new Error('Editor foto tidak didukung di browser ini.');
  ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(spin*Math.PI/180);
  ctx.imageSmoothingQuality='high';ctx.drawImage(image,-w/2,-h/2,w,h);
  return canvas;
}
export function renderCrop(canvas,source,rect,maxDimension=1200) {
  const size=outputSize(rect,maxDimension);
  canvas.width=size.width;canvas.height=size.height;
  const ctx=canvas.getContext('2d');
  if(!ctx) throw new Error('Editor foto tidak didukung di browser ini.');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(source,rect.x,rect.y,rect.width,rect.height,0,0,size.width,size.height);
  return size;
}
export function exportCrop(source,rect) {
  const canvas=document.createElement('canvas');
  renderCrop(canvas,source,rect,1200);
  // WebP keeps transparency and fits the existing image-string CMS schema.
  let result=canvas.toDataURL('image/webp',.86);
  if(result.length>600000&&result.startsWith('data:image/webp')) result=canvas.toDataURL('image/webp',.72);
  if(result.length>900000){renderCrop(canvas,source,rect,900);result=canvas.toDataURL('image/webp',.76);}
  if(result.length>1200000){renderCrop(canvas,source,rect,560);result=canvas.toDataURL('image/webp',.72);}
  if(!result.startsWith('data:image/')) throw new Error('Hasil crop tidak dapat dibuat.');
  return result;
}
