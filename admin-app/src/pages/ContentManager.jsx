import { useState, useMemo, lazy, Suspense } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import {
  Plus,
  Edit3,
  Trash2,
  X,
  Search,
  Calendar,
  Newspaper,
  FileText,
  School,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import AdminHomeCMS from '../components/AdminHomeCMS';
import ImageUploadField from '../components/ImageUploadField';
const ArticleEditor = lazy(() => import('../components/ArticleEditor'));
import { getDirectImageUrl } from '../utils/media';
import { getEffectiveEventStatus, sortEventsByDate } from '@shared/services/eventSchedule.js';

const schemas = {
  articles: {
    label: 'Artikel',
    title: 'Artikel',
    subtitle: 'Kelola artikel dakwah, inspirasi, dan edukasi keislaman.',
    btnLabel: 'Tambah artikel',
    searchPlaceholder: 'Cari artikel...',
    fields: [
      { key: 'title', label: 'Judul', type: 'text', required: true, gridSpan: 1 },
      { key: 'slug', label: 'Slug', type: 'text', required: true, gridSpan: 1 },
      { key: 'category', label: 'Kategori', type: 'select', options: ['Motivasi', 'Ibadah', 'Kepemimpinan', 'Dakwah', 'Akhlak', 'Edukasi'], gridSpan: 1 },
      { key: 'author', label: 'Penulis', type: 'text', placeholder: 'Tim ROKABA', gridSpan: 1 },
      { key: 'content', label: 'Isi artikel', type: 'textarea', rows: 8, gridSpan: 2 },
      { key: 'image', label: 'Foto artikel', type: 'image', gridSpan: 2 },
    ],
    defaults: { id: '', title: '', slug: '', content: '', author: 'Tim ROKABA', category: 'Motivasi', image: '' },
  },
  events: {
    label: 'Agenda',
    title: 'Agenda',
    subtitle: 'Kelola agenda kegiatan, kajian, dan program ROHIS.',
    btnLabel: 'Tambah agenda',
    searchPlaceholder: 'Cari agenda...',
    fields: [
      { key: 'title', label: 'Kegiatan / Judul', type: 'text', required: true, gridSpan: 2 },
      { key: 'category', label: 'Kategori', type: 'select', options: ['Kajian', 'Pelatihan', 'Sosial', 'Organisasi'], gridSpan: 1 },
      { key: 'status', label: 'Status', type: 'select', options: ['upcoming', 'completed'], gridSpan: 1 },
      { key: 'date', label: 'Tanggal', type: 'date', required: true, gridSpan: 1 },
      { key: 'time', label: 'Waktu / Jam', type: 'text', placeholder: '08:00 - 11:30 WIB', gridSpan: 1 },
      { key: 'location', label: 'Lokasi', type: 'text', placeholder: 'Masjid Agung Baitussalam Purwokerto', gridSpan: 1 },
      { key: 'speaker', label: 'Pemateri / Pembicara', type: 'text', placeholder: 'Ustadz...', gridSpan: 1 },
      { key: 'description', label: 'Deskripsi kegiatan', type: 'textarea', rows: 4, gridSpan: 2 },
      { key: 'image', label: 'Foto kegiatan', type: 'image', gridSpan: 2 },
    ],
    defaults: { id: '', title: '', category: 'Kajian', date: new Date().toISOString().split('T')[0], time: '08:00 - 11:30 WIB', location: '', description: '', status: 'upcoming', speaker: '', image: '' },
  },
  schools: {
    label: 'Sekolah anggota',
    title: 'Sekolah anggota',
    subtitle: 'Kelola data sekolah anggota ROHIS Kabupaten Banyumas.',
    btnLabel: 'Tambah sekolah',
    searchPlaceholder: 'Cari sekolah...',
    fields: [
      { key: 'name', label: 'Nama Sekolah', type: 'text', required: true, placeholder: 'SMA Negeri 2 Purwokerto', gridSpan: 2 },
      { key: 'type', label: 'Jenjang', type: 'select', options: ['SMA', 'SMK', 'MA'], gridSpan: 1 },
      { key: 'memberCount', label: 'Jumlah Anggota', type: 'number', placeholder: '35', gridSpan: 1 },
      { key: 'pembina', label: 'Pembina / Pengelola', type: 'text', placeholder: 'Drs. H. Ahmad...', gridSpan: 1 },
      { key: 'contact', label: 'Kontak / WhatsApp', type: 'text', placeholder: '+62 8...', gridSpan: 1 },
      { key: 'address', label: 'Alamat Sekolah', type: 'textarea', rows: 2, placeholder: 'Jl. Gatot Subroto...', gridSpan: 2 },
    ],
    defaults: { id: '', name: '', type: 'SMA', pembina: '', contact: '', address: '', memberCount: 0, editorId: null },
  },
  home: {
    label: 'Kelola Beranda',
    isSingle: true,
  },
};

function inferSchoolType(item = {}) {
  const raw = (item.type || item.level || item.school || item.name || '').toUpperCase();
  if (/\bSMK[NS]?(?=\b|\d)/.test(raw)) return 'SMK';
  if (/\bMA[NS]?(?=\b|\d)/.test(raw)) return 'MA';
  return 'SMA';
}

export default function ContentManager() {
  const { type } = useParams();
  const dataCtx = useData();
  const { user } = useAuth();
  const schema = schemas[type];

  const rawItems = type === 'home' ? null : dataCtx[type] || [];

  const items = useMemo(() => {
    return rawItems || [];
  }, [rawItems]);

  const [editing, setEditing] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [eventTab, setEventTab] = useState('upcoming'); // for events: upcoming / completed
  const [itemToDelete, setItemToDelete] = useState(null);

  // If type is home, delegate to AdminHomeCMS
  if (type === 'home') {
    return (
      <AdminHomeCMS
        homeContent={dataCtx.home}
        programs={dataCtx.programs}
        onSaveHomeContent={async (newHome) => {
          const result = await dataCtx.updateData('home', newHome, { optimistic: false });
          if (result.success && result.source === 'cloud' && user) {
            await dataCtx.addAuditLog(user.id, user.username, 'UPDATE', 'home', 'Menyimpan konten beranda')
              .catch(error => console.error('Gagal mencatat perubahan beranda:', error));
          }
          return result;
        }}
        onSavePrograms={nextPrograms => dataCtx.updateData('programs', nextPrograms, { optimistic: false })}
      />
    );
  }

  if (!schema) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Tipe konten tidak ditemukan.
      </div>
    );
  }

  // Filter list
  const filteredBase = items.filter((item) => {
    // Search match
    const q = search.toLowerCase();
    const strMatch = JSON.stringify(item).toLowerCase().includes(q);

    // Category match
    if (categoryFilter !== 'Semua') {
      if (type === 'schools' && inferSchoolType(item) !== categoryFilter) return false;
      if (type !== 'schools' && (item.category || item.type) && (item.category || item.type) !== categoryFilter) return false;
    }

    // Events tab filter (otomatis Selesai jika lewat tanggal & jam)
    if (type === 'events') {
      const effectiveStatus = getEffectiveEventStatus(item);
      if (eventTab === 'upcoming' && effectiveStatus === 'completed') return false;
      if (eventTab === 'completed' && effectiveStatus !== 'completed') return false;
    }

    return strMatch;
  });

  const filtered =
    type === 'events'
      ? sortEventsByDate(filteredBase, eventTab === 'completed' ? 'desc' : 'asc')
      : filteredBase;

  const handleOpenNew = () => {
    const newItem = {
      ...schema.defaults,
      id: `${type.slice(0, 3)}-${Date.now()}`,
    };
    setEditing(newItem);
    setIsNew(true);
  };

  const handleSave = async (e, articleDraft) => {
    if (e) e.preventDefault();
    if (!editing) return;
    let itemToSave = { ...(articleDraft || editing) };

    // Auto slug
    if (type === 'articles' && !itemToSave.slug && itemToSave.title) {
      itemToSave.slug = itemToSave.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
    }

    let updated;
    if (isNew) {
      updated = [itemToSave, ...items.filter(i => String(i.id) !== String(itemToSave.id))];
    } else {
      updated = items.map((i) => (String(i.id) === String(itemToSave.id) ? itemToSave : i));
    }

    const result = await dataCtx.updateData(type, updated);
    if (type === 'articles' && result?.success === false) throw new Error(result.error || 'Gagal menyimpan artikel.');
    if (type === 'articles' && result?.source === 'local') window.alert('Artikel disimpan di perangkat ini, tetapi belum tersinkron ke website publik. Silakan periksa koneksi.');
    setEditing(null);
    setIsNew(false);

    if (dataCtx.addAuditLog && user) {
      dataCtx.addAuditLog(
        user.id,
        user.username,
        isNew ? 'CREATE' : 'UPDATE',
        type,
        `${isNew ? 'Menambahkan' : 'Memperbarui'} ${schema.label}: "${itemToSave.title || itemToSave.name}"`
      ).catch(() => {});
    }
  };

  const executeDelete = async () => {
    if (!itemToDelete) return;
    const updated = items.filter((i) => String(i.id) !== String(itemToDelete.id));
    await dataCtx.updateData(type, updated);
    if (dataCtx.addAuditLog && user) {
      dataCtx.addAuditLog(
        user.id,
        user.username,
        'DELETE',
        type,
        `Menghapus ${schema.label}: "${itemToDelete.title || itemToDelete.name}"`
      ).catch(() => {});
    }
    setItemToDelete(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* ═══════ Page Header ═══════ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 1.85rem)', fontWeight: 800, color: 'var(--pine-dark)' }}>
            {schema.title}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '4px' }}>
            {schema.subtitle}
          </p>
        </div>

        <button type="button" onClick={handleOpenNew} className="btn-pine">
          <Plus size={16} />
          <span>{schema.btnLabel}</span>
        </button>
      </div>

      {/* ═══════ Filter & Search Bar (Image 02 / 03) ═══════ */}
      <div
        className="admin-soft-card"
        style={{
          padding: '0.85rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', flex: '1 1 300px' }}>
          {/* Inset Search Field */}
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '360px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              placeholder={schema.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input-soft"
              style={{ paddingLeft: '2.4rem', paddingBlock: '0.5rem', fontSize: '0.86rem' }}
            />
          </div>

          {/* Category / Jenjang Select */}
          {type !== 'events' && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="form-select-soft"
              style={{ width: 'auto', paddingBlock: '0.5rem', fontSize: '0.86rem' }}
            >
              <option value="Semua">{type === 'schools' ? 'Semua jenjang' : 'Semua kategori'}</option>
              {type === 'articles' && ['Motivasi', 'Ibadah', 'Kepemimpinan', 'Dakwah', 'Akhlak', 'Edukasi'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              {type === 'schools' && ['SMA', 'SMK', 'MA'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}

          {/* Agenda Status Tabs (Image 02 panel 3) */}
          {type === 'events' && (
            <div style={{ display: 'flex', gap: '4px', background: 'var(--surface-inset)', padding: '3px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)' }}>
              <button
                type="button"
                onClick={() => setEventTab('upcoming')}
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: eventTab === 'upcoming' ? 'var(--pine-dark)' : 'transparent',
                  color: eventTab === 'upcoming' ? '#FFFFFF' : 'var(--text-secondary)',
                  transition: 'all 0.15s ease',
                }}
              >
                Mendatang
              </button>
              <button
                type="button"
                onClick={() => setEventTab('completed')}
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: eventTab === 'completed' ? 'var(--pine-dark)' : 'transparent',
                  color: eventTab === 'completed' ? '#FFFFFF' : 'var(--text-secondary)',
                  transition: 'all 0.15s ease',
                }}
              >
                Selesai
              </button>
            </div>
          )}
        </div>

        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>
          Menampilkan {filtered.length} {schema.label.toLowerCase()}
        </span>
      </div>

      {/* ═══════ Desktop Table (Image 08 / 09) ═══════ */}
      <div className="admin-soft-card admin-desktop-table" style={{ padding: '0.5rem', overflow: 'hidden' }}>
        <div className="admin-soft-table-wrap" style={{ border: 'none' }}>
          <table className="admin-soft-table">
            <thead>
              {type === 'articles' && (
                <tr>
                  <th>Judul</th>
                  <th style={{ width: '140px' }}>Penulis</th>
                  <th style={{ width: '130px' }}>Kategori</th>
                  <th style={{ width: '120px', textAlign: 'right' }}>Aksi</th>
                </tr>
              )}
              {type === 'events' && (
                <tr>
                  <th>Kegiatan</th>
                  <th style={{ width: '140px' }}>Tanggal</th>
                  <th>Lokasi</th>
                  <th style={{ width: '110px' }}>Status</th>
                  <th style={{ width: '120px', textAlign: 'right' }}>Aksi</th>
                </tr>
              )}
              {type === 'schools' && (
                <tr>
                  <th>Sekolah</th>
                  <th style={{ width: '90px' }}>Jenjang</th>
                  <th>Pengelola / Pembina</th>
                  <th style={{ width: '100px' }}>Anggota</th>
                  <th style={{ width: '120px', textAlign: 'right' }}>Aksi</th>
                </tr>
              )}
            </thead>
            <tbody>
              {filtered.map((item) => (
                  <tr key={item.id}>
                    {/* Articles row */}
                    {type === 'articles' && (
                      <>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--pine-dark)' }}>{item.title}</div>
                        </td>
                        <td style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                          {item.author || 'Tim ROKABA'}
                        </td>
                        <td>
                          <span className="badge-soft-brass">{item.category || 'Motivasi'}</span>
                        </td>
                      </>
                    )}

                    {/* Events row */}
                    {type === 'events' && (() => {
                      const effectiveStatus = getEffectiveEventStatus(item);
                      const isDone = effectiveStatus === 'completed';
                      const isAutoDone = isDone && item.status !== 'completed';
                      return (
                        <>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--pine-dark)' }}>{item.title}</div>
                          </td>
                          <td style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                            <div>{item.date || '—'}</div>
                            {item.time && (
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{item.time}</div>
                            )}
                          </td>
                          <td style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                            {item.location || '—'}
                          </td>
                          <td>
                            <span
                              className={isDone ? 'badge-soft-brass' : 'badge-soft-pine'}
                              title={isAutoDone ? 'Otomatis selesai karena tanggal & jam sudah lewat' : undefined}
                            >
                              {isDone ? 'Selesai' : 'Mendatang'}
                            </span>
                          </td>
                        </>
                      );
                    })()}

                    {/* Schools row */}
                    {type === 'schools' && (
                      <>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--pine-dark)' }}>{item.name}</div>
                          {item.address && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{item.address}</div>}
                        </td>
                        <td>
                          <span className="badge-soft-pine">{inferSchoolType(item)}</span>
                        </td>
                        <td style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                          {item.pembina || 'Tim ROHIS Sekolah'}
                        </td>
                        <td style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                          {item.memberCount ?? item.members ?? 0}
                        </td>
                      </>
                    )}

                    {/* Actions column */}
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn-secondary-soft"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
                          onClick={() => {
                            setEditing({ ...item });
                            setIsNew(false);
                          }}
                        >
                          <Edit3 size={13} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="btn-secondary-soft"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', color: 'var(--status-red)' }}
                          onClick={() => setItemToDelete(item)}
                          aria-label="Hapus"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-muted)' }}>
                    Tidak ada {schema.label.toLowerCase()} yang ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══════ Mobile Cards View (Image 14-hp-admin Panel C) ═══════ */}
      <div className="admin-mobile-cards">
        {filtered.map((item) => (
            <div
              key={item.id}
              className="admin-soft-card"
              style={{
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--pine-dark)', lineHeight: 1.35, marginBottom: '0.35rem' }}>
                    {item.title || item.name}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                    {type === 'articles' && <span className="badge-soft-brass">{item.category || 'Motivasi'}</span>}
                    {type === 'events' && (() => {
                      const isDone = getEffectiveEventStatus(item) === 'completed';
                      return (
                        <span className={isDone ? 'badge-soft-brass' : 'badge-soft-pine'}>
                          {isDone ? 'Selesai' : 'Mendatang'}
                        </span>
                      );
                    })()}
                    {type === 'schools' && <span className="badge-soft-pine">{inferSchoolType(item)}</span>}
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {item.date || item.author || item.pembina || item.location || ''}
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.65rem' }}>
                <button
                  type="button"
                  className="btn-secondary-soft"
                  style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                  onClick={() => {
                    setEditing({ ...item });
                    setIsNew(false);
                  }}
                >
                  <Edit3 size={13} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary-soft"
                  style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', color: 'var(--status-red)' }}
                  onClick={() => setItemToDelete(item)}
                >
                  <Trash2 size={13} />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          ))}
        {filtered.length === 0 && (
          <div className="admin-soft-card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
            Tidak ada {schema.label.toLowerCase()} yang ditemukan.
          </div>
        )}
      </div>

      {/* ═══════ Responsive Edit Modal (Image 07 Upper Left) ═══════ */}
      {editing && type === "articles" && <Suspense fallback={<div className="modal-backdrop-responsive"><div className="admin-soft-card" style={{padding:24}}>Memuat editor artikel...</div></div>}><ArticleEditor key={editing.id} article={editing} index={items.findIndex(i => String(i.id) === String(editing.id))} isNew={isNew} existingSlugs={items.filter(i => String(i.id) !== String(editing.id)).map(i => i.slug)} onClose={() => {setEditing(null);setIsNew(false);}} onSave={item => handleSave(null,item)} /></Suspense>}
      {editing && type !== "articles" && (
        <div
          className="modal-backdrop-responsive"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditing(null);
              setIsNew(false);
            }
          }}
        >
          <div className="modal-card-responsive" role="dialog" aria-modal="true" aria-labelledby="admin-content-editor-title">
            <div className="modal-header-responsive">
              <div className="admin-modal-heading">
                <span className="admin-modal-icon" aria-hidden="true">
                  {isNew ? <Plus size={20} /> : <Edit3 size={20} />}
                </span>
                <h3 id="admin-content-editor-title">
                  {isNew ? 'Tambah' : 'Edit'} {schema.label.toLowerCase()}
                </h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => {
                  setEditing(null);
                  setIsNew(false);
                }}
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-body-responsive">
                <div className="modal-grid-2col">
                  {schema.fields.map((field) => {
                    if (field.type === 'image') {
                      return (
                        <div key={field.key} style={{ gridColumn: 'span 2' }}>
                          <ImageUploadField
                            label={field.label}
                            required={field.required}
                            value={editing[field.key] || ''}
                            onChange={(val) => setEditing({ ...editing, [field.key]: val })}
                          />
                        </div>
                      );
                    }

                    return (
                      <div
                        key={field.key}
                        style={{ gridColumn: field.gridSpan === 2 ? 'span 2' : 'span 1' }}
                      >
                        <label className={`form-label-soft ${field.required ? 'form-label-required' : ''}`}>
                          {field.label}
                        </label>

                        {field.type === 'textarea' ? (
                          <textarea
                            rows={field.rows || 3}
                            className="form-textarea-soft"
                            placeholder={field.placeholder || ''}
                            value={editing[field.key] || ''}
                            onChange={(e) => setEditing({ ...editing, [field.key]: e.target.value })}
                            required={field.required}
                          />
                        ) : field.type === 'select' ? (
                          <select
                            className="form-select-soft"
                            value={editing[field.key] || field.options[0]}
                            onChange={(e) => setEditing({ ...editing, [field.key]: e.target.value })}
                          >
                            {field.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={field.type || 'text'}
                            className="form-input-soft"
                            placeholder={field.placeholder || ''}
                            value={editing[field.key] !== undefined ? editing[field.key] : ''}
                            onChange={(e) => {
                              const val = field.type === 'number' ? Number(e.target.value) : e.target.value;
                              const next = { ...editing, [field.key]: val };
                              if (field.key === 'title' && (!editing.slug || isNew)) {
                                next.slug = String(val)
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, '-')
                                  .replace(/(^-|-$)+/g, '');
                              }
                              setEditing(next);
                            }}
                            required={field.required}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="modal-footer-responsive">
                <button
                  type="button"
                  className="btn-secondary-soft"
                  onClick={() => {
                    setEditing(null);
                    setIsNew(false);
                  }}
                >
                  Batal
                </button>
                <button type="submit" className="btn-pine">
                  Simpan {schema.label.toLowerCase()}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════ Confirmation Delete Dialog (Image 07 Upper Right) ═══════ */}
      {itemToDelete && (
        <div
          className="modal-backdrop-responsive"
          onClick={(e) => {
            if (e.target === e.currentTarget) setItemToDelete(null);
          }}
        >
          <div className="modal-card-responsive modal-confirmation">
            <div className="modal-header-responsive">
              <h3>Hapus konten?</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setItemToDelete(null)}
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body-responsive modal-confirmation-body">
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '12px',
                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: 'var(--status-red)',
                }}
              >
                <Trash2 size={22} />
              </div>
              <div>
                <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--pine-dark)', marginBottom: '4px' }}>
                  {itemToDelete.title || itemToDelete.name || 'Item yang dipilih'}
                </h4>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Konten ini akan dihapus. Pastikan Anda sudah memeriksanya.
                </p>
              </div>
            </div>

            <div className="modal-footer-responsive">
              <button
                type="button"
                className="btn-secondary-soft"
                onClick={() => setItemToDelete(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn-danger-soft"
                onClick={executeDelete}
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
