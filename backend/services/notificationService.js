import webpush from 'web-push';
import nodemailer from 'nodemailer';
import prisma from '../config/db.js';

// Setup VAPID keys
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_EMAIL) {
  webpush.setVapidDetails(
    process.env.VAPID_EMAIL,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

// Setup Nodemailer
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendNotification = async (userId, type, message, itemId = null) => {
  // 1. Save to DB
  await prisma.notification.create({
    data: {
      userId,
      type,
      message,
      itemId,
    }
  });

  // 2. Fetch User for Push / Email
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;

  // 3. Send Push Notification
  if (user.pushSubscription && process.env.VAPID_PUBLIC_KEY) {
    try {
      const sub = JSON.parse(user.pushSubscription);
      await webpush.sendNotification(sub, JSON.stringify({
        title: 'Eat It Before It Rots!',
        body: message,
        url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/dashboard`,
      }));
    } catch (err) {
      if (err.statusCode === 410 || err.statusCode === 404) {
        // Subscription expired or removed
        await prisma.user.update({
          where: { id: userId },
          data: { pushSubscription: null }
        });
      } else {
        console.error('Push Notification Error:', err.message);
      }
    }
  }

  // 4. Send Email Fallback (Optional)
  if (process.env.SMTP_USER) {
    try {
      await transporter.sendMail({
        from: `"Pantry Manager" <${process.env.SMTP_USER}>`,
        to: user.email,
        subject: `Pantry Alert: ${type}`,
        text: message,
      });
    } catch (err) {
      console.error('Email Error:', err.message);
    }
  }
};
