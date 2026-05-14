import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { getSuggestions } from '../controllers/recipe.controller.js';

const router = express.Router();

router.use(requireAuth);

router.get('/suggestions', getSuggestions);

export default router;
