import { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  Plus,
  Edit3,
  Trash2,
  Save,
  X,
  Search,
  Shield,
  GraduationCap,
  User,
  CheckCircle2,
  Upload,
} from 'lucide-react';
import ImageUploadField from '../components/ImageUploadField';
import MemberImportModal from '../components/MemberImportModal';
import {
  DEFAULT_PERIOD,
  MAX_RETENTION_YEARS,
  getPeriodKeys,
  getPeriodSnapshot,
  pruneOldPeriods,
} from '../utils/memberImport';
import { getDirectImageUrl } from '../utils/media';
import './TeamManager.css';

function MemberAvatar({ member }) {
  const photo = getDirectImageUrl(member.photo);
  const [failedPhoto, setFailedPhoto] = useState(null);
  const initials = (member.name || '').trim().split(/\s+/).slice(0, 2)
    .map(word => Array.from(word)[0] || '').join('').toUpperCase();

  return (
    <span className="admin-team-avatar" aria-hidden="true">
      {photo && photo !== failedPhoto ? (
        <img src={photo} alt="" loading="lazy" onError={() => setFailedPhoto(photo)} />
      ) : initials || <User size={18} />}
    </span>
  );
}

function EditMemberButton({ member, onEdit }) {
  return (
    <button type="button" className="btn-secondary-soft admin-team-edit"
      onClick={() => onEdit(member)} aria-label={`Edit ${member.name}`}>
      <Edit3 size={14} aria-hidden="true" /> Edit
    </button>
  );
}

