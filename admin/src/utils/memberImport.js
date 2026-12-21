import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { MAX_RETENTION_YEARS, pruneOldPeriods } from './retention';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const DEFAULT_PERIOD = '2025/2026';
export { MAX_RETENTION_YEARS, pruneOldPeriods };

export const DIVISION_OPTIONS = [
  { key: 'bph', label: 'BPH', fullName: 'Badan Pengurus Harian (BPH)' },
  { key: 'sdm', label: 'SDM', fullName: 'Divisi SDM (Sumber Daya Manusia)' },
  { key: 'dakwah', label: 'Dakwah', fullName: 'Divisi Dakwah' },
  { key: 'humas', label: 'HUMAS', fullName: 'Divisi HUMAS (Hubungan Masyarakat)' },
  { key: 'jurnalistik', label: 'Jurnalistik', fullName: 'Divisi Jurnalistik' },
  { key: 'danus', label: 'DANUS', fullName: 'Divisi DANUS (Dana Usaha)' },
];

const HEADER_ALIASES = {
  name: ['nama', 'nama lengkap', 'nama pengurus', 'nama anggota', 'name', 'full name'],
  role: ['jabatan', 'amanah', 'posisi', 'role', 'position', 'status jabatan'],
  division: ['divisi', 'bidang', 'departemen', 'grup', 'division', 'department', 'seksi'],
  school: ['asal sekolah', 'sekolah', 'instansi', 'madrasah', 'school'],
  instagram: ['instagram', 'ig', 'akun instagram', 'username ig', 'sosmed'],
};

function cleanCell(val) {
  return String(val ?? '').replace(/\s+/g, ' ').trim();
}

function normalizeHeader(val) {
  return cleanCell(val).toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
}

export function normalizeInstagram(raw) {
  const value = cleanCell(raw);
  if (!value || value === '-') return '';
  const match = value.match(/(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)/i);
  const handle = match ? match[1] : value.replace(/^@+/, '');
  return handle.replace(/\s+/g, '');
}

export function normalizeDivisionKey(raw = '', role = '') {
  const text = `${cleanCell(raw)} ${cleanCell(role)}`.toLowerCase();
  if (!text.trim()) return 'bph';
  const divOnly = cleanCell(raw).toLowerCase();

  const matchGroup = (s) => {
    if (/\b(bph|pengurus harian|inti|ketua umum|ketua ikhwan|ketua akhwat|sekretaris|bendahara|kesekretariatan)\b/.test(s)) return 'bph';
    if (/\b(sdm|sumber daya|kaderisasi|kader)\b/.test(s)) return 'sdm';
    if (/\b(dakwah|syiar|ruhiyah|kajian)\b/.test(s)) return 'dakwah';
    if (/\b(humas|hubungan masyarakat|relasi)\b/.test(s)) return 'humas';
    if (/\b(jurnalistik|jurnal|media|dokumentasi|publikasi|design|desain)\b/.test(s)) return 'jurnalistik';
    if (/\b(danus|dana usaha|wirausaha|kewirausahaan)\b/.test(s)) return 'danus';
    return null;
  };

  return matchGroup(divOnly) || matchGroup(text) || 'bph';
}

export function getDivisionLabel(key) {
  return DIVISION_OPTIONS.find((d) => d.key === key)?.label || 'BPH';
}

export function normalizeRow(rawRow = {}, fallbackDivision = 'bph', idx = 0) {
  const name = cleanCell(rawRow.name);
  if (!name) return null;
  const role = cleanCell(rawRow.role) || 'Anggota';
  const divisionKey = normalizeDivisionKey(rawRow.division, role) || fallbackDivision;
  const school = cleanCell(rawRow.school);
  const instagram = normalizeInstagram(rawRow.instagram);

  return {
    tempId: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    role,
    divisionKey,
    school,
    instagram,
  };
}

function detectColumnMap(headers = []) {
  const map = {};
  headers.forEach((h, idx) => {
    const norm = normalizeHeader(h);
    if (!norm) return;
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (map[field] !== undefined) continue;
      if (aliases.some((alias) => norm === alias || norm.includes(alias))) {
        map[field] = idx;
      }
    }
  });
  return map;
}

function isHeaderRow(cells = []) {
  const map = detectColumnMap(cells);
  return map.name !== undefined && Object.keys(map).length >= 2;
}

