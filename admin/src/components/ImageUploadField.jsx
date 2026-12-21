import { useState, useRef, useEffect } from 'react';
import { Upload, Trash2, Image as ImageIcon, RefreshCw, Crop } from 'lucide-react';
import { extractGoogleDriveId } from '../utils/media';
import PhotoCropDialog from './PhotoCropDialog';
import { photoSources } from '../utils/photoCrop';
import { uploadPhoto } from '@shared/services/cloudSync.js';

const PHOTO_FILE_TYPES = 'image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.heic,.heif';
const PHOTO_FILE_TYPE = /^image\/(?:jpeg|png|webp|gif|avif|heic|heif)$/i;
const PHOTO_FILE_EXTENSION = /\.(?:jpe?g|png|webp|gif|avif|heic|heif)$/i;

export default function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = 'Tempel URL gambar / link Google Drive, atau klik Pilih Foto...',
  tip,
  required = false,
  aspectRatioHint,
  cropRatio = "original",
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [cropSpec, setCropSpec] = useState(null);
  const cropCounter = useRef(0);
  useEffect(() => { setLoadError(false); setPreviewIndex(0); }, [value]);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!(file.type ? PHOTO_FILE_TYPE.test(file.type) : PHOTO_FILE_EXTENSION.test(file.name))) {
      alert('Pilih file foto, misalnya JPG, PNG, atau WebP.');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      alert('Ukuran foto melebihi 20 MB. Pilih foto yang lebih kecil.');
      return;
    }

    setIsProcessing(true);
    setLoadError(false);
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawData = event.target?.result;
      if (!rawData) {
        setIsProcessing(false);
        return;
      }

      setCropSpec({ source: rawData, fromUpload: true, id: ++cropCounter.current });
      setIsProcessing(false);
    };
    reader.onerror = () => {
      setIsProcessing(false);
      alert('Gagal membaca berkas gambar.');
    };
    reader.readAsDataURL(file);
  };

  const isDataUrl = typeof value === 'string' && value.startsWith('data:image');
  const isServerPhoto = typeof value === 'string' && /\/api\/sync\?photo=[a-f0-9-]{36}$/i.test(value);
  const driveId = typeof value === 'string' ? extractGoogleDriveId(value) : null;
  const isDrive = Boolean(driveId);
  const candidates = photoSources(value);
  const displaySrc = candidates[previewIndex] || '';

  return (
    <div style={{ marginBottom: '1.25rem' }}>
      {label && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
          <label className={`form-label-soft ${required ? 'form-label-required' : ''}`} style={{ marginBottom: 0 }}>
            {label}
          </label>
          {aspectRatioHint && (
            <span
              style={{
                fontSize: '0.72rem',
                color: 'var(--accent-brass-dark)',
                background: 'var(--accent-brass-light)',
                padding: '0.15rem 0.5rem',
                borderRadius: 'var(--radius-full)',
                fontWeight: 600,
              }}
            >
              {aspectRatioHint}
            </span>
          )}
        </div>
      )}

      {/* Input Group: Inset URL text input + Pilih Foto Button */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 0 }}>
          <span style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
            <ImageIcon size={16} />
          </span>
          <input
            type="text"
            className="form-input-soft"
            style={{ paddingLeft: '2.4rem' }}
            value={value || ''}
            onChange={(e) => {
              setLoadError(false);
              onChange(e.target.value);
            }}
            placeholder={placeholder}
            required={required && !value}
          />
        </div>

        <button
          type="button"
          className="btn-secondary-soft"
          style={{ padding: '0.65rem 1rem', flexShrink: 0 }}
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessing}
          title="Pilih foto dari perangkat"
        >
          {isProcessing ? (
            <>
              <RefreshCw size={14} className="animate-spin" />
              <span>Memuat...</span>
            </>
          ) : (
            <>
              <Upload size={14} />
              <span>Pilih foto</span>
            </>
          )}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept={PHOTO_FILE_TYPES}
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </div>

      {/* Preview Card matching Image 07 / Image 05 */}
      {value && typeof value === 'string' && value.trim().length > 0 && (
        <div
          className="admin-soft-card admin-media-preview"
          style={{
            marginTop: '0.75rem',
            padding: '0.85rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              width: 80,
              height: 56,
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
              backgroundColor: 'var(--surface-inset)',
              border: '1px solid var(--border-default)',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {!loadError && displaySrc ? (
              <img
                src={displaySrc}
                alt="Pratinjau Foto"
                referrerPolicy="no-referrer"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={() => {
                  if (previewIndex + 1 < candidates.length) setPreviewIndex(i => i + 1);
                  else setLoadError(true);
                }}
              />
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                <ImageIcon size={18} />
              </div>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.4rem',
                  borderRadius: '4px',
                  background: isDataUrl ? 'rgba(16, 41, 31, 0.08)' : isDrive ? 'rgba(169, 145, 87, 0.15)' : 'rgba(16, 41, 31, 0.05)',
                  color: isDataUrl ? 'var(--pine-dark)' : isDrive ? 'var(--accent-brass-dark)' : 'var(--text-secondary)',
                }}
              >
                {isServerPhoto ? 'SERVER' : isDataUrl ? 'FILE FOTO' : isDrive ? 'GOOGLE DRIVE' : 'LINK URL'}
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--pine-dark)' }}>
                {isServerPhoto ? 'Foto terunggah' : isDataUrl ? 'Foto terlampir' : isDrive ? 'Drive Terhubung' : 'Foto Online'}
              </span>
            </div>
            <p
              style={{
                fontSize: '0.74rem',
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                margin: 0,
              }}
              title={value}
            >
              {value}
            </p>
          </div>

          <div className="photo-upload-actions">
            <button
              type="button"
              className="btn-secondary-soft"
              style={{ padding: '0.4rem 0.65rem', fontSize: '0.75rem' }}
              onClick={() => setCropSpec({ source: value, fromUpload: false, id: ++cropCounter.current })}
              title="Crop, zoom, dan atur posisi foto"
            >
              <Crop size={14} /> Atur foto
            </button>
            <button
              type="button"
              className="btn-secondary-soft"
              style={{ padding: '0.4rem 0.65rem', fontSize: '0.75rem' }}
              onClick={() => fileInputRef.current?.click()}
              title="Ganti foto"
            >
              <RefreshCw size={12} /> Ganti
            </button>
            <button
              type="button"
              className="btn-secondary-soft"
              style={{ padding: '0.4rem 0.65rem', fontSize: '0.75rem', color: 'var(--status-red)' }}
              onClick={() => {
                onChange('');
                setLoadError(false);
              }}
              title="Hapus foto"
            >
              <Trash2 size={12} /> Hapus
            </button>
          </div>
        </div>
      )}

      {cropSpec && <PhotoCropDialog key={cropSpec.id}
        source={cropSpec.source}
        fromUpload={cropSpec.fromUpload}
        initialRatio={cropRatio}
        onChooseFile={() => fileInputRef.current?.click()}
        onClose={() => setCropSpec(null)}
        onApply={async next => {
          const url = await uploadPhoto(next);
          onChange(url);
          setLoadError(false);
          setPreviewIndex(0);
          setCropSpec(null);
        }}
      />}

      {tip && (
        <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.35rem', marginBottom: 0 }}>
          💡 {tip}
        </p>
      )}
    </div>
  );
}
