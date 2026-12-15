import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** 404 for unmatched API routes */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
}

/** Central error handler — maps AppError / Zod / Prisma errors to clean JSON */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  // Zod validation errors
  if (err?.name === 'ZodError') {
    const details = err.errors?.map((e) => ({ path: e.path.join('.'), message: e.message })) || [];
    return res.status(422).json({
      success: false,
      error: { code: 'VALIDATION', message: details[0]?.message || 'Please check the highlighted fields', details },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // Prisma known errors
  if (err?.code === 'P2002') {
    return res.status(409).json({ success: false, error: { code: 'DUPLICATE', message: 'That record already exists' } });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Record not found' } });
  }

  // Multer upload errors
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ success: false, error: { code: 'FILE_TOO_LARGE', message: 'Image is too large (max 5 MB)' } });
  }

  console.error('[error]', req.method, req.originalUrl, err);
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL',
      message: 'Something went wrong on our side. Please try again.',
      ...(env.isProd ? {} : { debug: String(err?.message || err) }),
    },
  });
}
