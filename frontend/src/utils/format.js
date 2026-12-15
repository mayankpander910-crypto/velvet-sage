/** Shared UI formatting helpers */
export function formatMoney(amount, symbol = '₹') {
  const n = Number(amount || 0);
  return `${symbol}${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function formatDuration(minutes) {
  const m = Number(minutes || 0);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export function minutesTo12h(minutes) {
  const h24 = Math.floor(minutes / 60);
  const mm = minutes % 60;
  const suffix = h24 >= 12 ? 'pm' : 'am';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(mm).padStart(2, '0')}${suffix}`;
}

export function minutesToHHMM(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function hhmmToMinutes(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return h * 60 + (m || 0);
}

export function formatDateNice(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export function formatDateShort(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d);
}

/** "919825012345" → "+91 98250 12345" (best-effort display formatting) */
export function prettyPhone(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (d.length <= 10) return d;
  const national = d.slice(-10);
  const cc = d.slice(0, -10);
  return `+${cc} ${national.slice(0, 5)} ${national.slice(5)}`;
}

export const STATUS_META = {
  PENDING: { label: 'Pending', cls: 'bg-[#FFF3DC] text-[#8a5b12] border-[#ecd9ae]' },
  CONFIRMED: { label: 'Confirmed', cls: 'bg-[#E9F2E7] text-[#3d6b3a] border-[#c9dcc6]' },
  COMPLETED: { label: 'Completed', cls: 'bg-[#E8EEF6] text-[#39547a] border-[#c6d3e4]' },
  CANCELLED: { label: 'Cancelled', cls: 'bg-[#F7E8E6] text-[#96463c] border-[#e5c5c1]' },
  REJECTED: { label: 'Rejected', cls: 'bg-[#F7E8E6] text-[#96463c] border-[#e5c5c1]' },
  NO_SHOW: { label: 'No show', cls: 'bg-[#EFEFEF] text-[#555] border-[#ddd]' },
};

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
