import { Router } from 'express';
import {
  createCategoryRequest,
  listCategories,
  listMyCategoryRequests,
} from '../controllers/category.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { categoryRequestSchema } from '../validation/schemas.js';

const router = Router();

router.get('/', listCategories);
router.get('/requests/mine', requireAuth, listMyCategoryRequests);
router.post('/requests', requireAuth, validateBody(categoryRequestSchema), createCategoryRequest);

export default router;
