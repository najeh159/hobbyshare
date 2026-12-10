import { Router } from 'express';
import {
  addAdmin,
  getAdminStats,
  listAdmins,
  listCategoryRequests,
  listEmails,
  listReports,
  listUsers,
  removeAdmin,
  reviewCategoryRequest,
  sendTestEmail,
  updateAdminPermissions,
  updateReport,
} from '../controllers/admin.controller.js';
import { requireAdmin, requireAuth, requireOwner, requirePermission } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  adminGrantSchema,
  adminUpdateSchema,
  reportUpdateSchema,
  categoryRequestReviewSchema,
} from '../validation/schemas.js';

const router = Router();

router.use(requireAuth, requireAdmin);

// Every section is gated by a permission the owner can grant or revoke.
router.get('/stats', requirePermission('stats'), getAdminStats);
router.get('/reports', requirePermission('reports'), listReports);
router.patch('/reports/:id', requirePermission('reports'), validateBody(reportUpdateSchema), updateReport);
router.get('/users', requirePermission('members'), listUsers);
router.get('/emails', requirePermission('emails'), listEmails);
router.post('/emails/test', requirePermission('emails'), sendTestEmail);
router.get('/category-requests', requirePermission('categories'), listCategoryRequests);
router.patch(
  '/category-requests/:id',
  requirePermission('categories'),
  validateBody(categoryRequestReviewSchema),
  reviewCategoryRequest
);

// Owner-only: manage who is an admin and what they may do.
router.get('/admins', requireOwner, listAdmins);
router.post('/admins', requireOwner, validateBody(adminGrantSchema), addAdmin);
router.patch('/admins/:id', requireOwner, validateBody(adminUpdateSchema), updateAdminPermissions);
router.delete('/admins/:id', requireOwner, removeAdmin);

export default router;
