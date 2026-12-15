import { prisma } from '../config/prisma.js';
import { asyncHandler, AppError } from '../utils/AppError.js';
import { getSettings, updateSettings, DEFAULT_SETTINGS, formatMoney } from '../services/settings.service.js';
import { changeAppointmentStatus, rescheduleAppointment, appointmentInclude } from '../services/booking.service.js';
import { notifyAppointment, dispatchPending, dispatchNotification } from '../services/notification.service.js';
import { toDbDate, fromDbDate, minutesTo12h, formatNiceDate, todayInTz, nowMinutesInTz, addDays } from '../utils/time.js';
import { publicAppointmentShape } from './booking.controller.js';

const adminAppointmentShape = (a, settings) => ({
  ...publicAppointmentShape(a, settings),
  internalNotes: a.internalNotes,
  bufferMinutes: a.bufferMinutes,
  statusHistory: a.statusHistory?.map((h) => ({
    id: h.id, from: h.fromStatus, to: h.toStatus, note: h.note, at: h.createdAt, by: h.changedBy?.name || 'System',
  })) || [],
  notifications: a.notifications?.map((n) => ({
    id: n.id, type: n.type, status: n.status, attempts: n.attempts, lastError: n.lastError, createdAt: n.createdAt, sentAt: n.sentAt,
  })) || [],
});

/* ─────────────────────────── Dashboard ─────────────────────────── */

export const dashboard = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  const todayStr = todayInTz(settings.timezone);
  const todayDb = toDbDate(todayStr);
  const nowMin = nowMinutesInTz(settings.timezone);

  const [total, todayCount, pending, confirmed, cancelled, completed, upcoming, revenueAgg, todayList, recent] = await Promise.all([
    prisma.appointment.count(),
    prisma.appointment.count({ where: { date: todayDb, status: { in: ['PENDING', 'CONFIRMED', 'COMPLETED'] } } }),
    prisma.appointment.count({ where: { status: 'PENDING' } }),
    prisma.appointment.count({ where: { status: 'CONFIRMED' } }),
    prisma.appointment.count({ where: { status: { in: ['CANCELLED', 'REJECTED'] } } }),
    prisma.appointment.count({ where: { status: 'COMPLETED' } }),
    prisma.appointment.count({ where: { date: { gte: todayDb }, status: { in: ['PENDING', 'CONFIRMED'] } } }),
    prisma.appointment.aggregate({
      _sum: { totalPrice: true },
      where: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
    }),
    prisma.appointment.findMany({
      where: { date: todayDb },
      include: appointmentInclude(),
      orderBy: { startMinute: 'asc' },
    }),
    prisma.appointment.findMany({
      include: appointmentInclude(),
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
  ]);

  // Revenue for the last 6 months (confirmed + completed), grouped by month in JS
  const sixMonthsAgo = addDays(todayDb, -183);
  const revRows = await prisma.appointment.findMany({
    where: { date: { gte: sixMonthsAgo }, status: { in: ['CONFIRMED', 'COMPLETED'] } },
    select: { date: true, totalPrice: true },
  });
  const monthly = {};
  for (const r of revRows) {
    const key = fromDbDate(r.date).slice(0, 7);
    monthly[key] = (monthly[key] || 0) + Number(r.totalPrice);
  }

  res.json({
    success: true,
    data: {
      stats: {
        total, today: todayCount, pending, confirmed, cancelled, completed, upcoming,
        revenue: Number(revenueAgg._sum.totalPrice || 0),
        revenueLabel: formatMoney(revenueAgg._sum.totalPrice || 0, settings),
      },
      todayAppointments: todayList.map((a) => adminAppointmentShape(a, settings)),
      recent: recent.map((a) => adminAppointmentShape(a, settings)),
      revenueByMonth: Object.entries(monthly).sort().map(([month, amount]) => ({ month, amount })),
      nowMinute: nowMin,
      today: todayStr,
      whatsappLive: (await import('../services/whatsapp.service.js')).whatsappConfig().live,
      failedNotifications: await prisma.notificationLog.count({ where: { status: 'FAILED' } }),
      pendingReviews: await prisma.review.count({ where: { isApproved: false, isShowcase: false } }),
      unreadMessages: await prisma.contactMessage.count({ where: { isRead: false } }),
      gallery: await prisma.galleryImage.count({ where: { isActive: true } }),
    },
  });
});

