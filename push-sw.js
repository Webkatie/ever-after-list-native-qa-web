/* Push notification handlers - imported by the Workbox-generated service worker
   via vite.config.ts (workbox.importScripts). Runs independently of any open
   tab, so notifications are delivered even when the app/browser is closed. */

// VAPID public key (mirrors src/hooks/usePushNotifications.ts) - used to
// transparently re-subscribe when the browser rotates the push subscription.
const VAPID_PUBLIC_KEY =
  'BHfc0ZtDZCKBuVrc91uK7obYzC6w4qekaR_KoNUT1-2vWIGkq2D30NdgSIAGI8WNmgJZB6g91JPB3k7n0wT9FCI';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i);
  return out;
}

function bufToBase64Url(buf) {
  if (!buf) return '';
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Make sure the SW takes control immediately so push events land on the
// freshly-installed worker without requiring a tab refresh.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: 'Notification', body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'Ever After List';
  const options = {
    body: data.body || '',
    icon: data.icon || '/icon-192.png',
    badge: '/icon-192.png',
    image: data.image,
    data: { url: data.url || '/', ...(data.data || {}) },
    tag: data.tag,
    renotify: !!data.tag,
    requireInteraction: !!data.requireInteraction,
    timestamp: Date.now(),
    actions: Array.isArray(data.actions) ? data.actions : undefined,
    silent: false,
    vibrate: [120, 60, 120],
  };

  // showNotification() must be awaited in waitUntil() so the browser keeps the
  // SW alive long enough to display the notification when the app is closed.
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });

    let target;
    try {
      target = new URL(targetUrl, self.location.origin);
    } catch (_) {
      target = new URL('/', self.location.origin);
    }

    // Prefer a tab that's already on the exact path; fall back to any same-origin tab.
    let exact = null;
    let sameOrigin = null;
    for (const client of allClients) {
      try {
        const url = new URL(client.url);
        if (url.origin !== self.location.origin) continue;
        if (!sameOrigin) sameOrigin = client;
        if (url.pathname === target.pathname) {
          exact = client;
          break;
        }
      } catch (_) {}
    }

    const focusOn = exact || sameOrigin;
    if (focusOn) {
      try {
        await focusOn.focus();
        focusOn.postMessage({ type: 'push-navigate', url: targetUrl });
        return;
      } catch (_) {}
    }
    await self.clients.openWindow(targetUrl);
  })());
});

// When the browser rotates a push subscription (token refresh, key reset, etc.)
// it dispatches `pushsubscriptionchange`. We silently re-subscribe and POST the
// new endpoint to a tiny refresh endpoint so the user keeps receiving alerts
// without having to click "Enable" again.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    try {
      const newSub = await self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });

      const payload = {
        oldEndpoint: event.oldSubscription ? event.oldSubscription.endpoint : null,
        endpoint: newSub.endpoint,
        keys: {
          p256dh: bufToBase64Url(newSub.getKey('p256dh')),
          auth: bufToBase64Url(newSub.getKey('auth')),
        },
        userAgent: self.navigator ? self.navigator.userAgent : '',
      };

      // Notify any open clients first - they can refresh the row in the DB
      // using the user's session.
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of clients) {
        try { c.postMessage({ type: 'push-subscription-changed', payload }); } catch (_) {}
      }
    } catch (err) {
      // Swallow - the user can re-enable from Settings if this ever fails.
      // eslint-disable-next-line no-console
      console.error('pushsubscriptionchange failed', err);
    }
  })());
});
