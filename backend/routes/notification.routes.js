import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { 
  getNotifications, 
  markAsRead, 
  deleteNotification, 
  subscribePush, 
  testPush 
} from '../controllers/notification.controller.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', getNotifications);
router.patch('/:id/read', markAsRead);
router.delete('/:id', deleteNotification);
router.post('/subscribe', subscribePush);
router.post('/test', testPush);

export default router;
