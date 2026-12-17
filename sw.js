const CACHE_NAME = 'prism-v48';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
  './styles/tokens.css?v=48',
  './styles/glass.css?v=48',
  './styles/app.css?v=48',
  './src/main.js',
  './src/state/db.js',
  './src/state/history.js',
  './src/state/store.js',
  './src/data/murphyRed.js',
  './src/data/curatedUnits.js',
  './src/data/unitVocab.js',
  './src/data/irregularVerbs.js',
  './src/data/defaultSchedule.js',
  './src/services/gemini.js',
  './src/services/prompts.js',
  './src/services/report.js',
  './src/services/tts.js',
  './src/services/recorder.js',
  './src/ui/icons.js',
  './src/ui/utils.js',
  './src/ui/render.js',
  './src/ui/dayView.js',
  './src/ui/studyView.js',
  './src/ui/lessonView.js',
  './src/ui/diagnosticView.js',
  './src/ui/cardsView.js',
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

  // Instant Cache-First for local app shell (<50ms startup even on slow 4G/VPN or offline).
  // Updates happen silently in the background via versioned CACHE_NAME + updateViaCache: 'none'.
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      if (event.request.mode === 'navigate') {
        return caches.match('./index.html').then((navCached) => navCached || fetch(event.request));
      }
      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});
