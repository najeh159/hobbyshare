import { Router } from 'express';
import {
  getAdminStats,
  listCategoryRequests,
  listEmails,
  listReports,
  listUsers,
  reviewCategoryRequest,
  updateReport,
} from '../controllers/admin.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { reportUpdateSchema, categoryRequestReviewSchema } from '../validation/schemas.js';

const router = Router();

router.use(requireAuth, requireAdmin);
router.get('/stats', getAdminStats);
router.get('/reports', listReports);
router.patch('/reports/:id', validateBody(reportUpdateSchema), updateReport);
router.get('/users', listUsers);
router.get('/emails', listEmails);
router.get('/category-requests', listCategoryRequests);
router.patch(
  '/category-requests/:id',
  validateBody(categoryRequestReviewSchema),
  reviewCategoryRequest
);

export default router;
