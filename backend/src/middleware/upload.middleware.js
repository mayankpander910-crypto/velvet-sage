import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const uploadRoot = path.resolve(process.cwd(), env.uploadDir);
const hasBlobStorage = Boolean(
  process.env.BLOB_READ_WRITE_TOKEN
  || (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN),
);
const isVercelRuntime = Boolean(process.env.VERCEL);

if (!isVercelRuntime && !hasBlobStorage) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}

const storage = hasBlobStorage || isVercelRuntime
  ? multer.memoryStorage()
  : multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);

export const uploadImage = multer({
  storage,
  limits: { fileSize: env.maxUploadMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) return cb(new AppError('Only JPEG, PNG, WebP, AVIF or GIF images are allowed', 415, 'UNSUPPORTED_MEDIA'));
    cb(null, true);
  },
});

export { hasBlobStorage, uploadRoot };
