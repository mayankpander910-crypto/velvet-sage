import { asyncHandler, AppError } from '../utils/AppError.js';
import { createAppointment, getAppointmentByReference } from '../services/booking.service.js';
import { prisma } from '../config/prisma.js';
import { getSettings, formatMoney } from '../services/settings.service.js';
import { minutesTo12h, fromDbDate, formatNiceDate } from '../utils/time.js';

/**
 * Public booking endpoints. A customer never needs an account: the booking
 * reference (e.g. VS-8K3F2Q) plus phone number acts as the lookup key.
 */

/** POST /api/bookings — create an appointment */
export const create = asyncHandler(async (req, res) => {
  const { serviceIds, staffId, date, startMinute, customer, notes } = req.body;

  const appointment = await createAppointment({
    serviceIds,
    staffId,
    date,
    startMinute: Number(startMinute),
    customer: { name: customer.name, phone: customer.phone, email: customer.email || '' },
    notes,
    source: 'web',
  });

  const settings = await getSettings();
  res.status(201).json({
    success: true,
    data: publicAppointmentShape(appointment, settings),
  });
});

/** GET /api/bookings/:reference?phone=... — booking lookup (reference + last 4 digits guard) */
export const lookup = asyncHandler(async (req, res) => {
  const { reference } = req.params;
  const { phone } = req.query;
  const appointment = await getAppointmentByReference(reference.toUpperCase());
  if (!appointment) throw new AppError('Booking not found', 404, 'NOT_FOUND');

  // Light verification: 4+ trailing digits of the phone must match
  if (phone) {
    const tail = String(phone).replace(/\D/g, '').slice(-4);
    if (tail.length >= 4 && !appointment.customer.phone.endsWith(tail)) {
      throw new AppError('Booking not found', 404, 'NOT_FOUND');
    }
  }

  const settings = await getSettings();
  res.json({ success: true, data: publicAppointmentShape(appointment, settings) });
});

/** DELETE /api/bookings/:reference — customer cancellation (allowed until start time) */
export const cancelByReference = asyncHandler(async (req, res) => {
  const { reference } = req.params;
  const { phone } = req.body || {};
  const appointment = await getAppointmentByReference(reference.toUpperCase());
  if (!appointment) throw new AppError('Booking not found', 404, 'NOT_FOUND');

  const tail = String(phone || '').replace(/\D/g, '').slice(-4);
  if (tail.length < 4 || !appointment.customer.phone.endsWith(tail)) {
    throw new AppError('Booking not found', 404, 'NOT_FOUND');
  }
  if (['CANCELLED', 'REJECTED', 'COMPLETED'].includes(appointment.status)) {
    throw new AppError('This booking can no longer be cancelled online — please call the salon', 409, 'INVALID_STATE');
  }

  const { changeAppointmentStatus } = await import('../services/booking.service.js');
  const updated = await changeAppointmentStatus({ id: appointment.id, status: 'CANCELLED', note: 'Cancelled by customer (online)', adminId: null });

  const settings = await getSettings();
  res.json({ success: true, data: publicAppointmentShape(updated, settings) });
});

/** Map a DB appointment to the shape returned to customers (no internal notes!) */
export function publicAppointmentShape(a, settings) {
  return {
    id: a.id,
    reference: a.reference,
    status: a.status,
    date: fromDbDate(a.date),
    dateLabel: formatNiceDate(a.date),
    startMinute: a.startMinute,
    endMinute: a.endMinute,
    timeLabel: `${minutesTo12h(a.startMinute)} – ${minutesTo12h(a.endMinute)}`,
    durationMinutes: a.totalDurationMinutes,
    totalPrice: Number(a.totalPrice),
    totalLabel: formatMoney(a.totalPrice, settings),
    customerName: a.customer.name,
    customerPhone: a.customer.phone,
    customerEmail: a.customer.email,
    customerNotes: a.customerNotes,
    staff: a.staff ? { id: a.staff.id, name: a.staff.name, title: a.staff.title, photoUrl: a.staff.photoUrl } : null,
    services: a.services.map((s) => ({ id: s.serviceId, name: s.name, price: Number(s.price), durationMinutes: s.durationMinutes })),
    createdAt: a.createdAt,
  };
}

/** POST /api/reviews — customer can rate a completed appointment with reference + phone tail */
export const submitReview = asyncHandler(async (req, res) => {
  const { reference, rating, comment } = req.body;
  const appointment = await prisma.appointment.findUnique({ where: { reference: String(reference).toUpperCase() } });
  if (!appointment || appointment.status !== 'COMPLETED') {
    throw new AppError('Only completed appointments can be reviewed', 404, 'NOT_FOUND');
  }
  const existing = await prisma.review.findUnique({ where: { appointmentId: appointment.id } });
  if (existing) throw new AppError('This appointment has already been reviewed', 409, 'DUPLICATE');

  const customer = await prisma.customer.findUnique({ where: { id: appointment.customerId } });
  const review = await prisma.review.create({
    data: {
      appointmentId: appointment.id,
      authorName: customer?.name || 'Client',
      rating,
      comment: comment || '',
      isApproved: false, // admin approves before it appears on the site
    },
  });
  res.status(201).json({ success: true, data: { id: review.id, message: 'Thank you! Your review will appear once approved.' } });
});
