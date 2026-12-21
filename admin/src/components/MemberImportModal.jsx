import { useState, useRef, useMemo } from 'react';
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  FileText,
  Trash2,
  Plus,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import {
  DEFAULT_PERIOD,
  DIVISION_OPTIONS,
  countTeamMembers,
  downloadExcelTemplate,
  downloadPdfTemplate,
  getPeriodKeys,
  getPeriodSnapshot,
  parseMemberImportFile,
  buildUpdatedTeamForImport,
} from '../utils/memberImport';
import './MemberImportModal.css';

export default function MemberImportModal({
  open,
  onClose,
  team,
  currentPeriod,
  onConfirmImport,
}) {
  const fileInputRef = useRef(null);
  const activePeriod = currentPeriod || team?.activePeriod || DEFAULT_PERIOD;

  const [targetPeriod, setTargetPeriod] = useState(activePeriod);
  const [newPeriodInput, setNewPeriodInput] = useState('');
  const [showAddPeriod, setShowAddPeriod] = useState(false);
  const [mode, setMode] = useState('append'); // 'append' | 'replace'
  const [activateOnImport, setActivateOnImport] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fileInfo, setFileInfo] = useState(null);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');

  const periodKeys = useMemo(() => {
    const keys = getPeriodKeys(team, activePeriod);
    if (targetPeriod && !keys.includes(targetPeriod)) {
      keys.push(targetPeriod);
      keys.sort();
    }
    return keys;
  }, [team, activePeriod, targetPeriod]);

  if (!open) return null;

  const handleResetAndClose = () => {
    if (isSaving) return;
    setRows([]);
    setFileInfo(null);
    setError('');
    setShowAddPeriod(false);
    setNewPeriodInput('');
    onClose();
  };

  const handleFileSelected = async (file) => {
    if (!file) return;
    setError('');
    setIsParsing(true);
    try {
      const { format, rows: extracted } = await parseMemberImportFile(file);
      setFileInfo({ name: file.name, format });
      if (!extracted.length) {
        setRows([]);
        setError(
          format === 'PDF'
            ? 'Tidak ada data pengurus yang terbaca dari PDF ini. Pastikan PDF berisi teks (bukan hasil scan gambar), atau gunakan tombol Unduh Contoh PDF sebagai patokan.'
            : 'Tidak ada baris data yang terbaca. Pastikan ada kolom Nama, Jabatan, Divisi, Asal Sekolah, dan Instagram.'
        );
      } else {
        setRows(extracted);
      }
    } catch (err) {
      setRows([]);
      setFileInfo(null);
      setError(err?.message || 'Gagal membaca file. Coba periksa kembali formatnya.');
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddPeriod = () => {
    const cleaned = newPeriodInput.trim().replace(/[^\d/\-\s]/g, '');
    if (!cleaned) return;
    setTargetPeriod(cleaned);
    setShowAddPeriod(false);
    setNewPeriodInput('');
  };

  const handleRowChange = (tempId, field, value) => {
    setRows((prev) =>
      prev.map((r) => (r.tempId === tempId ? { ...r, [field]: value } : r))
    );
  };

  const handleRemoveRow = (tempId) => {
    setRows((prev) => prev.filter((r) => r.tempId !== tempId));
  };

  const handleAddEmptyRow = () => {
    setRows((prev) => [
      ...prev,
      {
        tempId: `manual-${Date.now()}`,
        name: '',
        role: 'Anggota',
        divisionKey: 'bph',
        school: '',
        instagram: '',
      },
    ]);
  };

  const validRows = rows.filter((r) => r.name.trim() !== '');
  const periodChanged = targetPeriod !== activePeriod;

  const handleSubmit = async () => {
    if (validRows.length === 0 || isSaving) return;
    setIsSaving(true);
    setError('');
    try {
      const shouldActivate = !periodChanged || activateOnImport;
      const updatedTeam = buildUpdatedTeamForImport({
        team,
        importedRows: validRows,
        targetPeriod,
        mode,
        currentPeriod: activePeriod,
        activatePeriod: shouldActivate,
      });

      await onConfirmImport({
        updatedTeam,
        importedCount: validRows.length,
        targetPeriod,
        mode,
        syncPeriodSetting: periodChanged && activateOnImport,
      });
      handleResetAndClose();
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan data hasil impor.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-backdrop-responsive" onClick={handleResetAndClose}>
      <div
        className="modal-card-responsive"
        style={{ maxWidth: 880 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="modal-header-responsive">
          <div>
            <h3>Ekstrak &amp; Impor Anggota (Excel / PDF)</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
              Upload daftar pengurus format .xlsx / .xls / .csv / .pdf untuk mengisi data otomatis sekaligus.
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={handleResetAndClose}
            aria-label="Tutup dialog impor"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="modal-body-responsive">
          <div className="member-import-top-grid">
            {/* Upload Dropzone */}
            <div
              className={`member-import-dropzone ${isDragging ? 'is-dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFileSelected(e.dataTransfer.files?.[0]);
              }}
            >
              <div className="member-import-dropzone-row">
                <div className="member-import-dropzone-info">
                  <span className="member-import-icon-badge" aria-hidden="true">
                    {isParsing ? <Loader2 size={21} className="animate-spin" /> : <Upload size={21} />}
                  </span>
                  <div>
                    <strong>
                      {fileInfo
                        ? `${fileInfo.name} (${fileInfo.format})`
                        : 'Pilih file Excel (.xlsx, .csv) atau PDF (.pdf)'}
                    </strong>
                    <span>Nama, jabatan, divisi, asal sekolah &amp; Instagram diekstrak otomatis.</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-pine"
                  disabled={isParsing}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={15} />
                  <span>{isParsing ? 'Membaca...' : 'Pilih File'}</span>
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.pdf"
                style={{ display: 'none' }}
                onChange={(e) => handleFileSelected(e.target.files?.[0])}
              />
            </div>

            {/* Template Box */}
            <div className="member-import-template-box">
              <div>
                <strong>Butuh format patokan?</strong>
                <p>Unduh template Excel atau contoh PDF agar terbaca 100% akurat.</p>
              </div>
              <div className="member-import-template-actions">
                <button
                  type="button"
                  className="btn-secondary-soft"
                  onClick={() => downloadExcelTemplate(targetPeriod)}
                >
                  <FileSpreadsheet size={15} />
                  <span>Unduh Template Excel</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary-soft"
                  onClick={() => downloadPdfTemplate(targetPeriod)}
                >
                  <FileText size={15} />
                  <span>Unduh Contoh PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Period & Import Mode Controls */}
          <div className="member-import-controls">
            <div>
              <label className="form-label-soft" htmlFor="import-period-select">
                Masukkan ke Periode
              </label>
              {showAddPeriod ? (
                <div className="member-import-period-row">
                  <input
                    type="text"
                    className="form-input-soft"
                    placeholder="Contoh: 2026/2027"
                    value={newPeriodInput}
                    onChange={(e) => setNewPeriodInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddPeriod();
                      }
                    }}
                  />
                  <button type="button" className="btn-pine" onClick={handleAddPeriod}>
                    OK
                  </button>
                  <button
                    type="button"
                    className="btn-secondary-soft"
                    onClick={() => setShowAddPeriod(false)}
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <div className="member-import-period-row">
                  <select
                    id="import-period-select"
                    className="form-select-soft"
                    value={targetPeriod}
                    onChange={(e) => setTargetPeriod(e.target.value)}
                  >
                    {periodKeys.map((pKey) => {
                      const count = countTeamMembers(getPeriodSnapshot(team, pKey, activePeriod));
                      return (
                        <option key={pKey} value={pKey}>
                          Periode {pKey} ({count} anggota)
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    className="btn-secondary-soft"
                    onClick={() => setShowAddPeriod(true)}
                    title="Tambah tahun periode baru"
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    <Plus size={14} /> Periode
                  </button>
                </div>
              )}
            </div>

            <div>
              <span className="form-label-soft">Mode Pengisian Data</span>
              <div className="member-import-mode-group" role="group" aria-label="Mode pengisian data">
                <button
                  type="button"
                  className={`member-import-mode-btn ${mode === 'append' ? 'active' : ''}`}
                  aria-pressed={mode === 'append'}
                  onClick={() => setMode('append')}
                >
                  Tambahkan ke Periode
                </button>
                <button
                  type="button"
                  className={`member-import-mode-btn ${mode === 'replace' ? 'active' : ''}`}
                  aria-pressed={mode === 'replace'}
                  onClick={() => setMode('replace')}
                >
                  Ganti Semua di Periode
                </button>
              </div>
            </div>

            {periodChanged && (
              <label className="member-import-sync-check">
                <input
                  type="checkbox"
                  checked={activateOnImport}
                  onChange={(e) => setActivateOnImport(e.target.checked)}
                />
                <span>
                  Otomatis ganti periode aktif di Web Publik (Sambutan &amp; Footer) dari{' '}
                  <strong>{activePeriod}</strong> ke <strong>{targetPeriod}</strong>. Periode lama
                  tetap tersimpan sebagai arsip.
                </span>
              </label>
            )}
          </div>

          {error && (
            <div className="member-import-alert error" role="alert">
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          {!error && fileInfo && rows.length > 0 && (
            <div className="member-import-alert success" role="status">
              <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                Berhasil mengekstrak <strong>{rows.length} baris</strong> dari{' '}
                <strong>{fileInfo.name}</strong>. Periksa atau edit sebelum mengimpor.
              </span>
            </div>
          )}

          {/* Editable Preview Table */}
          {rows.length > 0 && (
            <>
              <div className="member-import-preview-head">
                <h4>Pratinjau Data Hasil Ekstrak ({validRows.length} siap impor)</h4>
                <button type="button" className="btn-secondary-soft" onClick={handleAddEmptyRow}>
                  <Plus size={14} /> Tambah baris
                </button>
              </div>

              <div className="member-import-preview-wrap">
                <table className="member-import-preview-table">
                  <thead>
                    <tr>
                      <th style={{ width: '24%' }}>Nama</th>
                      <th style={{ width: '20%' }}>Jabatan</th>
                      <th style={{ width: '16%' }}>Divisi</th>
                      <th style={{ width: '22%' }}>Asal Sekolah</th>
                      <th style={{ width: '13%' }}>Instagram</th>
                      <th style={{ width: '5%' }} aria-label="Aksi"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.tempId}>
                        <td>
                          <input
                            type="text"
                            value={row.name}
                            placeholder="Nama lengkap"
                            onChange={(e) => handleRowChange(row.tempId, 'name', e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            value={row.role}
                            placeholder="Jabatan"
                            onChange={(e) => handleRowChange(row.tempId, 'role', e.target.value)}
                          />
                        </td>
                        <td>
                          <select
                            value={row.divisionKey}
                            onChange={(e) =>
                              handleRowChange(row.tempId, 'divisionKey', e.target.value)
                            }
                          >
                            {DIVISION_OPTIONS.map((opt) => (
                              <option key={opt.key} value={opt.key}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="text"
                            value={row.school}
                            placeholder="Asal sekolah"
                            onChange={(e) => handleRowChange(row.tempId, 'school', e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            value={row.instagram}
                            placeholder="@akun"
                            onChange={(e) =>
                              handleRowChange(row.tempId, 'instagram', e.target.value)
                            }
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="member-import-row-del"
                            aria-label={`Hapus ${row.name || 'baris'}`}
                            onClick={() => handleRemoveRow(row.tempId)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="modal-footer-responsive">
          <div className="modal-footer-secondary" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Data bisa diedit dulu di tabel sebelum disimpan ke Cloud &amp; Web Publik.
          </div>
          <div className="modal-footer-actions">
            <button type="button" className="btn-secondary-soft" onClick={handleResetAndClose} disabled={isSaving}>
              Batal
            </button>
            <button
              type="button"
              className="btn-pine"
              disabled={validRows.length === 0 || isSaving}
              onClick={handleSubmit}
            >
              <Download size={15} />
              <span>{isSaving ? 'Menyimpan...' : `Impor ${validRows.length} Anggota`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