/* ─────────────────────────── Bookings ─────────────────────────── */

export const listBookings = asyncHandler(async (req, res) => {
  const { status, from, to, q, page = '1', limit = '20' } = req.query;
  const settings = await getSettings();
  const take = Math.min(Number(limit) || 20, 100);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

  const where = {};
  if (status && status !== 'ALL') where.status = status;
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = toDbDate(from);
    if (to) where.date.lte = toDbDate(to);
  }
  if (q) {
    const term = String(q).trim();
    const digits = term.replace(/\D/g, '');
    where.OR = [
      { customer: { name: { contains: term, mode: 'insensitive' } } },
      { reference: { contains: term.replace(/^#/, ''), mode: 'insensitive' } },
      ...(digits.length >= 3 ? [{ customer: { phone: { contains: digits } } }] : []),
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.appointment.findMany({
      where,
      include: appointmentInclude(),
      orderBy: [{ date: 'desc' }, { startMinute: 'desc' }],
      take, skip,
    }),
    prisma.appointment.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      items: rows.map((a) => adminAppointmentShape(a, settings)),
      total,
      page: Math.max(Number(page) || 1, 1),
      pages: Math.max(Math.ceil(total / take), 1),
    },
  });
});

export const getBooking = asyncHandler(async (req, res) => {
  const appt = await prisma.appointment.findUnique({ where: { id: req.params.id }, include: appointmentInclude() });
  if (!appt) throw new AppError('Appointment not found', 404, 'NOT_FOUND');
  const settings = await getSettings();
  res.json({ success: true, data: adminAppointmentShape(appt, settings) });
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const updated = await changeAppointmentStatus({ id: req.params.id, status, note, adminId: req.admin.id });
  const settings = await getSettings();
  res.json({ success: true, data: adminAppointmentShape(updated, settings) });
});

export const rescheduleBooking = asyncHandler(async (req, res) => {
  const { date, startMinute, staffId, note } = req.body;
  const updated = await rescheduleAppointment({ id: req.params.id, date, startMinute: Number(startMinute), staffId, note, adminId: req.admin.id });
  const settings = await getSettings();
  res.json({ success: true, data: adminAppointmentShape(updated, settings) });
});

export const updateInternalNotes = asyncHandler(async (req, res) => {
  const appt = await prisma.appointment.update({
    where: { id: req.params.id },
    data: { internalNotes: req.body.internalNotes || null },
    include: appointmentInclude(),
  });
  const settings = await getSettings();
  res.json({ success: true, data: adminAppointmentShape(appt, settings) });
});

/** POST /api/admin/bookings/:id/notify — resend the current status notification */
export const resendNotification = asyncHandler(async (req, res) => {
  const appt = await prisma.appointment.findUnique({ where: { id: req.params.id }, include: appointmentInclude() });
  if (!appt) throw new AppError('Appointment not found', 404, 'NOT_FOUND');
  const map = {
    PENDING: 'NEW_BOOKING', CONFIRMED: 'BOOKING_CONFIRMED', CANCELLED: 'BOOKING_CANCELLED',
    REJECTED: 'BOOKING_REJECTED', COMPLETED: 'BOOKING_COMPLETED', NO_SHOW: 'BOOKING_NO_SHOW',
  };
  const log = await notifyAppointment(map[appt.status] || 'NEW_BOOKING', appt, `resend-${Date.now()}`);
  res.json({ success: true, data: { status: log?.status || 'PENDING' } });
});

/* ─────────────────────────── Services ─────────────────────────── */

export const adminListServices = asyncHandler(async (_req, res) => {
  const cats = await prisma.serviceCategory.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      services: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { staff: { select: { staffId: true } }, _count: { select: { appointments: true } } } },
    },
  });
  res.json({ success: true, data: cats });
});

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Math.random().toString(36).slice(2, 6);

