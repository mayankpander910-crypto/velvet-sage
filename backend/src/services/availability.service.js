import { prisma } from '../config/prisma.js';
import { getSettings } from './settings.service.js';
import {
  toDbDate, fromDbDate, weekdayOf, minutesToHHMM, minutesTo12h,
  todayInTz, nowMinutesInTz, addDays, diffDays,
} from '../utils/time.js';

/**
 * Availability engine.
 *
 * A slot is BOOKABLE for a staff member on a date when, for the total requested
 * duration (sum of selected services) and the configured buffer:
 *
 *   grid start        = salon opening time stepped by bookingIntervalMinutes
 *   hard window       = intersection(salon opening hours, staff working hours)
 *   blocked intervals = staff time off  ∪  salon blocked slots  ∪  existing appointments
 *                       (each existing appointment blocks [start, end + its buffer])
 *   valid start       = start on grid, runs entirely inside the hard window,
 *                       does not intersect any blocked interval,
 *                       and starts no sooner than now + minLeadTimeMinutes
 *
 * Everything is computed from the database at request time, and again inside the
 * booking transaction right before insert, so the frontend can never "reserve"
 * a slot that is actually taken.
 */

const BLOCKING_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED'];

/** Load the data needed to compute availability for one calendar date */
async function loadDayContext(dateDb) {
  const weekday = weekdayOf(dateDb);
  const [salonHours, salonBlocks, settings] = await Promise.all([
    prisma.salonHour.findUnique({ where: { dayOfWeek: weekday } }),
    prisma.blockedTime.findMany({ where: { date: dateDb }, orderBy: { startMinute: 'asc' } }),
    getSettings(),
  ]);
  return { weekday, salonHours, salonBlocks, settings };
}

/** Effective opening window for the salon on that weekday (null if closed) */
function salonWindow(salonHours, settings) {
  if (!salonHours || salonHours.isClosed) return null;
  const { openMinute, closeMinute } = salonHours;
  if (closeMinute <= openMinute) return null;
  return { open: openMinute, close: closeMinute };
}

/** Intervals where the whole salon is unavailable on this date */
function salonBlockedIntervals(salonBlocks, window) {
  const out = [];
  for (const b of salonBlocks) {
    if (b.startMinute == null || b.endMinute == null) {
      // Whole-day block
      return [{ start: 0, end: 24 * 60 }];
    }
    out.push({ start: b.startMinute, end: b.endMinute });
  }
  return out;
}

/**
 * Compute bookable start times for ONE staff member on ONE date.
 * Returns an array of start minutes (unsorted input order is ascending by construction).
 */
function slotsForStaff({ staff, window, staffBlocks, appointments, blockedIntervals, duration, buffer, interval, minStart, maxEnd }) {
  const results = [];
  // Hard window = intersection of salon window and staff working window
  const startBase = Math.max(window.open, staff.window ? staff.window.start : window.open);
  const endBase = Math.min(window.close, staff.window ? staff.window.end : window.close);
  if (endBase - startBase < duration) return results;

  // Snap first grid point >= startBase
  let t = Math.ceil(startBase / interval) * interval;

  for (; t + duration <= endBase; t += interval) {
    if (t < minStart) continue;
    if (maxEnd != null && t + duration > maxEnd) break;

    const candStart = t;
    const candEnd = t + duration;
    // The new appointment (plus its own trailing buffer) must not overlap anything blocked.
    const candEndWithBuffer = candEnd + buffer;

    let clash = false;

    // Blocked intervals — salon-wide + staff time-off (no buffer needed: they're closures)
    for (const b of [...blockedIntervals, ...staffBlocks]) {
      if (candStart < b.end && candEnd > b.start) { clash = true; break; }
    }
    if (clash) continue;

    // Existing appointments: symmetric overlap with their own trailing buffer
    for (const a of appointments) {
      const aStart = a.startMinute;
      const aEnd = a.endMinute + (a.bufferMinutes || 0);
      if (candStart < aEnd && candEndWithBuffer > aStart) { clash = true; break; }
    }

    if (!clash) results.push(candStart);
  }
  return results;
}

/** Does a staff member work on this weekday? Returns their window or null */
function staffWindowFor(staff, weekday) {
  const wh = staff.workingHours.find((w) => w.dayOfWeek === weekday);
  if (!wh) return { closed: true, window: null };
  return { closed: false, window: { start: wh.startMinute, end: wh.endMinute } };
}

