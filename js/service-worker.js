const CACHE = 'wealthnest-v594';
const SHELL = ['./', './index.html', './wealthnest-app.html', './css/tokens.css?v=2', './css/styles.css?v=45', './js/app.js?v=487', './js/formatters.js?v=1', './js/components/date-picker.js?v=3', './js/components/dialogs.js?v=1', './js/screens/welcome.js?v=8', './js/screens/home.js?v=4', './js/screens/settings.js?v=10', './js/screens/transactions.js?v=4', './js/screens/portfolio.js?v=1', './js/screens/add.js?v=2', './js/screens/category-detail.js?v=2', './js/screens/forms.js?v=1', './js/backup-folder.js', './js/backup.js?v=5', './js/calculations.js?v=17', './js/reminders.js', './js/legacy-import.js', './js/category-fields.js?v=7', './js/icons.js?v=119', './js/pwa.js?v=3', './fonts/InstrumentSans-Variable.ttf', './fonts/Alata-Regular.ttf', './offline.html', './manifest.webmanifest', './favicon.svg', './favicon.svg?v=54', './favicon.ico', './favicon.ico?v=49', './wealthnest-logo.png?v=12', './pwa-192.png?v=12', './pwa-512.png?v=12', './apple-touch-icon.png?v=12'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('wealthnest-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(
      caches.match(event.request).then(cached => {
        const network = fetch(event.request).then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, copy));
          }
          return response;
        }).catch(() => cached || caches.match('./offline.html'));
        return cached || network;
      })
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});

