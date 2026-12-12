import { Router } from 'express';
import {
  getPushPublicKey,
  getPushStatus,
  sendTestPush,
  subscribePush,
  unsubscribePush,
} from '../controllers/push.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { pushSubscribeSchema, pushUnsubscribeSchema } from '../validation/schemas.js';

const router = Router();

router.get('/public-key', getPushPublicKey);

router.use(requireAuth);
router.get('/status', getPushStatus);
router.post('/subscribe', validateBody(pushSubscribeSchema), subscribePush);
router.post('/unsubscribe', validateBody(pushUnsubscribeSchema), unsubscribePush);
router.post('/test', sendTestPush);

export default router;
