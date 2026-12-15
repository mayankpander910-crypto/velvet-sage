import { prisma } from '../config/prisma.js';
import { getSettings, formatMoney } from './settings.service.js';
import { assertSlotBookable } from './availability.service.js';
import { notifyAppointment } from './notification.service.js';
import { AppError } from '../utils/AppError.js';
import { toDbDate, fromDbDate, minutesTo12h, formatNiceDate } from '../utils/time.js';

/**
 * Booking service — all writes to appointments flow through here.
 *
 * Double-booking protection:
 *  1. The create runs in a serializable transaction.
 *  2. Inside the transaction we re-validate the slot with `assertSlotBookable`
 *     against fresh data (existing appointments use a row-level advisory lock on
 *     (staffId, date) via pg_advisory_xact_lock so two concurrent requests for the
 *     same staff member + date are serialised by PostgreSQL itself).
 *  3. As a final belt-and-braces, a partial unique index migration prevents two
 *     active appointments starting at the same minute for the same staff member.
 */

export function makeReference() {
  // e.g. VS-8K3F2Q — human friendly, unambiguous alphabet
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `VS-${out}`;
}

/** Normalise phone to E.164-ish digits (default country code applied to 10-digit local numbers) */
export function normaliseCustomerPhone(raw, settings) {
  const cc = (settings.whatsappNumber || '').replace(/\D/g, '').slice(0, 2) || '91';
  let digits = String(raw || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  digits = digits.replace(/\D/g, '');
  if (digits.length === 10) digits = `${cc}${digits}`;
  return digits;
}

/** Load an appointment with everything needed for rendering & notifications */
export function appointmentInclude() {
  return {
    customer: true,
    staff: { select: { id: true, name: true, title: true, photoUrl: true } },
    services: { include: { service: { select: { id: true, name: true, imageUrl: true } } } },
    statusHistory: { orderBy: { createdAt: 'desc' }, include: { changedBy: { select: { name: true } } } },
    notifications: { orderBy: { createdAt: 'desc' } },
  };
}

/**
 * Create an appointment (customer-facing).
 * @returns full appointment record
 */
export async function createAppointment({ serviceIds, staffId, date, startMinute, customer, notes, source = 'web' }) {
  const settings = await getSettings();

  if (!Array.isArray(serviceIds) || serviceIds.length === 0) {
    throw new AppError('Please select at least one service', 422, 'VALIDATION');
  }
  if (serviceIds.length > settings.maxServicesPerBooking) {
    throw new AppError(`You can book at most ${settings.maxServicesPerBooking} services per appointment`, 422, 'VALIDATION');
  }

  const dateDb = toDbDate(date);
  const services = await prisma.service.findMany({
    where: { id: { in: serviceIds }, isActive: true },
    include: { staff: { select: { staffId: true } } },
  });
  if (services.length !== serviceIds.length) {
    throw new AppError('One or more selected services are unavailable', 422, 'SERVICE_UNAVAILABLE');
  }

  const totalDuration = services.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalPrice = services.reduce((sum, s) => sum + Number(s.price), 0);
  const buffer = Math.max(settings.defaultBufferMinutes || 0, ...services.map((s) => s.bufferMinutes || 0));

  // Resolve staff: if 'any', pick the first eligible staff member who can take the whole slot
  let chosenStaffId = staffId;
  if (!staffId || staffId === 'any') {
    chosenStaffId = await pickAnyStaff({ dateDb, startMinute, duration: totalDuration, buffer, serviceIds });
    if (!chosenStaffId) throw new AppError('That time is no longer available — please pick another slot', 409, 'SLOT_TAKEN');
  }

  // Does the chosen staff member offer every selected service?
  const staffServices = await prisma.staffService.findMany({ where: { staffId: chosenStaffId, serviceId: { in: serviceIds } } });
  if (staffServices.length !== serviceIds.length) {
    throw new AppError('The selected stylist does not offer one of the chosen services', 422, 'STAFF_SERVICE_MISMATCH');
  }

  const phone = normaliseCustomerPhone(customer.phone, settings);
  if (phone.length < 10) throw new AppError('Please enter a valid mobile number', 422, 'VALIDATION');

  // ---- Serialisable transaction with advisory lock --------------------------
  const created = await prisma.$transaction(async (tx) => {
    // Serialise concurrent bookings for the same staff member + calendar date.
    // pg_advisory_xact_lock is released automatically when the transaction commits.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${chosenStaffId + '|' + fromDbDate(dateDb)}))`;

    // Re-validate availability against fresh data inside the transaction.
    // `duration` excludes the buffer; `assertSlotBookable` applies `buffer` to
    // trailing overlaps automatically.
    const pureCheck = await assertSlotBookable(
      { dateDb, startMinute, duration: totalDuration, buffer, staffId: chosenStaffId },
      tx,
    );
    if (!pureCheck.ok) {
      const map = {
        SLOT_TAKEN: 'Sorry, that time slot was just taken. Please choose another time.',
        STAFF_NOT_WORKING: 'The selected stylist is not working at that time.',
        OUTSIDE_HOURS: 'That time is outside salon hours.',
        TOO_SOON: 'That time is too soon — please pick a later slot.',
        TOO_FAR: 'That date is too far in advance.',
        SALON_CLOSED: 'The salon is closed on that date.',
        SALON_BLOCKED: 'The salon is unavailable at that time.',
        STAFF_TIME_OFF: 'The selected stylist is unavailable at that time.',
        PAST_DATE: 'That date is in the past.',
      };
      throw new AppError(map[pureCheck.reason] || 'That time is no longer available', 409, pureCheck.reason);
    }

    // Upsert the customer by normalised phone
    const cust = await tx.customer.upsert({
      where: { phone },
      update: { name: customer.name, email: customer.email || null },
      create: { name: customer.name, phone, email: customer.email || null },
    });

    // Generate a unique reference (retry on the extremely unlikely collision)
    let reference = makeReference();
    for (let i = 0; i < 5; i++) {
      const clash = await tx.appointment.findUnique({ where: { reference } });
      if (!clash) break;
      reference = makeReference();
    }

    const appt = await tx.appointment.create({
      data: {
        reference,
        customerId: cust.id,
        staffId: chosenStaffId,
        date: dateDb,
        startMinute,
        endMinute: startMinute + totalDuration,
        bufferMinutes: buffer,
        totalPrice,
        totalDurationMinutes: totalDuration,
        customerNotes: notes || null,
        status: settings.autoConfirmBookings ? 'CONFIRMED' : 'PENDING',
        services: {
          create: services.map((s) => ({
            serviceId: s.id,
            name: s.name,
            price: s.price,
            durationMinutes: s.durationMinutes,
          })),
        },
        statusHistory: {
          create: [{ toStatus: settings.autoConfirmBookings ? 'CONFIRMED' : 'PENDING', note: `Created via ${source}` }],
        },
      },
      include: appointmentInclude(),
    });

    return appt;
  }, { isolationLevel: 'Serializable' });

  // Bump sortOrder not needed; notifications are fire-and-forget AFTER commit.
  // Failure here must not roll back or fail the booking.
  notifyAppointment('NEW_BOOKING', created).catch((e) => console.error('[booking] notify failed:', e.message));

  if (created.status === 'CONFIRMED') {
    notifyAppointment('BOOKING_CONFIRMED', created).catch(() => {});
  }

  return created;
}

/** Pick an available staff member for a slot (used when customer chose "any stylist") */
async function pickAnyStaff({ dateDb, startMinute, duration, buffer, serviceIds }) {
  const staffWithServices = await prisma.staff.findMany({
    where: { isActive: true, services: { some: {} } },
    include: { services: { select: { serviceId: true } } },
    orderBy: { sortOrder: 'asc' },
  });
  const eligible = staffWithServices.filter((s) => {
    const set = new Set(s.services.map((x) => x.serviceId));
    return serviceIds.every((id) => set.has(id));
  });
  for (const s of eligible) {
    const res = await assertSlotBookable({ dateDb, startMinute, duration, buffer, staffId: s.id });
    if (res.ok) return s.id;
  }
  return null;
}

export async function getAppointmentById(id) {
  return prisma.appointment.findUnique({ where: { id }, include: appointmentInclude() });
}

export async function getAppointmentByReference(reference) {
  return prisma.appointment.findUnique({ where: { reference }, include: appointmentInclude() });
}

/** Admin: change status (confirm / reject / cancel / complete / no-show) */
export async function changeAppointmentStatus({ id, status, note, adminId }) {
  const before = await prisma.appointment.findUnique({ where: { id }, include: appointmentInclude() });
  if (!before) throw new AppError('Appointment not found', 404, 'NOT_FOUND');
  if (before.status === status) return before;

  const updated = await prisma.$transaction(async (tx) => {
    const appt = await tx.appointment.update({
      where: { id },
      data: { status },
      include: appointmentInclude(),
    });
    await tx.appointmentStatusHistory.create({
      data: { appointmentId: id, fromStatus: before.status, toStatus: status, note: note || null, changedById: adminId || null },
    });
    return appt;
  });

  const map = {
    CONFIRMED: 'BOOKING_CONFIRMED',
    CANCELLED: 'BOOKING_CANCELLED',
    REJECTED: 'BOOKING_REJECTED',
    COMPLETED: 'BOOKING_COMPLETED',
    NO_SHOW: 'BOOKING_NO_SHOW',
  };
  if (map[status]) {
    notifyAppointment(map[status], updated).catch(() => {});
  }
  return updated;
}

/** Admin: reschedule date/time and/or staff */
export async function rescheduleAppointment({ id, date, startMinute, staffId, note, adminId }) {
  const before = await prisma.appointment.findUnique({ where: { id }, include: appointmentInclude() });
  if (!before) throw new AppError('Appointment not found', 404, 'NOT_FOUND');
  if (['CANCELLED', 'REJECTED', 'COMPLETED'].includes(before.status)) {
    throw new AppError('Completed, cancelled or rejected appointments cannot be rescheduled', 409, 'INVALID_STATE');
  }

  const dateDb = toDbDate(date);
  const targetStaffId = staffId || before.staffId;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${targetStaffId + '|' + fromDbDate(dateDb)}))`;

    // Availability check — exclude this appointment itself from the overlap scan
    const settings = await getSettings();
    const target = await tx.appointment.update({
      where: { id },
      data: { date: dateDb, startMinute, endMinute: startMinute + before.totalDurationMinutes, staffId: targetStaffId },
      include: appointmentInclude(),
    });

    const existing = await tx.appointment.findMany({
      where: {
        staffId: targetStaffId,
        date: dateDb,
        status: { in: ['PENDING', 'CONFIRMED', 'COMPLETED'] },
        id: { not: id },
      },
      select: { startMinute: true, endMinute: true, bufferMinutes: true },
    });
    const endMinute = startMinute + before.totalDurationMinutes;
    for (const a of existing) {
      if (startMinute < a.endMinute + (a.bufferMinutes || 0) && endMinute + target.bufferMinutes > a.startMinute) {
        throw new AppError('That slot overlaps another appointment for this stylist', 409, 'SLOT_TAKEN');
      }
    }
    void settings;

    const check = await assertSlotBookable({
      dateDb, startMinute, duration: before.totalDurationMinutes, buffer: target.bufferMinutes, staffId: targetStaffId,
    }, tx);
    if (!check.ok && check.reason !== 'SLOT_TAKEN') {
      throw new AppError('The stylist is not available at that time', 409, check.reason);
    }

    await tx.appointmentStatusHistory.create({
      data: {
        appointmentId: id,
        fromStatus: before.status,
        toStatus: before.status,
        note: note || `Rescheduled to ${fromDbDate(dateDb)} ${minutesTo12h(startMinute)}`,
        changedById: adminId || null,
      },
    });
    return target;
  }, { isolationLevel: 'Serializable' });

  notifyAppointment('BOOKING_RESCHEDULED', updated).catch(() => {});
  return updated;
}

export { formatMoney, formatNiceDate, minutesTo12h, fromDbDate };
