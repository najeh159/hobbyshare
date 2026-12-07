import { Router } from 'express';
import {
  createListing,
  deleteListing,
  getListing,
  getMyListings,
  listListings,
  updateListing,
} from '../controllers/listing.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createListingSchema, updateListingSchema } from '../validation/schemas.js';

const router = Router();

router.get('/', optionalAuth, listListings);
router.get('/mine', requireAuth, getMyListings);
router.get('/:id', getListing);
router.post('/', requireAuth, validateBody(createListingSchema), createListing);
router.patch('/:id', requireAuth, validateBody(updateListingSchema), updateListing);
router.delete('/:id', requireAuth, deleteListing);

export default router;
