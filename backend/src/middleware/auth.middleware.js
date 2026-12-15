import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

/**
 * Authentication middleware.
 * The admin JWT is stored in an HTTP-only cookie (SameSite=Lax in dev, None+Secure in prod
 * when the frontend is on a different site). We also accept `Authorization: Bearer ...`
 * for API tooling/tests (optional, same token, same checks).
 */

export function signAdminToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email, name: user.name },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  );
}

export function setAuthCookie(res, token) {
  const opts = {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.crossSiteCookies ? 'None' : 'Lax',
    path: '/',
    maxAge: 12 * 60 * 60 * 1000,
  };
  res.cookie(env.cookieName, token, opts);
}

export function clearAuthCookie(res) {
  res.clearCookie(env.cookieName, { httpOnly: true, secure: env.isProd, sameSite: env.crossSiteCookies ? 'None' : 'Lax', path: '/' });
}

function extractToken(req) {
  if (req.cookies?.[env.cookieName]) return req.cookies[env.cookieName];
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
}

/** Require a valid admin session. Attaches req.admin. */
export async function requireAdmin(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new AppError('Session expired — please sign in again', 401, 'TOKEN_INVALID');
    }

    const user = await prisma.adminUser.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) throw new AppError('Account is disabled', 401, 'ACCOUNT_DISABLED');

    req.admin = { id: user.id, email: user.email, name: user.name, role: user.role };
    next();
  } catch (err) {
    next(err);
  }
}

/** Require one of the given roles (in addition to being authenticated) */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.admin) return next(new AppError('Authentication required', 401, 'UNAUTHENTICATED'));
    if (!roles.includes(req.admin.role)) return next(new AppError('You do not have permission to do that', 403, 'FORBIDDEN'));
    next();
  };
}
