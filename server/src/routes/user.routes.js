import { Router } from 'express';
import { getProfile, updateMe } from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { updateProfileSchema } from '../validation/schemas.js';

const router = Router();

router.patch('/me', requireAuth, validateBody(updateProfileSchema), updateMe);
router.get('/:id', getProfile);

export default router;
