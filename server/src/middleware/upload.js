import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { cloudinaryConfigured, env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

let storage;
if (cloudinaryConfigured) {
  storage = multer.memoryStorage();
} else {
  fs.mkdirSync(env.uploadDir, { recursive: true });
  storage = multer.diskStorage({
    destination(req, file, cb) {
      cb(null, env.uploadDir);
    },
    filename(req, file, cb) {
      const ext = ALLOWED.get(file.mimetype) || path.extname(file.originalname).toLowerCase();
      cb(null, `hs-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  });
}

export const uploadImages = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter(req, file, cb) {
    if (!ALLOWED.has(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPG, PNG, and WebP images are allowed.'));
    }
    cb(null, true);
  },
});

export { cloudinaryConfigured };
