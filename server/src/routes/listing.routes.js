import { Router } from 'express';
import {
  createListing,
  deleteListing,
  getListing,
  getMyListings,
  listListings,
  setBlockedDates,
  setListingStatus,
  updateListing,
} from '../controllers/listing.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  blockedDatesSchema,
  createListingSchema,
  listingStatusSchema,
  updateListingSchema,
} from '../validation/schemas.js';

const router = Router();

router.get('/', optionalAuth, listListings);
router.get('/mine', requireAuth, getMyListings);
router.get('/:id', optionalAuth, getListing);
router.post('/', requireAuth, validateBody(createListingSchema), createListing);
router.patch('/:id', requireAuth, validateBody(updateListingSchema), updateListing);
router.patch('/:id/status', requireAuth, validateBody(listingStatusSchema), setListingStatus);
router.put('/:id/blocked-dates', requireAuth, validateBody(blockedDatesSchema), setBlockedDates);
router.delete('/:id', requireAuth, deleteListing);

export default router;
