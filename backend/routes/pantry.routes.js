import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { 
  addPantryItem, 
  getPantryItems, 
  updatePantryItem, 
  consumePantryItem, 
  restockPantryItem, 
  deletePantryItem,
  getPantryStats
} from '../controllers/pantry.controller.js';

const router = express.Router();

router.use(requireAuth);

router.post('/', addPantryItem);
router.get('/', getPantryItems);
router.get('/stats', getPantryStats);
router.put('/:id', updatePantryItem);
router.patch('/:id/consume', consumePantryItem);
router.patch('/:id/restock', restockPantryItem);
router.delete('/:id', deletePantryItem);

export default router;
