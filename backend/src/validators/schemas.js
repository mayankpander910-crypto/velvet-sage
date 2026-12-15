import { z } from 'zod';

/** Shared Zod validation schemas for the public API */

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const availabilityQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  duration: z.coerce.number().int().min(5).max(720),
  staffId: z.string().trim().min(1).max(40).optional().nullable(),
  serviceIds: z.string().trim().optional(), // comma separated
});

export const monthQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM'),
  duration: z.coerce.number().int().min(5).max(720),
  staffId: z.string().trim().min(1).max(40).optional().nullable(),
  serviceIds: z.string().trim().optional(),
});

export const createBookingSchema = z.object({
  serviceIds: z.array(z.string().min(1)).min(1, 'Select at least one service').max(5),
  staffId: z.string().trim().min(1).max(40), // 'any' or a staff id
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
  startMinute: z.coerce.number().int().min(0).max(1439),
  customer: z.object({
    name: z.string().trim().min(2, 'Please enter your full name').max(80),
    phone: z.string().trim().min(8, 'Please enter a valid mobile number').max(18),
    email: z.string().trim().email('Please enter a valid email address').max(120).optional().or(z.literal('')),
  }),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
  // Honeypot field must remain empty (bots fill it)
  website: z.string().max(0).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  email: z.string().trim().email('Please enter a valid email').max(120),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  message: z.string().trim().min(10, 'Please write a short message').max(1500),
  website: z.string().max(0).optional(),
});

export const reviewSchema = z.object({
  reference: z.string().trim().min(4).max(20),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(600).optional().or(z.literal('')),
});

// ---- Admin ------------------------------------------------------------------

export const serviceSchema = z.object({
  name: z.string().trim().min(2).max(90),
  categoryId: z.string().min(1),
  description: z.string().trim().min(5).max(600),
  price: z.coerce.number().min(0).max(500000),
  durationMinutes: z.coerce.number().int().min(5).max(720),
  bufferMinutes: z.coerce.number().int().min(0).max(120).optional().nullable(),
  imageUrl: z.string().trim().max(300).optional().nullable().or(z.literal('')),
  isActive: z.coerce.boolean().optional(),
  isFeatured: z.coerce.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional().nullable().or(z.literal('')),
  imageUrl: z.string().trim().max(300).optional().nullable().or(z.literal('')),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  isActive: z.coerce.boolean().optional(),
});

export const staffSchema = z.object({
  name: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(80),
  bio: z.string().trim().max(800).optional().nullable().or(z.literal('')),
  photoUrl: z.string().trim().max(300).optional().nullable().or(z.literal('')),
  email: z.string().trim().email().optional().nullable().or(z.literal('')),
  phone: z.string().trim().max(20).optional().nullable().or(z.literal('')),
  isActive: z.coerce.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  serviceIds: z.array(z.string().min(1)).optional(),
});

export const staffHoursSchema = z.object({
  hours: z.array(z.object({
    dayOfWeek: z.number().int().min(0).max(6),
    isWorking: z.boolean(),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(0).max(1440),
  })).max(7),
  timeOff: z.array(z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startMinute: z.number().int().min(0).max(1439).nullable().optional(),
    endMinute: z.number().int().min(0).max(1440).nullable().optional(),
    reason: z.string().max(160).optional(),
  })).optional(),
});

export const salonHoursSchema = z.object({
  hours: z.array(z.object({
    dayOfWeek: z.number().int().min(0).max(6),
    isClosed: z.boolean(),
    openMinute: z.number().int().min(0).max(1439),
    closeMinute: z.number().int().min(0).max(1440),
  })).length(7),
});

export const blockedTimeSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  allDay: z.boolean().optional(),
  startMinute: z.number().int().min(0).max(1439).nullable().optional(),
  endMinute: z.number().int().min(0).max(1440).nullable().optional(),
  reason: z.string().trim().max(200).optional().or(z.literal('')),
});

export const statusChangeSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']),
  note: z.string().trim().max(300).optional().or(z.literal('')),
});

export const rescheduleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMinute: z.number().int().min(0).max(1439),
  staffId: z.string().min(1).optional(),
  note: z.string().trim().max(300).optional().or(z.literal('')),
});

export const internalNoteSchema = z.object({
  internalNotes: z.string().trim().max(1500).optional().or(z.literal('')),
});

export const settingsSchema = z.object({
  salonName: z.string().trim().min(2).max(80).optional(),
  tagline: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  whatsappNumber: z.string().trim().regex(/^\+?[\d\s-]{8,20}$/, 'Enter digits with country code, e.g. 919825012345').optional(),
  email: z.string().trim().email().max(120).optional(),
  addressLine1: z.string().trim().max(160).optional(),
  addressLine2: z.string().trim().max(160).optional(),
  mapQuery: z.string().trim().max(200).optional(),
  instagramUrl: z.string().trim().max(200).optional(),
  facebookUrl: z.string().trim().max(200).optional(),
  currency: z.string().trim().max(8).optional(),
  currencySymbol: z.string().trim().max(4).optional(),
  timezone: z.string().trim().max(60).optional(),
  locale: z.string().trim().max(10).optional(),
  bookingIntervalMinutes: z.coerce.number().int().min(5).max(120).optional(),
  defaultBufferMinutes: z.coerce.number().int().min(0).max(120).optional(),
  minLeadTimeMinutes: z.coerce.number().int().min(0).max(1440).optional(),
  maxAdvanceDays: z.coerce.number().int().min(1).max(365).optional(),
  maxServicesPerBooking: z.coerce.number().int().min(1).max(6).optional(),
  autoConfirmBookings: z.coerce.boolean().optional(),
  showVerifiedReviews: z.coerce.boolean().optional(),
  cancellationPolicy: z.string().trim().max(400).optional(),
  latePolicy: z.string().trim().max(300).optional(),
  allergyPolicy: z.string().trim().max(300).optional(),
});

export const adminCreateSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(80),
  password: z.string().min(10, 'Password must be at least 10 characters').max(72),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'STAFF']).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(8),
  newPassword: z.string().min(10, 'New password must be at least 10 characters').max(72),
});
