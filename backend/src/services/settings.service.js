import { prisma } from '../config/prisma.js';

/**
 * Salon settings are stored as key/value rows. Values are JSON-encoded strings.
 * Defaults below are used until an admin saves something different — they are
 * also written to the DB by the seed script so the dashboard always has data.
 */
export const DEFAULT_SETTINGS = {
  salonName: 'Velvet & Sage Hair Studio',
  tagline: 'Hair Studio · Vadodara',
  phone: '+91 98250 12345',
  whatsappNumber: '919825012345', // digits only, country code first (used for salon notifications)
  email: 'hello@velvetsage.in',
  addressLine1: '104, Sage Arcade, Gotri–Sevasi Road',
  addressLine2: 'Vadodara, Gujarat 390021',
  mapQuery: 'Gotri Sevasi Road Vadodara Gujarat 390021',
  instagramUrl: 'https://instagram.com/velvetsagehair',
  facebookUrl: 'https://facebook.com/velvetsagehair',
  currency: 'INR',
  currencySymbol: '₹',
  timezone: 'Asia/Kolkata',
  locale: 'en-IN',

  // Booking rules
  bookingIntervalMinutes: 15, // slots are generated on this grid (e.g. 10:00, 10:15, 10:30...)
  defaultBufferMinutes: 10, // gap applied after each appointment
  minLeadTimeMinutes: 120, // earliest a new booking can start relative to now
  maxAdvanceDays: 45, // how far ahead customers can book
  maxServicesPerBooking: 3,
  autoConfirmBookings: false, // when false, bookings start as PENDING and admin confirms

  // Review policy: when true, verified reviews collected by email are shown on the site.
  // When false the site shows the curated showcase reviews from the seed.
  showVerifiedReviews: false,

  // Customer-facing policies (editable in Admin → Settings → Policies)
  cancellationPolicy: 'We kindly ask for at least 24 hours’ notice to cancel or reschedule. Late cancellations may be subject to a fee of 50% of the service value.',
  latePolicy: 'If you arrive more than 15 minutes late we may need to shorten your service or reschedule it so we don’t keep the next guest waiting.',
  allergyPolicy: 'Colour and chemical services require a patch test at least 48 hours before your first appointment — just ask us at your consultation.',
};

let cache = null;
let cacheAt = 0;
const TTL_MS = 15_000;

const parseValue = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

export async function getSettings({ fresh = false } = {}) {
  if (!fresh && cache && Date.now() - cacheAt < TTL_MS) return cache;
  const rows = await prisma.setting.findMany();
  const merged = { ...DEFAULT_SETTINGS };
  for (const row of rows) merged[row.key] = parseValue(row.value);
  cache = merged;
  cacheAt = Date.now();
  return merged;
}

export function invalidateSettingsCache() {
  cache = null;
  cacheAt = 0;
}

export async function updateSettings(patch) {
  const allowed = new Set(Object.keys(DEFAULT_SETTINGS));
  const entries = Object.entries(patch).filter(([k]) => allowed.has(k));
  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.setting.upsert({
        where: { key },
        update: { value: JSON.stringify(value) },
        create: { key, value: JSON.stringify(value) },
      }),
    ),
  );
  invalidateSettingsCache();
  return getSettings({ fresh: true });
}

/** Public subset of settings exposed to the storefront (no secrets here by design). */
export async function getPublicSettings() {
  const s = await getSettings();
  return {
    salonName: s.salonName,
    tagline: s.tagline,
    phone: s.phone,
    whatsappNumber: s.whatsappNumber,
    email: s.email,
    addressLine1: s.addressLine1,
    addressLine2: s.addressLine2,
    mapQuery: s.mapQuery,
    instagramUrl: s.instagramUrl,
    facebookUrl: s.facebookUrl,
    currency: s.currency,
    currencySymbol: s.currencySymbol,
    timezone: s.timezone,
    locale: s.locale,
    bookingIntervalMinutes: s.bookingIntervalMinutes,
    defaultBufferMinutes: s.defaultBufferMinutes,
    minLeadTimeMinutes: s.minLeadTimeMinutes,
    maxAdvanceDays: s.maxAdvanceDays,
    maxServicesPerBooking: s.maxServicesPerBooking,
  };
}

export const formatMoney = (amount, settings) => {
  const n = Number(amount || 0);
  const symbol = settings?.currencySymbol || '₹';
  return `${symbol}${n.toLocaleString(settings?.locale || 'en-IN', { maximumFractionDigits: 0 })}`;
};