export default function TeamManager() {
  const { team, settings, updateData, addAuditLog } = useData();
  const { user } = useAuth();

  const currentPeriod = settings?.period || team?.activePeriod || DEFAULT_PERIOD;
  const periodKeys = useMemo(() => getPeriodKeys(team, currentPeriod), [team, currentPeriod]);

  const [filterGroup, setFilterGroup] = useState('Semua');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const [targetGroup, setTargetGroup] = useState('bph'); // 'bph' or division shortName/id
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    school: '',
    instagram: '',
    photo: '',
  });

  const bphList = useMemo(() => team?.bph || [], [team]);
  const divisionsList = useMemo(() => team?.divisions || [], [team]);

  // Flatten all members for unified table view matching Image 03 panel 2
  const allMembers = useMemo(() => {
    const list = [];
    bphList.forEach((m) =>
      list.push({ ...m, groupKey: 'bph', groupName: 'BPH' })
    );
    divisionsList.forEach((div) => {
      (div.members || []).forEach((m) => {
        list.push({
          ...m,
          groupKey: div.shortName || div.id,
          groupName: div.name || div.title,
        });
      });
    });
    return list;
  }, [bphList, divisionsList]);

  // Filtered members
  const filteredMembers = useMemo(() => {
    let list = allMembers;
    if (filterGroup !== 'Semua') {
      list = list.filter((m) => {
        if (filterGroup === 'bph') return m.groupKey === 'bph';
        return m.groupKey.toLowerCase() === filterGroup.toLowerCase();
      });
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (m) =>
          (m.name || '').toLowerCase().includes(q) ||
          (m.role || '').toLowerCase().includes(q) ||
          (m.school || '').toLowerCase().includes(q) ||
          (m.groupName || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [allMembers, filterGroup, search]);

  const handleOpenAdd = () => {
    setEditingMember(null);
    setTargetGroup('bph');
    setFormData({
      name: '',
      role: 'Ketua Umum',
      school: '',
      instagram: '',
      photo: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (member) => {
    setEditingMember(member);
    setTargetGroup(member.groupKey || 'bph');
    setFormData({
      name: member.name || '',
      role: member.role || '',
      school: member.school || '',
      instagram: member.instagram || '',
      photo: member.photo || '',
    });
    setModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteConfirmItem) return;
    const member = deleteConfirmItem;

    try {
      let updatedTeam;
      if (member.groupKey === 'bph') {
        updatedTeam = {
          ...team,
          bph: (team.bph || []).filter((m) => m.id !== member.id),
        };
      } else {
        updatedTeam = {
          ...team,
          divisions: (team.divisions || []).map((div) => {
            if (
              div.shortName?.toLowerCase() === member.groupKey?.toLowerCase() ||
              div.id === member.groupKey
            ) {
              return {
                ...div,
                members: (div.members || []).filter((m) => m.id !== member.id),
              };
            }
            return div;
          }),
        };
      }

      await updateData('team', updatedTeam);
      if (addAuditLog && user) {
        await addAuditLog(
          user.id,
          user.username,
          'DELETE',
          'team',
          `Deleted member: ${member.name} (${member.role})`
        );
      }
    } catch (err) {
      console.error('Delete member failed:', err);
    } finally {
      setDeleteConfirmItem(null);
      setModalOpen(false);
    }
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Nama pengurus wajib diisi!');
      return;
    }

    const payload = {
      id: editingMember ? editingMember.id : `tm-${Date.now()}`,
      name: formData.name.trim(),
      role: formData.role.trim() || 'Pengurus',
      school: formData.school.trim() || 'ROHIS Banyumas',
      instagram: formData.instagram.trim(),
      photo: formData.photo.trim(),
    };

    try {
      let updatedTeam;

      if (editingMember) {
        // Edit existing
        if (targetGroup === 'bph') {
          // If was bph, update in bph
          const existsInBph = (team.bph || []).some((m) => m.id === editingMember.id);
          if (existsInBph) {
            updatedTeam = {
              ...team,
              bph: (team.bph || []).map((m) => (m.id === editingMember.id ? payload : m)),
            };
          } else {
            // Moved to bph: remove from divisions and add to bph
            updatedTeam = {
              ...team,
              bph: [...(team.bph || []), payload],
              divisions: (team.divisions || []).map((div) => ({
                ...div,
                members: (div.members || []).filter((m) => m.id !== editingMember.id),
              })),
            };
          }
        } else {
          // Target is division
          const existsInDiv = (team.divisions || []).some((d) =>
            (d.members || []).some((m) => m.id === editingMember.id)
          );
          updatedTeam = {
            ...team,
            bph: (team.bph || []).filter((m) => m.id !== editingMember.id),
            divisions: (team.divisions || []).map((div) => {
              const isTarget =
                div.shortName?.toLowerCase() === targetGroup.toLowerCase() ||
                div.id === targetGroup;
              const cleanMembers = (div.members || []).filter((m) => m.id !== editingMember.id);
              if (isTarget) {
                return { ...div, members: [...cleanMembers, payload] };
              }
              return { ...div, members: cleanMembers };
            }),
          };
        }
      } else {
        // Add new
        if (targetGroup === 'bph') {
          updatedTeam = {
            ...team,
            bph: [...(team.bph || []), payload],
          };
        } else {
          updatedTeam = {
            ...team,
            divisions: (team.divisions || []).map((div) => {
              const isTarget =
                div.shortName?.toLowerCase() === targetGroup.toLowerCase() ||
                div.id === targetGroup;
              if (isTarget) {
                return { ...div, members: [...(div.members || []), payload] };
              }
              return div;
            }),
          };
        }
      }

      await updateData('team', updatedTeam);
      if (addAuditLog && user) {
        await addAuditLog(
          user.id,
          user.username,
          editingMember ? 'UPDATE' : 'CREATE',
          'team',
          `${editingMember ? 'Updated' : 'Added'} member: ${payload.name} (${payload.role})`
        );
      }
      setModalOpen(false);
    } catch (err) {
      console.error('Save member failed:', err);
      alert('Gagal menyimpan pengurus: ' + err.message);
    }
  };

  const handleSwitchPeriod = async (nextPeriod) => {
    if (!nextPeriod || nextPeriod === currentPeriod) return;
    const prevSnapshot = {
      bph: Array.isArray(team?.bph) ? team.bph : [],
      divisions: Array.isArray(team?.divisions) ? team.divisions : [],
    };
    const nextSnapshot = getPeriodSnapshot(team, nextPeriod, currentPeriod);
    const assembled = {
      ...team,
      activePeriod: nextPeriod,
      bph: nextSnapshot.bph,
      divisions: nextSnapshot.divisions,
      periods: {
        ...(team?.periods || {}),
        [currentPeriod]: prevSnapshot,
        [nextPeriod]: nextSnapshot,
      },
    };
    const { nextTeam, removedPeriods } = pruneOldPeriods(assembled, nextPeriod, MAX_RETENTION_YEARS);
    await updateData('team', nextTeam);
    await updateData('settings', { ...(settings || {}), period: nextPeriod });
    const prunedNote = removedPeriods.length
      ? ` (arsip lama dihapus: ${removedPeriods.join(', ')})`
      : '';
    setToast(`Periode aktif beralih ke ${nextPeriod}${prunedNote}`);
    setTimeout(() => setToast(null), 4500);
  };

  const handleConfirmImport = async ({
    updatedTeam,
    importedCount,
    targetPeriod,
    mode,
    syncPeriodSetting,
  }) => {
    const { nextTeam, removedPeriods } = pruneOldPeriods(
      updatedTeam,
      updatedTeam?.activePeriod || targetPeriod,
      MAX_RETENTION_YEARS
    );
    await updateData('team', nextTeam);
    if (syncPeriodSetting) {
      await updateData('settings', { ...(settings || {}), period: targetPeriod });
    }
    if (addAuditLog && user) {
      const prunedLog = removedPeriods.length ? ` | auto-pruned: ${removedPeriods.join(', ')}` : '';
      addAuditLog(
        user.id,
        user.username,
        'IMPORT',
        'team',
        `Imported ${importedCount} members into period ${targetPeriod} (${mode})${prunedLog}`
      ).catch(() => {});
    }
    const prunedNote = removedPeriods.length
      ? ` • Arsip > ${MAX_RETENTION_YEARS} periode dihapus: ${removedPeriods.join(', ')}`
      : '';
    setToast(
      `Berhasil mengimpor ${importedCount} pengurus ke Periode ${targetPeriod}${syncPeriodSetting ? ' (periode aktif diperbarui)' : ''}${prunedNote}.`
    );
    setTimeout(() => setToast(null), 5000);
  };

  return (
    <div style={{ maxWidth: 1160, margin: '0 auto', paddingBottom: '3.5rem' }}>
      {/* Header Bar matching Image 03 panel 2 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.35rem, 3vw, 1.75rem)', fontWeight: 800, color: 'var(--pine-dark)', margin: 0 }}>
            Pengurus
          </h1>
          <p className="text-secondary" style={{ fontSize: '0.88rem', marginTop: '0.2rem' }}>
            Kelola struktur kepengurusan ROHIS Kabupaten Banyumas (ROKABA) • Periode {currentPeriod}.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setImportModalOpen(true)} className="btn btn-secondary-soft">
            <Upload size={15} /> Impor Excel / PDF
          </button>
          <button type="button" onClick={handleOpenAdd} className="btn btn-pine">
            <Plus size={16} /> Tambah pengurus
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          style={{
            marginBottom: '1rem',
            padding: '0.75rem 1rem',
            borderRadius: '14px',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            color: '#065f46',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      <section className="admin-team-directory" aria-label="Daftar pengurus">
        <div className="admin-team-toolbar">
          <div className="admin-team-filters">
            <label className="admin-team-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                className="form-input-soft"
                placeholder="Cari nama, jabatan, atau sekolah"
                aria-label="Cari pengurus"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <select
              className="form-select-soft"
              aria-label="Filter divisi pengurus"
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
            >
              <option value="Semua">Semua divisi</option>
              <option value="bph">Badan Pengurus Harian (BPH)</option>
              {divisionsList.map((div) => (
                <option key={div.id || div.shortName} value={div.shortName || div.id}>
                  {div.name || div.title}
                </option>
              ))}
            </select>
            {periodKeys.length > 1 && (
              <select
                className="form-select-soft"
                aria-label="Pilih periode aktif"
                value={currentPeriod}
                onChange={(e) => handleSwitchPeriod(e.target.value)}
              >
                {periodKeys.map((pKey) => (
                  <option key={pKey} value={pKey}>
                    Periode {pKey}
                  </option>
                ))}
              </select>
            )}
          </div>
          <p className="admin-team-count" role="status">
            <strong>{filteredMembers.length}</strong>{filteredMembers.length !== allMembers.length && ` dari ${allMembers.length}`} pengurus
          </p>
        </div>

        {filteredMembers.length === 0 ? (
          <p className="admin-team-empty">Tidak ada pengurus yang cocok.</p>
        ) : (
          <>
            <div className="admin-desktop-table admin-team-table-wrap">
              <table className="admin-soft-table admin-team-table">
                <thead>
                  <tr>
                    <th scope="col">Nama pengurus</th>
                    <th scope="col">Jabatan / Divisi</th>
                    <th scope="col">Asal sekolah</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="admin-team-identity">
                          <MemberAvatar member={member} />
                          <strong>{member.name}</strong>
                        </div>
                      </td>
                      <td>
                        <span>{member.role || 'Pengurus'}</span>
                        <small>{member.groupName}</small>
                      </td>
                      <td className="admin-team-school">{member.school || 'ROHIS Banyumas'}</td>
                      <td><EditMemberButton member={member} onEdit={handleOpenEdit} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="admin-mobile-cards admin-team-cards">
              {filteredMembers.map((member) => (
                <li key={member.id} className="admin-team-member">
                  <MemberAvatar member={member} />
                  <div className="admin-team-details">
                    <strong>{member.name}</strong>
                    <span>{member.role || 'Pengurus'}</span>
                    <small>{member.school || 'ROHIS Banyumas'}</small>
                  </div>
                  <EditMemberButton member={member} onEdit={handleOpenEdit} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          RESPONSIVE MODAL: EDIT / TAMBAH PENGURUS
          ═══════════════════════════════════════════════════════════════ */}
      {modalOpen && (
        <div className="modal-backdrop-responsive" onClick={() => setModalOpen(false)}>
          <div
            className="modal-card-responsive"
            style={{ maxWidth: 720 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header-responsive">
              <div className="admin-modal-heading">
                <span className="admin-modal-icon" aria-hidden="true">
                  <Users size={18} />
                </span>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--pine-dark)', margin: 0 }}>
                    {editingMember ? 'Edit Data Pengurus' : 'Tambah Pengurus Baru'}
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
                    Struktur kepengurusan resmi ROKABA
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup dialog"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleSaveMember}>
              <div className="modal-body-responsive">
                <div className="form-grid-2-soft">
                  <div className="form-group-soft">
                    <label className="form-label-soft">Nama lengkap pengurus *</label>
                    <input
                      type="text"
                      className="form-input-soft"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Contoh: Muhammad Rayyan"
                      required
                    />
                  </div>

                  <div className="form-group-soft">
                    <label className="form-label-soft">Grup / Divisi *</label>
                    <select
                      className="form-select-soft"
                      value={targetGroup}
                      onChange={(e) => setTargetGroup(e.target.value)}
                    >
                      <option value="bph">Badan Pengurus Harian (BPH)</option>
                      {divisionsList.map((div) => (
                        <option key={div.id || div.shortName} value={div.shortName || div.id}>
                          {div.name || div.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-grid-2-soft">
                  <div className="form-group-soft">
                    <label className="form-label-soft">Jabatan / Amanah *</label>
                    <input
                      type="text"
                      className="form-input-soft"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      placeholder="Contoh: Ketua Umum / Kadiv SDM"
                      required
                    />
                  </div>

                  <div className="form-group-soft">
                    <label className="form-label-soft">Asal Sekolah</label>
                    <input
                      type="text"
                      className="form-input-soft"
                      value={formData.school}
                      onChange={(e) => setFormData({ ...formData, school: e.target.value })}
                      placeholder="Contoh: SMAN 1 Purwokerto"
                    />
                  </div>
                </div>

                <div className="form-group-soft">
                  <label className="form-label-soft">Akun Instagram (Opsional)</label>
                  <input
                    type="text"
                    className="form-input-soft"
                    value={formData.instagram}
                    onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                    placeholder="Contoh: @nama_kader"
                  />
                </div>

                {/* Foto Pengurus */}
                <div style={{ marginTop: '0.5rem' }}>
                  <ImageUploadField
                    label="Foto Resmi Pengurus" cropRatio="11:10"
                    value={formData.photo}
                    onChange={(val) => setFormData({ ...formData, photo: val })}
                    placeholder="Upload foto profil atau tempel Google Drive..."
                    tip="Gunakan foto formal/semi-formal berbusana muslim rapi."
                  />
                </div>
              </div>

              {/* Modal Sticky Footer */}
              <div className="modal-footer-responsive">
                <div className="modal-footer-secondary">
                  {editingMember && (
                    <button
                      type="button"
                      className="btn btn-secondary-soft"
                      style={{ color: '#EF4444' }}
                      onClick={() => setDeleteConfirmItem(editingMember)}
                    >
                      <Trash2 size={15} /> Hapus pengurus
                    </button>
                  )}
                </div>

                <div className="modal-footer-actions">
                  <button
                    type="button"
                    className="btn btn-secondary-soft"
                    onClick={() => setModalOpen(false)}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn btn-pine"
                  >
                    <Save size={15} />
                    <span>{editingMember ? 'Simpan perubahan' : 'Tambah pengurus'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          DELETE CONFIRMATION DIALOG (Image 07)
          ═══════════════════════════════════════════════════════════════ */}
      {deleteConfirmItem && (
        <div className="modal-backdrop-responsive" style={{ zIndex: 10000 }} onClick={() => setDeleteConfirmItem(null)}>
          <div
            className="modal-card-responsive modal-confirmation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header-responsive">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--pine-dark)', margin: 0 }}>
                Hapus pengurus?
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Tutup dialog"
                onClick={() => setDeleteConfirmItem(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="modal-body-responsive modal-confirmation-body">
              <div style={{
                width: 44,
                height: 44,
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(239, 68, 68, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#EF4444',
                flexShrink: 0,
              }}>
                <Trash2 size={22} />
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.92rem', color: 'var(--pine-dark)' }}>
                  {deleteConfirmItem.name}
                </strong>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {deleteConfirmItem.role} • {deleteConfirmItem.school || 'ROHIS Banyumas'}
                  <br />
                  Data pengurus ini akan dihapus dari kepengurusan.
                </p>
              </div>
            </div>

            <div className="modal-footer-responsive">
              <button
                type="button"
                className="btn btn-secondary-soft"
                onClick={() => setDeleteConfirmItem(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn btn-danger-soft"
                onClick={confirmDelete}
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
      <MemberImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        team={team}
        currentPeriod={currentPeriod}
        onConfirmImport={handleConfirmImport}
      />
    </div>
  );
}
