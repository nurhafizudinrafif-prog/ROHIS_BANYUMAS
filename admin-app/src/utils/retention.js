export const MAX_RETENTION_YEARS = 5;

export function extractStartYear(periodKey = '') {
  const match = String(periodKey).match(/\b(19|20)\d{2}\b/);
  return match ? Number(match[0]) : 0;
}

export function extractItemYear(item = {}) {
  const raw = String(item.date || item.createdAt || item.year || '').trim();
  if (!raw) return null;
  const iso = raw.match(/\b((?:19|20)\d{2})\b/);
  return iso ? Number(iso[1]) : null;
}

/**
 * Keep at most `maxPeriods` newest periods in `team.periods`.
 * Never deletes the currently active period.
 * Removing a period also removes all member entries and their embedded photo data.
 */
export function pruneOldPeriods(team, activePeriod, maxPeriods = MAX_RETENTION_YEARS) {
  if (!team || typeof team !== 'object' || !team.periods || typeof team.periods !== 'object') {
    return { nextTeam: team, removedPeriods: [] };
  }

  const keys = Object.keys(team.periods).filter(Boolean);
  if (keys.length <= maxPeriods) {
    return { nextTeam: team, removedPeriods: [] };
  }

  const sortedOldestFirst = [...keys].sort((a, b) => {
    const ya = extractStartYear(a);
    const yb = extractStartYear(b);
    if (ya !== yb) return ya - yb;
    return a.localeCompare(b);
  });

  const nextPeriods = { ...team.periods };
  const removedPeriods = [];

  for (const key of sortedOldestFirst) {
    if (Object.keys(nextPeriods).length <= maxPeriods) break;
    if (key === activePeriod) continue;
    delete nextPeriods[key];
    removedPeriods.push(key);
  }

  return {
    nextTeam: { ...team, periods: nextPeriods },
    removedPeriods,
  };
}

/**
 * Remove content items (gallery, events, articles) whose year is strictly older than
 * `referenceYear - maxYears`, including all photo/media references stored on those items.
 * Items without a parseable year are preserved safely.
 */
export function pruneExpiredContent(
  items = [],
  maxYears = MAX_RETENTION_YEARS,
  referenceYear = new Date().getFullYear()
) {
  if (!Array.isArray(items) || items.length === 0) {
    return { nextItems: Array.isArray(items) ? items : [], removedCount: 0, cutoffYear: referenceYear - maxYears };
  }

  const cutoffYear = referenceYear - maxYears;
  const nextItems = [];
  let removedCount = 0;

  for (const item of items) {
    const year = extractItemYear(item);
    if (year !== null && year < cutoffYear) {
      removedCount += 1;
    } else {
      nextItems.push(item);
    }
  }

  return { nextItems, removedCount, cutoffYear };
}

export function getReferenceYear(periodKey = '') {
  const matchAll = String(periodKey).match(/\b((?:19|20)\d{2})\b/g);
  if (matchAll && matchAll.length > 0) {
    return Number(matchAll[matchAll.length - 1]);
  }
  return new Date().getFullYear();
}
