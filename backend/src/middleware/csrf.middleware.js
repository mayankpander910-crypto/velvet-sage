import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * CSRF protection — double-submit cookie pattern.
 *
 * The admin session lives in an HTTP-only cookie, so — as defence in depth on top of
 * SameSite — every state-changing admin/auth request must also carry the value of the
 * readable `vs_csrf` cookie in an `X-CSRF-Token` header. A cross-site attacker can
 * trigger the request (cookie rides along) but cannot read the cookie to fill the header.
 *
 * The token is issued on login (and by GET /api/auth/csrf for pre-login fetches) and
 * cleared on logout. Public customer endpoints (bookings, contact, reviews) intentionally
 * do NOT require CSRF: they are unauthenticated, rate-limited and use no cookies.
 */
export const CSRF_COOKIE = 'vs_csrf';
export const CSRF_HEADER = 'x-csrf-token';

function cookieOpts() {
  return {
    httpOnly: false, // the SPA must read it to mirror it into the header
    secure: env.isProd,
    sameSite: env.crossSiteCookies ? 'None' : 'Lax',
    path: '/',
    maxAge: 12 * 60 * 60 * 1000,
  };
}

/** Issue a fresh CSRF token (call on login). Returns the token for the JSON body too. */
export function issueCsrfToken(res) {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE, token, cookieOpts());
  return token;
}

export function clearCsrfToken(res) {
  res.clearCookie(CSRF_COOKIE, { path: '/', secure: env.isProd, sameSite: env.crossSiteCookies ? 'None' : 'Lax' });
}

/** Middleware: verify header matches cookie for unsafe methods */
export function csrfProtect(req, _res, next) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers[CSRF_HEADER];

  if (!cookieToken || !headerToken || cookieToken.length < 16) {
    return next(new AppError('Security check failed — please refresh the page and try again', 403, 'CSRF_MISSING'));
  }
  // constant-time compare
  const a = Buffer.from(String(cookieToken));
  const b = Buffer.from(String(headerToken));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(new AppError('Security check failed — please refresh the page and try again', 403, 'CSRF_INVALID'));
  }
  next();
}