/** Staff time off for a date, as blocked intervals (whole day => [0, 1440]) */
function staffOffIntervals(staff, dateDb) {
  const out = [];
  for (const t of staff.timeOff) {
    if (fromDbDate(t.date) !== fromDbDate(dateDb)) continue;
    if (t.startMinute == null || t.endMinute == null) return [{ start: 0, end: 24 * 60 }];
    out.push({ start: t.startMinute, end: t.endMinute });
  }
  return out;
}

/**
 * Main entry point.
 * @param {object} params
 * @param {string} params.date        'YYYY-MM-DD'
 * @param {number} params.duration    total service duration in minutes
 * @param {string|null} params.staffId specific staff id, or null/'any'
 * @param {string[]|null} params.serviceIds services requested (to filter eligible staff)
 */
export async function getDayAvailability({ date, duration, staffId = null, serviceIds = [] }) {
  const settings = await getSettings();
  const dateDb = toDbDate(date);
  const todayStr = todayInTz(settings.timezone);
  const todayDb = toDbDate(todayStr);

  const dayDelta = diffDays(dateDb, todayDb);
  if (dayDelta < 0) return { date, duration, slots: [], reason: 'PAST_DATE' };
  if (dayDelta > settings.maxAdvanceDays) return { date, duration, slots: [], reason: 'TOO_FAR' };

  const { weekday, salonHours, salonBlocks } = await loadDayContext(dateDb);
  const window = salonWindow(salonHours, settings);
  if (!window) return { date, duration, slots: [], reason: 'SALON_CLOSED' };

  const blocked = salonBlockedIntervals(salonBlocks, window);
  if (blocked.length === 1 && blocked[0].start === 0 && blocked[0].end === 1440) {
    return { date, duration, slots: [], reason: 'SALON_BLOCKED' };
  }

  // Candidate staff ------------------------------------------------------------
  const staffWhere = { isActive: true };
  if (staffId && staffId !== 'any') staffWhere.id = staffId;
  const staffList = await prisma.staff.findMany({
    where: staffWhere,
    include: {
      workingHours: true,
      timeOff: { where: { date: dateDb } },
      services: { select: { serviceId: true } },
      appointments: {
        where: { date: dateDb, status: { in: BLOCKING_STATUSES } },
        select: { startMinute: true, endMinute: true, bufferMinutes: true },
      },
    },
    orderBy: { sortOrder: 'asc' },
  });

  // Filter: staff must be able to perform every requested service
  const eligible = staffList.filter((s) => {
    if (!serviceIds || serviceIds.length === 0) return true;
    const set = new Set(s.services.map((x) => x.serviceId));
    return serviceIds.every((id) => set.has(id));
  });

  const minStart = dayDelta === 0 ? nowMinutesInTz(settings.timezone) + settings.minLeadTimeMinutes : 0;
  const interval = settings.bookingIntervalMinutes || 15;
  const buffer = settings.defaultBufferMinutes || 0;

  // Union of starts across eligible staff, remembering which staff can take each slot
  const slotMap = new Map(); // minute -> [staffIds]
  for (const staff of eligible) {
    const offs = staffOffIntervals(staff, dateDb);
    if (offs.length === 1 && offs[0].start === 0 && offs[0].end === 1440) continue;

    const sw = staffWindowFor(staff, weekday);
    if (sw.closed) continue;

    const starts = slotsForStaff({
      staff: { window: sw.window },
      window,
      staffBlocks: offs,
      appointments: staff.appointments,
      blockedIntervals: blocked,
      duration,
      buffer,
      interval,
      minStart,
      maxEnd: null,
    });
    for (const m of starts) {
      if (!slotMap.has(m)) slotMap.set(m, []);
      const arr = slotMap.get(m);
      if (!arr.includes(staff.id)) arr.push(staff.id);
    }
  }

  const slots = [...slotMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([minute, staffIds]) => ({
      time: minute,
      label: minutesTo12h(minute),
      hhmm: minutesToHHMM(minute),
      staffIds,
    }));

  return { date, duration, slots, reason: slots.length === 0 ? 'NO_SLOTS' : null };
}

