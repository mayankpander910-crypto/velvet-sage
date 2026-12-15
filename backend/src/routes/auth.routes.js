import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, logout, me, changePassword, csrf } from '../controllers/auth.controller.js';
import { csrfProtect } from '../middleware/csrf.middleware.js';
import { requireAdmin } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { loginSchema, changePasswordSchema } from '../validators/schemas.js';

const router = Router();

// Brute-force protection: 10 attempts / 15 min / IP for login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many sign-in attempts — please wait a few minutes and try again.' } },
});

router.get('/csrf', csrf);
router.post('/login', loginLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.get('/me', requireAdmin, me);
router.post('/change-password', requireAdmin, csrfProtect, validate(changePasswordSchema), changePassword);

export default router;
