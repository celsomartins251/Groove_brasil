/* Groove Brasil — Service Worker */
const CACHE_NAME = 'groove-brasil-shell-v42';

const CORE_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './fluid-engine.js',
  './vendor/libfluidsynth-2.4.6.js',
  './vendor/js-synthesizer.min.js',
  './vendor/js-synthesizer.worklet.min.js',
  './icon-192.png',
  './icon-512.png',
  './samples/tamborim-nota-forte.wav',
  './samples/surdo.wav',
  './BUMBO_piseiro_forro.wav',
  './caixa_piseiro-_forro.wav',
  './Aro_Caixa.wav',
  './Zabumba_Grave.wav',
  './Zabumba_Aguda.wav',
  './Zabumba_Vareta.wav',
  './Triângulo_Aberto1.wav',
  './Triângulo_Triangulo_aberto_2.wav',
  './Triângulo_fechado.wav'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await Promise.allSettled(CORE_FILES.map(async path => {
      const response = await fetch(path, { cache: 'reload' });
      if (!response.ok) {
        throw new Error(`Falha ao cachear ${path}: ${response.status}`);
      }
      await cache.put(path, response);
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();

    await Promise.all(names
      .filter(name =>
        name.startsWith('groove-brasil-shell-') &&
        name !== CACHE_NAME
      )
      .map(name => caches.delete(name)));

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);

      if (response.ok && (
        request.destination === 'script' ||
        request.destination === 'style' ||
        request.destination === 'font' ||
        url.pathname.includes('/vendor/') ||
        url.pathname.endsWith('.wasm')
      )) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }

      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        const fallback = await caches.match('./index.html');
        if (fallback) return fallback;
      }

      return new Response('Recurso indisponível offline.', {
        status: 503,
        statusText: 'Offline',
        headers: {
          'Content-Type': 'text/plain; charset=utf-8'
        }
      });
    }
  })());
});
