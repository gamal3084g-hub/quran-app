import { RECITER_PRIORITY } from './reciterPriority.js';

export function normalizeForMatch(name) {
  return String(name)
    .normalize('NFD')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ال/g, '')
    .replace(/\s/g, '');
}

function nameParts(name) {
  return String(name)
    .normalize('NFD')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .split(/\s+/)
    .filter((part) => part && part !== 'بن')
    .map(normalizeForMatch);
}

export function matchesPriorityName(priorityName, apiName) {
  const priority = normalizeForMatch(priorityName);
  const actual = normalizeForMatch(apiName);
  if (priority === actual || priority.includes(actual) || actual.includes(priority)) return true;

  const priorityParts = nameParts(priorityName);
  const actualParts = nameParts(apiName);
  return priorityParts.length > 1 && priorityParts.every((part) => actualParts.some((candidate) => candidate.includes(part)));
}

export function isCompleteHafsMoshaf(moshaf) {
  const surahs = String(moshaf.surah_list || '').split(',').filter(Boolean);
  return Number(moshaf.rewaya_id) === 1 && Number(moshaf.surah_total) === 114 && surahs.length === 114;
}

export function chooseReciters(data, onMissing = () => {}) {
  const rows = (data?.reciters || []).map((reciter) => ({
    ...reciter,
    moshaf: (reciter.moshaf || []).find(isCompleteHafsMoshaf)
  })).filter((reciter) => reciter.moshaf);
  const ordered = [];
  const used = new Set();
  const missing = [];

  for (const name of RECITER_PRIORITY) {
    const reciter = rows.find((candidate) => !used.has(candidate.id) && matchesPriorityName(name, candidate.name));
    if (!reciter) {
      missing.push(name);
      continue;
    }
    ordered.push(reciter);
    used.add(reciter.id);
  }

  if (missing.length) onMissing(missing);
  const remaining = rows.filter((reciter) => !used.has(reciter.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  return {
    reciters: [...ordered, ...remaining].slice(0, 100),
    matchedPriority: ordered,
    matchedPriorityNames: RECITER_PRIORITY.filter((name) => ordered.some((reciter) => matchesPriorityName(name, reciter.name))),
    missingPriority: missing
  };
}
