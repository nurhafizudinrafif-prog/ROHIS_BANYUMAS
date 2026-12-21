const ID_MONTHS = {
  januari: 0, jan: 0,
  februari: 1, feb: 1,
  maret: 2, mar: 2,
  april: 3, apr: 3,
  mei: 4, may: 4,
  juni: 5, jun: 5,
  juli: 6, jul: 6,
  agustus: 7, agu: 7, agt: 7, aug: 7,
  september: 8, sep: 8, sept: 8,
  oktober: 9, okt: 9, oct: 9,
  november: 10, nov: 10,
  desember: 11, des: 11, dec: 11,
};

export function parseEventDateParts(dateStr = '') {
  const raw = String(dateStr || '').trim();
  if (!raw) return null;

  // ISO format: YYYY-MM-DD (optionally with time)
  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return { year: Number(iso[1]), month: Number(iso[2]) - 1, day: Number(iso[3]) };
  }

  // Slash / dash format: DD/MM/YYYY or DD-MM-YYYY
  const dmy = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) {
    return { year: Number(dmy[3]), month: Number(dmy[2]) - 1, day: Number(dmy[1]) };
  }

  // Indonesian text format: "18 Januari 2026"
  const idMatch = raw.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (idMatch && ID_MONTHS[idMatch[2]] !== undefined) {
    return { year: Number(idMatch[3]), month: ID_MONTHS[idMatch[2]], day: Number(idMatch[1]) };
  }

  return null;
}

function parseTimeMatches(timeStr = '') {
  const matches = [];
  const regex = /(\d{1,2})[:.](\d{2})/g;
  let m;
  while ((m = regex.exec(String(timeStr || ''))) !== null) {
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
      matches.push({ h, min });
    }
  }
  return matches;
}

export function getEventStartTimestamp(event = {}) {
  const parts = parseEventDateParts(event.rawDate || event.date);
  if (!parts) return null;
  const times = parseTimeMatches(event.time);
  const start = times[0] || { h: 0, min: 0 };
  return new Date(parts.year, parts.month, parts.day, start.h, start.min, 0, 0).getTime();
}

export function getEventEndTimestamp(event = {}) {
  const parts = parseEventDateParts(event.rawDate || event.date);
  if (!parts) return null;
  const timeText = String(event.time || '').toLowerCase();
  const times = parseTimeMatches(timeText);

  // "08.30 – 11.30 WIB" -> use end time (11:30)
  if (times.length >= 2) {
    const end = times[times.length - 1];
    return new Date(parts.year, parts.month, parts.day, end.h, end.min, 59, 999).getTime();
  }

  // "08.30 WIB – Selesai" or no explicit end time -> end of that day (23:59:59)
  if (timeText.includes('selesai') || times.length === 0) {
    return new Date(parts.year, parts.month, parts.day, 23, 59, 59, 999).getTime();
  }

  // Single time given (e.g. "19:30 WIB") -> assume 1 hour duration
  const start = times[0];
  return new Date(parts.year, parts.month, parts.day, start.h + 1, start.min, 0, 0).getTime();
}

export function getEffectiveEventStatus(event = {}, now = Date.now()) {
  const raw = String(event.status || '').trim().toLowerCase();
  if (raw === 'cancelled' || raw === 'dibatalkan') return 'cancelled';
  if (raw === 'completed' || raw === 'selesai') return 'completed';

  const endTs = getEventEndTimestamp(event);
  if (endTs !== null && now > endTs) return 'completed';

  return 'upcoming';
}

export function sortEventsByDate(list = [], direction = 'asc') {
  return [...list].sort((a, b) => {
    const ta = getEventStartTimestamp(a);
    const tb = getEventStartTimestamp(b);
    if (ta === null && tb === null) return 0;
    if (ta === null) return 1;
    if (tb === null) return -1;
    return direction === 'desc' ? tb - ta : ta - tb;
  });
}
