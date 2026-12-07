import { Router } from 'express';
import { uploadImages } from '../middleware/upload.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  uploadImages.array('images', 6),
  asyncHandler(async (req, res) => {
    if (!req.files?.length) throw new ApiError(400, 'Choose at least one photo to upload.');
    res.status(201).json({
      urls: req.files.map((file) => `/uploads/${file.filename}`),
    });
  })
);

export default router;