/**
 * Is ONE specific start time bookable for ONE staff member?
 * Used inside the booking transaction for final revalidation (also checks overlap).
 * @param {object} p
 * @param {Date}   p.dateDb        UTC-midnight date
 * @param {number} p.startMinute
 * @param {number} p.duration
 * @param {number} p.buffer
 * @param {string} p.staffId
 * @param {object} [tx]            prisma transaction client
 */
export async function assertSlotBookable({ dateDb, startMinute, duration, buffer, staffId }, tx = prisma) {
  const settings = await getSettings();
  const weekday = weekdayOf(dateDb);

  const todayStr = todayInTz(settings.timezone);
  const dayDelta = diffDays(dateDb, toDbDate(todayStr));
  if (dayDelta < 0) return { ok: false, reason: 'PAST_DATE' };
  if (dayDelta > settings.maxAdvanceDays) return { ok: false, reason: 'TOO_FAR' };

  if (dayDelta === 0) {
    const earliest = nowMinutesInTz(settings.timezone) + settings.minLeadTimeMinutes;
    if (startMinute < earliest) return { ok: false, reason: 'TOO_SOON' };
  }

  const [salonHours, salonBlocks, staff, existing] = await Promise.all([
    tx.salonHour.findUnique({ where: { dayOfWeek: weekday } }),
    tx.blockedTime.findMany({ where: { date: dateDb } }),
    tx.staff.findUnique({
      where: { id: staffId },
      include: { workingHours: true, timeOff: { where: { date: dateDb } } },
    }),
    tx.appointment.findMany({
      where: { staffId, date: dateDb, status: { in: BLOCKING_STATUSES } },
      select: { startMinute: true, endMinute: true, bufferMinutes: true },
    }),
  ]);

  const window = salonWindow(salonHours, settings);
  if (!window) return { ok: false, reason: 'SALON_CLOSED' };
  if (!staff || !staff.isActive) return { ok: false, reason: 'STAFF_UNAVAILABLE' };

  const sw = staffWindowFor(staff, weekday);
  if (sw.closed) return { ok: false, reason: 'STAFF_NOT_WORKING' };

  const startBase = Math.max(window.open, sw.window.start);
  const endBase = Math.min(window.close, sw.window.end);
  if (startMinute < startBase || startMinute + duration > endBase) {
    return { ok: false, reason: 'OUTSIDE_HOURS' };
  }
  const interval = settings.bookingIntervalMinutes || 15;
  if (startMinute % interval !== 0) return { ok: false, reason: 'OFF_GRID' };

  const endMinute = startMinute + duration;

  // Salon blocks
  for (const b of salonBlockedIntervals(salonBlocks, window)) {
    if (b.start === 0 && b.end === 1440) return { ok: false, reason: 'SALON_BLOCKED' };
    if (startMinute < b.end && endMinute > b.start) return { ok: false, reason: 'SALON_BLOCKED' };
  }
  // Staff time off
  for (const t of staff.timeOff.map((t) => ({ start: t.startMinute, end: t.endMinute }))) {
    if (t.start == null || t.end == null) return { ok: false, reason: 'STAFF_TIME_OFF' };
    if (startMinute < t.end && endMinute > t.start) return { ok: false, reason: 'STAFF_TIME_OFF' };
  }
  // Overlapping appointments (symmetric buffer check)
  for (const a of existing) {
    const aStart = a.startMinute;
    const aEnd = a.endMinute + (a.bufferMinutes || 0);
    if (startMinute < aEnd && endMinute + buffer > aStart) {
      return { ok: false, reason: 'SLOT_TAKEN' };
    }
  }

  return { ok: true };
}

/** Summarise a month: which dates have at least one open slot (for the calendar UI) */
export async function getMonthAvailability({ month, duration, staffId = null, serviceIds = [] }) {
  // month: 'YYYY-MM'; walks each day – fine for a small salon dataset
  const settings = await getSettings();
  const [y, m] = month.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out = [];

  for (let d = 0; d < days; d++) {
    const dateDb = addDays(start, d);
    const dateStr = fromDbDate(dateDb);
    const dayDelta = diffDays(dateDb, toDbDate(todayInTz(settings.timezone)));
    if (dayDelta < 0 || dayDelta > settings.maxAdvanceDays) {
      out.push({ date: dateStr, available: false });
      continue;
    }
    const res = await getDayAvailability({ date: dateStr, duration, staffId, serviceIds });
    out.push({ date: dateStr, available: res.slots.length > 0, slotCount: res.slots.length });
  }
  return out;
}