export const createService = asyncHandler(async (req, res) => {
  const b = req.body;
  const service = await prisma.service.create({
    data: {
      name: b.name, slug: slugify(b.name), categoryId: b.categoryId, description: b.description,
      price: b.price, durationMinutes: b.durationMinutes, bufferMinutes: b.bufferMinutes ?? null,
      imageUrl: b.imageUrl || null, isActive: b.isActive ?? true, isFeatured: b.isFeatured ?? false,
      sortOrder: b.sortOrder ?? 0,
    },
  });
  res.status(201).json({ success: true, data: service });
});

export const updateService = asyncHandler(async (req, res) => {
  const b = req.body;
  const service = await prisma.service.update({
    where: { id: req.params.id },
    data: {
      ...(b.name !== undefined && { name: b.name }),
      ...(b.categoryId !== undefined && { categoryId: b.categoryId }),
      ...(b.description !== undefined && { description: b.description }),
      ...(b.price !== undefined && { price: b.price }),
      ...(b.durationMinutes !== undefined && { durationMinutes: b.durationMinutes }),
      ...(b.bufferMinutes !== undefined && { bufferMinutes: b.bufferMinutes ?? null }),
      ...(b.imageUrl !== undefined && { imageUrl: b.imageUrl || null }),
      ...(b.isActive !== undefined && { isActive: b.isActive }),
      ...(b.isFeatured !== undefined && { isFeatured: b.isFeatured }),
      ...(b.sortOrder !== undefined && { sortOrder: b.sortOrder }),
    },
  });
  res.json({ success: true, data: service });
});

export const deleteService = asyncHandler(async (req, res) => {
  // Soft delete: deactivate (history stays intact)
  await prisma.service.update({ where: { id: req.params.id }, data: { isActive: false } });
  res.json({ success: true, data: { message: 'Service deactivated' } });
});

export const createCategory = asyncHandler(async (req, res) => {
  const b = req.body;
  const category = await prisma.serviceCategory.create({
    data: { name: b.name, slug: slugify(b.name), description: b.description || null, imageUrl: b.imageUrl || null, sortOrder: b.sortOrder ?? 0, isActive: b.isActive ?? true },
  });
  res.status(201).json({ success: true, data: category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const b = req.body;
  const category = await prisma.serviceCategory.update({
    where: { id: req.params.id },
    data: {
      ...(b.name !== undefined && { name: b.name }),
      ...(b.description !== undefined && { description: b.description || null }),
      ...(b.imageUrl !== undefined && { imageUrl: b.imageUrl || null }),
      ...(b.sortOrder !== undefined && { sortOrder: b.sortOrder }),
      ...(b.isActive !== undefined && { isActive: b.isActive }),
    },
  });
  res.json({ success: true, data: category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const count = await prisma.service.count({ where: { categoryId: req.params.id, isActive: true } });
  if (count > 0) throw new AppError('Move or deactivate the services in this category first', 409, 'CATEGORY_NOT_EMPTY');
  await prisma.serviceCategory.update({ where: { id: req.params.id }, data: { isActive: false } });
  res.json({ success: true, data: { message: 'Category deactivated' } });
});

/* ─────────────────────────── Staff ─────────────────────────── */

export const adminListStaff = asyncHandler(async (_req, res) => {
  const staff = await prisma.staff.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      services: { select: { serviceId: true } },
      workingHours: true,
      timeOff: { where: { date: { gte: toDbDate(todayInTz((await getSettings()).timezone)) } }, orderBy: { date: 'asc' } },
      _count: { select: { appointments: true } },
    },
  });
  res.json({
    success: true,
    data: staff.map((s) => ({
      id: s.id, name: s.name, title: s.title, bio: s.bio, photoUrl: s.photoUrl, email: s.email, phone: s.phone,
      isActive: s.isActive, sortOrder: s.sortOrder, serviceIds: s.services.map((x) => x.serviceId),
      workingHours: s.workingHours.map((w) => ({ dayOfWeek: w.dayOfWeek, startMinute: w.startMinute, endMinute: w.endMinute })),
      timeOff: s.timeOff.map((t) => ({ id: t.id, date: fromDbDate(t.date), startMinute: t.startMinute, endMinute: t.endMinute, reason: t.reason })),
      appointmentCount: s._count.appointments,
    })),
  });
});

export const createStaff = asyncHandler(async (req, res) => {
  const b = req.body;
  const staff = await prisma.staff.create({
    data: {
      name: b.name, title: b.title, bio: b.bio || null, photoUrl: b.photoUrl || null, email: b.email || null,
      phone: b.phone || null, isActive: b.isActive ?? true, sortOrder: b.sortOrder ?? 0,
      services: b.serviceIds?.length ? { create: b.serviceIds.map((serviceId) => ({ serviceId })) } : undefined,
      // Default working hours: closed Sunday (0), 10:00–19:00 on other days
      workingHours: {
        create: [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, startMinute: 600, endMinute: 1140 })),
      },
    },
  });
  res.status(201).json({ success: true, data: staff });
});

