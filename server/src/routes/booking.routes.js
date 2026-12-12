import { Router } from 'express';
import {
  acceptBooking,
  cancelBooking,
  completeBooking,
  createBooking,
  listMyBookings,
  rejectBooking,
  toggleHandoverItem,
} from '../controllers/booking.controller.js';
import { listMessages, sendMessage } from '../controllers/message.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createBookingSchema, handoverItemSchema, messageSchema } from '../validation/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/mine', listMyBookings);
router.post('/', validateBody(createBookingSchema), createBooking);
router.get('/:id/messages', listMessages);
router.post('/:id/messages', validateBody(messageSchema), sendMessage);
router.patch('/:id/accept', acceptBooking);
router.patch('/:id/reject', rejectBooking);
router.patch('/:id/cancel', cancelBooking);
router.patch('/:id/complete', completeBooking);
router.patch('/:id/handover', validateBody(handoverItemSchema), toggleHandoverItem);

export default router;
