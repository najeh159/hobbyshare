import { Router } from 'express';
import {
  acceptBooking,
  cancelBooking,
  completeBooking,
  createBooking,
  listMyBookings,
  rejectBooking,
} from '../controllers/booking.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createBookingSchema } from '../validation/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/mine', listMyBookings);
router.post('/', validateBody(createBookingSchema), createBooking);
router.patch('/:id/accept', acceptBooking);
router.patch('/:id/reject', rejectBooking);
router.patch('/:id/cancel', cancelBooking);
router.patch('/:id/complete', completeBooking);

export default router;
