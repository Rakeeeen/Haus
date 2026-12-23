// Haus's service worker: only what arrives while Haus is closed (sent by the Worker, worker/src/push.js). It caches nothing.

self.addEventListener('push', (event) => {
  const { title = 'Haus', body = '', tag, url = '/' } = event.data?.json() ?? {};
  event.waitUntil((async () => {
    // Haus in front says it itself (the bell in its header).
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (open.some((client) => client.focused)) return;
    await self.registration.showNotification(title, { body, tag, icon: '/icon-192.png', badge: '/icon-192.png', data: { url }, dir: 'auto' });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? '/';
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (!open) return self.clients.openWindow(url);
    await open.focus();
    return open.navigate(url).catch(() => {});
  })());
});
