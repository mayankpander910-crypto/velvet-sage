import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { validate } from '../middleware/validate.middleware.js';
import {
  availabilityQuerySchema, monthQuerySchema, createBookingSchema, contactSchema, reviewSchema,
} from '../validators/schemas.js';
import * as catalog from '../controllers/catalog.controller.js';
import * as availability from '../controllers/availability.controller.js';
import * as bookings from '../controllers/booking.controller.js';
import * as contact from '../controllers/contact.controller.js';

const router = Router();

/* Catalog (public) */
router.get('/catalog/services', catalog.listServices);
router.get('/catalog/staff', catalog.listStaff);
router.get('/catalog/settings', catalog.publicSettings);
router.get('/catalog/hours', catalog.publicHours);
router.get('/catalog/gallery', catalog.publicGallery);
router.get('/catalog/reviews', catalog.publicReviews);

/* Availability (public, read-only) */
router.get('/availability', validate(availabilityQuerySchema, 'query'), availability.day);
router.get('/availability/month', validate(monthQuerySchema, 'query'), availability.month);

/* Bookings (public) */
const bookingLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 12, // generous for a family booking together; blocks scripted abuse
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many booking attempts — please wait a few minutes.' } },
});

router.post('/bookings', bookingLimiter, validate(createBookingSchema), bookings.create);
router.get('/bookings/:reference', bookings.lookup);
router.post('/bookings/:reference/cancel', bookingLimiter, bookings.cancelByReference);
router.post('/reviews', bookingLimiter, validate(reviewSchema), bookings.submitReview);

/* Contact */
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many messages — please try again later.' } },
});
router.post('/contact', contactLimiter, validate(contactSchema), contact.submit);

export default router;
