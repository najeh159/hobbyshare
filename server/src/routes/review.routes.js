import { Router } from 'express';
import { createReview } from '../controllers/review.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createReviewSchema } from '../validation/schemas.js';

const router = Router();

router.post('/', requireAuth, validateBody(createReviewSchema), createReview);

export default router;
