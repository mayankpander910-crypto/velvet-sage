/**
 * Date/time helpers for the booking engine.
 *
 * Conventions used across the backend:
 *  - An appointment "date" is persisted as a Date at UTC midnight that represents the
 *    salon-local calendar day (e.g. 2026-12-20T00:00:00.000Z = 20 Dec 2026 in the salon).
 *  - Times of day are plain integers: minutes from midnight (e.g. 10:30 => 630).
 *  - Formatting always uses the salon's configured timezone from Settings.
 */

export const toDbDate = (isoDate) => {
  // Accepts 'YYYY-MM-DD' and returns UTC-midnight Date
  if (isoDate instanceof Date) return new Date(Date.UTC(isoDate.getUTCFullYear(), isoDate.getUTCMonth(), isoDate.getUTCDate()));
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate));
  if (!m) throw new Error(`Invalid date: ${isoDate}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
};

export const fromDbDate = (date) => {
  // UTC-midnight Date -> 'YYYY-MM-DD'
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

export const minutesToHHMM = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export const hhmmToMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
};

export const minutesTo12h = (minutes) => {
  const h24 = Math.floor(minutes / 60);
  const m = minutes % 60;
  const suffix = h24 >= 12 ? 'pm' : 'am';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, '0')}${suffix}`;
};

/** Weekday (0=Sunday..6=Saturday) of a UTC-midnight calendar date */
export const weekdayOf = (dbDate) => new Date(dbDate).getUTCDay();

/** Current calendar date string (YYYY-MM-DD) in a given IANA timezone */
export const todayInTz = (timeZone) => {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-CA').format(new Date());
  }
};

/** Current minutes-from-midnight in a given IANA timezone */
export const nowMinutesInTz = (timeZone) => {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    const [h, m] = parts.split(':').map(Number);
    return h * 60 + m;
  } catch {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
};

/** Human-friendly date, e.g. "Sat, 20 Dec 2026" */
export const formatNiceDate = (dbDate, locale = 'en-IN') => {
  const d = dbDate instanceof Date ? dbDate : toDbDate(dbDate);
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
};

export const addDays = (dbDate, days) => {
  const d = new Date(dbDate);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

export const diffDays = (a, b) => Math.round((toDbDate(a) - toDbDate(b)) / 86400000);
