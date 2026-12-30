import { api } from './api.js';

let registrationPromise = null;

export function pushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function registerServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  // Vite's dev server rewrites modules on every change; a service worker there
  // would serve stale code. PWA and push are production behaviours.
  if (!import.meta.env.PROD) return Promise.resolve(null);
  if (!registrationPromise) {
    registrationPromise = navigator.serviceWorker
      .register('/sw.js')
      .catch((error) => {
        registrationPromise = null;
        throw error;
      });
  }
  return registrationPromise;
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export async function getPushStatus() {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  try {
    const registration =
      (await navigator.serviceWorker.getRegistration()) || (await registerServiceWorker());
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) return 'subscribed';
    return Notification.permission === 'granted' ? 'available' : 'off';
  } catch {
    return 'off';
  }
}

export async function enablePush() {
  if (!pushSupported()) {
    throw new Error('This browser does not support notifications.');
  }
  if (Notification.permission === 'denied') {
    throw new Error(
      'Notifications are blocked for this site. Please allow them in your browser settings and try again.'
    );
  }

  const registered = await registerServiceWorker();
  if (!registered) {
    throw new Error('Browser notifications are only available in the production version.');
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Permission for notifications was not granted.');
  }

  const config = await api.get('/push/public-key');
  if (!config.enabled || !config.publicKey) {
    throw new Error('Browser notifications are not yet set up on the server.');
  }

  const registration = (await navigator.serviceWorker.getRegistration()) || registered;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.publicKey),
    });
  }

  await api.post('/push/subscribe', subscription.toJSON());
  return 'subscribed';
}

export async function disablePush() {
  if (!pushSupported()) return 'unsupported';
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return 'off';

  await api.post('/push/unsubscribe', { endpoint: subscription.endpoint }).catch(() => {});
  await subscription.unsubscribe().catch(() => {});
  return 'off';
}

export async function sendTestPush() {
  const result = await api.post('/push/test');
  return result.sent;
}
