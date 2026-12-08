import { Router } from 'express';
import {
  listFavorites,
  removeFavorite,
  toggleFavorite,
} from '../controllers/favorite.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', listFavorites);
router.post('/:id', toggleFavorite);
router.delete('/:id', removeFavorite);

export default router;
