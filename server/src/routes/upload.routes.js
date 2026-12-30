import { Router } from 'express';
import { cloudinaryConfigured, uploadImages } from '../middleware/upload.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { uploadToCloudinary } from '../utils/cloudinary.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  uploadImages.array('images', 6),
  asyncHandler(async (req, res) => {
    if (!req.files?.length) throw new ApiError(400, 'Please select at least one image to upload.');

    if (cloudinaryConfigured) {
      const urls = await Promise.all(
        req.files.map((file) => uploadToCloudinary(file.buffer, file.mimetype, file.originalname))
      );
      return res.status(201).json({ urls, storage: 'cloudinary' });
    }

    return res.status(201).json({
      urls: req.files.map((file) => `/uploads/${file.filename}`),
      storage: 'local',
    });
  })
);

export default router;
