import './AdminHomeCMS.css';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Save,
  Sparkles,
  Layout,
  Info,
  Layers,
  History,
  BarChart3,
  MessageSquare,
  Plus,
  Trash2,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Newspaper,
  FileText,
  ShieldCheck,
  User,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Clock,
  Eye,
} from 'lucide-react';
import ImageUploadField from './ImageUploadField';
import { parseImageUrl } from '@shared/services/mediaHelper.js';
import { fallbackData } from '@shared/data/fallback.js';
const initialHomeContent = fallbackData['rokaba:home'];
const defaultPrograms = fallbackData['rokaba:programs'];

const getProgramKey = (program, index) => `program-${program.id ?? program.division ?? index}`;

function getProgramDetails(program) {
  return Array.isArray(program.details) ? program.details.filter(item => typeof item === 'string') : [];
}

function checkSaveResult(result) {
  if (!result?.success) {
    throw new Error(result?.error || 'Perubahan gagal disimpan.');
  }
  return result.source === 'local';
}

export default function AdminHomeCMS({
  homeContent,
  programs,
  onSaveHomeContent,
  onSavePrograms,
}) {
  // Local working state
  const [formData, setFormData] = useState(() => homeContent || initialHomeContent);
  const [programDrafts, setProgramDrafts] = useState({});
  const [activeSubTab, setActiveSubTab] = useState('hero'); // 'hero' | 'sambutan' | 'about' | 'programs' | 'stats' | 'closing' | 'sections'
  const [isSaving, setIsSaving] = useState(false);
  const [isHomeDirty, setIsHomeDirty] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(null);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [expandedDivisions, setExpandedDivisions] = useState({ 0: true });
  const [expandedSections, setExpandedSections] = useState({ agenda: true });

  const savedPrograms = programs?.length ? programs : defaultPrograms;
  const localPrograms = savedPrograms.map((program, index) => {
    const draft = programDrafts[getProgramKey(program, index)];
    return draft ? { ...program, ...draft } : program;
  });
  const isDirty = isHomeDirty || Object.keys(programDrafts).length > 0;

  useEffect(() => {
    if (homeContent && !isHomeDirty) {
      setFormData(homeContent);
    }
  }, [homeContent, isHomeDirty]);

  // Nested field updater helper
  const updateHero = (field, val) => {
    setIsHomeDirty(true);
    setFormData((prev) => ({
      ...prev,
      hero: { ...(prev.hero || {}), [field]: val },
    }));
  };

  const updateAbout = (field, val) => {
    setIsHomeDirty(true);
    setFormData((prev) => ({
      ...prev,
      about: { ...(prev.about || {}), [field]: val },
    }));
  };

  const updateSambutan = (field, val) => {
    setIsHomeDirty(true);
    setFormData((prev) => ({
      ...prev,
      sambutan: { ...(prev.sambutan || {}), [field]: val },
    }));
  };

  const updateClosing = (field, val) => {
    setIsHomeDirty(true);
    setFormData((prev) => ({
      ...prev,
      closing: { ...(prev.closing || {}), [field]: val },
    }));
  };

  const updateSection = (secName, field, val) => {
    setIsHomeDirty(true);
    setFormData((prev) => ({
      ...prev,
      sectionHeaders: {
        ...prev.sectionHeaders,
        [secName]: {
          ...prev.sectionHeaders?.[secName],
          [{ desc: 'description', btnText: 'linkText' }[field] || field]: val,
        },
      },
      sections: {
        ...(prev.sections || {}),
        [secName]: {
          ...(prev.sections?.[secName] || {}),
          [field]: val,
        },
      },
    }));
  };

  const updateStat = (index, field, val) => {
    setIsHomeDirty(true);
    setFormData((prev) => {
      const newStats = [...(prev.stats || [])];
      newStats[index] = { ...newStats[index], [field]: val };
      return { ...prev, stats: newStats };
    });
  };

  const handleAddStat = () => {
    setIsHomeDirty(true);
    setFormData((prev) => ({
      ...prev,
      stats: [...(prev.stats || []), { value: 10, suffix: '+', label: 'Statistik Baru' }],
    }));
  };

  const handleDeleteStat = (index) => {
    setIsHomeDirty(true);
    setFormData((prev) => ({
      ...prev,
      stats: (prev.stats || []).filter((_, i) => i !== index),
    }));
  };

  // Program / Divisi handlers
  const updateProgramField = (key, field, value) => {
    setSaveFeedback(null);
    setProgramDrafts(previous => ({
      ...previous,
      [key]: { ...previous[key], [field]: value },
    }));
  };

  const toggleDivisionExpand = (idx) => {
    setExpandedDivisions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleSectionExpand = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async (programKey = null) => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveFeedback(null);
    let savedLocally = false;
    try {
      if (!programKey && isHomeDirty) {
        savedLocally = checkSaveResult(await onSaveHomeContent(formData));
        if (!savedLocally) setIsHomeDirty(false);
      }

      const keys = programKey ? [programKey] : Object.keys(programDrafts);
      if (keys.length) {
        const nextPrograms = savedPrograms.map((program, index) => {
          const key = getProgramKey(program, index);
          if (!keys.includes(key) || !programDrafts[key]) return program;
          const draft = { ...programDrafts[key] };
          if (Array.isArray(draft.details)) {
            draft.details = draft.details.map(item => item.trim()).filter(Boolean);
          }
          return { ...program, ...draft };
        });
        const programsSavedLocally = checkSaveResult(await onSavePrograms(nextPrograms));
        savedLocally = savedLocally || programsSavedLocally;
        if (!programsSavedLocally) {
          setProgramDrafts(previous => Object.fromEntries(
            Object.entries(previous).filter(([key]) => !keys.includes(key))
          ));
        }
      }

      setSaveFeedback({
        programKey,
        message: savedLocally
          ? 'Tersimpan di perangkat ini. Sinkronisasi ke web publik belum terkonfirmasi.'
          : programKey ? 'Perubahan divisi tersimpan.' : 'Perubahan tersimpan.',
      });
    } catch (error) {
      setSaveFeedback({ programKey, message: error.message, error: true });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Batalkan seluruh perubahan yang belum disimpan dan kembalikan ke data tersimpan?')) {
      setFormData(homeContent || initialHomeContent);
      setProgramDrafts({});
      setIsHomeDirty(false);
      setSaveFeedback(null);
    }
  };

  const subSectionsList = [
    { id: 'hero', label: 'Hero & Headline', short: 'Hero' },
    { id: 'sambutan', label: 'Pimpinan & Ketua', short: 'Sambutan & tiga ketua' },
    { id: 'about', label: 'Tentang Kami', short: 'Tentang kami' },
    { id: 'programs', label: 'Divisi & Program', short: 'Divisi & program' },
    { id: 'stats', label: 'Statistik', short: 'Statistik' },
    { id: 'closing', label: 'Ajakan Bergabung', short: 'Ajakan bergabung' },
    { id: 'sections', label: 'Judul Bagian', short: 'Judul bagian' },
  ];

  return (
    <div className="admin-home-workspace">
      {/* Header Bar matching Image 05 & 06 */}
      <div className="admin-home-header">
        <div className="admin-home-title-area">
          <div><h1>Kelola beranda</h1><p className="admin-home-description">Atur konten utama website ROKABA.</p></div>
          {isDirty && (
            <span className="admin-unsaved-badge">
              <Clock size={13} />
              Perubahan belum disimpan
            </span>
          )}
        </div>

        <div className="admin-home-actions">
          <a
            href="https://www.rohis-banyumas.web.id/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary-soft"
          >
            <ExternalLink size={14} /> Lihat web
          </a>
        </div>
      </div>

      {/* Local Sub-Navigation matching Image 05 & 06 */}
      <div className="admin-section-nav-wrap admin-glass">
        <div className="admin-section-nav-title">Bagian beranda</div>
        <div className="admin-section-pills" role="tablist" aria-label="Pilih bagian beranda">
          {subSectionsList.map((sec) => (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={activeSubTab === sec.id}
              className={`admin-section-pill ${activeSubTab === sec.id ? 'active' : ''}`}
              onClick={() => setActiveSubTab(sec.id)}
            >
              {sec.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Body: Editor Form + Live Preview Card (Image 01-acuan-admin) */}
      <div className="admin-home-body-grid">
        <fieldset className="admin-home-editor" disabled={isSaving} aria-label="Editor bagian beranda">
          {/* ═══════════════════════════════════════════════════════════════
              SUB-TAB 1: HERO & HEADLINE (Image 01-acuan-admin & 06)
              ═══════════════════════════════════════════════════════════════ */}
          {activeSubTab === 'hero' && (
            <div className="admin-soft-card">
              <div style={{ marginBottom: '1.15rem' }}>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--pine-dark)', margin: 0 }}>
                  Hero &amp; Headline
                </h2>
                <p className="text-secondary" style={{ fontSize: '0.84rem', marginTop: '0.2rem' }}>
                  Atur headline utama, deskripsi singkat, tombol aksi, dan foto utama beranda.
                </p>
              </div>

              <div className="form-group-soft">
                <label className="form-label-soft">Tagline</label>
                <input
                  type="text"
                  className="form-input-soft"
                  value={formData.hero?.tag || ''}
                  onChange={(e) => updateHero('tag', e.target.value)}
                  placeholder="Forum Komunikasi ROHIS Kabupaten Banyumas"
                />
              </div>

              <div className="form-grid-2-soft">
                <div className="form-group-soft">
                  <label className="form-label-soft">Judul baris 1</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.hero?.titleLine1 || ''}
                    onChange={(e) => updateHero('titleLine1', e.target.value)}
                    placeholder="Satu ukhuwah."
                  />
                </div>

                <div className="form-group-soft">
                  <label className="form-label-soft">Judul baris 2</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.hero?.titleLine2 || ''}
                    onChange={(e) => updateHero('titleLine2', e.target.value)}
                    placeholder="Banyak langkah kebaikan."
                  />
                </div>
              </div>

              <div className="form-group-soft">
                <label className="form-label-soft">Deskripsi</label>
                <textarea
                  rows={3}
                  className="form-textarea-soft"
                  value={formData.hero?.narrative || ''}
                  onChange={(e) => updateHero('narrative', e.target.value)}
                  placeholder="Ruang bertumbuh bagi pelajar Muslim untuk belajar, berkarya, dan memberi manfaat bersama."
                />
              </div>

              <div className="form-grid-2-soft">
                <div className="form-group-soft">
                  <label className="form-label-soft">Teks tombol</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.hero?.btnPrimaryText || ''}
                    onChange={(e) => updateHero('btnPrimaryText', e.target.value)}
                    placeholder="Mengenal ROKABA"
                  />
                </div>
                <div className="form-group-soft">
                  <label className="form-label-soft">Tautan tombol</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.hero?.btnPrimaryLink || ''}
                    onChange={(e) => updateHero('btnPrimaryLink', e.target.value)}
                    placeholder="/tentang"
                  />
                </div>
              </div>

              <ImageUploadField
                label="Foto utama" cropRatio="16:10.8"
                value={formData.hero?.photoUrl || ''}
                onChange={(val) => updateHero('photoUrl', val)}
                placeholder="Pilih file foto atau tempel URL..."
                tip="Foto landscape utama beranda (dokumentasi kegiatan ROKABA)."
              />
            </div>
          )}

      {/* ═══════════════════════════════════════════════════════════════
          SUB-TAB 2: SAMBUTAN & TIGA KETUA (Image 05 panel 2)
          ═══════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'sambutan' && (
        <div className="admin-soft-card">
          <div className="admin-editor-split">
            {/* Left Column: Teks Sambutan */}
            <div>
              <div className="form-group-soft">
                <label className="form-label-soft">Judul sambutan</label>
                <input
                  type="text"
                  className="form-input-soft"
                  value={formData.sambutan?.titleLine1 || formData.sambutan?.title || ''}
                  onChange={(e) => updateSambutan('titleLine1', e.target.value)}
                  placeholder="Sambutan pimpinan ROHIS Banyumas"
                />
              </div>

              <div className="form-group-soft">
                <label className="form-label-soft">Isi sambutan (Paragraf 1)</label>
                <textarea
                  rows={4}
                  className="form-textarea-soft"
                  value={formData.sambutan?.paragraph1 || ''}
                  onChange={(e) => updateSambutan('paragraph1', e.target.value)}
                  placeholder="Alhamdulillah, ROKABA hadir sebagai ruang kolaborasi ROHIS SMA, SMK, dan MA di Kabupaten Banyumas..."
                />
              </div>

              <div className="form-group-soft">
                <label className="form-label-soft">Isi sambutan (Paragraf 2 - Harapan & Ajakan)</label>
                <textarea
                  rows={4}
                  className="form-textarea-soft"
                  value={formData.sambutan?.paragraph2 || ''}
                  onChange={(e) => updateSambutan('paragraph2', e.target.value)}
                  placeholder="Mari bersama memperkuat ukhuwah, menebar manfaat, dan menghadirkan kebaikan di lingkungan sekolah dan masyarakat."
                />
              </div>
            </div>

            {/* Right Column: Foto dan Nama Tiga Ketua */}
            <div>
              <label className="form-label-soft" style={{ marginBottom: '0.85rem' }}>
                Foto dan nama tiga ketua
              </label>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* 1. Ketua Umum */}
                <div style={{
                  background: 'var(--surface-bg)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  boxShadow: 'var(--soft-shadow-sm)',
                }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--pine-dark)', marginBottom: '0.65rem' }}>
                    Ketua Umum
                  </div>
                  <ImageUploadField
                    label="Foto Ketua Umum" cropRatio="1:1.08"
                    value={formData.sambutan?.ketuaUmumPhoto || ''}
                    onChange={(val) => updateSambutan('ketuaUmumPhoto', val)}
                    placeholder="Link / upload foto Ketua Umum..."
                  />
                  <div className="form-group-soft" style={{ marginTop: '0.65rem', marginBottom: 0 }}>
                    <label className="form-label-soft" style={{ fontSize: '0.78rem' }}>Nama Ketua Umum</label>
                    <input
                      type="text"
                      className="form-input-soft"
                      value={formData.sambutan?.ketuaUmumName || ''}
                      onChange={(e) => updateSambutan('ketuaUmumName', e.target.value)}
                      placeholder="Ketua Umum ROKABA"
                    />
                  </div>
                </div>

                {/* 2. Ketua Akhwat */}
                <div style={{
                  background: 'var(--surface-bg)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  boxShadow: 'var(--soft-shadow-sm)',
                }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--pine-dark)', marginBottom: '0.65rem' }}>
                    Ketua Akhwat
                  </div>
                  <ImageUploadField
                    label="Foto Ketua Akhwat" cropRatio="1:1.08"
                    value={formData.sambutan?.ketuaAkhwatPhoto || ''}
                    onChange={(val) => updateSambutan('ketuaAkhwatPhoto', val)}
                    placeholder="Link / upload foto Ketua Akhwat..."
                  />
                  <div className="form-group-soft" style={{ marginTop: '0.65rem', marginBottom: 0 }}>
                    <label className="form-label-soft" style={{ fontSize: '0.78rem' }}>Nama Ketua Akhwat</label>
                    <input
                      type="text"
                      className="form-input-soft"
                      value={formData.sambutan?.ketuaAkhwatName || ''}
                      onChange={(e) => updateSambutan('ketuaAkhwatName', e.target.value)}
                      placeholder="Ketua Akhwat ROKABA"
                    />
                  </div>
                </div>

                {/* 3. Ketua Ikhwan */}
                <div style={{
                  background: 'var(--surface-bg)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  boxShadow: 'var(--soft-shadow-sm)',
                }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--pine-dark)', marginBottom: '0.65rem' }}>
                    Ketua Ikhwan
                  </div>
                  <ImageUploadField
                    label="Foto Ketua Ikhwan" cropRatio="1:1.08"
                    value={formData.sambutan?.ketuaIkhwanPhoto || ''}
                    onChange={(val) => updateSambutan('ketuaIkhwanPhoto', val)}
                    placeholder="Link / upload foto Ketua Ikhwan..."
                  />
                  <div className="form-group-soft" style={{ marginTop: '0.65rem', marginBottom: 0 }}>
                    <label className="form-label-soft" style={{ fontSize: '0.78rem' }}>Nama Ketua Ikhwan</label>
                    <input
                      type="text"
                      className="form-input-soft"
                      value={formData.sambutan?.ketuaIkhwanName || ''}
                      onChange={(e) => updateSambutan('ketuaIkhwanName', e.target.value)}
                      placeholder="Ketua Ikhwan ROKABA"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SUB-TAB 3: TENTANG KAMI (Image 05 panel 3)
          ═══════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'about' && (
        <div className="admin-soft-card">
          <div className="admin-editor-split">
            {/* Left Inputs */}
            <div>
              <div className="form-group-soft">
                <label className="form-label-soft">Judul bagian</label>
                <input
                  type="text"
                  className="form-input-soft"
                  value={formData.about?.title || ''}
                  onChange={(e) => updateAbout('title', e.target.value)}
                  placeholder="Tentang ROKABA"
                />
              </div>

              <div className="form-group-soft">
                <label className="form-label-soft">Pengantar</label>
                <textarea
                  rows={2}
                  className="form-textarea-soft"
                  value={formData.about?.lead || ''}
                  onChange={(e) => updateAbout('lead', e.target.value)}
                  placeholder="Forum Komunikasi ROHIS Kabupaten Banyumas (ROKABA) adalah wadah kolaborasi ROHIS di tingkat SMA, SMK, dan MA se-Kabupaten Banyumas."
                />
              </div>

              <div className="form-group-soft">
                <label className="form-label-soft">Paragraf profil</label>
                <textarea
                  rows={4}
                  className="form-textarea-soft"
                  value={formData.about?.paragraph1 || ''}
                  onChange={(e) => updateAbout('paragraph1', e.target.value)}
                  placeholder="ROKABA berkomitmen menjadi ruang silaturahmi, berbagi inspirasi, menguatkan kapasitas pelajar Muslim, serta mendorong lahirnya program-program kebaikan yang berdampak di sekolah dan masyarakat."
                />
              </div>

              <div className="form-grid-2-soft">
                <div className="form-group-soft">
                  <label className="form-label-soft">Nilai pertama</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.about?.point1Title || ''}
                    onChange={(e) => updateAbout('point1Title', e.target.value)}
                    placeholder="Kolaborasi"
                  />
                </div>
                <div className="form-group-soft">
                  <label className="form-label-soft">Nilai kedua</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.about?.point2Title || ''}
                    onChange={(e) => updateAbout('point2Title', e.target.value)}
                    placeholder="Kepedulian"
                  />
                </div>
              </div>
            </div>

            {/* Right Photo */}
            <div>
              <ImageUploadField
                label="Foto dokumentasi" cropRatio="16:10"
                value={formData.about?.photoUrl || ''}
                onChange={(val) => updateAbout('photoUrl', val)}
                placeholder="Pilih file foto atau tempel URL..."
                tip="Foto dokumentasi pembinaan santri/pelajar dan kebersamaan."
              />
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SUB-TAB 4: DIVISI & PROGRAM (Image 05 panel 4)
          ═══════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'programs' && (
        <div className="admin-soft-card">
          <div className="admin-program-intro">
            <h2>Divisi &amp; Program Kerja</h2>
            <p>Kelola judul, deskripsi, dan daftar program kerja yang tampil di halaman Tentang ROKABA.</p>
            <a href="https://www.rohis-banyumas.web.id/about#program" target="_blank" rel="noopener noreferrer">
              Lihat di web publik <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {localPrograms.map((prog, pIdx) => {
              const isExpanded = !!expandedDivisions[pIdx];
              const programKey = getProgramKey(prog, pIdx);
              const details = getProgramDetails(prog);
              const programCount = details.filter(item => item.trim()).length;
              const feedback = saveFeedback?.programKey === programKey ? saveFeedback : null;
              return (
                <div key={programKey} className="admin-accordion-card">
                  <button
                    type="button"
                    className="admin-accordion-header admin-program-toggle"
                    onClick={() => toggleDivisionExpand(pIdx)}
                    aria-expanded={isExpanded}
                    aria-controls={`admin-program-panel-${pIdx}`}
                  >
                    {isExpanded ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
                    <strong>{prog.division || prog.title || `Divisi ${pIdx + 1}`}</strong>
                    <span className="admin-program-count">{programCount} program kerja</span>
                  </button>

                  <div id={`admin-program-panel-${pIdx}`} className="admin-accordion-body" hidden={!isExpanded}>
                      <div className="form-group-soft">
                        <label className="form-label-soft" htmlFor={`program-title-${pIdx}`}>Judul divisi</label>
                        <input
                          id={`program-title-${pIdx}`}
                          type="text"
                          className="form-input-soft"
                          value={prog.title ?? prog.name ?? ''}
                          onChange={(e) => updateProgramField(programKey, 'title', e.target.value)}
                          placeholder="SDM (Sumber Daya Manusia)"
                        />
                      </div>

                      <div className="form-group-soft">
                        <label className="form-label-soft" htmlFor={`program-description-${pIdx}`}>Deskripsi divisi</label>
                        <textarea
                          id={`program-description-${pIdx}`}
                          rows={3}
                          className="form-textarea-soft"
                          value={prog.description || ''}
                          onChange={(e) => updateProgramField(programKey, 'description', e.target.value)}
                          placeholder="Program pengembangan kapasitas dan pembinaan kader ROHIS di Kabupaten Banyumas."
                        />
                      </div>

                      <div className="form-group-soft">
                        <h3 className="form-label-soft">Daftar program kerja</h3>
                        <ol className="admin-program-details">
                          {details.map((item, index) => (
                            <li className="admin-program-detail" key={index}>
                              <span aria-hidden="true">{index + 1}.</span>
                              <textarea
                                rows={2}
                                className="form-textarea-soft"
                                aria-label={`Program kerja ${index + 1}`}
                                value={item}
                                onChange={(event) => updateProgramField(
                                  programKey,
                                  'details',
                                  details.map((detail, i) => i === index ? event.target.value : detail)
                                )}
                                placeholder="Nama program kerja"
                              />
                              <button
                                type="button"
                                className="btn btn-secondary-soft"
                                aria-label={`Hapus program kerja ${index + 1}`}
                                onClick={() => updateProgramField(programKey, 'details', details.filter((_, i) => i !== index))}
                              >
                                <Trash2 size={16} aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ol>
                        <button
                          type="button"
                          className="btn btn-secondary-soft"
                          onClick={() => updateProgramField(programKey, 'details', [...details, ''])}
                        >
                          <Plus size={16} aria-hidden="true" /> Tambah program kerja
                        </button>
                      </div>

                      <div className="admin-program-actions">
                        <button
                          type="button"
                          className="btn btn-pine"
                          onClick={() => handleSave(programKey)}
                          disabled={!programDrafts[programKey]}
                        >
                          Simpan divisi
                        </button>
                      </div>
                      {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
                    </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          SUB-TAB 5: STATISTIK BERANDA (Image 06 panel 2)
          ═══════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'stats' && (
        <div className="admin-soft-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--pine-dark)', margin: 0 }}>
                Statistik beranda
              </h2>
              <p className="text-secondary" style={{ fontSize: '0.85rem', marginTop: '0.2rem' }}>
                Kelola daftar statistik ringkas yang ditampilkan di beranda.
              </p>
            </div>

            <button
              type="button"
              className="btn btn-pine"
              onClick={handleAddStat}
            >
              <Plus size={15} /> Tambah statistik
            </button>
          </div>

          <div className="admin-desktop-table data-table-container-soft">
            <table className="data-table-soft">
              <thead>
                <tr>
                  <th style={{ width: 40 }}></th>
                  <th style={{ width: '22%' }}>Nilai</th>
                  <th style={{ width: '22%' }}>Sufiks</th>
                  <th>Label</th>
                  <th style={{ width: 90, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {(formData.stats || []).map((stat, sIdx) => (
                  <tr key={sIdx}>
                    <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      <GripVertical size={16} />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="form-input-soft"
                        style={{ width: '100%' }}
                        value={stat.value ?? ''}
                        onChange={(e) => updateStat(sIdx, 'value', Number(e.target.value))}
                        placeholder="Jumlah"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-input-soft"
                        style={{ width: '100%' }}
                        value={stat.suffix || ''}
                        onChange={(e) => updateStat(sIdx, 'suffix', e.target.value)}
                        placeholder="Contoh: +"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-input-soft"
                        style={{ width: '100%' }}
                        value={stat.label || ''}
                        onChange={(e) => updateStat(sIdx, 'label', e.target.value)}
                        placeholder="Label statistik"
                      />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-secondary-soft"
                        style={{ color: '#EF4444', padding: '0.35rem 0.65rem' }}
                        onClick={() => handleDeleteStat(sIdx)}
                        title="Hapus baris statistik"
                      >
                        <Trash2 size={14} /> Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

          {/* ═══════════════════════════════════════════════════════════════
              SUB-TAB 7: AJAKAN BERGABUNG (Image 06 panel 3)
              ═══════════════════════════════════════════════════════════════ */}
          {activeSubTab === 'closing' && (
            <div className="admin-soft-card">
              <div style={{ marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--pine-dark)', margin: 0 }}>
                  Ajakan bergabung
                </h2>
                <p className="text-secondary" style={{ fontSize: '0.85rem', marginTop: '0.2rem' }}>
                  Atur teks dan tautan ajakan untuk bergabung di beranda.
                </p>
              </div>

              <div className="form-group-soft">
                <label className="form-label-soft">Judul</label>
                <input
                  type="text"
                  className="form-input-soft"
                  value={formData.closing?.headline || ''}
                  onChange={(e) => updateClosing('headline', e.target.value)}
                  placeholder="Judul ajakan bergabung"
                />
              </div>

              <div className="form-group-soft">
                <label className="form-label-soft">Deskripsi</label>
                <textarea
                  rows={3}
                  className="form-textarea-soft"
                  value={formData.closing?.lead || ''}
                  onChange={(e) => updateClosing('lead', e.target.value)}
                  placeholder="Deskripsi singkat ajakan bergabung."
                />
              </div>

              <div className="form-grid-2-soft">
                <div className="form-group-soft">
                  <label className="form-label-soft">Teks tombol utama</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.closing?.btnPrimaryText || ''}
                    onChange={(e) => updateClosing('btnPrimaryText', e.target.value)}
                    placeholder="Contoh: Gabung Sekarang"
                  />
                </div>
                <div className="form-group-soft">
                  <label className="form-label-soft">Tautan utama</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.closing?.btnPrimaryLink || ''}
                    onChange={(e) => updateClosing('btnPrimaryLink', e.target.value)}
                    placeholder="https://"
                  />
                </div>
              </div>

              <div className="form-grid-2-soft">
                <div className="form-group-soft">
                  <label className="form-label-soft">Teks tombol kedua</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.closing?.btnSecondaryText || ''}
                    onChange={(e) => updateClosing('btnSecondaryText', e.target.value)}
                    placeholder="Contoh: Pelajari Lebih Lanjut"
                  />
                </div>
                <div className="form-group-soft">
                  <label className="form-label-soft">Tautan kedua</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.closing?.btnSecondaryLink || ''}
                    onChange={(e) => updateClosing('btnSecondaryLink', e.target.value)}
                    placeholder="https://"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════
              SUB-TAB 8: JUDUL DAN DESKRIPSI BAGIAN (Image 06 panel 4)
              ═══════════════════════════════════════════════════════════════ */}
          {activeSubTab === 'sections' && (
            <div className="admin-soft-card">
              <div style={{ marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--pine-dark)', margin: 0 }}>
                  Judul dan deskripsi bagian
                </h2>
                <p className="text-secondary" style={{ fontSize: '0.85rem', marginTop: '0.2rem' }}>
                  Atur judul, deskripsi, dan teks tautan untuk beberapa bagian di beranda.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {/* Agenda */}
                <div className="admin-accordion-card">
                  <div
                    className="admin-accordion-header"
                    onClick={() => toggleSectionExpand('agenda')}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      {expandedSections.agenda ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      <Clock size={17} color="var(--pine-dark)" />
                      <h3>Agenda</h3>
                    </div>
                  </div>

                  {expandedSections.agenda && (
                    <div className="admin-accordion-body">
                      <div className="form-grid-2-soft">
                        <div className="form-group-soft">
                          <label className="form-label-soft">Label</label>
                          <input
                            type="text"
                            className="form-input-soft"
                            value={formData.sections?.events?.tag || ''}
                            onChange={(e) => updateSection('events', 'tag', e.target.value)}
                            placeholder="Contoh: Jadwal Kegiatan"
                          />
                        </div>
                        <div className="form-group-soft">
                          <label className="form-label-soft">Judul</label>
                          <input
                            type="text"
                            className="form-input-soft"
                            value={formData.sectionHeaders?.events?.title ?? formData.sections?.events?.title ?? ''}
                            onChange={(e) => updateSection('events', 'title', e.target.value)}
                            placeholder="Contoh: Agenda & Kajian Pelajar"
                          />
                        </div>
                      </div>

                      <div className="form-grid-2-soft">
                        <div className="form-group-soft">
                          <label className="form-label-soft">Deskripsi</label>
                          <textarea
                            rows={2}
                            className="form-textarea-soft"
                            value={formData.sectionHeaders?.events?.description ?? formData.sections?.events?.desc ?? ''}
                            onChange={(e) => updateSection('events', 'desc', e.target.value)}
                            placeholder="Deskripsi singkat bagian agenda."
                          />
                        </div>
                        <div className="form-group-soft">
                          <label className="form-label-soft">Teks tautan</label>
                          <input
                            type="text"
                            className="form-input-soft"
                            value={formData.sectionHeaders?.events?.linkText ?? formData.sections?.events?.btnText ?? ''}
                            onChange={(e) => updateSection('events', 'btnText', e.target.value)}
                            placeholder="Contoh: Lihat Semua Agenda"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>


              </div>
            </div>
          )}

          <footer className="admin-section-save">
            <div className="admin-section-save-status" role="status">
              <span className={`admin-section-save-dot${isDirty ? ' unsaved' : ''}`} aria-hidden="true" />
              <span>{isDirty ? 'Ada perubahan Beranda yang belum disimpan' : 'Semua perubahan tersimpan'}</span>
            </div>
            <div className="admin-section-save-actions">
              <button
                type="button"
                className="btn btn-secondary-soft"
                onClick={handleReset}
                disabled={isSaving || !isDirty}
              >
                Batalkan
              </button>
              <button
                type="button"
                className="btn btn-pine"
                onClick={() => handleSave()}
                disabled={!isDirty}
              >
                <Save size={15} aria-hidden="true" />
                <span>{isSaving ? 'Menyimpan...' : 'Simpan perubahan'}</span>
              </button>
            </div>
            {saveFeedback && !saveFeedback.programKey && (
              <p className="admin-section-save-feedback" role={saveFeedback.error ? 'alert' : 'status'}>
                {saveFeedback.message}
              </p>
            )}
          </footer>

          {/* Mobile Collapsible Preview Toggle (Image 14-hp-admin) */}
          <button
            type="button"
            className="admin-mobile-preview-toggle btn-secondary-soft" aria-expanded={showMobilePreview} aria-controls="admin-home-preview"
            onClick={() => setShowMobilePreview((prev) => !prev)}
          >
            <Eye size={16} />
            <span>{showMobilePreview ? 'Sembunyikan pratinjau' : 'Lihat pratinjau tampilan'}</span>
            {showMobilePreview ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </fieldset>

        {/* Right Column: Live Preview Card (Image 01-acuan-admin) */}
        <aside id="admin-home-preview" className={`admin-live-preview-card ${showMobilePreview ? 'mobile-open' : ''}`}>
          <h2>Pratinjau tampilan</h2>
          <p className="admin-preview-helper">Perubahan di sini belum dipublikasikan sampai disimpan.</p>

          {activeSubTab === 'hero' && (
            <div className="admin-preview-surface">
              <span className="admin-preview-kicker">
                {formData.hero?.tag || 'Forum Komunikasi ROHIS Kabupaten Banyumas'}
              </span>
              <h3>
                {[formData.hero?.titleLine1, formData.hero?.titleLine2].filter(Boolean).join(' ') ||
                  'Satu ukhuwah. Banyak langkah kebaikan.'}
              </h3>
              <p>
                {formData.hero?.narrative ||
                  'Ruang bertumbuh bagi pelajar Muslim untuk belajar, berkarya, dan memberi manfaat bersama.'}
              </p>
              <span className="admin-preview-button">
                {formData.hero?.btnPrimaryText || 'Mengenal ROKABA'}
              </span>
              {formData.hero?.photoUrl && (
                <img
                  className="admin-preview-photo"
                  src={
                    formData.hero.photoUrl.includes('1PUOOkf_OLutx7LItdz6_7U7cNRtd1XrB')
                      ? '/documentation/hero.jpg'
                      : parseImageUrl(formData.hero.photoUrl)
                  }
                  alt="Pratinjau foto beranda"
                />
              )}
            </div>
          )}

          {activeSubTab === 'sambutan' && (
            <div className="admin-preview-surface">
              <span className="admin-preview-kicker">Sambutan Pimpinan</span>
              <h3>{formData.sambutan?.titleLine1 || formData.sambutan?.title || 'Sambutan Pimpinan ROHIS'}</h3>
              <p style={{ fontWeight: 700, color: 'var(--pine-dark)', marginBottom: '0.35rem' }}>
                Assalamu’alaikum warahmatullahi wabarakatuh.
              </p>
              <p style={{ marginBottom: '0.5rem' }}>
                {formData.sambutan?.paragraph1 ||
                  'Selamat datang di portal resmi ROHIS Kabupaten Banyumas (ROKABA).'}
              </p>
              <p style={{ marginBottom: '0.65rem' }}>
                {formData.sambutan?.paragraph2 ||
                  'Mari merawat ukhuwah dan mengambil bagian dalam setiap langkah kebaikan.'}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem', marginTop: '0.5rem' }}>
                {[
                  { role: 'Ketua Umum', name: formData.sambutan?.ketuaUmumName },
                  { role: 'Ketua Akhwat', name: formData.sambutan?.ketuaAkhwatName },
                  { role: 'Ketua Ikhwan', name: formData.sambutan?.ketuaIkhwanName },
                ].map((ldr, idx) => (
                  <div
                    key={ldr.role}
                    style={{
                      background: idx === 0 ? 'rgba(20, 64, 43, 0.08)' : '#FFFFFF',
                      border: idx === 0 ? '1.5px solid var(--pine-dark)' : '1px solid var(--border-subtle)',
                      borderRadius: '10px',
                      padding: '0.45rem',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--pine-dark)' }}>{ldr.role}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                      {ldr.name || 'Nama pengurus'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSubTab === 'about' && (
            <div className="admin-preview-surface">
              <span className="admin-preview-kicker">Profil Organisasi</span>
              <h3>{formData.about?.title || 'Tentang ROKABA'}</h3>
              <p style={{ marginBottom: '0.5rem' }}>{formData.about?.lead || 'Wadah kolaborasi ROHIS SMA, SMK, dan MA se-Kabupaten Banyumas.'}</p>
              <p>{formData.about?.paragraph1 || 'Ruang silaturahmi, berbagi inspirasi, dan menguatkan kapasitas pelajar Muslim.'}</p>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
                <span className="badge-soft badge-soft-pine">{formData.about?.point1Title || 'Kolaborasi'}</span>
                <span className="badge-soft badge-soft-pine">{formData.about?.point2Title || 'Kepedulian'}</span>
              </div>
            </div>
          )}

          {activeSubTab === 'programs' && (
            <div className="admin-preview-surface">
              <span className="admin-preview-kicker">5 Divisi Resmi</span>
              <h3>Divisi &amp; Program Kerja</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.5rem' }}>
                {localPrograms.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '10px',
                      padding: '0.5rem 0.65rem',
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--pine-dark)' }}>
                      {p.title || p.name || p.division}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      {p.description}
                    </div>
                    <ul className="admin-program-preview-list">
                      {getProgramDetails(p).filter(item => item.trim()).map((item, index) => (
                        <li key={index}>
                          <CheckCircle2 size={14} aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSubTab === 'stats' && (
            <div className="admin-preview-surface">
              <span className="admin-preview-kicker">Ringkasan Angka</span>
              <h3>Statistik Beranda</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
                {(formData.stats || []).map((st, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '10px',
                      padding: '0.55rem',
                    }}
                  >
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--pine-dark)' }}>
                      {st.value}{st.suffix}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{st.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSubTab === 'closing' && (
            <div className="admin-preview-surface">
              <span className="admin-preview-kicker">Banner Penutup</span>
              <h3>{formData.closing?.headline || 'Ayo bergabung bersama ROKABA'}</h3>
              <p>{formData.closing?.lead || 'Menjadi bagian dari gerakan kebaikan pelajar Muslim di Banyumas.'}</p>
              <span className="admin-preview-button">
                {formData.closing?.btnPrimaryText || 'Gabung Sekarang'}
              </span>
            </div>
          )}

          {activeSubTab === 'sections' && (
            <div className="admin-preview-surface">
              <span className="admin-preview-kicker">Header Bagian</span>
              <h3>Judul Seksi Beranda</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.4rem' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {formData.sections?.events?.tag || 'Jadwal Terdekat'}
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                    {formData.sectionHeaders?.events?.title ?? formData.sections?.events?.title ?? 'Agenda & kegiatan bersama'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

    </div>
  );
}