function parseRowsFromMatrix(matrix = []) {
  const nonEmpty = matrix.filter((row) => Array.isArray(row) && row.some((c) => cleanCell(c)));
  if (nonEmpty.length === 0) return [];

  let headerIdx = -1;
  let colMap = {};
  for (let i = 0; i < Math.min(nonEmpty.length, 15); i++) {
    const candidate = detectColumnMap(nonEmpty[i]);
    if (candidate.name !== undefined && Object.keys(candidate).length >= 2) {
      headerIdx = i;
      colMap = candidate;
      break;
    }
  }

  // Fallback column order if header row wasn't recognized
  if (headerIdx === -1) {
    colMap = { name: 0, role: 1, division: 2, school: 3, instagram: 4 };
    headerIdx = -1;
  }

  const results = [];
  for (let i = headerIdx + 1; i < nonEmpty.length; i++) {
    const row = nonEmpty[i];
    const nameVal = cleanCell(row[colMap.name]);
    if (!nameVal) continue;
    // Skip accidental repeated headers or numbering-only rows
    if (/^(no\.?|nomor|#)$/i.test(nameVal) || /^\d+$/.test(nameVal)) {
      if (colMap.name === 0 && cleanCell(row[1])) {
        const shifted = normalizeRow(
          {
            name: row[1],
            role: row[2],
            division: row[3],
            school: row[4],
            instagram: row[5],
          },
          'bph',
          i
        );
        if (shifted) results.push(shifted);
      }
      continue;
    }

    const parsed = normalizeRow(
      {
        name: nameVal,
        role: colMap.role !== undefined ? row[colMap.role] : '',
        division: colMap.division !== undefined ? row[colMap.division] : '',
        school: colMap.school !== undefined ? row[colMap.school] : '',
        instagram: colMap.instagram !== undefined ? row[colMap.instagram] : '',
      },
      'bph',
      i
    );
    if (parsed) results.push(parsed);
  }
  return results;
}

export async function parseSpreadsheetFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', blankrows: false });
  return parseRowsFromMatrix(matrix);
}

function splitPdfLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return [];
  if (trimmed.includes('|')) {
    return trimmed.split('|').map(cleanCell).filter(Boolean);
  }
  if (trimmed.includes('\t')) {
    return trimmed.split('\t').map(cleanCell).filter(Boolean);
  }
  if (trimmed.includes(';')) {
    return trimmed.split(';').map(cleanCell).filter(Boolean);
  }
  return trimmed.split(/\s{2,}/).map(cleanCell).filter(Boolean);
}

function groupPdfItemsIntoLines(items = []) {
  const lines = [];
  const sorted = [...items]
    .filter((it) => it && typeof it.str === 'string' && it.str.trim() !== '')
    .sort((a, b) => {
      const yDiff = (b.transform?.[5] ?? 0) - (a.transform?.[5] ?? 0);
      if (Math.abs(yDiff) > 4) return yDiff;
      return (a.transform?.[4] ?? 0) - (b.transform?.[4] ?? 0);
    });

  for (const item of sorted) {
    const y = item.transform?.[5] ?? 0;
    const x = item.transform?.[4] ?? 0;
    const existing = lines.find((l) => Math.abs(l.y - y) <= 4);
    if (existing) {
      existing.items.push({ x, str: item.str, width: item.width || 0 });
    } else {
      lines.push({ y, items: [{ x, str: item.str, width: item.width || 0 }] });
    }
  }

  return lines.map((line) => {
    const ordered = line.items.sort((a, b) => a.x - b.x);
    let out = '';
    for (let i = 0; i < ordered.length; i++) {
      const cur = ordered[i];
      if (i > 0) {
        const prev = ordered[i - 1];
        const gap = cur.x - (prev.x + prev.width);
        out += gap > 12 ? '  ' : ' ';
      }
      out += cur.str;
    }
    return out.trim();
  });
}

