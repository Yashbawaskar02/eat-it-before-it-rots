import prisma from '../config/db.js';
import { sendNotification } from '../services/notificationService.js';

export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.userId },
      orderBy: { sentAt: 'desc' },
      take: 50,
    });
    res.json(notifications);
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const notification = await prisma.notification.findUnique({ where: { id } });
    
    if (!notification || notification.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized or not found' });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    res.json(updated);
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const notification = await prisma.notification.findUnique({ where: { id } });
    
    if (!notification || notification.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized or not found' });
    }

    await prisma.notification.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

export const subscribePush = async (req, res, next) => {
  try {
    const { subscription } = req.body;
    
    if (!subscription) {
      return res.status(400).json({ error: 'Subscription is required' });
    }

    await prisma.user.update({
      where: { id: req.user.userId },
      data: { pushSubscription: JSON.stringify(subscription) },
    });

    res.json({ success: true, message: 'Subscribed successfully' });
  } catch (error) {
    next(error);
  }
};

export const testPush = async (req, res, next) => {
  try {
    await sendNotification(req.user.userId, 'TEST_ALERT', 'This is a test notification!');
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