export const updateStaff = asyncHandler(async (req, res) => {
  const b = req.body;
  const id = req.params.id;
  const staff = await prisma.$transaction(async (tx) => {
    const updated = await tx.staff.update({
      where: { id },
      data: {
        ...(b.name !== undefined && { name: b.name }),
        ...(b.title !== undefined && { title: b.title }),
        ...(b.bio !== undefined && { bio: b.bio || null }),
        ...(b.photoUrl !== undefined && { photoUrl: b.photoUrl || null }),
        ...(b.email !== undefined && { email: b.email || null }),
        ...(b.phone !== undefined && { phone: b.phone || null }),
        ...(b.isActive !== undefined && { isActive: b.isActive }),
        ...(b.sortOrder !== undefined && { sortOrder: b.sortOrder }),
      },
    });
    if (Array.isArray(b.serviceIds)) {
      await tx.staffService.deleteMany({ where: { staffId: id } });
      if (b.serviceIds.length) {
        await tx.staffService.createMany({ data: b.serviceIds.map((serviceId) => ({ staffId: id, serviceId })) });
      }
    }
    return updated;
  });
  res.json({ success: true, data: staff });
});

export const deleteStaff = asyncHandler(async (req, res) => {
  await prisma.staff.update({ where: { id: req.params.id }, data: { isActive: false } });
  res.json({ success: true, data: { message: 'Staff member deactivated' } });
});

export const setStaffHours = asyncHandler(async (req, res) => {
  const { hours, timeOff } = req.body;
  const id = req.params.id;
  await prisma.$transaction(async (tx) => {
    await tx.staffWorkingHour.deleteMany({ where: { staffId: id, dayOfWeek: { in: hours.map((h) => h.dayOfWeek) } } });
    const working = hours.filter((h) => h.isWorking);
    if (working.length) {
      await tx.staffWorkingHour.createMany({
        data: working.map((h) => ({ staffId: id, dayOfWeek: h.dayOfWeek, startMinute: h.startMinute, endMinute: h.endMinute })),
      });
    }
    if (Array.isArray(timeOff)) {
      await tx.staffTimeOff.deleteMany({ where: { staffId: id } });
      if (timeOff.length) {
        await tx.staffTimeOff.createMany({
          data: timeOff.map((t) => ({
            staffId: id, date: toDbDate(t.date),
            startMinute: t.startMinute ?? null, endMinute: t.endMinute ?? null, reason: t.reason || null,
          })),
        });
      }
    }
  });
  res.json({ success: true, data: { message: 'Working hours updated' } });
});

/* ─────────────────────────── Availability admin ─────────────────────────── */

export const getSalonHours = asyncHandler(async (_req, res) => {
  const hours = await prisma.salonHour.findMany({ orderBy: { dayOfWeek: 'asc' } });
  res.json({ success: true, data: hours });
});

