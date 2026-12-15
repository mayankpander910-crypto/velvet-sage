import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { signAdminToken, setAuthCookie, clearAuthCookie } from '../middleware/auth.middleware.js';
import { issueCsrfToken, clearCsrfToken } from '../middleware/csrf.middleware.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

/** POST /api/auth/login — email + password, bcrypt compare, HTTP-only cookie */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.adminUser.findUnique({ where: { email: email.toLowerCase() } });
  // Constant-time-ish: always run a compare so response timing doesn't reveal whether
  // the email exists.
  const hash = user?.passwordHash || '$2a$12$C6UzMDM.H6dfI/f/IKcEeO7Xk9nQ2Zl1sE3R0q1n0VJm9rDl1qO4e';
  const ok = await bcrypt.compare(password, hash).catch(() => false);

  if (!user || !ok) throw new AppError('Email or password is incorrect', 401, 'INVALID_CREDENTIALS');
  if (!user.isActive) throw new AppError('This account has been disabled', 403, 'ACCOUNT_DISABLED');

  const token = signAdminToken(user);
  setAuthCookie(res, token);
  const csrfToken = issueCsrfToken(res);
  await prisma.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  res.json({
    success: true,
    data: { id: user.id, email: user.email, name: user.name, role: user.role },
    csrfToken,
  });
});

/** POST /api/auth/logout */
export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  clearCsrfToken(res);
  res.json({ success: true });
});

/** GET /api/auth/csrf — returns (and re-issues) the readable CSRF cookie for SPA boot */
export const csrf = asyncHandler(async (_req, res) => {
  const csrfToken = issueCsrfToken(res);
  res.json({ success: true, data: { csrfToken } });
});

/** GET /api/auth/me — current admin from cookie */
export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.admin });
});

/** POST /api/auth/change-password */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await prisma.adminUser.findUnique({ where: { id: req.admin.id } });
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw new AppError('Current password is incorrect', 400, 'WRONG_PASSWORD');

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.adminUser.update({ where: { id: user.id }, data: { passwordHash } });
  res.json({ success: true, data: { message: 'Password updated' } });
});
