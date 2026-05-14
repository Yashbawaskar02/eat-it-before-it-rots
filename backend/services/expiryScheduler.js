import cron from 'node-cron';
import prisma from '../config/db.js';
import { sendNotification } from './notificationService.js';

const checkExpiry = async () => {
  console.log('Running daily expiry check job...');
  
  try {
    const items = await prisma.pantryItem.findMany({
      where: { isConsumed: false, expiryDate: { not: null } },
      include: { user: true }
    });

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    
    for (const item of items) {
      try {
        const itemDate = new Date(item.expiryDate);
        const itemDateStr = itemDate.toISOString().split('T')[0];
        
        const diffTime = itemDate.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let type = null;
        let message = null;

        if (diffDays < 0) {
          type = 'ITEM_EXPIRED';
          message = `🚨 ${item.name} expired today. Please remove it from your pantry.`;
        } else if (diffDays <= 2) {
          type = 'EXPIRY_WARNING';
          message = `⚠️ ${item.name} expires in ${diffDays} day(s). Use it before it rots!`;
        }

        if (item.quantity <= 0) {
          type = 'RESTOCK_REMINDER';
          message = `🛒 You're out of ${item.name}. Time to restock!`;
        } else if (item.quantity <= 1 && item.unit === 'pcs') {
          // LOW_STOCK omitted to reduce spam, but can be added
        }

        if (type && message) {
          // Check for duplicate in last 24h
          const oneDayAgo = new Date();
          oneDayAgo.setDate(oneDayAgo.getDate() - 1);
          
          const recent = await prisma.notification.findFirst({
            where: {
              userId: item.userId,
              itemId: item.id,
              type: type,
              sentAt: { gte: oneDayAgo }
            }
          });

          if (!recent) {
            await sendNotification(item.userId, type, message, item.id);
          }
        }
      } catch (err) {
        console.error(`Error processing item ${item.id} for user ${item.userId}:`, err.message);
        // Continue to next user/item
      }
    }
  } catch (error) {
    console.error('Error in expiry scheduler:', error.message);
  }
};

// Run every day at 8:00 AM
cron.schedule('0 8 * * *', checkExpiry);

// Uncomment to run immediately on startup for testing
// checkExpiry();
