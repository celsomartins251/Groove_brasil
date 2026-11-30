const CACHE = 'groove-brasil-shell-v37';
const CORE = ['./', './index.html', './manifest.webmanifest', './fluid-engine.js', './vendor/libfluidsynth-2.4.6.js', './vendor/js-synthesizer.min.js', './vendor/js-synthesizer.worklet.min.js', './icon-192.png', './icon-512.png', './samples/tamborim-nota-forte.wav', './samples/surdo.wav', './BUMBO_piseiro_forro.wav', './caixa_piseiro-_forro.wav', './Aro_Caixa.wav', './Zabumba_Grave.wav', './Zabumba_Aguda.wav', './Zabumba_Vareta.wav', './Triângulo_Aberto1.wav', './Triângulo_Triangulo_aberto_2.wav', './Triângulo_fechado.wav'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok && (request.destination === 'script' || request.destination === 'style' || request.destination === 'font' || request.url.includes('/vendor/') || request.url.includes('/soundfonts/') || request.url.endsWith('.wasm'))) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match('./index.html'))));
});