export async function parsePdfFile(file) {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
  const allLines = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines = groupPdfItemsIntoLines(content.items);
    allLines.push(...lines);
  }

  const matrix = [];
  let activeSectionDiv = '';

  for (const rawLine of allLines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Detect standalone section headers such as "DIVISI SDM" or "BADAN PENGURUS HARIAN (BPH)"
    if (line.length <= 45 && /^(divisi|bidang|badan pengurus harian|bph\b)/i.test(line) && !line.includes('|')) {
      activeSectionDiv = normalizeDivisionKey(line, '');
      continue;
    }

    const cells = splitPdfLine(line);
    if (cells.length === 0) continue;

    if (isHeaderRow(cells)) {
      matrix.push(cells);
      continue;
    }

    // Ignore document title / metadata lines with only 1 column
    if (cells.length === 1) continue;

    // Drop leading row number like "1" or "1."
    const firstIsNumber = /^\d+\.?$/.test(cells[0]);
    const cleanCells = firstIsNumber ? cells.slice(1) : cells;
    if (cleanCells.length === 0 || !cleanCell(cleanCells[0])) continue;

    // Skip footer/page number lines
    if (/^(halaman|page|\d+\s*\/\s*\d+)$/i.test(cleanCells[0])) continue;

    if (matrix.length > 0 && isHeaderRow(matrix[0])) {
      matrix.push(cleanCells);
    } else {
      const [name = '', role = '', div = '', school = '', ig = ''] = cleanCells;
      matrix.push([name, role, div || activeSectionDiv, school, ig]);
    }
  }

  return parseRowsFromMatrix(matrix);
}

export async function parseMemberImportFile(file) {
  const ext = (file?.name || '').split('.').pop()?.toLowerCase();
  if (ext === 'pdf') {
    const rows = await parsePdfFile(file);
    return { format: 'PDF', rows };
  }
  if (['xlsx', 'xls', 'csv'].includes(ext)) {
    const rows = await parseSpreadsheetFile(file);
    return { format: ext.toUpperCase(), rows };
  }
  throw new Error('Format file tidak didukung. Gunakan file .xlsx, .xls, .csv, atau .pdf.');
}

const SAMPLE_ROWS = [
  ['M. Rayyan Alfarabi', 'Ketua Umum', 'BPH', 'SMA Negeri 2 Purwokerto', '@a1frbee'],
  ['Neesa Azkia Shafa', 'Ketua Akhwat', 'BPH', 'SMA Negeri 5 Purwokerto', '@neezaffaa'],
  ['Ahmad Fauzi Hidayat', 'Koordinator SDM', 'SDM', 'SMA Negeri 1 Ajibarang', '@fauzi_h'],
  ['Farhan Syahputra', 'Koordinator Dakwah', 'Dakwah', 'MAN 2 Banyumas', '@farhan_s'],
  ['Zahra Amelia Putri', 'Koordinator HUMAS', 'HUMAS', 'SMA Negeri 4 Purwokerto', '@zahra_ap'],
  ['Dimas Aditya Pratama', 'Koordinator Jurnalistik', 'Jurnalistik', 'SMK Telkom Purwokerto', '@dimas_ap'],
  ['Rifqi Maulana', 'Koordinator DANUS', 'DANUS', 'SMK Negeri 1 Purwokerto', '@rifqi_m'],
];

