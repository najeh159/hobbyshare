import { Router } from 'express';
import { createReport, listMyReports } from '../controllers/report.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { reportSchema } from '../validation/schemas.js';

const router = Router();

router.use(requireAuth);
router.get('/mine', listMyReports);
router.post('/', validateBody(reportSchema), createReport);

export default router;
