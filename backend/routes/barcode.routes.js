import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { lookupBarcode } from '../controllers/barcode.controller.js';

const router = express.Router();

router.use(requireAuth);

router.get('/:code', lookupBarcode);

export default router;
