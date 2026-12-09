const CACHE_NAME = 'prism-v26';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
  './styles/tokens.css?v=26',
  './styles/glass.css?v=26',
  './styles/app.css?v=26',
  './src/main.js',
  './src/state/db.js',
  './src/state/history.js',
  './src/state/store.js',
  './src/data/murphyRed.js',
  './src/data/curatedUnits.js',
  './src/data/defaultSchedule.js',
  './src/services/gemini.js',
  './src/services/prompts.js',
  './src/services/report.js',
  './src/ui/icons.js',
  './src/ui/utils.js',
  './src/ui/render.js',
  './src/ui/dayView.js',
  './src/ui/studyView.js',
  './src/ui/lessonView.js',
  './src/ui/chatView.js',
  './src/ui/diagnosticView.js',
  './src/ui/progressView.js',
  './src/ui/settingsView.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        APP_SHELL.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Never cache Gemini API or cross-origin API requests
  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-first bypassing stale 10-min GitHub Pages HTTP cache, with full offline fallback in metro
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
