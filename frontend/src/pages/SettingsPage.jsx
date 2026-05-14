import React, { useState, useEffect } from 'react';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import { Bell, User, Shield, Download } from 'lucide-react';

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const [pushEnabled, setPushEnabled] = useState(!!user?.pushSubscription);
  const [isSubscribing, setIsSubscribing] = useState(false);

  useEffect(() => {
    setPushEnabled(!!user?.pushSubscription);
  }, [user]);

  const urlBase64ToUint8Array = (base64String) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');
  
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
  
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const handleTogglePush = async () => {
    if (pushEnabled) {
      toast.error('To disable push notifications, please revoke permissions in your browser settings.');
      return;
    }

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      toast.error('Push notifications are not supported by your browser.');
      return;
    }

    setIsSubscribing(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        throw new Error('Permission not granted for Notification');
      }

      const { data: config } = await api.get('/config');
      if (!config.vapidPublicKey) {
        throw new Error('VAPID public key not configured on server');
      }

      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(config.vapidPublicKey)
      });

      await api.post('/notifications/subscribe', { subscription });
      
      setPushEnabled(true);
      toast.success('Successfully subscribed to push notifications!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to subscribe to push notifications.');
    } finally {
      setIsSubscribing(false);
    }
  };

  const testPush = async () => {
    try {
      await api.post('/notifications/test');
      toast.success('Test notification sent!');
    } catch (err) {
      toast.error('Failed to send test notification');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-serif">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and preferences.</p>
      </div>

      <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b">
          <div className="flex items-center gap-3 mb-4">
            <User className="text-primary" />
            <h2 className="text-xl font-semibold">Profile</h2>
          </div>
          <div className="grid gap-4 max-w-md">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">Name</label>
              <input type="text" disabled value={user?.name || ''} className="w-full px-3 py-2 bg-muted border rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">Email Address</label>
              <input type="email" disabled value={user?.email || ''} className="w-full px-3 py-2 bg-muted border rounded-md" />
            </div>
          </div>
        </div>

        <div className="p-6 border-b">
          <div className="flex items-center gap-3 mb-4">
            <Bell className="text-warning" />
            <h2 className="text-xl font-semibold">Notifications</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-foreground">Browser Push Notifications</p>
                <p className="text-sm text-muted-foreground">Receive alerts when items are about to expire.</p>
              </div>
              <button 
                onClick={handleTogglePush}
                disabled={isSubscribing || pushEnabled}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${pushEnabled ? 'bg-primary' : 'bg-muted-foreground/30'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${pushEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
            
            {pushEnabled && (
              <button 
                onClick={testPush}
                className="text-sm font-medium text-primary hover:text-primary-dark transition-colors"
              >
                Send Test Notification
              </button>
            )}
          </div>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="text-muted-foreground" />
            <h2 className="text-xl font-semibold">Data & Privacy</h2>
          </div>
          <div className="space-y-4">
            <button className="flex items-center px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted transition-colors">
              <Download size={16} className="mr-2" /> Export Pantry Data (CSV)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
