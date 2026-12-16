// Shows the 8 AM alert. The push itself is empty: the headline is read from the
// news that is already published, at the moment the alert arrives.
const TITLE = 'Your news summary today';

async function topHeadline() {
  const response = await fetch(`news.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(response.status);
  const { stories } = await response.json();
  const shown = stories.filter((s) => !s.hidden && s.title);
  const recent = shown.filter((s) => Date.now() - Date.parse(s.date) < 36 * 3600000);
  const pool = recent.length ? recent : shown;
  const score = (s) => (s.known ? 100 : 0) + (s.ai?.importance || 0);
  pool.sort((a, b) => score(b) - score(a) || b.date.localeCompare(a.date));
  return pool[0]?.title;
}

self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    // iPhone requires a notification for every push, so there is always a fallback.
    const headline = await topHeadline().catch(() => null);
    await self.registration.showNotification(TITLE, { body: headline || 'Tap to read today’s top stories.', tag: 'morning' });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window' });
    if (open.length) return open[0].focus();
    return self.clients.openWindow(self.registration.scope);
  })());
});
