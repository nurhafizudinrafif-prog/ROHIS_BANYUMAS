import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crop, X, ZoomIn, ZoomOut, RotateCcw, RotateCw, Move, Image as ImageIcon, Upload, Check, RefreshCw, AlertCircle } from 'lucide-react';
import { PHOTO_RATIOS, clamp, cropRectangle, outputSize, photoSources, loadPhoto, orientPhoto, renderCrop, exportCrop } from '../utils/photoCrop';
import './PhotoCropDialog.css';

export default function PhotoCropDialog({source,fromUpload,initialRatio='original',onClose,onApply,onChooseFile}) {
  const [image,setImage]=useState(null),[loadError,setLoadError]=useState(''),[saving,setSaving]=useState(false);
  const [angle,setAngle]=useState(0),[ratio,setRatio]=useState(initialRatio),[zoom,setZoom]=useState(1);
  const [position,setPosition]=useState({x:.5,y:.5}),[grid,setGrid]=useState(true),[dragging,setDragging]=useState(false);
  const [error,setError]=useState('');
  const canvas=useRef(null),dialog=useRef(null),stage=useRef(null),drag=useRef(null);
  const [availableWidth,setAvailableWidth]=useState(550);
  useEffect(()=>{
    let alive=true;
    (async()=>{
      for(const candidate of photoSources(source)) {
        try{const next=await loadPhoto(candidate);if(alive)setImage(next);return;}catch{if(!alive)return;}
      }
      if(alive)setLoadError('Foto tidak dapat dibaca untuk crop. Beberapa link eksternal atau Google Drive membatasi pengeditan gambar. Pilih file foto dari perangkat untuk melanjutkan.');
    })();
    return()=>{alive=false;};
  },[source]);
  useEffect(()=>{
    const previous=document.activeElement;const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
    dialog.current?.focus();
    return()=>{document.body.style.overflow=overflow;previous?.focus?.();};
  },[]);
  useEffect(()=>{
    if(!stage.current)return;
    const el=stage.current, measure=()=>setAvailableWidth(el.clientWidth);
    const ro=new ResizeObserver(measure);ro.observe(el);measure();return()=>ro.disconnect();
  },[image,loadError]);
  const oriented=useMemo(()=>image?orientPhoto(image,angle):null,[image,angle]);
  const rect=oriented?cropRectangle(oriented.width,oriented.height,ratio,zoom,position.x,position.y):null;
  const size=rect?outputSize(rect):null;
  const aspect=rect?rect.width/rect.height:1;
  const displayWidth=Math.max(100,Math.min(availableWidth-26,520,340*aspect));
  const displayHeight=displayWidth/aspect;
  useEffect(()=>{if(oriented&&rect&&canvas.current)renderCrop(canvas.current,oriented,rect,900);},[oriented,rect?.x,rect?.y,rect?.width,rect?.height]);
  const reset=()=>{setAngle(0);setRatio(initialRatio);setZoom(1);setPosition({x:.5,y:.5});setError('');};
  const setNewRatio=next=>{setRatio(next);setZoom(1);setPosition({x:.5,y:.5});};
  const rotate=delta=>{setAngle(a=>((a+delta)%360+360)%360);setPosition({x:.5,y:.5});};
  const onDown=e=>{
    if(!rect||e.button!==0&&e.pointerType==='mouse')return;
    e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={x:e.clientX,y:e.clientY,id:e.pointerId};setDragging(true);
  };
  const onMove=e=>{
    if(!drag.current||drag.current.id!==e.pointerId||!rect||!oriented)return;
    const r=e.currentTarget.getBoundingClientRect();
    const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;drag.current={x:e.clientX,y:e.clientY,id:e.pointerId};
    const travelX=oriented.width-rect.width,travelY=oriented.height-rect.height;
    setPosition(p=>({x:travelX>0.01?clamp(p.x-dx*rect.width/r.width/travelX,0,1):.5,y:travelY>0.01?clamp(p.y-dy*rect.height/r.height/travelY,0,1):.5}));
  };
  const onUp=e=>{if(drag.current?.id===e.pointerId){drag.current=null;setDragging(false);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}};
  const apply=async original=>{
    if(!image||!oriented||!rect||saving)return;
    setSaving(true);setError('');
    try{
      if(original&&/^data:image\/(?:svg\+xml|gif);base64,/i.test(source)&&source.length<700000){onApply(source);return;}
      const src=original?orientPhoto(image,0):oriented;
      const crop=original?cropRectangle(src.width,src.height,'original',1):rect;
      onApply(exportCrop(src,crop));
    }catch(err){setError('Gagal menyimpan hasil foto. '+(err?.name==='SecurityError'?'Pilih file lokal agar foto dapat diedit.':err.message||''));setSaving(false);}
  };
  const keys=e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();if(!saving)onClose();}
    if(e.key==='Tab'){
      const nodes=Array.from(dialog.current?.querySelectorAll('button:not([disabled]),select:not([disabled]),input:not([disabled]),[tabindex="0"]')||[]).filter(n=>n.getClientRects().length);
      if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}
      else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}
    }
  };
  const keyboardMove=e=>{
    const deltas={ArrowLeft:[-.025,0],ArrowRight:[.025,0],ArrowUp:[0,-.025],ArrowDown:[0,.025]};
    if(deltas[e.key]){e.preventDefault();const [dx,dy]=deltas[e.key];setPosition(p=>({x:clamp(p.x+dx,0,1),y:clamp(p.y+dy,0,1)}));}
  };
  return createPortal(<div className="modal-backdrop-responsive photo-crop-backdrop" onKeyDown={keys} onClick={e=>e.stopPropagation()}>
    <div className="modal-card-responsive photo-crop-shell" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="photo-crop-title" tabIndex={-1}>
      <div className="modal-header-responsive photo-crop-header"><div className="admin-modal-heading"><span className="admin-modal-icon"><Crop size={21}/></span><div><h3 id="photo-crop-title">Atur foto</h3><p>Potong, perbesar, dan sesuaikan posisi gambar.</p></div></div><button type="button" className="modal-close-btn" aria-label="Tutup pengaturan foto" onClick={onClose} disabled={saving}><X size={20}/></button></div>
      <div className="modal-body-responsive photo-crop-body">
        <section className="photo-crop-visual"><div className="photo-crop-preview-head"><strong>Pratinjau hasil</strong>{size&&<small>{size.width} × {size.height} px</small>}</div>
          <div ref={stage} className="photo-crop-stage">
            {loadError?<div className="photo-crop-empty"><AlertCircle size={28}/><p>{loadError}</p><button type="button" className="btn btn-secondary-soft" onClick={onChooseFile}><Upload size={15}/> Pilih foto dari perangkat</button></div>:!oriented?<div className="photo-crop-empty" role="status"><RefreshCw size={26} className="animate-spin"/><p>Memuat foto...</p></div>:<div className={'photo-crop-frame'+(dragging?' dragging':'')} style={{width:displayWidth,height:displayHeight}} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onLostPointerCapture={()=>{drag.current=null;setDragging(false);}} onKeyDown={keyboardMove} tabIndex={0} aria-label="Geser foto untuk mengatur posisi"><canvas ref={canvas} role="img" aria-label="Hasil crop foto"/>{grid&&<span className="photo-crop-grid" aria-hidden="true"><i/><i/><i/><i/></span>}<span className="photo-crop-corner top-left"/><span className="photo-crop-corner top-right"/><span className="photo-crop-corner bottom-left"/><span className="photo-crop-corner bottom-right"/></div>}
          </div>
          <div className="photo-crop-preview-foot"><span><Move size={15}/> Geser foto untuk mengatur area crop.</span><label><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/> Garis bantu</label></div>
        </section>
        <section className="photo-crop-controls">
          <label className="photo-crop-control-label form-label-soft">Rasio foto<select className="form-select-soft" value={ratio} onChange={e=>setNewRatio(e.target.value)} disabled={!image}>{PHOTO_RATIOS.map(([v,l])=><option key={v} value={v}>{l}{v===initialRatio?' (sesuai tampilan)':''}</option>)}</select></label>
          <div className="photo-crop-ratios" aria-label="Rasio cepat">{['original','1:1','4:5','16:9'].map(r=><button key={r} type="button" className={r===ratio?'active':''} aria-pressed={r===ratio} onClick={()=>setNewRatio(r)} disabled={!image}>{r==='original'?'Asli':r}</button>)}</div>
          <div className="photo-crop-divider"/>
          <div className="photo-crop-control-title"><span><ZoomIn size={17}/> Zoom</span><strong>{Math.round(zoom*100)}%</strong></div>
          <div className="photo-crop-range"><button type="button" aria-label="Perkecil zoom" onClick={()=>setZoom(v=>clamp(v-.1,1,4))} disabled={!image||zoom<=1}><ZoomOut size={18}/></button><input type="range" min="1" max="4" step=".01" value={zoom} onChange={e=>setZoom(Number(e.target.value))} aria-label="Zoom foto" disabled={!image}/><button type="button" aria-label="Perbesar zoom" onClick={()=>setZoom(v=>clamp(v+.1,1,4))} disabled={!image||zoom>=4}><ZoomIn size={18}/></button></div>
          <label className="photo-crop-slider-label">Posisi horizontal <span>{Math.round(position.x*100)}%</span><input type="range" min="0" max="1" step=".01" aria-label="Posisi horizontal" value={position.x} onChange={e=>setPosition(p=>({...p,x:Number(e.target.value)}))} disabled={!rect||oriented.width-rect.width<.01}/></label>
          <label className="photo-crop-slider-label">Posisi vertikal <span>{Math.round(position.y*100)}%</span><input type="range" min="0" max="1" step=".01" aria-label="Posisi vertikal" value={position.y} onChange={e=>setPosition(p=>({...p,y:Number(e.target.value)}))} disabled={!rect||oriented.height-rect.height<.01}/></label>
          <div className="photo-crop-divider"/>
          <div className="photo-crop-control-title"><span>Rotasi</span><strong>{angle}°</strong></div><div className="photo-crop-rotate"><button type="button" className="btn-secondary-soft" onClick={()=>rotate(-90)} disabled={!image}><RotateCcw size={16}/> Kiri</button><button type="button" className="btn-secondary-soft" onClick={()=>rotate(90)} disabled={!image}><RotateCw size={16}/> Kanan</button></div>
          <button type="button" className="photo-crop-reset" onClick={reset} disabled={!image}><RefreshCw size={15}/> Reset pengaturan</button>
          {error&&<p role="alert" className="photo-crop-error">{error}</p>}
        </section>
      </div>
      <div className="modal-footer-responsive photo-crop-footer"><span className="photo-crop-note">{fromUpload?'Foto belum disimpan sampai kamu menerapkan hasil.':'Foto lama tidak berubah sebelum hasil diterapkan.'}</span><div className="photo-crop-footer-actions">{fromUpload&&<button type="button" className="btn-secondary-soft" onClick={()=>apply(true)} disabled={!image||saving}>Tanpa crop</button>}<button type="button" className="btn-secondary-soft" onClick={onClose} disabled={saving}>Batal</button><button type="button" className="btn-pine" onClick={()=>apply(false)} disabled={!image||saving}><Check size={16}/> Terapkan foto</button></div></div>
    </div>
  </div>,document.body);
}
