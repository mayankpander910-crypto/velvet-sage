import { Router } from 'express';
import { put } from '@vercel/blob';
import { requireAdmin, requireRole } from '../middleware/auth.middleware.js';
import { csrfProtect } from '../middleware/csrf.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { hasBlobStorage, uploadImage } from '../middleware/upload.middleware.js';
import {
  serviceSchema, categorySchema, staffSchema, staffHoursSchema, salonHoursSchema,
  blockedTimeSchema, statusChangeSchema, rescheduleSchema, internalNoteSchema,
  settingsSchema, adminCreateSchema,
} from '../validators/schemas.js';
import * as admin from '../controllers/admin.controller.js';

const router = Router();

// Everything below requires an authenticated admin session.
// CSRF: unsafe methods must echo the readable vs_csrf cookie in X-CSRF-Token.
router.use(requireAdmin, csrfProtect);

/* Dashboard */
router.get('/dashboard', admin.dashboard);

/* Bookings */
router.get('/bookings', admin.listBookings);
router.get('/bookings/:id', admin.getBooking);
router.patch('/bookings/:id/status', validate(statusChangeSchema), admin.updateBookingStatus);
router.patch('/bookings/:id/reschedule', validate(rescheduleSchema), admin.rescheduleBooking);
router.patch('/bookings/:id/notes', validate(internalNoteSchema), admin.updateInternalNotes);
router.post('/bookings/:id/notify', admin.resendNotification);

/* Services & categories */
router.get('/services', admin.adminListServices);
router.post('/services', validate(serviceSchema), admin.createService);
router.patch('/services/:id', validate(serviceSchema.partial()), admin.updateService);
router.delete('/services/:id', admin.deleteService);
router.post('/categories', validate(categorySchema), admin.createCategory);
router.patch('/categories/:id', validate(categorySchema.partial()), admin.updateCategory);
router.delete('/categories/:id', admin.deleteCategory);

/* Staff */
router.get('/staff', admin.adminListStaff);
router.post('/staff', validate(staffSchema), admin.createStaff);
router.patch('/staff/:id', validate(staffSchema.partial()), admin.updateStaff);
router.delete('/staff/:id', admin.deleteStaff);
router.put('/staff/:id/hours', validate(staffHoursSchema), admin.setStaffHours);

/* Availability */
router.get('/salon-hours', admin.getSalonHours);
router.put('/salon-hours', validate(salonHoursSchema), admin.setSalonHours);
router.get('/blocked-times', admin.listBlockedTimes);
router.post('/blocked-times', validate(blockedTimeSchema), admin.createBlockedTime);
router.delete('/blocked-times/:id', admin.deleteBlockedTime);

/* Settings */
router.get('/settings', admin.getAdminSettings);
router.put('/settings', validate(settingsSchema), admin.putAdminSettings);

/* Notifications */
router.get('/notifications', admin.listNotifications);
router.post('/notifications/:id/retry', admin.retryNotification);
router.post('/notifications/retry-all', admin.retryAllPending);

/* Gallery */
router.get('/gallery', admin.adminListGallery);
router.post('/gallery', admin.createGalleryImage);
router.delete('/gallery/:id', admin.deleteGalleryImage);

/* Reviews */
router.get('/reviews', admin.adminListReviews);
router.patch('/reviews/:id', admin.updateReview);
router.delete('/reviews/:id', admin.deleteReview);

/* Contact messages */
router.get('/contact-messages', admin.listContactMessages);
router.patch('/contact-messages/:id/read', admin.markContactRead);

/* Admin users (SUPER_ADMIN only) */
router.get('/admins', requireRole('SUPER_ADMIN'), admin.listAdmins);
router.post('/admins', requireRole('SUPER_ADMIN'), validate(adminCreateSchema), admin.createAdmin);
router.patch('/admins/:id/toggle', requireRole('SUPER_ADMIN'), admin.toggleAdmin);

/* Image upload (multipart) → returns public URL */
router.post('/upload', uploadImage.single('image'), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ success: false, error: { code: 'NO_FILE', message: 'No image provided' } });

  if (process.env.VERCEL && !hasBlobStorage) {
    return res.status(503).json({
      success: false,
      error: { code: 'UPLOAD_STORAGE_NOT_CONFIGURED', message: 'Connect a Vercel Blob store to enable image uploads' },
    });
  }

  if (hasBlobStorage) {
    try {
      const blob = await put(req.file.originalname, req.file.buffer, {
        access: 'public',
        addRandomSuffix: true,
        contentType: req.file.mimetype,
      });
      return res.status(201).json({ success: true, data: { url: blob.url } });
    } catch (error) {
      return next(error);
    }
  }

  const url = `/uploads/${req.file.filename}`;
  res.status(201).json({ success: true, data: { url } });
});

export default router;