export const setSalonHours = asyncHandler(async (req, res) => {
  const { hours } = req.body;
  await prisma.$transaction(
    hours.map((h) =>
      prisma.salonHour.upsert({
        where: { dayOfWeek: h.dayOfWeek },
        update: { isClosed: h.isClosed, openMinute: h.openMinute, closeMinute: h.closeMinute },
        create: { dayOfWeek: h.dayOfWeek, isClosed: h.isClosed, openMinute: h.openMinute, closeMinute: h.closeMinute },
      }),
    ),
  );
  res.json({ success: true, data: await prisma.salonHour.findMany({ orderBy: { dayOfWeek: 'asc' } }) });
});

export const listBlockedTimes = asyncHandler(async (_req, res) => {
  const rows = await prisma.blockedTime.findMany({ orderBy: [{ date: 'asc' }, { startMinute: 'asc' }] });
  res.json({
    success: true,
    data: rows.map((b) => ({
      id: b.id, date: fromDbDate(b.date), startMinute: b.startMinute, endMinute: b.endMinute, reason: b.reason, allDay: b.startMinute == null,
      createdBy: b.createdById ? 'admin' : null,
    })),
  });
});

export const createBlockedTime = asyncHandler(async (req, res) => {
  const { date, allDay, startMinute, endMinute, reason } = req.body;
  const row = await prisma.blockedTime.create({
    data: {
      date: toDbDate(date),
      startMinute: allDay ? null : startMinute,
      endMinute: allDay ? null : endMinute,
      reason: reason || null,
      createdById: req.admin.id,
    },
  });
  res.status(201).json({ success: true, data: { id: row.id, date: fromDbDate(row.date), startMinute: row.startMinute, endMinute: row.endMinute, reason: row.reason, allDay: row.startMinute == null } });
});

export const deleteBlockedTime = asyncHandler(async (req, res) => {
  await prisma.blockedTime.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

/* ─────────────────────────── Settings ─────────────────────────── */

export const getAdminSettings = asyncHandler(async (_req, res) => {
  const settings = await getSettings({ fresh: true });
  const env = (await import('../config/env.js')).env;
  res.json({
    success: true,
    data: {
      settings,
      whatsapp: {
        mode: env.whatsapp.mode,
        configured: Boolean(env.whatsapp.phoneNumberId && env.whatsapp.accessToken),
        live: (await import('../services/whatsapp.service.js')).whatsappConfig().live,
        graphVersion: env.whatsapp.graphVersion,
        templates: env.whatsapp.templates,
        // Never expose the token itself
        hasAccessToken: Boolean(env.whatsapp.accessToken),
        hasPhoneNumberId: Boolean(env.whatsapp.phoneNumberId),
      },
    },
  });
});

export const putAdminSettings = asyncHandler(async (req, res) => {
  const settings = await updateSettings(req.body);
  // Normalised WhatsApp number: digits only
  res.json({ success: true, data: settings });
});

/* ─────────────────────────── Notifications ─────────────────────────── */

export const listNotifications = asyncHandler(async (req, res) => {
  const { status, page = '1', limit = '25' } = req.query;
  const take = Math.min(Number(limit) || 25, 100);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take;
  const where = status && status !== 'ALL' ? { status } : {};
  const [rows, total] = await Promise.all([
    prisma.notificationLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take, skip,
      include: { appointment: { select: { reference: true } } },
    }),
    prisma.notificationLog.count({ where }),
  ]);
  res.json({
    success: true,
    data: {
      items: rows.map((n) => ({
        id: n.id, type: n.type, status: n.status, attempts: n.attempts, lastError: n.lastError,
        recipient: n.recipient, renderedText: n.renderedText, createdAt: n.createdAt, sentAt: n.sentAt,
        appointmentRef: n.appointment?.reference || null,
      })),
      total, page: Math.max(Number(page) || 1, 1), pages: Math.max(Math.ceil(total / take), 1),
    },
  });
});