export function downloadExcelTemplate(period = DEFAULT_PERIOD) {
  const header = ['Nama', 'Jabatan', 'Divisi', 'Asal Sekolah', 'Instagram'];
  const sheet = XLSX.utils.aoa_to_sheet([header, ...SAMPLE_ROWS]);
  sheet['!cols'] = [{ wch: 26 }, { wch: 24 }, { wch: 14 }, { wch: 26 }, { wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Pengurus');
  const safePeriod = period.replace(/[^\w-]+/g, '-');
  XLSX.writeFile(wb, `Template-Pengurus-ROKABA-${safePeriod}.xlsx`);
}

export function downloadPdfTemplate(period = DEFAULT_PERIOD) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`Contoh Format Daftar Pengurus ROKABA - Periode ${period}`, 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Gunakan pemisah tanda pipa ( | ) agar terbaca 100% akurat saat diunggah.', 14, 25);

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.text('Nama | Jabatan | Divisi | Asal Sekolah | Instagram', 14, 36);
  doc.line(14, 38.5, 282, 38.5);

  doc.setFont('courier', 'normal');
  let y = 45;
  for (const row of SAMPLE_ROWS) {
    doc.text(row.join(' | '), 14, y);
    y += 7;
  }

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.text('Pilihan Divisi: BPH, SDM, Dakwah, HUMAS, Jurnalistik, DANUS', 14, y + 10);

  const safePeriod = period.replace(/[^\w-]+/g, '-');
  doc.save(`Contoh-Pengurus-ROKABA-${safePeriod}.pdf`);
}

export function countTeamMembers(teamObj) {
  if (!teamObj) return 0;
  const bph = Array.isArray(teamObj.bph) ? teamObj.bph.length : 0;
  const divs = Array.isArray(teamObj.divisions)
    ? teamObj.divisions.reduce((sum, d) => sum + (Array.isArray(d.members) ? d.members.length : 0), 0)
    : 0;
  return bph + divs;
}

export function getPeriodKeys(team, currentPeriod = DEFAULT_PERIOD) {
  const set = new Set([currentPeriod || DEFAULT_PERIOD]);
  if (team?.activePeriod) set.add(team.activePeriod);
  if (team?.periods && typeof team.periods === 'object') {
    Object.keys(team.periods).forEach((p) => {
      if (p) set.add(p);
    });
  }
  return Array.from(set).sort();
}

export function getPeriodSnapshot(team, periodKey, currentPeriod = DEFAULT_PERIOD) {
  const activeKey = team?.activePeriod || currentPeriod || DEFAULT_PERIOD;
  if (periodKey === activeKey) {
    return {
      bph: Array.isArray(team?.bph) ? team.bph : [],
      divisions: Array.isArray(team?.divisions) ? team.divisions : [],
    };
  }
  const saved = team?.periods?.[periodKey];
  if (saved) {
    return {
      bph: Array.isArray(saved.bph) ? saved.bph : [],
      divisions: Array.isArray(saved.divisions) ? saved.divisions : [],
    };
  }
  // Empty scaffold copying division metadata from current team
  return {
    bph: [],
    divisions: (team?.divisions || []).map((div) => ({ ...div, members: [] })),
  };
}

export function buildUpdatedTeamForImport({
  team,
  importedRows,
  targetPeriod,
  mode,
  currentPeriod = DEFAULT_PERIOD,
  activatePeriod = false,
}) {
  const activeKey = team?.activePeriod || currentPeriod || DEFAULT_PERIOD;
  const baseDivisions = (team?.divisions || []).map((div) => ({
    ...div,
    members: [],
  }));

  const targetSnapshot = getPeriodSnapshot(team, targetPeriod, currentPeriod);
  const nextBph = mode === 'replace' ? [] : [...targetSnapshot.bph];
  const nextDivisions = (targetSnapshot.divisions.length > 0 ? targetSnapshot.divisions : baseDivisions).map(
    (div) => ({
      ...div,
      members: mode === 'replace' ? [] : [...(div.members || [])],
    })
  );

  const stamp = Date.now();
  importedRows.forEach((row, idx) => {
    const member = {
      id: `imp-${stamp}-${idx}`,
      name: cleanCell(row.name),
      role: cleanCell(row.role) || 'Anggota',
      division: getDivisionLabel(row.divisionKey),
      school: cleanCell(row.school) || 'ROHIS Banyumas',
      instagram: normalizeInstagram(row.instagram),
      photo: '',
    };

    if (row.divisionKey === 'bph') {
      nextBph.push(member);
    } else {
      const targetDiv = nextDivisions.find(
        (d) =>
          (d.id || '').toLowerCase() === row.divisionKey ||
          (d.shortName || '').toLowerCase() === row.divisionKey
      );
      if (targetDiv) {
        targetDiv.members.push(member);
      } else {
        nextBph.push(member);
      }
    }
  });

  const updatedSnapshot = { bph: nextBph, divisions: nextDivisions };
  const periods = { ...(team?.periods || {}) };

  // Archive current active snapshot before switching away
  if (activatePeriod && targetPeriod !== activeKey) {
    periods[activeKey] = {
      bph: Array.isArray(team?.bph) ? team.bph : [],
      divisions: Array.isArray(team?.divisions) ? team.divisions : [],
    };
  }
  periods[targetPeriod] = updatedSnapshot;

  const isTargetActive = activatePeriod || targetPeriod === activeKey;
  const nextActivePeriod = isTargetActive ? targetPeriod : activeKey;
  const assembled = {
    ...team,
    activePeriod: nextActivePeriod,
    bph: isTargetActive ? updatedSnapshot.bph : team?.bph || [],
    divisions: isTargetActive ? updatedSnapshot.divisions : team?.divisions || [],
    periods,
  };
  return pruneOldPeriods(assembled, nextActivePeriod, MAX_RETENTION_YEARS).nextTeam;
}