export const retryNotification = asyncHandler(async (req, res) => {
  const log = await prisma.notificationLog.findUnique({ where: { id: req.params.id } });
  if (!log) throw new AppError('Notification not found', 404, 'NOT_FOUND');
  // Allow manual retry: reset to PENDING if FAILED
  if (log.status === 'FAILED') await prisma.notificationLog.update({ where: { id: log.id }, data: { status: 'PENDING', attempts: 0 } });
  const updated = await dispatchNotification(log.id);
  res.json({ success: true, data: { id: updated.id, status: updated.status, lastError: updated.lastError } });
});

export const retryAllPending = asyncHandler(async (_req, res) => {
  await prisma.notificationLog.updateMany({ where: { status: 'FAILED' }, data: { status: 'PENDING', attempts: 0 } });
  const results = await dispatchPending();
  res.json({ success: true, data: { processed: results.length } });
});

/* ─────────────────────────── Gallery ─────────────────────────── */

export const adminListGallery = asyncHandler(async (_req, res) => {
  const items = await prisma.galleryImage.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] });
  res.json({ success: true, data: items });
});

export const createGalleryImage = asyncHandler(async (req, res) => {
  const { url, alt, category, sortOrder, isActive } = req.body;
  const img = await prisma.galleryImage.create({ data: { url, alt: alt || null, category: category || null, sortOrder: sortOrder ?? 0, isActive: isActive ?? true } });
  res.status(201).json({ success: true, data: img });
});

export const deleteGalleryImage = asyncHandler(async (req, res) => {
  await prisma.galleryImage.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

/* ─────────────────────────── Reviews ─────────────────────────── */

export const adminListReviews = asyncHandler(async (_req, res) => {
  const rows = await prisma.review.findMany({
    orderBy: [{ isShowcase: 'asc' }, { createdAt: 'desc' }],
    include: { appointment: { select: { reference: true, customer: { select: { name: true } } } } },
  });
  res.json({ success: true, data: rows });
});

export const updateReview = asyncHandler(async (req, res) => {
  const { isApproved, isShowcase, sortOrder } = req.body;
  const row = await prisma.review.update({
    where: { id: req.params.id },
    data: {
      ...(isApproved !== undefined && { isApproved }),
      ...(isShowcase !== undefined && { isShowcase }),
      ...(sortOrder !== undefined && { sortOrder }),
    },
  });
  res.json({ success: true, data: row });
});

export const deleteReview = asyncHandler(async (req, res) => {
  await prisma.review.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

/* ─────────────────────────── Contact messages ─────────────────────────── */

export const listContactMessages = asyncHandler(async (_req, res) => {
  const rows = await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  res.json({ success: true, data: rows });
});

export const markContactRead = asyncHandler(async (req, res) => {
  const row = await prisma.contactMessage.update({ where: { id: req.params.id }, data: { isRead: true } });
  res.json({ success: true, data: row });
});

/* ─────────────────────────── Admin users ─────────────────────────── */

export const listAdmins = asyncHandler(async (_req, res) => {
  const users = await prisma.adminUser.findMany({ select: { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true }, orderBy: { createdAt: 'asc' } });
  res.json({ success: true, data: users });
});

export const createAdmin = asyncHandler(async (req, res) => {
  const bcrypt = (await import('bcryptjs')).default;
  const { email, name, password, role } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.adminUser.create({
    data: { email: email.toLowerCase(), name, passwordHash, role: role || 'ADMIN' },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });
  res.status(201).json({ success: true, data: user });
});

export const toggleAdmin = asyncHandler(async (req, res) => {
  const user = await prisma.adminUser.findUnique({ where: { id: req.params.id } });
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  if (user.id === req.admin.id) throw new AppError('You cannot disable your own account', 400, 'SELF_DISABLE');
  const updated = await prisma.adminUser.update({ where: { id: user.id }, data: { isActive: !user.isActive }, select: { id: true, email: true, name: true, role: true, isActive: true } });
  res.json({ success: true, data: updated });
});

export { DEFAULT_SETTINGS, minutesTo12h, formatNiceDate };
